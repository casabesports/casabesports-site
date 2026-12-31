/*
 * Casa Besports — service worker de l'application (PWA).
 *
 * Rôle :
 *  - rend l'application installable sur Android, ordinateur et iPhone ;
 *  - garde une copie des pages, scripts et images déjà vus, pour que l'appli s'ouvre vite
 *    et reste lisible sans réseau (métro, stade, campagne) ;
 *  - ne touche JAMAIS aux connexions, paiements et données en ligne (Supabase, Stripe, météo…) :
 *    seules les ressources du site lui-même (même adresse) passent par ici.
 *
 * Le numéro __VERSION__ est remplacé à chaque mise en ligne (outils/build.sh) :
 * l'ancienne copie est alors effacée et la nouvelle version s'installe toute seule.
 * js/pwa.js détecte ensuite la nouvelle version (à l'ouverture, au retour sur l'appli, toutes les 5 min)
 * et recharge l'appli ou affiche le bandeau « Nouvelle version disponible ».
 */
const VERSION = '__VERSION__';
const CACHE = 'casa-' + VERSION;
const ATTENTE_PAGE = 1200;   // millisecondes d'attente du réseau avant d'ouvrir l'appli depuis sa copie
const PRECACHE = ['/', '/hors-ligne.html', '/manifest.webmanifest', '/assets/app/icon-192.png', '/assets/app/icon-512.png'];

self.addEventListener('install', (e) => {
  // cache: 'reload' : la page copiée est bien celle de la nouvelle version (jamais une copie intermédiaire)
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('casa-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

function garder(req, res) {
  if (!res || !res.ok || res.type !== 'basic') return;
  const copie = res.clone();
  caches.open(CACHE).then((c) => c.put(req, copie)).catch(() => {});
}

// Copie des fichiers déjà chargés lors de la toute première visite (envoyés par js/pwa.js)
self.addEventListener('message', (e) => {
  const d = e.data || {};
  if (d.type !== 'garder' || !Array.isArray(d.urls)) return;
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(d.urls.map((u) => {
    try { if (new URL(u, self.location.origin).origin !== self.location.origin) return null; } catch (er) { return null; }
    return c.match(u).then((deja) => deja || fetch(u).then((res) => { if (res.ok) return c.put(u, res); }).catch(() => {}));
  }))));
});

const SB_PUBLIC = 'https://kexofvitykxrjknnlyvf.supabase.co/storage/v1/object/public/';
function versMedia(u) {
  if (!u.startsWith(SB_PUBLIC)) return '';
  const reste = u.slice(SB_PUBLIC.length).split(/[?#]/)[0];
  return /^(site|ton-match)\/./.test(reste) ? '/media/' + reste : '';
}
function lireMedia(req, chemin) {
  const range = req.headers.get('range');
  return fetch(chemin, { headers: range ? { range } : {} })
    .then((res) => (res.ok ? res : fetch(req)))
    .catch(() => fetch(req));
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Photos et vidéos publiques du stockage Supabase : lues via le site (/media/…, copie Cloudflare, functions/media/[[path]].js)
  // pour ne plus consommer le quota de trafic Supabase. Si le relais échoue, on lit le fichier chez Supabase comme avant.
  const media = versMedia(req.url);
  if (media) { e.respondWith(lireMedia(req, media)); return; }
  if (url.origin !== self.location.origin) return;               // Supabase, Stripe, météo… : jamais en cache
  if (url.pathname === '/version.json' || url.pathname === '/sw.js') return;   // numéro de version : toujours lu en direct
  if (req.headers.has('range')) return;                           // vidéos lues par morceaux
  if (/\.(mp4|webm|mov|m4v|mp3)$/i.test(url.pathname)) return;     // vidéos et sons : trop lourds pour la copie
  if (/\.(m3u8|mpd|ts|m4s|aac|cmfv|cmfa)$/i.test(url.pathname)) return; // le direct (js/direct.js) : jamais de copie, toujours la dernière image

  // Pages : d'abord le réseau (contenu frais). Si le réseau traîne plus de 1,2 s (4G faible, stade, campagne),
  // la dernière copie s'affiche tout de suite et la page fraîche est quand même gardée pour la prochaine ouverture.
  // Sans réseau : la dernière copie, sinon la page « hors ligne ».
  if (req.mode === 'navigate') {

    // Actualisation demandée par geste : attendre vraiment le réseau (la lecture ordinaire garde son
    // raccourci de 1,2 s), tout en restant utilisable si la connexion a disparu.
    if (url.searchParams.has('__cb_pull')) {
      const propre = new URL(url.href);
      propre.searchParams.delete('__cb_pull');
      const ctrl = new AbortController();
      const delai = setTimeout(() => ctrl.abort(), 7500);
      e.respondWith(fetch(req, { cache: 'no-store', signal: ctrl.signal }).then((res) => {
        if (res.status >= 500) throw new Error('Serveur indisponible');
        garder(propre.href, res);
        return res;
      }).catch(async () => (await caches.match(propre.href) || await caches.match('/') || await caches.match('/hors-ligne.html') || Response.error()))
        .finally(() => clearTimeout(delai)));
      return;
    }
    const reseau = fetch(req, { cache: 'no-cache' }).catch(() => fetch(req)).then((res) => { garder(req, res); return res; });
    e.waitUntil(reseau.catch(() => {}));
    const copie = () => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('/'));
    e.respondWith(new Promise((ok) => {
      let fait = false;
      const donner = (r) => { if (!fait && r) { fait = true; ok(r); } };
      const t = setTimeout(() => { copie().then(donner).catch(() => {}); }, ATTENTE_PAGE);
      reseau.then((res) => { clearTimeout(t); donner(res); }, () => {
        clearTimeout(t);
        copie().then((r) => r || caches.match('/hors-ligne.html')).then((r) => { if (!fait) { fait = true; ok(r || Response.error()); } });
      });
    }));
    return;
  }

  // Scripts, contenus, images : la copie s'affiche tout de suite et se met à jour en arrière-plan
  e.respondWith(caches.match(req).then((copie) => {
    const reseau = fetch(req).then((res) => { garder(req, res); return res; }).catch(() => copie);
    return copie || reseau;
  }));
});

// ---------- Notifications (envoyées depuis l'espace Admin › Notifications, voir docs/NOTIFICATIONS.md) ----------
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (er) { d = { body: e.data ? e.data.text() : '' }; }
  const titre = d.title || 'Casa Besports';
  const options = {
    body: d.body || '',
    icon: d.icon || '/assets/app/icon-192.png',
    badge: '/assets/app/badge-96.png',
    image: d.image || undefined,
    tag: d.tag || undefined,
    renotify: !!d.tag,
    lang: d.lang || 'fr',
    data: { url: d.url || '/' }
  };
  e.waitUntil(self.registration.showNotification(titre, options).catch((err) => {
    if (!options.image) throw err;
    delete options.image;
    return self.registration.showNotification(titre, options);
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  let cible;
  try { cible = new URL((e.notification.data && e.notification.data.url) || '/', self.location.origin); } catch (er) { cible = new URL('/', self.location.origin); }
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((liste) => {
    // Le site est déjà ouvert : on l'affiche et on va à la bonne page
    for (const c of liste) {
      if (new URL(c.url).origin === self.location.origin && 'focus' in c) {
        if (cible.origin === self.location.origin) c.postMessage({ type: 'ouvrir', url: cible.href });
        else if (self.clients.openWindow) return self.clients.openWindow(cible.href);
        return c.focus();
      }
    }
    return self.clients.openWindow ? self.clients.openWindow(cible.href) : null;
  }));
});
