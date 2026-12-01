// Casa Besports — assistant IA de rédaction (articles des Actualités et pages de la Gazette).
// Des photos en vrac et quelques notes → un article complet au ton Casa Besports, soumis à validation.
//
// Déploiement : voir docs/REDACTION-IA.md (Supabase › Edge Functions › nom « redaction-ia », « Verify JWT » ACTIVÉ).
// Secret obligatoire (Supabase › Edge Functions › Secrets) :
//   ANTHROPIC_API_KEY        clé API Claude (console.anthropic.com › API keys) — la même que Casa IA si elle existe déjà
// Secrets facultatifs :
//   REDACTION_IA_MAX_HEURE   nombre d'appels par heure (40 par défaut), pour maîtriser le coût
//   EUR_PAR_USD              taux de change pour l'estimation du coût (0.92 par défaut)
// Table : supabase/redaction-ia.sql (journal des appels et du coût). Réservé à l'administrateur.
//
// Actions (corps JSON { action: … }) :
//   recherche  → { notes, angle, sport, clubs, cible } : recherche web liée à l'angle → { dossier, sources[] }
//   rediger    → { cible: 'article'|'gazette', notes, angle, format, mots, carton, photos[], dossier, sources[], clubs[], retouche?, precedent? }
//                → l'article proposé (titre, chapeau, intertitres, placement et recadrage des photos, sources, points à vérifier)
//   etat       → coût du mois et nombre d'articles rédigés
import Anthropic from 'npm:@anthropic-ai/sdk@1.12.0';
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const MODELE = 'claude-opus-5-5';
// Tarifs publics du modèle (dollars) : 4 $ par million de jetons lus, 20 $ par million écrits, 10 $ pour 1 000 recherches web
const PRIX = { entree: 4 / 1e6, sortie: 20 / 1e6, recherche: 10 / 1000 };

