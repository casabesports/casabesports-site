/*!
 * Casa Besports — bouton « Partager » de l'en-tête (site et application installée).
 *
 * Dans l'application installée (PWA), il n'y a ni barre d'adresse ni bouton de partage du navigateur :
 * cette fenêtre les remplace. Elle permet de :
 *   • partager la page affichée (fenêtre de partage du téléphone : WhatsApp, Messages, Instagram, Mail…) ;
 *   • copier son lien ;
 *   • l'envoyer directement par WhatsApp, SMS, e-mail, Facebook, Messenger ou LinkedIn ;
 *   • partager un autre lien (collé) ;
 *   • partager un fichier ou une photo du téléphone (PDF, image, vidéo…).
 * Rien n'est envoyé à Casa Besports : tout passe par le téléphone ou l'ordinateur de la personne.
 */
var CasaPartager = (function () {
  'use strict';

  var ICO = {
    partager: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"></path><path d="M7.5 7.5 12 3l4.5 4.5"></path><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"></path></svg>',
    lien: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"></path><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"></path></svg>',
    fichier: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"></path><path d="M14 3v5h5"></path><path d="M12 18v-6M9.5 14.5 12 12l2.5 2.5"></path></svg>',
    autre: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"></path></svg>'
  };

  // Adresse publique : celle où l'appli tourne (casabesports.pages.dev aujourd'hui, casabesports.fr après bascule)
  function origine() {
    try {
      if (/^https?:$/.test(location.protocol) && !/^(localhost|127\.|0\.0\.0\.0)/.test(location.hostname)) return location.origin;
      var u = window.CASA_SITE_URL; if (u && /^https?:/.test(u)) return u.replace(/\/+$/, '');
    } catch (e) {}
    return 'https://casabesports.pages.dev';
  }
  // Adresse de la page affichée : chemin lisible (/actualites/…) quand il existe, sinon l'adresse #/… de l'appli
  function adressePage(app) {
    var st = (app && app.state) || {};
    var chemin = '/';
    try { if (typeof cbPathOf === 'function') chemin = cbPathOf(st); } catch (e) {}
    if (chemin === '/' && st.view && st.view !== 'home') {
      var h = String(location.hash || '');
      if (/^#\/./.test(h)) return origine() + '/' + h;
    }
    return origine() + chemin;
  }
  function titrePage() {
    var t = String(document.title || '').trim();
    return t || 'Casa Besports · BE+';
  }

  function dire(app, m) { if (app && typeof app.say === 'function') app.say(m); }
  function copier(txt) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(txt);
    return new Promise(function (ok, ko) {
      try {
        var ta = document.createElement('textarea'); ta.value = txt; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select(); var r = document.execCommand('copy'); ta.remove(); r ? ok() : ko();
      } catch (e) { ko(e); }
    });
  }

  function el(tag, attrs, html) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { if (k === 'onclick') n.addEventListener('click', attrs[k]); else n.setAttribute(k, attrs[k]); });
    if (html != null) n.innerHTML = html;
    return n;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var ouverte = null;
  function fermer() {
    if (!ouverte) return;
    var o = ouverte; ouverte = null;
    document.removeEventListener('keydown', o.touche);
    o.racine.remove();
    try { if (o.retour && o.retour.focus) o.retour.focus(); } catch (e) {}
  }

  // Liens directs vers les applications les plus courantes (utilisés tels quels sur ordinateur et en secours)
  function cibles(url, titre) {
    var u = encodeURIComponent(url), t = encodeURIComponent(titre), tu = encodeURIComponent(titre + ' · ' + url);
    var ios = /iPhone|iPad|iPod/i.test(navigator.userAgent);
    return [
      { nom: 'WhatsApp', href: 'https://wa.me/?text=' + tu },
      { nom: 'SMS', href: 'sms:' + (ios ? '&' : '?') + 'body=' + tu },
      { nom: 'E-mail', href: 'mailto:?subject=' + t + '&body=' + tu },
      { nom: 'Facebook', href: 'https://www.facebook.com/sharer/sharer.php?u=' + u },
      { nom: 'Messenger', href: 'fb-messenger://share/?link=' + u, mobile: true },
      { nom: 'LinkedIn', href: 'https://www.linkedin.com/sharing/share-offsite/?url=' + u },
      { nom: 'X', href: 'https://x.com/intent/post?text=' + t + '&url=' + u }
    ].filter(function (c) { return !c.mobile || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent); });
  }

  function partagerNatif(donnees) {
    if (!navigator.share) return Promise.reject(new Error('indispo'));
    return navigator.share(donnees);
  }

  function ouvrir(app, opts) {
    fermer();
    opts = opts || {};
    var url = opts.url || adressePage(app);
    var titre = opts.titre || titrePage();
    var natif = !!navigator.share;

    var racine = el('div', { class: 'pg-root bn-scope' });
    var fond = el('div', { class: 'pg-ov', 'aria-hidden': 'true', onclick: fermer });
    var boite = el('div', { class: 'pg-box', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'pg-t' });
    boite.appendChild(el('div', { class: 'pg-h' },
      '<span class="pg-poignee" aria-hidden="true"></span>' +
      '<h2 id="pg-t" class="pg-t">Partager</h2>' +
      '<button type="button" class="pg-x" aria-label="Fermer"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg></button>'));
    boite.querySelector('.pg-x').addEventListener('click', fermer);

    // La page affichée
    var carte = el('div', { class: 'pg-page' },
      '<span class="pg-eb">Cette page</span><strong class="pg-pt">' + esc(titre) + '</strong><span class="pg-url">' + esc(url.replace(/^https?:\/\//, '')) + '</span>');
    boite.appendChild(carte);

    var actions = el('div', { class: 'pg-act' });
    if (natif) {
      actions.appendChild(el('button', { type: 'button', class: 'pg-main', onclick: function () {
        partagerNatif({ title: titre, url: url }).then(fermer, function (e) { if (e && e.name === 'AbortError') return; dire(app, 'Partage impossible ici : utilisez « Copier le lien ».'); });
      } }, ICO.partager + '<span>Partager la page…</span>'));
    }
    actions.appendChild(el('button', { type: 'button', class: natif ? 'pg-sec' : 'pg-main', onclick: function () {
      copier(url).then(function () { dire(app, 'Lien copié'); fermer(); }, function () { window.prompt('Copiez ce lien :', url); });
    } }, ICO.lien + '<span>Copier le lien</span>'));
    boite.appendChild(actions);

    // Envoi direct par application
    var apps = el('div', { class: 'pg-apps', role: 'group', 'aria-label': 'Envoyer par' });
    cibles(url, titre).forEach(function (c) {
      var ext = /^https?:/.test(c.href);
      var a = el('a', { class: 'pg-app', href: c.href }, esc(c.nom));
      if (ext) { a.setAttribute('target', '_blank'); a.setAttribute('rel', 'noopener'); }
      a.addEventListener('click', function () { setTimeout(fermer, 300); });
      apps.appendChild(a);
    });
    boite.appendChild(el('div', { class: 'pg-eb pg-eb2' }, 'Envoyer par'));
    boite.appendChild(apps);

    // Autres choses à partager : un fichier ou un autre lien
    var plus = el('div', { class: 'pg-plus' });
    var entree = el('input', { type: 'file', class: 'pg-file', multiple: '', 'aria-hidden': 'true', tabindex: '-1' });
    entree.addEventListener('change', function () {
      var fichiers = Array.prototype.slice.call(entree.files || []);
      entree.value = '';
      if (!fichiers.length) return;
      var d = { files: fichiers, title: fichiers.length > 1 ? fichiers.length + ' fichiers' : fichiers[0].name };
      if (navigator.canShare && navigator.canShare(d)) {
        navigator.share(d).then(fermer, function (e) { if (e && e.name === 'AbortError') return; dire(app, 'Ce fichier ne peut pas être partagé depuis cet appareil.'); });
      } else {
        dire(app, 'Cet appareil ne permet pas de partager ce type de fichier depuis l’application. Essayez depuis votre téléphone.');
      }
    });
    var peutFichiers = (function () { try { return !!(navigator.canShare && navigator.canShare({ files: [new File(['x'], 'test.txt', { type: 'text/plain' })] })); } catch (e) { return false; } })();
    if (peutFichiers) {
      plus.appendChild(el('button', { type: 'button', class: 'pg-ligne', onclick: function () { entree.click(); } },
        ICO.fichier + '<span><strong>Partager un fichier ou une photo</strong><small>PDF, photo, vidéo, document… depuis votre appareil</small></span>'));
      plus.appendChild(entree);
    }
    var zone = el('div', { class: 'pg-autre', hidden: '' },
      '<label class="pg-lab" for="pg-in">Lien à partager</label><div class="pg-row"><input id="pg-in" class="pg-in" type="url" inputmode="url" placeholder="Collez un lien (https://…)" autocomplete="off" enterkeyhint="send"><button type="button" class="pg-go">Partager</button></div>');
    var ligneAutre = el('button', { type: 'button', class: 'pg-ligne', 'aria-expanded': 'false', onclick: function () {
      var cache = zone.hasAttribute('hidden');
      if (cache) zone.removeAttribute('hidden'); else zone.setAttribute('hidden', '');
      ligneAutre.setAttribute('aria-expanded', cache ? 'true' : 'false');
      if (cache) setTimeout(function () { zone.querySelector('input').focus(); }, 30);
    } }, ICO.autre + '<span><strong>Partager un autre lien</strong><small>Une vidéo, une page d’un club, un site partenaire…</small></span>');
    plus.appendChild(ligneAutre);
    plus.appendChild(zone);
    var envoyerAutre = function () {
      var v = String(zone.querySelector('input').value || '').trim();
      if (!v) { zone.querySelector('input').focus(); return; }
      if (!/^[a-z][a-z0-9+.-]*:/i.test(v)) v = 'https://' + v;
      if (natif) partagerNatif({ url: v }).then(fermer, function (e) { if (e && e.name === 'AbortError') return; copier(v).then(function () { dire(app, 'Lien copié'); }); });
      else ouvrir(app, { url: v, titre: v.replace(/^https?:\/\//, '') });
    };
    zone.querySelector('.pg-go').addEventListener('click', envoyerAutre);
    zone.querySelector('input').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); envoyerAutre(); } });
    boite.appendChild(plus);

    racine.appendChild(fond);
    racine.appendChild(boite);
    document.body.appendChild(racine);
    var touche = function (e) { if (e.key === 'Escape') fermer(); };
    document.addEventListener('keydown', touche);
    ouverte = { racine: racine, touche: touche, retour: document.activeElement };
    setTimeout(function () { var f = boite.querySelector('.pg-main'); if (f) f.focus(); }, 30);
  }

  return { ouvrir: ouvrir, fermer: fermer, adressePage: adressePage };
})();
