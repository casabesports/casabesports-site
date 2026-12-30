/*!
 * Casa Besports — Bilan mensuel des partenaires (proposition validée par l'utilisateur le 2026-12-14).
 *  1. Compteurs anonymes : logo affiché (page Partenaires, pages des clubs), fiche ouverte, clics vers le site,
 *     l'application, le téléphone, l'itinéraire, l'e-mail, offres de l'espace partenaire.
 *     Un même navigateur n'ajoute qu'une vue par jour et par emplacement ; aucune donnée personnelle n'est envoyée.
 *     Les visites de l'administrateur ne sont pas comptées.
 *  2. « Mon bilan » dans l'espace partenaire (#/espace-partenaire) : chiffres du mois, comparaison avec le mois d'avant,
 *     où on l'a vu, ses clubs, et ce que l'équipe a publié pour lui (une fois le bilan validé).
 *  3. Espace admin › Espace partenaires › « Bilans du mois » : préparer, valider, puis envoyer l'e-mail.
 *     L'e-mail ne part JAMAIS tout seul : l'administrateur relit le texte exact et confirme l'envoi.
 * Réservé à l'administrateur et au partenaire concerné (vérifié par Supabase : supabase/bilans-partenaires.sql).
 * Guide : docs/BILANS-PARTENAIRES.md
 */
