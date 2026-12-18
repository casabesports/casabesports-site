// BE+ Cloud — la fonction serveur qui garde l'espace de stockage des abonnés.
// Déploiement : voir docs/BE-PLUS-CLOUD.md (Supabase › Edge Functions › nom « cloud », « Verify JWT » DÉSACTIVÉ :
// la fonction vérifie elle-même qui l'appelle). Tables : supabase/cloud.sql (à lancer avant).
//
// Secrets à créer dans Supabase › Edge Functions › Secrets (Cloudflare › R2 › « Manage API tokens ») :
//   CLOUD_S3_ENDPOINT   https://<identifiant du compte>.r2.cloudflarestorage.com
//   CLOUD_S3_BUCKET     be-plus-cloud  (le nom de l'espace R2)
//   CLOUD_S3_KEY_ID     « Access Key ID » du jeton R2
//   CLOUD_S3_SECRET     « Secret Access Key » du jeton R2
//   CLOUD_S3_REGION     (facultatif) auto
//   SITE_URL            (déjà créé) adresse du site, pour les liens temporaires
//
// Les fichiers ne passent JAMAIS par cette fonction : elle vérifie les droits dans la base, puis donne au
// navigateur des liens signés valables quelques minutes pour déposer ou lire directement dans R2.
//
// Actions (corps JSON { action: … }) — toutes demandent une personne connectée, sauf « lien-ouvrir » :
//   depot-debut   { nom, taille, mime, meta }   → vérifie l'accès et la place libre, crée la fiche, prépare le transfert
//   depot-urls    { id, parts: [n…] }            → liens pour envoyer les morceaux (1 h)
//   depot-reprise { id }                         → morceaux déjà reçus (reprise après coupure)
//   miniature     { id, taille }                 → lien pour envoyer la miniature (image de 2 Mo au plus)
//   depot-fin     { id, parts: [{ n, etag }] }   → assemble, mesure la vraie taille, contrôle le quota
//   depot-annuler { id }                         → abandonne un transfert
//   lire          { id, telecharger? }           → lien de lecture ou de téléchargement (10 min), noté au journal
//   miniatures    { ids }                        → liens des miniatures (vignettes de la liste)
//   lien-creer    { id, heures, vues? }          → lien temporaire à envoyer (sans compte)
//   lien-ouvrir   { token }                      → (public) ouvre un lien temporaire valable
//   supprimer     { ids }                        → efface définitivement (fichiers de la corbeille)
//   nettoyer      {}                             → vide la corbeille trop ancienne et les transferts abandonnés
//   exporter      {}                             → toutes mes fiches + liens de téléchargement (24 h)
//   tout-effacer  { confirmation: 'EFFACER' }    → efface tout mon espace (fichiers, partages, liens)
//   admin-effacer { id, motif }                  → (administrateur) retire un fichier signalé
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const SITE = (Deno.env.get('SITE_URL') || 'https://casabesports.pages.dev').replace(/\/$/, '');
const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

const MO = 1024 * 1024;
const TAILLE_MAX = 100 * 1024 * MO;          // 100 Go par fichier au plus
const SIMPLE_MAX = 32 * MO;                  // en dessous : un seul envoi ; au-dessus : morceaux reprenables
const MINIATURE_MAX = 2 * MO;
const CATEGORIES = ['match', 'entrainement', 'compilation', 'photo', 'analyse', 'sequence', 'stats', 'pdf', 'cv', 'programme', 'rapport', 'autre'];
const SOURCES = ['depot', 'camera', 'analyse', 'trajectoire'];

class Refus extends Error { code: number; constructor(m: string, code = 400) { super(m); this.code = code; } }
const txt = (v: unknown, n: number) => { const s = String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n); return s || null; };

function stockage() {
  const endpoint = Deno.env.get('CLOUD_S3_ENDPOINT'), bucket = Deno.env.get('CLOUD_S3_BUCKET');
  const accessKeyId = Deno.env.get('CLOUD_S3_KEY_ID'), secretAccessKey = Deno.env.get('CLOUD_S3_SECRET');
  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) return null;
  return new S3({ endpoint, bucket, accessKeyId, secretAccessKey, region: Deno.env.get('CLOUD_S3_REGION') || 'auto' });
}

