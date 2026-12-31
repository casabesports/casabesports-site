/*
 * Casa Besports — « Sur le fil » : les vêtements de la boutique exposés sur un cordage, comme dans un atelier.
 * Chaque pièce pend à son cintre et se balance doucement ; on fait défiler le fil du doigt (téléphone) ou
 * avec la souris / les flèches (ordinateur). La pièce au centre (ou survolée) s'avance et affiche son nom et son prix.
 * Un toucher la « décroche » : elle glisse jusqu'à la grande photo de sa fiche (View Transitions quand le
 * navigateur le permet, sinon une petite levée du cintre), et l'achat se fait comme avant sur la fiche.
 * Masquable dans l'admin : Boutique › Présentation, case « filMasque ».
 */
window.CasaFil = (function () {
  'use strict';
  // Seuls les vêtements montent sur le fil (pas les tasses, gourdes, carnets…)
  var VETEMENTS = { tee: 1, hoodie: 1, pull: 1, crew: 1, jogger: 1, short: 1, jacket: 1, maillot: 1, jersey: 1, polo: 1, dress: 1 };
  var MAX = 24;
  var reduit = function () { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

  function estVetement(p) { return !!p && !!p.img && !!VETEMENTS[String(p.type || '').toLowerCase()] && p.disponibilite !== 'rupture'; }

  // Ouvre la fiche : la pièce cliquée devient la grande photo de la fiche
  function decrocher(el, ouvrir) {
    var img = el && el.querySelector('.fil-img');
    var vt = typeof document.startViewTransition === 'function' && !reduit();
    if (!img || !vt) {
      if (el && !reduit()) { el.classList.add('fil-leve'); setTimeout(ouvrir, 260); } else ouvrir();
      return;
    }
    img.style.viewTransitionName = 'fil-piece';
    var root = document.documentElement; root.classList.add('fil-vt');
    try {
      var t = document.startViewTransition(function () { return new Promise(function (res) { ouvrir(res); setTimeout(res, 600); }); });
      t.finished.then(fin, fin);
    } catch (e) { fin(); ouvrir(); }
    function fin() { root.classList.remove('fil-vt'); try { img.style.viewTransitionName = ''; } catch (e) {} }
  }

  // Pièce au centre du fil (téléphone) : elle s'avance et sa légende s'affiche
  function centre(piste) {
    var its = piste.querySelectorAll('.fil-it'); if (!its.length) return;
    var r = piste.getBoundingClientRect(), mid = r.left + r.width / 2, best = null, bd = 1e9;
    for (var i = 0; i < its.length; i++) { var b = its[i].getBoundingClientRect(), d = Math.abs(b.left + b.width / 2 - mid); if (d < bd) { bd = d; best = its[i]; } }
    marquer(piste, best);
  }
  function marquer(piste, it) {
    if (!it) return;
    var its = piste.querySelectorAll('.fil-it');
    for (var i = 0; i < its.length; i++) its[i].classList.toggle('is-on', its[i] === it);
    var sec = piste.closest('.fil'); if (!sec) return;
    var n = sec.querySelector('.fil-cap-n'), pr = sec.querySelector('.fil-cap-p'), k = sec.querySelector('.fil-cap-k');
    if (n) n.textContent = it.getAttribute('data-nom') || '';
    if (pr) pr.textContent = it.getAttribute('data-prix') || '';
    if (k) k.textContent = it.getAttribute('data-num') || '';
  }

  // Écouteurs posés une seule fois sur le document : ils survivent aux nouveaux rendus de la page
  var pose = false;
  function poser() {
    if (pose) return; pose = true;
    var raf = 0;
    document.addEventListener('scroll', function (e) {
      var p = e.target && e.target.classList && e.target.classList.contains('fil-piste') ? e.target : null; if (!p) return;
      if (raf) return; raf = requestAnimationFrame(function () { raf = 0; centre(p); });
    }, true);
    document.addEventListener('mouseover', function (e) {
      var it = e.target && e.target.closest && e.target.closest('.fil-it'); if (!it) return;
      var p = it.closest('.fil-piste'); if (p) marquer(p, it);
    });
    document.addEventListener('focusin', function (e) {
      var it = e.target && e.target.closest && e.target.closest('.fil-it'); if (!it) return;
      var p = it.closest('.fil-piste'); if (p) marquer(p, it);
    });
  }

  function defiler(sens) {
    var p = document.querySelector('.fil-piste'); if (!p) return;
    p.scrollBy({ left: sens * Math.max(220, p.clientWidth * 0.7), behavior: reduit() ? 'auto' : 'smooth' });
  }

  // Données du gabarit (index.html, section « Sur le fil »)
  function vm(app, produits, ouvrirFiche, prix, actif) {
    poser();
    var BQ = window.CASA_BOUTIQUE || {};
    if (BQ.filMasque === true || !actif) return { show: false };
    var list = (produits || []).filter(estVetement).slice(0, MAX);
    if (list.length < 3) return { show: false };
    var total = list.length;
    var items = list.map(function (p, i) {
      var pr = prix(p);
      return {
        img: p.img, nom: p.name, prix: pr, num: String(i + 1).padStart(2, '0') + ' / ' + String(total).padStart(2, '0'),
        aria: p.name + ', ' + pr + ' : ouvrir la fiche',
        // Balancement décalé d'une pièce à l'autre, pour un fil vivant
        style: '--fil-d:' + (-(i * 0.73) % 5).toFixed(2) + 's;--fil-a:' + (1.2 + (i % 3) * 0.45).toFixed(2) + 'deg',
        cls: i === 0 ? 'fil-it is-on' : 'fil-it',
        open: function (e) { var el = e && e.currentTarget; decrocher(el, function (done) { ouvrirFiche(p.id, done); }); }
      };
    });
    return {
      show: true, items: items,
      titre: BQ.filTitre || 'Sur le fil',
      texte: BQ.filTexte || 'Les pièces de l’Atelier, suspendues comme en boutique. Faites glisser le fil, touchez une pièce pour la décrocher.',
      capNom: items[0].nom, capPrix: items[0].prix, capNum: items[0].num,
      prec: function () { defiler(-1); }, suiv: function () { defiler(1); }
    };
  }

  return { vm: vm, estVetement: estVetement };
})();
