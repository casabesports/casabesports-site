/* Casa Besports · Analyse vidéo Pro (clubs, coachs, éducateurs).
   Espace unique : la rubrique Vidéos (bloc #analyse-video, lien #/videos/analyse). Ce n'est plus un mode de Ma compo AR.
   On choisit la discipline (terrain et actions adaptés), on dépose une vidéo de match ou d'entraînement :
   lecture image par image, ralenti, boucle A-B et séquences, dessins (flèche, course, cercle, projecteur, zone, trait),
   actions marquées avec numéro de joueur et position sur le terrain, rapport (anneaux, cartes, joueurs, chronologie),
   fiche d'analyse imprimable (PDF), montage des temps forts et questions calculées à partir des actions marquées.
   Tout se passe dans le navigateur : la vidéo n'est envoyée nulle part.
   Sans abonnement « Analyse vidéo Pro » : essai gratuit sur les 5 premières minutes de la vidéo.
   Ouverture : window.CasaAnalyse.open({ pro, sport, offre }) depuis js/app.js (openAnalyse). */
(function () {
  'use strict';
  var TROPHEE = '<svg viewBox="0 0 24 24" width="1.15em" height="1.15em" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true" style="flex:none;vertical-align:-.2em"><path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3"/><path d="M12 14v4M8 20h8"/></svg>'; // pictogramme trophée (badge « Pro actif »)
  var ESSAI = 300; // secondes analysables sans abonnement
  var GOLD = '#f2b33d', RED = '#e8505b', CYAN = '#5fd4ff';
  var COLORS = [['Or', GOLD], ['Rouge', RED], ['Cyan', CYAN], ['Blanc', '#ffffff']];
  var TOOLS = [['main', 'Lecture'], ['fleche', '➜ Flèche'], ['course', '⇢ Course'], ['cercle', '◯ Joueur'], ['projecteur', '◉ Projecteur'], ['zone', '▭ Zone'], ['trait', '✎ Trait']];

  /* ---------- Disciplines : terrain réel (mètres), actions et mots reconnus dans les questions ----------
     Ids communs pour le rapport : but (réussi), tir (tentative manquée), recup, perte, faute, cpa, fort, note. */
  var R = { but: /\bbut|\bbuts|marque|essai|panier|point gagn|point marqu/, tir: /\btir|frappe|shoot|tente|manque/, occasion: /occasion|danger|franchiss/, recup: /recup|recuper|interception|gagn|rebond|defense reussie/,
    perte: /perte|perdu|perd|deposs|faute directe|point perdu|en avant/, faute: /faute|carton|sanction|exclusion|2 min|penalite concedee|double faute/, cpa: /corner|coup franc|coup de pied|arrete|touche|penalty|cpa|melee|lancer franc|jet de 7/,
    fort: /temps fort|bonne sequence|belle action/, note: /\bnote|remarque|commentaire/, arret: /arret|parade/, ace: /\bace/, contre: /\bcontre\b/, plaquage: /plaquage|plaque/,
    depart: /depart/, passage: /passage|split|tour/, arrivee: /arrivee|chrono final|temps final/, tech: /technique|appui|foulee|posture/,
    passe: /\bpasses? reussies?|\bpasses?\b/, passeko: /passes? (manquee|ratee|perdue)s?/, sprint: /sprint|effort intense|effort|course haute/,
    tirc: /cadre/, passed: /decisive/, but3: /3 pts|3 points|trois points/, lfko: /lancers? francs? manque/, rebo: /rebonds? off/, rebd: /rebonds? def/ };
  function A(id, label) { return [id, label, R[id] || /$^/]; }
  var DISC = {
    football: { label: 'Football', len: 105, wid: 68, surf: 'herbe', n: 18, mi: 'Mi-temps', eff: ['but', 'tir', 'Efficacité devant le but'],
      actions: [A('but', 'But'), A('tir', 'Tir manqué'), A('occasion', 'Occasion'), A('recup', 'Récupération'), A('perte', 'Perte de balle'), A('faute', 'Faute'), A('cpa', 'Coup de pied arrêté'), A('fort', 'Temps fort'), A('note', 'Note')] },
    rugby: { label: 'Rugby', len: 120, wid: 70, surf: 'herbe', n: 23, mi: 'Mi-temps', eff: ['but', 'occasion', 'Franchissements conclus'],
      actions: [A('but', 'Essai'), A('occasion', 'Franchissement'), A('cpa', 'Mêlée / touche'), A('plaquage', 'Plaquage réussi'), A('recup', 'Ballon gagné'), A('perte', 'En-avant / perte'), A('faute', 'Pénalité concédée'), A('fort', 'Temps fort'), A('note', 'Note')] },
    basket: { label: 'Basket', len: 28, wid: 15, surf: 'parquet', n: 15, mi: 'Mi-temps', eff: ['but', 'tir', 'Adresse aux tirs'],
      actions: [A('but', 'Panier'), A('tir', 'Tir manqué'), A('cpa', 'Lancer franc'), A('recup', 'Rebond / interception'), A('perte', 'Balle perdue'), A('faute', 'Faute'), A('fort', 'Temps fort'), A('note', 'Note')] },
    hand: { label: 'Handball', len: 40, wid: 20, surf: 'salle', n: 16, mi: 'Mi-temps', eff: ['but', 'tir', 'Efficacité aux tirs'],
      actions: [A('but', 'But'), A('tir', 'Tir manqué'), A('arret', 'Arrêt du gardien'), A('recup', 'Récupération'), A('perte', 'Perte de balle'), A('faute', '2 min / faute'), A('cpa', 'Jet de 7 m'), A('fort', 'Temps fort'), A('note', 'Note')] },
    volley: { label: 'Volley', len: 18, wid: 9, surf: 'volley', n: 14, mi: null, eff: ['but', 'tir', 'Efficacité en attaque'],
      actions: [A('but', 'Point marqué'), A('tir', 'Attaque manquée'), A('ace', 'Ace'), A('contre', 'Contre'), A('recup', 'Défense réussie'), A('perte', 'Point perdu'), A('faute', 'Faute de service'), A('fort', 'Temps fort'), A('note', 'Note')] },
    waterpolo: { label: 'Water-polo', len: 30, wid: 20, surf: 'eau', n: 13, mi: 'Mi-temps', eff: ['but', 'tir', 'Efficacité aux tirs'],
      actions: [A('but', 'But'), A('tir', 'Tir manqué'), A('arret', 'Arrêt du gardien'), A('recup', 'Récupération'), A('perte', 'Perte de balle'), A('faute', 'Exclusion'), A('cpa', 'Penalty'), A('fort', 'Temps fort'), A('note', 'Note')] },
    tennis: { label: 'Tennis', len: 36.6, wid: 18.3, surf: 'tennis', n: 2, mi: null, eff: ['but', 'perte', 'Coups gagnants / fautes directes'],
      actions: [A('but', 'Coup gagnant'), A('ace', 'Ace'), A('perte', 'Faute directe'), A('faute', 'Double faute'), A('recup', 'Point gagné en défense'), A('fort', 'Temps fort'), A('note', 'Note')] },
    roller: { label: 'Roller hockey', len: 40, wid: 20, surf: 'roller', n: 14, mi: 'Mi-temps', eff: ['but', 'tir', 'Efficacité aux tirs'],
      actions: [A('but', 'But'), A('tir', 'Tir manqué'), A('arret', 'Arrêt du gardien'), A('recup', 'Récupération'), A('perte', 'Perte du palet'), A('faute', 'Pénalité'), A('fort', 'Temps fort'), A('note', 'Note')] },
    athle: { label: 'Athlétisme', len: 176, wid: 92, surf: 'piste', n: 8, mi: null, solo: true, noPlace: true,
      actions: [A('depart', 'Départ'), A('passage', 'Temps de passage'), A('arrivee', 'Arrivée'), A('tech', 'Point technique'), A('note', 'Note')] }
  };
  // Statistiques de match (2026-12-15) : possession chronométrée, passes, efforts intenses pour les sports de ballon collectifs
  ['football', 'rugby', 'basket', 'hand', 'waterpolo', 'roller'].forEach(function (k) {
    var d = DISC[k]; d.poss = true;
    d.actions.splice(d.actions.length - 1, 0, A('passe', 'Passe réussie'), A('passeko', 'Passe manquée'), A('sprint', 'Effort intense'));
  });
  /* Statistiques avancées (2026-12-17) : actions supplémentaires nécessaires aux calculs documentés (voir « Méthodes de calcul » du rapport).
     Les ids existants ne changent pas : les analyses déjà enregistrées restent lisibles. */
  (function () {
    var f = DISC.football.actions, b = DISC.basket.actions, at = function (L, id) { for (var i = 0; i < L.length; i++) if (L[i][0] === id) return i; return L.length - 1; };
    f.splice(at(f, 'tir') + 1, 0, A('tirc', 'Tir cadré arrêté'));
    f.splice(at(f, 'passeko') + 1, 0, A('passed', 'Passe décisive'));
    b[at(b, 'but')] = A('but', 'Panier à 2 pts'); b[at(b, 'tir')] = A('tir', 'Tir à 2 pts manqué'); b[at(b, 'cpa')] = A('cpa', 'Lancer franc réussi'); b[at(b, 'recup')] = A('recup', 'Interception');
    b.splice(at(b, 'tir') + 1, 0, A('but3', 'Panier à 3 pts'), A('tir3', 'Tir à 3 pts manqué'));
    b.splice(at(b, 'cpa') + 1, 0, A('lfko', 'Lancer franc manqué'), A('rebo', 'Rebond offensif'), A('rebd', 'Rebond défensif'));
    b.splice(at(b, 'passeko') + 1, 0, A('passed', 'Passe décisive'), A('contre', 'Contre'));
  })();
  var ORDER = ['football', 'rugby', 'basket', 'hand', 'volley', 'waterpolo', 'tennis', 'roller', 'athle'];
  var SPORT_OF = { football: 'football', foot: 'football', rugby: 'rugby', basket: 'basket', basketball: 'basket', handball: 'hand', hand: 'hand', volley: 'volley', 'volley-ball': 'volley', 'water-polo': 'waterpolo', waterpolo: 'waterpolo', tennis: 'tennis', 'roller hockey': 'roller', roller: 'roller', 'rink hockey': 'roller', athletisme: 'athle', 'athlétisme': 'athle', 'course à pied': 'athle' };

  function el(tag, attrs, html) { var e = document.createElement(tag); if (attrs) for (var k in attrs) { if (k === 'style') e.style.cssText = attrs[k]; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]); else e.setAttribute(k, attrs[k]); } if (html != null) e.innerHTML = html; return e; }
  function btn(label, fn, primary, title) { var b = el('button', { type: 'button', class: 'av-btn' + (primary ? ' av-primary' : ''), onclick: fn }, label); if (title) b.title = title; return b; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fmt(t) { t = Math.max(0, Math.floor(t || 0)); var h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = t % 60; return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (s < 10 ? '0' : '') + s; }
  function fmtC(t) { t = Math.max(0, t || 0); var m = Math.floor(t / 60), s = t - m * 60; return (m ? m + ':' + (s < 10 ? '0' : '') : '') + s.toFixed(2).replace('.', ',') + (m ? '' : ' s'); }
  // pluriel simple du premier mot (« perte de balle » → « pertes de balle »)
  function pl(w) { return String(w).toLowerCase().split(' / ')[0].replace(/^(\S+)/, function (x) { return /[sx]$/.test(x) ? x : x + 's'; }); }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, ' '); }
  var LS = { get: function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };

  /* ---------- Terrains (SVG, attaque de gauche à droite) ---------- */
  var SURF = { herbe: ['#1f5a3a', '#236444'], parquet: ['#8a5a32', '#93613a'], salle: ['#2f5f8a', '#2f5f8a'], volley: ['#c4703a', '#c4703a'], eau: ['#1f6f9a', '#237aa8'], tennis: ['#2b5f93', '#2b5f93'], roller: ['#3b4f63', '#3b4f63'], piste: ['#a4432f', '#a4432f'] };
  function lines(key) {
    var L = '', ln = function (s) { L += s; };
    if (key === 'football') {
      ln('<rect class="ln" x="0" y="0" width="105" height="68"/><line class="ln" x1="52.5" y1="0" x2="52.5" y2="68"/><circle class="ln" cx="52.5" cy="34" r="9.15"/><circle cx="52.5" cy="34" r=".5" fill="#fff"/>');
      ln('<rect class="ln" x="0" y="13.84" width="16.5" height="40.32"/><rect class="ln" x="88.5" y="13.84" width="16.5" height="40.32"/><rect class="ln" x="0" y="24.84" width="5.5" height="18.32"/><rect class="ln" x="99.5" y="24.84" width="5.5" height="18.32"/>');
      ln('<path class="ln" d="M16.5 26.7A9.15 9.15 0 0 1 16.5 41.3M88.5 26.7A9.15 9.15 0 0 0 88.5 41.3"/><rect class="gl" x="-1.6" y="30.34" width="1.6" height="7.32"/><rect class="gl" x="105" y="30.34" width="1.6" height="7.32"/>');
    } else if (key === 'rugby') {
      ln('<rect x="0" y="0" width="10" height="70" fill="rgba(255,255,255,.07)"/><rect x="110" y="0" width="10" height="70" fill="rgba(255,255,255,.07)"/><rect class="ln" x="0" y="0" width="120" height="70"/>');
      [10, 32, 60, 88, 110].forEach(function (x) { ln('<line class="ln" x1="' + x + '" y1="0" x2="' + x + '" y2="70"/>'); });
      [50, 70, 15, 105].forEach(function (x) { ln('<line class="ln dash" x1="' + x + '" y1="0" x2="' + x + '" y2="70"/>'); });
      [5, 15, 55, 65].forEach(function (y) { ln('<line class="ln dash" x1="10" y1="' + y + '" x2="110" y2="' + y + '"/>'); });
      ln('<line class="gl2" x1="10" y1="32.2" x2="10" y2="37.8"/><line class="gl2" x1="110" y1="32.2" x2="110" y2="37.8"/>');
    } else if (key === 'basket') {
      ln('<rect class="ln" x="0" y="0" width="28" height="15"/><line class="ln" x1="14" y1="0" x2="14" y2="15"/><circle class="ln" cx="14" cy="7.5" r="1.8"/>');
      ln('<rect class="ln" x="0" y="5.05" width="5.8" height="4.9" fill="rgba(16,40,58,.35)"/><rect class="ln" x="22.2" y="5.05" width="5.8" height="4.9" fill="rgba(16,40,58,.35)"/><circle class="ln" cx="5.8" cy="7.5" r="1.8"/><circle class="ln" cx="22.2" cy="7.5" r="1.8"/>');
      ln('<path class="ln" d="M0 .9H2.99A6.75 6.75 0 0 1 2.99 14.1H0M28 .9H25.01A6.75 6.75 0 0 0 25.01 14.1H28"/><circle class="gl2c" cx="1.575" cy="7.5" r=".3"/><circle class="gl2c" cx="26.425" cy="7.5" r=".3"/>');
    } else if (key === 'hand' || key === 'roller') {
      if (key === 'roller') ln('<rect class="ln" x="0" y="0" width="40" height="20" rx="3"/><line class="ln" x1="20" y1="0" x2="20" y2="20"/><circle class="ln" cx="20" cy="10" r="3"/><line class="ln" x1="3" y1="0.5" x2="3" y2="19.5"/><line class="ln" x1="37" y1="0.5" x2="37" y2="19.5"/><path class="ln" d="M3 7.5A2.5 2.5 0 0 1 3 12.5M37 7.5A2.5 2.5 0 0 0 37 12.5" fill="rgba(95,212,255,.18)"/><rect class="gl" x="2" y="8.95" width="1" height="2.1"/><rect class="gl" x="37" y="8.95" width="1" height="2.1"/>');
      else {
        ln('<rect class="ln" x="0" y="0" width="40" height="20"/><line class="ln" x1="20" y1="0" x2="20" y2="20"/>');
        ln('<path class="ln" d="M0 2.5A6 6 0 0 1 6 8.5V11.5A6 6 0 0 1 0 17.5" fill="rgba(255,255,255,.08)"/><path class="ln" d="M40 2.5A6 6 0 0 0 34 8.5V11.5A6 6 0 0 0 40 17.5" fill="rgba(255,255,255,.08)"/>');
        ln('<path class="ln dash" d="M0 -0.5A9 9 0 0 1 9 8.5V11.5A9 9 0 0 1 0 20.5M40 -0.5A9 9 0 0 0 31 8.5V11.5A9 9 0 0 0 40 20.5" style="clip-path:inset(0)"/><line class="ln" x1="7" y1="9.7" x2="7" y2="10.3"/><line class="ln" x1="33" y1="9.7" x2="33" y2="10.3"/><rect class="gl" x="-1" y="8.5" width="1" height="3"/><rect class="gl" x="40" y="8.5" width="1" height="3"/>');
      }
    } else if (key === 'volley') {
      ln('<rect class="ln" x="0" y="0" width="18" height="9"/><line class="ln" x1="6" y1="0" x2="6" y2="9"/><line class="ln" x1="12" y1="0" x2="12" y2="9"/><line x1="9" y1="-.6" x2="9" y2="9.6" stroke="#fff" stroke-width=".22"/>');
    } else if (key === 'waterpolo') {
      ln('<rect class="ln" x="0" y="0" width="30" height="20"/>');
      [[2, '#e8505b'], [5, '#f2d23d'], [15, '#ffffff'], [25, '#f2d23d'], [28, '#e8505b']].forEach(function (x) { ln('<line x1="' + x[0] + '" y1="0" x2="' + x[0] + '" y2="20" stroke="' + x[1] + '" stroke-width=".18" stroke-dasharray=".6 .5"/>'); });
      ln('<rect class="gl" x="-.8" y="8.5" width=".8" height="3"/><rect class="gl" x="30" y="8.5" width=".8" height="3"/>');
    } else if (key === 'tennis') {
      ln('<rect x="6.4" y="3.66" width="23.77" height="10.97" fill="#2f6fae"/><rect class="ln" x="6.4" y="3.66" width="23.77" height="10.97"/><line class="ln" x1="6.4" y1="5.03" x2="30.17" y2="5.03"/><line class="ln" x1="6.4" y1="13.26" x2="30.17" y2="13.26"/>');
      ln('<line class="ln" x1="11.89" y1="5.03" x2="11.89" y2="13.26"/><line class="ln" x1="24.68" y1="5.03" x2="24.68" y2="13.26"/><line class="ln" x1="11.89" y1="9.15" x2="24.68" y2="9.15"/><line x1="18.29" y1="3" x2="18.29" y2="15.3" stroke="#fff" stroke-width=".2"/>');
    } else if (key === 'athle') {
      // piste de 400 m : lignes droites 84,39 m, virages de rayon 36,5 m, 8 couloirs de 1,22 m
      var cx1 = 45.8, cx2 = 130.2, cy = 46;
      ln('<path d="M' + cx1 + ' ' + (cy - 36.5) + 'H' + cx2 + 'A36.5 36.5 0 0 1 ' + cx2 + ' ' + (cy + 36.5) + 'H' + cx1 + 'A36.5 36.5 0 0 1 ' + cx1 + ' ' + (cy - 36.5) + 'Z" fill="#1f5a3a"/>');
      for (var i = 0; i <= 8; i++) { var r = 36.5 + i * 1.22; ln('<path class="ln thin" d="M' + cx1 + ' ' + (cy - r) + 'H' + cx2 + 'A' + r + ' ' + r + ' 0 0 1 ' + cx2 + ' ' + (cy + r) + 'H' + cx1 + 'A' + r + ' ' + r + ' 0 0 1 ' + cx1 + ' ' + (cy - r) + 'Z"/>'); }
      ln('<line class="ln" x1="' + cx2 + '" y1="' + (cy + 36.5) + '" x2="' + cx2 + '" y2="' + (cy + 46.3) + '"/>');
    }
    return L;
  }
  // part : 'full' | 'right' (moitié offensive) | 'left' (notre moitié)
  function terrainSvg(key, evts, o) {
    o = o || {}; var D = DISC[key] || DISC.football, mg = key === 'athle' || key === 'tennis' ? 0 : Math.max(1.2, D.len * 0.025);
    var x0 = -mg, w = D.len + mg * 2;
    if (o.part === 'right') { x0 = D.len / 2 - mg * 0.5; w = D.len / 2 + mg * 1.5; } else if (o.part === 'left') { w = D.len / 2 + mg * 1.5; }
    var s = SURF[D.surf] || SURF.herbe, sw = Math.max(0.12, D.len / 260);
    var bg = '<rect x="' + (-mg) + '" y="' + (-mg) + '" width="' + (D.len + mg * 2) + '" height="' + (D.wid + mg * 2) + '" fill="' + s[0] + '"/>';
    if (s[0] !== s[1]) for (var i = 0; i < 12; i += 2) bg += '<rect x="' + (D.len / 12 * i) + '" y="0" width="' + (D.len / 12) + '" height="' + D.wid + '" fill="' + s[1] + '"/>';
    if (key === 'tennis') bg = '<rect x="0" y="0" width="36.6" height="18.3" fill="#3f7a4f"/>';
    if (key === 'athle') bg = '<rect x="0" y="0" width="176" height="92" fill="#0f3550"/><path d="M45.8 0H130.2A46 46 0 0 1 130.2 92H45.8A46 46 0 0 1 45.8 0Z" fill="#a4432f"/>';
    var pts = '';
    (evts || []).forEach(function (e) { if (e.x == null) return; var c = PCOL[e.type] || '#fff', big = e.type === 'but', r = D.len / (big ? 48 : 64); pts += '<circle cx="' + (e.x * D.len).toFixed(2) + '" cy="' + (e.y * D.wid).toFixed(2) + '" r="' + r.toFixed(2) + '" fill="' + (e.type === 'tir' ? 'none' : c) + '" stroke="' + (e.team === 'adv' && e.type !== 'tir' ? '#0b1d2b' : c) + '" stroke-width="' + (sw * 1.6).toFixed(2) + '"/>'; });
    var arrow = o.arrow === false || D.solo ? '' : '<text x="' + (D.len * 0.75) + '" y="' + (D.wid + mg * 0.72) + '" fill="rgba(255,255,255,.7)" font-size="' + (mg * 0.62).toFixed(2) + '" text-anchor="middle" font-family="League Spartan,sans-serif" font-weight="700" letter-spacing=".08em">NOTRE ATTAQUE →</text>';
    var vb = (key === 'athle' || key === 'tennis' ? '0 0 ' + D.len + ' ' + D.wid : x0 + ' ' + (-mg) + ' ' + w + ' ' + (D.wid + mg * 2));
    var st = '<style>.ln{fill:none;stroke:rgba(255,255,255,.85);stroke-width:' + sw.toFixed(2) + '}.ln.thin{stroke-width:' + (sw * 0.5).toFixed(2) + ';stroke:rgba(255,255,255,.6)}.ln.dash{stroke-dasharray:' + (sw * 6).toFixed(2) + ' ' + (sw * 5).toFixed(2) + ';stroke:rgba(255,255,255,.55)}.gl{fill:#fff}.gl2{stroke:#fff;stroke-width:' + (sw * 2.4).toFixed(2) + '}.gl2c{fill:none;stroke:#f2b33d;stroke-width:' + (sw * 1.2).toFixed(2) + '}</style>';
    var w0 = el('div', {}, '<svg class="av-pitch" viewBox="' + vb + '" role="img" aria-label="' + esc(o.label || D.label) + '">' + st + bg + lines(key) + pts + arrow + '</svg>');
    return w0.firstChild;
  }
  var PCOL = { but: GOLD, tir: '#ffffff', occasion: CYAN, recup: '#4fbf86', perte: RED, faute: '#c98bff', cpa: '#9aa6b4', fort: GOLD, arret: '#4fbf86', ace: GOLD, contre: CYAN, plaquage: '#4fbf86', passe: '#8ecae6', passeko: '#e07a5f', sprint: '#f28c4e', tirc: '#d8e2ec', passed: '#ffd37a', but3: '#ffcf5c', tir3: '#ffffff', lfko: '#e07a5f', rebo: '#4fbf86', rebd: '#3a9d6e' };

  /* ---------- Styles : fond photo du Mont-Saint-Michel à marée haute (assets/analyse/), thème BE+ (bleu nuit, or, League Spartan), angles droits ---------- */
  function css() {
    if (document.getElementById('cbav-css')) return;
    var SP = '"League Spartan","Arial Black",system-ui,sans-serif';
    var c = '#cbav{position:fixed;inset:0;z-index:9999;color:#f4efe2;font-family:"League Spartan",Mulish,system-ui,sans-serif;display:flex;flex-direction:column;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px);' +
        'background:linear-gradient(180deg,rgba(8,20,32,.55),rgba(8,20,32,.76)),#0b1d2b url(assets/analyse/fond-paysage.jpg) right 55%/cover no-repeat;overflow:hidden}' +
      '@media (max-aspect-ratio:3/4){#cbav{background-image:linear-gradient(180deg,rgba(8,20,32,.55),rgba(8,20,32,.76)),url(assets/analyse/fond-portrait.jpg);background-position:70% center}}' +
      '#cbav .av-sea,#cbav .av-horizon{display:none}' +
      '#cbav *{box-sizing:border-box}' +
      '#cbav .av-sea{position:absolute;left:0;right:0;bottom:0;height:46%;pointer-events:none;z-index:0;opacity:.9}' +
      '#cbav .av-sea svg{position:absolute;left:0;width:200%;height:100%}' +
      '#cbav .av-sea .w1{animation:avW 38s linear infinite}#cbav .av-sea .w2{animation:avW 26s linear infinite reverse}#cbav .av-sea .w3{animation:avW 60s linear infinite}' +
      '@keyframes avW{from{transform:translateX(0)}to{transform:translateX(-50%)}}' +
      '@media (prefers-reduced-motion:reduce){#cbav .av-sea svg{animation:none!important}}' +
      '#cbav .av-horizon{position:absolute;left:0;right:0;top:54%;height:1px;background:linear-gradient(90deg,transparent,rgba(242,179,61,.35),transparent);pointer-events:none}' +
      '#cbav .av-top{position:relative;z-index:2;display:flex;align-items:center;gap:.8rem;padding:.6rem 1rem;border-bottom:2px solid ' + GOLD + ';background:rgba(8,22,35,.72);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}' +
      '#cbav .av-logo{font:900 22px/1 ' + SP + ';letter-spacing:-.02em}#cbav .av-logo i{font-style:normal;color:' + GOLD + '}' +
      '#cbav .av-ttl{display:flex;flex-direction:column;gap:.15rem;min-width:0;flex:1}' +
      '#cbav .av-ttl b{font:800 17px/1.25 ' + SP + ';text-transform:uppercase;letter-spacing:.04em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      '#cbav .av-top{user-select:none;-webkit-user-select:none}#cbav .av-ttl span{font:600 11.5px/1.3 ' + SP + ';text-transform:uppercase;letter-spacing:.12em;color:#9fb3c6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      '#cbav .av-x{width:44px;height:44px;flex:none;border:1px solid rgba(255,255,255,.22);background:transparent;color:#fff;font-size:24px;line-height:1;cursor:pointer}' +
      '#cbav .av-x:hover{border-color:' + GOLD + ';color:' + GOLD + '}' +
      '#cbav .av-body{position:relative;z-index:1;flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch}' +
      '#cbav .av-wrap{padding:1rem;display:flex;flex-direction:column;gap:.8rem;max-width:1320px;margin:0 auto}' +
      '#cbav .av-grid{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(320px,1fr);gap:1rem;align-items:start}' +
      '#cbav .av-col{display:flex;flex-direction:column;gap:.7rem;min-width:0}' +
      '@media (max-width:980px){#cbav .av-grid{grid-template-columns:1fr}#cbav .av-grid>.av-col:first-child{display:contents}#cbav .av-grid .av-player{position:sticky;top:0;z-index:3;box-shadow:0 10px 24px rgba(0,0,0,.45)}}' +
      '#cbav .av-box{background:rgba(9,25,40,.78);border:1px solid #2a4c6c;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);padding:.9rem}' +
      '#cbav .av-box.gold{border-left:3px solid ' + GOLD + '}' +
      '#cbav .av-k{font:700 11.5px/1 ' + SP + ';text-transform:uppercase;letter-spacing:.14em;color:' + GOLD + ';margin:0 0 .5rem}' +
      '#cbav h2.av-h{margin:0;font:900 clamp(24px,4.2vw,40px)/1 ' + SP + ';text-transform:uppercase;letter-spacing:-.01em}#cbav h2.av-h em{font-style:normal;background:' + GOLD + ';color:#0b1d2b;padding:0 .25em}' +
      '#cbav .av-btn{min-height:42px;padding:0 .95rem;border:1px solid rgba(255,255,255,.24);background:rgba(255,255,255,.03);color:#f4efe2;font:700 13.5px/1 ' + SP + ';letter-spacing:.02em;cursor:pointer;border-radius:0;display:inline-flex;align-items:center;gap:.35rem}' +
      '#cbav .av-btn:hover{border-color:' + GOLD + '}' +
      '#cbav .av-btn[aria-pressed=true]{background:' + GOLD + ';border-color:' + GOLD + ';color:#0b1d2b}' +
      '#cbav .av-primary{background:' + GOLD + ';border-color:' + GOLD + ';color:#0b1d2b;text-transform:uppercase;font-weight:800}' +
      '#cbav .av-btn:disabled{opacity:.4;cursor:default}' +
      '#cbav select,#cbav input[type=text]{min-height:42px;border:1px solid rgba(255,255,255,.24);background:#0b1d2b;color:#f4efe2;font:600 14px ' + SP + ';padding:0 .6rem;border-radius:0}' +
      '#cbav .av-row{display:flex;flex-wrap:wrap;gap:.4rem;align-items:center}' +
      '#cbav .av-lbl{font:700 11.5px/1 ' + SP + ';text-transform:uppercase;letter-spacing:.12em;color:#9fb3c6;margin-right:.2rem}' +
      '#cbav .av-small{margin:0;font:400 13.5px/1.5 Mulish,' + SP + ';color:#c3d1de;max-width:640px}' +
      '#cbav .av-pro{display:inline-flex;align-items:center;gap:.3rem;font:800 11px/1 ' + SP + ';letter-spacing:.14em;text-transform:uppercase;color:#0b1d2b;background:' + GOLD + ';padding:.35rem .55rem}' +
      '#cbav .av-pro.off{background:transparent;border:1px solid rgba(242,179,61,.6);color:' + GOLD + '}' +
      // accueil : choix de la discipline + dépôt
      '#cbav .av-sports{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:.5rem}' +
      '#cbav .av-sp{display:flex;flex-direction:column;gap:.4rem;padding:.5rem;border:1px solid #2a4c6c;background:rgba(9,25,40,.7);color:#f4efe2;cursor:pointer;text-align:left;font:800 13px/1 ' + SP + ';text-transform:uppercase;letter-spacing:.04em}' +
      '#cbav .av-sp svg{width:100%;height:auto;display:block;aspect-ratio:auto}' +
      '#cbav .av-sp[aria-pressed=true]{border-color:' + GOLD + ';box-shadow:inset 0 0 0 1px ' + GOLD + '}' +
      '#cbav .av-drop{border:1px dashed rgba(242,179,61,.6);padding:1.6rem 1rem;text-align:center;display:flex;flex-direction:column;gap:.7rem;align-items:center;background:rgba(9,25,40,.6)}' +
      '#cbav .av-drop.on{border-style:solid;background:rgba(242,179,61,.08)}' +
      '#cbav .av-drop b{font:800 20px/1.1 ' + SP + ';text-transform:uppercase}' +
      '#cbav .av-feat{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:.5rem}' +
      '#cbav .av-feat div{border-top:2px solid ' + GOLD + ';padding:.55rem .1rem 0;font:400 13px/1.45 Mulish,sans-serif;color:#c3d1de}#cbav .av-feat b{display:block;font:800 14px/1.2 ' + SP + ';color:#fff;text-transform:uppercase;margin-bottom:.2rem}' +
      // lecteur
      '#cbav .av-player{position:relative;background:#000;overflow:hidden;align-self:center;max-width:100%;border:1px solid #2a4c6c}' +
      '#cbav .av-player video{display:block;width:100%;height:100%;object-fit:contain}' +
      '#cbav .av-player canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}' +
      '#cbav .av-player.draw canvas{cursor:crosshair}' +
      '#cbav .av-lock{position:absolute;inset:0;background:rgba(5,14,24,.9);display:flex;flex-direction:column;gap:.6rem;align-items:center;justify-content:center;text-align:center;padding:1rem;z-index:2}' +
      '#cbav .av-tag{position:absolute;left:.5rem;top:.5rem;z-index:1;font:800 11px/1 ' + SP + ';letter-spacing:.12em;text-transform:uppercase;background:rgba(11,29,43,.82);border-left:3px solid ' + GOLD + ';padding:.35rem .5rem;pointer-events:none}' +
      '#cbav .av-tl{position:relative;height:34px}' +
      '#cbav .av-tl input{position:absolute;left:0;right:0;bottom:0;width:100%;margin:0;min-height:18px;padding:0;accent-color:' + GOLD + '}' +
      '#cbav .av-mk{position:absolute;top:0;width:3px;height:15px;transform:translateX(-1px);cursor:pointer;border:0;padding:0}' +
      '#cbav .av-seqb{position:absolute;top:0;height:4px;background:rgba(95,212,255,.6);pointer-events:none}' +
      '#cbav .av-ab{position:absolute;top:0;height:15px;background:rgba(242,179,61,.18);border-left:2px solid ' + GOLD + ';border-right:2px solid ' + GOLD + ';pointer-events:none}' +
      '#cbav .av-essai{position:absolute;top:18px;height:4px;background:rgba(232,80,91,.65);right:0}' +
      '#cbav .av-time{font:800 15px/1 ' + SP + ';min-width:110px;text-align:center;font-variant-numeric:tabular-nums}' +
      '#cbav .av-tabs{display:grid;grid-template-columns:repeat(6,1fr);gap:0;border:1px solid #2a4c6c;margin:-.9rem -.9rem .8rem}' +
      '#cbav .av-tabs button{min-height:44px;border:0;border-right:1px solid #2a4c6c;background:transparent;color:#c3d1de;font:800 12px/1.1 ' + SP + ';text-transform:uppercase;letter-spacing:.06em;cursor:pointer;padding:0 .2rem}' +
      '#cbav .av-tabs button:last-child{border-right:0}#cbav .av-tabs button[aria-selected=true]{background:' + GOLD + ';color:#0b1d2b}' +
      '#cbav .av-sec{display:flex;flex-direction:column;gap:.6rem}' +
      '#cbav .av-acts{display:grid;grid-template-columns:repeat(auto-fill,minmax(122px,1fr));gap:.35rem}' +
      '#cbav .av-acts .av-btn{justify-content:flex-start;min-height:46px;position:relative;padding-left:.7rem;border-left:3px solid var(--c,#9aa6b4)}' +
      '#cbav .av-acts .av-btn kbd{margin-left:auto;font:700 10.5px ' + SP + ';color:#7f97ad;border:1px solid #3a5a78;padding:.1rem .3rem}' +
      '#cbav .av-ev{display:flex;gap:.5rem;align-items:center;padding:.4rem .5rem;background:rgba(255,255,255,.04);border-left:3px solid var(--c,#9aa6b4);font-size:13.5px}' +
      '#cbav .av-ev button.t{border:0;background:' + GOLD + ';color:#0b1d2b;font:800 12px ' + SP + ';padding:.3rem .5rem;cursor:pointer;font-variant-numeric:tabular-nums}' +
      '#cbav .av-ev .x{border:0;background:none;color:#c3d1de;font-size:17px;cursor:pointer;min-width:34px;min-height:34px}' +
      '#cbav .av-ev .num{font:800 12px ' + SP + ';color:' + CYAN + '}' +
      '#cbav .av-tbl{width:100%;border-collapse:collapse;font-size:13.5px}' +
      '#cbav .av-tbl th,#cbav .av-tbl td{padding:.4rem;border-bottom:1px solid rgba(255,255,255,.1);text-align:center}' +
      '#cbav .av-tbl th:first-child,#cbav .av-tbl td:first-child{text-align:left}' +
      '#cbav .av-tbl th{font:800 11px ' + SP + ';letter-spacing:.12em;text-transform:uppercase;color:' + GOLD + '}' +
      '#cbav .av-ans{background:rgba(255,255,255,.05);border-left:3px solid ' + CYAN + ';padding:.7rem .8rem;font-size:14.5px;line-height:1.55}' +
      '#cbav .av-ans .q{font-size:12.5px;color:#9fb3c6;margin-bottom:.2rem}' +
      '#cbav .av-ans button{border:0;background:' + GOLD + ';color:#0b1d2b;font:800 12px ' + SP + ';padding:.15rem .45rem;margin:.1rem .15rem;cursor:pointer}' +
      '#cbav .av-ia{border:1px solid rgba(242,179,61,.45);padding:.8rem;font-size:13px;line-height:1.5;color:#c3d1de}#cbav .av-ia b{color:#fff}' +
      '#cbav .av-pitch{width:100%;display:block;cursor:crosshair;touch-action:manipulation}' +
      '#cbav .av-place{border:1px solid ' + GOLD + ';padding:.7rem;display:flex;flex-direction:column;gap:.5rem;background:rgba(242,179,61,.05)}' +
      '#cbav .av-place b{font:800 14px ' + SP + '}' +
      '#cbav .av-nums{display:grid;grid-template-columns:repeat(auto-fill,minmax(40px,1fr));gap:.25rem}#cbav .av-nums .av-btn{justify-content:center;padding:0;min-height:38px}' +
      '#cbav .av-pb{position:absolute;bottom:-3px;height:3px;opacity:.85;pointer-events:none}' +
      '#cbav .av-stat{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));gap:.5rem}#cbav .av-stat div{border:1px solid #2a4c6c;padding:.55rem .65rem;background:rgba(9,25,40,.6)}#cbav .av-stat b{display:block;font:900 22px ' + SP + ';color:#fff}#cbav .av-stat span{font-size:12px;color:#c3d1de}' +
      '#cbav .av-obj input,#cbav .av-obj textarea{width:100%;box-sizing:border-box;background:#0b1d2b;color:#fff;border:1px solid #3a6488;padding:.55rem .65rem;font:500 14px/1.4 ' + SP + '}#cbav .av-obj textarea{min-height:84px;resize:vertical}' +
      '#cbav .av-ig{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr));gap:.6rem}' +
      '#cbav .av-card{background:rgba(9,25,40,.85);border:1px solid #2a4c6c;padding:.8rem;display:flex;flex-direction:column;gap:.5rem}' +
      '#cbav .av-card h4{margin:0;font:800 12px ' + SP + ';letter-spacing:.14em;text-transform:uppercase;color:' + GOLD + '}' +
      '#cbav .av-ring{display:flex;align-items:center;gap:.8rem}#cbav .av-ring svg{width:84px;height:84px;flex:none;transform:rotate(-90deg)}' +
      '#cbav .av-ring circle{fill:none;stroke-width:10}#cbav .av-ring .f{stroke:rgba(255,255,255,.12)}' +
      '#cbav .av-ring strong{font:900 28px ' + SP + ';display:block}#cbav .av-ring span{font-size:12.5px;color:#c3d1de}' +
      '#cbav .av-duel{display:grid;grid-template-columns:2.2em 1fr 2.2em;gap:.4rem;align-items:center;font-size:13px}' +
      '#cbav .av-duel .n{font:800 14px ' + SP + ';text-align:center}#cbav .av-duel .k{grid-column:1/-1;font-size:12px;color:#c3d1de;margin-bottom:-.25rem}' +
      '#cbav .av-duel .b{display:flex;height:8px;overflow:hidden;background:rgba(255,255,255,.1)}#cbav .av-duel .b i{display:block}' +
      '#cbav .av-leg{display:flex;gap:.8rem;flex-wrap:wrap;font-size:12px;color:#c3d1de}#cbav .av-leg i{display:inline-block;width:10px;height:10px;margin-right:.3rem;vertical-align:-1px}' +
      // IA, propositions, bandeau « au moment affiché » (2026-12-17)
      '#cbav .av-live{display:flex;flex-wrap:wrap;gap:.35rem;align-items:stretch;border:1px solid #2a4c6c;background:rgba(9,25,40,.72);padding:.45rem .55rem}#cbav .av-live .av-lbl{align-self:center;color:' + GOLD + '}' +
      '#cbav .av-lv{display:flex;flex-direction:column;padding:.15rem .6rem;border-left:2px solid ' + GOLD + ';font-size:11.5px;color:#c3d1de;line-height:1.25}#cbav .av-lv b{font:900 16px League Spartan,Arial Black,sans-serif;color:#fff}' +
      '#cbav .av-iab{display:inline-block;font:800 10.5px League Spartan,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#0b1d2b;background:' + CYAN + ';padding:.12rem .35rem;margin-right:.2rem}' +
      '#cbav .av-ev.prop{border-left-style:dashed;background:rgba(95,212,255,.07)}#cbav .av-ev .x.ok{color:#4fbf86;font-weight:900}#cbav .av-propose{border-color:rgba(95,212,255,.6)}' +
      '#cbav .av-sync{color:#9fb3c6;font-size:11.5px;letter-spacing:.04em}' +
      '#cbav .ai-step h4{display:flex;align-items:center;gap:.4rem}#cbav .ai-step{display:flex;flex-direction:column;gap:.55rem}' +
      '#cbav .ai-prog{height:10px;border:1px solid #2a4c6c;background:rgba(255,255,255,.05)}#cbav .ai-prog i{display:block;height:100%;width:0;background:linear-gradient(90deg,' + GOLD + ',' + CYAN + ');transition:width .3s}' +
      '#cbav .ai-teams{display:flex;flex-wrap:wrap;gap:.8rem;font-size:13px;color:#fff}#cbav .ai-teams i{display:inline-block;width:14px;height:14px;margin-right:.35rem;vertical-align:-2px;border:1px solid rgba(255,255,255,.5)}' +
      '#cbav .av-meth{font-size:12.5px;line-height:1.55;color:#c3d1de}#cbav .av-meth b{color:#fff}#cbav .av-meth code{color:' + GOLD + ';font-size:12px}' +
      '#cbav .av-keys{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:.3rem .8rem;font-size:12.5px;color:#c3d1de}#cbav .av-keys kbd{font:700 11px ' + SP + ';border:1px solid #3a5a78;padding:.1rem .35rem;margin-right:.35rem;color:#fff}' +
      '#cbav details summary{cursor:pointer;font:700 12px ' + SP + ';text-transform:uppercase;letter-spacing:.1em;color:#9fb3c6;list-style:none}' +
      '@media (pointer:coarse){#cbav .av-acts .av-btn kbd{display:none}}' +
      '@media (max-width:600px){#cbav .av-wrap{padding:.7rem}#cbav .av-tabs button{font-size:10.5px;letter-spacing:.02em}#cbav .av-ttl b{font-size:15px}#cbav .av-time{min-width:0}}';
    document.head.appendChild(el('style', { id: 'cbav-css' }, c));
  }
  function seaSvg() {
    var wave = function (cls, y, amp, col, op) {
      var d = 'M0 ' + y; for (var i = 0; i <= 8; i++) d += ' Q' + (i * 250 + 62.5) + ' ' + (y - amp) + ' ' + (i * 250 + 125) + ' ' + y + ' T' + (i * 250 + 250) + ' ' + y;
      return '<svg class="' + cls + '" viewBox="0 0 2000 300" preserveAspectRatio="none" aria-hidden="true"><path d="' + d + ' V300 H0Z" fill="' + col + '" opacity="' + op + '"/></svg>';
    };
    return '<div class="av-horizon"></div><div class="av-sea">' + wave('w3', 70, 14, '#123a58', .55) + wave('w1', 120, 18, '#0f3350', .75) + wave('w2', 180, 12, '#0b2840', .9) + '</div>';
  }

  /* ---------- Ouverture : plein écran autonome ---------- */
  var cur = null;
  function open(data) {
    data = data || {}; css(); if (cur) cur.close();
    var root = el('div', { id: 'cbav', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Analyse vidéo Pro' });
    root.innerHTML = seaSvg();
    var top = el('div', { class: 'av-top' });
    top.appendChild(el('div', { class: 'av-logo', 'aria-hidden': 'true' }, 'BE<i>+</i>'));
    var ttl = el('div', { class: 'av-ttl' }, '<b>Analyse vidéo Pro</b><span>Vidéos · coachs et clubs</span>'); top.appendChild(ttl);
    var closeB = el('button', { type: 'button', class: 'av-x', 'aria-label': 'Fermer l’analyse vidéo', onclick: function () { inst.close(); } }, '×'); top.appendChild(closeB);
    root.appendChild(top);
    var body = el('div', { class: 'av-body' }); root.appendChild(body);
    document.body.appendChild(root); document.documentElement.style.overflow = 'hidden';
    var offre = data.offre ? function () { inst.close(); data.offre(); } : null;
    var m = mount(body, { pro: data.pro, sport: data.sport, offre: offre, setSub: function (t) { ttl.lastChild.textContent = t; } });
    var inst = { close: function () { if (!root.parentNode) return; m.close(); root.remove(); document.documentElement.style.overflow = ''; if (cur === inst) cur = null; } };
    cur = inst; try { closeB.focus(); } catch (e) {}
    return inst;
  }

  /* data : { pro: bool, offre: fn (ouvre l'offre Pro), sport, setSub } */
  function mount(host, data) {
    css(); data = data || {};
    var pro = !!data.pro;
    var wrap = el('div', { class: 'av-wrap' }); host.appendChild(wrap);
    var sk = SPORT_OF[norm(data.sport || '')] || SPORT_OF[String(data.sport || '').toLowerCase()] || LS.get('cb-analyse-sport', 'football');
    if (!DISC[sk]) sk = 'football';
    var S = { file: null, key: '', sport: sk, events: [], drawings: [], seqs: [], team: 'nous', num: null, tool: 'main', color: GOLD, tab: 'actions', play: null, url: '', A: null, B: null, loop: false, poss: [], vu: 0, obj: '', reco: '' };
    var D = function () { return DISC[S.sport]; };
    var NAME = function (t) { if (t === 'mi') return D().mi || 'Pause'; var a = D().actions.filter(function (x) { return x[0] === t; })[0]; return a ? a[1] : t; };
    var badge = function () { return '<span class="av-pro' + (pro ? '' : ' off') + '">' + (pro ? TROPHEE + 'Pro actif' : 'Essai gratuit · 5 min') + '</span>'; };
    function sub() { if (data.setSub) data.setSub(D().label + (S.file ? ' · ' + S.file.name : ' · choisir une vidéo')); }

    var input = el('input', { type: 'file', accept: 'video/*', style: 'display:none' });
    input.addEventListener('change', function () { if (input.files && input.files[0]) load(input.files[0]); });

    // ---------- 1. Accueil : discipline + dépôt ----------
    function home() {
      wrap.innerHTML = ''; sub();
      var hero = el('div', { class: 'av-box gold' });
      hero.appendChild(el('div', { class: 'av-row', style: 'justify-content:space-between;margin-bottom:.6rem' }, '<span class="av-k" style="margin:0">Pour les coachs et les clubs</span>' + badge()));
      hero.appendChild(el('h2', { class: 'av-h' }, 'Analyse vidéo <em>Pro</em>'));
      hero.appendChild(el('p', { class: 'av-small', style: 'margin-top:.6rem' }, 'Choisissez la discipline : le terrain et les actions à marquer s’adaptent. Puis déposez la vidéo du match ou de l’entraînement. <b style="color:#fff">La vidéo reste sur votre appareil</b>, rien n’est envoyé sur internet.'));
      wrap.appendChild(hero);
      var box = el('div', { class: 'av-box' }); box.appendChild(el('div', { class: 'av-k' }, '1 · Discipline analysée'));
      var grid = el('div', { class: 'av-sports', role: 'radiogroup', 'aria-label': 'Discipline' });
      ORDER.forEach(function (k) {
        var b = el('button', { type: 'button', class: 'av-sp', role: 'radio', 'aria-pressed': String(S.sport === k), 'aria-checked': String(S.sport === k), onclick: function () { S.sport = k; LS.set('cb-analyse-sport', k); home(); } });
        b.appendChild(terrainSvg(k, [], { arrow: false, label: DISC[k].label })); b.appendChild(el('span', {}, esc(DISC[k].label)));
        grid.appendChild(b);
      });
      box.appendChild(grid); wrap.appendChild(box);
      var drop = el('div', { class: 'av-drop' });
      drop.innerHTML = '<span class="av-k" style="margin:0">2 · La vidéo · ' + esc(D().label) + '</span><b>Déposez une vidéo de match ou d’entraînement</b><p class="av-small">Filmée au téléphone, avec une caméra de club ou récupérée sur l’ordinateur (MP4, MOV, WebM).</p>';
      drop.appendChild(btn('Choisir une vidéo', function () { input.value = ''; input.click(); }, true));
      if (!pro) drop.appendChild(el('p', { class: 'av-small' }, 'Sans abonnement, l’analyse porte sur les 5 premières minutes de la vidéo.'));
      if (!pro && data.offre) drop.appendChild(btn('Voir l’offre Analyse vidéo Pro', data.offre));
      ['dragenter', 'dragover'].forEach(function (n) { drop.addEventListener(n, function (e) { e.preventDefault(); drop.classList.add('on'); }); });
      ['dragleave', 'drop'].forEach(function (n) { drop.addEventListener(n, function (e) { e.preventDefault(); drop.classList.remove('on'); }); });
      drop.addEventListener('drop', function (e) { var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (f) load(f); });
      wrap.appendChild(drop); wrap.appendChild(input);
      wrap.appendChild(el('div', { class: 'av-feat' },
        '<div><b>Ralenti, image par image</b>Vitesse ×0,25 à ×2, boucle A-B sur un passage.</div>' +
        '<div><b>Dessins de coach</b>Flèche, course, joueur, projecteur, zone, trait libre.</div>' +
        '<div><b>Actions et joueurs</b>Un bouton par action, le numéro du joueur, la position sur le terrain.</div>' +
        '<div><b>Statistiques du match</b>Possession, temps avec et sans ballon, frappes, passes, intensité.</div>' +
        '<div><b>Rapport et fiche PDF</b>Anneaux, cartes du terrain, joueurs, séquences, à imprimer pour la causerie.</div>'));
    }

    var video, canvas, g, player, range, marks, timeLbl, playBtn, lock, panel, tagEl;
    function snapshot() { return { events: S.events, drawings: S.drawings, seqs: S.seqs, sport: S.sport, poss: S.poss, vu: S.vu, obj: S.obj, reco: S.reco, maj: S.maj || 0 }; }
    function save() { if (!S.key) return; S.maj = Date.now(); LS.set(S.key, snapshot()); syncLater(); if (S.liveT) S.liveT = 0; renderLive(); }
    function limit() { return pro ? Infinity : ESSAI; }
    function dur() { return video && isFinite(video.duration) ? video.duration : 0; }
    // Actions qui comptent dans les statistiques : celles du coach et les propositions de l'IA validées (jamais les propositions en attente)
    function VAL() { return S.events.filter(function (e) { return e.st !== 'propose'; }); }
    function proposals() { return S.events.filter(function (e) { return e.st === 'propose'; }); }

    /* Copie dans le compte (Supabase, table analyses_video, supabase/analyses-video.sql) : actions, séquences, dessins, notes et résumé IA.
       La vidéo elle-même n'est jamais envoyée. Sans connexion ou sans la table : tout reste sur l'appareil, comme avant. */
    function AUTH() { return window.CasaAuth && window.CasaAuth.on && window.CasaAuth.user ? window.CasaAuth : null; }
    function sqlAbsent(e) { return /does not exist|schema cache|PGRST20|42P01|Could not find/i.test(String(e && e.message || e)); }
    function syncBadge(t) { S.sync = t; var b = wrap.querySelector('.av-sync'); if (b) b.textContent = t || ''; }
    function syncLater() { if (!AUTH() || S.noSql || !S.key) return; clearTimeout(S.tSync); S.tSync = setTimeout(syncNow, 1500); }
    function syncNow() {
      var a = AUTH(); if (!a || !S.key) return;
      var d = snapshot(); d.ia = ia && ia.hasData() ? ia.summary() : null; d.fichier = S.file ? S.file.name : '';
      a.db(function (c) { return c.from('analyses_video').upsert({ user_id: a.user.id, cle: S.key.slice(0, 300), discipline: S.sport, nom_fichier: (S.file ? S.file.name : '').slice(0, 200), donnees: d, maj_le: new Date(S.maj || Date.now()).toISOString() }, { onConflict: 'user_id,cle' }); })
        .then(function () { syncBadge('Copié dans votre compte'); }, function (e) { if (sqlAbsent(e)) S.noSql = true; syncBadge('Gardé sur cet appareil'); });
    }
    function syncRead() {
      var a = AUTH(); if (!a || !S.key) { syncBadge(''); return; }
      var key = S.key;
      a.db(function (c) { return c.from('analyses_video').select('donnees, maj_le').eq('user_id', a.user.id).eq('cle', key.slice(0, 300)).maybeSingle(); }).then(function (row) {
        if (key !== S.key) return;
        var d = row && row.donnees;
        if (d && (d.maj || 0) > (S.maj || 0)) { apply(d); LS.set(S.key, snapshot()); renderMarks(); renderPanel(); redraw(); renderLive(); toastIn('Analyse récupérée depuis votre compte'); }
        else if (S.maj && (!d || (d.maj || 0) < S.maj)) syncNow();
        syncBadge('Copié dans votre compte');
      }, function (e) { if (sqlAbsent(e)) S.noSql = true; syncBadge('Gardé sur cet appareil'); });
    }
    function apply(old) {
      S.events = (old && old.events) || []; S.drawings = (old && old.drawings) || []; S.seqs = (old && old.seqs) || []; S.poss = (old && old.poss) || []; S.vu = (old && old.vu) || 0; S.obj = (old && old.obj) || ''; S.reco = (old && old.reco) || ''; S.maj = (old && old.maj) || 0;
      if (old && old.sport && DISC[old.sport]) S.sport = old.sport;
    }
    // Données de l'IA (détections image par image, parfois plusieurs Mo) : base locale du navigateur (IndexedDB)
    var IDB = {
      db: function () { if (this._p) return this._p; this._p = new Promise(function (ok, ko) { try { var r = indexedDB.open('cb-analyse', 1); r.onupgradeneeded = function () { r.result.createObjectStore('ia'); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { ko(r.error); }; } catch (e) { ko(e); } }); return this._p; },
      get: function (k) { return this.db().then(function (db) { return new Promise(function (ok) { var q = db.transaction('ia').objectStore('ia').get(k); q.onsuccess = function () { ok(q.result || null); }; q.onerror = function () { ok(null); }; }); }).catch(function () { return null; }); },
      put: function (k, v) { return this.db().then(function (db) { db.transaction('ia', 'readwrite').objectStore('ia').put(v, k); }).catch(function () {}); }
    };
    var ia = null;
    function iaCtx() {
      return { sportKey: function () { return S.sport; }, sport: function () { return S.sport; }, disc: D, time: function () { return video ? video.currentTime : 0; }, duration: dur, limit: limit, url: function () { return S.url; }, video: function () { return video; },
        toast: toastIn, redraw: redraw, pause: function () { if (video) video.pause(); }, loopAB: function () { return S.A != null && S.B != null ? [S.A, S.B] : null; }, montage: montageList, proOnly: proOnly,
        hasType: function (k) { return D().actions.some(function (a) { return a[0] === k; }); }, propose: propose,
        persist: function (d) { var k = S.key; clearTimeout(S.tIa); S.tIa = setTimeout(function () { IDB.put(k, d); }, 600); syncLater(); },
        changed: function () { renderLive(); if (S.tab === 'rapport') renderPanel(); } };
    }
    // Propositions de l'IA : elles arrivent « à valider » ; elles ne comptent qu'une fois validées
    function propose(list) {
      var n = 0;
      list.forEach(function (p) { if (S.events.some(function (e) { return e.type === p.type && Math.abs(e.t - p.t) < 1 && (e.n == null || p.n == null || e.n === p.n); })) return; S.events.push(p); n++; });
      S.events.sort(function (a, b) { return a.t - b.t; }); save(); renderMarks();
      toastIn(n ? n + ' action' + (n > 1 ? 's' : '') + ' proposée' + (n > 1 ? 's' : '') + ' : à valider dans « Actions »' : 'Déjà proposées');
      if (n) { S.tab = 'actions'; renderPanel(); }
    }

    function load(f) {
      if (!/^video\//.test(f.type || '') && !/\.(mp4|mov|m4v|webm|mkv|avi)$/i.test(f.name)) { alert('Ce fichier n’est pas une vidéo.'); return; }
      S.file = f; S.key = 'cb-analyse:' + f.name + ':' + f.size;
      apply(LS.get(S.key, null));
      S.A = S.B = null; S.loop = false; S.num = null;
      if (S.url) URL.revokeObjectURL(S.url);
      S.url = URL.createObjectURL(f);
      if (ia) ia.close(); ia = window.CasaIA ? window.CasaIA.create(iaCtx()) : null;
      build(); video.src = S.url; sub();
      if (ia) { var k = S.key; IDB.get(k).then(function (d) { if (d && k === S.key && ia) { ia.restore(d); if (S.tab === 'ia') renderPanel(); redraw(); renderLive(); } }); }
      syncRead();
    }

    // ---------- 2. Lecteur + dessins ----------
    function build() {
      wrap.innerHTML = '';
      var head = el('div', { class: 'av-row', style: 'justify-content:space-between' });
      head.appendChild(el('div', { class: 'av-row' }, badge() + '<span class="av-pro off" style="border-color:#3a6488;color:#fff">' + esc(D().label) + '</span><span class="av-sync av-small">' + esc(S.sync || '') + '</span>'));
      var hr = el('div', { class: 'av-row' });
      var sel = el('select', { 'aria-label': 'Discipline' }, ORDER.map(function (k) { return '<option value="' + k + '"' + (k === S.sport ? ' selected' : '') + '>' + esc(DISC[k].label) + '</option>'; }).join(''));
      sel.addEventListener('change', function () { S.sport = sel.value; LS.set('cb-analyse-sport', S.sport); save(); sub(); head.firstChild.lastChild.textContent = D().label; S.aPlacer = null; renderPanel(); renderMarks(); });
      hr.appendChild(sel); hr.appendChild(btn('Changer de vidéo', function () { input.value = ''; input.click(); }));
      head.appendChild(hr); wrap.appendChild(head); wrap.appendChild(input);

      var grid = el('div', { class: 'av-grid' }), left = el('div', { class: 'av-col' }), right = el('div', { class: 'av-col' });
      grid.appendChild(left); grid.appendChild(right); wrap.appendChild(grid);

      player = el('div', { class: 'av-player' });
      video = el('video', { playsinline: '', 'webkit-playsinline': '', preload: 'auto' });
      canvas = el('canvas'); tagEl = el('div', { class: 'av-tag', style: 'display:none' });
      player.appendChild(video); player.appendChild(canvas); player.appendChild(tagEl);
      lock = el('div', { class: 'av-lock', style: 'display:none' });
      lock.innerHTML = '<b style="font:800 20px League Spartan,Arial Black,sans-serif;text-transform:uppercase">Fin de l’essai gratuit</b><p class="av-small">L’essai couvre les 5 premières minutes. Avec Analyse vidéo Pro : toute la vidéo, les captures, le montage des temps forts et la fiche d’analyse.</p>';
      if (data.offre) lock.appendChild(btn('Découvrir l’offre Pro', data.offre, true));
      lock.appendChild(btn('Revenir au début', function () { lock.style.display = 'none'; video.currentTime = 0; }));
      player.appendChild(lock);
      left.appendChild(player);
      g = canvas.getContext('2d');

      var tl = el('div', { class: 'av-tl' });
      marks = el('div', { style: 'position:absolute;left:0;right:0;top:0;height:16px' });
      range = el('input', { type: 'range', min: '0', max: '1000', value: '0', 'aria-label': 'Position dans la vidéo' });
      tl.appendChild(marks); tl.appendChild(range); left.appendChild(tl);
      range.addEventListener('input', function () { seek(range.value / 1000 * dur()); });

      var ctr = el('div', { class: 'av-row', style: 'justify-content:center' });
      ctr.appendChild(btn('−5 s', function () { seek(video.currentTime - 5); }, false, 'Reculer de 5 secondes (Maj + ←)'));
      ctr.appendChild(btn('◀ Image', function () { video.pause(); seek(video.currentTime - 1 / 25); }, false, 'Image précédente (←)'));
      playBtn = btn('▶ Lecture', toggle, true, 'Lecture / pause (Espace)'); ctr.appendChild(playBtn);
      ctr.appendChild(btn('Image ▶', function () { video.pause(); seek(video.currentTime + 1 / 25); }, false, 'Image suivante (→)'));
      ctr.appendChild(btn('+5 s', function () { seek(video.currentTime + 5); }, false, 'Avancer de 5 secondes (Maj + →)'));
      var sp = el('select', { 'aria-label': 'Vitesse' }, ['0.25', '0.5', '0.75', '1', '1.5', '2'].map(function (v) { return '<option value="' + v + '"' + (v === '1' ? ' selected' : '') + '>×' + v.replace('.', ',') + '</option>'; }).join(''));
      sp.addEventListener('change', function () { video.playbackRate = Number(sp.value); });
      ctr.appendChild(sp);
      timeLbl = el('span', { class: 'av-time' }, '0:00 / 0:00'); ctr.appendChild(timeLbl);
      left.appendChild(ctr);

      // boucle A-B, toujours sous la main
      var ab = el('div', { class: 'av-row', style: 'justify-content:center' });
      ab.appendChild(el('span', { class: 'av-lbl' }, 'Boucle'));
      ab.appendChild(btn('[ A', function () { S.A = video.currentTime; if (S.B != null && S.B <= S.A) S.B = null; renderMarks(); abInfo(); }, false, 'Début de la boucle (touche A)'));
      ab.appendChild(btn('B ]', function () { if (S.A == null) S.A = Math.max(0, video.currentTime - 8); S.B = video.currentTime; if (S.B <= S.A) { S.B = null; return; } S.loop = true; renderMarks(); abInfo(); seek(S.A); video.play().catch(function () {}); }, false, 'Fin de la boucle (touche B)'));
      var bLoop = btn('↻ Boucle', function () { if (S.A == null || S.B == null) { toastIn('Placez A puis B sur la vidéo'); return; } S.loop = !S.loop; abInfo(); }, false, 'Lire en boucle (touche L)');
      ab.appendChild(bLoop);
      ab.appendChild(btn('✕', function () { S.A = S.B = null; S.loop = false; renderMarks(); abInfo(); }, false, 'Effacer la boucle'));
      var abLbl = el('span', { class: 'av-small', style: 'min-width:120px' }); ab.appendChild(abLbl);
      function abInfo() { bLoop.setAttribute('aria-pressed', String(!!S.loop)); abLbl.textContent = S.A != null ? fmt(S.A) + ' → ' + (S.B != null ? fmt(S.B) : '…') : ''; if (S.tab === 'seq') renderPanel(); }
      S.abInfo = abInfo; left.appendChild(ab);
      // statistiques au moment affiché (actions validées jusqu'à cet instant + mesures estimées du joueur suivi)
      S.live = el('div', { class: 'av-live', 'aria-live': 'off' }); left.appendChild(S.live);

      panel = el('div', { class: 'av-box av-sec' }); right.appendChild(panel);

      video.addEventListener('error', function () {
        lock.innerHTML = '<b style="font:800 20px League Spartan,Arial Black,sans-serif;text-transform:uppercase">Cette vidéo ne se lit pas ici</b><p class="av-small">Son format n’est pas reconnu par ce navigateur. Les vidéos d’iPhone (HEVC) se lisent dans Safari ; sur ordinateur Windows, exportez-la d’abord en MP4 (H.264), par exemple avec l’application Photos ou Clipchamp.</p>';
        lock.appendChild(btn('Choisir une autre vidéo', function () { input.value = ''; input.click(); }, true));
        lock.style.display = 'flex';
      });
      video.addEventListener('loadedmetadata', function () { fit(); renderMarks(); renderPanel(); onTime(); });
      video.addEventListener('timeupdate', onTime);
      video.addEventListener('seeked', function () { redraw(); onTime(); S.liveT = 0; renderLive(); });
      video.addEventListener('play', function () { playBtn.textContent = '⏸ Pause'; tick(); });
      video.addEventListener('pause', function () { playBtn.textContent = '▶ Lecture'; redraw(); renderLive(); });
      setupDraw(); renderPanel();
    }
    var toastT;
    function toastIn(t) { if (!tagEl) return; tagEl.textContent = t; tagEl.style.display = ''; clearTimeout(toastT); toastT = setTimeout(function () { tagEl.style.display = 'none'; }, 2200); }
    function fit() {
      if (!video || !video.videoWidth || !player.parentNode) return;
      var maxW = player.parentNode.clientWidth - 2, maxH = Math.max(180, window.innerHeight * (window.innerWidth > 980 ? 0.62 : 0.34));
      var r = video.videoWidth / video.videoHeight, w = Math.min(maxW, maxH * r), h = w / r;
      player.style.width = Math.round(w) + 'px'; player.style.height = Math.round(h) + 'px';
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      redraw();
    }
    window.addEventListener('resize', fit);
    function seek(t) {
      if (!video) return;
      var lim = Math.min(dur() || 0, limit());
      t = Math.max(0, Math.min(t, lim - 0.05 > 0 ? lim - 0.05 : lim));
      video.currentTime = t;
    }
    function toggle() { if (!video) return; if (video.paused) { if (video.currentTime >= limit() - 0.1) { lock.style.display = 'flex'; return; } video.play().catch(function () {}); } else video.pause(); }
    function tick() { if (!video || video.paused) return; redraw(); checkLoop(); requestAnimationFrame(tick); }
    // boucle : on revient à A seulement quand la lecture franchit B ; si le coach va ailleurs sur la vidéo, la boucle s'arrête
    function checkLoop() {
      if (!S.loop || S.A == null || S.B == null || S.play) return;
      var t = video.currentTime;
      if (t >= S.B && t < S.B + 1.5) video.currentTime = S.A;
      else if (t >= S.B + 1.5 || t < S.A - 0.5) { S.loop = false; if (S.abInfo) S.abInfo(); }
    }
    function onTime() {
      var t = video.currentTime, d = dur();
      if (t >= limit()) { video.pause(); video.currentTime = limit() - 0.05; lock.style.display = 'flex'; S.play = null; }
      if (t > S.vu + 1) S.vu = t;
      checkLoop();
      if (S.play) { var c = S.play.list[S.play.i]; if (c && t >= c[1]) { S.play.i++; var n = S.play.list[S.play.i]; if (n) { video.currentTime = n[0]; toastIn(n[2] || ('Extrait ' + (S.play.i + 1) + ' / ' + S.play.list.length)); } else { video.pause(); S.play = null; renderPanel(); } } }
      if (d) range.value = String(Math.round(t / d * 1000));
      timeLbl.textContent = fmt(t) + ' / ' + fmt(d);
      var now = Date.now(); if (!S.liveT || now - S.liveT > 250) { S.liveT = now; renderLive(); }
    }

    // dessins : coordonnées de 0 à 1, visibles 4 secondes à partir du moment dessiné
    function visibleDrawings() { var t = video.currentTime; return S.drawings.filter(function (d) { return t >= d.t - 0.05 && t <= d.t + 4; }); }
    function paint(ctx, W, H, list) {
      list.forEach(function (d) {
        var p = d.pts.map(function (q) { return [q[0] * W, q[1] * H]; }), lw = Math.max(3, W / 220);
        if (!p.length) return;
        ctx.save(); ctx.strokeStyle = d.color; ctx.fillStyle = d.color; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = lw;
        var a = p[0], b = p[p.length - 1];
        var head = function () { var ang = Math.atan2(b[1] - a[1], b[0] - a[0]), L = lw * 5; ctx.setLineDash([]); ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.lineTo(b[0] - L * Math.cos(ang - 0.45), b[1] - L * Math.sin(ang - 0.45)); ctx.lineTo(b[0] - L * Math.cos(ang + 0.45), b[1] - L * Math.sin(ang + 0.45)); ctx.closePath(); ctx.fill(); };
        if (d.kind === 'fleche' || d.kind === 'course') {
          if (d.kind === 'course') ctx.setLineDash([lw * 2.6, lw * 2]);
          ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); head();
        } else if (d.kind === 'cercle') {
          // joueur : ellipse au sol (perspective) + petit repère
          var rx = Math.max(Math.abs(b[0] - a[0]), lw * 4), ry = rx * 0.38;
          ctx.beginPath(); ctx.ellipse(a[0], a[1], rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.globalAlpha = 0.18; ctx.fill(); ctx.globalAlpha = 1;
        } else if (d.kind === 'projecteur') {
          var r = Math.max(Math.hypot(b[0] - a[0], b[1] - a[1]), lw * 6);
          ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.arc(a[0], a[1], r, 0, Math.PI * 2, true); ctx.fill('evenodd');
          ctx.strokeStyle = d.color; ctx.beginPath(); ctx.arc(a[0], a[1], r, 0, Math.PI * 2); ctx.stroke();
        } else if (d.kind === 'zone') {
          ctx.globalAlpha = 0.22; ctx.fillRect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])); ctx.globalAlpha = 1;
          ctx.setLineDash([lw * 3, lw * 2]); ctx.strokeRect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
        } else {
          ctx.beginPath(); ctx.moveTo(a[0], a[1]); p.forEach(function (q) { ctx.lineTo(q[0], q[1]); }); ctx.stroke();
        }
        ctx.restore();
      });
    }
    var drawing = null;
    function redraw() {
      if (!g) return; g.clearRect(0, 0, canvas.width, canvas.height);
      if (ia) { try { ia.draw(g, canvas.width, canvas.height, video.currentTime); } catch (e) {} }
      paint(g, canvas.width, canvas.height, visibleDrawings().concat(drawing ? [drawing] : []));
      camera();
    }
    // caméra virtuelle (BE+ Player Tracker) : la vidéo et les dessins sont agrandis ensemble, centrés sur le joueur suivi
    var cam = { s: 1, x: 0.5, y: 0.5 };
    function camera() {
      var c = ia && ia.camera(video.currentTime), W = player.clientWidth, H = player.clientHeight;
      var goal = c || { s: 1, x: cam.x, y: cam.y }, k = video.paused ? 1 : 0.12;
      cam.s += (goal.s - cam.s) * k; cam.x += (goal.x - cam.x) * k; cam.y += (goal.y - cam.y) * k;
      if (Math.abs(cam.s - 1) < 0.01 && !c) { cam.s = 1; video.style.transform = canvas.style.transform = ''; return; }
      var tx = Math.min(0, Math.max(W - cam.s * W, W / 2 - cam.s * cam.x * W)), ty = Math.min(0, Math.max(H - cam.s * H, H / 2 - cam.s * cam.y * H));
      video.style.transformOrigin = canvas.style.transformOrigin = '0 0';
      video.style.transform = canvas.style.transform = 'translate(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px) scale(' + cam.s.toFixed(3) + ')';
    }
    function setupDraw() {
      function pos(e) { var r = canvas.getBoundingClientRect(); return [Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))]; }
      canvas.addEventListener('pointerdown', function (e) {
        if (ia && ia.picking()) { var pp = pos(e); ia.click(pp[0], pp[1]); return; }
        if (S.tool === 'main') { toggle(); return; }
        video.pause(); try { canvas.setPointerCapture(e.pointerId); } catch (x) {}
        drawing = { t: video.currentTime, kind: S.tool, color: S.color, pts: [pos(e)] }; redraw();
      });
      canvas.addEventListener('pointermove', function (e) { if (!drawing) return; var p = pos(e); if (drawing.kind === 'trait') drawing.pts.push(p); else drawing.pts[1] = p; redraw(); });
      function end() { if (!drawing) return; if (drawing.pts.length > 1 || drawing.kind === 'cercle' || drawing.kind === 'projecteur') { if (drawing.pts.length < 2) drawing.pts.push(drawing.pts[0]); S.drawings.push(drawing); save(); } drawing = null; redraw(); }
      canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
    }
    function undoDraw() { var v = visibleDrawings(); var last = v[v.length - 1] || S.drawings[S.drawings.length - 1]; if (!last) return; S.drawings.splice(S.drawings.indexOf(last), 1); save(); redraw(); }

    // ---------- 3. Actions marquées ----------
    function teamCol(t) { return t === 'adv' ? RED : t === 'nous' ? GOLD : '#9aa6b4'; }
    function addEvent(type) {
      if (!video) return;
      var t = video.currentTime;
      if (t > limit()) return;
      var note = '';
      if (type === 'note') { note = prompt('Votre note à ' + fmt(t) + ' :', '') || ''; if (!note.trim()) return; }
      var ev = { t: t, type: type, team: type === 'mi' || D().solo ? '' : S.team, note: note.trim().slice(0, 200) };
      if (S.num != null && type !== 'mi') ev.n = S.num;
      S.events.push(ev); S.aPlacer = type === 'mi' || type === 'note' ? null : ev;
      S.events.sort(function (a, b) { return a.t - b.t; }); save(); renderMarks(); renderPanel();
      toastIn(fmt(t) + ' · ' + NAME(type) + (ev.n != null ? ' · n° ' + ev.n : ''));
    }
    function renderMarks() {
      if (!marks) return; marks.innerHTML = ''; var d = dur(); if (!d) return;
      if (!pro && d > ESSAI) marks.appendChild(el('div', { class: 'av-essai', style: 'left:' + (ESSAI / d * 100) + '%', title: 'Au-delà : réservé à l’offre Pro' }));
      if (S.poss.length) { var P0 = possSorted(), e0 = possEnd(); P0.forEach(function (p, i) { var b = i + 1 < P0.length ? P0[i + 1].t : e0; if (b > p.t && p.team) marks.appendChild(el('div', { class: 'av-pb', style: 'left:' + (p.t / d * 100) + '%;width:' + ((b - p.t) / d * 100) + '%;background:' + teamCol(p.team), title: 'Ballon : ' + (p.team === 'nous' ? 'nous' : 'adversaire') })); }); }
      S.seqs.forEach(function (q) { marks.appendChild(el('div', { class: 'av-seqb', style: 'left:' + (q.a / d * 100) + '%;width:' + Math.max(0.3, (q.b - q.a) / d * 100) + '%' })); });
      if (S.A != null) marks.appendChild(el('div', { class: 'av-ab', style: 'left:' + (S.A / d * 100) + '%;width:' + Math.max(0.3, ((S.B != null ? S.B : S.A) - S.A) / d * 100) + '%' }));
      S.events.forEach(function (ev) { var pr = ev.st === 'propose', c0 = ev.team ? teamCol(ev.team) : CYAN; marks.appendChild(el('button', { type: 'button', class: 'av-mk', style: 'left:' + (ev.t / d * 100) + '%;background:' + (pr ? 'transparent;border:2px dashed ' + c0 : c0), title: fmt(ev.t) + ' · ' + NAME(ev.type) + (pr ? ' (proposé par l’IA, à valider)' : ''), 'aria-label': fmt(ev.t) + ' ' + NAME(ev.type), onclick: function () { seek(ev.t - 3); } })); });
    }
    function placerSur(ev) {
      var box = el('div', { class: 'av-place' });
      box.appendChild(el('b', {}, label(ev) + ' à ' + fmt(ev.t)));
      if (!D().noPlace) {
        box.appendChild(el('p', { class: 'av-small' }, 'Où ? Touchez l’endroit du terrain (facultatif) : les cartes du rapport se remplissent.'));
        var pg = terrainSvg(S.sport, [ev], { label: 'Touchez pour placer l’action' });
        pg.addEventListener('click', function (e) {
          var r = pg.getBoundingClientRect(), vb = pg.viewBox.baseVal, Dd = D();
          var X = vb.x + (e.clientX - r.left) / r.width * vb.width, Y = vb.y + (e.clientY - r.top) / r.height * vb.height;
          ev.x = Math.max(0, Math.min(1, X / Dd.len)); ev.y = Math.max(0, Math.min(1, Y / Dd.wid)); S.aPlacer = null; save(); renderPanel();
        });
        box.appendChild(pg);
      }
      box.appendChild(numPad(ev));
      box.appendChild(btn('Terminé', function () { S.aPlacer = null; renderPanel(); }));
      return box;
    }
    // Numéro du joueur : pour l'action en cours (ev) ou pour les prochaines actions (ev = null)
    function numPad(ev) {
      var w = el('div', { class: 'av-sec', style: 'gap:.35rem' });
      w.appendChild(el('span', { class: 'av-lbl' }, ev ? 'Qui ? numéro du joueur (facultatif)' : (D().solo ? 'Athlète suivi (n° ou couloir)' : 'Joueur des prochaines actions')));
      var pad = el('div', { class: 'av-nums' }), curN = ev ? ev.n : S.num;
      var none = btn('—', function () { if (ev) { delete ev.n; save(); } else S.num = null; renderPanel(); }, false, 'Aucun'); none.setAttribute('aria-pressed', String(curN == null)); pad.appendChild(none);
      for (var i = 1; i <= D().n; i++) (function (k) { var b = btn(String(k), function () { if (ev) { ev.n = k; save(); } else S.num = k; renderPanel(); }); b.setAttribute('aria-pressed', String(curN === k)); pad.appendChild(b); })(i);
      w.appendChild(pad); return w;
    }
    // ---------- Possession : « qui a le ballon » chronométré (repères nous / adversaire / arrêt de jeu) ----------
    function possSorted() { return S.poss.slice().sort(function (a, b) { return a.t - b.t; }); }
    function possEnd() { var e = S.vu || 0; S.poss.forEach(function (p) { if (p.t > e) e = p.t; }); S.events.forEach(function (x) { if (x.t > e) e = x.t; }); if (video && video.currentTime > e) e = video.currentTime; return Math.min(e, dur() || e, limit()); }
    function possAt(t) { var r = ''; possSorted().forEach(function (p) { if (p.t <= t + 0.01) r = p.team; }); return r; }
    function possStats(from, to) {
      var P = possSorted(), end = possEnd(), o = { nous: 0, adv: 0, arret: 0 };
      from = from || 0; to = to == null ? Infinity : to;
      P.forEach(function (p, i) { var a = Math.max(p.t, from), b = Math.min(i + 1 < P.length ? P[i + 1].t : end, to); if (b > a) o[p.team || 'arret'] += b - a; });
      o.jeu = o.nous + o.adv; o.pc = o.jeu ? Math.round(o.nous / o.jeu * 100) : null; return o;
    }
    function setPoss(team) {
      if (!video) return; var t = video.currentTime; if (t > limit()) return;
      S.poss = S.poss.filter(function (p) { return Math.abs(p.t - t) > 0.3; });
      S.poss.push({ t: t, team: team }); S.poss.sort(function (a, b) { return a.t - b.t; }); if (t > S.vu) S.vu = t;
      save(); renderMarks(); renderPanel(); toastIn(fmt(t) + ' · Ballon : ' + (team === 'nous' ? 'nous' : team === 'adv' ? 'adversaire' : 'arrêt de jeu'));
    }
    function undoPoss() { if (!video || !S.poss.length) return; var t = video.currentTime, P = possSorted(), last = null; P.forEach(function (p) { if (p.t <= t + 0.3) last = p; }); if (!last) last = P[P.length - 1]; S.poss.splice(S.poss.indexOf(last), 1); save(); renderMarks(); renderPanel(); }
    // Intensité : actions marquées par tranche de temps (5 min, ou plus court si la vidéo est courte)
    function intensite(team) {
      var end = possEnd() || 0, W = end > 1800 ? 300 : end > 600 ? 120 : 60, n = Math.max(1, Math.ceil(end / W)), bins = [];
      for (var i = 0; i < n; i++) bins.push(0);
      VAL().forEach(function (e) { if (e.type === 'mi' || e.type === 'note' || (team && e.team !== team)) return; var i = Math.min(n - 1, Math.floor(e.t / W)); bins[i] += e.type === 'sprint' ? 2 : 1; });
      var max = Math.max.apply(null, bins), pic = bins.indexOf(max);
      return { W: W, bins: bins, max: max, pic: pic, parMin: end ? (bins.reduce(function (a, b) { return a + b; }, 0) / (end / 60)) : 0 };
    }
    function half() { var m = S.events.find(function (e) { return e.type === 'mi'; }); return m ? m.t : dur() / 2; }
    function label(ev) { return (ev.src === 'ia' ? '<span class="av-iab">' + (ev.st === 'propose' ? 'IA · à valider' : ev.st === 'corrige' ? 'IA · corrigé' : 'IA · validé') + (ev.conf != null ? ' · ' + Math.round(ev.conf * 100) + ' %' : '') + '</span> ' : '') + NAME(ev.type) + (ev.team ? ' · ' + (ev.team === 'nous' ? 'Nous' : 'Adversaire') : '') + (ev.n != null ? ' · n° ' + ev.n : '') + (ev.note ? ' — ' + esc(ev.note) : ''); }
    function proOnly(label2, fn) { return pro ? btn(label2, fn) : btn('🔒 ' + label2, function () { if (data.offre) data.offre(); }, false, 'Réservé à l’offre Analyse vidéo Pro'); }

    function renderPanel() {
      if (!panel) return; panel.innerHTML = '';
      var tabs = el('div', { class: 'av-tabs', role: 'tablist' });
      [['actions', 'Actions'], ['ia', 'IA'], ['dessin', 'Dessin'], ['seq', 'Séquences'], ['rapport', 'Rapport'], ['questions', 'Questions']].forEach(function (x) {
        tabs.appendChild(el('button', { type: 'button', role: 'tab', 'aria-selected': String(S.tab === x[0]), onclick: function () { S.tab = x[0]; renderPanel(); } }, x[1]));
      });
      panel.appendChild(tabs);
      if (S.tab === 'ia') return renderIA();
      if (S.tab === 'dessin') return renderDraw();
      if (S.tab === 'questions') return renderAsk();
      if (S.tab === 'rapport') return renderReport();
      if (S.tab === 'seq') return renderSeq();
      // actions
      if (!D().solo) {
        var tr = el('div', { class: 'av-row' });
        tr.appendChild(el('span', { class: 'av-lbl' }, 'Équipe'));
        [['nous', 'Nous'], ['adv', 'Adversaire']].forEach(function (x) { var b = btn(x[1], function () { S.team = x[0]; renderPanel(); }, false, x[0] === 'nous' ? 'Touche N' : 'Touche V'); b.setAttribute('aria-pressed', String(S.team === x[0])); tr.appendChild(b); });
        panel.appendChild(tr);
      }
      var ar = el('div', { class: 'av-acts' });
      D().actions.forEach(function (a, i) { var b = btn(esc(a[1]) + (i < 9 ? '<kbd>' + (i + 1) + '</kbd>' : ''), function () { addEvent(a[0]); }); b.style.setProperty('--c', PCOL[a[0]] || '#9aa6b4'); ar.appendChild(b); });
      if (D().mi) { var bm = btn('⏱ ' + D().mi, function () { S.events = S.events.filter(function (e) { return e.type !== 'mi'; }); addEvent('mi'); }, false, 'Marque le début de la 2e période'); bm.style.setProperty('--c', CYAN); ar.appendChild(bm); }
      panel.appendChild(ar);
      if (D().poss) {
        var pr = el('div', { class: 'av-row' }), cur = possAt(video ? video.currentTime : 0);
        pr.appendChild(el('span', { class: 'av-lbl' }, 'Ballon'));
        [['nous', 'Nous l’avons', 'P'], ['adv', 'Adversaire', 'O'], ['', 'Arrêt de jeu', 'I']].forEach(function (x) { var b = btn(x[1] + '<kbd>' + x[2] + '</kbd>', function () { setPoss(x[0]); }, false, 'Touche ' + x[2]); b.setAttribute('aria-pressed', String(S.poss.length > 0 && cur === x[0])); if (x[0]) b.style.setProperty('--c', teamCol(x[0])); pr.appendChild(b); });
        if (S.poss.length) pr.appendChild(btn('↶', undoPoss, false, 'Retirer le dernier repère de ballon'));
        panel.appendChild(pr);
        var ps = possStats();
        panel.appendChild(el('p', { class: 'av-small' }, S.poss.length && ps.jeu ? '<b style="color:#fff">Possession : ' + ps.pc + ' % nous · ' + (100 - ps.pc) + ' % adversaire</b> · temps de jeu effectif ' + fmt(ps.jeu) : 'Possession : touchez « Nous l’avons » ou « Adversaire » à chaque changement de ballon, « Arrêt de jeu » quand le ballon sort. Le temps avec et sans ballon se calcule tout seul.'));
      }
      if (S.aPlacer && S.events.indexOf(S.aPlacer) >= 0) panel.appendChild(placerSur(S.aPlacer));
      else { var det = el('details', {}); det.appendChild(el('summary', {}, (S.num != null ? 'N° ' + S.num + ' sélectionné · ' : '') + 'Joueur des prochaines actions ▾')); det.appendChild(numPad(null)); if (S.num != null) det.open = true; panel.appendChild(det); }
      panel.appendChild(el('p', { class: 'av-small' }, 'Touchez une action au moment où elle se passe : elle se place sur la ligne du temps. Touchez l’heure d’une action pour la revoir.'));
      if (window.matchMedia && window.matchMedia('(pointer: fine)').matches) {
        var kd = el('details', {}); kd.appendChild(el('summary', {}, '⌨ Raccourcis clavier ▾'));
        kd.appendChild(el('div', { class: 'av-keys', style: 'margin-top:.5rem' }, '<div><kbd>Espace</kbd>Lecture / pause</div><div><kbd>← →</kbd>Image par image</div><div><kbd>Maj ← →</kbd>5 secondes</div><div><kbd>1 à 9</kbd>Marquer l’action</div><div><kbd>N V</kbd>Nous / adversaire</div><div><kbd>P O I</kbd>Ballon : nous / adversaire / arrêt</div><div><kbd>A B L</kbd>Boucle A-B</div><div><kbd>S</kbd>Garder la séquence</div><div><kbd>Z</kbd>Annuler le dessin</div>'));
        panel.appendChild(kd);
      }
      if (!S.events.length) { panel.appendChild(el('p', { class: 'av-small' }, 'Aucune action marquée pour l’instant.')); return; }
      var prop = proposals();
      if (prop.length) {
        var pv = el('div', { class: 'av-card av-propose' }); pv.appendChild(el('h4', {}, prop.length + ' proposition' + (prop.length > 1 ? 's' : '') + ' de l’IA à vérifier'));
        pv.appendChild(el('p', { class: 'av-small', style: 'margin:0' }, 'Revoyez chaque moment (touchez l’heure), puis validez ou rejetez. Une proposition ne compte dans aucune statistique tant qu’elle n’est pas validée.'));
        var pr0 = el('div', { class: 'av-row' });
        pr0.appendChild(btn('✓ Tout valider', function () { prop.forEach(function (e) { e.st = 'valide'; }); save(); renderMarks(); renderPanel(); }));
        pr0.appendChild(btn('✕ Tout rejeter', function () { S.events = S.events.filter(function (e) { return e.st !== 'propose'; }); save(); renderMarks(); renderPanel(); }));
        pv.appendChild(pr0); panel.appendChild(pv);
      }
      var list = el('div', { class: 'av-sec', style: 'gap:.3rem;max-height:360px;overflow-y:auto' });
      S.events.slice().reverse().forEach(function (ev) {
        var row = el('div', { class: 'av-ev' + (ev.st === 'propose' ? ' prop' : ''), style: '--c:' + (ev.team ? teamCol(ev.team) : CYAN) });
        row.appendChild(el('button', { type: 'button', class: 't', onclick: function () { seek(ev.t - 3); } }, fmt(ev.t)));
        row.appendChild(el('span', { style: 'flex:1;min-width:0' }, label(ev)));
        if (ev.st === 'propose') row.appendChild(el('button', { type: 'button', class: 'x ok', title: 'Valider', 'aria-label': 'Valider la proposition', onclick: function () { ev.st = 'valide'; save(); renderMarks(); renderPanel(); } }, '✓'));
        if (ev.src === 'ia' && ev.st !== 'propose') row.appendChild(el('button', { type: 'button', class: 'x', title: 'Changer l’action', 'aria-label': 'Corriger l’action', onclick: function () { corriger(ev); } }, '✎'));
        if (ev.type !== 'mi' && ev.type !== 'note') row.appendChild(el('button', { type: 'button', class: 'x', title: 'Position et joueur', 'aria-label': 'Position et joueur', style: 'opacity:' + (ev.x != null || ev.n != null ? 1 : .5), onclick: function () { S.aPlacer = ev; renderPanel(); } }, '📍'));
        row.appendChild(el('button', { type: 'button', class: 'x', 'aria-label': 'Supprimer', onclick: function () { S.events.splice(S.events.indexOf(ev), 1); save(); renderMarks(); renderPanel(); } }, '×'));
        list.appendChild(row);
      });
      panel.appendChild(list);
    }
    // Corriger une action proposée par l'IA : on choisit la bonne action dans la liste de la discipline
    function corriger(ev) {
      var opts = D().actions.filter(function (a) { return a[0] !== 'note'; }), txt = opts.map(function (a, i) { return (i + 1) + '. ' + a[1]; }).join('\n');
      var r = prompt('Quelle est la bonne action à ' + fmt(ev.t) + ' ?\n' + txt, String(opts.map(function (a) { return a[0]; }).indexOf(ev.type) + 1)); if (r == null) return;
      var a = opts[Number(r) - 1]; if (!a) return; if (a[0] !== ev.type) { ev.type = a[0]; ev.st = 'corrige'; } else ev.st = 'valide'; save(); renderMarks(); renderPanel();
    }
    function renderIA() {
      if (!ia) { panel.appendChild(el('p', { class: 'av-small' }, window.CasaIA ? 'Choisissez d’abord une vidéo.' : 'Le module IA n’a pas pu se charger. Vérifiez votre connexion puis rouvrez l’analyse.')); return; }
      var box = el('div', { class: 'av-sec' }); panel.appendChild(box); ia.render(box);
    }
    // Bandeau « au moment affiché » : les chiffres correspondent exactement à l'instant de la vidéo
    function statsAt(t) {
      var Dd = D(), ev = VAL().filter(function (e) { return e.t <= t + 0.05; }), c = {}; ev.forEach(function (e) { var k = e.type + ':' + e.team; c[k] = (c[k] || 0) + 1; });
      var n = function (k, tm) { return c[k + ':' + tm] || 0; }, tiles = [];
      if (Dd.solo) return tiles;
      var score = function (tm) { return S.sport === 'basket' ? 2 * n('but', tm) + 3 * n('but3', tm) + n('cpa', tm) : n('but', tm); };
      var sn = score('nous'), sa = score('adv');
      if (sn || sa) tiles.push([S.sport === 'basket' ? 'Points' : NAME('but').replace(/ à 2 pts$/, '') + 's', sn + ' – ' + sa]);
      var sh = function (tm) { return n('but', tm) + n('tir', tm) + n('tirc', tm) + n('but3', tm) + n('tir3', tm); };
      if (sh('nous') + sh('adv')) tiles.push(['Tirs', sh('nous') + ' – ' + sh('adv')]);
      if (Dd.poss && S.poss.length) { var ps = possStats(0, t); if (ps.jeu) tiles.push(['Possession', ps.pc + ' % – ' + (100 - ps.pc) + ' %']); }
      var pN = n('passe', 'nous') + n('passeko', 'nous'); if (pN) tiles.push(['Passes réussies · nous', Math.round(n('passe', 'nous') / pN * 100) + ' %']);
      return tiles;
    }
    function renderLive() {
      if (!S.live || !video) return;
      var t = video.currentTime, tiles = statsAt(t).concat(ia ? ia.liveTiles(t) : []);
      if (!tiles.length) { S.live.style.display = 'none'; return; }
      S.live.style.display = '';
      S.live.innerHTML = '<span class="av-lbl">À ' + fmt(t) + '</span>' + tiles.map(function (x) { return '<span class="av-lv"><b>' + esc(x[1]) + '</b>' + esc(x[0]) + '</span>'; }).join('');
    }
    function renderDraw() {
      var r1 = el('div', { class: 'av-row' });
      TOOLS.forEach(function (x) { var b = btn(x[1], function () { S.tool = x[0]; player.classList.toggle('draw', x[0] !== 'main'); renderPanel(); }); b.setAttribute('aria-pressed', String(S.tool === x[0])); r1.appendChild(b); });
      panel.appendChild(r1);
      var r2 = el('div', { class: 'av-row' });
      r2.appendChild(el('span', { class: 'av-lbl' }, 'Couleur'));
      COLORS.forEach(function (c) { r2.appendChild(el('button', { type: 'button', class: 'av-btn', 'aria-label': c[0], 'aria-pressed': String(S.color === c[1]), style: 'min-width:42px;padding:0;background:' + c[1] + ';border:2px solid ' + (S.color === c[1] ? '#fff' : 'transparent'), onclick: function () { S.color = c[1]; renderPanel(); } })); });
      panel.appendChild(r2);
      var r3 = el('div', { class: 'av-row' });
      r3.appendChild(btn('↶ Annuler', undoDraw, false, 'Annuler le dernier dessin (Z)'));
      r3.appendChild(btn('Effacer ce moment', function () { var v = visibleDrawings(); S.drawings = S.drawings.filter(function (d) { return v.indexOf(d) < 0; }); save(); redraw(); }));
      r3.appendChild(proOnly('📷 Capture', capture));
      panel.appendChild(r3);
      panel.appendChild(el('p', { class: 'av-small' }, '<b style="color:#fff">Flèche</b> : une passe. <b style="color:#fff">Course</b> : un déplacement sans ballon (pointillés). <b style="color:#fff">Joueur</b> : touchez le joueur puis glissez pour la taille. <b style="color:#fff">Projecteur</b> : assombrit tout sauf le joueur visé. La vidéo se met en pause ; le dessin reste affiché 4 secondes à cet endroit, à chaque lecture.'));
    }
    // Téléphone : feuille de partage (enregistrer dans Photos, WhatsApp…) ; sinon (ou si refusé) : téléchargement
    function download(b, nom) { var u = URL.createObjectURL(b); var a = el('a', { href: u, download: nom }); document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); }
    function give(b, nom) {
      var f = null; try { f = new File([b], nom, { type: b.type }); } catch (e) {}
      var touch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
      if (touch && f && navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f], title: nom }).catch(function (e) { if (!e || e.name !== 'AbortError') download(b, nom); });
      else download(b, nom);
    }
    function capture() {
      var c = document.createElement('canvas'); c.width = video.videoWidth; c.height = video.videoHeight;
      var x = c.getContext('2d'); x.drawImage(video, 0, 0, c.width, c.height); paint(x, c.width, c.height, visibleDrawings());
      var nom = 'analyse-' + fmt(video.currentTime).replace(/^(\d+):(\d+)$/, '$1min$2').replace(/^(\d+):(\d+):(\d+)$/, '$1h$2min$3') + '.png';
      c.toBlob(function (b) { if (b) give(b, nom); }, 'image/png');
    }

    // ---------- 4. Séquences (boucle A-B gardée) ----------
    function keepSeq() {
      if (S.A == null || S.B == null) { toastIn('Placez A puis B sur la vidéo'); return; }
      var nm = prompt('Nom de la séquence :', 'Séquence ' + (S.seqs.length + 1)); if (nm == null) return;
      S.seqs.push({ a: S.A, b: S.B, nom: (nm.trim() || ('Séquence ' + (S.seqs.length + 1))).slice(0, 60) });
      S.seqs.sort(function (x, y) { return x.a - y.a; }); S.A = S.B = null; S.loop = false; save(); renderMarks(); if (S.abInfo) S.abInfo(); renderPanel(); toastIn('Séquence gardée');
    }
    function renderSeq() {
      panel.appendChild(el('p', { class: 'av-small' }, 'Isolez un passage : touchez <b style="color:#fff">[ A</b> au début, <b style="color:#fff">B ]</b> à la fin (sous la vidéo), puis gardez-le. Vos séquences se rejouent une à une ou à la suite, pour la causerie.'));
      var r = el('div', { class: 'av-row' });
      r.appendChild(btn('＋ Garder la boucle A-B', keepSeq, true, 'Touche S'));
      if (S.seqs.length) r.appendChild(proOnly('▶ Tout enchaîner', function () { montageList(S.seqs.map(function (q) { return [q.a, q.b, q.nom]; })); }));
      panel.appendChild(r);
      if (S.A != null) panel.appendChild(el('p', { class: 'av-small' }, 'Boucle en cours : ' + fmt(S.A) + ' → ' + (S.B != null ? fmt(S.B) : '…')));
      if (!S.seqs.length) { panel.appendChild(el('p', { class: 'av-small' }, 'Aucune séquence gardée pour l’instant.')); return; }
      S.seqs.forEach(function (q, i) {
        var row = el('div', { class: 'av-ev', style: '--c:' + CYAN });
        row.appendChild(el('button', { type: 'button', class: 't', onclick: function () { S.A = q.a; S.B = q.b; S.loop = true; renderMarks(); if (S.abInfo) S.abInfo(); seek(q.a); video.play().catch(function () {}); } }, '▶ ' + fmt(q.a)));
        row.appendChild(el('span', { style: 'flex:1;min-width:0' }, esc(q.nom) + ' <span style="color:#9fb3c6">· ' + Math.round(q.b - q.a) + ' s</span>'));
        row.appendChild(el('button', { type: 'button', class: 'x', 'aria-label': 'Renommer', onclick: function () { var n = prompt('Nom de la séquence :', q.nom); if (n && n.trim()) { q.nom = n.trim().slice(0, 60); save(); renderPanel(); } } }, '✎'));
        row.appendChild(el('button', { type: 'button', class: 'x', 'aria-label': 'Supprimer', onclick: function () { S.seqs.splice(i, 1); save(); renderMarks(); renderPanel(); } }, '×'));
        panel.appendChild(row);
      });
    }

    // ---------- 5. Rapport ----------
    function counts(filter) { var o = {}; VAL().filter(filter || function () { return true; }).forEach(function (e) { if (e.type === 'mi' || e.type === 'note') return; var k = e.type + ':' + e.team; o[k] = (o[k] || 0) + 1; }); return o; }
    function anneau(titre, n, total, couleur, detail) {
      var c = el('div', { class: 'av-card' }); c.appendChild(el('h4', {}, esc(titre)));
      var pc = total ? Math.round(n / total * 100) : 0;
      c.appendChild(el('div', { class: 'av-ring' }, '<svg viewBox="0 0 100 100" aria-hidden="true"><circle class="f" cx="50" cy="50" r="40"/><circle cx="50" cy="50" r="40" stroke="' + couleur + '" stroke-dasharray="' + (pc * 2.513).toFixed(1) + ' 300"/></svg><div><strong>' + pc + ' %</strong><span>' + esc(detail) + '</span></div>'));
      return c;
    }
    function athleSplits() {
      var rows = [], start = {}, last = {};
      VAL().forEach(function (e) {
        var who = e.n != null ? 'n° ' + e.n : 'Athlète';
        if (e.type === 'depart') { start[who] = e.t; last[who] = e.t; rows.push([who, 'Départ', fmt(e.t), '0 s', '']); return; }
        if ((e.type === 'passage' || e.type === 'arrivee') && start[who] != null) { rows.push([who, NAME(e.type), fmt(e.t), fmtC(e.t - start[who]), fmtC(e.t - last[who])]); last[who] = e.t; }
      });
      return rows;
    }
    // 1er pilier : l'objectif de l'analyse ; dernier pilier : ce qu'on retient pour agir
    function objectifBox() {
      var b = el('div', { class: 'av-card av-obj' }); b.appendChild(el('h4', {}, 'Objectif de l’analyse'));
      var inp = el('input', { type: 'text', maxlength: '140', placeholder: 'Ex. : resserrer le bloc défensif, mieux sortir le ballon…', 'aria-label': 'Objectif de l’analyse' }); inp.value = S.obj || '';
      inp.addEventListener('change', function () { S.obj = inp.value.trim().slice(0, 140); save(); });
      b.appendChild(inp);
      var ch = el('div', { class: 'av-row' });
      (D().solo ? ['Départ', 'Régularité', 'Technique de course', 'Fin de course'] : ['Organisation défensive', 'Transitions', 'Sortie de balle', 'Coups de pied arrêtés', 'Intensité']).forEach(function (o) { ch.appendChild(btn(o, function () { S.obj = o; save(); renderPanel(); })); });
      b.appendChild(ch);
      return b;
    }
    function retenirBox() {
      var b = el('div', { class: 'av-card av-obj' }); b.appendChild(el('h4', {}, 'À retenir pour la causerie'));
      var ta = el('textarea', { maxlength: '600', placeholder: '3 points concrets maximum, par exemple :\n1. Les lignes trop écartées après la perte\n2. …', 'aria-label': 'À retenir pour la causerie' }); ta.value = S.reco || '';
      ta.addEventListener('change', function () { S.reco = ta.value.trim().slice(0, 600); save(); });
      b.appendChild(ta);
      b.appendChild(el('p', { class: 'av-small', style: 'margin:0' }, 'Conseil : un montage court (3 à 5 minutes de séquences) et 3 recommandations valent mieux qu’une longue liste de constats.'));
      return b;
    }
    // Les chiffres clés : possession, temps avec et sans ballon, frappes, passes, intensité
    function statsBox() {
      var Dd = D(), c = counts(), n = function (k, t) { return c[k + ':' + t] || 0; }, has = function (k) { return Dd.actions.some(function (a) { return a[0] === k; }); };
      var box = el('div', { class: 'av-card', style: 'grid-column:1/-1' }); box.appendChild(el('h4', {}, 'Statistiques du match'));
      var duel = function (k, x, y, fx) { var t = x + y; return '<div class="av-duel"><span class="k">' + esc(k) + '</span><span class="n" style="color:' + GOLD + '">' + (fx ? fx(x) : x) + '</span><span class="b"><i style="width:' + (t ? x / t * 100 : 50) + '%;background:' + GOLD + '"></i><i style="width:' + (t ? y / t * 100 : 50) + '%;background:' + RED + '"></i></span><span class="n" style="color:' + RED + '">' + (fx ? fx(y) : y) + '</span></div>'; };
      var tiles = [], bars = [];
      if (Dd.poss) {
        var ps = possStats();
        if (ps.jeu) {
          bars.push(duel('Possession (%)', ps.pc, 100 - ps.pc));
          bars.push(duel('Temps avec le ballon', ps.nous, ps.adv, fmt));
          tiles.push(['Avec le ballon', fmt(ps.nous)], ['Sans le ballon', fmt(ps.adv)], ['Temps de jeu effectif', fmt(ps.jeu)]);
          if (ps.arret) tiles.push(['Arrêts de jeu', fmt(ps.arret)]);
        }
      }
      if (has('tir') && has('but')) { var sh = function (t) { return n('but', t) + n('tir', t) + n('tirc', t) + n('but3', t) + n('tir3', t); }, fN = sh('nous'), fA = sh('adv'); if (fN + fA) { bars.push(duel(/^Panier/.test(NAME('but')) ? 'Tirs' : 'Frappes', fN, fA)); tiles.push([/^Panier/.test(NAME('but')) ? 'Tirs · nous' : 'Frappes · nous', fN + ' dont ' + (S.sport === 'basket' ? (n('but', 'nous') + n('but3', 'nous')) + ' réussi' + (n('but', 'nous') + n('but3', 'nous') > 1 ? 's' : '') : n('but', 'nous') + ' ' + NAME('but').toLowerCase())]); } }
      if (has('passe')) {
        var pN = n('passe', 'nous') + n('passeko', 'nous'), pA = n('passe', 'adv') + n('passeko', 'adv');
        if (pN + pA) { bars.push(duel('Passes tentées', pN, pA)); if (pN) tiles.push(['Passes réussies · nous', n('passe', 'nous') + ' / ' + pN + ' (' + Math.round(n('passe', 'nous') / pN * 100) + ' %)']); }
      }
      if (has('sprint') && (n('sprint', 'nous') + n('sprint', 'adv'))) bars.push(duel('Efforts intenses', n('sprint', 'nous'), n('sprint', 'adv')));
      var it = intensite('nous'), itA = intensite('adv');
      if (it.max || itA.max) {
        tiles.push(['Intensité · nous', it.parMin.toFixed(1).replace('.', ',') + ' action/min']);
        var mx = Math.max(it.max, itA.max, 1), bw = 100 / it.bins.length;
        var svg = '<svg viewBox="0 0 100 34" preserveAspectRatio="none" style="width:100%;height:70px;display:block" aria-label="Intensité par tranche de ' + Math.round(it.W / 60) + ' min">' + it.bins.map(function (v, i) { var h = v / mx * 30, h2 = (itA.bins[i] || 0) / mx * 30; return '<rect x="' + (i * bw + bw * .12).toFixed(2) + '" y="' + (32 - h).toFixed(2) + '" width="' + (bw * .36).toFixed(2) + '" height="' + h.toFixed(2) + '" fill="' + GOLD + '"/><rect x="' + (i * bw + bw * .52).toFixed(2) + '" y="' + (32 - h2).toFixed(2) + '" width="' + (bw * .36).toFixed(2) + '" height="' + h2.toFixed(2) + '" fill="' + RED + '"/>'; }).join('') + '<line x1="0" y1="32.2" x2="100" y2="32.2" stroke="rgba(255,255,255,.3)" stroke-width=".4"/></svg>';
        bars.push('<div class="av-duel" style="display:block"><span class="k" style="display:block;margin-bottom:.3rem">Intensité par tranche de ' + Math.round(it.W / 60) + ' min (actions marquées, effort intense compté double)' + (it.max ? ' · pic : ' + fmt(it.pic * it.W) + '–' + fmt((it.pic + 1) * it.W) : '') + '</span>' + svg + '</div>');
      }
      if (!tiles.length && !bars.length) { box.appendChild(el('p', { class: 'av-small', style: 'margin:0' }, Dd.poss ? 'Marquez le ballon (Nous l’avons / Adversaire), les passes, les tirs et les efforts : possession, temps avec et sans ballon, frappes, passes et intensité s’affichent ici.' : 'Marquez des actions : les chiffres clés s’affichent ici.')); return box; }
      if (tiles.length) box.appendChild(el('div', { class: 'av-stat' }, tiles.map(function (t) { return '<div><b>' + esc(t[1]) + '</b><span>' + esc(t[0]) + '</span></div>'; }).join('')));
      if (bars.length) box.appendChild(el('div', { class: 'av-sec', style: 'gap:.55rem' }, bars.join('')));
      box.appendChild(el('div', { class: 'av-leg' }, '<span><i style="background:' + GOLD + '"></i>Nous</span><span><i style="background:' + RED + '"></i>Adversaire</span>'));
      return box;
    }
    /* Statistiques avancées calculées à partir des actions VALIDÉES (formules dans « Méthodes de calcul »).
       Une valeur s'affiche « — » quand les actions nécessaires n'ont pas été marquées : jamais de chiffre inventé. */
    function teamStats(tm, numero) {
      var c = {}; VAL().forEach(function (e) { if (e.team !== tm || (numero != null && e.n !== numero)) return; c[e.type] = (c[e.type] || 0) + 1; });
      var n = function (k) { return c[k] || 0; }, pc = function (a, b) { return b ? Math.round(a / b * 1000) / 10 : null; };
      if (S.sport === 'basket') {
        var fgm = n('but') + n('but3'), fga = fgm + n('tir') + n('tir3'), tpm = n('but3'), tpa = tpm + n('tir3'), ftm = n('cpa'), fta = ftm + n('lfko'), pts = 2 * n('but') + 3 * tpm + ftm;
        return { pts: pts, fgm: fgm, fga: fga, fg: pc(fgm, fga), tpm: tpm, tpa: tpa, tp: pc(tpm, tpa), ftm: ftm, fta: fta, ft: pc(ftm, fta), efg: fga ? Math.round((fgm + 0.5 * tpm) / fga * 1000) / 10 : null,
          ts: (fga + 0.44 * fta) ? Math.round(pts / (2 * (fga + 0.44 * fta)) * 1000) / 10 : null, ro: n('rebo'), rd: n('rebd'), ast: n('passed'), stl: n('recup'), blk: n('contre'), tov: n('perte'), pf: n('faute') };
      }
      var tirs = n('but') + n('tir') + n('tirc'), cad = n('but') + n('tirc'), pa = n('passe') + n('passeko');
      return { buts: n('but'), tirs: tirs, cadres: n('tirc') ? cad : null, pcCadres: n('tirc') ? pc(cad, tirs) : null, conv: pc(n('but'), tirs), pa: pa, pr: pc(n('passe'), pa), ast: n('passed'), recup: n('recup'), perte: n('perte'), occ: n('occasion'), faute: n('faute') };
    }
    function v(x, suf) { return x == null ? '—' : String(x).replace('.', ',') + (suf || ''); }
    function advBox() {
      if (S.sport !== 'basket' && S.sport !== 'football') return null;
      var N = teamStats('nous'), Av = teamStats('adv'), rows;
      if (S.sport === 'basket') rows = [['Points', N.pts, Av.pts], ['Tirs réussis / tentés', N.fgm + ' / ' + N.fga, Av.fgm + ' / ' + Av.fga], ['Adresse aux tirs (FG %)', v(N.fg, ' %'), v(Av.fg, ' %')], ['3 pts réussis / tentés', N.tpm + ' / ' + N.tpa, Av.tpm + ' / ' + Av.tpa], ['Adresse à 3 pts', v(N.tp, ' %'), v(Av.tp, ' %')], ['Lancers francs', N.ftm + ' / ' + N.fta, Av.ftm + ' / ' + Av.fta], ['Adresse aux lancers francs', v(N.ft, ' %'), v(Av.ft, ' %')], ['eFG %', v(N.efg, ' %'), v(Av.efg, ' %')], ['True Shooting (TS %)', v(N.ts, ' %'), v(Av.ts, ' %')], ['Rebonds off. / déf.', N.ro + ' / ' + N.rd, Av.ro + ' / ' + Av.rd], ['Passes décisives', N.ast, Av.ast], ['Interceptions', N.stl, Av.stl], ['Contres', N.blk, Av.blk], ['Balles perdues', N.tov, Av.tov]];
      else rows = [['Buts', N.buts, Av.buts], ['Tirs', N.tirs, Av.tirs], ['Tirs cadrés', v(N.cadres), v(Av.cadres)], ['Tirs cadrés (%)', v(N.pcCadres, ' %'), v(Av.pcCadres, ' %')], ['Conversion (buts / tirs)', v(N.conv, ' %'), v(Av.conv, ' %')], ['Passes réussies (%)', v(N.pr, ' %'), v(Av.pr, ' %')], ['Passes décisives', N.ast, Av.ast], ['Occasions', N.occ, Av.occ], ['Récupérations', N.recup, Av.recup], ['Pertes de balle', N.perte, Av.perte]];
      var any = rows.some(function (r) { return r[1] && r[1] !== '—' && r[1] !== '0 / 0' || r[2] && r[2] !== '—' && r[2] !== '0 / 0'; });
      var box = el('div', { class: 'av-card', style: 'grid-column:1/-1' }); box.appendChild(el('h4', {}, 'Statistiques avancées · ' + esc(D().label)));
      if (!any) { box.appendChild(el('p', { class: 'av-small', style: 'margin:0' }, S.sport === 'basket' ? 'Marquez les paniers à 2 et 3 pts, les tirs manqués, les lancers francs, rebonds, passes décisives… : points, adresse, eFG % et True Shooting se calculent ici.' : 'Marquez les buts, les tirs (manqués ou cadrés arrêtés), les passes et les passes décisives : tirs cadrés, conversion et réussite des passes se calculent ici.')); return box; }
      box.appendChild(el('div', { style: 'overflow-x:auto' }, '<table class="av-tbl"><thead><tr><th>Indicateur</th><th style="color:' + GOLD + '">Nous</th><th style="color:' + RED + '">Adv.</th></tr></thead><tbody>' + rows.map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td><td>' + esc(r[2]) + '</td></tr>'; }).join('') + '</tbody></table>'));
      // par joueur (numéro), pour le basket : la feuille de stats individuelle
      if (S.sport === 'basket') {
        var nums = []; VAL().forEach(function (e) { if (e.team === 'nous' && e.n != null && nums.indexOf(e.n) < 0) nums.push(e.n); }); nums.sort(function (a, b) { return a - b; });
        if (nums.length) box.appendChild(el('div', { style: 'overflow-x:auto' }, '<table class="av-tbl"><thead><tr><th>N°</th><th>Pts</th><th>Tirs</th><th>3 pts</th><th>LF</th><th>eFG %</th><th>TS %</th><th>Reb.</th><th>Pd</th><th>Int.</th><th>BP</th></tr></thead><tbody>' + nums.map(function (k) { var P = teamStats('nous', k); return '<tr><td>' + k + '</td><td><b>' + P.pts + '</b></td><td>' + P.fgm + '/' + P.fga + '</td><td>' + P.tpm + '/' + P.tpa + '</td><td>' + P.ftm + '/' + P.fta + '</td><td>' + v(P.efg) + '</td><td>' + v(P.ts) + '</td><td>' + (P.ro + P.rd) + '</td><td>' + P.ast + '</td><td>' + P.stl + '</td><td>' + P.tov + '</td></tr>'; }).join('') + '</tbody></table>'));
      }
      var m = el('details', { class: 'av-meth' }); m.appendChild(el('summary', {}, 'Méthodes de calcul ▾'));
      m.appendChild(el('div', {}, (S.sport === 'basket'
        ? '<p><b>Points</b> = 2 × paniers à 2 pts + 3 × paniers à 3 pts + lancers francs réussis.</p><p><b>FG %</b> = tirs réussis / tirs tentés (2 et 3 pts, hors lancers francs).</p><p><b>eFG %</b> (adresse effective, D. Oliver) = (tirs réussis + 0,5 × paniers à 3 pts) / tirs tentés.</p><p><b>TS %</b> (True Shooting) = points / (2 × (tirs tentés + 0,44 × lancers francs tentés)).</p>'
        : '<p><b>Tirs</b> = buts + tirs manqués + tirs cadrés arrêtés. <b>Tirs cadrés</b> = buts + tirs cadrés arrêtés (affiché seulement si vous marquez les tirs cadrés).</p><p><b>Conversion</b> = buts / tirs. <b>Passes réussies</b> = passes réussies / (réussies + manquées).</p><p>Indicateurs comme xG, xA, xT ou PPDA : pas encore calculés, ils demandent des positions précises de chaque tir et de chaque passe (étape suivante du plan).</p>') +
        '<p>Source : uniquement les actions <b>validées</b> sur cette vidéo (marquées par vous, ou proposées par l’IA puis validées). Ce sont des statistiques BE+, pas des données d’un fournisseur officiel.</p>'));
      box.appendChild(m);
      return box;
    }
    function iaBox() {
      var sm = ia.summary(), box = el('div', { class: 'av-card', style: 'grid-column:1/-1' }); box.appendChild(el('h4', {}, 'BE+ Player Tracker · ' + fmt(sm.range[0]) + ' → ' + fmt(sm.range[1])));
      if (!sm.joueurs.length) { box.appendChild(el('p', { class: 'av-small', style: 'margin:0' }, 'Passage analysé par l’IA. Ouvrez l’onglet IA et touchez un joueur pour le suivre.')); return box; }
      box.appendChild(el('div', { style: 'overflow-x:auto' }, '<table class="av-tbl"><thead><tr><th>Joueur</th><th>Visible</th><th>Distance</th><th>Vitesse max</th><th>Sprints</th></tr></thead><tbody>' + sm.joueurs.map(function (j) { return '<tr><td>' + esc((j.num ? j.num + ' · ' : '') + j.nom) + '</td><td>' + j.visible + ' %</td><td>' + (j.distance_m_estimee == null ? 'indisp.' : j.distance_m_estimee + ' m') + '</td><td>' + (j.vitesse_max_kmh_estimee == null ? 'indisp.' : v(j.vitesse_max_kmh_estimee) + ' km/h') + '</td><td>' + (j.sprints_estimes == null ? 'indisp.' : j.sprints_estimes) + '</td></tr>'; }).join('') + '</tbody></table>'));
      box.appendChild(el('p', { class: 'av-small', style: 'margin:0' }, 'Estimations BE+ calculées sur l’appareil (détection et suivi par IA' + (sm.calibre ? ', terrain calibré à 4 points' : ', terrain non calibré : distances indisponibles') + '). À lire comme des ordres de grandeur.'));
      return box;
    }
    function renderReport() {
      var Dd = D(), types = Dd.actions.filter(function (a) { return a[0] !== 'note'; });
      if (Dd.solo) {
        var rows = athleSplits();
        panel.appendChild(objectifBox());
        panel.appendChild(el('div', { class: 'av-k' }, 'Chronos · ' + esc(Dd.label)));
        if (!rows.length) panel.appendChild(el('p', { class: 'av-small' }, 'Marquez « Départ », puis « Temps de passage » et « Arrivée » au bon moment : les temps se calculent ici. Choisissez le numéro de l’athlète pour suivre plusieurs couloirs.'));
        else panel.appendChild(el('div', { style: 'overflow-x:auto' }, '<table class="av-tbl"><thead><tr><th>Athlète</th><th>Repère</th><th>Vidéo</th><th>Depuis le départ</th><th>Intervalle</th></tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>'));
        panel.appendChild(el('p', { class: 'av-small' }, 'Précision : celle de la vidéo (environ 1/25e de seconde avec « Image par image »). Ce n’est pas un chronométrage officiel.'));
        var tech = VAL().filter(function (e) { return e.type === 'tech' || e.type === 'note'; });
        tech.forEach(function (e) { var r0 = el('div', { class: 'av-ev', style: '--c:' + CYAN }); r0.appendChild(el('button', { type: 'button', class: 't', onclick: function () { seek(e.t - 2); } }, fmt(e.t))); r0.appendChild(el('span', {}, label(e))); panel.appendChild(r0); });
        panel.appendChild(retenirBox());
        panel.appendChild(reportActions());
        return;
      }
      var m = half(), all = counts(), p1 = counts(function (e) { return e.t < m; }), p2 = counts(function (e) { return e.t >= m; });
      var n = function (k, t) { return all[k + ':' + t] || 0; };
      panel.appendChild(objectifBox());
      var ig = el('div', { class: 'av-ig' });
      ig.appendChild(statsBox());
      var adv = advBox(); if (adv) ig.appendChild(adv);
      if (ia && ia.hasData()) ig.appendChild(iaBox());
      var ok = Dd.eff[0], ko = Dd.eff[1];
      [['nous', 'nous', GOLD], ['adv', 'adversaire', RED]].forEach(function (x) { var t = n(ok, x[0]) + n(ko, x[0]); if (t) ig.appendChild(anneau(Dd.eff[2] + ' · ' + x[1], n(ok, x[0]), t, x[2], n(ok, x[0]) + ' sur ' + t + ' · ' + NAME(ok).toLowerCase() + ' / ' + NAME(ko).toLowerCase())); });
      var balN = n('recup', 'nous') + n('perte', 'nous');
      if (balN && ko !== 'perte') ig.appendChild(anneau('Ballons gagnés · nous', n('recup', 'nous'), balN, '#4fbf86', NAME('recup') + ' : ' + n('recup', 'nous') + ' · ' + NAME('perte') + ' : ' + n('perte', 'nous')));
      var duels = types.filter(function (a) { return (n(a[0], 'nous') + n(a[0], 'adv')) > 0; });
      if (duels.length) {
        var dc = el('div', { class: 'av-card' }); dc.appendChild(el('h4', {}, 'Nous · adversaire'));
        duels.forEach(function (a) { var x = n(a[0], 'nous'), y = n(a[0], 'adv'), t = x + y; dc.appendChild(el('div', { class: 'av-duel' }, '<span class="k">' + esc(a[1]) + '</span><span class="n" style="color:' + GOLD + '">' + x + '</span><span class="b"><i style="width:' + (x / t * 100) + '%;background:' + GOLD + '"></i><i style="width:' + (y / t * 100) + '%;background:' + RED + '"></i></span><span class="n" style="color:' + RED + '">' + y + '</span>')); });
        ig.appendChild(dc);
      }
      // cartes du terrain, cadrées selon l'analyse : moitié offensive pour nos tirs, notre moitié pour ceux de l'adversaire
      var places = VAL().filter(function (e) { return e.x != null; });
      var shotT = ok === 'but' && ko === 'tir';
      [[NAME('but') + (shotT ? ' et tirs · nous' : ' · nous'), function (e) { return e.team === 'nous' && (e.type === ok || e.type === ko || e.type === 'occasion'); }, shotT && S.sport !== 'volley' ? 'right' : 'full', [ok, ko, 'occasion']],
       ['Ballons gagnés et perdus · nous', function (e) { return e.team === 'nous' && (e.type === 'recup' || e.type === 'perte'); }, 'full', ['recup', 'perte']],
       [NAME('but') + (shotT ? ' et tirs · adversaire' : ' · adversaire'), function (e) { return e.team === 'adv' && (e.type === ok || e.type === ko || e.type === 'occasion'); }, shotT && S.sport !== 'volley' ? 'left' : 'full', [ok, ko, 'occasion']]].forEach(function (mp) {
        var lst = places.filter(mp[1]); if (!lst.length) return;
        var cc = el('div', { class: 'av-card' }); cc.appendChild(el('h4', {}, esc(mp[0]) + ' (' + lst.length + ')')); cc.appendChild(terrainSvg(S.sport, lst, { label: mp[0], part: mp[2], arrow: mp[2] === 'full' }));
        cc.appendChild(el('div', { class: 'av-leg' }, mp[3].filter(function (k) { return Dd.actions.some(function (a) { return a[0] === k; }); }).map(function (k) { return '<span><i style="background:' + (k === 'tir' ? 'transparent;border:1.5px solid #fff' : PCOL[k]) + '"></i>' + esc(NAME(k)) + '</span>'; }).join('')));
        ig.appendChild(cc);
      });
      // par joueur (nos actions avec un numéro)
      var byN = {}; VAL().forEach(function (e) { if (e.n == null || e.team === 'adv' || e.type === 'mi' || e.type === 'note') return; (byN[e.n] = byN[e.n] || {})[e.type] = (byN[e.n][e.type] || 0) + 1; });
      var nums = Object.keys(byN).map(Number).sort(function (a, b) { return a - b; });
      if (nums.length) {
        var used = types.filter(function (a) { return nums.some(function (k) { return byN[k][a[0]]; }); });
        var pc = el('div', { class: 'av-card', style: 'grid-column:1/-1' }); pc.appendChild(el('h4', {}, 'Par joueur · nous'));
        pc.appendChild(el('div', { style: 'overflow-x:auto' }, '<table class="av-tbl"><thead><tr><th>N°</th>' + used.map(function (a) { return '<th>' + esc(a[1]) + '</th>'; }).join('') + '<th>Total</th></tr></thead><tbody>' + nums.map(function (k) { var tot = 0; return '<tr><td>' + k + '</td>' + used.map(function (a) { var v = byN[k][a[0]] || 0; tot += v; return '<td>' + (v || '·') + '</td>'; }).join('') + '<td><b>' + tot + '</b></td></tr>'; }).join('') + '</tbody></table>'));
        ig.appendChild(pc);
      }
      var d0 = dur(), chrono = VAL().filter(function (e) { return e.type !== 'mi' && e.type !== 'note'; });
      if (d0 && chrono.length) {
        var tc = el('div', { class: 'av-card', style: 'grid-column:1/-1' }); tc.appendChild(el('h4', {}, 'Le match dans le temps'));
        var pts = chrono.map(function (e) { var x = (e.t / d0 * 100).toFixed(2), y = e.team === 'adv' ? 30 : 10; return '<circle cx="' + x + '" cy="' + y + '" r="' + (e.type === 'but' ? 2.6 : 1.6) + '" fill="' + (e.type === 'but' ? GOLD : teamCol(e.team)) + '"><title>' + fmt(e.t) + ' · ' + esc(label(e).replace(/<[^>]+>/g, '')) + '</title></circle>'; }).join('');
        tc.appendChild(el('div', {}, '<svg viewBox="0 0 100 40" preserveAspectRatio="none" style="width:100%;height:90px;display:block"><line x1="0" y1="20" x2="100" y2="20" stroke="rgba(255,255,255,.25)" stroke-width=".3"/>' + (Dd.mi ? '<line x1="' + (m / d0 * 100).toFixed(2) + '" y1="2" x2="' + (m / d0 * 100).toFixed(2) + '" y2="38" stroke="rgba(255,255,255,.4)" stroke-width=".3" stroke-dasharray="1 1"/>' : '') + pts + '</svg>'));
        tc.appendChild(el('div', { class: 'av-leg' }, '<span><i style="background:' + GOLD + '"></i>Nous (en haut)</span><span><i style="background:' + RED + '"></i>Adversaire (en bas)</span><span>Gros point : ' + esc(NAME('but').toLowerCase()) + (Dd.mi ? ' · pointillés : ' + esc(Dd.mi.toLowerCase()) : '') + '</span>'));
        ig.appendChild(tc);
      }
      if (ig.children.length) panel.appendChild(ig);
      if (!places.length && chrono.length) panel.appendChild(el('p', { class: 'av-small' }, 'Astuce : touchez 📍 à côté d’une action pour la placer sur le terrain et noter le joueur. Les cartes et le tableau par joueur apparaissent ici.'));
      var per = !!Dd.mi;
      var rows2 = types.map(function (a) { var k = a[0]; return '<tr><td>' + esc(a[1]) + '</td><td>' + (all[k + ':nous'] || 0) + '</td><td>' + (all[k + ':adv'] || 0) + '</td>' + (per ? '<td>' + (p1[k + ':nous'] || 0) + ' – ' + (p1[k + ':adv'] || 0) + '</td><td>' + (p2[k + ':nous'] || 0) + ' – ' + (p2[k + ':adv'] || 0) + '</td>' : '') + '</tr>'; }).join('');
      if (Dd.poss && S.poss.length) { var pa = possStats(), q1 = possStats(0, m), q2 = possStats(m), pcs = function (o) { return o.pc == null ? '–' : o.pc + ' – ' + (100 - o.pc); }; rows2 = '<tr><td>Possession (%)</td><td>' + (pa.pc == null ? '–' : pa.pc) + '</td><td>' + (pa.pc == null ? '–' : 100 - pa.pc) + '</td>' + (per ? '<td>' + pcs(q1) + '</td><td>' + pcs(q2) + '</td>' : '') + '</tr>' + rows2; }
      panel.appendChild(el('div', { style: 'overflow-x:auto' }, '<table class="av-tbl"><thead><tr><th>Action</th><th>Nous</th><th>Adv.</th>' + (per ? '<th>1re période</th><th>2e période</th>' : '') + '</tr></thead><tbody>' + rows2 + '</tbody></table>'));
      if (per) panel.appendChild(el('p', { class: 'av-small' }, S.events.some(function (e) { return e.type === 'mi'; }) ? 'Périodes séparées par votre repère « ' + esc(Dd.mi) + ' » (' + fmt(m) + ').' : 'Sans repère « ' + esc(Dd.mi) + ' », la vidéo est coupée en deux moitiés égales.'));
      panel.appendChild(retenirBox());
      panel.appendChild(reportActions());
    }
    function reportActions() {
      var r = el('div', { class: 'av-row' }), Dd = D();
      if (!Dd.solo) {
        [['but', 'Montage : ' + NAME('but').toLowerCase()], ['perte', 'Montage : ' + NAME('perte').toLowerCase()], ['', 'Montage de toutes les actions']].forEach(function (x) {
          if (x[0] && !Dd.actions.some(function (a) { return a[0] === x[0]; })) return;
          r.appendChild(proOnly('▶ ' + x[1], function () { montage(function (e) { return e.type !== 'mi' && (!x[0] || e.type === x[0]); }); }));
        });
      }
      r.appendChild(proOnly('🖨 Fiche d’analyse (PDF)', fiche));
      r.appendChild(proOnly('⬇ Tableur (CSV, Excel)', csv));
      r.appendChild(proOnly('⬇ Données (JSON)', json));
      r.appendChild(proOnly('☁ Enregistrer dans BE+ Cloud', versCloud));
      return r;
    }
    function montage(filter) {
      var list = VAL().filter(filter).map(function (e) { return [Math.max(0, e.t - 5), e.t + 3, fmt(e.t) + ' · ' + NAME(e.type)]; });
      if (!list.length) { alert('Aucune action de ce type n’est marquée.'); return; }
      var merged = [list[0]]; list.slice(1).forEach(function (c) { var l = merged[merged.length - 1]; if (c[0] <= l[1]) l[1] = Math.max(l[1], c[1]); else merged.push(c); });
      montageList(merged);
    }
    function montageList(list) { S.loop = false; if (S.abInfo) S.abInfo(); S.play = { list: list, i: 0 }; video.currentTime = list[0][0]; toastIn(list[0][2] || 'Extrait 1 / ' + list.length); video.play().catch(function () {}); }
    function csv() {
      var lines = [['Discipline', 'Temps', 'Secondes', 'Action', 'Équipe', 'Joueur', 'Position X (%)', 'Position Y (%)', 'Note', 'Origine', 'Confiance (%)', 'Statut']].concat(S.events.map(function (e) { return [D().label, fmt(e.t), Math.round(e.t * 100) / 100, NAME(e.type), e.team === 'nous' ? 'Nous' : e.team === 'adv' ? 'Adversaire' : '', e.n != null ? e.n : '', e.x != null ? Math.round(e.x * 100) : '', e.y != null ? Math.round(e.y * 100) : '', e.note || '', e.src === 'ia' ? 'IA' : 'Coach', e.conf != null ? Math.round(e.conf * 100) : '', e.st === 'propose' ? 'À valider' : e.st === 'corrige' ? 'Corrigé' : 'Validé']; }));
      if (ia && ia.hasData()) ia.csvRows().forEach(function (r) { lines.push([D().label, '', '', r[0], '', '', '', '', String(r[1]), 'IA (estimation)', '', '']); });
      possSorted().forEach(function (p) { lines.push([D().label, fmt(p.t), Math.round(p.t), 'Ballon : ' + (p.team === 'nous' ? 'nous' : p.team === 'adv' ? 'adversaire' : 'arrêt de jeu'), p.team === 'nous' ? 'Nous' : p.team === 'adv' ? 'Adversaire' : '', '', '', '', '']); });
      S.seqs.forEach(function (q) { lines.push([D().label, fmt(q.a), Math.round(q.a), 'Séquence (' + Math.round(q.b - q.a) + ' s)', '', '', '', '', q.nom]); });
      var txt = '﻿' + lines.map(function (l) { return l.map(function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; }).join(';'); }).join('\r\n');
      download(new Blob([txt], { type: 'text/csv;charset=utf-8' }), 'rapport-' + S.file.name.replace(/\.[^.]+$/, '') + '.csv');
    }
    // Données complètes (JSON) : pour un tableur, un logiciel d'analyse ou une sauvegarde
    function json() {
      var d = { format: 'BE+ Analyse vidéo Pro', version: 1, exporte_le: new Date().toISOString(), discipline: S.sport, fichier: S.file.name, duree_s: Math.round(dur()),
        actions: S.events.map(function (e) { return { t: Math.round(e.t * 100) / 100, action: e.type, libelle: NAME(e.type), equipe: e.team || null, joueur: e.n != null ? e.n : null, x: e.x != null ? e.x : null, y: e.y != null ? e.y : null, note: e.note || '', origine: e.src === 'ia' ? 'ia' : 'coach', confiance: e.conf != null ? e.conf : null, statut: e.st || 'valide' }; }),
        possession: possSorted(), sequences: S.seqs, objectif: S.obj, a_retenir: S.reco,
        statistiques: (S.sport === 'basket' || S.sport === 'football') ? { nous: teamStats('nous'), adversaire: teamStats('adv'), note: 'Calculées à partir des actions validées uniquement' } : null,
        ia: ia && ia.hasData() ? Object.assign({ note: 'Estimations BE+ calculées sur l’appareil' }, ia.summary()) : null };
      download(new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' }), 'analyse-' + S.file.name.replace(/\.[^.]+$/, '') + '.json');
    }
    // BE+ Cloud (js/cloud.js) : l'analyse (actions, séquences, possession, objectif, à retenir) est enregistrée
    // dans l'espace personnel, et la vidéo aussi si on le souhaite. Point d'accroche : window.CasaCloud.enregistrer.
    function versCloud() {
      if (!S.file) { alert('Choisissez d’abord une vidéo.'); return; }
      var charge = window.CasaCloud ? Promise.resolve() : (window.CasaCharge && window.CASA_LIBS && window.CASA_LIBS.cloud ? window.CasaCharge(window.CASA_LIBS.cloud) : Promise.reject(new Error('BE+ Cloud indisponible')));
      var base = S.file.name.replace(/\.[^.]+$/, ''), jour = new Date().toISOString().slice(0, 10);
      var meta = { categorie: 'analyse', source: 'analyse', discipline: D().label, date_evt: jour, rencontre: base, description: [S.obj ? 'Objectif : ' + S.obj : '', S.reco ? 'À retenir : ' + S.reco : ''].filter(Boolean).join('\n') || null };
      var analyse = { format: 'be-plus-analyse-video', version: 1, discipline: D().label, sport: S.sport, video: { nom: S.file.name, taille: S.file.size, duree: video.duration || null },
        actions: S.events, sequences: S.seqs, possession: S.poss, dessins: S.drawings, objectif: S.obj, a_retenir: S.reco, ia: ia && ia.hasData() ? Object.assign({ note: 'Estimations BE+ calculées sur l’appareil' }, ia.summary()) : null, enregistre_le: new Date().toISOString() };
      var avecVideo = confirm('Enregistrer aussi la vidéo (' + (S.file.size >= 1073741824 ? (S.file.size / 1073741824).toFixed(1) + ' Go' : Math.round(S.file.size / 1048576) + ' Mo') + ') dans BE+ Cloud ?\nOK : l’analyse ET la vidéo. Annuler : seulement l’analyse.');
      charge.then(function () {
        var C = window.CasaCloud;
        var json = new Blob([JSON.stringify(analyse, null, 1)], { type: 'application/json' });
        return C.enregistrer(json, Object.assign({ nom: 'analyse-' + base + '.json' }, meta)).then(function () {
          if (avecVideo) return C.enregistrer(S.file, Object.assign({}, meta, { categorie: 'match', nom: S.file.name, description: 'Vidéo de l’analyse « ' + base + ' »' }));
        });
      }).then(function () { toastIn('Enregistré dans BE+ Cloud ✓'); }, function (e) { alert((e && e.message) || 'Enregistrement impossible.'); });
    }
    // Fiche d'analyse imprimable (Enregistrer en PDF depuis la fenêtre d'impression) : uniquement vos actions marquées
    function fiche() {
      var tmp = el('div', { style: 'position:absolute;left:-9999px;top:0;width:900px' }), keep = panel, keepTab = S.tab;
      panel = el('div'); S.tab = 'rapport'; renderReport(); var rep = panel; panel = keep; S.tab = keepTab;
      rep.querySelectorAll('button').forEach(function (b) { b.remove(); });
      rep.querySelectorAll('input, textarea').forEach(function (f) { var v = f.tagName === 'INPUT' ? S.obj : S.reco; f.replaceWith(el('p', { style: 'margin:0;white-space:pre-line;font-size:13px' }, esc(v || '—'))); });
      tmp.appendChild(rep);
      var evs = S.events.map(function (e) { return '<tr><td>' + fmt(e.t) + '</td><td>' + esc(NAME(e.type)) + '</td><td>' + (e.team === 'nous' ? 'Nous' : e.team === 'adv' ? 'Adversaire' : '') + '</td><td>' + (e.n != null ? e.n : '') + '</td><td>' + esc(e.note || '') + '</td></tr>'; }).join('');
      var seqs = S.seqs.map(function (q) { return '<tr><td>' + fmt(q.a) + ' → ' + fmt(q.b) + '</td><td colspan="4">' + esc(q.nom) + '</td></tr>'; }).join('');
      var d = new Date(), date = d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
      var st = '@page{size:A4;margin:12mm}body{font-family:"League Spartan",Arial,sans-serif;color:#0b1d2b;margin:0}h1{font-size:26px;text-transform:uppercase;margin:0}h1 i{font-style:normal;color:#b8860b}.k{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#7a6a3a;margin:16px 0 6px;font-weight:800}' +
        '.bar{border-bottom:3px solid #f2b33d;padding-bottom:8px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:flex-end}.bar small{font-size:12px;color:#556}' +
        '.av-ig{display:grid;grid-template-columns:1fr 1fr;gap:8px}.av-card{border:1px solid #cfd8e0;padding:8px;break-inside:avoid;background:#0f2a40;color:#fff}.av-card h4{margin:0 0 6px;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#f2b33d}' +
        '.av-ring{display:flex;gap:10px;align-items:center}.av-ring svg{width:70px;height:70px;transform:rotate(-90deg)}.av-ring circle{fill:none;stroke-width:10}.av-ring .f{stroke:rgba(255,255,255,.15)}.av-ring strong{font-size:22px;display:block}.av-ring span{font-size:11px}' +
        '.av-duel{display:grid;grid-template-columns:2em 1fr 2em;gap:4px;align-items:center;font-size:11px}.av-duel .k{grid-column:1/-1}.av-duel .b{display:flex;height:7px;background:rgba(255,255,255,.15)}.av-duel .b i{display:block}.av-leg{font-size:10px;display:flex;gap:8px;flex-wrap:wrap}.av-leg i{display:inline-block;width:8px;height:8px;margin-right:3px}' +
        '.av-pitch{width:100%;display:block}table{width:100%;border-collapse:collapse;font-size:11.5px}th,td{border-bottom:1px solid #dde3ea;padding:4px;text-align:left}th{font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:#7a6a3a}.av-card td,.av-card th{border-color:rgba(255,255,255,.15);color:#fff}.av-small{font-size:11px;color:#556}' +
        '*{-webkit-print-color-adjust:exact;print-color-adjust:exact}';
      var html = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Fiche d’analyse · ' + esc(S.file.name) + '</title><style>' + st + '</style></head><body>' +
        '<div class="bar"><div><h1>BE<i>+</i> · Fiche d’analyse</h1><small>' + esc(D().label) + ' · ' + esc(S.file.name) + '</small></div><small>' + esc(date) + '</small></div>' +
        '<div class="k">Rapport</div>' + rep.innerHTML +
        (seqs ? '<div class="k">Séquences à revoir</div><table><tbody>' + seqs + '</tbody></table>' : '') +
        '<div class="k">Actions marquées (' + S.events.length + ')</div><table><thead><tr><th>Temps</th><th>Action</th><th>Équipe</th><th>N°</th><th>Note</th></tr></thead><tbody>' + evs + '</tbody></table>' +
        '<p class="av-small">Établie à partir des actions validées sur la vidéo (marquées par le coach ou proposées par l’IA puis validées). Distances et vitesses : estimations BE+. Analyse vidéo Pro · Casa Besports.</p></body></html>';
      var fr = el('iframe', { style: 'position:fixed;right:0;bottom:0;width:0;height:0;border:0', title: 'Fiche d’analyse' });
      document.body.appendChild(fr);
      var w = fr.contentWindow, docu = w.document; docu.open(); docu.write(html); docu.close();
      setTimeout(function () { try { w.focus(); w.print(); } catch (e) { download(new Blob([html], { type: 'text/html' }), 'fiche-analyse.html'); } setTimeout(function () { fr.remove(); }, 60000); }, 400);
    }

    // ---------- 6. Questions (réponses calculées à partir des actions marquées) ----------
    var history = [];
    function answer(q) {
      var n = norm(q), m = half(), Dd = D();
      var ev = VAL().filter(function (e) { return e.type !== 'mi'; });
      if (!ev.length) return { text: 'Je réponds à partir des actions que vous marquez. Ouvrez « Actions » et touchez un bouton (' + Dd.actions.slice(0, 3).map(function (a) { return a[1]; }).join(', ') + '…) au bon moment : je pourrai ensuite tout vous dire sur votre ' + (Dd.solo ? 'course' : 'match') + '.' };
      if (/(quel|notre|leur|son|mon).{0,20}temps (fort|faible)|meilleur moment|moins bon moment|quand .{0,30}(mieux|domin)/.test(n) && !Dd.solo) {
        var tm = /advers|adverse|\beux\b|\bleur\b/.test(n) ? 'adv' : null;
        return { text: densest(ev, /faible|moins bon/.test(n), tm) };
      }
      if (/possession|avec le ballon|sans (le )?ballon|temps de jeu/.test(n) && Dd.poss) {
        if (!S.poss.length) return { text: 'Pour la possession, touchez « Nous l’avons » ou « Adversaire » (touches P et O) à chaque changement de ballon, et « Arrêt de jeu » (I) quand le ballon sort.' };
        var po = possStats(), p1 = possStats(0, m), p2 = possStats(m);
        return { text: 'Possession : ' + po.pc + ' % pour nous, ' + (100 - po.pc) + ' % pour l’adversaire. Avec le ballon : ' + fmt(po.nous) + ', sans le ballon : ' + fmt(po.adv) + ', temps de jeu effectif : ' + fmt(po.jeu) + '.' + (Dd.mi && p1.jeu && p2.jeu ? ' 1re période : ' + p1.pc + ' %, 2e période : ' + p2.pc + ' %.' : '') };
      }
      if (/intensit|rythme|cadence/.test(n) && !Dd.solo) {
        var iN = intensite('nous'); if (!iN.max) return { text: 'Rien de marqué pour mesurer l’intensité. Marquez les actions et les « Efforts intenses » au fil du match.' };
        return { text: 'Intensité : ' + iN.parMin.toFixed(1).replace('.', ',') + ' action marquée par minute pour nous. Le pic se situe entre ' + fmt(iN.pic * iN.W) + ' et ' + fmt((iN.pic + 1) * iN.W) + '.' };
      }
      var num = (n.match(/(?:n°|no|numero|joueur)\s*(\d{1,2})/) || [])[1]; num = num != null ? Number(num) : null;
      var type = /\bpasse/.test(n) && Dd.actions.some(function (a) { return a[0] === 'passe'; }) ? (/manq|rat|perdu/.test(n) ? 'passeko' : 'passe') : null; Dd.actions.forEach(function (a) { if (!type && (a[2].test(n) || n.indexOf(norm(a[1])) >= 0)) type = a[0]; });
      var team = /advers|adverse|\beux\b|\bils\b|en face|l autre equipe|visiteur/.test(n) ? 'adv' : /\bnous\b|\bon\b|\bnos\b|\bnotre\b|mon equipe|mes joueurs/.test(n) ? 'nous' : null;
      var per = /(1re|1ere|premiere|1er)\s*(mi|periode|partie)|avant la pause/.test(n) ? 1 : /(2e|2eme|deuxieme|seconde)\s*(mi|periode|partie)|apres la pause/.test(n) ? 2 : 0;
      var list = ev.filter(function (e) { return (!type || e.type === type) && (!team || e.team === team) && (num == null || e.n === num) && (!per || (per === 1 ? e.t < m : e.t >= m)); });
      var what = type ? NAME(type).toLowerCase() : 'action';
      var who = (team === 'adv' ? ' pour l’adversaire' : team === 'nous' ? ' pour nous' : '') + (num != null ? ' du n° ' + num : '');
      var when = per ? (per === 1 ? ' en 1re période' : ' en 2e période') : '';
      var plural = function (k, w) { return k + ' ' + (k > 1 ? w.split(' / ')[0].replace(/^(\S+)/, function (wd) { return /[sx]$/.test(wd) ? wd : wd + 's'; }) : w); };
      if (/montre|voir|revoir|video|montage|rejoue|regarder/.test(n)) {
        if (!list.length) return { text: 'Rien de marqué pour cette question (' + what + who + when + ').' };
        if (!pro) return { text: 'Le montage automatique fait partie de l’offre Analyse vidéo Pro. Voici les moments à revoir :', times: list };
        montage(function (e) { return list.indexOf(e) >= 0; });
        return { text: 'Je lance le montage : ' + plural(list.length, 'extrait') + ' (' + what + who + when + ').', times: list };
      }
      if (/resume|bilan|synthese|rapport|comment s est passe|analyse/.test(n) && !type) {
        if (Dd.solo) { var sp = athleSplits(); return { text: sp.length ? 'Chronos calculés : ' + sp.filter(function (r) { return r[1] !== 'Départ'; }).map(function (r) { return r[0] + ' ' + r[1].toLowerCase() + ' en ' + r[3]; }).join(' ; ') + '.' : 'Marquez un départ puis une arrivée pour obtenir un chrono.' }; }
        var c = counts(), tot = function (k) { return (c[k + ':nous'] || 0) + ' pour nous, ' + (c[k + ':adv'] || 0) + ' pour l’adversaire'; };
        var parts = Dd.actions.map(function (a) { return a[0]; }).filter(function (k) { return k !== 'note' && k !== 'fort' && (c[k + ':nous'] || c[k + ':adv']); }).map(function (k) { return NAME(k) + ' : ' + tot(k); });
        return { text: 'Bilan des ' + ev.length + ' actions marquées. ' + (parts.join('. ') || 'Seulement des notes pour l’instant') + '. ' + densest(ev) };
      }
      if (/compar|difference|plus que|moins que|qui a/.test(n) && type && !Dd.solo) {
        var a1 = ev.filter(function (e) { return e.type === type && e.team === 'nous' && (!per || (per === 1 ? e.t < m : e.t >= m)); }).length;
        var a2 = ev.filter(function (e) { return e.type === type && e.team === 'adv' && (!per || (per === 1 ? e.t < m : e.t >= m)); }).length;
        return { text: NAME(type) + when + ' : ' + a1 + ' pour nous, ' + a2 + ' pour l’adversaire. ' + (a1 === a2 ? 'Égalité.' : (a1 > a2 ? 'Avantage pour nous.' : 'Avantage pour l’adversaire.')) };
      }
      if (/quand|a quel moment|minute|ou |liste/.test(n) || !/combien|nombre/.test(n)) {
        if (!list.length) return { text: 'Rien de marqué pour cette question (' + what + who + when + ').' };
        return { text: plural(list.length, what) + who + when + ', aux moments suivants (touchez pour revoir) :', times: list.slice(0, 30) };
      }
      return { text: plural(list.length, what) + who + when + '.', times: list.slice(0, 30) };
    }
    // la période la plus (ou la moins) riche en actions positives pour nous (tm = 'adv' : du point de vue de l'adversaire)
    function densest(ev, faible, tm) {
      var d = Math.min(dur() || 0, limit()) || (ev.length ? ev[ev.length - 1].t + 1 : 0); if (!ev.length || !d) return '';
      var good = { but: 3, tir: 1, occasion: 2, recup: 1, fort: 2, cpa: 0.5, ace: 2, contre: 1.5, arret: 1, plaquage: 0.5, passe: 0.2, sprint: 0.5 }, bad = { perte: -1, faute: -0.5, passeko: -0.3 };
      var W = Math.max(60, Math.min(600, Math.round(d / 9))), step = Math.max(10, Math.round(W / 6)), best = null;
      for (var s = 0; s < Math.max(1, d - W + 1); s += step) {
        var sc = 0; ev.forEach(function (e) { if (e.t >= s && e.t < s + W) { var v = (good[e.type] || bad[e.type] || 0); sc += (e.team === 'adv') !== (tm === 'adv') ? -v : v; } });
        if (!best || (faible ? sc < best.sc : sc > best.sc)) best = { s: s, sc: sc };
      }
      return (tm === 'adv' ? (faible ? 'Le temps faible de l’adversaire : ' : 'Le temps fort de l’adversaire : ') : (faible ? 'Votre temps faible : ' : 'Votre temps fort : ')) + 'entre ' + fmt(best.s) + ' et ' + fmt(Math.min(d, best.s + W)) + '.';
    }
    function renderAsk() {
      var form = el('form', { class: 'av-row' });
      var q = el('input', { type: 'text', placeholder: 'Ex. : combien de ' + pl(NAME('perte')) + ' en 2e période ?', 'aria-label': 'Votre question', style: 'flex:1;min-width:180px' });
      form.appendChild(q); form.appendChild(el('button', { type: 'submit', class: 'av-btn av-primary' }, 'Demander'));
      function ask(v) { history.unshift({ q: v, a: answer(v) }); history = history.slice(0, 8); renderPanel(); }
      form.addEventListener('submit', function (e) { e.preventDefault(); var v = q.value.trim(); if (v) ask(v); });
      panel.appendChild(form);
      var sug = el('div', { class: 'av-row' }), Dd = D();
      var list = Dd.solo ? ['Fais-moi le bilan', 'Quand a eu lieu l’arrivée ?', 'Liste les points techniques'] :
        ['Fais-moi le bilan', 'Combien de ' + pl(NAME('but')) + ' pour nous ?', 'Quel a été notre temps fort ?'].concat(Dd.poss ? ['Quelle possession ?', 'Quelle intensité ?'] : []).concat(['Qui a eu le plus de ' + pl(NAME('recup')) + ' ?', 'Quand le n° 10 est-il intervenu ?', 'Montre-moi les ' + pl(NAME(Dd.eff[0]))]);
      list.forEach(function (s) { sug.appendChild(btn(esc(s), function () { ask(s); })); });
      panel.appendChild(sug);
      history.forEach(function (h) {
        var box = el('div', { class: 'av-ans' }); box.appendChild(el('div', { class: 'q' }, esc(h.q)));
        var p = el('div', {}, esc(h.a.text)); (h.a.times || []).forEach(function (e) { p.appendChild(el('button', { type: 'button', title: label(e).replace(/<[^>]+>/g, ''), onclick: function () { seek(e.t - 3); } }, fmt(e.t))); });
        box.appendChild(p); panel.appendChild(box);
      });
      panel.appendChild(el('div', { class: 'av-ia' }, '<b>Les réponses viennent de vos actions validées.</b> Pour suivre un joueur, mesurer ses déplacements ou voir sa heatmap, ouvrez l’onglet <b>IA</b> : l’IA regarde la vidéo sur votre appareil, sans rien envoyer. L’assistant qui répond en langage libre à partir de l’analyse complète d’un match viendra avec le serveur de calcul (étape suivante).'));
    }

    // ---------- Raccourcis clavier (ordinateur) ----------
    function onKey(e) {
      if (!video || e.metaKey || e.ctrlKey || e.altKey) return;
      var tg = e.target && e.target.tagName; if (tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT') return;
      var k = e.key, done = true;
      if (k === ' ') toggle();
      else if (k === 'ArrowLeft') { if (e.shiftKey) seek(video.currentTime - 5); else { video.pause(); seek(video.currentTime - 1 / 25); } }
      else if (k === 'ArrowRight') { if (e.shiftKey) seek(video.currentTime + 5); else { video.pause(); seek(video.currentTime + 1 / 25); } }
      else if (/^[1-9]$/.test(k) && D().actions[Number(k) - 1]) addEvent(D().actions[Number(k) - 1][0]);
      else if ((k === 'n' || k === 'N') && !D().solo) { S.team = 'nous'; renderPanel(); toastIn('Équipe : nous'); }
      else if ((k === 'v' || k === 'V') && !D().solo) { S.team = 'adv'; renderPanel(); toastIn('Équipe : adversaire'); }
      else if (k === 'a' || k === 'A') { S.A = video.currentTime; if (S.B != null && S.B <= S.A) S.B = null; renderMarks(); if (S.abInfo) S.abInfo(); toastIn('A · ' + fmt(S.A)); }
      else if (k === 'b' || k === 'B') { if (S.A == null) S.A = Math.max(0, video.currentTime - 8); if (video.currentTime > S.A) { S.B = video.currentTime; S.loop = true; renderMarks(); if (S.abInfo) S.abInfo(); toastIn('Boucle ' + fmt(S.A) + ' → ' + fmt(S.B)); } }
      else if (k === 'l' || k === 'L') { if (S.A != null && S.B != null) { S.loop = !S.loop; if (S.abInfo) S.abInfo(); } }
      else if ((k === 'p' || k === 'P') && D().poss) setPoss('nous');
      else if ((k === 'o' || k === 'O') && D().poss) setPoss('adv');
      else if ((k === 'i' || k === 'I') && D().poss) setPoss('');
      else if (k === 's' || k === 'S') keepSeq();
      else if (k === 'z' || k === 'Z') undoDraw();
      else done = false;
      if (done) e.preventDefault();
    }
    document.addEventListener('keydown', onKey);

    home();
    return { close: function () { try { if (video) video.pause(); } catch (e) {} if (ia) ia.close(); if (S.url) URL.revokeObjectURL(S.url); window.removeEventListener('resize', fit); document.removeEventListener('keydown', onKey); } };
  }

  window.CasaAnalyse = { open: open, mount: mount, ESSAI: ESSAI, terrain: terrainSvg };
})();