// Nom de fichier sûr pour le chemin de stockage (le vrai nom reste dans la fiche)
function nomSur(nom: string) {
  const n = nom.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(-80);
  return n || 'fichier';
}
function extension(nom: string) { const m = /\.([a-z0-9]{1,6})$/i.exec(nom); return m ? m[1].toLowerCase() : ''; }

// Étiquettes automatiques : type, format, saison, taille, durée, orientation
function tagsAuto(f: any) {
  const t = new Set<string>();
  const mime = String(f.mime || '');
  if (mime.startsWith('video/')) t.add('vidéo'); else if (mime.startsWith('image/')) t.add('photo'); else if (mime === 'application/pdf') t.add('pdf');
  else if (/csv|excel|spreadsheet|json/.test(mime) || /^(csv|xlsx|xls|json)$/.test(extension(f.nom))) t.add('tableau');
  const ext = extension(f.nom); if (ext) t.add(ext);
  if (f.categorie && f.categorie !== 'autre') t.add(f.categorie);
  const d = f.date_evt ? new Date(f.date_evt + 'T12:00:00Z') : new Date(f.cree_le || Date.now());
  if (!isNaN(+d)) { const y = d.getUTCFullYear(), m = d.getUTCMonth(); t.add(m >= 6 ? `${y}-${y + 1}` : `${y - 1}-${y}`); }
  if (f.discipline) t.add(String(f.discipline).toLowerCase());
  const s = Number(f.duree_s || 0);
  if (s > 0) t.add(s < 60 ? 'moins d’1 min' : s < 600 ? 'moins de 10 min' : s < 3600 ? 'moins d’1 h' : 'plus d’1 h');
  if (f.largeur && f.hauteur) { t.add(f.hauteur > f.largeur ? 'vertical' : 'horizontal'); if (f.hauteur >= 1080 || f.largeur >= 1920) t.add('HD'); if (f.largeur >= 3840) t.add('4K'); }
  if (Number(f.taille) >= 1024 * MO) t.add('lourd');
  if (f.source === 'camera') t.add('filmé dans l’appli'); if (f.source === 'analyse') t.add('analyse vidéo');
  return [...t].slice(0, 20);
}

async function journal(l: Record<string, unknown>) { await sb.from('cloud_journal').insert(l); }
async function incident(user: string | null, action: string, e: unknown) {
  try { await sb.from('cloud_incidents').insert({ user_id: user, action, message: String((e as Error)?.message || e).slice(0, 800) }); } catch (_) { /* rien */ }
}
async function reglages() { const { data } = await sb.from('cloud_reglages').select('*').eq('id', 1).maybeSingle(); return data || { corbeille_jours: 30, lien_heures_max: 168 }; }
async function quota(u: string) { const { data, error } = await sb.rpc('cloud_quota', { u }); if (error) throw error; return Number(data || 0); }
async function utilise(u: string) { const { data, error } = await sb.rpc('cloud_utilise', { u }); if (error) throw error; return Number(data || 0); }
async function peutVoir(fid: string, u: string) { const { data } = await sb.rpc('cloud_peut_voir', { fid, p_u: u }); return !!data; }
async function estAdmin(u: string) {
  const { data: x } = await sb.auth.admin.getUserById(u);
  const mail = x?.user?.email_confirmed_at ? String(x.user.email || '').toLowerCase() : '';
  if (!mail) return false;
  const { data } = await sb.from('equipe').select('role').eq('email', mail).maybeSingle();
  return data?.role === 'admin';
}
async function fiche(id: string) {
  const { data } = await sb.from('cloud_fichiers').select('*').eq('id', id).maybeSingle();
  return data as any;
}
async function maFiche(id: string, u: string) {
  const f = await fiche(String(id || ''));
  if (!f || f.user_id !== u) throw new Refus('Fichier introuvable', 404);
  return f;
}
const dispo = (nom: string) => `attachment; filename="${nomSur(nom)}"; filename*=UTF-8''${encodeURIComponent(nom)}`;

async function effacerFiche(s3: S3, f: any) {
  if (f.upload_id) await s3.abandon(f.cle, f.upload_id).catch(() => {});
  if (!f.url) await s3.effacer(f.cle);
  if (f.miniature) await s3.effacer(f.miniature).catch(() => {});
  await sb.from('cloud_fichiers').delete().eq('id', f.id);
}

