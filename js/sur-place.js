/*!
 * Casa Besports — ouvrir sur place.
 * Règle commune du site, de l'appli et de l'admin : quand on touche « Modifier », « Ouvrir »… sur une ligne,
 * le formulaire ou la fiche s'ouvre à l'emplacement de cette ligne (à sa place, ou juste dessous),
 * jamais en haut de la rubrique ni ailleurs dans la page.
 *
 *   CasaSurPlace.boite(cle, contenu, cls)  enveloppe le formulaire ouvert ; la première fois qu'une clé s'ouvre,
 *                                          la page défile juste assez pour qu'il soit visible (sans saut).
 *   CasaSurPlace.liste(lignes, ouvert, rendreLigne, rendreForm, estNouveau)
 *                                          rend une liste où le formulaire remplace la ligne modifiée ;
 *                                          un nouvel élément s'ouvre en tête de liste, sous le bouton « + Ajouter ».
 *   CasaSurPlace.voir(el)                  fait apparaître un élément sans le faire sauter en haut de l'écran.
 * Les gabarits de index.html font la même chose avec <sc-def> / <sc-use> (voir le moteur de rendu).
 */
var CasaSurPlace = (function () {
  'use strict';
  var derniere = null;

  function voir(el) {
    if (!el) return;
    setTimeout(function () {
      if (!el.isConnected) return;
      try { el.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) { try { el.scrollIntoView(false); } catch (e2) {} }
    }, 40);
  }

  function ajouter(parent, x) {
    if (x == null || x === false) return;
    if (Array.isArray(x)) { x.forEach(function (y) { ajouter(parent, y); }); return; }
    parent.appendChild(x.nodeType ? x : document.createTextNode(String(x)));
  }

  function boite(cle, contenu, cls) {
    var d = document.createElement('div');
    d.className = 'sur-place' + (cls ? ' ' + cls : '');
    d.setAttribute('data-sur-place', String(cle));
    ajouter(d, contenu);
    if (cle !== derniere) { derniere = cle; voir(d); }
    return d;
  }

  // lignes : tableau d'éléments ; ouvert : l'élément en cours de modification (ou null) ;
  // memeElement(a, b) : vrai si a et b sont le même élément (par défaut : même id).
  function liste(lignes, ouvert, rendreLigne, rendreForm, memeElement) {
    var meme = memeElement || function (a, b) { return a && b && a.id != null && a.id === b.id; };
    var out = [], place = false;
    if (ouvert) {
      var dedans = ouvert.id != null && lignes.some(function (l) { return meme(l, ouvert); });
      if (!dedans) { out.push(boite('nouveau', rendreForm(ouvert))); place = true; }
    }
    lignes.forEach(function (l, i) {
      if (ouvert && !place && meme(l, ouvert)) { out.push(boite(ouvert.id, rendreForm(ouvert))); place = true; return; }
      out.push(rendreLigne(l, i));
    });
    return out;
  }

  function oublier() { derniere = null; }

  return { boite: boite, liste: liste, voir: voir, oublier: oublier };
})();
window.CasaSurPlace = CasaSurPlace;
