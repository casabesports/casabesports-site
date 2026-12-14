/*!
 * Casa Besports — Avantages BE+ chez les commerçants (solution A, choisie le 2026-12-14).
 *  - Carte BE+ à QR vivant : le QR change toutes les 30 secondes (HMAC-SHA256 d'une clé propre au téléphone),
 *    l'heure défile et une vague dorée bouge : une capture d'écran est refusée au bout d'une minute.
 *  - Vérification : le commerçant scanne le QR avec l'appareil photo de son téléphone (l'adresse ?carte=… s'ouvre ici)
 *    ou avec « Scanner un abonné » de son espace partenaire. Écran vert, prénom, avantage à appliquer sur SA caisse.
 *  - Mode caisse (espace partenaire) : scanner, saisir un numéro + code, valider un code à distance, régler son avantage.
 *  - Codes à distance : l'abonné obtient un code BE-XXXXXX (48 h, une seule fois) pour une commande par téléphone ou en ligne.
 *  - Administrateur : onglet Espace partenaires › « Avantages abonnés » (publier / à corriger / chiffres).
 * Casa Besports n'encaisse rien : la remise est faite par le commerçant. Données et droits : supabase/avantages.sql.
 * Guide : docs/AVANTAGES-COMMERCANTS.md
 */
var CasaAvantages = (function () {
  'use strict';
  var PAS = 30; // secondes par code
  var S = { carte: null, ecart: 0, publies: null, sql: false, moi: {}, admin: { list: null, ch: {}, note: {}, voir: 'a_valider' } };
  var ov = null, boucle = null, flux = null;

  function C() { return window.CasaAuth && window.CasaAuth.on ? window.CasaAuth : null; }
  function uid() { var a = C(); return a && a.user ? a.user.id : null; }
  function db(fn) { var a = C(); return a ? a.db(fn) : Promise.reject(new Error('Comptes non configurés')); }
  function rpc(nom, args) { return db(function (c) { return c.rpc(nom, args || {}); }); }
  function un(r) { return Array.isArray(r) ? (r[0] || null) : (r || null); }
  function sqlManque(e) { return /avantages|cartes_|ma_carte_cle|verifier_carte|does not exist|PGRST20[25]|42P01|42883|schema cache|Could not find/i.test(String((e && (e.message || e.code)) || e || '')); }
  function site() { try { return typeof cbSiteUrl === 'function' ? cbSiteUrl() : location.origin + location.pathname; } catch (e) { return 'https://casabesports.pages.dev/'; } }
  function say(m) { if (window.CasaSite && window.CasaSite.say) window.CasaSite.say(m); }
  function partenaires() { return Array.isArray(window.CASA_PARTENAIRES) ? window.CASA_PARTENAIRES : []; }
  function nomPart(id) { var p = partenaires().filter(function (x) { return x.id === id; })[0]; return p ? p.name : id; }
  function libelle(av) {
    if (!av) return '';
    return [av.pourcentage ? '−' + av.pourcentage + ' %' : '', av.texte || ''].filter(Boolean).join(' ');
  }
  function gros(av) { return av && av.pourcentage ? '−' + av.pourcentage + ' %' : (av && av.texte) || ''; }
  function sous(av) { return av && av.pourcentage && av.texte ? E('div', { style: 'font-size:17px;font-weight:700;margin-top:.2rem' }, av.texte) : null; }
  function E(tag, props) {
    var e = document.createElement(tag); props = props || {};
    Object.keys(props).forEach(function (k) {
      var v = props[k]; if (v == null || v === false) return;
      if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v; else if (k === 'text') e.textContent = v; else if (k === 'value') e.value = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2).toLowerCase(), v); else e.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) add(e, arguments[i]);
    return e;
  }
  function add(e, c) { if (c == null || c === false) return; if (Array.isArray(c)) { c.forEach(function (x) { add(e, x); }); return; } e.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c))); }

  // ================= Code à 6 chiffres (même calcul que public.carte_code dans supabase/avantages.sql) =================
  function code(cle, tranche) {
    var enc = new TextEncoder();
    return crypto.subtle.importKey('raw', enc.encode(cle), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
      .then(function (k) { return crypto.subtle.sign('HMAC', k, enc.encode(String(tranche))); })
      .then(function (buf) {
        var b = new Uint8Array(buf), hex = '';
        for (var i = 0; i < 4; i++) hex += ('0' + b[i].toString(16)).slice(-2);
        return String(parseInt(hex.slice(0, 7), 16) % 1000000).padStart(6, '0');
      });
  }
  function maintenant() { return Date.now() + S.ecart; }
  function appareil() {
    var k = 'cb-appareil-carte', v = '';
    try { v = localStorage.getItem(k) || ''; if (!v) { v = 'a' + Math.random().toString(36).slice(2, 12) + Date.now().toString(36); localStorage.setItem(k, v); } } catch (e) { v = 'sans-stockage'; }
    return v;
  }
  function qrSvg(texte, taille) {
    if (!window.qrcode) return E('div', { text: texte });
    var q = window.qrcode(0, 'M'); q.addData(texte); q.make();
    var n = q.getModuleCount(), d = '';
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) d += 'M' + c + ' ' + r + 'h1v1h-1z';
    var ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '-2 -2 ' + (n + 4) + ' ' + (n + 4)); svg.setAttribute('shape-rendering', 'crispEdges');
    svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'QR code de ma carte BE+, renouvelé toutes les 30 secondes');
    svg.style.cssText = 'width:' + taille + ';height:auto;display:block';
    var bg = document.createElementNS(ns, 'rect'); bg.setAttribute('x', '-2'); bg.setAttribute('y', '-2'); bg.setAttribute('width', String(n + 4)); bg.setAttribute('height', String(n + 4)); bg.setAttribute('fill', '#fff');
    var p = document.createElementNS(ns, 'path'); p.setAttribute('d', d); p.setAttribute('fill', '#10283a');
    svg.appendChild(bg); svg.appendChild(p); return svg;
  }

  // ================= Styles (bleu nuit / or, angles droits) =================
  var CSS = '' +
    '.cbv{position:fixed;inset:0;z-index:95;background:#10283a;color:#fff;display:flex;flex-direction:column;align-items:center;overflow:auto;padding:max(1rem,env(safe-area-inset-top)) 1rem max(1.2rem,env(safe-area-inset-bottom));font-family:"League Spartan",system-ui,sans-serif}' +
    '.cbv *{box-sizing:border-box}' +
    '.cbv-top{width:100%;max-width:460px;display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem}' +
    '.cbv-be{font-weight:800;font-size:24px;letter-spacing:.01em}.cbv-be i{color:#f2b33d;font-style:normal}' +
    '.cbv-x{min-height:44px;min-width:44px;border:1px solid rgba(255,255,255,.35);background:transparent;color:#fff;font:inherit;font-weight:700;cursor:pointer;padding:0 .9rem}' +
    '.cbv-in{width:100%;max-width:460px;display:flex;flex-direction:column;gap:.9rem;align-items:stretch}' +
    '.cbv-qr{position:relative;background:#fff;padding:12px;align-self:center;width:min(78vw,320px)}' +
    '.cbv-vague{position:absolute;left:0;right:0;bottom:0;height:7px;background:linear-gradient(90deg,#f2b33d,#4fb3d9,#f2b33d);background-size:200% 100%;animation:cbvw 2.4s linear infinite}' +
    '@keyframes cbvw{to{background-position:-200% 0}}' +
    '.cbv-h{text-align:center;font-weight:800;font-size:34px;letter-spacing:.03em;font-variant-numeric:tabular-nums}' +
    '.cbv-bar{height:6px;background:#22394c;overflow:hidden}.cbv-bar span{display:block;height:100%;background:#f2b33d;transition:width 1s linear}' +
    '.cbv-c{text-align:center;font-size:15px;color:#c9d6e3;line-height:1.5}' +
    '.cbv-c b{color:#fff}' +
    '.cbv-num{text-align:center;font-weight:700;font-size:18px;letter-spacing:.08em;font-variant-numeric:tabular-nums}' +
    '.cbv-code{text-align:center;font-weight:800;font-size:22px;letter-spacing:.2em;color:#f2b33d;font-variant-numeric:tabular-nums}' +
    '.cbv-tag{align-self:center;background:#f2b33d;color:#10283a;font-weight:800;padding:.3rem .8rem;font-size:14px}' +
    '.cbv-tag.off{background:#c9d6e3}' +
    '.cbv-btn{min-height:48px;border:0;background:#f2b33d;color:#10283a;font:inherit;font-weight:800;font-size:16px;cursor:pointer;padding:.6rem 1rem;width:100%}' +
    '.cbv-btn.s{background:transparent;color:#fff;border:1px solid rgba(255,255,255,.4)}' +
    '.cbv-btn:disabled{opacity:.6;cursor:default}' +
    '.cbv-res{padding:1.1rem;text-align:center;color:#fff}.cbv-res b{display:block;font-size:26px;line-height:1.1;margin-bottom:.3rem}' +
    '.cbv-res.ok{background:#1f9d63}.cbv-res.ko{background:#c0392b}.cbv-res.mi{background:#b7791f}' +
    '.cbv-ini{width:72px;height:72px;margin:0 auto;background:#c9d6e3;color:#10283a;display:grid;place-items:center;font-weight:800;font-size:28px}' +
    '.cbv-av{border:2px dashed #f2b33d;padding:.9rem;text-align:center}.cbv-av b{display:block;font-size:34px;color:#f2b33d;line-height:1.1}' +
    '.cbv-li{border-top:1px solid #22394c;padding:.7rem 0;display:flex;gap:.6rem;align-items:center;justify-content:space-between;flex-wrap:wrap}' +
    '.cbv-li span{flex:1;min-width:160px}.cbv-li small{display:block;color:#c9d6e3}' +
    '.cbv-li button{min-height:40px;border:1px solid #f2b33d;background:transparent;color:#f2b33d;font:inherit;font-weight:700;padding:0 .8rem;cursor:pointer}' +
    '.cbv video{width:100%;max-height:60vh;object-fit:cover;background:#000;display:block}' +
    '.cbv-cadre{position:relative}.cbv-cadre:after{content:"";position:absolute;inset:18%;border:3px solid #f2b33d;pointer-events:none}' +
    '.cbv h2{font-size:22px;margin:.4rem 0 0;font-weight:800}' +
    '@media (prefers-reduced-motion:reduce){.cbv-vague{animation:none}.cbv-bar span{transition:none}}' +
    '.cbk-ch{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.5rem;margin:.8rem 0 1rem}' +
    '.cbk-ch div{border:1px solid var(--line);background:var(--surface);padding:.7rem .8rem}' +
    '.cbk-ch b{display:block;font-family:var(--cf);font-weight:800;font-size:1.6rem;line-height:1;color:var(--ink)}' +
    '.cbk-ch span{font-size:12.5px;color:var(--text-2)}' +
    '.cbk-gros{display:flex;gap:.6rem;flex-wrap:wrap;margin:0 0 1rem}' +
    '.cbk-gros button{flex:1 1 220px;min-height:64px;font-size:17px}' +
    '.cbk-bloc{border:1px solid var(--line);background:var(--surface);padding:1rem;margin:0 0 1rem}' +
    '.cbk-bloc h3{font-family:var(--cf);font-weight:800;font-size:1.15rem;margin:0 0 .5rem;color:var(--ink)}' +
    '.cbk-l{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:.6rem .8rem}' +
    '.cbk-l label{display:block}.cbk-l .cba-in{width:100%}' +
    '.cbk-aide{font-size:13px;color:var(--text-2);margin:.3rem 0 0;line-height:1.45}' +
    '@media (max-width:640px){.cbk-ch{grid-template-columns:1fr 1fr}.cbk-l{grid-template-columns:minmax(0,1fr)}}';
  function css() { if (!document.getElementById('cbv-css')) document.head.appendChild(E('style', { id: 'cbv-css', text: CSS })); }

  function fermer() {
    if (boucle) { clearInterval(boucle); boucle = null; }
    arreterCamera();
    if (ov) { ov.remove(); ov = null; document.documentElement.style.overflow = ''; }
  }
  function panneau(titre) {
    fermer(); css();
    ov = E('div', { class: 'cbv', role: 'dialog', 'aria-modal': 'true', 'aria-label': titre, translate: 'no' });
    add(ov, E('div', { class: 'cbv-top' }, E('span', { class: 'cbv-be' }, 'BE', E('i', {}, '+')), E('button', { type: 'button', class: 'cbv-x', onclick: fermer }, 'Fermer')));
    var corps = E('div', { class: 'cbv-in' });
    add(ov, corps); document.body.appendChild(ov); document.documentElement.style.overflow = 'hidden';
    return corps;
  }
  window.addEventListener('keydown', function (e) { if (ov && e.key === 'Escape') fermer(); });

  // ================= 1. La carte vivante de l'abonné =================
  function ouvrirCarte(secours) {
    var a = C();
    if (!a || !a.user) { if (window.CasaSite) window.CasaSite.setState({ loginOpen: true, linkSent: false }); say('Connectez-vous pour afficher votre carte BE+.'); return; }
    if (!window.crypto || !crypto.subtle) { if (secours) secours(); return; }
    var corps = panneau('Ma carte BE+');
    add(corps, E('p', { class: 'cbv-c' }, 'Préparation de votre carte…'));
    rpc('ma_carte_cle', { p_appareil: appareil() }).then(function (r) {
      var k = un(r); if (!k || !k.cle) throw new Error('Carte indisponible');
      S.carte = k; S.ecart = k.heure_serveur ? Number(k.heure_serveur) - Date.now() : 0;
      if (Math.abs(S.ecart) < 1500) S.ecart = 0;
      dessinerCarte(corps);
      chargerPublies();
    }, function (e) {
      if (sqlManque(e)) { S.sql = true; fermer(); if (secours) secours(); return; }
      corps.textContent = ''; add(corps, E('p', { class: 'cbv-c' }, (e && e.message) || 'Carte indisponible pour le moment.'), E('button', { type: 'button', class: 'cbv-btn', onclick: function () { ouvrirCarte(secours); } }, 'Réessayer'));
    });
  }
  function dessinerCarte(corps) {
    var k = S.carte, qrBox = E('div', { class: 'cbv-qr' }), h = E('div', { class: 'cbv-h', 'aria-live': 'off' }), barre = E('span', {}), codeEl = E('div', { class: 'cbv-code', 'aria-label': 'Code à 6 chiffres' });
    var liste = E('div', {});
    corps.textContent = '';
    add(corps, [
      k.abonne ? E('span', { class: 'cbv-tag' }, 'Abonné BE+') : E('span', { class: 'cbv-tag off' }, 'Membre · pas encore abonné BE+'),
      E('div', { style: 'text-align:center;font-weight:800;font-size:26px' }, k.prenom || 'Membre BE+'),
      E('div', { class: 'cbv-qr-wrap', style: 'align-self:center' }, qrBox),
      h, E('div', { class: 'cbv-bar', 'aria-hidden': 'true' }, barre),
      E('div', { class: 'cbv-c' }, 'Sans réseau chez le commerçant ? Donnez ce code avec votre numéro :'),
      codeEl, E('div', { class: 'cbv-num' }, k.numero),
      E('p', { class: 'cbv-c' }, 'Le QR change toutes les 30 secondes : une capture d’écran ne fonctionne pas. Si la carte s’ouvre sur un autre téléphone, celui-ci ne donne plus de code valable.'),
      k.abonne ? null : E('button', { type: 'button', class: 'cbv-btn', onclick: function () { fermer(); if (window.CasaSite) window.CasaSite.go('offers'); } }, 'Les avantages commerçants sont réservés aux abonnés BE+ : voir les offres'),
      liste]);
    qrBox.appendChild(E('div', { class: 'cbv-vague', 'aria-hidden': 'true' }));
    var der = -1;
    var tic = function () {
      var t = maintenant(), d = new Date(t), tr = Math.floor(t / 1000 / PAS);
      h.textContent = [d.getHours(), d.getMinutes(), d.getSeconds()].map(function (v) { return String(v).padStart(2, '0'); }).join(':');
      barre.style.width = Math.round((1 - ((t / 1000) % PAS) / PAS) * 100) + '%';
      if (tr === der) return; der = tr;
      code(k.cle, tr).then(function (c) {
        if (tr !== der || !ov) return;
        var vague = qrBox.lastChild; qrBox.textContent = '';
        qrBox.appendChild(qrSvg(site() + '?carte=' + encodeURIComponent(k.numero + '.' + c), '100%')); qrBox.appendChild(vague);
        codeEl.textContent = c.slice(0, 3) + ' ' + c.slice(3);
      });
    };
    tic(); boucle = setInterval(tic, 1000);
    S.listeCarte = liste; dessinerListe();
  }
  // Les avantages publiés, avec le bouton « Code pour commander à distance »
  function chargerPublies() {
    db(function (c) { return c.from('avantages_partenaires').select('partenaire_id,pourcentage,texte,conditions,a_distance').eq('statut', 'publie').eq('actif', true); })
      .then(function (r) { S.publies = r || []; dessinerListe(); try { if (window.CasaSite) window.CasaSite.setState({ cbvTick: Date.now() }); } catch (e) {} }, function () { S.publies = []; });
  }
  function dessinerListe() {
    var l = S.listeCarte; if (!l || !S.publies) return;
    l.textContent = '';
    if (!S.publies.length) return;
    add(l, E('h2', {}, 'Vos avantages chez nos partenaires'));
    S.publies.forEach(function (av) {
      add(l, E('div', { class: 'cbv-li' },
        E('span', {}, E('b', {}, nomPart(av.partenaire_id) + ' · ' + libelle(av)), av.conditions ? E('small', {}, av.conditions) : null),
        av.a_distance && S.carte && S.carte.abonne ? E('button', { type: 'button', onclick: function () { codeDistance(av.partenaire_id); } }, 'Code pour commander') : null));
    });
  }
  function codeDistance(pid) {
    var corps = panneau('Code personnel');
    add(corps, E('p', { class: 'cbv-c' }, 'Création de votre code…'));
    rpc('demander_code_avantage', { p_pid: pid }).then(function (r) {
      var x = un(r); corps.textContent = '';
      var av = (S.publies || []).filter(function (a) { return a.partenaire_id === pid; })[0];
      var fin = x && x.expire_le ? new Date(x.expire_le) : null;
      add(corps, [E('h2', { style: 'text-align:center' }, nomPart(pid)),
        av ? E('div', { class: 'cbv-av' }, 'Votre avantage', E('b', {}, gros(av)), sous(av)) : null,
        E('div', { class: 'cbv-c' }, 'Votre code personnel'),
        E('div', { class: 'cbv-h', style: 'font-size:40px;color:#f2b33d' }, x.code),
        E('p', { class: 'cbv-c' }, 'Donnez-le au commerçant quand vous commandez, réservez ou appelez. Valable une seule fois' + (fin ? ', jusqu’au ' + fin.toLocaleString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '') + '. Le paiement se fait directement chez le commerçant.'),
        E('button', { type: 'button', class: 'cbv-btn', onclick: function (e) { var b = e.currentTarget; try { navigator.clipboard.writeText(x.code).then(function () { b.textContent = 'Code copié'; }); } catch (er) {} } }, 'Copier le code'),
        E('button', { type: 'button', class: 'cbv-btn s', onclick: function () { ouvrirCarte(); } }, 'Revenir à ma carte')]);
    }, function (e) { corps.textContent = ''; add(corps, E('div', { class: 'cbv-res ko' }, E('b', {}, 'Code indisponible'), (e && e.message) || ''), E('button', { type: 'button', class: 'cbv-btn s', onclick: function () { ouvrirCarte(); } }, 'Revenir à ma carte')); });
  }

  // ================= 2. Vérification d'une carte (QR scanné, ou saisie) =================
  function lire(texte) {
    var t = String(texte || '').trim(), m = /[?&]carte=([^&#\s]+)/.exec(t);
    if (m) { try { t = decodeURIComponent(m[1]); } catch (e) { t = m[1]; } }
    var x = /(CB-?[0-9A-Z]{4}-?[0-9A-Z]{4}-?[0-9A-Z])[.\s:]*([0-9]{3}\s?[0-9]{3})/i.exec(t.toUpperCase());
    if (!x) return null;
    var n = x[1].replace(/^CB-?([0-9A-Z]{4})-?([0-9A-Z]{4})-?([0-9A-Z])$/, 'CB-$1-$2-$3');
    return { num: n, code: x[2].replace(/\s/g, '') };
  }
  var ETATS = {
    expire: ['ko', '✕ Code expiré', 'Ce QR date de plus d’une minute, ou la carte a été ouverte sur un autre téléphone. Demandez au client d’ouvrir sa carte BE+ en direct dans l’appli.'],
    inconnu: ['ko', '✕ Carte inconnue', 'Ce numéro ne correspond à aucune carte BE+.'],
    suspendu: ['ko', '✕ Carte suspendue', 'Cette carte n’est plus valable.'],
    bloque: ['ko', '✕ Trop d’essais', 'Trop de codes faux pour cette carte : réessayez dans 10 minutes.']
  };
  function verifier(num, c, depuisCaisse) {
    var corps = panneau('Vérification de la carte BE+');
    add(corps, E('p', { class: 'cbv-c' }, 'Vérification…'));
    var refaire = depuisCaisse ? E('button', { type: 'button', class: 'cbv-btn s', onclick: function () { scanner(); } }, 'Scanner un autre abonné') : null;
    rpc('verifier_carte', { p_num: num, p_code: c }).then(function (r) {
      var x = un(r) || { etat: 'inconnu' }; corps.textContent = '';
      var heure = new Date().toLocaleTimeString('fr-FR');
      if (x.etat !== 'valide') {
        var e = ETATS[x.etat] || ETATS.inconnu;
        add(corps, [E('div', { class: 'cbv-res ' + e[0] }, E('b', {}, e[1]), e[2]), refaire]); return;
      }
      var ini = String(x.prenom || 'B').trim().charAt(0).toUpperCase();
      var depuis = x.depuis ? new Date(x.depuis).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }) : '';
      if (!x.abonne) {
        add(corps, [E('div', { class: 'cbv-res mi' }, E('b', {}, 'Membre BE+, sans abonnement en cours'), 'Carte authentique, vérifiée à ' + heure + '. Les avantages commerçants sont réservés aux abonnés BE+.'),
          E('div', { class: 'cbv-ini' }, ini), E('div', { style: 'text-align:center;font-weight:800;font-size:22px' }, x.prenom || 'Membre BE+'), refaire]);
        return;
      }
      add(corps, [E('div', { class: 'cbv-res ok' }, E('b', {}, '✓ Abonné BE+ valide'), 'vérifié à ' + heure),
        E('div', { class: 'cbv-ini' }, ini), E('div', { style: 'text-align:center;font-weight:800;font-size:22px' }, x.prenom || 'Abonné BE+'),
        depuis ? E('div', { class: 'cbv-c' }, 'Membre depuis ' + depuis) : null]);
      if (!x.partenaire) {
        add(corps, [E('p', { class: 'cbv-c' }, 'Commerçant partenaire ? Connectez-vous avec le compte de votre commerce pour voir votre avantage et compter le passage dans votre bilan.'),
          uid() ? null : E('button', { type: 'button', class: 'cbv-btn s', onclick: function () { fermer(); if (window.CasaSite) window.CasaSite.setState({ loginOpen: true, linkSent: false }); } }, 'Me connecter'), refaire]);
        return;
      }
      if (!x.avantage) {
        add(corps, [E('p', { class: 'cbv-c' }, 'Votre avantage abonnés n’est pas encore publié. Réglez-le dans votre espace partenaire › Mode caisse.'), refaire]); return;
      }
      var av = x.avantage, plafond = av.plafond_jour > 0 && x.deja_aujourdhui >= av.plafond_jour;
      var btn = E('button', { type: 'button', class: 'cbv-btn', disabled: plafond, onclick: function () {
        btn.disabled = true; btn.textContent = 'Enregistrement…';
        rpc('appliquer_avantage', { p_num: num, p_code: c }).then(function (s) {
          btn.textContent = s === 'deja' ? 'Déjà compté il y a un instant' : '✓ Avantage appliqué, passage compté'; S.moi.ch = null;
        }, function (e) { btn.textContent = (e && e.message) || 'Erreur'; });
      } }, plafond ? 'Avantage déjà utilisé aujourd’hui' : 'Avantage appliqué');
      add(corps, [E('div', { class: 'cbv-av' }, 'Votre avantage à appliquer sur votre caisse', E('b', {}, gros(av)), sous(av), av.conditions ? E('div', { style: 'font-size:14px;margin-top:.3rem' }, av.conditions) : null),
        btn, E('p', { class: 'cbv-c' }, 'Appliquez la remise sur votre caisse ou votre terminal habituel. Casa Besports n’encaisse rien.'), refaire]);
    }, function (e) {
      corps.textContent = '';
      add(corps, [E('div', { class: 'cbv-res ko' }, E('b', {}, 'Vérification impossible'), sqlManque(e) ? 'La vérification des cartes BE+ ouvre bientôt.' : ((e && e.message) || 'Vérifiez la connexion internet.')), refaire]);
    });
  }
  // Ouverture de l'adresse ?carte=NUMERO.CODE (QR scanné avec l'appareil photo du téléphone)
  function depuisAdresse() {
    var q = ''; try { q = new URLSearchParams(location.search).get('carte') || ''; } catch (e) {}
    if (!q) return;
    try { var u = new URL(location.href); u.searchParams.delete('carte'); history.replaceState(null, '', u.pathname + (u.search || '') + u.hash); } catch (e) {}
    var x = lire('?carte=' + encodeURIComponent(q));
    var go = function () { if (x) verifier(x.num, x.code, !!S.estPartenaire); else { var c = panneau('Vérification'); add(c, E('div', { class: 'cbv-res ko' }, E('b', {}, '✕ QR illisible'), 'Demandez au client de rouvrir sa carte BE+.')); } };
    // laisse le temps à la session de se rétablir (commerçant connecté)
    var n = 0; (function wait() { var a = C(); if ((a && a.user) || n++ > 12) go(); else setTimeout(wait, 250); })();
  }

  // ================= 3. Scanner (appareil photo dans l'appli) =================
  function arreterCamera() { if (flux) { try { flux.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {} flux = null; } }
  function scanner() {
    var corps = panneau('Scanner un abonné');
    var video = E('video', { playsinline: true, muted: true, autoplay: true }), info = E('p', { class: 'cbv-c' }, 'Visez le QR code de la carte BE+ du client.');
    add(corps, [E('h2', { style: 'text-align:center' }, 'Scanner un abonné'), E('div', { class: 'cbv-cadre' }, video), info,
      E('button', { type: 'button', class: 'cbv-btn s', onclick: function () { saisie(); } }, 'Saisir le numéro et le code à la main')]);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { info.textContent = 'Cet appareil ne donne pas accès à la caméra ici. Ouvrez l’appareil photo du téléphone et visez le QR : la vérification s’ouvrira toute seule.'; return; }
    var detecteur = null;
    var pret = ('BarcodeDetector' in window ? Promise.resolve().then(function () { detecteur = new window.BarcodeDetector({ formats: ['qr_code'] }); }) : Promise.reject())
      .catch(function () { detecteur = null; return window.CasaCharge ? window.CasaCharge(['js/vendor/jsqr-1.4.0/jsQR.min.js']) : Promise.reject(new Error('Lecteur indisponible')); });
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false }).then(function (s) {
      if (!ov) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
      flux = s; video.srcObject = s; video.play().catch(function () {});
      return pret.then(function () {
        var cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true }), fini = false;
        var tour = function () {
          if (!ov || !flux || fini) return;
          if (video.readyState < 2) { requestAnimationFrame(tour); return; }
          var trouve = function (txt) { var x = lire(txt); if (x) { fini = true; arreterCamera(); if (navigator.vibrate) navigator.vibrate(60); verifier(x.num, x.code, true); return true; } return false; };
          if (detecteur) {
            detecteur.detect(video).then(function (l) { if (!(l && l[0] && trouve(l[0].rawValue))) setTimeout(tour, 180); }, function () { setTimeout(tour, 300); });
          } else if (window.jsQR) {
            var w = Math.min(640, video.videoWidth), hh = Math.round(video.videoHeight * w / video.videoWidth);
            cv.width = w; cv.height = hh; cx.drawImage(video, 0, 0, w, hh);
            var res = window.jsQR(cx.getImageData(0, 0, w, hh).data, w, hh, { inversionAttempts: 'dontInvert' });
            if (!(res && trouve(res.data))) setTimeout(tour, 200);
          }
        };
        tour();
      });
    }).catch(function () { info.textContent = 'Caméra refusée. Autorisez la caméra pour ce site, ou ouvrez l’appareil photo du téléphone et visez le QR : la vérification s’ouvrira toute seule.'; });
  }
  function saisie() {
    var corps = panneau('Saisir une carte');
    var n = E('input', { class: 'cba-in', style: 'width:100%;min-height:48px;font-size:18px;padding:.5rem;text-transform:uppercase', placeholder: 'CB-XXXX-XXXX-X', autocomplete: 'off', 'aria-label': 'Numéro de carte' });
    var c = E('input', { class: 'cba-in', style: 'width:100%;min-height:48px;font-size:22px;padding:.5rem;letter-spacing:.2em', placeholder: '123 456', inputmode: 'numeric', autocomplete: 'off', 'aria-label': 'Code à 6 chiffres' });
    var msg = E('p', { class: 'cbv-c', role: 'status' });
    add(corps, [E('h2', {}, 'Saisir la carte à la main'), E('p', { class: 'cbv-c', style: 'text-align:left' }, 'Le client lit le numéro et le code à 6 chiffres affichés sous son QR.'), n, c, msg,
      E('button', { type: 'button', class: 'cbv-btn', onclick: function () { var x = lire(n.value + ' ' + c.value); if (!x) { msg.textContent = 'Vérifiez le numéro (CB-XXXX-XXXX-X) et les 6 chiffres.'; return; } verifier(x.num, x.code, true); } }, 'Vérifier'),
      E('button', { type: 'button', class: 'cbv-btn s', onclick: scanner }, 'Revenir au scanner')]);
    setTimeout(function () { n.focus(); }, 50);
  }

  // ================= 4. Mode caisse dans l'espace partenaire (js/espace-partenaire.js) =================
  function partenaireVue(pid, render) {
    S.estPartenaire = pid;
    var M = S.moi;
    if (M.pid !== pid) { S.moi = M = { pid: pid }; }
    if (M.av === undefined && !M.charge) {
      M.charge = true;
      Promise.all([
        db(function (c) { return c.from('avantages_partenaires').select('*').eq('partenaire_id', pid).maybeSingle(); }),
        rpc('avantages_chiffres', { p_pid: pid })
      ]).then(function (r) { M.av = r[0] || null; M.ch = un(r[1]); M.err = ''; M.charge = false; render(); },
        function (e) { M.av = null; M.ch = null; M.sql = sqlManque(e); M.err = M.sql ? '' : ((e && e.message) || 'Erreur'); M.charge = false; render(); });
    }
    var intro = E('p', { class: 'cba-sub' }, 'Vos clients abonnés BE+ montrent leur carte : vous la scannez, l’écran passe au vert avec votre avantage, et vous appliquez la remise sur votre caisse habituelle. Rien à installer, aucun frais : Casa Besports n’encaisse rien.');
    if (M.charge || M.av === undefined) return [intro, E('p', {}, 'Chargement…')];
    if (M.sql) return [intro, E('div', { class: 'cba-note' }, 'Le mode caisse ouvre bientôt : l’équipe Casa Besports termine son installation.')];
    if (M.err) return [intro, E('div', { class: 'cba-note' }, 'Chargement impossible : ' + M.err), E('button', { type: 'button', class: 'cba-btn', onclick: function () { M.av = undefined; render(); } }, 'Réessayer')];
    css();
    var ch = M.ch || {};
    var out = [intro,
      E('div', { class: 'cbk-gros' },
        E('button', { type: 'button', class: 'cba-btn pri', onclick: scanner }, '▣ Scanner un abonné'),
        E('button', { type: 'button', class: 'cba-btn', onclick: saisie }, 'Saisir une carte à la main')),
      E('div', { class: 'cbk-ch' },
        E('div', {}, E('b', {}, String(ch.aujourdhui || 0)), E('span', {}, 'avantages aujourd’hui')),
        E('div', {}, E('b', {}, String(ch.ce_mois || 0)), E('span', {}, 'ce mois-ci')),
        E('div', {}, E('b', {}, String(ch.mois_dernier || 0)), E('span', {}, 'le mois dernier')),
        E('div', {}, E('b', {}, String(ch.abonnes_differents || 0)), E('span', {}, 'abonnés différents ce mois')))];
    out.push(blocDistance(M));
    out.push(blocReglage(M, pid, render));
    out.push(E('div', { class: 'cbk-bloc' }, E('h3', {}, 'Sans l’appli ?'),
      E('p', { class: 'cbk-aide', style: 'margin:0' }, 'Ouvrez simplement l’appareil photo de votre téléphone et visez le QR du client : la page de vérification s’ouvre toute seule. Connectez-vous une fois sur ce téléphone avec le compte de votre commerce pour voir votre avantage et compter les passages.')));
    return out;
  }
  function blocDistance(M) {
    var inp = E('input', { class: 'cba-in', style: 'width:100%;text-transform:uppercase;letter-spacing:.1em', placeholder: 'BE-XXXXXX', autocomplete: 'off', 'aria-label': 'Code reçu du client' });
    var res = E('div', { role: 'status', style: 'margin-top:.6rem' });
    var valider = function () {
      var v = inp.value.toUpperCase().replace(/\s/g, '').replace(/^BE-?/, 'BE-');
      if (!/^BE-[0-9A-Z]{6}$/.test(v)) { res.textContent = 'Le code ressemble à BE-7K4Q9X.'; return; }
      res.textContent = 'Vérification…';
      rpc('utiliser_code_avantage', { p_code: v }).then(function (r) {
        var x = un(r) || {}; res.textContent = '';
        var t = { valide: ['✓ Code valable', '#1f7a4d'], utilise: ['✕ Code déjà utilisé', '#b3261e'], expire: ['✕ Code expiré', '#b3261e'], inconnu: ['✕ Code inconnu pour votre commerce', '#b3261e'], non_abonne: ['✕ Le client n’est plus abonné BE+', '#b3261e'] }[x.etat] || ['✕ Code inconnu', '#b3261e'];
        add(res, E('div', { style: 'background:' + t[1] + ';color:#fff;padding:.7rem .9rem;font-weight:700' }, t[0] + (x.etat === 'valide' ? ' · ' + (x.prenom || 'abonné BE+') + (x.avantage ? ' · appliquez ' + libelle(x.avantage) : '') : '')));
        if (x.etat === 'valide') { inp.value = ''; M.ch = null; }
      }, function (e) { res.textContent = (e && e.message) || 'Erreur'; });
    };
    return E('div', { class: 'cbk-bloc' }, E('h3', {}, 'Commande à distance : valider un code'),
      E('p', { class: 'cbk-aide', style: 'margin:0 0 .5rem' }, 'Pour une commande par téléphone, en ligne ou une réservation, le client vous donne son code personnel BE-XXXXXX (valable 48 h, une seule fois). Validez-le ici, puis encaissez comme d’habitude avec la remise.'),
      E('div', { class: 'cba-row', style: 'gap:.5rem;flex-wrap:wrap' }, E('div', { style: 'flex:1 1 200px' }, inp), E('button', { type: 'button', class: 'cba-btn pri', onclick: valider }, 'Valider le code')), res);
  }
  function blocReglage(M, pid, render) {
    var av = M.av || {}, f = { pourcentage: av.pourcentage || '', texte: av.texte || '', conditions: av.conditions || '', plafond_jour: av.plafond_jour == null ? 1 : av.plafond_jour, a_distance: !!av.a_distance, actif: av.actif !== false };
    var st = { a_valider: ['À valider', 'En attente de l’équipe Casa Besports'], publie: ['En ligne', 'Visible par les abonnés BE+'], refuse: ['À corriger', 'Lisez la note de l’équipe'] }[av.statut] || null;
    var champ = function (k, label, p) { return E('label', {}, E('div', { class: 'cba-lbl' }, label), E('input', Object.assign({ class: 'cba-in', value: f[k] === '' || f[k] == null ? '' : String(f[k]), oninput: function (e) { f[k] = e.target.value; } }, p || {}))); };
    var plaf = E('select', { class: 'cba-in', onchange: function (e) { f.plafond_jour = Number(e.target.value); } },
      [[1, 'Une fois par jour et par abonné'], [2, 'Deux fois par jour'], [0, 'Sans limite']].map(function (o) { var x = E('option', { value: String(o[0]) }, o[1]); if (Number(f.plafond_jour) === o[0]) x.selected = true; return x; }));
    var dist = E('input', { type: 'checkbox', onchange: function (e) { f.a_distance = e.target.checked; } }); dist.checked = f.a_distance;
    var enregistrer = function (e) {
      var b = e.currentTarget, pc = f.pourcentage === '' ? null : Math.round(Number(String(f.pourcentage).replace(',', '.')));
      if (pc != null && !(pc >= 1 && pc <= 90)) { alert('Le pourcentage va de 1 à 90.'); return; }
      if (pc == null && !String(f.texte).trim()) { alert('Indiquez un pourcentage ou un avantage (ex. café offert).'); return; }
      b.disabled = true; b.textContent = 'Envoi…';
      var row = { partenaire_id: pid, pourcentage: pc, texte: String(f.texte).trim().slice(0, 140) || null, conditions: String(f.conditions).trim().slice(0, 300) || null, plafond_jour: Number(f.plafond_jour) || 0, a_distance: !!f.a_distance, actif: true };
      db(function (c) { return c.from('avantages_partenaires').upsert(row, { onConflict: 'partenaire_id' }).select('*'); }).then(function (r) { M.av = un(r); render(); },
        function (er) { b.disabled = false; b.textContent = 'Envoyer à valider'; alert((er && er.message) || 'Erreur'); });
    };
    var pause = function () {
      db(function (c) { return c.from('avantages_partenaires').update({ actif: !f.actif }).eq('partenaire_id', pid).select('*'); }).then(function (r) { M.av = un(r); render(); }, function (er) { alert((er && er.message) || 'Erreur'); });
    };
    return E('div', { class: 'cbk-bloc' }, E('h3', {}, 'Mon avantage abonnés BE+'),
      st ? E('div', { style: 'display:flex;gap:.5rem;align-items:center;flex-wrap:wrap;margin:0 0 .6rem' }, E('span', { class: 'cbp-st ' + av.statut }, st[0]), E('span', { style: 'font-size:13px;color:var(--muted)' }, st[1] + (av.actif === false ? ' · en pause' : ''))) : E('p', { class: 'cbk-aide', style: 'margin:0 0 .6rem' }, 'Choisissez ce que vous offrez aux abonnés. L’équipe Casa Besports le relit avant la mise en ligne.'),
      av.statut === 'refuse' && av.note_admin ? E('div', { class: 'cbp-note' }, E('strong', {}, 'Note de l’équipe : '), av.note_admin) : null,
      E('div', { class: 'cbk-l' },
        champ('pourcentage', 'Réduction en % (facultatif)', { type: 'number', min: '1', max: '90', step: '1', inputmode: 'numeric', placeholder: '10' }),
        champ('texte', 'Ou / et un avantage', { maxlength: '140', placeholder: 'sur tout le magasin, café offert…' }),
        champ('conditions', 'Conditions (facultatif)', { maxlength: '300', placeholder: 'hors promotions, dès 15 € d’achat…' }),
        E('label', {}, E('div', { class: 'cba-lbl' }, 'Combien de fois'), plaf)),
      E('label', { style: 'display:flex;gap:.5rem;align-items:flex-start;margin:.7rem 0 0' }, dist, E('span', {}, 'Accepter les commandes à distance avec un code personnel (téléphone, en ligne, réservation)')),
      E('p', { class: 'cbk-aide' }, 'Le prix barré que vous affichez doit être votre prix habituel réellement pratiqué. La remise est à votre charge : c’est votre geste pour les abonnés BE+.'),
      E('div', { class: 'cba-row', style: 'gap:.5rem;margin-top:.7rem;flex-wrap:wrap' },
        E('button', { type: 'button', class: 'cba-btn pri', onclick: enregistrer }, av.statut ? 'Envoyer la modification à valider' : 'Envoyer à valider'),
        av.statut === 'publie' ? E('button', { type: 'button', class: 'cba-btn', onclick: pause }, f.actif ? 'Mettre en pause' : 'Reprendre') : null));
  }

  // ================= 5. Administrateur : onglet Espace partenaires › « Avantages abonnés » =================
  function adminCharger(h) {
    var A_ = S.admin;
    h.db(function (c) { return c.from('avantages_partenaires').select('*').order('maj_le', { ascending: false }); }).then(function (r) {
      A_.list = r || []; A_.err = ''; A_.sql = false; h.render();
      A_.list.forEach(function (a) { h.db(function (c) { return c.rpc('avantages_chiffres', { p_pid: a.partenaire_id }); }).then(function (x) { A_.ch[a.partenaire_id] = un(x); h.render(); }, function () {}); });
    }, function (e) { A_.list = []; A_.sql = sqlManque(e); A_.err = A_.sql ? '' : ((e && e.message) || 'Erreur'); h.render(); });
  }
  function adminEnAttente() { return (S.admin.list || []).filter(function (a) { return a.statut === 'a_valider'; }).length; }
  function adminView(h) {
    var A_ = S.admin;
    if (A_.list === null) { A_.list = undefined; adminCharger(h); }
    var intro = E('p', { class: 'cba-sub' }, 'Ce que chaque commerçant offre aux abonnés BE+ sur présentation de la carte à QR vivant (ou d’un code à distance). Rien n’apparaît avant que vous cliquiez « Publier ». Une modification par le partenaire repasse ici.');
    if (A_.list === undefined) return [intro, E('p', {}, 'Chargement…')];
    if (A_.sql) return [intro, E('div', { class: 'cba-note' }, 'À installer : lancez supabase/avantages.sql dans Supabase › SQL Editor (guide docs/AVANTAGES-COMMERCANTS.md).')];
    if (A_.err) return [intro, E('div', { class: 'cba-note' }, 'Chargement impossible : ' + A_.err)];
    var l = A_.list;
    var chips = E('div', { class: 'cba-row', style: 'gap:.4rem;flex-wrap:wrap;margin:0 0 .8rem' },
      [['a_valider', 'À valider'], ['publie', 'En ligne'], ['refuse', 'À corriger']].map(function (g) {
        return E('button', { type: 'button', class: 'cba-chip', 'aria-pressed': String(A_.voir === g[0]), onclick: function () { A_.voir = g[0]; h.render(); } }, g[1] + ' (' + l.filter(function (a) { return a.statut === g[0]; }).length + ')');
      }), E('button', { type: 'button', class: 'cba-btn sm', style: 'margin-left:auto', onclick: function () { A_.list = null; h.render(); } }, 'Actualiser'));
    var liste = l.filter(function (a) { return a.statut === A_.voir; });
    if (!liste.length) return [intro, chips, E('div', { class: 'cba-card', style: 'padding:1rem' }, A_.voir === 'a_valider' ? 'Aucun avantage à valider.' : 'Rien ici.')];
    return [intro, chips].concat(liste.map(function (a) {
      var ch = A_.ch[a.partenaire_id] || {};
      var note = E('textarea', { class: 'cba-in', rows: '2', maxlength: '1000', placeholder: 'Note pour le partenaire (obligatoire pour « À corriger »)', style: 'width:100%;margin-top:.5rem', oninput: function (e) { A_.note[a.partenaire_id] = e.target.value; } });
      note.value = A_.note[a.partenaire_id] || '';
      var decider = function (statut) {
        var n = String(A_.note[a.partenaire_id] || '').trim();
        if (statut === 'refuse' && !n) { h.toast('Écrivez une note pour expliquer quoi corriger', true); return; }
        h.db(function (c) { return c.from('avantages_partenaires').update({ statut: statut, note_admin: statut === 'refuse' ? n : null }).eq('partenaire_id', a.partenaire_id); })
          .then(function () { h.toast(statut === 'publie' ? 'Avantage publié' : 'Renvoyé au partenaire'); A_.list = null; h.render(); }, function (e) { h.toast((e && e.message) || 'Erreur', true); });
      };
      return E('div', { class: 'cba-card', style: 'padding:1rem;margin:0 0 .8rem' },
        E('div', { style: 'font-family:var(--cf);font-weight:800;font-size:1.2rem;color:var(--ink)' }, nomPart(a.partenaire_id) + ' · ' + libelle(a)),
        a.conditions ? E('p', { style: 'margin:.3rem 0' }, a.conditions) : null,
        E('p', { style: 'margin:.3rem 0;font-size:13.5px;color:var(--text-2)' }, (a.plafond_jour ? a.plafond_jour + ' fois par jour et par abonné' : 'Sans limite') + (a.a_distance ? ' · codes à distance acceptés' : '') + (a.actif ? '' : ' · en pause') + ' · ' + (ch.ce_mois || 0) + ' passage(s) ce mois, ' + (ch.mois_dernier || 0) + ' le mois dernier'),
        a.statut !== 'publie' ? note : null,
        E('div', { class: 'cba-row', style: 'gap:.4rem;flex-wrap:wrap;margin-top:.5rem' },
          a.statut !== 'publie' ? E('button', { type: 'button', class: 'cba-btn sm pri', onclick: function () { decider('publie'); } }, '✓ Publier') : null,
          a.statut === 'a_valider' ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { decider('refuse'); } }, 'À corriger') : null,
          a.statut === 'publie' ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { if (confirm('Retirer cet avantage ? Le partenaire devra le renvoyer à valider.')) decider('refuse'); } }, 'Retirer') : null));
    }));
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', depuisAdresse); else setTimeout(depuisAdresse, 0);

  return { ouvrirCarte: ouvrirCarte, scanner: scanner, saisie: saisie, verifier: verifier, lire: lire, code: code, partenaireVue: partenaireVue, adminView: adminView, adminEnAttente: adminEnAttente, fermer: fermer };
})();
window.CasaAvantages = CasaAvantages;