async function nettoyer(s3: S3, u: string) {
  const r = await reglages();
  const limite = new Date(Date.now() - Number(r.corbeille_jours || 30) * 86400000).toISOString();
  const abandon = new Date(Date.now() - 3 * 86400000).toISOString();
  const { data: vieux } = await sb.from('cloud_fichiers').select('*').eq('user_id', u).not('supprime_le', 'is', null).lt('supprime_le', limite).limit(200);
  const { data: enCours } = await sb.from('cloud_fichiers').select('*').eq('user_id', u).eq('statut', 'en_cours').lt('cree_le', abandon).limit(200);
  let n = 0;
  for (const f of [...(vieux || []), ...(enCours || [])]) { await effacerFiche(s3, f); n++; }
  return n;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Méthode non autorisée' }, 405);
  const s3 = stockage();
  if (!s3) return json({ error: 'BE+ Cloud n’est pas encore branché (espace de stockage à créer).', code: 'non_configure' }, 501);
  const b = await req.json().catch(() => ({} as any));
  const action = String(b.action || '');
  let u: string | null = null;

  try {
    // ---------- Lien temporaire : ouvert sans compte ----------
    if (action === 'lien-ouvrir') {
      const token = String(b.token || '');
      if (!/^[A-Za-z0-9_-]{32,64}$/.test(token)) throw new Refus('Lien invalide', 404);
      const { data: l } = await sb.from('cloud_liens').select('*').eq('token', token).maybeSingle();
      if (!l || l.revoque || new Date(l.fin) <= new Date() || (l.max_vues && l.vues >= l.max_vues)) throw new Refus('Ce lien a expiré ou a été retiré par son propriétaire.', 410);
      const f = await fiche(l.fichier_id);
      const { data: p } = await sb.from('cloud_comptes').select('mineur, suspendu').eq('user_id', l.user_id).maybeSingle();
      if (!f || f.statut !== 'pret' || f.supprime_le || f.visibilite !== 'lien' || p?.mineur || p?.suspendu) throw new Refus('Ce lien a expiré ou a été retiré par son propriétaire.', 410);
      await sb.from('cloud_liens').update({ vues: l.vues + 1 }).eq('token', token);
      await journal({ fichier_id: f.id, proprietaire: f.user_id, action: 'lien-ouvert', octets: f.taille });
      const sec = Math.min(600, Math.max(30, (new Date(l.fin).getTime() - Date.now()) / 1000));
      if (f.url) return json({ nom: f.nom, mime: f.mime, taille: 0, categorie: f.categorie, date_evt: f.date_evt, description: f.description, fin: l.fin, url: f.url, externe: true, telecharger: null, miniature: f.image || null });
      return json({
        nom: f.nom, mime: f.mime, taille: f.taille, categorie: f.categorie, date_evt: f.date_evt, description: f.description, fin: l.fin,
        url: await s3.presign('GET', f.cle, sec), telecharger: await s3.presign('GET', f.cle, sec, { 'response-content-disposition': dispo(f.nom) }),
        miniature: f.miniature ? await s3.presign('GET', f.miniature, sec) : null,
      });
    }

    // ---------- Personne connectée ----------
    const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    if (jwt) { const { data } = await sb.auth.getUser(jwt); u = data?.user?.id || null; }
    if (!u) throw new Refus('Connectez-vous pour utiliser BE+ Cloud.', 401);

    if (action === 'depot-debut') {
      const nom = txt(b.nom, 200); const taille = Math.floor(Number(b.taille));
      if (!nom) throw new Refus('Nom de fichier manquant');
      if (!(taille > 0)) throw new Refus('Fichier vide');
      if (taille > TAILLE_MAX) throw new Refus('Fichier trop lourd (100 Go au plus par fichier).');
      const q = await quota(u);
      if (q <= 0) throw new Refus('Votre espace BE+ Cloud n’est pas ouvert (ou il est suspendu).', 403);
      const libre = q - (await utilise(u));
      if (taille > libre) throw new Refus(`Plus assez de place : il reste ${(Math.max(0, libre) / 1073741824).toFixed(2).replace('.', ',')} Go. Videz la corbeille ou augmentez votre capacité.`, 413);
      const m = b.meta || {};
      const mime = /^[a-z]+\/[a-z0-9.+-]{1,80}$/i.test(String(b.mime || '')) ? String(b.mime).toLowerCase() : 'application/octet-stream';
      const id = crypto.randomUUID();
      const cle = `u/${u}/${id}/${nomSur(nom)}`;
      const ligne: Record<string, unknown> = {
        id, user_id: u, cle, nom, mime, taille, statut: 'en_cours',
        categorie: CATEGORIES.includes(m.categorie) ? m.categorie : (mime.startsWith('image/') ? 'photo' : mime === 'application/pdf' ? 'pdf' : 'autre'),
        dossier: txt(m.dossier, 120), saison: txt(m.saison, 12), discipline: txt(m.discipline, 40), club: txt(m.club, 80), competition: txt(m.competition, 80),
        rencontre: txt(m.rencontre, 120), joueur: txt(m.joueur, 80), type_perf: txt(m.type_perf, 60), description: txt(m.description, 2000),
        date_evt: /^\d{4}-\d{2}-\d{2}$/.test(String(m.date_evt || '')) ? m.date_evt : null,
        etape: txt(m.etape, 40), etape_type: ['match', 'perf', 'carriere', 'objectif'].includes(m.etape_type) ? m.etape_type : null,
        tags: Array.isArray(m.tags) ? m.tags.map((t: unknown) => txt(t, 30)).filter(Boolean).slice(0, 30) : [],
        duree_s: Number(m.duree_s) > 0 ? Number(m.duree_s) : null, largeur: Number(m.largeur) > 0 ? Math.floor(m.largeur) : null, hauteur: Number(m.hauteur) > 0 ? Math.floor(m.hauteur) : null,
        source: SOURCES.includes(m.source) ? m.source : 'depot',
      };
      if (taille <= SIMPLE_MAX) {
        const { error } = await sb.from('cloud_fichiers').insert(ligne); if (error) throw error;
        return json({ id, mode: 'simple', url: await s3.presign('PUT', cle, 3600) });
      }
      // morceaux de même taille (R2 l'exige), 10 000 au plus
      const partie = Math.max(16 * MO, Math.ceil(taille / 9000 / MO) * MO);
      const uploadId = await s3.debutMultipart(cle, mime);
      const { error } = await sb.from('cloud_fichiers').insert({ ...ligne, upload_id: uploadId, partie_taille: partie });
      if (error) { await s3.abandon(cle, uploadId).catch(() => {}); throw error; }
      return json({ id, mode: 'parts', partie, parts: Math.ceil(taille / partie) });
    }

    if (action === 'depot-urls') {
      const f = await maFiche(b.id, u);
      if (f.statut !== 'en_cours' || !f.upload_id) throw new Refus('Ce transfert est terminé.');
      const max = Math.ceil(f.taille / f.partie_taille);
      const parts = (Array.isArray(b.parts) ? b.parts : []).map(Number).filter((n: number) => Number.isInteger(n) && n >= 1 && n <= max).slice(0, 50);
      const urls: Record<number, string> = {};
      for (const n of parts) urls[n] = await s3.lienMorceau(f.cle, f.upload_id, n, 3600);
      return json({ urls });
    }

    if (action === 'depot-reprise') {
      const f = await maFiche(b.id, u);
      if (f.statut === 'pret') return json({ fini: true });
      if (!f.upload_id) return json({ parts: [], partie: f.partie_taille, simple: true });
      const parts = await s3.morceaux(f.cle, f.upload_id).catch(() => null);
      if (parts === null) return json({ expire: false, parts: null, partie: f.partie_taille });
      return json({ parts, partie: f.partie_taille });
    }

    if (action === 'miniature') {
      const f = await maFiche(b.id, u);
      if (!(Number(b.taille) > 0 && Number(b.taille) <= MINIATURE_MAX)) throw new Refus('Miniature trop lourde');
      const cle = f.cle.replace(/[^/]+$/, 'miniature.jpg');
      await sb.from('cloud_fichiers').update({ miniature: cle, miniature_taille: Math.floor(Number(b.taille)) }).eq('id', f.id);
      return json({ url: await s3.presign('PUT', cle, 900) });
    }

    if (action === 'depot-fin') {
      const f = await maFiche(b.id, u);
      if (f.statut === 'pret') return json({ fichier: f });
      if (f.upload_id) {
        const parts = (Array.isArray(b.parts) ? b.parts : []).map((p: any) => ({ n: Number(p.n), etag: String(p.etag || '') })).filter((p: any) => p.n >= 1 && p.etag);
        if (parts.length !== Math.ceil(f.taille / f.partie_taille)) throw new Refus('Des morceaux manquent : reprenez le transfert.');
        await s3.finMultipart(f.cle, f.upload_id, parts);
      }
      const vraie = await s3.taille(f.cle);
      if (vraie === null) throw new Refus('Le fichier n’est pas arrivé : recommencez l’envoi.');
      let mini = 0;
      if (f.miniature) { const t = await s3.taille(f.miniature).catch(() => null); if (t === null || t > MINIATURE_MAX) { if (t) await s3.effacer(f.miniature).catch(() => {}); } else mini = t; }
      // contrôle final de la place (la taille déclarée par le navigateur n'est pas crue sur parole)
      if (vraie !== f.taille) {
        const q = await quota(u), occ = (await utilise(u)) - f.taille - f.miniature_taille;
        if (vraie + mini > q - occ) { await effacerFiche(s3, f); throw new Refus('Plus assez de place pour ce fichier.', 413); }
      }
      const fin = { ...f, taille: vraie, miniature_taille: mini, miniature: mini ? f.miniature : null };
      const { data, error } = await sb.from('cloud_fichiers').update({ taille: vraie, miniature_taille: mini, miniature: mini ? f.miniature : null, statut: 'pret', upload_id: null, tags_auto: tagsAuto(fin) }).eq('id', f.id).select('*').single();
      if (error) throw error;
      await journal({ fichier_id: f.id, proprietaire: u, par: u, action: 'depot', octets: vraie, detail: f.source });
      return json({ fichier: data });
    }

    if (action === 'depot-annuler') {
      const f = await maFiche(b.id, u);
      if (f.statut === 'pret') throw new Refus('Ce fichier est déjà enregistré : mettez-le à la corbeille.');
      await effacerFiche(s3, f);
      return json({ ok: true });
    }

    if (action === 'lire') {
      const f = await fiche(String(b.id || ''));
      if (!f) throw new Refus('Fichier introuvable', 404);
      const proprio = f.user_id === u;
      const moderation = !proprio && f.signalements > 0 && (await estAdmin(u));
      if (!proprio && !moderation && !(await peutVoir(f.id, u))) throw new Refus('Ce fichier n’est pas partagé avec vous.', 403);
      if (f.statut !== 'pret') throw new Refus('Ce fichier n’est pas encore arrivé.');
      if (f.url) { if (!proprio) await journal({ fichier_id: f.id, proprietaire: f.user_id, par: u, action: 'ouverture' }); return json({ url: f.url, nom: f.nom, mime: f.mime, externe: true }); }
      const tele = !!b.telecharger;
      if (!proprio || tele) await journal({ fichier_id: f.id, proprietaire: f.user_id, par: u, action: moderation ? 'admin' : tele ? 'telechargement' : 'ouverture', octets: f.taille });
      return json({ url: await s3.presign('GET', f.cle, 600, tele ? { 'response-content-disposition': dispo(f.nom) } : {}), nom: f.nom, mime: f.mime });
    }

    if (action === 'miniatures') {
      const ids = (Array.isArray(b.ids) ? b.ids : []).map(String).slice(0, 120);
      if (!ids.length) return json({ urls: {} });
      const { data } = await sb.from('cloud_fichiers').select('id, user_id, miniature').in('id', ids).not('miniature', 'is', null);
      const urls: Record<string, string> = {};
      for (const f of data || []) if (f.user_id === u || (await peutVoir(f.id, u))) urls[f.id] = await s3.presign('GET', f.miniature, 3600);
      return json({ urls });
    }

    if (action === 'lien-creer') {
      const f = await maFiche(b.id, u);
      if (f.statut !== 'pret' || f.supprime_le) throw new Refus('Ce fichier n’est pas disponible.');
      const { data: p } = await sb.from('cloud_comptes').select('mineur').eq('user_id', u).maybeSingle();
      if (p?.mineur) throw new Refus('Compte d’un mineur : les liens temporaires sont désactivés pour vous protéger.', 403);
      const r = await reglages();
      const heures = Math.max(1, Math.min(Number(r.lien_heures_max || 168), Math.floor(Number(b.heures) || 24)));
      const vues = Number(b.vues) > 0 ? Math.min(10000, Math.floor(Number(b.vues))) : null;
      const octets = crypto.getRandomValues(new Uint8Array(32));
      const token = btoa(String.fromCharCode(...octets)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      if (f.visibilite !== 'lien') await sb.from('cloud_fichiers').update({ visibilite: 'lien' }).eq('id', f.id);
      const fin = new Date(Date.now() + heures * 3600000).toISOString();
      const { error } = await sb.from('cloud_liens').insert({ token, fichier_id: f.id, user_id: u, fin, max_vues: vues });
      if (error) throw error;
      await journal({ fichier_id: f.id, proprietaire: u, par: u, action: 'lien', detail: heures + ' h' + (vues ? ', ' + vues + ' ouvertures' : '') });
      return json({ url: `${SITE}/#/cloud/lien/${token}`, fin, token });
    }

    if (action === 'supprimer') {
      const ids = (Array.isArray(b.ids) ? b.ids : []).map(String).slice(0, 200);
      let n = 0;
      for (const id of ids) {
        const f = await fiche(id);
        if (!f || f.user_id !== u) continue;
        await effacerFiche(s3, f);
        await journal({ fichier_id: f.id, proprietaire: u, par: u, action: 'suppression', octets: f.taille, detail: f.nom });
        n++;
      }
      return json({ efface: n });
    }

    if (action === 'nettoyer') return json({ efface: await nettoyer(s3, u) });

    if (action === 'exporter') {
      const { data } = await sb.from('cloud_fichiers').select('*').eq('user_id', u).eq('statut', 'pret').order('cree_le');
      const fichiers = [];
      for (const f of data || []) {
        const { cle: _c, upload_id: _u, partie_taille: _p, miniature: _m, ...fiche } = f;
        fichiers.push({ ...fiche, telecharger: f.url ? null : await s3.presign('GET', f.cle, 86400, { 'response-content-disposition': dispo(f.nom) }) });
      }
      const [{ data: acces }, { data: journalPerso }, { data: liens }] = await Promise.all([
        sb.from('cloud_acces').select('source, quota, debut, fin, statut, offre').eq('user_id', u),
        sb.from('cloud_journal').select('le, fichier_id, action, octets, detail').eq('proprietaire', u).order('le', { ascending: false }).limit(2000),
        sb.from('cloud_liens').select('fichier_id, fin, vues, max_vues, revoque, cree_le').eq('user_id', u),
      ]);
      await journal({ proprietaire: u, par: u, action: 'export', detail: (data || []).length + ' fichiers' });
      return json({ exporte_le: new Date().toISOString(), fichiers, acces, liens, journal: journalPerso, note: 'Les liens de téléchargement sont valables 24 heures.' });
    }

    if (action === 'tout-effacer') {
      if (b.confirmation !== 'EFFACER') throw new Refus('Écrivez EFFACER pour confirmer.');
      const { data } = await sb.from('cloud_fichiers').select('*').eq('user_id', u);
      for (const f of data || []) await effacerFiche(s3, f);
      await sb.from('cloud_liens').delete().eq('user_id', u);
      await journal({ proprietaire: u, par: u, action: 'suppression', detail: 'Espace entièrement effacé (' + (data || []).length + ' fichiers)' });
      return json({ efface: (data || []).length });
    }

    if (action === 'admin-effacer') {
      if (!(await estAdmin(u))) throw new Refus('Réservé à l’administrateur', 403);
      const f = await fiche(String(b.id || ''));
      if (!f || !(f.signalements > 0)) throw new Refus('Seul un fichier signalé peut être retiré ici.');
      await effacerFiche(s3, f);
      await sb.from('cloud_journal').insert({ proprietaire: f.user_id, par: u, action: 'admin', octets: f.taille, detail: 'Fichier signalé retiré : ' + (txt(b.motif, 300) || '') });
      await sb.from('messages').insert({ source: 'BE+ Cloud', sujet: 'Fichier signalé retiré', message: `Fichier « ${f.nom} » retiré. Motif : ${txt(b.motif, 300) || '—'}` }).then(() => {}, () => {});
      return json({ ok: true });
    }

    throw new Refus('Action inconnue');
  } catch (e) {
    if (e instanceof Refus) return json({ error: e.message }, e.code);
    console.error(e);
    await incident(u, action, e);
    return json({ error: 'Un incident technique est survenu. Réessayez dans un instant.' }, 500);
  }
});

