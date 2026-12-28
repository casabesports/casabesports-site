// Casa Besports — « Ton match » : alertes aux personnes qui suivent un match (Web Push).
// Déploiement : Supabase › Edge Functions › nom « ton-match », « Verify JWT » DÉSACTIVÉ (la fonction vérifie elle-même qui l'appelle).
// Tables : supabase/notifications.sql (appareils, clés) puis supabase/ton-match.sql (suivis, alertes).
//
// Action unique (corps JSON) : { match_id, genre: 'compo'|'debut'|'but'|'mitemps'|'fin'|'resume', titre, texte }
//   réservée à l'équipe du match (fonction tm_editeur) ; 40 alertes par match au plus.
//   Envoie aux appareils des comptes qui ont touché « M'alerter » sur la page du match.
import { createClient } from 'npm:@supabase/supabase-js@2';
import * as webpush from 'jsr:@negrel/webpush@0.5.0';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const URL_SB = Deno.env.get('SUPABASE_URL')!;
const service = createClient(URL_SB, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const SITE = (Deno.env.get('SITE_URL') || 'https://casabesports.fr').replace(/\/$/, '');
const GENRES = ['compo', 'debut', 'but', 'mitemps', 'fin', 'resume'];

let cache: webpush.ApplicationServer | null = null;
async function serveur() {
  if (cache) return cache;
  const { data, error } = await service.from('push_reglages').select('cles').eq('id', 1).maybeSingle();
  if (error || !data) throw new Error('Notifications pas encore installées (supabase/notifications.sql).');
  const contact = Deno.env.get('NOTIF_CONTACT') || Deno.env.get('EXPEDITEUR_EMAIL') || 'contact@casabesports.fr';
  cache = await webpush.ApplicationServer.new({ contactInformation: 'mailto:' + contact, vapidKeys: await webpush.importVapidKeys(data.cles as webpush.ExportedVapidKeys) });
  return cache;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Méthode non autorisée' }, 405);
  try {
    const body = await req.json().catch(() => ({}));
    const mid = String(body?.match_id ?? '').slice(0, 160);
    const genre = String(body?.genre ?? '');
    const titre = String(body?.titre ?? '').trim().slice(0, 80);
    const texte = String(body?.texte ?? '').trim().slice(0, 200);
    if (!mid || !GENRES.includes(genre) || !titre) return json({ error: 'Alerte incomplète' }, 400);
    const auth = req.headers.get('Authorization') ?? '';
    const jeton = auth.replace(/^Bearer\s+/i, '');
    if (!jeton.includes('.')) return json({ error: 'Connexion requise' }, 401);
    const { data: u } = await service.auth.getUser(jeton);
    const moi = u?.user?.id;
    if (!moi) return json({ error: 'Connexion requise' }, 401);
    const client = createClient(URL_SB, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
    const { data: ok } = await client.rpc('tm_editeur', { mid });
    if (ok !== true) return json({ error: 'Réservé à l’équipe du match' }, 403);
    const { count } = await service.from('tm_alertes').select('id', { count: 'exact', head: true }).eq('match_id', mid);
    if ((count ?? 0) >= 40) return json({ error: 'Quarante alertes déjà envoyées pour ce match.' }, 429);

    const { data: suivis } = await service.from('tm_suivis').select('user_id').eq('match_id', mid).limit(5000);
    const ids = (suivis ?? []).map((s) => s.user_id).filter((x) => x && x !== moi);
    let envoyees = 0;
    if (ids.length) {
      const { data: appareils } = await service.from('push_abonnements').select('endpoint, p256dh, auth').in('user_id', ids.slice(0, 2000)).limit(10000);
      const srv = await serveur();
      const message = JSON.stringify({ title: titre, body: texte, url: SITE + '/#/ton-match/' + encodeURIComponent(mid), tag: 'tm-' + mid.slice(0, 40) + '-' + genre });
      const perimes: string[] = [];
      const liste = appareils ?? [];
      for (let i = 0; i < liste.length; i += 25) {
        await Promise.all(liste.slice(i, i + 25).map(async (s) => {
          try {
            await srv.subscribe({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }).pushTextMessage(message, { ttl: 21600, urgency: webpush.Urgency.High });
            envoyees++;
          } catch (e) {
            const st = (e as webpush.PushMessageError)?.response?.status;
            if (st === 404 || st === 410) perimes.push(s.endpoint);
          }
        }));
      }
      if (perimes.length) await service.from('push_abonnements').delete().in('endpoint', perimes);
    }
    await service.from('tm_alertes').insert({ match_id: mid, genre, texte: titre + (texte ? ' · ' + texte : ''), envoyees, par: moi });
    return json({ ok: true, envoyees });
  } catch (e) {
    return json({ error: String((e as Error)?.message || e) }, 500);
  }
});
