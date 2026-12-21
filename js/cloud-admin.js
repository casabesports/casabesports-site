/* BE+ Cloud — onglet de l'espace administrateur (Admin › BE+ Cloud).
 * Chargé à la demande avec js/cloud.js (window.CASA_LIBS.cloudAdmin).
 * Tout passe par les fonctions de supabase/cloud.sql, qui vérifient côté serveur que c'est bien l'administrateur.
 * L'administrateur voit les comptes, les capacités, les chiffres et les fichiers SIGNALÉS ; jamais le contenu
 * des fichiers privés des abonnés.
 */
(function () {
  'use strict';
  var GO = 1073741824, LOC = window.CasaLang && window.CasaLang.lang === 'en' ? 'en-GB' : 'fr-FR';
  var S = { vue: 'tableau', stats: null, comptes: null, codes: null, clubs: null, signal: null, incidents: null, q: '', err: null, sql: true, charge: false };
  var hote = null, aide = {};

  function el(tag, attrs) {
    var e = document.createElement(tag); attrs = attrs || {};
    Object.keys(attrs).forEach(function (k) { var v = attrs[k]; if (v == null || v === false) return;
      if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else if (k.slice(0, 2) === 'on' && typeof v === 'function') e.addEventListener(k.slice(2), v); else if (k === 'value') e.value = v; else if (k === 'checked') e.checked = !!v; else e.setAttribute(k, v === true ? '' : v); });
    for (var i = 2; i < arguments.length; i++) add(e, arguments[i]);
    return e;
  }
  function add(e, c) { if (arguments.length > 2) { for (var i = 1; i < arguments.length; i++) add(e, arguments[i]); return; } if (c == null || c === false) return; if (Array.isArray(c)) { c.forEach(function (x) { add(e, x); }); return; } e.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c))); }
  function db(fn) { return window.CasaAuth.db(fn); }
  function rpc(n, p) { return db(function (c) { return c.rpc(n, p || {}); }); }
  function toast(m, bad) { if (aide.toast) aide.toast(m, bad); }
  function pick(attrs, kind, id, label) { return aide.pickAttrs ? aide.pickAttrs(attrs || {}, kind, id, label) : attrs; }
  function err(e) { toast((e && e.message) || 'Erreur', true); }
  function taille(o) { return window.CasaCloud ? window.CasaCloud._taille(o) : Math.round((o || 0) / GO) + ' Go'; }
  function eur(n) { return (Math.round(Number(n || 0) * 100) / 100).toLocaleString(LOC, { minimumFractionDigits: 2 }) + ' €'; }
  function usd(n) { return (Math.round(Number(n || 0) * 100) / 100).toLocaleString(LOC, { minimumFractionDigits: 2 }) + ' $'; }
  function dateFr(s) { if (!s) return ''; var d = new Date(s); return isNaN(d) ? '' : d.toLocaleDateString(LOC, { day: 'numeric', month: 'short', year: 'numeric' }); }
  function manque(e) { return /cloud_|does not exist|schema cache|PGRST20|42P01|Could not find/i.test(String(e && (e.message || e.code) || e)); }

  function charger() {
    S.charge = true; dessiner();
    return Promise.all([
      rpc('cloud_admin_stats').then(function (x) { S.stats = x; S.sql = true; }, function (e) { if (manque(e)) S.sql = false; else S.err = e.message; }),
      rpc('cloud_admin_comptes').then(function (x) { S.comptes = x || []; }, function () { S.comptes = []; }),
      db(function (c) { return c.from('cloud_codes').select('*').order('cree_le', { ascending: false }); }).then(function (x) { S.codes = x || []; }, function () { S.codes = []; }),
      db(function (c) { return c.from('cloud_clubs').select('*').order('cree_le', { ascending: false }); }).then(function (x) { S.clubs = x || []; }, function () { S.clubs = []; }),
      db(function (c) { return c.from('cloud_signalements').select('*').order('cree_le', { ascending: false }).limit(200); }).then(function (x) { S.signal = x || []; }, function () { S.signal = []; }),
      db(function (c) { return c.from('cloud_incidents').select('*').order('le', { ascending: false }).limit(200); }).then(function (x) { S.incidents = x || []; }, function () { S.incidents = []; })
    ]).then(function () { S.charge = false; dessiner(); });
  }

  function monter(div, h) {
    hote = div; aide = h || {};
    if (!S.stats && !S.charge) charger(); else dessiner();
  }
  function dessiner() {
    if (!hote || !hote.isConnected) return;
    hote.innerHTML = '';
    add(hote, el('p', { class: 'cba-sub' }, 'L’espace de stockage personnel des abonnés (Ma trajectoire › BE+ Cloud). Vous voyez les comptes, les capacités et les chiffres ; jamais le contenu des fichiers privés, sauf ceux qu’on vous signale. Guide : docs/BE-PLUS-CLOUD.md.'));
    if (!S.sql) { add(hote, el('div', { class: 'cba-note' }, el('b', null, 'Une étape à faire une seule fois : '), 'lancer supabase/cloud.sql dans Supabase › SQL Editor, puis déployer la fonction « cloud » et créer l’espace Cloudflare R2 (docs/BE-PLUS-CLOUD.md).')); return; }
    if (S.charge && !S.stats) { add(hote, el('p', null, 'Chargement…')); return; }
    var nSig = (S.signal || []).filter(function (x) { return x.statut === 'ouvert'; }).length, nInc = (S.incidents || []).filter(function (x) { return x.statut === 'ouvert'; }).length;
    add(hote, el('div', { class: 'cba-row bclA-tabs', role: 'group', 'aria-label': 'Rubriques BE+ Cloud' }, [['tableau', 'Tableau de bord'], ['comptes', 'Comptes (' + (S.comptes || []).length + ')'], ['codes', 'Codes et packs club'], ['signal', 'Signalements' + (nSig ? ' (' + nSig + ')' : '')], ['incidents', 'Incidents' + (nInc ? ' (' + nInc + ')' : '')], ['reglages', 'Réglages']].map(function (t) {
      return el('button', { type: 'button', class: 'cba-chip' + (S.vue === t[0] ? ' on' : ''), 'aria-pressed': String(S.vue === t[0]), onclick: function () { S.vue = t[0]; dessiner(); } }, t[1]);
    }), el('button', { type: 'button', class: 'cba-btn sm', onclick: charger }, '↻ Actualiser')));
    var f = { tableau: tableau, comptes: comptes, codes: codes, signal: signalements, incidents: incidents, reglages: reglages }[S.vue];
    add(hote, f());
  }

  // ---------- tableau de bord ----------
  function tuile(v, l, s) { return el('div', { class: 'bclA-t' }, el('b', null, v), el('span', null, l), s ? el('small', null, s) : null); }
  function tableau() {
    var x = S.stats || {}, src = x.par_source || {};
    var w = el('div');
    add(w, el('div', { class: 'bclA-g' },
      tuile(taille(x.stockage), 'Stockage utilisé', (x.fichiers || 0) + (LOC === 'en-GB' ? ' files · bin ' : ' fichiers · corbeille ') + taille(x.corbeille)),
      tuile(usd(x.cout_mois), 'Coût d’hébergement estimé / mois', '10 Go gratuits, puis ' + String(x.cout_go_mois).replace('.', ',') + ' $ par Go (réglable)'),
      tuile(taille(x.transfert_30j), 'Téléchargements sur 30 jours', (x.ouvertures_30j || 0) + (LOC === 'en-GB' ? ' opening' : ' ouverture') + ((x.ouvertures_30j || 0) > 1 ? 's' : '') + (LOC === 'en-GB' ? ' · free egress on R2' : ' · sortie gratuite chez R2')),
      tuile(taille(x.depose_30j), 'Déposé sur 30 jours'),
      tuile(String(x.comptes_actifs || 0), 'Comptes avec un accès', Object.keys(src).map(function (k) { return (LOC === 'en-GB' ? ({ abonnement: 'subscription', achat: 'purchase', admin: 'offered', promo: 'promo', essai: 'trial', club: 'club' }[k] || k) : k) + ' ' + src[k]; }).join(' · ')),
      tuile(eur(x.revenus_abonnements_mois), 'Abonnements Cloud / mois', (x.abonnements_actifs || 0) + (LOC === 'en-GB' ? ' active subscription(s)' : ' abonnement(s) actif(s)')),
      tuile(eur((Number(x.revenus_achats) || 0) + (Number(x.revenus_clubs) || 0)), 'Achats et packs club (total)', (LOC === 'en-GB' ? 'purchases ' : 'achats ') + eur(x.revenus_achats) + ' · clubs ' + eur(x.revenus_clubs)),
      tuile(String(x.signalements || 0), 'Contenus signalés'), tuile(String(x.incidents || 0), 'Incidents techniques')));
    add(w, el('p', { class: 'cba-sub' }, 'Coût estimé à partir de l’espace occupé. Le montant exact est sur votre facture Cloudflare (R2 › Metrics). Les revenus d’abonnement sont ramenés au mois.'));
    return w;
  }

  // ---------- comptes ----------
  function comptes() {
    var w = el('div');
    var em = el('input', { class: 'cba-in', type: 'email', placeholder: 'adresse e-mail du compte', 'aria-label': 'E-mail' });
    var go = el('input', { class: 'cba-in', type: 'number', min: '1', value: '25', 'aria-label': 'Capacité en Go', style: 'max-width:110px' });
    var jr = el('input', { class: 'cba-in', type: 'number', min: '1', placeholder: 'sans fin', 'aria-label': 'Durée en jours', style: 'max-width:120px' });
    var no = el('input', { class: 'cba-in', placeholder: 'note (facultatif)', 'aria-label': 'Note' });
    add(w, el('div', { class: 'bclA-box' }, el('b', null, 'Donner un accès'), el('div', { class: 'bclA-row' }, em, el('label', null, 'Go ', go), el('label', null, 'Jours ', jr), no,
      el('button', { type: 'button', class: 'cba-btn pri', onclick: function () {
        rpc('cloud_admin_donner', { p_email: em.value.trim(), p_go: Number(go.value), p_jours: Number(jr.value) || null, p_note: no.value.trim() || null }).then(function () { toast('Accès donné à ' + em.value.trim()); em.value = ''; charger(); }, err);
      } }, 'Donner'))));
    var q = el('input', { class: 'cba-in', type: 'search', placeholder: 'Rechercher un compte', value: S.q, oninput: function () { S.q = q.value; clearTimeout(q._t); q._t = setTimeout(function () { dessiner(); var n = hote.querySelector('input[type=search]'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 250); } });
    add(w, q);
    var l = (S.comptes || []).filter(function (c) { var t = ((c.email || '') + ' ' + (c.nom || '')).toLowerCase(); return !S.q || t.indexOf(S.q.toLowerCase()) >= 0; });
    if (!l.length) add(w, el('p', { class: 'cba-sub' }, 'Aucun compte BE+ Cloud pour le moment.'));
    add(w, el('div', { class: 'bclA-l' }, l.map(ligne)));
    return w;
  }
  function ligne(c) {
    var p = c.quota ? Math.min(100, c.utilise / c.quota * 100) : 0;
    var d = el('details', pick({ class: 'bclA-c' }, 'compte cloud', c.user_id, c.nom || c.email), el('summary', null,
      el('span', { class: 'bclA-n' }, c.nom || c.email, c.nom ? el('small', null, ' ' + c.email) : null),
      el('span', { class: 'bclA-u' }, taille(c.utilise) + ' / ' + taille(c.quota)), el('i', { class: 'bclA-pb' }, el('u', { style: 'width:' + p.toFixed(1) + '%' })),
      el('span', { class: 'bclA-tags' }, c.sources ? el('em', null, c.sources) : el('em', { class: 'off' }, 'sans accès'), c.suspendu ? el('em', { class: 'bad' }, 'suspendu') : null, c.mineur ? el('em', null, 'mineur') : null, c.recruteur ? el('em', null, 'recruteur vérifié') : null)));
    d.addEventListener('toggle', function () { if (d.open && !d._ok) { d._ok = true; add(d, detailCompte(c)); } });
    return d;
  }
  function detailCompte(c) {
    var w = el('div', { class: 'bclA-d' });
    var qp = el('input', { class: 'cba-in', type: 'number', min: '0', step: '1', value: c.quota_perso != null ? Math.round(c.quota_perso / GO) : '', placeholder: 'calculée', style: 'max-width:120px' });
    var motif = el('input', { class: 'cba-in', value: c.motif || '', placeholder: 'motif (vu par l’abonné)' });
    var struct = el('input', { class: 'cba-in', value: c.recruteur_structure || '', placeholder: 'club ou agence du recruteur' });
    function regler(o, m) { rpc('cloud_admin_regler', { p_user: c.user_id, p_reglages: o }).then(function () { toast(m || 'Enregistré'); charger(); }, err); }
    add(w, el('p', { class: 'cba-sub' }, 'Dernier dépôt : ' + (dateFr(c.dernier_depot) || '—') + ' · ' + (c.nb || 0) + ' fichier(s).'));
    add(w, el('div', { class: 'bclA-row' }, el('label', null, 'Capacité imposée (Go) ', qp),
      el('button', { type: 'button', class: 'cba-btn', onclick: function () { regler({ quota_perso: qp.value === '' ? '' : String(Math.round(Number(qp.value) * GO)) }, qp.value === '' ? 'Capacité recalculée selon les accès' : 'Capacité réglée à ' + qp.value + ' Go'); } }, 'Appliquer'),
      el('span', { class: 'cba-sub' }, 'Vide = la plus grande capacité de ses accès en cours.')));
    add(w, el('div', { class: 'bclA-row' }, motif,
      c.suspendu ? el('button', { type: 'button', class: 'cba-btn', onclick: function () { regler({ suspendu: false, motif: '' }, 'Compte réactivé'); } }, 'Réactiver')
        : el('button', { type: 'button', class: 'cba-btn dan', onclick: function () { if (confirm('Suspendre BE+ Cloud pour ' + c.email + ' ? Ses fichiers sont gardés mais plus rien n’est partagé ni déposé.')) regler({ suspendu: true, motif: motif.value.trim() }, 'Compte suspendu'); } }, 'Suspendre')));
    add(w, el('div', { class: 'bclA-row' },
      el('label', { class: 'bclA-chk' }, el('input', { type: 'checkbox', checked: c.mineur, onchange: function (e) { regler({ mineur: e.target.checked }, e.target.checked ? 'Protection des mineurs activée' : 'Protection retirée'); } }), 'Compte d’un mineur'),
      el('label', { class: 'bclA-chk' }, el('input', { type: 'checkbox', checked: c.accord_parental, onchange: function (e) { regler({ accord_parental: e.target.checked }); } }), 'Accord parental vérifié'),
      el('label', { class: 'bclA-chk' }, el('input', { type: 'checkbox', checked: c.recruteur, onchange: function (e) { regler({ recruteur: e.target.checked, recruteur_structure: struct.value.trim() }, e.target.checked ? 'Recruteur vérifié' : 'Recruteur retiré'); } }), 'Recruteur vérifié'), struct));
    var acc = el('div', null, el('p', { class: 'cba-sub' }, 'Chargement des accès…'));
    add(w, el('h4', { class: 'bclA-h' }, 'Accès'), acc);
    db(function (x) { return x.from('cloud_acces').select('*').eq('user_id', c.user_id).order('cree_le', { ascending: false }); }).then(function (l) {
      acc.innerHTML = '';
      if (!l || !l.length) { add(acc, el('p', { class: 'cba-sub' }, 'Aucun accès.')); return; }
      l.forEach(function (a) {
        var fin = el('input', { class: 'cba-in', type: 'date', value: a.fin ? String(a.fin).slice(0, 10) : '', style: 'max-width:160px' });
        var qo = el('input', { class: 'cba-in', type: 'number', min: '0', value: Math.round(a.quota / GO * 10) / 10, style: 'max-width:100px' });
        function maj(ch, m) { db(function (x) { return x.from('cloud_acces').update(ch).eq('id', a.id); }).then(function () { toast(m || 'Accès modifié'); charger(); }, err); }
        add(acc, el('div', { class: 'bclA-row bclA-acc' }, el('b', null, a.source + (a.offre ? ' · ' + a.offre : '')), el('span', { class: 'cba-sub' }, 'depuis ' + dateFr(a.debut) + (a.montant ? ' · ' + eur(a.montant) : '') + (a.code ? ' · code ' + a.code : '') + ' · ' + a.statut),
          el('label', null, 'Go ', qo), el('label', null, 'Fin ', fin),
          el('button', { type: 'button', class: 'cba-btn sm', onclick: function () { maj({ quota: Math.round(Number(qo.value) * GO), fin: fin.value ? new Date(fin.value + 'T23:59:59').toISOString() : null }); } }, 'Enregistrer'),
          a.statut === 'actif' ? el('button', { type: 'button', class: 'cba-btn sm', onclick: function () { maj({ statut: 'suspendu' }, 'Accès suspendu'); } }, 'Suspendre') : el('button', { type: 'button', class: 'cba-btn sm', onclick: function () { maj({ statut: 'actif' }, 'Accès réactivé'); } }, 'Réactiver'),
          a.statut !== 'revoque' ? el('button', { type: 'button', class: 'cba-btn sm dan', onclick: function () { if (confirm('Révoquer cet accès ? (Un abonnement Stripe se résilie dans Stripe.)')) maj({ statut: 'revoque' }, 'Accès révoqué'); } }, 'Révoquer') : null));
      });
    }, err);
    var gros = el('div');
    add(w, el('h4', { class: 'bclA-h' }, 'Les plus gros fichiers (type et taille seulement)'), gros);
    rpc('cloud_admin_gros', { p_user: c.user_id }).then(function (l) { add(gros, el('ul', { class: 'bclA-ul' }, (l || []).map(function (f) { return el('li', null, f.categorie + ' · ' + f.mime + ' · ' + taille(f.taille) + ' · ' + dateFr(f.cree_le) + (f.corbeille ? ' · corbeille' : '')); }))); }, function () {});
    return w;
  }

  // ---------- codes promo et packs club ----------
  function codes() {
    var w = el('div');
    var cd = el('input', { class: 'cba-in', placeholder: 'NOEL-2026', 'aria-label': 'Code', style: 'text-transform:uppercase' });
    var go = el('input', { class: 'cba-in', type: 'number', min: '1', value: '25', style: 'max-width:100px' });
    var jr = el('input', { class: 'cba-in', type: 'number', min: '1', value: '30', style: 'max-width:100px' });
    var mx = el('input', { class: 'cba-in', type: 'number', min: '1', value: '100', style: 'max-width:100px' });
    var fn = el('input', { class: 'cba-in', type: 'date', style: 'max-width:160px' });
    add(w, el('div', { class: 'bclA-box' }, el('b', null, 'Nouveau code promo'), el('div', { class: 'bclA-row' }, cd, el('label', null, 'Go ', go), el('label', null, 'Durée (jours) ', jr), el('label', null, 'Utilisations ', mx), el('label', null, 'Valable jusqu’au ', fn),
      el('button', { type: 'button', class: 'cba-btn pri', onclick: function () {
        var code = cd.value.trim().toUpperCase().replace(/\s+/g, '-');
        db(function (c) { return c.from('cloud_codes').insert({ code: code, type: 'promo', quota: Math.round(Number(go.value) * GO), duree_jours: Number(jr.value) || null, max_utilisations: Number(mx.value) || 1, fin: fn.value ? new Date(fn.value + 'T23:59:59').toISOString() : null }); })
          .then(function () { toast('Code ' + code + ' créé'); charger(); }, function (e) { err(/check|cloud_codes_code/.test(e.message) ? { message: 'Code : 4 à 32 lettres, chiffres ou tirets.' } : e); });
      } }, 'Créer'))));
    var nm = el('input', { class: 'cba-in', placeholder: 'Nom du club', 'aria-label': 'Club' });
    var pl = el('input', { class: 'cba-in', type: 'number', min: '1', value: '25', style: 'max-width:100px' });
    var qm = el('input', { class: 'cba-in', type: 'number', min: '1', value: '25', style: 'max-width:100px' });
    var fc = el('input', { class: 'cba-in', type: 'date', style: 'max-width:160px' });
    var mt = el('input', { class: 'cba-in', type: 'number', min: '0', step: '0.01', placeholder: 'montant €', style: 'max-width:120px' });
    add(w, el('div', { class: 'bclA-box' }, el('b', null, 'Nouveau pack club (abonnement collectif)'), el('p', { class: 'cba-sub' }, 'Un code est créé pour le club : chaque joueur le saisit dans BE+ Cloud, dans la limite des places. Réglé par devis et facture (montant noté pour les revenus).'),
      el('div', { class: 'bclA-row' }, nm, el('label', null, 'Places ', pl), el('label', null, 'Go par joueur ', qm), el('label', null, 'Fin ', fc), mt,
        el('button', { type: 'button', class: 'cba-btn pri', onclick: function () {
          if (nm.value.trim().length < 2) { nm.focus(); return; }
          db(function (c) { return c.from('cloud_clubs').insert({ nom: nm.value.trim(), places: Number(pl.value) || 1, quota_membre: Math.round(Number(qm.value) * GO), fin: fc.value ? new Date(fc.value + 'T23:59:59').toISOString() : null, montant: Number(mt.value) || null }).select('id').single(); }).then(function (r) {
            var code = 'CLUB-' + nm.value.trim().toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Z0-9]+/g, '').slice(0, 12) + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
            return db(function (c) { return c.from('cloud_codes').insert({ code: code, type: 'club', club_id: r.id, max_utilisations: Number(pl.value) || 1 }); }).then(function () { toast('Pack créé. Code à donner au club : ' + code); charger(); });
          }).catch(err);
        } }, 'Créer le pack'))));
    add(w, el('h4', { class: 'bclA-h' }, 'Codes'));
    add(w, el('ul', { class: 'bclA-ul' }, (S.codes || []).map(function (k) {
      var club = (S.clubs || []).find(function (c) { return c.id === k.club_id; });
      return el('li', pick(null, 'code cloud', k.code, k.code), el('b', null, k.code), ' · ' + (k.type === 'club' ? 'pack ' + (club ? club.nom : '') : taille(k.quota) + (k.duree_jours ? (LOC === 'en-GB' ? ' for ' + k.duree_jours + ' d' : ' pendant ' + k.duree_jours + ' j') : '')) + ' · ' + k.utilisations + '/' + k.max_utilisations + (LOC === 'en-GB' ? ' used' : ' utilisé(s)') + (k.fin ? ' · jusqu’au ' + dateFr(k.fin) : '') + (k.actif ? '' : ' · désactivé') + ' ',
        el('button', { type: 'button', class: 'cba-btn sm', onclick: function () { db(function (c) { return c.from('cloud_codes').update({ actif: !k.actif }).eq('code', k.code); }).then(charger, err); } }, k.actif ? 'Désactiver' : 'Réactiver'));
    })));
    add(w, el('h4', { class: 'bclA-h' }, 'Packs club'));
    add(w, el('ul', { class: 'bclA-ul' }, (S.clubs || []).map(function (c) {
      return el('li', pick(null, 'pack cloud', c.id, c.nom), el('b', null, c.nom), ' · ' + c.places + (LOC === 'en-GB' ? ' places · ' + taille(c.quota_membre) + ' per player' + (c.fin ? ' · until ' + dateFr(c.fin) : '') : ' places · ' + taille(c.quota_membre) + ' par joueur' + (c.fin ? ' · jusqu’au ' + dateFr(c.fin) : '')) + (c.montant ? ' · ' + eur(c.montant) : '') + ' · ' + c.statut + ' ',
        el('button', { type: 'button', class: 'cba-btn sm', onclick: function () { db(function (x) { return x.from('cloud_clubs').update({ statut: c.statut === 'actif' ? 'suspendu' : 'actif' }).eq('id', c.id); }).then(charger, err); } }, c.statut === 'actif' ? 'Suspendre' : 'Réactiver'));
    })));
    return w;
  }

  // ---------- signalements ----------
  function signalements() {
    var w = el('div'), l = S.signal || [];
    if (!l.length) { add(w, el('p', { class: 'cba-sub' }, 'Aucun signalement.')); return w; }
    l.forEach(function (s) {
      add(w, el('div', pick({ class: 'bclA-box bclA-sig' }, 'signalement cloud', s.id, 'Signalement du ' + dateFr(s.cree_le)), el('b', null, dateFr(s.cree_le) + ' · ' + s.statut), el('p', null, s.motif),
        el('div', { class: 'bclA-row' },
          el('button', { type: 'button', class: 'cba-btn sm', onclick: function () { window.CasaAuth.appel('cloud', { action: 'lire', id: s.fichier_id }).then(function (r) { window.open(r.url, '_blank', 'noopener'); }, err); } }, 'Voir le fichier'),
          s.statut === 'ouvert' ? el('button', { type: 'button', class: 'cba-btn sm dan', onclick: function () { var m = prompt('Motif du retrait (noté au journal du propriétaire) :'); if (m == null) return; window.CasaAuth.appel('cloud', { action: 'admin-effacer', id: s.fichier_id, motif: m }).then(function () { return db(function (c) { return c.from('cloud_signalements').update({ statut: 'traite' }).eq('fichier_id', s.fichier_id); }); }).then(function () { toast('Fichier retiré'); charger(); }, err); } }, 'Retirer le fichier') : null,
          s.statut === 'ouvert' ? el('button', { type: 'button', class: 'cba-btn sm', onclick: function () { db(function (c) { return c.from('cloud_signalements').update({ statut: 'rejete' }).eq('id', s.id); }).then(function () { toast('Signalement classé'); charger(); }, err); } }, 'Classer sans suite') : null)));
    });
    return w;
  }

  // ---------- incidents ----------
  function incidents() {
    var w = el('div'), l = S.incidents || [];
    if (!l.length) { add(w, el('p', { class: 'cba-sub' }, 'Aucun incident. Les erreurs techniques de la fonction « cloud » (stockage injoignable, clé refusée…) s’affichent ici.')); return w; }
    add(w, el('ul', { class: 'bclA-ul' }, l.map(function (i) {
      return el('li', pick(null, 'incident cloud', i.id, i.action || 'Incident'), el('b', null, new Date(i.le).toLocaleString(LOC)), ' · ' + (i.action || '') + ' · ' + (i.message || '') + ' · ' + i.statut + ' ',
        i.statut === 'ouvert' ? el('button', { type: 'button', class: 'cba-btn sm', onclick: function () { db(function (c) { return c.from('cloud_incidents').update({ statut: 'resolu' }).eq('id', i.id); }).then(charger, err); } }, 'Résolu') : null);
    })));
    return w;
  }

  // ---------- réglages ----------
  function reglages() {
    var r = (S.stats && S.stats.reglages) || {}, w = el('div'), c = {};
    function ch(k, l, attrs) { c[k] = el('input', Object.assign({ class: 'cba-in', type: 'number', value: r[k] != null ? r[k] : '', style: 'max-width:140px' }, attrs || {})); return el('label', { class: 'bclA-f' }, el('span', null, l), c[k]); }
    add(w, el('div', { class: 'bclA-row' }, ch('essai_go', 'Essai gratuit : capacité (Go)', { step: '0.5', min: '0' }), ch('essai_jours', 'Essai gratuit : durée (jours)', { min: '1' }), ch('corbeille_jours', 'Corbeille vidée après (jours)', { min: '1' }),
      ch('lien_heures_max', 'Lien temporaire : durée max. (heures)', { min: '1', max: '168' }), ch('cout_go_mois', 'Coût du stockage ($ par Go et par mois)', { step: '0.0001', min: '0' }), ch('cout_operations_mois', 'Autres coûts fixes ($ / mois)', { step: '0.01', min: '0' })));
    add(w, el('button', { type: 'button', class: 'cba-btn pri', onclick: function () {
      var o = { maj_le: new Date().toISOString() }; Object.keys(c).forEach(function (k) { o[k] = Number(c[k].value); });
      db(function (x) { return x.from('cloud_reglages').update(o).eq('id', 1); }).then(function () { toast('Réglages enregistrés'); charger(); }, err);
    } }, 'Enregistrer'));
    add(w, el('p', { class: 'cba-sub' }, 'Les offres et leurs prix se règlent dans Contenus du site › « BE+ Cloud : offres ».'));
    return w;
  }

  if (!document.getElementById('bclA-css')) {
    var s = document.createElement('style'); s.id = 'bclA-css';
    s.textContent = [
      '.bclA-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:.6rem;margin:.6rem 0}',
      '.bclA-t{display:flex;flex-direction:column;gap:.1rem;border:1px solid var(--line,#d3dedc);border-top:3px solid #f2b33d;padding:.7rem .8rem;background:var(--surface,#fff)}.bclA-t b{font:800 22px/1.1 "League Spartan",sans-serif}.bclA-t span{font-weight:600;font-size:13px}.bclA-t small{font-size:12px;opacity:.75}',
      '.bclA-row{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;margin:.4rem 0}.bclA-row label{display:flex;align-items:center;gap:.3rem;font-size:13px}.bclA-row .cba-in{width:auto;flex:1;min-width:120px}',
      '.bclA-l{display:flex;flex-direction:column;gap:.35rem;margin-top:.6rem}',
      '.bclA-c{border:1px solid var(--line,#d3dedc);background:var(--surface,#fff)}.bclA-c>summary{display:grid;grid-template-columns:minmax(0,1.6fr) 130px 120px minmax(0,1.4fr);gap:.6rem;align-items:center;padding:.6rem .8rem;cursor:pointer;list-style:none}.bclA-c>summary::-webkit-details-marker{display:none}',
      '@media(max-width:720px){.bclA-c>summary{grid-template-columns:1fr auto}.bclA-pb,.bclA-tags{grid-column:1/-1}}',
      '.bclA-n{font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.bclA-n small{font-weight:400;opacity:.7}.bclA-u{font-size:13px;text-align:right}',
      '.bclA-pb{display:block;height:6px;background:rgba(127,150,160,.3)}.bclA-pb u{display:block;height:100%;background:#f2b33d}',
      '.bclA-tags{display:flex;flex-wrap:wrap;gap:.25rem}.bclA-tags em{font-style:normal;font-size:11px;font-weight:700;text-transform:uppercase;background:#e6eef0;color:#10283a;padding:1px 6px}.bclA-tags em.bad{background:#b3412a;color:#fff}.bclA-tags em.off{opacity:.6}',
      '.bclA-d{padding:.4rem .8rem .9rem;border-top:1px solid var(--line,#d3dedc)}.bclA-h{font:800 13px/1.2 "League Spartan",sans-serif;text-transform:uppercase;margin:.8rem 0 .3rem}',
      '.bclA-acc{border-top:1px dashed var(--line,#d3dedc);padding-top:.4rem}.bclA-chk{cursor:pointer}',
      '.bclA-ul{margin:.3rem 0;padding-left:1.1rem;display:flex;flex-direction:column;gap:.35rem;font-size:14px}',
      '.bclA-box{border:1px solid var(--line,#d3dedc);border-left:3px solid #f2b33d;background:var(--surface,#fff);padding:.7rem .8rem;margin:.6rem 0}.bclA-box p{margin:.3rem 0}',
      '.bclA-tabs{display:flex;flex-wrap:wrap;gap:.35rem;margin:.4rem 0 .8rem}',
      '.bclA-f{display:flex;flex-direction:column;gap:.2rem;font-size:13px;font-weight:600}'
    ].join('\n');
    document.head.appendChild(s);
  }

  window.CasaCloudAdmin = { monter: monter, recharger: charger };
})();