// ============================================================ signature S3 (Cloudflare R2), sans dépendance
// BE+ Cloud — petit client « S3 » (Cloudflare R2 par défaut) écrit à la main, sans dépendance.
// Il sait signer (AWS Signature V4) :
//   • des liens à durée limitée (presign) pour déposer ou lire un fichier directement depuis le navigateur ;
//   • les requêtes du serveur : début / fin / abandon d'un transfert en plusieurs morceaux, liste des morceaux,
//     taille d'un fichier, effacement.
// Le même code marche avec tout service compatible S3 (R2, Supabase Storage S3, Backblaze B2, Scaleway, AWS…) :
// changer de fournisseur = changer les secrets, pas le site.

type S3Config = { endpoint: string; region: string; bucket: string; accessKeyId: string; secretAccessKey: string };

const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
async function sha256(data: string) { return hex(await crypto.subtle.digest('SHA-256', enc.encode(data))); }
async function hmac(key: ArrayBuffer, data: string) {
  const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return crypto.subtle.sign('HMAC', k, enc.encode(data));
}
// Encodage RFC 3986 exigé par la signature V4
const uri = (s: string) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());
const cheminObjet = (key: string) => key.split('/').map(uri).join('/');

function horodatage(d: Date) {
  const iso = d.toISOString().replace(/[:-]|\.\d{3}/g, ''); // 20261217T120000Z
  return { amz: iso, jour: iso.slice(0, 8) };
}
async function cleSignature(secret: string, jour: string, region: string) {
  const k1 = await hmac(enc.encode('AWS4' + secret).buffer as ArrayBuffer, jour);
  const k2 = await hmac(k1, region);
  const k3 = await hmac(k2, 's3');
  return hmac(k3, 'aws4_request');
}
function requeteCanonique(q: Record<string, string>) {
  return Object.keys(q).sort().map((k) => uri(k) + '=' + uri(q[k])).join('&');
}

