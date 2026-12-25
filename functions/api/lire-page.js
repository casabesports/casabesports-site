/*
 * Casa Besports : lecture d'une page web pour l'import des résultats (fonction Cloudflare Pages, adresse /api/lire-page).
 *
 * Utilisée par Espace admin › Résultats › « Importer » et Articles › « Importer des articles » quand l'administrateur colle l'adresse d'une page
 * (site de club, ligue, journal…) : la fonction lit la page publique et renvoie son contenu au navigateur,
 * qui en tire matchs, classement ou stats, puis les montre dans l'aperçu (rien n'est publié tout seul).
 *
 * Règles :
 *  - réservée à l'administrateur et aux personnes autorisées pour Le Terrain (jeton vérifié par Supabase, fonctions est_admin et a_outil) ;
 *  - respecte le fichier robots.txt du site et le refus du site (403…) : aucun contournement ;
 *  - se présente honnêtement (User-Agent « CasaBesports-lecteur »), une seule page par demande, 3 Mo au plus ;
 *  - n'ouvre que des adresses publiques en http(s) (pas d'adresse interne).
 */

const SUPABASE_URL = 'https://kexofvitykxrjknnlyvf.supabase.co';
const SUPABASE_KEY = 'sb_publishable_RVo6Y6M7a0TfdYUwJuEpew_1a_N7oH4'; // clé publique (la même que js/config.js)
const UA = 'CasaBesports-lecteur/1.0 (+https://casabesports.pages.dev ; lecture d une page demandee par la redaction)';
const MAX = 3 * 1024 * 1024;

function json(o, status) { return new Response(JSON.stringify(o), { status: status || 200, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } }); }

function adressePublique(u) {
  if (!/^https?:$/.test(u.protocol) || u.username || u.password) return false;
  if (u.port && u.port !== '80' && u.port !== '443') return false;
  const h = u.hostname.toLowerCase();
  if (!h.includes('.') || /^(localhost|.*\.local|.*\.internal|.*\.lan)$/.test(h)) return false;
  if (/^\d+\.\d+\.\d+\.\d+$/.test(h) || h.includes(':') || h.startsWith('[')) return false; // pas d'adresse IP brute
  return true;
}

async function avecDelai(url, opts, ms) {
  const c = new AbortController(); const t = setTimeout(() => c.abort(), ms);
  try { return await fetch(url, Object.assign({ signal: c.signal }, opts)); } finally { clearTimeout(t); }
}

// robots.txt : règles « User-agent: * » (ou CasaBesports) ; Allow le plus long l'emporte sur Disallow
async function autoriseParRobots(u) {
  let txt = '';
  try {
    const r = await avecDelai(u.origin + '/robots.txt', { headers: { 'user-agent': UA }, redirect: 'follow' }, 5000);
    if (r.status >= 400 && r.status < 500) return true; // pas de robots.txt : autorisé
    if (!r.ok) return false;                             // robots.txt en erreur serveur : on s'abstient
    txt = (await r.text()).slice(0, 200000);
  } catch (e) { return true; }
  const groupes = []; let cur = null, dansAgents = false;
  txt.split(/\r?\n/).forEach((l) => {
    l = l.replace(/#.*$/, '').trim(); if (!l) return;
    const m = l.match(/^([a-z-]+)\s*:\s*(.*)$/i); if (!m) return;
    const k = m[1].toLowerCase(), v = m[2].trim();
    if (k === 'user-agent') { if (!dansAgents) { cur = { agents: [], regles: [] }; groupes.push(cur); } cur.agents.push(v.toLowerCase()); dansAgents = true; return; }
    dansAgents = false;
    if (cur && (k === 'allow' || k === 'disallow')) cur.regles.push({ ok: k === 'allow', chemin: v });
  });
  const pour = groupes.filter((g) => g.agents.some((a) => a.includes('casabesports'))).concat([]);
  const regles = (pour.length ? pour : groupes.filter((g) => g.agents.includes('*'))).reduce((a, g) => a.concat(g.regles), []);
  const chemin = u.pathname + (u.search || '');
  let meilleur = null;
  regles.forEach((r) => {
    if (!r.chemin) return; // « Disallow: » vide = tout autorisé
    const re = new RegExp('^' + r.chemin.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\\$$/, '$'));
    if (re.test(chemin) && (!meilleur || r.chemin.length > meilleur.chemin.length || (r.chemin.length === meilleur.chemin.length && r.ok))) meilleur = r;
  });
  return !meilleur || meilleur.ok;
}

