/*!
 * Casa Besports — « Vos avis sur BE+ » (#/avis)
 *
 * Chaque membre connecté donne une note (1 à 5 étoiles), un titre et un commentaire,
 * avec sa photo s'il le souhaite (sinon ses initiales). Un seul avis par compte, modifiable ou retirable.
 * Rien n'est publié sans l'administrateur : l'avis arrive « À valider » dans Espace admin › Avis,
 * qui peut aussi y répondre publiquement au nom de BE+.
 *
 * La photo est réduite sur l'appareil (carré de 320 px, environ 30 Ko) avant l'envoi.
 * Mise en place : docs/AVIS.md (supabase/avis.sql, à lancer une fois).
 */
var CasaAvis = (function () {
  'use strict';
  var app = null;
  var liste = null;       // avis publiés (null = pas encore lus)
  var chargement = false;
  var sql = false;        // table pas encore créée dans Supabase
  var mien = null;        // l'avis de la personne connectée (null = aucun)
  var mienDe = '';        // compte pour lequel « mien » a été lu
  var brouillon = null;   // saisie en cours { note, titre, commentaire, nom, ville, photo }
  var envoi = false;

  function auth() { return window.CasaAuth; }
  function rafraichir() { if (app) app.setState({ avT: Date.now() }); }
  function dire(t) { if (app && app.say) app.say(t); }
  function estSql(e) { return /avis_be|avis_publics|does not exist|PGRST20[25]|42P01|42883|schema cache|function/i.test(String((e && (e.message || e.code)) || e || '')); }

  function charger(force) {
    var A = auth();
    if (!A || !A.on) { liste = liste || []; return; }
    if (chargement || (liste && !force)) return;
    chargement = true;
    A.db(function (c) { return c.rpc('avis_publics'); }).then(function (d) {
      liste = d || []; sql = false; chargement = false; rafraichir();
    }, function (e) { liste = []; sql = estSql(e); chargement = false; rafraichir(); });
  }
  function chargerMien(force) {
    var A = auth(), s = app && app.state;
    if (!A || !A.on || !s || !s.loggedIn) { mien = null; mienDe = ''; return; }
    var qui = s.email || s.phone || 'compte';
    if (!force && mienDe === qui) return;
    mienDe = qui;
    A.db(function (c) { return c.auth.getUser().then(function (r) {
      var uid = r && r.data && r.data.user && r.data.user.id;
      if (!uid) return { data: [] };
      return c.from('avis_be').select('*').eq('user_id', uid).limit(1);
    }); }).then(function (d) { mien = (d && d[0]) || null; rafraichir(); }, function (e) { if (estSql(e)) sql = true; mien = null; rafraichir(); });
  }

  // Nom affiché par défaut : prénom + initiale du nom (« Kader A. »)
  function nomParDefaut(s) {
    var p = String(s.name || '').trim().split(/\s+/).filter(Boolean);
    if (!p.length) return '';
    return p[0] + (p[1] ? ' ' + p[1].charAt(0).toUpperCase() + '.' : '');
  }
  function initiales(nom) {
    var p = String(nom || '').replace(/\./g, ' ').trim().split(/\s+/).filter(Boolean);
    return ((p[0] || '?').charAt(0) + (p[1] ? p[1].charAt(0) : '')).toUpperCase();
  }
  function etoiles(n) { var r = Math.round(n * 2) / 2, t = ''; for (var i = 1; i <= 5; i++) t += r >= i ? '★' : '☆'; return t; }
  function dateFr(d) {
    try { return new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return ''; }
  }

  // Photo choisie : recadrée en carré au centre, 320 px, JPEG ; rien d'autre ne quitte l'appareil
  function reduirePhoto(fichier) {
    return new Promise(function (ok, ko) {
      if (!fichier || !/^image\//.test(fichier.type || '')) { ko(new Error('Choisissez une image (photo JPEG, PNG ou HEIC enregistrée en JPEG).')); return; }
      var url = URL.createObjectURL(fichier), img = new Image();
      img.onload = function () {
        try {
          var cote = Math.min(img.naturalWidth, img.naturalHeight), T = 320, cv = document.createElement('canvas');
          cv.width = T; cv.height = T;
          var cx = cv.getContext('2d');
          cx.imageSmoothingQuality = 'high';
          cx.drawImage(img, (img.naturalWidth - cote) / 2, (img.naturalHeight - cote) / 2, cote, cote, 0, 0, T, T);
          URL.revokeObjectURL(url);
          var q = 0.82, d = cv.toDataURL('image/jpeg', q);
          while (d.length > 120000 && q > 0.4) { q -= 0.12; d = cv.toDataURL('image/jpeg', q); }
          ok(d);
        } catch (e) { URL.revokeObjectURL(url); ko(e); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); ko(new Error('Cette image ne s’ouvre pas. Essayez une autre photo.')); };
      img.src = url;
    });
  }

  function demarrer(s) {
    brouillon = mien ? { note: mien.note, titre: mien.titre || '', commentaire: mien.commentaire || '', nom: mien.nom || '', ville: mien.ville || '', photo: mien.photo || '' }
      : { note: 0, titre: '', commentaire: '', nom: nomParDefaut(s), ville: '', photo: '' };
    app.setState({ avForm: true });
    setTimeout(function () { var el = document.getElementById('av-form'); if (el) try { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { el.scrollIntoView(); } }, 40);
  }

  function envoyer() {
    var A = auth(), b = brouillon;
    if (!b || envoi) return;
    if (!b.note) { dire('Choisissez une note, de 1 à 5 étoiles.'); return; }
    var nom = String(b.nom || '').trim();
    if (!nom) { dire('Indiquez le nom à afficher sous votre avis (votre prénom suffit).'); return; }
    var texte = String(b.commentaire || '').trim();
    if (texte.length < 10) { dire('Écrivez quelques mots (10 caractères au moins) pour expliquer votre note.'); return; }
    var ligne = { nom: nom.slice(0, 60), ville: String(b.ville || '').trim().slice(0, 80) || null, note: b.note, titre: String(b.titre || '').trim().slice(0, 90) || null,
      commentaire: texte.slice(0, 1200), photo: b.photo || null, statut: 'en_attente' };
    envoi = true; rafraichir();
    A.db(function (c) {
      return mien ? c.from('avis_be').update(ligne).eq('id', mien.id).select('*') : c.from('avis_be').insert(ligne).select('*');
    }).then(function (d) {
      envoi = false; mien = (d && d[0]) || mien; brouillon = null;
      app.setState({ avForm: false });
      dire('Merci ! Votre avis est bien reçu. Il sera en ligne dès que la rédaction l’aura relu.');
    }, function (e) {
      envoi = false; rafraichir();
      if (estSql(e)) { sql = true; dire('Les avis ne sont pas encore ouverts. Revenez très bientôt !'); return; }
      dire('L’avis n’a pas pu être envoyé : ' + ((e && e.message) || 'réessayez dans un instant.'));
    });
  }

  function retirer() {
    var A = auth();
    if (!mien || !confirm('Retirer votre avis de BE+ ? Il sera effacé pour de bon.')) return;
    A.db(function (c) { return c.from('avis_be').delete().eq('id', mien.id); }).then(function () {
      mien = null; brouillon = null; app.setState({ avForm: false }); charger(true); dire('Votre avis est retiré.');
    }, function (e) { dire('Impossible de retirer l’avis : ' + ((e && e.message) || 'réessayez.')); });
  }

  function vals(a) {
    app = a;
    var s = a.state;
    charger(false);
    if (s.loggedIn) chargerMien(false); else { mien = null; mienDe = ''; }
    var tous = liste || [];
    var nb = tous.length;
    var somme = tous.reduce(function (t, x) { return t + (Number(x.note) || 0); }, 0);
    var moy = nb ? somme / nb : 0;
    var filtre = [1, 2, 3, 4, 5].indexOf(s.avF) >= 0 ? s.avF : 0;
    var avecPhoto = !!s.avPh;
    var repart = [5, 4, 3, 2, 1].map(function (n) {
      var k = tous.filter(function (x) { return Number(x.note) === n; }).length;
      return { n: String(n), label: n + ' ★', k: String(k), pct: nb ? Math.round(k * 100 / nb) : 0, cls: filtre === n ? 'is-on' : '',
        sel: filtre === n ? 'true' : 'false', pick: function () { a.setState({ avF: filtre === n ? 0 : n }); } };
    });
    repart.forEach(function (r) { r.w = 'width:' + r.pct + '%'; });
    var choisis = tous.filter(function (x) { return (!filtre || Number(x.note) === filtre) && (!avecPhoto || !!x.photo); });
    var tri = s.avTri === 'note' ? 'note' : 'recent';
    if (tri === 'note') choisis = choisis.slice().sort(function (x, y) { return (y.note - x.note) || (new Date(y.publie_le) - new Date(x.publie_le)); });

    var b = brouillon || { note: 0, titre: '', commentaire: '', nom: '', ville: '', photo: '' };
    var formOn = !!s.avForm && !!s.loggedIn && !!brouillon;
    var NOTES = ['', 'Décevant', 'Peut mieux faire', 'Correct', 'Très bien', 'Excellent'];
    var statutMien = mien ? ({ en_attente: 'En relecture par la rédaction', publie: 'En ligne', masque: 'Non publié (voir avec la rédaction)' })[mien.statut] || '' : '';

    return {
      sql: sql, ok: !sql,
      charge: liste !== null,
      has: nb > 0, none: liste !== null && nb === 0 && !sql,
      moyenne: nb ? moy.toFixed(1).replace('.', ',') : '–', etoilesMoy: etoiles(moy),
      nbLabel: nb + ' avis' + (nb > 1 ? ' publiés' : ' publié'),
      repart: repart,
      avecPhoto: avecPhoto ? 'true' : 'false', basculerPhoto: function () { a.setState({ avPh: !avecPhoto }); },
      triRecent: tri === 'recent' ? 'true' : 'false', triNote: tri === 'note' ? 'true' : 'false',
      parRecent: function () { a.setState({ avTri: 'recent' }); }, parNote: function () { a.setState({ avTri: 'note' }); },
      filtreOn: !!filtre || avecPhoto, toutVoir: function () { a.setState({ avF: 0, avPh: false }); },
      liste: choisis.map(function (x) {
        return {
          nom: x.nom, ville: x.ville || '', hasVille: !!x.ville, photo: x.photo || '', hasPhoto: !!x.photo, noPhoto: !x.photo, ini: initiales(x.nom),
          etoiles: etoiles(x.note), noteLabel: x.note + ' sur 5', titre: x.titre || '', hasTitre: !!x.titre, texte: x.commentaire || '',
          date: dateFr(x.publie_le), reponse: x.reponse || '', hasReponse: !!x.reponse
        };
      }),
      hasListe: choisis.length > 0, vide: nb > 0 && !choisis.length,

      // Ma participation
      connecte: !!s.loggedIn, deconnecte: !s.loggedIn,
      seConnecter: function () { a.setState({ loginOpen: true, linkSent: false }); dire('Connectez-vous (ou créez votre compte en un instant) pour donner votre avis sur BE+.'); },
      aMien: !!mien && !formOn, pasMien: !mien && !formOn && !!s.loggedIn,
      mien: mien ? { etoiles: etoiles(mien.note), titre: mien.titre || '', hasTitre: !!mien.titre, texte: mien.commentaire, statut: statutMien,
        statutCls: 'av-st-' + mien.statut, photo: mien.photo || '', hasPhoto: !!mien.photo, noPhoto: !mien.photo, ini: initiales(mien.nom), nom: mien.nom,
        reponse: mien.reponse || '', hasReponse: !!mien.reponse } : { },
      ecrire: function () { if (!s.loggedIn) { a.setState({ loginOpen: true, linkSent: false }); return; } demarrer(s); },
      retirer: retirer,

      // Formulaire
      form: {
        on: formOn, modif: !!mien,
        titreForm: mien ? 'Modifier mon avis' : 'Donner mon avis sur BE+',
        etoiles: [1, 2, 3, 4, 5].map(function (n) {
          return { n: String(n), on: b.note >= n ? 'is-on' : '', sel: b.note === n ? 'true' : 'false', aria: n + ' étoile' + (n > 1 ? 's' : '') + ' : ' + NOTES[n],
            pick: function () { b.note = n; rafraichir(); } };
        }),
        noteMot: b.note ? NOTES[b.note] : 'Touchez les étoiles pour noter',
        titre: b.titre, onTitre: function (e) { b.titre = e.target.value; },
        commentaire: b.commentaire, onCommentaire: function (e) { b.commentaire = e.target.value; },
        nom: b.nom, onNom: function (e) { b.nom = e.target.value; },
        ville: b.ville, onVille: function (e) { b.ville = e.target.value; },
        photo: b.photo, hasPhoto: !!b.photo, noPhoto: !b.photo, photoLabel: b.photo ? 'Changer de photo' : 'Ajouter ma photo', ini: initiales(b.nom || nomParDefaut(s)),
        onPhoto: function (e) {
          var f = e.target.files && e.target.files[0]; e.target.value = '';
          if (!f) return;
          reduirePhoto(f).then(function (d) { b.photo = d; rafraichir(); }, function (er) { dire(er.message || 'Photo illisible.'); });
        },
        sansPhoto: function () { b.photo = ''; rafraichir(); },
        busy: envoi, envoyerLabel: envoi ? 'Envoi…' : (mien ? 'Envoyer la nouvelle version' : 'Envoyer mon avis'),
        envoyer: envoyer,
        annuler: function () { brouillon = null; a.setState({ avForm: false }); }
      },
      admin: s.role === 'admin',
      moderer: function () { if (window.CasaAdmin && window.CasaAdmin.ouvrirOnglet) window.CasaAdmin.ouvrirOnglet('avis'); else a.go('admin'); }
    };
  }

  return { vals: vals, recharger: function () { charger(true); }, _etoiles: etoiles, _initiales: initiales };
})();
