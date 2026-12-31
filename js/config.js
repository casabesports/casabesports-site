/*
 * Casa Besports — réglages du site.
 *
 * COMPTES ABONNÉS (e-mail et téléphone mobile) : service Supabase (supabase.com, gratuit jusqu'à 50 000 membres).
 * Collez ici les 2 valeurs de votre projet Supabase : Project Settings › API (ou « Connect »)
 *   - url     : « Project URL », du type https://abcdefgh.supabase.co
 *   - anonKey : la clé « anon public » (ou « publishable »). Elle est faite pour être publique : aucun risque à la mettre ici.
 *   ⚠️ Ne collez JAMAIS la clé « service_role » / « secret ».
 * Tant que ces deux valeurs sont vides, la connexion reste en mode démonstration (rien n'est enregistré en ligne).
 */
window.CASA_SUPABASE = {
  url: 'https://kexofvitykxrjknnlyvf.supabase.co',
  anonKey: 'sb_publishable_RVo6Y6M7a0TfdYUwJuEpew_1a_N7oH4'
};

/*
 * CASA IA — MODE CONNECTÉ (facultatif, payant à l'usage).
 * Sans rien faire, Casa IA répond avec les contenus du site et Wikipédia (gratuit).
 * Le mode connecté ajoute un vrai modèle de langage (Claude) qui cherche sur le web les résultats et l'actualité
 * du sport du monde entier, en citant ses sources. Réservé aux membres connectés, pour maîtriser le coût.
 * Pour l'activer : suivez docs/CASA-IA.md (fonction serveur « casa-ia » + clé ANTHROPIC_API_KEY), puis mettez true.
 */
window.CASA_IA_CONNECTEE = false;


/*
 * BE+ MATCH EXPRESS (Rédaction › Articles, réservé à l'administrateur avec double authentification).
 * Prépare des brouillons privés de brèves de match à partir de deux sources concordantes ; ne publie ni n'envoie rien.
 * 'live' = actif ; supprimer la ligne pour masquer le panneau. Guide : docs/MATCH-EXPRESS-PRODUCTION.md
 */
window.CASA_MATCH_EXPRESS_MODE = 'live';


/*
 * PHOTOS ET VIDÉOS DU STOCKAGE SUPABASE LUES VIA LE SITE (/media/…, copie Cloudflare : functions/media/[[path]].js).
 * Le forfait gratuit Supabase ne compte que 5 Go de trafic de fichiers par mois ; au-delà, tout le service est coupé
 * (erreur « exceed_cached_egress_quota »). Via /media/, Cloudflare sert les fichiers et Supabase n'est presque plus sollicité.
 * Utilisé pour les vidéos en arrière-plan ; les images passent aussi par là grâce au service worker (sw.js).
 * Seulement sur le site en ligne (casabesports.fr, *.pages.dev) : en local, l'adresse Supabase reste inchangée.
 */
window.CasaMedia = function (u) {
  var base = 'https://kexofvitykxrjknnlyvf.supabase.co/storage/v1/object/public/';
  if (typeof u !== 'string' || u.indexOf(base) !== 0) return u;
  if (!/(^|\.)casabesports\.fr$|\.pages\.dev$/.test(location.hostname)) return u;
  var reste = u.slice(base.length).split(/[?#]/)[0];
  return /^(site|ton-match)\/./.test(reste) ? '/media/' + reste : u;
};
