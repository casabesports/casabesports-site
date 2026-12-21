/* BE+ Cloud — l'espace de stockage personnel de chaque abonné, rattaché à « Ma trajectoire ».
 * Chargé à la demande (window.CASA_LIBS.cloud, app.openCloud).
 *
 * Ce qui se passe vraiment :
 *  - les fichiers partent DIRECTEMENT du téléphone ou de l'ordinateur vers l'espace de stockage Cloudflare R2,
 *    avec des liens signés valables quelques minutes donnés par la fonction serveur « cloud » (supabase/functions/cloud) ;
 *  - au-dessus de 32 Mo, le fichier part en morceaux de 16 Mo ou plus, 3 à la fois ; après une coupure (réseau, appli fermée),
 *    on choisit de nouveau le même fichier et le transfert reprend là où il s'était arrêté ;
 *  - la fiche de chaque fichier (classement, étiquettes, partage) est dans Supabase (supabase/cloud.sql) et protégée
 *    côté serveur : personne ne voit les fichiers privés d'un autre compte.
 *
 * Point d'accroche pour l'Analyse vidéo et les autres outils :
 *   window.CasaCloud.enregistrer(blobOuFichier, { nom, categorie, discipline, date_evt, rencontre, source: 'analyse', … })
 *   → Promise({ fichier }) ; ouvre une petite fenêtre de progression ; refuse proprement si l'espace n'est pas ouvert.
 */