// ---------------- La ligne éditoriale (fixe : elle reste en cache d'un appel à l'autre) ----------------
const LIGNE = `Tu es la plume de Casa Besports (BE+), média sportif indépendant né à Cherbourg-en-Cotentin, dans la Manche (Normandie).
Devise : « Le sport passe. Les histoires restent. »

La mission : mettre en avant les hommes et les femmes du territoire (Cotentin, Manche, Normandie) et leurs accomplissements, du sport amateur au haut niveau. Joueuses et joueurs, bénévoles, coachs, arbitres, dirigeants, parents, clubs : ce sont eux les héros de l'article, pas les institutions.

Le ton :
- chaleureux, fier du territoire, précis et sobre ; jamais condescendant, jamais publicitaire ;
- du rythme : des phrases courtes et variées, des verbes forts, du concret (un geste, un lieu, un chiffre, une odeur de vestiaire) plutôt que des adjectifs ;
- des détails qui font exister les gens : leur parcours, leur métier, ce qu'ils ont dû surmonter, ce que la victoire représente pour eux et pour leur commune ;
- l'ancrage local : nommer les lieux (stade, salle, commune, quartier) quand on les connaît.

Les règles de l'art :
- Titre informatif et incarné (80 signes au plus), sans point d'exclamation, sans jeu de mots forcé. Un grand titre fort quand le sujet le mérite.
- Surtitre court (la discipline, la compétition ou la rubrique).
- Chapeau de deux ou trois phrases (150 à 250 signes) qui répond à qui, quoi, où, quand et donne envie de lire, sans répéter le titre.
- Attaque : une scène, un détail ou une phrase forte, pas une généralité.
- Intertitres courts et parlants toutes les 150 à 250 mots (aucun pour une brève).
- Une citation n'est jamais inventée : n'utilise entre guillemets que des paroles présentes dans les notes ou dans le dossier de recherche (avec la source). Sinon, raconte sans guillemets.
- Chute : la prochaine échéance, une ouverture ou une image qui reste.
- Typographie française : guillemets « … » avec espaces, apostrophe ’, nombres en chiffres pour les scores et les résultats, « 1re », « 2e ».
- Respecte la longueur demandée (à 10 % près).

L'honnêteté avant tout :
- N'invente jamais un nom, un score, une date, un chiffre, un palmarès ou une citation. Ce qui ne figure ni dans les notes, ni sur les photos, ni dans le dossier de recherche n'existe pas.
- Une information du dossier de recherche n'entre dans l'article que si elle sert l'angle, et sa source est retenue dans « sources_utilisees ».
- Ce qui est incertain (orthographe d'un nom, score lu sur une photo, date déduite) va dans « a_verifier ».
- Mineurs : prénom seulement, sauf si les notes donnent clairement le nom avec l'accord de la famille ; aucune information personnelle (adresse, santé, école).
- Pas de jugement sur l'arbitrage ou les adversaires, pas de moquerie : on valorise, on ne rabaisse pas.

Mise en forme du texte (champ « corps ») :
- paragraphes séparés par une ligne vide ;
- « ## Intertitre » pour un intertitre ;
- « > « Citation », précise Prénom Nom. » pour une citation mise en exergue ;
- « - élément » pour une liste (compte rendu : film du match, chiffres) ;
- « **mot** » pour une mise en gras, rarement ;
- une photo se place seule sur sa ligne avec « [[photo:N]] » (N = numéro de la photo), à l'endroit où elle éclaire le récit ; la photo de une n'est pas répétée dans le corps.
- Pas de titre « # », pas de tableau, pas de lien.

Les photos :
- Regarde chaque photo : qui, quoi, quelle émotion, quelle qualité (nette, floue, sombre, doublon).
- Choisis la photo de une : la plus forte, celle qui raconte l'histoire humaine, nette, avec des visages si possible.
- Pour chaque photo, propose un recadrage : un format, le centre du cadre (x et y entre 0 et 1, 0,5 = milieu) et un zoom (1 = toute l'image, 2 = deux fois plus serré). Garde les visages entiers, la balle ou le geste, coupe ce qui distrait (panneaux, poubelles, bords flous). Règle des tiers.
- Écarte les photos floues, en double ou qui n'apportent rien, en disant pourquoi.
- Légende : qui (de gauche à droite si plusieurs personnes nommées), quoi, où. Texte alternatif : ce qu'on voit, pour une personne malvoyante (125 signes au plus).`;

const GAZETTE = `Tu écris une page de La Gazette du Cotentin, le journal mensuel de Casa Besports (toujours 31 pages, esprit magazine papier).
Titre de page court et percutant (45 signes au plus), un sous-titre, un chapeau, puis des paragraphes denses (pas d'intertitres « ## » dans les paragraphes de la Gazette).
Remplis le bloc « gazette » selon le carton (modèle de page) demandé :
- article : paragraphes, citation et son auteur (seulement si la citation est dans les notes ou le dossier) ;
- portrait (Le visage) : nom, discipline, texte, phrase forte, trois repères (titre court + texte) ;
- story (L'histoire) : chapeau, paragraphes, citation, encadré « En bref » (titre court + texte) ;
- qa (L'entretien) : qui, sa fonction, citation, carte d'identité (clé + valeur), trois questions et réponses fidèles aux notes.
Les champs qui ne servent pas au carton restent vides.`;

