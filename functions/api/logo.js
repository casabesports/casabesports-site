/*
 * Casa Besports — logos des partenaires servis depuis le site (fonction Cloudflare Pages, adresse /api/logo?u=<adresse du logo>).
 *
 * Pourquoi : le tableau des partenaires (js/mur-partenaires.js) et l'affiche exportée (js/sponsors.js) passent chaque logo
 * en blanc. Pour cela le navigateur doit pouvoir lire les pixels de l'image ; or la plupart des sites (Wix, Google,
 * sites de commerçants…) ne l'autorisent pas depuis une autre adresse. Un logo collé dans l'admin depuis un autre site
 * ne s'affichait donc pas sur le tableau (seul son nom apparaissait). Cette fonction relit l'image et la renvoie
 * depuis l'adresse du site, ce qui la rend lisible.
 *
 * Règles :
 *  - seulement les logos des partenaires publiés (champs logo / murImage, version en ligne de l'admin ou contenus/partenaires.js) :
 *    ce n'est pas un relais ouvert à n'importe quelle adresse ;
 *  - seulement des images (5 Mo au plus), adresses publiques en http(s) ; gardées un jour en cache.
 */

const SUPABASE_URL = 'https://kexofvitykxrjknnlyvf.supabase.co';
const SUPABASE_KEY = 'sb_publishable_RVo6Y6M7a0TfdYUwJuEpew_1a_N7oH4'; // clé publique (la même que js/config.js)
const UA = 'CasaBesports-logos/1.0 (+https://casabesports.pages.dev ; logo d un partenaire affiche sur le site)';
const MAX = 5 * 1024 * 1024;

function erreur(status, txt) { return new Response(txt, { status, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } }); }

function adressePublique(u) {
  if (!/^https?:$/.test(u.protocol) || u.username || u.password) return false;
  if (u.port && u.port !== '80' && u.port !== '443') return false;
  const h = u.hostname.toLowerCase();
  if (!h.includes('.') || /^(localhost|.*\.local|.*\.internal|.*\.lan)$/.test(h)) return false;
  if (/^\d+\.\d+\.\d+\.\d+$/.test(h) || h.includes(':') || h.startsWith('[')) return false;
  return true;
}

async function avecDelai(url, opts, ms) {
  const c = new AbortController(); const t = setTimeout(() => c.abort(), ms);
  try { return await fetch(url, Object.assign({ signal: c.signal }, opts)); } finally { clearTimeout(t); }
}

// Les adresses de logos autorisées : celles des partenaires (version en ligne de l'admin + fichier contenus/partenaires.js)
async function logosAutorises(request, env) {
  const ok = new Set();
  const ajoute = (liste) => (Array.isArray(liste) ? liste : []).forEach((p) => { if (p && typeof p === 'object') ['logo', 'murImage'].forEach((k) => { if (typeof p[k] === 'string' && p[k].trim()) ok.add(p[k].trim()); }); });
  try {
    const r = await avecDelai(SUPABASE_URL + '/rest/v1/site_contenu?select=valeur&cle=eq.CASA_PARTENAIRES', { headers: { apikey: SUPABASE_KEY, authorization: 'Bearer ' + SUPABASE_KEY }, cf: { cacheTtl: 60 } }, 6000);
    if (r.ok) { const d = await r.json(); let v = d && d[0] && d[0].valeur; if (typeof v === 'string') v = JSON.parse(v); ajoute(Array.isArray(v) ? v : v && v.__liste); }
  } catch (e) {}
  try {
    const f = env && env.ASSETS ? await env.ASSETS.fetch(new URL('/contenus/partenaires.js', request.url)) : null;
    if (f && f.ok) { const t = await f.text(); (t.match(/"(?:logo|murImage)"\s*:\s*"([^"]+)"/g) || []).forEach((m) => ok.add(m.replace(/^[^:]+:\s*"/, '').replace(/"$/, ''))); }
  } catch (e) {}
  return ok;
}

export async function onRequestGet({ request, env }) {
  const src = new URL(request.url).searchParams.get('u') || '';
  let u;
  try { u = new URL(src); } catch (e) { return erreur(400, 'Adresse invalide.'); }
  if (!adressePublique(u)) return erreur(400, 'Adresse non acceptée.');
  const autorises = await logosAutorises(request, env);
  if (!autorises.has(src)) return erreur(403, 'Ce n’est pas le logo d’un partenaire.');

  let r, adr = u;
  try {
    for (let i = 0; i < 4; i++) {
      r = await avecDelai(adr.href, { headers: { 'user-agent': UA, accept: 'image/avif,image/webp,image/png,image/svg+xml,image/*;q=0.8' }, redirect: 'manual', cf: { cacheTtl: 86400, cacheEverything: true } }, 10000);
      if (r.status >= 300 && r.status < 400 && r.headers.get('location')) {
        const suivant = new URL(r.headers.get('location'), adr);
        if (!adressePublique(suivant)) return erreur(400, 'Redirection non acceptée.');
        adr = suivant; continue;
      }
      break;
    }
  } catch (e) { return erreur(502, 'Le site du logo ne répond pas.'); }
  if (!r.ok) return erreur(502, 'Logo introuvable (code ' + r.status + ').');
  const type = (r.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (!/^image\//.test(type)) return erreur(415, 'Ce lien n’est pas une image.');
  const buf = await r.arrayBuffer();
  if (buf.byteLength > MAX) return erreur(413, 'Logo trop lourd.');
  return new Response(buf, { headers: {
    'content-type': type, 'cache-control': 'public, max-age=86400',
    'access-control-allow-origin': '*', 'x-content-type-options': 'nosniff',
    // Un SVG servi ici ne doit jamais exécuter de script
    'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox"
  } });
}
