/* Programme Ambassadeur BE+ (supabase/ambassadeurs.sql, guide docs/AMBASSADEURS.md)
 *
 *  1. « Devenir ambassadeur » : Mon espace › Accès rapides › Ambassadeur BE+ (et le lien « Devenir ambassadeur » en petites
 *     capitales du pied de page, ou l'adresse #/ambassadeur). Une fois activé, l'ambassadeur a :
 *       - Tableau de bord : code personnel, lien et QR code, palier, filleuls, commissions (à valider, validées, versées) ;
 *       - Ma vitrine : les produits de la boutique, les abonnements et la Bibliothèque avec SON lien (commission sur les ventes) ;
 *       - Kit promo : liens du site, de l'appli et de la page À propos, textes prêts à publier, QR code à imprimer ;
 *       - Accès privilégiés : événements de sa ville et nationaux proposés avec les partenaires, « Demander ma place » ;
 *       - Charte : règles du programme, pause ou départ.
 *  2. Liens ambassadeur : ?amb=CODE (ou &src=qr) dans n'importe quelle adresse du site. Le code est gardé 90 jours sur l'appareil ;
 *     à la connexion, la personne est rattachée une seule fois à l'ambassadeur (fonction amb_rattacher).
 *     Les achats payés ensuite créent une commission « à valider » (déclencheurs sur abonnements, commandes, livres_achetes).
 *  3. Administration : onglet « Ambassadeurs BE+ » de l'espace admin (ambassadeurs, commissions, avantages, demandes, réglages).
 *
 *  Rien n'est inventé : les taux, paliers et avantages affichés viennent des réglages et de ce que l'admin saisit.
 */