class S3 {
  c: S3Config; host: string; base: string;
  constructor(c: S3Config) {
    this.c = c;
    const u = new URL(c.endpoint);
    this.host = u.host;
    this.base = u.protocol + '//' + u.host;
  }
  chemin(key: string) { return '/' + uri(this.c.bucket) + '/' + cheminObjet(key); }

  // Lien signé valable « secondes » (méthode GET ou PUT), à utiliser tel quel par le navigateur
  async presign(method: 'GET' | 'PUT' | 'HEAD', key: string, secondes: number, extra: Record<string, string> = {}, now = new Date()) {
    const { amz, jour } = horodatage(now);
    const portee = `${jour}/${this.c.region}/s3/aws4_request`;
    const q: Record<string, string> = {
      ...extra,
      'X-Amz-Algorithm': 'AWS4-HMAC-SHA256',
      'X-Amz-Credential': `${this.c.accessKeyId}/${portee}`,
      'X-Amz-Date': amz,
      'X-Amz-Expires': String(Math.max(1, Math.min(604800, Math.floor(secondes)))),
      'X-Amz-SignedHeaders': 'host',
    };
    const chemin = this.chemin(key);
    const canon = [method, chemin, requeteCanonique(q), `host:${this.host}\n`, 'host', 'UNSIGNED-PAYLOAD'].join('\n');
    const aSigner = ['AWS4-HMAC-SHA256', amz, portee, await sha256(canon)].join('\n');
    const sig = hex(await hmac(await cleSignature(this.c.secretAccessKey, jour, this.c.region), aSigner));
    return `${this.base}${chemin}?${requeteCanonique(q)}&X-Amz-Signature=${sig}`;
  }

