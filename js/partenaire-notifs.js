/*!
 * Casa Besports — Espace partenaire › onglet « Notifications ».
 * Le partenaire écrit une notification (téléphone et ordinateur) aux clubs qu'il soutient et aux athlètes de ces clubs :
 *  1. À qui : un ou plusieurs clubs soutenus (tout le club : membres du Vestiaire et abonnés qui suivent le club)
 *     et/ou des athlètes choisis un par un (adultes seulement, « Prénom N. », jamais les jeunes un par un) ;
 *  2. Le message : titre, texte et ce qui s'ouvre quand on touche la notification (sa fiche, une de ses offres en ligne, son site) ;
 *  3. L'aperçu : la notification telle qu'elle apparaîtra, et le nombre d'appareils qui la recevront, avant d'envoyer.
 * Côté serveur : fonction « notifications », actions partenaire-cibles et partenaire-message (3 envois par 24 h,
 * clubs vérifiés dans la fiche du partenaire, historique dans Admin › Notifications). Aucun SQL en plus.
 */
var CasaPartNotifs = (function () {
  'use strict';
  var S = { pid: null, cibles: null, err: '', clubs: {}, athletes: {}, q: '', titre: '', texte: '', lien: 'fiche', apercu: null, apercuCle: '', busy: false, envoye: null };

  function E(tag, props) {
    var e = document.createElement(tag); props = props || {};
    Object.keys(props).forEach(function (k) {
      var v = props[k]; if (v == null || v === false) return;
      if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v; else if (k === 'text') e.textContent = v; else if (k === 'value') e.value = v;
      else if (k === 'checked') e.checked = !!v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2).toLowerCase(), v); else e.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) add(e, arguments[i]);
    return e;
  }
  function add(e, c) { if (c == null || c === false) return; if (Array.isArray(c)) { c.forEach(function (x) { add(e, x); }); return; } e.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c))); }
  function sansAccent(v) { return String(v || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
  function appel(action, body) {
    var A = window.CasaAuth;
    if (!A || !A.appel) return Promise.reject(Object.assign(new Error('Comptes non configurés'), { pasActive: true }));
    return A.appel('notifications', Object.assign({ action: action }, body || {}));
  }
  function choisis(o) { return Object.keys(o).filter(function (k) { return o[k]; }); }
  function cle() { return JSON.stringify([choisis(S.clubs).sort(), choisis(S.athletes).sort()]); }

  function charger(pid, render) {
    S.pid = pid; S.cibles = undefined; S.err = '';
    appel('partenaire-cibles').then(function (r) { S.cibles = r || { clubs: [], athletes: [] }; }, function (e) { S.cibles = null; S.err = e.pasActive ? 'pasActive' : e.message; })
      .then(render);
  }
  function apercu(render) {
    var k = cle(); S.busy = true; render();
    appel('partenaire-message', { apercu: true, clubs: choisis(S.clubs), athletes: choisis(S.athletes), titre: S.titre || 'Aperçu', texte: S.texte || 'Aperçu', lien: S.lien })
      .then(function (r) { S.apercu = r; S.apercuCle = k; }, function (e) { S.apercu = { erreur: e.message }; S.apercuCle = ''; })
      .then(function () { S.busy = false; render(); });
  }
  function envoyer(nom, render, toast) {
    var n = S.apercu && S.apercu.appareils;
    if (!window.confirm('Envoyer maintenant cette notification à ' + n + ' appareil' + (n > 1 ? 's' : '') + ' ? Elle ne pourra pas être reprise.')) return;
    S.busy = true; render();
    appel('partenaire-message', { clubs: choisis(S.clubs), athletes: choisis(S.athletes), titre: S.titre, texte: S.texte, lien: S.lien })
      .then(function (r) {
        S.envoye = { n: (r && r.envoyees) || 0, titre: nom + ' · ' + S.titre };
        S.titre = ''; S.texte = ''; S.clubs = {}; S.athletes = {}; S.apercu = null; S.apercuCle = '';
        if (S.cibles && S.cibles.restants) S.cibles.restants--;
        if (toast) toast('Notification envoyée à ' + S.envoye.n + ' appareil' + (S.envoye.n > 1 ? 's' : '') + '.');
      }, function (e) { if (toast) toast(e.message, true); else alert(e.message); })
      .then(function () { S.busy = false; render(); });
  }

  // Ce que verra l'abonné : la notification sur l'écran du téléphone
  function carteApercu(nom, lienTxt) {
    return E('div', { class: 'cpn-tel', 'aria-label': 'Aperçu de la notification' },
      E('div', { class: 'cpn-notif' },
        E('img', { src: 'assets/app/icon-192.png', alt: '', width: '38', height: '38', class: 'cpn-ico', onerror: function () { this.style.visibility = 'hidden'; } }),
        E('div', { class: 'cpn-txt' },
          E('div', { class: 'cpn-l1' }, E('span', {}, 'BE+'), E('span', { class: 'cpn-now' }, 'maintenant')),
          E('strong', { class: 'cpn-t' }, (nom + ' · ' + (S.titre || 'Votre titre')).slice(0, 80)),
          E('span', { class: 'cpn-x' }, S.texte || 'Votre message apparaîtra ici.'))),
      E('p', { class: 'cpn-ouvre' }, 'En la touchant : ' + lienTxt));
  }

  function vue(pid, nom, offres, render, toast) {
    if (S.pid !== pid) { S = { pid: pid, cibles: null, err: '', clubs: {}, athletes: {}, q: '', titre: '', texte: '', lien: 'fiche', apercu: null, apercuCle: '', busy: false, envoye: null }; charger(pid, render); }
    var out = [E('p', { class: 'cba-sub' }, 'Prévenez les clubs que vous soutenez et leurs athlètes : une nouvelle offre, une soirée match, un avantage BE+. Vous choisissez à qui, vous voyez la notification avant de l’envoyer. Trois envois par 24 heures.')];
    if (S.cibles === undefined) return out.concat(E('p', {}, 'Chargement…'));
    if (S.err === 'pasActive') return out.concat(E('div', { class: 'cba-note' }, 'Les notifications des partenaires arrivent bientôt : l’équipe Casa Besports termine leur installation.'));
    if (S.err) return out.concat(E('div', { class: 'cba-note' }, 'Impossible de charger vos clubs : ' + S.err), E('button', { type: 'button', class: 'cba-btn', onclick: function () { charger(pid, render); } }, 'Réessayer'));
    var c = S.cibles || { clubs: [], athletes: [] };
    if (!c.clubs.length) return out.concat(E('div', { class: 'cba-note' }, 'Aucun club n’est encore relié à votre fiche. Écrivez à l’équipe Casa Besports pour indiquer les clubs que vous soutenez.'));
    if (S.envoye) out.push(E('div', { class: 'cba-note' }, 'Envoyée : « ' + S.envoye.titre + ' » à ' + S.envoye.n + ' appareil' + (S.envoye.n > 1 ? 's' : '') + '.'));
    var maj = function () { S.apercu = null; S.apercuCle = ''; render(); };

    // 1. À qui
    var nomClub = {}; c.clubs.forEach(function (k) { nomClub[k.id] = k.nom; });
    var clubs = E('div', { class: 'cpn-grille' }, c.clubs.map(function (k) {
      return E('label', { class: 'cpn-choix' + (S.clubs[k.id] ? ' on' : '') },
        E('input', { type: 'checkbox', checked: !!S.clubs[k.id], onchange: function (e) { S.clubs[k.id] = e.target.checked; maj(); } }),
        E('span', {}, E('b', {}, k.nom), E('small', {}, 'Tout le club · ' + k.membres + ' membre' + (k.membres > 1 ? 's' : '') + ' du Vestiaire + ses abonnés')));
    }));
    var q = sansAccent(S.q);
    var liste = c.athletes.filter(function (a) { return !q || sansAccent(a.nom + ' ' + a.equipe + ' ' + (nomClub[a.club] || '')).indexOf(q) >= 0; });
    var nA = choisis(S.athletes).length;
    var athletes = c.athletes.length ? [
      E('div', { class: 'cba-row', style: 'gap:.5rem;align-items:center;margin:.8rem 0 .4rem;flex-wrap:wrap' },
        E('strong', {}, 'Des athlètes en particulier' + (nA ? ' (' + nA + ')' : '')),
        E('input', { class: 'cba-in', type: 'search', placeholder: 'Rechercher un nom, une équipe…', value: S.q, style: 'flex:1;min-width:180px', oninput: function (e) { S.q = e.target.value; var pos = e.target.selectionStart; render(); var i = document.querySelector('.cpn-q input[type=search]'); if (i) { i.focus(); try { i.setSelectionRange(pos, pos); } catch (x) {} } } }),
        nA ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { S.athletes = {}; maj(); } }, 'Tout décocher') : null),
      E('div', { class: 'cpn-ath' }, liste.slice(0, 200).map(function (a) {
        return E('label', { class: 'cpn-a' + (S.athletes[a.id] ? ' on' : '') },
          E('input', { type: 'checkbox', checked: !!S.athletes[a.id], onchange: function (e) { S.athletes[a.id] = e.target.checked; maj(); } }),
          E('span', {}, a.nom), E('small', {}, [nomClub[a.club], a.equipe].filter(Boolean).join(' · ')));
      }), liste.length ? null : E('p', { class: 'cba-sub', style: 'margin:.3rem 0' }, 'Aucun athlète ne correspond.')),
      E('p', { class: 'cpn-mini' }, 'Seuls les athlètes adultes inscrits dans le Vestiaire de vos clubs sont proposés. Les jeunes ne sont jamais choisis un par un : ils sont prévenus par leurs parents quand vous écrivez à tout le club.')
    ] : E('p', { class: 'cpn-mini' }, 'Aucun athlète adulte n’est encore inscrit dans le Vestiaire de vos clubs : écrivez à tout le club.');

    // 2. Le message
    var mesOffres = (offres || []).filter(function (f) { return f && f.partenaire_id === pid && f.id; });
    var liens = [['fiche', 'Votre fiche sur BE+']].concat(mesOffres.map(function (f) { return ['offre:' + f.id, 'L’offre « ' + String(f.titre || '').slice(0, 50) + ' »']; }), [['site', 'Votre site internet']]);
    var lienTxt = (liens.filter(function (l) { return l[0] === S.lien; })[0] || liens[0])[1];
    var message = [
      E('label', { class: 'cba-lbl' }, 'Titre (' + S.titre.length + '/70)', E('input', { class: 'cba-in', maxlength: '70', value: S.titre, placeholder: 'Soirée match ce samedi', oninput: function (e) { S.titre = e.target.value; render(); var i = document.querySelector('.cpn-titre input'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } } })),
      E('label', { class: 'cba-lbl' }, 'Message (' + S.texte.length + '/200)', E('textarea', { class: 'cba-in', rows: '3', maxlength: '200', placeholder: '−10 % sur présentation de votre carte BE+, écran géant dès 20 h.', oninput: function (e) { S.texte = e.target.value; render(); var i = document.querySelector('.cpn-texte textarea'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } } }, S.texte)),
      E('label', { class: 'cba-lbl' }, 'En touchant la notification, on ouvre', E('select', { class: 'cba-in', onchange: function (e) { S.lien = e.target.value; render(); } }, liens.map(function (l) { var o = E('option', { value: l[0] }, l[1]); if (l[0] === S.lien) o.selected = true; return o; })))
    ];
    message[0].classList.add('cpn-titre'); message[1].classList.add('cpn-texte');

    // 3. Aperçu et envoi
    var pret = !!(S.titre.trim() && S.texte.trim() && (choisis(S.clubs).length || nA));
    var calc = S.apercu && S.apercuCle === cle() && !S.apercu.erreur;
    var restants = c.restants == null ? 3 : c.restants;
    var compte = S.apercu && S.apercu.erreur ? E('p', { class: 'cpn-err' }, S.apercu.erreur)
      : calc ? E('p', { class: 'cpn-compte' }, E('b', {}, String(S.apercu.appareils)), ' appareil' + (S.apercu.appareils > 1 ? 's' : '') + ' recevront cette notification' + (S.apercu.personnes ? ' (' + S.apercu.personnes + ' membre' + (S.apercu.personnes > 1 ? 's' : '') + ' du Vestiaire, plus les abonnés qui suivent le club)' : '') + '.')
      : E('p', { class: 'cpn-mini' }, 'Touchez « Voir les destinataires » pour savoir combien de personnes la recevront.');
    var actions = E('div', { class: 'cba-row', style: 'gap:.5rem;flex-wrap:wrap;margin-top:.6rem' },
      E('button', { type: 'button', class: 'cba-btn', disabled: !pret || S.busy, onclick: function () { apercu(render); } }, S.busy && !calc ? 'Calcul…' : 'Voir les destinataires'),
      E('button', { type: 'button', class: 'cba-btn pri', disabled: !pret || !calc || S.busy || !restants || !S.apercu.appareils, onclick: function () { envoyer(nom, render, toast); } }, S.busy && calc ? 'Envoi…' : 'Envoyer la notification'));

    return out.concat(
      E('div', { class: 'cba-card cpn-q', style: 'padding:1rem;margin-bottom:1rem' }, E('h3', { class: 'cpn-h' }, '1. À qui'), clubs, athletes),
      E('div', { class: 'cba-card cpn-msg', style: 'padding:1rem;margin-bottom:1rem' }, E('h3', { class: 'cpn-h' }, '2. Votre message'), message),
      E('div', { class: 'cba-card', style: 'padding:1rem' }, E('h3', { class: 'cpn-h' }, '3. Aperçu avant envoi'), carteApercu(nom, lienTxt), compte,
        E('p', { class: 'cpn-mini' }, restants ? 'Encore ' + restants + ' envoi' + (restants > 1 ? 's' : '') + ' possible' + (restants > 1 ? 's' : '') + ' dans les 24 heures.' : 'Trois notifications déjà envoyées ces dernières 24 heures : réessayez demain.'),
        actions));
  }

  var CSS = '.cpn-h{font:800 13px/1.2 var(--bn-font,inherit);letter-spacing:.08em;text-transform:uppercase;margin:0 0 .7rem;color:#10283a}'
    + '.cpn-grille{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:.5rem}'
    + '.cpn-choix{display:flex;gap:.6rem;align-items:flex-start;padding:.7rem .8rem;border:1px solid rgba(16,40,58,.2);cursor:pointer;background:#fff}'
    + '.cpn-choix.on{border-color:#10283a;box-shadow:inset 3px 0 0 #f2b33d}.cpn-choix span{display:flex;flex-direction:column;gap:.15rem}.cpn-choix small{color:#5b6b78;font-size:12.5px}'
    + '.cpn-ath{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:.3rem;max-height:260px;overflow:auto;padding:.2rem 0}'
    + '.cpn-a{display:grid;grid-template-columns:auto 1fr;column-gap:.5rem;align-items:center;padding:.4rem .5rem;border:1px solid rgba(16,40,58,.12);cursor:pointer;background:#fff}'
    + '.cpn-a.on{border-color:#10283a;background:#f6f2e7}.cpn-a small{grid-column:2;color:#5b6b78;font-size:12px}'
    + '.cpn-mini{font-family:"Cormorant Garamond",Georgia,serif;font-style:italic;font-size:15px;color:#4b5b68;margin:.6rem 0 0}'
    + '.cpn-tel{background:linear-gradient(160deg,#10283a,#1d4a63);padding:1.1rem .9rem .8rem;max-width:420px}'
    + '.cpn-notif{display:flex;gap:.7rem;align-items:flex-start;background:rgba(255,255,255,.92);color:#111;padding:.7rem .8rem;border-radius:14px;box-shadow:0 6px 20px rgba(0,0,0,.25)}'
    + '.cpn-ico{border-radius:9px;flex:none;background:#10283a}.cpn-txt{display:flex;flex-direction:column;gap:.1rem;min-width:0}'
    + '.cpn-l1{display:flex;justify-content:space-between;font-size:12px;color:#555;text-transform:uppercase;letter-spacing:.04em}.cpn-now{text-transform:none;letter-spacing:0}'
    + '.cpn-t{font-size:15px;line-height:1.25;overflow-wrap:anywhere}.cpn-x{font-size:14px;line-height:1.35;color:#222;overflow-wrap:anywhere}'
    + '.cpn-ouvre{color:#d9e3ea;font-size:12.5px;margin:.6rem 0 0}'
    + '.cpn-compte{margin:.8rem 0 0;font-size:15px}.cpn-compte b{font-size:20px;color:#10283a}.cpn-err{color:#a12a2a;margin:.8rem 0 0}'
    + '.cpn-q .cba-in,.cba-card .cba-lbl{display:block}.cba-card .cba-lbl{margin:0 0 .7rem}.cba-card .cba-lbl .cba-in,#cbp .cpn-msg .cba-in{width:100%;margin-top:.25rem;font-weight:400;font-size:16px;line-height:1.4;text-transform:none;letter-spacing:0;color:#10283a}';
  function css() { if (document.getElementById('cpn-css')) return; var s = document.createElement('style'); s.id = 'cpn-css'; s.textContent = CSS; document.head.appendChild(s); }

  return { vue: function (pid, nom, offres, render, toast) { css(); return vue(pid, nom, offres, render, toast); } };
})();
window.CasaPartNotifs = CasaPartNotifs;
