/*
 * Casa Besports — assistant IA de rédaction (espace administrateur).
 *
 * Des photos (en vrac ou dans l'ordre) et quelques notes, même écrites vite → un article complet au ton Casa Besports :
 * surtitre, grand titre, chapeau, intertitres, longueur choisie, citations fidèles, points clés, photo de une,
 * emplacement des photos dans le texte et recadrages proposés, que l'administrateur valide un par un.
 * Une recherche web liée à l'angle enrichit l'article (sources citées, rien d'inventé).
 * Le résultat devient TOUJOURS un brouillon : rien n'est publié sans « Enregistrer et publier ».
 * Sert aussi aux pages de la Gazette mensuelle (cartons Article, Le visage, L'histoire, L'entretien).
 *
 * Serveur : fonction Supabase « redaction-ia » (supabase/functions/redaction-ia, clé ANTHROPIC_API_KEY en secret).
 * Mise en place et coût : docs/REDACTION-IA.md
 *
 * Appel (depuis js/admin.js) :
 *   CasaRedacIA.ouvrir({ cible: 'article', onArticle: function (donnees) {…} })
 *   CasaRedacIA.ouvrir({ cible: 'gazette', onPage: function (page) {…} })
 */
(function () {
  'use strict';
  var O = function () { return window.CasaAdmin || {}; };
  var E = function () { return O().E.apply(null, arguments); };
  var toast = function (m, bad) { if (O().toast) O().toast(m, bad); };

  var FORMATS = [['article', 'Article'], ['portrait', 'Portrait'], ['compte-rendu', 'Compte rendu de match'], ['interview', 'Interview'], ['breve', 'Brève'], ['tribune', 'Tribune / édito'], ['agenda', 'Annonce / agenda']];
  var LONGUEURS = [[150, 'Brève', '150 mots, 1 min'], [350, 'Court', '350 mots, 2 min'], [600, 'Standard', '600 mots, 3 min'], [900, 'Long', '900 mots, 4 min'], [1300, 'Grand format', '1 300 mots, 6 min']];
  var CARTONS = [['article', 'Article', 'Titre, chapeau, photo et texte en colonnes'], ['portrait', 'Le visage', 'Le portrait d’une personne du territoire'], ['story', 'L’histoire', 'Un récit, une grande photo, « En bref »'], ['qa', 'L’entretien', 'Trois questions, une carte d’identité']];
  var SIGNES = [[1500, 'Demi-page', '1 500 signes'], [3000, 'Une page', '3 000 signes'], [4500, 'Page dense', '4 500 signes']];
  var RATIO = { '16:9': 16 / 9, '4:3': 4 / 3, '3:2': 3 / 2, '1:1': 1, '4:5': 4 / 5, '3:4': 3 / 4 };
  var GZ_FORMAT = { '16:9': 'paysage', '3:2': 'paysage', '4:3': 'classique', '1:1': 'carre', '4:5': 'portrait', '3:4': 'portrait', orig: 'libre' };
  var ROLE = { une: 'Photo de une', texte: 'Dans le texte', ecartee: 'Écartée' };
  var MSG_ATTENTE = ['L’IA regarde vos photos…', 'Elle choisit la photo de une et les recadrages…', 'Elle cherche le bon angle…', 'Elle écrit l’attaque…', 'Elle place les intertitres…', 'Elle relit et vérifie les noms…'];

  var W = null, modal = null, box = null;

  function appel(body) {
    var A = window.CasaAuth;
    if (!A || !A.appel) return Promise.reject(Object.assign(new Error('Comptes non configurés'), { pasActive: true }));
    return A.appel('redaction-ia', body);
  }
  function eur(v) { return (Math.round((Number(v) || 0) * 100) / 100).toFixed(2).replace('.', ',') + ' €'; }
  function clubsDuSite() { try { return (window.CasaSite.data().clubs || []).filter(function (c) { return c && c.id && c.name; }); } catch (e) { return []; } }
  function lien(url, txt) { return E('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, txt || url); }

  // ---------- photos : lecture, réduction pour l'envoi, recadrage ----------
  function lireImage(file) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () { res({ im: im, url: url }); };
      im.onerror = function () { URL.revokeObjectURL(url); rej(new Error('Image illisible : ' + file.name)); };
      im.src = url;
    });
  }
  // Version réduite (1 024 px, JPEG) envoyée au modèle : assez pour voir les visages, légère à transmettre
  function versionEnvoi(p) {
    var max = 1024, r = Math.min(1, max / Math.max(p.w, p.h)), cv = document.createElement('canvas');
    cv.width = Math.round(p.w * r); cv.height = Math.round(p.h * r);
    var ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.drawImage(p.im, 0, 0, cv.width, cv.height);
    return cv.toDataURL('image/jpeg', 0.8).split(',')[1];
  }
  // Recadrage proposé (format, centre, zoom) dessiné sur un canevas
  function cadre(p, ph) {
    var fmt = ph.format || 'orig', ratio = RATIO[fmt] || p.w / p.h, z = Math.max(1, Math.min(4, Number(ph.zoom) || 1));
    var cw, ch; if (p.w / p.h > ratio) { ch = p.h; cw = ch * ratio; } else { cw = p.w; ch = cw / ratio; }
    cw /= z; ch /= z;
    var cx = Math.max(0, Math.min(1, ph.centre_x == null ? 0.5 : Number(ph.centre_x))), cy = Math.max(0, Math.min(1, ph.centre_y == null ? 0.5 : Number(ph.centre_y)));
    var x = Math.max(0, Math.min(p.w - cw, cx * p.w - cw / 2)), y = Math.max(0, Math.min(p.h - ch, cy * p.h - ch / 2));
    return { x: x, y: y, w: cw, h: ch };
  }
  function dessiner(p, c, largeur) {
    var outW = Math.round(Math.min(largeur, c.w)), outH = Math.round(outW * c.h / c.w), cv = document.createElement('canvas');
    cv.width = outW; cv.height = outH;
    var ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, outW, outH); ctx.drawImage(p.im, c.x, c.y, c.w, c.h, 0, 0, outW, outH);
    return cv;
  }
  function apercuCadre(p, ph) { return dessiner(p, cadre(p, ph), 640).toDataURL('image/jpeg', 0.8); }
  function fichierCadre(p, ph) {
    return new Promise(function (res) {
      dessiner(p, cadre(p, ph), 1600).toBlob(function (b) { res(new File([b], p.nom.replace(/\.[^.]+$/, '') + '-ia.jpg', { type: 'image/jpeg' })); }, 'image/jpeg', 0.86);
    });
  }

  // ---------- la fenêtre ----------
  function fermer() { if (modal) modal.remove(); modal = null; if (W) W.photos.forEach(function (p) { try { URL.revokeObjectURL(p.url); } catch (e) {} }); W = null; clearInterval(fermer.t); }
  function ouvrir(opts) {
    if (!O().E) { alert('Ouvrez d’abord l’espace administrateur.'); return; }
    fermer();
    var gz = opts && opts.cible === 'gazette';
    W = { opts: opts || {}, gz: gz, phase: 'saisie', photos: [], ordre: 'ordre', notes: '', angle: '', format: 'article', mots: 600, carton: 'article', signes: 3000,
      sport: '', clubs: [], recherche: true, premium: false, res: null, art: null, brut: '', cout: 0, etat: {}, retouche: '', err: '', notif: { envoyer: true, public: 'tous', titre: '', texte: '' } };
    modal = E('div', { class: 'cba-modal cba-ia-m cba-keep', role: 'dialog', 'aria-modal': 'true', 'aria-label': gz ? 'Écrire une page de la Gazette avec l’IA' : 'Rédiger un article avec l’IA' });
    box = E('div', { class: 'cba-ia' });
    modal.appendChild(box);
    (O().root ? O().root() : document.body).appendChild(modal);
    rendre();
    appel({ action: 'etat' }).then(function (d) { if (W) { W.config = d || {}; rendre(); } }, function (e) { if (W) { W.config = { erreur: e && e.pasActive ? 'fonction' : (e && e.message) || '' }; rendre(); } });
  }
  function rendre() {
    if (!W || !box) return;
    box.textContent = '';
    var titre = W.gz ? 'Écrire une page de la Gazette avec l’IA' : 'Rédiger un article avec l’IA';
    box.appendChild(E('div', { class: 'cba-row', style: 'justify-content:space-between;align-items:flex-start;margin-bottom:.4rem' },
      E('div', {}, E('div', { class: 'cba-ia-eb' }, '✦ Assistant de rédaction BE+'), E('strong', { class: 'cba-ia-t' }, titre)),
      E('button', { type: 'button', class: 'cba-btn', onclick: function () { if (W.phase === 'proposition' && !confirm('Fermer sans créer le brouillon ? La proposition sera perdue.')) return; fermer(); } }, 'Fermer')));
    var vue = W.phase === 'travail' ? vueTravail() : W.phase === 'proposition' ? vueProposition() : vueSaisie();
    (Array.isArray(vue) ? vue : [vue]).forEach(function (x) { if (x) box.appendChild(x); });
  }

  // ---------- 1. La matière : photos, notes, angle, longueur ----------
  function ajouterPhotos(files) {
    var list = Array.prototype.slice.call(files || []).filter(function (f) { return /^image\//.test(f.type || '') || /\.(jpe?g|png|webp|heic)$/i.test(f.name || ''); });
    var place = 12 - W.photos.length;
    if (list.length > place) toast('12 photos au plus : les suivantes sont ignorées', true);
    Promise.all(list.slice(0, Math.max(0, place)).map(function (f) {
      return lireImage(f).then(function (x) { return { id: Math.random().toString(36).slice(2, 8), file: f, nom: f.name || 'photo.jpg', url: x.url, im: x.im, w: x.im.naturalWidth, h: x.im.naturalHeight }; }, function (e) { toast(e.message + ' (format HEIC : exportez-la en JPEG)', true); return null; });
    })).then(function (ps) { if (!W) return; W.photos = W.photos.concat(ps.filter(Boolean)); rendre(); });
  }
  function vueSaisie() {
    var cfg = W.config;
    var out = [];
    out.push(E('p', { class: 'cba-sub', style: 'margin:0 0 .6rem' }, W.gz
      ? 'Déposez vos photos et vos notes : l’IA écrit la page dans le carton choisi, au ton de la Gazette. Vous validez la photo et son recadrage, puis la page s’ajoute au chemin de fer, à relire avant publication.'
      : 'Déposez vos photos (en vrac ou dans l’ordre) et écrivez vos notes, même rapidement. L’IA rédige un article complet au ton Casa Besports, qui met en avant les femmes et les hommes du territoire. Vous validez chaque recadrage, puis l’article s’ouvre en brouillon : rien n’est publié sans vous.'));
    var gratuit = !!(cfg && (cfg.erreur || cfg.cle === false));
    if (gratuit) out.push(E('div', { class: 'cba-note', style: 'margin-bottom:.8rem' }, E('strong', {}, 'Version gratuite, avec votre abonnement Claude. '),
      'Remplissez la fenêtre comme d’habitude, puis : 1) « Télécharger mes consignes » (un fichier notes.txt), 2) « Déposer sur GitHub » vos photos et ce fichier, dans un dossier par sujet. Chaque matin vers 6 h 45, Claude rédige l’article (recherche web, recadrages, sources) et il arrive ici en Brouillon, avec la liste « À vérifier ». Plus rapide : envoyez photos et notes à Claude dans votre projet. (La rédaction instantanée demande une clé API payante : docs/REDACTION-IA.md.)'));
    else if (cfg && cfg.sql === false) out.push(E('div', { class: 'cba-note', style: 'margin-bottom:.8rem' }, E('strong', {}, 'Presque prêt. '), 'Lancez supabase/redaction-ia.sql (Supabase › SQL Editor) pour suivre le coût et prévenir les abonnés selon leurs choix.'));
    else if (cfg && cfg.mois) out.push(E('p', { class: 'cba-ia-cout' }, 'Ce mois-ci : ' + cfg.mois.articles + ' rédaction' + (cfg.mois.articles > 1 ? 's' : '') + ' · ' + eur(cfg.mois.cout_eur) + ' dépensés'));

    // Photos
    var input = E('input', { type: 'file', accept: 'image/*', multiple: true, style: 'display:none', onchange: function (e) { ajouterPhotos(e.target.files); e.target.value = ''; } });
    var zone = E('div', { class: 'cba-ia-drop', tabindex: '0', role: 'button', 'aria-label': 'Ajouter des photos', onclick: function () { input.click(); }, onkeydown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } } },
      E('strong', {}, '+ Ajouter des photos'), E('span', {}, 'Touchez ici ou glissez-déposez · jusqu’à 12 photos · ' + (W.gz ? 'l’IA choisit la meilleure pour la page' : 'elles seront placées dans l’article')));
    zone.addEventListener('dragover', function (e) { e.preventDefault(); zone.classList.add('on'); });
    zone.addEventListener('dragleave', function () { zone.classList.remove('on'); });
    zone.addEventListener('drop', function (e) { e.preventDefault(); zone.classList.remove('on'); ajouterPhotos(e.dataTransfer && e.dataTransfer.files); });
    var vignettes = W.photos.length ? E('div', { class: 'cba-ia-vig' }, W.photos.map(function (p, i) {
      var mv = function (d) { var j = i + d; if (j < 0 || j >= W.photos.length) return; var t = W.photos[i]; W.photos[i] = W.photos[j]; W.photos[j] = t; rendre(); };
      return E('figure', {}, E('img', { src: p.url, alt: '' }), E('figcaption', {}, E('b', {}, 'n°' + (i + 1)), ' ' + p.w + '×' + p.h),
        E('div', { class: 'cba-ia-vig-b' },
          E('button', { type: 'button', class: 'cba-btn sm', 'aria-label': 'Avancer la photo ' + (i + 1), onclick: function () { mv(-1); } }, '←'),
          E('button', { type: 'button', class: 'cba-btn sm', 'aria-label': 'Reculer la photo ' + (i + 1), onclick: function () { mv(1); } }, '→'),
          E('button', { type: 'button', class: 'cba-btn sm dan', 'aria-label': 'Retirer la photo ' + (i + 1), onclick: function () { URL.revokeObjectURL(p.url); W.photos.splice(i, 1); rendre(); } }, '✕')));
    })) : null;
    var ordre = W.photos.length > 1 ? E('div', { class: 'cba-row', style: 'margin-top:.4rem' },
      E('label', { class: 'cba-radio' }, E('input', { type: 'radio', name: 'ia-ordre', checked: W.ordre === 'ordre' || null, onchange: function () { W.ordre = 'ordre'; } }), 'Dans cet ordre'),
      E('label', { class: 'cba-radio' }, E('input', { type: 'radio', name: 'ia-ordre', checked: W.ordre === 'libre' || null, onchange: function () { W.ordre = 'libre'; } }), 'Pêle-mêle : l’IA choisit l’ordre')) : null;
    out.push(E('div', { class: 'cba-card' }, E('div', { class: 'cba-lbl', style: 'margin-top:0' }, '1 · Les photos'), zone, input, vignettes, ordre));

    // Notes et angle
    var notes = E('textarea', { class: 'cba-in', rows: '7', placeholder: 'Ex. : Samedi, les U15 filles de l’AS Cherbourg ont gagné la finale départementale 3-1 contre Saint-Lô au stade Maurice-Postaire. Doublé de Léa. La coach, Sophie Martin, bénévole depuis 12 ans : « Elles ont joué pour celles qui étaient blessées. » Prochain tour le 14 décembre.', oninput: function (e) { W.notes = e.target.value; } });
    notes.value = W.notes;
    var angle = E('input', { class: 'cba-in', placeholder: 'Facultatif. Ex. : la coach bénévole qui a construit cette équipe', oninput: function (e) { W.angle = e.target.value; } });
    angle.value = W.angle;
    out.push(E('div', { class: 'cba-card' }, E('div', { class: 'cba-lbl', style: 'margin-top:0' }, '2 · Vos notes (même écrites vite)'), notes,
      E('p', { class: 'cba-ia-aide' }, 'Mettez les faits : qui, quoi, où, quand, le score, les noms bien orthographiés, les phrases entendues (elles seules seront citées entre guillemets).'),
      E('label', { class: 'cba-lbl' }, 'L’angle : ce que vous voulez mettre en avant'), angle));

    // Forme
    var forme;
    if (W.gz) {
      forme = [E('label', { class: 'cba-lbl', style: 'margin-top:0' }, 'Carton de la page'),
        E('div', { class: 'cba-row' }, CARTONS.map(function (c) { return E('button', { type: 'button', class: 'cba-chip', 'aria-pressed': String(W.carton === c[0]), title: c[2], onclick: function () { W.carton = c[0]; rendre(); } }, c[1], E('span', { class: 'cba-chip-sub' }, c[2])); })),
        E('label', { class: 'cba-lbl' }, 'Longueur'),
        E('div', { class: 'cba-row' }, SIGNES.map(function (l) { return E('button', { type: 'button', class: 'cba-chip', 'aria-pressed': String(W.signes === l[0]), onclick: function () { W.signes = l[0]; rendre(); } }, l[1], E('span', { class: 'cba-chip-sub' }, l[2])); }))];
    } else {
      var autre = LONGUEURS.every(function (l) { return l[0] !== W.mots; });
      forme = [E('div', { class: 'cba-grid2' },
        E('div', {}, E('label', { class: 'cba-lbl', style: 'margin-top:0' }, 'Type d’article'), E('select', { class: 'cba-in', onchange: function (e) { W.format = e.target.value; if (W.format === 'breve') W.mots = 150; rendre(); } }, FORMATS.map(function (f) { return E('option', { value: f[0], selected: W.format === f[0] || null }, f[1]); }))),
        E('div', {}, E('label', { class: 'cba-lbl', style: 'margin-top:0' }, 'Discipline'), E('input', { class: 'cba-in', value: W.sport, placeholder: 'Déduite des notes si vide', oninput: function (e) { W.sport = e.target.value; } }))),
        E('label', { class: 'cba-lbl' }, 'Longueur'),
        E('div', { class: 'cba-row' }, LONGUEURS.map(function (l) { return E('button', { type: 'button', class: 'cba-chip', 'aria-pressed': String(W.mots === l[0]), onclick: function () { W.mots = l[0]; rendre(); } }, l[1], E('span', { class: 'cba-chip-sub' }, l[2])); }),
          E('label', { class: 'cba-ia-mots' }, 'ou ', E('input', { class: 'cba-in', type: 'number', min: '80', max: '2500', step: '50', value: autre ? String(W.mots) : '', placeholder: 'mots', style: 'width:96px', onchange: function (e) { var n = Number(e.target.value); if (n >= 80) { W.mots = Math.min(2500, n); rendre(); } } }), ' mots'))];
    }
    var clubs = clubsDuSite();
    var clubBox = clubs.length ? [E('label', { class: 'cba-lbl' }, 'Clubs concernés (facultatif, l’IA les repère aussi dans vos notes)'),
      E('div', { class: 'cba-row cba-ia-clubs' }, clubs.map(function (c) { var on = W.clubs.indexOf(c.id) >= 0; return E('button', { type: 'button', class: 'cba-chip', 'aria-pressed': String(on), onclick: function () { W.clubs = on ? W.clubs.filter(function (x) { return x !== c.id; }) : W.clubs.concat([c.id]); rendre(); } }, c.name); }))] : null;
    out.push(E('div', { class: 'cba-card' }, E('div', { class: 'cba-lbl', style: 'margin-top:0' }, W.gz ? '3 · La page' : '3 · La forme'), forme, clubBox,
      E('label', { class: 'cba-radio', style: 'margin-top:.8rem;display:flex' }, E('input', { type: 'checkbox', checked: W.recherche || null, onchange: function (e) { W.recherche = e.target.checked; } }), 'Chercher plus d’informations sur internet, liées à l’angle (sources citées)'),
      W.gz ? null : E('label', { class: 'cba-radio', style: 'display:flex' }, E('input', { type: 'checkbox', checked: W.premium || null, onchange: function (e) { W.premium = e.target.checked; } }), 'Article réservé aux abonnés BE+')));

    if (W.err) out.push(E('div', { class: 'cba-note', role: 'alert', style: 'border-left-color:var(--danger,#c22);margin-bottom:.6rem' }, E('strong', {}, 'Pas de rédaction : '), W.err));
    if (gratuit) {
      out.push(E('div', { class: 'cba-row cba-ia-go' },
        E('button', { type: 'button', class: 'cba-btn pri', onclick: telechargerConsignes }, '1 · Télécharger mes consignes'),
        E('a', { class: 'cba-btn cba-btn-ia', href: 'https://github.com/casabesports/casabesports-site/upload/main/redaction/a-traiter', target: '_blank', rel: 'noopener noreferrer' }, '2 · Déposer photos + consignes sur GitHub'),
        E('span', { class: 'cba-ia-aide', style: 'margin:0' }, 'Gratuit · article en brouillon le lendemain matin')));
      return out;
    }
    out.push(E('div', { class: 'cba-row cba-ia-go' },
      E('button', { type: 'button', class: 'cba-btn pri', onclick: lancer }, W.gz ? '✦ Écrire la page' : '✦ Rédiger l’article'),
      E('span', { class: 'cba-ia-aide', style: 'margin:0' }, 'Environ 1 à 2 minutes' + (W.recherche ? ' avec la recherche' : '') + ' · ' + (W.recherche ? '20 à 40' : '10 à 15') + ' centimes environ · brouillon à valider')));
    return out;
  }

  // Version gratuite : les consignes de la fenêtre dans un fichier notes.txt, lu par la tâche « Rédaction quotidienne »
  function telechargerConsignes() {
    if (W.notes.trim().length < 10) { W.err = 'écrivez d’abord quelques lignes de notes.'; rendre(); return; }
    var clubs = clubsDuSite(), noms = W.clubs.map(function (id) { var c = clubs.filter(function (k) { return k.id === id; })[0]; return c ? c.name + ' (' + c.id + ')' : id; });
    var fmt = FORMATS.filter(function (f) { return f[0] === W.format; })[0], cart = CARTONS.filter(function (c) { return c[0] === W.carton; })[0];
    var lignes = [
      W.gz ? 'gazette : ' + (cart ? cart[1] : W.carton) + ' (' + W.signes + ' signes)' : 'type : ' + (fmt ? fmt[1] : W.format) + ' · ' + W.mots + ' mots',
      W.angle.trim() ? 'angle : ' + W.angle.trim() : '',
      W.sport.trim() ? 'discipline : ' + W.sport.trim() : '',
      noms.length ? 'clubs : ' + noms.join(', ') : '',
      W.photos.length > 1 ? 'photos : ' + (W.ordre === 'libre' ? 'pêle-mêle, choisis l’ordre' : 'dans l’ordre des noms de fichiers') : '',
      'recherche web : ' + (W.recherche ? 'oui' : 'non'),
      W.premium ? 'premium' : '',
      'brouillon',
      '',
      W.notes.trim()
    ].filter(function (l, i) { return l !== '' || i === 8; });
    var b = new Blob(['\ufeff' + lignes.join('\n') + '\n'], { type: 'text/plain;charset=utf-8' }), u = URL.createObjectURL(b);
    var a = document.createElement('a'); a.href = u; a.download = 'notes.txt'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 5000);
    W.err = ''; toast('notes.txt téléchargé : déposez-le avec vos photos (étape 2)');
  }

  // ---------- 2. Le travail (recherche web, puis rédaction) ----------
  function vueTravail() {
    var etapes = [W.recherche ? ['recherche', 'Recherche sur internet liée à l’angle'] : null, ['rediger', W.gz ? 'Écriture de la page et choix de la photo' : 'Rédaction, placement des photos et recadrages']].filter(Boolean);
    var msg = E('p', { class: 'cba-ia-msg', role: 'status', 'aria-live': 'polite' }, MSG_ATTENTE[0]);
    var k = 0; clearInterval(fermer.t); fermer.t = setInterval(function () { k = (k + 1) % MSG_ATTENTE.length; if (W && W.phase === 'travail' && W.etape === 'rediger') msg.textContent = MSG_ATTENTE[k]; else if (W && W.etape === 'recherche') msg.textContent = 'Recherche des sources : fédérations, clubs, presse locale…'; }, 4500);
    return E('div', { class: 'cba-card cba-ia-work' },
      E('div', { class: 'cba-ia-spin', 'aria-hidden': 'true' }),
      E('ol', { class: 'cba-ia-steps' }, etapes.map(function (e) { var fait = W.etape === 'rediger' && e[0] === 'recherche'; return E('li', { class: fait ? 'ok' : W.etape === e[0] ? 'on' : '' }, (fait ? '✓ ' : W.etape === e[0] ? '● ' : '○ ') + e[1]); })),
      msg, E('p', { class: 'cba-ia-aide' }, 'Gardez cette fenêtre ouverte. Rien n’est publié : vous validerez tout à l’étape suivante.'));
  }
  function lancer() {
    if (W.notes.trim().length < 10 && !W.photos.length) { W.err = 'ajoutez des photos ou quelques lignes de notes.'; rendre(); return; }
    W.err = ''; W.phase = 'travail'; W.etape = W.recherche ? 'recherche' : 'rediger'; W.cout = 0; rendre();
    var clubs = clubsDuSite();
    var choisis = W.clubs.map(function (id) { return clubs.filter(function (c) { return c.id === id; })[0]; }).filter(Boolean);
    var base = { cible: W.gz ? 'gazette' : 'article', notes: W.notes, angle: W.angle, sport: W.sport,
      clubs: (choisis.length ? choisis : clubs).slice(0, 40).map(function (c) { return { id: c.id, name: c.name + (c.sport ? ' (' + c.sport + (c.city ? ', ' + c.city : '') + ')' : '') }; }) };
    var etape1 = W.recherche ? appel(Object.assign({ action: 'recherche' }, base)).then(function (r) { W.res = r || { dossier: '', sources: [] }; W.cout += Number(r && r.cout_eur) || 0; }, function (e) { W.res = { dossier: '', sources: [], echec: (e && e.message) || 'recherche impossible' }; }) : Promise.resolve(W.res = null);
    etape1.then(function () {
      if (!W) return;
      W.etape = 'rediger'; rendre();
      return rediger(base);
    }).catch(function (e) { if (!W) return; W.phase = 'saisie'; W.err = (e && e.message) || 'erreur inconnue'; clearInterval(fermer.t); rendre(); });
  }
  function rediger(base, retouche) {
    var photos = W.photos.map(function (p) { return { data: versionEnvoi(p), type: 'image/jpeg', nom: p.nom, w: p.w, h: p.h }; });
    return appel(Object.assign({ action: 'rediger', photos: photos, ordre: W.ordre, format: W.format, mots: W.mots, carton: W.carton, signes: W.signes,
      dossier: W.res && W.res.dossier || '', sources: W.res && W.res.sources || [], retouche: retouche || undefined, precedent: retouche ? W.brut : undefined }, base)).then(function (r) {
      if (!W) return;
      if (!r || !r.article) throw new Error('réponse vide, réessayez.');
      W.art = r.article; W.brut = r.brut || JSON.stringify(r.article); W.cout += Number(r.cout_eur) || 0;
      preparerPhotos(); W.phase = 'proposition'; W.retouche = ''; clearInterval(fermer.t);
      W.notif.titre = (W.art.notification && W.art.notification.titre) || W.art.titre || '';
      W.notif.texte = (W.art.notification && W.art.notification.texte) || W.art.chapeau || '';
      rendre(); if (box) box.scrollTop = 0;
    });
  }
  // Proposition de l'IA pour chaque photo → état de validation (chaque recadrage est soumis à l'administrateur)
  function preparerPhotos() {
    var props = Array.isArray(W.art.photos) ? W.art.photos : [];
    var une = Number(W.art.photo_une) || 0;
    W.etat = {};
    W.photos.forEach(function (p, i) {
      var n = i + 1, ph = props.filter(function (x) { return Number(x.n) === n; })[0] || { n: n, role: 'texte', legende: '', alt: '', format: 'orig', centre_x: 0.5, centre_y: 0.5, zoom: 1, raison: '' };
      if (n === une) ph.role = 'une'; else if (ph.role === 'une') ph.role = 'texte';
      if (W.gz && ph.role === 'texte') { ph.role = 'ecartee'; ph.raison = ph.raison || 'Une seule photo par page de la Gazette.'; }
      if (W.gz && ph.role === 'une' && ph.format === '16:9' && W.carton === 'portrait') ph.format = '3:4';
      W.etat[n] = { ph: ph, statut: ph.role === 'ecartee' ? 'ecartee' : 'propose', legende: ph.legende || '', alt: ph.alt || '', apercu: apercuCadre(p, ph), fichier: null };
    });
  }

  // ---------- 3. La proposition, soumise à validation ----------
  function vueProposition() {
    var a = W.art, out = [];
    var aValider = Object.keys(W.etat).filter(function (n) { return W.etat[n].statut === 'propose'; }).length;
    out.push(E('div', { class: 'cba-ia-bar' },
      E('span', {}, E('b', {}, 'Proposition de l’IA'), ' · à relire et valider · coût de cette rédaction : ' + eur(W.cout)),
      W.res && W.res.echec ? E('span', { style: 'color:var(--danger,#c22)' }, ' · recherche web indisponible (' + W.res.echec + ')') : null));

    // Aperçu de l'article tel que le lecteur le verra
    out.push(W.gz ? apercuGazette(a) : apercuArticle(a));

    // Photos et recadrages
    if (W.photos.length) out.push(E('div', { class: 'cba-card' },
      E('div', { class: 'cba-row', style: 'justify-content:space-between' }, E('div', { class: 'cba-lbl', style: 'margin:0' }, 'Images et recadrages proposés · ' + (aValider ? aValider + ' à valider' : 'tout est validé')),
        aValider ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { Object.keys(W.etat).forEach(function (n) { if (W.etat[n].statut === 'propose') W.etat[n].statut = 'valide'; }); rendre(); } }, 'Tout valider') : null),
      E('div', { class: 'cba-ia-ph' }, W.photos.map(function (p, i) { return cartePhoto(p, i + 1); }))));

    // Sources, points à vérifier, note
    var srcs = (a.sources_utilisees || []).map(function (s) { var x = W.res && W.res.sources && W.res.sources[Number(s.numero) - 1]; return x ? { url: x.url, titre: x.titre, apport: s.apport } : null; }).filter(Boolean);
    out.push(E('div', { class: 'cba-card' },
      E('div', { class: 'cba-lbl', style: 'margin-top:0' }, 'Sources utilisées (' + srcs.length + ')'),
      srcs.length ? E('ul', { class: 'cba-ia-src' }, srcs.map(function (s) { return E('li', {}, lien(s.url, s.titre), s.apport ? E('span', {}, ' · ' + s.apport) : null); }))
        : E('p', { class: 'cba-ia-aide', style: 'margin:0' }, W.recherche ? 'Aucune information du web n’a été retenue : l’article repose sur vos notes et vos photos.' : 'Pas de recherche web : l’article repose sur vos notes et vos photos.'),
      (a.a_verifier || []).length ? [E('div', { class: 'cba-lbl' }, 'À vérifier avant de publier'), E('ul', { class: 'cba-ia-verif' }, a.a_verifier.map(function (t) { return E('li', {}, t); }))] : null,
      a.note_redaction ? [E('div', { class: 'cba-lbl' }, 'Les choix de l’IA'), E('p', { style: 'margin:0;line-height:1.5' }, a.note_redaction)] : null));

    // Notification à la publication
    if (!W.gz) {
      var n = W.notif;
      var ti = E('input', { class: 'cba-in', maxlength: '80', oninput: function (e) { n.titre = e.target.value; } }); ti.value = n.titre;
      var te = E('textarea', { class: 'cba-in', rows: '2', maxlength: '200', oninput: function (e) { n.texte = e.target.value; } }); te.value = n.texte;
      out.push(E('div', { class: 'cba-card' }, E('div', { class: 'cba-lbl', style: 'margin-top:0' }, 'Notification aux abonnés, à la publication'),
        E('div', { class: 'cba-row' },
          [['tous', 'Tous ceux qui acceptent les articles'], ['suivis', 'Seulement ceux qui suivent ces clubs ou cette discipline'], ['non', 'Ne prévenir personne']].map(function (c) {
            var on = c[0] === 'non' ? !n.envoyer : n.envoyer && n.public === c[0];
            return E('label', { class: 'cba-radio' }, E('input', { type: 'radio', name: 'ia-notif', checked: on || null, onchange: function () { if (c[0] === 'non') n.envoyer = false; else { n.envoyer = true; n.public = c[0]; } rendre(); } }), c[1]);
          })),
        n.envoyer ? [E('label', { class: 'cba-lbl' }, 'Titre de la notification'), ti, E('label', { class: 'cba-lbl' }, 'Texte'), te,
          E('p', { class: 'cba-ia-aide' }, 'Elle part au moment où l’article est publié (« En ligne dès l’enregistrement »), une seule fois. Chaque abonné a aussi son choix dans Mon espace : tous les articles, seulement ses clubs, ou aucun.')] : null));
    }

    // Retouche et validation
    var ret = E('textarea', { class: 'cba-in', rows: '2', placeholder: 'Ex. : plus court, insiste sur la coach, enlève la deuxième citation, titre plus sobre…', oninput: function (e) { W.retouche = e.target.value; } }); ret.value = W.retouche;
    out.push(E('div', { class: 'cba-card' }, E('div', { class: 'cba-lbl', style: 'margin-top:0' }, 'Demander une retouche à l’IA'), ret,
      E('div', { class: 'cba-row', style: 'margin-top:.5rem' },
        E('button', { type: 'button', class: 'cba-btn sm', onclick: retoucher }, 'Retoucher la proposition'),
        E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { if (!confirm('Revenir à vos notes ? La proposition actuelle sera remplacée.')) return; W.phase = 'saisie'; W.art = null; rendre(); } }, '← Modifier mes notes et relancer'))));

    out.push(E('div', { class: 'cba-ia-fin' },
      aValider ? E('p', { class: 'cba-ia-aide', style: 'margin:0 0 .5rem' }, 'Validez ou ajustez d’abord ' + aValider + ' recadrage' + (aValider > 1 ? 's' : '') + ' (ou « Tout valider »).') : null,
      E('button', { type: 'button', class: 'cba-btn pri', disabled: aValider ? true : null, onclick: accepter }, W.gz ? 'Ajouter la page au chemin de fer (à relire)' : 'Créer le brouillon et l’ouvrir dans l’éditeur'),
      E('p', { class: 'cba-ia-aide', style: 'margin:.5rem 0 0' }, W.gz ? 'La page reste non publiée tant que vous n’avez pas cliqué « Enregistrer et publier ».' : 'L’article est créé en Brouillon (invisible sur le site). Vous le relisez, le modifiez si besoin, puis choisissez « En ligne dès l’enregistrement ».')));
    return out;
  }
  function retoucher() {
    if (!W.retouche.trim()) { toast('Écrivez la retouche voulue', true); return; }
    var clubs = clubsDuSite();
    var choisis = W.clubs.map(function (id) { return clubs.filter(function (c) { return c.id === id; })[0]; }).filter(Boolean);
    var base = { cible: W.gz ? 'gazette' : 'article', notes: W.notes, angle: W.angle, sport: W.sport, clubs: (choisis.length ? choisis : clubs).slice(0, 40).map(function (c) { return { id: c.id, name: c.name }; }) };
    var demande = W.retouche.trim();
    W.phase = 'travail'; W.etape = 'rediger'; rendre();
    rediger(base, demande).catch(function (e) { if (!W) return; W.phase = 'proposition'; clearInterval(fermer.t); rendre(); toast((e && e.message) || 'Retouche impossible', true); });
  }
  function figure(n, avecLegende) {
    var st = W.etat[n]; if (!st || st.statut === 'ecartee') return null;
    return E('figure', { class: 'cba-ia-fig' }, E('img', { src: st.apercu, alt: st.alt }), avecLegende && st.legende ? E('figcaption', {}, st.legende) : null);
  }
  function apercuArticle(a) {
    var une = Object.keys(W.etat).filter(function (n) { return W.etat[n].ph.role === 'une' && W.etat[n].statut !== 'ecartee'; })[0];
    var corps = String(a.corps || '').split(/\n\s*\n/).map(function (bloc) { return bloc.trim(); }).filter(Boolean);
    var mots = String(a.corps || '').replace(/\[\[photo:\d+\]\]/g, '').replace(/[#>*-]/g, ' ').split(/\s+/).filter(Boolean).length;
    var html = [];
    corps.forEach(function (b) {
      var ph = b.match(/^\[\[photo:(\d+)\]\]$/);
      if (ph) { var f = figure(Number(ph[1]), true); if (f) html.push(f); return; }
      if (/^##\s+/.test(b)) { html.push(E('h2', {}, b.replace(/^##\s+/, ''))); return; }
      if (/^>\s*/.test(b)) { html.push(E('blockquote', {}, b.replace(/^>\s*/, ''))); return; }
      if (/^[-•]\s+/m.test(b)) { html.push(E('ul', {}, b.split('\n').map(function (l) { return E('li', {}, l.replace(/^[-•]\s+/, '').replace(/\*\*/g, '')); }))); return; }
      html.push(E('p', {}, b.replace(/\*\*/g, '')));
    });
    return E('article', { class: 'cba-card cba-ia-prev' },
      E('div', { class: 'cba-ia-kick' }, [a.surtitre, a.discipline && String(a.surtitre || '').toLowerCase().indexOf(String(a.discipline).toLowerCase()) < 0 ? a.discipline : '', mots + ' mots · ' + Math.max(1, Math.round(mots / 220)) + ' min'].filter(Boolean).join(' · ')),
      E('h1', {}, a.titre), E('p', { class: 'dek' }, a.chapeau),
      une ? figure(Number(une), true) : null,
      (a.points_cles || []).length ? E('ul', { class: 'pts' }, a.points_cles.map(function (p) { return E('li', {}, p); })) : null,
      html);
  }
  function apercuGazette(a) {
    var g = a.gazette || {}, une = Object.keys(W.etat).filter(function (n) { return W.etat[n].ph.role === 'une' && W.etat[n].statut !== 'ecartee'; })[0];
    var c = CARTONS.filter(function (x) { return x[0] === W.carton; })[0];
    var paras = (g.paragraphes || []).filter(Boolean);
    var signes = [a.chapeau].concat(paras, (g.questions || []).map(function (q) { return q.q + q.a; })).join(' ').length;
    return E('article', { class: 'cba-card cba-ia-prev cba-ia-gz' },
      E('div', { class: 'cba-ia-kick' }, 'Gazette · carton « ' + (c ? c[1] : W.carton) + ' » · ' + (a.rubrique || '') + ' · ' + signes + ' signes'),
      E('h1', {}, a.titre_court || a.titre), g.sous_titre ? E('p', { class: 'gz-st' }, g.sous_titre) : null,
      E('p', { class: 'dek' }, a.chapeau), une ? figure(Number(une), true) : null,
      W.carton === 'portrait' ? [E('p', {}, E('b', {}, g.nom), g.nom ? ' · ' : '', a.discipline), g.phrase_forte ? E('blockquote', {}, g.phrase_forte) : null] : null,
      W.carton === 'qa' ? [E('p', {}, E('b', {}, g.qui), g.fonction ? ' · ' + g.fonction : ''), (g.questions || []).map(function (q) { return [E('h2', {}, q.q), E('p', {}, q.a)]; })] : null,
      paras.map(function (t) { return E('p', {}, t); }),
      g.citation && W.carton !== 'portrait' ? E('blockquote', {}, g.citation + (g.citation_auteur ? ' — ' + g.citation_auteur : '')) : null,
      (g.reperes || []).length && W.carton === 'portrait' ? E('ul', { class: 'pts' }, g.reperes.map(function (r) { return E('li', {}, E('b', {}, r.h), ' ' + r.t); })) : null,
      (g.en_bref || []).length && W.carton === 'story' ? E('ul', { class: 'pts' }, g.en_bref.map(function (r) { return E('li', {}, E('b', {}, r.h), ' ' + r.t); })) : null,
      (g.carte || []).length && W.carton === 'qa' ? E('ul', { class: 'pts' }, g.carte.map(function (r) { return E('li', {}, E('b', {}, r.k + ' : '), r.v); })) : null);
  }
  function cartePhoto(p, n) {
    var st = W.etat[n], ph = st.ph;
    var etiquette = st.statut === 'ecartee' ? ['Écartée', '#7a5208'] : st.statut === 'propose' ? ['À valider', '#1d4ed8'] : st.statut === 'sans' ? ['Validée · photo entière', '#11583f'] : st.statut === 'ajuste' ? ['Validée · ajustée par vous', '#11583f'] : ['Validée', '#11583f'];
    var leg = E('input', { class: 'cba-in', value: st.legende, placeholder: 'Légende', oninput: function (e) { st.legende = e.target.value; } });
    var alt = E('input', { class: 'cba-in', value: st.alt, placeholder: 'Description pour les malvoyants', oninput: function (e) { st.alt = e.target.value; } });
    var ajuster = function () {
      var crop = O().cropImage; if (!crop) return;
      crop(p.file, { ratio: ph.format === 'orig' ? 'orig' : ph.format, centre: { x: ph.centre_x, y: ph.centre_y, zoom: ph.zoom } }).then(function (f) {
        if (!f || !W) return;
        st.fichier = f; st.statut = 'ajuste';
        var u = URL.createObjectURL(f); var im = new Image(); im.onload = function () { var cv = document.createElement('canvas'), r = Math.min(1, 640 / im.naturalWidth); cv.width = Math.round(im.naturalWidth * r); cv.height = Math.round(im.naturalHeight * r); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); st.apercu = cv.toDataURL('image/jpeg', 0.8); URL.revokeObjectURL(u); rendre(); }; im.src = u;
      });
    };
    return E('div', { class: 'cba-ia-pc' + (st.statut === 'ecartee' ? ' off' : '') },
      E('div', { class: 'cba-ia-pc-img' }, E('img', { src: st.statut === 'ecartee' ? p.url : st.apercu, alt: '' }), E('span', { class: 'n' }, 'n°' + n)),
      E('div', { class: 'cba-ia-pc-b' },
        E('div', {}, E('b', { style: 'color:' + etiquette[1] }, etiquette[0]), ' · ' + (ROLE[ph.role] || '') + (ph.role !== 'ecartee' && st.statut !== 'sans' && st.statut !== 'ajuste' ? ' · ' + (ph.format === 'orig' ? 'format d’origine' : ph.format) + (Number(ph.zoom) > 1.05 ? ', resserré ×' + String(Math.round(ph.zoom * 10) / 10).replace('.', ',') : '') : '')),
        ph.raison ? E('p', { class: 'cba-ia-aide', style: 'margin:.2rem 0 .3rem' }, ph.raison) : null,
        st.statut !== 'ecartee' ? [leg, alt] : null,
        E('div', { class: 'cba-row', style: 'margin-top:.35rem' },
          st.statut === 'ecartee'
            ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { st.statut = 'propose'; if (ph.role === 'ecartee') ph.role = W.gz ? 'une' : 'texte'; if (W.gz) Object.keys(W.etat).forEach(function (k) { if (Number(k) !== n && W.etat[k].ph.role === 'une') { W.etat[k].ph.role = 'ecartee'; W.etat[k].statut = 'ecartee'; } }); rendre(); } }, W.gz ? 'Prendre cette photo' : 'Reprendre cette photo')
            : [st.statut === 'propose' ? E('button', { type: 'button', class: 'cba-btn sm pri', onclick: function () { st.statut = 'valide'; rendre(); } }, '✓ Valider le recadrage') : null,
              E('button', { type: 'button', class: 'cba-btn sm', onclick: ajuster }, 'Ajuster'),
              E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { st.statut = 'sans'; st.fichier = p.file; st.apercu = p.url; rendre(); } }, 'Photo entière'),
              !W.gz && ph.role === 'texte' ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { Object.keys(W.etat).forEach(function (k) { if (W.etat[k].ph.role === 'une') W.etat[k].ph.role = 'texte'; }); ph.role = 'une'; rendre(); } }, 'Mettre en une') : null,
              E('button', { type: 'button', class: 'cba-btn sm dan', onclick: function () { st.statut = 'ecartee'; rendre(); } }, 'Écarter')])));
  }

  // ---------- 4. Validation : envoi des photos, puis brouillon ----------
  function accepter() {
    var bouton = box.querySelector('.cba-ia-fin .cba-btn.pri'); if (bouton) { bouton.disabled = true; bouton.textContent = 'Envoi des photos…'; }
    var up = O().uploadFile;
    var urls = {};
    var gardees = W.photos.map(function (p, i) { return { p: p, n: i + 1, st: W.etat[i + 1] }; }).filter(function (x) { return x.st && x.st.statut !== 'ecartee' && (!W.gz || x.st.ph.role === 'une'); });
    var chaine = Promise.resolve();
    gardees.forEach(function (x) {
      chaine = chaine.then(function () { return x.st.fichier ? x.st.fichier : fichierCadre(x.p, x.st.ph); }).then(function (f) { return up ? up(f) : Promise.reject(new Error('Envoi des images indisponible')); }).then(function (u) { urls[x.n] = u; });
    });
    chaine.then(function () {
      if (!W) return;
      if (W.gz) livrerPage(urls); else livrerArticle(urls);
    }, function (e) { toast((e && e.message) || 'Envoi des photos impossible', true); if (bouton) { bouton.disabled = false; bouton.textContent = 'Réessayer'; } });
  }
  function nettoyer(t) { return String(t || '').replace(/\[\[|\]\]/g, '').replace(/[\[\]()]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function livrerArticle(urls) {
    var a = W.art, une = Object.keys(W.etat).filter(function (n) { return W.etat[n].ph.role === 'une' && urls[n]; })[0];
    var place = {};
    var corps = String(a.corps || '').replace(/^\[\[photo:(\d+)\]\]\s*$/gm, function (m, n) {
      if (!urls[n] || String(n) === String(une) || place[n]) return '';
      place[n] = 1; return '![' + nettoyer(W.etat[n].legende) + '](' + urls[n] + ')';
    });
    // Photos gardées que l'IA n'a pas placées : à la fin, l'administrateur les déplace s'il veut
    Object.keys(urls).forEach(function (n) { if (!place[n] && String(n) !== String(une)) corps += '\n\n![' + nettoyer(W.etat[n].legende) + '](' + urls[n] + ')'; });
    var srcs = (a.sources_utilisees || []).map(function (s) { return W.res && W.res.sources && W.res.sources[Number(s.numero) - 1]; }).filter(Boolean);
    if (srcs.length) corps += '\n\n*Sources : ' + srcs.map(function (s) { return nettoyer(s.titre); }).join(' ; ') + '.*';
    corps = corps.replace(/\n{3,}/g, '\n\n').trim();
    var clubsOk = clubsDuSite().map(function (c) { return c.id; });
    var donnees = {
      format: FORMATS.some(function (f) { return f[0] === W.format; }) ? W.format : 'article',
      title: String(a.titre || '').slice(0, 120), dek: a.chapeau || '', body: corps,
      img: une ? urls[une] : '', alt: une ? W.etat[une].alt || W.etat[une].legende : '', credit: une ? 'Casa Besports' : '',
      sport: W.sport || a.discipline || '', tag: a.rubrique || a.surtitre || '', clubs: (a.clubs || []).concat(W.clubs).filter(function (c, i, t) { return clubsOk.indexOf(c) >= 0 && t.indexOf(c) === i; }),
      points: (a.points_cles || []).slice(0, 3), premium: !!W.premium,
      notif: { envoyer: !!W.notif.envoyer, public: W.notif.public, titre: W.notif.titre.trim().slice(0, 80), texte: W.notif.texte.trim().slice(0, 200) },
      ia: { le: new Date().toISOString(), sources: srcs, aVerifier: (a.a_verifier || []).slice(0, 12), titreCourt: a.titre_court || '', cout: Math.round(W.cout * 100) / 100 }
    };
    var cb = W.opts.onArticle; fermer();
    if (cb) cb(donnees);
    toast('Brouillon créé : relisez-le, puis publiez');
  }
  function livrerPage(urls) {
    var a = W.art, g = a.gazette || {}, n = Object.keys(urls)[0], st = n ? W.etat[n] : null;
    var page = { sec: W.carton === 'portrait' || W.carton === 'qa' ? 'Les gens' : W.carton === 'story' ? 'Le territoire' : 'À la une', kind: W.carton,
      title: String(a.titre_court || a.titre || '').slice(0, 60), script: g.sous_titre || '', img: n ? urls[n] : '', imgCap: st ? st.legende : '',
      imgFormat: st ? (st.statut === 'sans' || st.statut === 'ajuste' ? 'libre' : GZ_FORMAT[st.ph.format] || 'auto') : 'auto' };
    var paras = (g.paragraphes || []).filter(Boolean).map(function (t) { return { t: t }; });
    if (W.carton === 'article') Object.assign(page, { rubric: a.rubrique || '', kicker: a.chapeau || '', paras: paras.length ? paras : [{ t: '' }], quote: g.citation || '', quoteBy: g.citation_auteur || '' });
    if (W.carton === 'portrait') Object.assign(page, { rubric: 'Le visage du Cotentin', name: g.nom || '', sport: a.discipline || W.sport || '', text: [a.chapeau].concat((g.paragraphes || []).filter(Boolean)).join('\n\n'), tagline: g.phrase_forte || '', cols3: (g.reperes || []).slice(0, 3).map(function (r) { return { h: r.h, t: r.t }; }), mise: 'droite' });
    if (W.carton === 'story') Object.assign(page, { rubric: 'L’histoire', lead: a.chapeau || '', paras: paras.length ? paras : [{ t: '' }], quote: g.citation || '', enbref: (g.en_bref || []).slice(0, 4).map(function (r) { return { h: r.h, t: r.t }; }) });
    if (W.carton === 'qa') Object.assign(page, { rubric: 'Dans le vestiaire', who: g.qui || '', whoSub: g.fonction || '', quote: g.citation || '', card: (g.carte || []).slice(0, 5).map(function (r) { return { k: r.k, v: r.v }; }), qs: (g.questions || []).slice(0, 4).map(function (q, i) { return { n: String(i + 1), q: q.q, a: q.a }; }) });
    var cb = W.opts.onPage; fermer();
    if (cb) cb(page, { aVerifier: a.a_verifier || [] });
    toast('Page ajoutée au chemin de fer : relisez-la, puis publiez');
  }

  // ---------- styles (thème BE+ de l'espace admin) ----------
  var css = document.createElement('style');
  css.textContent =
    '#cba .cba-ia-m>div.cba-ia{max-width:980px;max-height:92vh;padding:1.1rem 1.1rem 1.4rem;border-top:4px solid var(--co,#f2b33d)}' +
    '#cba .cba-ia-eb{font-family:var(--cf);font-weight:700;font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:var(--co,#f2b33d)}' +
    '#cba .cba-ia-t{font-family:var(--cf);font-weight:800;font-size:clamp(1.3rem,3.4vw,1.8rem);line-height:1.05;display:block;margin-top:.15rem}' +
    '#cba .cba-ia .cba-card{padding:.9rem;margin:0 0 .8rem}' +
    '#cba .cba-ia-aide{font-size:13px;color:var(--text-2,#555);line-height:1.45;margin:.4rem 0 0}' +
    '#cba .cba-ia-cout{font-size:13px;font-weight:700;margin:0 0 .6rem;color:var(--text-2)}' +
    '#cba .cba-ia-drop{border:2px dashed var(--line-2,#b4c6c4);padding:1.1rem;display:flex;flex-direction:column;gap:.25rem;align-items:center;text-align:center;cursor:pointer;background:var(--bg)}' +
    '#cba .cba-ia-drop strong{font-family:var(--cf);font-size:15px;letter-spacing:.06em;text-transform:uppercase}#cba .cba-ia-drop span{font-size:13px;color:var(--text-2)}' +
    '#cba .cba-ia-drop.on,#cba .cba-ia-drop:hover{border-color:var(--co,#f2b33d)}' +
    '#cba .cba-ia-vig{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:.5rem;margin-top:.6rem}' +
    '#cba .cba-ia-vig figure{margin:0;border:1px solid var(--line);background:var(--surface)}#cba .cba-ia-vig img{width:100%;aspect-ratio:4/3;object-fit:cover;display:block}' +
    '#cba .cba-ia-vig figcaption{font-size:11.5px;padding:.25rem .35rem 0}#cba .cba-ia-vig-b{display:flex;gap:.2rem;padding:.3rem}#cba .cba-ia-vig-b .cba-btn{flex:1;padding:.2rem;min-height:32px}' +
    '#cba .cba-ia-clubs{max-height:150px;overflow:auto}#cba .cba-ia-mots{display:inline-flex;align-items:center;gap:.35rem;font-size:13px}' +
    '#cba .cba-ia-go{position:sticky;bottom:-1.4rem;background:var(--bg);padding:.7rem 0 .2rem;border-top:1px solid var(--line)}' +
    '#cba .cba-ia-work{text-align:center;padding:2rem 1rem!important}#cba .cba-ia-spin{width:46px;height:46px;margin:0 auto 1rem;border:4px solid var(--line);border-top-color:var(--co,#f2b33d);border-radius:50%;animation:cbaia 1s linear infinite}' +
    '@keyframes cbaia{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){#cba .cba-ia-spin{animation:none}}' +
    '#cba .cba-ia-steps{list-style:none;padding:0;margin:0 auto .8rem;display:inline-flex;flex-direction:column;gap:.35rem;text-align:left;font-weight:700}#cba .cba-ia-steps li{color:var(--muted)}#cba .cba-ia-steps li.on{color:var(--ink)}#cba .cba-ia-steps li.ok{color:#11583f}' +
    '#cba .cba-ia-msg{font-family:var(--cf);font-size:1.05rem;margin:.2rem 0}' +
    '#cba .cba-ia-bar{display:flex;flex-wrap:wrap;gap:.3rem;align-items:center;background:var(--cn,#10283a);color:#fff;padding:.55rem .8rem;margin:0 0 .8rem;font-size:13.5px}#cba .cba-ia-bar b{color:var(--co,#f2b33d)}' +
    '#cba .cba-ia-prev{font-size:16.5px;line-height:1.62;padding:1.2rem!important}#cba .cba-ia-prev h1{font-family:var(--cf);font-size:clamp(1.6rem,4vw,2.3rem);line-height:1.05;margin:.3rem 0 .6rem;letter-spacing:-.01em}' +
    '#cba .cba-ia-prev .dek{font-size:1.12rem;font-weight:600;line-height:1.45}#cba .cba-ia-prev h2{font-family:var(--cf);font-size:1.25rem;margin:1.3rem 0 .3rem}' +
    '#cba .cba-ia-prev blockquote{margin:1rem 0;padding:.2rem 0 .2rem 1rem;border-left:4px solid var(--co,#f2b33d);font-size:1.15rem;font-weight:600}' +
    '#cba .cba-ia-prev .pts{background:var(--bg);padding:.7rem .7rem .7rem 1.6rem;font-size:15px}#cba .cba-ia-prev .gz-st{font-style:italic;color:var(--text-2);margin:-.3rem 0 .6rem}' +
    '#cba .cba-ia-kick{font-family:var(--cf);font-weight:700;font-size:11.5px;letter-spacing:.14em;text-transform:uppercase;color:var(--text-2)}' +
    '#cba .cba-ia-fig{margin:1rem 0}#cba .cba-ia-fig img{width:100%;display:block}#cba .cba-ia-fig figcaption{font-size:13px;color:var(--text-2);padding-top:.3rem}' +
    '#cba .cba-ia-ph{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:.7rem;margin-top:.6rem}' +
    '#cba .cba-ia-pc{border:1px solid var(--line);background:var(--bg);display:flex;flex-direction:column}#cba .cba-ia-pc.off{opacity:.7}' +
    '#cba .cba-ia-pc-img{position:relative;background:#111;display:flex;align-items:center;justify-content:center;min-height:120px}#cba .cba-ia-pc-img img{max-width:100%;max-height:220px;display:block}' +
    '#cba .cba-ia-pc-img .n{position:absolute;left:.4rem;top:.4rem;background:var(--cn,#10283a);color:var(--co,#f2b33d);font-weight:800;font-size:12px;padding:.1rem .4rem}' +
    '#cba .cba-ia-pc-b{padding:.6rem;font-size:13.5px;display:flex;flex-direction:column;gap:.3rem}#cba .cba-ia-pc-b .cba-in{min-height:38px;padding:.4rem .5rem;font-size:14px}' +
    '#cba .cba-ia-src,#cba .cba-ia-verif{margin:0;padding-left:1.2rem;line-height:1.5;font-size:14.5px}#cba .cba-ia-src span{color:var(--text-2)}#cba .cba-ia-verif li::marker{color:var(--co,#f2b33d)}' +
    '#cba .cba-ia-fin{position:sticky;bottom:-1.4rem;background:var(--bg);padding:.8rem 0 .3rem;border-top:2px solid var(--co,#f2b33d)}' +
    '@media (max-width:600px){#cba .cba-ia-m{padding:0}#cba .cba-ia-m>div.cba-ia{max-height:100vh;height:100%;padding:.9rem .8rem calc(1.4rem + env(safe-area-inset-bottom,0px))}#cba .cba-ia-prev{font-size:16px}}';
  document.head.appendChild(css);

  window.CasaRedacIA = { ouvrir: ouvrir, fermer: fermer };
})();