var CasaCloud = (function () {
  'use strict';
  var GO = 1073741824, MO = 1048576;
  // Version anglaise : dates, nombres et unités (GB, MB) suivent la langue du site ; les textes passent par contenus/anglais.js
  var EN = !!(window.CasaLang && window.CasaLang.lang === 'en'), LOC = EN ? 'en-GB' : 'fr-FR', U = EN ? ['GB', 'MB', 'KB'] : ['Go', 'Mo', 'ko'];
  var CAT = [['match', 'Match complet'], ['entrainement', 'Entraînement'], ['compilation', 'Compilation'], ['sequence', 'Séquence de performance'], ['analyse', 'Analyse vidéo'], ['photo', 'Photo'], ['stats', 'Statistiques'], ['pdf', 'Document PDF'], ['cv', 'CV sportif'], ['programme', 'Programme d’entraînement'], ['rapport', 'Rapport de progression'], ['article', 'Article (presse, BE+)'], ['lien', 'Lien (vidéo en ligne, page…)'], ['autre', 'Autre']];
  var VIS = [
    ['prive', 'Privé', 'Vous seul.'],
    ['entraineur', 'Mon entraîneur', 'Les personnes que vous choisissez par leur nom (entraîneur, préparateur, parent…).'],
    ['club', 'Mon club', 'Les encadrants et le correspondant du club dont vous êtes membre validé dans le Vestiaire.'],
    ['recruteur', 'Un recruteur autorisé', 'Seulement les recruteurs vérifiés par BE+ que vous choisissez.'],
    ['lien', 'Lien temporaire', 'Toute personne qui a le lien, jusqu’à sa date de fin. Vous pouvez le retirer à tout moment.'],
    ['public', 'Profil sportif public', 'Les membres BE+ qui consultent votre profil sportif.']
  ];
  // T() : traduit un libellé composé (version anglaise) ; sans effet en français
  function T(s) { return window.CasaLang && window.CasaLang.t ? window.CasaLang.t(s) : s; }
  var LIB_CAT = {}; CAT.forEach(function (c) { LIB_CAT[c[0]] = T(c[1]); });
  var LIB_VIS = {}; VIS.forEach(function (v) { LIB_VIS[v[0]] = T(v[1]); });
  var TKEY = 'cb-cloud-transferts';
  var st = null;          // fenêtre ouverte
  var file = [];          // transferts en cours (partagés entre la fenêtre et enregistrer())

  // ------------------------------------------------------------ outils
  function el(tag, attrs) {
    var e = document.createElement(tag); attrs = attrs || {};
    Object.keys(attrs).forEach(function (k) { var v = attrs[k]; if (v == null || v === false) return;
      if (k === 'class') e.className = v; else if (k === 'html') e.innerHTML = v; else if (k === 'text') e.textContent = v;
      else if (k.slice(0, 2) === 'on' && typeof v === 'function') e.addEventListener(k.slice(2), v); else if (k === 'value') e.value = v; else if (k === 'checked') e.checked = !!v; else e.setAttribute(k, v === true ? '' : v); });
    for (var i = 2; i < arguments.length; i++) add(e, arguments[i]);
    return e;
  }
  function add(e, c) { if (arguments.length > 2) { for (var i = 1; i < arguments.length; i++) add(e, arguments[i]); return; } if (c == null || c === false) return; if (Array.isArray(c)) { c.forEach(function (x) { add(e, x); }); return; } e.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c))); }
  function A() { return window.CasaAuth && window.CasaAuth.on ? window.CasaAuth : null; }
  function moi() { var a = A(); return a && a.user ? a.user.id : null; }
  function db(fn) { return A().db(fn); }
  function appel(body) { return A().appel('cloud', body); }
  function rpc(n, p) { return db(function (c) { return c.rpc(n, p || {}); }); }
  function say(t) { if (st && st.ctx && st.ctx.say) st.ctx.say(t); else if (window.CasaCloudSay) window.CasaCloudSay(t); }
  function taille(o) { o = Number(o) || 0; if (o >= GO) return (o / GO).toLocaleString(LOC, { maximumFractionDigits: o >= 100 * GO ? 0 : 1 }) + ' ' + U[0]; if (o >= MO) return Math.round(o / MO) + ' ' + U[1]; return Math.max(1, Math.round(o / 1024)) + ' ' + U[2]; }
  function dateFr(s, long) { if (!s) return ''; var d = new Date(String(s).length === 10 ? s + 'T12:00:00' : s); if (isNaN(d)) return ''; return d.toLocaleDateString(LOC, long ? { day: 'numeric', month: 'long', year: 'numeric' } : { day: 'numeric', month: 'short', year: 'numeric' }); }
  function duree(s) { s = Math.round(Number(s) || 0); if (!s) return ''; var h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60; return (h ? h + ' h ' + (m < 10 ? '0' : '') + m : m + ':' + (x < 10 ? '0' : '') + x); }
  function saisonDe(s) { var d = s ? new Date(String(s).length === 10 ? s + 'T12:00:00' : s) : new Date(); if (isNaN(d)) d = new Date(); var y = d.getFullYear(); return d.getMonth() >= 6 ? y + '-' + (y + 1) : (y - 1) + '-' + y; }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function sqlManquant(e) { return /cloud_|does not exist|schema cache|PGRST20|42P01|Could not find/i.test(String(e && (e.message || e.code) || e)); }
  function messageErreur(e) { return (e && e.message) || 'Erreur'; }
  function auj() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function telecharger(blob, nom) { var a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = nom; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 3000); }
  function clubsSite() { return (Array.isArray(window.CASA_CLUBS) ? window.CASA_CLUBS : []).filter(function (c) { return c && c.id && c.name; }); }
  function cleTraj() { return (st && st.ctx && st.ctx.cleTraj) || 'cb-trajectoire:compte'; }
  function nomClub(id) { var c = clubsSite().find(function (x) { return x.id === id; }); return c ? c.name : id; }

  // ------------------------------------------------------------ transferts (reprenables)
  function memo() { try { return JSON.parse(localStorage.getItem(TKEY) || '{}') || {}; } catch (e) { return {}; } }
  function memoSet(id, v) { var m = memo(); if (v) m[id] = v; else delete m[id]; try { localStorage.setItem(TKEY, JSON.stringify(m)); } catch (e) {} }
  function memoTrouver(f) { var m = memo(); return Object.keys(m).find(function (id) { var x = m[id]; return x && x.nom === f.name && x.taille === f.size && x.lm === f.lastModified; }) || null; }

  // Envoi d'un bout de fichier avec progression (XHR : fetch ne donne pas la progression d'envoi)
  function put(url, blob, onp, ctrl) {
    return new Promise(function (ok, ko) {
      var x = new XMLHttpRequest(); ctrl.xhr.push(x);
      x.open('PUT', url);
      x.upload.onprogress = function (e) { if (e.lengthComputable && onp) onp(e.loaded); };
      x.onload = function () { ctrl.xhr.splice(ctrl.xhr.indexOf(x), 1); if (x.status >= 200 && x.status < 300) ok(x.getResponseHeader('ETag') || ''); else ko(new Error('Envoi refusé (' + x.status + ')')); };
      x.onerror = function () { ctrl.xhr.splice(ctrl.xhr.indexOf(x), 1); ko(new Error('Connexion interrompue')); };
      x.onabort = function () { ctrl.xhr.splice(ctrl.xhr.indexOf(x), 1); ko(Object.assign(new Error('Pause'), { pause: true })); };
      x.send(blob);
    });
  }
  function attendre(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  // Miniature et caractéristiques (durée, dimensions) lues sur l'appareil, sans rien envoyer
  function analyserFichier(f) {
    var type = f.type || '';
    if (/^video\//.test(type)) return new Promise(function (ok) {
      var v = document.createElement('video'), u = URL.createObjectURL(f), fini = false;
      function fin(r) { if (fini) return; fini = true; try { URL.revokeObjectURL(u); } catch (e) {} ok(r); }
      v.muted = true; v.playsInline = true; v.preload = 'metadata'; v.src = u;
      setTimeout(function () { fin({}); }, 9000);
      v.onerror = function () { fin({}); };
      v.onloadedmetadata = function () { var d = isFinite(v.duration) ? v.duration : 0; v.currentTime = Math.min(Math.max(1, d / 10), Math.max(0, d - 0.1)) || 0.1; };
      v.onseeked = function () {
        var meta = { duree_s: isFinite(v.duration) ? Math.round(v.duration) : null, largeur: v.videoWidth || null, hauteur: v.videoHeight || null };
        image(v, v.videoWidth, v.videoHeight).then(function (b) { meta.mini = b; fin(meta); }, function () { fin(meta); });
      };
    });
    if (/^image\//.test(type) && !/heic|heif/.test(type)) return new Promise(function (ok) {
      var i = new Image(), u = URL.createObjectURL(f);
      i.onload = function () { var meta = { largeur: i.naturalWidth, hauteur: i.naturalHeight }; image(i, i.naturalWidth, i.naturalHeight).then(function (b) { meta.mini = b; URL.revokeObjectURL(u); ok(meta); }, function () { URL.revokeObjectURL(u); ok(meta); }); };
      i.onerror = function () { URL.revokeObjectURL(u); ok({}); };
      i.src = u;
    });
    return Promise.resolve({});
  }
  function image(src, w, h) {
    return new Promise(function (ok, ko) {
      if (!w || !h) { ko(); return; }
      var r = Math.min(1, 480 / Math.max(w, h)), c = document.createElement('canvas');
      c.width = Math.round(w * r); c.height = Math.round(h * r);
      try { c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); c.toBlob(function (b) { if (b) ok(b); else ko(); }, 'image/jpeg', 0.78); } catch (e) { ko(e); }
    });
  }
  function categorieDe(f) {
    var t = f.type || '', n = norm(f.name);
    if (/^image\//.test(t)) return 'photo';
    if (/cv/.test(n) && /pdf|doc/.test(n)) return 'cv';
    if (t === 'application/pdf') return /programme/.test(n) ? 'programme' : /rapport|bilan/.test(n) ? 'rapport' : 'pdf';
    if (/csv|excel|sheet|json/.test(t) || /\.(csv|xlsx?|json)$/.test(n)) return 'stats';
    if (/^video\//.test(t)) return /entrain/.test(n) ? 'entrainement' : /compil|best|meilleur/.test(n) ? 'compilation' : /match|vs|contre/.test(n) ? 'match' : 'autre';
    return 'autre';
  }

  // Un transfert complet. t = { f, meta, etat, envoye, total, ctrl, id }
  function transferer(t, onMaj) {
    var f = t.f; t.ctrl = { xhr: [], pause: false }; t.etat = 'prep'; t.envoye = 0; t.total = f.size; onMaj();
    var reprise = memoTrouver(f);
    var pret = reprise ? appel({ action: 'depot-reprise', id: reprise }).then(function (r) {
      if (r.fini) { memoSet(reprise, null); return null; }
      var m = memo()[reprise] || {}; var etags = m.etags || {};
      // petit fichier (un seul envoi) : on recommence simplement
      if (m.mode === 'simple' || r.simple) { memoSet(reprise, null); return appel({ action: 'depot-annuler', id: reprise }).then(function () { return null; }, function () { return null; }).then(function () { return 'neuf'; }); }
      if (Array.isArray(r.parts)) { etags = {}; r.parts.forEach(function (p) { etags[p.n] = p.etag; }); }
      return { id: reprise, mode: m.mode || 'parts', partie: r.partie || m.partie, etags: etags };
    }, function () { memoSet(reprise, null); return 'neuf'; }) : Promise.resolve(null);

    return pret.then(function (rep) {
      if (rep === null && reprise) { t.deja = true; return null; }
      if (rep && rep !== 'neuf') return rep;
      return analyserFichier(f).then(function (info) {
        t.info = info;
        var meta = Object.assign({ categorie: categorieDe(f), saison: saisonDe(t.meta.date_evt), date_evt: t.meta.date_evt || null }, t.meta, { duree_s: info.duree_s, largeur: info.largeur, hauteur: info.hauteur });
        return appel({ action: 'depot-debut', nom: t.nom || f.name, taille: f.size, mime: f.type || 'application/octet-stream', meta: meta }).then(function (r) {
          var m = { nom: f.name, taille: f.size, lm: f.lastModified, mode: r.mode, partie: r.partie, etags: {}, url: r.url };
          memoSet(r.id, m);
          var mini = info.mini ? appel({ action: 'miniature', id: r.id, taille: info.mini.size }).then(function (x) { return put(x.url, info.mini, null, { xhr: [] }); }).catch(function () {}) : Promise.resolve();
          return mini.then(function () { return { id: r.id, mode: r.mode, partie: r.partie, etags: {}, url: r.url }; });
        });
      });
    }).then(function (job) {
      if (!job) { t.etat = t.deja ? 'fini' : 'erreur'; onMaj(); return null; }
      t.id = job.id; t.etat = 'envoi'; onMaj();
      if (job.mode === 'simple') {
        return envoyerAvecReprises(function () { return put(job.url, f, function (n) { t.envoye = n; onMaj(); }, t.ctrl); }, t)
          .then(function () { return appel({ action: 'depot-fin', id: job.id, parts: [] }); });
      }
      var P = job.partie, n = Math.ceil(f.size / P), restants = [], faits = {};
      for (var i = 1; i <= n; i++) { if (job.etags[i]) faits[i] = 0; else restants.push(i); }
      Object.keys(job.etags).forEach(function (k) { t.envoye += Math.min(P, f.size - (k - 1) * P); });
      var enVol = {}, urls = {};
      function maj() { var x = 0; Object.keys(enVol).forEach(function (k) { x += enVol[k]; }); t.envoyeVol = x; onMaj(); }
      function liens(liste) { return appel({ action: 'depot-urls', id: job.id, parts: liste }).then(function (r) { Object.assign(urls, r.urls || {}); }); }
      function suivant() {
        if (t.ctrl.pause) return Promise.reject(Object.assign(new Error('Pause'), { pause: true }));
        var k = restants.shift(); if (k == null) return Promise.resolve();
        var debut = (k - 1) * P, morceau = f.slice(debut, Math.min(f.size, debut + P));
        var u = urls[k] ? Promise.resolve() : liens([k].concat(restants.slice(0, 19)));
        return u.then(function () {
          return envoyerAvecReprises(function () { enVol[k] = 0; return put(urls[k], morceau, function (b) { enVol[k] = b; maj(); }, t.ctrl); }, t, function () { delete urls[k]; return liens([k]); });
        }).then(function (etag) {
          delete enVol[k]; job.etags[k] = etag; t.envoye += morceau.size; maj();
          var m = memo()[job.id]; if (m) { m.etags = job.etags; memoSet(job.id, m); }
          return suivant();
        });
      }
      return Promise.all([suivant(), suivant(), suivant()]).then(function () {
        if (Object.keys(job.etags).some(function (k) { return !job.etags[k]; })) throw new Error('L’espace de stockage ne renvoie pas l’empreinte des morceaux (réglage CORS « ETag » à faire, voir le guide).');
        return appel({ action: 'depot-fin', id: job.id, parts: Object.keys(job.etags).map(function (k) { return { n: Number(k), etag: job.etags[k] }; }) });
      });
    }).then(function (r) {
      if (t.id) memoSet(t.id, null);
      t.etat = 'fini'; t.envoye = t.total; t.envoyeVol = 0; t.fichier = r && r.fichier; onMaj();
      return r;
    }, function (e) {
      t.envoyeVol = 0;
      if (e && e.pause) { t.etat = 'pause'; onMaj(); return null; }
      t.etat = 'erreur'; t.erreur = messageErreur(e); onMaj(); throw e;
    });
  }
  // 4 essais par morceau, avec une attente qui grandit (réseau mobile instable)
  function envoyerAvecReprises(fn, t, avant) {
    var essai = 0;
    function go() {
      return fn().catch(function (e) {
        if (e && e.pause) throw e;
        if (++essai >= 4) throw e;
        return attendre(1500 * essai * essai).then(function () { if (t.ctrl.pause) throw Object.assign(new Error('Pause'), { pause: true }); return avant ? avant() : null; }).then(go);
      });
    }
    return go();
  }

  // ------------------------------------------------------------ données
  function chargerEtat() {
    return rpc('cloud_etat').then(function (e) { st.etat = e || {}; st.sql = true; }, function (e) { st.etat = { quota: 0, utilise: 0 }; st.sql = !sqlManquant(e); st.erreur = sqlManquant(e) ? null : messageErreur(e); });
  }
  function chargerFichiers() {
    return db(function (c) { return c.from('cloud_fichiers').select('*').eq('user_id', moi()).order('cree_le', { ascending: false }).limit(3000); })
      .then(function (d) { st.fichiers = d || []; chargerMiniatures(st.fichiers); }, function () { st.fichiers = []; });
  }
  function chargerPartages() {
    return db(function (c) { return c.from('cloud_partages').select('fichier_id, role, fin').eq('pour', moi()); }).then(function (p) {
      var ids = (p || []).map(function (x) { return x.fichier_id; });
      if (!ids.length) { st.recus = []; return; }
      return db(function (c) { return c.from('cloud_fichiers').select('*').in('id', ids).neq('user_id', moi()); }).then(function (d) {
        st.recus = d || [];
        var proprio = st.recus.map(function (f) { return f.user_id; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
        chargerMiniatures(st.recus);
        return rpc('cloud_noms', { ids: proprio }).then(function (n) { (n || []).forEach(function (x) { st.noms[x.user_id] = x.nom; }); });
      });
    }).catch(function () { st.recus = []; });
  }
  function chargerMiniatures(liste) {
    var ids = liste.filter(function (f) { return f.miniature && !st.minis[f.id]; }).map(function (f) { return f.id; });
    for (var i = 0; i < ids.length; i += 120) (function (lot) {
      appel({ action: 'miniatures', ids: lot }).then(function (r) { Object.assign(st.minis, (r && r.urls) || {}); if (st) dessiner(); }, function () {});
    })(ids.slice(i, i + 120));
  }
  function chargerTrajectoire() {
    var loc = null; try { loc = JSON.parse(localStorage.getItem(cleTraj()) || 'null'); } catch (e) {}
    st.traj = loc || null;
    return db(function (c) { return c.from('athlete_trajectoire').select('donnees, maj_le').eq('user_id', moi()).maybeSingle(); }).then(function (r) {
      if (r && r.donnees && (!loc || (r.donnees.maj || 0) > (loc.maj || 0))) st.traj = r.donnees;
    }, function () {});
  }
  function tout() {
    st.charge = true;
    return chargerEtat().then(function () {
      if (!st.sql) return;
      appel({ action: 'nettoyer' }).then(function (r) { if (r && r.efface) chargerFichiers().then(dessiner); }, function () {});
      return Promise.all([chargerFichiers(), chargerPartages(), chargerTrajectoire()]);
    }).then(function () { st.charge = false; dessiner(); });
  }
  function majFiche(f, champs) {
    return db(function (c) { return c.from('cloud_fichiers').update(champs).eq('id', f.id).select('*').single(); }).then(function (n) {
      var i = st.fichiers.indexOf(f); if (i >= 0) st.fichiers[i] = n; return n;
    });
  }

  // ------------------------------------------------------------ fenêtre
  function open(ctx, opts) {
    ctx = ctx || {}; opts = opts || {}; css(); if (st) fermer();
    var root = el('div', { id: 'bcl', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'BE+ Cloud, mon espace de stockage' });
    st = { root: root, ctx: ctx, vue: opts.vue || 'fichiers', fichiers: [], recus: [], minis: {}, noms: {}, q: '', f: {}, tri: 'date', charge: true, sel: null, back: document.activeElement, ovf: document.body.style.overflow };
    st.onKey = function (e) { if (e.key === 'Escape') { if (root.querySelector('.bcl-modal')) fermerModal(); else fermer(); } };
    document.addEventListener('keydown', st.onKey); document.body.style.overflow = 'hidden';
    document.body.appendChild(root);
    dessiner();
    if (!A() || !moi()) { st.charge = false; dessiner(); return; }
    tout().then(function () { if (opts.fichier) { var f = st.fichiers.find(function (x) { return x.id === opts.fichier; }); if (f) detail(f); } });
  }
  function fermer() {
    if (!st) return;
    document.removeEventListener('keydown', st.onKey); document.body.style.overflow = st.ovf || ''; st.root.remove();
    var b = st.back; st = null; if (b && b.focus) try { b.focus(); } catch (e) {}
  }
  function aller(v) { st.vue = v; dessiner(); var m = st.root.querySelector('.bcl-main'); if (m) m.scrollTop = 0; }

  function dessiner() {
    if (!st) return;
    var r = st.root, e = st.etat || {}, pos = r.querySelector('.bcl-main') ? r.querySelector('.bcl-main').scrollTop : 0;
    // Une fiche ouverte (fenêtre) reste ouverte quand la liste se redessine derrière
    var ouvertes = Array.prototype.slice.call(r.querySelectorAll(':scope > .bcl-modal'));
    ouvertes.forEach(function (m) { m.remove(); });
    r.innerHTML = '';
    setTimeout(function () { ouvertes.forEach(function (m) { if (st && !m.isConnected) st.root.appendChild(m); }); }, 0);
    add(r, el('header', { class: 'bcl-top' },
      el('div', { class: 'bcl-brand' }, el('span', { class: 'bcl-k' }, 'BE+ · Ma trajectoire'), el('b', null, 'BE+ Cloud')),
      e.quota > 0 ? jaugeMini(e) : null,
      el('button', { type: 'button', class: 'bcl-x', onclick: fermer }, 'Fermer')));
    var actif = e.quota > 0;
    if (A() && moi() && st.sql !== false && !st.charge) add(r, el('nav', { class: 'bcl-tabs', 'aria-label': 'Rubriques' }, [['fichiers', 'Mes fichiers'], ['chrono', 'Chronologie'], ['recus', 'Partagés avec moi'], ['espace', 'Mon espace']].map(function (o) {
      return el('button', { type: 'button', class: 'bcl-tab' + (st.vue === o[0] ? ' is-on' : ''), 'aria-current': st.vue === o[0] ? 'page' : null, onclick: function () { aller(o[0]); } }, o[1] + (o[0] === 'recus' && st.recus.length ? ' (' + st.recus.length + ')' : ''));
    })));
    var main = el('main', { class: 'bcl-main' }), w = el('div', { class: 'bcl-wrap' }); add(main, w); add(r, main);
    if (!A() || !moi()) add(w, vueConnexion());
    else if (st.charge) add(w, el('p', { class: 'bcl-muted', role: 'status' }, 'Ouverture de votre espace…'));
    else if (st.sql === false) add(w, el('div', { class: 'bcl-note' }, el('b', null, 'BE+ Cloud n’est pas encore installé.'), el('p', null, 'Une étape à faire une seule fois par l’administrateur : lancer supabase/cloud.sql puis déployer la fonction « cloud » (guide docs/BE-PLUS-CLOUD.md).')));
    else if (st.vue === 'recus') add(w, vueRecus());
    else if (st.vue === 'espace') add(w, vueEspace());
    else if (st.vue === 'chrono') add(w, chronologie({ d: st.traj, fichiers: st.fichiers, minis: st.minis, ouvrir: detail, sauver: sauverTrajectoire }));
    else if (!actif) add(w, vueDebloquer());
    else add(w, vueFichiers());
    if (file.length) add(r, barreTransferts());
    main.scrollTop = pos;
  }
  function jaugeMini(e) {
    var p = Math.min(100, (e.utilise || 0) / (e.quota || 1) * 100);
    return el('div', { class: 'bcl-jm', title: 'Espace utilisé' }, el('span', null, taille(e.utilise) + ' / ' + taille(e.quota)), el('i', null, el('u', { style: 'width:' + p.toFixed(1) + '%' + (p > 90 ? ';background:#ff8a65' : '') })));
  }

  function vueConnexion() {
    return el('section', { class: 'bcl-hero' }, el('h1', null, 'Vos vidéos et documents de sportif, au même endroit'),
      el('p', null, 'Matchs, entraînements, analyses, photos, CV, statistiques : rangés par saison et par club, reliés à votre trajectoire, partagés seulement avec qui vous voulez.'),
      el('button', { type: 'button', class: 'bcl-btn pri', onclick: function () { fermer(); if (st == null && window.CasaCloudLogin) window.CasaCloudLogin(); } }, 'Me connecter'));
  }

  // ------------------------------------------------------------ débloquer l'espace
  function vueDebloquer() {
    var e = st.etat || {}, w = el('div', { class: 'bcl-stack' });
    if (e.suspendu) add(w, el('div', { class: 'bcl-note bcl-warn' }, el('b', null, 'Votre espace est suspendu.'), e.motif ? el('p', null, e.motif) : null, el('p', null, 'Vos fichiers sont conservés. Écrivez-nous depuis la page Contact pour en parler.')));
    add(w, el('section', { class: 'bcl-hero' },
      el('span', { class: 'bcl-k' }, 'Votre espace personnel'),
      el('h1', null, 'Gardez toute votre carrière, en vidéo'),
      el('p', null, 'Matchs complets, entraînements, compilations, analyses, photos, CV, programmes et rapports : envoyés depuis votre téléphone, votre tablette ou votre ordinateur, rangés automatiquement et reliés à Ma trajectoire.')));
    var opts = el('div', { class: 'bcl-grid2' });
    if (e.essai_possible && !e.suspendu) add(opts, el('div', { class: 'bcl-card' }, el('h3', null, 'Essai gratuit'), el('p', null, (e.essai_go || 5) + ' Go pendant ' + (e.essai_jours || 14) + ' jours, sans carte bancaire. Une seule fois par compte.'),
      el('button', { type: 'button', class: 'bcl-btn pri', onclick: function (ev) { var b = ev.currentTarget; b.disabled = true; rpc('cloud_essai').then(function (x) { st.etat = x; say('Votre essai BE+ Cloud est ouvert.'); dessiner(); }, function (er) { b.disabled = false; say(messageErreur(er)); }); } }, 'Commencer l’essai')));
    add(opts, carteCode());
    add(w, opts);
    add(w, el('h2', { class: 'bcl-h2' }, 'Choisir une capacité'));
    add(w, offres());
    add(w, el('p', { class: 'bcl-muted' }, 'Votre club a pris un pack ? Il vous donne un code à saisir ci-dessus. BE+ peut aussi ouvrir votre espace directement.'));
    return w;
  }
  function carteCode() {
    var inp = el('input', { class: 'bcl-in', placeholder: 'Code promo ou code club', autocomplete: 'off', autocapitalize: 'characters', 'aria-label': 'Code' });
    return el('div', { class: 'bcl-card' }, el('h3', null, 'J’ai un code'), el('p', null, 'Code promotionnel ou code remis par votre club.'),
      el('div', { class: 'bcl-row' }, inp, el('button', { type: 'button', class: 'bcl-btn', onclick: function () {
        var v = inp.value.trim(); if (!v) { inp.focus(); return; }
        rpc('cloud_utiliser_code', { p_code: v }).then(function (x) { st.etat = x; say('Code accepté : votre capacité est de ' + taille(x.quota) + '.'); tout(); }, function (er) { say(messageErreur(er)); });
      } }, 'Valider')));
  }
  function offres() {
    var liste = (Array.isArray(window.CASA_CLOUD_OFFRES) ? window.CASA_CLOUD_OFFRES : []).filter(function (o) { return o && !o.masque; });
    var e = st.etat || {}, q = Number(e.quota || 0);
    var per = st.per || 'mois';
    var w = el('div', { class: 'bcl-stack' });
    add(w, el('div', { class: 'bcl-seg', role: 'group', 'aria-label': 'Paiement' }, [['mois', 'Au mois'], ['an', 'À l’année'], ['achat', 'Achat unique (1 an)']].map(function (p) {
      return el('button', { type: 'button', class: per === p[0] ? 'is-on' : '', 'aria-pressed': String(per === p[0]), onclick: function () { st.per = p[0]; dessiner(); } }, p[1]);
    })));
    add(w, el('div', { class: 'bcl-offres' }, liste.map(function (o) {
      var prix = o.surDevis ? null : Number(o[per] || 0), dispo = o.surDevis || prix > 0;
      var deja = q > 0 && Number(o.go) * GO <= q && !o.surDevis;
      return el('div', { class: 'bcl-offre' + (dispo ? '' : ' is-off') },
        el('b', { class: 'bcl-go' }, o.surDevis ? 'Club' : (o.go >= 1000 ? (o.go / 1000) + (EN ? ' TB' : ' To') : o.go + ' ' + U[0])),
        el('span', { class: 'bcl-on' }, o.name),
        el('span', { class: 'bcl-prix' }, o.surDevis ? 'Sur devis' : prix > 0 ? prix.toLocaleString(LOC, { minimumFractionDigits: 2 }) + ' €' + (per === 'mois' ? ' / mois' : per === 'an' ? ' / an' : ' une fois') : 'Non proposé ainsi'),
        el('ul', null, (o.perks || []).filter(Boolean).map(function (p) { return el('li', null, p); })),
        o.surDevis ? el('button', { type: 'button', class: 'bcl-btn', onclick: function () { fermer(); if (window.CasaCloudContact) window.CasaCloudContact('Pack club BE+ Cloud'); } }, 'Demander un devis')
          : dispo ? el('button', { type: 'button', class: 'bcl-btn' + (deja ? '' : ' pri'), onclick: function (ev) { payer(o, per, ev.currentTarget); } }, deja ? 'Déjà inclus' : q > 0 ? 'Passer à ' + o.go + ' ' + U[0] : 'Choisir') : null);
    })));
    add(w, el('p', { class: 'bcl-muted' }, 'Paiement sécurisé par Stripe. L’abonnement se gère ou se résilie à tout moment dans Mon espace. En changeant de capacité, pensez à résilier l’ancienne formule. Vos fichiers restent à vous : en cas d’arrêt, vous pouvez tout télécharger.'));
    return w;
  }
  function payer(o, per, b) {
    if (!window.CasaPaiement) { say('Le paiement en ligne n’est pas encore activé.'); return; }
    if (b) b.disabled = true;
    window.CasaPaiement.payer({ type: 'cloud', offre: o.id, periode: per }).catch(function (e) { if (b) b.disabled = false; say(messageErreur(e)); });
  }

  // ------------------------------------------------------------ mes fichiers
  function valeurs(champ) { var s = {}; st.fichiers.forEach(function (f) { if (f[champ] && !f.supprime_le) s[f[champ]] = (s[f[champ]] || 0) + 1; }); return Object.keys(s).sort(); }
  function filtrer(liste) {
    var q = norm(st.q).split(/\s+/).filter(Boolean), F = st.f;
    var r = liste.filter(function (f) {
      if (F.corbeille ? !f.supprime_le : f.supprime_le) return false;
      if (f.statut !== 'pret' && !F.corbeille) return false;
      if (F.favoris && !f.favori) return false;
      var ok = true;
      ['categorie', 'saison', 'discipline', 'club', 'competition', 'dossier', 'joueur', 'type_perf'].forEach(function (k) { if (F[k] && f[k] !== F[k]) ok = false; });
      if (F.lie && !f.etape) ok = false;
      if (!ok) return false;
      if (!q.length) return true;
      var t = norm([f.nom, f.description, f.dossier, f.club, f.competition, f.rencontre, f.joueur, f.discipline, f.type_perf, f.saison, LIB_CAT[f.categorie], (f.tags || []).join(' '), (f.tags_auto || []).join(' ')].join(' '));
      return q.every(function (w) { return t.indexOf(w) >= 0; });
    });
    var tri = st.tri;
    r.sort(function (a, b) {
      if (tri === 'taille') return b.taille - a.taille;
      if (tri === 'nom') return String(a.nom).localeCompare(String(b.nom), 'fr');
      if (tri === 'evt') return String(b.date_evt || b.cree_le).localeCompare(String(a.date_evt || a.cree_le));
      return String(b.cree_le).localeCompare(String(a.cree_le));
    });
    return r;
  }
  function vueFichiers() {
    var w = el('div', { class: 'bcl-stack' }), F = st.f;
    var inFile = el('input', { type: 'file', multiple: true, style: 'display:none', onchange: function () { choisis(inFile.files, {}); inFile.value = ''; } });
    var inCam = el('input', { type: 'file', accept: 'video/*,image/*', capture: 'environment', style: 'display:none', onchange: function () { choisis(inCam.files, { source: 'camera' }); inCam.value = ''; } });
    add(w, el('div', { class: 'bcl-actions' },
      el('button', { type: 'button', class: 'bcl-btn pri', onclick: function () { inFile.click(); } }, '＋ Importer des fichiers'),
      el('button', { type: 'button', class: 'bcl-btn', onclick: function () { filmer(inCam); } }, '● Filmer'),
      el('button', { type: 'button', class: 'bcl-btn', onclick: function () { ajouterLien({}); } }, '🔗 Lien ou article'),
      inFile, inCam,
      el('span', { class: 'bcl-sp' }),
      el('button', { type: 'button', class: 'bcl-btn' + (F.favoris ? ' is-on' : ''), 'aria-pressed': String(!!F.favoris), onclick: function () { F.favoris = !F.favoris; dessiner(); } }, '★ Favoris'),
      el('button', { type: 'button', class: 'bcl-btn' + (F.corbeille ? ' is-on' : ''), 'aria-pressed': String(!!F.corbeille), onclick: function () { F.corbeille = !F.corbeille; dessiner(); } }, 'Corbeille' + (st.etat.corbeille ? ' (' + st.etat.corbeille + ')' : ''))));
    var zone = el('div', { class: 'bcl-drop', tabindex: '0', role: 'button', 'aria-label': 'Déposer des fichiers', onclick: function () { inFile.click(); }, onkeydown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inFile.click(); } } },
      'Glissez vos vidéos, photos et documents ici, ou touchez pour choisir. Les grosses vidéos partent en morceaux et reprennent après une coupure.');
    zone.addEventListener('dragover', function (e) { e.preventDefault(); zone.classList.add('is-over'); });
    zone.addEventListener('dragleave', function () { zone.classList.remove('is-over'); });
    zone.addEventListener('drop', function (e) { e.preventDefault(); zone.classList.remove('is-over'); choisis(e.dataTransfer.files, {}); });
    if (!F.corbeille) add(w, zone);
    var interrompus = Object.keys(memo()).filter(function (id) { return !file.some(function (t) { return t.id === id; }); });
    if (interrompus.length) add(w, el('div', { class: 'bcl-note' }, el('b', null, interrompus.length + ' transfert(s) interrompu(s)'),
      el('p', null, 'Choisissez de nouveau le même fichier avec « Importer » : l’envoi reprendra où il s’était arrêté.'),
      el('ul', { class: 'bcl-ul' }, interrompus.map(function (id) { var m = memo()[id]; return el('li', null, m.nom + ' · ' + taille(m.taille) + ' ', el('button', { type: 'button', class: 'bcl-lnk', onclick: function () { appel({ action: 'depot-annuler', id: id }).then(function () {}, function () {}).then(function () { memoSet(id, null); tout(); }); } }, 'Abandonner')); }))));

    var q = el('input', { class: 'bcl-in bcl-q', type: 'search', placeholder: 'Rechercher (nom, club, adversaire, étiquette…)', value: st.q, 'aria-label': 'Rechercher', oninput: function () { st.q = q.value; clearTimeout(st.tq); st.tq = setTimeout(function () { dessiner(); var n = st.root.querySelector('.bcl-q'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 250); } });
    add(w, q);
    var filtres = el('div', { class: 'bcl-filtres' });
    [['categorie', 'Type'], ['saison', 'Saison'], ['discipline', 'Discipline'], ['club', 'Club'], ['competition', 'Compétition'], ['joueur', 'Joueur'], ['type_perf', 'Performance'], ['dossier', 'Dossier']].forEach(function (x) {
      var vals = valeurs(x[0]); if (!vals.length && !F[x[0]]) return;
      var s = el('select', { class: 'bcl-in', 'aria-label': x[1], onchange: function () { F[x[0]] = s.value || null; dessiner(); } }, el('option', { value: '' }, x[1] + ' : tout'), vals.map(function (v) { return el('option', { value: v, selected: F[x[0]] === v }, x[0] === 'categorie' ? LIB_CAT[v] || v : x[0] === 'club' ? nomClub(v) : v); }));
      add(filtres, s);
    });
    var tri = el('select', { class: 'bcl-in', 'aria-label': 'Trier', onchange: function () { st.tri = tri.value; dessiner(); } }, [['date', 'Ajoutés récemment'], ['evt', 'Date du match'], ['taille', 'Les plus lourds'], ['nom', 'Nom']].map(function (o) { return el('option', { value: o[0], selected: st.tri === o[0] }, o[1]); }));
    add(filtres, tri);
    add(filtres, el('label', { class: 'bcl-chk' }, el('input', { type: 'checkbox', checked: !!F.lie, onchange: function (e) { F.lie = e.target.checked; dessiner(); } }), 'Reliés à Ma trajectoire'));
    add(w, filtres);

    var liste = filtrer(st.fichiers);
    if (F.corbeille && liste.length) add(w, el('div', { class: 'bcl-actions' }, el('span', { class: 'bcl-muted' }, 'Les fichiers de la corbeille sont effacés pour de bon après ' + (st.etat.corbeille_jours || 30) + ' jours. Ils comptent dans votre espace jusque-là.'),
      el('button', { type: 'button', class: 'bcl-btn dan', onclick: function () { if (!confirm('Effacer définitivement ' + liste.length + ' fichier(s) ? Impossible d’annuler.')) return; effacer(liste.map(function (f) { return f.id; })); } }, 'Vider la corbeille')));
    if (!liste.length) add(w, el('p', { class: 'bcl-vide' }, F.corbeille ? 'La corbeille est vide.' : st.fichiers.some(function (f) { return f.statut === 'pret'; }) ? 'Aucun fichier ne correspond.' : 'Votre espace est prêt. Importez votre première vidéo de match !'));
    add(w, el('div', { class: 'bcl-grid' }, liste.slice(0, st.n || 120).map(carte)));
    if (liste.length > (st.n || 120)) add(w, el('button', { type: 'button', class: 'bcl-btn', onclick: function () { st.n = (st.n || 120) + 120; dessiner(); } }, 'Afficher plus'));
    return w;
  }
  function vignette(f, minis) {
    var u = (minis || st.minis)[f.id] || f.image, v = /^video\//.test(f.mime), ic = f.url ? (f.categorie === 'article' ? 'ARTICLE' : '🔗') : v ? '▶' : /^image\//.test(f.mime) ? '◩' : f.mime === 'application/pdf' ? 'PDF' : f.categorie === 'stats' ? '▦' : '▤';
    return el('div', { class: 'bcl-vi' }, u ? el('img', { src: u, alt: '', loading: 'lazy', onerror: function () { this.replaceWith(el('span', { class: 'bcl-ic' }, ic)); } }) : el('span', { class: 'bcl-ic' }, ic),
      f.duree_s ? el('span', { class: 'bcl-du' }, duree(f.duree_s)) : null);
  }
  function carte(f) {
    var b = el('button', { type: 'button', class: 'bcl-c', onclick: function () { detail(f); } },
      vignette(f),
      el('span', { class: 'bcl-cn' }, f.favori ? '★ ' : '', f.nom),
      el('span', { class: 'bcl-cm' }, [LIB_CAT[f.categorie], f.url ? domaine(f.url) : taille(f.taille), dateFr(f.date_evt || f.cree_le)].filter(Boolean).join(' · ')),
      el('span', { class: 'bcl-ct' }, f.visibilite !== 'prive' ? el('i', { class: 'bcl-vis' }, LIB_VIS[f.visibilite]) : null, f.etape ? el('i', null, 'Trajectoire') : null, f.statut !== 'pret' ? el('i', { class: 'bcl-warn' }, 'Envoi inachevé') : null));
    return b;
  }

  // ------------------------------------------------------------ importer, filmer
  function choisis(liste, meta) {
    var e = st && st.etat || {};
    var fs = Array.prototype.slice.call(liste || []);
    if (!fs.length) return;
    var tot = fs.reduce(function (n, f) { return n + f.size; }, 0);
    if (e.quota && tot > e.quota - e.utilise && !fs.every(function (f) { return memoTrouver(f); })) { say('Plus assez de place : il reste ' + taille(Math.max(0, e.quota - e.utilise)) + '. Videz la corbeille ou augmentez votre capacité (onglet Mon espace).'); return; }
    if (fs.length === 1 && !memoTrouver(fs[0])) { formulaireImport(fs[0], meta); return; }
    fs.forEach(function (f) { lancer(f, Object.assign({}, st.dernier || {}, meta)); });
  }
  // Petit formulaire avant l'envoi : classement (facultatif, modifiable ensuite)
  function formulaireImport(f, meta) {
    var m = Object.assign({ categorie: categorieDe(f), date_evt: f.lastModified ? new Date(f.lastModified).toISOString().slice(0, 10) : auj() }, st.dernier || {}, meta);
    var form = champsClassement(m), opt = {};
    var peutReduire = /^video\//.test(f.type) && window.MediaRecorder && HTMLCanvasElement.prototype.captureStream;
    modal(el('div', { class: 'bcl-form' },
      el('h2', null, 'Importer « ' + f.name + ' »'), el('p', { class: 'bcl-muted' }, taille(f.size) + (f.type ? ' · ' + f.type : '') + '. Tout se modifie ensuite.'),
      form.el,
      peutReduire ? el('label', { class: 'bcl-chk' }, el('input', { type: 'checkbox', onchange: function (e) { opt.reduire = e.target.checked; } }), 'Alléger la vidéo avant l’envoi (720p). Cela prend autant de temps que la vidéo dure : à réserver aux extraits de moins de 20 minutes.') : null,
      el('div', { class: 'bcl-actions' }, el('button', { type: 'button', class: 'bcl-btn pri', onclick: function () {
        var v = form.lire(); st.dernier = { saison: v.saison, discipline: v.discipline, club: v.club, competition: v.competition, dossier: v.dossier };
        fermerModal();
        if (opt.reduire) reduire(f).then(function (g) { lancer(g, Object.assign(v, meta)); }, function (e) { say('Allègement impossible (' + messageErreur(e) + ') : envoi de l’original.'); lancer(f, Object.assign(v, meta)); });
        else lancer(f, Object.assign(v, meta));
      } }, 'Envoyer'), el('button', { type: 'button', class: 'bcl-btn', onclick: fermerModal }, 'Annuler'))));
  }
  function lancer(f, meta, nom) {
    var t = { f: f, meta: meta || {}, nom: nom, total: f.size, envoye: 0, etat: 'attente' };
    file.push(t); if (st) dessiner();
    var onMaj = onMajTransferts;
    return suivre(t, enFile(function () { return transferer(t, onMaj); }));
  }
  function onMajTransferts() { if (st) { var b = st.root.querySelector('.bcl-tr'); if (b) b.replaceWith(barreTransferts()); else dessiner(); } majToast(); }
  // Suite commune d'un envoi (premier envoi ou reprise après pause)
  function suivre(t, p) {
    var f = t.f;
    t.promesse = p;
    p.then(function (r) {
      if (r && r.fichier) { if (st) { st.fichiers.unshift(r.fichier); chargerMiniatures([r.fichier]); chargerEtat().then(dessiner); } say('« ' + r.fichier.nom + ' » est dans votre BE+ Cloud.'); }
      setTimeout(function () { var i = file.indexOf(t); if (i >= 0 && t.etat === 'fini') { file.splice(i, 1); if (st) dessiner(); majToast(); } }, 2500);
    }, function (e) { say('Envoi de « ' + f.name + ' » : ' + messageErreur(e)); });
    return p;
  }
  // Un fichier à la fois (les morceaux d'un même fichier partent déjà à 3)
  var chaine = Promise.resolve();
  function enFile(fn) { var p = chaine.then(fn, fn); chaine = p.then(function () {}, function () {}); return p; }
  function barreTransferts() {
    return el('div', { class: 'bcl-tr', role: 'status', 'aria-live': 'polite' }, file.map(function (t) {
      var p = t.total ? Math.min(100, (t.envoye + (t.envoyeVol || 0)) / t.total * 100) : 0;
      var lib = { attente: 'En attente', prep: 'Préparation…', envoi: Math.floor(p) + ' %', pause: 'En pause', erreur: 'Erreur', fini: 'Terminé ✓' }[t.etat];
      return el('div', { class: 'bcl-tl' }, el('span', { class: 'bcl-tn' }, t.nom || t.f.name), el('i', { class: 'bcl-pb' }, el('u', { style: 'width:' + p.toFixed(1) + '%' })), el('span', { class: 'bcl-tp' }, lib),
        t.etat === 'envoi' ? el('button', { type: 'button', class: 'bcl-lnk', onclick: function () { t.ctrl.pause = true; t.ctrl.xhr.slice().forEach(function (x) { x.abort(); }); } }, 'Pause') : null,
        t.etat === 'pause' || t.etat === 'erreur' ? el('button', { type: 'button', class: 'bcl-lnk', onclick: function () { t.etat = 'attente'; suivre(t, enFile(function () { return transferer(t, onMajTransferts); })); onMajTransferts(); } }, 'Reprendre') : null,
        t.etat === 'pause' || t.etat === 'erreur' ? el('button', { type: 'button', class: 'bcl-lnk', onclick: function () { file.splice(file.indexOf(t), 1); if (t.id) appel({ action: 'depot-annuler', id: t.id }).then(function () { memoSet(t.id, null); }, function () {}); if (st) dessiner(); } }, 'Annuler') : null);
    }));
  }
  // Petite fenêtre de progression quand BE+ Cloud n'est pas ouvert (enregistrement depuis l'Analyse vidéo, Ma trajectoire…)
  function majToast() {
    var n = document.getElementById('bcl-toast');
    var actifs = file.filter(function (t) { return t.etat !== 'fini' || Date.now() - (t.finLe || 0) < 3000; });
    if (st || !actifs.length) { if (n) n.remove(); return; }
    css();
    if (!n) { n = el('div', { id: 'bcl-toast', role: 'status', 'aria-live': 'polite' }); document.body.appendChild(n); }
    n.innerHTML = '';
    add(n, el('b', null, 'BE+ Cloud'), barreTransferts());
    if (actifs.every(function (t) { return t.etat === 'fini'; })) setTimeout(function () { var x = document.getElementById('bcl-toast'); if (x && !file.length) x.remove(); }, 2600);
  }

  // Filmer dans l'application (caméra arrière, son) ; sur téléphone, l'appareil photo du système reste proposé
  function filmer(inCam) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) { inCam.click(); return; }
    var video = el('video', { playsinline: true, muted: true, autoplay: true, class: 'bcl-cam' }), flux = null, rec = null, morceaux = [], t0 = 0, minuteur = null;
    var etat = el('span', { class: 'bcl-muted' }, 'Autorisez la caméra et le micro.');
    var bRec = el('button', { type: 'button', class: 'bcl-btn pri', disabled: true }, '● Enregistrer');
    var mime = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(function (m) { try { return MediaRecorder.isTypeSupported(m); } catch (e) { return false; } }) || '';
    function stopFlux() { if (flux) flux.getTracks().forEach(function (x) { x.stop(); }); clearInterval(minuteur); }
    bRec.onclick = function () {
      if (rec && rec.state === 'recording') { rec.stop(); return; }
      morceaux = []; rec = new MediaRecorder(flux, mime ? { mimeType: mime, videoBitsPerSecond: 5000000 } : undefined);
      rec.ondataavailable = function (e) { if (e.data && e.data.size) morceaux.push(e.data); };
      rec.onstop = function () {
        clearInterval(minuteur); stopFlux();
        var type = (rec.mimeType || mime || 'video/webm').split(';')[0], ext = /mp4/.test(type) ? 'mp4' : 'webm';
        var d = new Date(), nom = 'video-' + auj() + '-' + ('0' + d.getHours()).slice(-2) + 'h' + ('0' + d.getMinutes()).slice(-2) + '.' + ext;
        var f; try { f = new File(morceaux, nom, { type: type, lastModified: Date.now() }); } catch (e) { f = new Blob(morceaux, { type: type }); f.name = nom; f.lastModified = Date.now(); }
        fermerModal(); formulaireImport(f, { source: 'camera' });
      };
      rec.start(1000); t0 = Date.now(); bRec.textContent = '■ Arrêter';
      minuteur = setInterval(function () { etat.textContent = 'Enregistrement · ' + duree((Date.now() - t0) / 1000); }, 500);
    };
    modal(el('div', { class: 'bcl-form' }, el('h2', null, 'Filmer'), video, el('div', { class: 'bcl-actions' }, bRec, etat, el('span', { class: 'bcl-sp' }),
      el('button', { type: 'button', class: 'bcl-btn', onclick: function () { stopFlux(); fermerModal(); inCam.click(); } }, 'Appareil photo du téléphone'),
      el('button', { type: 'button', class: 'bcl-btn', onclick: function () { if (rec && rec.state === 'recording') { rec.onstop = null; rec.stop(); } stopFlux(); fermerModal(); } }, 'Annuler'))), stopFlux);
    // Le son est demandé s'il est permis ; sinon la vidéo part sans son (le site peut bloquer le micro)
    var vid = { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } };
    navigator.mediaDevices.getUserMedia({ video: vid, audio: true }).catch(function () { return navigator.mediaDevices.getUserMedia({ video: vid, audio: false }); }).then(function (s) {
      flux = s; video.srcObject = s; bRec.disabled = false; etat.textContent = 'Prêt.';
    }, function () { etat.textContent = 'Caméra refusée ou indisponible : utilisez « Appareil photo du téléphone ».'; });
  }

  // Allègement d'une vidéo sur l'appareil (720p, ~2,5 Mb/s), en temps réel
  function reduire(f) {
    return new Promise(function (ok, ko) {
      var v = document.createElement('video'), u = URL.createObjectURL(f); v.src = u; v.playsInline = true; v.muted = false;
      v.onerror = function () { ko(new Error('vidéo illisible sur cet appareil')); };
      v.onloadedmetadata = function () {
        if (v.duration > 20 * 60) { ko(new Error('vidéo de plus de 20 min')); return; }
        var r = Math.min(1, 720 / Math.min(v.videoWidth, v.videoHeight)), c = document.createElement('canvas');
        c.width = Math.round(v.videoWidth * r / 2) * 2; c.height = Math.round(v.videoHeight * r / 2) * 2;
        var g = c.getContext('2d'), flux = c.captureStream(30);
        try { var ac = new (window.AudioContext || window.webkitAudioContext)(), src = ac.createMediaElementSource(v), dst = ac.createMediaStreamDestination(); src.connect(dst); dst.stream.getAudioTracks().forEach(function (t) { flux.addTrack(t); }); } catch (e) { v.muted = true; }
        var mime = ['video/mp4;codecs=avc1', 'video/webm;codecs=vp9,opus', 'video/webm'].find(function (m) { try { return MediaRecorder.isTypeSupported(m); } catch (e) { return false; } }) || '';
        var rec = new MediaRecorder(flux, { mimeType: mime || undefined, videoBitsPerSecond: 2500000 }), out = [];
        var prog = el('div', { class: 'bcl-form' }, el('h2', null, 'Allègement de la vidéo…'), el('p', { class: 'bcl-muted' }, 'Laissez cette fenêtre ouverte. Durée : ' + duree(v.duration) + '.'), el('i', { class: 'bcl-pb' }, el('u', { style: 'width:0' })));
        modal(prog, function () { try { rec.stop(); } catch (e) {} v.pause(); });
        rec.ondataavailable = function (e) { if (e.data.size) out.push(e.data); };
        rec.onstop = function () {
          URL.revokeObjectURL(u); fermerModal();
          var type = (rec.mimeType || 'video/webm').split(';')[0], nom = f.name.replace(/\.[^.]+$/, '') + '-720p.' + (/mp4/.test(type) ? 'mp4' : 'webm');
          var b = new File(out, nom, { type: type, lastModified: Date.now() });
          if (v.currentTime < v.duration - 1) { ko(new Error('allègement interrompu')); return; }
          if (b.size >= f.size) { ok(f); return; }
          ok(b);
        };
        (function boucle() { if (v.ended || v.paused && v.currentTime > 0) return; g.drawImage(v, 0, 0, c.width, c.height); var pb = prog.querySelector('.bcl-pb u'); if (pb) pb.style.width = (v.currentTime / v.duration * 100).toFixed(1) + '%'; requestAnimationFrame(boucle); })();
        v.onended = function () { setTimeout(function () { rec.stop(); }, 300); };
        rec.start(1000); v.play().then(function () { requestAnimationFrame(function x() { if (!v.ended) { g.drawImage(v, 0, 0, c.width, c.height); var pb = prog.querySelector('.bcl-pb u'); if (pb) pb.style.width = (v.currentTime / v.duration * 100).toFixed(1) + '%'; requestAnimationFrame(x); } }); }, function () { ko(new Error('lecture refusée')); });
      };
    });
  }

  // ------------------------------------------------------------ classement (formulaire commun)
  function etapesTrajectoire() {
    var d = st.traj || {}, out = [];
    (d.carriere || []).forEach(function (c) { out.push(['carriere', c.id, (c.date || '') + ' · ' + (c.titre || 'Étape')]); });
    (d.matchs || []).forEach(function (m) { out.push(['match', m.id, (m.date || '') + ' · ' + (m.adv ? 'contre ' + m.adv : 'match') + (m.score ? ' (' + m.score + ')' : '')]); });
    (d.perfs || []).forEach(function (p) { out.push(['perf', p.id, (p.date || '') + ' · ' + (p.epreuve || 'performance')]); });
    (d.objectifs || []).forEach(function (o) { out.push(['objectif', o.id, 'Objectif · ' + (o.stat || o.epreuve || '') + ' ' + (o.cible || '')]); });
    return out.sort(function (a, b) { return String(b[2]).localeCompare(String(a[2])); });
  }
  function champsClassement(m) {
    var c = {}, ch = function (k, l, attrs) { c[k] = el('input', Object.assign({ class: 'bcl-in', value: m[k] || '', 'aria-label': l }, attrs || {})); return el('label', { class: 'bcl-f' }, el('span', null, l), c[k]); };
    c.categorie = el('select', { class: 'bcl-in' }, CAT.map(function (x) { return el('option', { value: x[0], selected: m.categorie === x[0] }, x[1]); }));
    var disc = (st.traj && st.traj.profil && st.traj.profil.discipline) || '';
    var dl = el('datalist', { id: 'bcl-dl-club' }, clubsSite().map(function (x) { return el('option', { value: x.name }); }));
    var dlD = el('datalist', { id: 'bcl-dl-dos' }, valeurs('dossier').map(function (x) { return el('option', { value: x }); }));
    var et = etapesTrajectoire();
    c.etape = el('select', { class: 'bcl-in' }, el('option', { value: '' }, et.length ? 'Aucune' : 'Aucune étape (remplissez Ma trajectoire)'), et.map(function (x) { return el('option', { value: x[0] + ':' + x[1], selected: m.etape === x[1] }, x[2]); }));
    var tags = el('input', { class: 'bcl-in', value: (m.tags || []).join(', '), placeholder: 'ex. but, pressing, U17' });
    var w = el('div', { class: 'bcl-fg' },
      el('label', { class: 'bcl-f' }, el('span', null, 'Type'), c.categorie),
      ch('date_evt', 'Date', { type: 'date' }), ch('saison', 'Saison', { placeholder: saisonDe(m.date_evt) }),
      ch('discipline', 'Discipline', { placeholder: disc }), ch('club', 'Club', { list: 'bcl-dl-club' }), ch('competition', 'Compétition'),
      ch('rencontre', 'Match (adversaire, score)'), ch('joueur', 'Joueur'), ch('type_perf', 'Type de performance', { placeholder: 'ex. sprint, détente, frappe' }),
      ch('dossier', 'Dossier', { list: 'bcl-dl-dos', placeholder: 'ex. Recrutement 2027' }),
      el('label', { class: 'bcl-f bcl-wide' }, el('span', null, 'Étape de Ma trajectoire'), c.etape),
      el('label', { class: 'bcl-f bcl-wide' }, el('span', null, 'Étiquettes (séparées par des virgules)'), tags),
      el('label', { class: 'bcl-f bcl-wide' }, el('span', null, 'Description'), c.description = el('textarea', { class: 'bcl-in', rows: '2' }, m.description || '')), dl, dlD);
    return { el: w, lire: function () {
      var o = {}; ['date_evt', 'saison', 'discipline', 'club', 'competition', 'rencontre', 'joueur', 'type_perf', 'dossier'].forEach(function (k) { o[k] = c[k].value.trim() || null; });
      o.categorie = c.categorie.value; o.description = c.description.value.trim() || null;
      if (!o.saison && o.date_evt) o.saison = saisonDe(o.date_evt);
      if (!o.discipline && disc) o.discipline = disc;
      var e = c.etape.value.split(':'); o.etape = e[1] || null; o.etape_type = e[1] ? e[0] : null;
      o.tags = tags.value.split(',').map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 30);
      return o;
    } };
  }

  // ------------------------------------------------------------ fiche d'un fichier
  function detail(f, recu) {
    var lecteur = el('div', { class: 'bcl-lect' }, vignette(f));
    var proprio = f.user_id === moi();
    function charger(tele) {
      if (f.url) {
        lecteur.innerHTML = '';
        if (f.image) add(lecteur, el('a', { href: f.url, target: '_blank', rel: 'noopener noreferrer', 'aria-label': 'Ouvrir ' + f.nom }, el('img', { src: f.image, alt: '', onerror: function () { lecteur.style.display = 'none'; } })));
        else lecteur.style.display = 'none';
        if (!proprio) appel({ action: 'lire', id: f.id }).catch(function () {});
        return Promise.resolve();
      }
      return appel({ action: 'lire', id: f.id, telecharger: !!tele }).then(function (r) {
        if (tele) { var a = el('a', { href: r.url, download: f.nom, rel: 'noopener' }); document.body.appendChild(a); a.click(); a.remove(); return; }
        lecteur.innerHTML = '';
        if (/^video\//.test(f.mime)) add(lecteur, el('video', { src: r.url, controls: true, playsinline: true, preload: 'metadata' }));
        else if (/^image\//.test(f.mime)) add(lecteur, el('img', { src: r.url, alt: f.nom }));
        else if (/^audio\//.test(f.mime)) add(lecteur, el('audio', { src: r.url, controls: true }));
        else if (f.mime === 'application/pdf') add(lecteur, el('iframe', { src: r.url, title: f.nom }));
        else add(lecteur, el('a', { href: r.url, target: '_blank', rel: 'noopener', class: 'bcl-btn' }, 'Ouvrir le fichier'));
      }, function (e) { say(messageErreur(e)); });
    }
    charger();
    var corps = el('div', { class: 'bcl-form bcl-det' },
      el('div', { class: 'bcl-dh' }, el('h2', null, f.nom), el('button', { type: 'button', class: 'bcl-x2', 'aria-label': 'Fermer', onclick: fermerModal }, '✕')),
      lecteur,
      el('p', { class: 'bcl-muted' }, [LIB_CAT[f.categorie], f.url ? domaine(f.url) : taille(f.taille), f.duree_s ? duree(f.duree_s) : '', f.largeur ? f.largeur + '×' + f.hauteur : '', T('ajouté le ' + dateFr(f.cree_le))].filter(Boolean).join(' · ')),
      (f.tags_auto || []).length || (f.tags || []).length ? el('div', { class: 'bcl-tags' }, (f.tags || []).map(function (t) { return el('i', null, t); }), (f.tags_auto || []).map(function (t) { return el('i', { class: 'auto', title: 'Étiquette automatique' }, T(t)); })) : null,
      el('div', { class: 'bcl-actions' },
        f.url ? el('a', { class: 'bcl-btn pri', href: f.url, target: '_blank', rel: 'noopener noreferrer' }, f.categorie === 'article' ? 'Lire l’article ↗' : 'Ouvrir le lien ↗')
          : el('button', { type: 'button', class: 'bcl-btn', onclick: function () { charger(true); } }, '⬇ Télécharger'),
        proprio && !f.supprime_le ? el('button', { type: 'button', class: 'bcl-btn', onclick: function () { majFiche(f, { favori: !f.favori }).then(function (n) { fermerModal(); dessiner(); detail(n); }); } }, f.favori ? '★ Retirer des favoris' : '☆ Favori') : null,
        proprio && f.supprime_le ? el('button', { type: 'button', class: 'bcl-btn', onclick: function () { majFiche(f, { supprime_le: null }).then(function () { fermerModal(); chargerEtat().then(dessiner); say('Fichier restauré.'); }); } }, 'Restaurer') : null,
        proprio && !f.supprime_le ? el('button', { type: 'button', class: 'bcl-btn dan', onclick: function () { majFiche(f, { supprime_le: new Date().toISOString(), visibilite: 'prive', favori: false }).then(function () { fermerModal(); chargerEtat().then(dessiner); say('Mis à la corbeille. Vous pouvez le restaurer pendant ' + (st.etat.corbeille_jours || 30) + ' jours.'); }, function (e) { say(messageErreur(e)); }); } }, 'Corbeille') : null,
        proprio && f.supprime_le ? el('button', { type: 'button', class: 'bcl-btn dan', onclick: function () { if (confirm('Effacer définitivement « ' + f.nom + ' » ?')) { fermerModal(); effacer([f.id]); } } }, 'Effacer définitivement') : null,
        !proprio ? el('button', { type: 'button', class: 'bcl-btn dan', onclick: function () { signaler(f); } }, 'Signaler') : null));
    if (proprio && !f.supprime_le && f.statut === 'pret') {
      var form = champsClassement(f);
      add(corps, el('details', { class: 'bcl-dt', open: true }, el('summary', null, EN ? 'Filing' : 'Classement'), form.el,
        el('button', { type: 'button', class: 'bcl-btn pri', onclick: function () { var v = form.lire(); majFiche(f, v).then(function (n) { f = n; say('Classement enregistré.'); dessiner(); }, function (e) { say(messageErreur(e)); }); } }, 'Enregistrer')));
      var resume = el('summary', null, 'Partage et confidentialité · ' + LIB_VIS[f.visibilite]);
      add(corps, el('details', { class: 'bcl-dt', open: f.visibilite !== 'prive' }, resume, partage(f, function (v) { resume.textContent = 'Partage et confidentialité · ' + LIB_VIS[v]; })));
    } else if (!proprio) {
      add(corps, el('p', { class: 'bcl-muted' }, 'Partagé par ' + (st.noms[f.user_id] || 'un membre BE+') + ' · ' + LIB_VIS[f.visibilite] + '. Chaque ouverture est notée dans le journal du propriétaire.'));
    }
    modal(corps);
  }
  function effacer(ids) {
    appel({ action: 'supprimer', ids: ids }).then(function (r) { say((r.efface || 0) + ' fichier(s) effacé(s) pour de bon.'); return Promise.all([chargerFichiers(), chargerEtat()]); }, function (e) { say(messageErreur(e)); }).then(dessiner);
  }
  function signaler(f) {
    var m = prompt('Pourquoi signalez-vous ce fichier ? (contenu choquant, personne filmée sans accord…)'); if (!m || m.trim().length < 3) return;
    db(function (c) { return c.from('cloud_signalements').insert({ fichier_id: f.id, motif: m.trim().slice(0, 1000), par: moi() }); }).then(function () { say('Merci : l’équipe BE+ va regarder.'); }, function (e) { say(messageErreur(e)); });
  }

  // Partage : niveau de visibilité + personnes + liens temporaires
  function partage(f, surChange) {
    var e = st.etat || {}, w = el('div', { class: 'bcl-stack' });
    var choix = el('div', { class: 'bcl-vis-l', role: 'radiogroup', 'aria-label': 'Qui peut voir ce fichier' }, VIS.map(function (v) {
      var bloque = e.mineur && (v[0] === 'public' || v[0] === 'lien');
      return el('label', { class: 'bcl-vo' + (f.visibilite === v[0] ? ' is-on' : '') + (bloque ? ' is-off' : '') },
        el('input', { type: 'radio', name: 'bcl-vis', value: v[0], checked: f.visibilite === v[0], disabled: bloque, onchange: function () { changer(v[0]); } }),
        el('b', null, v[1]), el('span', null, bloque ? 'Désactivé pour les comptes de mineurs.' : v[2]));
    }));
    add(w, choix);
    var bas = el('div', { class: 'bcl-stack' }); add(w, bas);
    function changer(v) {
      var champs = { visibilite: v };
      if (v === 'club') {
        mesClubs().then(function (cl) {
          if (!cl.length) { say('Rejoignez d’abord le Vestiaire de votre club (membre validé).'); dessinerBas(); return; }
          champs.club_partage = f.club_partage && cl.indexOf(f.club_partage) >= 0 ? f.club_partage : cl[0];
          majFiche(f, champs).then(function (n) { f = n; dessinerBas(); }, function (er) { say(messageErreur(er)); });
        });
        return;
      }
      majFiche(f, champs).then(function (n) { f = n; dessinerBas(); dessiner(); }, function (er) { say(messageErreur(er)); });
    }
    function dessinerBas() {
      bas.innerHTML = '';
      if (surChange) surChange(f.visibilite);
      Array.prototype.forEach.call(choix.querySelectorAll('.bcl-vo'), function (l) { l.classList.toggle('is-on', l.querySelector('input').value === f.visibilite); l.querySelector('input').checked = l.querySelector('input').value === f.visibilite; });
      if (f.visibilite === 'prive') { add(bas, el('p', { class: 'bcl-muted' }, 'Personne d’autre ne peut ouvrir ce fichier, pas même l’équipe BE+.')); return; }
      if (f.visibilite === 'club') {
        mesClubs().then(function (cl) {
          var s = el('select', { class: 'bcl-in', onchange: function () { majFiche(f, { club_partage: s.value }).then(function (n) { f = n; }); } }, cl.map(function (c) { return el('option', { value: c, selected: f.club_partage === c }, nomClub(c)); }));
          add(bas, el('label', { class: 'bcl-f' }, el('span', null, 'Club qui peut voir'), s));
        });
      }
      if (f.visibilite === 'entraineur' || f.visibilite === 'recruteur' || f.visibilite === 'club' || f.visibilite === 'lien') add(bas, personnes(f));
      if (f.visibilite === 'recruteur') add(bas, recruteurs(f));
      if (f.visibilite === 'lien') add(bas, liens(f));
      if (f.visibilite === 'public') add(bas, el('p', { class: 'bcl-muted' }, 'Visible par les membres BE+ connectés depuis votre profil sportif. Chaque ouverture est notée dans votre journal.'));
    }
    dessinerBas();
    return w;
  }
  function mesClubs() {
    if (st.clubs) return Promise.resolve(st.clubs);
    return db(function (c) { return c.from('vestiaire_membres').select('club').eq('user_id', moi()).eq('statut', 'valide'); }).then(function (d) { st.clubs = (d || []).map(function (x) { return x.club; }).filter(function (v, i, a) { return a.indexOf(v) === i; }); return st.clubs; }, function () { st.clubs = []; return []; });
  }
  function personnes(f) {
    var w = el('div', { class: 'bcl-stack' }), liste = el('ul', { class: 'bcl-ul' });
    function charger() {
      db(function (c) { return c.from('cloud_partages').select('*').eq('fichier_id', f.id); }).then(function (p) {
        p = p || []; var ids = p.map(function (x) { return x.pour; });
        (ids.length ? rpc('cloud_noms', { ids: ids }) : Promise.resolve([])).then(function (n) {
          (n || []).forEach(function (x) { st.noms[x.user_id] = x.nom; });
          liste.innerHTML = '';
          if (!p.length) add(liste, el('li', { class: 'bcl-muted' }, 'Personne pour l’instant.'));
          p.forEach(function (x) { add(liste, el('li', null, (st.noms[x.pour] || 'Membre') + ' · ' + T(x.role === 'recruteur' ? 'recruteur vérifié' : 'accès nominatif') + (x.fin ? ' · ' + T('jusqu’au ' + dateFr(x.fin)) : '') + ' ',
            el('button', { type: 'button', class: 'bcl-lnk', onclick: function () { db(function (c) { return c.from('cloud_partages').delete().eq('id', x.id); }).then(charger); } }, 'Retirer'))); });
        });
      });
    }
    charger();
    var q = el('input', { class: 'bcl-in', type: 'search', placeholder: 'Nom de votre entraîneur, préparateur, parent…', 'aria-label': 'Chercher une personne' }), res = el('div', { class: 'bcl-res' });
    q.addEventListener('input', function () {
      clearTimeout(q._t); var v = q.value.trim(); if (v.length < 2) { res.innerHTML = ''; return; }
      q._t = setTimeout(function () { rpc('annuaire_chercher', { q: v }).then(function (r) {
        res.innerHTML = '';
        if (!r || !r.length) { add(res, el('p', { class: 'bcl-muted' }, 'Personne trouvée. La personne doit avoir un compte BE+ et accepter d’être retrouvée par son nom.')); return; }
        r.forEach(function (p) { add(res, el('button', { type: 'button', class: 'bcl-btn', onclick: function () {
          rpc('cloud_partager', { p_fichier: f.id, p_pour: p.user_id, p_role: 'entraineur', p_jours: null }).then(function () { st.noms[p.user_id] = p.nom; q.value = ''; res.innerHTML = ''; charger(); say('Partagé avec ' + p.nom + '.'); }, function (e) { say(messageErreur(e)); });
        } }, '＋ ' + p.nom + (p.qualite ? ' · ' + p.qualite : ''))); });
      }, function () { add(res, el('p', { class: 'bcl-muted' }, 'Recherche indisponible.')); }); }, 300);
    });
    add(w, el('b', { class: 'bcl-k2' }, 'Personnes autorisées'), liste, q, res);
    return w;
  }
  function recruteurs(f) {
    var w = el('div', { class: 'bcl-stack' });
    if (st.etat.mineur && !st.etat.accord_parental) { add(w, el('p', { class: 'bcl-note bcl-warn' }, 'Compte d’un mineur : le partage avec un recruteur demande l’accord parental, vérifié par BE+. Écrivez-nous depuis la page Contact.')); return w; }
    rpc('cloud_recruteurs').then(function (r) {
      if (!r || !r.length) { add(w, el('p', { class: 'bcl-muted' }, 'Aucun recruteur vérifié pour le moment.')); return; }
      add(w, el('b', { class: 'bcl-k2' }, 'Recruteurs vérifiés par BE+'));
      r.forEach(function (x) { add(w, el('button', { type: 'button', class: 'bcl-btn', onclick: function () {
        rpc('cloud_partager', { p_fichier: f.id, p_pour: x.user_id, p_role: 'recruteur', p_jours: 90 }).then(function () { say('Partagé avec ' + x.nom + ' pendant 90 jours.'); }, function (e) { say(messageErreur(e)); });
      } }, '＋ ' + x.nom + (x.structure ? ' · ' + x.structure : ''))); });
    });
    return w;
  }
  function liens(f) {
    var w = el('div', { class: 'bcl-stack' }), liste = el('ul', { class: 'bcl-ul' });
    var max = st.etat.lien_heures_max || 168;
    var h = el('select', { class: 'bcl-in' }, [[1, '1 heure'], [24, '24 heures'], [72, '3 jours'], [168, '7 jours']].filter(function (x) { return x[0] <= max; }).map(function (x) { return el('option', { value: x[0], selected: x[0] === 24 }, x[1]); }));
    var vues = el('input', { class: 'bcl-in', type: 'number', min: '1', placeholder: 'sans limite', 'aria-label': 'Nombre d’ouvertures' });
    function charger() {
      db(function (c) { return c.from('cloud_liens').select('*').eq('fichier_id', f.id).order('cree_le', { ascending: false }); }).then(function (l) {
        liste.innerHTML = '';
        (l || []).forEach(function (x) { var vivant = !x.revoque && new Date(x.fin) > new Date() && (!x.max_vues || x.vues < x.max_vues);
          add(liste, el('li', null, T(vivant ? 'Actif' : 'Terminé') + ' · ' + T('jusqu’au ' + new Date(x.fin).toLocaleString(LOC, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })) + ' · ' + x.vues + (x.max_vues ? '/' + x.max_vues : '') + (EN ? ' opening(s) ' : ' ouverture(s) '),
            vivant ? el('button', { type: 'button', class: 'bcl-lnk', onclick: function () { db(function (c) { return c.from('cloud_liens').update({ revoque: true }).eq('token', x.token); }).then(charger); } }, 'Retirer') : null)); });
      });
    }
    charger();
    add(w, el('b', { class: 'bcl-k2' }, 'Liens temporaires'), el('div', { class: 'bcl-row' }, el('label', { class: 'bcl-f' }, el('span', null, 'Durée'), h), el('label', { class: 'bcl-f' }, el('span', null, 'Ouvertures max.'), vues),
      el('button', { type: 'button', class: 'bcl-btn pri', onclick: function () {
        appel({ action: 'lien-creer', id: f.id, heures: Number(h.value), vues: Number(vues.value) || null }).then(function (r) {
          charger();
          var copie = function () { return navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(r.url) : Promise.reject(); };
          if (navigator.share) navigator.share({ title: f.nom, url: r.url }).catch(function () { copie().then(function () { say('Lien copié.'); }, function () { prompt('Copiez ce lien :', r.url); }); });
          else copie().then(function () { say('Lien copié : il marche jusqu’au ' + new Date(r.fin).toLocaleString(LOC) + '.'); }, function () { prompt('Copiez ce lien :', r.url); });
        }, function (e) { say(messageErreur(e)); });
      } }, 'Créer un lien')), liste);
    return w;
  }

  // ------------------------------------------------------------ partagés avec moi
  function vueRecus() {
    var w = el('div', { class: 'bcl-stack' });
    add(w, el('p', { class: 'bcl-muted' }, 'Les fichiers que d’autres membres ont choisi de partager avec vous (entraîneur, club, recruteur).'));
    if (!st.recus.length) { add(w, el('p', { class: 'bcl-vide' }, 'Rien pour l’instant.')); return w; }
    var par = {}; st.recus.forEach(function (f) { (par[f.user_id] = par[f.user_id] || []).push(f); });
    Object.keys(par).forEach(function (u) {
      add(w, el('h2', { class: 'bcl-h2' }, st.noms[u] || 'Un membre BE+'));
      add(w, el('div', { class: 'bcl-grid' }, par[u].map(function (f) { var b = carte(f); b.onclick = function () { detail(f, true); }; return b; })));
    });
    return w;
  }

  // ------------------------------------------------------------ mon espace (capacité, accès, données)
  function vueEspace() {
    var e = st.etat || {}, w = el('div', { class: 'bcl-stack' });
    var p = e.quota ? Math.min(100, e.utilise / e.quota * 100) : 0;
    add(w, el('section', { class: 'bcl-hero' }, el('span', { class: 'bcl-k' }, 'Espace utilisé'),
      el('h1', null, taille(e.utilise) + (EN ? ' of ' : ' sur ') + (e.quota ? taille(e.quota) : '0 ' + U[0])),
      el('i', { class: 'bcl-pb big' }, el('u', { style: 'width:' + p.toFixed(1) + '%' })),
      el('p', null, e.quota ? (e.nb || 0) + ' fichier(s) · ' + taille(Math.max(0, e.quota - e.utilise)) + ' libres' + (e.corbeille ? ' · ' + e.corbeille + ' dans la corbeille (comptés)' : '') : 'Votre espace n’est pas ouvert.')));
    var parType = {}; st.fichiers.forEach(function (f) { parType[f.categorie] = (parType[f.categorie] || 0) + f.taille + f.miniature_taille; });
    var types = Object.keys(parType).sort(function (a, b) { return parType[b] - parType[a]; });
    if (types.length) add(w, el('div', { class: 'bcl-card' }, el('h3', null, 'Par type'), el('ul', { class: 'bcl-bars' }, types.map(function (k) { return el('li', null, el('span', null, LIB_CAT[k] || k), el('i', { class: 'bcl-pb' }, el('u', { style: 'width:' + (parType[k] / (e.utilise || 1) * 100).toFixed(1) + '%' })), el('b', null, taille(parType[k]))); }))));
    var gros = st.fichiers.slice().sort(function (a, b) { return b.taille - a.taille; }).slice(0, 8);
    if (gros.length) add(w, el('div', { class: 'bcl-card' }, el('h3', null, 'Les fichiers les plus volumineux'), el('ul', { class: 'bcl-ul' }, gros.map(function (f) { return el('li', null, el('button', { type: 'button', class: 'bcl-lnk', onclick: function () { detail(f); } }, f.nom), ' · ' + taille(f.taille) + (f.supprime_le ? ' (corbeille)' : '')); }))));
    add(w, el('div', { class: 'bcl-card' }, el('h3', null, 'Mes accès'), (e.acces || []).length ? el('ul', { class: 'bcl-ul' }, e.acces.map(function (a) {
      var src = { abonnement: 'Abonnement', achat: 'Achat', admin: 'Offert par BE+', promo: 'Code promo', essai: 'Essai gratuit', club: 'Pack club' }[a.source] || a.source;
      return el('li', null, T(src) + ' · ' + taille(a.quota) + (a.fin ? ' · ' + T((a.valide ? 'jusqu’au ' : 'terminé le ') + dateFr(a.fin)) : '') + (a.valide ? '' : ' · ' + T(a.statut !== 'actif' ? a.statut : 'inactif')));
    })) : el('p', { class: 'bcl-muted' }, 'Aucun accès pour le moment.'), el('p', { class: 'bcl-muted' }, 'Votre capacité est la plus grande de vos accès en cours. Gérer ou résilier un abonnement : Mon espace › Abonnement.')));
    add(w, el('h2', { class: 'bcl-h2' }, 'Augmenter ma capacité'));
    add(w, offres());
    add(w, carteCode());
    // protection des mineurs
    add(w, el('div', { class: 'bcl-card' }, el('h3', null, 'Protection des mineurs'),
      e.mineur ? el('p', null, 'Ce compte est protégé : pas de profil public ni de lien temporaire' + (e.accord_parental ? ' ; accord parental vérifié pour les recruteurs.' : ' ; pas de recruteurs sans accord parental vérifié par BE+.'))
        : el('div', null, el('p', { class: 'bcl-muted' }, 'Vous avez moins de 18 ans, ou vous gérez l’espace d’un enfant ? Activez la protection.'),
          el('button', { type: 'button', class: 'bcl-btn', onclick: function () {
            var t = prompt('Adresse e-mail du parent ou tuteur (facultatif) :') || '';
            if (!confirm('Activer la protection des mineurs ? Seul BE+ pourra la retirer.')) return;
            rpc('cloud_profil', { p_mineur: true, p_tuteur: t || null }).then(function (x) { st.etat = x; tout(); say('Protection activée.'); }, function (er) { say(messageErreur(er)); });
          } }, 'Activer la protection'))));
    // journal
    var j = el('ul', { class: 'bcl-ul bcl-j' }, el('li', { class: 'bcl-muted' }, 'Chargement…'));
    db(function (c) { return c.from('cloud_journal').select('*').eq('proprietaire', moi()).order('le', { ascending: false }).limit(60); }).then(function (l) {
      j.innerHTML = ''; var noms = {}; st.fichiers.forEach(function (f) { noms[f.id] = f.nom; });
      var A2 = { depot: 'Dépôt', ouverture: 'Ouvert par une personne autorisée', telechargement: 'Téléchargé', lien: 'Lien temporaire créé', 'lien-ouvert': 'Ouvert par lien temporaire', partage: 'Partage modifié', suppression: 'Effacé', export: 'Export de mes données', admin: 'Action de l’équipe BE+', essai: 'Essai ouvert', code: 'Code utilisé' };
      if (!l || !l.length) add(j, el('li', { class: 'bcl-muted' }, 'Rien pour l’instant.'));
      (l || []).forEach(function (x) { add(j, el('li', null, el('b', null, new Date(x.le).toLocaleString(LOC, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })), ' ' + T(A2[x.action] || x.action) + (x.fichier_id && noms[x.fichier_id] ? ' · ' + noms[x.fichier_id] : '') + (x.par && x.par !== moi() && st.noms[x.par] ? ' · ' + st.noms[x.par] : '') + (x.detail && x.action !== 'admin' ? ' · ' + T(x.action === 'partage' ? x.detail.replace(/[a-z]+/g, function (k) { return LIB_VIS[k] || k; }) : x.detail) : ''))); });
    }, function () { j.innerHTML = ''; });
    add(w, el('details', { class: 'bcl-card bcl-dt' }, el('summary', null, 'Journal des accès'), j));
    // mes données
    add(w, el('div', { class: 'bcl-card' }, el('h3', null, 'Mes données'),
      el('p', { class: 'bcl-muted' }, 'Récupérez la liste de vos fichiers, de vos accès et de votre journal, avec un lien de téléchargement pour chaque fichier (valable 24 heures). Vous pouvez aussi tout effacer.'),
      el('div', { class: 'bcl-actions' },
        el('button', { type: 'button', class: 'bcl-btn', onclick: function (ev) { var b = ev.currentTarget; b.disabled = true; appel({ action: 'exporter' }).then(function (r) { b.disabled = false; telecharger(new Blob([JSON.stringify(r, null, 2)], { type: 'application/json' }), 'be-plus-cloud-' + auj() + '.json'); say('Export prêt : ouvrez le fichier pour retrouver vos liens de téléchargement.'); }, function (e2) { b.disabled = false; say(messageErreur(e2)); }); } }, 'Exporter mes données'),
        el('button', { type: 'button', class: 'bcl-btn dan', onclick: function () { var v = prompt('Pour effacer TOUT votre espace BE+ Cloud (fichiers, partages, liens), écrivez EFFACER :'); if (v !== 'EFFACER') return; appel({ action: 'tout-effacer', confirmation: 'EFFACER' }).then(function (r) { say(r.efface + ' fichier(s) effacé(s).'); tout(); }, function (e2) { say(messageErreur(e2)); }); } }, 'Tout effacer'))));
    return w;
  }

  // ------------------------------------------------------------ chronologie de carrière (aussi affichée dans Ma trajectoire)
  // o = { d: données de Ma trajectoire, fichiers, minis, ouvrir(f), sauver(d) }
  function chronologie(o) {
    var d = o.d || {}, fichiers = (o.fichiers || []).filter(function (f) { return f.statut === 'pret' && !f.supprime_le; });
    var w = el('div', { class: 'bcl-stack bcl-chrono' }), filtre = (st && st.cf) || 'tout';
    var lies = {}; fichiers.forEach(function (f) { if (f.etape) (lies[f.etape] = lies[f.etape] || []).push(f); });
    var items = [];
    (d.carriere || []).forEach(function (c) { items.push({ k: c.type || 'moment', date: c.date, fin: c.fin, titre: c.titre, sous: c.detail, id: c.id, c: c }); });
    (d.matchs || []).forEach(function (m) { items.push({ k: 'match', date: m.date, titre: (m.adv ? 'Contre ' + m.adv : 'Match') + (m.score ? ' · ' + m.score : ''), sous: [m.comp, m.res === 'V' ? 'Victoire' : m.res === 'D' ? 'Défaite' : m.res === 'N' ? 'Nul' : '', m.note ? 'Note ' + m.note : ''].filter(Boolean).join(' · '), id: m.id }); });
    (d.perfs || []).forEach(function (p) { items.push({ k: 'perf', date: p.date, titre: p.epreuve || 'Performance', sous: [p.txt, p.lieu, p.comp].filter(Boolean).join(' · '), id: p.id }); });
    fichiers.forEach(function (f) { if (!f.etape && /^video\//.test(f.mime) && (f.favori || f.categorie === 'compilation' || f.categorie === 'sequence')) items.push({ k: 'video', date: f.date_evt || String(f.cree_le).slice(0, 10), titre: f.nom, sous: [LIB_CAT[f.categorie], f.club, f.rencontre].filter(Boolean).join(' · '), f: f }); });
    var F = { tout: 'Tout', club: 'Clubs', recompense: 'Récompenses', moment: 'Meilleurs moments', match: 'Matchs', perf: 'Performances', video: 'Vidéos' };
    add(w, el('div', { class: 'bcl-seg', role: 'group', 'aria-label': 'Afficher' }, Object.keys(F).map(function (k) { return el('button', { type: 'button', class: filtre === k ? 'is-on' : '', 'aria-pressed': String(filtre === k), onclick: function () { if (st) st.cf = k; o._cf = k; rafraichir(); } }, F[k]); })));
    if (o.sauver) add(w, el('div', { class: 'bcl-actions' }, el('button', { type: 'button', class: 'bcl-btn pri', onclick: function () { etape(null); } }, '＋ Ajouter une étape de carrière'), el('span', { class: 'bcl-muted' }, 'Ancien club, sélection, récompense, meilleur moment. Les matchs et performances viennent de Ma trajectoire.')));
    var vis = items.filter(function (x) { return x.date && (filtre === 'tout' || x.k === filtre || (filtre === 'video' && (lies[x.id] || []).some(function (f) { return /^video\//.test(f.mime); }))); })
      .sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    if (!vis.length) { add(w, el('p', { class: 'bcl-vide' }, 'Votre chronologie se remplit avec vos matchs et performances (Ma trajectoire), vos étapes de carrière et vos vidéos préférées.')); return w; }
    var saison = null, ol = null;
    var ICO = { club: '⌂', recompense: '★', moment: '✦', selection: '◆', match: '●', perf: '▲', video: '▶' };
    vis.forEach(function (x) {
      var s = saisonDe(x.date);
      if (s !== saison) { saison = s; add(w, el('h2', { class: 'bcl-h2 bcl-saison' }, 'Saison ' + s.replace('-', '–'))); ol = el('ol', { class: 'bcl-tl2' }); add(w, ol); }
      var fs = x.f ? [x.f] : (lies[x.id] || []);
      add(ol, el('li', { class: 'bcl-ti k-' + x.k },
        el('span', { class: 'bcl-tdot', 'aria-hidden': 'true' }, ICO[x.k] || '•'),
        el('div', { class: 'bcl-tc' },
          el('span', { class: 'bcl-td' }, dateFr(x.date, true) + (x.fin ? ' → ' + dateFr(x.fin, true) : '')),
          el('b', null, x.titre || ''), x.sous ? el('span', { class: 'bcl-muted' }, x.sous) : null,
          fs.length ? el('div', { class: 'bcl-tf' }, fs.slice(0, 6).map(function (f) { return el('button', { type: 'button', class: 'bcl-tfb', title: f.nom, onclick: function () { if (o.ouvrir) o.ouvrir(f); } }, vignette(f, o.minis)); })) : null,
          x.c && o.sauver ? el('button', { type: 'button', class: 'bcl-lnk bcl-tmod', onclick: function () { etape(x.c); } }, 'Modifier') : null)));
    });
    function rafraichir() { var n = chronologie(o); w.replaceWith(n); }
    function etape(c) {
      var x = c ? Object.assign({}, c) : { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), type: 'club', date: auj(), fin: '', titre: '', detail: '' };
      var ty = el('select', { class: 'bcl-in' }, [['club', 'Club (arrivée)'], ['selection', 'Sélection'], ['recompense', 'Récompense'], ['moment', 'Meilleur moment']].map(function (t) { return el('option', { value: t[0], selected: x.type === t[0] }, t[1]); }));
      var da = el('input', { class: 'bcl-in', type: 'date', value: x.date }), fi = el('input', { class: 'bcl-in', type: 'date', value: x.fin || '' });
      var ti = el('input', { class: 'bcl-in', value: x.titre, placeholder: 'ex. AS Cherbourg (N3), Meilleur buteur U17…' }), de = el('textarea', { class: 'bcl-in', rows: '2' }, x.detail || '');
      modal(el('div', { class: 'bcl-form' }, el('h2', null, c ? 'Modifier l’étape' : 'Nouvelle étape de carrière'),
        el('div', { class: 'bcl-fg' }, el('label', { class: 'bcl-f' }, el('span', null, 'Type'), ty), el('label', { class: 'bcl-f' }, el('span', null, 'Date'), da), el('label', { class: 'bcl-f' }, el('span', null, 'Jusqu’au (facultatif)'), fi),
          el('label', { class: 'bcl-f bcl-wide' }, el('span', null, 'Titre'), ti), el('label', { class: 'bcl-f bcl-wide' }, el('span', null, 'Détails'), de)),
        el('div', { class: 'bcl-actions' },
          el('button', { type: 'button', class: 'bcl-btn pri', onclick: function () {
            if (!ti.value.trim() || !da.value) { ti.focus(); return; }
            Object.assign(x, { type: ty.value, date: da.value, fin: fi.value || '', titre: ti.value.trim().slice(0, 120), detail: de.value.trim().slice(0, 600) });
            d.carriere = (d.carriere || []).filter(function (y) { return y.id !== x.id; }).concat([x]);
            o.d = d; o.sauver(d); fermerModal(); rafraichir();
          } }, 'Enregistrer'),
          c ? el('button', { type: 'button', class: 'bcl-btn dan', onclick: function () { if (!confirm('Retirer cette étape ?')) return; d.carriere = (d.carriere || []).filter(function (y) { return y.id !== x.id; }); o.d = d; o.sauver(d); fermerModal(); rafraichir(); } }, 'Retirer') : null,
          el('button', { type: 'button', class: 'bcl-btn', onclick: fermerModal }, 'Annuler'))));
    }
    return w;
  }
  // Étapes de carrière enregistrées dans Ma trajectoire (même stockage : appareil + compte)
  function sauverTrajectoire(d) {
    d = d || {}; d.v = d.v || 1; d.maj = Date.now(); if (st) st.traj = d;
    try { localStorage.setItem(cleTraj(), JSON.stringify(d)); } catch (e) {}
    if (A() && moi()) db(function (c) { return c.from('athlete_trajectoire').upsert({ user_id: moi(), donnees: d, maj_le: new Date(d.maj).toISOString() }); }).then(function () {}, function () { say('Étape gardée sur cet appareil (lancez supabase/trajectoire.sql pour la copier dans le compte).'); });
  }

  // ------------------------------------------------------------ fenêtres modales
  function modal(contenu, surFermer) {
    fermerModal();
    var hote = st ? st.root : document.body;
    var m = el('div', { class: 'bcl-modal', onclick: function (e) { if (e.target === m) fermerModal(); } }, contenu);
    m._fermer = surFermer; hote.appendChild(m);
    var f = contenu.querySelector('input, select, textarea, button'); if (f) setTimeout(function () { try { f.focus({ preventScroll: true }); } catch (e) {} }, 30);
  }
  function fermerModal() {
    document.querySelectorAll('.bcl-modal').forEach(function (m) {
      m.querySelectorAll('video, audio').forEach(function (v) { try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) {} });
      if (m._fermer) try { m._fermer(); } catch (e) {}
      m.remove();
    });
  }

  // ------------------------------------------------------------ lien temporaire (page publique, sans compte)
  function ouvrirLien(token) {
    css();
    var page = el('div', { id: 'bcl', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Fichier partagé' });
    var w = el('div', { class: 'bcl-wrap' }, el('p', { class: 'bcl-muted' }, 'Ouverture du fichier partagé…'));
    add(page, el('header', { class: 'bcl-top' }, el('div', { class: 'bcl-brand' }, el('span', { class: 'bcl-k' }, 'Partagé avec BE+ Cloud'), el('b', null, 'Fichier partagé')),
      el('button', { type: 'button', class: 'bcl-x', onclick: function () { page.remove(); document.body.style.overflow = ''; try { history.replaceState(null, '', '#/'); } catch (e) {} } }, 'Fermer')), el('main', { class: 'bcl-main' }, w));
    document.body.appendChild(page); document.body.style.overflow = 'hidden';
    var sans = window.CasaAuth && window.CasaAuth.on && window.CasaAuth.client;
    var p = sans ? window.CasaAuth.client().then(function (c) { return c.functions.invoke('cloud', { body: { action: 'lien-ouvrir', token: token } }); }).then(function (r) {
      if (!r.error) return r.data;
      var ctx = r.error.context; return (ctx && ctx.json ? ctx.json() : Promise.resolve({})).then(function (b) { throw new Error((b && b.error) || 'Ce lien a expiré.'); });
    }) : Promise.reject(new Error('Service indisponible.'));
    p.then(function (r) {
      w.innerHTML = '';
      add(w, el('h1', { class: 'bcl-h1' }, r.nom), el('p', { class: 'bcl-muted' }, [LIB_CAT[r.categorie], taille(r.taille), r.date_evt ? dateFr(r.date_evt, true) : '', 'lien valable jusqu’au ' + new Date(r.fin).toLocaleString(LOC)].filter(Boolean).join(' · ')));
      if (r.description) add(w, el('p', null, r.description));
      var l = el('div', { class: 'bcl-lect' });
      if (r.externe) {
        add(w, el('a', { class: 'bcl-lienv', href: r.url, target: '_blank', rel: 'noopener noreferrer' }, r.miniature ? el('img', { src: r.miniature, alt: '' }) : null, el('span', null, el('b', null, r.nom), el('small', null, domaine(r.url) + ' ↗'))),
          el('p', { class: 'bcl-muted' }, 'Lien confié par un sportif via BE+ Cloud.'));
        return;
      }
      if (/^video\//.test(r.mime)) add(l, el('video', { src: r.url, controls: true, playsinline: true, poster: r.miniature || null }));
      else if (/^image\//.test(r.mime)) add(l, el('img', { src: r.url, alt: r.nom }));
      else if (r.mime === 'application/pdf') add(l, el('iframe', { src: r.url, title: r.nom }));
      add(w, l, el('div', { class: 'bcl-actions' }, el('a', { class: 'bcl-btn pri', href: r.telecharger, rel: 'noopener' }, '⬇ Télécharger')),
        el('p', { class: 'bcl-muted' }, 'Ce fichier vous a été confié par un sportif via BE+ Cloud. Merci de ne pas le diffuser sans son accord.'));
    }, function (e) { w.innerHTML = ''; add(w, el('div', { class: 'bcl-note bcl-warn' }, el('b', null, 'Lien indisponible'), el('p', null, messageErreur(e)))); });
  }

  // ------------------------------------------------------------ point d'accroche : enregistrer depuis un autre outil
  // Ex. Analyse vidéo : CasaCloud.enregistrer(new File([json], 'analyse.json', { type: 'application/json' }), { categorie: 'analyse', source: 'analyse' })
  function domaine(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } }
  // Ajouter un lien ou un article (rien n'est copié : la fiche garde l'adresse, le titre et une image)
  function ajouterLien(m) {
    var url = el('input', { class: 'bcl-in', type: 'url', value: m.url || '', placeholder: 'https://…', 'aria-label': 'Adresse' });
    var titre = el('input', { class: 'bcl-in', value: m.nom || '', placeholder: 'ex. Mon doublé contre Granville (Ouest-France)', 'aria-label': 'Titre' });
    var image = el('input', { class: 'bcl-in', type: 'url', value: m.image || '', placeholder: 'facultatif : https://…/photo.jpg', 'aria-label': 'Image' });
    var form = champsClassement(Object.assign({ categorie: 'lien' }, m));
    modal(el('div', { class: 'bcl-form' },
      el('h2', null, 'Ajouter un lien ou un article'),
      el('p', { class: 'bcl-muted' }, 'Article de presse, page de club, vidéo YouTube, résultats… Rien n’est copié : seule la fiche est gardée, et elle ne prend pas de place dans votre espace.'),
      el('label', { class: 'bcl-f' }, el('span', null, 'Adresse'), url),
      el('label', { class: 'bcl-f' }, el('span', null, 'Titre'), titre),
      el('label', { class: 'bcl-f' }, el('span', null, 'Image (facultatif)'), image),
      form.el,
      el('div', { class: 'bcl-actions' }, el('button', { type: 'button', class: 'bcl-btn pri', onclick: function () {
        var u = url.value.trim(); if (u && !/^https?:\/\//i.test(u)) u = 'https://' + u;
        if (!/^https?:\/\/[^ ]+\.[^ ]+/i.test(u)) { say('Collez l’adresse complète (https://…).'); url.focus(); return; }
        var v = form.lire();
        enregistrerLien(Object.assign(v, { url: u, nom: titre.value.trim(), image: image.value.trim() })).then(function (n) {
          fermerModal(); if (st) { st.fichiers.unshift(n); chargerEtat().then(dessiner); } say('« ' + n.nom + ' » est dans votre BE+ Cloud.');
        }, function (e) { say(messageErreur(e)); });
      } }, 'Enregistrer'), el('button', { type: 'button', class: 'bcl-btn', onclick: fermerModal }, 'Annuler'))));
  }
  // Point d'accroche : CasaCloud.enregistrerLien({ url, nom, image, categorie: 'article', date_evt, discipline, club, … }) → Promise(fiche)
  function enregistrerLien(meta) {
    if (!A() || !moi()) return Promise.reject(new Error('Connectez-vous pour enregistrer dans Ma trajectoire.'));
    var m = Object.assign({}, meta || {}); Object.keys(m).forEach(function (k) { if (m[k] == null || m[k] === '') delete m[k]; });
    return rpc('cloud_ajouter_lien', { p: m }).then(function (r) { return Array.isArray(r) ? r[0] : r; });
  }
  function enregistrer(blob, meta) {
    meta = meta || {};
    if (!A() || !moi()) return Promise.reject(new Error('Connectez-vous pour enregistrer dans BE+ Cloud.'));
    var nom = meta.nom || blob.name || ('fichier-' + auj());
    var f = blob instanceof File ? blob : (function () { try { return new File([blob], nom, { type: blob.type || 'application/octet-stream', lastModified: Date.now() }); } catch (e) { blob.name = nom; blob.lastModified = Date.now(); return blob; } })();
    return rpc('cloud_etat').then(function (e) {
      if (!e || !(e.quota > 0)) throw Object.assign(new Error('Votre espace BE+ Cloud n’est pas ouvert : essai gratuit, code ou offre dans Ma trajectoire › BE+ Cloud.'), { pasOuvert: true });
      if (f.size > e.quota - e.utilise) throw new Error('Plus assez de place dans votre BE+ Cloud (' + taille(Math.max(0, e.quota - e.utilise)) + ' libres).');
      var m = Object.assign({}, meta); delete m.nom;
      return lancer(f, m, nom);
    });
  }

  // ------------------------------------------------------------ styles (thème BE+ : bleu de rade, soleil, angles droits)
  function css() {
    if (document.getElementById('bcl-css')) return;
    var s = document.createElement('style'); s.id = 'bcl-css';
    s.textContent = [
      '#bcl{--r:#10283a;--s:#f2b33d;position:fixed;inset:0;z-index:9050;background:var(--bg,#e9efee);color:var(--text,#142b3b);display:flex;flex-direction:column;font-family:Inter,system-ui,sans-serif;font-size:15px;line-height:1.5}',
      '#bcl *,#bcl-toast *{box-sizing:border-box}',
      '.bcl-top{display:flex;align-items:center;gap:.8rem;background:var(--r);color:#fff;padding:calc(.6rem + env(safe-area-inset-top,0px)) max(16px,env(safe-area-inset-right,0px)) .6rem max(16px,env(safe-area-inset-left,0px));border-bottom:3px solid var(--s)}',
      '.bcl-brand{display:flex;flex-direction:column;flex:1;min-width:0}.bcl-brand b{font:800 20px/1.1 "League Spartan",sans-serif;text-transform:uppercase}',
      '.bcl-k,.bcl-k2{display:block;font:700 11.5px/1.2 "Barlow Condensed",sans-serif;text-transform:uppercase;letter-spacing:.12em;color:var(--s)}.bcl-k2{color:var(--muted,#587080)}',
      '.bcl-jm{display:flex;flex-direction:column;gap:3px;font-size:12px;color:#c9d6dc;min-width:120px}.bcl-jm i{display:block;height:5px;background:rgba(255,255,255,.18)}.bcl-jm u{display:block;height:100%;background:var(--s)}@media(max-width:520px){.bcl-jm{display:none}}',
      '.bcl-x{min-height:40px;padding:.4rem .8rem;border:1.5px solid rgba(255,255,255,.6);background:transparent;color:#fff;font:800 12.5px/1 "League Spartan",sans-serif;text-transform:uppercase;cursor:pointer;border-radius:0}.bcl-x:hover,.bcl-x:focus-visible{background:#fff;color:var(--r)}',
      '.bcl-tabs{display:flex;overflow-x:auto;background:var(--surface,#fff);border-bottom:1px solid var(--line,#d3dedc);padding:0 max(8px,env(safe-area-inset-left,0px));scrollbar-width:none}.bcl-tabs::-webkit-scrollbar{display:none}',
      '.bcl-tab{flex:none;min-height:46px;padding:.6rem .9rem;border:0;border-bottom:3px solid transparent;background:none;color:var(--muted,#587080);font:800 13px/1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.03em;cursor:pointer}.bcl-tab.is-on{color:var(--ink,#10283a);border-bottom-color:var(--s)}',
      '.bcl-main{flex:1;overflow:auto;-webkit-overflow-scrolling:touch}',
      '.bcl-wrap{max-width:1120px;margin:0 auto;padding:1.1rem max(16px,env(safe-area-inset-right,0px)) calc(5rem + env(safe-area-inset-bottom,0px)) max(16px,env(safe-area-inset-left,0px))}',
      '.bcl-stack{display:flex;flex-direction:column;gap:.9rem}',
      '.bcl-hero{background:radial-gradient(120% 90% at 50% 0%,#1d4561 0%,#10283a 60%,#0b1c29 100%);color:#fff;padding:1.4rem 1.2rem;border-bottom:3px solid var(--s)}',
      '.bcl-hero h1,.bcl-h1{font:800 clamp(1.5rem,4.4vw,2.3rem)/1.05 "League Spartan",sans-serif;text-transform:uppercase;margin:.3rem 0 .5rem;text-wrap:balance}.bcl-hero p{margin:.3rem 0 .8rem;color:#c9d6dc;max-width:60ch}',
      '.bcl-h2{font:800 17px/1.2 "League Spartan",sans-serif;text-transform:uppercase;margin:.6rem 0 0;color:var(--ink,#10283a)}',
      '.bcl-muted{color:var(--muted,#587080);font-size:13.5px;margin:0}',
      '.bcl-vide{padding:2rem 1rem;text-align:center;color:var(--muted,#587080);border:1.5px dashed var(--line,#c6d3d1)}',
      '.bcl-note{background:var(--surface,#fff);border-left:4px solid var(--s);padding:.8rem 1rem}.bcl-note p{margin:.3rem 0 0}.bcl-warn{border-left-color:#d4572a}',
      '.bcl-btn{display:inline-flex;align-items:center;justify-content:center;gap:.35rem;min-height:42px;padding:.45rem .95rem;border:1.5px solid var(--ink,#10283a);background:var(--surface,#fff);color:var(--ink,#10283a);font:800 12.5px/1.1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.03em;cursor:pointer;border-radius:0;text-decoration:none}',
      '.bcl-btn.pri{background:var(--r);border-color:var(--r);color:#fff}.bcl-btn.pri:hover{background:#1d4561}.bcl-btn.dan{border-color:#b3412a;color:#b3412a}.bcl-btn.is-on{background:var(--s);border-color:var(--s);color:#10283a}.bcl-btn:disabled{opacity:.5;cursor:default}',
      '.bcl-hero .bcl-btn.pri{background:var(--s);border-color:var(--s);color:#10283a}',
      '.bcl-lienv{display:grid;grid-template-columns:minmax(0,160px) 1fr;gap:.8rem;align-items:center;text-decoration:none;color:inherit;border:1px solid var(--line,#d3dedc);background:var(--surface,#fff);padding:.6rem}.bcl-lienv img{width:100%;aspect-ratio:16/9;object-fit:cover;display:block}.bcl-lienv b{display:block;font-size:16px;line-height:1.25}.bcl-lienv small{display:block;color:var(--muted,#587080);margin-top:.3rem}.bcl-lienv:not(:has(img)){grid-template-columns:1fr}.bcl-lnk.bcl-tmod{align-self:flex-start;padding:.2rem 0}.bcl-lnk{border:0;background:none;color:var(--ink,#10283a);text-decoration:underline;font:inherit;font-weight:600;cursor:pointer;padding:.2rem}',
      '.bcl-actions{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center}.bcl-sp{flex:1}',
      '.bcl-row{display:flex;gap:.5rem;flex-wrap:wrap;align-items:flex-end}.bcl-row .bcl-in{flex:1;min-width:140px}',
      '.bcl-in{min-height:42px;padding:.45rem .6rem;border:1.5px solid var(--line,#c6d3d1);background:var(--surface,#fff);color:var(--text,#142b3b);font:inherit;font-size:15px;border-radius:0;width:100%}.bcl-in:focus{outline:2px solid var(--s);outline-offset:0;border-color:var(--ink,#10283a)}',
      'textarea.bcl-in{resize:vertical}',
      '.bcl-drop{border:2px dashed var(--line,#b9c9c6);background:var(--surface,#fff);padding:1.2rem;text-align:center;color:var(--muted,#587080);cursor:pointer}.bcl-drop.is-over,.bcl-drop:focus-visible{border-color:var(--s);background:#fff8e6;outline:none}',
      '.bcl-filtres{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center}.bcl-filtres .bcl-in{width:auto;min-width:0;max-width:220px;font-size:14px}',
      '.bcl-chk{display:flex;gap:.45rem;align-items:flex-start;font-size:14px;cursor:pointer}.bcl-chk input{margin-top:.25rem}',
      '.bcl-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:.8rem}@media(max-width:520px){.bcl-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:.55rem}}',
      '.bcl-c{display:flex;flex-direction:column;gap:.25rem;text-align:left;border:1px solid var(--line,#d3dedc);background:var(--surface,#fff);padding:0 0 .6rem;cursor:pointer;color:inherit;font:inherit;border-radius:0;min-width:0}.bcl-c:hover,.bcl-c:focus-visible{border-color:var(--ink,#10283a);outline:none}',
      '.bcl-c>*:not(.bcl-vi){padding:0 .6rem}',
      '.bcl-vi{position:relative;aspect-ratio:16/9;background:#10283a;display:flex;align-items:center;justify-content:center;overflow:hidden}.bcl-vi img{width:100%;height:100%;object-fit:cover;display:block}',
      '.bcl-ic{color:var(--s);font:800 22px/1 "League Spartan",sans-serif}.bcl-du{position:absolute;right:4px;bottom:4px;background:rgba(0,0,0,.7);color:#fff;font-size:11.5px;padding:1px 5px}',
      '.bcl-cn{font-weight:700;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-top:.35rem}.bcl-cm{font-size:12.5px;color:var(--muted,#587080)}',
      '.bcl-ct{display:flex;flex-wrap:wrap;gap:.25rem}.bcl-ct i,.bcl-tags i{font-style:normal;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;background:#e6eef0;color:#10283a;padding:1px 6px}.bcl-ct i.bcl-vis{background:var(--s)}.bcl-ct i.bcl-warn{background:#fbe1d8}',
      '.bcl-tags{display:flex;flex-wrap:wrap;gap:.3rem}.bcl-tags i.auto{background:transparent;border:1px solid var(--line,#c6d3d1);color:var(--muted,#587080)}',
      '.bcl-grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:.8rem}',
      '.bcl-card{background:var(--surface,#fff);border:1px solid var(--line,#d3dedc);padding:1rem}.bcl-card h3{font:800 15px/1.2 "League Spartan",sans-serif;text-transform:uppercase;margin:0 0 .4rem}.bcl-card p{margin:0 0 .7rem}',
      '.bcl-seg{display:flex;flex-wrap:wrap;gap:0}.bcl-seg button{min-height:38px;padding:.35rem .8rem;border:1.5px solid var(--ink,#10283a);margin:0 -1.5px -1.5px 0;background:var(--surface,#fff);color:var(--ink,#10283a);font:700 12.5px/1 "League Spartan",sans-serif;text-transform:uppercase;cursor:pointer;border-radius:0}.bcl-seg button.is-on{background:var(--r);color:#fff}',
      '.bcl-offres{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:.7rem}',
      '.bcl-offre{display:flex;flex-direction:column;gap:.3rem;background:var(--surface,#fff);border:1px solid var(--line,#d3dedc);border-top:3px solid var(--s);padding:.9rem}.bcl-offre.is-off{opacity:.55}',
      '.bcl-go{font:800 28px/1 "League Spartan",sans-serif;color:var(--ink,#10283a)}.bcl-on{font-weight:700;font-size:13.5px}.bcl-prix{font:700 15px/1.2 Inter,sans-serif}.bcl-offre ul{margin:.2rem 0 .5rem;padding-left:1.1rem;font-size:13px;color:var(--muted,#587080);flex:1}',
      '.bcl-tr{position:sticky;bottom:0;background:var(--r);color:#fff;padding:.5rem max(16px,env(safe-area-inset-left,0px)) calc(.5rem + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:.3rem;max-height:40vh;overflow:auto;border-top:3px solid var(--s)}',
      '.bcl-tl{display:grid;grid-template-columns:minmax(0,1fr) 120px auto auto auto;gap:.5rem;align-items:center;font-size:13px}.bcl-tn{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.bcl-tr .bcl-lnk{color:#fff}@media(max-width:560px){.bcl-tl{grid-template-columns:minmax(0,1fr) auto auto auto}.bcl-tn{grid-column:1/-1}.bcl-tl .bcl-pb{min-width:0}}',
      
      '.bcl-pb{display:block;height:6px;background:rgba(127,150,160,.3)}.bcl-pb u{display:block;height:100%;background:var(--s);transition:width .3s}.bcl-pb.big{height:10px;background:rgba(255,255,255,.18);margin:.4rem 0}',
      '#bcl-toast{position:fixed;left:max(12px,env(safe-area-inset-left,0px));right:max(12px,env(safe-area-inset-right,0px));bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:10050;max-width:520px;margin:0 auto;background:var(--r,#10283a);color:#fff;font:14px/1.4 Inter,system-ui,sans-serif;border-top:3px solid #f2b33d;box-shadow:0 8px 28px rgba(0,0,0,.35);padding:.6rem .8rem 0}',
      '#bcl-toast>b{font:800 12px/1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.08em;color:#f2b33d}#bcl-toast .bcl-tr{position:static;padding:.4rem 0 .6rem;border:0}',
      '.bcl-modal{position:fixed;inset:0;z-index:9100;background:rgba(6,16,24,.62);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:max(12px,env(safe-area-inset-top,0px)) 12px 12px}',
      '.bcl-form{background:var(--surface,#fff);color:var(--text,#142b3b);width:100%;max-width:760px;padding:1.1rem 1.1rem 1.3rem;display:flex;flex-direction:column;gap:.8rem;margin:auto 0;border-top:3px solid var(--s)}.bcl-form h2{font:800 19px/1.2 "League Spartan",sans-serif;text-transform:uppercase;margin:0;overflow-wrap:anywhere}',
      '.bcl-dh{display:flex;gap:.6rem;align-items:flex-start}.bcl-dh h2{flex:1}.bcl-x2{min-width:42px;min-height:42px;border:1.5px solid var(--ink,#10283a);background:none;color:var(--ink,#10283a);font-size:18px;cursor:pointer;border-radius:0}',
      '.bcl-fg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.6rem}@media(max-width:640px){.bcl-fg{grid-template-columns:1fr 1fr}}.bcl-wide{grid-column:1/-1}',
      '.bcl-f{display:flex;flex-direction:column;gap:.2rem;font-size:13px;font-weight:600;color:var(--muted,#587080)}',
      '.bcl-lect{background:#0b1c29;display:flex;align-items:center;justify-content:center;min-height:160px}.bcl-lect video,.bcl-lect img{max-width:100%;max-height:70vh;display:block}.bcl-lect iframe{width:100%;height:70vh;border:0;background:#fff}.bcl-lect .bcl-vi{width:100%}',
      '.bcl-dt>summary{cursor:pointer;font:800 14px/1.2 "League Spartan",sans-serif;text-transform:uppercase;padding:.5rem 0;color:var(--ink,#10283a)}.bcl-dt[open]>summary{margin-bottom:.5rem}',
      '.bcl-vis-l{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:.45rem}',
      '.bcl-vo{display:grid;grid-template-columns:auto 1fr;gap:.1rem .5rem;border:1.5px solid var(--line,#c6d3d1);padding:.55rem .6rem;cursor:pointer}.bcl-vo input{grid-row:1/3;margin-top:.2rem}.bcl-vo b{font-size:14px}.bcl-vo span{font-size:12.5px;color:var(--muted,#587080)}.bcl-vo.is-on{border-color:var(--ink,#10283a);background:#fff8e6}.bcl-vo.is-off{opacity:.5;cursor:default}',
      '.bcl-ul{margin:0;padding-left:1.1rem;display:flex;flex-direction:column;gap:.25rem;font-size:14px}.bcl-j{list-style:none;padding:0;max-height:340px;overflow:auto}.bcl-j b{font-weight:700;margin-right:.3rem}',
      '.bcl-res{display:flex;flex-wrap:wrap;gap:.4rem}',
      '.bcl-bars{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:.35rem}.bcl-bars li{display:grid;grid-template-columns:160px 1fr 70px;gap:.6rem;align-items:center;font-size:13.5px}.bcl-bars b{text-align:right}',
      '.bcl-cam{width:100%;max-height:60vh;background:#000}',
      // chronologie
      '.bcl-saison{border-bottom:2px solid var(--s);padding-bottom:.2rem}',
      '.bcl-tl2{list-style:none;margin:0;padding:0 0 0 1.4rem;border-left:2px solid var(--line,#c6d3d1);display:flex;flex-direction:column;gap:.8rem}',
      '.bcl-ti{position:relative}.bcl-tdot{position:absolute;left:calc(-1.4rem - 13px);top:.1rem;width:24px;height:24px;display:flex;align-items:center;justify-content:center;background:var(--r);color:var(--s);font-size:12px}',
      '.bcl-ti.k-club .bcl-tdot,.bcl-ti.k-recompense .bcl-tdot{background:var(--s);color:var(--r)}',
      '.bcl-tc{display:flex;flex-direction:column;gap:.15rem;background:var(--surface,#fff);border:1px solid var(--line,#d3dedc);padding:.6rem .75rem}.bcl-td{font:700 11.5px/1.2 "Barlow Condensed",sans-serif;text-transform:uppercase;letter-spacing:.08em;color:var(--muted,#587080)}',
      '.bcl-tf{display:flex;gap:.35rem;flex-wrap:wrap;margin-top:.35rem}.bcl-tfb{width:112px;padding:0;border:1px solid var(--line,#d3dedc);background:none;cursor:pointer}',
      '[data-cb-theme="dark"] #bcl .bcl-vo.is-on,[data-cb-theme="dark"] #bcl .bcl-drop.is-over{background:#2a2412}',
      // ===== habillage « nuit BE+ » (comme Ma trajectoire) : photo du Cotentin assombrie, verre, angles droits, filets or
      '#bcl{--bg:#06121c;--surface:rgba(13,33,49,.66);--line:rgba(255,255,255,.13);--line-2:rgba(255,255,255,.26);--ink:#fff;--text:#e6eef2;--muted:#93a9b6;color:var(--text);background:linear-gradient(180deg,rgba(6,18,28,.25) 0%,rgba(6,18,28,.72) 42%,#06121c 80%),#06121c url(/assets/apropos/immersion/fort-rade.jpg) 50% 0/cover no-repeat}',
      '#bcl .bcl-top{background:rgba(6,18,28,.55);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border-bottom:1px solid rgba(242,179,61,.55)}',
      '#bcl .bcl-tabs{background:rgba(6,18,28,.35);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}#bcl .bcl-tab{color:#9fb3bf}#bcl .bcl-tab.is-on{color:#fff}',
      '#bcl .bcl-c,#bcl .bcl-card,#bcl .bcl-offre,#bcl .bcl-note,#bcl .bcl-drop,#bcl .bcl-tc,#bcl .bcl-lienv{background:var(--surface);-webkit-backdrop-filter:blur(16px) saturate(120%);backdrop-filter:blur(16px) saturate(120%)}',
      '#bcl .bcl-hero{background:linear-gradient(180deg,rgba(13,33,49,.35),rgba(13,33,49,.75));border:1px solid var(--line);border-bottom:2px solid var(--s)}',
      '#bcl .bcl-btn{background:rgba(255,255,255,.05);border-color:rgba(255,255,255,.55);color:#fff}#bcl .bcl-btn:hover,#bcl .bcl-btn:focus-visible{background:#fff;color:#10283a}',
      '#bcl .bcl-btn.pri{background:var(--s);border-color:var(--s);color:#10283a}#bcl .bcl-btn.pri:hover{background:#ffd27a}#bcl .bcl-btn.dan{border-color:#e0674f;color:#ff9b85}#bcl .bcl-btn.is-on{background:var(--s);color:#10283a;border-color:var(--s)}',
      '#bcl .bcl-in{background:rgba(255,255,255,.06);color:#fff;border-color:var(--line-2)}#bcl select.bcl-in option{background:#10283a;color:#fff}#bcl .bcl-in::placeholder{color:#8aa0ad}',
      '#bcl .bcl-form{background:#0d2131;color:var(--text);border:1px solid var(--line);border-top:3px solid var(--s)}#bcl .bcl-modal{background:rgba(3,10,16,.72)}',
      '#bcl .bcl-vo.is-on,#bcl .bcl-drop.is-over{background:rgba(242,179,61,.14)}#bcl .bcl-lnk{color:#fff}#bcl .bcl-go{color:#fff}',
      '#bcl .bcl-c .bcl-cn{color:#fff}#bcl .bcl-vi{background:rgba(6,18,28,.8)}',
      // frise de la chronologie (dans BE+ Cloud et dans Ma trajectoire) : fil or et repères lumineux
      '#bcl .bcl-tl2,#tj .bcl-tl2{border-left:1px solid rgba(242,179,61,.6)}#bcl .bcl-tdot,#tj .bcl-tdot{box-shadow:0 0 12px rgba(242,179,61,.45);border:1px solid rgba(242,179,61,.7)}',
      '#tj .bcl-tc{-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px)}#tj .bcl-btn{background:rgba(255,255,255,.05);border-color:rgba(255,255,255,.55);color:#fff}#tj .bcl-btn.pri,#tj .bcl-btn.is-on{background:#f2b33d;border-color:#f2b33d;color:#10283a}#tj .bcl-lnk{color:#fff}'
    ].join('\n');
    document.head.appendChild(s);
  }

  // Mes fichiers et leurs miniatures, pour la chronologie affichée dans Ma trajectoire
  function mesFichiers() {
    if (!A() || !moi()) return Promise.resolve({ fichiers: [], minis: {}, ouvert: false });
    return Promise.all([
      rpc('cloud_etat').catch(function () { return {}; }),
      db(function (c) { return c.from('cloud_fichiers').select('*').eq('user_id', moi()).eq('statut', 'pret').is('supprime_le', null).order('cree_le', { ascending: false }).limit(3000); }).catch(function () { return []; })
    ]).then(function (r) {
      var fs = r[1] || [], ids = fs.filter(function (f) { return f.miniature && (f.etape || f.favori || f.categorie === 'compilation' || f.categorie === 'sequence'); }).map(function (f) { return f.id; }).slice(0, 120);
      var out = { fichiers: fs, minis: {}, ouvert: (r[0] && r[0].quota) > 0 };
      if (!ids.length) return out;
      return appel({ action: 'miniatures', ids: ids }).then(function (m) { out.minis = (m && m.urls) || {}; return out; }, function () { return out; });
    });
  }

  return { open: open, fermer: fermer, enregistrer: enregistrer, enregistrerLien: enregistrerLien, ajouterLien: function (m) { css(); ajouterLien(m || {}); }, mesFichiers: mesFichiers, chronologie: function (o) { css(); return chronologie(o); }, ouvrirLien: ouvrirLien, sauverTrajectoire: sauverTrajectoire,
    _etat: function () { return st; }, _file: function () { return file; }, _taille: taille, _categorieDe: categorieDe, _saisonDe: saisonDe };
})();
window.CasaCloud = CasaCloud;
