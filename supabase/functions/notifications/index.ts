// Casa Besports — notifications du site et de l'application (Web Push).
// Déploiement : voir docs/NOTIFICATIONS.md (Supabase › Edge Functions › nom « notifications »,
// « Verify JWT » DÉSACTIVÉ : la fonction vérifie elle-même qui l'appelle).
// Tables : supabase/notifications.sql (à lancer avant).
// Secret facultatif : NOTIF_CONTACT = adresse e-mail transmise à Google / Apple / Mozilla en cas de problème
//                     (sinon EXPEDITEUR_EMAIL, déjà créé pour les e-mails).
//
// Actions (corps JSON { action: … }) :
//   cle       public  → { cle } : clé publique à donner au navigateur (créée au tout premier appel)
//   inscrire  public  → enregistre l'appareil qui vient d'accepter les notifications
//   retirer   public  → supprime un appareil (la personne a désactivé les notifications)
//   etat      admin   → nombre d'appareils inscrits + 20 derniers envois
//   envoyer   admin   → { titre, texte, lien, image?, essai?, personnes?, cible? } : envoie à tous les appareils, au seul appareil « essai »,
//                       ou seulement aux appareils des comptes listés dans « personnes » (une personne ou un groupe choisi
//                       dans Admin › Notifications ; « cible » = le libellé gardé dans l'historique, supabase/postes-notifications.sql)
//   lineup    connecté → { envoi } : prévient les destinataires d'une composition envoyée (Casa Lineup),
//                       ou l'expéditeur quand on lui a répondu. Tables : supabase/lineups.sql
//   causerie  staff   → { causerie } : prévient les joueurs autorisés d'une causerie publiée (supabase/causeries.sql)
//   club      staff d'un club PRO → { club, section, titre, texte } : message à tout le club ou à une section
//                       (licenciés, parents, staff validés dans le Vestiaire). 5 messages par jour au plus. Tables : supabase/offres.sql
//   preferences public  → { endpoint, articles, suivis } : ce que l'abonné veut recevoir quand un article sort (supabase/redaction-ia.sql)
//   article   admin   → { article: { id, titre, texte, lien, sport, clubs }, public: 'tous'|'suivis' } : annonce un article publié,
//                       selon le choix de l'administrateur et celui de chaque abonné, une seule fois par article
//   partenaire admin  → { placement, public: 'clubs'|'tous'|'aucun', clubs, partenaire } : annonce une fiche de l'Espace partenaires
//                       qui vient d'être publiée, une seule fois (supabase/annonces-partenaires.sql)
//   discussion connecté → { message } : prévient les membres d'une conversation du Club House selon le choix de chacun
//                       (tout, seulement si on le cite, rien). Tables : supabase/discussions-plus.sql
//   detection connecté → {} : envoie les avis BE+ Détection que la personne vient de créer (convocation, résultat, demande
//                       d'un recruteur), une seule fois, avec l'affiche de l'événement en image. Tables : supabase/detection.sql
//   partenaire-cibles / partenaire-message  partenaire connecté → notification personnalisée aux clubs qu'il soutient
//                       et aux athlètes adultes choisis, avec aperçu (nombre d'appareils) avant envoi. 3 par 24 h. Aucun SQL en plus.
//   plateau   connecté → { fait, club } : direct d'un match ou d'un plateau du Vestiaire (coup d'envoi, but, fin, petit mot) :
//                       prévient les parents qui ont touché « Me prévenir ». Le prénom du buteur (jeunes) n'est donné
//                       qu'à son parent. Tables : supabase/vestiaire-direct.sql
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

// Contenus du site : version de l'espace administrateur (table site_contenu), sinon le fichier contenus/… du site
const SITE = (Deno.env.get('SITE_URL') || 'https://casabesports.pages.dev').replace(/\/$/, '');
// deno-lint-ignore no-explicit-any
async function contenuSite(cle: string, fichier: string): Promise<any[]> {
  // deno-lint-ignore no-explicit-any
  let base: any[] = [];
  try {
    const src = await (await fetch(SITE + '/contenus/' + fichier, { headers: { 'Cache-Control': 'no-cache' } })).text();
    const w: Record<string, unknown> = {};
    new Function('window', src)(w);
    if (Array.isArray(w[cle])) base = w[cle] as unknown[];
  } catch (_) { /* fichier injoignable : version en ligne seule */ }
  const { data } = await service.from('site_contenu').select('valeur').eq('cle', cle).maybeSingle();
  // deno-lint-ignore no-explicit-any
  const v = data?.valeur as any;
  if (Array.isArray(v)) return v;
  if (v && Array.isArray(v.__liste)) {
    // deno-lint-ignore no-explicit-any
    const vus = new Set(v.__liste.map((x: any) => x?.id));
    const anciens = new Set(v.__base || []);
    return base.filter((x) => x?.id && !anciens.has(x.id) && !vus.has(x.id)).concat(v.__liste);
  }
  return base;
}

// Seules les adresses des vrais services de notification sont acceptées (Google, Apple, Mozilla, Microsoft)
const SERVICES = /(^|\.)(googleapis\.com|push\.apple\.com|mozilla\.com|mozaws\.net|notify\.windows\.com)$/i;
function endpointValide(e: unknown): e is string {
  if (typeof e !== 'string' || e.length > 1000) return false;
  try { const u = new URL(e); return u.protocol === 'https:' && SERVICES.test(u.hostname); } catch { return false; }
}
const b64url = (s: unknown, max: number) => typeof s === 'string' && s.length > 0 && s.length <= max && /^[A-Za-z0-9_-]+=*$/.test(s);

// ---------- clés VAPID : créées une fois, gardées dans la table push_reglages ----------
let cache: { keys: CryptoKeyPair; publique: string } | null = null;
async function cles() {
  if (cache) return cache;
  const { data, error } = await service.from('push_reglages').select('cles, cle_publique').eq('id', 1).maybeSingle();
  if (error) throw new Error('Table push_reglages absente : lancez supabase/notifications.sql (' + error.message + ')');
  if (data) {
    cache = { keys: await webpush.importVapidKeys(data.cles as webpush.ExportedVapidKeys), publique: data.cle_publique };
    return cache;
  }
  const keys = await webpush.generateVapidKeys({ extractable: true });
  const exp = await webpush.exportVapidKeys(keys);
  const publique = await webpush.exportApplicationServerKey(keys);
  const ins = await service.from('push_reglages').insert({ id: 1, cles: exp, cle_publique: publique });
  if (ins.error) { // un autre appel les a créées au même instant : on relit
    cache = null;
    const again = await service.from('push_reglages').select('cles, cle_publique').eq('id', 1).single();
    if (again.error) throw new Error(again.error.message);
    cache = { keys: await webpush.importVapidKeys(again.data.cles as webpush.ExportedVapidKeys), publique: again.data.cle_publique };
    return cache;
  }
  cache = { keys, publique };
  return cache;
}