export async function onRequestPost({ request }) {
  // 1. Administrateur seulement
  const jeton = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!jeton) return json({ ok: false, raison: 'connexion', message: 'Connectez-vous avec le compte administrateur.' }, 401);
  try {
    const h = { apikey: SUPABASE_KEY, authorization: 'Bearer ' + jeton, 'content-type': 'application/json' };
    const r = await fetch(SUPABASE_URL + '/rest/v1/rpc/est_admin', { method: 'POST', headers: h, body: '{}' });
    let ok = r.ok && (await r.json()) === true;
    // ou un membre de l'équipe autorisé à mettre à jour Le Terrain (supabase/terrain-equipe.sql)
    if (!ok) { const t = await fetch(SUPABASE_URL + '/rest/v1/rpc/a_outil', { method: 'POST', headers: h, body: JSON.stringify({ outil: 'terrain' }) }); ok = t.ok && (await t.json()) === true; }
    if (!ok) return json({ ok: false, raison: 'connexion', message: 'Réservé à l’administrateur et aux personnes autorisées.' }, 403);
  } catch (e) { return json({ ok: false, raison: 'connexion', message: 'Vérification du compte impossible, réessayez.' }, 502); }

  // 2. Adresse demandée
  let u;
  try { const b = await request.json(); u = new URL(String(b.url || '').trim()); } catch (e) { return json({ ok: false, raison: 'adresse', message: 'Adresse de page invalide.' }, 400); }
  if (!adressePublique(u)) return json({ ok: false, raison: 'adresse', message: 'Adresse non acceptée (seulement une page web publique en http ou https).' }, 400);

  // 3. Le site accepte-t-il la lecture ?
  if (!(await autoriseParRobots(u))) return json({ ok: false, raison: 'robots', message: 'Ce site demande aux programmes de ne pas lire cette page (fichier robots.txt).' });

  // 4. Lecture (redirections suivies une à une, chacune vérifiée)
  let r, adr = u;
  try {
    for (let i = 0; i < 4; i++) {
      r = await avecDelai(adr.href, { headers: { 'user-agent': UA, accept: 'text/html,application/xhtml+xml,text/calendar,text/csv,application/json,application/pdf;q=0.9,image/*;q=0.8,*/*;q=0.5', 'accept-language': 'fr-FR,fr;q=0.9' }, redirect: 'manual' }, 12000);
      if (r.status >= 300 && r.status < 400 && r.headers.get('location')) {
        const suivant = new URL(r.headers.get('location'), adr);
        if (!adressePublique(suivant)) return json({ ok: false, raison: 'adresse', message: 'La page renvoie vers une adresse non acceptée.' });
        if (suivant.origin !== adr.origin && !(await autoriseParRobots(suivant))) return json({ ok: false, raison: 'robots', message: 'Le site de destination demande aux programmes de ne pas lire cette page.' });
        adr = suivant; continue;
      }
      break;
    }
  } catch (e) { return json({ ok: false, raison: 'injoignable', message: 'Le site ne répond pas (délai dépassé ou adresse introuvable).' }); }
  if (!r.ok) return json({ ok: false, raison: 'refus', status: r.status, message: r.status === 403 || r.status === 401 || r.status === 429 ? 'Le site refuse la lecture automatique de cette page (code ' + r.status + ').' : 'La page n’a pas pu être lue (code ' + r.status + ').' });

  const type = (r.headers.get('content-type') || '').toLowerCase();
  const buf = await r.arrayBuffer();
  if (buf.byteLength > MAX) return json({ ok: false, raison: 'taille', message: 'La page est trop lourde (plus de 3 Mo).' });
  // photo d'un article importé (Espace admin › Articles › Importer) : renvoyée pour être copiée dans le stockage du site
  if (/^image\/(jpeg|png|gif|webp|avif)/.test(type)) {
    let bin = ''; const u8 = new Uint8Array(buf); for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    return json({ ok: true, url: adr.href, type: type.split(';')[0], base64: btoa(bin) });
  }
  if (/pdf/.test(type)) {
    let bin = ''; const u8 = new Uint8Array(buf); for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    return json({ ok: true, url: adr.href, type: 'application/pdf', base64: btoa(bin) });
  }
  if (!/html|text|json|calendar|csv|xml/.test(type) && type) return json({ ok: false, raison: 'format', message: 'Ce lien n’est pas une page lisible (' + type.split(';')[0] + '). Téléchargez le fichier et choisissez-le avec « Choisir des fichiers ».' });
  const cs = (type.match(/charset=([\w-]+)/) || [])[1] || 'utf-8';
  let texte; try { texte = new TextDecoder(cs).decode(buf); } catch (e) { texte = new TextDecoder().decode(buf); }
  return json({ ok: true, url: adr.href, type: type.split(';')[0] || 'text/html', texte });
}

export async function onRequest({ request }) {
  if (request.method === 'POST') return onRequestPost({ request });
  return json({ ok: false, message: 'Utilisez POST.' }, 405);
}