  // Requête signée envoyée par le serveur lui-même
  async requete(method: string, key: string, q: Record<string, string> = {}, corps = '', entetes: Record<string, string> = {}, now = new Date()) {
    const { amz, jour } = horodatage(now);
    const portee = `${jour}/${this.c.region}/s3/aws4_request`;
    const hash = await sha256(corps);
    const h: Record<string, string> = { host: this.host, 'x-amz-content-sha256': hash, 'x-amz-date': amz };
    for (const [k, v] of Object.entries(entetes)) h[k.toLowerCase()] = v;
    const noms = Object.keys(h).sort();
    const chemin = this.chemin(key);
    const canon = [method, chemin, requeteCanonique(q), noms.map((n) => `${n}:${String(h[n]).trim()}\n`).join(''), noms.join(';'), hash].join('\n');
    const aSigner = ['AWS4-HMAC-SHA256', amz, portee, await sha256(canon)].join('\n');
    const sig = hex(await hmac(await cleSignature(this.c.secretAccessKey, jour, this.c.region), aSigner));
    const qs = requeteCanonique(q);
    const envoi = { ...h }; delete (envoi as any).host;
    return fetch(`${this.base}${chemin}${qs ? '?' + qs : ''}`, {
      method,
      headers: { ...envoi, Authorization: `AWS4-HMAC-SHA256 Credential=${this.c.accessKeyId}/${portee}, SignedHeaders=${noms.join(';')}, Signature=${sig}` },
      body: corps && method !== 'GET' && method !== 'HEAD' ? corps : undefined,
    });
  }