// Personne connectée sur le site (facultatif) et contrôle administrateur
function clientDe(req: Request) {
  return createClient(URL_SB, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } }, auth: { persistSession: false } });
}
async function utilisateur(req: Request): Promise<string | null> {
  const t = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!t || !t.includes('.')) return null; // clé publique du site, pas un compte
  const { data } = await service.auth.getUser(t);
  return data?.user?.id ?? null;
}
async function estAdmin(req: Request) {
  const { data } = await clientDe(req).rpc('est_admin');
  return data === true;
}

// Choix « nouveaux articles » envoyé par l'appareil : { articles: 'tous'|'suivis'|'aucun', suivis: { clubs, sports } }
function prefsArticles(body: { articles?: unknown; suivis?: { clubs?: unknown; sports?: unknown } }) {
  if (!['tous', 'suivis', 'aucun'].includes(body?.articles as string)) return null;
  const liste = (v: unknown) => (Array.isArray(v) ? v : []).filter((x): x is string => typeof x === 'string' && x.length <= 80).slice(0, 100);
  return { articles: body.articles as string, suivis: { clubs: liste(body.suivis?.clubs), sports: liste(body.suivis?.sports) } };
}

// Envoie un message à une liste d'appareils, retire ceux qui n'existent plus
async function pousser(lignes: { endpoint: string; p256dh: string; auth: string }[], titre: string, texte: string, lien: string, tag?: string, image?: string) {
  const contact = Deno.env.get('NOTIF_CONTACT') || Deno.env.get('EXPEDITEUR_EMAIL') || 'contact@casabesports.fr';
  const serveur = await webpush.ApplicationServer.new({ contactInformation: 'mailto:' + contact, vapidKeys: (await cles()).keys });
  const message = JSON.stringify({ title: titre, body: texte, url: lien, tag: tag || 'casa-' + Date.now().toString(36), image });
  let envoyees = 0, echecs = 0; const perimes: string[] = []; const erreurs: string[] = [];
  for (let i = 0; i < lignes.length; i += 25) { // 25 appareils à la fois
    await Promise.all(lignes.slice(i, i + 25).map(async (s) => {
      try {
        await serveur.subscribe({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } })
          .pushTextMessage(message, { ttl: 86400, urgency: webpush.Urgency.High });
        envoyees++;
      } catch (e) {
        const st = (e as webpush.PushMessageError)?.response?.status;
        if (st === 404 || st === 410) perimes.push(s.endpoint); // appareil désinscrit : on le retire
        else { echecs++; if (erreurs.length < 3) erreurs.push(st ? 'code ' + st + ' ' + (await (e as webpush.PushMessageError).response.text().catch(() => '')).slice(0, 120) : String((e as Error)?.message || e)); }
      }
    }));
  }
  if (perimes.length) await service.from('push_abonnements').delete().in('endpoint', perimes);
  return { envoyees, echecs, perimes, erreurs };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Méthode non autorisée' }, 405);
  const body = await req.json().catch(() => ({}));
  const action = body?.action;

  try {
    // ----- Envois automatiques lancés par la base (supabase/alertes-beplus.sql) -----
    //   pensee       → la pensée du jour, à 8 h, aux abonnés qui l'ont choisie
    //   alerte-admin → { origine, nom, extrait } : une demande vient d'arriver, l'administrateur est prévenu
    if (action === 'pensee' || action === 'alerte-admin') {
      const recu = req.headers.get('x-beplus-hook') || '';
      const { data: reg } = await service.from('be_hook_reglages').select('secret').eq('id', 1).maybeSingle();
      const secrets = [reg?.secret, Deno.env.get('BEPLUS_HOOK_SECRET')].filter((x): x is string => !!x && x.length >= 32);
      if (!recu || !secrets.includes(recu)) return json({ error: 'Accès refusé' }, 403);
      const admin = action === 'alerte-admin';
      const court = (v: unknown, n: number) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
      let titre = 'BE+ · La pensée du jour', texte = '';
      if (admin) {
        titre = 'BE+ · ' + (court(body.origine, 60) || 'Nouvelle demande');
        const nom = court(body.nom, 60), extrait = court(body.extrait, 120);
        texte = [nom, extrait].filter(Boolean).join(' — ') || 'Nouvelle demande reçue. Ouvrez l’administration pour la traiter.';
      } else {
        const { data, error } = await service.rpc('pensee_be');
        if (error || !data) return json({ error: 'Citation indisponible' }, 503);
        texte = data;
      }
      const cibles = [];
      for (;;) {
        const { data, error } = await service.from(admin ? 'be_admin_push' : 'be_pensee_push')
          .select('endpoint,p256dh,auth').order('endpoint').range(cibles.length, cibles.length + 499);
        if (error) return json({ error: 'Destinataires indisponibles' }, 503);
        if (!data?.length) break;
        cibles.push(...data);
        if (data.length < 500) break;
      }
      const { envoyees, echecs } = await pousser(cibles, titre, texte, admin ? '/#/admin' : '/?pensee=1', admin ? crypto.randomUUID() : 'pensee-be');
      return json({ envoyees, echecs });
    }
    // ----- Le Standardiste (supabase/agents-beplus.sql) : réponse automatique par e-mail -----
    // Lancée par la base seulement si le modèle ET l'interrupteur général « envoi automatique » sont activés.
    // Tout est revérifié ici : le texte vient du modèle enregistré par l'administrateur, jamais du visiteur.
    if (action === 'reponse-auto') {
      const recu = req.headers.get('x-beplus-hook') || '';
      const { data: reg } = await service.from('be_hook_reglages').select('secret').eq('id', 1).maybeSingle();
      const secrets = [reg?.secret, Deno.env.get('BEPLUS_HOOK_SECRET')].filter((x): x is string => !!x && x.length >= 32);
      if (!recu || !secrets.includes(recu)) return json({ error: 'Accès refusé' }, 403);
      const { data: m } = await service.from('messages').select('id, nom, email, sujet, sens, suggestion').eq('id', Number(body.message_id) || 0).maybeSingle();
      if (!m || m.sens !== 'recu' || !m.suggestion?.auto || !m.suggestion?.modele || m.suggestion?.envoye_le) return json({ ignore: 'rien à envoyer' });
      const email = String(m.email || '').trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ ignore: 'adresse invalide' });
      const [{ data: agent }, { data: modele }] = await Promise.all([
        service.from('be_agents').select('actif, reglages').eq('id', 'standardiste').maybeSingle(),
        service.from('be_reponses_auto').select('sujet, texte, actif, envoi_auto').eq('id', m.suggestion.modele).maybeSingle(),
      ]);
      if (!agent?.actif || agent?.reglages?.envoi_auto !== true || !modele?.actif || !modele?.envoi_auto) return json({ ignore: 'envoi automatique désactivé' });
      const depuis = new Date(Date.now() - 86400000).toISOString();
      const { count } = await service.from('messages').select('id', { count: 'exact', head: true })
        .eq('sens', 'envoye').eq('source', 'Réponse automatique').ilike('destinataire', email).gte('recu_le', depuis);
      if (count) return json({ ignore: 'déjà répondu dans les dernières 24 h' });
      const key = Deno.env.get('BREVO_API_KEY'), from = Deno.env.get('EXPEDITEUR_EMAIL');
      if (!key || !from) return json({ error: 'Envoi non configuré (BREVO_API_KEY, EXPEDITEUR_EMAIL)' }, 501);
      const prenom = String(m.nom || '').trim().split(/\s+/)[0] || '';
      const texte = String(modele.texte).replaceAll('{prenom}', prenom).replace('Bonjour ,', 'Bonjour,')
        + '\n\n—\nKader Allou · Casa Besports\n\nCeci est une réponse automatique : votre message a bien été reçu et sera lu personnellement.';
      const replyTo = Deno.env.get('REPONSE_EMAIL');
      const r = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': key, 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          sender: { email: from, name: Deno.env.get('EXPEDITEUR_NOM') || 'Casa Besports' },
          to: [{ email }], subject: String(modele.sujet).slice(0, 200), textContent: texte.slice(0, 50000),
          headers: { 'Auto-Submitted': 'auto-replied' },
          ...(replyTo ? { replyTo: { email: replyTo } } : {}),
        }),
      });
      if (!r.ok) {
        await service.from('be_agents_journal').insert({ agent: 'standardiste', resume: 'Réponse automatique refusée par Brevo pour ' + email });
        return json({ error: 'Brevo a refusé l’envoi' }, 502);
      }
      await Promise.all([
        service.from('messages').insert({ source: 'Réponse automatique', sens: 'envoye', destinataire: email, sujet: modele.sujet, message: texte, reponse_a: m.id, lu: true, traite: true }),
        service.from('messages').update({ suggestion: { ...m.suggestion, envoye_le: new Date().toISOString() } }).eq('id', m.id),
        service.from('be_agents_journal').insert({ agent: 'standardiste', resume: 'Réponse automatique « ' + String(m.suggestion.theme || '') + ' » envoyée à ' + email }),
      ]);
      return json({ ok: true });
    }

    if (action === 'cle') return json({ cle: (await cles()).publique });

    if (action === 'inscrire') {
      const a = body.abonnement || {};
      if (!endpointValide(a.endpoint) || !b64url(a.keys?.p256dh, 200) || !b64url(a.keys?.auth, 100)) return json({ error: 'Abonnement invalide' }, 400);
      const ligne: Record<string, unknown> = {
        endpoint: a.endpoint, p256dh: a.keys.p256dh, auth: a.keys.auth,
        langue: body.langue === 'en' ? 'en' : 'fr',
        appareil: typeof body.appareil === 'string' ? body.appareil.slice(0, 40) : null,
        user_id: await utilisateur(req), vu_le: new Date().toISOString(),
      };
      // Choix de l'abonné pour les nouveaux articles (supabase/redaction-ia.sql) : enregistré seulement s'il est envoyé
      const prefs = prefsArticles(body);
      if (prefs) Object.assign(ligne, prefs);
      let { error } = await service.from('push_abonnements').upsert(ligne, { onConflict: 'endpoint' });
      if (error && prefs) { // colonnes pas encore créées : on enregistre l'appareil sans le choix
        delete ligne.articles; delete ligne.suivis;
        ({ error } = await service.from('push_abonnements').upsert(ligne, { onConflict: 'endpoint' }));
      }
      if (error) return json({ error: 'Enregistrement impossible : ' + error.message }, 500);
      return json({ ok: true });
    }

    // ----- L'abonné change ce qu'il veut recevoir quand un article sort (Mon espace › Notifications) -----
    if (action === 'preferences') {
      if (!endpointValide(body.endpoint)) return json({ error: 'Adresse invalide' }, 400);
      const prefs = prefsArticles(body);
      if (!prefs) return json({ error: 'Choix invalide' }, 400);
      const { error } = await service.from('push_abonnements').update(prefs).eq('endpoint', body.endpoint);
      if (error) return json({ error: 'Réglage pas encore installé (supabase/redaction-ia.sql).' }, 501);
      return json({ ok: true });
    }

    if (action === 'retirer') {
      if (!endpointValide(body.endpoint)) return json({ error: 'Adresse invalide' }, 400);
      await service.from('push_abonnements').delete().eq('endpoint', body.endpoint);
      return json({ ok: true });
    }

    // ----- Casa Lineup : une composition a été envoyée, ou on a répondu à un envoi -----
    if (action === 'lineup') {
      const moi = await utilisateur(req);
      if (!moi) return json({ error: 'Connexion requise' }, 401);
      const id = String(body.envoi ?? '');
      if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: 'Envoi invalide' }, 400);
      const { data: e } = await service.from('lineup_envois').select('id, lineup_id, expediteur, expediteur_nom, dest_libelle, statut, repondu_par, repondu_nom, notifie').eq('id', id).maybeSingle();
      if (!e) return json({ ok: true, envoyees: 0 });
      let cibles: string[] = []; let titre = ''; let texte = '';
      if (e.statut === 'envoye' && e.expediteur === moi && e.notifie !== 'envoye') {
        const { data } = await service.rpc('lineup_destinataires', { e: id });
        cibles = ((data ?? []) as string[]).filter((u) => u && u !== moi);
        titre = 'Nouvelle composition reçue';
        texte = (e.expediteur_nom || 'Quelqu’un') + ' vous a envoyé une composition. Ouvrez-la pour l’accepter, la refuser ou proposer une modification.';
      } else if (e.statut !== 'envoye' && e.repondu_par === moi && e.notifie !== e.statut) {
        cibles = e.expediteur && e.expediteur !== moi ? [e.expediteur] : [];
        const mot = e.statut === 'accepte' ? 'a accepté' : e.statut === 'refuse' ? 'a refusé' : 'propose une modification de';
        titre = 'Réponse à votre composition';
        texte = (e.repondu_nom || e.dest_libelle || 'Le destinataire') + ' ' + mot + ' votre composition.';
      } else return json({ ok: true, envoyees: 0 });
      await service.from('lineup_envois').update({ notifie: e.statut }).eq('id', id); // une seule notification par étape
      if (!cibles.length) return json({ ok: true, envoyees: 0 });
      const { data: appareils } = await service.from('push_abonnements').select('endpoint, p256dh, auth').in('user_id', cibles.slice(0, 500)).limit(5000);
      const r = await pousser(appareils ?? [], titre, texte, '/?compo=' + e.lineup_id + '&envoi=' + e.id);
      return json({ ok: true, envoyees: r.envoyees });
    }

    // ----- Causeries du Vestiaire : le coach publie, les joueurs autorisés sont prévenus (une seule fois) -----
    if (action === 'causerie') {
      const moi = await utilisateur(req);
      if (!moi) return json({ error: 'Connexion requise' }, 401);
      const id = String(body.causerie ?? '');
      if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: 'Causerie invalide' }, 400);
      const { data: z } = await service.from('causeries').select('id, club, titre, statut, notifier, notifie, ouvre_le, auteur_nom').eq('id', id).maybeSingle();
      if (!z || z.statut !== 'publie' || !z.notifier || z.notifie) return json({ ok: true, envoyees: 0 });
      const { data: staff } = await clientDe(req).rpc('vs_staff', { c: z.club });
      if (staff !== true) return json({ error: 'Réservé au staff du club' }, 403);
      await service.from('causeries').update({ notifie: true }).eq('id', id);
      const { data } = await service.rpc('cz_destinataires', { cid: id });
      const cibles = ((data ?? []) as string[]).filter((u) => u && u !== moi);
      if (!cibles.length) return json({ ok: true, envoyees: 0 });
      const ouvre = z.ouvre_le && new Date(z.ouvre_le).getTime() > Date.now()
        ? ' Lisible à partir du ' + new Date(z.ouvre_le).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + '.' : '';
      const { data: appareils } = await service.from('push_abonnements').select('endpoint, p256dh, auth').in('user_id', cibles.slice(0, 500)).limit(5000);
      const r = await pousser(appareils ?? [], 'La causerie est arrivée', (z.auteur_nom ? 'Coach ' + z.auteur_nom + ' : ' : '') + String(z.titre).slice(0, 80) + '.' + ouvre, '/?causerie=' + z.id + '&club=' + encodeURIComponent(z.club));
      return json({ ok: true, envoyees: r.envoyees });
    }

    // ----- Discussions du Club House : un message vient d'être écrit, on prévient les membres qui l'ont choisi -----
    if (action === 'discussion') {
      const moi = await utilisateur(req);
      if (!moi) return json({ error: 'Connexion requise' }, 401);
      const id = String(body.message ?? '');
      if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: 'Message invalide' }, 400);
      const { data: m } = await service.from('discussions_messages').select('id, groupe_id, user_id, auteur, texte, pieces, notifie').eq('id', id).maybeSingle();
      if (!m || m.user_id !== moi || m.notifie) return json({ ok: true, envoyees: 0 }); // seul l'auteur prévient, une seule fois
      const { data: g } = await service.from('discussions_groupes').select('id, nom, type').eq('id', m.groupe_id).maybeSingle();
      if (!g) return json({ ok: true, envoyees: 0 });
      const { data, error } = await service.rpc('dc_destinataires', { mid: id });
      if (error) return json({ error: 'Notifications des discussions pas encore installées (supabase/discussions-plus.sql).' }, 501);
      const cibles = ((data ?? []) as string[]).filter((u) => u && u !== moi);
      if (!cibles.length) return json({ ok: true, envoyees: 0 });
      const pieces = Array.isArray(m.pieces) ? m.pieces.length : 0;
      const contenu = String(m.texte || '').trim() || (pieces > 1 ? '📎 ' + pieces + ' pièces jointes' : '📎 Pièce jointe');
      const auteur = m.auteur || 'Un membre';
      const titre = g.type === 'prive' ? auteur + ' (message privé)' : String(g.nom).slice(0, 60);
      const texte = (g.type === 'prive' ? '' : auteur + ' : ') + contenu.slice(0, 140);
      const { data: appareils } = await service.from('push_abonnements').select('endpoint, p256dh, auth').in('user_id', cibles.slice(0, 1000)).limit(5000);
      const r = await pousser(appareils ?? [], titre, texte, '/?discussion=' + g.id, 'dc-' + g.id);
      return json({ ok: true, envoyees: r.envoyees });
    }

    // ----- BE+ Détection : convocations, résultats, demandes de recruteurs (supabase/detection.sql) -----
    // Seuls les avis écrits par la personne qui appelle, dans l'heure, et pas encore envoyés : impossible de pousser autre chose.
    if (action === 'detection') {
      const moi = await utilisateur(req);
      if (!moi) return json({ error: 'Connexion requise' }, 401);
      const depuis = new Date(Date.now() - 3600_000).toISOString();
      const { data: avis, error } = await service.from('be_det_avis').select('id, user_id, titre, texte, image').eq('par', moi).eq('pousse', false).gte('cree_le', depuis).limit(500);
      if (error) return json({ error: 'BE+ Détection pas encore installé (supabase/detection.sql).' }, 501);
      if (!avis?.length) return json({ ok: true, envoyees: 0 });
      await service.from('be_det_avis').update({ pousse: true }).in('id', avis.map((a) => a.id));
      let envoyees = 0;
      for (const a of avis) {
        const { data: appareils } = await service.from('push_abonnements').select('endpoint, p256dh, auth').eq('user_id', a.user_id).limit(20);
        if (!appareils?.length) continue;
        const r = await pousser(appareils, String(a.titre).slice(0, 80), String(a.texte || '').slice(0, 180), '/#/detection', 'det-' + a.id, a.image || undefined);
        envoyees += r.envoyees;
      }
      return json({ ok: true, envoyees });
    }

    // ----- Recherche de personnes : une demande d'ajout (ou un ajout direct) vient d'être faite, on prévient la personne -----
    if (action === 'invitation') {
      const moi = await utilisateur(req);
      if (!moi) return json({ error: 'Connexion requise' }, 401);
      const id = String(body.invitation ?? '');
      if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: 'Invitation invalide' }, 400);
      const { data: i } = await service.from('invitations').select('id, de, pour, type, statut, de_nom, libelle, club, groupe_id, notifie').eq('id', id).maybeSingle();
      if (!i || i.de !== moi || i.notifie) return json({ ok: true, envoyees: 0 }); // seul l'expéditeur prévient, une seule fois
      await service.from('invitations').update({ notifie: true }).eq('id', id);
      const qui = String(i.de_nom || 'Un membre BE+').slice(0, 60);
      const ajoute = i.statut === 'ajoute';
      const ou = i.type === 'vestiaire' ? 'le Vestiaire du club' : i.type === 'groupe' ? 'le groupe « ' + String(i.libelle || '').slice(0, 60) + ' »' : '';
      const titre = i.type === 'prive' ? qui + ' veut discuter avec vous' : ajoute ? qui + ' vous a ajouté' : qui + ' vous invite';
      const texte = i.type === 'prive' ? 'Acceptez sa demande pour ouvrir la conversation privée.' : (ajoute ? 'Vous êtes maintenant dans ' : 'Rejoindre ') + ou + (ajoute ? '.' : ' ? Répondez dans Mon espace.');
      const lien = ajoute && i.type === 'groupe' ? '/?discussion=' + i.groupe_id : ajoute && i.type === 'vestiaire' ? '/#/vestiaire/' + encodeURIComponent(i.club || '') : '/?invitations=1';
      const { data: appareils } = await service.from('push_abonnements').select('endpoint, p256dh, auth').eq('user_id', i.pour).limit(20);
      const r = await pousser(appareils ?? [], titre, texte, lien, 'inv-' + i.id);
      return json({ ok: true, envoyees: r.envoyees });
    }

    // ----- Club PRO : le staff envoie un message à tout le club (ou à une section) -----
    if (action === 'club') {
      const moi = await utilisateur(req);
      if (!moi) return json({ error: 'Connexion requise' }, 401);
      const club = String(body.club ?? '').slice(0, 60);
      const section = ['club', 'seniors', 'jeunes'].includes(body.section) ? body.section : 'club';
      const titre = String(body.titre ?? '').trim().slice(0, 80);
      const texte = String(body.texte ?? '').trim().slice(0, 240);
      if (!club || !titre) return json({ error: 'Le titre est obligatoire' }, 400);
      const { data: staff } = await clientDe(req).rpc('vs_staff', { c: club });
      if (staff !== true) return json({ error: 'Réservé au staff du club' }, 403);
      const { data: pro, error: ePro } = await service.rpc('club_pro_actif', { c: club });
      if (ePro) return json({ error: 'Club PRO n’est pas encore installé (supabase/offres.sql).' }, 501);
      if (pro !== true) return json({ error: 'Le message à tout le club fait partie de Club PRO.' }, 403);
      const hier = new Date(Date.now() - 86400000).toISOString();
      const { count } = await service.from('notifications_envoyees').select('id', { count: 'exact', head: true }).eq('par', moi).gte('cree_le', hier);
      if ((count ?? 0) >= 5) return json({ error: 'Cinq messages envoyés ces dernières 24 heures : réessayez demain.' }, 429);
      const { data } = await service.rpc('club_destinataires', { c: club, sec: section });
      const cibles = ((data ?? []) as string[]).filter((u) => u && u !== moi);
      const lien = '/#/vestiaire/' + encodeURIComponent(club);
      let r = { envoyees: 0, echecs: 0, perimes: [] as unknown[] };
      if (cibles.length) {
        const { data: appareils } = await service.from('push_abonnements').select('endpoint, p256dh, auth').in('user_id', cibles.slice(0, 2000)).limit(10000);
        r = await pousser(appareils ?? [], titre, texte, lien);
      }
      await service.from('notifications_envoyees').insert({ titre: '[' + club + '] ' + titre, texte: texte || null, lien, essai: false, envoyees: r.envoyees, echecs: r.echecs, retirees: r.perimes.length, par: moi });
      return json({ ok: true, envoyees: r.envoyees });
    }

    // ----- Le direct du plateau (Vestiaire) : coup d'envoi, but, fin du match, petit mot → les parents qui suivent -----
    // { fait, club? } : seul l'auteur du fait prévient, une seule fois. Tables : supabase/vestiaire-direct.sql
    if (action === 'plateau') {
      const moi = await utilisateur(req);
      if (!moi) return json({ error: 'Connexion requise' }, 401);
      const id = String(body.fait ?? '');
      if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: 'Fait invalide' }, 400);
      const { data: f, error: eF } = await service.from('vestiaire_faits').select('id, evenement_id, type, membre_id, adversaire, score, texte, user_id, auteur, notifie, cree_le').eq('id', id).maybeSingle();
      if (eF) return json({ error: 'Le direct du plateau n’est pas encore installé (supabase/vestiaire-direct.sql).' }, 501);
      if (!f || f.user_id !== moi || f.notifie) return json({ ok: true, envoyees: 0 });
      await service.from('vestiaire_faits').update({ notifie: true }).eq('id', id);
      // Deux personnes touchent « Coup d'envoi » ou « Fin » en même temps : une seule notification
      if (f.type === 'debut' || f.type === 'fin') {
        const depuis = new Date(new Date(f.cree_le).getTime() - 180000).toISOString();
        const { count } = await service.from('vestiaire_faits').select('id', { count: 'exact', head: true })
          .eq('evenement_id', f.evenement_id).eq('type', f.type).eq('notifie', true).neq('id', id).gte('cree_le', depuis);
        if ((count ?? 0) > 0) return json({ ok: true, envoyees: 0, doublon: true });
      }
      const { data: ev } = await service.from('vestiaire_evenements').select('id, club, section, equipe, titre, adversaire').eq('id', f.evenement_id).maybeSingle();
      if (!ev) return json({ ok: true, envoyees: 0 });
      const { data: dest, error: eD } = await service.rpc('vs_direct_destinataires', { fid: id });
      if (eD) return json({ error: 'Le direct du plateau n’est pas encore installé (supabase/vestiaire-direct.sql).' }, 501);
      const lignes = (dest ?? []) as { user_id: string; perso: boolean; prenom: string | null; section: string }[];
      if (!lignes.length) return json({ ok: true, envoyees: 0 });
      const nomClub = String(body.club ?? '').trim().slice(0, 60) || 'Le club';
      const equipe = ev.equipe ? ' (' + String(ev.equipe).slice(0, 30) + ')' : '';
      const adv = String(f.adversaire || ev.adversaire || '').slice(0, 60);
      const contre = adv ? ' contre ' + adv : '';
      const score = f.score ? ' · ' + String(f.score).slice(0, 15) : '';
      const lien = '/?plateau=' + ev.id + '&club=' + encodeURIComponent(ev.club);
      // Le prénom n'est donné qu'au parent du buteur (section jeunes) ; en seniors, tout le monde le connaît déjà
      const texteDe = (perso: boolean, prenom: string | null) => {
        if (f.type === 'debut') return { t: '▶ Coup d’envoi' + contre, x: nomClub + equipe + ' : le match commence.' };
        if (f.type === 'fin') return { t: '⏹ Fin du match' + contre, x: nomClub + equipe + (f.score ? ' · score final ' + f.score : ' : le match est terminé.') };
        if (f.type === 'info') return { t: '📣 ' + nomClub + equipe, x: String(f.texte || '').slice(0, 140) };
        const nomme = prenom && (perso || ev.section === 'seniors');
        return { t: nomme ? '⚽ ' + prenom + ' a marqué !' : '⚽ But pour ' + nomClub + ' !', x: (nomme ? nomClub + equipe : 'Un but' + equipe) + contre + score };
      };
      const groupes = new Map<string, { t: string; x: string; ids: string[] }>();
      for (const l of lignes) {
        const m = texteDe(!!l.perso, l.prenom);
        const k = m.t + '|' + m.x;
        if (!groupes.has(k)) groupes.set(k, { ...m, ids: [] });
        groupes.get(k)!.ids.push(l.user_id);
      }
      let envoyees = 0;
      for (const g of groupes.values()) {
        const { data: appareils } = await service.from('push_abonnements').select('endpoint, p256dh, auth').in('user_id', g.ids.slice(0, 1000)).limit(5000);
        if (appareils?.length) envoyees += (await pousser(appareils, g.t, g.x, lien, 'pl-' + id)).envoyees;
      }
      return json({ ok: true, envoyees, personnes: lignes.length });
    }

    // ----- Un partenaire écrit aux clubs qu'il soutient et à leurs athlètes (Espace partenaire › Notifications) -----
    //   partenaire-cibles  → { partenaire? } : ses clubs (contenus/partenaires.js, champ clubs) et, par club, les athlètes
    //                        adultes validés du Vestiaire (section seniors, joueurs) sous la forme « Prénom N. »
    //   partenaire-message → { clubs[], athletes[], titre, texte, lien, apercu? } : apercu = compte les appareils sans rien envoyer.
    //                        Jamais les jeunes un par un. 3 messages par 24 h et par partenaire. Gardé dans l'historique de l'admin.
    if (action === 'partenaire-cibles' || action === 'partenaire-message') {
      const moi = await utilisateur(req);
      if (!moi) return json({ error: 'Connexion requise' }, 401);
      const admin = await estAdmin(req);
      let pid = '';
      if (admin && typeof body.partenaire === 'string' && /^[a-z0-9-]{1,60}$/.test(body.partenaire)) pid = body.partenaire;
      else {
        const { data: lien, error: eL } = await service.from('partenaires_comptes').select('partenaire_id').eq('user_id', moi).maybeSingle();
        if (eL) return json({ error: 'L’espace partenaire n’est pas encore installé (supabase/espace-partenaires.sql).' }, 501);
        pid = String(lien?.partenaire_id ?? '');
      }
      if (!pid) return json({ error: 'Réservé aux partenaires BE+' }, 403);
      const parts = await contenuSite('CASA_PARTENAIRES', 'partenaires.js');
      const p = parts.find((x) => x?.id === pid);
      if (!p) return json({ error: 'Partenaire introuvable' }, 404);
      const sesClubs: string[] = (Array.isArray(p.clubs) ? p.clubs : []).filter((c: unknown): c is string => typeof c === 'string' && c.length > 0 && c.length <= 60);
      const noms = new Map<string, string>((await contenuSite('CASA_CLUBS', 'clubs.js')).filter((c) => c?.id).map((c) => [String(c.id), String(c.name || c.id)]));
      const court = (n: unknown) => { const m = String(n ?? '').trim().split(/\s+/); return (m[0] || '').slice(0, 30) + (m[1] ? ' ' + m[1].charAt(0).toUpperCase() + '.' : ''); };
      type Membre = { id: string; club: string; user_id: string; nom: string; section: string; qualite: string; equipe: string | null };
      const membresDe = async (cl: string[]) => {
        if (!cl.length) return [] as Membre[];
        const { data, error } = await service.from('vestiaire_membres').select('id, club, user_id, nom, section, qualite, equipe').in('club', cl).eq('statut', 'valide').limit(20000);
        if (error) return [] as Membre[];
        return (data ?? []) as Membre[];
      };
      const majeur = (m: Membre) => m.section === 'seniors' && m.qualite === 'joueur';

      if (action === 'partenaire-cibles') {
        const membres = await membresDe(sesClubs);
        const clubs = sesClubs.map((c) => ({ id: c, nom: noms.get(c) || c, membres: membres.filter((m) => m.club === c).length }));
        const athletes = membres.filter(majeur).map((m) => ({ id: m.id, club: m.club, nom: court(m.nom), equipe: m.equipe || '' }))
          .sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
        const hier = new Date(Date.now() - 86400000).toISOString();
        const { count } = await service.from('notifications_envoyees').select('id', { count: 'exact', head: true }).like('titre', p.name + ' · %').gte('cree_le', hier);
        return json({ ok: true, partenaire: { id: pid, nom: p.name }, clubs, athletes, restants: Math.max(0, 3 - (count ?? 0)) });
      }

      const titre = String(body.titre ?? '').replace(/\s+/g, ' ').trim().slice(0, 70);
      const texte = String(body.texte ?? '').replace(/\s+/g, ' ').trim().slice(0, 200);
      if (!titre || !texte) return json({ error: 'Le titre et le message sont obligatoires' }, 400);
      const clubs = [...new Set((Array.isArray(body.clubs) ? body.clubs : []).filter((c: unknown): c is string => typeof c === 'string' && sesClubs.includes(c)))];
      const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
      const voulus = new Set((Array.isArray(body.athletes) ? body.athletes : []).filter((x: unknown): x is string => typeof x === 'string' && uuid.test(x)).slice(0, 2000));
      if (!clubs.length && !voulus.size) return json({ error: 'Choisissez au moins un club ou un athlète' }, 400);
      // lien : la fiche du partenaire, une de ses offres en ligne, ou son site
      let lien = '/?partenaire=' + encodeURIComponent(pid);
      const l = String(body.lien ?? '');
      if (/^offre:[0-9a-f-]{36}$/i.test(l)) {
        const { data: f } = await service.from('partenaires_placements').select('id, partenaire_id, statut').eq('id', l.slice(6)).maybeSingle();
        if (f && f.partenaire_id === pid && f.statut === 'publie') lien = '/?offre=' + f.id;
      } else if (l === 'site' && typeof p.site === 'string' && /^https:\/\//.test(p.site)) lien = p.site;

      // destinataires : tout le club (appareils qui suivent le club + membres validés du Vestiaire) et/ou des athlètes adultes choisis
      const membres = await membresDe(sesClubs);
      const ids = new Set<string>();
      membres.forEach((m) => { if (clubs.includes(m.club) || (voulus.has(m.id) && majeur(m))) ids.add(m.user_id); });
      ids.delete(moi);
      type Appareil = { endpoint: string; p256dh: string; auth: string };
      const vus = new Map<string, Appareil>();
      if (clubs.length) {
        const { data: tous } = await service.from('push_abonnements').select('endpoint, p256dh, auth, suivis').limit(50000);
        (tous ?? []).forEach((s: Appareil & { suivis?: { clubs?: unknown } }) => {
          if ((Array.isArray(s.suivis?.clubs) ? s.suivis!.clubs as unknown[] : []).some((c) => clubs.includes(String(c)))) vus.set(s.endpoint, { endpoint: s.endpoint, p256dh: s.p256dh, auth: s.auth });
        });
      }
      const liste = [...ids];
      for (let i = 0; i < liste.length; i += 150) {
        const { data } = await service.from('push_abonnements').select('endpoint, p256dh, auth').in('user_id', liste.slice(i, i + 150)).limit(5000);
        (data ?? []).forEach((a: Appareil) => vus.set(a.endpoint, a));
      }
      const appareils = [...vus.values()];
      if (body.apercu) return json({ ok: true, apercu: true, appareils: appareils.length, personnes: ids.size });

      const hier = new Date(Date.now() - 86400000).toISOString();
      const titreComplet = (p.name + ' · ' + titre).slice(0, 80);
      const { count } = await service.from('notifications_envoyees').select('id', { count: 'exact', head: true }).like('titre', p.name + ' · %').gte('cree_le', hier);
      if ((count ?? 0) >= 3) return json({ error: 'Trois notifications envoyées ces dernières 24 heures : réessayez demain.' }, 429);
      const r = appareils.length ? await pousser(appareils, titreComplet, texte, lien, 'part-' + pid + '-' + Date.now().toString(36)) : { envoyees: 0, echecs: 0, perimes: [] as string[], erreurs: [] as string[] };
      const cible = ('Partenaire ' + p.name + ' → ' + [clubs.map((c) => noms.get(c) || c).join(', '), voulus.size ? voulus.size + ' athlète(s)' : ''].filter(Boolean).join(' + ')).slice(0, 200);
      const histo: Record<string, unknown> = { titre: titreComplet, texte, lien, essai: false, envoyees: r.envoyees, echecs: r.echecs, retirees: r.perimes.length, par: moi, cible };
      const h = await service.from('notifications_envoyees').insert(histo);
      if (h.error) { delete histo.cible; await service.from('notifications_envoyees').insert(histo); }
      return json({ ok: true, envoyees: r.envoyees, echecs: r.echecs, personnes: ids.size });
    }

    // ----- réservé à l'administrateur -----
    if (!(await estAdmin(req))) return json({ error: 'Réservé à l’administrateur' }, 403);

    // ----- Un article vient d'être publié : on prévient les abonnés qui l'acceptent (une seule fois par article) -----
    // { article: { id, titre, texte, lien, sport, clubs[] }, public: 'tous' | 'suivis' }
    if (action === 'article') {
      const a = body.article || {};
      const id = String(a.id ?? '').slice(0, 120);
      const titre = String(a.titre ?? '').trim().slice(0, 80);
      const texte = String(a.texte ?? '').trim().slice(0, 240);
      let lien = String(a.lien ?? '').trim().slice(0, 500) || '/';
      if (!/^(https:\/\/|\/)/.test(lien)) lien = '/' + lien.replace(/^\/+/, '');
      if (!id || !titre) return json({ error: 'Article ou titre manquant' }, 400);
      const pub = body.public === 'suivis' ? 'suivis' : 'tous';
      const { data: deja, error: eDeja } = await service.from('articles_annonces').select('article_id').eq('article_id', id).maybeSingle();
      if (eDeja) return json({ error: 'Annonce des articles pas encore installée : lancez supabase/redaction-ia.sql.' }, 501);
      if (deja && !body.renvoyer) return json({ ok: true, deja: true, envoyees: 0 });
      const { data, error } = await service.from('push_abonnements').select('endpoint, p256dh, auth, articles, suivis').neq('articles', 'aucun').limit(50000);
      if (error) return json({ error: error.message }, 500);
      const clubs = (Array.isArray(a.clubs) ? a.clubs : []).map(String);
      const sport = String(a.sport ?? '');
      const suit = (s: { suivis?: { clubs?: string[]; sports?: string[] } }) => {
        const f = s.suivis || {};
        return (f.clubs || []).some((c) => clubs.includes(c)) || (!!sport && (f.sports || []).includes(sport));
      };
      // Public « suivis » choisi par l'administrateur, ou abonné qui ne veut que ses clubs : il faut suivre le club ou la discipline
      const liste = (data ?? []).filter((s) => (pub === 'suivis' || s.articles === 'suivis') ? suit(s) : true);
      const r = liste.length ? await pousser(liste, titre, texte, lien, 'art-' + id) : { envoyees: 0, echecs: 0, perimes: [] as string[], erreurs: [] as string[] };
      const par = await utilisateur(req);
      await service.from('articles_annonces').upsert({ article_id: id, titre, public: pub, envoyees: r.envoyees, par }, { onConflict: 'article_id' });
      await service.from('notifications_envoyees').insert({ titre, texte: texte || null, lien, essai: false, envoyees: r.envoyees, echecs: r.echecs, retirees: r.perimes.length, par });
      return json({ ok: true, envoyees: r.envoyees, echecs: r.echecs });
    }

    // ----- Une fiche de l'Espace partenaires vient d'être publiée : on prévient les abonnés concernés (une seule fois) -----
    // { placement, public: 'clubs' | 'tous' | 'aucun', clubs: [identifiants des clubs accompagnés], partenaire: nom affiché }
    // 'clubs' = appareils qui suivent un de ces clubs + membres validés de leur Vestiaire. Tables : supabase/annonces-partenaires.sql
    if (action === 'partenaire') {
      const id = String(body.placement ?? '');
      if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: 'Fiche invalide' }, 400);
      const pub = ['clubs', 'tous', 'aucun'].includes(body.public) ? body.public as string : 'clubs';
      const clubs = [...new Set((Array.isArray(body.clubs) ? body.clubs : []).filter((x: unknown): x is string => typeof x === 'string' && x.length > 0 && x.length <= 60))].slice(0, 100);
      const { data: f } = await service.from('partenaires_placements').select('id, partenaire_id, type, titre, avantage, statut').eq('id', id).maybeSingle();
      if (!f || f.statut !== 'publie') return json({ error: 'La fiche doit d’abord être publiée' }, 400);
      const { data: deja, error: eDeja } = await service.from('partenaires_annonces').select('placement_id, envoyees').eq('placement_id', id).maybeSingle();
      if (eDeja) return json({ error: 'Annonce des offres pas encore installée : lancez supabase/annonces-partenaires.sql.' }, 501);
      if (deja) return json({ ok: true, deja: true, envoyees: 0 });
      const par = await utilisateur(req);
      const noter = (envoyees: number) => service.from('partenaires_annonces').insert({ placement_id: id, partenaire_id: f.partenaire_id, public: pub, clubs, envoyees, par });
      // On réserve l'annonce AVANT d'envoyer : deux clics rapprochés ne préviennent pas deux fois
      const ins = await noter(0);
      if (ins.error) return json({ ok: true, deja: true, envoyees: 0 });
      if (pub === 'aucun' || (pub === 'clubs' && !clubs.length)) return json({ ok: true, envoyees: 0 });

      type Appareil = { endpoint: string; p256dh: string; auth: string };
      let liste: Appareil[] = [];
      if (pub === 'tous') {
        const { data, error } = await service.from('push_abonnements').select('endpoint, p256dh, auth').limit(50000);
        if (error) return json({ error: error.message }, 500);
        liste = data ?? [];
      } else {
        const vus = new Set<string>();
        const ajouter = (l: Appareil[]) => l.forEach((a) => { if (!vus.has(a.endpoint)) { vus.add(a.endpoint); liste.push(a); } });
        // 1. appareils qui suivent un des clubs (Mon espace › Suivis)
        const { data: tous, error } = await service.from('push_abonnements').select('endpoint, p256dh, auth, suivis').limit(50000);
        if (error) return json({ error: error.message }, 500);
        ajouter((tous ?? []).filter((s: { suivis?: { clubs?: unknown } }) => (Array.isArray(s.suivis?.clubs) ? s.suivis!.clubs as unknown[] : []).some((c) => clubs.includes(String(c)))));
        // 2. membres validés du Vestiaire de ces clubs
        const { data: membres } = await service.rpc('partenaire_destinataires', { cl: clubs });
        const ids = ((membres ?? []) as string[]).filter(Boolean);
        for (let i = 0; i < ids.length; i += 150) {
          const { data } = await service.from('push_abonnements').select('endpoint, p256dh, auth').in('user_id', ids.slice(i, i + 150)).limit(5000);
          ajouter(data ?? []);
        }
      }
      const nom = String(body.partenaire ?? f.partenaire_id).trim().slice(0, 60) || f.partenaire_id;
      const mot: Record<string, string> = { produit: 'nouveau produit', offre: 'nouvelle offre', 'carte-cadeau': 'nouvelle carte cadeau', evenement: 'nouvel événement' };
      const titre = (nom + ' · ' + (mot[f.type] || 'nouveauté')).slice(0, 80);
      const texte = (String(f.titre) + (f.avantage ? ' · Avantage BE+ : ' + f.avantage : '')).slice(0, 200);
      const lien = '/?offre=' + f.id;
      const r = liste.length ? await pousser(liste, titre, texte, lien, 'offre-' + f.id) : { envoyees: 0, echecs: 0, perimes: [] as string[], erreurs: [] as string[] };
      await service.from('partenaires_annonces').update({ envoyees: r.envoyees }).eq('placement_id', id);
      const cible = pub === 'tous' ? 'Tous les abonnés' : 'Abonnés des clubs soutenus par ' + nom;
      const histo: Record<string, unknown> = { titre, texte, lien, essai: false, envoyees: r.envoyees, echecs: r.echecs, retirees: r.perimes.length, par, cible };
      const h = await service.from('notifications_envoyees').insert(histo);
      if (h.error) { delete histo.cible; await service.from('notifications_envoyees').insert(histo); }
      return json({ ok: true, envoyees: r.envoyees, echecs: r.echecs });
    }

    if (action === 'etat') {
      const { count } = await service.from('push_abonnements').select('endpoint', { count: 'exact', head: true });
      const { data: parAppareil } = await service.from('push_abonnements').select('appareil').limit(20000);
      const appareils: Record<string, number> = {};
      (parAppareil ?? []).forEach((r) => { const k = String(r.appareil || 'Autre').replace(/ \(appli\)$/, ''); appareils[k] = (appareils[k] || 0) + 1; });
      const { data: envois } = await service.from('notifications_envoyees').select('*').order('cree_le', { ascending: false }).limit(20);
      return json({ inscrits: count ?? 0, appareils, envois: envois ?? [], images: true, ciblage: true });
    }

    if (action === 'envoyer') {
      const titre = String(body.titre ?? '').trim().slice(0, 80);
      const texte = String(body.texte ?? '').trim().slice(0, 240);
      let lien = String(body.lien ?? '').trim().slice(0, 500) || '/';
      if (!titre) return json({ error: 'Le titre est obligatoire' }, 400);
      let image: string | undefined;
      // L’image est un objet du stockage BE+ et non une URL fournie par le client.
      if (body.image !== undefined) {
        if (typeof body.image !== 'string' || !/^images\/notification-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(?:jpg|png|webp)$/.test(body.image)) {
          return json({ error: 'Image de notification invalide' }, 400);
        }
        image = service.storage.from('site').getPublicUrl(body.image).data.publicUrl;
      }
      if (!/^(https:\/\/|\/)/.test(lien)) lien = '/' + lien.replace(/^\/+/, '');
      const aUnEssai = Object.prototype.hasOwnProperty.call(body, 'essai');
      const aDesDestinataires = Object.prototype.hasOwnProperty.call(body, 'personnes');
      const aUnLibelle = Object.prototype.hasOwnProperty.call(body, 'cible');
      if ((aUnEssai && (aDesDestinataires || aUnLibelle)) || (aUnLibelle && !aDesDestinataires)) {
        return json({ error: 'Mode d’envoi ambigu. Rien n’a été envoyé.' }, 400);
      }
      const essai = aUnEssai ? body.essai : null;
      if (aUnEssai && !endpointValide(essai)) return json({ error: 'Cet appareil n’a pas activé les notifications' }, 400);

      let personnes: string[] | null = null;
      if (aDesDestinataires) {
        const ids = body.personnes;
        const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
        if (!Array.isArray(ids) || !ids.length || ids.some((id: unknown) => typeof id !== 'string' || !uuid.test(id))) {
          return json({ error: 'Destinataires invalides. Rien n’a été envoyé.' }, 400);
        }
        if (ids.length > 20000) return json({ error: 'Trop de destinataires d’un coup' }, 400);
        personnes = [...new Set((ids as string[]).map((id) => id.toLowerCase()))];
      }
      const cible = personnes ? String(body.cible ?? '').trim().slice(0, 200) || personnes.length + ' personne(s)' : null;

      let liste: { endpoint: string; p256dh: string; auth: string; user_id?: string | null }[] = [];
      if (personnes) {
        const destinataires = new Set(personnes);
        for (let i = 0; i < personnes.length; i += 150) { // limite la longueur de chaque requête
          const { data, error } = await service.from('push_abonnements').select('endpoint, p256dh, auth, user_id').in('user_id', personnes.slice(i, i + 150)).limit(5000);
          if (error) return json({ error: error.message }, 500);
          liste = liste.concat((data ?? []).filter((row) => row.user_id && destinataires.has(row.user_id)));
        }
        liste = [...new Map(liste.map((row) => [row.endpoint, row])).values()];
      } else {
        let q = service.from('push_abonnements').select('endpoint, p256dh, auth, langue');
        if (essai) q = q.eq('endpoint', essai);
        const { data, error } = await q.limit(50000);
        if (error) return json({ error: error.message }, 500);
        liste = data ?? [];
      }
      if (essai && !liste.length) return json({ error: 'Cet appareil n’est pas inscrit : touchez d’abord « Activer les notifications » sur le site.' }, 400);
      if (personnes && !liste.length) return json({ error: 'Aucune des personnes choisies n’a activé les notifications.' }, 400);
      const joignables = personnes ? new Set(liste.map((row) => row.user_id)).size : null;

      const { envoyees, echecs, perimes, erreurs } = await pousser(liste, titre, texte, lien, undefined, image);
      const histo: Record<string, unknown> = { titre, texte: texte || null, lien, essai: !!essai, envoyees, echecs, retirees: perimes.length, par: await utilisateur(req) };
      if (cible) histo.cible = cible;
      const ins = await service.from('notifications_envoyees').insert(histo);
      if (ins.error && cible) { delete histo.cible; histo.titre = titre + ' (à : ' + cible + ')'; await service.from('notifications_envoyees').insert(histo); } // colonne « cible » pas encore créée
      return json({ ok: true, envoyees, echecs, retirees: perimes.length, erreurs, personnes: joignables });
    }

    return json({ error: 'Action inconnue' }, 400);
  } catch (e) {
    return json({ error: String((e as Error)?.message || e) }, 500);
  }
});
