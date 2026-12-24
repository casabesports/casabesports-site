/*
 * Casa Besports — installation de l'application (PWA).
 * - inscrit le service worker (sw.js) : appli installable + lecture hors ligne ;
 * - garde la proposition d'installation d'Android / Chrome / Edge pour le bouton « Installer l'application » ;
 * - sur iPhone (Safari ne propose pas de bouton), CasaPWA.install() renvoie 'ios' : on affiche alors les étapes.
 */
(function () {
  var differe = null;
  var ua = navigator.userAgent || '';
  var ios = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function installee() {
    return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  }
  window.CasaPWA = {
    ios: ios,
    installee: installee,
    peutProposer: function () { return !!differe; },
    install: function () {
      if (installee()) return Promise.resolve('deja');
      if (differe) {
        var p = differe; differe = null;
        p.prompt();
        return p.userChoice.then(function (c) { return c && c.outcome === 'accepted' ? 'ok' : 'refus'; }, function () { return 'refus'; });
      }
      return Promise.resolve(ios ? 'ios' : 'manuel');
    }
  };
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); differe = e;
    try { window.dispatchEvent(new Event('casa-pwa')); } catch (er) {}
  });
  window.addEventListener('appinstalled', function () {
    differe = null;
    try { window.dispatchEvent(new Event('casa-pwa')); } catch (er) {}
  });
  /* ---------- Mise à jour automatique de l'appli installée (téléphone, tablette, ordinateur) ----------
   * À chaque mise en ligne, outils/build.sh change le numéro de version (sw.js, version.json, ?v= des scripts).
   * L'appli vérifie s'il existe une version plus récente : dès l'ouverture (pendant l'écran d'ouverture BE+),
   * quand on revient dessus (retour au premier plan, très important sur iPhone où l'appli reste en veille),
   * à chaque changement de rubrique et toutes les minutes.
   * - Nouvelle version trouvée pendant l'écran d'ouverture ou appli en arrière-plan : recharge invisible.
   * - Sinon : petit bandeau « Nouvelle version disponible » ; la mise à jour se fait toute seule
   *   au prochain changement de rubrique, en quittant l'appli ou après 2 min sans y toucher.
   * La recharge attend vraiment la page fraîche du serveur (jamais l'ancienne copie de l'appli).
   */
  var MAJ = (function () {
    var src = (document.currentScript && document.currentScript.src) || '';
    var m = /[?&]v=([^&#]+)/.exec(src);
    var actuelle = m ? decodeURIComponent(m[1]) : '';
    if (actuelle === '__VERSION__') actuelle = '';            // site lancé sans build (essai en local) : pas de vérification
    var CLE = 'casa-maj-recharge';
    var reveil = Date.now();                                     // dernier moment où l'appli a été ouverte ou remise au premier plan
    var enAttente = false, bandeau = null, enCours = false, dernier = 0;

    function occupe() {
      var a = document.activeElement;
      if (a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)) return true;
      if (document.querySelector('.cba-montage[aria-modal="true"]')) return true;
      var b = document.body;
      return !!(b && (b.classList.contains('rt-on') || b.classList.contains('rt-drag')));   // mode « Retoucher » de l'admin
    }
    // L'écran d'ouverture BE+ (#cb-boot) est-il encore affiché ?
    function ecranOuverture() {
      var b = document.getElementById('cb-boot');
      return !!(b && !b.classList.contains('part'));
    }
    // avecEcran = true : la recharge a lieu sous l'écran d'ouverture, la nouvelle page le prolonge (logo fixe).
    // Sinon, la nouvelle page s'ouvre directement, sans rejouer l'écran de présentation
    // (avant : l'écran d'ouverture passait, revenait soudainement à la recharge, puis repassait).
    var rechargeEnCours = false;
    function recharger(avecEcran) {
      rechargeEnCours = true;
      try { sessionStorage.setItem(CLE, String(Date.now())); sessionStorage.setItem('cb-boot-maj', avecEcran ? 'court' : 'sans'); } catch (er) {}
      // Avec le service worker : on demande la page fraîche au serveur (__cb_pull, voir sw.js), sinon l'appli
      // pouvait se rouvrir sur son ancienne copie quand le réseau traînait plus de 1,2 s
      if (navigator.serviceWorker && navigator.serviceWorker.controller) {
        try { var u = new URL(location.href); u.searchParams.set('__cb_pull', '1'); location.replace(u.href); return; } catch (er) {}
      }
      location.reload();
    }
    // Garde-fou : au plus une recharge automatique toutes les 2 minutes (évite de tourner en boucle
    // si le serveur met un peu de temps à servir partout la nouvelle version)
    function dejaRecharge() {
      try { return Date.now() - Number(sessionStorage.getItem(CLE) || 0) < 120000; } catch (er) { return true; }
    }
    function afficherBandeau() {
      if (bandeau || !document.body) return;
      bandeau = document.createElement('div');
      bandeau.setAttribute('role', 'status');
      bandeau.style.cssText = 'position:fixed;left:50%;top:calc(72px + env(safe-area-inset-top,0px));transform:translateX(-50%);z-index:2147483000;'
        + 'display:flex;align-items:center;gap:.6rem;max-width:calc(100vw - 32px);box-sizing:border-box;padding:.7rem .8rem .7rem 1.1rem;'
        + 'background:#0b0b0b;color:#fff;font:600 13px/1.3 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.35)';
      var t = document.createElement('span'); t.textContent = 'Nouvelle version disponible'; t.style.whiteSpace = 'nowrap';
      var ok = document.createElement('button'); ok.type = 'button'; ok.textContent = 'Mettre à jour';
      ok.style.cssText = 'border:0;background:#fff;color:#0b0b0b;font:700 13px/1 inherit;padding:.6rem .85rem;cursor:pointer;white-space:nowrap';
      var non = document.createElement('button'); non.type = 'button'; non.textContent = '×'; non.setAttribute('aria-label', 'Plus tard');
      non.style.cssText = 'border:0;background:transparent;color:#fff;font:400 22px/1 inherit;padding:0 .3rem;cursor:pointer';
      ok.onclick = function () { recharger(false); };
      non.onclick = function () { if (bandeau) bandeau.remove(); bandeau = null; };
      bandeau.appendChild(t); bandeau.appendChild(ok); bandeau.appendChild(non);
      document.body.appendChild(bandeau);
    }
    // Une nouvelle version est prête : recharge discrète si l'on vient d'ouvrir l'appli, sinon bandeau
    function prete() {
      if (enAttente) return; enAttente = true;
      // Recharge discrète seulement si l'écran d'ouverture est encore là (on ne voit rien) ou si l'appli est en arrière-plan ;
      // sinon petit bandeau, et la mise à jour se fait quand on quitte l'appli ou après 2 min sans y toucher.
      if ((ecranOuverture() || document.visibilityState === 'hidden') && !occupe() && !dejaRecharge()) recharger(ecranOuverture());
      else afficherBandeau();
    }
    // Vérifie version.json (fonctionne même là où le service worker est absent ou capricieux, ex. certains iPhone)
    function verifier(force) {
      if (!actuelle || enCours || enAttente || !navigator.onLine) return;
      if (force !== true && Date.now() - dernier < 20000) return;
      enCours = true; dernier = Date.now();
      if (reg) reg.update().catch(function () {});
      fetch('/version.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        enCours = false;
        if (d && d.version && String(d.version) !== actuelle) {
          // Écran d'ouverture encore affiché : on recharge tout de suite (la page fraîche est demandée au serveur).
          // Sinon on laisse 1 s au nouveau service worker pour s'installer.
          if (ecranOuverture()) prete(); else setTimeout(function () { prete(); }, reg ? 1000 : 0);
        }
        finVerif();
      }, function () { enCours = false; finVerif(); });
    }
    // Première vérification lancée dès maintenant (avant même l'affichage de l'appli) : si l'appli s'est ouverte
    // sur une ancienne copie, la nouvelle version est trouvée pendant l'écran d'ouverture et chargée sans qu'on la voie.
    // L'écran d'ouverture attend la réponse au plus 1,5 s.
    var attenteVerif = [];
    function finVerif() { var l = attenteVerif; attenteVerif = []; l.forEach(function (f) { try { f(); } catch (er) {} }); }
    if (actuelle && navigator.serviceWorker && navigator.serviceWorker.controller && navigator.onLine !== false) {
      verifier(true);
      if (enCours && window.CasaBoot && typeof window.CasaBoot.pret === 'function') {
        var pretOrigine = window.CasaBoot.pret;
        window.CasaBoot.pret = function () {
          var fait = false;
          function suite() { if (fait) return; fait = true; if (!rechargeEnCours) pretOrigine(); }
          if (!enCours) { suite(); return; }
          attenteVerif.push(suite); setTimeout(suite, 1500);
        };
      }
    }
    var reg = null;
    function surveiller(r) {
      reg = r;
      if (!navigator.serviceWorker.controller) return;           // toute première visite : rien à mettre à jour
      // Nouveau service worker en place : on relit le numéro de version (la page vient peut-être déjà d'être mise à jour)
      navigator.serviceWorker.addEventListener('controllerchange', function () { verifier(true); });
    }
    // Une nouvelle version attend (bandeau affiché) : on l'installe sans rien demander dès que possible,
    // c'est-à-dire au retour sur l'appli ou dès que la personne n'est plus en train d'écrire.
    function appliquerSiLibre() {
      if (enAttente && !occupe() && !dejaRecharge()) recharger(false);
    }
    document.addEventListener('visibilitychange', function () {
      // On applique la mise à jour en attente au moment où l'on quitte l'appli (invisible), plus au retour sous les yeux
      if (document.visibilityState === 'hidden') appliquerSiLibre();
      else { reveil = Date.now(); verifier(); }
    });
    window.addEventListener('focus', function () { reveil = Date.now(); verifier(); });
    window.addEventListener('online', function () { verifier(); });
    window.addEventListener('pageshow', function (e) { if (e.persisted) { reveil = Date.now(); verifier(); } });
    setInterval(function () { verifier(); }, 60 * 1000);
    // Changement de rubrique dans l'appli : moment idéal pour appliquer une mise à jour en attente
    // (la personne vient de toucher un lien, la nouvelle rubrique s'ouvre directement dans la nouvelle version).
    var adresseVue = location.pathname + location.hash;
    function changementDeRubrique() {
      var ici = location.pathname + location.hash;
      if (ici === adresseVue) return;                           // fenêtre ouverte par-dessus (même adresse) : rien à faire
      adresseVue = ici;
      if (enAttente) {
        // Jamais au milieu de l'admin, d'un paiement, d'une saisie ou d'une fenêtre ouverte
        if (/^#\/(?:admin|studio|checkout|order|account|espace-partenaire)(?:\/|$)/.test(location.hash)) return;
        setTimeout(function () { if (!occupe() && !document.querySelector('[aria-modal="true"]') && !dejaRecharge()) recharger(false); }, 0);
        return;
      }
      verifier();
      try { if (window.CasaAuth && window.CasaAuth.verifierContenusDoux) window.CasaAuth.verifierContenusDoux(); } catch (er) {}
    }
    try {
      var pushOrigine = history.pushState;
      history.pushState = function () { var r = pushOrigine.apply(this, arguments); changementDeRubrique(); return r; };
    } catch (er) {}
    window.addEventListener('popstate', changementDeRubrique);
    window.addEventListener('hashchange', changementDeRubrique);
    // Bandeau affiché et personne ne touche l'appli depuis 2 minutes (ni clic, ni défilement, ni écriture) : mise à jour automatique
    var geste = Date.now();
    ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(function (ev) { window.addEventListener(ev, function () { geste = Date.now(); }, { passive: true, capture: true }); });
    setInterval(function () { if (enAttente && Date.now() - geste > 120000 && document.visibilityState === 'visible') appliquerSiLibre(); }, 20000);
    window.addEventListener('load', function () { setTimeout(verifier, 2000); });   // secours (première vérification ignorée si trop proche)
    return { surveiller: surveiller, verifier: verifier, version: actuelle };
  })();
  window.CasaPWA.version = MAJ.version;
  window.CasaPWA.verifierMiseAJour = function () { MAJ.verifier(true); };


  /* ---------- Tirer pour actualiser : application installée ou ouverture explicite en mode app ---------- */
  var PARAM_ACTU = '__cb_pull';
  var adresseActu = new URL(location.href);
  if (adresseActu.searchParams.has(PARAM_ACTU)) {
    adresseActu.searchParams.delete(PARAM_ACTU);
    try { history.replaceState(history.state, '', adresseActu.href); } catch (er) {}
  }
  if ((installee() || adresseActu.searchParams.get('app') === '1') && ('ontouchstart' in window || navigator.maxTouchPoints > 0)) {
    (function () {
      var SEUIL = 82;
      var racine = document.documentElement;
      var geste = null, badge = null, etiquette = null, picto = null, message = '', minuterie = null, enCours = false;
      var aReduire = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var zones = '[role="dialog"], form, input, textarea, select, [contenteditable]:not([contenteditable="false"]), '
        + '.art-gallery-track, .leaflet-container, canvas, video, audio, iframe, [data-no-pull-refresh]';
      // Dans l'application seulement, évite qu'un éventuel rafraîchissement natif se lance en parallèle.
      racine.style.overscrollBehaviorY = 'contain';

      function enHaut() {
        var zone = document.scrollingElement || racine;
        return Math.max(window.scrollY || 0, zone.scrollTop || 0) <= 1;
      }
      function ecritureOuDialogue() {
        var champ = document.activeElement;
        return /^(admin|studio|checkout|order|account)$/.test(racine.getAttribute('data-cb-view') || '')
          || /^#\/(?:admin|studio|checkout|order|account)(?:\/|$)/.test(location.hash)
          || !!(champ && champ.matches && (champ.matches('input,textarea,select') || champ.isContentEditable))
          || !!document.querySelector('[aria-modal="true"], body.rt-on, body.rt-drag');
      }
      function zoneInterne(el) {
        if (!el || !el.closest || el.closest(zones)) return true;
        var corps = document.body, scroll = document.scrollingElement;
        for (; el && el !== corps && el !== racine && el !== scroll; el = el.parentElement) {
          var style = window.getComputedStyle(el);
          if ((/(auto|scroll|overlay)/.test(style.overflowY) && el.scrollHeight > el.clientHeight + 1)
            || (/(auto|scroll|overlay)/.test(style.overflowX) && el.scrollWidth > el.clientWidth + 1)) return true;
        }
        return false;
      }
      function afficher(texte, distance, signe) {
        if (!badge) {
          badge = document.createElement('div');
          badge.style.cssText = 'position:fixed;left:50%;top:calc(10px + env(safe-area-inset-top,0px));z-index:2147482000;'
            + 'display:flex;align-items:center;gap:.45rem;pointer-events:none;box-sizing:border-box;'
            + 'width:max-content;max-width:calc(100vw - 24px);padding:.55rem .85rem;border:1px solid #fff4;border-radius:20px;'
            + 'background:#10283a;color:#fff;font:700 13px/1.35 system-ui,sans-serif;box-shadow:0 3px 14px #0004';
          badge.setAttribute('role', 'status');
          picto = document.createElement('span'); picto.setAttribute('aria-hidden', 'true');
          etiquette = document.createElement('span');
          badge.appendChild(picto); badge.appendChild(etiquette);
          document.body.appendChild(badge);
        }
        if (minuterie) clearTimeout(minuterie);
        badge.style.display = 'flex';
        badge.style.transform = 'translate(-50%,' + (aReduire ? 0 : Math.round(Math.min(distance, 110) * 0.19)) + 'px)';
        if (message !== texte) { message = texte; etiquette.textContent = texte; picto.textContent = signe; }
      }
      function masquer() {
        if (badge) { badge.style.display = 'none'; etiquette.textContent = ''; message = ''; }
      }
      function annuler() { geste = null; if (!enCours) masquer(); }

      window.addEventListener('touchstart', function (e) {
        if (enCours) return;
        if (e.touches.length !== 1 || !enHaut() || ecritureOuDialogue() || zoneInterne(e.target)) { annuler(); return; }
        var t = e.touches[0];
        // Les bords de l'écran restent réservés aux gestes de navigation de l'appareil.
        if (t.clientX < 16 || t.clientX > window.innerWidth - 16) return;
        geste = { x: t.clientX, y: t.clientY, id: t.identifier, axe: false, pret: false };
      }, { passive: true, capture: true });
      window.addEventListener('touchmove', function (e) {
        if (!geste) return;
        var t = e.touches[0];
        if (e.touches.length !== 1 || !t || t.identifier !== geste.id || !enHaut() || ecritureOuDialogue()) { annuler(); return; }
        var dx = Math.abs(t.clientX - geste.x), dy = t.clientY - geste.y;
        if (!geste.axe) {
          if (dx < 9 && Math.abs(dy) < 9) return;
          if (dy < 0 || dx > dy * .72) { annuler(); return; }
          geste.axe = true;
        }
        if (e.cancelable) e.preventDefault();
        geste.pret = dy >= SEUIL;
        if (dy < 9) { masquer(); return; }
        afficher(geste.pret ? 'Relâchez pour actualiser' : 'Tirez pour actualiser', dy, geste.pret ? '↑' : '↓');
      }, { passive: false, capture: true });
      window.addEventListener('touchend', function (e) {
        if (!geste) return;
        var fin = Array.prototype.find.call(e.changedTouches, function (t) { return t.identifier === geste.id; });
        var pret = fin && geste.pret && fin.clientY - geste.y >= SEUIL && e.touches.length === 0;
        geste = null;
        if (!pret || !enHaut() || ecritureOuDialogue()) { masquer(); return; }
        if (navigator.onLine === false) {
          afficher('Hors connexion', 0, '↻');
          minuterie = setTimeout(masquer, 1800);
          return;
        }
        enCours = true;
        afficher('Actualisation…', SEUIL, '↻');
        setTimeout(function () {
          if (ecritureOuDialogue()) { enCours = false; masquer(); return; }
          if (navigator.serviceWorker && navigator.serviceWorker.controller) {
            var url = new URL(location.href);
            url.searchParams.set(PARAM_ACTU, '1');
            location.replace(url.href);
          } else location.reload();
        }, 100);
      }, { passive: true, capture: true });
      window.addEventListener('touchcancel', annuler, { passive: true, capture: true });
      window.addEventListener('pageshow', function (e) {
        if (e.persisted) { enCours = false; annuler(); }
      });
    })();
  }

  if ('serviceWorker' in navigator && window.isSecureContext) {
    // Clic sur une notification alors que le site est déjà ouvert : on va à la page annoncée
    navigator.serviceWorker.addEventListener('message', function (e) {
      var d = e.data || {};
      if (d.type !== 'ouvrir' || typeof d.url !== 'string') return;
      try { var u = new URL(d.url, location.href); if (u.origin === location.origin) location.href = u.href; } catch (er) {}
    });
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then(function (r) { MAJ.surveiller(r); return navigator.serviceWorker.ready; }).then(function (reg) {
        // Première visite : les scripts étaient déjà chargés avant le service worker, on lui demande d'en garder une copie
        var urls = [location.pathname + location.search].concat((performance.getEntriesByType ? performance.getEntriesByType('resource') : [])
          .map(function (r) { return r.name; })
          .filter(function (u) { return u.indexOf(location.origin + '/') === 0 && !/\.(mp4|webm|mov|m4v|mp3)(\?|$)/i.test(u); }));
        if (reg.active) reg.active.postMessage({ type: 'garder', urls: urls.slice(0, 200) });
      }).catch(function () {});
    });
  }
})();
