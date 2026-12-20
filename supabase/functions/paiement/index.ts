// Casa Besports — ouverture d'une page de paiement sécurisée Stripe (abonnement, abonnement offert, commande boutique, livre numérique, BE+ Cloud).
// Déploiement : voir docs/PAIEMENTS.md (Supabase › Edge Functions › nom « paiement »).
// Secrets à créer dans Supabase › Edge Functions › Secrets :
//   STRIPE_SECRET_KEY   clé secrète Stripe (dashboard.stripe.com › Développeurs › Clés API), sk_test_… pour les essais, sk_live_… en vrai
//   SITE_URL            (facultatif) adresse du site, par défaut https://casabesports.pages.dev
//
// Les prix ne sont JAMAIS pris dans le navigateur : la fonction relit les formules et les produits
// (version modifiée dans l'espace administrateur si elle existe, sinon les fichiers contenus/*.js du site).
import Stripe from 'npm:stripe@17.7.0';
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const SITE = (Deno.env.get('SITE_URL') || 'https://casabesports.pages.dev').replace(/\/$/, '');
const cents = (eur: number) => Math.round(Number(eur) * 100);
const validEmail = (e: unknown) => typeof e === 'string' && /^[^@\s,()"']+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(e.trim());
const txt = (v: unknown, n: number) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);

// Adresse de retour après paiement : uniquement le site lui-même
function retour(req: Request) {
  const o = (req.headers.get('Origin') || '').replace(/\/$/, '');
  const ok = o === SITE || /^https:\/\/([a-z0-9-]+\.)?casabesports\.pages\.dev$/.test(o) || /^https:\/\/(www\.)?casabesports\.fr$/.test(o) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o);
  return ok ? o : SITE;
}

