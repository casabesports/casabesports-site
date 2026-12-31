/*
 * Casa Besports — photos et vidéos du stockage Supabase servies depuis le site (fonction Cloudflare Pages, adresse /media/<bucket>/<chemin>).
 *
 * Pourquoi : chaque photo ou vidéo envoyée depuis l'admin (fonds de page, vidéos en arrière-plan, images des articles…)
 * était lue directement chez Supabase par chaque visiteur. Le forfait gratuit Supabase ne compte que 5 Go de ce trafic
 * par mois (« cached egress ») ; une fois dépassé, Supabase coupe tout le service (connexions, Vestiaire, contenus…).
 * Ici, Cloudflare garde une copie de chaque fichier : Supabase n'est sollicité qu'une fois par fichier et par région,
 * ensuite c'est Cloudflare qui sert les visiteurs (trafic illimité et gratuit sur Cloudflare Pages).
 *
 * Règles :
 *  - seulement les dossiers PUBLICS « site » et « ton-match » (jamais les pièces jointes, causeries, bibliothèque…) ;
 *  - seulement la lecture (GET / HEAD) ; les vidéos peuvent être lues par morceaux (en-tête Range) ;
 *  - copie gardée 30 jours chez Cloudflare (les noms de fichiers envoyés depuis l'admin sont uniques) ;
 *  - une erreur de Supabase n'est jamais gardée en copie : le site retente au prochain passage
 *    (le service worker, sw.js, repasse alors par l'adresse Supabase d'origine).
 */

const SUPABASE_URL = 'https://kexofvitykxrjknnlyvf.supabase.co';
const BUCKETS = ['site', 'ton-match'];
const COPIE_CLOUDFLARE = 30 * 24 * 3600;     // 30 jours
const COPIE_NAVIGATEUR = 365 * 24 * 3600;    // 1 an (comme à l'envoi depuis l'admin)
const MAX_COPIE = 500 * 1024 * 1024;         // au-delà, Cloudflare ne garde pas de copie : relais simple

function erreur(status, txt) { return new Response(txt, { status, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } }); }

export async function onRequest(context) {
  const req = context.request;
  if (req.method !== 'GET' && req.method !== 'HEAD') return erreur(405, 'Lecture seule');
  const url = new URL(req.url);
  const parts = url.pathname.replace(/^\/media\//, '').split('/');
  const bucket = parts.shift();
  if (!BUCKETS.includes(bucket) || !parts.length || parts.some((p) => !p || p === '..' || p === '.')) return erreur(404, 'Fichier introuvable');
  const amont = SUPABASE_URL + '/storage/v1/object/public/' + bucket + '/' + parts.join('/');

  // Copie Cloudflare : la clé ne dépend que du fichier (pas des paramètres ni des en-têtes du visiteur)
  const cache = caches.default;
  const cle = new Request(url.origin + url.pathname, { method: 'GET' });
  const range = req.headers.get('range');
  const avecRange = (r) => (range ? new Request(cle.url, { method: 'GET', headers: { range } }) : r);

  let res = await cache.match(avecRange(cle));
  if (!res) {
    let src;
    try { src = await fetch(amont, { method: 'GET', headers: { 'user-agent': 'CasaBesports-media/1.0' } }); } catch (e) { return erreur(502, 'Stockage injoignable'); }
    if (!src.ok) return erreur(src.status === 404 ? 404 : 502, 'Fichier indisponible');
    const h = new Headers();
    ['content-type', 'content-length', 'etag', 'last-modified'].forEach((k) => { const v = src.headers.get(k); if (v) h.set(k, v); });
    h.set('cache-control', 'public, max-age=' + COPIE_NAVIGATEUR + ', s-maxage=' + COPIE_CLOUDFLARE);
    h.set('accept-ranges', 'bytes');
    h.set('access-control-allow-origin', '*');
    h.set('x-content-type-options', 'nosniff');
    const taille = Number(src.headers.get('content-length') || 0);
    if (taille && taille > MAX_COPIE) {
      try { await src.body.cancel(); } catch (e) {}
      // Très gros fichier : pas de copie possible, on relaie la demande telle quelle (morceaux compris)
      const direct = await fetch(amont, { headers: range ? { range } : {} });
      return new Response(req.method === 'HEAD' ? null : direct.body, { status: direct.status, headers: h });
    }
    const complet = new Response(src.body, { status: 200, headers: h });
    // On attend que la copie soit écrite pour pouvoir répondre aussi aux lectures par morceaux (vidéos)
    await cache.put(cle, complet);
    res = await cache.match(avecRange(cle));
    if (!res) return erreur(502, 'Copie indisponible');
  }
  if (req.method === 'HEAD') return new Response(null, { status: res.status, headers: res.headers });
  return res;
}
