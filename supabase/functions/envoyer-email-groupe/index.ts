// Casa Besports — envoi d'un même e-mail à tous les abonnés (ou à un groupe) depuis la Messagerie de l'admin.
// Déploiement : Supabase › Edge Functions › nom « envoyer-email-groupe » (guide docs/ENVOI-GROUPE.md).
// Utilise les mêmes secrets que « envoyer-email » : BREVO_API_KEY, EXPEDITEUR_EMAIL, EXPEDITEUR_NOM, REPONSE_EMAIL (facultatif).
// Chaque abonné reçoit son propre e-mail (personne ne voit l'adresse des autres), avec {prenom} remplacé.
// Rien ne part sans que l'administrateur ait confirmé le nombre exact de destinataires affiché à l'écran.
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const MAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const ACTIFS = ['active', 'trialing'];

type Abonne = { email: string | null; nom: string | null; email_confirme: boolean; formule: string | null; statut_abonnement: string | null; etiquette: string | null };

// Même règle que l'écran (js/envoi-groupe.js)
function garder(u: Abonne, audience: string): boolean {
  const paye = !!u.formule && ACTIFS.includes(String(u.statut_abonnement));
  if (audience === 'be') return paye;
  if (audience === 'gratuits') return !paye;
  if (audience === 'equipe') return !!u.etiquette;
  if (audience === 'correspondants') return u.etiquette === 'correspondant';
  return true; // « tous »
}
const prenomDe = (nom: string | null) => String(nom || '').trim().split(/\s+/)[0] || '';
function personnaliser(t: string, u: { nom: string | null; email: string }) {
  const p = prenomDe(u.nom);
  return t.replace(/ ?\{prenom\}/g, p ? ' ' + p : '').replace(/\{nom\}/g, String(u.nom || '').trim()).replace(/\{email\}/g, u.email);
}
const PIED = '\n\n—\nVous recevez cet e-mail parce que vous avez un compte Casa Besports. Pour ne plus recevoir ces envois, répondez simplement « STOP » à ce message.';
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function enHtml(texte: string) {
  const corps = esc(texte).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" style="color:#0b1f3a">$1</a>').replace(/\n/g, '<br>');
  return '<!doctype html><html><body style="margin:0;background:#f4f1ea;padding:24px 12px;font-family:Helvetica,Arial,sans-serif">' +
    '<div style="max-width:600px;margin:0 auto;background:#ffffff;border-top:4px solid #c9a14a">' +
    '<div style="background:#0b1f3a;color:#ffffff;padding:16px 24px;font-size:22px;font-weight:700;letter-spacing:.04em">BE<span style="color:#c9a14a">+</span></div>' +
    '<div style="padding:24px;color:#1a1a1a;font-size:16px;line-height:1.55">' + corps + '</div></div></body></html>';
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Méthode non autorisée' }, 405);
  const auth = req.headers.get('Authorization') ?? '';
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } });
  const { data: admin } = await sb.rpc('est_admin');
  if (admin !== true) return json({ error: 'Réservé à l’administrateur' }, 403);

  const b = await req.json().catch(() => ({}));
  const action = String(b?.action || '');
  const audience = ['tous', 'be', 'gratuits', 'equipe', 'correspondants'].includes(b?.audience) ? b.audience : 'tous';
  const sujet = String(b?.sujet || '').trim().slice(0, 200);
  const texte = String(b?.texte || '');
  if (!sujet || !texte.trim()) return json({ error: 'Objet ou message vide' }, 400);
  const key = Deno.env.get('BREVO_API_KEY'), from = Deno.env.get('EXPEDITEUR_EMAIL');
  if (!key || !from) return json({ error: 'Envoi non configuré (BREVO_API_KEY, EXPEDITEUR_EMAIL)' }, 501);
  const replyTo = Deno.env.get('REPONSE_EMAIL');
  const sender = { email: from, name: Deno.env.get('EXPEDITEUR_NOM') || 'Casa Besports' };

  const envoyerA = async (dest: { email: string; nom: string | null }, prefixe = '') => {
    const t = personnaliser(texte, dest).slice(0, 50000) + PIED;
    const r = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': key, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ sender, to: [{ email: dest.email, ...(dest.nom ? { name: String(dest.nom).slice(0, 70) } : {}) }], subject: prefixe + personnaliser(sujet, dest), textContent: t, htmlContent: enHtml(t), ...(replyTo ? { replyTo: { email: replyTo } } : {}) }),
    });
    if (!r.ok) throw new Error((await r.text()).slice(0, 200));
  };

  // Essai : uniquement à l'adresse de l'administrateur connecté
  if (action === 'essai') {
    const { data: moi } = await sb.auth.getUser();
    const email = moi?.user?.email?.toLowerCase();
    if (!email) return json({ error: 'Adresse de l’administrateur introuvable' }, 400);
    const nom = (moi.user.user_metadata?.name || moi.user.user_metadata?.full_name || null) as string | null;
    try { await envoyerA({ email, nom }, '[Essai] '); } catch (e) { return json({ error: 'Brevo a refusé l’envoi : ' + (e as Error).message }, 502); }
    await sb.from('envois_groupes').insert({ audience, sujet, texte, nb_envoyes: 1, essai: true });
    return json({ ok: true, a: email });
  }
  if (action !== 'envoyer') return json({ error: 'Action inconnue' }, 400);

  // Liste des destinataires recalculée ici (jamais fournie par le navigateur)
  const { data: liste, error: eL } = await sb.rpc('liste_abonnes');
  if (eL) return json({ error: 'Liste des abonnés illisible : ' + eL.message }, 500);
  const { data: exclus } = await sb.from('emails_exclus').select('email');
  const non = new Set((exclus || []).map((x: { email: string }) => x.email));
  const vus = new Set<string>();
  const dest = (liste as Abonne[] || []).filter((u) => {
    const m = String(u.email || '').toLowerCase();
    if (!u.email_confirme || !MAIL.test(m) || non.has(m) || vus.has(m) || !garder(u, audience)) return false;
    vus.add(m); return true;
  }).map((u) => ({ email: String(u.email).toLowerCase(), nom: u.nom }));
  if (!dest.length) return json({ error: 'Aucun destinataire pour ce groupe' }, 400);
  if (Number(b?.confirmation) !== dest.length) return json({ error: 'Le nombre de destinataires a changé (' + dest.length + ' maintenant). Rechargez et confirmez de nouveau.', nb: dest.length }, 409);

  let ok = 0; const echecs: string[] = [];
  for (let i = 0; i < dest.length; i += 10) {
    const lot = dest.slice(i, i + 10);
    const res = await Promise.allSettled(lot.map((d) => envoyerA(d)));
    res.forEach((r, j) => { if (r.status === 'fulfilled') ok++; else echecs.push(lot[j].email + ' : ' + (r.reason as Error).message); });
  }
  await sb.from('envois_groupes').insert({ audience, sujet, texte, nb_envoyes: ok, nb_echecs: echecs.length });
  await sb.from('messages').insert({ source: 'Envoi groupé', sens: 'envoye', destinataire: 'Abonnés (' + ok + ')', sujet, message: texte, lu: true, traite: true });
  return json({ ok: true, envoyes: ok, echecs: echecs.length, erreurs: echecs.slice(0, 5) });
});