  private static async ok(r: Response, quoi: string) {
    if (!r.ok) throw new Error(`${quoi} : ${r.status} ${(await r.text()).slice(0, 300)}`);
    return r;
  }
  private static balise(xml: string, nom: string) {
    const m = xml.match(new RegExp(`<${nom}>([\\s\\S]*?)</${nom}>`));
    return m ? m[1] : null;
  }

  // ----- Transfert en plusieurs morceaux (reprenable) -----
  async debutMultipart(key: string, mime: string) {
    const r = await S3.ok(await this.requete('POST', key, { uploads: '' }, '', { 'content-type': mime }), 'Début du transfert');
    const id = S3.balise(await r.text(), 'UploadId');
    if (!id) throw new Error('Début du transfert : identifiant manquant');
    return id;
  }
  lienMorceau(key: string, uploadId: string, n: number, secondes = 3600) {
    return this.presign('PUT', key, secondes, { partNumber: String(n), uploadId });
  }
  async morceaux(key: string, uploadId: string) {
    const out: { n: number; etag: string; taille: number }[] = [];
    let marque = '';
    for (let tour = 0; tour < 20; tour++) {
      const q: Record<string, string> = { uploadId, 'max-parts': '1000' };
      if (marque) q['part-number-marker'] = marque;
      const r = await this.requete('GET', key, q);
      if (r.status === 404) return null; // transfert expiré ou abandonné
      const xml = await (await S3.ok(r, 'Liste des morceaux')).text();
      for (const p of xml.match(/<Part>[\s\S]*?<\/Part>/g) || []) {
        out.push({ n: Number(S3.balise(p, 'PartNumber')), etag: String(S3.balise(p, 'ETag') || '').replace(/&quot;/g, '"'), taille: Number(S3.balise(p, 'Size')) });
      }
      if (S3.balise(xml, 'IsTruncated') !== 'true') break;
      marque = S3.balise(xml, 'NextPartNumberMarker') || '';
      if (!marque) break;
    }
    return out;
  }
  async finMultipart(key: string, uploadId: string, parts: { n: number; etag: string }[]) {
    const x = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const corps = '<CompleteMultipartUpload>' + parts.slice().sort((a, b) => a.n - b.n)
      .map((p) => `<Part><PartNumber>${p.n}</PartNumber><ETag>${x(p.etag)}</ETag></Part>`).join('') + '</CompleteMultipartUpload>';
    const r = await S3.ok(await this.requete('POST', key, { uploadId }, corps, { 'content-type': 'application/xml' }), 'Fin du transfert');
    const t = await r.text();
    if (/<Error>/.test(t)) throw new Error('Fin du transfert : ' + (S3.balise(t, 'Message') || t.slice(0, 200)));
  }
  async abandon(key: string, uploadId: string) {
    const r = await this.requete('DELETE', key, { uploadId });
    if (!r.ok && r.status !== 404) throw new Error('Abandon du transfert : ' + r.status);
  }

  // ----- Fichiers -----
  async taille(key: string): Promise<number | null> {
    const r = await this.requete('HEAD', key);
    if (r.status === 404) return null;
    await S3.ok(r, 'Taille du fichier');
    return Number(r.headers.get('content-length') || 0);
  }
  async effacer(key: string) {
    const r = await this.requete('DELETE', key);
    if (!r.ok && r.status !== 404) throw new Error('Effacement : ' + r.status);
  }
}