// Lit une liste de contenus : version de l'espace administrateur (table site_contenu), sinon le fichier du site
async function contenu(sb: ReturnType<typeof createClient>, cle: string, fichier: string): Promise<any[]> {
  let base: any[] = [];
  try {
    const src = await (await fetch(SITE + '/contenus/' + fichier, { headers: { 'Cache-Control': 'no-cache' } })).text();
    const w: Record<string, unknown> = {};
    new Function('window', src)(w); // fichier du site lui-même (contenus/…)
    if (Array.isArray(w[cle])) base = w[cle] as any[];
  } catch (_) { /* fichier injoignable : on garde la version en ligne seule */ }
  const { data } = await sb.from('site_contenu').select('valeur').eq('cle', cle).maybeSingle();
  const v = data?.valeur as any;
  if (Array.isArray(v)) return v;
  if (v && Array.isArray(v.__liste)) {
    const vus = new Set(v.__liste.map((x: any) => x?.id));
    const anciens = new Set(v.__base || []);
    return base.filter((x) => x?.id && !anciens.has(x.id) && !vus.has(x.id)).concat(v.__liste);
  }
  return base;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Méthode non autorisée' }, 405);
  const key = Deno.env.get('STRIPE_SECRET_KEY');
  if (!key) return json({ error: 'Le paiement en ligne n’est pas encore activé.', code: 'non_configure' }, 501);
  const stripe = new Stripe(key, { httpClient: Stripe.createFetchHttpClient() });
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

  // Personne connectée (facultatif) : relie le paiement à son compte
  let user: { id: string; email: string } | null = null;
  const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (jwt) {
    const { data } = await sb.auth.getUser(jwt);
    if (data?.user?.email && data.user.email_confirmed_at) user = { id: data.user.id, email: data.user.email.toLowerCase() };
  }

  const b = await req.json().catch(() => ({} as any));
  const site = retour(req);

  // Client Stripe déjà connu pour cette adresse (évite les doublons dans Stripe)
  async function clientConnu(email: string) {
    const { data } = await sb.from('abonnements').select('stripe_customer').or(`email.eq.${email}${user ? ',user_id.eq.' + user.id : ''}`).not('stripe_customer', 'is', null).eq('cadeau', false).order('id', { ascending: false }).limit(1);
    return data?.[0]?.stripe_customer as string | undefined;
  }

  try {
    // ---------- BE+ Cloud : capacité de stockage (abonnement mensuel / annuel, ou achat unique valable 1 an) ----------
    // Offres : contenus/cloud.js (CASA_CLOUD_OFFRES). L'accès est ouvert par « stripe-webhook » (table cloud_acces, supabase/cloud.sql).
    if (b.type === 'cloud') {
      if (!user) return json({ error: 'Connectez-vous pour ouvrir votre espace BE+ Cloud.' }, 401);
      const offres = await contenu(sb, 'CASA_CLOUD_OFFRES', 'cloud.js');
      const o = offres.find((x) => x && x.id === b.offre && String(x.id).startsWith('cloud-'));
      const periode = b.periode === 'an' ? 'an' : b.periode === 'achat' ? 'achat' : 'mois';
      const prix = o ? Number(o[periode]) : 0;
      const go = o ? Number(o.go) : 0;
      if (!o || o.masque || o.surDevis || !(prix > 0) || !(go > 0)) return json({ error: 'Offre BE+ Cloud indisponible.' }, 400);
      const nom = txt(o.name, 120) + (periode === 'achat' ? ' · 1 an (achat unique)' : periode === 'an' ? ' · annuel' : ' · mensuel');
      const retourOk = site + '/?paiement=reussi&type=cloud&formule=' + encodeURIComponent(o.id) + '#/cloud';
      const retourKo = site + '/?paiement=annule&type=cloud#/cloud';
      if (periode === 'achat') {
        const md = { type: 'cloud-achat', offre: o.id, go: String(go), user_id: user.id, email: user.email };
        const session = await stripe.checkout.sessions.create({
          mode: 'payment', locale: 'fr',
          line_items: [{ quantity: 1, price_data: { currency: 'eur', unit_amount: cents(prix), product_data: { name: nom, description: go + ' Go pendant 1 an, sans renouvellement' } } }],
          customer_email: user.email, payment_intent_data: { metadata: md }, metadata: md, allow_promotion_codes: true,
          success_url: retourOk, cancel_url: retourKo,
        });
        return json({ url: session.url });
      }
      const { data: deja } = await sb.from('abonnements').select('id').eq('formule', o.id).in('statut', ['active', 'trialing', 'past_due']).eq('user_id', user.id).limit(1);
      if (deja?.length) return json({ error: 'Vous avez déjà cette offre BE+ Cloud : retrouvez-la dans Mon espace.', code: 'deja_abonne' }, 409);
      const md = { type: 'abonnement', formule: o.id, periode, cadeau: '0', email: user.email, nom: txt(b.nom, 100) || '', adresse: '', user_id: user.id, payeur_user_id: user.id, cloud_go: String(go) };
      const customer = await clientConnu(user.email);
      const session = await stripe.checkout.sessions.create({
        mode: 'subscription', locale: 'fr',
        line_items: [{ quantity: 1, price_data: { currency: 'eur', unit_amount: cents(prix), product_data: { name: nom }, recurring: { interval: periode === 'an' ? 'year' : 'month' } } }],
        ...(customer ? { customer } : { customer_email: user.email }),
        subscription_data: { metadata: md }, metadata: md, allow_promotion_codes: true,
        success_url: retourOk, cancel_url: retourKo,
      });
      return json({ url: session.url });
    }

    // ---------- Abonnement (pour soi : prélèvement mensuel ou annuel ; offert : paiement unique) ----------
    if (b.type === 'abonnement') {
      // formules grand public + offres professionnelles (contenus/offres-pro.js)
      const plans = (await contenu(sb, 'CASA_ABONNEMENTS', 'abonnements.js')).concat(await contenu(sb, 'CASA_OFFRES_PRO', 'offres-pro.js'));
      const plan = plans.find((p) => p && p.id === b.formule);
      const periode = b.periode === 'an' ? 'an' : 'mois';
      const prix = plan ? Number(plan[periode]) : 0;
      if (!plan || !(prix > 0) || plan.masque) return json({ error: 'Formule inconnue.' }, 400);
      // BE+ Jeunes : la personne certifie avoir moins de 26 ans (ou être étudiante, apprentie)
      if (plan.jeunes && b.jeunes !== true) return json({ error: 'BE+ Jeunes : cochez la case qui certifie l’âge ou le statut.' }, 400);
      const cadeau = !!b.cadeau && !plan.arPro && !plan.clubPro;
      const email = cadeau ? txt(b.email, 200).toLowerCase() : (user?.email || txt(b.email, 200).toLowerCase());
      if (!validEmail(email)) return json({ error: 'Adresse e-mail invalide.' }, 400);
      if (plan.paper && !txt(b.adresse, 300)) return json({ error: 'Adresse postale requise pour le magazine papier.' }, 400);
      if (!cadeau) {
        // (une offre donnée par l'administrateur et arrivée à sa date de fin ne compte plus : supabase/postes-notifications.sql)
        const { data: deja0 } = await sb.from('abonnements').select('*').eq('formule', plan.id).in('statut', ['active', 'trialing', 'past_due']).or(`email.eq.${email}${user ? ',user_id.eq.' + user.id : ''}`).limit(20);
        const deja = (deja0 || []).filter((s: any) => !(s.offert_admin && s.fin && new Date(s.fin) <= new Date()));
        if (deja.length) return json({ error: 'Vous êtes déjà abonné à cette formule : retrouvez-la dans Mon espace.', code: 'deja_abonne' }, 409);
      }
      const md: Record<string, string> = {
        type: 'abonnement', formule: plan.id, periode, cadeau: cadeau ? '1' : '0', email, nom: txt(b.nom, 100),
        adresse: txt(b.adresse, 450), user_id: cadeau ? '' : (user?.id || ''), payeur_user_id: user?.id || '',
        ...(plan.jeunes ? { jeunes: 'certifie' } : {}),
      };
      const nom = (cadeau ? 'Abonnement offert · ' : '') + txt(plan.name, 120).replace(/Casa B\+/g, 'BE+') + (periode === 'an' ? (cadeau ? ' · 1 an' : ' · annuel') : (cadeau ? ' · 1 mois' : ' · mensuel'));
      const customer = cadeau ? undefined : await clientConnu(email);
      const session = await stripe.checkout.sessions.create({
        mode: cadeau ? 'payment' : 'subscription',
        locale: 'fr',
        line_items: [{
          quantity: 1,
          price_data: { currency: 'eur', unit_amount: cents(prix), product_data: { name: nom, ...(cadeau ? { description: 'Pour ' + email } : {}) }, ...(cadeau ? {} : { recurring: { interval: periode === 'an' ? 'year' : 'month' } }) },
        }],
        ...(customer ? { customer } : (cadeau ? (user ? { customer_email: user.email } : {}) : { customer_email: email })),
        ...(cadeau ? { customer_creation: 'always', payment_intent_data: { metadata: md } } : { subscription_data: { metadata: md } }),
        metadata: md,
        allow_promotion_codes: true,
        billing_address_collection: 'auto',
        success_url: site + '/?paiement=reussi&type=abonnement&formule=' + encodeURIComponent(plan.id) + (cadeau ? '&cadeau=1' : '') + '#/account',
        cancel_url: site + '/?paiement=annule&type=abonnement#/offers',
      });
      return json({ url: session.url });
    }

    // ---------- Commande de la boutique ----------
    if (b.type === 'commande') {
      const produits = await contenu(sb, 'CASA_PRODUITS', 'boutique.js');
      const lignes = Array.isArray(b.lignes) ? b.lignes.slice(0, 30) : [];
      if (!lignes.length) return json({ error: 'Votre panier est vide.' }, 400);
      const email = user?.email || txt(b.email, 200).toLowerCase();
      if (!validEmail(email)) return json({ error: 'Adresse e-mail invalide.' }, 400);
      // Remise abonnés BE+ (−10 %) : vérifiée côté serveur
      let remise = false;
      if (user) {
        const { data: subs } = await sb.from('abonnements').select('*').or(`email.eq.${user.email},user_id.eq.${user.id}`);
        const plans = await contenu(sb, 'CASA_ABONNEMENTS', 'abonnements.js');
        remise = (subs || []).some((s: any) => plans.find((p) => p.id === s.formule)?.casab && (s.cadeau && !s.offert_admin ? s.fin && new Date(s.fin) > new Date() : ['active', 'trialing', 'past_due'].includes(s.statut) && !(s.offert_admin && s.fin && new Date(s.fin) <= new Date())));
      }
      const items: any[] = [];
      let net = 0;
      for (const l of lignes) {
        const p = produits.find((x) => x && x.id === l.id && (!x.status || x.status === 'publie')); // une Création Casa retirée ne se vend plus
        if (p?.disponibilite === 'rupture') return json({ error: 'Rupture de stock : ' + p.name }, 409);
        if (!p) return json({ error: 'Un article du panier n’est plus disponible. Retirez-le puis réessayez.' }, 400);
        const qty = Math.max(1, Math.min(20, Math.floor(Number(l.qty) || 1)));
        const sizes = Array.isArray(p.sizes) ? p.sizes : null;
        if (sizes && l.size != null && !sizes.includes(l.size)) return json({ error: 'Taille indisponible pour ' + p.name + '.' }, 400);
        let unit = Array.isArray(p.priceBySize) && sizes ? Number(p.priceBySize[Math.max(0, sizes.indexOf(l.size))]) : Number(p.price);
        const perso = p.perso && txt(l.perso, 40) ? txt(l.perso, 40) : '';
        if (perso) unit += 8; // flocage personnalisé
        if (!(unit > 0)) return json({ error: 'Prix manquant pour ' + p.name + '.' }, 400);
        const u = remise ? Math.round(cents(unit) * 0.9) : cents(unit);
        net += u * qty;
        // Atelier patchwork : la composition du maillot (carreaux, fanions) part en clair avec la commande
        const compo = p.patchwork && txt(l.config, 300) ? txt(l.config, 300) : '';
        const variante = [compo || txt(l.variant, 60) || null, perso ? 'Flocage ' + perso : null, remise ? 'remise abonné −10 %' : null].filter(Boolean).join(' · ');
        items.push({ quantity: qty, price_data: { currency: 'eur', unit_amount: u, product_data: { name: txt(p.name, 120), ...(variante ? { description: variante } : {}), metadata: { produit: String(p.id), taille: txt(l.size, 20) } } } });
      }
      if (b.emballage) items.push({ quantity: 1, price_data: { currency: 'eur', unit_amount: 300, product_data: { name: 'Emballage cadeau' } } });
      const livraison = ['home', 'cherwood', 'stade'].includes(b.livraison) ? b.livraison : 'home';
      const port = livraison === 'home' && net < 6000 ? 490 : 0;
      const nomLivraison = { home: 'Livraison à domicile', cherwood: 'Retrait boutique Cherwood, Cherbourg', stade: 'Retrait au stand Casa Besports (stade)' }[livraison as 'home'];
      const numero = 'CB-' + new Date().toISOString().slice(2, 10).replace(/-/g, '') + '-' + crypto.randomUUID().slice(0, 4).toUpperCase();
      const md = { type: 'commande', numero, user_id: user?.id || '', livraison, emballage: b.emballage ? '1' : '0', nom: txt(b.nom, 100), remise: remise ? '1' : '0' };
      const session = await stripe.checkout.sessions.create({
        mode: 'payment',
        locale: 'fr',
        line_items: items,
        customer_email: email,
        customer_creation: 'always',
        phone_number_collection: { enabled: true },
        ...(livraison === 'home' ? { shipping_address_collection: { allowed_countries: ['FR'] } } : {}),
        shipping_options: [{ shipping_rate_data: { type: 'fixed_amount', display_name: nomLivraison, fixed_amount: { amount: port, currency: 'eur' }, ...(livraison === 'home' ? { delivery_estimate: { minimum: { unit: 'business_day', value: 2 }, maximum: { unit: 'business_day', value: 4 } } } : {}) } }],
        metadata: md,
        payment_intent_data: { metadata: md, description: 'Commande ' + numero },
        allow_promotion_codes: true,
        success_url: site + '/?paiement=reussi&type=commande&numero=' + encodeURIComponent(numero) + '#/order',
        cancel_url: site + '/?paiement=annule&type=commande#/shop',
      });
      return json({ url: session.url, numero });
    }

    // ---------- Livre numérique de la Bibliothèque (contenus/bibliotheque.js, docs/BIBLIOTHEQUE.md) ----------
    // Réservé aux personnes connectées : l'achat est rangé dans leur compte (table livres_achetes, par stripe-webhook)
    if (b.type === 'livre') {
      if (!user) return json({ error: 'Connectez-vous avec un compte qui a une adresse e-mail confirmée pour acheter ce livre : il sera rangé dans « Mes livres ».', code: 'connexion' }, 401);
      const livres = await contenu(sb, 'CASA_BIBLIOTHEQUE', 'bibliotheque.js');
      const l = livres.find((x) => x && String(x.id) === String(b.id));
      const prix = l ? Number(String(l.prix ?? '').replace(',', '.')) : 0;
      if (!l || l.acces !== 'payant' || !(prix > 0) || !l.fichierPrive || l.droitsVerifies !== true || l.actif === false) return json({ error: 'Ce livre n’est pas en vente pour le moment.' }, 400);
      const { data: deja } = await sb.from('livres_achetes').select('id').eq('user_id', user.id).eq('livre_id', String(l.id)).limit(1);
      if (deja?.length) return json({ error: 'Ce livre est déjà dans « Mes livres ».', code: 'deja' }, 409);
      const md = { type: 'livre', livre: txt(l.id, 100), user_id: user.id, email: user.email };
      const session = await stripe.checkout.sessions.create({
        mode: 'payment',
        locale: 'fr',
        line_items: [{ quantity: 1, price_data: { currency: 'eur', unit_amount: cents(prix), product_data: { name: txt('Livre numérique : ' + l.titre, 120), ...(l.auteur ? { description: txt(l.auteur, 200) } : {}), metadata: { livre: txt(l.id, 100) } } } }],
        customer_email: user.email,
        metadata: md,
        payment_intent_data: { metadata: md, description: txt('Livre numérique ' + l.titre, 200) },
        allow_promotion_codes: true,
        success_url: site + '/?paiement=reussi&type=livre&livre=' + encodeURIComponent(String(l.id)) + '#/bibliotheque',
        cancel_url: site + '/?paiement=annule&type=livre#/bibliotheque',
      });
      return json({ url: session.url });
    }

    return json({ error: 'Demande inconnue.' }, 400);
  } catch (e) {
    console.error(e);
    return json({ error: 'Stripe a refusé la demande : ' + String((e as Error).message || e).slice(0, 300) }, 502);
  }
});