var CasaAmbassadeur = (typeof window !== 'undefined' && window.CasaAmbassadeur) || (function () {
  'use strict';
  var CLE = 'be-amb', JOURS = 90;
  var PALIERS = { ambassadeur: 'Ambassadeur', confirme: 'Ambassadeur confirmé', or: 'Ambassadeur Or' };
  var RANG = { ambassadeur: 1, confirme: 2, or: 3 };
  var ST_C = { a_valider: 'À valider', validee: 'Validée', versee: 'Versée', annulee: 'Annulée' };
  var ST_A = { actif: 'Actif', pause: 'En pause', suspendu: 'Suspendu', retire: 'A quitté le programme' };
  var ST_D = { demandee: 'Demande envoyée', accordee: 'Place accordée', refusee: 'Non retenue', annulee: 'Annulée' };
  var TYPES = { evenement: 'Événement', invitation: 'Invitation partenaire', rencontre: 'Rencontre', reduction: 'Tarif privilégié', autre: 'Autre' };
  var ORIG = { abonnement: 'Abonnement', boutique: 'Boutique', livre: 'Bibliothèque', evenement: 'Événement', partenaire: 'Partenaire', manuel: 'Ajout manuel' };

  // ---------------------------------------------------------------- outils
  function el(tag, attrs) {
    var e = document.createElement(tag); attrs = attrs || {};
    Object.keys(attrs).forEach(function (k) { var v = attrs[k]; if (v == null || v === false) return;
      if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v; else if (k === 'html') e.innerHTML = v;
      else if (k === 'value') e.value = v; else if (k === 'checked') e.checked = !!v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2).toLowerCase(), v); else e.setAttribute(k, v === true ? '' : v); });
    for (var i = 2; i < arguments.length; i++) add(e, arguments[i]);
    return e;
  }
  function add(e, c) { if (arguments.length > 2) { for (var i = 1; i < arguments.length; i++) add(e, arguments[i]); return; } if (c == null || c === false) return; if (Array.isArray(c)) { c.forEach(function (x) { add(e, x); }); return; } e.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c))); }
  function A() { return window.CasaAuth && window.CasaAuth.on ? window.CasaAuth : null; }
  function moi() { var a = A(); return a && a.user ? a.user.id : null; }
  function db(fn) { var a = A(); return a ? a.db(fn) : Promise.reject(new Error('Comptes non configurés')); }
  function estSql(e) { return /ambassadeur|amb_[a-z_]+|does not exist|PGRST20[25]|42P01|42883|schema cache/i.test(String((e && (e.message || e.code)) || e || '')); }
  function msg(e) { return String((e && e.message) || e || 'Erreur'); }
  function eur(n) { return (Number(n) || 0).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' }); }
  function pct(n) { return (Number(n) || 0).toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' %'; }
  function dateFr(iso, h) { if (!iso) return ''; var d = new Date(iso); return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) + (h ? ' · ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : ''); }
  function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function copier(t, ok) {
    var fin = function () { toast(ok || 'Copié'); };
    try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).then(fin, function () { secours(t); fin(); }); return; } } catch (e) {}
    secours(t); fin();
  }
  function secours(t) { var x = el('textarea', { style: 'position:fixed;opacity:0' }); x.value = t; document.body.appendChild(x); x.select(); try { document.execCommand('copy'); } catch (e) {} x.remove(); }
  function partager(titre, texte, url) {
    if (navigator.share) { navigator.share({ title: titre, text: texte, url: url }).catch(function () {}); return; }
    copier(texte + ' ' + url, 'Lien copié : collez-le où vous voulez');
  }
  var toastEl = null;
  function toast(t) {
    if (!toastEl) { toastEl = el('div', { class: 'amb-toast', role: 'status' }); document.body.appendChild(toastEl); }
    toastEl.textContent = t; toastEl.classList.add('on'); clearTimeout(toastEl._t); toastEl._t = setTimeout(function () { toastEl.classList.remove('on'); }, 3200);
  }
  function qrSvg(texte, fg) {
    if (!window.qrcode || !texte) return '';
    try { var q = window.qrcode(0, 'M'); q.addData(texte); q.make(); } catch (e) { return ''; }
    var n = q.getModuleCount(), m = 4, t = n + m * 2, d = '';
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (q.isDark(y, x)) d += 'M' + (x + m) + ' ' + (y + m) + 'h1v1h-1z';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + t + ' ' + t + '" shape-rendering="crispEdges" role="img" aria-label="QR code de votre lien ambassadeur"><rect width="' + t + '" height="' + t + '" fill="#fff"/><path d="' + d + '" fill="' + (fg || '#10283a') + '"/></svg>';
  }

  // ---------------------------------------------------------------- liens et rattachement (?amb=CODE)
  function base() { return location.origin + '/'; }
  function lien(code, hash, src) {
    var q = '?amb=' + encodeURIComponent(code) + (src ? '&src=' + src : '');
    return base() + (hash && /^app/.test(hash) ? '?app=1&amb=' + encodeURIComponent(code) + (src ? '&src=' + src : '') : q + (hash ? '#/' + hash : ''));
  }
  function capter() {
    try {
      var q = new URLSearchParams(location.search), c = q.get('amb');
      if (!c) return;
      c = String(c).toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 24);
      if (c.length >= 4) {
        var src = /^(qr|produit|abonnement)$/.test(q.get('src') || '') ? q.get('src') : (/#\/(product|boutique)/.test(location.hash) ? 'produit' : /#\/(offers|checkout)/.test(location.hash) ? 'abonnement' : 'lien');
        var deja = lire();
        if (!deja) localStorage.setItem(CLE, JSON.stringify({ c: c, s: src, t: Date.now() }));   // premier lien suivi = celui qui compte
      }
      q.delete('amb'); if (q.get('src') && /^(qr|produit|abonnement)$/.test(q.get('src'))) q.delete('src');
      var s = q.toString();
      history.replaceState(history.state, '', location.pathname + (s ? '?' + s : '') + location.hash);
    } catch (e) {}
  }
  function lire() {
    try { var v = JSON.parse(localStorage.getItem(CLE) || 'null'); if (v && v.c && Date.now() - v.t < JOURS * 864e5) return v; if (v) localStorage.removeItem(CLE); } catch (e) {}
    return null;
  }
  var enCours = false;
  function rattacher() {
    var v = lire(); if (!v || !moi() || enCours) return;
    enCours = true;
    db(function (c) { return c.rpc('amb_rattacher', { p_code: v.c, p_source: v.s || 'lien' }); }).then(function (r) {
      enCours = false;
      if (r === 'ok' || r === 'deja' || r === 'soi' || r === 'inconnu') { try { localStorage.removeItem(CLE); } catch (e) {} }
    }, function () { enCours = false; });
  }
  capter();
  (function attendre(n) {
    var a = A();
    if (a && a.onChange) { a.onChange(function (u) { if (u) { rattacher(); chargerMoi().then(rafraichir); } else { moiCache = null; rafraichir(); } }); return; }
    if (n < 40) setTimeout(function () { attendre(n + 1); }, 250);
  })(0);

  function rafraichir() { if (window.CasaSite && window.CasaSite.forceUpdate) try { window.CasaSite.forceUpdate(); } catch (e) {} }
  // ---------------------------------------------------------------- données
  var reglagesDefaut = { ouvert: true, taux_abonnement: 15, taux_boutique: 10, taux_livre: 10, duree_jours: 90, seuil_versement: 30, palier_confirme: 5, palier_or: 20, message: '' };
  var moiCache = null;   // { fiche, reglages, sql } : utilisé aussi par Mon espace (libellé de la tuile)
  function chargerMoi() {
    var reg = db(function (c) { return c.from('ambassadeur_reglages').select('*').eq('id', 1).maybeSingle(); });
    var fiche = moi() ? db(function (c) { return c.from('ambassadeurs').select('user_id,code,nom,ville,reseaux,motivation,statut,palier_force,charte_le,cree_le').eq('user_id', moi()).maybeSingle(); }) : Promise.resolve(null);
    return Promise.all([reg, fiche]).then(function (r) {
      moiCache = { reglages: Object.assign({}, reglagesDefaut, r[0] || {}), fiche: r[1] || null, sql: false };
      return moiCache;
    }, function (e) {
      moiCache = { reglages: Object.assign({}, reglagesDefaut), fiche: null, sql: estSql(e), err: estSql(e) ? '' : msg(e) };
      return moiCache;
    });
  }

  // ---------------------------------------------------------------- styles (thème BE+ : bleu nuit, or, League Spartan)
  var CSS = [
    '.amb{position:fixed;inset:0;z-index:2147482000;background:rgba(6,18,28,.82);display:flex;justify-content:center;align-items:flex-start;overflow:auto;padding:max(12px,env(safe-area-inset-top)) 12px max(24px,env(safe-area-inset-bottom));-webkit-overflow-scrolling:touch}',
    '.amb-in{width:100%;max-width:760px;background:#fff;color:#10283a;font:15px/1.55 Inter,system-ui,sans-serif;border-top:5px solid #f2b33d}',
    '.amb-top{display:flex;justify-content:space-between;align-items:center;gap:.5rem;padding:.7rem 1.1rem;background:#10283a;color:#fff}',
    '.amb-k{font:800 12px "League Spartan",sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#f2b33d}',
    '.amb-x{min-height:44px;min-width:44px;border:1px solid rgba(255,255,255,.35);background:none;color:#fff;font:700 14px Inter,sans-serif;cursor:pointer;padding:0 .9rem}',
    '.amb-hero{background:#10283a;color:#fff;padding:1.4rem 1.2rem 1.6rem;position:relative;overflow:hidden}',
    '.amb-hero:after{content:"";position:absolute;right:-60px;bottom:-60px;width:220px;height:220px;border:28px solid rgba(242,179,61,.16);border-radius:50%}',
    '.amb-h{font:800 clamp(1.7rem,6vw,2.6rem)/1 "League Spartan",sans-serif;text-transform:uppercase;margin:.1rem 0 .6rem;letter-spacing:-.01em}',
    '.amb-h em{font-style:normal;color:#f2b33d}',
    '.amb-lead{margin:0;color:#d4dde3;max-width:34em;font-size:16px}',
    '.amb-b{padding:1.1rem 1.2rem 1.4rem}',
    '.amb-h2{font:800 1.15rem/1.15 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.04em;margin:1.3rem 0 .6rem}',
    '.amb-p{margin:0 0 .6rem}.amb-m{color:#587080;font-size:13px;margin:.3rem 0 .6rem}',
    '.amb-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.7rem}',
    '.amb-av{border:1.5px solid #d3dedc;padding:.9rem .9rem 1rem;position:relative}',
    '.amb-av b{display:block;font:800 1rem/1.2 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.03em;margin:.35rem 0 .3rem}',
    '.amb-av span{display:block;font-size:14px;color:#3b5566}',
    '.amb-av i{font-style:normal;display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;background:#10283a;color:#f2b33d;font:800 15px "League Spartan",sans-serif}',
    '.amb-etapes{counter-reset:e;list-style:none;padding:0;margin:0;display:grid;gap:.5rem}',
    '.amb-etapes li{counter-increment:e;display:flex;gap:.7rem;align-items:flex-start}',
    '.amb-etapes li:before{content:counter(e);flex:none;width:28px;height:28px;border-radius:50%;background:#f2b33d;color:#10283a;font:800 14px/28px "League Spartan",sans-serif;text-align:center}',
    '.amb-l{display:block;font-weight:700;font-size:14px;margin:.6rem 0 .2rem}',
    '.amb-f{width:100%;min-height:46px;border:1.5px solid #b4c6c4;padding:.5rem .7rem;font:16px Inter,sans-serif;color:#10283a;background:#fff;border-radius:0;box-sizing:border-box}',
    'textarea.amb-f{min-height:84px;resize:vertical}',
    '.amb-c{display:flex;gap:.6rem;align-items:flex-start;margin:.7rem 0;font-size:14px;cursor:pointer}.amb-c input{width:22px;height:22px;flex:none;accent-color:#10283a;margin-top:1px}',
    '.amb-btn{display:inline-flex;align-items:center;justify-content:center;min-height:50px;border:0;background:#f2b33d;color:#10283a;font:800 15px "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.06em;cursor:pointer;padding:0 1.2rem;text-decoration:none}',
    '.amb-btn:hover{background:#10283a;color:#fff}.amb-btn[disabled]{opacity:.55;cursor:default}.amb-btn.w{width:100%}',
    '.amb-btn2{display:inline-flex;align-items:center;justify-content:center;min-height:44px;border:1.5px solid #10283a;background:#fff;color:#10283a;font:700 14px Inter,sans-serif;cursor:pointer;padding:0 .9rem;text-decoration:none}',
    '.amb-btn2:hover{background:#10283a;color:#fff}',
    '.amb-lnk{background:none;border:0;padding:.3rem 0;color:#10283a;text-decoration:underline;font:600 14px Inter,sans-serif;cursor:pointer;min-height:36px}',
    '.amb-row{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center}',
    '.amb-alerte{background:#fdecea;color:#8c1d18;padding:.6rem .8rem;margin:.6rem 0;border-left:3px solid #b3261e}',
    '.amb-info{background:#f6f0e1;padding:.7rem .9rem;margin:.6rem 0;border-left:3px solid #f2b33d}',
    '.amb-nav{display:flex;gap:0;overflow-x:auto;scrollbar-width:none;background:#10283a;padding:0 .6rem;position:sticky;top:0;z-index:2}',
    '.amb-nav::-webkit-scrollbar{display:none}',
    '.amb-nav button{flex:none;min-height:48px;border:0;background:none;color:#c6d2da;font:800 13px "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.08em;padding:0 .8rem;cursor:pointer;border-bottom:3px solid transparent}',
    '.amb-nav button[aria-current="page"]{color:#fff;border-bottom-color:#f2b33d}',
    '.amb-carte{display:grid;grid-template-columns:1fr auto;gap:1rem;align-items:center;background:#10283a;color:#fff;padding:1.1rem 1.1rem 1.2rem;border-left:6px solid #f2b33d}',
    '.amb-carte .amb-k{display:block;margin-bottom:.3rem}',
    '.amb-nom{font:800 1.5rem/1.05 "League Spartan",sans-serif;text-transform:uppercase}',
    '.amb-code{display:inline-block;margin-top:.5rem;font:800 1.15rem "League Spartan",sans-serif;letter-spacing:.12em;background:#f2b33d;color:#10283a;padding:.2rem .6rem}',
    '.amb-qr{width:116px;height:116px;background:#fff;padding:4px}.amb-qr svg{width:100%;height:100%;display:block}',
    '.amb-pal{display:inline-block;white-space:nowrap;font:800 11px "League Spartan",sans-serif;letter-spacing:.14em;text-transform:uppercase;border:1px solid #f2b33d;color:#f2b33d;padding:.15rem .45rem;margin-left:.4rem;vertical-align:middle}',
    '.amb-tuiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:1px;background:#d3dedc;border:1px solid #d3dedc;margin:.9rem 0}',
    '.amb-tuile{background:#fff;padding:.7rem .7rem .8rem}.amb-tuile span{display:block;font-size:11.5px;text-transform:uppercase;letter-spacing:.06em;color:#587080}.amb-tuile b{display:block;font:800 1.35rem/1.15 "League Spartan",sans-serif;margin-top:.15rem}',
    '.amb-jauge{height:8px;background:#e6ecea;margin:.35rem 0 .2rem}.amb-jauge i{display:block;height:8px;background:#f2b33d}',
    '.amb-li{display:flex;justify-content:space-between;gap:.6rem;align-items:center;padding:.6rem 0;border-bottom:1px solid #e3eae8}.amb-li small{display:block;color:#587080}',
    '.amb-tag{display:inline-block;font:700 11px Inter,sans-serif;padding:.15rem .45rem;background:#e6ecea;color:#10283a;white-space:nowrap}',
    '.amb-tag.ok{background:#1f7a4d;color:#fff}.amb-tag.or{background:#f2b33d;color:#10283a}.amb-tag.ko{background:#6b7280;color:#fff}',
    '.amb-prods{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.7rem}',
    '.amb-prod{border:1px solid #d3dedc;display:flex;flex-direction:column}',
    '.amb-prod-img{aspect-ratio:1/1;background:#f3f5f4;display:flex;align-items:center;justify-content:center;overflow:hidden}.amb-prod-img img{width:100%;height:100%;object-fit:cover}',
    '.amb-prod-t{padding:.5rem .6rem 0;font-weight:700;font-size:14px;line-height:1.3}.amb-prod-p{padding:0 .6rem;color:#587080;font-size:13px}',
    '.amb-prod-a{display:flex;margin-top:auto;border-top:1px solid #d3dedc}.amb-prod-a button{flex:1;min-height:44px;border:0;background:#fff;color:#10283a;font:700 13px Inter,sans-serif;cursor:pointer}.amb-prod-a button+button{border-left:1px solid #d3dedc}.amb-prod-a button:hover{background:#10283a;color:#fff}',
    '.amb-txt{border:1.5px dashed #b4c6c4;padding:.7rem .8rem;white-space:pre-wrap;font-size:14px;margin:.4rem 0}',
    '.amb-evt{border:1.5px solid #d3dedc;padding:.8rem .9rem;margin:.6rem 0}.amb-evt.lock{opacity:.6}',
    '.amb-evt h3{font:800 1.05rem/1.2 "League Spartan",sans-serif;text-transform:uppercase;margin:.25rem 0 .3rem}',
    '.amb-charte{padding-left:1.1rem;margin:.3rem 0}.amb-charte li{margin:.3rem 0}',
    '.amb-toast{position:fixed;left:50%;bottom:max(24px,env(safe-area-inset-bottom));transform:translate(-50%,140%);background:#10283a;color:#fff;padding:.7rem 1.1rem;font:600 14px Inter,sans-serif;z-index:2147483600;transition:transform .25s;border-left:4px solid #f2b33d;max-width:92vw}',
    '.amb-toast.on{transform:translate(-50%,0)}',
    '.amb :focus-visible{outline:3px solid #f2b33d;outline-offset:2px}',
    '@media(max-width:620px){.amb{padding:0}.amb-in{min-height:100%;border-top:0}.amb-grid{grid-template-columns:1fr}.amb-tuiles{grid-template-columns:repeat(2,minmax(0,1fr))}.amb-prods{grid-template-columns:repeat(2,minmax(0,1fr))}.amb-carte{grid-template-columns:1fr}.amb-qr{width:132px;height:132px}.amb-top{padding-top:max(.7rem,env(safe-area-inset-top))}}',
    // administration
    '.amb-ad-nav{display:flex;flex-wrap:wrap;gap:.35rem;margin:.4rem 0 1rem}',
    '.amb-ad-tuiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:1px;background:var(--line,#ddd);border:1px solid var(--line,#ddd);margin:.6rem 0 1rem}',
    '.amb-ad-tuiles>div{background:var(--surface,#fff);padding:.7rem .8rem}.amb-ad-tuiles span{display:block;font-size:12px;text-transform:uppercase;letter-spacing:.05em;color:var(--text-2,#555)}.amb-ad-tuiles b{font:800 1.4rem/1.1 "League Spartan",sans-serif}',
    '.amb-ad-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:.5rem .8rem}.amb-ad-g label{display:flex;flex-direction:column;gap:.2rem;font-size:13px;font-weight:600}'
  ].join('\n');
  function styles() { if (document.getElementById('amb-css')) return; var s = el('style', { id: 'amb-css' }); s.textContent = CSS; document.head.appendChild(s); }

  // ---------------------------------------------------------------- l'espace ambassadeur (plein écran)
  var st = null;
  function ouvrir(vue) {
    styles();
    var vieux = document.querySelector('.amb'); if (vieux) vieux.remove();
    var racine = el('div', { class: 'amb', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Ambassadeur BE+' });
    document.body.appendChild(racine); document.body.style.overflow = 'hidden';
    var retour = document.activeElement;
    st = { racine: racine, vue: vue || 'bord', charge: false, f: { nom: '', ville: '', reseaux: '', motivation: '', majeur: false, charte: false }, busy: false, err: '', tab: null, comms: [], avs: [], dem: [], places: {}, voirCharte: false };
    function fermer() {
      racine.remove(); document.body.style.overflow = '';
      if (/^#\/ambassadeur/.test(location.hash)) try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
      if (retour && retour.focus) try { retour.focus(); } catch (e) {}
      if (window.CasaSite && window.CasaSite.forceUpdate) try { window.CasaSite.forceUpdate(); } catch (e) {}
    }
    st.fermer = fermer;
    racine.addEventListener('keydown', function (e) { if (e.key === 'Escape') fermer(); });
    racine.addEventListener('click', function (e) { if (e.target === racine) fermer(); });
    draw();
    charger();
  }
  function charger() {
    chargerMoi().then(function (m) {
      st.m = m; st.charge = true;
      var f = m.fiche;
      if (!f) {
        var a = A(), u = a && a.user, meta = (u && u.user_metadata) || {};
        st.f.nom = st.f.nom || meta.name || meta.nom || '';
      } else { st.f.nom = f.nom; st.f.ville = f.ville; st.f.reseaux = f.reseaux || ''; st.f.motivation = f.motivation || ''; }
      if (f && f.statut === 'actif') return Promise.all([
        db(function (c) { return c.rpc('amb_tableau'); }).catch(function () { return null; }),
        db(function (c) { return c.from('ambassadeur_commissions').select('id,origine,libelle,montant_vente,taux,commission,statut,note,cree_le,valide_le,verse_le').order('cree_le', { ascending: false }).limit(200); }).catch(function () { return []; }),
        db(function (c) { return c.from('ambassadeur_avantages').select('*').eq('actif', true).order('date_evt', { ascending: true, nullsFirst: false }); }).catch(function () { return []; }),
        db(function (c) { return c.from('ambassadeur_demandes').select('id,avantage_id,statut,cree_le'); }).catch(function () { return []; }),
        db(function (c) { return c.rpc('amb_places'); }).catch(function () { return []; })
      ]).then(function (r) {
        st.tab = r[0] || {}; st.comms = r[1] || []; st.avs = r[2] || []; st.dem = r[3] || [];
        st.places = {}; (r[4] || []).forEach(function (p) { st.places[p.avantage_id] = p.accordees; });
      });
    }).then(draw, function (e) { st.err = msg(e); st.charge = true; draw(); });
  }
  function tete(box, avecNav) {
    add(box, el('div', { class: 'amb-top' }, el('span', { class: 'amb-k' }, 'BE+ · Ambassadeur'), el('button', { type: 'button', class: 'amb-x', onclick: st.fermer }, 'Fermer')));
    if (avecNav) {
      var nav = el('nav', { class: 'amb-nav', 'aria-label': 'Rubriques ambassadeur' });
      [['bord', 'Tableau de bord'], ['vitrine', 'Ma vitrine'], ['kit', 'Kit promo'], ['acces', 'Accès privilégiés'], ['charte', 'Charte']].forEach(function (o) {
        add(nav, el('button', { type: 'button', 'aria-current': st.vue === o[0] ? 'page' : null, onclick: function () { st.vue = o[0]; draw(); var b = st.racine.querySelector('.amb-b'); if (b) st.racine.scrollTop = 0; } }, o[1]));
      });
      add(box, nav);
    }
  }
  function draw() {
    var r = st.racine; r.innerHTML = '';
    var box = el('div', { class: 'amb-in' }); add(r, box);
    var f = st.m && st.m.fiche, actif = f && f.statut === 'actif';
    tete(box, actif);
    if (!st.charge) { add(box, el('div', { class: 'amb-b' }, el('p', { class: 'amb-p' }, 'Chargement…'))); return; }
    if (actif) {
      ({ bord: vueBord, vitrine: vueVitrine, kit: vueKit, acces: vueAcces, charte: vueCharte })[st.vue in { bord: 1, vitrine: 1, kit: 1, acces: 1, charte: 1 } ? st.vue : 'bord'](box);
      return;
    }
    vuePresentation(box);
  }

  // ---- présentation + activation
  function avantagesCartes(reg) {
    return el('div', { class: 'amb-grid' },
      [['%', 'Des commissions sur vos ventes', 'Chaque personne qui arrive par votre lien et s’abonne, commande à la boutique ou achète un livre vous rapporte une commission : ' + pct(reg.taux_abonnement) + ' du premier paiement d’un abonnement, ' + pct(reg.taux_boutique) + ' d’une commande, ' + pct(reg.taux_livre) + ' d’un livre numérique.'],
        ['★', 'Votre vitrine BE+', 'Les produits de la boutique (Casa × Cherwood, maillots, Atelier), les abonnements et la Bibliothèque, prêts à partager avec votre lien personnel.'],
        ['▶', 'Le kit pour porter le projet', 'Votre lien et votre QR code, les liens du site, de l’application et de notre histoire, des textes prêts à publier sur vos réseaux.'],
        ['◆', 'Des accès privilégiés', 'Des places et invitations pour les événements de votre ville et nationaux, selon nos partenariats et votre palier.']]
        .map(function (x) { return el('div', { class: 'amb-av' }, el('i', { 'aria-hidden': 'true' }, x[0]), el('b', {}, x[1]), el('span', {}, x[2])); }));
  }
  function vuePresentation(box) {
    var m = st.m || {}, reg = m.reglages || reglagesDefaut, f = m.fiche;
    add(box, el('div', { class: 'amb-hero' },
      el('h1', { class: 'amb-h' }, 'Portez ', el('em', {}, 'BE+'), el('br'), 'dans votre ville.'),
      el('p', { class: 'amb-lead' }, 'Devenez ambassadeur de la marque : faites connaître le média du sport local, ses produits et son application autour de vous, et profitez des contreparties de votre statut.')));
    var b = el('div', { class: 'amb-b' }); add(box, b);
    if (m.err) add(b, el('p', { class: 'amb-alerte' }, 'Le programme n’a pas pu se charger : ' + m.err));
    if (reg.message) add(b, el('p', { class: 'amb-info' }, reg.message));
    add(b, el('h2', { class: 'amb-h2' }, 'Ce que vous recevez'), avantagesCartes(reg));
    add(b, el('h2', { class: 'amb-h2' }, 'Comment ça marche'), el('ol', { class: 'amb-etapes' },
      el('li', {}, 'Vous activez votre statut ci-dessous : votre code, votre lien et votre QR code sont créés tout de suite.'),
      el('li', {}, 'Vous partagez BE+ et ses produits avec votre lien. La personne qui le suit et crée son compte vous est rattachée pendant ' + reg.duree_jours + ' jours.'),
      el('li', {}, 'Ses achats créent une commission « à valider ». L’équipe BE+ la valide, puis la verse dès ' + eur(reg.seuil_versement) + ' cumulés.'),
      el('li', {}, 'Plus vos ventes validées grandissent, plus votre palier monte : Ambassadeur confirmé dès ' + reg.palier_confirme + ' ventes, Ambassadeur Or dès ' + reg.palier_or + '.')));

    if (m.sql) { add(b, el('p', { class: 'amb-info' }, 'Le programme ambassadeur ouvre très bientôt. Revenez dans quelques jours.')); return; }
    if (!moi()) {
      add(b, el('h2', { class: 'amb-h2' }, 'Je deviens ambassadeur'), el('p', { class: 'amb-p' }, 'Connectez-vous ou créez votre compte BE+ gratuit pour activer votre statut.'),
        el('button', { type: 'button', class: 'amb-btn w', onclick: function () { st.fermer(); if (window.CasaSite && window.CasaSite.setState) window.CasaSite.setState({ loginOpen: true, linkSent: false, formError: '', loginMode: 'password', resetSent: false }); else location.hash = '#/account'; } }, 'Me connecter'));
      return;
    }
    if (f && f.statut === 'suspendu') { add(b, el('p', { class: 'amb-alerte' }, 'Votre statut d’ambassadeur est suspendu. Écrivez à l’équipe BE+ depuis la page Contact pour en parler.')); return; }
    if (!reg.ouvert && !f) { add(b, el('p', { class: 'amb-info' }, 'Les inscriptions sont fermées pour le moment. Revenez bientôt.')); return; }
    var x = st.f;
    var champ = function (lbl, k, opts) {
      opts = opts || {};
      var inp = opts.long ? el('textarea', { class: 'amb-f', id: 'amb-' + k, maxlength: opts.max || '1000', placeholder: opts.ph || '' }) : el('input', { class: 'amb-f', id: 'amb-' + k, maxlength: opts.max || '80', placeholder: opts.ph || '', autocomplete: opts.ac || null });
      inp.value = x[k] || ''; inp.addEventListener('input', function () { x[k] = inp.value; });
      return [el('label', { class: 'amb-l', for: 'amb-' + k }, lbl), inp];
    };
    var form = el('form', { onsubmit: function (e) { e.preventDefault(); activer(); } });
    add(form,
      champ('Nom affiché', 'nom', { ph: 'ex. Camille Durand', ac: 'name' }),
      champ('Votre ville', 'ville', { ph: 'ex. Cherbourg-en-Cotentin', max: '60', ac: 'address-level2' }),
      champ('Vos réseaux (facultatif)', 'reseaux', { ph: 'ex. Instagram @camille.sport', max: '300' }),
      champ('Pourquoi BE+ ? (facultatif)', 'motivation', { long: true, ph: 'Votre club, vos réseaux, ce que vous aimeriez porter…' }),
      el('label', { class: 'amb-c' }, el('input', { type: 'checkbox', checked: x.majeur, onchange: function (e) { x.majeur = e.target.checked; } }), el('span', {}, 'J’ai 18 ans ou plus.')),
      el('label', { class: 'amb-c' }, el('input', { type: 'checkbox', checked: x.charte, onchange: function (e) { x.charte = e.target.checked; } }),
        el('span', {}, 'J’accepte la charte de l’ambassadeur BE+ ', el('button', { type: 'button', class: 'amb-lnk', onclick: function () { st.voirCharte = !st.voirCharte; draw(); } }, st.voirCharte ? '(masquer)' : '(lire)'))),
      st.voirCharte ? charte(reg) : null,
      st.err ? el('p', { class: 'amb-alerte', role: 'alert' }, st.err) : null,
      el('button', { type: 'submit', class: 'amb-btn w', disabled: st.busy }, st.busy ? 'Enregistrement…' : (f && f.statut === 'modif' ? 'Enregistrer mes informations' : f ? 'Réactiver mon statut d’ambassadeur' : 'Activer mon statut d’ambassadeur')));
    add(b, el('h2', { class: 'amb-h2', id: 'amb-form' }, f && f.statut === 'modif' ? 'Mes informations' : f ? 'Reprendre mon rôle d’ambassadeur' : 'Je deviens ambassadeur'), form);
  }
  function activer() {
    var x = st.f;
    st.err = !x.nom.trim() ? 'Indiquez votre nom.' : !x.ville.trim() ? 'Indiquez votre ville.' : !x.majeur ? 'Le programme est réservé aux personnes de 18 ans ou plus.' : !x.charte ? 'Acceptez la charte pour continuer.' : '';
    if (st.err) { draw(); return; }
    st.busy = true; draw();
    db(function (c) { return c.rpc('amb_activer', { p_nom: x.nom.trim(), p_ville: x.ville.trim(), p_reseaux: x.reseaux.trim() || null, p_motivation: x.motivation.trim() || null, p_majeur: true }); })
      .then(function () { st.busy = false; st.vue = 'bord'; st.charge = false; draw(); charger(); toast('Bienvenue parmi les ambassadeurs BE+ !'); },
        function (e) { st.busy = false; st.err = estSql(e) && !/ambassadeur/i.test(msg(e)) ? 'Le programme ouvre très bientôt.' : msg(e); draw(); });
  }
  function charte(reg) {
    reg = reg || reglagesDefaut;
    return el('div', { class: 'amb-info' }, el('ol', { class: 'amb-charte' },
      el('li', {}, 'Je présente BE+ avec honnêteté : je ne promets rien que BE+ ne propose réellement (prix, contenus, accès).'),
      el('li', {}, 'Sur les réseaux, j’indique clairement que je suis ambassadeur BE+ et que mon lien peut me rapporter une commission (par exemple « #ambassadeur BE+ · lien partenaire »), comme la loi l’impose aux publications commerciales.'),
      el('li', {}, 'Je n’envoie pas de messages en masse non sollicités, je ne crée pas de faux comptes et je n’achète pas via mon propre lien.'),
      el('li', {}, 'Je respecte les marques, les clubs et les partenaires : je n’utilise leurs logos que dans les visuels fournis par BE+.'),
      el('li', {}, 'Les commissions naissent « à valider ». BE+ les valide après le délai de rétractation et les annule si la vente est remboursée. Le versement se fait dès ' + eur(reg.seuil_versement) + ' validés, selon les modalités écrites convenues avec l’équipe.'),
      el('li', {}, 'Les commissions sont des revenus : je les déclare. Au-delà d’une activité occasionnelle, un statut (par exemple micro-entrepreneur) peut être nécessaire pour être payé sur facture.'),
      el('li', {}, 'Les accès privilégiés dépendent des partenariats de BE+ et des places disponibles : une demande n’est pas une garantie.'),
      el('li', {}, 'BE+ peut suspendre un statut en cas de non-respect de la charte. Je peux faire une pause ou quitter le programme à tout moment ; les commissions validées restent dues.')));
  }

  // ---- tableau de bord
  function palierDe(f, tab) { return (f && f.palier_force) || (tab && tab.palier) || 'ambassadeur'; }
  function carte(f, tab) {
    var l = lien(f.code, '', 'qr');
    return el('div', { class: 'amb-carte' },
      el('div', {}, el('span', { class: 'amb-k' }, 'Ambassadeur BE+ · ' + f.ville),
        el('div', { class: 'amb-nom' }, f.nom, el('span', { class: 'amb-pal' }, PALIERS[palierDe(f, tab)])),
        el('div', { class: 'amb-code', 'aria-label': 'Votre code ambassadeur' }, f.code),
        el('div', { class: 'amb-row', style: 'margin-top:.8rem' },
          el('button', { type: 'button', class: 'amb-btn', onclick: function () { copier(lien(f.code), 'Votre lien est copié'); } }, 'Copier mon lien'),
          el('button', { type: 'button', class: 'amb-btn2', style: 'background:none;color:#fff;border-color:rgba(255,255,255,.5)', onclick: function () { partager('BE+', 'Le média du sport local, sur le site et dans l’appli :', lien(f.code)); } }, 'Partager'))),
      el('div', { class: 'amb-qr', html: qrSvg(l) }));
  }
  function vueBord(box) {
    var f = st.m.fiche, reg = st.m.reglages, t = st.tab || {};
    var b = el('div', { class: 'amb-b' }); add(box, b);
    if (reg.message) add(b, el('p', { class: 'amb-info' }, reg.message));
    add(b, carte(f, t));
    add(b, el('div', { class: 'amb-tuiles' },
      [['Filleuls', t.filleuls || 0, (t.filleuls_mois || 0) + ' ce mois-ci'], ['À valider', eur(t.a_valider)], ['Validées', eur(t.validee)], ['Versées', eur(t.versee)]]
        .map(function (x) { return el('div', { class: 'amb-tuile' }, el('span', {}, x[0]), el('b', {}, String(x[1])), x[2] ? el('small', { class: 'amb-m', style: 'display:block;margin:0' }, x[2]) : null); })));
    // palier
    var p = palierDe(f, t), v = Number(t.ventes) || 0;
    var cible = p === 'ambassadeur' ? reg.palier_confirme : p === 'confirme' ? reg.palier_or : 0;
    add(b, el('h2', { class: 'amb-h2' }, 'Mon palier : ' + PALIERS[p]));
    if (cible && !f.palier_force) add(b, el('div', { class: 'amb-jauge', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(cible), 'aria-valuenow': String(Math.min(v, cible)) }, el('i', { style: 'width:' + Math.min(100, Math.round(v / cible * 100)) + '%' })),
      el('p', { class: 'amb-m' }, v + ' vente' + (v > 1 ? 's' : '') + ' validée' + (v > 1 ? 's' : '') + ' sur ' + cible + ' pour devenir ' + (p === 'ambassadeur' ? PALIERS.confirme : PALIERS.or) + '.'));
    else add(b, el('p', { class: 'amb-m' }, 'Vous êtes au palier le plus haut. Merci de porter BE+ !'));
    var aVerser = Number(t.validee) || 0;
    if (aVerser >= Number(reg.seuil_versement)) add(b, el('p', { class: 'amb-info' }, 'Vous avez atteint le seuil de versement (' + eur(reg.seuil_versement) + '). L’équipe BE+ vous contacte pour le versement de ' + eur(aVerser) + '.'));
    // commissions
    add(b, el('h2', { class: 'amb-h2' }, 'Mes commissions'));
    if (!st.comms.length) add(b, el('p', { class: 'amb-m' }, 'Aucune vente pour le moment. Partagez votre lien ou un produit de votre vitrine pour commencer. Les noms des acheteurs ne sont jamais affichés.'));
    st.comms.forEach(function (c) {
      add(b, el('div', { class: 'amb-li' },
        el('div', {}, el('strong', {}, libelle(c)), el('small', {}, dateFr(c.cree_le) + (c.montant_vente ? ' · vente ' + eur(c.montant_vente) + (c.taux ? ' × ' + pct(c.taux) : '') : '') + (c.note ? ' · ' + c.note : ''))),
        el('div', { style: 'text-align:right' }, el('strong', {}, eur(c.commission)), el('br'), el('span', { class: 'amb-tag ' + (c.statut === 'versee' || c.statut === 'validee' ? 'ok' : c.statut === 'annulee' ? 'ko' : 'or') }, ST_C[c.statut] || c.statut))));
    });
    add(b, el('h2', { class: 'amb-h2' }, 'Aller plus loin'), el('div', { class: 'amb-row' },
      el('button', { type: 'button', class: 'amb-btn2', onclick: function () { st.vue = 'vitrine'; draw(); } }, 'Ma vitrine produits'),
      el('button', { type: 'button', class: 'amb-btn2', onclick: function () { st.vue = 'kit'; draw(); } }, 'Kit promo'),
      el('button', { type: 'button', class: 'amb-btn2', onclick: function () { st.vue = 'acces'; draw(); } }, 'Accès privilégiés')));
  }
  function libelle(c) {
    var t = c.libelle || ORIG[c.origine] || 'Vente';
    var m = /^Abonnement (.+)$/.exec(t);
    if (m && Array.isArray(window.CASA_ABONNEMENTS)) { var o = window.CASA_ABONNEMENTS.filter(function (a) { return a.id === m[1]; })[0]; if (o && o.name) t = 'Abonnement ' + o.name; }
    return t;
  }

  // ---- vitrine produits
  function produits() {
    return (Array.isArray(window.CASA_PRODUITS) ? window.CASA_PRODUITS : []).filter(function (p) { return p && p.id && p.name && p.status !== 'retire' && !p.masque && !p.hidden; });
  }
  function vueVitrine(box) {
    var f = st.m.fiche, reg = st.m.reglages;
    var b = el('div', { class: 'amb-b' }); add(box, b);
    add(b, el('h1', { class: 'amb-h', style: 'font-size:clamp(1.5rem,5vw,2rem)' }, 'Ma vitrine'),
      el('p', { class: 'amb-p' }, 'Partagez un produit, un abonnement ou un livre : le lien porte votre code. ' + pct(reg.taux_boutique) + ' sur les commandes de la boutique, ' + pct(reg.taux_abonnement) + ' sur le premier paiement d’un abonnement, ' + pct(reg.taux_livre) + ' sur les livres numériques.'));
    add(b, el('h2', { class: 'amb-h2' }, 'Les abonnements BE+'), el('div', { class: 'amb-row' },
      el('button', { type: 'button', class: 'amb-btn', onclick: function () { copier(lien(f.code, 'offers', 'abonnement'), 'Lien des abonnements copié'); } }, 'Copier le lien des abonnements'),
      el('button', { type: 'button', class: 'amb-btn2', onclick: function () { partager('Abonnements BE+', 'Le sport local en illimité avec BE+ :', lien(f.code, 'offers', 'abonnement')); } }, 'Partager'),
      el('button', { type: 'button', class: 'amb-btn2', onclick: function () { copier(lien(f.code, 'bibliotheque'), 'Lien de la Bibliothèque copié'); } }, 'Lien de la Bibliothèque')));
    var ps = produits();
    var lignes = {};
    ps.forEach(function (p) { var k = p.line === 'atelier' ? 'Créations de l’Atelier' : p.line === 'cherwood' || /cherwood/i.test(p.line || '') ? 'Casa × Cherwood' : 'La boutique BE+'; (lignes[k] = lignes[k] || []).push(p); });
    add(b, el('h2', { class: 'amb-h2' }, 'La boutique'));
    if (!ps.length) add(b, el('p', { class: 'amb-m' }, 'La boutique n’a pas encore de produit en ligne.'));
    Object.keys(lignes).forEach(function (k) {
      add(b, el('p', { class: 'amb-k', style: 'color:#8a6d1f;margin:.9rem 0 .4rem' }, k));
      add(b, el('div', { class: 'amb-prods' }, lignes[k].map(function (p) {
        var url = lien(f.code, 'product/' + encodeURIComponent(p.id), 'produit');
        var img = p.img || (Array.isArray(p.imgs) && p.imgs[0]) || '';
        return el('div', { class: 'amb-prod' },
          el('div', { class: 'amb-prod-img' }, img ? el('img', { src: img, alt: '', loading: 'lazy' }) : el('span', { class: 'amb-k', style: 'color:#10283a' }, 'BE+')),
          el('div', { class: 'amb-prod-t' }, p.name), el('div', { class: 'amb-prod-p' }, p.price ? eur(p.price) + ' · votre part ' + eur(p.price * reg.taux_boutique / 100) : ''),
          el('div', { class: 'amb-prod-a' },
            el('button', { type: 'button', onclick: function () { copier(url, 'Lien de « ' + p.name + ' » copié'); }, 'aria-label': 'Copier le lien de ' + p.name }, 'Copier'),
            el('button', { type: 'button', onclick: function () { partager(p.name, p.name + (p.short ? ' : ' + p.short : '') + ' sur BE+', url); }, 'aria-label': 'Partager ' + p.name }, 'Partager')));
      })));
    });
    add(b, el('p', { class: 'amb-m', style: 'margin-top:1rem' }, 'Votre part est indicative : elle est calculée sur le montant réellement payé et validée par l’équipe BE+.'));
  }

  // ---- kit promo
  function vueKit(box) {
    var f = st.m.fiche;
    var b = el('div', { class: 'amb-b' }); add(box, b);
    add(b, el('h1', { class: 'amb-h', style: 'font-size:clamp(1.5rem,5vw,2rem)' }, 'Kit promo'),
      el('p', { class: 'amb-p' }, 'Tout ce qu’il faut pour faire connaître BE+ : le site, l’application et notre histoire, avec votre lien.'));
    var liens = [['Le site BE+', lien(f.code)], ['L’application (à installer, sans store)', lien(f.code, 'app')], ['Notre histoire (À propos)', lien(f.code, 'about')], ['Le Terrain : scores et classements', lien(f.code, 'live')], ['Les abonnements', lien(f.code, 'offers', 'abonnement')]];
    add(b, el('h2', { class: 'amb-h2' }, 'Mes liens'));
    liens.forEach(function (x) {
      add(b, el('div', { class: 'amb-li' }, el('div', { style: 'min-width:0' }, el('strong', {}, x[0]), el('small', { style: 'word-break:break-all' }, x[1])),
        el('button', { type: 'button', class: 'amb-btn2', onclick: function () { copier(x[1], 'Lien copié'); } }, 'Copier')));
    });
    add(b, el('h2', { class: 'amb-h2' }, 'Textes prêts à publier'), el('p', { class: 'amb-m' }, 'Gardez la mention « lien partenaire » : elle est obligatoire quand un lien peut vous rapporter une commission.'));
    var textes = [
      ['Story ou post', 'Le sport local du Nord Cotentin a enfin son média : scores, classements, vidéos et histoires des clubs, sur le site et dans l’appli BE+. Je suis ambassadeur, venez voir 👇\n' + lien(f.code) + '\n#ambassadeur BE+ · lien partenaire'],
      ['Message à un ami', 'Salut ! Tu connais BE+ ? C’est le média du sport local : tous les résultats du week-end, les vidéos et l’appli à installer en 10 secondes. Mon lien (je suis ambassadeur) : ' + lien(f.code)],
      ['Pour un club ou un parent', 'BE+ suit les clubs du territoire : résultats, classements, vestiaire du club pour les plannings et le covoiturage. C’est gratuit pour commencer : ' + lien(f.code, 'app') + ' (lien ambassadeur BE+)']
    ];
    textes.forEach(function (x) {
      add(b, el('p', { class: 'amb-k', style: 'color:#8a6d1f;margin:.8rem 0 .2rem' }, x[0]), el('div', { class: 'amb-txt' }, x[1]),
        el('div', { class: 'amb-row' }, el('button', { type: 'button', class: 'amb-btn2', onclick: function () { copier(x[1], 'Texte copié'); } }, 'Copier le texte'),
          el('button', { type: 'button', class: 'amb-btn2', onclick: function () { partager('BE+', x[1], ''); } }, 'Partager')));
    });
    add(b, el('h2', { class: 'amb-h2' }, 'Mon QR code'), el('p', { class: 'amb-m' }, 'À imprimer sur une affiche, un flyer ou à montrer au bord du terrain : il ouvre BE+ avec votre code.'));
    var svg = qrSvg(lien(f.code, '', 'qr'));
    add(b, el('div', { class: 'amb-row', style: 'align-items:flex-end' }, el('div', { class: 'amb-qr', style: 'width:160px;height:160px;border:1px solid #d3dedc', html: svg }),
      el('div', {}, el('div', { class: 'amb-code', style: 'margin:0 0 .5rem' }, f.code), el('br'),
        el('button', { type: 'button', class: 'amb-btn', onclick: function () { telechargerQr(f); } }, 'Télécharger (PNG)'))));
  }
  function telechargerQr(f) {
    var svg = qrSvg(lien(f.code, '', 'qr')); if (!svg) { toast('QR code indisponible'); return; }
    var img = new Image(), W = 1000;
    img.onload = function () {
      var c = document.createElement('canvas'); c.width = W; c.height = 1250; var g = c.getContext('2d');
      g.fillStyle = '#10283a'; g.fillRect(0, 0, W, 1250);
      g.fillStyle = '#fff'; g.fillRect(100, 150, 800, 800); g.drawImage(img, 120, 170, 760, 760);
      g.fillStyle = '#f2b33d'; g.font = '800 64px "League Spartan", sans-serif'; g.textAlign = 'center'; g.fillText('BE+', W / 2, 105);
      g.fillStyle = '#fff'; g.font = '800 44px "League Spartan", sans-serif'; g.fillText('AMBASSADEUR · ' + String(f.nom).toUpperCase().slice(0, 28), W / 2, 1040);
      g.fillStyle = '#f2b33d'; g.font = '800 52px "League Spartan", sans-serif'; g.fillText(f.code, W / 2, 1130);
      g.fillStyle = '#c6d2da'; g.font = '400 30px Inter, sans-serif'; g.fillText('Le média du sport local', W / 2, 1195);
      c.toBlob(function (bl) { var a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = 'qr-ambassadeur-be-' + f.code.toLowerCase() + '.png'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800); }, 'image/png');
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  // ---- accès privilégiés
  function vueAcces(box) {
    var f = st.m.fiche, p = palierDe(f, st.tab);
    var b = el('div', { class: 'amb-b' }); add(box, b);
    add(b, el('h1', { class: 'amb-h', style: 'font-size:clamp(1.5rem,5vw,2rem)' }, 'Accès privilégiés'),
      el('p', { class: 'amb-p' }, 'Les événements, invitations et rencontres proposés aux ambassadeurs avec nos partenariats, dans votre ville (' + f.ville + ') et au national.'));
    var miens = st.avs.filter(function (a) { return a.portee === 'national' || !a.ville || norm(a.ville) === norm(f.ville); });
    var groupes = [['Dans ma ville', miens.filter(function (a) { return a.portee === 'ville'; })], ['Au national', miens.filter(function (a) { return a.portee === 'national'; })]];
    if (!miens.length) add(b, el('p', { class: 'amb-info' }, 'Aucun accès n’est proposé pour le moment. Les prochains événements de vos clubs et de nos partenaires apparaîtront ici, avec une notification.'));
    groupes.forEach(function (g) {
      if (!g[1].length) return;
      add(b, el('h2', { class: 'amb-h2' }, g[0]));
      g[1].forEach(function (a) {
        var d = st.dem.filter(function (x) { return x.avantage_id === a.id; })[0];
        var bloque = RANG[p] < RANG[a.palier_min], pris = st.places[a.id] || 0, complet = a.places != null && pris >= a.places && !(d && d.statut === 'accordee');
        add(b, el('div', { class: 'amb-evt' + (bloque ? ' lock' : '') },
          el('div', { class: 'amb-row', style: 'justify-content:space-between' }, el('span', { class: 'amb-tag' }, TYPES[a.type] || 'Événement'),
            a.palier_min !== 'ambassadeur' ? el('span', { class: 'amb-tag or' }, 'Dès ' + PALIERS[a.palier_min]) : null),
          el('h3', {}, a.titre),
          el('p', { class: 'amb-m', style: 'margin:0 0 .4rem' }, [a.date_evt ? dateFr(a.date_evt, true) : null, a.lieu, a.ville && a.portee === 'ville' ? a.ville : null, a.partenaire ? 'avec ' + a.partenaire : null].filter(Boolean).join(' · ')),
          a.description ? el('p', { class: 'amb-p' }, a.description) : null,
          a.places != null ? el('p', { class: 'amb-m' }, Math.max(0, a.places - pris) + ' place' + (a.places - pris > 1 ? 's' : '') + ' restante' + (a.places - pris > 1 ? 's' : '') + ' sur ' + a.places) : null,
          el('div', { class: 'amb-row' },
            bloque ? el('span', { class: 'amb-m' }, 'Réservé au palier ' + PALIERS[a.palier_min] + '.')
              : d && d.statut !== 'annulee' ? [el('span', { class: 'amb-tag ' + (d.statut === 'accordee' ? 'ok' : d.statut === 'refusee' ? 'ko' : 'or') }, ST_D[d.statut]),
                d.statut === 'demandee' ? el('button', { type: 'button', class: 'amb-lnk', onclick: function () { action(function (c) { return c.rpc('amb_annuler_demande', { p_avantage: a.id }); }, 'Demande annulée'); } }, 'Annuler ma demande') : null]
              : complet ? el('span', { class: 'amb-tag ko' }, 'Complet')
              : el('button', { type: 'button', class: 'amb-btn', onclick: function () { action(function (c) { return c.rpc('amb_demander', { p_avantage: a.id, p_message: null }); }, 'Demande envoyée à l’équipe BE+'); } }, 'Demander ma place'),
            a.lien ? el('a', { class: 'amb-btn2', href: a.lien, target: '_blank', rel: 'noopener' }, 'En savoir plus') : null)));
      });
    });
  }
  function action(fn, ok) {
    db(fn).then(function () { toast(ok); charger(); setTimeout(rafraichir, 600); }, function (e) { toast(msg(e)); });
  }

  // ---- charte, pause, départ
  function vueCharte(box) {
    var f = st.m.fiche;
    var b = el('div', { class: 'amb-b' }); add(box, b);
    add(b, el('h1', { class: 'amb-h', style: 'font-size:clamp(1.5rem,5vw,2rem)' }, 'La charte'),
      el('p', { class: 'amb-m' }, 'Acceptée le ' + dateFr(f.charte_le) + '.'), charte(st.m.reglages));
    add(b, el('h2', { class: 'amb-h2' }, 'Mes informations'),
      el('p', { class: 'amb-p' }, f.nom + ' · ' + f.ville + (f.reseaux ? ' · ' + f.reseaux : '')),
      el('button', { type: 'button', class: 'amb-btn2', onclick: function () { st.m.fiche = Object.assign({}, f, { statut: 'modif' }); st.f.charte = true; st.f.majeur = true; draw(); } }, 'Modifier mes informations'));
    add(b, el('h2', { class: 'amb-h2' }, 'Faire une pause ou quitter'),
      el('p', { class: 'amb-m' }, 'En pause, votre lien ne rattache plus de nouvelles personnes, mais vos commissions en cours sont gardées. Vous pouvez reprendre quand vous voulez.'),
      el('div', { class: 'amb-row' },
        el('button', { type: 'button', class: 'amb-btn2', onclick: function () { if (confirm('Mettre votre statut d’ambassadeur en pause ?')) action(function (c) { return c.rpc('amb_statut', { p_statut: 'pause' }); }, 'Statut en pause'); } }, 'Faire une pause'),
        el('button', { type: 'button', class: 'amb-lnk', onclick: function () { if (confirm('Quitter le programme ambassadeur ? Vos commissions validées restent dues.')) action(function (c) { return c.rpc('amb_statut', { p_statut: 'retire' }); }, 'Vous avez quitté le programme'); } }, 'Quitter le programme')));
  }

  // ---------------------------------------------------------------- Mon espace : libellé de la tuile
  function etatTuile() {
    var f = moiCache && moiCache.fiche;
    if (!f) return 'Devenir ambassadeur';
    return f.statut === 'actif' ? 'Ambassadeur · ' + f.code : f.statut === 'pause' ? 'Ambassadeur (pause)' : 'Devenir ambassadeur';
  }

  // ---------------------------------------------------------------- administration (onglet « Ambassadeurs BE+ » de js/admin.js)
  var ad = { vue: 'liste', charge: false, err: '', liste: [], comms: [], avs: [], dem: [], reg: null, fC: 'a_valider', q: '', nv: null, man: null, regEdit: null };
  function adCharger(ctx) {
    ad.charge = true; ad.err = '';
    Promise.all([
      ctx.db(function (c) { return c.rpc('amb_admin_liste'); }),
      ctx.db(function (c) { return c.from('ambassadeur_commissions').select('id,ambassadeur_id,origine,reference,libelle,montant_vente,taux,commission,statut,note,cree_le,valide_le,verse_le').order('cree_le', { ascending: false }).limit(2000); }),
      ctx.db(function (c) { return c.from('ambassadeur_avantages').select('*').order('cree_le', { ascending: false }); }),
      ctx.db(function (c) { return c.from('ambassadeur_demandes').select('*').order('cree_le', { ascending: false }).limit(1000); }),
      ctx.db(function (c) { return c.from('ambassadeur_reglages').select('*').eq('id', 1).maybeSingle(); })
    ]).then(function (r) { ad.liste = r[0] || []; ad.comms = r[1] || []; ad.avs = r[2] || []; ad.dem = r[3] || []; ad.reg = Object.assign({}, reglagesDefaut, r[4] || {}); ctx.render(); },
      function (e) { ad.err = estSql(e) ? 'sql' : msg(e); ctx.render(); });
  }
  function adEnAttente() { return ad.comms.filter(function (c) { return c.statut === 'a_valider'; }).length + ad.dem.filter(function (d) { return d.statut === 'demandee'; }).length; }
  function adVue(ctx) {
    styles();
    var E = ctx.E, out = [E('h1', { class: 'cba-h' }, 'Ambassadeurs BE+')];
    if (!ad.charge) { adCharger(ctx); return out.concat(E('p', {}, 'Chargement…')); }
    var rel = function () { ad.charge = false; ctx.render(); };
    if (ad.err === 'sql') return out.concat(E('div', { class: 'cba-card' }, E('strong', {}, 'Une étape à faire une seule fois (2 minutes)'),
      E('ol', { style: 'line-height:1.8;margin:.5rem 0 .8rem;padding-left:1.2rem' },
        E('li', {}, 'Ouvrez supabase.com, connectez-vous et ouvrez le projet Casa Besports.'),
        E('li', {}, 'Dans le menu de gauche, cliquez « SQL Editor », puis « New query ».'),
        E('li', {}, 'Sur GitHub, ouvrez le fichier supabase/ambassadeurs.sql, cliquez l’icône « Copy raw file », puis collez tout dans Supabase.'),
        E('li', {}, 'Cliquez « Run ». Le message « Success. No rows returned » s’affiche : c’est bon.'),
        E('li', {}, 'Revenez ici et cliquez « Actualiser ».')),
      E('button', { type: 'button', class: 'cba-btn pri', onclick: rel }, 'Actualiser')));
    if (ad.err) return out.concat(E('div', { class: 'cba-note' }, 'Le programme n’a pas pu se charger : ' + ad.err), E('button', { type: 'button', class: 'cba-btn', onclick: rel }, 'Réessayer'));
    var sv = function (p, ok) { return ctx.db(p).then(function () { ctx.toast(ok || 'Enregistré'); rel(); }, function (e) { ctx.toast(msg(e), true); }); };
    var actifs = ad.liste.filter(function (a) { return a.statut === 'actif'; }).length;
    var sum = function (s) { return ad.comms.filter(function (c) { return c.statut === s; }).reduce(function (t, c) { return t + Number(c.commission || 0); }, 0); };
    out.push(E('p', { class: 'cba-sub' }, 'Les membres activent eux-mêmes leur statut depuis Mon espace › Ambassadeur BE+. Les ventes de leurs filleuls créent une commission « à valider » : rien n’est dû tant que vous ne l’avez pas validée. Les noms des acheteurs ne sont jamais montrés aux ambassadeurs.'));
    out.push(E('div', { class: 'amb-ad-tuiles' }, [['Ambassadeurs actifs', actifs], ['À valider', eur(sum('a_valider'))], ['Validées (à verser)', eur(sum('validee'))], ['Versées', eur(sum('versee'))], ['Demandes d’accès', ad.dem.filter(function (d) { return d.statut === 'demandee'; }).length]]
      .map(function (x) { return E('div', {}, E('span', {}, x[0]), E('b', {}, String(x[1]))); })));
    var nCv = ad.comms.filter(function (c) { return c.statut === 'a_valider'; }).length, nDm = ad.dem.filter(function (d) { return d.statut === 'demandee'; }).length;
    out.push(E('div', { class: 'amb-ad-nav', role: 'tablist' }, [['liste', 'Ambassadeurs (' + ad.liste.length + ')'], ['comms', 'Commissions' + (nCv ? ' (' + nCv + ')' : '')], ['avs', 'Avantages'], ['dem', 'Demandes' + (nDm ? ' (' + nDm + ')' : '')], ['reg', 'Réglages']]
      .map(function (o) { return E('button', { type: 'button', class: 'cba-btn sm' + (ad.vue === o[0] ? ' pri' : ''), 'aria-selected': ad.vue === o[0] ? 'true' : 'false', onclick: function () { ad.vue = o[0]; ctx.render(); } }, o[1]); })));
    var nomDe = function (id) { var a = ad.liste.filter(function (x) { return x.user_id === id; })[0]; return a ? a.nom + ' (' + a.code + ')' : '—'; };
    if (ad.vue === 'liste') {
      var q = norm(ad.q);
      out.push(E('input', { class: 'cba-in', type: 'search', placeholder: 'Chercher un nom, une ville, un code…', value: ad.q, oninput: function (e) { ad.q = e.target.value; clearTimeout(ad._t); ad._t = setTimeout(ctx.render, 250); }, 'aria-label': 'Chercher un ambassadeur' }));
      var l = ad.liste.filter(function (a) { return !q || norm(a.nom + ' ' + a.ville + ' ' + a.code + ' ' + (a.email || '')).indexOf(q) >= 0; });
      if (!l.length) out.push(E('p', { class: 'cba-sub' }, ad.liste.length ? 'Aucun résultat.' : 'Aucun ambassadeur pour l’instant. Le bouton est dans Mon espace de chaque membre et en bas du site (« Devenir ambassadeur »).'));
      l.forEach(function (a) {
        var note = E('textarea', { class: 'cba-in', rows: '2', placeholder: 'Note privée (jamais montrée à l’ambassadeur)', 'aria-label': 'Note privée' }); note.value = a.note_admin || '';
        out.push(E('div', { class: 'cba-card' },
          E('div', { class: 'cba-row', style: 'justify-content:space-between;align-items:flex-start' },
            E('div', {}, E('strong', { style: 'font-size:1.05rem' }, a.nom), ' · ' + a.ville + ' ', E('span', { class: 'cba-tag' }, ST_A[a.statut] || a.statut), ' ', E('span', { class: 'cba-tag' }, PALIERS[a.palier] || a.palier),
              E('div', { style: 'font-size:13px;color:var(--muted)' }, 'Code ' + a.code + ' · ' + (a.email || 'sans e-mail') + ' · depuis le ' + dateFr(a.cree_le)),
              a.reseaux ? E('div', { style: 'font-size:13px' }, 'Réseaux : ' + a.reseaux) : null,
              a.motivation ? E('div', { style: 'font-size:13px;white-space:pre-wrap' }, '« ' + a.motivation + ' »') : null,
              E('div', { style: 'font-size:13px;margin-top:.3rem' }, a.filleuls + ' filleul' + (a.filleuls > 1 ? 's' : '') + ' · ' + a.ventes + ' vente' + (a.ventes > 1 ? 's' : '') + ' validée' + (a.ventes > 1 ? 's' : '') + ' · à valider ' + eur(a.a_valider) + ' · à verser ' + eur(a.validee) + ' · versé ' + eur(a.versee))),
            E('div', { class: 'cba-row' },
              a.statut === 'suspendu' ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { sv(function (c) { return c.from('ambassadeurs').update({ statut: 'actif', maj_le: new Date().toISOString() }).eq('user_id', a.user_id); }, 'Statut réactivé'); } }, 'Réactiver')
                : E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { if (confirm('Suspendre ' + a.nom + ' ? Son lien ne rattache plus personne et il ne pourra pas se réactiver seul.')) sv(function (c) { return c.from('ambassadeurs').update({ statut: 'suspendu', maj_le: new Date().toISOString() }).eq('user_id', a.user_id); }, 'Ambassadeur suspendu'); } }, 'Suspendre'),
              E('select', { class: 'cba-in', style: 'width:auto', 'aria-label': 'Palier', onchange: function (e) { var v = e.target.value || null; sv(function (c) { return c.from('ambassadeurs').update({ palier_force: v }).eq('user_id', a.user_id); }, 'Palier enregistré'); } },
                [['', 'Palier calculé'], ['ambassadeur', 'Ambassadeur'], ['confirme', 'Confirmé'], ['or', 'Or']].map(function (o) { return E('option', { value: o[0], selected: (a.palier_force || '') === o[0] ? 'selected' : null }, o[1]); })))),
          E('div', { class: 'cba-row', style: 'margin-top:.5rem;align-items:flex-end' }, E('div', { style: 'flex:1 1 260px' }, note),
            E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { sv(function (c) { return c.from('ambassadeurs').update({ note_admin: note.value.trim() || null }).eq('user_id', a.user_id); }, 'Note enregistrée'); } }, 'Enregistrer la note'),
            Number(a.validee) > 0 ? E('button', { type: 'button', class: 'cba-btn sm pri', onclick: function () {
              if (!confirm('Marquer ' + eur(a.validee) + ' comme versés à ' + a.nom + ' ? (après le virement fait de votre côté)')) return;
              sv(function (c) { return c.from('ambassadeur_commissions').update({ statut: 'versee', verse_le: new Date().toISOString() }).eq('ambassadeur_id', a.user_id).eq('statut', 'validee'); }, 'Commissions marquées versées');
            } }, 'Marquer ' + eur(a.validee) + ' versés') : null)));
      });
    }
    if (ad.vue === 'comms') {
      out.push(E('div', { class: 'cba-row' }, [['a_valider', 'À valider'], ['validee', 'Validées'], ['versee', 'Versées'], ['annulee', 'Annulées'], ['', 'Toutes']].map(function (o) {
        return E('button', { type: 'button', class: 'cba-btn sm' + (ad.fC === o[0] ? ' pri' : ''), onclick: function () { ad.fC = o[0]; ctx.render(); } }, o[1]);
      }), E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { ad.man = ad.man ? null : { amb: '', libelle: '', montant: '', note: '', origine: 'partenaire' }; ctx.render(); } }, ad.man ? 'Fermer l’ajout' : '+ Commission manuelle')));
      if (ad.man) {
        var m = ad.man;
        out.push(E('div', { class: 'cba-card' }, E('strong', {}, 'Ajouter une commission (vente chez un partenaire, événement, geste commercial…)'),
          E('div', { class: 'amb-ad-g', style: 'margin-top:.5rem' },
            E('label', {}, 'Ambassadeur', E('select', { class: 'cba-in', onchange: function (e) { m.amb = e.target.value; } }, [E('option', { value: '' }, 'Choisir…')].concat(ad.liste.map(function (a) { return E('option', { value: a.user_id, selected: m.amb === a.user_id ? 'selected' : null }, a.nom + ' · ' + a.code); })))),
            E('label', {}, 'Origine', E('select', { class: 'cba-in', onchange: function (e) { m.origine = e.target.value; } }, ['partenaire', 'evenement', 'boutique', 'abonnement', 'manuel'].map(function (k) { return E('option', { value: k, selected: m.origine === k ? 'selected' : null }, ORIG[k]); }))),
            E('label', {}, 'Libellé vu par l’ambassadeur', E('input', { class: 'cba-in', value: m.libelle, maxlength: '120', placeholder: 'ex. Vente chez Le Narval', oninput: function (e) { m.libelle = e.target.value; } })),
            E('label', {}, 'Commission (€)', E('input', { class: 'cba-in', type: 'number', min: '0', step: '0.01', value: m.montant, oninput: function (e) { m.montant = e.target.value; } })),
            E('label', {}, 'Note (facultatif)', E('input', { class: 'cba-in', value: m.note, maxlength: '200', oninput: function (e) { m.note = e.target.value; } }))),
          E('button', { type: 'button', class: 'cba-btn pri', style: 'margin-top:.5rem', onclick: function () {
            if (!m.amb || !m.libelle.trim() || !(Number(m.montant) > 0)) { ctx.toast('Choisissez l’ambassadeur, un libellé et un montant.', true); return; }
            sv(function (c) { return c.from('ambassadeur_commissions').insert({ ambassadeur_id: m.amb, origine: m.origine, libelle: m.libelle.trim(), commission: Number(m.montant), note: m.note.trim() || null, statut: 'validee', reference: 'manuel:' + Date.now() }); }, 'Commission ajoutée (validée)').then(function () { ad.man = null; });
          } }, 'Ajouter (validée)')));
      }
      var lc = ad.comms.filter(function (c) { return !ad.fC || c.statut === ad.fC; });
      if (!lc.length) out.push(E('p', { class: 'cba-sub' }, 'Rien ici pour l’instant.'));
      lc.forEach(function (c) {
        var mt = E('input', { class: 'cba-in', type: 'number', min: '0', step: '0.01', style: 'width:110px', 'aria-label': 'Montant de la commission' }); mt.value = c.commission;
        out.push(E('div', { class: 'cba-card' }, E('div', { class: 'cba-row', style: 'justify-content:space-between' },
          E('div', {}, E('strong', {}, nomDe(c.ambassadeur_id)), ' · ' + libelle(c) + ' ', E('span', { class: 'cba-tag' }, ST_C[c.statut]),
            E('div', { style: 'font-size:13px;color:var(--muted)' }, dateFr(c.cree_le, true) + (c.montant_vente ? ' · vente ' + eur(c.montant_vente) + ' × ' + pct(c.taux) : '') + (c.reference ? ' · ' + c.reference : '') + (c.note ? ' · ' + c.note : ''))),
          E('div', { class: 'cba-row' }, mt, E('span', {}, '€'),
            c.statut === 'a_valider' || c.statut === 'annulee' ? E('button', { type: 'button', class: 'cba-btn sm pri', onclick: function () { sv(function (x) { return x.from('ambassadeur_commissions').update({ statut: 'validee', commission: Number(mt.value) || 0, valide_le: new Date().toISOString() }).eq('id', c.id); }, 'Commission validée'); } }, '✓ Valider') : null,
            c.statut === 'validee' ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { sv(function (x) { return x.from('ambassadeur_commissions').update({ statut: 'versee', verse_le: new Date().toISOString() }).eq('id', c.id); }, 'Marquée versée'); } }, 'Marquer versée') : null,
            c.statut === 'a_valider' || c.statut === 'validee' ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { sv(function (x) { return x.from('ambassadeur_commissions').update({ commission: Number(mt.value) || 0 }).eq('id', c.id); }, 'Montant corrigé'); } }, 'Corriger le montant') : null,
            c.statut !== 'annulee' && c.statut !== 'versee' ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { var n = prompt('Raison de l’annulation (visible par l’ambassadeur) :', 'Vente remboursée'); if (n == null) return; sv(function (x) { return x.from('ambassadeur_commissions').update({ statut: 'annulee', note: n.trim() || null }).eq('id', c.id); }, 'Commission annulée'); } }, 'Annuler') : null))));
      });
    }
    if (ad.vue === 'avs') {
      var nv = ad.nv = ad.nv || { titre: '', description: '', portee: 'ville', ville: 'Cherbourg-en-Cotentin', partenaire: '', type: 'evenement', date: '', lieu: '', lien: '', places: '', palier_min: 'ambassadeur' };
      var ch = function (lbl, k, t) { return E('label', {}, lbl, E('input', { class: 'cba-in', type: t || 'text', value: nv[k], oninput: function (e) { nv[k] = e.target.value; } })); };
      var se = function (lbl, k, o) { return E('label', {}, lbl, E('select', { class: 'cba-in', onchange: function (e) { nv[k] = e.target.value; ctx.render(); } }, Object.keys(o).map(function (x) { return E('option', { value: x, selected: nv[k] === x ? 'selected' : null }, o[x]); }))); };
      var desc = E('textarea', { class: 'cba-in', rows: '3', maxlength: '1500', oninput: function (e) { nv.description = e.target.value; } }); desc.value = nv.description;
      out.push(E('div', { class: 'cba-card' }, E('strong', {}, 'Proposer un accès privilégié aux ambassadeurs'),
        E('p', { class: 'cba-sub' }, 'Uniquement ce qui est réellement prévu avec un partenaire ou un club : les ambassadeurs concernés le voient dans « Accès privilégiés » et peuvent demander une place.'),
        E('div', { class: 'amb-ad-g' }, ch('Titre', 'titre'), se('Type', 'type', TYPES), se('Portée', 'portee', { ville: 'Une ville', national: 'National' }),
          nv.portee === 'ville' ? ch('Ville (comme les ambassadeurs l’écrivent)', 'ville') : null, ch('Partenaire', 'partenaire'), ch('Date et heure', 'date', 'datetime-local'), ch('Lieu', 'lieu'),
          ch('Lien (https://…)', 'lien', 'url'), ch('Nombre de places (vide = sans limite)', 'places', 'number'), se('Réservé dès le palier', 'palier_min', PALIERS)),
        E('label', { style: 'display:block;margin-top:.4rem;font-size:13px;font-weight:600' }, 'Description', desc),
        E('button', { type: 'button', class: 'cba-btn pri', style: 'margin-top:.5rem', onclick: function () {
          if (nv.titre.trim().length < 2) { ctx.toast('Donnez un titre.', true); return; }
          if (nv.lien && !/^https:\/\//.test(nv.lien)) { ctx.toast('Le lien doit commencer par https://', true); return; }
          var row = { titre: nv.titre.trim(), description: nv.description.trim() || null, portee: nv.portee, ville: nv.portee === 'ville' ? (nv.ville.trim() || null) : null, partenaire: nv.partenaire.trim() || null, type: nv.type,
            date_evt: nv.date ? new Date(nv.date).toISOString() : null, lieu: nv.lieu.trim() || null, lien: nv.lien.trim() || null, places: nv.places === '' ? null : Math.max(0, parseInt(nv.places, 10) || 0), palier_min: nv.palier_min };
          sv(function (c) { return c.from('ambassadeur_avantages').insert(row); }, 'Accès publié pour les ambassadeurs').then(function () { ad.nv = null; });
        } }, 'Publier')));
      if (!ad.avs.length) out.push(E('p', { class: 'cba-sub' }, 'Aucun accès proposé pour l’instant.'));
      ad.avs.forEach(function (a) {
        var nd = ad.dem.filter(function (d) { return d.avantage_id === a.id; }), acc = nd.filter(function (d) { return d.statut === 'accordee'; }).length;
        out.push(E('div', { class: 'cba-card' }, E('div', { class: 'cba-row', style: 'justify-content:space-between' },
          E('div', {}, E('strong', {}, a.titre), ' ', E('span', { class: 'cba-tag' }, a.actif ? 'Visible' : 'Masqué'), ' ', E('span', { class: 'cba-tag' }, a.portee === 'national' ? 'National' : (a.ville || 'Ville')),
            E('div', { style: 'font-size:13px;color:var(--muted)' }, [TYPES[a.type], a.date_evt ? dateFr(a.date_evt, true) : null, a.partenaire, 'dès ' + PALIERS[a.palier_min], nd.length + ' demande' + (nd.length > 1 ? 's' : '') + ', ' + acc + (a.places != null ? '/' + a.places : '') + ' accordée' + (acc > 1 ? 's' : '')].filter(Boolean).join(' · '))),
          E('div', { class: 'cba-row' },
            E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { sv(function (c) { return c.from('ambassadeur_avantages').update({ actif: !a.actif }).eq('id', a.id); }, a.actif ? 'Accès masqué' : 'Accès visible'); } }, a.actif ? 'Masquer' : 'Rendre visible'),
            E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { if (confirm('Supprimer « ' + a.titre + ' » et ses demandes ?')) sv(function (c) { return c.from('ambassadeur_avantages').delete().eq('id', a.id); }, 'Accès supprimé'); } }, 'Supprimer')))));
      });
    }
    if (ad.vue === 'dem') {
      if (!ad.dem.length) out.push(E('p', { class: 'cba-sub' }, 'Aucune demande pour l’instant.'));
      ad.dem.forEach(function (d) {
        var a = ad.avs.filter(function (x) { return x.id === d.avantage_id; })[0];
        out.push(E('div', { class: 'cba-card' }, E('div', { class: 'cba-row', style: 'justify-content:space-between' },
          E('div', {}, E('strong', {}, nomDe(d.ambassadeur_id)), ' → ' + (a ? a.titre : 'accès supprimé') + ' ', E('span', { class: 'cba-tag' }, ST_D[d.statut]),
            E('div', { style: 'font-size:13px;color:var(--muted)' }, 'Demandé le ' + dateFr(d.cree_le, true) + (d.message ? ' · ' + d.message : ''))),
          E('div', { class: 'cba-row' },
            d.statut !== 'accordee' ? E('button', { type: 'button', class: 'cba-btn sm pri', onclick: function () { sv(function (c) { return c.from('ambassadeur_demandes').update({ statut: 'accordee' }).eq('id', d.id); }, 'Place accordée'); } }, '✓ Accorder') : null,
            d.statut !== 'refusee' ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { sv(function (c) { return c.from('ambassadeur_demandes').update({ statut: 'refusee' }).eq('id', d.id); }, 'Demande refusée'); } }, 'Refuser') : null))));
      });
    }
    if (ad.vue === 'reg') {
      var g = ad.regEdit = ad.regEdit || Object.assign({}, ad.reg);
      var nb = function (lbl, k, step) { return E('label', {}, lbl, E('input', { class: 'cba-in', type: 'number', min: '0', step: step || '1', value: g[k], oninput: function (e) { g[k] = e.target.value; } })); };
      var mess = E('textarea', { class: 'cba-in', rows: '2', maxlength: '400', placeholder: 'ex. Ce mois-ci : invitations pour le derby au stade Maurice-Postaire !', oninput: function (e) { g.message = e.target.value; } }); mess.value = g.message || '';
      out.push(E('div', { class: 'cba-card' }, E('strong', {}, 'Réglages du programme'),
        E('p', { class: 'cba-sub' }, 'Les taux proposés au départ (15 % abonnement, 10 % boutique et livres) sont une base de travail : ajustez-les à vos marges. Ils s’appliquent aux nouvelles ventes, pas aux commissions déjà créées.'),
        E('label', { class: 'cba-row', style: 'gap:.5rem;margin:.4rem 0' }, E('input', { type: 'checkbox', checked: g.ouvert ? 'checked' : null, onchange: function (e) { g.ouvert = e.target.checked; } }), 'Inscriptions ouvertes (le bouton « Devenir ambassadeur » est proposé)'),
        E('div', { class: 'amb-ad-g' }, nb('% sur le 1er paiement d’un abonnement', 'taux_abonnement', '0.5'), nb('% sur une commande boutique', 'taux_boutique', '0.5'), nb('% sur un livre numérique', 'taux_livre', '0.5'),
          nb('Durée du rattachement (jours)', 'duree_jours'), nb('Seuil de versement (€)', 'seuil_versement', '1'), nb('Ventes pour « Confirmé »', 'palier_confirme'), nb('Ventes pour « Or »', 'palier_or')),
        E('label', { style: 'display:block;margin-top:.4rem;font-size:13px;font-weight:600' }, 'Mot de l’équipe (en haut de l’espace ambassadeur)', mess),
        E('div', { class: 'cba-row', style: 'margin-top:.5rem' },
          E('button', { type: 'button', class: 'cba-btn pri', onclick: function () {
            var row = { ouvert: !!g.ouvert, message: (g.message || '').trim() || null, maj_le: new Date().toISOString() };
            ['taux_abonnement', 'taux_boutique', 'taux_livre', 'seuil_versement'].forEach(function (k) { row[k] = Math.max(0, Number(g[k]) || 0); });
            ['duree_jours', 'palier_confirme', 'palier_or'].forEach(function (k) { row[k] = Math.max(1, parseInt(g[k], 10) || 1); });
            if (row.taux_abonnement > 60 || row.taux_boutique > 60 || row.taux_livre > 60) { ctx.toast('Un taux au-dessus de 60 % ressemble à une erreur de saisie.', true); return; }
            sv(function (c) { return c.from('ambassadeur_reglages').update(row).eq('id', 1); }, 'Réglages enregistrés').then(function () { ad.regEdit = null; moiCache = null; });
          } }, 'Enregistrer'),
          E('button', { type: 'button', class: 'cba-btn', onclick: function () { ouvrir(); } }, 'Voir l’espace ambassadeur'),
          E('button', { type: 'button', class: 'cba-btn', onclick: function () { copier(location.origin + '/#/ambassadeur', 'Lien de la page copié'); } }, 'Copier le lien de la page'))));
    }
    return out;
  }

  // Ouverture par l'adresse #/ambassadeur (lien à partager pour recruter des ambassadeurs)
  var aOuvrir = typeof location !== 'undefined' && /^#\/ambassadeur\/?$/.test(location.hash || '');
  function route() { if (/^#\/ambassadeur\/?$/.test(location.hash || '') && !document.querySelector('.amb')) ouvrir(); }
  if (typeof window !== 'undefined') {
    window.addEventListener('hashchange', route);
    var auDemarrage = function () { if (aOuvrir && !document.querySelector('.amb')) ouvrir(); else route(); };
    if (document.readyState === 'complete') setTimeout(auDemarrage, 400); else window.addEventListener('load', function () { setTimeout(auDemarrage, 700); });
  }

  var api = { ouvrir: ouvrir, etatTuile: etatTuile, fiche: function () { return moiCache && moiCache.fiche; }, charger: chargerMoi, lien: lien, adVue: adVue, adCharger: adCharger, adEnAttente: adEnAttente, _lire: lire };
  if (typeof window !== 'undefined') window.CasaAmbassadeur = api;
  return api;
})();