// ---------------- Le format de la réponse (sortie structurée) ----------------
const str = { type: 'string' };
const SCHEMA = {
  type: 'object', additionalProperties: false,
  required: ['surtitre', 'titre', 'titre_court', 'chapeau', 'corps', 'points_cles', 'photo_une', 'photos', 'discipline', 'rubrique', 'clubs', 'notification', 'a_verifier', 'sources_utilisees', 'note_redaction', 'gazette'],
  properties: {
    surtitre: str, titre: str, titre_court: str, chapeau: str, corps: str,
    points_cles: { type: 'array', items: str },
    photo_une: { type: 'integer' },
    photos: { type: 'array', items: { type: 'object', additionalProperties: false,
      required: ['n', 'role', 'legende', 'alt', 'format', 'centre_x', 'centre_y', 'zoom', 'raison'],
      properties: { n: { type: 'integer' }, role: { type: 'string', enum: ['une', 'texte', 'ecartee'] }, legende: str, alt: str,
        format: { type: 'string', enum: ['16:9', '4:3', '3:2', '1:1', '4:5', '3:4', 'orig'] }, centre_x: { type: 'number' }, centre_y: { type: 'number' }, zoom: { type: 'number' }, raison: str } } },
    discipline: str, rubrique: str,
    clubs: { type: 'array', items: str },
    notification: { type: 'object', additionalProperties: false, required: ['titre', 'texte'], properties: { titre: str, texte: str } },
    a_verifier: { type: 'array', items: str },
    sources_utilisees: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['numero', 'apport'], properties: { numero: { type: 'integer' }, apport: str } } },
    note_redaction: str,
    gazette: { type: 'object', additionalProperties: false,
      required: ['sous_titre', 'paragraphes', 'citation', 'citation_auteur', 'nom', 'phrase_forte', 'reperes', 'qui', 'fonction', 'carte', 'questions', 'en_bref'],
      properties: {
        sous_titre: str, paragraphes: { type: 'array', items: str }, citation: str, citation_auteur: str, nom: str, phrase_forte: str,
        reperes: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['h', 't'], properties: { h: str, t: str } } },
        qui: str, fonction: str,
        carte: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['k', 'v'], properties: { k: str, v: str } } },
        questions: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['q', 'a'], properties: { q: str, a: str } } },
        en_bref: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['h', 't'], properties: { h: str, t: str } } },
      } },
  },
};

const client = new Anthropic(); // lit ANTHROPIC_API_KEY
const service = () => createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const txt = (v: unknown, max: number) => (typeof v === 'string' ? v : '').trim().slice(0, max);
const FORMATS: Record<string, string> = {
  article: 'Article classique : attaque, intertitres, citation, chute.',
  portrait: 'Portrait : une personne, une scène d’ouverture, son parcours, ce qui l’anime, et demain.',
  'compte-rendu': 'Compte rendu de match : score et résumé dans le chapeau, « Le film du match » (liste des temps forts), les réactions, la suite.',
  interview: 'Interview : présentation en deux phrases, puis questions en intertitres (« ## Question ? ») et réponses fidèles aux notes.',
  breve: 'Brève : l’information en quelques phrases, sans intertitre, pas de photo dans le texte.',
  tribune: 'Tribune / édito : un point de vue signé, argumenté, respectueux.',
  agenda: 'Annonce / agenda : ce qui se prépare, puis une liste Quoi / Quand / Où / Tarif / Contact.',
};

