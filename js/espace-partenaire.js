/*!
 * Casa Besports — l'espace partenaire (placement de produits, offres aux abonnés, cadeaux de fidélité).
 *  - L'administrateur donne l'accès : Espace admin › Partenaires › « Accès » (une adresse e-mail = un partenaire).
 *  - Le partenaire se connecte avec cette adresse, ouvre « Espace partenaire » (pied de page, page Partenaires,
 *    recherche, Mon espace) et propose ses fiches : produit à mettre en avant, offre pour les abonnés BE+,
 *    ou cadeau de fidélité des Jeux (10 000 points). Photo, prix, lien vers sa boutique, dates.
 *  - Chaque fiche est vérifiée par l'administrateur (Espace admin › Partenaires › « À valider ») avant d'apparaître :
 *    sur la fiche du partenaire (page Partenaires), et pour les cadeaux dans Jeux › Mes cartes.
 * Données : supabase/partenaires-redaction.sql (droits vérifiés par Supabase). Guide : docs/ESPACE-PARTENAIRES.md
 */
var CasaEspacePartenaire = (function () {
  'use strict';
  var A = function () { return window.CasaAuth || {}; };
  var RADE = '#10283A', SOLEIL = '#F2B33D';
  var TYPES = [['produit', 'Produit à mettre en avant', 'Un article, un service ou une nouveauté de votre commerce'],
    ['offre', 'Offre pour les abonnés BE+', 'Une remise ou un avantage réservé aux abonnés'],
    ['cadeau', 'Cadeau de fidélité (Jeux)', 'Offert aux joueurs qui atteignent 10 000 points (ex. carte cadeau)']];
  var STATUTS = { propose: ['En attente de validation', '#8a5a00'], publie: ['En ligne', '#1d5e3a'], refuse: ['Refusée', '#9b1c2b'], retire: ['Retirée', '#4a5560'] };
  var P = { publies: null, charge: false };
  var st = null;

  // ---------------------------------------------------------------- outils
  function el(tag, attrs) {
    var e = document.createElement(tag); attrs = attrs || {};
    Object.keys(attrs).forEach(function (k) {
      var v = attrs[k]; if (v == null || v === false) return;
      if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v;
      else if (k === 'value') e.value = v; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2).toLowerCase(), v);
      else e.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) add(e, arguments[i]);
    return e;
  }
  function add(e, c) { if (c == null || c === false) return; if (Array.isArray(c)) { c.forEach(function (x) { add(e, x); }); return; } e.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c))); }
  function db(fn) { var a = A(); return a.db ? a.db(fn) : Promise.reject(new Error('Comptes non configurés')); }
  function sqlManquant(e) { return /partenaires_|mon_partenaire|does not exist|PGRST20[25]|42P01|42883|schema cache/i.test(String((e && (e.message || e.code)) || '')); }
  function say(t) { if (window.CasaSite && window.CasaSite.say) window.CasaSite.say(t); else window.alert(t); }
  function partenaires() { return (window.CASA_PARTENAIRES || []).filter(function (p) { return p && p.id && p.name; }); }
  function nomPartenaire(id) { var p = partenaires().find(function (x) { return x.id === id; }); return p ? p.name : id; }
  function dateFr(d) { try { return new Date(d + (String(d).length === 10 ? 'T12:00:00' : '')).toLocaleDateString('fr-FR'); } catch (e) { return d; } }
  function rafraichirSite() { try { if (window.CasaSite) window.CasaSite.setState({ epTick: Date.now() }); } catch (e) {} }

  // ---------------------------------------------------------------- fiches publiées (pour tout le monde)
  function charger(force) {
    if ((P.charge && !force) || !A().on || !A().db) return;
    P.charge = true;
    db(function (c) { return c.from('partenaires_produits').select('id, partenaire, type, titre, description, prix, lien, image, debut, fin').eq('statut', 'publie').order('modifie_le', { ascending: false }).limit(200); })
      .then(function (r) { P.publies = r || []; rafraichirSite(); }, function () { P.publies = []; });
  }
  function publies() { if (P.publies === null) charger(); return P.publies || []; }
  // Les fiches d'un partenaire, pour sa page (produits et offres ; les cadeaux vont dans Jeux)
  function produitsDe(id) {
    return publies().filter(function (x) { return x.partenaire === id; }).map(function (x) {
      return { cls: x.image ? '' : 'is-noimg', titre: x.titre, desc: x.description || '', prix: x.prix || '', hasPrix: !!x.prix, img: x.image || '', hasImg: !!x.image, lien: x.lien || '', hasLien: !!x.lien,
        type: (TYPES.find(function (t) { return t[0] === x.type; }) || TYPES[0])[1], abonnes: x.type === 'offre', cadeau: x.type === 'cadeau',
        quand: x.fin ? 'Jusqu’au ' + dateFr(x.fin) : '', hasQuand: !!x.fin };
    });
  }
  // Les cadeaux de fidélité proposés par les partenaires et validés (lus par js/jeux.js)
  function cadeaux() {
    return publies().filter(function (x) { return x.type === 'cadeau'; }).map(function (x) {
      return { id: 'pp-' + x.id, type: 'commercant', titre: x.titre, partenaire: x.partenaire, partNom: nomPartenaire(x.partenaire), valeur: x.prix || '', description: x.description || '', img: x.image || '', actif: true };
    });
  }

  // ---------------------------------------------------------------- photo
  function envoyerPhoto(file, partenaire) {
    var a = A();
    if (!file || !/^image\//.test(file.type)) return Promise.reject(new Error('Choisissez une photo'));
    var nom = String(file.name || 'photo').replace(/\.[a-z0-9]+$/i, '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'photo';
    var reduire = function (f) {
      return new Promise(function (res) {
        var url = URL.createObjectURL(f), im = new Image();
        im.onload = function () { var r = Math.min(1, 1400 / Math.max(im.naturalWidth, im.naturalHeight)); var cv = document.createElement('canvas'); cv.width = Math.round(im.naturalWidth * r); cv.height = Math.round(im.naturalHeight * r); var ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url); cv.toBlob(function (b) { res(b || f); }, 'image/jpeg', 0.84); };
        im.onerror = function () { URL.revokeObjectURL(url); res(f); }; im.src = url;
      });
    };
    return reduire(file).then(function (b) { return a.uploadImage(b, 'partenaires/' + partenaire + '/' + Date.now().toString(36) + '-' + nom + '.jpg'); });
  }

  // ---------------------------------------------------------------- fenêtre
  var CSS = '' +
    '.cep{position:fixed;inset:0;z-index:2147483000;background:#E9EFEE;color:' + RADE + ';overflow:auto;font-family:var(--font-body,system-ui,sans-serif);-webkit-overflow-scrolling:touch}' +
    '.cep-top{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:.8rem;padding:calc(.7rem + env(safe-area-inset-top,0px)) 1rem .7rem;background:' + RADE + ';color:#fff;border-bottom:3px solid ' + SOLEIL + '}' +
    '.cep-tt{flex:1;font:800 18px/1.1 "League Spartan",var(--bn-font,sans-serif);text-transform:uppercase;letter-spacing:.02em}.cep-tt small{display:block;font-size:11px;letter-spacing:.12em;color:' + SOLEIL + '}' +
    '.cep-x{min-width:44px;min-height:44px;background:none;border:1px solid rgba(255,255,255,.4);color:#fff;font-size:20px;cursor:pointer}' +
    '.cep-wrap{max-width:860px;margin:0 auto;padding:1.2rem 1rem 3rem}' +
    '.cep-h{font:800 26px/1.1 "League Spartan",var(--bn-font,sans-serif);text-transform:uppercase;margin:0 0 .4rem}.cep-sub{margin:0 0 1rem;line-height:1.5;color:#4A5D6B}' +
    '.cep-card{background:#fff;border:1px solid #cfd8dc;border-top:3px solid ' + SOLEIL + ';padding:1rem 1.1rem;margin:0 0 1rem}' +
    '.cep-l{display:block;font:800 12px/1 var(--bn-font,sans-serif);text-transform:uppercase;letter-spacing:.08em;margin:.9rem 0 .35rem}' +
    '.cep-in{width:100%;box-sizing:border-box;min-height:46px;padding:.55rem .7rem;border:1.5px solid #b8c4ca;background:#fff;color:' + RADE + ';font:inherit;font-size:16px;border-radius:0}' +
    'textarea.cep-in{min-height:110px;resize:vertical;line-height:1.5}' +
    '.cep-two{display:grid;grid-template-columns:1fr 1fr;gap:.6rem}@media(max-width:560px){.cep-two{grid-template-columns:1fr}}' +
    '.cep-types{display:grid;gap:.4rem}.cep-type{display:block;text-align:left;padding:.65rem .8rem;border:1.5px solid #b8c4ca;background:#fff;color:' + RADE + ';font:inherit;cursor:pointer}.cep-type b{display:block;font:800 14px/1.2 var(--bn-font,sans-serif);text-transform:uppercase}.cep-type span{font-size:13px;color:#4A5D6B}.cep-type[aria-pressed="true"]{border-color:' + RADE + ';box-shadow:inset 4px 0 0 ' + SOLEIL + '}' +
    '.cep-row{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;margin-top:1rem}' +
    '.cep-btn{display:inline-flex;align-items:center;justify-content:center;min-height:46px;padding:0 1rem;border:1.5px solid ' + RADE + ';background:#fff;color:' + RADE + ';font:800 14px/1 var(--bn-font,sans-serif);text-transform:uppercase;letter-spacing:.03em;cursor:pointer}' +
    '.cep-btn.pri{background:' + RADE + ';color:#fff}.cep-btn.or{background:' + SOLEIL + ';border-color:' + SOLEIL + '}.cep-btn.dan{border-color:#9b1c2b;color:#9b1c2b}.cep-btn[disabled]{opacity:.5;cursor:default}' +
    '.cep-ph{display:flex;gap:.8rem;align-items:center}.cep-ph img{width:96px;height:72px;object-fit:cover;border:1px solid #cfd8dc}' +
    '.cep-it{display:grid;grid-template-columns:72px minmax(0,1fr);gap:.8rem;padding:.8rem 0;border-top:1px solid #dde4e7}.cep-it:first-child{border-top:0}' +
    '.cep-it img,.cep-it .v{width:72px;height:72px;object-fit:cover;background:#dde4e7}.cep-it b{font:800 15px/1.2 var(--bn-font,sans-serif)}' +
    '.cep-st{display:inline-block;font:800 11px/1 var(--bn-font,sans-serif);text-transform:uppercase;letter-spacing:.06em;color:#fff;padding:.25rem .45rem;margin-left:.4rem;vertical-align:2px}' +
    '.cep-m{font-size:13px;color:#4A5D6B;margin:.2rem 0}.cep-note{background:#fff6e0;border-left:4px solid ' + SOLEIL + ';padding:.7rem .9rem;margin:0 0 1rem;line-height:1.5}' +
    '.cep-act{display:flex;flex-wrap:wrap;gap:.4rem;margin-top:.4rem}.cep-act .cep-btn{min-height:38px;font-size:12px}';

  function cadre() {
    fermer();
    if (!document.getElementById('cep-css')) document.head.appendChild(el('style', { id: 'cep-css', text: CSS }));
    st = { root: el('div', { class: 'cep', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Espace partenaire', translate: 'no' }) };
    add(st.root, el('div', { class: 'cep-top' }, el('div', { class: 'cep-tt' }, el('small', { text: 'CASA BESPORTS · BE+' }), 'Espace partenaire'),
      el('button', { type: 'button', class: 'cep-x', 'aria-label': 'Fermer', onclick: fermer }, '✕')));
    st.body = el('div', { class: 'cep-wrap' }); add(st.root, st.body);
    document.body.appendChild(st.root); document.documentElement.style.overflow = 'hidden';
    st.key = function (e) { if (e.key === 'Escape') fermer(); }; window.addEventListener('keydown', st.key);
    return st;
  }
  function fermer() { if (!st) return; window.removeEventListener('keydown', st.key); st.root.remove(); st = null; document.documentElement.style.overflow = ''; }

  function ouvrir() {
    var a = A(), S = cadre();
    if (!a.on) { dessinerTexte('Espace partenaire indisponible', 'Les comptes ne sont pas encore branchés sur ce site.'); return; }
    if (!a.user) {
      add(S.body, el('div', { class: 'cep-card' }, el('h1', { class: 'cep-h', text: 'Connectez-vous' }),
        el('p', { class: 'cep-sub', text: 'L’espace partenaire est réservé aux commerces et marques partenaires de Casa Besports. Connectez-vous avec l’adresse e-mail que Casa Besports a enregistrée pour vous.' }),
        el('div', { class: 'cep-row' }, el('button', { type: 'button', class: 'cep-btn pri', onclick: function () { fermer(); if (window.CasaSite) window.CasaSite.setState({ loginOpen: true }); } }, 'Se connecter'))));
      return;
    }
    S.etat = 'chargement'; dessiner();
    db(function (c) { return c.rpc('mon_partenaire'); }).then(function (id) {
      if (st !== S) return; S.partenaire = id || null; S.etat = id ? 'ok' : 'sans';
      if (id) return chargerMes(S); dessiner();
    }, function (e) { if (st !== S) return; S.etat = sqlManquant(e) ? 'sql' : 'erreur'; S.err = e && e.message; dessiner(); });
  }
  function chargerMes(S) {
    return db(function (c) { return c.from('partenaires_produits').select('*').eq('partenaire', S.partenaire).order('modifie_le', { ascending: false }); })
      .then(function (r) { if (st !== S) return; S.mes = r || []; dessiner(); }, function (e) { if (st !== S) return; S.mes = []; S.err = e && e.message; dessiner(); });
  }
  function dessinerTexte(t, x) { if (!st) return; st.body.textContent = ''; add(st.body, el('div', { class: 'cep-card' }, el('h1', { class: 'cep-h', text: t }), el('p', { class: 'cep-sub', text: x }))); }

  function dessiner() {
    var S = st; if (!S) return; var body = S.body, y = S.root.scrollTop; body.textContent = '';
    if (S.etat === 'chargement') { add(body, el('p', { text: 'Chargement…' })); return; }
    if (S.etat === 'sql') { add(body, el('div', { class: 'cep-note' }, el('strong', { text: 'Une étape à faire une seule fois (administrateur). ' }), 'L’espace partenaire n’est pas encore installé : Supabase › SQL Editor › New query, collez supabase/partenaires-redaction.sql, puis « Run ».')); return; }
    if (S.etat === 'erreur') { add(body, el('div', { class: 'cep-note', text: 'Espace non chargé : ' + (S.err || 'connexion impossible') + '. Vérifiez votre connexion puis rouvrez cette page.' })); return; }
    if (S.etat === 'sans') { dessinerDemande(S); return; }
    var f = S.form;
    add(body, el('h1', { class: 'cep-h', text: nomPartenaire(S.partenaire) }),
      el('p', { class: 'cep-sub', text: 'Proposez vos produits, vos offres pour les abonnés BE+ et vos cadeaux de fidélité. Casa Besports vérifie chaque fiche avant sa mise en ligne sur votre page partenaire. Toute modification repasse en validation.' }));
    if (!f) add(body, el('div', { class: 'cep-row', style: 'margin:0 0 1rem' }, el('button', { type: 'button', class: 'cep-btn pri', onclick: function () { S.form = { type: 'produit' }; dessiner(); } }, '+ Proposer une fiche'),
      el('button', { type: 'button', class: 'cep-btn', onclick: function () { fermer(); if (window.CasaSite) window.CasaSite.go('partner', { partnerId: S.partenaire }); } }, 'Voir ma page partenaire')));
    if (f) add(body, formulaire(S));
    var mes = S.mes || [];
    add(body, el('div', { class: 'cep-card' }, el('h2', { class: 'cep-h', style: 'font-size:19px', text: 'Mes fiches (' + mes.length + ')' }),
      mes.length ? mes.map(function (x) {
        var s2 = STATUTS[x.statut] || STATUTS.propose, ty = (TYPES.find(function (t) { return t[0] === x.type; }) || TYPES[0])[1];
        return el('div', { class: 'cep-it' }, x.image ? el('img', { src: x.image, alt: '' }) : el('span', { class: 'v' }),
          el('div', {}, el('b', { text: x.titre }), el('span', { class: 'cep-st', style: 'background:' + s2[1], text: s2[0] }),
            el('p', { class: 'cep-m', text: [ty, x.prix, x.fin ? 'jusqu’au ' + dateFr(x.fin) : ''].filter(Boolean).join(' · ') }),
            x.note_admin && x.statut !== 'publie' ? el('p', { class: 'cep-m', style: 'color:#9b1c2b', text: 'Message de Casa Besports : ' + x.note_admin }) : null,
            el('div', { class: 'cep-act' },
              el('button', { type: 'button', class: 'cep-btn', onclick: function () { S.form = Object.assign({}, x); dessiner(); S.root.scrollTop = 0; } }, 'Modifier'),
              x.statut === 'publie' ? el('button', { type: 'button', class: 'cep-btn dan', onclick: function () { if (!window.confirm('Retirer « ' + x.titre + ' » du site ?')) return; maj(S, x.id, { statut: 'retire' }, 'Fiche retirée du site'); } }, 'Retirer du site')
                : el('button', { type: 'button', class: 'cep-btn dan', onclick: function () { if (!window.confirm('Supprimer « ' + x.titre + ' » ?')) return; db(function (c) { return c.from('partenaires_produits').delete().eq('id', x.id); }).then(function () { say('Fiche supprimée'); chargerMes(S); }, function (e) { say(e.message); }); } }, 'Supprimer'))));
      }) : el('p', { class: 'cep-m', text: 'Aucune fiche pour l’instant. Touchez « Proposer une fiche ».' })));
    S.root.scrollTop = y;
  }
  function maj(S, id, patch, msg) { db(function (c) { return c.from('partenaires_produits').update(patch).eq('id', id); }).then(function () { say(msg); chargerMes(S); charger(true); }, function (e) { say(e.message); }); }

  function formulaire(S) {
    var f = S.form;
    var champ = function (k, label, extra) { return el('div', {}, el('label', { class: 'cep-l', for: 'cep-' + k, text: label }), el(extra && extra.long ? 'textarea' : 'input', Object.assign({ id: 'cep-' + k, class: 'cep-in', value: f[k] || '', oninput: function (e) { f[k] = e.target.value; } }, extra && extra.attrs || {}))); };
    var ph = el('div', { class: 'cep-ph' }, f.image ? el('img', { src: f.image, alt: '' }) : null,
      el('label', { class: 'cep-btn' }, f.image ? 'Changer la photo' : 'Ajouter une photo', el('input', { type: 'file', accept: 'image/*', style: 'display:none', onchange: function (e) {
        var file = e.target.files && e.target.files[0]; if (!file) return; S.busy = 'Envoi de la photo…'; dessiner();
        envoyerPhoto(file, S.partenaire).then(function (u) { f.image = u; S.busy = ''; dessiner(); }, function (er) { S.busy = ''; dessiner(); say('Photo non envoyée : ' + ((er && er.message) || 'réessayez')); });
      } })), S.busy ? el('strong', { text: S.busy }) : null);
    var envoyer = function () {
      var titre = String(f.titre || '').trim(), lien = String(f.lien || '').trim();
      if (titre.length < 2) { say('Donnez un titre à votre fiche.'); return; }
      if (lien && !/^https:\/\//i.test(lien)) { say('Le lien doit commencer par https://'); return; }
      var row = { partenaire: S.partenaire, type: f.type || 'produit', titre: titre.slice(0, 120), description: String(f.description || '').trim().slice(0, 1500) || null, prix: String(f.prix || '').trim().slice(0, 60) || null,
        lien: lien || null, image: f.image || null, debut: f.debut || null, fin: f.fin || null };
      S.busy = 'Envoi…'; dessiner();
      var q = f.id ? db(function (c) { return c.from('partenaires_produits').update(row).eq('id', f.id); }) : db(function (c) { return c.from('partenaires_produits').insert(row); });
      q.then(function () { S.busy = ''; S.form = null; say('Fiche envoyée : Casa Besports la vérifie avant sa mise en ligne.'); chargerMes(S); }, function (e) { S.busy = ''; dessiner(); say(e.message || 'Envoi impossible'); });
    };
    var prixLabel = f.type === 'cadeau' ? 'Valeur du cadeau (ex. « Carte cadeau 20 € »)' : f.type === 'offre' ? 'Avantage (ex. « -10 % sur présentation de la carte BE+ »)' : 'Prix (facultatif)';
    return el('div', { class: 'cep-card' }, el('h2', { class: 'cep-h', style: 'font-size:19px', text: f.id ? 'Modifier la fiche' : 'Proposer une fiche' }),
      el('label', { class: 'cep-l', text: 'Type de fiche' }),
      el('div', { class: 'cep-types' }, TYPES.map(function (t) { return el('button', { type: 'button', class: 'cep-type', 'aria-pressed': String((f.type || 'produit') === t[0]), onclick: function () { f.type = t[0]; dessiner(); } }, el('b', { text: t[1] }), el('span', { text: t[2] })); })),
      champ('titre', 'Titre', { attrs: { maxlength: 120, placeholder: 'ex. Le menu du match' } }),
      champ('description', 'Description', { long: true, attrs: { maxlength: 1500, placeholder: 'Ce que vous proposez, pour qui, comment en profiter' } }),
      el('div', { class: 'cep-two' }, champ('prix', prixLabel, { attrs: { maxlength: 60 } }), champ('lien', 'Lien vers votre site ou boutique (https://…)', { attrs: { type: 'url', maxlength: 300, placeholder: 'https://' } })),
      el('div', { class: 'cep-two' }, champ('debut', 'Visible à partir du (facultatif)', { attrs: { type: 'date' } }), champ('fin', 'Jusqu’au (facultatif)', { attrs: { type: 'date' } })),
      el('label', { class: 'cep-l', text: 'Photo' }), ph,
      f.type === 'cadeau' ? el('p', { class: 'cep-m', style: 'margin-top:.8rem', text: 'Le cadeau est remis par vous à l’abonné qui le choisit dans les Jeux, après confirmation de Casa Besports.' }) : null,
      el('div', { class: 'cep-row' }, el('button', { type: 'button', class: 'cep-btn pri', disabled: !!S.busy, onclick: envoyer }, f.id ? 'Renvoyer pour validation' : 'Envoyer pour validation'),
        el('button', { type: 'button', class: 'cep-btn', onclick: function () { S.form = null; dessiner(); } }, 'Annuler')));
  }

  function dessinerDemande(S) {
    var d = S.dem = S.dem || {}, u = A().user || {};
    add(S.body, el('div', { class: 'cep-card' }, el('h1', { class: 'cep-h', text: 'Devenir partenaire' }),
      el('p', { class: 'cep-sub', text: 'Votre compte (' + (u.email || 'sans e-mail') + ') n’est relié à aucun partenaire. Si vous êtes déjà partenaire, demandez votre accès : Casa Besports relie votre adresse à votre fiche. Sinon, présentez votre commerce.' }),
      el('label', { class: 'cep-l', for: 'cep-ent', text: 'Votre commerce ou votre marque' }), el('input', { id: 'cep-ent', class: 'cep-in', value: d.ent || '', oninput: function (e) { d.ent = e.target.value; } }),
      el('label', { class: 'cep-l', for: 'cep-msg', text: 'Message (facultatif)' }), el('textarea', { id: 'cep-msg', class: 'cep-in', oninput: function (e) { d.msg = e.target.value; } }, d.msg || ''),
      el('div', { class: 'cep-row' }, el('button', { type: 'button', class: 'cep-btn pri', disabled: !!d.envoye, onclick: function () {
        if (!String(d.ent || '').trim()) { say('Indiquez le nom de votre commerce.'); return; }
        var a = A(); if (!a.saveLead) return;
        a.saveLead({ source: 'Accès partenaire', nom: ((u.user_metadata || {}).name || ''), email: u.email || '', sujet: 'Demande d’accès à l’espace partenaire : ' + d.ent, message: 'Commerce : ' + d.ent + '\n' + (d.msg || '') + '\n\nÀ faire : Espace admin › Partenaires › Accès, relier ' + (u.email || 'cette adresse') + ' au partenaire.', page: 'espace-partenaire', consentement: 'oui' })
          .then(function () { d.envoye = true; dessiner(); say('Demande envoyée à Casa Besports'); }, function (e) { say(e.message || 'Envoi impossible'); });
      } }, d.envoye ? 'Demande envoyée ✓' : 'Demander mon accès'))));
  }

  // chargement des fiches publiées dès que le site est prêt (page Partenaires, Jeux)
  setTimeout(function () { charger(); }, 2500);
  return { ouvrir: ouvrir, fermer: fermer, charger: charger, produitsDe: produitsDe, cadeaux: cadeaux, TYPES: TYPES, STATUTS: STATUTS, nomPartenaire: nomPartenaire };
})();