var CasaBilan = (function () {
  'use strict';
  var AUD = { vue: 'vue', presente: 'vue', encart: 'vue', fiche: 'fiche', site: 'clic', appli: 'clic', 'offre-clic': 'clic', action: 'clic', tel: 'appel', itineraire: 'itineraire', email: 'contact', demande: 'contact', offre: 'offre' };
  var QUOI = ['vue', 'fiche', 'site', 'appli', 'tel', 'itineraire', 'email', 'offre', 'offre-clic', 'presente', 'encart', 'action', 'demande'];
  var MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

  function C() { return window.CasaAuth && window.CasaAuth.on ? window.CasaAuth : null; }
  function partenaires() { return (Array.isArray(window.CASA_PARTENAIRES) ? window.CASA_PARTENAIRES : []).filter(function (p) { return p && p.id && p.name; }); }
  function partenaire(id) { return partenaires().filter(function (p) { return p.id === id; })[0] || null; }
  function clubNom(id) { var l = (window.CASA_CLUBS && (window.CASA_CLUBS.clubs || window.CASA_CLUBS)) || []; if (!Array.isArray(l)) l = []; var c = l.filter(function (x) { return x && x.id === id; })[0]; return c ? (c.name || c.nom || id) : id; }
  function sqlManque(e) { return /partenaires_stats|partenaires_bilans|partenaire_chiffres|partenaire_compter|does not exist|PGRST20[25]|42P01|42883|schema cache|Could not find/i.test(String((e && (e.message || e.code)) || e || '')); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function aujourdhui() { try { return new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' }); } catch (e) { return iso(new Date()); } }
  // mois : 'AAAA-MM-01'
  function moisDe(d) { return String(d).slice(0, 7) + '-01'; }
  function moisDecale(m, k) { var y = +m.slice(0, 4), mo = +m.slice(5, 7) - 1 + k; var d = new Date(y, mo, 1); return iso(d); }
  function finMois(m) { var y = +m.slice(0, 4), mo = +m.slice(5, 7); return iso(new Date(y, mo, 0)); }
  function libMois(m) { return MOIS[+m.slice(5, 7) - 1] + ' ' + m.slice(0, 4); }
  function Maj(t) { t = String(t || ''); return t.charAt(0).toUpperCase() + t.slice(1); }
  function nb(n) { return Number(n || 0).toLocaleString('fr-FR'); }
  function evol(a, b) { if (!b) return a ? null : 0; return Math.round((a - b) / b * 100); }
  function niveauDe(p) { var t = p && p.tier; return t === 'Or' || t === 'Platinum' ? t : 'Club'; }
  function complet(p) { return niveauDe(p) !== 'Club'; }

  // ================= 1. Compteurs =================
  var deja = {};
  function estAdmin() { try { return !!(window.CasaSite && window.CasaSite.state && window.CasaSite.state.role === 'admin'); } catch (e) { return false; } }
  function compter(pid, quoi, source, chaqueFois) {
    var a = C();
    if (!a || !pid || QUOI.indexOf(quoi) < 0 || estAdmin()) return;
    var src = String(source || '').toLowerCase().replace(/[^a-z0-9:_-]/g, '').slice(0, 80);
    // Statistiques de l'admin (js/audience.js) : qui voit le partenaire (visiteur, membre, abonné), sur quel appareil, d'où il vient
    try { if (window.CasaAudience) window.CasaAudience.compter('partenaire', pid, AUD[quoi] || 'vue'); } catch (e) {}
    var k = 'cbst:' + aujourdhui() + ':' + pid + ':' + quoi + ':' + src;
    if (!chaqueFois) {
      if (deja[k]) return; deja[k] = 1;
      try { if (localStorage.getItem(k)) return; localStorage.setItem(k, '1'); } catch (e) {}
    }
    a.db(function (c) { return c.rpc('partenaire_compter', { p_pid: pid, p_quoi: quoi, p_source: src }); }).catch(function () {});
  }
  function vus(ids, quoi, source) { (ids || []).forEach(function (id) { compter(id, quoi, source); }); }
  // Nettoyage des repères de la veille (une fois par chargement)
  try { var auj = aujourdhui(); Object.keys(localStorage).forEach(function (k) { if (k.indexOf('cbst:') === 0 && k.slice(5, 15) !== auj) localStorage.removeItem(k); }); } catch (e) {}
  // Clics : liens suivis (utm_campaign=partenaire-xxx) partout sur le site ; téléphone, itinéraire et e-mail depuis la fiche d'un partenaire
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null; if (!a) return;
    if (a.hasAttribute('data-cbp-action')) return; // boutons d'action des fiches : comptés par js/espace-partenaire.js
    var href = a.getAttribute('href') || '';
    var m = href.match(/[?&]utm_campaign=partenaire-([a-z0-9-]+)/i);
    if (m) {
      var c = (href.match(/[?&]utm_content=([a-z0-9-]+)/i) || [])[1] || 'site';
      var src = a.closest('.cp-bande') ? 'club' : a.closest('.po-card, .po-fiche') ? 'offre' : '';
      compter(m[1].toLowerCase(), c === 'application' ? 'appli' : /^fiche-/.test(c) ? 'offre-clic' : 'site', src, true);
      return;
    }
    var st = window.CasaSite && window.CasaSite.state; var pid = st && st.partnerId;
    if (!pid) return;
    if (/^tel:/i.test(href)) compter(pid, 'tel', '', true);
    else if (/^mailto:/i.test(href)) compter(pid, 'email', '', true);
    else if (/google\.[a-z.]+\/maps|maps\.apple|geo:/i.test(href)) compter(pid, 'itineraire', '', true);
  }, true);

  // ================= 2. Chiffres d'un mois =================
  function chiffres(pid, mois) {
    var a = C(); if (!a) return Promise.reject(new Error('Comptes non configurés'));
    var avant = moisDecale(mois, -1);
    return a.db(function (c) { return c.rpc('partenaire_chiffres', { p_pid: pid, p_debut: avant, p_fin: finMois(mois) }); }).then(function (rows) {
      var R = { mois: mois, t: {}, p: {}, sources: {}, clubs: {}, semaines: [0, 0, 0, 0, 0], jours: [], boutons: {} };
      var nbj = +finMois(mois).slice(8, 10); for (var dj = 0; dj < nbj; dj++) R.jours.push({ vues: 0, clics: 0, tel: 0 });
      QUOI.forEach(function (q) { R.t[q] = 0; R.p[q] = 0; });
      (rows || []).forEach(function (r) {
        var dansMois = String(r.jour) >= mois, n = Number(r.n) || 0;
        if (!dansMois) { R.p[r.quoi] = (R.p[r.quoi] || 0) + n; return; }
        R.t[r.quoi] = (R.t[r.quoi] || 0) + n;
        // boutons d'action des fiches (Commander, Réserver…) : clics et demandes reçues par formulaire, par bouton
        if ((r.quoi === 'action' || r.quoi === 'demande') && r.source) { var bt = R.boutons[r.source] || (R.boutons[r.source] = { clics: 0, demandes: 0 }); if (r.quoi === 'action') bt.clics += n; else bt.demandes += n; }
        var jd = R.jours[+String(r.jour).slice(8, 10) - 1];
        if (jd) { if (r.quoi === 'vue' || r.quoi === 'fiche') jd.vues += n; else if (r.quoi === 'site' || r.quoi === 'appli') jd.clics += n; else if (r.quoi === 'tel') jd.tel += n; }
        if (r.quoi === 'vue' || r.quoi === 'fiche' || r.quoi === 'offre' || r.quoi === 'presente' || r.quoi === 'encart') {
          var j = +String(r.jour).slice(8, 10); R.semaines[Math.min(4, Math.floor((j - 1) / 7))] += n;
          var s = String(r.source || '');
          var lieu = r.quoi === 'fiche' ? 'Votre fiche ouverte' : r.quoi === 'offre' ? 'Vos offres (espace partenaire)' : r.quoi === 'presente' ? '« Présenté par » sur les résultats' : r.quoi === 'encart' ? 'Encarts dans les articles'
            : s.indexOf('club:') === 0 ? 'Pages des clubs' : 'Tableau des partenaires';
          R.sources[lieu] = (R.sources[lieu] || 0) + n;
          if (s.indexOf('club:') === 0) { var id = s.slice(5); R.clubs[id] = (R.clubs[id] || 0) + n; }
        }
      });
      R.vues = R.t.vue + R.t.fiche; R.vuesAvant = R.p.vue + R.p.fiche;
      return R;
    });
  }

  // ================= 3. Rendu du bilan (espace partenaire, aperçu admin, PDF) =================
  var CSS = '' +
    '.cbb{--n:#10283a;--o:#f2b33d;color:var(--text,#14212b);font:14.5px/1.45 Inter,system-ui,Arial,sans-serif}' +
    '.cbb *{box-sizing:border-box}' +
    '.cbb-sur{font:700 12px "League Spartan",Arial,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--muted,#5a6670)}' +
    '.cbb-h{font:900 2.4rem/.95 "League Spartan","Arial Black",sans-serif;text-transform:uppercase;margin:.3rem 0 .35rem;color:var(--ink,#10283a)}' +
    '.cbb-qui{font-weight:500}.cbb-pack{display:inline-block;background:var(--n);color:var(--o);font:800 11px "League Spartan",sans-serif;letter-spacing:.12em;padding:.25rem .5rem .18rem;margin-left:.4rem;text-transform:uppercase}' +
    '.cbb-encours{display:inline-block;margin-left:.4rem;font-size:12px;font-weight:700;background:#fff6e2;color:#6b4700;border:1px solid #f2d18a;padding:.12rem .45rem}' +
    '.cbb-resume{margin:1rem 0;font-weight:600;font-size:16px;line-height:1.5;color:var(--ink,#10283a)}.cbb-resume b{font-weight:800}' +
    '.cbb-up{color:#1f7a4d}.cbb-down{color:#9a3412}' +
    '.cbb-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}' +
    '.cbb-k{background:var(--surface,#fff);border:1px solid var(--line,#d5dde0);padding:.9rem 1rem}' +
    '.cbb-k .l{font:700 11px "League Spartan",sans-serif;letter-spacing:.1em;text-transform:uppercase;color:var(--muted,#5a6670)}' +
    '.cbb-k .n{font:900 2.2rem/1 "League Spartan","Arial Black",sans-serif;color:var(--ink,#10283a);margin:.4rem 0 .25rem}' +
    '.cbb-k .d{font-size:12.5px;color:var(--muted,#5a6670)}' +
    '.cbb-g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:10px}' +
    '.cbb-c{background:var(--surface,#fff);border:1px solid var(--line,#d5dde0);padding:1rem 1.1rem;min-width:0}' +
    '.cbb-c h3{font:800 14px "League Spartan",sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--ink,#10283a);margin:0 0 .8rem}' +
    '.cbb-c h3 small{font:500 12px Inter,sans-serif;letter-spacing:0;text-transform:none;color:var(--muted,#5a6670);margin-left:.35rem}' +
    '.cbb-sem{display:flex;align-items:flex-end;gap:14px;height:150px;border-bottom:1px solid var(--line-2,#c9d2d7);padding:0 4px}' +
    '.cbb-sem div{flex:1;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;height:100%}' +
    '.cbb-sem span{font-size:12px;font-weight:600;margin-bottom:4px}' +
    '.cbb-sem i{display:block;width:100%;max-width:44px;background:var(--n);border-radius:4px 4px 0 0;min-height:2px}' +
    '.cbb-semx{display:flex;gap:14px;padding:6px 4px 0;font-size:11.5px;color:var(--muted,#5a6670)}.cbb-semx span{flex:1;text-align:center}' +
    '.cbb-ou{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr) 48px;gap:7px 10px;align-items:center;font-size:13px}' +
    '.cbb-bar{height:12px;background:var(--surface-2,#eef2f4)}.cbb-bar i{display:block;height:100%;background:var(--n);border-radius:0 3px 3px 0}' +
    '.cbb-v{text-align:right;font-weight:700}' +
    '.cbb-note{font-size:12.5px;color:var(--muted,#5a6670);margin:.6rem 0 0}' +
    '.cbb-ul{list-style:none;margin:0;padding:0}.cbb-ul li{display:flex;gap:.6rem;padding:.5rem 0;border-bottom:1px solid var(--line,#edf1f3)}.cbb-ul li:last-child{border:0}' +
    '.cbb-ic{flex:0 0 20px;height:20px;border-radius:50%;background:var(--n);position:relative;margin-top:1px}' +
    '.cbb-ic:after{content:"";position:absolute;left:7px;top:4px;width:5px;height:10px;border:solid var(--o);border-width:0 2.5px 2.5px 0;transform:rotate(45deg)}' +
    '.cbb-club{display:flex;justify-content:space-between;gap:.6rem;border:1px solid var(--line,#d5dde0);padding:.55rem .75rem;margin-bottom:6px}.cbb-club b{color:var(--ink,#10283a)}.cbb-club span{font-size:12.5px;color:var(--muted,#5a6670);white-space:nowrap}' +
    '.cbb-next{margin-top:10px;background:var(--n);color:#fff;padding:1rem 1.1rem}.cbb-next h3{color:var(--o);font:800 13.5px "League Spartan",sans-serif;letter-spacing:.1em;text-transform:uppercase;margin:0 0 .5rem}' +
    '.cbb-next ul{margin:0;padding-left:1.1rem;line-height:1.7}' +
    '.cbb-mot{margin-top:10px;border-left:4px solid var(--o);background:var(--surface,#fff);padding:.8rem 1rem;white-space:pre-line}' +
    '.cbb-pied{font-size:12px;color:var(--muted,#5a6670);margin-top:.9rem}' +
    '@media (max-width:640px){.cbb-h{font-size:1.9rem}.cbb-kpis{grid-template-columns:1fr 1fr;gap:8px}.cbb-k .n{font-size:1.7rem}.cbb-k{padding:.75rem}.cbb-g{grid-template-columns:1fr}.cbb-sem{gap:8px;height:120px}.cbb-semx{gap:8px}.cbb-ou{grid-template-columns:minmax(0,1.2fr) minmax(0,1fr) 40px;font-size:12px}}';
  function css() { if (document.getElementById('cbb-css')) return; var s = document.createElement('style'); s.id = 'cbb-css'; s.textContent = CSS; document.head.appendChild(s); }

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
  function lignes(t) { return String(t || '').split('\n').map(function (l) { return l.replace(/^[-•·*]\s*/, '').trim(); }).filter(Boolean); }
  function evolTxt(a, b, mPrec) {
    var e = evol(a, b);
    if (e === null) return [E('b', { class: 'cbb-up' }, 'nouveau'), ' (' + libMois(mPrec).split(' ')[0] + ' : 0)'];
    if (!b && !a) return libMois(mPrec).split(' ')[0] + ' : 0';
    return [E('b', { class: e >= 0 ? 'cbb-up' : 'cbb-down' }, (e > 0 ? '+' : '') + e + ' %'), ' vs ' + libMois(mPrec).split(' ')[0] + ' (' + nb(b) + ')'];
  }

  var BOUTONS = { commander: 'Commander', reserver: 'Réserver', appeler: 'Appeler', devis: 'Demander un devis', rdv: 'Prendre rendez-vous', postuler: 'Postuler', ecrire: 'Écrire', whatsapp: 'WhatsApp', itineraire: 'Y aller', inscrire: 'S’inscrire', acheter: 'Acheter en ligne' };
  function blocBoutons(R) {
    var ks = Object.keys(R.boutons || {}).sort(function (a, b) { return (R.boutons[b].clics + R.boutons[b].demandes) - (R.boutons[a].clics + R.boutons[a].demandes); });
    if (!ks.length) return null;
    var mx = Math.max.apply(null, ks.map(function (k) { return R.boutons[k].clics; }).concat([1]));
    return E('div', { class: 'cbb-c' }, E('h3', {}, 'Vos boutons d’action', E('small', {}, nb(R.t.action || 0) + ' clic' + ((R.t.action || 0) > 1 ? 's' : '') + ' · ' + nb(R.t.demande || 0) + ' demande' + ((R.t.demande || 0) > 1 ? 's' : '') + ' reçue' + ((R.t.demande || 0) > 1 ? 's' : ''))),
      E('div', { class: 'cbb-ou' }, ks.map(function (k) { var x = R.boutons[k]; return [E('span', {}, BOUTONS[k] || k), E('div', { class: 'cbb-bar' }, E('i', { style: 'width:' + Math.max(2, Math.round(x.clics / mx * 100)) + '%' })), E('span', { class: 'cbb-v' }, nb(x.clics))]; })),
      R.t.demande ? E('p', { class: 'cbb-note' }, ks.filter(function (k) { return R.boutons[k].demandes; }).map(function (k) { return (BOUTONS[k] || k) + ' : ' + nb(R.boutons[k].demandes) + ' demande' + (R.boutons[k].demandes > 1 ? 's' : ''); }).join(' · ') + ' (formulaire BE+).') : null);
  }

  // R = chiffres(), b = ligne partenaires_bilans (ou null), o = { enCours }
  function vue(p, R, b, o) {
    css(); o = o || {};
    var pid = p ? p.id : '', mPrec = moisDecale(R.mois, -1), cpl = complet(p);
    var e = evol(R.vues, R.vuesAvant);
    var resume = E('p', { class: 'cbb-resume' }, (o.enCours ? 'Depuis le début du mois, ' : 'En ' + libMois(R.mois).split(' ')[0] + ', ') + 'votre commerce a été vu ', E('b', {}, nb(R.vues) + ' fois'), ' sur BE+',
      R.vuesAvant ? [', soit ', E('b', { class: e >= 0 ? 'cbb-up' : 'cbb-down' }, (e > 0 ? '+' : '') + e + ' %'), ' par rapport à ' + libMois(mPrec).split(' ')[0]] : '',
      '. ' + nb(R.t.site + R.t.appli) + ' clic' + (R.t.site + R.t.appli > 1 ? 's' : '') + ' vers votre site ou votre appli, ' + nb(R.t.tel) + ' appel' + (R.t.tel > 1 ? 's' : '') + ' depuis votre fiche.');
    var k = function (l, n, d) { return E('div', { class: 'cbb-k' }, E('div', { class: 'l' }, l), E('div', { class: 'n' }, nb(n)), E('div', { class: 'd' }, d)); };
    var kpis = E('div', { class: 'cbb-kpis' },
      k('Vues de votre logo et fiche', R.vues, evolTxt(R.vues, R.vuesAvant, mPrec)),
      k('Clics vers votre site', R.t.site + R.t.appli, evolTxt(R.t.site + R.t.appli, R.p.site + R.p.appli, mPrec)),
      k('Appels depuis la fiche', R.t.tel, libMois(mPrec).split(' ')[0] + ' : ' + nb(R.p.tel)),
      k('Itinéraires demandés', R.t.itineraire, libMois(mPrec).split(' ')[0] + ' : ' + nb(R.p.itineraire)));
    // Vues par semaine + où on vous a vu (bilan complet : packs Or et Platinum)
    var blocs = [];
    if (cpl) {
      var fin = +finMois(R.mois).slice(8, 10), sems = R.semaines.slice(0, fin > 28 ? 5 : 4), max = Math.max.apply(null, sems.concat([1]));
      var lib = sems.map(function (x, i) { var a = i * 7 + 1, z = Math.min(fin, a + 6); return a + '-' + z; });
      blocs.push(E('div', { class: 'cbb-c' }, E('h3', {}, 'Vues par semaine', E('small', {}, 'logo + fiche, jours du mois')),
        E('div', { class: 'cbb-sem', role: 'img', 'aria-label': 'Vues par semaine : ' + sems.map(function (x, i) { return lib[i] + ' : ' + x; }).join(', ') },
          sems.map(function (x) { return E('div', {}, E('span', {}, nb(x)), E('i', { style: 'height:' + Math.max(1, Math.round(x / max * 88)) + '%' })); })),
        E('div', { class: 'cbb-semx', 'aria-hidden': 'true' }, lib.map(function (l) { return E('span', {}, l); }))));
      var src = Object.keys(R.sources).map(function (s) { return [s, R.sources[s]]; }).sort(function (a, b) { return b[1] - a[1]; });
      var mx = src.length ? src[0][1] : 1;
      blocs.push(E('div', { class: 'cbb-c' }, E('h3', {}, 'Où on vous a vu'),
        src.length ? E('div', { class: 'cbb-ou' }, src.map(function (x) { return [E('span', {}, x[0]), E('div', { class: 'cbb-bar' }, E('i', { style: 'width:' + Math.max(2, Math.round(x[1] / mx * 100)) + '%' })), E('span', { class: 'cbb-v' }, nb(x[1]))]; }))
          : E('p', { class: 'cbb-note', style: 'margin:0' }, 'Pas encore de vue ce mois-ci.'),
        R.t['offre-clic'] ? E('p', { class: 'cbb-note' }, 'Vos offres ont reçu ' + nb(R.t['offre-clic']) + ' clic' + (R.t['offre-clic'] > 1 ? 's' : '') + '.') : null));
    }
    // Ce que nous avons publié (rempli par l'équipe) + clubs
    var pub = b ? lignes(b.publie) : [];
    var insta = b && String(b.instagram || '').trim();
    var bPub = E('div', { class: 'cbb-c' }, E('h3', {}, 'Ce que nous avons publié pour vous'),
      pub.length || insta ? E('ul', { class: 'cbb-ul' }, pub.map(function (l) { return E('li', {}, E('span', { class: 'cbb-ic', 'aria-hidden': 'true' }), E('span', {}, l)); }),
        insta ? E('li', {}, E('span', { class: 'cbb-ic', 'aria-hidden': 'true' }), E('span', {}, E('b', {}, 'Instagram : '), insta)) : null)
        : E('p', { class: 'cbb-note', style: 'margin:0' }, o.enCours ? 'La liste arrive avec votre bilan, au début du mois prochain.' : 'L’équipe Casa Besports complète cette partie au moment de valider votre bilan.'));
    var ids = Array.isArray(p && p.clubs) ? p.clubs : [];
    var bClubs = E('div', { class: 'cbb-c' }, E('h3', {}, 'Les clubs que vous soutenez', ids.length ? E('small', {}, ids.length + ' club' + (ids.length > 1 ? 's' : '')) : null),
      ids.length ? ids.map(function (id) { return E('div', { class: 'cbb-club' }, E('b', {}, clubNom(id)), E('span', {}, nb(R.clubs[id] || 0) + ' vue' + ((R.clubs[id] || 0) > 1 ? 's' : '') + ' du bandeau')); })
        : E('p', { class: 'cbb-note', style: 'margin:0' }, 'Aucun club relié pour l’instant. Dites-nous quels clubs vous soutenez : votre logo apparaîtra sur leur page.'),
      ids.length ? E('p', { class: 'cbb-note' }, 'Votre logo apparaît dans le bandeau « Ils soutiennent le club » de chaque page club.') : null);
    var proch = b ? lignes(b.prochain) : [];
    if (b && niveauDe(p) === 'Platinum' && /-(03|06|09|12)-/.test(R.mois)) proch.push('Notre point trimestriel ensemble');
    return E('div', { class: 'cbb' },
      E('div', { class: 'cbb-sur' }, 'Mon bilan'),
      E('div', { class: 'cbb-h' }, Maj(libMois(R.mois))),
      E('div', { class: 'cbb-qui' }, p ? p.name : pid, E('span', { class: 'cbb-pack' }, 'Pack ' + niveauDe(p)), o.enCours ? E('span', { class: 'cbb-encours' }, 'Mois en cours') : null),
      resume, kpis,
      blocs.length ? E('div', { class: 'cbb-g' }, blocs) : null,
      blocBoutons(R) ? E('div', { class: 'cbb-g', style: 'grid-template-columns:1fr' }, blocBoutons(R)) : null,
      E('div', { class: 'cbb-g' }, bPub, bClubs),
      proch.length ? E('div', { class: 'cbb-next' }, E('h3', {}, 'Le mois prochain'), E('ul', {}, proch.map(function (l) { return E('li', {}, l); }))) : null,
      b && b.mot ? E('div', { class: 'cbb-mot' }, b.mot) : null,
      E('p', { class: 'cbb-pied' }, 'Chiffres comptés sans aucune donnée personnelle : on compte les affichages (une fois par visiteur et par jour) et les clics, jamais qui les fait. Ce bilan est réservé à votre entreprise et à l’équipe Casa Besports.'));
  }

  // PDF : le bilan seul, dans une fenêtre prête à imprimer (« Enregistrer en PDF »)
  function pdf(node, titre) {
    var w = window.open('', '_blank');
    if (!w) { alert('Autorisez les fenêtres pour ce site, puis réessayez.'); return; }
    w.document.write('<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>' + String(titre || 'Bilan').replace(/[<>&]/g, '') + '</title>' +
      '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=League+Spartan:wght@400;700;800;900&family=Inter:wght@400;500;600;700&display=swap">' +
      '<style>body{margin:0;padding:28px;background:#fff}@page{size:A4;margin:12mm}@media print{body{padding:0}.cbb-c,.cbb-k{break-inside:avoid}}' + CSS + '</style></head><body>' + node.outerHTML +
      '<script>window.onload=function(){setTimeout(function(){window.print()},500)}<\/script></body></html>');
    w.document.close();
  }

  function texteEmail(p, R, b) {
    var mPrec = moisDecale(R.mois, -1), e = evol(R.vues, R.vuesAvant), L = [];
    L.push('Bonjour,', '', 'Voici le bilan de ' + libMois(R.mois) + ' de ' + (p ? p.name : '') + ' sur BE+ (pack ' + niveauDe(p) + ').', '');
    L.push('LES CHIFFRES CLÉS');
    L.push('• Vues de votre logo et de votre fiche : ' + nb(R.vues) + (R.vuesAvant ? ' (' + (e > 0 ? '+' : '') + e + ' % par rapport à ' + libMois(mPrec).split(' ')[0] + ')' : ''));
    L.push('• Clics vers votre site ou votre application : ' + nb(R.t.site + R.t.appli));
    L.push('• Appels depuis votre fiche : ' + nb(R.t.tel));
    L.push('• Itinéraires demandés : ' + nb(R.t.itineraire));
    if (R.t.action || R.t.demande) L.push('• Clics sur vos boutons d’action (Commander, Réserver…) : ' + nb(R.t.action || 0) + (R.t.demande ? ', dont ' + nb(R.t.demande) + ' demande(s) reçue(s) par formulaire' : ''));
    var ids = Array.isArray(p && p.clubs) ? p.clubs : [];
    if (ids.length) { L.push('', 'LES CLUBS QUE VOUS SOUTENEZ'); ids.forEach(function (id) { L.push('• ' + clubNom(id) + ' : ' + nb(R.clubs[id] || 0) + ' vue(s) du bandeau'); }); }
    var pub = lignes(b && b.publie); if (b && b.instagram) pub.push('Instagram : ' + b.instagram);
    if (pub.length) { L.push('', 'CE QUE NOUS AVONS PUBLIÉ POUR VOUS'); pub.forEach(function (l) { L.push('• ' + l); }); }
    var pr = lignes(b && b.prochain); if (niveauDe(p) === 'Platinum' && /-(03|06|09|12)-/.test(R.mois)) pr.push('Notre point trimestriel ensemble');
    if (pr.length) { L.push('', 'LE MOIS PROCHAIN'); pr.forEach(function (l) { L.push('• ' + l); }); }
    if (b && b.mot) L.push('', b.mot);
    if (window.CasaBilanGraphiques) L.push('', 'En pièce jointe : votre bilan en graphiques interactifs (courbe des vues jour par jour, répartition, comparaison avec le mois précédent). Ouvrez le fichier avec votre navigateur, puis survolez ou touchez les graphiques pour voir le détail.');
    L.push('', 'Votre bilan complet, avec les vues semaine par semaine, vous attend dans votre espace partenaire (vous pouvez le télécharger en PDF) :', location.origin + location.pathname.replace(/index\.html$/, '') + '#/espace-partenaire');
    L.push('', 'Ces chiffres sont comptés sans aucune donnée personnelle et ne sont visibles que par vous et par l’équipe Casa Besports.', '', 'Sportivement,', 'L’équipe Casa Besports');
    return L.join('\n');
  }

  // Fichier « graphiques interactifs » (js/bilan-graphiques.js) : données du bilan
  var COUL = { 'Tableau des partenaires': 1, 'Pages des clubs': 2, 'Votre fiche ouverte': 3, 'Vos offres (espace partenaire)': 4, '« Présenté par » sur les résultats': 5, 'Encarts dans les articles': 6 };
  function donnees(p, R, b) {
    var mPrec = moisDecale(R.mois, -1), nbAvant = +finMois(mPrec).slice(8, 10), e = evol(R.vues, R.vuesAvant);
    var pub = lignes(b && b.publie); if (b && b.instagram) pub.push('Instagram : ' + b.instagram);
    var pr = lignes(b && b.prochain); if (b && niveauDe(p) === 'Platinum' && /-(03|06|09|12)-/.test(R.mois)) pr.push('Notre point trimestriel ensemble');
    var ids = Array.isArray(p && p.clubs) ? p.clubs : [];
    return {
      partenaire: p ? p.name : '', pack: niveauDe(p), moisTitre: Maj(libMois(R.mois)), mois: libMois(R.mois), moisCourt: Maj(libMois(R.mois).split(' ')[0]), moisAvant: libMois(mPrec).split(' ')[0], moisAvantMaj: Maj(libMois(mPrec).split(' ')[0]), moisAvantDe: (/^[aeiou]/.test(libMois(mPrec)) ? 'd’' : 'de ') + libMois(mPrec).split(' ')[0],
      resume: 'Votre commerce a été vu ' + nb(R.vues) + ' fois sur BE+' + (R.vuesAvant ? ', soit ' + (e > 0 ? '+' : '') + e + ' % par rapport à ' + libMois(mPrec).split(' ')[0] : '') + '. ' + nb(R.t.site + R.t.appli) + ' clics vers votre site ou votre appli, ' + nb(R.t.tel) + ' appels depuis votre fiche.',
      kpis: [{ l: 'Vues du logo et de la fiche', n: R.vues, avant: R.vuesAvant }, { l: 'Clics vers votre site', n: R.t.site + R.t.appli, avant: R.p.site + R.p.appli }, { l: 'Appels depuis la fiche', n: R.t.tel, avant: R.p.tel }, { l: 'Itinéraires demandés', n: R.t.itineraire, avant: R.p.itineraire }],
      jours: R.jours.map(function (j, i) { return { j: String(i + 1), date: (i + 1) + ' ' + MOIS[+R.mois.slice(5, 7) - 1], vues: j.vues, clics: j.clics, tel: j.tel }; }),
      moyAvant: R.vuesAvant ? R.vuesAvant / nbAvant : 0,
      // l'anneau ne reprend que les vues du logo et de la fiche (même total que la première carte) ; les offres sont dans « Ce que les gens ont fait »
      sources: Object.keys(R.sources).filter(function (k) { return k !== 'Vos offres (espace partenaire)'; }).map(function (k) { return { nom: k, n: R.sources[k], c: COUL[k] || 6 }; }).sort(function (a, b) { return a.c - b.c; }).filter(function (x) { return x.n > 0; }),
      actions: [['Clics vers le site', 'site'], ['Clics vers l’application', 'appli'], ['Appels', 'tel'], ['Itinéraires', 'itineraire'], ['E-mails', 'email'], ['Vues de vos offres', 'offre'], ['Clics sur vos offres', 'offre-clic']]
        .map(function (a) { return { nom: a[0], n: R.t[a[1]] || 0, avant: R.p[a[1]] || 0 }; }).filter(function (a) { return a.n || a.avant || a.nom === 'Appels' || a.nom === 'Clics vers le site'; }),
      clubs: ids.map(function (id) { return { nom: clubNom(id), n: R.clubs[id] || 0 }; }),
      publie: pub, prochain: pr, mot: (b && b.mot) || '', cree: new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
    };
  }
  function graphiques(p, R, b) { if (window.CasaBilanGraphiques && R) window.CasaBilanGraphiques.telecharger(donnees(p, R, b)); }

  // ================= 4. Espace partenaire : « Mon bilan » =================
  var PV = { pid: null, mois: null, R: null, b: null, err: '', sql: false, liste: null };
  function partenaireVue(pid, rerender) {
    var mCour = moisDe(aujourdhui());
    if (PV.pid !== pid) { PV = { pid: pid, mois: mCour, R: null, b: null, err: '', sql: false, liste: null }; }
    var p = partenaire(pid);
    var charger = function () {
      PV.R = null; PV.err = '';
      Promise.all([chiffres(pid, PV.mois), C().db(function (c) { return c.from('partenaires_bilans').select('*').eq('partenaire_id', pid).order('mois', { ascending: false }).limit(24); })])
        .then(function (r) { PV.R = r[0]; PV.liste = r[1] || []; PV.b = PV.liste.filter(function (x) { return String(x.mois).slice(0, 10) === PV.mois; })[0] || null; PV.sql = false; rerender(); },
          function (e) { PV.sql = sqlManque(e); PV.err = PV.sql ? '' : ((e && e.message) || 'Erreur'); PV.R = false; rerender(); });
    };
    if (PV.R === null && !PV.loading) { PV.loading = true; setTimeout(function () { PV.loading = false; charger(); }, 0); }
    var mois = []; for (var i = 0; i < 12; i++) mois.push(moisDecale(mCour, -i));
    var sel = E('select', { class: 'cba-in', 'aria-label': 'Mois du bilan', style: 'width:auto;min-width:220px;max-width:100%', onchange: function (e) { PV.mois = e.target.value; PV.R = null; rerender(); } },
      mois.map(function (m, i) { var bb = (PV.liste || []).filter(function (x) { return String(x.mois).slice(0, 10) === m; })[0]; return E('option', { value: m }, Maj(libMois(m)) + (i === 0 ? ' (en cours)' : bb ? ' · bilan validé' : '')); }));
    sel.value = PV.mois;
    var zone = E('div', {});
    var barre = E('div', { class: 'cba-row', style: 'gap:.5rem;flex-wrap:wrap;margin:0 0 1rem' }, sel,
      E('button', { type: 'button', class: 'cba-btn', onclick: function () { var n = zone.querySelector('.cbb'); if (n) pdf(n, 'Bilan ' + libMois(PV.mois) + ' · ' + (p ? p.name : pid)); } }, 'Télécharger en PDF'),
      window.CasaBilanGraphiques ? E('button', { type: 'button', class: 'cba-btn', onclick: function () { if (PV.R) graphiques(p, PV.R, PV.b); } }, 'Graphiques interactifs') : null,
      E('button', { type: 'button', class: 'cba-btn sm', style: 'margin-left:auto', onclick: function () { PV.R = null; rerender(); } }, 'Actualiser'));
    if (PV.sql) add(zone, E('div', { class: 'cba-note' }, 'Votre bilan mensuel arrive bientôt : l’équipe Casa Besports termine son installation.'));
    else if (PV.err) add(zone, E('div', { class: 'cba-note' }, 'Le bilan n’a pas pu être chargé : ' + PV.err));
    else if (!PV.R) add(zone, E('p', {}, 'Chargement du bilan…'));
    else {
      var enCours = PV.mois === mCour;
      if (!enCours && !PV.b) add(zone, E('div', { class: 'cba-note', style: 'margin-bottom:.8rem' }, 'Votre bilan de ' + libMois(PV.mois) + ' est en préparation par l’équipe. Les chiffres ci-dessous sont déjà à jour.'));
      add(zone, vue(p, PV.R, PV.b, { enCours: enCours }));
    }
    return [barre, zone];
  }

  // ================= 5. Espace admin : « Bilans du mois » =================
  var AV = { mois: null, bilans: null, comptes: null, pid: null, R: null, err: '', sql: false, form: null, envoi: null };
  function adminView(h) {
    var mDef = moisDecale(moisDe(aujourdhui()), -1);
    if (!AV.mois) AV.mois = mDef;
    var reels = partenaires().filter(function (p) { return p.real !== false; });
    var recharger = function () {
      AV.bilans = null; AV.err = '';
      Promise.all([
        h.db(function (c) { return c.from('partenaires_bilans').select('*').eq('mois', AV.mois); }),
        h.db(function (c) { return c.from('partenaires_comptes').select('*'); }).catch(function () { return []; })
      ]).then(function (r) { AV.bilans = r[0] || []; AV.comptes = r[1] || []; AV.sql = false; h.render(); },
        function (e) { AV.bilans = []; AV.sql = sqlManque(e); AV.err = AV.sql ? '' : ((e && e.message) || 'Erreur'); h.render(); });
    };
    if (AV.bilans === null && !AV.loading) { AV.loading = true; setTimeout(function () { AV.loading = false; recharger(); }, 0); }
    var out = [E('p', { class: 'cba-sub' }, 'Chaque début de mois : ouvrez le bilan de chaque partenaire, complétez ce que vous avez publié pour lui, validez-le (le partenaire le voit alors dans son espace), puis envoyez l’e-mail. L’e-mail ne part jamais tout seul : vous relisez le texte exact et confirmez.')];
    if (AV.sql) return out.concat(E('div', { class: 'cba-card', style: 'padding:1rem' },
      E('strong', {}, 'Une étape à faire une seule fois (2 minutes)'),
      E('ol', { style: 'line-height:1.8;margin:.5rem 0 .8rem;padding-left:1.2rem' },
        E('li', {}, 'Vérifiez que supabase/espace-partenaires.sql a déjà été lancé (il est nécessaire).'),
        E('li', {}, 'Ouvrez supabase.com, le projet Casa Besports, puis « SQL Editor » › « New query ».'),
        E('li', {}, 'Sur GitHub, ouvrez supabase/bilans-partenaires.sql, cliquez « Copy raw file », collez tout dans Supabase.'),
        E('li', {}, 'Cliquez « Run » : « Success. No rows returned » s’affiche.'),
        E('li', {}, 'Revenez ici et cliquez « Actualiser ».')),
      E('button', { type: 'button', class: 'cba-btn pri', onclick: function () { AV.bilans = null; h.render(); } }, 'Actualiser')));
    if (AV.err) return out.concat(E('div', { class: 'cba-note' }, 'Chargement impossible : ' + AV.err));
    var mois = []; for (var i = 0; i < 13; i++) mois.push(moisDecale(moisDe(aujourdhui()), -i));
    var sel = E('select', { class: 'cba-in', 'aria-label': 'Mois', onchange: function (e) { AV.mois = e.target.value; AV.pid = null; AV.bilans = null; h.render(); } },
      mois.map(function (m, i) { return E('option', { value: m }, Maj(libMois(m)) + (i === 0 ? ' (en cours)' : '')); }));
    sel.value = AV.mois;
    sel.style.cssText = 'width:auto;min-width:220px;max-width:100%';
    out.push(E('div', { class: 'cba-row', style: 'gap:.5rem;flex-wrap:wrap;margin:0 0 .8rem;align-items:center' }, E('span', { class: 'cba-lbl', style: 'margin:0' }, 'Mois du bilan'), sel));
    if (AV.bilans === null) return out.concat(E('p', {}, 'Chargement…'));
    var bilanDe = function (pid) { return AV.bilans.filter(function (b) { return b.partenaire_id === pid; })[0] || null; };
    var etat = function (b) { return !b ? ['À préparer', ''] : b.statut === 'envoye' ? ['E-mail envoyé', 'publie'] : b.statut === 'valide' ? ['Validé · e-mail à envoyer', 'a_valider'] : ['Brouillon', '']; };
    if (!AV.pid) {
      if (!reels.length) return out.concat(E('div', { class: 'cba-card', style: 'padding:1rem' }, 'Aucun partenaire réel pour l’instant.'));
      return out.concat(reels.map(function (p) {
        var b = bilanDe(p.id), st = etat(b);
        return E('div', { class: 'cbp-acc' },
          E('div', { class: 'cbp-acc-n' }, E('strong', {}, p.name), E('div', { style: 'font-size:13px;color:var(--text-2)' }, 'Pack ' + niveauDe(p) + (b && b.envoye_le ? ' · envoyé le ' + new Date(b.envoye_le).toLocaleDateString('fr-FR') : ''))),
          E('span', { class: 'cbp-st ' + st[1] }, st[0]),
          E('button', { type: 'button', class: 'cba-btn sm pri', onclick: function () { AV.pid = p.id; AV.R = null; AV.form = null; AV.envoi = null; h.render(); } }, 'Ouvrir'));
      }));
    }
    // Un partenaire
    var p = partenaire(AV.pid), b = bilanDe(AV.pid);
    if (!AV.form) AV.form = { publie: b && b.publie || '', instagram: b && b.instagram || '', prochain: b && b.prochain || '', mot: b && b.mot || '', destinataire: b && b.destinataire || destinataireDe(h, AV.pid) };
    if (AV.R === null && !AV.loadingR) { AV.loadingR = true; chiffres(AV.pid, AV.mois).then(function (R) { AV.loadingR = false; AV.R = R; h.render(); }, function (e) { AV.loadingR = false; AV.R = false; AV.err = (e && e.message) || 'Erreur'; h.render(); }); }
    var F = AV.form;
    var champ = function (k, label, aide, rows) {
      var t = E(rows ? 'textarea' : 'input', { class: 'cba-in', style: 'width:100%', rows: rows ? String(rows) : null, type: rows ? null : 'text', oninput: function (e) { F[k] = e.target.value; apercu(); } });
      t.value = F[k] || '';
      return E('label', { style: 'display:block;margin:.5rem 0' }, E('div', { class: 'cba-lbl' }, label), t, aide ? E('p', { class: 'cbp-aide', style: 'font-size:12.5px;color:var(--text-2);margin:.2rem 0 0' }, aide) : null);
    };
    var zone = E('div', { style: 'margin-top:1rem' });
    var apercu = function () { zone.textContent = ''; if (AV.R) add(zone, vue(p, AV.R, F, { enCours: AV.mois === moisDe(aujourdhui()) })); else add(zone, E('p', {}, AV.R === false ? 'Chiffres indisponibles.' : 'Chargement des chiffres…')); };
    apercu();
    var enregistrer = function (statut) {
      var ligne = { partenaire_id: AV.pid, mois: AV.mois, statut: statut, publie: F.publie.trim() || null, instagram: F.instagram.trim() || null, prochain: F.prochain.trim() || null, mot: F.mot.trim() || null,
        destinataire: String(F.destinataire || '').trim() || null, modifie_le: new Date().toISOString() };
      if (statut !== 'brouillon' && AV.R) { ligne.chiffres = { vues: AV.R.vues, vuesAvant: AV.R.vuesAvant, t: AV.R.t, clubs: AV.R.clubs }; }
      if (statut === 'valide' && !(b && b.valide_le)) ligne.valide_le = new Date().toISOString();
      if (statut === 'envoye') ligne.envoye_le = new Date().toISOString();
      return h.db(function (c) { return c.from('partenaires_bilans').upsert(ligne, { onConflict: 'partenaire_id,mois' }).select('*'); }).then(function (r) {
        var nv = r && r[0]; AV.bilans = AV.bilans.filter(function (x) { return x.partenaire_id !== AV.pid; }).concat(nv ? [nv] : []); return nv;
      });
    };
    var st = etat(b);
    var head = [
      E('div', { class: 'cba-row', style: 'gap:.5rem;flex-wrap:wrap;align-items:center;margin:.2rem 0 .6rem' },
        E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { AV.pid = null; AV.form = null; AV.envoi = null; h.render(); } }, '← Tous les partenaires'),
        E('strong', {}, (p ? p.name : AV.pid) + ' · ' + libMois(AV.mois)), E('span', { class: 'cbp-st ' + st[1] }, st[0]))];
    var form = E('div', { class: 'cba-card', style: 'padding:1rem' },
      E('strong', {}, 'À compléter par vous'),
      champ('publie', 'Ce que nous avons publié pour lui (une ligne par élément)', 'Ex. : Mention dans La Gazette de novembre, page 29 · « Présenté par » sur les résultats du handball', 4),
      champ('instagram', 'Instagram (date, personnes touchées, interactions)', 'Recopiez les chiffres de la publication depuis Instagram. Laissez vide s’il n’y en a pas eu.'),
      champ('prochain', 'Le mois prochain (une ligne par élément)', 'Ex. : Demi-page dans La Gazette de décembre', 3),
      champ('mot', 'Un mot de l’équipe (facultatif)', '', 2),
      champ('destinataire', 'Adresse e-mail du partenaire', 'Pré-remplie avec le compte relié au partenaire (ou l’e-mail de sa fiche). Vérifiez-la avant l’envoi.'),
      E('div', { class: 'cba-row', style: 'gap:.5rem;flex-wrap:wrap;margin-top:.8rem' },
        E('button', { type: 'button', class: 'cba-btn', onclick: function () { enregistrer(b && b.statut !== 'brouillon' ? b.statut : 'brouillon').then(function () { h.toast('Bilan enregistré'); h.render(); }, function (e) { h.toast((e && e.message) || 'Erreur', true); }); } }, 'Enregistrer'),
        E('button', { type: 'button', class: 'cba-btn pri', onclick: function () { enregistrer(b && b.statut === 'envoye' ? 'envoye' : 'valide').then(function () { h.toast('Bilan validé : le partenaire le voit dans son espace'); h.render(); }, function (e) { h.toast((e && e.message) || 'Erreur', true); }); } }, '✓ Valider le bilan'),
        E('button', { type: 'button', class: 'cba-btn', disabled: !(b && (b.statut === 'valide' || b.statut === 'envoye')) || !AV.R ? true : null, title: 'Validez d’abord le bilan', onclick: function () { AV.envoi = { to: String(F.destinataire || '').trim(), sujet: 'Votre bilan BE+ de ' + libMois(AV.mois) + ' · ' + (p ? p.name : ''), texte: texteEmail(p, AV.R, F) }; h.render(); } }, b && b.statut === 'envoye' ? 'Renvoyer l’e-mail…' : 'Préparer l’e-mail…'),
        E('button', { type: 'button', class: 'cba-btn sm', style: 'margin-left:auto', onclick: function () { var n = zone.querySelector('.cbb'); if (n) pdf(n, 'Bilan ' + libMois(AV.mois) + ' · ' + (p ? p.name : '')); } }, 'PDF'),
        window.CasaBilanGraphiques ? E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { graphiques(p, AV.R, F); } }, 'Graphiques') : null));
    var envoi = null;
    if (AV.envoi) {
      var to = E('input', { class: 'cba-in', type: 'email', style: 'width:100%', value: AV.envoi.to, oninput: function (e) { AV.envoi.to = e.target.value; } });
      var sujet = E('input', { class: 'cba-in', type: 'text', style: 'width:100%', value: AV.envoi.sujet, oninput: function (e) { AV.envoi.sujet = e.target.value; } });
      var txt = E('textarea', { class: 'cba-in', rows: '16', style: 'width:100%;font-size:13.5px', oninput: function (e) { AV.envoi.texte = e.target.value; } }); txt.value = AV.envoi.texte;
      envoi = E('div', { class: 'cba-card', style: 'padding:1rem;margin-top:1rem;border:2px solid #f2b33d' },
        E('strong', {}, 'Relisez l’e-mail avant l’envoi'),
        window.CasaBilanGraphiques ? E('p', { class: 'cba-sub', style: 'margin:.3rem 0 0' }, '📎 Pièce jointe : ', E('b', {}, window.CasaBilanGraphiques.nomFichier(donnees(p, AV.R, F))), ' (bilan en graphiques interactifs). ',
          E('button', { type: 'button', class: 'cba-btn sm', onclick: function () { graphiques(p, AV.R, F); } }, 'Voir le fichier')) : null,
        E('p', { class: 'cba-sub', style: 'margin:.3rem 0 .6rem' }, 'Rien n’est parti. L’e-mail est envoyé seulement quand vous cliquez « Confirmer l’envoi ». Vous pouvez modifier le texte.'),
        E('div', { class: 'cba-lbl' }, 'À'), to, E('div', { class: 'cba-lbl' }, 'Objet'), sujet, E('div', { class: 'cba-lbl' }, 'Message'), txt,
        E('div', { class: 'cba-row', style: 'gap:.5rem;flex-wrap:wrap;margin-top:.8rem' },
          E('button', { type: 'button', class: 'cba-btn pri', onclick: function (ev) {
            var adr = String(AV.envoi.to || '').trim();
            if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(adr)) { h.toast('Adresse e-mail invalide', true); return; }
            if (!confirm('Envoyer maintenant le bilan de ' + libMois(AV.mois) + ' à ' + adr + ' ?')) return;
            var bt = ev.target; bt.disabled = true; bt.textContent = 'Envoi…';
            joindre(p, AV.R, F).then(function (pj) {
              if (pj === false) { bt.disabled = false; bt.textContent = 'Confirmer l’envoi'; return Promise.reject(Object.assign(new Error('Envoi annulé'), { annule: true })); }
              return window.CasaAuth.sendMail(adr, AV.envoi.sujet, AV.envoi.texte, null, pj ? [pj] : undefined);
            }).then(function () {
              F.destinataire = adr; return enregistrer('envoye');
            }).then(function () { AV.envoi = null; h.toast('E-mail envoyé à ' + adr); h.render(); },
              function (e) { bt.disabled = false; bt.textContent = 'Confirmer l’envoi'; if (e && e.annule) return; h.toast((e && e.pasActive ? 'Envoi d’e-mails non activé : ' : '') + ((e && e.message) || 'Envoi impossible'), true); });
          } }, 'Confirmer l’envoi'),
          E('button', { type: 'button', class: 'cba-btn', onclick: function () { AV.envoi = null; h.render(); } }, 'Annuler')));
    }
    return out.concat(head, form, envoi, E('div', { class: 'cba-lbl', style: 'margin-top:1.2rem' }, 'Aperçu (ce que voit le partenaire)'), zone);
  }
  // Dépose le fichier de graphiques dans l'espace privé des pièces jointes (dossier admin/), pour l'e-mail.
  // Renvoie la pièce { chemin, nom }, null (envoyer sans fichier) ou false (l'administrateur annule).
  function joindre(p, R, b) {
    if (!window.CasaBilanGraphiques || !R) return Promise.resolve(null);
    var f = window.CasaBilanGraphiques.fichier(donnees(p, R, b));
    var d = new Date(), chemin = 'admin/' + d.getFullYear() + '-' + pad(d.getMonth() + 1) + '/' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36) + '-' + f.name;
    return C().db(function (c) { return c.storage.from('pieces-jointes').upload(chemin, f, { upsert: false, contentType: 'text/html' }); })
      .then(function () { return { chemin: chemin, nom: f.name, type: 'text/html', taille: f.size }; }, function (e) {
        var m = String((e && e.message) || e || '');
        var raison = /bucket not found|not found/i.test(m) ? 'les pièces jointes ne sont pas encore activées (supabase/discussions-plus.sql)' : /mime|type/i.test(m) ? 'lancez d’abord supabase/bilans-partenaires.sql (il autorise ce type de fichier)' : m;
        return confirm('Le fichier de graphiques n’a pas pu être joint : ' + raison + '.\n\nEnvoyer l’e-mail sans le fichier ? (Le partenaire retrouve les graphiques dans son espace.)') ? null : false;
      });
  }
  function destinataireDe(h, pid) {
    var subs = h.abonnes ? h.abonnes() : null;
    var ids = (AV.comptes || []).filter(function (c) { return c.partenaire_id === pid; }).map(function (c) { return c.user_id; });
    var u = (subs || []).filter(function (x) { return ids.indexOf(x.id) >= 0 && x.email; })[0];
    if (u) return u.email;
    var p = partenaire(pid) || {};
    var m = String(p.email || '').match(/[^@\s]+@[^@\s]+\.[^@\s,;]+/);
    return m ? m[0] : '';
  }

  return { donnees: donnees, adminRecharger: function () { AV.bilans = null; AV.R = null; }, compter: compter, vus: vus, chiffres: chiffres, vue: vue, partenaireVue: partenaireVue, adminView: adminView, texteEmail: texteEmail, _mois: { libMois: libMois, moisDecale: moisDecale } };
})();