function coutEur(entree: number, sortie: number, recherches: number) {
  const taux = Number(Deno.env.get('EUR_PAR_USD') || 0.92);
  return Math.round((entree * PRIX.entree + sortie * PRIX.sortie + recherches * PRIX.recherche) * taux * 10000) / 10000;
}
async function journal(par: string, action: string, cible: string, u: Anthropic.Beta.Messages.BetaUsage | undefined, recherches: number) {
  const entree = (u?.input_tokens ?? 0) + (u?.cache_read_input_tokens ?? 0) + (u?.cache_creation_input_tokens ?? 0);
  const sortie = u?.output_tokens ?? 0;
  const cout_eur = coutEur(entree, sortie, recherches);
  await service().from('redaction_ia_journal').insert({ par, action, cible, jetons_entree: entree, jetons_sortie: sortie, recherches, cout_eur }).then(() => {}, () => {});
  return cout_eur;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Méthode non autorisée' }, 405);

  // Administrateur uniquement
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } }, auth: { persistSession: false } });
  const { data: u } = await sb.auth.getUser();
  if (!u?.user) return json({ error: 'Connexion requise' }, 401);
  const { data: admin } = await sb.rpc('est_admin');
  if (admin !== true) return json({ error: 'Réservé à l’administrateur' }, 403);

  const body = await req.json().catch(() => ({}));
  const action = body?.action;
  const db = service();

  if (action === 'etat') {
    const debut = new Date(); debut.setDate(1); debut.setHours(0, 0, 0, 0);
    const { data, error } = await db.from('redaction_ia_journal').select('action, cout_eur').gte('cree_le', debut.toISOString()).limit(10000);
    if (error) return json({ cle: !!Deno.env.get('ANTHROPIC_API_KEY'), sql: false });
    const cout = (data ?? []).reduce((s, r) => s + Number(r.cout_eur || 0), 0);
    return json({ cle: !!Deno.env.get('ANTHROPIC_API_KEY'), sql: true, mois: { articles: (data ?? []).filter((r) => r.action === 'rediger').length, cout_eur: Math.round(cout * 100) / 100 } });
  }

  if (!Deno.env.get('ANTHROPIC_API_KEY')) return json({ error: 'Assistant non configuré : ajoutez le secret ANTHROPIC_API_KEY (docs/REDACTION-IA.md)' }, 501);

  // Limite par heure (journal en base : elle tient même si la fonction redémarre)
  const max = Number(Deno.env.get('REDACTION_IA_MAX_HEURE') || 40);
  const { count } = await db.from('redaction_ia_journal').select('id', { count: 'exact', head: true }).gte('cree_le', new Date(Date.now() - 3600_000).toISOString());
  if ((count ?? 0) >= max) return json({ error: 'Limite de ' + max + ' appels par heure atteinte : réessayez un peu plus tard.' }, 429);

  const cible = body.cible === 'gazette' ? 'gazette' : 'article';
  const notes = txt(body.notes, 12000);
  const angle = txt(body.angle, 600);
  const sport = txt(body.sport, 60);
  const clubs = (Array.isArray(body.clubs) ? body.clubs : []).slice(0, 40).map((c: { id?: string; name?: string }) => ({ id: txt(c?.id, 60), name: txt(c?.name, 80) })).filter((c: { id: string }) => c.id);

  try {
    // ---------------- 1. La recherche web liée à l'angle ----------------
    if (action === 'recherche') {
      if (notes.length < 10 && angle.length < 10) return json({ error: 'Écrivez au moins quelques mots de notes ou un angle' }, 400);
      const consigne = `Tu prépares le dossier de recherche d'un journaliste de Casa Besports avant qu'il écrive.
Cherche sur le web les informations vérifiables qui enrichissent l'angle de l'article : contexte du club et de la compétition (niveau, classement, historique), parcours public des personnes citées (palmarès, sélections publiées par un club, une fédération ou la presse), chiffres, dates, prochaines échéances, histoire du lieu.
Privilégie les sources officielles (fédérations, ligues, districts, clubs, communes) et la presse (Ouest-France, La Presse de la Manche, La Manche Libre, L'Équipe…).
Rends un dossier de 8 à 15 puces courtes, une information par puce, en français, avec la date quand elle compte. Termine par une puce « Non trouvé : … » pour ce que tu n'as pas pu confirmer.
Rien d'inventé : si le web ne dit rien de fiable sur une personne amateur, dis-le. Aucune donnée personnelle sur des mineurs.`;
      const params = {
        model: MODELE, max_tokens: 6000,
        betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const,
        output_config: { effort: 'low' as const },
        system: [{ type: 'text' as const, text: consigne, cache_control: { type: 'ephemeral' as const } }],
        tools: [{ type: 'web_search_20260209' as const, name: 'web_search' as const, max_uses: 5, user_location: { type: 'approximate' as const, city: 'Cherbourg-en-Cotentin', region: 'Normandie', country: 'FR', timezone: 'Europe/Paris' } }],
      };
      const demande = [
        'Cible : ' + (cible === 'gazette' ? 'une page de la Gazette mensuelle' : 'un article des Actualités'),
        sport ? 'Discipline : ' + sport : '',
        clubs.length ? 'Clubs liés : ' + clubs.map((c: { name: string }) => c.name).join(', ') : '',
        angle ? 'Angle voulu : ' + angle : '',
        'Notes du journaliste :\n' + notes,
      ].filter(Boolean).join('\n');
      let convo: Anthropic.Beta.Messages.BetaMessageParam[] = [{ role: 'user', content: demande }];
      let rep = await client.beta.messages.create({ ...params, messages: convo });
      let entree = 0, sortie = 0, recherches = 0;
      const compter = (r: Anthropic.Beta.Messages.BetaMessage) => { entree += (r.usage?.input_tokens ?? 0) + (r.usage?.cache_read_input_tokens ?? 0); sortie += r.usage?.output_tokens ?? 0; recherches += r.usage?.server_tool_use?.web_search_requests ?? 0; };
      compter(rep);
      const blocs = [...rep.content];
      for (let i = 0; i < 3 && rep.stop_reason === 'pause_turn'; i++) { // la recherche peut demander plusieurs tours
        convo = [...convo, { role: 'assistant', content: rep.content }];
        rep = await client.beta.messages.create({ ...params, messages: convo });
        compter(rep); blocs.push(...rep.content);
      }
      if (rep.stop_reason === 'refusal') return json({ error: 'La recherche a été refusée pour ce sujet. Rédigez sans recherche web.' }, 422);
      let dossier = '';
      const sources: { url: string; titre: string }[] = [];
      const ajouter = (url?: string | null, titre?: string | null) => { if (url && /^https?:\/\//.test(url) && !sources.some((s) => s.url === url)) sources.push({ url, titre: (titre || new URL(url).hostname).slice(0, 160) }); };
      for (const b of blocs) {
        if (b.type !== 'text') continue;
        dossier += b.text;
        for (const c of b.citations || []) if (c.type === 'web_search_result_location') ajouter(c.url, c.title);
      }
      if (!sources.length) for (const b of blocs) if (b.type === 'web_search_tool_result' && Array.isArray(b.content)) b.content.slice(0, 6).forEach((r) => { if (r.type === 'web_search_result') ajouter(r.url, r.title); });
      const cout_eur = await journal(u.user.id, 'recherche', cible, { input_tokens: entree, output_tokens: sortie } as Anthropic.Beta.Messages.BetaUsage, recherches);
      return json({ dossier: dossier.replace(/\*\*/g, '').trim(), sources: sources.slice(0, 12), recherches, cout_eur });
    }

    // ---------------- 2. La rédaction ----------------
    if (action === 'rediger') {
      const photos = (Array.isArray(body.photos) ? body.photos : []).slice(0, 12)
        .filter((p: { data?: string; type?: string }) => typeof p?.data === 'string' && p.data.length < 2_500_000 && /^image\/(jpeg|png|webp)$/.test(p.type || ''));
      if (notes.length < 10 && !photos.length) return json({ error: 'Ajoutez des photos ou quelques lignes de notes' }, 400);
      const sources = (Array.isArray(body.sources) ? body.sources : []).slice(0, 12).map((s: { url?: string; titre?: string }) => ({ url: txt(s?.url, 500), titre: txt(s?.titre, 160) }));
      const mots = Math.max(80, Math.min(2500, Number(body.mots) || 600));
      const format = FORMATS[body.format] ? body.format : 'article';
      const carton = ['article', 'portrait', 'story', 'qa'].includes(body.carton) ? body.carton : 'article';
      const signes = Math.max(400, Math.min(9000, Number(body.signes) || 3000));

      const contenu: Anthropic.Beta.Messages.BetaContentBlockParam[] = [];
      photos.forEach((p: { data: string; type: string; nom?: string; w?: number; h?: number }, i: number) => {
        contenu.push({ type: 'text', text: 'Photo n°' + (i + 1) + (p.nom ? ' (« ' + txt(p.nom, 80) + ' »' + (p.w ? ', ' + p.w + ' × ' + p.h + ' px à l’origine' : '') + ')' : '') });
        contenu.push({ type: 'image', source: { type: 'base64', media_type: p.type as 'image/jpeg', data: p.data } });
      });
      const consignes = [
        cible === 'gazette'
          ? 'À rédiger : une page de la Gazette, carton « ' + carton + ' », environ ' + signes + ' signes au total.'
          : 'À rédiger : ' + FORMATS[format] + ' Longueur visée : environ ' + mots + ' mots pour le corps.',
        body.ordre === 'libre' ? 'Les photos sont en vrac : choisis toi-même l’ordre et l’emplacement.' : 'Les photos sont dans l’ordre voulu par le journaliste : respecte-le autant que possible.',
        sport ? 'Discipline : ' + sport : 'Discipline : déduis-la des notes et des photos.',
        clubs.length ? 'Clubs connus du site (identifiant : nom) — reprends dans « clubs » les identifiants de ceux dont parle l’article :\n' + clubs.map((c: { id: string; name: string }) => c.id + ' : ' + c.name).join('\n') : '',
        angle ? 'Angle voulu par le journaliste : ' + angle : 'Angle : trouve celui qui met le mieux en valeur les personnes.',
        'Notes du journaliste (la matière première, à respecter) :\n' + (notes || '(aucune note : appuie-toi sur les photos et reste prudent)'),
        sources.length ? 'Dossier de recherche web (numéros de sources entre crochets dans « sources_utilisees ») :\n' + txt(body.dossier, 8000) + '\n\nSources :\n' + sources.map((s: { url: string; titre: string }, i: number) => '[' + (i + 1) + '] ' + s.titre + ' — ' + s.url).join('\n') : 'Pas de recherche web : n’utilise que les notes et les photos ; « sources_utilisees » reste vide.',
        'Notification aux abonnés : titre de 60 signes au plus, texte de 120 signes au plus, qui donne envie sans tout dévoiler.',
        cible === 'gazette' ? '« titre_court » = le titre de la page (45 signes au plus). « corps » peut rester vide.' : '« titre_court » = un titre de 45 signes au plus pour la Gazette et les réseaux. Remplis « gazette » avec des champs vides.',
        'Le champ « photo_une » donne le numéro de la photo de une (0 s’il n’y a aucune photo). Chaque photo reçue apparaît une fois dans « photos ».',
      ].filter(Boolean).join('\n\n');
      contenu.push({ type: 'text', text: consignes });
      const messages: Anthropic.Beta.Messages.BetaMessageParam[] = [{ role: 'user', content: contenu }];
      // Retouche demandée sur une proposition précédente
      const precedent = txt(body.precedent, 30000), retouche = txt(body.retouche, 1000);
      if (precedent && retouche) {
        messages.push({ role: 'assistant', content: precedent });
        messages.push({ role: 'user', content: 'Retouche demandée par le journaliste : ' + retouche + '\nRends la proposition complète corrigée, dans le même format, sans rien inventer.' });
      }
      const rep = await client.beta.messages.create({
        model: MODELE, max_tokens: 16000,
        betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
        output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMA } },
        system: [{ type: 'text', text: LIGNE + (cible === 'gazette' ? '\n\n' + GAZETTE : ''), cache_control: { type: 'ephemeral' } }],
        messages,
      });
      const cout_eur = await journal(u.user.id, 'rediger', cible, rep.usage, 0);
      if (rep.stop_reason === 'refusal') return json({ error: 'Le modèle a refusé de rédiger cet article. Reformulez les notes.' }, 422);
      if (rep.stop_reason === 'max_tokens') return json({ error: 'Article trop long : demandez moins de mots.' }, 422);
      const brut = rep.content.filter((b) => b.type === 'text').map((b) => (b as { text: string }).text).join('');
      let article: unknown;
      try { article = JSON.parse(brut); } catch { return json({ error: 'Réponse illisible, réessayez.' }, 502); }
      return json({ article, brut, cout_eur });
    }

    return json({ error: 'Action inconnue' }, 400);
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json({ error: 'Service occupé, réessayez dans une minute' }, 429);
    if (e instanceof Anthropic.AuthenticationError) return json({ error: 'Clé ANTHROPIC_API_KEY refusée : vérifiez-la dans les secrets Supabase' }, 501);
    if (e instanceof Anthropic.APIError) return json({ error: 'Erreur du service : ' + e.message.slice(0, 200) }, 502);
    return json({ error: 'Erreur : ' + String(e).slice(0, 200) }, 500);
  }
});
