/*!
 * Casa Besports — « La Bibliothèque BE+ » (menu Plus › Bibliothèque, #/bibliotheque)
 *
 * Des livres numériques (PDF, EPUB) gratuits ou payants, gérés dans l'espace administrateur
 * (Contenus du site › « Bibliothèque : livres numériques », fichier contenus/bibliotheque.js).
 *
 *  - Gratuit : « Lire » ouvre le livre, « Télécharger » l'enregistre. Pour tout le monde, sans compte.
 *  - Payant, vendu par Casa Besports : paiement par carte (Stripe, fonction « paiement », type « livre »).
 *    Le fichier est rangé dans un dossier protégé (stockage « bibliotheque ») : seuls l'acheteur
 *    et l'administrateur peuvent l'ouvrir, avec un lien valable 1 heure. L'achat est enregistré par la
 *    fonction « stripe-webhook » (table livres_achetes) et retrouvé dans « Mes livres » sur tous les appareils.
 *  - Payant, vendu ailleurs : bouton vers la page de l'éditeur ou de la librairie (lienAchat).
 *
 * Mise en place : docs/BIBLIOTHEQUE.md (supabase/bibliotheque.sql, puis redéployer « paiement » et « stripe-webhook »).
 */
var CasaBibliotheque = (function () {
  'use strict';
  var app = null;
  var achats = null;      // identifiants des livres achetés par la personne connectée (null = pas encore lu)
  var achatsDe = '';      // compte pour lequel la liste a été lue
  var lecture = false;    // lecture en cours

  function auth() { return window.CasaAuth; }
  function liste() { return Array.isArray(window.CASA_BIBLIOTHEQUE) ? window.CASA_BIBLIOTHEQUE : []; }
  function rafraichir() { if (app) app.setState({ bibT: Date.now() }); }
  function dire(t) { if (app && app.say) app.say(t); }
  function norm(t) { return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
  function prixDe(l) { var p = Number(String(l && l.prix != null ? l.prix : '').replace(',', '.')); return p > 0 ? Math.round(p * 100) / 100 : 0; }
  function eur(n) { return (Math.round(n * 100) / 100).toFixed(2).replace('.', ',') + ' €'; }
  function estPayant(l) { return l && l.acces === 'payant'; }
  function venduIci(l) { return estPayant(l) && prixDe(l) > 0 && !!l.fichierPrive; }
  function idDe(l, i) { return String(l.id || ('livre-' + i)); }

  // Ce qui empêche un livre d'être montré au public (affiché en jaune dans l'aperçu de l'administrateur)
  function problemes(l) {
    var p = [];
    if (l.droitsVerifies !== true) p.push('cochez « Droits vérifiés »');
    if (l.actif === false) p.push('cochez « Affiché sur le site »');
    if (!estPayant(l) && !l.fichier) p.push('ajoutez le fichier du livre (PDF ou EPUB) ou son adresse');
    if (estPayant(l) && !venduIci(l) && !l.lienAchat) p.push('livre payant : indiquez un prix et envoyez le fichier protégé, ou collez un lien d’achat');
    return p;
  }
  function visibles() {
    return liste().map(function (l, i) { return { l: l, i: i }; })
      .filter(function (x) { return x.l && x.l.titre && (window.CASA_APERCU || !problemes(x.l).length); });
  }

  // Livres achetés : lus une fois par compte (et relus après un paiement)
  function chargerAchats(force) {
    var A = auth(), s = app && app.state;
    if (!A || !A.on || !s || !s.loggedIn) { achats = null; achatsDe = ''; return Promise.resolve([]); }
    var qui = s.email || s.phone || 'compte';
    if (!force && achatsDe === qui) return Promise.resolve(achats || []);
    achatsDe = qui;
    return A.db(function (c) { return c.from('livres_achetes').select('livre_id'); }).then(function (r) {
      achats = (r || []).map(function (x) { return x.livre_id; }); rafraichir(); return achats;
    }, function () { achats = []; return []; }); // table pas encore créée : aucun achat
  }
  function possede(id) { return !!(achats && achats.indexOf(id) >= 0); }

  // Ouvre une adresse dans un nouvel onglet ; la fenêtre est ouverte tout de suite (sinon l'iPhone la bloque)
  function ouvrirApres(promesse) {
    var w = null; try { w = window.open('', '_blank'); } catch (e) {}
    return promesse.then(function (url) {
      if (!url) throw new Error('Livre introuvable.');
      if (w && !w.closed) { try { w.opener = null; } catch (e) {} w.location.href = url; } else location.assign(url);
    }, function (e) { try { if (w) w.close(); } catch (x) {} throw e; });
  }
  function nomFichier(l) {
    var ext = (/\.(pdf|epub)(\?|$)/i.exec(String(l.fichierPrive || l.fichier || '')) || [0, (String(l.format || '').toLowerCase().indexOf('epub') >= 0 ? 'epub' : 'pdf')])[1].toLowerCase();
    var t = norm(l.titre).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'livre';
    return t + '.' + ext;
  }
  // Lien temporaire (1 heure) vers le fichier protégé d'un livre acheté
  function lienProtege(l, telecharger) {
    var A = auth(); if (!A || !A.on) return Promise.reject(new Error('Connexion indisponible.'));
    return A.db(function (c) { return c.storage.from('bibliotheque').createSignedUrl(String(l.fichierPrive).replace(/^\/+/, ''), 3600, telecharger ? { download: nomFichier(l) } : undefined); })
      .then(function (d) { if (!d || !d.signedUrl) throw new Error('Lien de téléchargement indisponible. Réessayez.'); return d.signedUrl; }, function () { throw new Error('Le livre ne s’ouvre pas : reconnectez-vous puis réessayez. Si cela continue, écrivez-nous depuis la page Contact.'); });
  }
  function lireProtege(l) {
    if (lecture) return; lecture = true;
    ouvrirApres(lienProtege(l, false)).then(function () { lecture = false; }, function (e) { lecture = false; dire(e.message); });
  }
  // Télécharger un livre acheté : le fichier est rapatrié puis enregistré sur l'appareil sous un nom lisible
  // (ordinateur : dossier Téléchargements ; iPhone : Fichiers ; Android : Téléchargements). Sans onglet vide.
  function telechargerProtege(l) {
    if (lecture) return; lecture = true;
    dire('Téléchargement du livre…');
    lienProtege(l, true).then(function (url) {
      return fetch(url).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.blob(); }).then(function (b) {
        var u = URL.createObjectURL(b), a = document.createElement('a');
        a.href = u; a.download = nomFichier(l); a.rel = 'noopener'; a.style.display = 'none';
        document.body.appendChild(a); a.click();
        setTimeout(function () { try { URL.revokeObjectURL(u); a.remove(); } catch (e) {} }, 60000);
        dire('Livre téléchargé : « ' + nomFichier(l) + ' » est sur votre appareil.');
      }, function () { location.assign(url); }); // secours : le lien protégé force lui-même le téléchargement
    }).then(function () { lecture = false; }, function (e) { lecture = false; dire(e.message); });
  }

  function acheter(l, id) {
    var s = app.state;
    if (!s.loggedIn) { app.setState({ loginOpen: true, linkSent: false }); dire('Connectez-vous (ou créez votre compte) pour acheter ce livre : il sera rangé dans « Mes livres », sur tous vos appareils.'); return; }
    var P = window.CasaPaiement; if (!P) { dire('La vente en ligne n’est pas encore activée.'); return; }
    app.setState({ bibPay: id });
    P.payer({ type: 'livre', id: id }).catch(function (e) {
      app.setState({ bibPay: '' });
      if (e && e.code === 'deja') { chargerAchats(true); dire('Ce livre est déjà dans « Mes livres ».'); return; }
      dire(e && e.code === 'non_configure' ? 'La vente en ligne de livres n’est pas encore activée. Revenez bientôt !' : (e && e.message) || 'Paiement indisponible pour le moment.');
    });
  }

  // Retour de Stripe après l'achat d'un livre (?paiement=reussi&type=livre&livre=…)
  function retourPaiement(a, r) {
    app = a;
    if (r.etat !== 'reussi') return;
    a.setState({ view: 'bibliotheque', bibF: 'miens', bibId: r.livre || null });
    dire('Paiement reçu, merci ! Votre livre arrive dans « Mes livres »…');
    var essais = 6;
    (function attendre() {
      chargerAchats(true).then(function (ids) {
        if (r.livre && ids.indexOf(r.livre) >= 0) { dire('Votre livre est prêt : « Lire » pour l’ouvrir, « Télécharger » pour le garder sur votre appareil.'); return; }
        if (--essais > 0) setTimeout(attendre, 3000);
        else dire('Le paiement est bien reçu. Le livre apparaîtra dans « Mes livres » d’ici quelques minutes (rechargez la page).');
      });
    })();
  }

  function vals(a) {
    app = a;
    var s = a.state;
    if (s.loggedIn && s.view === 'bibliotheque') chargerAchats(false); else if (!s.loggedIn) { achats = null; achatsDe = ''; }
    var admin = s.role === 'admin';
    var tous = visibles();
    var f = ['tout', 'gratuit', 'payant', 'miens'].indexOf(s.bibF) >= 0 ? s.bibF : 'tout';
    var mesIds = tous.filter(function (x) { return estPayant(x.l) && possede(idDe(x.l, x.i)); });
    if (f === 'miens' && !s.loggedIn) f = 'tout';
    var genres = [];
    tous.forEach(function (x) { var g = String(x.l.genre || '').trim(); if (g && genres.indexOf(g) < 0) genres.push(g); });
    var genre = genres.indexOf(s.bibG) >= 0 ? s.bibG : '';
    var q = norm(s.bibQ || '').trim();
    var choisis = tous.filter(function (x) {
      var l = x.l;
      if (f === 'gratuit' && estPayant(l)) return false;
      if (f === 'payant' && !estPayant(l)) return false;
      if (f === 'miens' && !(estPayant(l) && possede(idDe(l, x.i)))) return false;
      if (genre && String(l.genre || '').trim() !== genre) return false;
      if (q && norm([l.titre, l.auteur, l.genre, l.resume].join(' ')).indexOf(q) < 0) return false;
      return true;
    });

    function prixLabel(l, id) {
      if (!estPayant(l)) return 'Gratuit';
      if (possede(id)) return 'Dans mes livres';
      return prixDe(l) > 0 ? eur(prixDe(l)) : 'Payant';
    }
    function carte(x) {
      var l = x.l, id = idDe(l, x.i), pb = window.CASA_APERCU ? problemes(l) : [];
      return {
        titre: l.titre, auteur: l.auteur || '', hasAuteur: !!l.auteur, img: l.img || '', hasImg: !!l.img, noImg: !l.img,
        genre: l.genre || '', hasGenre: !!l.genre, prix: prixLabel(l, id), prixCls: !estPayant(l) ? 'is-free' : possede(id) ? 'is-mine' : 'is-paid',
        cls: s.bibId === id ? 'is-on' : '', alerte: pb.length > 0, ficheIci: s.bibId === id,
        // La fiche s'ouvre dans la grille, juste sous la rangée du livre touché (et se referme d'un second toucher)
        ouvrir: function () { var re = s.bibId === id; a.setState({ bibId: re ? null : id }); if (!re) setTimeout(function () { var el = document.getElementById('bib-fiche'); if (el) try { el.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) { el.scrollIntoView(); } }, 40); }
      };
    }

    // Fiche du livre choisi
    var sel = tous.filter(function (x) { return idDe(x.l, x.i) === s.bibId; })[0];
    var fiche = { on: false };
    if (sel) {
      var l = sel.l, id = idDe(l, sel.i), pb = window.CASA_APERCU ? problemes(l) : [];
      var payant = estPayant(l), mien = payant && (possede(id) || admin), ici = venduIci(l);
      var meta = [l.genre, l.format, l.pages ? l.pages + ' pages' : '', l.annee].map(function (t) { return String(t || '').trim(); }).filter(Boolean).join(' · ');
      fiche = {
        on: true, titre: l.titre, auteur: l.auteur || '', hasAuteur: !!l.auteur, meta: meta, hasMeta: !!meta,
        img: l.img || '', hasImg: !!l.img, noImg: !l.img,
        resume: l.resume || '', hasResume: !!l.resume, pourquoi: l.pourquoi || '', hasPourquoi: !!l.pourquoi,
        alerte: pb.length ? 'Aperçu seulement, pas encore visible par le public : ' + pb.join(' ; ') + '.' : '', hasAlerte: pb.length > 0,
        prix: prixLabel(l, id), prixCls: !payant ? 'is-free' : possede(id) ? 'is-mine' : 'is-paid',
        // Gratuit
        gratuit: !payant && !!l.fichier, fichier: (window.CasaMedia || String)(l.fichier || ''),
        // Payant acheté (ou administrateur)
        mien: mien && ici, adminSeul: admin && !possede(id) && ici,
        lire: function () { lireProtege(l); }, telecharger: function () { telechargerProtege(l); },
        // Payant pas encore acheté
        achat: payant && ici && !mien, acheter: function () { acheter(l, id); }, busy: s.bibPay === id,
        acheterLabel: s.bibPay === id ? 'Ouverture du paiement…' : 'Acheter · ' + eur(prixDe(l)),
        ailleurs: payant && !!l.lienAchat && !mien, lienAchat: l.lienAchat || '', ailleursLabel: ici ? 'Aussi chez ' + (l.source || 'l’éditeur') : 'Acheter chez ' + (l.source || 'l’éditeur'),
        extrait: payant && !!l.extrait && !mien, lienExtrait: l.extrait || '',
        droits: [l.licence || (payant ? '' : 'Libre de droits'), l.source ? 'source : ' + l.source : ''].filter(Boolean).join(' · '),
        lienSource: l.lienSource || '', hasSource: !!l.lienSource,
        aide: payant && ici && !mien ? 'Paiement sécurisé par carte. Le livre est ensuite rangé dans « Mes livres » : à lire en ligne ou à télécharger (PDF ou EPUB), sur tous vos appareils avec votre compte.' : '',
        fermer: function () { a.setState({ bibId: null }); }
      };
    }

    var filtres = [['tout', 'Tout', tous.length], ['gratuit', 'Gratuits', tous.filter(function (x) { return !estPayant(x.l); }).length], ['payant', 'À acheter', tous.filter(function (x) { return estPayant(x.l); }).length]];
    if (s.loggedIn && mesIds.length) filtres.push(['miens', 'Mes livres', mesIds.length]);
    return {
      has: tous.length > 0, none: !tous.length,
      admin: admin && !window.CASA_APERCU,
      ajouter: function () { if (window.CasaAdmin && window.CasaAdmin.editSection) window.CasaAdmin.editSection('CASA_BIBLIOTHEQUE'); },
      filtres: filtres.filter(function (o) { return o[0] === 'tout' || o[0] === 'miens' || o[2] > 0; }).map(function (o) {
        return { label: o[1], n: String(o[2]), cls: f === o[0] ? 'is-on' : '', sel: f === o[0] ? 'true' : 'false', pick: function () { a.setState({ bibF: o[0], bibId: null }); } };
      }),
      genres: genres.length > 1 ? [{ label: 'Tous les genres', g: '' }].concat(genres.map(function (g) { return { label: g, g: g }; })).map(function (o) {
        return { label: o.label, cls: genre === o.g ? 'is-on' : '', sel: genre === o.g ? 'true' : 'false', pick: function () { a.setState({ bibG: o.g }); } };
      }) : [], hasGenres: genres.length > 1,
      recherche: tous.length >= 6, q: s.bibQ || '', onQ: function (e) { a.setState({ bibQ: e.target.value }); },
      livres: choisis.map(carte), hasLivres: choisis.length > 0, vide: tous.length > 0 && !choisis.length,
      fiche: fiche,
      // Fiche en haut seulement si le livre n'est pas dans la grille affichée (lien direct, filtre qui le cache)
      ficheHaut: !!fiche.on && !choisis.some(function (x) { return idDe(x.l, x.i) === s.bibId; })
    };
  }

  return { vals: vals, retourPaiement: retourPaiement, chargerAchats: chargerAchats, _problemes: problemes };
})();
