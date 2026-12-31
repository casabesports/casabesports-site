
/*!
 * Casa Besports — logique de l’application (état, données, navigation, boutique,
 * Terrain, Gazette, espace rédaction, assistant Casa IA).
 * La classe Component est montée par js/dc-runtime.js ; renderVals() fournit les valeurs du gabarit.
 */
// Image affichée quand une page, un article, une vidéo ou un produit n'a pas de photo (choix de l'administrateur, 2026-12-21)
const IMG_DEFAUT = 'assets/image-par-defaut.jpg';
// ancienne image de secours (tableau « Le match du port ») : traitée comme « pas de photo »
const sansPhoto = (src) => !src || src === 'assets/hero.jpg';
const BLOB_FILES = {"0855c8136dcdda770cb476333ba7ad46": "hero.jpg", "5cd343902a0b6d6a654108dee90d6fc3": "img_51314cdd.jpg", "66c390103494d9a28a5f34e10524881c": "img_fe51d409.jpg", "2b8b1c873d91f86dbbe51fe32be05f69": "img_2fb41bb1.jpg", "d75f806f46d28a0e206a30c27b8e58ad": "img_4994dc60.jpg", "904540d957c239c0ab657cce252abfb1": "img_11c2b62b.jpg", "38c25d93ed37833c9d08d0a1d75de3f1": "img_d9e43f35.jpg", "8d45daef1b083349dec7666774fc55ff": "img_b0f4c33c.jpg", "c6e9c6ecc949a47ccf67d70d758f0fe5": "img_4606c0a1.jpg", "2010d82cc508d4cb5ef99cb551c26649": "img_a1612881.jpg", "e6132a6993a0d040085ac66b6f46cf6e": "a_photographe.jpg", "183faa9bf4b22beda6d2cb41e6b91225": "a_benevoles.jpg", "33cc6fbd406b8554971d61a0887d4a76": "a_buteurs.jpg", "824fb1ca8687d16522c2ba8f05d66086": "a_fceh.jpg", "4f81a4491eb301c8894c5d5d2ab04ff6": "a_bluesquad.jpg", "f2d41cc7df08eba8f5272bd4fddfac50": "a_feminines.jpg", "020b8966d676cf17abcd5d5bc3a0367d": "v_digosville.jpg", "5841e4625d308992d931ba37f1195ce3": "v_arbitre.jpg", "c83c4c88d71f1d3daf3a3aab27ebcfcf": "p_rouleau.jpg", "100430acc5d688e72f589b6ca475b01d": "p_letan.jpg", "eea5f2cb98593d0a8baa19b10e57a843": "p_piedagnel.jpg", "fe4b5960100016bbbb4080d69cfbb67d": "p_mariette.jpg", "b94216cd40407eb3e572ce66447bac81": "p_cgosselin.jpg", "a2337077993c11e33ea45478e8c0355d": "p_edubois.jpg", "47cc1f566d64d7869adcd6c21cdf47bf": "lieu_gare.svg", "f46b43bf0cb05c3fde4cba8ae7d9c8d5": "lieu_gatteville.svg", "68220997b900b01cc4ef65a2529b0ff1": "lieu_jobourg.svg", "56c5699f8f042372def6ef4a6c5ca373": "lieu_mont.svg", "37f0accd200070c08850e6289a7929b2": "lieu_rade.svg", "66637b2212fc497ace187dc8cf592255": "lieu_sme.svg", "0de7edf37ab180831b6bc0716d103174": "vt_bob.svg", "fd1211c3ff3542889b121013ad1870ef": "vt_casquette.svg", "f42d1f454d139e25a1ac0ee024729688": "vt_crew_vestiaire.svg", "d9a1db651fe41d5fd589c366bef1324f": "vt_hoodie_csc.svg", "deb3fbf78d39b9e4c4113f074d7c9aca": "vt_hoodie_signature.svg", "5b6c3a1ff464e0f2d225ba053daaad40": "vt_jogger.svg", "9b36fe1ef00b3ec975a9172298a6454c": "vt_maillot_retro.svg", "c9a63220440c307d4cb0d4ede91458db": "vt_pull_marin.svg", "5b1edd96ba3ffdebc3e7aa064e7b33aa": "vt_short_isles.svg", "97e778b2f0df4c4eb062d01e0da991b4": "vt_tee_identitaire.svg", "32a264a8dac6d54d7c4f1f0be13729ef": "vt_tee_phare.svg", "826b023bd7ad50930b096cfa62539fbe": "vt_tee_rade.svg", "e4e307f2a97987e98f438ae8fb818be7": "vt_tote.svg", "e2b6c5370ceaeee61a7cce40f0298965": "vt_track_jacket.svg", "abec48f4e69f287e10674c11a8468bec": "livre_impact.svg", "91855c40cd47f028874202e72a33d389": "gz_cover.jpg", "bae1d2ac6cb6529aa1e99e023df405ff": "gz_scarf.jpg", "25fc361529644e7b5978722ef83683b6": "gz_benevole.jpg", "981e82bbbb0f7a9367c97e4c848c2fc6": "ph_hoodie_roule.jpg", "b248d9f3a2edcd1758c3805be91a57a2": "ph_crew_presquile.jpg", "3da9816218acfc421e4732cb9d2f5b52": "ph_hoodie_signature.jpg", "c00d8ac59262a5549ee606cc8fb2de8c": "ph_crew_vestiaire.jpg", "b75f47de93c1cb54bec627f5067d8110": "ph_hoodie_csc.jpg", "2c48f7132b968b70be1c7d701dc4a9d6": "ph_tee_identitaire.jpg", "7ee74118a425ec7af743cd47cb36fdc4": "ph_pull_marin.jpg", "a81051d440f01667a54fa15c341bc54f": "ph_tote.jpg", "f06f2d89c41fd9b8126e1c5385bb9dcc": "ph_tee_phare.jpg", "ca6ba71144c430d01edfdbf1e2a9af0c": "ph_tee_rade.jpg", "a48eb676f77a86afa6b51ee515273bef": "ph_maillot_retro.jpg", "131e295ddb6c101579cef305062b367b": "ph_track_jacket.jpg", "16e026e698fae2bef37b1f79d0419272": "ph_jogger.jpg", "5cf5a581ded4f4eb23159f4cd0e9c5c6": "ph_short_isles.jpg", "ca573d60402844d34a66033b90eefbf5": "ph_bob.jpg", "92b8ad3992858d32669bcfea753c86ca": "ph_casquette.jpg", "c28fddabc16efa8e58e4c93afee5990d": "dt_hoodie_roule.jpg", "1a81347b7337a4d848621af0fb067688": "dt_crew_presquile.jpg", "a7f3ab74b38b934ee0063eba2975cdd6": "dt_hoodie_signature.jpg", "c385b1324c6ffa4e23d8af37ea839381": "gz_foule.jpg", "56cc472c6c2fbb4d9666f881a2e56edf": "gz_duel.jpg", "9807b5c5369f06c7aaf95b75312f046d": "ph_kit_runes.jpg", "0db18dd911c14da925f4e895f71e4e1c": "ph_kit_runes_dos.jpg", "e615fde32424915e839a12659097f676": "dt_kit_runes.jpg", "f1953e481ef07e95680164a46c2d9f41": "ph_kit_runes_ml.jpg", "7622c7f11f14ef0c49d572d2decbbae5": "ph_short_runes.jpg", "4406cb951b6112ead68dac1d86a30e53": "ph_kit_ancre.jpg", "65c33e4e715ef5dd1201de7343556d4b": "ph_short_ancre.jpg", "89cc02d697fec04f522599802bf187d8": "ph_kit_ciel.jpg", "b04e3dcc6da7234630c60ea939f854eb": "ph_kit_nuit.jpg", "aea7ea50082d523bc83f3f6017ba816f": "ph_kit_diagonale.jpg", "6f95460a58f5dc0c53a254df010b7963": "ph_tee_viking.jpg", "aa0d7bea1efc166a337ab714b04b33e1": "ph_cap_viking.jpg", "c4379d1401d63672573652d5be3b7e4e": "ph_patch_cb.jpg", "a1ac42a493284740e4e43b170065bafb": "ia_viking.jpg", "3ffb17091f7c840777e15fe18bb3fbac": "ia_logo.jpg", "1dd9d448ba429149f6f1cde6ac32d694": "logo-casabesports.svg"};

// ---------- numéro de membre : permanent, unique, avec lettre de contrôle ----------
const CB_B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
function cbMemberNo(uid) {
  const hex = String(uid || '').replace(/[^0-9a-f]/gi, '').slice(0, 10).padEnd(10, '0');
  let n = parseInt(hex, 16), body = '';
  for (let i = 0; i < 8; i++) { body = CB_B32[n % 32] + body; n = Math.floor(n / 32); }
  let sum = 0; for (let i = 0; i < 8; i++) sum += (i + 1) * CB_B32.indexOf(body[i]);
  return 'CB-' + body.slice(0, 4) + '-' + body.slice(4) + '-' + CB_B32[sum % 32];
}
function cbMemberCheck(raw) {
  const m = String(raw || '').toUpperCase().replace(/[\s.]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1').match(/^CB-?([0-9A-Z]{4})-?([0-9A-Z]{4})-?([0-9A-Z])$/);
  if (!m) return '';
  const body = m[1] + m[2]; let sum = 0;
  for (let i = 0; i < 8; i++) { const v = CB_B32.indexOf(body[i]); if (v < 0) return ''; sum += (i + 1) * v; }
  return CB_B32[sum % 32] === m[3] ? 'CB-' + m[1] + '-' + m[2] + '-' + m[3] : '';
}
function cbQr(text) {
  if (!window.qrcode || !text) return null;
  try {
    const q = window.qrcode(0, 'M'); q.addData(text); q.make();
    const n = q.getModuleCount(); let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += 'M' + c + ' ' + r + 'h1v1h-1z';
    return { d, vb: '-2 -2 ' + (n + 4) + ' ' + (n + 4) };
  } catch (e) { return null; }
}
// Date saisie à la main : 2026-11-30, 30-11-2026, 30/11/2026 ou 30.11.2026 → 2026-11-30 (vide si illisible)
// (résultat gardé en mémoire : appelée des milliers de fois à chaque affichage, c'est l'un des points qui ralentissaient l'ouverture)
const CB_ISO_MEMO = new Map();
function cbIso(v) {
  const k = v == null ? '' : String(v); let r = CB_ISO_MEMO.get(k);
  if (r === undefined) { r = cbIso0(k); if (CB_ISO_MEMO.size > 20000) CB_ISO_MEMO.clear(); CB_ISO_MEMO.set(k, r); }
  return r;
}
function cbIso0(v) {
  const t = String(v == null ? '' : v).trim(); let m;
  if ((m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(t))) return m[1] + '-' + m[2].padStart(2, '0') + '-' + m[3].padStart(2, '0');
  if ((m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/.exec(t))) return m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0');
  return '';
}
function cbSiteUrl() { return String(window.CASA_SITE_URL || (/^https?:/.test(location.protocol) ? location.origin + location.pathname : 'https://casabesports.fr/')).replace(/index\.html$/, ''); }

// ---------- Actualisation de la page : on revient exactement où l'on était ----------
// Fenêtres ouvertes par-dessus une page (pas d'adresse à elles) : méthode qui les ouvre et identifiant de leur cadre dans la page.
// Si l'une est encore ouverte au moment d'actualiser, elle est rouverte telle quelle après le rechargement.
const CB_FENETRES = { ar: ['openAR', 'cbar'], trajectoire: ['openTrajectoire', 'tj'], cloud: ['openCloud', 'bcl'], lineup: ['openLineup', 'cbl'], analyse: ['openAnalyse', 'cbav'], causeries: ['openCauseries', 'cz'], studio: ['openStudio', 'cbs'] };
// Ouverture de l'appli installée (icône de l'écran d'accueil) peu après l'avoir quittée : on reprend la dernière page (le téléphone a pu fermer l'appli en arrière-plan)
const CB_REPRISE_MIN = 15;
// ---------- adresses partageables : #/page ou #/page/identifiant ----------
const CB_ROUTE_ID = { vestiaire: 'vsClub', article: 'articleId', video: 'videoId', discipline: 'discId', club: 'clubId', player: 'playerId', product: 'productId' };
// Familles de disciplines : range les sports par catégorie (Personnaliser mon accueil, filtre de la page Clubs).
// Un sport absent de cette liste va dans « Autres ».
const CB_FAMILLES = [
  ['collectifs', 'Sports collectifs', ['Football', 'Basketball', 'Handball', 'Rugby', 'Volley-ball', 'Water-polo', 'Hockey', 'Roller hockey']],
  ['raquettes', 'Raquettes', ['Tennis', 'Ping-pong', 'Badminton', 'Padel']],
  ['eau', 'Eau et glisse', ['Natation', 'Kitesurf', 'Wing foil', 'Voile', 'Surf', 'Aviron', 'Kayak']],
  ['nature', 'Nature et plein air', ['Trail', 'Athlétisme', 'Cyclisme', 'Équitation', 'Golf', 'Roller']],
  ['combat', 'Combat', ['Judo', 'Boxe', 'Karaté', 'Lutte']],
  ['loisirs', 'Précision et mécanique', ['Pétanque', 'Karting', 'Tir à l’arc']],
  ['multi', 'Multisport', ['Multisport']]
];
function cbFamille(sp) { const f = CB_FAMILLES.find((x) => x[2].indexOf(sp) >= 0); return f ? f[0] : 'autres'; }
function cbFamilles(list) {
  const out = CB_FAMILLES.map(([id, label, sp]) => ({ id, label, sports: sp.filter((x) => list.indexOf(x) >= 0) }));
  out.push({ id: 'autres', label: 'Autres', sports: list.filter((x) => cbFamille(x) === 'autres') });
  return out.filter((f) => f.sports.length);
}
// Noms de clubs mal lus (import de feuilles de match par reconnaissance de texte) : écartés des listes de choix.
function cbClubDouteux(n) {
  const t = String(n || '').trim();
  if (t.length < 3) return true;
  if (/[©@=;|{}\[\]<>]|^[^A-Za-zÀ-ÿ]|\b(poule|journ[ée]e|r[ée]gional \d)\b/i.test(t)) return true;
  if (t.length >= 5 && /^[A-Z0-9]+$/.test(t) && /\d/.test(t)) return true;
  return t.split(/\s+/).length > 7;
}
// Nom d'équipe lisible : « AS ISIGNY LE BUAT 1 » ou « as isigny le buat 1 » → « AS Isigny le Buat 1 » (sigles gardés en capitales)
const CB_SIGLES = /^(AS|US|CS|JS|FC|SC|HB|HBC|BC|RC|CL|AL|ES|SM|ASPTT|ENT|USM|AJ|AC|OC|UL|ASC|CA|SU|AAJ|CHB|UST|VB|EC|SA|OM|PL|AG|ASL|USO|ESM|UC|SCO|CMS|SMV|GCO|CC)$/;
const CB_NOM_MEMO = new Map();
// Orthographe de la rubrique Clubs pour les équipes reconnues (js/clubs-correspondance.js, table remplie dans more()) :
// « FC Flers » → « Flers FC », « FC ST LO MANCHE 2 » → « FC Saint-Lô Manche 2 ». sp : discipline de l'équipe (conseillé).
let CB_NOMS_CLUBS = {};
function cbNomEquipe(n, sp) {
  const k = String(n || ''); const ck = (sp || '') + '|' + k; let r = CB_NOM_MEMO.get(ck);
  if (r === undefined) {
    const c = (sp && CB_NOMS_CLUBS[sp + '|' + k]) || CB_NOMS_CLUBS['|' + k];
    r = c || cbNomEquipe0(k); if (CB_NOM_MEMO.size > 20000) CB_NOM_MEMO.clear(); CB_NOM_MEMO.set(ck, r);
  }
  return r;
}
function cbNomEquipe0(n) {
  const s = String(n || '').trim();
  if (!s || (s !== s.toUpperCase() && s !== s.toLowerCase())) return s; // casse mixte : gardée telle que saisie
  let debut = true; // début de nom (après un sigle, « La Haye » garde sa majuscule)
  return s.toLowerCase().replace(/[a-zà-ÿ0-9]+/g, (w) => {
    const up = w.toUpperCase(), d = debut; debut = false;
    if (up === 'ENT') return 'Ent.';
    if (/\d/.test(w) || CB_SIGLES.test(up)) { debut = true; return up; }
    if (!d && /^(le|la|les|de|du|des|en|et|sur|sous|aux|au)$/.test(w)) return w;
    if (w.length === 1) return up;
    return w.charAt(0).toUpperCase() + w.slice(1);
  });
}
// Formats vidéo BE+ (page Vidéos, classement par catégories ; champ « format » d'une vidéo dans l'admin).
// mots : si aucun format n'est choisi dans l'admin, la vidéo est rangée d'après son titre ou sa rubrique.
const CB_VIDEO_FORMATS = [
  { id: 'Inside vestiaire', court: 'Inside', mots: /vestiaire|causerie|inside|coulisse/i },
  { id: 'Interviews', court: 'Interviews', mots: /interview|entretien|parole|raconte|«/i },
  { id: 'Masterclass', court: 'Masterclass', mots: /masterclass|expliqu|leçon|conseil|technique/i },
  { id: 'Banc tactique', court: 'Banc tactique', mots: /tactique|bloc bas|pressing|schéma/i },
  { id: 'Résumés', court: 'Résumés', mots: /résumé|resume|highlight|buts? du|temps forts/i },
  { id: 'Portraits', court: 'Portraits', mots: /portrait|parcours|destin/i },
  { id: 'Reportages', court: 'Reportages', mots: /reportage|immersion|documentaire/i },
  { id: 'La petite histoire locale', court: 'Petite histoire', mots: /histoire|archive|mémoire|il y a \d+ ans/i },
  { id: 'CASAFLIX', court: 'CASAFLIX', mots: /casaflix|série|episode|épisode/i }
];
try { window.CB_VIDEO_FORMATS = CB_VIDEO_FORMATS; } catch (e) {}
function cbVideoFormat(v) {
  const f = String((v && v.format) || '').trim();
  if (f) { const m = CB_VIDEO_FORMATS.find((x) => x.id.toLowerCase() === f.toLowerCase() || x.court.toLowerCase() === f.toLowerCase()); return m ? m.id : f; }
  const txt = [v && v.tag, v && v.title, v && v.dek].join(' ');
  const g = CB_VIDEO_FORMATS.find((x) => x.mots.test(String((v && v.tag) || ''))) || CB_VIDEO_FORMATS.find((x) => x.mots.test(txt));
  return g ? g.id : 'Autres vidéos';
}
// Rubriques BE+ de la page Actualités : chaque rubrique a son format de carte (feuille de match, carte joueur, face à face, data…).
// L'article choisit sa rubrique avec le champ « categorie » (admin › Articles › Rubrique BE+) ; vide = automatique d'après le format, l'étiquette et le titre.
const CB_ARTICLE_RUBRIQUES = [
  { id: 'match', label: 'Le Match', court: 'Le Match', accroche: 'Le score, le film, les visages du match.', formats: ['compte-rendu'], mots: /résultat|resultat|compte[ -]rendu|journée|coupe|derby|victoire|défaite|nul\b|s'impose|renverse|\d+\s?[–-]\s?\d+/i },
  { id: 'portrait', label: 'Portraits', court: 'Portraits', accroche: 'Une personne, un parcours, ce qui la fait avancer.', formats: ['portrait'], mots: /portrait|parcours|destin|itinéraire|le jour où/i },
  { id: 'interview', label: 'Face à face', court: 'Face à face', accroche: 'Les questions qu’on se pose, les réponses de ceux qui le vivent.', formats: ['interview'], mots: /interview|entretien|questions? à|face à face|«\s*j/i },
  { id: 'analyse', label: 'Banc tactique', court: 'Banc tactique', accroche: 'Les chiffres, les schémas, ce qui a fait la différence.', formats: ['analyse'], mots: /tactique|analyse|stat|chiffre|data|décryptage|décrypt|en chiffres|schéma|pressing/i },
  { id: 'coulisses', label: 'Inside vestiaire', court: 'Inside', accroche: 'Côté coulisses : ce qu’on ne voit pas depuis la tribune.', formats: ['coulisses', 'reportage'], mots: /vestiaire|coulisse|inside|immersion|reportage|dans les pas|une journée avec|backstage/i },
  { id: 'histoire', label: 'La petite histoire locale', court: 'Petite histoire', accroche: 'Les archives, les lieux et la mémoire du sport d’ici.', formats: ['histoire'], mots: /histoire|archive|mémoire|patrimoine|il y a \d+ ans|souvenir|autrefois|légende/i },
  { id: 'magazine', label: 'Le magazine', court: 'Le magazine', accroche: 'Une semaine, une histoire : le rendez-vous du dimanche.', formats: ['magazine'], mots: /magazine|la semaine|récap|recap|hebdo/i },
  { id: 'tribune', label: 'La tribune', court: 'Tribune', accroche: 'Un point de vue signé, pour faire avancer le sport local.', formats: ['tribune'], mots: /tribune|édito|edito|point de vue|opinion|billet/i },
  { id: 'fil', label: 'Le fil', court: 'Le fil', accroche: 'Les brèves et les rendez-vous, en une ligne.', formats: ['breve', 'agenda'], mots: /brève|breve|agenda|annonce|rendez-vous|inscriptions?|en bref/i },
  { id: 'recits', label: 'Récits', court: 'Récits', accroche: 'Les histoires du terrain, racontées par la rédaction.', formats: ['article', 'vierge'], mots: null }
];
try { window.CB_ARTICLE_RUBRIQUES = CB_ARTICLE_RUBRIQUES; } catch (e) {}
function cbRubrique(a) {
  const R = CB_ARTICLE_RUBRIQUES, low = (x) => String(x || '').trim().toLowerCase();
  const c = low(a && (a.categorie || a.rubrique));
  if (c) { const m = R.find((x) => x.id === c || low(x.label) === c || low(x.court) === c); if (m) return m; }
  const f = low(a && a.format);
  const byF = f && R.find((x) => x.formats.indexOf(f) >= 0 && x.id !== 'recits'); if (byF) return byF;
  const tag = String((a && a.tag) || ''), txt = [tag, a && a.title].join(' ');
  return R.find((x) => x.mots && x.mots.test(tag)) || R.find((x) => x.mots && x.id !== 'match' && x.mots.test(txt)) || R.find((x) => x.id === 'match' && x.mots.test(txt)) || R[R.length - 1];
}
// Éléments propres à chaque format de carte, lus dans le texte de l'article (rien n'est inventé : absent = carte classique)
function cbRubriqueDetails(a) {
  const body = String((a && a.body) || ''), lines = body.split('\n').map((l) => l.trim());
  const clean = (t) => String(t || '').replace(/\*\*/g, '').replace(/^[«"“]\s*|\s*[»"”]$/g, '').trim();
  let score = null;
  const fi = lines.findIndex((l) => /^##\s+la fiche du match/i.test(l));
  const cand = (fi >= 0 ? lines.slice(fi + 1, fi + 4) : []).concat(lines.slice(0, 12), [String((a && a.title) || '')]);
  for (const l of cand) {
    const m = /^(?:[-•]\s*)?([^\d\n()]{2,40}?)\s+(\d{1,3})\s?[–-]\s?(\d{1,3})\s+([^\d\n(.,:;]{2,40})/.exec(l.replace(/^#+\s*/, ''));
    if (m) { score = { dom: m[1].trim(), val: m[2] + ' – ' + m[3], ext: m[4].trim(), label: m[1].trim() + ' ' + m[2] + ' – ' + m[3] + ' ' + m[4].trim() }; break; }
  }
  const q = lines.find((l) => /^>\s*\S/.test(l));
  let quote = q ? clean(q.replace(/^>\s*/, '')) : '';
  quote = quote.replace(/\s*[»"”],?\s.*$/, '').replace(/^[«"“]\s*/, '');
  if (quote.length > 170) quote = quote.slice(0, 167).replace(/\s+\S*$/, '') + '…';
  const qu = lines.find((l) => /^##\s+.+\?\s*$/.test(l));
  return { score, quote, question: qu ? clean(qu.replace(/^##\s+/, '')) : '' };
}
const CB_TITLES = { home: '', recap: 'Le récap du lundi', vestiaire: 'Le Vestiaire', jeux: 'Jeux', bibliotheque: 'La Bibliothèque', avis: 'Vos avis sur BE+', podcast: 'Le podcast', trophees: 'Les Trophées BE+', news: 'Actualités', live: 'Le Terrain', videos: 'Vidéos', disciplines: 'Clubs et disciplines', handisport: 'Handisport et sport adapté', clubs: 'Clubs', players: 'Joueurs', map: 'Autour de moi', offers: 'Abonnements', shop: 'Boutique', culture: 'Les Échappées', clubhouse: 'Club House', carte: 'Ma carte membre', meteo: 'Météo', partners: 'Partenaires', olisto: 'OlistO', about: 'À propos', work: 'Travailler avec Casa Besports', contact: 'Contact', legal: 'Informations légales', account: 'Mon espace', private: 'Mon quotidien', verifier: 'Vérification', app: 'Application', cv: 'Mon CV' };
// Ma carte : utiliser l’icône du Café du Théâtre si son image de partage est indisponible.
const cbCafeIcon = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAADw0lEQVR4nO2bTU8TQRjH/0tL62IrdAsqW5GUEtGERg9KjNGEcBE9GD3JVc5+B/0CevUzaLzgycDBRNSDKRdiMZg2EpJdKZbXVrcsKXgoFfal7Uy3u510+0v2sDs7+zwz88z/mX3jrl67+RzAM7iUjmY70Gxc3wFejuOa7UNTaUeA2yPAa6XycCTYKD8sI2X/QtkrUtfzAnQREOnlMTkmIj7UQ23MblJSDu+/ykhJeeI6HlG8OM5xGOc4oNZ2oa8LTx+NINLXZWMz6kc448fYlV5s5VTIG0rN9nAcpQhO34+B93vs8r9hPLw9ACHoIzqXWARjYtD0olJWQUGln3uNRAzzmoHh/R7Eh0L4uLhesy6xCA5HAoZjL958h5RVSC9hK9P3hjAaPdal4UiAqAM6SiJIsmlJy3lI2QJhXfs3/UDwfi9RvQ4SoeA4GMI8JgYwdlkgqmv3Fj7jQzyqzUrKXpGoLnEaTMl/DMemJgYxNTFIVL/MZk5FWs5j5rNkyNuj0W7cvX4eYi9PdU0z0nIeJG3zki4Ef20oSMt5xESjFtAgBH0QRgQAwOsPq/+Px8QAnkxGLV27jKIWkVjeBEnbqNLgzBcJWzm1Xr80jEa7q+7Xi6IW8epdCgphZqJaCcrZAl6+/YE78T7cGAkhRJhrzeB9Hpy0LYYrh30pnEvprdJ5ilpE8ucOZhMZbOZUkLaLeAqUKahFzC2sYW5hDQCqTonNo2iJiQE8uCUeNfqYWrbnFjKYX/xtOponc7+cVTTn0LSJ+l5AT9pEHPUklrcAAI/HB3QllW0nV3Yxm8hUPE/eKBBfqxrUEVAvSyu7hmMnbetXpJ++ZalGsl4ceyBCKkplyvPebpr6QKSabaf8aj8SsyqC1qhsOxT0N2zNUQ3HRNCMaraFYCe28w50AKsRoF8o2QWzEdAf5rG0mrPdB2ZF0KmBYWgKmPnhoilg5ocTvjEUAfWUW4eZCDApdXcElBpvv2+OZYF+4ZRTpqhwbArwfmNf17LdYlOANs1xNcobA8Mi2GIRYN4YF4kgCznfDMeeCJmv9Djicrtg9mbIqYhoiyCrabAFRZBNmBFB8zotFAErGf2rrFq4XATLX3DYDUO3w815JNYWQVbeDRrd4FpLBFmFmQiop7wRMBsBjr0YYTUNkpQ3AobSoFmZi6eAUzArgqWVoKsiQNvYgnrgiFVmI2Bv/7C1IuBcT2fV8vVt7ecw3act/dBGjGMdcCmi/dGqsH+g2z/U7A+e9dvuE2Dxv0Ea5pM7mE/u1F1uFwyJYHP4B7Pa2xCqREwqAAAAAElFTkSuQmCC';
if (typeof document !== 'undefined') document.addEventListener('error', (e) => {
  const img = e.target;
  if (!img.matches || !img.matches('.card-perks .perk-logo img')) return;
  if (img.dataset.partner === 'le-cafe-du-theatre' && img.src !== cbCafeIcon) img.src = cbCafeIcon;
  else img.closest('.perk-logo').hidden = true;
}, true);
// Logos des boutiques de clubs (images hébergées chez les clubs) : si l'un ne charge pas, l'initiale du club reste affichée
if (typeof document !== 'undefined') document.addEventListener('error', (e) => { const t = e.target; if (t && t.classList && t.classList.contains('mc-img')) t.classList.add('mc-off'); }, true);
// Lien vers le site d'un partenaire, marqué « vient de Casa Besports » (paramètres utm_ lus par Google Analytics, Matomo, HubSpot…)
function cbPartnerLink(url, id, kind) {
  const u0 = String(url || '').trim(); if (!u0) return '';
  try {
    const u = new URL(/^https?:\/\//i.test(u0) ? u0 : 'https://' + u0);
    u.searchParams.set('utm_source', 'casabesports'); u.searchParams.set('utm_medium', 'partenariat');
    u.searchParams.set('utm_campaign', 'partenaire-' + (id || 'casa')); if (kind) u.searchParams.set('utm_content', kind);
    u.searchParams.set('ref', 'casabesports');
    return u.toString();
  } catch (e) { return ''; }
}
// Publicités vendues (encarts sponsors, pages pub de la Gazette, « Présenté par ») : le partenaire choisi remplit les champs laissés vides
function cbNormSport(x) { return String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/g, ''); }
function cbMemeSport(a, b) { const x = cbNormSport(a), y = cbNormSport(b); return !!x && !!y && (x === y || x.indexOf(y) === 0 || y.indexOf(x) === 0); }
// ROCHER, application partenaire : pictogramme du menu « Plus » et proposition d'installation en pied de page (2026-12-30).
// Les adresses viennent de contenus/partenaires.js (fiche « rocher », champs site et app) ; à défaut, l'adresse ci-dessous.
const CB_ROCHER = 'https://rocher.kader-allou-pro.workers.dev/';
function cbRocherLien(appli) {
  const p = cbPartenaire('rocher') || {}, l = cbPartnerLink(appli ? p.app || CB_ROCHER + 'app/' : p.site || CB_ROCHER, 'rocher', appli ? 'application' : 'menu');
  return appli && l ? l.split('#')[0] + '#installer' : l;
}
function cbPartenaire(id) { return id ? (((typeof window !== 'undefined' && window.CASA_PARTENAIRES) || []).find((p) => p && p.id === id) || null) : null; }
// Encarts sponsors (contenus/encarts.js) d'un emplacement ('articles' ou 'resultats') pour un sport : ceux réservés à ce sport d'abord, puis ceux « tous sports »
function cbEncarts(ou, sport) {
  const L = ((typeof window !== 'undefined' && window.CASA_ENCARTS) || []).filter((e) => e && e.actif !== false && ((e.ou || 'articles') === ou || e.ou === 'partout')).map((e) => {
    const p = cbPartenaire(e.partenaire) || {};
    const nom = String(e.nom || p.name || '').trim(), site = e.site || e.lien || p.site || '';
    const lien = site ? (cbPartnerLink(site, e.partenaire || cbNormSport(nom), ou === 'resultats' ? 'presente-par' : 'encart') || site) : '';
    return { id: e.id || e.partenaire || nom, sport: e.sport || '', nom, img: e.img || p.logo || '', fond: p.logoFond || '#ffffff', texte: e.texte || p.perk || '', lien, partenaire: e.partenaire || '' };
  }).filter((e) => e.nom);
  return L.filter((e) => e.sport && cbMemeSport(e.sport, sport)).concat(L.filter((e) => !e.sport));
}
// Vidéos (section Vidéos de l'admin) : reconnaît un lien YouTube, Vimeo, Dailymotion ou un fichier vidéo envoyé
// et donne l'adresse du lecteur intégré et une vignette. Utilisé par la page Vidéo et par l'espace admin.
function cbVideoSource(url) {
  const u = String(url || '').trim();
  if (!u) return { kind: 'vide', embed: '', thumb: '', label: '' };
  let m = u.match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i);
  if (m) {
    const t = (u.match(/[?&#](?:t|start)=(\d+)/) || [])[1];
    return { kind: 'youtube', id: m[1], embed: 'https://www.youtube-nocookie.com/embed/' + m[1] + '?rel=0&modestbranding=1&playsinline=1' + (t ? '&start=' + t : ''), thumb: 'https://i.ytimg.com/vi/' + m[1] + '/hqdefault.jpg', label: 'Voir sur YouTube' };
  }
  m = u.match(/vimeo\.com\/(?:video\/)?(\d{6,})/i);
  if (m) return { kind: 'vimeo', id: m[1], embed: 'https://player.vimeo.com/video/' + m[1] + '?dnt=1', thumb: '', label: 'Voir sur Vimeo' };
  m = u.match(/(?:dailymotion\.com\/video\/|dai\.ly\/)([a-z0-9]+)/i);
  if (m) return { kind: 'dailymotion', id: m[1], embed: 'https://www.dailymotion.com/embed/video/' + m[1], thumb: 'https://www.dailymotion.com/thumbnail/video/' + m[1], label: 'Voir sur Dailymotion' };
  if (/\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(u) || /\/storage\/v1\/object\/public\/site\/(videos|podcast)\//i.test(u)) return { kind: 'fichier', embed: '', thumb: '', label: '' };
  return { kind: 'lien', embed: '', thumb: '', label: /facebook|fb\.watch/i.test(u) ? 'Voir sur Facebook' : /instagram/i.test(u) ? 'Voir sur Instagram' : /tiktok/i.test(u) ? 'Voir sur TikTok' : 'Ouvrir la vidéo' };
}
if (typeof window !== 'undefined') window.cbVideoSource = cbVideoSource;
function cbRouteOf(st) { const k = CB_ROUTE_ID[st.view]; return '#/' + st.view + (k && st[k] != null ? '/' + encodeURIComponent(st[k]) : ''); }
// Adresses lisibles (pour Google et le partage) : /actualites/mon-article, /clubs/fceh, /a-propos…
// Le site reste piloté par les adresses « #/… » ; ces adresses-là ouvrent simplement la bonne page.
const CB_PATHS = { news: 'actualites', article: 'actualites', videos: 'videos', video: 'videos', clubs: 'clubs', club: 'clubs', players: 'joueurs', player: 'joueurs', shop: 'boutique', product: 'boutique',
  disciplines: 'disciplines', discipline: 'disciplines', about: 'a-propos', contact: 'contact', partners: 'partenaires', offers: 'abonnements', live: 'le-terrain', clubhouse: 'club-house', culture: 'culture', bibliotheque: 'bibliotheque',
  map: 'territoire', meteo: 'meteo', legal: 'mentions-legales', work: 'pro', handisport: 'handisport', trophees: 'trophees' };
const CB_PATH_DETAIL = { actualites: 'article', videos: 'video', clubs: 'club', joueurs: 'player', boutique: 'product', disciplines: 'discipline' };
// Résumé express : les « points clés » saisis dans l'admin, sinon des phrases reprises telles quelles du texte
// (chapô, puis la première phrase de chaque partie). Rien n'est inventé.
// Agrandir une carte chiffrée en plein écran (téléphone) : l'image garde une largeur lisible et se parcourt du doigt.
function cbZoomImg(img) {
  if (!img || typeof document === 'undefined') return;
  const ov = document.createElement('div');
  ov.className = 'cb-zoom'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', img.alt || 'Visuel agrandi');
  const fermer = () => { ov.remove(); document.removeEventListener('keydown', clavier); };
  const clavier = (e) => { if (e.key === 'Escape') fermer(); };
  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'cb-zoom-x'; btn.textContent = '✕ Fermer'; btn.addEventListener('click', fermer);
  const zone = document.createElement('div'); zone.className = 'cb-zoom-zone';
  const im = document.createElement('img'); im.src = img.currentSrc || img.src; im.alt = img.alt || '';
  zone.appendChild(im);
  const cap = document.createElement('p'); cap.className = 'cb-zoom-cap'; cap.textContent = (img.alt ? img.alt + ' · ' : '') + 'Faites glisser pour parcourir';
  ov.append(btn, zone, cap); document.body.appendChild(ov); document.addEventListener('keydown', clavier); btn.focus();
}
function cbZoom(e) { const f = e.currentTarget.closest('figure'); cbZoomImg(f && f.querySelector('img')); }
function cbTexte(md) {
  return String(md || '').replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`#>]/g, '').replace(/^\s*-\s+/gm, '').replace(/[ \t]+/g, ' ').trim();
}
function cbPhrase(t) { t = cbTexte(t); const ph = t.match(/[^.!?…]+[.!?…]+(?=\s|$)/g) || [t]; return (ph.find((x) => x.trim().length >= 45) || ph[0] || t).trim(); }
function cbResume(a) {
  const pts = (a.points || []).map((x) => String(x || '').trim()).filter(Boolean);
  if (pts.length) return pts;
  const out = [];
  if (a.dek) out.push(cbTexte(a.dek));
  const parts = String(a.body || '').split(/\n(?=##\s)/);
  parts.forEach((p) => {
    const paras = p.replace(/^##[^\n]*\n?/, '').split(/\n\s*\n/).map((x) => x.trim()).filter((x) => x && !/^!\[/.test(x) && !/^\s*-\s/.test(x));
    if (paras[0]) { const f = cbPhrase(paras[0]); if (f && out.indexOf(f) < 0) out.push(f); }
  });
  return out.slice(0, 5);
}
// Éditions Signature Marée explicitement validées. Une nouvelle édition doit
// définir ses propres métadonnées ; aucune donnée de ce pilote ne fuit aux autres articles.
const CB_SIGNATURE_MAREE = new Map([
  // Aucune édition active : l’article Verson - Pointe Hague est repassé en présentation classique (2026-12-23).
]);
function cbExplicitAppMode() { return new URLSearchParams(location.search).get('app') === '1'; }
function cbSignatureScore(body, meta) {
  // Seule la ligne du résultat dans la fiche éditoriale est considérée, pas le chapô ni la mi-temps.
  const fiche = String(body || '').split(/^##\s+La fiche du match\s*$/im)[1];
  if (!fiche || !meta.home || !meta.away) return null;
  const section = fiche.split(/^##\s/m)[0];
  const rows = section.matchAll(/^\s*[-•]\s+(.+?)\s+(\d{1,2})\s*[-–—]\s*(\d{1,2})\s+(.+?)(?:\s*\(|\s*$)/gim);
  for (const m of rows) {
    if (cbNorm(m[1]) !== cbNorm(meta.home) || cbNorm(m[4]) !== cbNorm(meta.away)) continue;
    return { home: meta.home, away: meta.away, value: m[2] + '–' + m[3], label: 'Score final : ' + meta.home + ' ' + m[2] + ', ' + meta.away + ' ' + m[3] };
  }
  return null;
}
function cbSignatureMaree(article) {
  const meta = article && CB_SIGNATURE_MAREE.get(article.id);
  if (!meta) return null;
  // Le site et l’application partagent la même édition pour cet article.
  const decorate = (blocks) => {
    if (!meta.pause) return blocks;
    const start = blocks.findIndex((b) => b.isH && cbNorm(b.t) === cbNorm(meta.pause));
    if (start < 0) return blocks;
    let end = start + 1;
    while (end < blocks.length && (blocks[end].isP || blocks[end].isQ)) end++;
    if (end === start + 1) return blocks;
    const adjacent = blocks[end];
    const photo = adjacent && adjacent.isImg && meta.portrait && cbNorm(adjacent.t).includes(cbNorm(meta.portrait)) ? adjacent : null;
    // Ce portrait appartient au passage de la pause : ne pas le reprendre dans la galerie.
    return blocks.slice(0, start).concat([{ isMareePause: true, t: blocks[start].t, paras: blocks.slice(start + 1, end), photo }], blocks.slice(end + (photo ? 1 : 0)));
  };
  return Object.assign({}, meta, { score: cbSignatureScore(article.body, meta), decorate });
}
function cbPathOf(st) {
  const base = CB_PATHS[st.view]; if (!base) return '/';
  const k = CB_ROUTE_ID[st.view]; return '/' + base + (k && st[k] != null ? '/' + encodeURIComponent(st[k]) : '');
}
function cbSite() { try { const u = window.CASA_SITE_URL; return u && /^https?:/.test(u) ? u.replace(/\/$/, '') : location.origin; } catch (e) { return ''; } }
function cbUrlOf(st) { return cbSite() + cbPathOf(st); }
function cbParsePath(p) {
  const m = String(p || '').replace(/\/+$/, '').match(/^\/([a-z-]+)(?:\/([^/]+))?$/); if (!m) return null;
  if (m[2]) { const v = CB_PATH_DETAIL[m[1]]; if (!v) return null; return { view: v, [CB_ROUTE_ID[v]]: decodeURIComponent(m[2]) }; }
  const v = Object.keys(CB_PATHS).find((x) => CB_PATHS[x] === m[1] && !CB_ROUTE_ID[x]); return v ? { view: v } : null;
}
// Recherche « loupe » : sans accents ni majuscules, tous les mots tapés doivent se retrouver (« cherb foot » trouve « AS Cherbourg Football »)
function cbNorm(t) { return String(t == null ? '' : t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
function cbMatch(q, parts) { const n = cbNorm(q); if (!n) return true; const t = ' ' + cbNorm([].concat(parts).filter(Boolean).join(' ')); return n.split(' ').every((m) => t.indexOf(m) >= 0); }
// Ordre alphabétique des clubs, sans tenir compte des accents ni des majuscules (« Équeurdreville » avec les E)
// (comparateur créé une seule fois : localeCompare avec options le recréait à chaque comparaison)
const CB_COLL = (typeof Intl !== 'undefined' && Intl.Collator) ? new Intl.Collator('fr', { sensitivity: 'base', numeric: true }) : null;
function cbAlpha(a, b) { const x = String((a && a.name) || ''), y = String((b && b.name) || ''); return CB_COLL ? CB_COLL.compare(x, y) : x.localeCompare(y, 'fr', { sensitivity: 'base', numeric: true }); }
function cbParseRoute(h) {
  if (!h || h === '#' || h === '#/') { try { if (location.pathname && location.pathname !== '/' && location.pathname !== '/index.html') return cbParsePath(location.pathname); } catch (e) {} }
  const m = String(h || '').match(/^#\/([a-z]+)(?:\/(.+))?$/); if (!m) return null;
  // Adresse inconnue (ancien lien, faute de frappe) : on ouvre l'accueil plutôt qu'une page vide
  if (!(m[1] in CB_TITLES) && !(m[1] in CB_ROUTE_ID) && ['admin', 'studio', 'order', 'checkout'].indexOf(m[1]) < 0) return null;
  const r = { view: m[1] }; const k = CB_ROUTE_ID[m[1]]; if (k && m[2]) r[k] = decodeURIComponent(m[2]);
  return r;
}

class Component extends DCLogic {
  constructor(props) {
    super(props);
    this.state = {
      view: 'home', hist: [], articleId: null, videoId: null, discId: null, clubId: null, playerId: null, productId: null,
      q: '', cat: 'Tous', newsRub: '', premiumOnly: false, savedOnly: false, clubSport: 'Tous', plRole: 'Tous', clubTab: 'articles',
      city: 'Cherbourg', menuOpen: false, moreOpen: false, searchOpen: false, sq: '', an: {}, anFiche: null, anF: {}, pwShow: false, loginOpen: false, linkSent: false, mailCode: '', codeType: 'email', pwFailId: '', loginMode: 'password', pw: '', pw2: '', loginId: '', pwOpen: false, pwDone: false, resetSent: false, hasPassword: false, phone: '', smsCode: '', codeSent: false, authBusy: false,
      loggedIn: false, subs: { casab: false, gazette: null }, name: '', email: '', address: '', subject: '', profile: '', message: '', contactSent: false,
      formError: '', step: 1, period: 'mois', subPlan: 'casab', isGift: false, saved: [], follows: [], followPlayers: [], remind: false,
      summary: false, listening: false, radioT: '', wkDay: '', fontStep: 1, reaction: null, playing: false, goal: 'Visibilité',
      alerts: { matchs: true, articles: true, videos: false }, toast: '',
      dSport: 'Football', dComp: 'r2', dTab: 'live', calMonth: new Date().getMonth(), calYear: new Date().getFullYear(), calDay: new Date().getDate(), matchId: null, pronos: {}, reminders: [],
      shopLine: 'Tout', proTab: 'clubs', shopSort: 'pop', color: 0, size: null, qty: 1, persoName: '', persoNum: '', prodError: '', sizeGuide: false,
      cart: [], cartOpen: false, ship: 'home', giftWrap: false, orderDone: false, orderNo: '', orders: [], payBusy: false, subPending: false, paidSubs: false, orderPaid: false,
      offerTab: 'Tout', readerOpen: false, page: 0, nlEmail: '', nlDone: false, tick: 0,
      hdrY: '0', scrolled: false, placeOverride: null, placeOpen: false, placeIdx: 0, partnerId: null, boardSel: null, pbClub: null, pbQ: '', pbOuvert: false, sponsorFmt: 'a3', claimed: [],
      aiOpen: false, aiInput: '', aiTyping: false, aiMsgs: [{ role: 'bot', text: (typeof window !== 'undefined' && window.CASA_IA && window.CASA_IA.accueil) || 'Bonjour, je suis Casa IA. Posez-moi vos questions de sport et sur Casa Besports.', actions: [] }],
      readerFont: 1, quizAns: {}, gzVote: this.readLS('cb-gz-vote', null), theme: this.loadTheme(), homeLayout: this.readLS('cb-home-layout', 'dashboard'), mods: this.readLS('cb-accueil-v2', null), favSports: this.readLS('cb-fav-sports', []), favClubs: this.readLS('cb-fav-clubs', []), cfQ: '', bgCouleur: this.readLS('cb-bg-couleur', null), bgTeinte: this.readLS('cb-bg-teinte', null), customizeOpen: false, wxExtra: this.readLS('cb-wx-extra', []), wxCity: this.readLS('cb-wx-city', 'Cherbourg'), wxLive: {}, wxLoading: false, priv: null, privFor: null, pvTab: 'jour', pvList: 'courses', pf: {}, pvMember: 'all', chTab: 'fil', bgMode: this.readLS('cb-bg-mode', null), crmTab: 'home', crmSel: null, crmType: 'Tous', crmOwner: 'Tous', crmRev: 0, prodImg: 0, cardColor: this.readLS('cb-card-color', 'noir'), chRoom: 'Tous', chAdCat: 'Tout', chOpen: {}, chf: {}, chRev: 0, cuTab: 'parcours', cuKind: 'Tous', cgLieu: null, cgf: {}, cgSent: false, cgErr: '', cgBusy: false, workIdx: null, votes: this.readLS('cb-votes', {}), cuf: {}, cuSent: false, tmWork: 40, tmRest: 20, tmRounds: 8, tmRunning: false, tmPhase: 'ready', tmLeft: 40, tmRound: 1, sysDark: this.sysDark(), themeMenuOpen: false, themeAnim: false, legalDoc: 'mentions', role: null, accReq: null, accMotif: '', accBusy: false, studioTab: 'dash', posts: null, editId: 'p1', edMode: 'write', reviewNote: '', commentDraft: '', aiOutKind: null, stQ: '', stFilter: 'all', inviteEmail: '',
      rx: null, rxu: {}, rxServer: null, staffRole: 'redacteur', outils: [],
      rsu: {}, cvu: {}, clubRoleId: 'esph', clubEditId: null, verifId: '',
      creaN: 0, creaOpen: false, creaMsg: '', creaTeam: null, creaSure: ''
    };
  }
  componentDidMount() {
    // Amorcer le chargement asynchrone des voix avant le premier appui sur Écouter.
    try { window.speechSynthesis?.getVoices(); } catch (_) {}
    try { window.CasaSite = this; } catch (e) {} // accès console / tests : CasaSite.go('shop')
    try { this._onPwa = () => this.setState({ pwaTick: Date.now() }); window.addEventListener('casa-pwa', this._onPwa); } catch (e) {} // application installable (js/pwa.js)
    try { this._onNotif = () => this.setState({ notifEtat: window.CasaNotif ? window.CasaNotif.dernier() : null }); window.addEventListener('casa-notif', this._onNotif); } catch (e) {} // notifications (js/notifications.js)
    this.rxLoadPublic(); // articles publiés depuis l'espace rédaction (supabase/redaction.sql)
    // Lien partagé d'une composition Casa Line Up : ?compo=identifiant (la connexion a le temps de se rétablir avant l'ouverture)
    try { const q = new URLSearchParams(location.search), ec = q.get('ecoute'); if (ec) { const t = String(q.get('t') || '').split('-').map(Number); setTimeout(() => { this.go('podcast'); this.openStudio(ec, isFinite(t[0]) && q.get('t') ? { t: t[0], fin: isFinite(t[1]) ? t[1] : null } : {}); }, 600); } } catch (e) {}
    // Lien d'une causerie (notification) : ?causerie=identifiant&club=club
    try { const q = new URLSearchParams(location.search), zid = q.get('causerie'), zc = q.get('club'); if (zid && zc && /^[0-9a-f-]{36}$/i.test(zid)) setTimeout(() => this.openCauseries({ id: zid, club: zc }), 1500); } catch (e) {}
    // Lien du direct d'un match ou d'un plateau du Vestiaire (notification ou lien partagé aux parents) : ?plateau=identifiant&club=club
    try { const q = new URLSearchParams(location.search), pid = q.get('plateau'), pc = q.get('club'); if (pid && pc && /^[0-9a-f-]{36}$/i.test(pid) && typeof CasaVestiaire !== 'undefined') setTimeout(() => CasaVestiaire.ouvrirPlateau(this, pid, pc.slice(0, 60)), 900); } catch (e) {}
    try { const q = new URLSearchParams(location.search), cid = q.get('compo'); if (cid && /^[0-9a-f-]{36}$/i.test(cid)) setTimeout(() => this.openLineup({ id: cid, envoi: q.get('envoi') || null }), 1200); } catch (e) {}
    // Comptes abonnés (js/comptes.js) : la session Supabase pilote l'état connecté
    if (window.CasaAuth && window.CasaAuth.on) {
      // Lien de l'e-mail refusé (déjà utilisé, expiré, ouvert par l'antivirus de la messagerie) : on l'explique et on propose un code
      if (window.CasaAuth.onLienErreur) window.CasaAuth.onLienErreur((r) => {
        const last = window.CasaAuth.lastAccount ? window.CasaAuth.lastAccount() : null;
        this.setState({ loginOpen: true, loginMode: 'email', linkSent: false, mailCode: '', formError: '', lienMsg: r.message, email: this.state.email || (last && last.email) || '' });
      });
      window.CasaAuth.onChange((u) => {
        if (u) {
          const wasIn = this.state.loggedIn;
          const staff = ((window.CASA_EQUIPE) || []).find((m) => m.email && u.email && m.email.trim().toLowerCase() === u.email.trim().toLowerCase());
          this.setState({ loggedIn: true, loginOpen: false, linkSent: false, mailCode: '', pwFailId: '', lienMsg: '', codeSent: false, smsCode: '', email: u.email || this.state.email, phone: u.phone || this.state.phone, name: u.name || (staff && staff.name) || this.state.name, role: staff ? (staff.role === 'admin' ? 'admin' : 'writer') : null });
          const firstFor = this._authFor !== u.id; this._authFor = u.id;
          if (firstFor && window.CasaAuth.myRole) (window.CasaAuth.myAccess ? window.CasaAuth.myAccess() : window.CasaAuth.myRole().then((x) => (x ? { role: x, club: null } : x))).then((a) => { const r = a ? a.role : a; this.setState({ srvRole: r || null }); if (r === undefined || !this.state.loggedIn) return; const fileRole = staff ? (staff.role === 'admin' ? 'admin' : 'writer') : null;
            // Étiquettes données dans l'admin (onglet Abonnés) : chef d'édition, rédacteur, correspondant de club
            const role = r === 'admin' ? 'admin' : (r === 'redacteur' || r === 'collaborateur') ? 'writer' : (r === 'correspondant' && a.club) ? 'club' : (fileRole === 'admin' ? 'admin' : null);
            const extra = role === 'writer' ? { staffRole: r } : role === 'club' ? { clubRoleId: a.club } : {};
            if (role !== this.state.role || Object.keys(extra).length) this.setState(Object.assign({ role }, extra));
            if (role === 'writer' && window.CasaAuth.myTools) window.CasaAuth.myTools().then((o) => this.setState({ outils: o }), () => this.setState({ outils: [] })); else this.setState({ outils: [] });
            this.rxLoad(); }, () => this.setState({ srvRole: 'erreur' }));
          if (firstFor) {
            let propose = false;
            try { propose = Date.now()-Date.parse(u.created) < 86400000 && !localStorage.getItem('be-notif-'+u.id); } catch (_) {}
            this.setState({ proposeNotif:propose, pensee:'', penseeActive:null, penseeBusy:false, espNotifOpen:false });
            if (window.CasaAuth.db) {
              window.CasaAuth.db(c=>c.from('be_citations').select('user_id').eq('user_id',u.id)).then(rows=>{
                if(this._authFor===u.id) this.setState({penseeActive:!!rows.length});
              }).catch(()=>{});
              this.refreshPensee();
            }
          }
          if (firstFor) this.loadPaid(this._waitPaid ? 5 : 0);
          // Casa Line Up : compositions reçues qui attendent une réponse (supabase/lineups.sql ; ignoré tant que le fichier n'est pas lancé)
          if (firstFor && window.CasaAuth.db) window.CasaAuth.db((c) => c.rpc('lineup_a_traiter')).then((n) => { n = Number(n) || 0; this.setState({ lineupN: n }); if (n > 0) this.say(n > 1 ? n + ' compositions reçues vous attendent dans Casa Line Up (Clubs)' : 'Une composition reçue vous attend dans Casa Line Up (Clubs)'); }, () => {});
          if (firstFor) { if (u.prefs) this.applyPrefs(u.prefs); else if (this.state.mods || (this.state.favSports || []).length || (this.state.favClubs || []).length) this.syncPrefs(); }
          if (firstFor && window.CasaAuth.myAccessRequest) window.CasaAuth.myAccessRequest().then((d) => this.setState({ accReq: d || null }), () => {});
          if (!u.name && this.state.name.trim()) window.CasaAuth.updateName(this.state.name.trim()).catch(() => {});
          if (firstFor && window.CasaAuth.registerMember) window.CasaAuth.registerMember(cbMemberNo(u.id), String(u.name || this.state.name || '').trim().split(/\s+/)[0] || null).catch(() => {});
          this.applyProfileTheme((u.email || u.phone || u.id).toLowerCase());
          const needPw = !u.hasPassword || window.CasaAuth.recovery;
          // Pendant la vérification du nouveau mot de passe (reconnexion automatique), on ne referme pas la fenêtre
          if (!window.CasaAuth.verifPw && !this._pwFlow) this.setState({ hasPassword: !!u.hasPassword, pwOpen: needPw && !this.readLS('cb-pw-later-' + u.id, false) || window.CasaAuth.recovery, pw: '', pw2: '', pwDone: false, pwEmail: '', dupFound: '', pwCheck: null });
          if (!wasIn) this.say('Connecté. Bienvenue !');
        } else if (this.state.loggedIn) { this._authFor = null; this.rxReset(); this.setState({ loggedIn: false, role: null, accReq: null, subs: { casab: false, gazette: null }, paidSubs: false, orders: this.state.orders.filter((o) => !o.srv) }); if (this.state.view === 'studio') this.go('home'); }
      });
    }
    this._crmIv = setInterval(() => { if (this.state.role === 'admin') { const A = this.crmData().agents; ['qualif', 'hygiene', 'relance', 'fidel', 'rapport'].forEach((k) => { if (A[k] && A[k].on) this.runAgent(k); }); } }, 20000);
    this._iv = setInterval(() => this.setState({ tick: this.state.tick + 1 }), 15000);
    // L'écran d'ouverture BE+ est maintenant écrit directement dans index.html (#cb-boot) : il s'affiche dès la première image
    this._lastY = 0;
    this._onScroll = () => {
      const y = window.scrollY || 0; const dy = y - this._lastY; this._lastY = y;
      if (y > 140 && dy > 6 && this.state.hdrY !== '-120%' && !this.state.menuOpen && !this.state.moreOpen) this.setState({ hdrY: '-120%' });
      else if ((dy < -6 || y < 140) && this.state.hdrY !== '0') this.setState({ hdrY: '0' });
      const sc = y > 700; if (sc !== this.state.scrolled) this.setState({ scrolled: sc });
    };
    try { window.addEventListener('scroll', this._onScroll, { passive: true }); } catch (e) {}
    this._onGzKey = (e) => {
      if (!this.state.readerOpen) return;
      const t = e.target; if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); this.gzGo(this.state.page + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); this.gzGo(this.state.page - 1); }
      else if (e.key === 'Escape') this.setState({ readerOpen: false });
    };
    try { window.addEventListener('keydown', this._onGzKey); } catch (e) {}
    try { this._mq = window.matchMedia('(prefers-color-scheme: dark)'); this._onMq = (e) => this.setState({ sysDark: e.matches }); if (this._mq.addEventListener) this._mq.addEventListener('change', this._onMq); else this._mq.addListener(this._onMq); } catch (e) {}
    try { document.documentElement.setAttribute('data-cb-theme', this.state.theme); } catch (e) {}
    try {
      // Actualisation : ce qui a été noté juste avant (page, position, fenêtre ouverte)
      let rec = null; try { rec = JSON.parse(sessionStorage.getItem('cb-actualiser') || 'null'); sessionStorage.removeItem('cb-actualiser'); } catch (e) {}
      // Appli installée rouverte depuis son icône (adresse de départ /?app=1) peu après l'avoir quittée : on reprend la dernière page
      try {
        if (!rec && /[?&]app=1(&|$)/.test(location.search) && (!location.hash || location.hash === '#/') && location.pathname === '/') {
          const d = JSON.parse(localStorage.getItem('cb-derniere-page') || 'null');
          if (d && Date.now() - d.t < CB_REPRISE_MIN * 60000 && ((d.h && d.h !== '#/' && d.h !== '#') || (d.p && d.p !== '/' && d.p !== '/index.html')) && !/^#\/cloud\/lien\//.test(d.h || '')) history.replaceState(null, '', (d.p || '/') + location.search + (d.h || ''));
        }
      } catch (e) {}
      try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) {}
      this._onQuitte = () => this.memoActualiser();
      window.addEventListener('pagehide', this._onQuitte);
      window.addEventListener('beforeunload', this._onQuitte);
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') this._onQuitte(); });
      setTimeout(() => this.reprendreActualiser(rec), 0);
      const r0 = cbParseRoute(location.hash); if (r0 && r0.view !== 'home' && r0.view !== 'admin' && r0.view !== 'studio') setTimeout(() => this.go(r0.view, r0), 0);
      // BE+ Cloud : #/cloud ouvre l'espace (retour de paiement), #/cloud/lien/<jeton> ouvre un fichier partagé par lien temporaire
      this._cloudHash = () => { const m = String(location.hash || '').match(/^#\/cloud(?:\/lien\/([A-Za-z0-9_-]{32,64}))?\/?$/); if (!m) return; if (m[1]) this.openCloud({ lien: m[1] }); else { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} if (!(window.CasaPaiement && window.CasaPaiement.retour && window.CasaPaiement.retour.type === 'cloud')) setTimeout(() => this.openCloud({}), 600); } };
      this._cloudHash(); window.addEventListener('hashchange', this._cloudHash);
      this._onPop = () => { let r = cbParseRoute(location.hash) || { view: 'home' }; if (r.view === 'product' && !this.prodExists(r.productId)) r = { view: 'shop' }; if (r.view === 'video' && r.videoId === 'analyse') { this.go('video', r); return; } if (r.view === 'admin') return; if (r.view === 'studio' && !this.state.role) r.view = 'home'; this.setState(Object.assign({ menuOpen: false, moreOpen: false, searchOpen: false }, r)); this.setTitle(Object.assign({}, this.state, r)); try { window.scrollTo(0, 0); } catch (e) {} };
      window.addEventListener('popstate', this._onPop);
    } catch (e) {}
    this.stripeReturn();
    try { const dq = new URLSearchParams(location.search).get('discussion'); if (dq && typeof CasaDiscussions !== 'undefined') setTimeout(() => { this.go('clubhouse', { chTab: 'discussions' }); CasaDiscussions.ouvrirLien(this, dq); }, 0); } catch (e) {}
    try { const gq = new URLSearchParams(location.search).get('groupe'); if (gq && typeof CasaDiscussions !== 'undefined') setTimeout(() => { this.go('clubhouse', { chTab: 'discussions' }); CasaDiscussions.invitation(this, gq); }, 0); } catch (e) {}
    try { const mq = new URLSearchParams(location.search).get('membre'); if (mq) setTimeout(() => { this.go('verifier', { mbQ: mq.slice(0, 20) }); this.checkMember(mq); }, 0); } catch (e) {}
    try { if (new URLSearchParams(location.search).has('invitations') || new URLSearchParams(location.search).has('pensee')) setTimeout(() => this.go('account'), 0); } catch (e) {}
    try { const vq = new URLSearchParams(location.search).get('verifier'); if (vq) setTimeout(() => this.go('verifier', { verifId: vq.slice(0, 20) }), 0); } catch (e) {}
    this.creaInit();
    this.fetchWeather(this.state.wxCity); this._wxIv = setInterval(() => { const c = this.state.wxCity; const w = (this.state.wxLive || {})[c]; if (w) { this.setState({ wxLive: Object.assign({}, this.state.wxLive, { [c]: Object.assign({}, w, { at: 0 }) }) }); } this.fetchWeather(c); if (this.state.view === 'live' && this._wxTerrain) this.meteoTerrain(this._wxTerrain, true); }, 10 * 60 * 1000);
  }
  componentWillUnmount() { try { window.removeEventListener('casa-pwa', this._onPwa); window.removeEventListener('casa-notif', this._onNotif); } catch (e) {} clearInterval(this._crmIv); clearInterval(this._iv); clearInterval(this._wxIv); clearInterval(this._tmI); clearTimeout(this._t); clearTimeout(this._ai); try { window.removeEventListener('scroll', this._onScroll); } catch (e) {} try { if (this._mq) (this._mq.removeEventListener ? this._mq.removeEventListener('change', this._onMq) : this._mq.removeListener(this._onMq)); } catch (e) {} clearTimeout(this._th); }

  data() {
    if (this._d) return this._d;
    const A = (id, sport, tag, date, read, premium, img, alt, title, dek, clubs, points) => ({ id, sport, tag, date, read, premium, img, alt, title, dek, clubs, points });
    const articles = [];
    // Vidéos : contenus/videos.js
    // Une fiche vide (ajoutée puis jamais remplie) n'apparaît pas ; la vignette YouTube sert d'image si aucune n'est choisie
    const videos = (((typeof window !== 'undefined' && window.CASA_VIDEOS) || []).filter((v) => v && typeof v === 'object' && (v.url || v.title))).map((v, i) => {
      const src = cbVideoSource(v.url);
      return Object.assign({}, v, { id: v.id || ('video-' + (i + 1)), title: v.title || 'Vidéo', img: (!sansPhoto(v.img) && v.img) || src.thumb || IMG_DEFAUT, alt: v.alt || v.title || 'Vidéo', tag: v.tag || 'Vidéo', date: v.date || '', dek: v.dek || '' });
    });
    const C = (id, name, sport, city, img) => ({ id, name, sport, city, img: img || null });
    // Clubs : contenus/clubs.js (modifiable dans l'espace administrateur)
    // Doublons fusionnés dans l'admin (outil « Comparer avec la rubrique Clubs », js/clubs-alignement.js) : chaque fiche
    // note dans « alias » les identifiants des clubs en double qu'elle remplace ; ils ne s'affichent plus et mènent à elle.
    const clubAlias = {};
    ((typeof window !== 'undefined' && Array.isArray(window.CASA_CLUBS)) ? window.CASA_CLUBS : []).forEach((c) => {
      if (!c || !c.id) return;
      (Array.isArray(c.alias) ? c.alias : String(c.alias || '').split(/[\s,;]+/)).map((a) => String(a).trim()).filter((a) => a && a !== c.id).forEach((a) => { if (!clubAlias[a]) clubAlias[a] = c.masquer ? '' : c.id; });
    });
    // « Rubrique = clubs de l'admin seulement » (case de l'outil de comparaison) : les clubs ajoutés automatiquement
    // (import des résultats, fédérations) restent cachés tant qu'ils ne sont pas ajoutés à l'admin
    const seulAdmin = ((typeof window !== 'undefined' && Array.isArray(window.CASA_CLUBS)) ? window.CASA_CLUBS : []).some((c) => c && c.id === 'clubs-masques' && c.seulementAdmin);
    const clubs = ((typeof window !== 'undefined' && Array.isArray(window.CASA_CLUBS)) ? window.CASA_CLUBS : []).filter((c) => c && c.id && c.name && !c.masquer).map((c) => Object.assign(C(c.id, c.name, c.sport || 'Football', c.city || '', c.img || null), { equipeClub: Array.isArray(c.equipeClub) ? c.equipeClub : [], logo: c.logo || '', niveau: c.niveau || '', fondation: c.fondation || '', stade: c.stade || '',
      // Section handisport ou sport adapté déclarée par le club (une pratique par ligne) : rubrique Handisport, badge et fiche
      handi: String(c.handi || '').split(/\n|;/).map((x) => x.trim()).filter(Boolean), handiInfos: String(c.handiInfos || '').trim() }));
    const P = (id, num, name, role, club, clubLabel, img) => ({ id, num, name, role, club, clubLabel, img: img || null });
    // Joueurs : contenus/joueurs.js (modifiable dans l'espace administrateur)
    const JM = ((typeof window !== 'undefined' && Array.isArray(window.CASA_JOUEURS)) ? window.CASA_JOUEURS : []).filter((p) => p && p.id && p.name);
    // Joueurs des clubs normands lus dans des sources libres (contenus/joueurs-libres.js, outil outils/import_joueurs_libres.py).
    // Un joueur de l'admin avec le même identifiant passe avant ; « masquer » le retire du site.
    const JL = ((typeof window !== 'undefined' && Array.isArray(window.CASA_JOUEURS_LIBRES)) ? window.CASA_JOUEURS_LIBRES : []).filter((p) => p && p.id && p.name && !JM.some((m) => m.id === p.id));
    // Effectifs saisis dans « Mise à jour du Terrain » : affichés seulement avec l'accord (accord === false = caché) ;
    // un mineur est affiché « Prénom N. », sans photo.
    const court = (n) => { const m = String(n || '').trim().split(/\s+/); return m.length > 1 ? m[0] + ' ' + m[m.length - 1].charAt(0).toUpperCase() + '.' : m[0] || ''; };
    const players = JM.filter((p) => !p.masquer && p.accord !== false).map((p) => (p.mineur ? Object.assign({}, p, { name: court(p.name), img: null }) : p)).concat(JL).map((p) => Object.assign(P(p.id, String(p.num == null ? '' : p.num), p.name, p.role || '', p.club || null, p.clubLabel || ((clubs.find((c) => c.id === p.club) || {}).name) || '', p.img || null), { sport: p.sport || '', ville: p.ville || '', departement: p.departement || '', normand: !!p.normand, credit: p.credit || null, source: p.source || null }));
    const cities = { 'Cherbourg': [49.639, -1.616], 'Tourlaville': [49.638, -1.565], 'Équeurdreville': [49.655, -1.68], 'Beaumont-Hague': [49.664, -1.84], 'Urville-Nacqueville': [49.674, -1.74], 'Gréville-Hague': [49.677, -1.80], 'Digosville': [49.632, -1.525], 'Tollevast': [49.575, -1.628], 'Bricquebec': [49.47, -1.633], 'Valognes': [49.509, -1.47], 'Barfleur': [49.671, -1.264], 'Barneville-Carteret': [49.383, -1.75], 'Carentan': [49.303, -1.248], 'Saint-Lô': [49.116, -1.09], 'Avranches': [48.684, -1.357], 'Bayeux': [49.276, -0.703], 'Flers': [48.75, -0.57], 'Mondeville': [49.175, -0.32] };
    const sports = ['Football', 'Basketball', 'Handball', 'Rugby', 'Water-polo', 'Trail', 'Natation', 'Pétanque', 'Roller', 'Équitation', 'Ping-pong', 'Kitesurf', 'Karting', 'Judo', 'Volley-ball', 'Tennis', 'Golf', 'Wing foil', 'Hockey', 'Boxe'];
    // Articles ajoutés par la rédaction ou l'automatisation : contenus/articles.js (les plus récents en premier)
    const extra = (typeof window !== 'undefined' && Array.isArray(window.CASA_ARTICLES) ? window.CASA_ARTICLES : [])
      // brouillon : jamais affiché ; publierLe (date ISO) : affiché à partir de cette date
      .filter((a) => a && a.id && a.title && (window.CASA_APERCU || (!a.brouillon && !(a.publierLe && new Date(a.publierLe) > new Date()))) && !articles.some((b) => b.id === a.id))
      .map((a) => Object.assign({ sport: 'Multisport', tag: '', date: '', read: '2 min', premium: false, img: IMG_DEFAUT, alt: a.title, dek: '', clubs: [], points: [], author: 'la rédaction' }, a,
        // version anglaise de l'article si elle existe (titleEn, dekEn, bodyEn, tagEn)
        (window.CasaLang && window.CasaLang.lang === 'en') ? Object.assign({}, a.titleEn ? { title: a.titleEn } : {}, a.dekEn ? { dek: a.dekEn } : {}, a.bodyEn ? { body: a.bodyEn } : {}, a.tagEn ? { tag: a.tagEn } : {}) : {},
        sansPhoto(a.img) ? { img: IMG_DEFAUT } : {}));
    const allArts = extra.concat(articles);
    // Clubs supplémentaires : contenus/sport.js
    const SP = (typeof window !== 'undefined' && window.CASA_SPORT) || {};
    // Correspondance automatique (js/clubs-correspondance.js) : un club importé dont le nom est sensiblement celui d'un club
    // déjà présent (même discipline) n'est pas ajouté une deuxième fois ; il mène à la fiche existante (comme un alias).
    const CM = (typeof window !== 'undefined' && window.CasaClubMatch) || null;
    const dejaLa = (c, sp) => { const hit = CM && CM.trouver(c.name, sp, clubs, { sauf: c.id }); if (hit) { clubAlias[c.id] = hit.id; return true; } return false; };
    (seulAdmin ? [] : (SP.clubs || [])).forEach((c) => { if (c && c.id && c.name && !(c.id in clubAlias) && !clubs.some((x) => x.id === c.id) && !dejaLa(c, c.sport || 'Football')) clubs.push(C(c.id, c.name, c.sport || 'Football', c.city || '', c.img || null)); });
    // Clubs lus sur les sites des fédérations : contenus/sport-federations.js (ajoutés s'ils ne sont pas déjà dans la liste)
    const AUTO = (typeof window !== 'undefined' && window.CASA_SPORT_AUTO) || {};
    const normN = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    if (!seulAdmin) Object.keys(AUTO).forEach((sp) => ((AUTO[sp] || {}).clubs || []).forEach((c) => {
      if (!c || !c.id || (c.id in clubAlias) || clubs.some((x) => x.id === c.id || (x.sport === (c.sport || sp) && normN(x.name) === normN(c.name))) || dejaLa(c, c.sport || sp)) return;
      clubs.push(Object.assign(C(c.id, c.name, c.sport || sp, c.city || '', c.img || null), { logo: c.logo || '', niveau: c.niveau || '', fondation: c.fondation || '', stade: c.stade || '', zone: c.zone || '' }));
    }));
    this._d = { articles: allArts, videos, clubs, clubAlias, players, cities, sports };
    return this._d;
  }


  more() {
    if (this._m) return this._m;
    const P = (o) => Object.assign({ colors: [{ name: 'Marine', hex: '#0f2236' }], sizes: null, perso: null, flag: '', mark: 'CASA', pop: 50, isNew: false, img: null }, o);
    const navy = { name: 'Marine', hex: '#0f2236' }, sand = { name: 'Sable', hex: '#d8c8a0' }, ecru = { name: 'Écru', hex: '#f2ece0' }, white = { name: 'Blanc', hex: '#fbfaf7' }, gold = { name: 'Or', hex: '#e8a830' }, pine = { name: 'Vert sapin', hex: '#1f3b33' }, natural = { name: 'Naturel', hex: '#e9dfc8' };
    const S = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
    const B = (id) => (window.ASSET_DATA[BLOB_FILES[id]] || ('assets/' + (BLOB_FILES[id] || id)));
    const KS = ['6 ans', '8 ans', '10 ans', '12 ans', 'S', 'M', 'L', 'XL', 'XXL'];
    // Produits de la boutique : contenus/boutique.js (la structure, les tailles et les couleurs restent ici)
    const colorOf = (c) => (typeof c === 'string' ? ({ marine: navy, sable: sand, ecru, 'écru': ecru, blanc: white, or: gold }[c.toLowerCase()] || { name: c, hex: '#0f2236' }) : c);
    // Les « Créations Casa » (line: 'atelier', importées par l’administrateur depuis l’Atelier) passent par creaNorm, seulement si publiées
    const prodSrc = ((typeof window !== 'undefined' && window.CASA_PRODUITS) || []);
    const creaPub = (this.creaOnline() ? prodSrc.filter((o) => o && o.line === 'atelier') : (this._crea || [])).map((o) => this.creaNorm(o)).filter((p) => p.id && p.img && p.status === 'publie');
    const products = prodSrc.filter((o) => o && o.id && o.name && o.line !== 'atelier' && !(o.patchwork && (window.CASA_BOUTIQUE || {}).atelierMasque === true)).map((o) => P(Object.assign({ sizes: S, price: 0, type: 'tee', short: '', desc: '' }, o, { colors: (o.colors && o.colors.length ? o.colors : ['marine']).map(colorOf) }))).concat(creaPub);
    const paths = {
      tee: 'M38 22 L52 16 Q60 24 68 16 L82 22 L98 38 L86 50 L80 45 L80 104 L40 104 L40 45 L34 50 L22 38 Z',
      hoodie: 'M40 24 Q60 4 80 24 L98 40 L90 60 L82 54 L82 106 L38 106 L38 54 L30 60 L22 40 Z',
      pull: 'M40 22 L52 16 Q60 24 68 16 L80 22 L100 72 L90 76 L80 50 L80 106 L40 106 L40 50 L30 76 L20 72 Z',
      cap: 'M24 74 Q24 38 60 36 Q96 38 96 74 Z M60 76 L108 76 Q108 86 92 86 L60 86 Z',
      bob: 'M30 66 Q32 36 60 36 Q88 36 90 66 Z M16 68 L104 68 Q104 82 60 82 Q16 82 16 68 Z',
      scarf: 'M14 50 L106 50 L106 70 L14 70 Z M24 70 L34 70 L34 98 L24 98 Z M86 70 L96 70 L96 98 L86 98 Z',
      tote: 'M30 46 L90 46 L96 108 L24 108 Z M44 46 Q44 18 60 18 Q76 18 76 46 L70 46 Q70 25 60 25 Q50 25 50 46 Z',
      mug: 'M28 32 L80 32 L80 100 Q80 106 74 106 L34 106 Q28 106 28 100 Z M80 46 Q102 46 102 64 Q102 82 80 82 L80 74 Q94 74 94 64 Q94 54 80 54 Z',
      bottle: 'M50 12 L70 12 L70 24 Q84 32 84 48 L84 104 Q84 110 78 110 L42 110 Q36 110 36 104 L36 48 Q36 32 50 24 Z',
      stickers: 'M20 26 L70 26 L70 76 L20 76 Z M46 46 L100 46 L100 100 L62 100 L46 84 Z',
      keys: 'M44 18 A24 24 0 1 1 43.9 18 Z M44 30 A12 12 0 1 0 44.1 30 Z M38 64 L50 64 L50 110 L38 110 Z',
      gift: 'M20 46 L100 46 L100 64 L20 64 Z M26 64 L94 64 L94 106 L26 106 Z M54 46 L66 46 L66 106 L54 106 Z',
      poster: '',
      crew: 'M40 24 Q60 4 80 24 L98 40 L90 60 L82 54 L82 106 L38 106 L38 54 L30 60 L22 40 Z',
      jogger: 'M40 14 L80 14 L84 106 L64 106 L60 50 L56 106 L36 106 Z',
      short: 'M36 34 L84 34 L90 86 L66 88 L60 60 L54 88 L30 86 Z'
    };
    const markPos = { tee: [62, 9], hoodie: [70, 9], pull: [70, 8], cap: [60, 9], bob: [56, 8], scarf: [64, 8], tote: [84, 9], mug: [72, 10], bottle: [74, 9], stickers: [56, 9], keys: [0, 1], gift: [0, 1], poster: [0, 1] };

    // Matchs
    const M = (id, sport, comp, date, time, home, away, hs, as, status, o) => Object.assign({ id, sport, comp, date, time, home, away, hs, as, status, verified: false, venue: '', minute: 0, article: null }, o || {});
    // Matchs et résultats : contenus/sport.js (onglet Résultats de l'espace administrateur)
    const matches = [];
    // Compétitions affichées dans Le Terrain : toutes dans contenus/sport.js (modifiables ou supprimables dans Espace admin › Résultats)
    const comps = {};
    const T = (team, j, g, n, p, diff, pts, form) => ({ team, j, g, n, p, diff, pts, form });
    // Classements et calendriers à jour : contenus/sport.js (mis à jour automatiquement)
    const SP = (typeof window !== 'undefined' && window.CASA_SPORT) || {};
    const tables = {};
    Object.keys(SP.tables || {}).forEach((k) => { tables[k] = (SP.tables[k] || []).map((r) => T(r.team, r.j || 0, r.g || 0, r.n || 0, r.p || 0, r.diff == null ? '' : String(r.diff), r.pts || 0, r.form || '')); });
    (SP.matches || []).forEach((m) => { if (m && m.id && !matches.some((x) => x.id === m.id)) matches.push(M(m.id, m.sport, m.comp, m.date || null, m.time || '', m.home, m.away, m.hs == null ? null : m.hs, m.as == null ? null : m.as, m.status || (m.hs == null ? 'up' : 'done'), { verified: true, venue: m.venue || '', source: m.source || '' })); });
    Object.keys(SP.comps || {}).forEach((sp) => { comps[sp] = (comps[sp] || []).filter((c) => !(SP.comps[sp] || []).some((n) => n.id === c.id)).concat(SP.comps[sp] || []); });
    // Championnats lus automatiquement sur les sites des fédérations (contenus/sport-federations.js) :
    // ce qui est saisi dans Espace admin › Résultats reste prioritaire (même id de compétition ou de match).
    const AUTO = (typeof window !== 'undefined' && window.CASA_SPORT_AUTO) || {};
    const autoTeamClub = {};
    Object.keys(AUTO).forEach((sp) => {
      const A = AUTO[sp] || {};
      const known = comps[sp] || [];
      comps[sp] = known.concat((A.comps || []).filter((c) => c && c.id && !known.some((k) => k.id === c.id)));
      Object.keys(A.tables || {}).forEach((k) => { if (!tables[k]) tables[k] = (A.tables[k] || []).map((r) => T(r.team, r.j || 0, r.g || 0, r.n || 0, r.p || 0, r.diff == null ? '' : String(r.diff), r.pts || 0, r.form || '')); });
      const srcOf = {}; (A.comps || []).forEach((c) => { if (c && c.id) srcOf[c.id] = c.source || ''; });
      const seen = {}; matches.forEach((x) => { seen[x.id] = 1; });
      (A.matches || []).forEach((m) => { if (m && m.id && !seen[m.id]) { seen[m.id] = 1; matches.push(M(m.id, m.sport || sp, m.comp, m.date || null, m.time || '', m.home, m.away, m.hs == null ? null : m.hs, m.as == null ? null : m.as, m.status || (m.hs == null ? 'up' : 'done'), { verified: true, venue: m.venue || '', source: m.source || srcOf[m.comp] || '' })); } });
      Object.assign(autoTeamClub, A.teamClub || {});
    });
    // Calendriers complets de la saison (contenus/calendriers/<id>.json), chargés à la demande quand on ouvre une compétition
    {
      const CAL = (typeof window !== 'undefined' && window.CASA_CALENDRIERS) || {};
      const seen = {}; matches.forEach((x) => { seen[x.id] = 1; });
      Object.keys(CAL).forEach((cid) => {
        const c = CAL[cid] || {};
        (c.matches || []).forEach((m) => { if (m && m.id && !seen[m.id]) { seen[m.id] = 1; matches.push(M(m.id, m.sport || c.sport, m.comp || cid, m.date || null, m.time || '', m.home, m.away, m.hs == null ? null : m.hs, m.as == null ? null : m.as, m.status || (m.hs == null ? 'up' : 'done'), { verified: true, venue: m.venue || '', source: m.source || c.source || '' })); } });
      });
    }
    const teamClubBase = { 'FCEH': 'fceh', 'AS Tourlaville Football': 'as-tourlaville', 'CS Carentan Football': 'cs-carentan', 'US Côte des Isles': 'us-cote-isles', 'SC Douve Divette': 'sc-douve', 'UC Briquebec': 'uc-briquebec', 'ES Pointe Hague': 'esph', 'US Avranches MSM': 'us-avranches', 'USON Mondeville FC': 'uson-mondeville', 'AS Cherbourg Football': 'as-cherbourg', 'Les Marais Cherbourg Basketball': 'marais-basket', 'UST Basket': 'ust-basket', 'PL Tourlaville Basket': 'pl-tourlaville', 'La Valognaise Basket': 'valognaise', 'Basket Club de la Hague': 'bc-hague', 'Les Redoutables': 'redoutables' };
    const clubAlias = this.data().clubAlias || {};
    Object.keys(autoTeamClub).forEach((t) => { if (autoTeamClub[t] in clubAlias) { if (clubAlias[autoTeamClub[t]]) autoTeamClub[t] = clubAlias[autoTeamClub[t]]; else delete autoTeamClub[t]; } });
    const clubNames = {}; this.data().clubs.forEach((c) => { clubNames[c.name] = c.id; });
    // une équipe lue chez la fédération dont le club existait déjà sur le site pointe vers la fiche existante
    const dClubs = this.data().clubs, nrm = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    Object.keys(autoTeamClub).forEach((t) => { if (!dClubs.some((c) => c.id === autoTeamClub[t])) { const base = nrm(t).replace(/ (\d|[a-h])$/, ''); const hit = dClubs.find((c) => nrm(c.name) === base); if (hit) autoTeamClub[t] = hit.id; else delete autoTeamClub[t]; } });
    const teamClub = Object.assign({}, teamClubBase, autoTeamClub, clubNames, SP.teamClub || {});
    Object.keys(teamClub).forEach((t) => { if (teamClub[t] in clubAlias) { if (clubAlias[teamClub[t]]) teamClub[t] = clubAlias[teamClub[t]]; else delete teamClub[t]; } });
    // une équipe reliée à un club qui n'est plus affiché (supprimé ou caché) n'ouvre plus une fiche au hasard
    { const ids = {}; dClubs.forEach((c) => { ids[c.id] = 1; }); Object.keys(teamClub).forEach((t) => { if (!ids[teamClub[t]]) delete teamClub[t]; }); }
    // Correspondance automatique des noms (js/clubs-correspondance.js) : chaque équipe des classements, résultats et calendriers
    // reconnue comme un club de la rubrique Clubs (même discipline) est reliée à sa fiche et affichée avec son orthographe ;
    // le numéro d'équipe ou la catégorie restent (« Agneaux FC 2 »). Dans le doute (entente, deux clubs possibles), rien ne change.
    {
      const CM = (typeof window !== 'undefined' && window.CasaClubMatch) || null, noms = {};
      if (CM) {
        const parId = {}; dClubs.forEach((c) => { parId[c.id] = c; });
        const sd = (x) => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, '');
        const compSport = {}; Object.keys(comps).forEach((sp) => (comps[sp] || []).forEach((c) => { if (c && c.id) compSport[c.id] = sp; }));
        const vus = {};
        const voir = (team, sp) => {
          team = String(team || ''); if (!team || !sp || vus[sp + '|' + team]) return; vus[sp + '|' + team] = 1;
          let c = parId[teamClub[team]];
          if (!(c && sd(c.sport || 'Football') === sd(sp) && CM.semblables(team, c.name, true))) {
            c = CM.trouver(team, sp, dClubs);
            // pas de lien, ou lien vers un club d'une autre discipline (même nom, autre sport) : relié au club de cette discipline
            if (c && (!teamClub[team] || (parId[teamClub[team]] && sd(parId[teamClub[team]].sport || 'Football') !== sd(sp)))) teamClub[team] = c.id;
          }
          if (!c) return;
          const n = CM.nomAvecClub(team, c);
          if (n === team) return;
          noms[sp + '|' + team] = n;
          // sans discipline connue : seulement si toutes les disciplines donnent le même nom
          const k = '|' + team; noms[k] = (k in noms && noms[k] !== n) ? null : n;
        };
        Object.keys(tables).forEach((k) => { const sp = compSport[k]; if (sp) (tables[k] || []).forEach((r) => voir(r.team, sp)); });
        matches.forEach((m) => { voir(m.home, m.sport); voir(m.away, m.sport); });
        Object.keys(noms).forEach((k) => { if (!noms[k]) delete noms[k]; });
      }
      CB_NOMS_CLUBS = noms; CB_NOM_MEMO.clear();
    }
    // Formules d'abonnement : contenus/abonnements.js (modifiable dans l'espace administrateur)
    const subPlans = {};
    // Ancien nom « Casa B+ » (copie publiée en ligne avant le renommage) → BE+
    const beplus = (t) => typeof t === 'string' ? t.replace(/Casa B\+/g, 'BE+') : t;
    ((typeof window !== 'undefined' && window.CASA_ABONNEMENTS) || []).concat((typeof window !== 'undefined' && window.CASA_OFFRES_PRO) || []).forEach((f) => { if (f && f.id) subPlans[f.id] = Object.assign({ name: f.id, mois: 0, an: 0, perks: [], casab: false, gazette: null, paper: false }, f, { name: beplus(f.name || f.id), gazette: f.gazette || null, perks: (f.perks || []).filter(Boolean).map(beplus) }); });
    // Lieux (arrière-plans « Lieux de légende », lieu du jour) : contenus/lieux.js
    const places = (typeof window !== 'undefined' && Array.isArray(window.CASA_LIEUX) && window.CASA_LIEUX.length) ? window.CASA_LIEUX.filter((p) => p && p.id).map((p) => Object.assign({}, p, { img: p.photo || p.img, isPhoto: !!p.photo })) : [{ id: 'rade', name: 'Casa Besports', short: 'Casa Besports', where: 'Cotentin', year: '', img: IMG_DEFAUT, hook: '', desc: '', moment: '' }];
    // Partenaires : contenus/partenaires.js (modifiable dans l'espace administrateur)
    const partners = ((typeof window !== 'undefined' && window.CASA_PARTENAIRES) || []).filter((p) => p && p.id && p.name).map((p) => (window.CasaMiseEnForme ? window.CasaMiseEnForme.fiche(p) : p)).map((p) => Object.assign({ sector: '', city: '', tier: '', since: new Date().getFullYear(), perk: '', desc: '', real: true }, p, { mono: p.mono || (p.name || '?')[0].toUpperCase(), color: p.color || '#163a5f' }));
    const team = ((typeof window !== 'undefined' && window.CASA_EQUIPE) || []).map((m, i) => ({ id: i === 0 ? 'admin' : 'm' + i, name: m.name, mail: m.email, role: m.role === 'admin' ? 'admin' : 'writer' }));
    const seedPosts = [];
    const seedAt = {};
    const seedType = { p2: 'tribune', p5: 'portrait' };
    seedPosts.forEach((p) => {
      p.type = seedType[p.id] || 'article'; p.updatedAt = seedAt[p.id]; p.log.forEach((l) => { l.at = p.updatedAt; });
      if (typeof CasaRedac !== 'undefined') p.versions = [{ n: 1, at: p.updatedAt, who: p.author, label: p.log[p.log.length - 1].what.replace(/\.$/, ''), snap: CasaRedac.snapOf(p) }];
    });
    if (typeof CasaRedac !== 'undefined' && seedPosts[2]) {
      const p3 = seedPosts[2];
      const v1 = Object.assign({}, p3, { dek: 'Bien reprendre.', body: 'La reprise est un moment clé de la saison.\n\n- Progressivité\n- Échauffement\n- Sommeil' });
      p3.versions = [{ n: 1, at: '2026-10-10T16:00:00.000Z', who: 'Inès Garnier', label: 'Premier jet', snap: CasaRedac.snapOf(v1) }, { n: 2, at: '2026-10-11T09:20:00.000Z', who: 'Inès Garnier', label: 'Article soumis à la relecture', snap: CasaRedac.snapOf(p3) }];
    }
    this._m = { products, paths, markPos, matches, comps, tables, teamClub, subPlans, places, partners, team, seedPosts };
    return this._m;
  }

  gazette() {
    if (this._g) return this._g;
    const B = (id) => (window.ASSET_DATA[BLOB_FILES[id]] || ('assets/' + (BLOB_FILES[id] || id)));
    const T = (arr) => (arr || []).map((t) => ({ t }));
    // sec : cahier du sommaire · band : début du titre posé sur le bandeau noir · choc : encadré « Le détail choc 🔥 » (fait vérifié, avec sa source)
    const P = (o) => Object.assign({ id: '', sec: '', band: '', kind: 'article', img: null, imgCap: '', script: '', kicker: '', paras: [], quote: '', quoteBy: '', aside: null, score: null, scores: [], rows: null, head: null, cols3: [], drop: true, tilt: false, choc: null, glyph: '' }, o);
    const demoPages = [
      P({ id: 'cover', kind: 'cover', rubric: 'Couverture', title: 'La Gazette du Cotentin' }),
      P({ id: 'toc', kind: 'toc', rubric: 'Sommaire', title: 'Dans ce numéro', script: 'cinq cahiers, trente pages' }),
      // ---------- À la une ----------
      P({ id: 'edito', sec: 'À la une', rubric: 'Édito', title: 'Le sport a une histoire', script: 'et elle s’écrit ici', img: B('bae1d2ac6cb6529aa1e99e023df405ff'), imgCap: 'Photo-illustration',
        kicker: 'Le sport local ne manque pas d’histoires. Il manque parfois de lumière.',
        paras: T(['Chaque week-end, du nord de la Hague aux plages de la côte des Isles, des milliers de licenciés, d’éducateurs et de bénévoles font vivre le sport dans le Cotentin. Leurs victoires ne font pas toujours la une. Leurs efforts, eux, sont permanents.',
          'La Gazette du Cotentin est née de cette conviction : le sport de proximité mérite d’être raconté avec la même exigence que le sport professionnel. Des récits, des portraits, des coulisses, des chiffres utiles et des pages pour se cultiver sur le territoire que l’on défend balle au pied, ballon en main ou baskets aux pieds.',
          'Nouveauté de ce numéro : « Le détail choc », un fait vérifié qui change le regard sur une histoire. Vous le retrouverez en page 6 et dans les encadrés marqués d’une flamme.',
          'Ce numéro d’essai est un avant-goût. Dites-nous ce que vous aimez, ce qui manque, ce que vous voulez lire. La Gazette sera ce que vous en ferez.']),
        quote: 'Rendez-vous au bord des terrains.', quoteBy: 'La rédaction' }),
      P({ id: 'weekend', sec: 'À la une', kind: 'brief', thumb: B('824fb1ca8687d16522c2ba8f05d66086'), rubric: 'Le week-end en 60 secondes', title: 'Le week-end en 60 secondes', script: 'les résultats, les faits, l’essentiel',
        blocks: [
          { sport: 'Football', title: 'Le FCEH valide son maintien', text: 'Large vainqueur d’Agneaux FC au stade Jean-Jaurès, le FCEH s’assure de rester en Régional 2.', home: 'FCEH', away: 'Agneaux FC', hs: '5', as: '1', hasScore: true, img: B('824fb1ca8687d16522c2ba8f05d66086') },
          { sport: 'Football', title: 'Démonstration cherbourgeoise', text: 'L’AS Cherbourg s’impose 8-0 face à l’ASTDV B, une copie collective saluée par le photographe Thibault Mariette.', home: 'AS Cherbourg', away: 'ASTDV B', hs: '8', as: '0', hasScore: true, img: B('e6132a6993a0d040085ac66b6f46cf6e') },
          { sport: 'Basket', title: 'La Blue Squad cède en demie', text: 'Battue par la Sélection de la Manche au Tournoi international de Cherbourg, elle a joué la 3e place face à Essonne 91.', hasScore: false, img: B('4f81a4491eb301c8894c5d5d2ab04ff6') },
          { sport: 'Water-polo', title: 'Les Redoutables en piste', text: 'Troisième participation à la Coupe de la Manche, face à Granville, Querqueville et Carentan.', hasScore: false, img: B('38c25d93ed37833c9d08d0a1d75de3f1') },
          { sport: 'Rugby', title: '400 ans de Marine', text: 'Pour les 400 ans de la Marine nationale, un match de gala a opposé la Marine à la police britannique. Les capitaines du RCMN se confient en vidéo.', hasScore: false, img: B('d75f806f46d28a0e206a30c27b8e58ad') }
        ],
        retenir: [{ n: '1', h: 'Pointe-Hague toujours en vie', t: 'Qualifiés aux tirs au but à Mondeville, les Haguais reçoivent l’US Avranches au 4e tour.' }, { n: '2', h: 'Le maintien pour le FCEH', t: 'Une victoire nette qui sécurise la saison en Régional 2.' }, { n: '3', h: 'Des bénévoles en or', t: 'Les « maillots oranges » ont fait vivre le Tournoi international de basket.' }] }),
      P({ id: 'dossier', sec: 'À la une', rubric: 'Le dossier', title: 'Pointe-Hague face à Goliath', script: 'une histoire de coupe', img: B('5cd343902a0b6d6a654108dee90d6fc3'), imgCap: 'L’ES Pointe-Hague', tilt: true,
        kicker: 'L’année de ses trente ans, l’ES Pointe-Hague reçoit l’US Avranches au quatrième tour de la Coupe de France.',
        paras: T(['Le parcours a déjà le goût de l’exploit. Au tour précédent, à Mondeville, les Haguais ont dû aller jusqu’à la séance de tirs au but pour composter leur billet. Une qualification arrachée au mental, qui a soudé un groupe et un village.',
          'Le tirage leur offre désormais l’US Avranches, adversaire invaincu en championnat au moment du tirage. Sur le papier, l’écart est immense. Mais la Coupe de France s’est construite sur ces affiches où le petit refuse de se contenter du rôle de figurant.',
          'Pour un club qui fête ses trente ans, recevoir un tel adversaire est déjà une récompense. Pour les joueurs, c’est l’occasion de vivre un match qui comptera dans une carrière amateur. Et pour toute la Hague, la promesse d’une tribune pleine.']),
        quote: 'La Coupe dans ce qu’elle a de plus beau.',
        cols3: [{ h: 'Le contexte', t: 'Trente ans d’histoire pour l’ES Pointe-Hague.' }, { h: 'Le défi', t: 'Une équipe invaincue en championnat en face.' }, { h: 'Le rendez-vous', t: 'Date et heure à confirmer par le district.' }],
        choc: { t: 'En 2012, l’US Quevilly, club normand de troisième division, a joué la finale de la Coupe de France au Stade de France.', go: 'choc', src: 'Source : finale de la Coupe de France 2012 (Wikipédia)' } }),
      P({ id: 'choc', sec: 'À la une', kind: 'choc', rubric: 'Le détail choc 🔥', title: 'Le détail choc', script: 'ce qu’on n’oublie plus après l’avoir lu', glyph: '🔥',
        bigA: 'En 2012, un club normand de troisième division a joué', bigB: 'la finale de la Coupe de France.',
        who: 'L’US Quevilly · National · saison 2011-2012',
        stats: [{ k: '3e', l: 'division française : le National' }, { k: '2', l: 'clubs de Ligue 1 éliminés : Marseille, puis Rennes' }, { k: '76 229', l: 'spectateurs au Stade de France' }, { k: '1927', l: 'l’année de sa première finale' }],
        paras: T(['Saison 2011-2012. L’US Quevilly, club de l’agglomération rouennaise, évolue en National, le troisième échelon du football français. En quart de finale de la Coupe de France, il sort l’Olympique de Marseille. En demi-finale, le Stade rennais.',
          'Le 28 avril 2012, au Stade de France, devant 76 229 spectateurs, les Normands ne cèdent qu’une fois face à l’Olympique lyonnais : 1-0, sur un but de Lisandro López en première mi-temps.',
          'Le plus fou ? Ce n’était pas une première. En 1927 déjà, Quevilly avait atteint la finale, perdue 3-0 contre Marseille, au stade de Colombes.']),
        aside: { h: 'Avant eux : Calais', t: 'En 2000, Calais, club amateur de CFA, avait lui aussi rejoint la finale. Battu 2-1 par Nantes au Stade de France, devant 78 717 spectateurs.' },
        why: 'L’ES Pointe-Hague reçoit l’US Avranches au 4e tour. En Coupe de France, les petits ont déjà écrit l’histoire.',
        src: 'Sources : finales de la Coupe de France 1927, 2000 et 2012 (Wikipédia).' }),
      P({ id: 'vestiaire', sec: 'À la une', kind: 'qa', img: B('c385b1324c6ffa4e23d8af37ea839381'), imgCap: 'Photo-illustration', rubric: 'Dans le vestiaire', title: 'Dans le vestiaire', band: 'Dans le vestiaire', script: '3 questions, pas de langue de bois', who: 'La Coupe de France', whoSub: 'expliquée par la rédaction',
        qs: [{ n: '1', q: 'Qui peut jouer la Coupe de France ?', a: 'Tous les clubs affiliés à la Fédération française de football. Les premiers tours sont organisés par les ligues régionales, à proximité, entre clubs amateurs de niveaux très différents.' },
          { n: '2', q: 'Quand arrivent les professionnels ?', a: 'Les clubs de Ligue 2 entrent au septième tour, ceux de Ligue 1 en trente-deuxièmes de finale. Chaque match est à élimination directe, sans match retour.' },
          { n: '3', q: 'Pourquoi fait-elle rêver ?', a: 'Un seul match, un seul soir, et tout devient possible. Pour un club comme l’ES Pointe-Hague, chaque tour franchi est une page d’histoire locale.' }],
        quote: 'Un seul match, un seul soir.', card: [{ k: 'Format', v: 'Élimination directe' }, { k: 'Entrée Ligue 2', v: '7e tour' }, { k: 'Entrée Ligue 1', v: '32es de finale' }, { k: 'En cas d’égalité', v: 'Règlement de chaque tour' }] }),
      P({ id: 'chiffre', sec: 'À la une', kind: 'number', rubric: 'Le chiffre', title: 'Le chiffre', script: 'un nombre, une histoire', big: '30', label: 'ans d’histoire pour l’ES Pointe-Hague', img: B('91855c40cd47f028874202e72a33d389'), imgCap: 'Photo-illustration',
        lead: 'L’ES Pointe-Hague fête ses trente ans avec un cadeau inattendu : un quatrième tour de Coupe de France à domicile face à l’US Avranches.',
        text: 'Trois décennies de licenciés, de bénévoles et de week-ends passés au bord du terrain. Un anniversaire qui rappelle ce que représente un club de village : un lieu où l’on grandit, où l’on se retrouve et où l’on transmet.',
        cols3: [{ h: 'Pourquoi ça compte', t: 'Un club qui dure trente ans, c’est une communauté qui se renouvelle génération après génération.' }, { h: 'Ce que ça dit', t: 'Le football amateur de la Hague garde la capacité de rêver grand.' }, { h: 'La suite', t: 'La réception de l’US Avranches, et la Gazette en tribune.' }] }),
      // ---------- Le terrain ----------
      P({ id: 'duel', sec: 'Le terrain', rubric: 'Football · Régional 2', title: 'Le duel des buteurs', script: 'Cuquemelle contre Perrey', img: B('33cc6fbd406b8554971d61a0887d4a76'), imgCap: 'Adrien Cuquemelle et Enzo Perrey',
        kicker: 'La course au titre de meilleur buteur de R2 raconte bien plus qu’un classement.',
        paras: T(['D’un côté, Adrien Cuquemelle, finisseur du CS Carentan. De l’autre, Enzo Perrey, joueur décisif revenu à l’AS Tourlaville. Deux profils, deux clubs, une même obsession : faire trembler les filets.',
          'Leur duel à distance a animé la saison de Régional 2 et rappelé une évidence : le football du Cotentin regorge de talents capables de faire la différence semaine après semaine.',
          'Au-delà des statistiques, cette rivalité donne aux plus jeunes des modèles proches, visibles, accessibles. Et elle offre aux supporters un fil rouge pour suivre tout un championnat.']) }),
      P({ id: 'fceh', sec: 'Le terrain', rubric: 'Football · Régional 2', title: 'Le FCEH reste en R2', script: 'la saison sauvée', img: B('824fb1ca8687d16522c2ba8f05d66086'), imgCap: 'La joie des joueurs du FCEH',
        kicker: 'Une victoire large face à Agneaux FC au stade Jean-Jaurès.', score: { home: 'FCEH', away: 'Agneaux FC', hs: '5', as: '1', cap: 'Stade Jean-Jaurès · Régional 2' },
        paras: T(['Il fallait un grand match pour sécuriser la saison. Le FCEH l’a livré : large vainqueur d’Agneaux FC, le club d’Équeurdreville-Hainneville a signé une victoire majeure qui valide son maintien en Régional 2.',
          'Au-delà du score, la manière a marqué les esprits. Une équipe concernée, solidaire, qui a su faire basculer la rencontre et la contrôler jusqu’au bout. Le maintien acquis, le club peut préparer l’avenir avec sérénité, sous la conduite de son entraîneur Florian Billard.']) }),
      P({ id: 'feminines', sec: 'Le terrain', rubric: 'Football féminin', title: 'Elles écrivent leur histoire', script: 'à Postaire, devant leur public', img: B('f2d41cc7df08eba8f5272bd4fddfac50'), imgCap: 'Les féminines de l’AS Cherbourg',
        kicker: 'Un match difficile, mais une étape importante pour le projet féminin de l’AS Cherbourg.',
        paras: T(['Devant leur public, les féminines de l’AS Cherbourg ont vécu une rencontre exigeante. Le résultat n’a pas souri, mais l’essentiel était ailleurs : la visibilité d’un projet qui grandit.',
          'Le football féminin progresse partout en France, et le Cotentin n’échappe pas à la tendance. Chaque match joué devant des tribunes garnies est un message envoyé aux jeunes filles qui hésitent encore à prendre une licence.',
          'La Gazette suivra cette équipe tout au long de la saison. Parce que l’histoire se construit aussi dans les matchs difficiles.']) }),
      P({ id: 'regard', sec: 'Le terrain', rubric: 'Regard terrain', title: 'Derrière l’objectif', script: 'le match vu par le photographe', img: B('e6132a6993a0d040085ac66b6f46cf6e'), imgCap: 'AS Cherbourg – ASTDV B', score: { home: 'AS Cherbourg', away: 'ASTDV B', hs: '8', as: '0', cap: 'Régional 1' },
        kicker: 'Le photographe Thibault Mariette raconte la victoire 8-0 de l’AS Cherbourg face à l’ASTDV B.',
        paras: T(['Derrière l’objectif, on voit le match autrement. Thibault Mariette a couvert la rencontre AS Cherbourg – ASTDV B et en retient d’abord la circulation du ballon.',
          'Le format « Regard terrain » donne la parole à ceux qui observent les matchs depuis la ligne de touche : photographes, vidéastes, arbitres, bénévoles. Une autre façon de raconter le football. Retrouvez l’intégralité de son regard sur casabesports.fr.']),
        quote: '« J’ai été surpris par la qualité collective de Cherbourg. »', quoteBy: 'Thibault Mariette, photographe' }),
      P({ id: 'waterpolo', sec: 'Le terrain', rubric: 'Water-polo', title: 'Les Redoutables', script: 'cap sur la Coupe de la Manche', img: B('38c25d93ed37833c9d08d0a1d75de3f1'), imgCap: 'Les Redoutables de Cherbourg', tilt: true,
        kicker: 'Troisième participation à la Coupe de la Manche pour l’équipe de Cherbourg.',
        paras: T(['Pour leur troisième participation à la Coupe de la Manche, Les Redoutables de Cherbourg veulent confirmer leur progression. Au programme : Granville, Querqueville et Carentan.',
          'Le water-polo reste une discipline confidentielle dans le département, mais il attire des profils complets : endurance, puissance, lecture du jeu. Un sport collectif exigeant, souvent découvert par hasard et adopté pour longtemps.']),
        cols3: [{ h: 'Granville', t: 'Premier adversaire.' }, { h: 'Querqueville', t: 'Le voisin.' }, { h: 'Carentan', t: 'Pour finir.' }] }),
      P({ id: 'arbitrage', sec: 'Le terrain', rubric: 'Arbitrage', title: 'Ceux qui tiennent le sifflet', script: 'sans eux, pas de match', img: B('5841e4625d308992d931ba37f1195ce3'), imgCap: 'Bryan Piedagnel',
        kicker: 'Rencontre avec une fonction trop souvent oubliée.',
        paras: T(['Bryan Piedagnel, arbitre, est au cœur d’un reportage vidéo de Casa Besports consacré aux coulisses d’une vie d’arbitre, entre passion et exigence.',
          'Cloé Mariette, arbitre et vice-présidente du District de football de la Manche, incarne elle aussi cet engagement, sur le terrain comme dans les instances.',
          'Chaque saison, les districts recherchent de nouveaux arbitres, dès l’adolescence. Une formation est proposée, et la fonction est rémunérée selon le niveau.']),
        aside: { h: 'Devenir arbitre', t: 'Le District de football de la Manche organise des formations initiales. Renseignez-vous auprès de votre club.' } }),
      P({ id: 'tableau', sec: 'Le terrain', kind: 'chalk', img: B('56cc472c6c2fbb4d9666f881a2e56edf'), imgCap: 'Photo-illustration', rubric: 'Le tableau noir', title: 'Le tableau noir', script: 'comprendre le jeu', head2: 'Trois idées pour presser haut',
        lead: 'Sans prétendre décrire une équipe en particulier, voici trois principes de jeu que l’on retrouve sur bien des terrains amateurs.',
        steps: [{ n: '01', h: 'Sortie de balle', sub: 'Des solutions courtes et sûres', t: 'Le gardien attire le premier rideau adverse pour libérer les défenseurs centraux. Les milieux se placent entre les lignes et offrent des solutions simples.', hand: 'Créer une supériorité à la relance.' },
          { n: '02', h: 'Zone de pressing', sub: 'Récupérer haut', t: 'Le pressing se déclenche sur une passe vers le côté. Les attaquants ferment les lignes de passe, les milieux coupent l’intérieur.', hand: 'Orienter, fermer, récupérer.' },
          { n: '03', h: 'Dernier geste', sub: 'Être juste dans la zone clé', t: 'Une fois le ballon récupéré, l’équipe se projette vite. Les appels dans le demi-espace libèrent centre, passe en profondeur ou frappe.', hand: 'De la vitesse et des choix simples.' }] }),
      // ---------- Les gens ----------
      P({ id: 'debat', sec: 'Les gens', kind: 'debat', rubric: 'La question qui divise', title: 'Le dimanche 15 h, intouchable ?', band: 'Le dimanche 15 h', script: 'tradition sacrée ou horaire d’un autre temps', glyph: '?',
        lead: 'Le coup d’envoi du dimanche après-midi rythme la vie des clubs depuis des générations. Mais les joueurs, les familles et les bénévoles n’ont plus tous le même agenda. Deux camps, deux lignes d’arguments : à vous de trancher.',
        pour: { h: 'on n’y touche pas', pts: T(['C’est le rendez-vous du village : on vient voir le match après le repas de famille, on y croise tout le monde.', 'La buvette et la tribune vivent de ce créneau, et leurs recettes font tourner le club toute la saison.', 'Les arbitres, les bénévoles et les transports des jeunes sont organisés autour de lui depuis toujours.']) },
        contre: { h: 'il est temps de bouger', pts: T(['Un match le samedi soir attire un autre public, plus jeune, et rend le dimanche aux familles.', 'Beaucoup de joueurs travaillent le week-end, les plus jeunes ont d’autres activités : un peu de souplesse retient des licenciés.', 'Les terrains éclairés permettent désormais des horaires plus variés, l’hiver comme l’été.']) },
        note: 'Votre club a changé d’horaire ? Racontez-nous comment ça s’est passé : les meilleurs témoignages seront publiés dans le prochain numéro.' }),
      P({ id: 'histoire', sec: 'Les gens', kind: 'story', rubric: 'L’histoire', title: 'L’histoire', script: 'ceux qui font vivre le sport d’ici', img: B('25fc361529644e7b5978722ef83683b6'), imgCap: 'Photo-illustration',
        lead: 'Ils accueillent, tiennent la buvette, tracent les lignes, gèrent la table de marque. Dans le Cotentin, le sport local vit grâce à des femmes et des hommes de l’ombre.',
        paras: T(['Au Tournoi international de basket de Cherbourg, ils portaient des maillots oranges. Tout le week-end, les bénévoles ont accueilli les équipes, tenu les buvettes, les tables de marque et les vestiaires. Sans eux, pas de tournoi.',
          'Partout dans la Manche, la même scène se répète chaque samedi : quelqu’un ouvre le stade, quelqu’un lave les maillots, quelqu’un conduit les plus jeunes au match. Ces gestes ne font jamais la une, ils font pourtant tenir les clubs.',
          'Le bénévolat sportif s’essouffle dans de nombreux clubs : manque de temps, charge administrative, sentiment de ne pas être reconnu. La Gazette ouvre une rubrique pour leur rendre hommage. Proposez-nous les bénévoles de votre club.']),
        quote: 'Un club, c’est d’abord des gens qui donnent leur temps.',
        enbref: [{ h: 'Des maillots oranges', t: 'Les bénévoles du Tournoi international de Cherbourg.' }, { h: 'Toutes les générations', t: 'Du parent au retraité, chacun trouve sa place.' }, { h: 'Votre club', t: 'Écrivez-nous pour mettre vos bénévoles à l’honneur.' }] }),
      P({ id: 'visage', sec: 'Les gens', kind: 'portrait', rubric: 'Le visage du Cotentin', title: 'Le visage du Cotentin', script: 'portrait d’une passion', name: 'Alexan Morin', sport: 'Trail', img: B('2b8b1c873d91f86dbbe51fe32be05f69'),
        text: 'Figure montante du trail dans le Nord-Cotentin, Alexan Morin avance avec talent, ambition et une volonté forte : devenir un modèle pour son frère. Sentiers côtiers, dénivelés courts mais cassants, vent et embruns : le territoire forge le caractère.',
        tagline: 'Courir pour montrer la voie.',
        cols3: [{ h: 'Son sport', t: 'Le trail, sur les sentiers du Nord-Cotentin.' }, { h: 'Sa force', t: 'Le talent et l’ambition.' }, { h: 'Son moteur', t: 'Devenir un modèle pour son frère.' }] }),
      // ---------- Le territoire ----------
      P({ id: 'retro', sec: 'Le territoire', kind: 'retro', rubric: 'Rétro', title: 'Il y a dix ans, le Tour dans la Manche', band: 'Il y a dix ans', script: 'juillet 2016 : trois jours, deux maillots jaunes', thumb: B('56c5699f8f042372def6ef4a6c5ca373'),
        lead: 'Début juillet 2016, la Grande Boucle s’élance de la Manche. Trois étapes, du Mont-Saint-Michel à Granville, et une arrivée en montée au-dessus de Cherbourg qui fait passer le maillot jaune d’épaules en épaules.',
        timeline: [
          { d: 'Samedi 2 juillet', h: 'Mont-Saint-Michel → Utah Beach', km: '188 km', t: 'Grand départ au pied du Mont. Mark Cavendish gagne au sprint à Sainte-Marie-du-Mont et endosse le premier maillot jaune de sa carrière.' },
          { d: 'Dimanche 3 juillet', h: 'Saint-Lô → Cherbourg-en-Cotentin', km: '183 km', t: 'Arrivée en côte après la Glacerie. Peter Sagan, champion du monde en titre, s’impose devant Julian Alaphilippe et Alejandro Valverde, et prend le maillot jaune.' },
          { d: 'Lundi 4 juillet', h: 'Granville → Angers', km: '', t: 'Le peloton quitte la Manche par Granville. Nouveau sprint, nouvelle victoire de Mark Cavendish.' }],
        num: { big: '1,9 km', l: 'à 6,5 % de moyenne : la côte de la Glacerie, classée en 3e catégorie, juste avant l’arrivée à Cherbourg-en-Cotentin.' },
        paras: T(['Pour le Cotentin, c’était un rendez-vous rare : une arrivée d’étape du Tour de France, et un vainqueur en maillot arc-en-ciel de champion du monde.',
          'Dix ans plus tard, la côte de la Glacerie est toujours là. Et elle pique toujours autant les jambes de ceux qui la montent le dimanche matin.']),
        choc: { t: 'Il a suffi de cette petite côte de 1,9 km pour que le maillot jaune passe des épaules de Mark Cavendish à celles de Peter Sagan.', src: 'Source : Tour de France 2016, étapes 1 et 2 (Wikipédia)' } }),
      P({ id: 'rade', sec: 'Le territoire', rubric: 'Lieux de légende', title: 'La rade de Cherbourg', script: 'la plus grande rade artificielle du monde', img: B('37f0accd200070c08850e6289a7929b2'), imgCap: 'Illustration Casa Besports',
        paras: T(['Protégée par de longues digues bâties entre la fin du XVIIIe siècle et le XIXe siècle, la rade de Cherbourg est présentée comme la plus grande rade artificielle du monde.',
          'En 1786, Louis XVI se rend à Cherbourg pour assister à l’immersion de l’un des immenses cônes de bois destinés à construire la digue centrale.',
          'Au-dessus de la ville, le fort du Roule abrite aujourd’hui le musée de la Libération : en juin 1944, la prise du fort précède de peu la libération de Cherbourg, le 26 juin.']),
        aside: { h: 'Et le sport ?', t: 'Voile, aviron et nage en eau libre font de la rade un stade nautique à ciel ouvert.' },
        choc: { t: 'Le 10 avril 1912, le Titanic fait escale à Cherbourg moins de deux heures, en début de soirée. Les transbordeurs Nomadic et Traffic lui amènent plus de 270 passagers.', src: 'Source : escale du Titanic à Cherbourg (IrishCentral)' } }),
      P({ id: 'gatteville', sec: 'Le territoire', rubric: 'Lieux de légende', title: 'Gatteville et la Blanche-Nef', script: '75 mètres de lumière', img: B('f46b43bf0cb05c3fde4cba8ae7d9c8d5'), imgCap: 'Illustration Casa Besports',
        paras: T(['Allumé en 1835 à la pointe de Barfleur, le phare de Gatteville culmine à 75 mètres : c’est le deuxième plus haut phare de France.',
          'Au large, le 25 novembre 1120, la Blanche-Nef heurte un rocher et sombre. À bord se trouvait Guillaume Adelin, unique fils légitime du roi d’Angleterre Henri Ier. Sa mort ouvrira une longue crise de succession.',
          'Aujourd’hui, le site attire randonneurs et traileurs, qui longent le littoral du Val de Saire.']),
        choc: { t: '365 marches, une par jour de l’année, et 52 fenêtres : le phare de Gatteville a été construit comme un calendrier.', src: 'Source : Figaro Nautisme, « Phare de Gatteville, là-haut en Cotentin »' } }),
      P({ id: 'mont', sec: 'Le territoire', rubric: 'Lieux de légende', title: 'Le Mont-Saint-Michel', script: 'l’imprenable', img: B('56c5699f8f042372def6ef4a6c5ca373'), imgCap: 'Illustration Casa Besports',
        paras: T(['Selon la tradition, c’est Aubert, évêque d’Avranches, qui fonde en 708 un sanctuaire sur le mont, après des apparitions de l’archange saint Michel.',
          'Pendant la guerre de Cent Ans, la place forte résiste aux assauts anglais et ne sera jamais prise : le Mont devient un symbole de résistance.',
          'Le site est inscrit au patrimoine mondial de l’Unesco depuis 1979. Et pour les supporters de l’US Avranches, il reste la plus belle des toiles de fond.']),
        choc: { t: 'La baie connaît les plus grandes marées d’Europe continentale : jusqu’à 15 mètres d’écart entre la basse et la pleine mer.', src: 'Source : France.fr, « 6 mystères qui entourent le Mont-Saint-Michel »' } }),
      // ---------- La pause ----------
      P({ id: 'forme', sec: 'La pause', rubric: 'En forme', title: 'Reprise et assiette', script: 'les bons réflexes', drop: false, img: B('66c390103494d9a28a5f34e10524881c'), imgCap: 'Les joueuses du RCMN',
        kicker: 'Repères simples pour les sportifs amateurs. Ces conseils généraux ne remplacent pas l’avis d’un professionnel de santé.',
        paras: T(['Progressivité : augmentez le volume d’entraînement par paliers plutôt que de reprendre au rythme de la fin de saison.',
          'Échauffement : dix à quinze minutes d’activation, de mobilité articulaire et d’accélérations progressives avant chaque séance.',
          'Sommeil et hydratation : les deux piliers de la récupération, souvent négligés.',
          'Avant le match : un repas riche en glucides complexes, environ trois heures avant le coup d’envoi. Après : glucides et protéines dans l’heure qui suit.',
          'Écoute du corps : une douleur qui persiste au-delà de quelques jours mérite l’avis d’un professionnel.']),
        cols3: [{ h: 'Avant', t: 'Glucides complexes, 3 h avant.' }, { h: 'Pendant', t: 'De petites gorgées, régulièrement.' }, { h: 'Après', t: 'Glucides et protéines, puis un vrai repas.' }] }),
      P({ id: 'lexique', sec: 'La pause', kind: 'lexique', rubric: 'Le lexique', title: 'Le lexique du bord de terrain', script: 'pour briller à la buvette', glyph: 'Aa',
        lead: 'Dix mots entendus le week-end, de la main courante à la tribune. Une définition chacun, et plus d’excuse pour hocher la tête sans comprendre.',
        entries: [
          { w: 'Caviar', s: 'Football', d: 'Une passe parfaite, servie sur un plateau : il ne reste qu’à marquer.' },
          { w: 'Lucarne', s: 'Football', d: 'L’angle entre la barre et le poteau. Le but qu’on refait dix fois en rentrant.' },
          { w: 'Panenka', s: 'Football', d: 'Un penalty tiré en cloche, plein centre, pendant que le gardien plonge. Du nom d’Antonín Panenka, qui l’a tenté en finale de l’Euro 1976.' },
          { w: 'Petit pont', s: 'Football', d: 'Le ballon passe entre les jambes de l’adversaire. Effet garanti, amitié parfois en danger.' },
          { w: 'Chistera', s: 'Rugby', d: 'Une passe acrobatique en arc de cercle, d’un revers de main, comme le gant d’osier de la pelote basque qui lui donne son nom.' },
          { w: 'Cadrage-débordement', s: 'Rugby', d: 'Fixer son vis-à-vis vers l’intérieur, puis le déborder par l’extérieur. Un classique des trois-quarts.' },
          { w: 'Alley-oop', s: 'Basket', d: 'Une passe lobée près du cercle, un coéquipier qui saute, attrape et marque dans la foulée.' },
          { w: 'Buzzer-beater', s: 'Basket', d: 'Le panier marqué sur la sirène. Le chrono affiche zéro, la salle explose.' },
          { w: 'Bonnet rouge', s: 'Water-polo', d: 'Celui du gardien de but : en water-polo, c’est la couleur qui le distingue de ses partenaires.' },
          { w: 'Troisième mi-temps', s: 'Tous sports', d: 'Après le match, autour d’un verre ou d’un repas : le moment où l’on refait la rencontre. Le rugby en a fait une institution.' }] }),
      P({ id: 'agenda', sec: 'La pause', kind: 'agenda', thumb: B('5cd343902a0b6d6a654108dee90d6fc3'), rubric: 'Avant le coup d’envoi', title: 'Avant le coup d’envoi', script: 'les rendez-vous à ne pas manquer', sub: 'Le prochain week-end sportif dans le Cotentin',
        top: { sport: 'Football · Coupe de France', home: 'ES Pointe-Hague', away: 'US Avranches', when: '[DATE ET HEURE]', where: 'Beaumont-Hague', note: 'Un 4e tour de Coupe de France pour les 30 ans du club.' },
        rows: [{ img: B('33cc6fbd406b8554971d61a0887d4a76'), sport: 'Football', match: 'AS Tourlaville – FCEH', when: 'Dim. 15 h', where: 'Tourlaville', note: 'Régional 2 (démo)' }, { img: B('824fb1ca8687d16522c2ba8f05d66086'), sport: 'Football', match: 'SC Douve Divette – UC Briquebec', when: 'Dim. 15 h', where: 'Tollevast', note: 'Régional 2 (démo)' },
          { img: B('183faa9bf4b22beda6d2cb41e6b91225'), sport: 'Basket', match: 'UST Basket – La Valognaise', when: 'Sam. 20 h 30', where: 'Équeurdreville', note: 'Championnat (démo)' }, { img: B('38c25d93ed37833c9d08d0a1d75de3f1'), sport: 'Water-polo', match: 'Carentan – Les Redoutables', when: 'Sam. 19 h', where: 'Carentan', note: 'Coupe de la Manche (démo)' }],
        table: [['1', 'FCEH', '9'], ['2', 'AS Tourlaville', '7'], ['3', 'CS Carentan', '5'], ['4', 'Agneaux FC', '4'], ['5', 'US Côte des Isles', '3']].map(([r, t, p]) => ({ r, t, p })),
        note: 'Un week-end 100 % Cotentin, sur tous les terrains !' }),
      P({ id: 'boutique', sec: 'La pause', rubric: 'La boutique', title: 'Cherwood × Casa', script: 'l’atelier qui habille le Cotentin', img: B('981e82bbbb0f7a9367c97e4c848c2fc6'), imgCap: 'Hoodie « Le Roule »', tilt: true, strip: [{ src: B('b248d9f3a2edcd1758c3805be91a57a2'), cap: 'Sweat « La Presqu’île »' }, { src: B('2c48f7132b968b70be1c7d701dc4a9d6'), cap: 'T-shirt « … du ballon »' }, { src: B('b75f47de93c1cb54bec627f5067d8110'), cap: 'Hoodie « Cotentin Sport Club »' }],
        kicker: 'Une marque cherbourgeoise née en 2017, partenaire de la boutique Casa Besports.',
        paras: T(['Fondée en 2017, Cherwood propose des collections inspirées de la Normandie, avec une démarche écologique et éthique. Ses t-shirts identitaires affichent le nom des habitants : Cherbourgeois, Saint-Lois, Caennais…',
          'Les vêtements sont dessinés dans le centre-ville de Cherbourg, où un atelier réalise le flocage et la broderie. Ses motifs racontent le territoire, de la statue de Napoléon à la Montagne du Roule. Avec Casa Besports, la capsule revisite ces codes pour les sportifs : hoodie « Le Roule », sweat « La Presqu’île », t-shirt « … du ballon » personnalisable et hoodie Cotentin Sport Club.']),
        cols3: [{ h: 'Fabriqué', t: 'Dessiné et brodé à Cherbourg.' }, { h: 'Personnalisé', t: 'Votre ville, votre club, votre numéro.' }, { h: 'Retrait', t: 'Gratuit en boutique Cherwood.' }] }),
      P({ id: 'humeur', sec: 'La pause', kind: 'humeur', rubric: 'L’humeur', title: 'La page qui ne sert à rien', script: 'mais qu’on lit en premier', glyph: '↑↓',
        baro: [{ dir: 'up', h: 'La Hague', t: 'Un 4e tour de Coupe de France à domicile pour les 30 ans du club. Tribune pleine attendue.' },
          { dir: 'up', h: 'Les maillots oranges', t: 'Les bénévoles du Tournoi international de basket, impeccables tout le week-end.' },
          { dir: 'flat', h: 'Le vent', t: 'Présent à tous les matchs, sur tous les terrains. Jamais suspendu.' },
          { dir: 'down', h: 'Les vestiaires en novembre', t: 'L’eau chaude, cette légende que l’on se transmet de saison en saison.' }],
        clT: 'Le classement qui ne sert à rien', clSub: 'Les cinq bruits du dimanche au bord du terrain',
        classement: T(['Les crampons qui claquent sur le béton du couloir.', '« On se parle ! », crié par quelqu’un qui ne parle à personne.', 'La sono de la buvette qui grésille pendant l’annonce des équipes.', 'Le ballon qui finit dans le jardin du voisin. Encore.', 'Le vent. Toujours le vent.']) }),
      P({ id: 'quiz', sec: 'La pause', kind: 'quiz', thumb: B('f46b43bf0cb05c3fde4cba8ae7d9c8d5'), rubric: 'Jeux', title: 'Le quiz du Cotentin', script: 'dix questions, zéro triche', kicker: 'Testez votre culture sportive et locale, détails chocs compris. Solutions en dernière page.' }),
      P({ id: 'partenaires', sec: 'La pause', kind: 'ads', thumb: B('0855c8136dcdda770cb476333ba7ad46'), rubric: 'Partenaires', title: 'Ils soutiennent le sport d’ici', script: 'avantages lecteurs', kicker: 'Avantages réservés aux abonnés BE+ et aux lecteurs de la Gazette. OlistO est un partenaire réel ; les autres annonceurs sont fictifs.' }),
      P({ id: 'back', sec: 'La pause', kind: 'back', rubric: 'Dernière page', title: 'Make it happen', script: 'ici, le sport a une histoire', img: B('bae1d2ac6cb6529aa1e99e023df405ff'),
        solutions: 'Solutions du quiz : 1. 75 mètres · 2. 1120 · 3. Le Titanic · 4. 708 · 5. 8-0 · 6. 30 ans · 7. 2017 · 8. Jacques Prévert · 9. 2012 · 10. Peter Sagan.',
        ours: 'La Gazette du Cotentin est éditée par Casa Besports, média indépendant du sport local fondé en 2024. Numéro d’essai : contenus de démonstration, annonceurs fictifs, photo-illustrations signalées comme telles. Les détails chocs sont vérifiés et sourcés.' })
    ];
    // Le numéro en cours : couverture + sommaire + pages de contenus/gazette.js (ou de l'espace administrateur)
    const custom = (Array.isArray(window.CASA_GAZETTE) ? window.CASA_GAZETTE : []).filter((p) => p && p.title && (!p.brouillon || window.CASA_APERCU)).map((p, i) => P(Object.assign({ id: 'p' + (i + 1), kind: 'article', sec: 'À la une' }, p, { paras: (p.paras || []).map((x) => (typeof x === 'string' ? { t: x } : x)) })));
    const pages = [demoPages[0], Object.assign({}, demoPages[1], { script: custom.length ? custom.length + (custom.length > 1 ? ' pages' : ' page') + ' à lire' : 'les pages arrivent bientôt' })].concat(custom);
    // Typographie française : espace insécable avant ? ! : ; » et après « (pas de ponctuation orpheline en début de ligne)
    const fr = (v) => typeof v === 'string' ? (/^(assets\/|data:|\/_blob\/)/.test(v) ? v : v.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/(\d) (\d{3})(?!\d)/g, '$1\u00a0$2')) : Array.isArray(v) ? v.map(fr) : v && typeof v === 'object' ? Object.keys(v).reduce((o, k) => { o[k] = fr(v[k]); return o; }, {}) : v;
    pages.forEach((p, i) => { Object.keys(p).forEach((k) => { p[k] = fr(p[k]); }); p.n = String(i + 1).padStart(2, '0'); p.i = i; });
    const idx = (id) => Math.max(0, pages.findIndex((p) => p.id === id));
    const quizImgs = ['f46b43bf0cb05c3fde4cba8ae7d9c8d5', 'f46b43bf0cb05c3fde4cba8ae7d9c8d5', '47cc1f566d64d7869adcd6c21cdf47bf', '56c5699f8f042372def6ef4a6c5ca373', 'e6132a6993a0d040085ac66b6f46cf6e', '5cd343902a0b6d6a654108dee90d6fc3', '2c48f7132b968b70be1c7d701dc4a9d6', '68220997b900b01cc4ef65a2529b0ff1', 'c385b1324c6ffa4e23d8af37ea839381', '37f0accd200070c08850e6289a7929b2'].map(B);
    const quiz = [
      ['Quelle est la hauteur du phare de Gatteville ?', ['52 m', '75 m', '96 m'], 1],
      ['En quelle année la Blanche-Nef sombre-t-elle au large de Barfleur ?', ['1066', '1120', '1204'], 1],
      ['Quel paquebot fait escale à Cherbourg le 10 avril 1912 ?', ['Le Normandie', 'Le Titanic', 'Le France'], 1],
      ['Selon la tradition, en quelle année le sanctuaire du Mont-Saint-Michel est-il fondé ?', ['708', '966', '1023'], 0],
      ['Score de AS Cherbourg – ASTDV B ?', ['3-1', '5-1', '8-0'], 2],
      ['Quel anniversaire fête l’ES Pointe-Hague ?', ['20 ans', '30 ans', '50 ans'], 1],
      ['En quelle année Cherwood a-t-elle été fondée ?', ['2012', '2017', '2021'], 1],
      ['Quel poète a vécu ses dernières années à Omonville-la-Petite ?', ['Jacques Prévert', 'Victor Hugo', 'Paul Éluard'], 0],
      ['En quelle année l’US Quevilly, club de National, a-t-il joué la finale de la Coupe de France ?', ['2002', '2012', '2022'], 1],
      ['Qui a pris le maillot jaune à Cherbourg-en-Cotentin en 2016 ?', ['Mark Cavendish', 'Peter Sagan', 'Julian Alaphilippe'], 1]
    ];
    quiz.forEach((q) => { q[0] = fr(q[0]); q[1] = fr(q[1]); });
    const strip = pages.slice(2, 8).map((p) => p.i);
    const secs = ['À la une', 'Le terrain', 'Les gens', 'Le territoire', 'La pause'];
    this._g = { pages, quiz, strip, quizImgs, secs, idx };
    return this._g;
  }



  // Liseuse : aller à une page (bornée) et remonter en haut de la page
  gzGo(i) {
    const n = this.gazette().pages.length; const p = Math.max(0, Math.min(n - 1, i | 0));
    this.setState({ page: p, readerOpen: true });
    const top = () => { try { const sc = document.getElementById('gz-scroll'); if (sc) sc.scrollTop = 0; } catch (e) { /* liseuse fermée */ } };
    top(); try { (window.requestAnimationFrame || setTimeout)(top); } catch (e) { /* facultatif */ }
  }

  // ---------- rédaction : enregistrement en ligne (supabase/redaction.sql) ----------
  // Chaque changement de la liste des articles (écriture, statut, suppression) est envoyé à Supabase
  // quelques instants plus tard. Supabase ne renvoie à chacun QUE ses propres articles (l'administrateur voit tout)
  // et refuse toute action non autorisée : publier sans être administrateur, toucher à l'article d'un autre…
  setState(patch, cb) {
    // Ouvrir la connexion / création de compte ferme d'abord le panneau « Plus » (☰) : sinon la fenêtre
    // de connexion restait cachée derrière le panneau et il fallait le fermer à la main.
    if (patch && typeof patch === 'object' && patch.loginOpen === true && (this.state.menuOpen || this.state.moreOpen)) patch = Object.assign({}, patch, { menuOpen: false, moreOpen: false });
    super.setState(patch, cb);
    // Statistiques d'audience anonymes (js/audience.js) : écran affiché, article lu, vidéo lancée
    try { if (window.CasaAudience) window.CasaAudience.etat(this.state); } catch (e) {}
    if (patch && typeof patch === 'object' && Object.prototype.hasOwnProperty.call(patch, 'posts') && !this._rxApplying) this.rxQueue();
  }
  rxApi() { const A = window.CasaAuth; return A && A.on && A.redacListe ? A : null; }
  rxRow(p) {
    const contenu = Object.assign({}, p); delete contenu.authorId;
    let en_ligne = null, publier_le = null;
    if (p.online) en_ligne = Object.assign({}, p.online, { id: p.id, author: p.author || '' });
    else if (p.status === 'scheduled' && p.schedule && typeof CasaRedac !== 'undefined') {
      const d = new Date(p.schedule);
      if (!isNaN(d)) { publier_le = d.toISOString(); en_ligne = Object.assign(CasaRedac.snapOf(p), { at: publier_le, id: p.id, author: p.author || '' }); }
    }
    return { id: p.id, auteur_nom: p.author || null, statut: p.status || 'draft', contenu, en_ligne, publier_le };
  }
  rxQueue() {
    if (!this._rxLoaded || !this.rxApi()) return;
    clearTimeout(this._rxT); this._rxT = setTimeout(() => this.rxFlush(), 1200);
  }
  rxFlush() {
    const A = this.rxApi(); if (!A || !this._rxLoaded || !this.state.loggedIn) return;
    if (this._rxBusy) { this._rxAgain = true; return; }
    const saved = this._rxSaved || {}; const posts = this.state.posts || []; const cur = {};
    posts.forEach((p) => { cur[p.id] = JSON.stringify(this.rxRow(p)); });
    const ups = posts.filter((p) => cur[p.id] !== saved[p.id]);
    const dels = Object.keys(saved).filter((id) => !(id in cur));
    if (!ups.length && !dels.length) return;
    this._rxBusy = true; const errs = [];
    let chain = Promise.resolve();
    ups.forEach((p) => {
      const row = JSON.parse(cur[p.id]);
      // Ne pas écraser le brouillon ouvert en parallèle par un autre administrateur.
      const send = p.source === 'actualites' && !Object.prototype.hasOwnProperty.call(saved, p.id) ? A.redacCreerRevision : A.redacEnregistrer;
      chain = chain.then(() => send(row).then(() => { saved[p.id] = cur[p.id]; }, (e) => errs.push(e.message)));
    });
    dels.forEach((id) => { chain = chain.then(() => A.redacSupprimer(id).then((ok) => { if (ok) delete saved[id]; else errs.push('suppression refusée'); }, (e) => errs.push(e.message))); });
    chain.then(() => {
      this._rxBusy = false; this._rxSaved = saved;
      if (errs.length) { this.say('Rédaction : action refusée par le serveur (' + errs[0] + '). Liste rechargée.'); this.rxLoad(); return; }
      super.setState({ rxSavedAt: new Date().toISOString() });
      if (this._rxAgain) { this._rxAgain = false; this.rxQueue(); }
    });
  }
  rxLoad() {
    const A = this.rxApi(); if (!A || !this.state.loggedIn || !this.state.role) return;
    A.redacListe().then((rows) => {
      if (!this.state.loggedIn) return;
      const saved = {};
      const fromSrv = (rows || []).map((r) => {
        const p = Object.assign({ log: [], clubs: [], title: '', dek: '', body: '', alt: '', tag: '', sport: 'Autre', img: '', schedule: '' }, r.contenu || {}, { id: r.id, status: r.statut, authorId: r.auteur_id });
        if (!p.author) p.author = r.auteur_nom || '';
        saved[r.id] = JSON.stringify(this.rxRow(p)); return p;
      });
      const ids = new Set(fromSrv.map((p) => p.id)); const prev = this._rxSaved || {};
      // articles commencés avant le chargement (ou avant le lancement du script SQL) : on les garde et on les enregistre
      const localOnly = (this.state.posts || []).filter((p) => !ids.has(p.id) && !(p.id in prev));
      this._rxSaved = saved; this._rxLoaded = true;
      this._rxApplying = true; this.setState({ posts: localOnly.concat(fromSrv), rxSrv: 'ok' }); this._rxApplying = false;
      if (localOnly.length) this.rxQueue();
    }, (e) => this.setState({ rxSrv: /redaction_articles|schema cache|does not exist|relation/i.test(e.message || '') ? 'sql' : 'erreur', rxSrvMsg: e.message || '' }));
  }
  rxReset() { clearTimeout(this._rxT); this._rxSaved = null; this._rxLoaded = false; this._rxApplying = true; this.setState({ posts: null, rxSrv: null }); this._rxApplying = false; }
  rxLoadPublic() {
    const A = this.rxApi(); if (!A || !A.articlesEnLigne) return;
    A.articlesEnLigne().then((rows) => this.setState({ rxPublic: rows.filter((r) => r && r.article).map((r) => Object.assign({ clubs: [], body: '', dek: '', title: '' }, r.article, { id: r.id, status: 'published', online: Object.assign({}, r.article, { at: r.article.at || r.publie_le }) })) }), () => {});
  }
  // Supprimer un article de la rédaction : l'auteur ses brouillons jamais publiés, l'administrateur tout
  rxCanDelete(p) {
    if (!p || !p.id || (p.source === 'actualites' && p.online)) return false;
    if (this.state.role === 'admin') return true;
    return this.rxMine(p) && ['draft', 'corrections', 'rejected'].indexOf(p.status) >= 0 && !p.online;
  }
  rxMine(p) { const u = window.CasaAuth && window.CasaAuth.user; return p.authorId && u ? p.authorId === u.id : p.author === this.me().name; }
  rxDelete(p) {
    if (!this.rxCanDelete(p)) { this.say('Seuls vos brouillons non publiés peuvent être supprimés'); return; }
    if (this.state.rxDelSure !== p.id) { this.setState({ rxDelSure: p.id }); clearTimeout(this._rxDelT); this._rxDelT = setTimeout(() => { if (this.state.rxDelSure === p.id) this.setState({ rxDelSure: null }); }, 6000); return; }
    const posts = this.posts().filter((x) => x.id !== p.id);
    this.setState({ posts, rxDelSure: null, studioTab: this.state.studioTab === 'edit' && this.state.editId === p.id ? 'list' : this.state.studioTab, editId: this.state.editId === p.id ? null : this.state.editId });
    this.say(p.online ? 'Article supprimé et retiré du site' : 'Brouillon supprimé');
  }

  // ---------- rédaction : utilitaires ----------
  posts() { return this.state.posts || (window.CB_SERVER ? [] : this.more().seedPosts); }
  rxEditActualite(id) {
    const s = this.state;
    if (s.role !== 'admin') return;
    if (!this._rxLoaded && this.rxApi()) { this.say('La rédaction se charge. Réessayez dans un instant.'); return; }
    const posts = this.posts();
    if (!posts.some((p) => p.id === id)) {
      const a = this.data().articles.find((x) => x.id === id && !x.brouillon && (!x.publierLe || new Date(x.publierLe) <= new Date()));
      if (!a) return;
      // Les données source restent inchangées tant que la révision n’est pas republiée.
      const fr = ((typeof window !== 'undefined' && window.CASA_ARTICLES) || []).find((x) => x && x.id === id) || a;
      const at = new Date().toISOString(), who = this.me().name;
      const p = {
        id, source: 'actualites', status: 'draft', updated: 'à l’instant', updatedAt: at, schedule: '',
        author: fr.author || a.author || 'La rédaction', title: fr.title || a.title, dek: fr.dek || '',
        body: fr.body || '', img: fr.img || a.img || '', alt: fr.alt || a.alt || '', tag: fr.tag || '',
        sport: fr.sport || a.sport || 'Autre', clubs: Array.isArray(fr.clubs) ? fr.clubs.slice() : [],
        premium: !!fr.premium, type: fr.type || 'article', printTitle: fr.printTitle || '',
        video: fr.video || null, partage: fr.partage, related: fr.related || [],
        log: [{ who, when: 'à l’instant', at, what: 'Révision créée depuis Actualités.' }]
      };
      if (typeof CasaRedac !== 'undefined') p.versions = CasaRedac.addVersion(p, who, 'Révision créée depuis Actualités');
      this.setState({ posts: [p].concat(posts) });
    }
    this.go('studio', { studioTab: 'edit', editId: id, edMode: 'write', reviewNote: '', aiOutKind: null, formError: '' });
  }
  setPost(id, patch, logLine) {
    const who = this.me().name; const at = new Date().toISOString();
    const R = typeof CasaRedac !== 'undefined' ? CasaRedac : null;
    const posts = this.posts().map((p) => {
      if (p.id !== id) return p;
      const n = Object.assign({}, p, patch, { updated: 'à l’instant', updatedAt: at, log: logLine ? (p.log || []).concat([{ who, when: 'à l’instant', at, what: logLine }]) : p.log });
      if (R && logLine) n.versions = R.addVersion(n, who, logLine.replace(/\.$/, ''));
      if (R && patch.status === 'published') n.online = Object.assign(R.snapOf(n), n.source === 'actualites' ? { sourceArticle: 'actualites' } : {}, { at: p.online && p.online.at || at, modifieLe: at });
      return n;
    });
    this.setState({ posts });
  }
  rxGuard(action, p, proceed) {
    if (typeof CasaRedac === 'undefined') { proceed(''); return; }
    const isAdmin = this.state.role === 'admin';
    const ctx = { isAdmin, staffRole: isAdmin ? 'admin' : (this.state.staffRole || 'redacteur'), checksOf: (x) => this.checksOf(x) };
    CasaRedac.guard(this, ctx, CasaRedac.data(this), action, p, proceed);
  }
  me() {
    const r = this.state.role;
    if (r === 'admin') { const n = this.state.name.trim() || 'Administrateur principal'; return { name: n, first: n.split(' ')[0], role: 'admin', roleLabel: 'Administrateur principal · validation et publication' }; }
    if (r === 'writer') { const n = this.state.name.trim() || 'Rédaction'; return { name: n, first: n.split(' ')[0], role: 'writer', roleLabel: 'Rédaction · écriture et soumission' }; }
    if (r === 'club') { const cl = this.data().clubs.find((c) => c.id === this.state.clubRoleId) || this.data().clubs[0] || { name: 'club' }; return { name: 'Correspondant ' + cl.name, first: 'Correspondant', role: 'club', roleLabel: 'Correspondant de club · ' + cl.name }; }
    return { name: 'Visiteur', first: 'Visiteur', role: null, roleLabel: '' };
  }
  blocksOf(body, galleryAtEnd = false, dossiers = false) {
    const out = [];
    (body || '').split(/\n\s*\n/).forEach((chunk) => {
      const lines = chunk.split('\n').map((l) => l.trim()).filter(Boolean);
      lines.forEach((l, i) => {
        const clean = (t) => t.replace(/\*\*(.+?)\*\*/g, '$1').replace(/\*(.+?)\*/g, '$1');
        const im = l.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
        if (im) out.push({ t: clean(im[1]), src: im[2], isImg: true, isH: false, isP: false, isQ: false, isL: false });
        else if (/^##\s+/.test(l)) out.push({ t: clean(l.replace(/^##\s+/, '')), isH: true, isP: false, isQ: false, isL: false });
        else if (/^>\s*/.test(l)) out.push({ t: clean(l.replace(/^>\s*/, '')), isQ: true, isP: false, isH: false, isL: false });
        else if (/^[-•]\s+/.test(l)) out.push({ t: clean(l.replace(/^[-•]\s+/, '')), isL: true, isP: false, isH: false, isQ: false });
        else {
          const last = out[out.length - 1];
          if (i > 0 && last && last.isP) last.t += ' ' + clean(l); else out.push({ t: clean(l), isP: true, isH: false, isQ: false, isL: false });
        }
      });
    });
    out.forEach((b) => { b.cls = ''; }); const p1 = out.find((b) => b.isP); if (p1) p1.cls = 'art-p1';
    if (galleryAtEnd) {
      let start = out.length;
      while (start && out[start - 1].isImg) start--;
      if (out.length - start > 1) {
        const count = out.length - start;
        const gallery = out.splice(start).map((photo, i) => Object.assign({}, photo, {
          position: (i + 1) + ' / ' + count, pose: i === 0 ? 'active' : i === 1 ? 'next' : 'away'
        }));
        const counter = (i) => String(i + 1).padStart(2, '0') + ' / ' + String(count).padStart(2, '0');
        const indexOf = (track) => {
          const center = track.scrollLeft + track.clientWidth / 2;
          let best = Infinity, active = 0;
          Array.from(track.children).forEach((slide, i) => {
            const distance = Math.abs(slide.offsetLeft + slide.offsetWidth / 2 - center);
            if (distance < best) { best = distance; active = i; }
          });
          return active;
        };
        const sync = (event) => {
          const track = event.currentTarget;
          if (!track.clientWidth) return;
          const i = indexOf(track), section = track.closest('.art-gallery');
          if (track.dataset.active === String(i)) return;
          track.dataset.active = String(i);
          Array.from(track.children).forEach((slide, n) => {
            slide.dataset.pose = n === i ? 'active' : n === i - 1 ? 'previous' : n === i + 1 ? 'next' : 'away';
          });
          section.querySelector('.art-gallery-position').textContent = counter(i);
          section.querySelector('.art-gallery-caption').textContent = gallery[i].t;
        };
        const move = (event, step) => {
          const track = event.currentTarget.closest('.art-gallery').querySelector('.art-gallery-track');
          if (!track.clientWidth) return;
          const active = indexOf(track);
          const next = step === 'first' ? 0 : step === 'last' ? count - 1 : (active + step + count) % count;
          const slide = track.children[next];
          const left = slide.offsetLeft + (slide.offsetWidth - track.clientWidth) / 2;
          const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          track.scrollTo({ left, behavior: reduce || Math.abs(next - active) > 1 ? 'instant' : 'smooth' });
        };
        out.push({ isGallery: true, gallery, galleryId: gallery.map((photo) => photo.src.length + ':' + photo.src.slice(-24)).join('|'), firstCaption: gallery[0].t, counter: counter(0), sync,
          previous: (e) => move(e, -1), next: (e) => move(e, 1), key: (e) => {
            const steps = { ArrowLeft: -1, ArrowRight: 1, Home: 'first', End: 'last' };
            if (e.target !== e.currentTarget || !Object.prototype.hasOwnProperty.call(steps, e.key)) return;
            e.preventDefault(); move(e, steps[e.key]);
          }
        });
      }
    }
    return this.dataBlocks(out, dossiers);
  }
  // Visuels chiffrés (cartes data, graphiques, tableaux) : numérotés « Chiffre 1, 2… » ; ceux qui se suivent
  // sont réunis dans un « Dossier chiffré » à faire glisser, pour ne pas empiler les cartes les unes sous les autres.
  // Sur téléphone, « Agrandir » ouvre la carte en grand (cbZoom). Les photos restent à part.
  dataBlocks(out, dossiers) {
    const interactif = (b) => /#(graphique|tableau)=/.test(b.src || '');
    const estData = (b) => !!(b && b.isImg && !/#video=/.test(b.src || '') && (interactif(b) || /\.(png|svg)(?:[?#]|$)|^data:image\/(png|svg)/i.test(b.src || '') ||
      /graphique|tableau|chiffr|statisti|classement|bilan|courbe|histogramme|frise|sc[ée]nario|comparaison|data/i.test(b.t || '') || /#data\b/.test(b.src || '')));
    let n = 0;
    out.forEach((b) => { b.zoom = cbZoom; b.isData = estData(b); b.kLabel = b.isData ? 'Chiffre ' + (++n) : ''; });
    const res = [];
    for (let i = 0; i < out.length; i++) {
      const b = out[i];
      if (dossiers && b.isData && !interactif(b) && estData(out[i + 1]) && !interactif(out[i + 1])) {
        const items = [b];
        while (estData(out[i + 1]) && !interactif(out[i + 1])) items.push(out[++i]);
        const total = items.length;
        const actif = (track) => Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
        const aller = (e, pas) => {
          const track = e.currentTarget.closest('.art-dossier').querySelector('.art-dossier-track');
          const k = (actif(track) + pas + total) % total;
          track.scrollTo({ left: k * track.clientWidth, behavior: 'smooth' });
        };
        res.push({ isDossier: true, items, dossierId: items.map((x) => x.src.length + ':' + x.src.slice(-24)).join('|'), counter: '1 / ' + total,
          sync: (e) => { const track = e.currentTarget, k = actif(track); const c = track.closest('.art-dossier').querySelector('.art-dossier-n'); if (c) c.textContent = (k + 1) + ' / ' + total; },
          previous: (e) => aller(e, -1), next: (e) => aller(e, 1),
          zoom: (e) => { const track = e.currentTarget.closest('.art-dossier').querySelector('.art-dossier-track'); const im = track.children[actif(track)] && track.children[actif(track)].querySelector('img'); if (im) cbZoomImg(im); } });
      } else res.push(b);
    }
    if (!dossiers) return res;
    // Grand écran : les chiffres vont dans une colonne à droite, à hauteur du passage qu'ils illustrent. Chaque visuel
    // chiffré est donc aussi placé avant les paragraphes qui le précèdent (copie « vis-avant », affichée seulement en
    // grand écran) ; la place d'origine (« vis-apres ») sert sur téléphone, tablette et petit ordinateur.
    const final = []; let debut = 0;
    res.forEach((b) => {
      const estChiffre = b.isDossier || b.isData;
      if (!(b.isP || b.isL || estChiffre)) debut = final.length + 1;
      if (estChiffre) {
        const copie = Object.assign({}, b, { pos: 'avant' });
        if (b.isDossier) copie.dossierId = b.dossierId + '|avant';
        b.pos = 'apres';
        final.splice(debut, 0, copie); debut++;
        final.push(b); debut = final.length;
        return;
      }
      b.pos = b.pos || '';
      final.push(b);
    });
    return final;
  }
  textOf(body) { return (body || '').replace(/^!\[[^\]]*\]\([^)]*\)\s*$/gm, '').replace(/^##\s+|^>\s*|^[-•]\s+/gm, '').replace(/\*\*/g, ''); }
  sentences(t) { return (t || '').replace(/\n+/g, ' ').split(/(?<=[.!?…])\s+/).map((x) => x.trim()).filter((x) => x.length > 1); }
  checksOf(p) {
    const words = this.textOf(p.body).split(/\s+/).filter(Boolean).length;
    const longS = this.sentences(this.textOf(p.body)).filter((x) => x.split(/\s+/).length > 35);
    const c = [
      [p.title.length >= 20 && p.title.length <= 80, 'Titre entre 20 et 80 caractères'],
      [p.dek.length >= 60, 'Chapeau d’au moins 60 caractères'],
      [words >= 150, 'Au moins 150 mots (' + words + ')'],
      [!!p.img && p.alt.trim().length >= 10, 'Image de une avec texte alternatif'],
      [/^##\s+/m.test(p.body), 'Au moins un intertitre'],
      [longS.length === 0, longS.length ? longS.length + ' phrase(s) de plus de 35 mots' : 'Pas de phrase trop longue'],
      [!!p.sport && !!p.tag.trim(), 'Discipline et rubrique renseignées'],
      [p.clubs.length > 0, 'Au moins un club lié']
    ];
    const ok = c.filter((x) => x[0]).length;
    return { words, list: c.map(([v, label]) => ({ label, icon: v ? '✓' : '!', color: v ? '#18705f' : '#b0202e' })), score: Math.round(ok / c.length * 100) };
  }

  // ---------- Casa IA : moteur intégré ----------
  aiPush(msg) { this.setState({ aiMsgs: this.state.aiMsgs.concat([msg]) }); }
  aiAsk(text) {
    const t = (text || '').trim();
    if (!t) return;
    this.setState({ aiMsgs: this.state.aiMsgs.concat([{ role: 'user', text: t, actions: [] }]), aiInput: '', aiTyping: true });
    // Moteur intégré (js/app.js + js/casa-ia.js). Une réponse « pending » arrive plus tard : Wikipédia ou mode connecté.
    const local = () => {
      let r; try { r = this.aiRespond(t); } catch (e) { r = null; }
      if (r && r.pending && typeof r.pending.then === 'function') {
        r.pending.then((x) => { this.setState({ aiTyping: false }); this.aiPush({ role: 'bot', text: (x && x.text) || '…', actions: (x && x.actions) || [] }); });
        return;
      }
      this.setState({ aiTyping: false }); this.aiPush({ role: 'bot', text: (r && r.text) || '…', actions: (r && r.actions) || [] });
    };
    clearTimeout(this._ai);
    this._ai = setTimeout(local, 450);
  }
  aiRespond(raw) {
    const D = this.data(), X = this.more();
    const n = (x) => (x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const q = n(raw);
    const has = (re) => re.test(q);
    const act = (label, run) => ({ label, run });
    const eur = (v) => (v % 1 === 0 ? String(v) : v.toFixed(2).replace('.', ',')) + ' €';
    const sportOf = () => has(/basket/) ? 'Basketball' : has(/water|polo|redoutable/) ? 'Water-polo' : has(/rugby/) ? 'Rugby' : 'Football';
    const compName = (m) => ((X.comps[m.sport] || []).find((c) => c.id === m.comp) || { label: m.comp }).label;
    const score = (m) => (m.hs !== null && m.hs !== undefined) ? m.hs + '-' + m.as : (m.status === 'up' ? 'à venir' : 'score non communiqué');
    const name = this.state.name ? ' ' + this.state.name.split(' ')[0] : '';

    if (has(/^(bonjour|salut|hello|coucou|bonsoir|hey)\b/)) return { text: 'Bonjour' + name + ' ! Je suis Casa IA. Je peux vous donner les scores, conseiller une tenue, ouvrir la Gazette, raconter l’histoire des lieux du Cotentin ou vous guider dans le site.', actions: [act('Scores en direct', () => this.go('live', { dTab: 'live' })), act('Conseil boutique', () => this.aiAsk('Une tenue chill à moins de 60 €'))] };
    if (has(/\baide\b|que (peux|sais)|tu fais quoi|comment ca marche/)) return { text: 'Voici ce que je sais faire :\n• Casa Besports : notre histoire, le fondateur, BE+\n• Scores, résultats, agenda et classements par discipline, du département au national\n• Une équipe précise : « classement de Tourlaville », « prochain match de Saint-Lô »\n• Les niveaux de compétition, du département à l’international\n• Sport national et international, règles, histoire, athlètes (avec la source)\n• Conseils boutique et ajout au panier (« ajoute le hoodie signature en M »)\n• Abonnements BE+ et La Gazette, ouverture d’une page précise\n• Histoire des lieux du Cotentin\n• Infos clubs, joueurs et partenaires\n• Navigation : « emmène-moi à la boutique »', actions: [] };
    // Casa Besports, niveaux de compétition, FAQ, équipes et championnats des fédérations (js/casa-ia.js)
    if (typeof window !== 'undefined' && window.CasaIA) { const ia = window.CasaIA.avant(this, raw); if (ia) return ia; }

    if (has(/realite augmentee|\bar\b|compo|line ?up|composition|3d|selfie|photo supporter|application|appli/)) {
      if (has(/application|appli/) && !has(/compo|realite|3d/)) return { text: 'L’application Casa Besports réunit scores, Club House, Mon quotidien, la Gazette et les expériences en réalité augmentée. Elle s’installe sur l’écran d’accueil depuis le navigateur.', actions: [act('Découvrir l’application', () => this.go('app'))] };
      return { text: 'Proposez votre compo en réalité augmentée : système de jeu, noms des joueurs, capitaine, terrain posé sur votre table, puis publication au Club House.', actions: [act('Ma compo en AR', () => this.openAR('lineup')), act('Toutes les expériences', () => this.openAR('hub'))] };
    }
    // partenaire OlistO
    if (has(/olisto|credit|pret immo|emprunt|regroup|rachat de|assurance emprunteur|projet immobilier|immobilier|courtier|mensualite/)) return { text: 'Notre partenaire OlistO, réseau de courtage, accompagne les projets immobiliers, le regroupement de crédits et l’assurance emprunteur. Vous pouvez simuler une mensualité et votre taux d’endettement, puis demander à être rappelé.\nUn crédit vous engage et doit être remboursé. Vérifiez vos capacités de remboursement avant de vous engager.', actions: [act('Simuler avec OlistO', () => this.go('olisto'))] };
    // club house
    if (has(/discussion|\bchat\b|tchat|messagerie entre|message prive|groupe prive|huis clos|entre amis|reseau social/)) return { text: 'Les Discussions du Club House : le chat entre amis BE+. Rejoignez un groupe ouvert (par sport, par club), créez un groupe à huis clos sur invitation, ou écrivez en privé à un ami avec son numéro de membre. Réservé aux membres de 15 ans et plus.', actions: [act('Ouvrir les Discussions', () => this.go('clubhouse', { chTab: 'discussions' }))] };
    if (has(/club ?house|clubhouse|communaute|forum|annonce|benevol.*cherche|sondage|carte membre|mes points|fidelite|classement des membres|evenement|covoit/)) {
      if (has(/covoit/)) return { text: 'Le covoiturage pour les matchs se trouve au Club House, rubrique Annonces & entraide.', actions: [act('Voir les trajets', () => this.go('clubhouse', { chTab: 'annonces', chAdCat: 'Covoiturage' }))] };
      if (has(/annonce|benevol/)) return { text: 'Petites annonces du Club House : matériel, bénévolat, joueurs, stages et covoiturage.', actions: [act('Voir les annonces', () => this.go('clubhouse', { chTab: 'annonces' }))] };
      if (has(/evenement/)) { const ev = this.chData().events; return { text: 'Prochains rendez-vous du Club House :\n' + ev.map((e) => '• ' + e.title + ' — ' + e.date.split('-').reverse().slice(0, 2).join('/') + ' à ' + e.time).join('\n'), actions: [act('Voir le Club House', () => this.go('clubhouse', { chTab: 'fil' }))] }; }
      if (has(/point|carte|fidelite|classement/)) return { text: 'Vos points se gagnent en pronostiquant, en votant, en participant aux événements et en publiant. Ils déterminent votre niveau : Supporter, Fidèle, Ultra, Légende.', actions: [act('Ma carte membre', () => this.go('carte'))] };
      return { text: 'Le Club House réunit le fil de la communauté, les annonces et l’entraide, les événements, le classement des membres et votre carte de membre.', actions: [act('Entrer au Club House', () => this.go('clubhouse'))] };
    }
    // culture
    if (has(/culture|echappee|carnet de bord|musee|exposition|\bexpo\b|oeuvre|match du port|\bart\b|parcours|balade|visite|millet|theatre|trident|concours photo/)) {
      const CU = this.culture();
      if (has(/parcours|balade|courir|velo|randonn/)) return { text: 'Parcours sport & patrimoine :\n' + CU.routes.map((r) => '• ' + r.name + ' (' + r.sport + ', ' + r.area + ')').join('\n'), actions: [act('Voir les parcours', () => this.go('culture', { cuTab: 'parcours' }))] };
      if (has(/musee|visite|theatre|trident|millet|lieu|billet|reserv|cadeau|t-?shirt/)) return { text: 'Lieux de culture de la Manche (billetterie officielle et cadeau BE+ sur demande) :\n' + CU.venues.slice(0, 6).map((v) => '• ' + v.name + ' — ' + v.city).join('\n'), actions: [act('Voir les lieux', () => this.go('culture', { cuTab: 'lieux' }))] };
      return { text: 'La rubrique Les Échappées (ancienne page Culture) réunit les parcours sport, nature et patrimoine (Les Escales du Cotentin), votre carnet de bord BE+ et les lieux à visiter de la Manche, avec leur billetterie officielle. Après votre réservation, BE+ vous offre un t-shirt sur demande.', actions: [act('Voir les parcours', () => this.go('culture', { cuTab: 'parcours' })), act('Lieux et billetterie', () => this.go('culture', { cuTab: 'lieux' }))] };
    }
    // météo
    if (has(/meteo|quel temps|pluie|pleuvoir|vent|temperature|soleil|averse/)) {
      const cities = ['Cherbourg', 'Beaumont-Hague', 'Valognes', 'Barfleur', 'Barneville-Carteret', 'Carentan', 'Saint-Lo', 'Avranches'];
      const ci = cities.find((c) => q.includes(n(c).replace(/-/g, ' ').split(' ')[0]));
      const city = ci ? (ci === 'Saint-Lo' ? 'Saint-Lô' : ci) : this.state.wxCity || 'Cherbourg';
      const Wc = (this.state.wxLive || {})[city] || this.wxDemo(city);
      if (!Wc.live) { this.fetchWeather(city); return { text: 'Les prévisions pour ' + city + ' ne sont pas encore chargées. Réessayez dans un instant.', actions: [act('Ouvrir la météo', () => this.go('meteo'))] }; }
      const [lab] = this.wxIcon(Wc.cur.code); const d1 = Wc.days[1]; const [lab1] = this.wxIcon(d1.code);
      return { text: 'Météo à ' + city + (Wc.live ? '' : ' (estimation)') + ' : ' + lab.toLowerCase() + ', ' + Wc.cur.t + '°, vent ' + Wc.cur.wind + ' km/h.\nDemain : ' + lab1.toLowerCase() + ', ' + d1.min + '° à ' + d1.max + '°, pluie ' + d1.pp + ' %.', actions: [act('Prévisions détaillées', () => { this.setState({ wxCity: city }); this.go('meteo'); })] };
    }
    // espace privé
    const lm = q.match(/ajoute(?:r)?\s+(.+?)\s+(?:a|dans)\s+(?:ma|la|mes)\s+(?:liste\s+de\s+)?(courses|sac|taches|liste)/);
    if (lm) {
      if (!this.state.loggedIn) return { text: 'Connectez-vous pour utiliser vos listes personnelles.', actions: [act('Se connecter', () => this.setState({ loginOpen: true }))] };
      const lk = lm[2] === 'sac' ? 'sac' : lm[2] === 'taches' ? 'todo' : 'courses';
      const label = raw.trim().split(/\s+/).slice(1).join(' ').replace(/\s+(à|a|dans)\s+(ma|la|mes)\s+.*$/i, '');
      const P0 = this.priv();
      this.setPriv({ lists: Object.assign({}, P0.lists, { [lk]: P0.lists[lk].concat([{ id: Math.random().toString(36).slice(2, 9), text: label.charAt(0).toUpperCase() + label.slice(1), done: false }]) }) });
      return { text: '« ' + label + ' » ajouté à votre liste ' + (lk === 'sac' ? 'Sac de sport' : lk === 'todo' ? 'À faire' : 'Courses') + '.', actions: [act('Voir la liste', () => { this.setState({ pvTab: 'listes', pvList: lk }); this.go('private'); })] };
    }
    if (has(/quotidien|mon agenda|mes notes|ma liste|budget|covoiturage|covoit|certificat|mes documents|activite/)) return { text: 'Votre espace privé « Mon quotidien » va à l’essentiel : ma journée, agenda, listes, suivi d’activité et budget sport.', actions: [act('Ouvrir Mon quotidien', () => this.go('private'))] };
    // ajout au panier
    const prodMatch = () => {
      const keys = [['hoodie signature', 'hoodie-signature'], ['signature', 'hoodie-signature'], ['cotentin sport', 'hoodie-csc'], ['csc', 'hoodie-csc'], ['vestiaire', 'crew-vestiaire'], ['sweat', 'crew-vestiaire'], ['phare', 'tee-phare'], ['rade', 'tee-rade'], ['maillot', 'maillot-retro'], ['veste', 'veste-tribune'], ['survet', 'veste-tribune'], ['jogger', 'jogger'], ['jogging', 'jogger'], ['short', 'short-isles'], ['bob', 'bob'], ['casquette', 'casquette'], ['du ballon', 'tee-identitaire'], ['identitaire', 'tee-identitaire'], ['marin', 'pull-marin'], ['tote', 'tote'], ['sac', 'tote'], ['echarpe', 'echarpe'], ['mug', 'mug'], ['gourde', 'gourde'], ['affiche', 'affiche'], ['poster', 'affiche'], ['sticker', 'stickers'], ['porte-cle', 'porte-cles'], ['carte cadeau', 'carte-cadeau'], ['hoodie', 'hoodie-signature'], ['t-shirt', 'tee-phare'], ['tee', 'tee-phare']];
      const f = keys.find(([k]) => q.includes(k));
      return f ? X.products.find((p) => p.id === f[1]) : null;
    };
    if (has(/\b(ajoute|ajouter|mets|achete|commande|prends)\b/)) {
      const p = prodMatch();
      if (p) {
        const sm = q.match(/\b(xxl|xl|xs|s|m|l|a3|a2)\b(?!\w)/);
        const size = p.sizes ? (sm ? p.sizes.find((z) => n(z) === sm[1]) : null) : null;
        if (p.sizes && !size) return { text: 'Quelle taille pour « ' + p.name + ' » (' + eur(p.price) + ') ?', actions: p.sizes.map((z) => act(z, () => { this.addLine(p, 0, z, 1, ''); this.aiPush({ role: 'bot', text: '« ' + p.name + ' » en ' + z + ' est dans votre panier.', actions: [act('Voir le panier', () => this.setState({ cartOpen: true }))] }); })) };
        this.addLine(p, 0, size, 1, '');
        return { text: 'C’est fait : « ' + p.name + ' »' + (size ? ' en ' + size : '') + ' a été ajouté au panier.', actions: [act('Voir le panier', () => this.setState({ cartOpen: true })), act('Continuer mes achats', () => this.go('shop'))] };
      }
    }
    // navigation
    const pagesMap = [['jeu|quiz|grille|devine', 'jeux', 'les Jeux'], ['boutique|shop|magasin', 'shop', 'Boutique'], ['tableau de bord|dashboard', 'home', 'l’accueil'], ['terrain', 'live', 'Le Terrain'], ['actu|article|news', 'news', 'Actualités'], ['video', 'videos', 'Vidéos'], ['handi|fauteuil|sport adapte|paralymp|cecifoot', 'handisport', 'la rubrique Handisport'], ['club', 'clubs', 'Clubs'], ['joueur', 'players', 'Joueurs'], ['discipline|sport', 'clubs', 'Clubs et disciplines'], ['carte|territoire', 'map', 'Territoire'], ['abonnement|offre', 'offers', 'Abonnements'], ['partenaire|sponsor', 'partners', 'Partenaires'], ['contact|ecrire', 'contact', 'Contact'], ['propos|histoire de casa', 'about', 'À propos'], ['panier', 'cart', 'Panier'], ['espace|compte', 'account', 'Mon espace'], ['redaction|studio|relecture', 'studio', 'Rédaction'], ['club ?house|communaute', 'clubhouse', 'le Club House'], ['culture|musee|exposition|echappee|parcours|carnet de bord|randonn|trail', 'culture', 'Les Échappées'], ['biblioth|ebook|livres? numerique', 'bibliotheque', 'la Bibliothèque'], ['\\bavis\\b|temoignage', 'avis', 'les avis sur BE+'], ['meteo|temps', 'meteo', 'Météo'], ['quotidien|agenda|liste|victoire', 'private', 'Mon quotidien'], ['curriculum|mon cv|\\bcv\\b', 'cv', 'votre CV'], ['certificat|verifier', 'verifier', 'la vérification des certificats'], ['accueil|home', 'home', 'Accueil']];
    if (has(/\b(ouvre|ouvrir|va |aller|emmene|montre|affiche|direction|navigue)/)) {
      if (has(/gazette|mag/)) { const pm = q.match(/page\s*(\d+)/); const pg = pm ? Math.min(this.gazette().pages.length, Math.max(1, +pm[1])) - 1 : 0; this.setState({ aiOpen: false }); this.gzGo(pg); return { text: 'J’ouvre La Gazette du Cotentin' + (pm ? ' à la page ' + (pg + 1) : '') + '.', actions: [] }; }
      const m = pagesMap.find(([re]) => new RegExp(re).test(q));
      if (m) {
        if (m[1] === 'cart') { this.setState({ cartOpen: true }); return { text: 'Voici votre panier.', actions: [] }; }
        if (m[1] === 'studio' && !this.state.role) return { text: 'L’espace rédaction est réservé à l’équipe. Connectez-vous en tant qu’administrateur ou rédacteur.', actions: [act('Se connecter', () => this.setState({ loginOpen: true }))] };
        this.go(m[1]); return { text: 'Direction ' + m[2] + '.', actions: [] };
      }
    }
    // Gazette
    if (has(/detail choc/)) { const ci = this.gazette().idx('choc'); this.setState({ aiOpen: false }); this.gzGo(ci); return { text: 'Voici le détail choc du numéro, page ' + (ci + 1) + ' : en 2012, un club normand de troisième division a joué la finale de la Coupe de France.', actions: [] }; }
    if (has(/gazette|magazine|\bmag\b/)) {
      const pm = q.match(/page\s*(\d+)/);
      if (pm) { const pg = Math.min(this.gazette().pages.length, Math.max(1, +pm[1])) - 1; this.gzGo(pg); return { text: 'Page ' + (pg + 1) + ' : « ' + this.gazette().pages[pg].title + ' ».', actions: [] }; }
      return { text: 'La Gazette du Cotentin, 31 pages chaque mois :\n• En liseuse : incluse dans BE+ (4,99 € / mois)\n• Papier livré dans la Manche : 9,90 € / mois\n• BE+ Papier (BE+ et la Gazette papier) : 12,90 € / mois\nUn numéro d’essai complet de ' + this.gazette().pages.length + ' pages est lisible gratuitement, avec son « détail choc ».', actions: [act('Lire le numéro d’essai', () => this.setState({ readerOpen: true, page: 0 })), act('S’abonner', () => this.go('offers', { offerTab: 'La Gazette' }))] };
    }
    // scores en direct
    if (has(/direct|live|en cours|score/) && !has(/classement/)) {
      const live = X.matches.filter((m) => m.status === 'live');
      if (live.length) return { text: 'En direct :\n' + live.map((m) => '• ' + cbNomEquipe(m.home, m.sport) + ' ' + score(m) + ' ' + cbNomEquipe(m.away, m.sport) + ' — ' + compName(m)).join('\n'), actions: [act('Ouvrir le Terrain', () => this.go('live', { dTab: 'live' }))] };
      return { text: 'Aucun match en direct pour le moment.', actions: [act('Voir l’agenda', () => this.go('live', { dTab: 'agenda' }))] };
    }
    // classement
    if (has(/classement|leader|premier|en tete|tete du/)) {
      const sp = sportOf(); const comp = sp === 'Basketball' ? 'pnm' : sp === 'Water-polo' ? 'cdm' : 'r2';
      const tb = X.tables[comp];
      if (!tb) return { text: 'Pas de classement disponible pour ' + sp + '.', actions: [] };
      return { text: 'Classement ' + compName({ sport: sp, comp }) + ' :\n' + tb.slice(0, 3).map((r, i) => (i + 1) + '. ' + r.team + ' — ' + r.pts + ' pts').join('\n'), actions: [act('Classement complet', () => this.go('live', { dSport: sp, dComp: comp, dTab: 'table' }))] };
    }
    if (has(/resultat|dernier match|score final|gagne|perdu/)) {
      const sp = sportOf();
      const done = X.matches.filter((m) => m.sport === sp && m.status === 'done').sort((a, b) => (a.verified === b.verified ? (a.date > b.date ? -1 : 1) : a.verified ? -1 : 1)).slice(0, 4);
      if (done.length) return { text: 'Derniers résultats ' + sp + ' :\n' + done.map((m) => '• ' + cbNomEquipe(m.home, m.sport) + ' ' + score(m) + ' ' + cbNomEquipe(m.away, m.sport) + '').join('\n'), actions: [act('Tous les résultats', () => this.go('live', { dSport: sp, dComp: (X.comps[sp] || [{}])[0].id, dTab: 'results' }))] };
      if (has(/basket|water|polo|rugby|foot/)) return { text: 'Pas encore de résultat ' + sp.toLowerCase() + ' enregistré sur BE+. Les résultats arrivent automatiquement quand la fédération les publie, ou sont saisis par la rédaction.', actions: [act('Ouvrir Le Terrain', () => this.go('live'))] };
    }
    if (has(/prochain|agenda|quand|calendrier|programme|ce week/)) {
      if (has(/pointe|hague|avranches|coupe/)) return { text: 'ES Pointe-Hague – US Avranches, 4e tour de la Coupe de France, à Beaumont-Hague. La date et l’heure restent à confirmer.', actions: [act('Activer un rappel', () => { this.toggleIn('reminders', 'm-cfa-avranches', 'Rappel activé', 'Rappel retiré'); }), act('Pronostiquer', () => this.setState({ matchId: 'm-cfa-avranches', aiOpen: false }))] };
      const sp = sportOf();
      const up = X.matches.filter((m) => m.sport === sp && m.status === 'up' && m.date).sort((a, b) => a.date < b.date ? -1 : 1).slice(0, 4);
      if (up.length) return { text: 'Prochains matchs ' + sp + ' :\n' + up.map((m) => '• ' + m.date.split('-').reverse().slice(0, 2).join('/') + ' à ' + m.time + ' : ' + cbNomEquipe(m.home, m.sport) + ' – ' + cbNomEquipe(m.away, m.sport)).join('\n'), actions: [act('Ouvrir l’agenda', () => this.go('live', { dSport: sp, dComp: (X.comps[sp] || [{}])[0].id, dTab: 'agenda' }))] };
      if (has(/basket|water|polo|rugby|foot/)) return { text: 'Pas encore de match ' + sp.toLowerCase() + ' à venir enregistré sur BE+.', actions: [act('Ouvrir Le Terrain', () => this.go('live'))] };
    }
    const pl = D.players.find((p) => { const parts = n(p.name).split(' '); return parts.some((w) => w.length >= 5 && new RegExp('\\b' + w + '\\b').test(q)); });
    if (pl) return { text: pl.name + ' — n° ' + pl.num + ', ' + pl.role + ' · ' + pl.clubLabel + '.', actions: [act('Voir le profil', () => this.go('player', { playerId: pl.id }))] };
    // lieux et histoire
    const placeKeys = [['\\brade\\b|\\broule\\b|louis xvi|digue|liberation de cherbourg', 'rade'], ['gatteville|phare|blanche|barfleur|1120', 'gatteville'], ['jobourg|hague|prevert|falaise', 'jobourg'], ['sainte|mere|1944|parachut|steele|debarquement', 'sme'], ['titanic|gare maritime|cite de la mer|paquebot', 'gare']];
    const pk = placeKeys.find(([re]) => new RegExp(re).test(q));
    if (pk && !has(/club|joueur/)) {
      const p = X.places.find((x) => x.id === pk[1]);
      return { text: p.name + ' — ' + p.desc + '\n\nMoment d’histoire (' + p.year + ') : ' + p.moment, actions: [act('Voir la fiche du lieu', () => this.setState({ placeOpen: true, placeIdx: X.places.indexOf(p), aiOpen: false })), act('En fond d’écran', () => this.setState({ placeOverride: p.id }))] };
    }
    if (has(/histoire|lieu|patrimoine|visiter|tourisme/)) return { text: 'Six lieux de légende accompagnent le site : la rade de Cherbourg, le phare de Gatteville, le Mont-Saint-Michel, le Nez de Jobourg, Sainte-Mère-Église et la Gare maritime. Lequel vous intéresse ?', actions: X.places.map((p) => act(p.short, () => this.aiAsk(p.short))) };
    // boutique : conseil
    if (has(/hoodie|sweat|tee|t-shirt|tshirt|maillot|casquette|bob|short|jogger|jogging|veste|pull|tote|boutique|cadeau|offrir|tenue|chill|style|vetement|habit|look|porter/)) {
      const bm = q.match(/(\d+)\s*(€|e\b|euro)/); const budget = bm ? +bm[1] : null;
      let pool = X.products.slice();
      if (has(/chill|cosy|confort|canape|detente/)) pool = pool.filter((p) => ['hoodie-signature', 'crew-vestiaire', 'jogger', 'tee-rade', 'bob', 'hoodie-csc'].indexOf(p.id) >= 0);
      else if (has(/sport|running|footing|entrainement|match/)) pool = pool.filter((p) => ['maillot-retro', 'veste-tribune', 'short-isles', 'jogger', 'gourde'].indexOf(p.id) >= 0);
      else if (has(/cadeau|offrir|noel|anniversaire/)) pool = pool.filter((p) => ['carte-cadeau', 'tee-identitaire', 'affiche', 'mug', 'echarpe', 'hoodie-signature'].indexOf(p.id) >= 0);
      else if (has(/cherwood|local|cherbourg/)) pool = pool.filter((p) => p.line === 'cherwood');
      else { const pm = prodMatch(); if (pm) pool = [pm].concat(pool.filter((p) => p.type === pm.type && p.id !== pm.id)); }
      if (budget) pool = pool.filter((p) => p.price <= budget);
      pool = pool.sort((a, b) => a.pop - b.pop).slice(0, 3);
      if (!pool.length) return { text: 'Rien ne correspond à ce budget. Les goodies commencent à 6 € et la carte cadeau à 20 €.', actions: [act('Voir les goodies', () => this.go('shop', { shopLine: 'Goodies' }))] };
      return { text: 'Ma sélection' + (budget ? ' à moins de ' + budget + ' €' : '') + ' :\n' + pool.map((p) => '• ' + p.name + ' — ' + eur(p.price)).join('\n') + (this.state.subs.casab ? '\nRemise abonné −10 % appliquée au panier.' : ''), actions: pool.map((p) => act('Voir ' + p.name.split(' «')[0], () => this.go('product', { productId: p.id, color: 0, size: null, qty: 1, persoName: '', persoNum: '' }))) };
    }
    if (has(/abonn|casa b|premium|tarif|prix|pack/)) return { text: 'Les formules :\n• BE+ : 4,99 € / mois (Premium, Gazette en liseuse, alertes, −10 % boutique)\n• BE+ Famille : 7,99 € / mois pour 4 comptes\n• BE+ Jeunes : 2,49 € / mois (moins de 26 ans, étudiants, apprentis)\n• BE+ Papier : 12,90 € / mois (avec la Gazette livrée)\nEn annuel, deux mois sont offerts. Pour les clubs : Club PRO à 12,90 € / mois.', actions: [act('Comparer les offres', () => this.go('offers'))] };
    if (has(/partenaire|sponsor|avantage/)) return { text: 'Nos partenaires :\n' + X.partners.map((p) => '• ' + p.name + ' — ' + p.perk).join('\n'), actions: [act('Voir les partenaires', () => this.go('partners'))] };
    if (has(/redaction|relecture|relire|valider|publier|admin|brouillon/)) {
      if (!this.state.role) return { text: 'L’espace rédaction est réservé à l’équipe.', actions: [act('Se connecter', () => this.setState({ loginOpen: true }))] };
      const pend = this.posts().filter((p) => p.status === 'review');
      return { text: pend.length + ' article(s) en attente de relecture' + (pend.length ? ' :\n' + pend.map((p) => '• ' + p.title + ' (' + p.author + ')').join('\n') : '.'), actions: [act('Ouvrir la relecture', () => this.go('studio', { studioTab: 'queue' }))] };
    }
    // clubs
    const club = D.clubs.find((c) => { const k = n(c.name).replace(/^(as|es|fc|cs|us|uc|sc|pl|uson|ust)\s/, ''); return k.length > 3 && (q.includes(k) || k.split(' ').some((w) => w.length >= 6 && q.includes(w))); });
    if (club) {
      const mm = X.matches.filter((m) => X.teamClub[m.home] === club.id || X.teamClub[m.away] === club.id);
      return { text: club.name + ' — ' + club.sport + ', ' + club.city + '.' + (mm.length ? '\n' + mm.length + ' match(s) référencé(s) dans le Terrain.' : ''), actions: [act('Fiche du club', () => this.go('club', { clubId: club.id, clubTab: 'articles' })), act('Suivre', () => this.toggleIn('follows', club.id, 'Vous suivez ' + club.name, 'Vous ne suivez plus ' + club.name))] };
    }
    // articles
    const words = q.split(/[^a-z0-9]+/).filter((w) => w.length >= 5);
    let best = null, bestScore = 0;
    this.allArticles().forEach((a) => { const hay = n(a.title + ' ' + a.dek + ' ' + a.tag); const sc = words.filter((w) => hay.includes(w)).length; if (sc > bestScore) { best = a; bestScore = sc; } });
    if (best && bestScore >= Math.min(2, words.length)) return { text: '« ' + best.title + ' »\n' + (best.points || []).map((x) => '• ' + x).join('\n'), actions: [act('Lire l’article', () => this.go('article', { articleId: best.id }))] };
    // Questions générales (sport national et international, règles, histoire…) : Wikipédia ou mode connecté
    if (typeof window !== 'undefined' && window.CasaIA && typeof fetch === 'function') return { text: '', pending: window.CasaIA.apres(this, raw) };
    return { text: 'Je n’ai pas trouvé de réponse précise. Essayez par exemple : « classement basket », « un cadeau à moins de 30 € », « histoire du phare de Gatteville » ou « ouvre la Gazette page 12 ».', actions: [act('Scores en direct', () => this.go('live', { dTab: 'live' })), act('Boutique', () => this.go('shop'))] };
  }
  allArticles() {
    const D = this.data();
    const own = this.posts(); const ids = new Set(own.map((p) => p.id)); const now = Date.now();
    const vis = (p) => p.status === 'published' || p.online || (p.status === 'scheduled' && p.schedule && new Date(p.schedule).getTime() <= now);
    // articles publiés depuis l'espace rédaction (supabase/redaction.sql), visibles par tous les visiteurs
    const base = new Map(D.articles.map((a) => [a.id, a]));
    const published = new Map();
    own.filter(vis).concat((this.state.rxPublic || []).filter((p) => !ids.has(p.id))).forEach((p) => {
      if (p.online && p.online.sourceArticle === 'actualites' && !base.has(p.id)) return;
      const snapshot = p.online ? Object.assign({}, p.online, { id: p.id, author: p.online.author || p.author, online: p.online }) : p;
      published.set(p.id, this.postToArticle(snapshot, base.get(p.id)));
    });
    return Array.from(published.values()).filter((a) => !base.has(a.id)).concat(D.articles.map((a) => published.get(a.id) || a));
  }
  postToArticle(p, base) {
    const words = this.textOf(p.body).split(/\s+/).filter(Boolean).length;
    const at = p.online && p.online.at;
    const out = Object.assign({}, base, { id: p.id, sport: p.sport, tag: p.tag, date: (base && base.date) || (at && typeof CasaRedac !== 'undefined' ? CasaRedac.fmtDate(at).replace(/ \d{4}$/, '') : ''), read: Math.max(1, Math.round(words / 200)) + ' min', premium: p.premium, img: p.img, alt: p.alt || p.title, title: p.title, dek: p.dek, clubs: p.clubs, points: base && base.points || this.sentences(this.textOf(p.body)).slice(0, 3), body: p.body, author: p.author, fromStudio: true, video: p.video && p.video.url ? p.video : null, related: p.related || [], publierLe: base && (base.publierLe || base.creeLe) || at, modifieLe: p.modifieLe || base && base.modifieLe });
    if (p.partage !== undefined) out.partage = p.partage;
    if (p.categorie) out.categorie = p.categorie; if (p.format) out.format = p.format; // rubrique BE+ de la page Actualités
    if (base && window.CasaLang && window.CasaLang.lang === 'en') {
      ['title', 'dek', 'body', 'tag'].forEach((k) => { if (base[k + 'En']) out[k] = base[k + 'En']; });
    }
    return out;
  }

  loadTheme() { try { const t = window.localStorage.getItem('cb-theme'); return ['auto', 'light', 'dark', 'noir', 'paper'].indexOf(t) >= 0 ? t : 'light'; } catch (e) { return 'light'; } }
  sysDark() { try { return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches); } catch (e) { return false; } }
  profileKey() { const s = this.state; return s.role ? 'role-' + s.role : (s.email.trim().toLowerCase() || 'compte'); }
  setTheme(id, opts) {
    const o = opts || {};
    try { window.localStorage.setItem('cb-theme', id); } catch (e) {}
    try { document.documentElement.setAttribute('data-cb-theme', id); } catch (e) {}
    const saveProfile = this.state.loggedIn && !o.fromProfile;
    if (saveProfile) { try { window.localStorage.setItem('cb-profile-theme:' + this.profileKey(), id); } catch (e) {} }
    this.setState({ theme: id, themeAnim: true, themeMenuOpen: o.keepMenu ? this.state.themeMenuOpen : false });
    clearTimeout(this._th); this._th = setTimeout(() => this.setState({ themeAnim: false }), 450);
    if (!o.silent) {
      const names = { auto: 'Automatique', light: 'Clair', dark: 'Sombre', noir: 'Noir et or', paper: 'Papier journal' };
      this.say('Thème ' + names[id] + (saveProfile ? ' · enregistré dans votre profil' : ' · enregistré sur cet appareil'));
    }
  }
  applyProfileTheme(k) {
    const key = k || this.profileKey();
    let t = null; try { t = window.localStorage.getItem('cb-profile-theme:' + key); } catch (e) {}
    if (t && t !== this.state.theme) this.setTheme(t, { fromProfile: true, silent: true });
    else if (!t) { try { window.localStorage.setItem('cb-profile-theme:' + key, this.state.theme); } catch (e) {} }
  }
  // ---------- utilitaires de date ----------
  today0() { const d = new Date(); d.setHours(0, 0, 0, 0); return d; }
  isoOf(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  addDays(n) { const d = this.today0(); d.setDate(d.getDate() + n); return this.isoOf(d); }
  addMyMr(m) { if (typeof CasaCV === 'undefined') return; const P = CasaCV.prof(this); CasaCV.setProf(this, { mr: [m].concat((P.mr || []).filter((x) => x.ref !== m.ref)).slice(0, 30) }, true); }
  // Avant d'envoyer un lien ou un code d'inscription : si cet appareil connaît déjà un compte avec un AUTRE
  // identifiant (ex. compte créé par e-mail, inscription tentée par SMS), on prévient une fois pour éviter un doublon.
  dupWarn(ident) {
    const A = window.CasaAuth, last = A && A.lastAccount ? A.lastAccount() : null;
    if (!last || ident === last.email || ident === last.phone || this.state.dupWarned === ident) return false;
    const mask = (v) => /@/.test(v) ? v.replace(/^(.)[^@]*(@.*)$/, '$1•••$2') : v.replace(/^(\+\d{2})\d+(\d{2})$/, '$1 •• •• •• $2');
    const connu = last.email || last.phone;
    this.setState({ dupWarned: ident, formError: 'Attention : un compte existe déjà sur cet appareil (' + mask(connu) + '). Pour ne pas avoir deux comptes, connectez-vous plutôt avec ' + (last.email ? 'cet e-mail' : 'ce mobile') + '. Si c’est bien une autre personne, cliquez à nouveau pour continuer.' });
    return true;
  }
  readLS(k, fallback) { try { const v = window.localStorage.getItem(k); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; } }
  writeLS(k, v) { try { window.localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  // ---------- accueil modulable ----------
  // Accueil épuré : 5 blocs essentiels affichés d'office, les autres rubriques sont proposées
  // dans « Personnaliser mon accueil » (abonnés connectés). [id, libellé, largeur, affiché par défaut]
  modDefs() {
    // « Mon essentiel » (Ma compo AR) a quitté l'accueil : Ma compo AR est dans le menu « Plus »
    return [['une', 'Le grand bandeau : l’actu du moment', 'full', true], ['vestiaire', 'Le Vestiaire : planning, présences et fil de mon club', 'full', true], ['resultats', 'Résultats du week-end', 'full', true], ['portes', 'Passionné ou pro : vos accès', 'full', true], ['cherwood', 'Boutique Casa × Cherwood', 's2', true], ['gazette', 'La Gazette du mois', 's2', true],
      ['actus', 'Dernières actus', 's2', false], ['videos', 'Vidéos', 's2', false], ['rdv', 'Le prochain rendez-vous', '', false], ['table', 'Classement Régional 2', '', false], ['meteo', 'Météo', '', false], ['private', 'Mon quotidien', '', false],
      ['clubhouse', 'Club House', '', false], ['culture', 'Les Échappées', '', false], ['oeuvre', 'Œuvre du jour', '', false], ['lieu', 'Lieu du jour', '', false], ['shop', 'Boutique : la collection', 's2', false], ['rubriques', 'Toutes les rubriques du site', 'full', false]];
  }
  // Abonné connecté : ses raccourcis d'abord, et plus de porte « Je m'abonne / Je suis pro » qui ne le concerne plus
  defaultMods(logged) {
    if (logged == null) logged = !!this.state.loggedIn;
    return this.modDefs().map((d) => ({ id: d[0], on: logged ? (d[0] === 'essentiel' || (d[3] !== false && d[0] !== 'portes')) : d[3] !== false }));
  }
  setMods(mods) { this.setState({ mods }); this.writeLS('cb-accueil-v2', mods); this.syncPrefs(); }
  setLayout(l) { this.setState({ homeLayout: l }); this.writeLS('cb-home-layout', l); this.syncPrefs(); }
  setFav(kind, list) { const sp = kind === 'sports'; this.setState(sp ? { favSports: list } : { favClubs: list }); this.writeLS(sp ? 'cb-fav-sports' : 'cb-fav-clubs', list); this.syncPrefs(); }
  // Couleur des arrière-plans : bgCouleur = 'maree' | 'nb' | 'couleur' | null (réglage du site), bgTeinte = '#rrggbb' | 'aucune' | null (réglage du site)
  setBg(patch) {
    this.setState(patch);
    if ('bgMode' in patch) this.writeLS('cb-bg-mode', patch.bgMode);
    if ('bgCouleur' in patch) this.writeLS('cb-bg-couleur', patch.bgCouleur);
    if ('bgTeinte' in patch) this.writeLS('cb-bg-teinte', patch.bgTeinte);
    this.syncPrefs();
  }
  // Préférences d'accueil gardées sur le compte de l'abonné (Supabase, données du profil) : retrouvées sur tous ses appareils
  prefsOf() { const s = this.state; return { v: 2, mods: s.mods || null, layout: s.homeLayout, sports: s.favSports || [], clubs: s.favClubs || [], bgMode: s.bgMode || null, bgCouleur: s.bgCouleur || null, bgTeinte: s.bgTeinte || null }; }
  syncPrefs() {
    if (!this.state.loggedIn || !window.CasaAuth || !window.CasaAuth.savePrefs) return;
    clearTimeout(this._prefT); this._prefT = setTimeout(() => { window.CasaAuth.savePrefs(this.prefsOf()).catch(() => {}); }, 1200);
  }
  applyPrefs(p) {
    if (!p || typeof p !== 'object') return;
    const st = {}; const put = (k, ls, v) => { st[k] = v; this.writeLS(ls, v); };
    if (Array.isArray(p.mods)) put('mods', 'cb-accueil-v2', p.mods);
    if (p.layout === 'dashboard' || p.layout === 'magazine') put('homeLayout', 'cb-home-layout', p.layout);
    if (Array.isArray(p.sports)) put('favSports', 'cb-fav-sports', p.sports.filter((x) => typeof x === 'string'));
    if (Array.isArray(p.clubs)) put('favClubs', 'cb-fav-clubs', p.clubs.filter((x) => typeof x === 'string'));
    if (['photo', 'lieux', 'aucun'].indexOf(p.bgMode) >= 0) put('bgMode', 'cb-bg-mode', p.bgMode);
    if ('bgCouleur' in p) put('bgCouleur', 'cb-bg-couleur', ['maree', 'nb', 'couleur'].indexOf(p.bgCouleur) >= 0 ? p.bgCouleur : null);
    if ('bgTeinte' in p) put('bgTeinte', 'cb-bg-teinte', typeof p.bgTeinte === 'string' && (p.bgTeinte === 'aucune' || /^#[0-9a-f]{6}$/i.test(p.bgTeinte)) ? p.bgTeinte : null);
    this.setState(st);
  }

  // ---------- météo ----------
  wxIcon(code) {
    const C = 'M7 18h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 1.5A3.3 3.3 0 0 0 7 18z';
    const C2 = 'M7 15h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 1.5A3.3 3.3 0 0 0 7 15z';
    if (code === 0) return ['Ensoleillé', 'M8 12a4 4 0 1 0 8 0a4 4 0 1 0 -8 0 M12 2v2 M12 20v2 M4.9 4.9l1.4 1.4 M17.7 17.7l1.4 1.4 M2 12h2 M20 12h2 M4.9 19.1l1.4-1.4 M17.7 6.3l1.4-1.4'];
    if (code <= 2) return ['Éclaircies', 'M7 19h9a3.5 3.5 0 0 0 0-7 5 5 0 0 0-9.6 1.2A2.9 2.9 0 0 0 7 19z M13 6.5a3.5 3.5 0 0 1 5.5 3.5 M16 3v1.2 M20.6 5.2l-.9.9 M22 10h-1.2'];
    if (code === 3) return ['Couvert', C];
    if (code === 45 || code === 48) return ['Brouillard', 'M4 8h16 M6 12h12 M4 16h16 M7 20h10'];
    if (code >= 95) return ['Orage', C2 + ' M13 16l-2 3h3l-2 3'];
    if (code >= 71 && code <= 77) return ['Neige', C2 + ' M9 19h.01 M13 20h.01 M17 19h.01'];
    if (code >= 80) return ['Averses', C2 + ' M9 18l-1 2 M13 18l-1 2 M17 18l-1 2'];
    if (code >= 61) return ['Pluie', C2 + ' M9 18l-1 3 M13 18l-1 3 M17 18l-1 3'];
    if (code >= 51) return ['Bruine', C2 + ' M10 19h.01 M14 19h.01'];
    return ['Variable', C];
  }
  wxDemo(city) {
    const seed = [...city].reduce((a, c) => a + c.charCodeAt(0), 0);
    const codes = [2, 80, 3, 61, 1, 63, 2];
    const days = [];
    for (let d = 0; d < 7; d++) {
      const max = 12 + ((seed + d * 3) % 5); const min = max - 3 - ((seed + d * 2) % 4);
      days.push({ date: this.addDays(d), code: codes[(seed + d) % 7], max, min, pp: [20, 70, 40, 80, 10, 90, 30][(seed + d) % 7], wind: 15 + ((seed * 3 + d * 11) % 26) });
    }
    const h0 = new Date().getHours();
    const hours = [];
    for (let i = 0; i < 12; i++) {
      const h = (h0 + i) % 24; const k = Math.sin(((h - 6) / 24) * Math.PI * 2);
      hours.push({ h, t: Math.round((days[0].min + days[0].max) / 2 + k * (days[0].max - days[0].min) / 2), code: i % 5 === 3 ? 80 : days[0].code, pp: Math.min(100, Math.max(5, days[0].pp - 10 + (i * 7) % 30)), wind: days[0].wind + (i % 4) * 2 });
    }
    const cur = { t: hours[0].t, feels: hours[0].t - Math.round(days[0].wind / 12), code: hours[0].code, wind: days[0].wind, gust: days[0].wind + 18, hum: 72 + (seed % 15), rain: days[0].pp > 60 ? 0.6 : 0, dir: 'O' };
    return { live: false, cur, hours, days, sunrise: '08:03', sunset: '19:24', waves: (0.8 + (seed % 9) / 10).toFixed(1).replace('.', ',') + ' m' };
  }
  // Recherche d'une ville dans le monde (Open-Meteo Geocoding, gratuit)
  wxSearch(q) {
    q = String(q || '').trim();
    if (q.length < 2) { this.setState({ wxRes: [], wxSearching: false }); return; }
    this.setState({ wxSearching: true });
    fetch('https://geocoding-api.open-meteo.com/v1/search?count=8&language=fr&format=json&name=' + encodeURIComponent(q)).then((r) => r.json()).then((d) => {
      const res = (d.results || []).map((r) => ({ name: r.name, region: [r.admin1, r.country].filter(Boolean).join(', '), lat: r.latitude, lon: r.longitude }));
      this.setState({ wxRes: res, wxSearching: false, wxNone: res.length === 0 });
    }).catch(() => this.setState({ wxRes: [], wxSearching: false, wxNone: true }));
  }
  wxAdd(r) {
    const name = r.name;
    const list = (this.state.wxExtra || []).filter((x) => x.name !== name).concat([{ name, region: r.region, lat: r.lat, lon: r.lon }]).slice(-12);
    this.writeLS('cb-wx-extra', list); this.writeLS('cb-wx-city', name);
    this.setState({ wxExtra: list, wxCity: name, wxQ: '', wxRes: [], wxNone: false }); this.fetchWeather(name, [r.lat, r.lon]);
  }
  wxRemove(name) {
    const list = (this.state.wxExtra || []).filter((x) => x.name !== name);
    this.writeLS('cb-wx-extra', list);
    this.setState({ wxExtra: list, wxCity: this.state.wxCity === name ? 'Cherbourg' : this.state.wxCity });
  }
  // Météo des terrains (Le Terrain) : les villes affichées sont chargées ensemble puis rafraîchies toutes les 10 minutes
  meteoTerrain(list, force) {
    this._wxTerrain = list;
    setTimeout(() => (list || []).forEach((c) => this.fetchWeather(c, null, force)), 0);
  }
  fetchWeather(city, cc, force) {
    if (typeof window === 'undefined' || !window.CASA_WEATHER || typeof fetch !== 'function') return;
    const D = this.data(); const ex = (this.state.wxExtra || []).find((x) => x.name === city); const c = cc || (ex ? [ex.lat, ex.lon] : D.cities[city]); if (!c) return;
    const [lat, lon] = c;
    const cached = (this.state.wxLive || {})[city];
    if (!force && cached && Date.now() - cached.at < 10 * 60 * 1000) return;
    this._wxBusy = this._wxBusy || {}; if (this._wxBusy[city]) return; this._wxBusy[city] = true;
    this.setState({ wxLoading: true });
    const u = 'https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon +
      '&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,wind_gusts_10m,wind_direction_10m' +
      '&hourly=temperature_2m,precipitation_probability,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,sunrise,sunset' +
      '&timezone=auto&forecast_days=7';
    const um = 'https://marine-api.open-meteo.com/v1/marine?latitude=' + lat + '&longitude=' + lon + '&current=wave_height';
    Promise.all([fetch(u).then((r) => r.json()), fetch(um).then((r) => r.ok ? r.json() : null).catch(() => null)]).then(([w, m]) => {
      const nowIdx = Math.max(0, w.hourly.time.findIndex((t) => new Date(t) >= new Date(Date.now() - 3600000)));
      const hours = w.hourly.time.slice(nowIdx, nowIdx + 12).map((t, i) => ({ h: new Date(t).getHours(), t: Math.round(w.hourly.temperature_2m[nowIdx + i]), code: w.hourly.weather_code[nowIdx + i], pp: w.hourly.precipitation_probability[nowIdx + i] || 0, wind: Math.round(w.hourly.wind_speed_10m[nowIdx + i]) }));
      const days = w.daily.time.map((t, i) => ({ date: t, code: w.daily.weather_code[i], max: Math.round(w.daily.temperature_2m_max[i]), min: Math.round(w.daily.temperature_2m_min[i]), pp: w.daily.precipitation_probability_max[i] || 0, wind: Math.round(w.daily.wind_speed_10m_max[i]) }));
      const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
      const cc = w.current;
      const data = { live: true, at: Date.now(), cur: { t: Math.round(cc.temperature_2m), feels: Math.round(cc.apparent_temperature), code: cc.weather_code, wind: Math.round(cc.wind_speed_10m), gust: Math.round(cc.wind_gusts_10m), hum: Math.round(cc.relative_humidity_2m), rain: cc.precipitation, dir: dirs[Math.round(cc.wind_direction_10m / 45) % 8] },
        hours, days, sunrise: (w.daily.sunrise[0] || '').slice(11, 16), sunset: (w.daily.sunset[0] || '').slice(11, 16),
        waves: m && m.current && m.current.wave_height != null ? String(m.current.wave_height).replace('.', ',') + ' m' : '—' };
      this._wxBusy[city] = false;
      this._wxAll = Object.assign({}, this.state.wxLive, this._wxAll, { [city]: data });
      this.setState({ wxLive: this._wxAll, wxLoading: false });
    }).catch(() => { this._wxBusy[city] = false; this.setState({ wxLoading: false }); });
  }

  // ---------- espace privé ----------
  privKey() { return 'cb-private:' + this.profileKey(); }
  privSeed() {
    // Espace privé « Mon quotidien » : vide au départ, chacun le remplit
    return {
      events: [], lists: { courses: [], sac: [], todo: [] },
      notes: [{ id: 'n1', title: 'Mes notes', text: '' }],
      rides: [], budget: [], docs: [], sessions: [], contacts: [],
      goal: 150, noteId: 'n1', meals: {}, habits: [], recurs: [], wins: {},
      members: [{ id: 'me', name: 'Moi', role: '', color: '#0f2236' }]
    };
  }
  priv() {
    if (this.state.priv && this.state.privFor === this.privKey()) return this.state.priv;
    const k = this.privKey();
    if (!this._pc || this._pc.k !== k) {
      const stored = this.readLS(k, null); const seed = this.privSeed();
      const v = stored ? Object.assign({}, stored) : seed;
      ['meals', 'habits', 'recurs', 'members', 'wins'].forEach((f) => { if (!(f in v)) v[f] = seed[f]; });
      this._pc = { k, v };
    }
    return this._pc.v;
  }
  setPriv(patch) {
    const v = Object.assign({}, this.priv(), patch);
    this._pc = { k: this.privKey(), v };
    this.setState({ priv: v, privFor: this.privKey() });
    this.writeLS(this.privKey(), v);
  }

  // ---------- culture : données ----------
  culture() {
    if (this._cu) return this._cu;
    const B = (id) => (window.ASSET_DATA[BLOB_FILES[id]] || ('assets/' + (BLOB_FILES[id] || id)));
    const X = this.more();
    const placeW = X.places.map((p) => ({ title: p.name, author: 'Casa Besports', year: '2026', technique: 'Illustration vectorielle · série « Lieux de légende »', img: p.img, alt: 'Illustration : ' + p.name, ratio: '16 / 9', fit: 'cover', bg: '#f3ead6', scope: '',
      text: p.hook + ' ' + p.moment, kind: 'place', placeId: p.id }));
    const rooms = [
      { n: '1', title: 'Le tableau', intro: 'L’œuvre qui a donné son visage à Casa Besports.', min: '320px', works: [
        { title: 'Le match du port', author: 'Virtuoza · Collection Casa Besports', year: 'Œuvre créée avec l’IA', technique: 'Création numérique avec l’IA · format portrait', img: B('0855c8136dcdda770cb476333ba7ad46'), alt: 'Partie de football sur les quais, devant des paquebots', ratio: '2 / 3', fit: 'cover', bg: '#1a1a1a', scope: '',
          text: 'Une partie de football improvisée sur les pavés d’un quai, entre grues, caisses et cheminées de paquebots. La scène condense ce que Casa Besports raconte chaque semaine : le jeu au cœur de la vie populaire et portuaire du Cotentin. Elle est disponible en affiche d’art à la boutique.', kind: 'poster' }] },
      { n: '2', title: 'Lieux de légende', intro: 'Les paysages du territoire, chacun lié à un moment d’histoire.', min: '300px', works: [] },
      { n: '3', title: 'Photographie du terrain', intro: 'Le sport amateur saisi au plus près, par la photothèque de la rédaction.', min: '280px', works: [] },
      { n: '4', title: 'Design textile', intro: 'Quand l’identité visuelle devient vêtement.', min: '240px', works: [] }
    ];
    // Œuvres ajoutées : contenus/culture.js ({ salle: '2', title, author, year, technique, img, alt, text })
    ((typeof window !== 'undefined' && window.CASA_CULTURE) || []).forEach((w) => { const r = rooms.find((x) => x.n === String(w.salle || '2')); if (r && w.img) r.works.push(Object.assign({ author: 'Casa Besports', year: '', technique: '', alt: w.title || '', ratio: '4 / 3', fit: 'cover', bg: '#111', text: '' }, w)); });
    const flat = [];
    rooms.forEach((r) => r.works.forEach((w, i) => flat.push(Object.assign({}, w, { room: r.n, pos: String(i + 1) }))));
    // Parcours sport & patrimoine : contenus/parcours.js (« Les Escales du Cotentin »)
    const PC_MODES = { marche: 'Marche', course: 'Course à pied', trail: 'Trail', velo: 'Vélo', autre: 'Autrement' };
    const routes = ((typeof window !== 'undefined' && window.CASA_PARCOURS) || []).filter((p) => p && p.id && (p.escales || []).length).map((p) => Object.assign({}, p, {
      img: /^[0-9a-f]{32}$/.test(p.img || '') ? B(p.img) : (p.img || B('37f0accd200070c08850e6289a7929b2')),
      modes: (p.modes && p.modes.length ? p.modes : ['marche']).filter((m) => PC_MODES[m]),
      sport: (p.modes && p.modes.length ? p.modes : ['marche']).map((m) => PC_MODES[m]).filter(Boolean).join(' · '),
      city: p.city || p.area || 'Cherbourg', level: p.level || 'Accessible',
      steps: p.escales.map((e) => [e.nom, e.d || ''])
    }));
    // Lieux de culture : contenus/visites.js › culture.lieuxDeCulture (Espace admin › Visites À propos et Culture)
    const VC = (typeof window !== 'undefined' && window.CASA_VISITES && window.CASA_VISITES.culture) || {};
    const venues = (Array.isArray(VC.lieuxDeCulture) ? VC.lieuxDeCulture : []).filter((v) => v && String(v.lieu || '').trim()).map((v) => ({
      name: String(v.lieu).trim(), kind: String(v.genre || 'Patrimoine').trim(), city: String(v.ville || '').trim(), desc: String(v.presentation || '').trim(), placeId: String(v.histoire || '').trim() || null,
      billetterie: /^https?:\/\//i.test(String(v.billetterie || '').trim()) ? String(v.billetterie).trim() : '', gest: String(v.gestionnaire || '').trim(), casaX: v.cadeauCasaX === true && !!String(v.gestionnaire || '').trim() }));
    const entries = [
    ].map(([title, id, author, base], i) => ({ id: 'e' + i, title, img: B(id), author, base }));
    this._cu = { rooms, flat, routes, venues, entries };
    return this._cu;
  }
  nextSaturday() { const d = this.today0(); const add = (6 - d.getDay() + 7) % 7 || 7; d.setDate(d.getDate() + add); return this.isoOf(d); }
  planEvent(title, date, time, cat, place) {
    if (!this.state.loggedIn) { this.setState({ loginOpen: true, linkSent: false }); this.say('Connectez-vous pour utiliser votre agenda'); return; }
    const P0 = this.priv();
    this.setPriv({ events: P0.events.concat([{ id: Math.random().toString(36).slice(2, 9), title, date, time, cat, place: place || '', who: 'me' }]) });
    this.say('Ajouté à Mon quotidien · ' + date.split('-').reverse().join('/'));
  }

  // ---------- minuteur de fractionné ----------
  tmStart() {
    clearInterval(this._tmI);
    const s = this.state;
    if (s.tmPhase === 'ready' || s.tmPhase === 'done') this.setState({ tmPhase: 'work', tmLeft: s.tmWork, tmRound: 1 });
    this.setState({ tmRunning: true });
    this._tmI = setInterval(() => this.tmTick(), 1000);
  }
  tmPause() { clearInterval(this._tmI); this.setState({ tmRunning: false }); }
  tmReset() { clearInterval(this._tmI); this.setState({ tmRunning: false, tmPhase: 'ready', tmLeft: this.state.tmWork, tmRound: 1 }); }
  tmTick() {
    const s = this.state;
    if (s.tmLeft > 1) { this.setState({ tmLeft: s.tmLeft - 1 }); return; }
    if (s.tmPhase === 'work' && s.tmRest > 0 && s.tmRound < s.tmRounds) { this.setState({ tmPhase: 'rest', tmLeft: s.tmRest }); return; }
    if (s.tmRound < s.tmRounds) { this.setState({ tmPhase: 'work', tmLeft: s.tmWork, tmRound: s.tmRound + 1 }); return; }
    clearInterval(this._tmI);
    this.setState({ tmRunning: false, tmPhase: 'done', tmLeft: 0 });
    const mins = Math.max(1, Math.round((s.tmWork * s.tmRounds + s.tmRest * (s.tmRounds - 1)) / 60));
    if (this.state.loggedIn) { const P0 = this.priv(); this.setPriv({ sessions: P0.sessions.concat([{ id: Math.random().toString(36).slice(2, 9), date: this.addDays(0), sport: 'Fractionné', min: mins, feel: 'Difficile' }]) }); }
    this.say('Séance terminée · ' + mins + ' min ajoutées à votre activité');
  }
  recurNext(r, fromIso) {
    const d = new Date(fromIso + 'T00:00:00');
    for (let i = 0; i < 62; i++) {
      const ok = r.freq === 'day' || (r.freq === 'week' && d.getDay() === +r.dow) || (r.freq === 'month' && d.getDate() === +r.dom);
      if (ok) return this.isoOf(d);
      d.setDate(d.getDate() + 1);
    }
    return fromIso;
  }

  // ---------- Club House : données (démo, enregistrées sur l’appareil) ----------
  chData() {
    if (this._ch) return this._ch;
    const stored = this.readLS('cb-clubhouse-v3', null);
    if (stored && stored.posts) { this._ch = stored; return stored; }
    const d = (n) => this.addDays(n);
    this._ch = {
      posts: [
        { id: 's1', author: 'La rédaction', staff: true, room: 'Général', time: 'épinglé', text: ((window.CASA_CLUBHOUSE || {}).bienvenue) || 'Bienvenue au Club House !', likes: 0, liked: false, comments: [] },
      ],
      ads: [],
      events: [],
      rsvp: {},
      poll: { q: '', opts: [] },
      pollVote: null
    };
    return this._ch;
  }

  // ---------- CRM : données et agents autonomes ----------
  crmData() {
    if (this._crm) return this._crm;
    const st = this.readLS('cb-crm-v2', null);
    if (st && st.contacts) { this._crm = st; return st; }
    const d = (n) => this.addDays(n);
    const C = (id, name, org, type, source, city, email, phone, consent, score, last, tags) => ({ id, name, org, type, source, city, email, phone, consent, score, last, tags: tags || [], notes: [], status: score == null ? 'nouveau' : 'qualifié' });
    this._crm = {
      contacts: [
        C('c1', 'Équipe OlistO', 'OlistO', 'Partenaire', 'Partenariat', 'Réseau national', '[contact@olisto]', '[téléphone]', 'oui', 90, d(-2), ['Platinum', 'Immobilier']),
        C('c2', 'Atelier Cherwood', 'Cherwood', 'Partenaire', 'Partenariat', 'Cherbourg-en-Cotentin', '[contact@cherwood]', '[téléphone]', 'oui', 85, d(-5), ['Boutique', 'Capsule'])
      ],
      deals: [
        { id: 'd1', title: 'Partenariat Platinum', org: 'OlistO', contactId: 'c1', amount: 0, stage: 'Gagné', last: d(-2), next: 'Mettre en ligne la page partenaire' },
        { id: 'd2', title: 'Capsule Cherwood × Casa', org: 'Cherwood', contactId: 'c2', amount: 0, stage: 'Gagné', last: d(-5), next: 'Photos officielles des produits' }
      ],
      tasks: [
        { id: 't2', title: 'Mettre en ligne les photos Cherwood', due: d(-1), rel: 'Cherwood', owner: 'humain', done: false },
        { id: 't3', title: 'Compléter le numéro ORIAS d’OlistO', due: d(2), rel: 'OlistO', owner: 'humain', done: false }
      ],
      agents: {
        qualif: { on: true, mode: 'auto', runs: 0, actions: 0, last: null },
        relance: { on: true, mode: 'suggest', runs: 0, actions: 0, last: null },
        fidel: { on: true, mode: 'suggest', runs: 0, actions: 0, last: null },
        hygiene: { on: true, mode: 'auto', runs: 0, actions: 0, last: null },
        rapport: { on: true, mode: 'auto', runs: 0, actions: 0, last: null }
      },
      approvals: [], log: [], report: null
    };
    return this._crm;
  }
  saveCrm(v) { this._crm = v; this.writeLS('cb-crm-v2', v); this.setState({ crmRev: (this.state.crmRev || 0) + 1 }); }
  crmNow() { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ':' + String(d.getSeconds()).padStart(2, '0'); }
  // Un événement du site (formulaire, commande, newsletter, OlistO…) crée ou met à jour un contact
  // Envoi de chaque demande (contact, newsletter, commande, abonnement) à l'équipe :
  // 1) table Supabase « messages » (Espace admin › Messagerie) ; 2) Netlify Forms, seulement si le site tourne sur Netlify
  // Coordonnées de contact d'un partenaire (contenus/partenaires.js : email, telephone « 06 … - Prénom Nom »)
  partnerContact(p) {
    const P = p || {};
    const l = String(P.telephone || '').split('\n').map((x) => x.trim()).filter(Boolean)[0] || '';
    const m = l.match(/^([+0-9][0-9 .+()]*[0-9])\s*(?:[-–—:·]\s*)?(.*)$/);
    const tel = m ? m[1].trim() : l; const nom = (m && m[2].trim()) || P.name || '';
    const email = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(P.email || '').trim()) ? String(P.email).trim() : '';
    return { email, tel, nom, telHref: tel ? 'tel:' + tel.replace(/[^0-9+]/g, '').replace(/^0/, '+33') : '', mailHref: email ? 'mailto:' + email : '' };
  }
  // Prise de rendez-vous OlistO : lien externe (Calendly, Bookings…) s'il est renseigné dans l'admin, sinon choix d'un jour et d'un horaire.
  // La demande part par e-mail au conseiller (fonction « contact-olisto ») avec le rendez-vous à ajouter à son agenda (.ics + liens Google / Outlook).
  olistoRdv(P) {
    const s = this.state, pad = (n) => String(n).padStart(2, '0');
    const ext = cbPartnerLink(P.rdv, 'olisto', 'rendez-vous');
    const duree = Math.max(15, Math.min(240, parseInt(P.rdvDuree, 10) || 45));
    const heures = String(P.rdvCreneaux || '09:00, 10:00, 11:00, 14:00, 15:00, 16:00, 17:00, 18:00').split(/[,;\s]+/).map((h) => { const m = /^(\d{1,2})[:hH](\d{2})?$/.exec(h.trim()); return m && +m[1] < 24 ? pad(+m[1]) + ':' + (m[2] || '00') : ''; }).filter(Boolean);
    const JS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'], MS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
    const cle = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    const maintenant = new Date(), jours = [];
    // Jours fériés (fixes + lundi de Pâques, Ascension, lundi de Pentecôte) : pas de rendez-vous
    const paques = (a) => { const f = Math.floor, b = a % 19, c = f(a / 100), d = a % 100, e = f(c / 4), g = c % 4, h = f((c + 8) / 25), i = f((c - h + 1) / 3), k = (19 * b + c - e - i + 15) % 30, l = f(d / 4), m = d % 4, n = (32 + 2 * g + 2 * l - k - m) % 7, o = f((b + 11 * k + 22 * n) / 451), mo = f((k + n - 7 * o + 114) / 31), j = ((k + n - 7 * o + 114) % 31) + 1; return new Date(a, mo - 1, j); };
    const ferie = (d) => { const md = pad(d.getMonth() + 1) + '-' + pad(d.getDate()); if (['01-01', '05-01', '05-08', '07-14', '08-15', '11-01', '11-11', '12-25'].indexOf(md) >= 0) return true; const p0 = paques(d.getFullYear()).getTime(), x = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() - p0) / 864e5); return x === 1 || x === 39 || x === 50; };
    for (let i = 0; jours.length < 12 && i < 40; i++) { const d = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate() + i); if (d.getDay() !== 0 && !ferie(d)) jours.push(d); }
    const jSel = jours.some((d) => cle(d) === s.olRdvJ) ? s.olRdvJ : '';
    const libJour = (d) => JS[d.getDay()] + ' ' + d.getDate() + ' ' + MS[d.getMonth()];
    const debutDe = (j, h) => { const [a, m, d] = j.split('-').map(Number), [hh, mm] = h.split(':').map(Number); return new Date(a, m - 1, d, hh, mm); };
    const libres = (j) => heures.filter((h) => debutDe(j, h).getTime() > Date.now() + 2 * 3600e3);
    const hSel = jSel && libres(jSel).indexOf(s.olRdvH) >= 0 ? s.olRdvH : '';
    const debut = jSel && hSel ? debutDe(jSel, hSel) : null, fin = debut ? new Date(debut.getTime() + duree * 60e3) : null;
    const utc = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const quand = debut ? libJour(debut).replace(/^(\S+)/, (x) => ({ 'lun.': 'lundi', 'mar.': 'mardi', 'mer.': 'mercredi', 'jeu.': 'jeudi', 'ven.': 'vendredi', 'sam.': 'samedi' })[x] || x) + ' à ' + hSel.replace(/^0/, '').replace(':00', ' h').replace(':', ' h ') : '';
    const motifs = ['Projet immobilier', 'Regroupement de crédits', 'Assurance emprunteur', 'Autre projet'];
    const motif = motifs.indexOf(s.olRdvMotif) >= 0 ? s.olRdvMotif : motifs[0];
    const titre = 'Rendez-vous OlistO : ' + motif;
    const liens = (qui) => {
      if (!debut) return { google: '', outlook: '' };
      const det = qui + ' · ' + motif + ' · pris depuis Casa Besports';
      return { google: 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(titre) + '&dates=' + utc(debut) + '/' + utc(fin) + '&details=' + encodeURIComponent(det),
        outlook: 'https://outlook.office.com/calendar/0/deeplink/compose?subject=' + encodeURIComponent(titre) + '&startdt=' + encodeURIComponent(debut.toISOString()) + '&enddt=' + encodeURIComponent(fin.toISOString()) + '&body=' + encodeURIComponent(det) };
    };
    const set = (k) => (e) => this.setState({ [k]: e.target.value, olRdvErr: '' });
    const L = liens('Conseiller OlistO');
    return {
      ext, hasExt: !!ext, noExt: !ext, duree: String(duree),
      jours: jours.map((d) => { const k = cle(d), n = libres(k).length; return { k, lib: libJour(d), wd: JS[d.getDay()].replace('.', ''), num: String(d.getDate()), mo: MS[d.getMonth()].replace('.', ''), on: k === jSel, off: !n, cls: 'ol-rdv-j' + (k === jSel ? ' on' : '') + (n ? '' : ' off'), pick: () => { if (n) this.setState({ olRdvJ: k, olRdvH: '', olRdvErr: '' }); } }; }),
      hasJour: !!jSel, heures: jSel ? libres(jSel).map((h) => ({ h: h.replace(/^0/, '').replace(':00', ' h').replace(':', ' h '), cls: 'ol-rdv-h' + (h === hSel ? ' on' : ''), pick: () => this.setState({ olRdvH: h, olRdvErr: '' }) })) : [],
      motifs: motifs.map((m) => ({ m, cls: 'ol-rdv-m' + (m === motif ? ' on' : ''), pick: () => this.setState({ olRdvMotif: m }) })),
      hasCreneau: !!debut, quand, nom: s.olRdvNom || '', email: s.olRdvMail || '', tel: s.olRdvTel || '', note: s.olRdvNote || '',
      onNom: set('olRdvNom'), onMail: set('olRdvMail'), onTel: set('olRdvTel'), onNote: set('olRdvNote'),
      err: s.olRdvErr || '', hasErr: !!s.olRdvErr, envoi: s.olRdvEtat === 'envoi', ok: s.olRdvEtat === 'ok', ko: s.olRdvEtat === 'ko', form: s.olRdvEtat !== 'ok',
      okQuand: s.olRdvFait || '', google: L.google, outlook: L.outlook,
      ics: () => { if (!debut) return; const txt = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Casa Besports//Rendez-vous OlistO//FR', 'METHOD:PUBLISH', 'BEGIN:VEVENT', 'UID:olisto-' + utc(debut) + '-' + Date.now() + '@casabesports', 'DTSTAMP:' + utc(new Date()), 'DTSTART:' + utc(debut), 'DTEND:' + utc(fin), 'SUMMARY:' + titre, 'DESCRIPTION:Avec un conseiller OlistO (demande envoyée depuis Casa Besports)', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/calendar' })); a.download = 'rendez-vous-olisto.ics'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); },
      envoyer: () => {
        const nom = (s.olRdvNom || '').trim(), email = (s.olRdvMail || '').trim(), tel = (s.olRdvTel || '').trim();
        if (!debut) { this.setState({ olRdvErr: 'Choisissez un jour et un horaire.' }); return; }
        if (!nom || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { this.setState({ olRdvErr: 'Nom et e-mail valide sont requis.' }); return; }
        const K = liens(nom + (tel ? ' · ' + tel : '') + ' · ' + email);
        const message = 'Demande de rendez-vous le ' + quand + ' (' + duree + ' min).\nMotif : ' + motif + (s.olRdvNote ? '\nPrécisions : ' + String(s.olRdvNote).trim() : '')
          + '\n\nAjouter à mon agenda :\n- Outlook : ' + K.outlook + '\n- Google Agenda : ' + K.google + '\n(le fichier rendez-vous.ics joint fonctionne aussi avec tous les agendas)'
          + '\n\nConfirmez le rendez-vous en répondant à cet e-mail.';
        const A = window.CasaAuth;
        this.setState({ olRdvEtat: 'envoi', olRdvErr: '' });
        const fini = (etat) => this.setState({ olRdvEtat: etat, olRdvFait: quand });
        if (!A || !A.appel) fini('ko');
        else A.appel('contact-olisto', { nom, email, telephone: tel, sujet: 'Rendez-vous le ' + quand + ' · ' + motif, message, rdv: { debut: debut.toISOString(), fin: fin.toISOString(), titre: titre + ' · ' + nom } }).then(() => fini('ok'), () => fini('ko'));
        this.crmCapture({ name: nom, email, phone: tel, source: 'Formulaire OlistO', type: 'Supporter', consent: '?', subject: 'Rendez-vous OlistO le ' + quand, profile: 'Autre', message, note: 'Rendez-vous demandé le ' + quand + ' · ' + motif });
      },
      mailHref: this.partnerContact(P).email ? 'mailto:' + this.partnerContact(P).email + '?subject=' + encodeURIComponent('Rendez-vous le ' + quand + ' · ' + motif) : '',
      autre: () => this.setState({ olRdvEtat: '', olRdvJ: '', olRdvH: '' })
    };
  }
  // Demande faite depuis la page OlistO : transmise aussi par e-mail au contact OlistO (fonction Supabase « contact-olisto »)
  forwardOlisto(d) {
    const A = window.CasaAuth;
    if (!A || !A.appel) { this.setState({ olFwd: 'ko' }); return; }
    this.setState({ olFwd: 'envoi' });
    A.appel('contact-olisto', d).then(() => this.setState({ olFwd: 'ok' }), () => this.setState({ olFwd: 'ko' }));
  }
  sendLead(ev) {
    const d = { source: ev.source || 'Site', nom: ev.name || '', email: ev.email || '', telephone: ev.phone || '', ville: ev.city || '', profil: ev.profile || ev.type || '', sujet: ev.subject || '', message: ev.message || ev.note || '', consentement: ev.consent || '', page: location.href };
    try {
      // Netlify Forms n'existe que sur les adresses Netlify (sur Cloudflare, la sauvegarde Supabase ci-dessous suffit)
      if (/^https?:/.test(location.protocol) && /netlify\.app$/.test(location.hostname)) {
        const body = new URLSearchParams(Object.assign({ 'form-name': 'demandes' }, d)).toString();
        fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body }).catch(() => {});
      }
    } catch (e) {}
    // Formulaire de contact : les pièces jointes partent d'abord dans l'espace privé (supabase/discussions-plus.sql), puis la demande les cite
    const A = window.CasaAuth, att = ev.avecPieces ? (this.state.ctPieces || []) : [];
    if (att.length && A && A.on && A.uploadPiece) {
      this.setState({ ctPjEtat: 'envoi', ctPjErr: '', ctPjN: att.length });
      Promise.all(att.map((p) => A.uploadPiece('contact', p.file)))
        .then((pcs) => A.saveLead(Object.assign({}, d, { pieces: pcs })).then(() => this.setState({ ctPjEtat: 'ok', ctPieces: [] })))
        .catch((e) => {
          this.setState({ ctPjEtat: 'ko', ctPjErr: (e && e.message) || 'envoi impossible' });
          A.saveLead(Object.assign({}, d, { message: d.message + '\n\n[Pièces jointes non reçues : ' + att.map((p) => p.nom).join(', ') + ']' })).catch(() => {});
        });
      return;
    }
    try { if (A && A.saveLead) A.saveLead(d).catch(() => {}); } catch (e) {}
  }
  crmCapture(ev) {
    this.sendLead(ev);
    const C = Object.assign({}, this.crmData());
    const email = (ev.email || '').trim().toLowerCase();
    let c = email ? C.contacts.find((x) => (x.email || '').trim().toLowerCase() === email) : null;
    const note = { when: this.addDays(0) + ' ' + this.crmNow().slice(0, 5), by: 'Site', text: ev.note };
    if (c) C.contacts = C.contacts.map((x) => x === c ? Object.assign({}, x, { last: this.addDays(0), notes: x.notes.concat([note]) }) : x);
    else C.contacts = [{ id: 'c' + Date.now(), name: ev.name || email || 'Visiteur', org: ev.org || '', type: ev.type || 'Supporter', source: ev.source, city: ev.city || '', email: ev.email || '', phone: '', consent: ev.consent || '?', score: null, last: this.addDays(0), tags: ev.tags || [], notes: [note], status: 'nouveau' }].concat(C.contacts);
    this.saveCrm(C);
    if ((C.agents.qualif || {}).on) setTimeout(() => this.runAgent('qualif'), 600);
  }
  runAgent(id) {
    const C = JSON.parse(JSON.stringify(this.crmData()));
    const A = C.agents[id]; if (!A || !A.on) return;
    const t = this.crmNow(); const today = this.addDays(0);
    const log = (text, dot) => C.log.unshift({ agent: id, text, when: t, dot: dot || '#2e9e6b' });
    const days = (iso) => Math.round((this.today0() - new Date(iso + 'T00:00:00')) / 86400000);
    let n = 0;
    if (id === 'qualif') {
      C.contacts.forEach((c) => {
        if (c.status !== 'nouveau') return;
        let sc = { 'Formulaire OlistO': 70, 'Formulaire contact': 60, 'Boutique': 50, 'Abonnement': 55, 'Club House': 30, 'Newsletter': 20 }[c.source] || 35;
        if (c.org) sc += 10; if (/cotentin|cherbourg|valognes|hague|carentan|tourlaville|équeurdreville|barfleur/i.test(c.city + ' ' + c.note)) sc += 10;
        if (c.consent === 'oui') sc += 5;
        c.score = Math.min(100, sc); c.status = 'qualifié';
        if (c.source === 'Formulaire OlistO') { c.type = 'Prospect'; c.tags = (c.tags || []).concat(['OlistO']); }
        if (sc >= 60) { C.tasks.unshift({ id: 't' + Date.now() + n, title: 'Rappeler ' + c.name + ' sous 24 h', due: this.addDays(1), rel: c.org || c.source, owner: 'Agent Qualification', done: false }); }
        log('a qualifié ' + c.name + ' (score ' + c.score + ')' + (sc >= 60 ? ' et créé une tâche de rappel' : ''), '#2e9e6b'); n++;
      });
    }
    if (id === 'relance') {
      C.deals.forEach((dl) => {
        if (['Proposition', 'Négociation', 'Qualifié'].indexOf(dl.stage) < 0 || days(dl.last) < 7) return;
        if (C.approvals.some((a) => a.dealId === dl.id) || C.tasks.some((k) => k.dealId === dl.id && !k.done)) return;
        const ct = C.contacts.find((c) => c.id === dl.contactId) || { name: dl.org, email: '' };
        const mail = 'Objet : ' + dl.title + ' — on avance ensemble ?\n\nBonjour ' + ct.name.replace(/ \(démo\)$/, '') + ',\n\nJe reviens vers vous au sujet de « ' + dl.title + ' ». Avez-vous pu en discuter avec votre équipe ? Je reste disponible pour ajuster la proposition à vos besoins.\n\nSportivement,\nL’équipe Casa Besports';
        if (A.mode === 'auto') { dl.last = today; C.tasks.unshift({ id: 't' + Date.now() + n, dealId: dl.id, title: 'Vérifier la réponse de ' + dl.org, due: this.addDays(3), rel: dl.title, owner: 'Agent Relances', done: false }); log('a envoyé une relance à ' + dl.org + ' (' + dl.title + ')', '#e8a830'); }
        else { C.approvals.unshift({ id: 'ap' + Date.now() + n, agent: 'Agent Relances', dealId: dl.id, title: 'Relancer ' + dl.org, text: mail, when: t, kind: 'relance' }); log('propose une relance pour ' + dl.org + ' (en attente de validation)', '#e8a830'); }
        n++;
      });
    }
    if (id === 'fidel') {
      C.contacts.forEach((c) => {
        if (c.type !== 'Abonné' || days(c.last) < 2 || (c.tags || []).indexOf('Offre annuelle proposée') >= 0) return;
        const text = 'Objet : Passez à l’annuel, 2 mois offerts\n\nBonjour ' + c.name.replace(/ \(démo\)$/, '') + ',\n\nMerci de suivre le sport du Cotentin avec BE+. En passant à la formule annuelle, deux mois vous sont offerts. Votre avantage partenaire reste actif toute l’année.\n\nÀ très vite au bord des terrains !';
        if (A.mode === 'auto') { c.tags = (c.tags || []).concat(['Offre annuelle proposée']); log('a proposé l’offre annuelle à ' + c.name, '#6aa6c8'); }
        else if (!C.approvals.some((a) => a.contactId === c.id)) { C.approvals.unshift({ id: 'ap' + Date.now() + n, agent: 'Agent Fidélisation', contactId: c.id, title: 'Offre annuelle pour ' + c.name, text, when: t, kind: 'fidel' }); log('prépare une offre de fidélisation pour ' + c.name, '#6aa6c8'); }
        n++;
      });
    }
    if (id === 'hygiene') {
      const seen = {};
      const keep = [];
      C.contacts.forEach((c) => {
        const em = (c.email || '').trim().toLowerCase();
        if (em && !em.startsWith('[') && seen[em]) { const m = seen[em]; m.notes = m.notes.concat(c.notes); m.tags = Array.from(new Set(m.tags.concat(c.tags))); log('a fusionné un doublon : ' + c.name + ' (' + em + ')', '#8e7cc3'); n++; return; }
        if (c.email && c.email !== c.email.trim().toLowerCase() && !c.email.startsWith('[')) { c.email = c.email.trim().toLowerCase(); log('a normalisé l’e-mail de ' + c.name, '#8e7cc3'); n++; }
        if (c.consent !== 'oui' && c.consent !== 'non' && (c.tags || []).indexOf('Consentement à vérifier') < 0) { c.tags = (c.tags || []).concat(['Consentement à vérifier']); log('a signalé un consentement à vérifier pour ' + c.name, '#8e7cc3'); n++; }
        if (em) seen[em] = c; keep.push(c);
      });
      C.contacts = keep;
    }
    if (id === 'rapport') {
      const open = C.deals.filter((d) => ['Gagné', 'Perdu'].indexOf(d.stage) < 0);
      const won = C.deals.filter((d) => d.stage === 'Gagné').length, lost = C.deals.filter((d) => d.stage === 'Perdu').length;
      const late = C.tasks.filter((k) => !k.done && k.due < today).length;
      C.report = 'Pipeline ouvert : ' + open.reduce((a, d) => a + d.amount, 0).toLocaleString('fr-FR') + ' € sur ' + open.length + ' affaire(s) · taux de réussite ' + (won + lost ? Math.round(won / (won + lost) * 100) : 0) + ' % · ' + late + ' tâche(s) en retard.';
      log('a mis à jour le rapport : ' + C.report, '#3a4a78'); n++;
    }
    A.runs += 1; A.actions += n; A.last = t;
    C.log = C.log.slice(0, 60);
    this.saveCrm(C);
  }

  // ---------- Parcours sport & patrimoine : « Les Escales du Cotentin » (js/parcours.js, chargé à la demande) ----------
  chargeParcours() {
    if (typeof window === 'undefined' || window.CasaParcours || this._pcLoad || !window.CasaCharge || !window.CASA_LIBS.parcours) return;
    this._pcLoad = true;
    window.CasaCharge(window.CASA_LIBS.parcours).then(() => this.setState({ tick: (this.state.tick || 0) + 1 })).catch(() => { this._pcLoad = false; this.say('La carte des parcours n’a pas pu se charger. Vérifiez votre connexion.'); });
  }
  pcTrace(p) {
    this._pcTr = this._pcTr || {};
    const T = this._pcTr[p.id];
    if (T) return T.r;
    if (typeof window === 'undefined' || !window.CasaParcours) return null;
    this._pcTr[p.id] = { r: null };
    window.CasaParcours.trace(p).then((r) => { this._pcTr[p.id] = { r }; this.setState({ tick: (this.state.tick || 0) + 1 }); });
    return null;
  }
  pcPlus() { const s = this.state; return !!(s.loggedIn && ((s.subs && s.subs.casab) || s.role === 'admin')); }
  pcCarnet() { const C = this.priv().carnet || {}; return { tampons: C.tampons || {}, sorties: C.sorties || [] }; }
  // Ajoute des tampons (et une sortie) au carnet de bord BE+ ; renvoie false si la personne n'est pas abonnée
  pcTamponner(p, idxs, sortie) {
    if (!this.pcPlus()) return false;
    const C = this.pcCarnet(); const t = Object.assign({}, C.tampons[p.id] || {}); const d = this.addDays(0);
    (idxs || []).forEach((i) => { if (!t[i]) t[i] = d; });
    const sorties = sortie ? C.sorties.concat([Object.assign({ id: Math.random().toString(36).slice(2, 9), pid: p.id, date: d }, sortie)]).slice(-200) : C.sorties;
    this.setPriv({ carnet: { tampons: Object.assign({}, C.tampons, { [p.id]: t }), sorties } });
    return true;
  }
  // Mon carnet de bord (onglet des Échappées) : dessiné par js/carnet.js dans #pc-carnet-slot après le rendu
  carnetVue(CU) {
    const s = this.state; this.chargeParcours();
    const plus = this.pcPlus(); const C = this.pcCarnet();
    const prenom = String(s.name || '').trim().split(/\s+/)[0] || '';
    const opts = { parcours: CU.routes, tampons: C.tampons, sorties: C.sorties, exemple: !plus, prenom: plus ? prenom : 'Camille', connecte: !!s.loggedIn,
      ouvrir: (id) => { this.setState({ cuTab: 'parcours', pcOpen: id, pcFin: null, pcImp: null, pcEscale: null }); setTimeout(() => { try { const el = document.querySelector('.pc'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }, 80); },
      decouvrir: () => this.go('offers', { offerTab: 'BE+' }), connexion: () => this.setState({ loginOpen: true }) };
    if (typeof window !== 'undefined' && window.CasaCarnet) (window.queueMicrotask || setTimeout)(() => { const slot = document.getElementById('pc-carnet-slot'); if (slot) window.CasaCarnet.sync(slot, opts); });
    return { pret: typeof window !== 'undefined' && !!window.CasaCarnet };
  }
  parcoursVue(CU) {
    const s = this.state; const CP = typeof window !== 'undefined' ? window.CasaParcours : null;
    this.chargeParcours();
    const ALL = { marche: ['Marche', 4.5, 10], course: ['Course', 10, 5], trail: ['Trail', 8, 8], velo: ['Vélo', 15, 6], autre: ['Autrement', 0, 0] };
    const pill = (on) => ({ bg: on ? 'var(--inv-bg)' : 'var(--surface)', fg: on ? 'var(--on-inv)' : 'var(--text)', border: on ? 'var(--ink)' : 'var(--line-2)', pressed: on ? 'true' : 'false' });
    const km = (m) => (m / 1000).toFixed(m < 10000 ? 1 : 0).replace('.', ',') + ' km';
    const duree = (min) => { min = Math.max(5, Math.round(min / 5) * 5); const h = Math.floor(min / 60); return h ? h + ' h ' + String(min % 60).padStart(2, '0') : min + ' min'; };
    const chrono = (sec) => { const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), x = sec % 60; return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + String(x).padStart(2, '0'); };
    const estime = (mode, r) => { const a = ALL[mode]; if (!r || !a || !a[1]) return 'À votre rythme'; return duree((r.m / 1000) / a[1] * 60 + ((r.up || 0) / 100) * a[2]); };
    const plus = this.pcPlus(); const C = this.pcCarnet();
    const fait = (p) => Object.keys(C.tampons[p.id] || {}).map(Number);
    const boucle = (p) => fait(p).length >= p.escales.length;
    const lieux = (typeof window !== 'undefined' && window.CASA_LIEUX) || [];
    const filtre = ['tous', 'marche', 'course', 'trail', 'velo'].indexOf(s.pcFiltre) >= 0 ? s.pcFiltre : 'tous';
    const routes = CU.routes.filter((p) => filtre === 'tous' || p.modes.indexOf(filtre) >= 0);
    const open = CU.routes.find((p) => p.id === s.pcOpen) || null;
    const ouvrir = (id) => { this.setState({ pcOpen: id, pcFin: null, pcImp: null, pcEscale: null }); setTimeout(() => { try { const el = document.querySelector('.pc'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }, 60); };
    const statsDe = (p) => { const r = this.pcTrace(p); return { r, dist: r ? (r.source === 'droit' ? '≈ ' : '') + km(r.m) : (CP ? 'calcul…' : '—'), dplus: r && r.up != null ? '+' + r.up + ' m' : '—' }; };
    const C0 = { tampons: Object.keys(C.tampons).reduce((n, k) => n + Object.keys(C.tampons[k]).length, 0), badges: CU.routes.filter(boucle), m: C.sorties.reduce((n, x) => n + (x.m || 0), 0) };
    const carnet = { plus, libre: !plus,
      resume: C0.tampons + (C0.tampons > 1 ? ' tampons' : ' tampon') + ' · ' + C0.badges.length + (C0.badges.length > 1 ? ' parcours bouclés' : ' parcours bouclé') + ' · ' + km(C0.m) + ' parcourus',
      badges: C0.badges.map((p) => ({ name: p.name })), hasBadges: C0.badges.length > 0,
      decouvrir: () => this.go('offers', { offerTab: 'BE+' }), connexion: () => this.setState({ loginOpen: true }), notLoggedIn: !s.loggedIn,
      ouvrirCarnet: () => { this.setState({ cuTab: 'carnet' }); setTimeout(() => { try { const el = document.getElementById('cu-contenu'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }, 60); } };
    const vue = {
      list: !open, detail: !!open, carnet,
      filtres: [['tous', 'Tous'], ['marche', 'Marche'], ['course', 'Course'], ['trail', 'Trail'], ['velo', 'Vélo']].map(([id, label]) => Object.assign(pill(id === filtre), { label, pick: () => this.setState({ pcFiltre: id }) })),
      vide: routes.length === 0,
      cards: routes.map((p) => { const st = statsDe(p); const f = fait(p); return { name: p.name, area: p.area, level: p.level, sport: p.sport, img: p.img, desc: p.desc, dist: st.dist, dplus: st.dplus, nb: String(p.escales.length),
        steps: p.escales.map((e, i) => ({ n: String(i + 1), t: e.nom, d: e.d, ok: f.indexOf(i) >= 0 })), boucle: boucle(p), tampons: plus && f.length ? f.length + ' / ' + p.escales.length + ' tampons' : '', hasTampons: plus && f.length > 0,
        open: () => ouvrir(p.id), meteo: () => { this.setState({ wxCity: p.city }); this.go('meteo'); } }; })
    };
    if (!open) return vue;

    // ---------- fiche d'un parcours ----------
    const p = open; const st = statsDe(p); const r = st.r; const f = fait(p);
    const allure = p.modes.concat(['autre']).indexOf(s.pcAllure) >= 0 ? s.pcAllure : p.modes[0];
    const live = s.pcLive && CP && CP.enDirect() ? s.pcLive : null;
    const fin = s.pcFin && s.pcFin.pid === p.id ? s.pcFin : null;
    const faitesLive = live ? live.faites : [];
    const prochaine = live ? live.prochaine : -1;
    const lieuDe = (e) => (e.lieu ? lieux.find((l) => l.id === e.lieu) : null);
    const sport = (a) => ({ marche: 'Marche', course: 'Course à pied', trail: 'Trail', velo: 'Vélo', autre: 'Autre' })[a] || 'Marche';
    const d = {
      name: p.name, area: p.area, level: p.level, desc: p.desc, img: p.img, sport: p.sport, nb: String(p.escales.length),
      back: () => this.setState({ pcOpen: null, pcFin: null, pcImp: null }),
      allures: p.modes.concat(['autre']).map((m) => Object.assign(pill(m === allure), { label: ALL[m][0], pick: () => this.setState({ pcAllure: m }) })),
      dist: st.dist, dplus: st.dplus, temps: estime(allure, r), tempsLbl: allure === 'autre' ? 'Durée' : 'Temps estimé · ' + ALL[allure][0].toLowerCase(),
      source: !r ? (CP ? 'Calcul du tracé par l’IGN…' : 'Chargement de la carte…')
        : r.source === 'gpx' ? 'Tracé vérifié sur le terrain (fichier GPX de la rédaction).'
        : r.source === 'ign' ? 'Tracé calculé par l’IGN sur les chemins et les routes (BD TOPO), dénivelé IGN. Il peut s’écarter du sentier balisé : suivez toujours le balisage sur place.'
        : 'Tracé provisoire en ligne droite entre les escales (service de l’IGN injoignable pour le moment) : la distance réelle est plus longue.',
      estimNote: allure === 'autre' ? 'Poussette, fauteuil, roller, trottinette… L’accessibilité des chemins n’a pas encore été vérifiée : renseignez-vous avant de partir.' : 'Estimation selon la distance et le dénivelé, à adapter à votre forme.',
      escales: p.escales.map((e, i) => { const l = lieuDe(e); const ok = f.indexOf(i) >= 0 || faitesLive.indexOf(i) >= 0; return { n: String(i + 1), nom: e.nom, d: e.d, ok, next: prochaine === i, cls: 'pc-esc' + (ok ? ' pc-esc-ok' : '') + (prochaine === i ? ' pc-esc-next' : ''),
        hasStory: !!(l && l.moment), story: () => this.setState({ pcEscale: { pid: p.id, i, lire: true } }),
        carte: 'https://www.google.com/maps/search/?api=1&query=' + e.lat + ',' + e.lon }; }),
      // suivi en direct
      isLive: !!live, notLive: !live,
      start: () => {
        if (!CP) { this.say('La carte se charge encore…'); return; }
        const ok = CP.demarrer(p, {
          maj: (x) => { if (x) this.setState({ pcLive: x }); },
          escale: (i) => { const saved = this.pcTamponner(p, [i]); this.setState({ pcEscale: { pid: p.id, i, saved } }); try { if (navigator.vibrate) navigator.vibrate([120, 60, 120]); } catch (e) {} },
          erreur: (m) => this.say(m)
        });
        if (ok) { this.setState({ pcLive: CP.etat(), pcFin: null }); this.say('Suivi lancé : gardez cette page ouverte'); }
      },
      stop: () => {
        if (!CP) return; const x = CP.arreter(); if (!x) { this.setState({ pcLive: null }); return; }
        const saved = x.m > 50 ? this.pcTamponner(p, x.faites, { m: x.m, s: x.s, source: 'direct' }) : false;
        this.setState({ pcLive: null, pcFin: { pid: p.id, m: x.m, s: x.s, n: x.faites.length, pts: x.pts, debut: x.debut, saved, logged: false } });
      },
      liveDist: live ? km(live.m) : '', liveTime: live ? chrono(live.s) : '', liveEsc: live ? live.faites.length + ' / ' + p.escales.length : '',
      liveNext: live ? (live.prochaine >= 0 ? 'Prochaine escale : ' + p.escales[live.prochaine].nom + (live.distProchaine != null ? ' · ' + (live.distProchaine < 1000 ? live.distProchaine + ' m' : km(live.distProchaine)) + ' à vol d’oiseau' : '') : 'Toutes les escales sont atteintes. Bravo !') : '',
      liveNote: live && live.note ? live.note : (live && !live.moi ? 'Recherche du signal GPS…' : ''), hasLiveNote: !!(live && (live.note || !live.moi)),
      // fin de sortie
      hasFin: !!fin,
      finTxt: fin ? km(fin.m) + ' en ' + chrono(fin.s) + ' · ' + fin.n + ' / ' + p.escales.length + ' escales' : '',
      finCarnet: fin ? (fin.saved ? 'Sortie et tampons ajoutés à votre carnet de bord BE+.' : (plus ? '' : 'Avec BE+, cette sortie et ses tampons rejoindraient votre carnet de bord.')) : '',
      finHasTrace: !!(fin && fin.pts && fin.pts.length > 1),
      finGpx: () => { if (CP && fin) CP.telecharger('casabesports-' + p.id + '-ma-sortie.gpx', CP.gpx(p.name + ' · ma sortie', fin.pts, p.escales, true)); },
      finLog: () => {
        if (!s.loggedIn) { this.setState({ loginOpen: true }); return; } if (!fin || fin.logged) return;
        const P0 = this.priv(); this.setPriv({ sessions: P0.sessions.concat([{ id: Math.random().toString(36).slice(2, 9), date: this.addDays(0), sport: sport(allure), min: Math.max(1, Math.round(fin.s / 60)), feel: 'Moyen' }]) });
        this.setState({ pcFin: Object.assign({}, fin, { logged: true }) }); this.say('Sortie enregistrée dans votre activité');
      },
      finLogged: !!(fin && fin.logged), finNotLogged: !(fin && fin.logged),
      finClose: () => this.setState({ pcFin: null }),
      // fichiers GPX : export du parcours, import de la trace d'une sortie
      gpx: () => { if (!CP) return; const pts = (r && r.pts) || p.escales.map((e) => [e.lat, e.lon]); CP.telecharger('casabesports-' + p.id + '.gpx', CP.gpx('Casa Besports · ' + p.name, pts, p.escales, false)); this.say('Fichier GPX téléchargé'); },
      plan: () => this.planEvent(p.name + ' · ' + ALL[allure][0], this.nextSaturday(), '09:30', 'Sport', p.area),
      meteo: () => { this.setState({ wxCity: p.city }); this.go('meteo'); },
      imp: s.pcImp && s.pcImp.pid === p.id ? s.pcImp.txt : '', hasImp: !!(s.pcImp && s.pcImp.pid === p.id),
      onTrace: (ev) => {
        const file = ev && ev.target && ev.target.files && ev.target.files[0]; if (!file || !CP) return;
        if (ev.target) try { ev.target.value = ''; } catch (e) {}
        if (!/\.gpx$/i.test(file.name || '')) { this.setState({ pcImp: { pid: p.id, txt: 'Choisissez un fichier .gpx (les fichiers .fit ne sont pas lus : exportez la sortie au format GPX).' } }); return; }
        file.text().then((txt) => {
          const pts = CP.lireGpx(txt); const hits = CP.escalesAtteintes(pts, p.escales); const m = Math.round(CP.longueur(pts));
          const t0 = pts[0][3], t1 = pts[pts.length - 1][3]; const sec = t0 && t1 && t1 > t0 ? Math.round((t1 - t0) / 1000) : 0;
          const saved = hits.length ? this.pcTamponner(p, hits, { m, s: sec, source: 'gpx' }) : false;
          const base = 'Trace lue : ' + km(m) + (sec ? ' en ' + chrono(sec) : '') + '. ' + (hits.length ? hits.length + ' escale' + (hits.length > 1 ? 's' : '') + ' sur ' + p.escales.length + ' traversée' + (hits.length > 1 ? 's' : '') + ' (' + hits.map((i) => p.escales[i].nom).join(', ') + ').' : 'Aucune escale de ce parcours sur cette trace.');
          this.setState({ pcImp: { pid: p.id, txt: base + (hits.length ? (saved ? ' Tampons ajoutés à votre carnet de bord BE+.' : ' Avec BE+, ces tampons rejoindraient votre carnet de bord.') : '') } });
        }).catch((e) => this.setState({ pcImp: { pid: p.id, txt: (e && e.message) || 'Lecture du fichier impossible.' } }));
      }
    };
    // fenêtre « escale atteinte » ou « le moment d'histoire »
    const pe = s.pcEscale && s.pcEscale.pid === p.id ? s.pcEscale : null;
    if (pe && p.escales[pe.i]) {
      const e = p.escales[pe.i]; const l = lieuDe(e);
      d.pop = { titre: (pe.lire ? 'Escale ' : 'Escale atteinte · ') + (pe.i + 1) + ' / ' + p.escales.length, nom: e.nom, d: e.d, moment: l && l.moment ? l.moment : '', hasMoment: !!(l && l.moment), sportTxt: l && l.sport ? l.sport : '', hasSport: !!(l && l.sport),
        tampon: pe.lire ? '' : (pe.saved ? 'Tampon ajouté à votre carnet de bord BE+.' : 'Avec BE+, ce tampon rejoindrait votre carnet de bord.'), hasTampon: !pe.lire, close: () => this.setState({ pcEscale: null }) };
    }
    d.hasPop = !!d.pop; if (!d.pop) d.pop = {};
    // carte Leaflet après le rendu
    if (CP && typeof window !== 'undefined' && window.L) {
      const opts = { parcours: p, pts: r ? r.pts : null, source: r ? r.source : 'droit', faites: f.concat(faitesLive), prochaine, moi: live ? live.moi : null, sillage: live ? live.sillage : null, suivre: !!(live && live.moi),
        surEscale: (i) => this.setState({ pcEscale: { pid: p.id, i, lire: true } }) };
      (window.queueMicrotask || setTimeout)(() => { const slot = document.getElementById('pc-carte-slot'); if (slot) CP.sync(slot, opts); });
    }
    vue.d = d;
    return vue;
  }

  // Carte de Normandie : téléchargée seulement à l'ouverture de la page Territoire
  chargeCarte() {
    if (typeof window === 'undefined' || window.CasaCarte || this._carteLoad || !window.CasaCharge) return;
    this._carteLoad = true;
    window.CasaCharge(window.CASA_LIBS.carte).then(() => this.setState({ tick: (this.state.tick || 0) + 1 })).catch(() => { this._carteLoad = false; this.say('La carte n’a pas pu se charger. Vérifiez votre connexion.'); });
  }
  // Causeries d'avant-match du Vestiaire (js/causeries.js), téléchargées seulement quand on les ouvre
  // Retient la fenêtre qu'on vient d'ouvrir (rouverte après une actualisation de la page, voir CB_FENETRES)
  memoFenetre(k, args) {
    try { const a = Array.prototype.slice.call(args || []); JSON.stringify(a, (x, v) => { if (typeof v === 'function') throw new Error('fn'); return v; }); this._fenetre = { k, a }; } catch (e) { this._fenetre = null; }
  }
  // Juste avant de quitter ou d'actualiser : page, position dans la page et fenêtre ouverte (sessionStorage : propre à l'onglet, effacé à sa fermeture)
  memoActualiser() {
    try {
      const f = this._fenetre, F = f && CB_FENETRES[f.k], ouverte = !!(F && document.getElementById(F[1]));
      sessionStorage.setItem('cb-actualiser', JSON.stringify({ ici: location.pathname + location.search + location.hash, y: Math.round(window.scrollY || window.pageYOffset || 0), f: ouverte ? f : null, t: Date.now() }));
      localStorage.setItem('cb-derniere-page', JSON.stringify({ p: location.pathname, h: location.hash, t: Date.now() }));
    } catch (e) {}
  }
  // Au chargement : retour à la position dans la page et réouverture de la fenêtre, si c'est bien une actualisation de cette même page
  reprendreActualiser(rec) {
    if (!rec || rec.ici !== location.pathname + location.search + location.hash || !(Date.now() - rec.t < 6 * 3600000)) return;
    if (rec.y > 0) {
      let fini = false; const stop = () => { fini = true; };
      try { ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach((ev) => window.addEventListener(ev, stop, { once: true, passive: true })); } catch (e) {}
      // La page se construit petit à petit (images, contenus en ligne) : on réessaie jusqu'à pouvoir descendre au bon endroit
      const essai = (n) => {
        if (fini) return;
        const max = Math.max(0, (document.documentElement.scrollHeight || 0) - (window.innerHeight || 0));
        try { window.scrollTo(0, Math.min(rec.y, max)); } catch (e) {}
        if (max >= rec.y || n > 16) fini = true; else setTimeout(() => essai(n + 1), 250);
      };
      setTimeout(() => essai(0), 350);
    }
    const f = rec.f, F = f && CB_FENETRES[f.k];
    if (F && typeof this[F[0]] === 'function') {
      // Fenêtres liées au compte : on laisse d'abord la connexion se rétablir (3 s au plus)
      const compte = f.k === 'cloud' || f.k === 'trajectoire' || f.k === 'causeries';
      const ouvrir = (n) => { if (compte && !this.state.loggedIn && n < 12) { setTimeout(() => ouvrir(n + 1), 250); return; } try { this[F[0]].apply(this, f.a || []); } catch (e) {} };
      setTimeout(() => ouvrir(0), 700);
    }
  }
  openCauseries(o) {
    this.memoFenetre('causeries', arguments);
    o = o || {};
    if (typeof window === 'undefined') return;
    if (!window.CasaCauseries && window.CasaCharge && !this._czLoad) {
      this._czLoad = true; this.say('Ouverture des causeries…');
      window.CasaCharge(window.CASA_LIBS.causeries).then(() => { this._czLoad = false; this.openCauseries(o); }).catch(() => { this._czLoad = false; this.say('Les causeries n’ont pas pu se charger. Vérifiez votre connexion.'); });
      return;
    }
    if (!window.CasaCauseries || (!o.club && !o.demo)) return;
    const D = this.data(), s = this.state;
    window.CasaCauseries.open({ club: o.club, clubs: D.clubs, isAdmin: s.role === 'admin', say: (m) => this.say(m), connect: () => this.setState({ loginOpen: true, linkSent: false }) }, { id: o.id || null, nouvelle: !!o.nouvelle, demo: !!o.demo, presentation: !!o.presentation });
  }
  // Ma trajectoire (js/trajectoire.js) : le suivi de l'athlète (stats par discipline, forme, objectifs, projection), chargé à la demande
  // Tableau des partenaires en affiche (js/sponsors.js, chargé à la demande) : PNG, JPEG, PDF, SVG ou impression
  exportSponsors(type) {
    if (typeof window === 'undefined') return;
    if (!window.CasaSponsors && window.CasaCharge && !this._spLoad) {
      this._spLoad = true; this.say('Préparation de l’affiche…');
      window.CasaCharge(window.CASA_LIBS.sponsors).then(() => { this._spLoad = false; this.exportSponsors(type); }).catch(() => { this._spLoad = false; this.say('L’export n’a pas pu se charger. Vérifiez votre connexion.'); });
      return;
    }
    if (!window.CasaSponsors) return;
    this.say('Préparation de l’affiche…');
    window.CasaSponsors.exporter(this.more().partners, { format: this.state.sponsorFmt || 'a3', type, say: (t) => this.say(t) });
  }
  // ---------- Diapos BE+ (js/diapos.js, contenus/diapos.js) : présentation de l'application et FAQ, format 4:5 ----------
  // Chiffres réels pour les diapos « Chiffres » : calculés à partir des données publiées, comme sur Casa PRO.
  diaposStats() {
    try {
      const D = this.data(), X = this.more();
      const comps = Object.keys(X.comps || {}).reduce((t, k) => t + (X.comps[k] || []).length, 0);
      const sports = Object.keys(X.comps || {}).filter((k) => (X.comps[k] || []).length).length;
      const parts = (window.CASA_PARTENAIRES || []).filter((p) => p && p.real !== false).length;
      const nf = (n) => Number(n || 0).toLocaleString('fr-FR');
      const out = {};
      if (D.clubs && D.clubs.length) out.clubs = { v: nf(D.clubs.length), l: 'clubs référencés' };
      if (comps) out.competitions = { v: nf(comps), l: 'compétitions suivies' };
      if (sports) out.disciplines = { v: nf(sports), l: 'disciplines avec résultats' };
      if (X.matches && X.matches.length) out.matchs = { v: nf(X.matches.length), l: 'matchs (14 jours avant et après)' };
      if (parts) out.partenaires = { v: nf(parts), l: parts > 1 ? 'partenaires' : 'partenaire' };
      const arts = (D.articles || []).length; if (arts) out.articles = { v: nf(arts), l: 'articles publiés' };
      return out;
    } catch (e) { return {}; }
  }
  openDiapos(deck, o) {
    o = o || {};
    if (typeof window === 'undefined') return;
    if (!window.CasaDiapos && window.CasaCharge && !this._dpLoad) {
      this._dpLoad = true;
      window.CasaCharge(window.CASA_LIBS.diapos).then(() => { this._dpLoad = false; this.openDiapos(deck, o); }).catch(() => { this._dpLoad = false; this.say('Les diapos n’ont pas pu se charger. Vérifiez votre connexion.'); });
      return;
    }
    if (!window.CasaDiapos) return;
    window.CasaDiapos.open({ deck: deck || 'presentation', n: o.n || 1, lecture: !!o.lecture, stats: this.diaposStats(), say: (t) => this.say(t) });
  }
  // BE+ Cloud (js/cloud.js) : l'espace de stockage personnel rattaché à Ma trajectoire, chargé à la demande
  openCloud(o) {
    this.memoFenetre('cloud', arguments);
    o = o || {};
    if (typeof window === 'undefined') return;
    if (!window.CasaCloud && window.CasaCharge && !this._clLoad) {
      this._clLoad = true; this.say('Ouverture de BE+ Cloud…');
      window.CasaCharge(window.CASA_LIBS.cloud).then(() => { this._clLoad = false; this.openCloud(o); }).catch(() => { this._clLoad = false; this.say('BE+ Cloud n’a pas pu se charger. Vérifiez votre connexion.'); });
      return;
    }
    if (!window.CasaCloud) return;
    window.CasaCloudLogin = () => this.setState({ loginOpen: true, linkSent: false });
    window.CasaCloudContact = (sujet) => this.go('contact', { subject: sujet, profile: 'Club', contactSent: false, formError: '' });
    window.CasaCloudSay = (m) => this.say(m);
    if (o.lien) { window.CasaCloud.ouvrirLien(o.lien); return; }
    window.CasaCloud.open({ say: (m) => this.say(m), cleTraj: 'cb-trajectoire:' + this.profileKey() }, { vue: o.vue, fichier: o.fichier });
  }
  // Enregistrer un article du site dans Ma trajectoire (BE+ Cloud) : seule la fiche est gardée (adresse, titre, image)
  saveArticleCloud(a, iso) {
    if (typeof window === 'undefined' || !a) return;
    if (!(window.CasaAuth && window.CasaAuth.user)) { this.say('Connectez-vous pour enregistrer cet article dans Ma trajectoire.'); this.setState({ loginOpen: true, linkSent: false }); return; }
    if (!window.CasaCloud) { if (window.CasaCharge) window.CasaCharge(window.CASA_LIBS.cloud).then(() => this.saveArticleCloud(a, iso), () => this.say('BE+ Cloud n’a pas pu se charger.')); return; }
    const abs = (u) => { try { const x = new URL(String(u || ''), cbSite() + '/'); return x.protocol === 'https:' ? x.href : ''; } catch (e) { return ''; } };
    const img = typeof a.img === 'string' ? a.img : (a.img && (a.img.src || a.img.url)) || '';
    const d = String(iso || '').slice(0, 10);
    window.CasaCloud.enregistrerLien({ url: cbUrlOf({ view: 'article', articleId: a.id }), nom: String(a.title || 'Article').slice(0, 200), image: abs(img), categorie: 'article',
      date_evt: /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : null, discipline: a.sport || null, description: a.dek ? String(a.dek).slice(0, 500) : null, tags: ['BE+'] })
      .then(() => this.say('Article enregistré dans Ma trajectoire › BE+ Cloud ✓'), (e) => {
        const m = (e && e.message) || '';
        if (/Ouvrez d.abord/.test(m)) { this.say('Ouvrez d’abord votre BE+ Cloud (essai gratuit) pour garder vos articles.'); this.openCloud({ vue: 'espace' }); }
        else this.say(m || 'Enregistrement impossible.');
      });
  }
  openTrajectoire(o) {
    this.memoFenetre('trajectoire', arguments);
    o = o || {};
    if (typeof window === 'undefined') return;
    if (!window.CasaTrajectoire && window.CasaCharge && !this._tjLoad) {
      this._tjLoad = true; this.say('Ouverture de Ma trajectoire…');
      window.CasaCharge(window.CASA_LIBS.trajectoire).then(() => { this._tjLoad = false; this.openTrajectoire(o); }).catch(() => { this._tjLoad = false; this.say('Ma trajectoire n’a pas pu se charger. Vérifiez votre connexion.'); });
      return;
    }
    if (!window.CasaTrajectoire) return;
    const s = this.state, prof = s.cvProf || {}, cv = prof.cv || {};
    const nom = o.nom || [cv.prenom, cv.nom].filter(Boolean).join(' ') || s.name || '';
    window.CasaTrajectoire.open({ cle: this.profileKey(), nom, discipline: o.discipline || '', club: o.club || '', photo: o.photo || prof.photo || '', say: (m) => this.say(m),
      be: this.pcPlus(), offres: () => this.go('offers', { offerTab: 'BE+' }),
      cloud: (x) => this.openCloud(x || {}), chargerCloud: () => (window.CasaCloud ? Promise.resolve(window.CasaCloud) : window.CasaCharge(window.CASA_LIBS.cloud).then(() => window.CasaCloud)),
      analyse: () => { window.CasaTrajectoire.fermer(); this.openAnalyse(); }, ouvrirCV: () => { window.CasaTrajectoire.fermer(); this.go('cv'); },
      envoyer: (texte, p) => {
        const email = (s.email || (window.CasaAuth && window.CasaAuth.user && window.CasaAuth.user.email) || '').trim();
        if (!email) { this.setState({ loginOpen: true, linkSent: false }); return Promise.resolve(false); }
        this.crmCapture({ name: (p && p.nom) || nom || email, email, source: 'Stats athlète', type: 'Joueur', consent: 'oui', subject: 'Mes statistiques de la saison', profile: 'Joueur', message: texte, note: 'Stats athlète — ' + ((p && p.club) || '') });
        return Promise.resolve(true);
      } }, { vue: o.vue });
  }
  // Casa Line Up (js/lineup.js) : compositions d'équipe, téléchargé seulement quand on l'ouvre
  openLineup(o) {
    this.memoFenetre('lineup', arguments);
    o = o || {};
    if (typeof window === 'undefined') return;
    if (!window.CasaLineup && window.CasaCharge && !this._luLoad) {
      this._luLoad = true; this.say('Ouverture de Casa Line Up…');
      window.CasaCharge(window.CASA_LIBS.lineup).then(() => { this._luLoad = false; this.openLineup(o); }).catch(() => { this._luLoad = false; this.say('Casa Line Up n’a pas pu se charger. Vérifiez votre connexion.'); });
      return;
    }
    if (!window.CasaLineup) return;
    const D = this.data(), s = this.state;
    window.CasaLineup.open({ clubs: D.clubs, players: D.players, matches: this.more().matches || [], role: s.role, clubRole: s.clubRoleId || null, pro: !!s.arPro,
      siteUrl: cbSiteUrl(), connect: () => this.setState({ loginOpen: true }) }, o);
    if (s.lineupN) this.setState({ lineupN: 0 });
  }
  // Teaser de l'Analyse vidéo Pro (js/teaser-analyse.js) : le play de l'illustration lance un exemple fictif de 10 s
  openTeaserAnalyse() {
    if (typeof window === 'undefined') return;
    if (!window.CasaTeaserAnalyse && window.CasaCharge && !this._tzLoad) {
      this._tzLoad = true;
      window.CasaCharge(window.CASA_LIBS.teaser).then(() => { this._tzLoad = false; this.openTeaserAnalyse(); }).catch(() => { this._tzLoad = false; this.openAnalyse(); });
      return;
    }
    if (this._tzLoad) return;
    if (!window.CasaTeaserAnalyse) { this.openAnalyse(); return; }
    window.CasaTeaserAnalyse.open({ ouvrir: () => this.openAnalyse() });
  }
  // Analyse vidéo Pro (js/analyse-video.js) : plein écran autonome, ouvert seulement depuis la rubrique Vidéos
  openAnalyse() {
    this.memoFenetre('analyse', arguments);
    const s = this.state;
    if (typeof window === 'undefined') return;
    if (!window.CasaAnalyse && window.CasaCharge && !this._avLoad) {
      this._avLoad = true; this.say('Chargement de l’analyse vidéo…');
      window.CasaCharge(window.CASA_LIBS.analyse).then(() => { this._avLoad = false; this.openAnalyse(); }).catch(() => { this._avLoad = false; this.say('L’analyse vidéo n’a pas pu se charger. Vérifiez votre connexion.'); });
      return;
    }
    if (this._avLoad || !window.CasaAnalyse) return;
    window.CasaAnalyse.open({ pro: !!(s.arPro || s.role === 'admin'), sport: (s.view === 'discipline' && s.discId) || s.dSport || '',
      offre: () => { this.go('work'); setTimeout(() => { try { const el = document.getElementById('pro-ar'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }, 300); } });
  }
  openAR(mode) {
    this.memoFenetre('ar', arguments);
    if (mode === 'analyse') { this.go('video', { videoId: 'analyse' }); return; }
    const s = this.state;
    // 3D et réalité augmentée : téléchargées seulement quand on les ouvre
    if (typeof window !== 'undefined' && !window.CasaAR && window.CasaCharge && !this._arLoad) {
      this._arLoad = true; this.say('Chargement de la 3D…');
      window.CasaCharge(window.CASA_LIBS.ar).then(() => { this._arLoad = false; this.openAR(mode); }).catch(() => { this._arLoad = false; this.say('La 3D n’a pas pu se charger. Vérifiez votre connexion.'); });
      return;
    }
    if (this._arLoad) return;
    if (typeof window !== 'undefined' && window.CasaAR && window.CasaAR.open) {
      const all = this.more().matches || [];
      const live = all.find((m) => m.status === 'live') || all.find((m) => m.status === 'done' && m.hs != null);
      window.CasaAR.open(mode, { pro: !!(s.arPro || s.role === 'admin'), offre: () => { this.go('work'); setTimeout(() => { try { const el = document.getElementById('pro-ar'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }, 300); }, sport: (s.view === 'discipline' && s.discId) || s.dSport || 'Football', score: live ? { home: live.home, away: live.away, hs: String(live.hs != null ? live.hs : 0), as: String(live.as != null ? live.as : 0), minute: live.status === 'live' ? 'En direct' : 'Terminé', label: 'Le direct' } : null });
      return;
    }
    this.go('app'); this.say('Expérience disponible dans l’application Casa Besports');
  }
  // Vérification d'une carte membre (partenaires) : format + contrôle en ligne si la table « membres » existe
  checkMember(raw) {
    const num = cbMemberCheck(raw);
    if (!num) { this.setState({ mbRes: 'bad', mbInfo: null }); return; }
    const A = window.CasaAuth;
    if (!A || !A.memberLive || !A.verifyMember) { this.setState({ mbRes: 'format', mbInfo: null, mbQ: num }); return; }
    this.setState({ mbRes: 'busy', mbQ: num });
    A.verifyMember(num).then((r) => this.setState({ mbRes: r ? (r.statut === 'suspendu' ? 'off' : 'ok') : 'none', mbInfo: r }), () => this.setState({ mbRes: 'format', mbInfo: null }));
  }

  // Lecture audio d'un article avec la voix de synthèse du téléphone ou de l'ordinateur (gratuit, sans serveur)
  ecouter(a, locked) {
    if (this.state.listening) { this.stopVoix(); return; }
    const corps = locked ? cbPhrase(a.body) : String(a.body || '').split(/\n\s*\n/).map((x) => cbTexte(x)).filter(Boolean).join('\n');
    this.lireTexte([cbTexte(a.title), cbTexte(a.dek), corps].filter(Boolean).map((x) => /[.!?…]$/.test(x) ? x : x + '.').join('\n'), '');
  }
  // Radio du terrain : le journal du week-end ou un récit, lu à voix haute dans un mini-lecteur qui suit la navigation
  radio(titre, texte) {
    if (this.state.listening && this.state.radioT === titre) { this.stopVoix(); return; }
    if (!texte) { this.say('Rien à écouter pour ce jour-là.'); return; }
    if (this._pod && !this._pod.paused) this._pod.pause();
    this.lireTexte(cbTexte(texte) || texte, titre);
    this.writeLS('cb-radio-n', (+this.readLS('cb-radio-n', 0) || 0) + 1);
  }
  lireTexte(texte, radioT) {
    const S = window.speechSynthesis;
    if (!S || typeof window.SpeechSynthesisUtterance !== 'function') { this.say('La lecture audio n’est pas disponible sur ce navigateur.'); return; }
    // découpé en morceaux : certains navigateurs coupent les textes longs
    const morceaux = texte.match(/[^.!?…\n]+[.!?…]*\s*/g) || [texte];
    const total = texte.length || 1; let lu = 0;
    // La liste des voix peut être initialement vide sur mobile.
    const choisir = () => {
      const voices = (S.getVoices() || []).filter(x => /^fr(?:[-_]|$)/i.test(x.lang));
      const score = x => {
        const name = x.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        return (/\b(audrey|amelie|aurelie|denise|hortense|virginie|julie|lea|charline|caroline|celine|female)\b/i.test(name) ? 100 : 0)
          + (/^fr[-_]FR$/i.test(x.lang) ? 30 : 0)
          + (/premium|natural|enhanced|amelioree|superieure/i.test(name) ? 12 : 0)
          + (/audrey/i.test(name) ? 5 : 0) + (x.default ? 1 : 0);
      };
      return voices.sort((a,b) => score(b) - score(a))[0];
    };
    const v = choisir();
    S.cancel();
    this._voix = (this._voix || 0) + 1; const tour = this._voix;
    morceaux.forEach((m, i) => {
      const u = new SpeechSynthesisUtterance(m); u.lang = v ? v.lang : 'fr-FR'; if (v) u.voice = v; u.rate = radioT ? 1 : 0.96;
      u.onstart = () => { if (tour === this._voix) this.setState({ voixPct: Math.round(lu / total * 100) + '%' }); };
      u.onend = () => { lu += m.length; if (tour !== this._voix) return; if (i === morceaux.length - 1) this.setState({ listening: false, voixPct: '0%', radioT: '' }); else this.setState({ voixPct: Math.round(lu / total * 100) + '%' }); };
      u.onerror = () => { if (tour === this._voix && i === morceaux.length - 1) this.setState({ listening: false, radioT: '' }); };
      S.speak(u);
    });
    this.setState({ listening: true, voixPct: '0%', radioT: radioT || '' });
  }
  // Le podcast BE+ : un vrai fichier audio (émission ou réaction d'après-match) lu dans le mini-lecteur, qui suit la navigation
  podPlay(ep) {
    if (!ep || !ep.audio) { this.say('Cet épisode n’a pas encore de fichier audio.'); return; }
    if (this.state.listening) this.stopVoix();
    let A = this._pod || (this._pod = new Audio());
    if (this.state.podId === ep.id && A.getAttribute('src')) { if (A.paused) A.play().catch(() => {}); else A.pause(); return; }
    // Fichier du site ou du stockage Supabase : lu avec autorisation (forme d'onde de Casa Studio possible). Autre site : lecture simple.
    let cors = false; try { const u = new URL(ep.audio, location.href); cors = u.origin === location.origin || /\.supabase\.co$/.test(u.hostname); } catch (e) {}
    if (A.__cbAn && !cors) { A.pause(); A = this._pod = new Audio(); } // un lecteur relié à l'analyse ne peut pas lire un fichier sans autorisation
    if (cors) A.crossOrigin = 'anonymous'; else A.removeAttribute('crossorigin');
    A.src = (window.CasaMedia || String)(ep.audio); A.preload = 'metadata'; this._podP = 0;
    A.ontimeupdate = () => { const p = A.duration ? Math.round(A.currentTime / A.duration * 100) : 0; if (p !== this._podP) { this._podP = p; this.setState({ podPct: p + '%' }); } };
    A.onplay = () => this.setState({ podPlaying: true });
    A.onpause = () => this.setState({ podPlaying: false });
    A.onended = () => this.setState({ podPlaying: false, podPct: '100%' });
    A.onerror = () => { this.setState({ podPlaying: false }); this.say('Impossible de lire cet épisode pour le moment.'); };
    this.setState({ podId: ep.id, podT: ep.title, podPct: '0%', podPlaying: true });
    A.play().catch(() => this.setState({ podPlaying: false }));
  }
  // Casa Studio (js/studio.js) : le lecteur plein écran, téléchargé à la première ouverture
  openStudio(id, o) {
    this.memoFenetre('studio', arguments);
    if (typeof window === 'undefined') return;
    if (!window.CasaStudio && window.CasaCharge && !this._stLoad) {
      this._stLoad = true;
      window.CasaCharge(window.CASA_LIBS.studio).then(() => { this._stLoad = false; this.openStudio(id, o); }).catch(() => { this._stLoad = false; this.say('Le lecteur n’a pas pu se charger. Vérifiez votre connexion.'); });
      return;
    }
    if (!window.CasaStudio) return;
    const eps = this.podEpisodes().concat(this.podLivres()), ep = eps.find((e) => e.id === id);
    if (!ep) { this.say('Cet épisode n’est pas (ou plus) disponible.'); return; }
    window.CasaStudio.open(ep, { episodes: eps, audio: () => this._pod || (this._pod = new Audio()), play: (e) => this.podPlay(e), currentId: () => this.state.podId, stopAudio: () => { if (this._pod && !this._pod.paused) this._pod.pause(); }, siteUrl: cbSiteUrl() }, o || {});
  }
  // Livres audio vus comme des épisodes du lecteur Casa Studio (fond, vidéo, résumé)
  podLivres() {
    const t = new Date(), k = t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
    return (Array.isArray(window.CASA_LIVRES_AUDIO) ? window.CASA_LIVRES_AUDIO : [])
      .filter((l) => l && l.titre && (window.CASA_APERCU || (l.actif !== false && l.droitsVerifies === true && (l.audio || l.telecharger) && !(cbIso(l.semaine) > k) && !(l.semaine && !cbIso(l.semaine)))))
      .map((l, i) => ({ id: 'livre-' + (l.id || i), cat: 'livre', kind: '', emission: 'Le livre audio de la semaine', title: l.titre, dek: [l.auteur, l.lecteur ? 'lu par ' + l.lecteur : ''].filter(Boolean).join(', '),
        description: [l.resume, l.pourquoi ? 'Pourquoi BE+ le suggère : ' + l.pourquoi : '', [l.licence, l.source].filter(Boolean).join(' · ')].filter(Boolean).join('\n'),
        date: cbIso(l.semaine), duree: l.duree || '', audio: l.audio || '', video: l.video || '', fondPerso: l.img || '', fond: 'gold-edition', fondVideo: l.fondVideo || '', img: l.img || '' }));
  }
  // Épisodes affichés : actifs, et dont l'heure de publication (programmation) est passée
  podEpisodes() {
    const nrm = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const cat = (e) => { const t = nrm(e.type + ' ' + e.qui); if (/joueu/.test(t)) return 'joueur'; if (/coach|entraineu/.test(t)) return 'coach'; if (/staff|dirige|kine|prepa|presiden|benevol/.test(t)) return 'staff'; if (/support|fan|tribune/.test(t)) return 'supporter'; return 'emission'; };
    const LAB = { emission: 'Émission', joueur: 'Réaction joueur', coach: 'Réaction coach', staff: 'Réaction staff', supporter: 'Réaction supporter' };
    const now = Date.now();
    return (Array.isArray(window.CASA_PODCAST) ? window.CASA_PODCAST : []).filter((e) => e && e.title && e.actif !== false && (!e.publierLe || !(new Date(e.publierLe).getTime() > now)))
      .map((e, i) => { const c = cat(e); return Object.assign({}, e, { id: e.id || 'ep' + i, cat: c, kind: LAB[c], date: cbIso(e.date) || e.date || '' }); }).sort((a, b) => cbIso(b.date) > cbIso(a.date) ? 1 : -1);
  }
  podToggle() { const A = this._pod; if (!A || !A.getAttribute('src')) return; if (A.paused) A.play().catch(() => {}); else A.pause(); }
  podStop() { const A = this._pod; if (A) { A.pause(); A.removeAttribute('src'); try { A.load(); } catch (e) {} } this.setState({ podId: null, podPlaying: false, podT: '', podPct: '0%' }); }
  stopVoix() {
    this._voix = (this._voix || 0) + 1;
    try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) {}
    if (this.state.listening) this.setState({ listening: false, voixPct: '0%', radioT: '' });
  }
  // Loupe compacte : un bouton 🔍 qui s'ouvre en champ de recherche (état this.state.lp[clé] = texte tapé, absent = fermée)
  loupe(key, ph) {
    const lp = this.state.lp || {}; const open = Object.prototype.hasOwnProperty.call(lp, key); const q = open ? lp[key] : '';
    const set = (v) => this.setState({ lp: Object.assign({}, this.state.lp || {}, { [key]: v }) });
    const close = () => { const n = Object.assign({}, this.state.lp || {}); delete n[key]; this.setState({ lp: n }); };
    const focus = () => setTimeout(() => { try { const el = document.querySelector('[data-lp="' + key + '"] input'); if (el) el.focus(); } catch (e) {} }, 40);
    return { open, q, ph, active: open && !!cbNorm(q), cls: open ? 'is-open' : '', exp: open ? 'true' : 'false',
      toggle: () => { if (open) close(); else { set(''); focus(); } },
      onQ: (e) => set(e.target.value), onKey: (e) => { if (e && e.key === 'Escape') close(); }, clear: close,
      match: (parts) => !open || cbMatch(q, parts) };
  }
  go(view, extra) {
    if (view === 'disciplines') view = 'clubs'; // Disciplines est fusionnée dans Clubs
    // Lien direct vers l’Analyse vidéo Pro (#/videos/analyse) : la rubrique Vidéos, au niveau du bloc
    if (view === 'video' && (extra || {}).videoId === 'analyse') { view = 'videos'; extra = {}; setTimeout(() => { try { const el = document.getElementById('analyse-video'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }, 350); }
    // Produit introuvable (retiré de la boutique, ancien lien) : on ouvre la boutique plutôt qu’une fiche vide à 0 €
    if (view === 'product' && !this.prodExists((extra || {}).productId)) { view = 'shop'; extra = {}; }
    // Le maillot patchwork se compose dans l’Atelier patchwork de la boutique (js/patchwork.js), pas sur une fiche produit
    if (view === 'product' && window.CasaPatchwork && (extra || {}).productId === window.CasaPatchwork.ID) { this.openPatchwork(); return; }
    if (this.state.filOpen) { try { document.documentElement.classList.remove('fil-bloque'); } catch (e) {} }
    if (this.state.listening && !this.state.radioT) this.stopVoix();
    if (view === 'admin') {
      if (this.state.role === 'admin' && window.CasaAdmin) { window.CasaAdmin.open(); return; }
      if (window.CasaAdmin && window.CasaAdmin.wantOpen) window.CasaAdmin.wantOpen();
      if (!this.state.loggedIn) { this.setState({ loginOpen: true, linkSent: false }); this.say('Connectez-vous avec l’adresse e-mail de l’administrateur : l’espace administrateur s’ouvrira ensuite.'); return; }
      this.say('Vous êtes connecté avec ' + (this.state.email || 'un autre compte') + ', qui n’est pas le compte administrateur. Déconnectez-vous (Mon espace, en bas) puis reconnectez-vous avec l’adresse de l’administrateur.');
      return;
    }
    if (view === 'studio' && !this.state.role) { if (this.state.loggedIn) { this.say('L’espace rédaction est réservé aux personnes habilitées. Demandez l’accès depuis Mon espace.'); view = 'account'; extra = {}; } else { this.setState({ loginOpen: true, linkSent: false }); return; } }
    try { const r = document.documentElement; r.classList.remove('cb-nav'); void r.offsetWidth; r.classList.add('cb-nav'); } catch (e) {}
    const s = this.state;
    const cur = { view: s.view, articleId: s.articleId, videoId: s.videoId, discId: s.discId, clubId: s.clubId, playerId: s.playerId, productId: s.productId };
    this.setState(Object.assign({ view, hist: s.hist.concat([cur]).slice(-40), espNotifOpen: false, menuOpen: false, moreOpen: false, searchOpen: false, cartOpen: false, filOpen: null, matchId: null, readerOpen: false, placeOpen: false, themeMenuOpen: false, customizeOpen: false, workIdx: null, partnerId: null, hdrY: '0', sq: '', lp: {}, summary: false, listening: false, playing: false, reaction: null, formError: '', prodError: '' }, extra || {}));
    try { window.scrollTo(0, 0); } catch (e) {}
    this.syncRoute(Object.assign({}, s, { view }, extra || {}), false);
  }
  // ---------- Paiements en ligne (js/paiement.js, docs/PAIEMENTS.md) ----------
  // Abonnements et commandes payés : relus chez Supabase à la connexion (et après un retour de Stripe)
  loadPaid(again) {
    const P = window.CasaPaiement; if (!P || !this.state.loggedIn) return;
    Promise.all([P.mesAbonnements(), P.mesCommandes()]).then(([abos, cmds]) => {
      if (!this.state.loggedIn) return;
      const plans = this.more().subPlans; const eur = (n) => (Math.round(Number(n || 0) * 100) / 100).toFixed(2).replace('.', ',') + ' €';
      const date = (d) => { try { return new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return ''; } };
      const actifs = abos.filter((a) => P.estActif(a) && plans[a.formule]);
      let casab = false, num = false, pap = false, arPro = false, clubPro = false;
      actifs.forEach((a) => { const p = plans[a.formule]; if (p.arPro) arPro = true; if (p.clubPro && !a.partage) clubPro = true; if (p.casab) casab = true; if (p.gazette === 'num' || p.gazette === 'duo') num = true; if (p.gazette === 'pap' || p.gazette === 'duo') pap = true; });
      const srv = abos.filter((a) => plans[a.formule]).map((a) => ({ srv: true, label: plans[a.formule].name + (a.partage ? ' (offert par ' + (a.titulaire || 'un proche') + ')' : a.offert_admin ? ' (offert par Casa Besports)' : a.cadeau ? ' (offert)' : ''), detail: a.offert_admin ? 'Accès offert' + (a.fin ? (P.estActif(a) ? ' · jusqu’au ' : ' · terminé le ') + date(a.fin) : ' · sans date de fin') : a.partage ? 'Compte famille' + (a.fin && P.estActif(a) ? ' · jusqu’au ' + date(a.fin) : '') : eur(a.montant) + (a.cadeau ? '' : a.periode === 'an' ? ' / an' : ' / mois') + (a.fin ? (P.estActif(a) ? (a.resiliation_prevue || a.cadeau ? ' · jusqu’au ' : ' · renouvelé le ') : ' · terminé le ') + date(a.fin) : ''), status: P.estActif(a) ? (a.resiliation_prevue ? 'Résilié' : 'Actif') : 'Terminé' }))
        .concat(cmds.map((c) => ({ srv: true, label: 'Commande ' + c.numero, detail: (c.lignes || []).reduce((n, l) => n + (l.quantite || 0), 0) + ' article(s) · ' + eur(c.montant) + ' · ' + date(c.cree_le), status: { payee: 'Payée', preparee: 'En préparation', expediee: 'Expédiée', retiree: 'Retirée', remboursee: 'Remboursée', annulee: 'Annulée' }[c.statut] || c.statut })));
      const st = { orders: srv.concat(this.state.orders.filter((o) => !o.srv)), paidSubs: actifs.some((a) => !a.partage && !a.offert_admin), arPro, clubPro };
      if (abos.length) st.subs = { casab, gazette: num && pap ? 'duo' : pap ? 'pap' : num ? 'num' : null };
      this.setState(st);
      // Retour de Stripe : l'avis de paiement peut arriver quelques secondes après la personne
      if (again > 0 && this._waitPaid && !actifs.some((a) => a.formule === this._waitPaid)) setTimeout(() => this.loadPaid(again - 1), 3000);
      else if (this._waitPaid && actifs.some((a) => a.formule === this._waitPaid)) { this._waitPaid = null; this.say('Votre abonnement est actif. Merci !'); }
    });
  }
  stripeReturn() {
    const P = window.CasaPaiement; const r = P && P.retour; if (!r) return;
    P.retour = null;
    setTimeout(() => {
      if (r.etat === 'annule') {
        const cart = r.type === 'commande' ? P.reprendrePanier() : [];
        if (cart.length) this.setState({ cart });
        this.say('Paiement annulé : rien n’a été débité.' + (cart.length ? ' Votre panier est toujours là.' : ''));
        return;
      }
      if (r.type === 'livre') { if (window.CasaBibliotheque) window.CasaBibliotheque.retourPaiement(this, r); return; }
      if (r.type === 'cloud') { this.say(r.etat === 'annule' ? 'Paiement annulé : rien n’a été débité.' : 'Paiement reçu : votre capacité BE+ Cloud s’active dans quelques secondes.'); setTimeout(() => this.openCloud({ vue: 'espace' }), 2500); return; }
      if (r.type === 'commande') { try { const pan = P.reprendrePanier(); if (window.CasaAudience) pan.forEach((l) => l && window.CasaAudience.compter('produit', l.id, 'achat')); } catch (e) { P.oublierPanier(); } this.setState({ view: 'order', orderDone: true, orderNo: r.numero, orderPaid: true, cart: [] }); this.say('Paiement reçu. Merci !'); setTimeout(() => this.loadPaid(), 4000); return; }
      if (r.cadeau) { this.say('Paiement reçu : l’abonnement offert est activé pour votre proche. Il lui suffit de créer son compte avec son adresse e-mail.'); return; }
      this._waitPaid = r.formule; this.say('Paiement reçu. Activation de votre abonnement…');
      this.loadPaid(5);
    }, 60);
  }
  // Passage chez Stripe ; si le paiement en ligne n'est pas encore activé, la demande part à l'équipe comme avant
  payOnline(body, fallback) {
    const P = window.CasaPaiement;
    if (!P) { fallback(); return; }
    this.setState({ payBusy: true, formError: '' });
    if (body.type === 'commande') P.garderPanier(this.state.cart);
    P.payer(body).catch((e) => {
      this.setState({ payBusy: false });
      if (e && e.code === 'non_configure') { P.oublierPanier(); fallback(); return; }
      if (e && e.code === 'deja_abonne') { this.say(e.message); this.go('account'); return; }
      this.setState({ formError: (e && e.message) || 'Paiement indisponible pour le moment.' });
    });
  }
  // Demande d'accès à l'espace rédaction (abonné connecté) : table demandes_acces, sinon simple message
  requestAccess() {
    const s = this.state; const A = window.CasaAuth; const motif = s.accMotif.trim();
    if (!s.loggedIn) { this.setState({ loginOpen: true }); return; }
    if (motif.length < 10) { this.say('Présentez-vous en quelques mots (au moins 10 caractères).'); return; }
    this.setState({ accBusy: true });
    const done = (d) => { this.setState({ accBusy: false, accMotif: '', accReq: d || { statut: 'en_attente', cree_le: new Date().toISOString() } }); this.say('Demande envoyée à l’administrateur'); };
    const viaLead = () => this.sendLead({ source: 'Demande d’accès rédaction', name: s.name, email: s.email, phone: s.phone, subject: 'Accès à l’espace rédaction', message: motif });
    if (A && A.requestAccess) A.requestAccess(s.name, motif).then(done, () => { viaLead(); done(null); });
    else { viaLead(); done(null); }
  }
  // Interaction sur l'élément affiché (article, vidéo, produit…) pour les statistiques d'audience (js/audience.js)
  audience(s, quoi) {
    try {
      const A = window.CasaAudience; if (!A) return;
      const t = { article: ['article', 'articleId'], video: ['video', 'videoId'], product: ['produit', 'productId'], club: ['club', 'clubId'], player: ['joueur', 'playerId'] }[s.view];
      if (t && s[t[1]] != null) A.compter(t[0], s[t[1]], quoi); else A.compter('page', s.view || 'home', quoi);
    } catch (e) {}
  }
  prodExists(id) { try { return id != null && (this.more().products || []).some((p) => p.id === id); } catch (e) { return true; } }
  // Rechargement après une modification faite dans l'espace administrateur
  refreshContent() { this._d = null; this._m = null; this._g = null; this._cu = null; this.setState({ tick: (this.state.tick || 0) + 1 }); }
  syncRoute(st, replace) {
    try {
      const h = st.view === 'home' ? '#/' : cbRouteOf(st);
      // Arrivée par une adresse lisible (/actualites/…) : on la garde telle quelle dans la barre d'adresse
      if (!location.hash && location.pathname !== '/' && location.pathname.replace(/\/+$/, '') === cbPathOf(st)) return;
      if (location.hash !== h && !(h === '#/' && !location.hash)) history[replace ? 'replaceState' : 'pushState'](null, '', (location.pathname !== '/' ? '/' + (cbExplicitAppMode() ? '?app=1' : '') : '') + h);
    } catch (e) {}
    this.setTitle(st);
  }
  // Titre de l'onglet du navigateur selon la page affichée
  setTitle(st) {
    // Page affichée, lue par la feuille de style (ex. masquer les boutons flottants pendant un jeu ou un paiement sur téléphone)
    try { document.documentElement.setAttribute('data-cb-view', st.view || 'home'); } catch (e) {}
    try {
      let t = CB_TITLES[st.view];
      try {
        const D = this.data();
        if (st.view === 'club') t = ((D.clubs || []).find((c) => c.id === st.clubId) || {}).name;
        else if (st.view === 'player') t = ((D.players || []).find((c) => c.id === st.playerId) || {}).name;
        else if (st.view === 'article') t = ((this.allArticles() || []).find((a) => a.id === st.articleId) || {}).title;
        else if (st.view === 'discipline') t = st.discId;
      } catch (e) {}
      const LG = window.CasaLang; const en = LG && LG.lang === 'en'; const it = LG && LG.lang === 'it';
      document.title = (t ? (LG ? LG.t(t) : t) + ' · ' : '') + (en ? 'Casa Besports — sports media of the Cotentin' : it ? 'Casa Besports — il media sportivo del Cotentin' : 'Casa Besports — le média sport du Cotentin');
      const md = document.querySelector('meta[name="description"]');
      if (md) {
        if (!this._metaDesc) this._metaDesc = md.getAttribute('content');
        const A = window.CASA_APROPOS || {};
        md.setAttribute('content', st.view === 'about' ? ((en ? 'Our story: ' : 'Notre histoire : ') + ((en && A.soustitreEn) || A.soustitre || '')) : this._metaDesc);
      }
      // Adresse officielle et aperçu de partage de la page affichée
      const a0 = st.view === 'article' ? (this.allArticles() || []).find((a) => a.id === st.articleId) : null;
      if (a0 && a0.dek && md) md.setAttribute('content', a0.dek);
      const setMeta = (sel, attr, val) => { const el = document.querySelector(sel); if (el && val) { if (!el.dataset.orig) el.dataset.orig = el.getAttribute(attr) || ''; el.setAttribute(attr, val); } else if (el && el.dataset.orig != null) el.setAttribute(attr, el.dataset.orig); };
      const can = st.view === 'home' ? '' : cbUrlOf(st);
      setMeta('link[rel="canonical"]', 'href', can);
      setMeta('meta[property="og:url"]', 'content', can);
      setMeta('meta[property="og:title"]', 'content', st.view === 'home' ? '' : document.title);
      setMeta('meta[property="og:image"]', 'content', a0 && a0.img ? new URL(a0.img, cbSite() + '/').href : '');
    } catch (e) {}
  }
  back() {
    const h = this.state.hist.slice();
    const prev = h.pop() || { view: 'home' };
    if (this.state.listening) this.stopVoix();
    this.setState(Object.assign({ hist: h, summary: false, listening: false, playing: false, formError: '' }, prev));
    try { window.scrollTo(0, 0); } catch (e) {}
    this.syncRoute(Object.assign({}, this.state, prev), true);
  }
  say(msg) {
    this.setState({ toast: msg });
    clearTimeout(this._t);
    this._t = setTimeout(() => this.setState({ toast: '' }), 2400);
  }
  toggleIn(key, id, on, off) {
    const list = this.state[key];
    const has = list.indexOf(id) >= 0;
    this.setState({ [key]: has ? list.filter((x) => x !== id) : list.concat([id]) });
    if (has ? off : on) this.say(has ? off : on);
  }

  refreshPensee() {
    const id=this._authFor;
    clearTimeout(this._penseeTimer);
    if(!id) return;
    window.CasaAuth.db(c=>c.rpc('pensee_be')).then(pensee=>{
      if(this._authFor===id) this.setState({pensee});
    }).catch(()=>{});
    this._penseeTimer=setTimeout(()=>this.refreshPensee(), 3600000-Date.now()%3600000+2000);
  }
  renderVals() {
    const s = this.state;
    const D = this.data();
    // Médiathèque : plus d'images d'exemple proposées par défaut (choix de l'administrateur, 2026-12-21) ; seules les photos ajoutées restent
    const libImgs = [];
    const RXD = typeof CasaRedac !== 'undefined' ? CasaRedac.data(this, { libImgs, videos: D.videos }) : null;
    const X = this.more();
    // Compétition d'un match retrouvée par index (au lieu de parcourir la liste à chaque match et à chaque tri)
    const compIdx = {};
    const compDe = (sp, id) => { let ix = compIdx[sp]; if (!ix) { ix = compIdx[sp] = new Map(); (X.comps[sp] || []).forEach((c) => { if (c && !ix.has(c.id)) ix.set(c.id, c); }); } return ix.get(id); };
    const ARTS = this.allArticles();
    // Valeurs de secours quand une rubrique est encore vide (aucune page de détail n'est alors accessible)
    const EMPTY_ART = { id: '', sport: '', tag: 'Bientôt', date: '', read: '', premium: false, img: IMG_DEFAUT, alt: 'Casa Besports', title: 'Les premiers articles arrivent', dek: 'La rédaction Casa Besports prépare ses premiers récits du sport dans le Cotentin.', clubs: [], points: [], body: '' };
    const EMPTY_VID = { id: '', tag: '', date: '', img: IMG_DEFAUT, alt: '', title: '', dek: '', url: '' };
    const EMPTY_PROD = { id: '', line: 'casa', name: '', short: '', price: 0, type: 'tee', img: IMG_DEFAUT, gallery: [], colors: [{ name: 'Marine', hex: '#0f2236' }], sizes: null, perso: null, flag: '', mark: 'CASA', pop: 0, isNew: false, desc: '' };
    const showPlaces = this.props.showPlaces ?? true;
    const accent = 'var(--acc)'; // couleur d’action du thème : noir sur fond clair, blanc sur fond sombre (theme.css)
    const showBg = this.props.showBg ?? true;
    const k = (this.props.bgIntensity ?? 40) / 100;
    const eur = (n) => (Math.round(n * 100) / 100).toFixed(2).replace('.', ',') + ' €';
    const eur0 = (n) => (n % 1 === 0 ? String(n) : n.toFixed(2).replace('.', ',')) + ' €';
    const norm = (t) => (t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const clubById = (id) => D.clubs.find((c) => c.id === id) || ((D.clubAlias || {})[id] ? D.clubs.find((c) => c.id === D.clubAlias[id]) : undefined);
    const monoColors = ['#0f2236', '#20405e', '#9a6410', '#18705f', '#7a2a33', '#3a4a78'];
    const initials = (n) => n.replace(/^(AS|ES|FC|CS|US|UC|SC|PL|USON|UST)\s/, '').split(/[\s-]+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
    const pill = (on) => ({ bg: on ? 'var(--inv-bg)' : 'var(--surface)', fg: on ? 'var(--on-inv)' : 'var(--text)', border: on ? 'var(--ink)' : 'var(--line-2)', pressed: on ? 'true' : 'false' });
    const subscribed = !!s.subs.casab;
    const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
    const MONTHS_L = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
    const DOW = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
    const pd = (iso) => { iso = cbIso(iso); if (!iso) return null; const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
    const dateLabel = (iso) => { const d = pd(iso); return d ? DOW[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()] : 'Date à confirmer'; };

    // ---------- articles / clubs / joueurs ----------
    const fmtLong = (iso) => { try { return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return ''; } };
    const art = (a) => {
      const saved = s.saved.indexOf(a.id) >= 0;
      const pubIso = (a.publierLe && new Date(a.publierLe) <= new Date() ? a.publierLe : '') || a.creeLe || '';
      const modIso = a.modifieLe && (!pubIso || String(a.modifieLe).slice(0, 10) > String(pubIso).slice(0, 10)) ? a.modifieLe : '';
      return Object.assign({}, a, {
        open: () => this.go('article', { articleId: a.id }),
        toggleSave: () => this.toggleIn('saved', a.id, 'Ajouté à vos favoris', 'Retiré de vos favoris'),
        saveCloud: () => this.saveArticleCloud(a, pubIso),
        saveFill: saved ? 'currentColor' : 'none', saveColor: saved ? 'var(--gold-text)' : 'var(--text)', saveLabel: saved ? 'Retirer des favoris' : 'Ajouter aux favoris',
        hasBody: !!a.body, noBody: !a.body, blocks: a.body ? this.blocksOf(a.body, true, true) : [], author: a.author || 'la rédaction',
        pubLabel: pubIso ? fmtLong(pubIso) : (a.date || ''), hasPub: !!(pubIso || a.date), pubIso: pubIso || '',
        modLabel: modIso ? fmtLong(modIso) : '', hasMod: !!modIso, credit: a.credit || '', hasCredit: !!a.credit, hasCaption: !!(a.credit || a.alt),
        teaser: (String(a.body || '').split(/\n\s*\n/).map((x) => x.trim()).find((x) => x && !/^(#|>|!\[|-)/.test(x)) || a.dek || '').slice(0, 320)
      });
    };
    const clubV = (c, i) => {
      const f = s.follows.indexOf(c.id) >= 0;
      return Object.assign({}, c, {
        initials: initials(c.name), mono: monoColors[(i ?? D.clubs.indexOf(c)) % monoColors.length],
        // Logo dans le rond (sinon les initiales) et infos clés de la carte : niveau, création, stade
        hasLogo: !!c.logo, noLogo: !c.logo, logo: c.logo || '',
        niveau: c.niveau || '', hasNiveau: !!c.niveau, fondation: c.fondation ? 'Fondé en ' + c.fondation : '', hasFondation: !!c.fondation, stade: c.stade || '', hasStade: !!c.stade,
        lieu: [c.sport, c.city].filter(Boolean).join(' · '),
        hasHandi: !!(c.handi && c.handi.length), handiTxt: (c.handi || []).join(' · '),
        open: () => this.go('club', { clubId: c.id, clubTab: 'articles' }),
        toggleFollow: () => this.toggleIn('follows', c.id, 'Vous suivez ' + c.name, 'Vous ne suivez plus ' + c.name),
        fLabel: f ? 'Suivi ✓' : 'Suivre', fBg: f ? 'var(--inv-bg)' : 'var(--surface)', fFg: f ? 'var(--on-inv)' : 'var(--ink)'
      });
    };
    const playerV = (p) => Object.assign({}, p, { club: p.clubLabel, hasImg: !!p.img, noImg: !p.img, ph: p.num || String(p.name || '').split(/\s+/).map((w) => w.charAt(0)).join('').slice(0, 3).toUpperCase(), open: () => this.go('player', { playerId: p.id }),
      hasCredit: !!(p.credit && p.img), creditTxt: p.credit ? ('Photo : ' + p.credit.auteur + ' · ' + p.credit.licence + ' · Wikimedia Commons') : '', creditUrl: (p.credit && p.credit.lien) || '',
      hasSource: !!p.source, noSource: !p.source, sourceWp: (p.source && p.source.wikipedia) || '', sourceWd: (p.source && p.source.wikidata) || '',
      sourceDate: p.source && p.source.verifie ? new Date(p.source.verifie + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : '',
      isNormand: !!p.normand, lieu: [p.ville, p.departement].filter(Boolean).join(' · ') });
    const vidV = (v) => { const dm = RXD && RXD.media.find((m) => m.id === 'video:' + v.id); const duree = (dm && dm.duree) || v.duree || ''; return Object.assign({}, v, { open: () => this.go('video', { videoId: v.id }), duree, hasDuree: !!duree }); };

    // ---------- matchs ----------
    const compLabel = (sp, id) => (compDe(sp, id) || { label: id }).label;
    const openClubByTeam = (t) => () => { const id = X.teamClub[t]; if (id) this.go('club', { clubId: id, clubTab: 'matchs' }); else this.say('Club non référencé pour l’instant'); };
    const pronoOpts = (m) => {
      const mine = s.pronos[m.id];
      return [['1', cbNomEquipe(m.home, m.sport).split(' ').slice(-1)[0] + ' gagne'], ['N', 'Match nul'], ['2', cbNomEquipe(m.away, m.sport).split(' ').slice(-1)[0] + ' gagne']].map(([v, label]) => Object.assign(pill(mine === v), { label,
        pick: () => { this.setState({ pronos: Object.assign({}, s.pronos, { [m.id]: v }) }); this.say('Prono enregistré'); } }));
    };
    const matchV = (m) => {
      const live = m.status === 'live';
      const done = m.status === 'done';
      const minute = live ? (m.sport === 'Basketball' ? Math.min(40, m.minute + s.tick) : Math.min(90, m.minute + s.tick)) : 0;
      const hasScore = m.hs !== null && m.hs !== undefined;
      const rem = s.reminders.indexOf(m.id) >= 0;
      const statusLabel = live ? 'En direct · ' + minute + (m.sport === 'Basketball' ? '′ de jeu' : '′') : done ? (m.note || 'Terminé') : 'À venir';
      return Object.assign({}, m, {
        compId: m.comp, compLabel: compLabel(m.sport, m.comp), comp: compLabel(m.sport, m.comp), dateLabel: dateLabel(m.date),
        hs: hasScore ? String(m.hs) : '–', as: hasScore ? String(m.as) : '–',
        scoreMid: hasScore ? m.hs + ' – ' + m.as : (done ? '·' : 'vs'),
        statusLabel, stColor: live ? 'var(--danger)' : done ? 'var(--muted)' : 'var(--gold-text)', pulse: live ? 'pulse' : '',
        progress: live ? Math.round(minute / (m.sport === 'Basketball' ? 40 : 90) * 100) + '%' : done ? '100%' : '0%',
        vLabel: m.verified ? 'Vérifié' : 'À confirmer', vColor: m.verified ? 'var(--success)' : 'var(--gold-text)',
        homeW: hasScore && m.hs > m.as ? '800' : '600', awayW: hasScore && m.as > m.hs ? '800' : '600',
        homeN: cbNomEquipe(m.home, m.sport), awayN: cbNomEquipe(m.away, m.sport), homeWin: hasScore && +m.hs > +m.as ? 'is-win' : '', awayWin: hasScore && +m.as > +m.hs ? 'is-win' : '',
        open: () => this.setState({ matchId: m.id }),
        openTon: () => { this.setState({ matchId: null }); if (window.CasaOuvrirTonMatch) window.CasaOuvrirTonMatch(m.id); },
        upcoming: m.status === 'up', opts: pronoOpts(m),
        rLabel: rem ? 'Rappel activé ✓' : 'Me le rappeler', rBg: rem ? 'var(--inv-bg)' : 'var(--surface)', rFg: rem ? 'var(--on-inv)' : 'var(--ink)',
        toggleRemind: () => this.toggleIn('reminders', m.id, 'Rappel activé', 'Rappel retiré'),
        hasArticle: !!m.article, openArticle: () => this.go('article', { articleId: m.article }),
        openHome: openClubByTeam(m.home), openAway: openClubByTeam(m.away)
      });
    };
    const allM = X.matches.map(matchV);
    // Le rendez-vous de l'accueil : le prochain match à venir (contenus/sport.js), sinon le bloc est masqué
    const todayIso = new Date().toISOString().slice(0, 10);
    const rdvM = allM.filter((m) => m.status === 'up' && (!m.date || m.date >= todayIso)).sort((a, b) => ((a.date || '') + (a.time || '') > (b.date || '') + (b.time || '') ? 1 : -1))[0];
    const rdv = rdvM ? { has: true, home: cbNomEquipe(rdvM.home, rdvM.sport), away: cbNomEquipe(rdvM.away, rdvM.sport), comp: rdvM.compLabel || '', when: [rdvM.dateLabel, rdvM.time, rdvM.venue].filter(Boolean).join(' · '),
      open: () => this.setState({ matchId: rdvM.id }) } : { has: false, home: '', away: '', comp: '', when: '', open: () => {} };
    const byDate = (a, b) => (a.date || '9999') < (b.date || '9999') ? -1 : 1;

    // ---------- navigation ----------
    // Barre épurée : Clubs et Club House ne font qu'une rubrique, Culture passe dans « Plus », les offres et les partenaires sont en accès direct
    // Ordre en trois familles : Attirer (Terrain, actualités, vidéos) · Fidéliser (Clubs, Vestiaire) (Partenaires et Offres dans « Plus », Casa PRO = bouton PRO, boutique = icône panier)
    const navDefs = [['Le Terrain', 'live', 'Attirer'], ['Actualités', 'news', 'Attirer'], ['Vidéos', 'videos', 'Attirer'], ['Clubs', 'clubs', 'Fidéliser'], ['Vestiaire', 'vestiaire', 'Fidéliser']];
    const sectionOf = { map: 'live', handisport: 'clubs', clubhouse: 'clubs', players: 'clubs', article: 'news', video: 'videos', discipline: 'clubs', disciplines: 'clubs', club: 'clubs', player: 'players', checkout: 'offers', product: 'shop', order: 'shop', cv: 'account' };
    const activeSec = sectionOf[s.view] || s.view;
    const nav = navDefs.map(([label, v, groupe], i) => ({ label, groupe, cls: i > 0 && navDefs[i - 1][2] !== groupe ? 'nav-sep' : '', color: activeSec === v ? 'var(--ink)' : 'var(--muted)', line: activeSec === v ? accent : 'transparent', go: () => this.go(v) }));
    // Menu « Plus » regroupé en trois familles (les mêmes rubriques alimentent l'accès direct de l'accueil)
    const goV = (v, extra) => () => this.go(v, extra || {});
    const ouvrirRocher = () => { this.setState({ moreOpen: false, menuOpen: false }); try { if (window.CasaBilan) window.CasaBilan.compter('rocher', 'site', 'menu', true); } catch (e) {} window.open(cbRocherLien(false), '_blank', 'noopener'); };
    const mapGo = (items) => items.map(([label, v, sub]) => ({ label, sub, cls: '', go: v === 'rocher' ? ouvrirRocher : v === 'ar:lineup' || v === 'ar:banc' ? () => { this.setState({ moreOpen: false, menuOpen: false }); this.openAR(v.slice(3)); } : v.indexOf('badge:') === 0 ? () => { this.setState({ moreOpen: false, menuOpen: false }); if (window.CasaBadge) { if (v === 'badge:mon') window.CasaBadge.ouvrir(); else window.CasaBadge.trombinoscope(); } } : v === 'clubhouse:discussions' ? goV('clubhouse', { chTab: 'discussions' }) : goV(v) }));
    // Menu « Plus » épuré (sans doublons) : seulement ce qu'on ne trouve nulle part ailleurs.
    // Retirés car accessibles ailleurs : Le Vestiaire (barre du haut et du bas), Discussions (Clubs › Club House),
    // Mon quotidien (Mon espace), Météo (Le Terrain), Espace administrateur et rédaction (boutons Admin / Rédaction, Mon espace),
    // Mon badge BE+ (Espace rédaction), Trombinoscope (Espace rédaction et pied de page)
    const menuGroups = [
      { titre: 'À voir, à lire, à jouer', cls: 'mn-main', items: mapGo([['Le podcast', 'podcast', 'Émissions et réactions d’après-match'], ['Banc Tactique', 'ar:banc', 'Le tableau blanc du coach : schémas animés et exportés en vidéo'], ['Les Échappées', 'culture', 'Sport, nature et patrimoine du Cotentin'], ['Bibliothèque', 'bibliotheque', 'Livres numériques gratuits ou à acheter'], ['Ma carte', 'carte', 'Carte membre, QR code et avantages partenaires'], ['Jeux', 'jeux', 'Le quiz du bus, La Grille BE+']]) },
      { titre: 'Casa Besports', cls: 'mn-mini', items: mapGo([['Offres', 'offers', 'Les abonnements BE+'], ['Partenaires', 'partners', 'Commerces et marques partenaires'], ['ROCHER', 'rocher', 'Suivre ses comptes et son épargne'], ['À propos', 'about', 'Notre histoire'], ['Contact', 'contact', 'Écrire à la rédaction']])
        // Pictogrammes des liens du bas (2026-12-21) : offre (étiquette), partenaires (boutique), ROCHER (son logo, 2026-12-30 ; les avis sont passés en pied de page), à propos (i), contact (enveloppe)
        .map((n, i) => Object.assign(n, { hasIco: i !== 2, hasRk: i === 2, ico: ['M3 12V4h8l10 10-8 8z M7.5 8.5h.01', 'M3 9l1.5-5h15L21 9 M3 9h18v11H3z M3 9a3 3 0 0 0 6 0a3 3 0 0 0 6 0a3 3 0 0 0 6 0 M10 20v-5h4v5', '', 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z M12 11v6 M12 7.5v.01', 'M3 5h18v14H3z M3 6l9 7 9-7'][i] })) }
    ];
    // « Toutes les rubriques » (bloc facultatif de l'accueil) reste le plan complet du site
    const planGroups = [
      { titre: 'À voir, à écouter', items: mapGo([['Le podcast', 'podcast', 'Émissions et réactions d’après-match'], ['Banc Tactique', 'ar:banc', 'Le tableau blanc du coach : schémas animés et exportés en vidéo'], ['Les Échappées', 'culture', 'Sport, nature et patrimoine du Cotentin'], ['Bibliothèque', 'bibliotheque', 'Livres numériques gratuits ou à acheter']]) },
      { titre: 'Au quotidien', items: mapGo([['Le Vestiaire', 'vestiaire', 'Planning, présences et fil de mon club'], ['Discussions', 'clubhouse:discussions', 'Le chat entre amis : groupes ouverts ou à huis clos'], ['Mon quotidien', 'private', 'Victoire du jour, agenda, listes, activité, budget sport'], ['Météo', 'meteo', 'Prévisions et conditions de jeu'], ['Jeux', 'jeux', 'Le quiz du bus, La Grille BE+']]) },
      { titre: 'Casa Besports', items: mapGo([['Offres', 'offers', 'Les abonnements BE+'], ['Partenaires', 'partners', 'Commerces et marques partenaires'], ['Vos avis sur BE+', 'avis', 'Notes et commentaires des membres'], ['À propos', 'about', 'Notre histoire'], ['Trombinoscope', 'badge:trombi', 'Les correspondants agréés BE+'], ['Contact', 'contact', 'Écrire à la rédaction']]) }
    ];
    // Les Trophées BE+ : rubrique spéciale, grisée et réservée à l'administrateur tant qu'elle n'est pas rendue publique (contenus/trophees.js › public)
    const trPublic = !!(window.CASA_TROPHEES || {}).public;
    const trItem = (trPublic || s.role === 'admin') ? { label: 'Les Trophées BE+', sub: trPublic ? 'La soirée des trophées du sport local' : 'Rubrique privée · visible par l’administrateur seulement', cls: trPublic ? '' : 'mn-prive', go: goV('trophees') } : { label: 'Les Trophées BE+', sub: 'Bientôt : la soirée des trophées du sport local', cls: 'mn-prive', go: () => this.say('Les Trophées BE+ arrivent bientôt.') };
    if (trPublic) { const it = menuGroups[0].items, iJ = it.findIndex(x => x.label === 'Jeux'); it.splice(iJ < 0 ? it.length : iJ, 0, trItem); }
    else { Object.assign(menuGroups[1], { titre: 'Les Trophées BE+', go: trItem.go }); } // pas encore publique : remplace le titre « Casa Besports » au-dessus d'Offres, Partenaires…
    menuGroups.forEach((g) => { g.noGo = !g.go; });
    const moreNav = [].concat(...menuGroups.map((g) => g.items));
    // Accueil : toutes les rubriques du site, en accès direct
    const rubriques = [{ titre: 'L’essentiel', items: [['Le Terrain', 'live', 'Scores, agenda et classements'], ['Actualités', 'news', 'Récits et résultats'], ['Clubs', 'clubs', 'Les clubs et le Club House'], ['Boutique', 'shop', 'Maillots et collections'], ['Offres', 'offers', 'BE+, La Gazette et Casa PRO'], ['Partenaires', 'partners', 'Les entreprises qui nous soutiennent']].map(([label, v, sub]) => ({ label, sub, go: goV(v) })) }].concat(planGroups);

    // ---------- accueil ----------
    const liveCount = allM.filter((m) => m.status === 'live').length;
    const gateways = [
      { eb: liveCount + ' match(s) en direct', title: 'Le Terrain', sub: 'Résultats, agenda et classements de chaque discipline.', cta: 'Voir les scores', go: () => this.go('live'), deep: 'cb-deep', bg: 'var(--inv-bg)', fg: 'var(--on-inv)', subColor: 'var(--on-inv-2)', ebColor: 'var(--gold-on-inv)', ctaColor: accent, dot: '#e03040', pulseClass: 'pulse' },
      { eb: 'Récits du terrain', title: 'Actualités', sub: 'Reportages, portraits et coulisses du sport local.', cta: 'Lire l’actu', deep: '', go: () => this.go('news'), bg: 'var(--surface-2)', fg: 'var(--ink)', subColor: 'var(--text-2)', ebColor: 'var(--gold-text)', ctaColor: 'var(--ink)', dot: 'var(--ink)', pulseClass: '' },
      { eb: 'Avec Cherwood', title: 'Boutique', sub: 'Vêtements, maillots floqués et goodies.', cta: 'Faire un tour', deep: '', go: () => this.go('shop'), bg: 'var(--acc)', fg: 'var(--on-acc)', subColor: 'var(--on-acc)', ebColor: 'var(--on-acc)', ctaColor: 'var(--on-acc)', dot: 'var(--on-acc)', pulseClass: '' },
      { eb: 'Le mag', title: 'La Gazette', sub: 'Numérique, papier ou les deux.', cta: 'S’abonner', deep: '', go: () => this.go('offers', { offerTab: 'La Gazette' }), bg: 'var(--sand)', fg: 'var(--ink)', subColor: 'var(--text-2)', ebColor: 'var(--gold-text)', ctaColor: 'var(--ink)', dot: 'var(--ink)', pulseClass: '' }
    ];

    // ---------- actualités ----------
    const allA = ARTS.map(art);
    // Filtres = les sports des articles réellement publiés (plus de bouton qui mène à une liste vide)
    const cats = ['Tous'].concat(Array.from(new Set(allA.map((a) => a.sport).concat(s.cat !== 'Tous' ? [s.cat] : []).filter(Boolean))).sort((x, y) => x.localeCompare(y, 'fr')));
    const q = norm(s.q.trim());
    const newsArticles = allA.filter((a) => (s.cat === 'Tous' || a.sport === s.cat) && (!s.premiumOnly || a.premium) && (!s.savedOnly || s.saved.indexOf(a.id) >= 0) &&
      (!q || norm(a.title + ' ' + a.dek + ' ' + a.tag + ' ' + a.sport + ' ' + a.clubs.map((c) => (clubById(c) || {}).name).join(' ')).includes(q)));
    const chips = cats.map((c) => Object.assign(pill(c === s.cat), { label: c, pick: () => this.setState({ cat: c }) }));
    // Rubriques BE+ : une rangée par rubrique, chacune avec son format de carte (CB_ARTICLE_RUBRIQUES)
    const rubSel = s.newsRub || '';
    const rubOf = (a) => cbRubrique(a).id;
    const rubCard = (a) => {
      const R = cbRubrique(a), d = cbRubriqueDetails(a), pts = (a.points || []).filter((x) => x && String(x).trim()).slice(0, 2);
      const dm = /^(\d{1,2})\s+(\S+)/.exec(String(a.date || ''));
      return Object.assign({}, a, { rub: R.label, score: d.score, hasScore: !!d.score, noScore: !d.score, quote: d.quote, hasQuote: !!d.quote, question: d.question || a.dek, pts: pts.map((t) => ({ t })), hasPts: pts.length > 0, noPts: !pts.length,
        jour: dm ? dm[1] : '', mois: dm ? dm[2].replace(/\.$/, '') : String(a.date || ''), hasImg: !!a.img, noImg: !a.img, auteur: a.author || 'La rédaction' });
    };
    const rubLay = (id) => ({ isMatch: id === 'match', isPortrait: id === 'portrait', isInterview: id === 'interview', isAnalyse: id === 'analyse', isCoulisses: id === 'coulisses', isHistoire: id === 'histoire', isMagazine: id === 'magazine', isTribune: id === 'tribune', isFil: id === 'fil', isRecits: id === 'recits' });
    const newsRubs = CB_ARTICLE_RUBRIQUES.map((R) => {
      const all = newsArticles.filter((a) => rubOf(a) === R.id), max = all.length; // « Tous » : tous les articles de chaque rubrique, sans limite
      return Object.assign({ id: R.id, titre: R.label, accroche: R.accroche, n: all.length, items: all.slice(0, max).map(rubCard), hasVoir: !rubSel && all.length > max, voir: () => this.setState({ newsRub: R.id }), cls: 'nr-' + R.id }, rubLay(R.id));
    });
    const rubCount = (id) => newsArticles.filter((a) => rubOf(a) === id).length;
    const newsRubChips = [{ label: 'Tout', n: String(newsArticles.length), cls: !rubSel ? 'on' : '', on: String(!rubSel), go: () => this.setState({ newsRub: '' }) }]
      .concat(CB_ARTICLE_RUBRIQUES.map((R) => { const n = rubCount(R.id); return { label: R.label, n: String(n), cls: (rubSel === R.id ? 'on' : '') + (n ? '' : ' vide'), on: String(rubSel === R.id), go: () => this.setState({ newsRub: rubSel === R.id ? '' : R.id }) }; }));
    const rubCur = rubSel ? CB_ARTICLE_RUBRIQUES.find((R) => R.id === rubSel) : null;
    const newsRows = newsRubs.filter((r) => (rubSel ? r.id === rubSel : r.n > 0));
    const newsRubVide = !!rubCur && rubCount(rubSel) === 0;
    const feed = allA.filter((a) => a.clubs.some((c) => s.follows.indexOf(c) >= 0)).slice(0, 3);

    // ---------- article ----------
    const curA = ARTS.find((a) => a.id === s.articleId) || ARTS[0] || EMPTY_ART;
    const artObj = art(curA);
    artObj.openSport = () => this.go('discipline', { discId: curA.sport });
    // Décor de lecture choisi dans l'admin (gazette d'époque, papier clair) : appliqué à toute la page
    const maree = s.view === 'article' ? cbSignatureMaree(curA) : null;
    artObj.maree = maree;
    artObj.standardLayout = !maree;
    artObj.mareeClass = maree ? 'art-signature-maree' : '';
    artObj.galleryLabel = maree ? 'En images' : 'Galerie photo';
    artObj.clubLabel = maree ? 'Les fiches clubs' : 'Clubs cités';
    const decor = !maree && s.view === 'article' && /^(gazette|papier)$/.test(curA.decor || '') ? curA.decor : '';
    try { if ((document.documentElement.getAttribute('data-decor') || '') !== decor) { if (decor) document.documentElement.setAttribute('data-decor', decor); else document.documentElement.removeAttribute('data-decor'); } } catch (e) {}
    // Gazette : sur grand écran, d'autres articles du site apparaissent floutés dans les marges, comme sur une page de journal
    const gzAutres = decor === 'gazette' ? ARTS.filter((a) => a.id !== curA.id && !a.brouillon).slice(0, 6).map((a) => ({
      isArt: true, isPub: false, tag: a.tag || a.sport || '', title: a.title, img: a.img || '', hasImg: !!a.img,
      txt: cbTexte(a.dek ? a.dek + ' ' + (a.body || '') : a.body).slice(0, 420) + '…',
      open: () => this.go('article', { articleId: a.id }) })) : [];
    // Encarts sponsors (contenus/encarts.js, section « Encarts sponsors » de l'admin), affichés nets ; sans sponsor : un emplacement à vendre
    const encA = cbEncarts('articles', curA.sport);
    const pubs = encA.map((e) => ({ isPub: true, isArt: false, kicker: 'Partenaire', nom: e.nom, texte: e.texte, img: e.img, hasImg: !!e.img, lien: e.lien || '/partenaires', target: e.lien ? '_blank' : '_self' }));
    if (!pubs.length) pubs.push({ isPub: true, isArt: false, kicker: 'Espace partenaire', nom: 'Votre marque ici', texte: 'Associez votre entreprise aux histoires du sport local.', img: '', hasImg: false, lien: '/pro', target: '_self' });
    const gzG = gzAutres.filter((x, i) => i % 2 === 0), gzD = gzAutres.filter((x, i) => i % 2 === 1);
    if (gzAutres.length) { gzG.splice(1, 0, pubs[0]); if (pubs[1] || gzD.length) gzD.splice(1, 0, pubs[1] || pubs[0]); }
    const gzSide = { on: gzAutres.length > 0, gauche: gzG, droite: gzD };
    // Encart dans le texte de l'article (téléphone et ordinateur) : après le 3e paragraphe, ou à la fin ; un encart du sport de l'article passe avant les autres
    if (encA.length && Array.isArray(artObj.blocks) && artObj.blocks.length) {
      const pool = encA.some((e) => e.sport) ? encA.filter((e) => e.sport) : encA;
      const h = String(curA.id || '').split('').reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
      const e = pool[h % pool.length];
      const bk = { isPub: true, nom: e.nom, texte: e.texte, hasTexte: !!e.texte, img: e.img, hasImg: !!e.img, fond: e.fond, lien: e.lien || '/partenaires', target: e.lien ? '_blank' : '_self' };
      let nP = 0, at = artObj.blocks.length;
      for (let i = 0; i < artObj.blocks.length; i++) { if (artObj.blocks[i].isP && ++nP === 3) { at = i + 1; break; } }
      artObj.blocks = artObj.blocks.slice(0, at).concat([bk], artObj.blocks.slice(at));
    }
    if (maree) artObj.blocks = maree.decorate(artObj.blocks);
    // Grand écran : sommaire « Dans cet article » dans la colonne de gauche (intertitres du texte)
    artObj.chapitres = [];
    if (Array.isArray(artObj.blocks)) artObj.blocks.forEach((b, i) => {
      if (!b.isH && !b.isMareePause) return;
      const anchor = 'art-ch-' + i;
      b.anchor = anchor;
      artObj.chapitres.push({ t: b.t, href: '#' + anchor, go: (ev) => { if (ev && ev.preventDefault) ev.preventDefault(); const el = document.getElementById(anchor); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } });
    });
    artObj.hasChapitres = artObj.chapitres.length > 1;
    artObj.points = cbResume(curA).map((t) => ({ t }));
    artObj.hasPoints = artObj.points.length > 0;
    artObj.clubs = curA.clubs.map((id) => clubById(id)).filter(Boolean).map((c) => clubV(c));
    artObj.hasClubs = artObj.clubs.length > 0;
    let videoUrl = '', inlineVideo = false;
    try {
      if (curA.video && curA.video.url) {
        const video = new URL(curA.video.url, window.location.href);
        if (['https:', 'http:'].includes(video.protocol) && !video.username && !video.password) {
          videoUrl = video.href;
          const storage = new URL((window.CASA_SUPABASE || {}).url || window.location.href);
          inlineVideo = video.protocol === 'https:' && video.origin === storage.origin &&
            /^\/storage\/v1\/object\/public\/site\/redaction\/[a-f0-9-]+\/videos\/[a-z0-9-]+\.(mp4|mov|webm)$/i.test(video.pathname);
        }
      }
    } catch (_) {}
    artObj.hasVideo = !!videoUrl && (!curA.premium || subscribed);
    artObj.inlineVideo = inlineVideo && !curA.premium;
    artObj.videoUrl = (window.CasaMedia || String)(videoUrl);
    artObj.videoDur = curA.video ? curA.video.duree || '' : ''; artObj.hasVideoDur = !!artObj.videoDur;
    const linkedA = (curA.related || []).map((id) => allA.find((a) => a.id === id)).filter(Boolean);
    const related = linkedA.concat(allA.filter((a) => a.id !== curA.id && linkedA.indexOf(a) < 0 && (a.sport === curA.sport || a.clubs.some((c) => curA.clubs.indexOf(c) >= 0)))).slice(0, 3);
    const locked = curA.premium && !subscribed;
    const fontSizes = ['16px', '18px', '20px', '23px'];
    const reactions = ['Bravo', 'Quelle ambiance', 'Fierté locale'].map((r) => Object.assign(pill(s.reaction === r), { label: r, pick: () => { this.setState({ reaction: s.reaction === r ? null : r }); if (s.reaction !== r) { this.say('Merci pour votre réaction'); this.audience(s, 'reaction'); } } }));

    // ---------- vidéos ----------
    const lpVideos = this.loupe('videos', 'Titre, club, joueur…');
    const videos = D.videos.filter((v) => lpVideos.match([v.title, v.club, v.sport, v.cat, v.tag, v.desc, v.excerpt])).map(vidV);
    // Classement par formats BE+ : une vidéo « à la une » (la plus récente du filtre), puis une rangée par format
    const vfSel = s.vidFormat || '';
    const vfAll = videos.map((v) => Object.assign(v, { format: cbVideoFormat(v) }));
    const vfCount = (id) => vfAll.filter((v) => v.format === id).length;
    const vfIds = CB_VIDEO_FORMATS.map((f) => f.id).concat(vfAll.some((v) => !CB_VIDEO_FORMATS.some((f) => f.id === v.format)) ? Array.from(new Set(vfAll.map((v) => v.format).filter((id) => !CB_VIDEO_FORMATS.some((f) => f.id === id)))) : []);
    const vfShown = vfSel ? vfAll.filter((v) => v.format === vfSel) : vfAll;
    const vfTop = vfShown[0] || null;
    const vidFmt = {
      chips: [{ label: 'Tout', n: String(vfAll.length), on: !vfSel, vide: false, cls: !vfSel ? 'on' : '', go: () => this.setState({ vidFormat: '' }) }]
        .concat(vfIds.map((id) => { const n = vfCount(id); const f = CB_VIDEO_FORMATS.find((x) => x.id === id); return { label: f ? f.court : id, n: n ? String(n) : 'bientôt', on: vfSel === id, vide: !n, cls: (vfSel === id ? 'on' : '') + (n ? '' : ' vide'), go: () => { if (n) this.setState({ vidFormat: vfSel === id ? '' : id }); } }; })),
      top: vfTop ? Object.assign({}, vfTop, { fmt: vfTop.format }) : { title: '', img: '', alt: '', tag: '', date: '', dek: '', fmt: '', open: () => {} }, hasTop: !!vfTop,
      rangs: (vfSel ? [vfSel] : vfIds).map((id) => { const items = vfAll.filter((v) => v.format === id && v !== vfTop); return { titre: id, n: items.length, items, voir: () => this.setState({ vidFormat: id }), hasVoir: !vfSel && vfCount(id) > 4 }; }).filter((r) => r.items.length),
      filtre: vfSel, hasFiltre: !!vfSel, effacer: () => this.setState({ vidFormat: '' })
    };
    const curV = D.videos.find((v) => v.id === s.videoId) || D.videos[0] || EMPTY_VID;
    const curVS = cbVideoSource(curV.url);

    // ---------- disciplines ----------
    const disciplines = D.sports.map((sp) => {
      const na = ARTS.filter((a) => a.sport === sp).length;
      const nv = D.videos.filter((v) => v.sport === sp).length;
      const nc = D.clubs.filter((c) => c.sport === sp).length;
      const any = na + nv + nc > 0;
      return { name: sp, stats: na + ' article' + (na > 1 ? 's' : '') + ' · ' + nv + ' vidéo' + (nv > 1 ? 's' : '') + ' · ' + nc + ' club' + (nc > 1 ? 's' : ''),
        badge: any ? 'Explorer →' : 'Bientôt', badgeColor: any ? 'var(--gold-text)' : 'var(--muted)', bg: any ? 'var(--surface)' : 'var(--surface-3)', open: () => this.go('discipline', { discId: sp }) };
    });
    const dName = s.discId || 'Football';
    const dArts = allA.filter((a) => a.sport === dName);
    const dClubs = D.clubs.filter((c) => c.sport === dName).map((c) => clubV(c));
    const firstComp = (sp) => ((X.comps[sp] || [])[0] || { id: null }).id;
    const disc = { name: dName, stats: (disciplines.find((d) => d.name === dName) || {}).stats, articles: dArts, clubs: dClubs,
      hasArticles: dArts.length > 0, hasClubs: dClubs.length > 0, empty: dArts.length + dClubs.length === 0,
      openBoard: () => this.go('live', { dSport: dName, dComp: firstComp(dName), dTab: 'results' }), openShop: () => this.go('shop') };
    // Plan coté du terrain « tableau noir » (js/visuels.js) et l'essentiel du règlement (contenus/reglements.js)
    const dTerrain = typeof CasaVisuels !== 'undefined' ? CasaVisuels.terrain(dName) : null;
    const dRegle = dTerrain && window.CASA_REGLEMENTS ? window.CASA_REGLEMENTS[dTerrain.cle] : null;
    Object.assign(disc, { hasTerrain: !!dTerrain, terrain: dTerrain || { lignes: [], cotes: [], textes: [], vb: '0 0 1 1' }, cles: ((dRegle && dRegle.cles) || []).map(([k, v]) => ({ k, v })), hasCles: !!(dRegle && dRegle.cles && dRegle.cles.length),
      vzCotes: s.vzCotes !== false, vzCotesAttr: s.vzCotes !== false ? 'oui' : 'non', vzCotesLbl: s.vzCotes !== false ? 'Masquer les cotes' : 'Afficher les cotes',
      vzToggle: () => this.setState({ vzCotes: s.vzCotes === false }),
      vzPlein: (e) => { try { const b = e && e.currentTarget && e.currentTarget.closest('.vz-tableau'); const t = b && b.querySelector('.vz-board'); if (t && t.requestFullscreen) t.requestFullscreen(); else if (t && t.webkitRequestFullscreen) t.webkitRequestFullscreen(); } catch (err) {} } });

    // ---------- clubs ----------
    // Clubs et disciplines : une seule rubrique. Les disciplines servent de filtre, avec un encart par discipline.
    const clubSports = ['Tous'].concat(D.sports, D.clubs.map((c) => c.sport)).filter((x, i, a) => x && a.indexOf(x) === i);
    const clubSport = clubSports.indexOf(s.clubSport) >= 0 ? s.clubSport : 'Tous';
    const clubChips = clubSports.map((c) => Object.assign(pill(c === clubSport), { label: c === 'Tous' ? 'Toutes les disciplines' : c, pick: () => this.setState({ clubSport: c }) }));
    // Filtre rangé par catégories : une ligne de familles (Sports collectifs, Raquettes…), puis les disciplines de la famille choisie
    const clubFamsAll = cbFamilles(clubSports.filter((x) => x !== 'Tous'));
    const clubFam = clubSport !== 'Tous' ? cbFamille(clubSport) : (clubFamsAll.some((f) => f.id === s.clubFam) ? s.clubFam : 'toutes');
    const clubFamObj = clubFamsAll.find((f) => f.id === clubFam);
    const nClubsOf = (list) => D.clubs.filter((c) => list.indexOf(c.sport) >= 0).length;
    const clubFams = [{ id: 'toutes', label: 'Toutes', n: D.clubs.length }].concat(clubFamsAll.map((f) => ({ id: f.id, label: f.label, n: nClubsOf(f.sports) })).filter((f) => f.n > 0 || f.id === clubFam))
      .map((f) => ({ label: f.label, n: String(f.n), sel: f.id === clubFam ? 'true' : 'false', cls: f.id === clubFam ? 'on' : '', pick: () => this.setState({ clubFam: f.id, clubSport: 'Tous' }) }));
    const clubFamSports = clubFamObj ? [{ id: 'Tous', label: 'Toutes' }].concat(clubFamObj.sports.map((x) => ({ id: x, label: x }))).map((x) => ({ label: x.label, n: x.id === 'Tous' ? '' : String(nClubsOf([x.id])), sel: x.id === clubSport ? 'true' : 'false', cls: (x.id === clubSport ? 'on' : '') + (x.id !== 'Tous' && !nClubsOf([x.id]) ? ' vide' : ''), pick: () => this.setState({ clubFam: clubFam, clubSport: x.id }) })) : [];
    // Loupe : en tapant un nom, la recherche porte sur tous les clubs (quelle que soit la catégorie choisie)
    const lpClubs = this.loupe('clubs', 'Nom du club, ville, discipline…');
    const clubList = D.clubs.filter((c) => lpClubs.active ? lpClubs.match([c.name, c.city, c.sport, c.niveau]) : clubSport !== 'Tous' ? c.sport === clubSport : (!clubFamObj || clubFamObj.sports.indexOf(c.sport) >= 0)).slice().sort(cbAlpha).map((c) => clubV(c));
    lpClubs.vide = lpClubs.active && !clubList.length; lpClubs.n = lpClubs.active ? clubList.length + (clubList.length > 1 ? ' clubs' : ' club') : '';
    const clubDiscRaw = disciplines.find((d) => d.name === clubSport);
    const clubDisc = { has: !!clubDiscRaw, name: clubSport, stats: clubDiscRaw ? clubDiscRaw.stats : '', noClub: clubSport !== 'Tous' && clubList.length === 0,
      openBoard: () => this.go('live', { dSport: clubSport, dComp: ((X.comps[clubSport] || [])[0] || { id: null }).id, dTab: 'results' }),
      openDisc: () => this.go('discipline', { discId: clubSport }), backAll: () => this.setState({ clubSport: 'Tous' }) };
    // ---------- handisport et sport adapté ----------
    // Une seule rubrique, rangée par discipline (contenus/handisport.js). Un club y figure dès qu'il déclare une pratique
    // dans sa fiche (admin › Clubs › « Handisport : pratiques proposées ») : rien n'est affiché sans l'accord du club.
    const HS = (typeof window !== 'undefined' && window.CASA_HANDISPORT) || {};
    const hsNorm = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, ' ').replace(/[-\s]+/g, ' ').toLowerCase().trim();
    const hsDiscs = (Array.isArray(HS.disciplines) ? HS.disciplines : []).filter((d) => d && d.nom);
    const hsClubs = D.clubs.filter((c) => c.handi && c.handi.length);
    const hsMatch = (d, txt) => { const t = hsNorm(txt); return [d.nom].concat(Array.isArray(d.mots) ? d.mots : []).some((m) => { const k = hsNorm(m); return k && t.indexOf(k) >= 0; }); };
    const hsClubsOf = (d) => hsClubs.filter((c) => c.handi.some((p) => hsMatch(d, p)));
    const hsFam = ['Toutes', 'Handisport', 'Sport adapté', 'Avec un club'];
    const hsF = hsFam.indexOf(s.hsFam) >= 0 ? s.hsFam : 'Toutes';
    const hsList = hsDiscs.map((d) => ({ d, clubs: hsClubsOf(d) }))
      .filter((x) => hsF === 'Toutes' || (hsF === 'Avec un club' ? x.clubs.length > 0 : x.d.famille === hsF))
      .sort((a, b) => (b.clubs.length > 0) - (a.clubs.length > 0));
    const hsSignal = (nom) => this.go('contact', { subject: 'Handisport — référencer une section' + (nom ? ' (' + nom + ')' : ''), profile: 'Club', contactSent: false,
      message: 'Club : \nDiscipline proposée : ' + (nom || '') + '\nPublic accueilli, créneaux et lieu : \nContact du référent (si le club accepte qu’il soit affiché) : \n' });
    const hs = {
      titre: HS.titre || 'Handisport et sport adapté', intro: HS.intro || '', appel: HS.appel || '',
      nDisc: String(hsDiscs.length), nClubs: String(hsClubs.length), hasClubs: hsClubs.length > 0, noClubs: hsClubs.length === 0,
      clubsLabel: hsClubs.length > 1 ? 'clubs référencés' : 'club référencé',
      filtres: hsFam.map((f) => ({ label: f, sel: f === hsF ? 'true' : 'false', cls: f === hsF ? 'is-on' : '', pick: () => this.setState({ hsFam: f }) })),
      list: hsList.map(({ d, clubs }) => ({
        id: d.id || hsNorm(d.nom).replace(/\s+/g, '-'), nom: d.nom, famille: d.famille || 'Handisport', famCls: d.famille === 'Sport adapté' ? 'is-sa' : 'is-hs', texte: d.texte || '',
        clubs: clubs.slice().sort(cbAlpha).map((c) => ({ name: c.name, city: c.city, open: () => this.go('club', { clubId: c.id, clubTab: 'infos' }) })),
        hasClubs: clubs.length > 0, noClubs: clubs.length === 0,
        hasSport: !!(d.sport && D.sports.indexOf(d.sport) >= 0), sportLabel: 'Tous les clubs de ' + String(d.sport || '').toLowerCase(), openSport: () => this.go('clubs', { clubSport: d.sport }),
        signaler: () => hsSignal(d.nom)
      })),
      vide: hsList.length === 0,
      clubCards: hsClubs.slice().sort(cbAlpha).map((c) => Object.assign(clubV(c), { pratiques: c.handi.join(' · '), openInfos: () => this.go('club', { clubId: c.id, clubTab: 'infos' }) })),
      liens: (Array.isArray(HS.liens) ? HS.liens : []).filter((l) => l && l.url && /^https:\/\//.test(l.url)).map((l) => ({ nom: l.nom || l.url, texte: l.texte || '', url: l.url })),
      signaler: () => hsSignal(''), go: () => this.go('handisport')
    };
    hs.hasLiens = hs.liens.length > 0;

    const curC = clubById(s.clubId) || D.clubs[0] || { id: '', name: 'Aucun club', sport: '', city: '', img: null };
    const club = clubV(curC);
    club.hasImg = !!curC.img;
    club.openSport = () => this.go('clubs', { clubSport: curC.sport });
    club.openCity = () => this.go('map', { city: curC.city });
    // Club PRO (js/offres.js) : badge et vitrine des sponsors du club
    const cpro = window.CasaOffres && s.view === 'club' ? window.CasaOffres.ficheClub(this, curC.id) : { pro: false, sponsors: [], hasSponsors: false };
    club.pro = cpro.pro; club.sponsors = cpro.sponsors; club.hasSponsors = cpro.hasSponsors;
    club.hasHandi = !!(curC.handi && curC.handi.length); club.handiList = (curC.handi || []).map((t) => ({ t }));
    club.handiInfos = curC.handiInfos || ''; club.hasHandiInfos = !!curC.handiInfos; club.goHandi = () => this.go('handisport');
    club.articles = allA.filter((a) => a.clubs.indexOf(curC.id) >= 0);
    club.noArticles = club.articles.length === 0;
    club.players = D.players.filter((p) => p.club === curC.id).map(playerV);
    club.noPlayers = club.players.length === 0;
    club.matches = allM.filter((m) => X.teamClub[m.home] === curC.id || X.teamClub[m.away] === curC.id).sort(byDate);
    club.noMatches = club.matches.length === 0;
    // Album du club : les membres (supporters qui suivent le club) collectionnent les cartes des joueurs de l'effectif
    const albKey = 'cb-album:' + this.profileKey();
    const albAll = this.readLS(albKey, {}) || {};
    const albMine = (albAll[curC.id] && Array.isArray(albAll[curC.id].cartes)) ? albAll[curC.id] : { cartes: [], jour: '' };
    const albMembre = s.follows.indexOf(curC.id) >= 0;
    const albJour = this.isoOf(this.today0());
    const albOk = (p) => albMine.cartes.indexOf(p.id) >= 0 || s.followPlayers.indexOf(p.id) >= 0;
    const albSave = (m) => { const all = this.readLS(albKey, {}) || {}; all[curC.id] = m; this.writeLS(albKey, all); this.setState({ albTick: (s.albTick || 0) + 1 }); };
    const albNew = club.players.filter((p) => !albOk(p));
    club.album = {
      membre: albMembre, pasMembre: !albMembre, has: club.players.length > 0, vide: club.players.length === 0,
      n: String(club.players.filter(albOk).length), total: String(club.players.length), pct: club.players.length ? Math.round(club.players.filter(albOk).length / club.players.length * 100) + '%' : '0%',
      peutOuvrir: albMembre && albMine.jour !== albJour && albNew.length > 0, dejaOuvert: albMembre && albMine.jour === albJour && albNew.length > 0, complet: albMembre && club.players.length > 0 && albNew.length === 0,
      derniere: albMine.derniere && albMine.jour === albJour ? ((club.players.find((p) => p.id === albMine.derniere) || {}).name || '') : '',
      devenir: () => this.toggleIn('follows', curC.id, 'Bienvenue au club : votre album est ouvert', 'Vous ne suivez plus ' + curC.name),
      ouvrir: () => {
        if (!albMembre || albMine.jour === albJour || !albNew.length) return;
        const p = albNew[Math.floor(Math.random() * albNew.length)];
        albSave({ cartes: albMine.cartes.concat([p.id]), jour: albJour, derniere: p.id });
        this.say('Nouvelle carte : ' + p.name);
      },
      cartes: club.players.map((p, i) => { const ok = albOk(p); const neuve = ok && albMine.derniere === p.id && albMine.jour === albJour;
        return { num: p.num || String(i + 1).padStart(2, '0'), name: ok ? p.name : 'Carte à gagner', role: ok ? (p.role || '') : '', ok, pas: !ok, cls: (ok ? 'is-ok' : 'is-vide') + (neuve ? ' is-neuve' : ''), img: ok && p.img ? p.img : '', hasImg: !!(ok && p.img), noImg: !(ok && p.img),
          ini: ok ? String(p.name || '').split(/\s+/).map((w) => w.charAt(0)).join('').slice(0, 2).toUpperCase() : '?', open: ok ? p.open : () => {}, neuve }; })
    };
    club.album.hasDerniere = !!club.album.derniere;
    // Les points des jeux (quiz du bus, Devine le joueur) débloquent aussi des cartes de cet album
    const jxPts = typeof CasaJeux !== 'undefined' && CasaJeux._cagnotte ? CasaJeux._cagnotte().solde : 0, jxPrix = (typeof CasaJeux !== 'undefined' && CasaJeux.PRIX_CARTE) || 100;
    club.album.jeuxOk = club.players.length > 0 && albNew.length > 0;
    club.album.jeuxTxt = jxPrix + ' points = 1 carte. ' + (jxPts >= jxPrix ? 'Vous avez ' + jxPts + ' points : de quoi débloquer ' + Math.floor(jxPts / jxPrix) + ' carte' + (jxPts >= 2 * jxPrix ? 's' : '') + '.' : 'Vous avez ' + jxPts + ' point' + (jxPts > 1 ? 's' : '') + '.');
    club.album.jeux = () => this.go('jeux', { jxTab: 'cartes', jxClub: curC.id });
    club.staff = (curC.equipeClub || []).filter(m => m && m.nom && m.nom.trim()).map(m => ({
      nom:m.nom, fonction:[m.groupe,m.fonction,m.equipe].filter(Boolean).join(' · '), photo:m.photo || '', hasPhoto:!!m.photo
    }));
    const tabs = [['articles', 'Articles'], ['matchs', 'Matchs'], ['players', 'Effectif'], ['album', 'Album du club'], ['infos', 'Infos club']];
    if (club.staff.length) tabs.splice(3,0,['staff','Staff et bureau']);
    const clubTabs = tabs.map(([id, label]) => ({ label, sel: s.clubTab === id ? 'true' : 'false', color: s.clubTab === id ? 'var(--ink)' : 'var(--muted)', line: s.clubTab === id ? accent : 'transparent', pick: () => this.setState({ clubTab: id }) }));

    // ---------- joueurs ----------
    const roles = ['Tous', 'Attaquant', 'Milieu', 'Défenseur', 'Gardien', 'Staff & arbitres'];
    const roleChips = roles.map((r) => Object.assign(pill(r === s.plRole), { label: r, pick: () => this.setState({ plRole: r }) }));
    const isStaff = (p) => /Arbitre|Entraîneur|VP/.test(p.role);
    // filtres discipline et zone (Manche / toute la Normandie)
    const plSport = s.plSport || 'Toutes', plZone = s.plZone || 'Normandie';
    const sportOf = (p) => p.sport || (((D.clubs.find((c) => c.id === p.club) || {}).sport) || (/basket/i.test(p.clubLabel) ? 'Basketball' : 'Football'));
    const zoneOk = (p) => plZone === 'Normandie' || (p.departement ? p.departement === 'Manche' : true);
    const plSports = ['Toutes'].concat(Array.from(new Set(D.players.map(sportOf))).sort());
    const plSportChips = plSports.length > 2 ? plSports.map((x) => Object.assign(pill(x === plSport), { label: x, pick: () => this.setState({ plSport: x }) })) : [];
    const zoneChips = [['Manche', 'Manche'], ['Normandie', 'Toute la Normandie']].map(([v, l]) => Object.assign(pill(v === plZone), { label: l, pick: () => this.setState({ plZone: v }) }));
    const lpJoueurs = this.loupe('joueurs', 'Nom, prénom, club…');
    const playerList = D.players.filter((p) => lpJoueurs.active ? lpJoueurs.match([p.name, p.clubLabel, p.club, p.pos, p.role, sportOf(p)]) : (s.plRole === 'Tous' || (s.plRole === 'Staff & arbitres' ? isStaff(p) : p.role === s.plRole)) && (plSport === 'Toutes' || sportOf(p) === plSport) && zoneOk(p)).map(playerV);
    const hasLibres = D.players.some((p) => p.source);
    const curP = D.players.find((p) => p.id === s.playerId) || D.players[0] || { id: '', num: '', name: 'Aucun joueur', role: '', club: null, clubLabel: '', img: null };
    const pf = s.followPlayers.indexOf(curP.id) >= 0;
    const pl = Object.assign(playerV(curP), {
      hasClub: !!curP.club, noClub: !curP.club, openClub: () => this.go('club', { clubId: curP.club, clubTab: 'players' }),
      toggleFollow: () => this.toggleIn('followPlayers', curP.id, 'Vous suivez ' + curP.name, 'Vous ne suivez plus ' + curP.name),
      fLabel: pf ? 'Suivi ✓' : 'Suivre ce joueur', fBg: pf ? 'var(--inv-bg)' : 'var(--surface)', fFg: pf ? 'var(--on-inv)' : 'var(--ink)'
    });
    // Statistiques de la saison : seulement celles saisies et vérifiées dans l'admin (jamais inventées)
    // Saisons : la saison en cours (statsSaison) + les saisons précédentes saisies (statsPassees), au choix dans un sélecteur
    const okStat = (x) => x && String(x.k || '').trim() && String(x.v == null ? '' : x.v).trim();
    const plCur = (Array.isArray(curP.statsSaison) ? curP.statsSaison : []).filter(okStat);
    const plPass = (Array.isArray(curP.statsPassees) ? curP.statsPassees : []).filter((x) => okStat(x) && String(x.saison || '').trim());
    const plSaisons = (plCur.length ? [curP.statsSaisonNom || 'En cours'] : []).concat(plPass.map((x) => String(x.saison).trim()).filter((x, i, t) => t.indexOf(x) === i && x !== (curP.statsSaisonNom || 'En cours')));
    const plSel = plSaisons.indexOf(s.plSaison) >= 0 ? s.plSaison : plSaisons[0];
    const plStats = plCur.length && plSel === plSaisons[0] ? plCur : plPass.filter((x) => String(x.saison).trim() === plSel);
    Object.assign(pl, { stats: plStats.map((x) => ({ k: String(x.k), v: String(x.v) })), hasStats: plStats.length > 0, noStats: plStats.length === 0,
      statsSaison: plSel || curP.statsSaisonNom || '', saisons: plSaisons.length > 1 ? plSaisons.map((x) => ({ label: x, sel: x === plSel ? 'true' : 'false', pick: () => this.setState({ plSaison: x }) })) : [], hasSaisons: plSaisons.length > 1, statsInfo: [curP.statsSource ? 'Source : ' + curP.statsSource : '', curP.statsMaj ? 'mis à jour le ' + (/^\d{4}-\d{2}-\d{2}$/.test(curP.statsMaj) ? new Date(curP.statsMaj + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : curP.statsMaj) : ''].filter(Boolean).join(' · '),
      openTrajectoire: () => this.openTrajectoire({ discipline: sportOf(curP), club: curP.clubLabel || '' }) });
    // Fiche « profil pro » : prénom / NOM, carte d'identité (seulement ce que l'on sait), anneaux pour les pourcentages, effectif du club
    {
      const mots = String(curP.name || '').trim().split(/\s+/);
      const clubObj = D.clubs.find((c) => c.id === curP.club) || null;
      const ident = [['Discipline', sportOf(curP)], ['Club', curP.clubLabel || ''], ['Poste', curP.role || ''], ['Ville', curP.ville || (clubObj && clubObj.city) || ''], ['Département', curP.departement || ''], ['Niveau', (clubObj && clubObj.niveau) || '']]
        .filter(([, v]) => v && String(v).trim()).map(([k, v]) => ({ k, v: String(v) }));
      const equipe = curP.club ? D.players.filter((p) => p.club === curP.club && p.id !== curP.id).slice(0, 18).map((p) => ({ name: p.name, role: p.role || '', img: p.img || '', hasImg: !!p.img, noImg: !p.img, ph: p.num || String(p.name || '').split(/\s+/).map((w) => w.charAt(0)).join('').slice(0, 2).toUpperCase(), open: () => this.go('player', { playerId: p.id }) })) : [];
      pl.stats = pl.stats.map((x) => { const v = typeof CasaVisuels !== 'undefined' ? CasaVisuels.pct(x.v) : null; return Object.assign(x, { hasPct: v != null, dash: v != null ? (Math.round(v * 3.1416) + ' 400') : '' }); });
      const tb = typeof CasaVisuels !== 'undefined' && CasaVisuels.tableauJoueur ? CasaVisuels.tableauJoueur(plStats.map((x) => ({ k: String(x.k), v: String(x.v) })), sportOf(curP), curP.role) : null;
      pl.tb = tb || { radar: { grille: [], rayons: [], pts: [], etiq: [], poly: '' }, donut: { segs: [], leg: [] }, poste: { t: { lignes: [], vb: '0 0 1 1' } } };
      if (!pl.tb.radar) pl.tb.radar = { grille: [], rayons: [], pts: [], etiq: [], poly: '' };
      if (!pl.tb.donut) pl.tb.donut = { segs: [], leg: [] };
      if (!pl.tb.poste) pl.tb.poste = { t: { lignes: [], vb: '0 0 1 1' } };
      pl.hasTb = !!(tb && tb.has);
      Object.assign(pl, { prenom: mots.length > 1 ? mots[0] : '', nomFamille: mots.length > 1 ? mots.slice(1).join(' ') : (curP.name || ''), fondTxt: (clubObj && clubObj.name) || curP.clubLabel || sportOf(curP), ident, equipe, hasEquipe: equipe.length > 0, suivi: String(!!pf), hasNum: !!String(curP.num || '').trim() });
    }

    // ---------- carte ----------
    const lat0 = 49.78, lat1 = 48.6, lon0 = -1.98, lon1 = -0.2;
    const cityNames = Object.keys(D.cities).filter((c) => D.clubs.some((cl) => cl.city === c));
    const cityDots = cityNames.map((name) => {
      const [la, lo] = D.cities[name];
      const n = D.clubs.filter((c) => c.city === name).length;
      const sel = s.city === name;
      return { x: (6 + (lo - lon0) / (lon1 - lon0) * 88).toFixed(1) + '%', y: (6 + (lat0 - la) / (lat0 - lat1) * 88).toFixed(1) + '%',
        size: (14 + n * 5) + 'px', sizeL: (30 + n * 6) + 'px', count: String(n), bg: sel ? 'var(--inv-bg)' : accent, fg: sel ? 'var(--on-inv)' : 'var(--on-acc)',
        aria: name + ', ' + n + ' club' + (n > 1 ? 's' : ''), pick: () => this.setState({ city: name }) };
    });
    const cityClubs = D.clubs.filter((c) => c.city === s.city).map((c) => clubV(c));

    // ---------- TERRAIN ----------
    const boardSports = ['Football', 'Basketball', 'Handball', 'Water-polo', 'Rugby', 'Volley-ball', 'Trail', 'Natation', 'Judo', 'Tennis'].filter((sp, i, a) => a.indexOf(sp) === i && (['Football', 'Basketball', 'Water-polo', 'Rugby', 'Trail', 'Natation', 'Judo', 'Tennis'].indexOf(sp) >= 0 || (X.comps[sp] || []).length));
    const dSports = boardSports.map((sp) => Object.assign(pill(sp === s.dSport), { label: sp, hasLive: allM.some((m) => m.sport === sp && m.status === 'live'),
      pick: () => this.setState({ dSport: sp, dComp: firstComp(sp), dZone: '', dNiv: '', matchId: null }) }));
    // championnats des fédérations : filtres par zone (Manche d'abord, puis le reste de la Normandie) et par niveau
    const compsAll = X.comps[s.dSport] || [];
    const spAuto = ((typeof window !== 'undefined' && window.CASA_SPORT_AUTO) || {})[s.dSport] || {};
    const spMaj = spAuto.maj || (window.CASA_SPORT || {}).maj;
    const zonesHere = compsAll.map((c) => c.zone).filter((z, i, a) => z && a.indexOf(z) === i);
    const dZoneId = zonesHere.indexOf(s.dZone) >= 0 ? s.dZone : (zonesHere[0] || '');
    const inZone = compsAll.filter((c) => !zonesHere.length || (c.zone || '') === dZoneId);
    const nivsHere = inZone.map((c) => c.niveau).filter((z, i, a) => z && a.indexOf(z) === i);
    const dNivId = nivsHere.indexOf(s.dNiv) >= 0 ? s.dNiv : (nivsHere.indexOf('Seniors') >= 0 ? 'Seniors' : (nivsHere[0] || ''));
    const compsHere = inZone.filter((c) => nivsHere.length < 2 || (c.niveau || '') === dNivId);
    const dZones = zonesHere.length > 1 ? zonesHere.map((z) => Object.assign(pill(z === dZoneId), { label: z, pick: () => this.setState({ dZone: z, dNiv: '', dComp: null }) })) : [];
    const dNivs = nivsHere.length > 1 ? nivsHere.map((z) => Object.assign(pill(z === dNivId), { label: z, pick: () => this.setState({ dNiv: z, dComp: null }) })) : [];
    const dCompId = compsHere.some((c) => c.id === s.dComp) ? s.dComp : (compsHere[0] || {}).id;
    const dComps = compsHere.map((c) => Object.assign(pill(c.id === dCompId), { label: (String(c.label || '').charAt(0).toUpperCase() + String(c.label || '').slice(1)), cur: c.id === dCompId ? 'is-on' : '', pick: () => this.setState({ dComp: c.id }) }));
    const inComp = allM.filter((m) => m.sport === s.dSport && m.compId === dCompId);
    // une compétition qui n'a qu'un classement (sans match saisi) a bien des données à montrer
    const sportHasData = inComp.length > 0 || (X.tables[dCompId] || []).length > 0;
    const tabDefs = [['live', 'Direct'], ['results', 'Résultats'], ['agenda', 'Agenda'], ['cal', 'Calendrier'], ['table', 'Classement'], ['pronos', 'Pronos']];
    const dTabs = tabDefs.map(([id, label]) => ({ label, sel: s.dTab === id ? 'true' : 'false', color: s.dTab === id ? 'var(--ink)' : 'var(--muted)', line: s.dTab === id ? accent : 'transparent', pick: () => this.setState({ dTab: id }) }));
    const liveM = inComp.filter((m) => m.status === 'live');
    const upM = inComp.filter((m) => m.status === 'up').sort(byDate);
    const liveCards = liveM.length ? liveM : upM.slice(0, 3);
    const resultRows = inComp.filter((m) => m.status === 'done').sort((a, b) => (a.date > b.date ? -1 : 1));
    const agendaRows = upM.map((m) => { const d = pd(m.date); return Object.assign({}, m, { dow: d ? DOW[d.getDay()] : '—', day: d ? String(d.getDate()) : '?', mon: d ? MONTHS[d.getMonth()] : 'à conf.' }); });
    const tbl = X.tables[dCompId];
    // Meilleurs buteurs de la saison (contenus/sport.js › buteurs, saisis dans Espace admin › Résultats ou par la tâche automatique)
    const scorerRows = (() => {
      const BU = Object.assign({}, ((window.CASA_SPORT_AUTO || {})[s.dSport] || {}).buteurs || {}, (window.CASA_SPORT || {}).buteurs || {});
      const list = (BU[dCompId] || []).filter((b) => b && b.joueur && Number(b.buts) > 0).slice().sort((a, b) => Number(b.buts) - Number(a.buts) || String(a.joueur).localeCompare(String(b.joueur), 'fr'));
      let rk = 0, prev = null;
      return list.slice(0, 10).map((b, i) => { if (Number(b.buts) !== prev) { rk = i + 1; prev = Number(b.buts); } return { rank: String(rk), joueur: b.joueur, team: b.team ? cbNomEquipe(b.team, s.dSport) : '', hasTeam: !!b.team, buts: String(b.buts), podium: rk <= 3 ? 'is-top' : '', open: b.team ? openClubByTeam(b.team) : () => {} }; });
    })();
    const tableRows = (tbl || []).map((r, i) => {
      const cid = X.teamClub[r.team];
      const followed = cid && s.follows.indexOf(cid) >= 0;
      return Object.assign({}, r, { rank: String(i + 1), j: String(r.j), g: String(r.g), n: String(r.n), p: String(r.p), pts: String(r.pts), followed: !!followed,
        bg: followed ? 'var(--note-bg)' : 'var(--surface)', rankBg: i === 0 ? accent : i === tbl.length - 1 ? 'var(--danger-bg)' : 'var(--surface-2)', rankFg: i === 0 ? 'var(--on-acc)' : 'var(--ink)',
        form: String(r.form || '').split('').map((l) => ({ l, bg: l === 'V' ? '#18705f' : l === 'N' ? '#8f9aa8' : 'var(--danger)' })), hasForm: !!r.form, teamN: cbNomEquipe(r.team, s.dSport), diffS: (Number(r.diff) > 0 ? '+' : '') + r.diff, podium: i < 3 ? 'is-top' : '', last: i === tbl.length - 1 && tbl.length > 3 ? 'is-last' : '', open: openClubByTeam(r.team) });
    });
    // calendrier complet de la compétition : chargé à la demande (contenus/calendriers/<id>.json)
    if (dCompId && typeof window !== 'undefined' && window.CasaCalendrier) window.CasaCalendrier.charger(dCompId, () => { this._m = null; this.setState({ calTick: Date.now() }); });
    // calendrier : mois par mois sur toute la saison (août à juillet), aujourd'hui repéré
    const calNow = new Date();
    const year = s.calYear || calNow.getFullYear(), month = s.calMonth == null ? calNow.getMonth() : s.calMonth;
    const first = new Date(year, month, 1);
    const offset = (first.getDay() + 6) % 7;
    const nDays = new Date(year, month + 1, 0).getDate();
    const sportM = allM.filter((m) => m.sport === s.dSport && m.date && (!dCompId || m.compId === dCompId));
    const calCells = [];
    for (let i = 0; i < offset; i++) calCells.push({ n: '', disabled: true, aria: 'vide', border: 'transparent', bg: 'transparent', fg: 'var(--text)', dot: 'transparent', op: 1, pick: () => {} });
    for (let d = 1; d <= nDays; d++) {
      const iso = year + '-' + String(month + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
      const has = sportM.filter((m) => m.date === iso);
      const sel = s.calDay === d;
      const today = year === calNow.getFullYear() && month === calNow.getMonth() && d === calNow.getDate();
      calCells.push({ n: String(d), disabled: false, aria: d + ' ' + MONTHS_L[month] + (has.length ? ', ' + has.length + ' match(s)' : ''), border: today ? accent : sel ? 'var(--ink)' : 'var(--line)',
        bg: sel ? 'var(--inv-bg)' : 'var(--surface)', fg: sel ? 'var(--on-inv)' : 'var(--text)', dot: has.length ? (has.some((m) => m.status === 'live') ? '#e03040' : sel ? 'var(--on-inv)' : 'var(--ink)') : 'transparent', op: 1, pick: () => this.setState({ calDay: d }) });
    }
    const selIso = year + '-' + String(month + 1).padStart(2, '0') + '-' + String(s.calDay).padStart(2, '0');
    const calDayMatches = sportM.filter((m) => m.date === selIso);
    // pronos
    const pronoRows = allM.filter((m) => m.status === 'up' && m.sport === s.dSport);
    const pronoCount = String(Object.keys(s.pronos).length);
    // fiche match
    const mxRaw = allM.find((m) => m.id === s.matchId);
    const mx = Object.assign({}, mxRaw || allM[0] || {});
    // Feuille de stats du match (js/visuels.js) : saison des deux équipes calculée sur les résultats publiés + stats saisies par la rédaction
    { const fm = mxRaw && typeof CasaVisuels !== 'undefined' ? CasaVisuels.feuilleMatch(mxRaw, allM) : null; mx.fm = fm || { h: { forme: [], donut: { segs: [], leg: [] } }, a: { forme: [], donut: { segs: [], leg: [] } }, comp: [], sections: [], poss: { segs: [], leg: [] } }; mx.hasFm = !!(fm && fm.has); mx.openAnalyse = () => { this.setState({ matchId: null }); this.go('video', { videoId: 'analyse' }); }; }

    // ---------- BOUTIQUE ----------
    const lineName = { casa: 'Casa Besports', cherwood: 'Cherwood × Casa', goodies: 'Goodies', vikings: 'Collection Vikings', atelier: 'Créations Casa' };
    ((window.CASA_BOUTIQUE || {}).collections || []).forEach((c) => { if (c && c.ligne) lineName[c.ligne] = c.nom; });
    const tints = { casa: '#f4f1ea', cherwood: '#eef1ec', goodies: '#f7f0e2', vikings: '#efeeea', atelier: '#efeeea' };
    const dispo = p => p.disponibilite === 'rupture' ? 'Rupture de stock' : p.disponibilite === 'commande' ? 'Sur commande uniquement' : '';
    const prodV = (p) => {
      const c = p.colors[0];
      const mp = X.markPos[p.type] || [60, 9];
      const dark = ['#0f2236', '#1f3b33'].indexOf(c.hex) >= 0;
      // Phrase courte coupée au milieu d’un mot (pièces de l’Atelier) : on s’arrête au dernier mot entier
      const sh = String(p.short || '').trim(), dsc = String(p.desc || '').trim();
      const short = sh && dsc.length > sh.length && dsc.indexOf(sh) === 0 && /\S/.test(dsc.charAt(sh.length)) ? sh.replace(/\s+\S*$/, '').replace(/[\s,;:·—-]+$/, '') + '…' : sh;
      return Object.assign({}, p, {
        short,
        tint: tints[p.line], color: c.hex, path: X.paths[p.type], isPoster: p.type === 'poster', notPoster: p.type !== 'poster', hasImg: !!p.img, isIcon: !p.img && p.type !== 'poster',
        mark: mp[0] ? p.mark : '', markY: String(mp[0]), markSize: String(p.mark.length > 9 ? 6 : mp[1]), markColor: dark ? '#ffffff' : '#0f2236',
        line: lineName[p.line], badgeBg: p.line === 'cherwood' ? '#1f3b33' : p.line === 'goodies' ? '#8a5a0e' : p.line === 'vikings' || p.line === 'atelier' ? '#14171c' : '#080f1a', badgeFg: '#ffffff',
        priceLabel: (p.priceBySize ? 'dès ' : '') + eur0(p.price), showLine: p.line !== 'atelier', rupture: p.disponibilite === 'rupture', stockLabel: dispo(p),
        hasFlag: !!dispo(p) || (!!p.flag && !(p.line === 'atelier' && /^concept$/i.test(p.flag))),
        flag: dispo(p) || p.flag,
        open: () => this.go('product', { productId: p.id, color: 0, size: null, qty: 1, persoName: '', persoNum: '', sizeGuide: false, prodImg: 0 }),
        quickLabel: p.disponibilite === 'rupture' ? 'Indisponible' : p.patchwork ? 'Composer mon maillot' : p.sizes ? 'Choisir' : 'Ajouter au panier',
        quickAdd: () => { if (p.sizes) { this.go('product', { productId: p.id, color: 0, size: null, qty: 1, persoName: '', persoNum: '' }); return; } this.addLine(p, 0, null, 1, ''); }
      });
    };
    const creaProducts = X.products.filter((p) => p.line === 'atelier'); const hasCrea = creaProducts.length > 0; const shopLineEff = s.shopLine === 'Créations Casa' && !hasCrea ? 'Tout' : s.shopLine;
    const lineKey0 = { 'Collection Vikings': 'vikings', 'Casa Besports': 'casa', 'Cherwood × Casa': 'cherwood', 'Goodies': 'goodies' };
    // Un filtre de collection n'apparaît que si la collection a au moins un article
    const shopLinesDefs = ['Tout'].concat(Object.keys(lineKey0).filter((l) => l === s.shopLine || X.products.some((p) => p.line === lineKey0[l]))).concat(hasCrea ? ['Créations Casa'] : []);
    const shopLines = shopLinesDefs.map((l) => Object.assign(pill(l === shopLineEff), { label: l, pick: () => this.setState({ shopLine: l }) }));
    const lineKey = { 'Collection Vikings': 'vikings', 'Casa Besports': 'casa', 'Cherwood × Casa': 'cherwood', 'Goodies': 'goodies', 'Créations Casa': 'atelier' };
    const lpShop = this.loupe('boutique', 'Maillot, sweat, club…');
    let shopProducts = X.products.filter((p) => lpShop.active ? lpShop.match([p.name, p.title, p.club, p.line, p.cat, p.desc]) : shopLineEff === 'Tout' || p.line === lineKey[shopLineEff]);
    shopProducts = shopProducts.slice().sort((a, b) => s.shopSort === 'asc' ? a.price - b.price : s.shopSort === 'desc' ? b.price - a.price : s.shopSort === 'new' ? (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0) : a.pop - b.pop).map(prodV);
    // « Sur le fil » : les vêtements exposés sur un câble (js/fil-expo.js, photos détourées dans contenus/fil-detoures.js), même ordre et même collection que la grille
    const filExpo = window.CasaFil && s.view === 'shop' ? window.CasaFil.vm(this, shopProducts, {
      actif: !lpShop.active, prix: (p) => (p.priceBySize ? 'dès ' : '') + eur0(p.price),
      ouvrirFiche: (id) => this.go('product', { productId: id, color: 0, size: null, qty: 1, persoName: '', persoNum: '', sizeGuide: false, prodImg: 0 }),
      ajouter: (p, taille) => { const src = X.products.find((x) => x.id === p.id) || p; this.addLine(src, 0, taille, 1, ''); },
      collection: () => { this.setState({ shopLine: hasCrea ? 'Créations Casa' : 'Tout' }); setTimeout(() => { try { const g = document.querySelector('.grid4'); if (g) g.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }, 60); }
    }) : { show: false, open: false };
    const homeProducts = (['kit-runes', 'tee-viking', 'hoodie-roule', 'kit-nuit'].map((id) => X.products.find((p) => p.id === id)).filter(Boolean).concat(X.products)).filter((p, i, a) => a.indexOf(p) === i).slice(0, 4).map(prodV);
    // L’affiche du Cotentin : chaque collection a son affiche de voyage
    const AS = (id) => (typeof BLOB_FILES !== 'undefined' ? (window.ASSET_DATA[BLOB_FILES[id]] || ('assets/' + (BLOB_FILES[id] || id))) : '/_blob/' + id);
    const imgOf = (id) => (X.products.find((p) => p.id === id) || {}).img;
    const lineStat = (k) => { const ps = X.products.filter((p) => p.line === k); return ps.length ? ps.length + ' pièces · dès ' + eur0(Math.min.apply(null, ps.map((p) => p.price))) : 'Bientôt disponible'; };
    const BQ = window.CASA_BOUTIQUE || {};
    const shopPres = { surtitre: BQ.surtitre || '', titre: BQ.titre || '', texte: BQ.texte || '', avantages: (BQ.avantages || []).map((t) => ({ t: String(t).replace(/Casa B\+/g, 'BE+') })), note: BQ.note || '', image: BQ.image || 'assets/ph_kit_runes.jpg', imageAlt: BQ.imageAlt || '' };
    const shopPosters = [
      ...(BQ.collections || []).map((c) => ({ line: c.nom, kick: c.accroche || '', title: c.titre || c.nom, tag: c.texte || '', img: c.image || (X.products.find((p) => p.line === c.ligne) || {}).img || IMG_DEFAUT, credits: lineStat(c.ligne) }))
    ].map((d) => Object.assign({ pressed: s.shopLine === d.line ? 'true' : 'false', aria: d.title + ' : afficher la collection ' + d.line, cta: s.shopLine === d.line ? 'Collection affichée' : 'Voir la collection', pick: () => this.setState({ shopLine: s.shopLine === d.line ? 'Tout' : d.line }) }, d));
    // Vos maillots de cœur : les boutiques officielles des clubs du Cotentin (liens marqués « vient de Casa Besports »)
    const clubLogo = (id) => { const c = (window.CASA_CLUBS || []).find((x) => x && x.id === id); return c ? (c.logo || '') : ''; };
    const mcItems = (BQ.maillots || []).filter((m) => m && m.nom && m.boutiqueUrl && m.actif !== false).map((m, i) => {
      const logo = m.logo || clubLogo(m.club);
      return { nom: m.nom, meta: [m.sport, m.city].filter(Boolean).join(' · '), plateforme: m.plateforme || '', hasPlat: !!m.plateforme, logo, hasLogo: !!logo, noLogo: !logo,
        mono: String(m.nom).replace(/^(AS|US|FC|CS|SC|PL|ES|JS|UC|RC)\s+/i, '').charAt(0).toUpperCase() || '?',
        code: String(m.codePromo || '').trim(), hasCode: !!String(m.codePromo || '').trim(), avantage: m.avantage || '', partenaire: !!m.partenaire,
        clubKey: String(m.club || m.nom).slice(0, 80),
        track: () => { try { const A = window.CasaAuth; if (A && A.db) A.db((c) => c.from('clics_boutiques').insert({ club: String(m.club || m.nom).slice(0, 80), page: 'maillots-de-coeur' })).catch(() => {}); } catch (e) {} },
        href: cbPartnerLink(m.boutiqueUrl, 'maillots-' + (m.club || i), 'boutique-club'), aria: 'Boutique officielle de ' + m.nom + (m.partenaire ? ', lien partenaire' : '') + ' (nouvel onglet)' };
    }).filter((m) => m.href);
    // Clubs partenaires (accord signé) en premier ; mention obligatoire des liens commerciaux dès qu'un accord existe
    mcItems.sort((a, b) => (b.partenaire ? 1 : 0) - (a.partenaire ? 1 : 0));
    const mcPart = mcItems.some((m) => m.partenaire);
    const maillots = { show: mcItems.length > 0, titre: BQ.maillotsTitre || 'Vos maillots de cœur', texte: BQ.maillotsTexte || '', items: mcItems,
      hasMention: mcPart, mention: BQ.maillotsMention || 'Liens partenaires : pour les clubs signalés « Partenaire », Casa Besports perçoit une commission sur les achats faits depuis ce site, sans surcoût pour vous. Elle finance la couverture du sport local.',
      voir: () => { try { const el = document.getElementById('maillots-de-coeur'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} } };
    const nuitP = X.products.find((p) => p.id === 'kit-nuit');
    const trailer = nuitP ? { name: nuitP.name, title: 'Nuit', sub: 'Le maillot third des Vikings du Cotentin : noir profond à fines rayures, médaillon et écusson pentagone dorés.', img: nuitP.img, price: eur0(nuitP.price), open: () => this.go('product', { productId: 'kit-nuit', color: 0, size: null, qty: 1, persoName: '', persoNum: '', sizeGuide: false, prodImg: 0 }) } : {};
    const showTrailer = !!nuitP && (s.shopLine === 'Tout' || s.shopLine === 'Collection Vikings');
    // Créations Casa : le bandeau de la collection et la gestion des articles venus de l’Atelier
    const openPr = (id) => this.go('product', { productId: id, color: 0, size: null, qty: 1, persoName: '', persoNum: '', sizeGuide: false, prodImg: 0 });
    const creaSorted = creaProducts.slice().reverse();
    // Atelier patchwork : maillot « Couleurs de ma ville » composé par le client (js/patchwork.js)
    const atl = window.CasaPatchwork ? window.CasaPatchwork.vm(this, X) : { show: false };
    const creaBanner = { show: hasCrea && (shopLineEff === 'Tout' || shopLineEff === 'Créations Casa'), sub: (() => { const ps = creaProducts.map((p) => p.price); const lo = Math.min.apply(null, ps.concat([1e9])), hi = Math.max.apply(null, ps.concat([0])); return creaProducts.length + (creaProducts.length > 1 ? ' pièces dessinées' : ' pièce dessinée') + ' dans l’Atelier Casa Besports, ' + (lo === hi ? 'à ' + eur0(lo) : 'de ' + eur0(lo) + ' à ' + eur0(hi)) + '.'; })(),
      cta: shopLineEff === 'Créations Casa' ? 'Voir toute la boutique' : 'Voir les créations', go: () => this.setState({ shopLine: shopLineEff === 'Créations Casa' ? 'Tout' : 'Créations Casa' }),
      items: creaSorted.slice(0, 3).map((p) => ({ img: p.img, price: eur0(p.price), aria: p.name + ', ' + eur0(p.price), open: () => openPr(p.id) })) };
    // Gestion des Créations Casa : réservée à l’administrateur (le site en ligne enregistre dans « Boutique : produits », que seul l’admin peut modifier)
    const creaAdm = s.role === 'admin'; const creaOn = this.creaOnline();
    const creaList = creaAdm ? this.creaRaw().map((p) => this.creaNorm(p)) : [];
    const creaItems = creaList.map((p) => { const st = p.status || 'publie'; return { img: p.img, name: p.name, meta: (p.supportName ? p.supportName + ' · ' : '') + eur0(p.price) + (p.technique ? ' · ' + p.technique : ''), statusLabel: st === 'publie' ? 'En boutique' : st === 'retire' ? 'Retiré' : 'Brouillon',
      open: () => { if (X.products.some((x) => x.id === p.id)) openPr(p.id); else this.say('Article pas encore en boutique'); }, canToggle: true, toggleLabel: st === 'publie' ? 'Retirer' : 'Remettre en boutique', toggle: () => this.creaSet(p.id, st === 'publie' ? 'retire' : 'publie'),
      canDel: true, delLabel: s.creaSure === p.id ? 'Confirmer la suppression' : 'Supprimer', del: () => this.creaDel(p.id) }; });
    const crea = { show: creaAdm, open: !!s.creaOpen, openAria: s.creaOpen ? 'true' : 'false', toggleLabel: s.creaOpen ? 'Masquer la liste' : 'Gérer les articles' + (creaList.length ? ' (' + creaList.length + ')' : ''),
      toggle: () => this.setState({ creaOpen: !s.creaOpen }), onFile: (e) => { const f = e.target.files && e.target.files[0]; try { e.target.value = ''; } catch (er) {} this.creaImport(f); },
      msg: s.creaMsg || '', items: creaItems, empty: !creaItems.length, emptyText: 'Aucun article de l’Atelier pour l’instant : importez un pack exporté par l’Atelier › Studio Boutique.',
      lead: 'Visible par vous seul (administrateur)',
      help: creaOn ? 'Importez le pack (.casa-boutique.json) exporté par l’Atelier, Studio Boutique › Exporter › Pack boutique, ou n’importe quel fichier JSON d’articles (liste de produits, export Shopify ou WooCommerce, un seul article) : les champs nom, prix, image, description, tailles et couleurs sont reconnus, et un article sans photo reçoit l’image par défaut. Les photos sont envoyées en ligne et l’article apparaît aussitôt dans la collection « Créations Casa » du site et de l’application, pour tous les visiteurs. « Retirer » le masque sans le supprimer.' : 'Dans l’Atelier, Studio Boutique › Exporter › Pack boutique crée un fichier .casa-boutique.json : importez-le ici. Sans connexion à la base, les articles importés restent sur cet appareil.' };
    // fiche produit
    const curPr = X.products.find((p) => p.id === s.productId) || X.products[0] || EMPTY_PROD;
    const ci = Math.min(s.color, curPr.colors.length - 1);
    const unit = curPr.priceBySize ? curPr.priceBySize[Math.max(0, curPr.sizes.indexOf(s.size))] : curPr.price;
    const persoFee = curPr.perso && s.persoName.trim() ? 8 : 0;
    const prod = Object.assign(prodV(curPr), {
      color: curPr.colors[ci].hex, colorName: curPr.colors[ci].name, lineLong: curPr.line === 'cherwood' ? 'Cherwood × Casa Besports · fait à Cherbourg' : curPr.line === 'atelier' ? 'Créations Casa · dessinées dans l’Atelier Casa Besports' : lineName[curPr.line],
      persoTitle: curPr.line === 'atelier' ? 'Personnalisation' : 'Personnalisation · atelier Cherwood',
      markColor: ['#0f2236', '#1f3b33'].indexOf(curPr.colors[ci].hex) >= 0 ? '#ffffff' : '#0f2236',
      hasColors: curPr.colors.length > 1, colors: curPr.colors.map((c, i) => ({ name: c.name, hex: c.hex, pressed: i === ci ? 'true' : 'false', ring: i === ci ? 'var(--ink)' : 'var(--line-2)', pick: () => this.setState({ color: i }) })),
      hasSizes: !!curPr.sizes, sizes: (curPr.sizes || []).map((z) => Object.assign(pill(z === s.size), { l: z, pick: () => this.setState({ size: z, prodError: '' }) })),
      persoable: !!curPr.perso, persoNum: curPr.perso === 'num', persoLabel: curPr.perso === 'num' ? 'Nom au dos' : 'Votre mention (ville, club, prénom)', persoPh: curPr.perso === 'num' ? 'MARTIN' : 'HAGUAIS',
      persoText: curPr.perso ? (s.persoName.toUpperCase() + (s.persoNum ? ' ' + s.persoNum : '')) : '', persoY: '92',
      priceLabel: eur0(unit)
    });
    if (curPr.perso === 'text' && s.persoName.trim()) { prod.mark = s.persoName.toUpperCase().slice(0, 14); prod.persoText = ''; }
    // Conserver la valeur exacte attendue au panier et par le paiement.
    const variantes = (curPr.sizes || []).map(raw => {
      const match = /^([^/]+?)\s*\/\s*(\d{2}(?:[.,]5)?)$/.exec(String(raw));
      return match && { raw, taille:match[1].trim(), pointure:match[2] };
    });
    prod.duo = variantes.length > 1 && variantes.every(Boolean) && !curPr.priceBySize;
    if (prod.duo) {
      const current = variantes.find(v => v.raw === s.size);
      const taille = current ? current.taille : s.pairId === curPr.id ? s.pairSize : '';
      prod.sizes = [...new Set(variantes.map(v=>v.taille))].map(l => Object.assign(pill(l === taille), {
        l, pressed:String(l === taille), pick:()=>this.setState({ pairId:curPr.id,pairSize:l,size:null,prodError:'' })
      }));
      prod.pointures = variantes.filter(v => v.taille === taille).map(v => Object.assign(pill(v.raw === s.size), {
        l:v.pointure, pressed:String(v.raw === s.size),pick:()=>this.setState({size:v.raw,prodError:''})
      }));
      prod.attendTaille = !prod.pointures.length;
    }
    // Photos du vêtement sous plusieurs angles : la photo principale d’abord, puis la galerie (sans doublon)
    const galSrc = curPr.imgsByColor && curPr.imgsByColor[ci] && curPr.imgsByColor[ci].length ? curPr.imgsByColor[ci] : [curPr.img].concat(curPr.gallery || []);
    const gal = galSrc.filter((u, i, a) => typeof u === 'string' && u.trim() && a.indexOf(u) === i);
    const gIdx = s.prodImgFor === curPr.id + ':' + ci ? Math.min(s.prodImg || 0, Math.max(0, gal.length - 1)) : 0;
    if (gal.length) { prod.img = gal[gIdx]; prod.hasImg = true; prod.isIcon = false; }
    prod.hasGallery = gal.length > 1;
    const vueNom = (i) => String((curPr.views && curPr.views[i]) || '').trim() || (gal.length > 1 ? 'Vue ' + (i + 1) : 'Vue d’ensemble');
    prod.gallery = gal.map((src, i) => ({ src, aria: vueNom(i), pressed: i === gIdx ? 'true' : 'false', ring: i === gIdx ? 'var(--ink)' : 'transparent', pick: () => this.setState({ prodImg: i, prodImgFor: curPr.id + ':' + ci }) }));
    prod.vueLabel = (gIdx + 1) + ' / ' + gal.length + (curPr.views && String(curPr.views[gIdx] || '').trim() ? ' · ' + String(curPr.views[gIdx]).trim() : '');
    prod.prevImg = () => this.setState({ prodImg: (gIdx - 1 + gal.length) % gal.length, prodImgFor: curPr.id + ':' + ci });
    prod.nextImg = () => this.setState({ prodImg: (gIdx + 1) % gal.length, prodImgFor: curPr.id + ':' + ci });
    // La collection est déjà écrite au-dessus du nom : pas de pastille en double sur la photo, chapô = phrase courte
    prod.chapo = String(curPr.short || '').trim(); prod.hasChapo = !!prod.chapo && String(curPr.desc || '').trim().indexOf(prod.chapo) !== 0;
    prod.stockNote = curPr.disponibilite === 'rupture' ? 'Rupture de stock : nous attendons la prochaine livraison. Revenez bientôt.' : curPr.disponibilite === 'commande' ? 'Sur commande uniquement : cet article est commandé spécialement pour vous, le délai de livraison est donc plus long.' : '';
    prod.hasStockNote = !!prod.stockNote;
    prod.hasOverlay = curPr.perso === 'text' && gIdx === 0; prod.ovTop = '47%'; prod.overlayText = (s.persoName.trim() || 'CHERBOURGEOIS').toUpperCase().slice(0, 14);
    if (curPr.perso === 'text') { prod.mark = ''; }
    prod.hasBackPreview = curPr.perso === 'num' && !!s.persoName.trim(); prod.backText = s.persoName.toUpperCase().slice(0, 14) + (s.persoNum ? ' · ' + s.persoNum : '');
    // Casa Cinéma : le générique de la pièce (uniquement des informations publiées par la boutique)
    const textile = ['tee', 'hoodie', 'crew', 'short', 'jogger', 'pull', 'cap', 'bob', 'patch', 'tote', 'scarf'].indexOf(curPr.type) >= 0;
    prod.credits = [{ role: curPr.line === 'atelier' ? 'Une pièce des' : 'Une pièce de la', name: curPr.line === 'cherwood' ? 'Capsule Cherwood × Casa' : lineName[curPr.line] }];
    if (curPr.line === 'atelier') { prod.credits.push({ role: 'Dessinée dans', name: 'l’Atelier Casa Besports' }); if (curPr.technique) prod.credits.push({ role: 'Marquage', name: curPr.technique }); if (curPr.supportName) prod.credits.push({ role: 'Support', name: curPr.supportName }); }
    if (curPr.line !== 'goodies' && curPr.line !== 'atelier') prod.credits.push({ role: 'Dessinée dans le', name: 'Cotentin' });
    if (textile && curPr.line !== 'goodies' && curPr.line !== 'atelier') prod.credits.push({ role: 'Floquée et brodée à', name: 'Cherbourg' });
    if (curPr.perso && curPr.line !== 'atelier') prod.credits.push({ role: 'Personnalisation', name: 'Atelier Cherwood' });
    if (curPr.line === 'cherwood') prod.credits.push({ role: 'Avec', name: 'Cherwood, née à Cherbourg en 2017' });
    prod.star = curPr.line === 'atelier' ? (curPr.perso === 'num' ? 'Et votre nom au dos, au numéro de votre choix.' : '') : curPr.perso === 'num' ? 'Et votre nom au dos, floqué à Cherbourg.' : curPr.perso ? 'Et votre mention personnalisée, réalisée à Cherbourg.' : '';
    prod.hasStar = !!prod.star;
    const crossSell = X.products.filter((p) => p.id !== curPr.id && (p.line !== curPr.line || p.type !== curPr.type)).sort((a, b) => a.pop - b.pop).slice(0, 4).map(prodV);
    // panier
    prod.cartLabel = prod.rupture ? 'Rupture de stock' : (curPr.disponibilite==='commande'?'Commander sur demande':'Ajouter au panier')+' · '+eur((unit+persoFee)*s.qty);
    const cartLines = s.cart.map((l, idx) => {
      const p = X.products.find((x) => x.id === l.id); if (!p) return null;
      return { hasImg: !!p.img, img: p.img, isIcon: !p.img, name: p.name, variant: [dispo(p), l.config || p.colors[l.color].name, l.size, l.perso].filter(Boolean).join(' · '), qty: String(l.qty), total: eur(l.unit * l.qty), tint: tints[p.line], color: p.colors[l.color].hex, path: X.paths[p.type] || X.paths.gift,
        open: () => (p.patchwork ? this.openPatchwork() : this.go('product', { productId: p.id, color: l.color, size: l.size, qty: 1 })),
        inc: () => this.setState({ cart: s.cart.map((x, i) => i === idx ? Object.assign({}, x, { qty: x.qty + 1 }) : x) }),
        dec: () => this.setState({ cart: s.cart.map((x, i) => i === idx ? Object.assign({}, x, { qty: x.qty - 1 }) : x).filter((x) => x.qty > 0) }),
        remove: () => { this.setState({ cart: s.cart.filter((x, i) => i !== idx) }); this.say('Article retiré'); } };
    }).filter(Boolean);
    const cartCount = s.cart.reduce((n, l) => n + l.qty, 0);
    const sub = s.cart.reduce((n, l) => n + l.unit * l.qty, 0);
    const disc10 = subscribed ? Math.round(sub * 10) / 100 : 0;
    const net = sub - disc10;
    const FREE = 60;
    const shipPrice = { home: net >= FREE ? 0 : 4.9, cherwood: 0, stade: 0 }[s.ship];
    const total = net + shipPrice + (s.giftWrap ? 3 : 0);
    const shipOpts = [['home', 'Livraison à domicile', '2 à 4 jours ouvrés', net >= FREE ? 'Offerte' : eur(4.9)], ['cherwood', 'Retrait boutique Cherwood', 'Centre-ville de Cherbourg · prêt sous 24 h', 'Gratuit'], ['stade', 'Retrait au stade', 'Au stand Casa Besports les jours de grands matchs', 'Gratuit']]
      .map(([id, label, sub2, price]) => ({ label, sub: sub2, price, pressed: s.ship === id ? 'true' : 'false', border: s.ship === id ? 'var(--ink)' : 'var(--line)', pick: () => this.setState({ ship: id }) }));

    // ---------- ABONNEMENTS ----------
    const period = s.period;
    const priceOf = (id) => X.subPlans[id][period === 'an' ? 'an' : 'mois'];
    const perLabel = period === 'an' ? '/ an' : '/ mois';
    const periods = [['mois', 'Mensuel'], ['an', 'Annuel · 2 mois offerts']].map(([id, label]) => Object.assign(pill(s.period === id), { label, pick: () => this.setState({ period: id }) }));
    const offerTabsDefs = ['Tout', 'BE+', 'La Gazette'];
    const offerTabs = offerTabsDefs.map((t) => ({ label: t, sel: s.offerTab === t ? 'true' : 'false', color: s.offerTab === t ? 'var(--ink)' : 'var(--muted)', line: s.offerTab === t ? accent : 'transparent', pick: () => this.setState({ offerTab: t }) }));
    // Grille du 2026-11-22 (docs/OFFRES.md) : une formule masquée (masque: true) n'est plus proposée
    const tabPlans = ({ 'Tout': ['casab', 'famille', 'pack'], 'BE+': ['casab', 'famille', 'jeunes'], 'La Gazette': ['gaz-pap', 'pack'] }[s.offerTab] || ['casab', 'famille', 'pack']).filter((id) => X.subPlans[id] && !X.subPlans[id].masque);
    const owned = (id) => { const p = X.subPlans[id]; return (p.casab ? s.subs.casab : true) && (p.gazette ? s.subs.gazette === p.gazette || (s.subs.gazette === 'duo' && p.gazette !== 'duo') : true) && (p.casab || p.gazette); };
    const offerCards = tabPlans.map((id) => {
      const p = X.subPlans[id];
      const hero = s.offerTab === 'BE+' ? id === 'casab' : id === 'pack';
      const has = owned(id);
      return { name: p.name, price: eur(priceOf(id)), per: perLabel, note: period === 'an' ? 'soit ' + eur(priceOf(id) / 12) + ' / mois' : 'Sans engagement',
        perks: p.perks.map((t) => ({ t })), badge: { pack: 'Le plus complet', casab: 'Le digital', famille: 'Pour toute la famille', jeunes: 'Moins de 26 ans', 'gaz-pap': 'Le papier', 'gaz-duo': 'Papier et numérique' }[id] || 'Le numérique',
        deep: hero ? 'cb-deep' : '', bg: hero ? 'var(--inv-bg)' : 'var(--surface)', fg: hero ? 'var(--on-inv-2)' : 'var(--text)', border: hero ? 'var(--inv-bg)' : 'var(--line)', titleColor: hero ? 'var(--on-inv)' : 'var(--ink)',
        badgeBg: hero ? accent : 'var(--surface-2)', badgeFg: hero ? 'var(--on-acc)' : 'var(--gold-text)', ctaBg: hero ? accent : 'var(--inv-bg)', ctaFg: hero ? 'var(--on-acc)' : 'var(--on-inv)',
        cta: has ? 'Déjà abonné ✓' : 'Choisir', go: () => (has ? this.go('account') : this.go('checkout', { subPlan: id, step: 1, isGift: false })) };
    });
    const sp = X.subPlans[s.subPlan];
    const steps = ['Formule', 'Coordonnées', 'Paiement'].map((label, i) => ({ label, bar: s.step > i ? accent : 'var(--line)', color: s.step > i ? 'var(--ink)' : 'var(--muted-2)' }));
    const validEmail = /.+@.+\..+/.test(s.email);
    const authLive = !!(window.CasaAuth && window.CasaAuth.on);
    const subNeedsAddress = sp.paper;

    // ---------- Gazette liseuse ----------
    // ---------- lieux ----------
    const placeByView = { handisport: 'jobourg', home: 'rade', news: 'gatteville', article: 'gatteville', live: 'gare', videos: 'gare', video: 'gare', disciplines: 'sme', discipline: 'sme', clubs: 'jobourg', club: 'jobourg', map: 'jobourg', players: 'sme', player: 'sme', shop: 'rade', product: 'rade', order: 'rade', offers: 'gatteville', checkout: 'gatteville', partners: 'gare', about: 'rade', contact: 'jobourg', account: 'jobourg', studio: 'rade', legal: 'jobourg', meteo: 'gatteville', private: 'rade', culture: 'gare', clubhouse: 'jobourg', olisto: 'rade', app: 'gatteville' };
    const placeId = s.placeOverride || placeByView[s.view] || 'rade';
    const placeRaw = X.places.find((p) => p.id === placeId) || X.places[0];
    const place = placeRaw;
    const places = X.places.map((p, i) => Object.assign({}, p, { open: () => this.setState({ placeOpen: true, placeIdx: i }) }));
    const ppRaw = X.places[s.placeIdx] || placeRaw;
    const pi = X.places.indexOf(ppRaw);
    const pinned = s.placeOverride === ppRaw.id;
    const pp = Object.assign({}, ppRaw, {
      prev: () => this.setState({ placeIdx: (pi + X.places.length - 1) % X.places.length }), next: () => this.setState({ placeIdx: (pi + 1) % X.places.length }),
      pinLabel: pinned ? 'Revenir au fond automatique' : 'Garder ce lieu en fond', pin: () => { this.setState({ placeOverride: pinned ? null : ppRaw.id }); this.say(pinned ? 'Fond automatique selon la page' : ppRaw.short + ' en arrière-plan'); }
    });
    // ---------- fond photo : vraies images du sport du Cotentin ----------
    // fonds photo : réglés dans contenus/fonds.js (une image par page)
    const FD = window.CASA_FONDS || {}; const FP = FD.pages || {};
    const pageOfView = { handisport: 'clubs', home: 'accueil', news: 'actualites', article: 'actualites', live: 'direct', videos: 'videos', video: 'videos', disciplines: 'disciplines', discipline: 'disciplines', clubs: 'clubs', club: 'clubs', map: 'clubs', players: 'joueurs', player: 'joueurs',
      shop: 'boutique', product: 'boutique', order: 'boutique', checkout: 'boutique', offers: 'abonnements', account: 'compte', cv: 'compte', private: 'quotidien', clubhouse: 'clubhouse', culture: 'culture', meteo: 'meteo', partners: 'partenaires', olisto: 'partenaires',
      about: 'apropos', contact: 'contact', legal: 'mentions', app: 'application', studio: 'redaction' };
    let phEntry = FP[pageOfView[s.view]];
    const pageTeinte = Array.isArray(phEntry) ? phEntry[2] : null;
    // Image retirée dans l'admin (case vide) : la page n'a pas d'image, on ne reprend plus l'image d'origine
    if ((Array.isArray(phEntry) && !phEntry[0]) || phEntry === '') phEntry = null;
    const PH = { cur: Array.isArray(phEntry) ? phEntry : (typeof phEntry === 'string' ? [phEntry, 'center'] : null) };
    const bgMode = ['photo', 'lieux', 'aucun'].indexOf(s.bgMode) >= 0 ? s.bgMode : (['photo', 'lieux'].indexOf(FD.modeParDefaut) >= 0 ? FD.modeParDefaut : 'aucun');
    const phKey = PH.cur ? 'cur' : null;
    const usePhoto = bgMode === 'photo' && !s.placeOverride && !!phKey && showPlaces;
    // Couleur : photos en noir et blanc (signature) ou en couleur, et teinte de fond facultative (réglage du site, d'une page, ou du visiteur)
    const hexOk = (c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
    // Trois tons : 'maree' (la signature : photos virées au bleu de la rade), 'nb' (noir et blanc), 'couleur'
    const TONS = ['maree', 'nb', 'couleur'];
    const bgTon = TONS.indexOf(s.bgCouleur) >= 0 ? s.bgCouleur : TONS.indexOf(FD.photos) >= 0 ? FD.photos : FD.photosEnCouleur === true ? 'couleur' : 'maree';
    const bgCouleur = bgTon === 'couleur', bgMaree = bgTon === 'maree';
    const teinteChoisie = s.bgTeinte === 'aucune' ? '' : hexOk(s.bgTeinte) ? s.bgTeinte : hexOk(pageTeinte) ? pageTeinte : hexOk(FD.teinte) ? FD.teinte : '';
    const MAREE_BLEU = '#2a6f97';
    const teinte = teinteChoisie || (bgMaree && bgMode !== 'aucun' ? MAREE_BLEU : '');
    const bg = { isPhoto: usePhoto, isIllu: !usePhoto && (bgMode === 'lieux' || (bgMode === 'photo' && !!s.placeOverride)), img: usePhoto ? PH[phKey][0] : '', pos: usePhoto ? PH[phKey][1] : 'center', op: s.view === 'studio' ? '.35' : '1',
      colorCls: bgCouleur ? 'is-couleur' : bgMaree ? 'is-maree' : '', illuFilter: bgCouleur ? 'saturate(1.05)' : bgMaree ? 'grayscale(1)' : 'var(--place-filter)',
      hasTeinte: !!teinte, teinte: teinte || 'transparent', teinteBlend: usePhoto ? (bgCouleur ? 'soft-light' : 'color') : bgMaree && !teinteChoisie && bgMode === 'lieux' ? 'color' : 'normal', teinteOp: usePhoto ? (bgCouleur ? '.45' : bgMaree && !teinteChoisie ? '.72' : '.6') : bgMaree && !teinteChoisie && bgMode === 'lieux' ? '.55' : (s.view === 'studio' ? '.06' : '.2') };
    const bgModes = [['aucun', 'Fond uni', 'Blanc ou noir, ou la teinte choisie ci-dessous'], ['photo', 'Photos du terrain', 'Vraies images des clubs'], ['lieux', 'Lieux de légende', 'Illustrations du patrimoine']].map(([id, label, sub]) => ({ label, sub, checked: id === bgMode ? 'true' : 'false', border: id === bgMode ? 'var(--acc)' : 'var(--line)', pick: () => { this.setBg({ bgMode: id }); this.setState({ placeOverride: null }); } }));
    const bgColorOpts = [['maree', 'Marée', 'La signature Casa Besports : le bleu de la rade'], ['nb', 'Noir et blanc', 'Le classique, sans couleur'], ['couleur', 'En couleur', 'Les photos telles qu’elles ont été prises']].map(([id, label, sub]) => { const on = id === bgTon; return { label, sub, checked: on ? 'true' : 'false', border: on ? 'var(--acc)' : 'var(--line)', pick: () => this.setBg({ bgCouleur: id }) }; });
    const teintes = [['aucune', 'Aucune'], ['#1d4e89', 'Bleu Manche'], ['#0f8b8d', 'Vert d’eau'], ['#2e7d4f', 'Vert bocage'], ['#e8a830', 'Or'], ['#c2410c', 'Orange'], ['#b3261e', 'Rouge'], ['#6b3fa0', 'Violet']].map(([id, label]) => {
      const on = id === 'aucune' ? !teinteChoisie : teinteChoisie.toLowerCase() === id;
      return { label, isNone: id === 'aucune', sw: id === 'aucune' ? 'transparent' : id, checked: on ? 'true' : 'false', ring: on ? 'var(--ink)' : 'var(--line-2)', pick: () => this.setBg({ bgTeinte: id }) };
    });
    const teinteLibre = { value: teinteChoisie || '#1d4e89', onInput: (e) => { if (hexOk(e.target.value)) this.setBg({ bgTeinte: e.target.value.toLowerCase() }); }, reset: () => this.setBg({ bgCouleur: null, bgTeinte: null }), isPerso: s.bgCouleur != null || s.bgTeinte != null };
    const placeOpacity = showPlaces && bgMode !== 'aucun' ? (s.view === 'studio' ? 0.06 : Math.min(0.5, k * 0.55)) : 0;

    // ---------- partenaires ----------
    const partners = X.partners.map((p) => Object.assign({}, p, { logo: p.logo || '', logoFond: p.logoFond || '#ffffff', hasLogo: !!p.logo, noLogo: !p.logo, open: () => this.setState({ partnerId: p.id }) }));
    // Clubs accompagnés par chaque partenaire (cochés dans l'admin › Partenaires) : clubs = [identifiants], principal = [clubs dont il est le partenaire principal]
    const pcIds = (v) => (Array.isArray(v) ? v : String(v || '').split(/[\s,;]+/)).map((x) => String(x || '').trim()).filter((id) => id && clubById(id));
    const pClubs = (p) => pcIds(p.clubs);
    const pPrincipal = (p) => pcIds(p.principal).filter((id) => pClubs(p).indexOf(id) >= 0);
    const pClubsVue = (p) => pClubs(p).map((id) => { const c = clubV(clubById(id)); const pr = pPrincipal(p).indexOf(id) >= 0;
      return { name: c.name, ini: c.initials, mono: c.mono, logo: c.logo, hasLogo: c.hasLogo, noLogo: c.noLogo, principal: pr, cls: 'pb-club' + (pr ? ' is-principal' : ''), open: () => this.go('club', { clubId: id, clubTab: 'articles' }) }; })
      .sort((a, b) => (b.principal ? 1 : 0) - (a.principal ? 1 : 0));
    const tiersDef = [['Platinum', 'Partenaire Platinum', '#e8a830', '360px', '130px'], ['Or', 'Partenaires Or', '#9a6410', '300px', '110px'], ['Club', 'Partenaires Club', '#8f9aa8', '260px', '100px']];
    // un niveau inconnu (ou vide) range le partenaire avec les partenaires Club, pour qu'il ne disparaisse jamais de la page
    const tierOf = (p) => (tiersDef.some((t) => t[0] === p.tier) ? p.tier : 'Club');
    // Tarifs des pros (contenus/tarifs.js, modifiables dans l'admin) : devis et facture, pas de paiement en ligne
    const TF = window.CASA_TARIFS || {};
    const tfLigne = (l) => ({ t: String(l.t || ''), d: String(l.d || ''), hasD: !!l.d, prix: String(l.prix || '') + (l.unite ? ' ' + l.unite : '') });
    const tfPart = TF.partenaires || {};
    const partTarifs = {
      has: Array.isArray(tfPart.niveaux) && tfPart.niveaux.length > 0, titre: tfPart.titre || 'Devenir partenaire', intro: tfPart.intro || '',
      fondateur: tfPart.fondateur || '', hasFondateur: !!tfPart.fondateur,
      niveaux: (tfPart.niveaux || []).map((n) => ({ nom: n.nom || n.id, mois: n.mois || '', an: n.an || '', unite: n.unite || '', star: !!n.recommande, cls: n.recommande ? 'tf-niv is-star' : 'tf-niv',
        perks: (n.perks || []).filter(Boolean).map((t) => ({ t })), go: () => this.go('contact', { subject: 'Partenariat — ' + (n.nom || n.id), profile: 'Entreprise', contactSent: false, formError: '' }) })),
      carte: (tfPart.carte || []).map(tfLigne), hasCarte: (tfPart.carte || []).length > 0,
      // Tableau « côte à côte » : une ligne par avantage, une colonne par pack (contenus/tarifs.js › comparatif).
      // Une version des tarifs modifiée en ligne avant le tableau n'a pas « comparatif » : on reprend alors celui du fichier.
      cmp: (() => {
        const orig = ((typeof window !== 'undefined' && window.CasaAuth && window.CasaAuth.originalContent && window.CasaAuth.originalContent('CASA_TARIFS')) || {}).partenaires || {};
        const groupes = Array.isArray(tfPart.comparatif) && tfPart.comparatif.length ? tfPart.comparatif : (Array.isArray(orig.comparatif) ? orig.comparatif : []);
        const valeur = tfPart.valeur || orig.valeur || null;
        const nivs = tfPart.niveaux || [];
        const remise = Number(tfPart.remiseFondateur != null ? tfPart.remiseFondateur : orig.remiseFondateur) || 0;
        const star = nivs.findIndex((n) => n.recommande);
        const enCase = (v, i) => {
          const t = String(v == null ? '' : v).trim(), k = 'tfc-c' + (i === star ? ' is-star' : '');
          if (t === '✓' || t === '✔') return { cls: k, ok: true, non: false, txt: false, t: '', d: '', hasD: false };
          if (!t || t === '—' || t === '-') return { cls: k, ok: false, non: true, txt: false, t: '', d: '', hasD: false };
          const [a, b] = t.split('|');
          return { cls: k, ok: false, non: false, txt: true, t: a.trim(), d: (b || '').trim(), hasD: !!(b || '').trim() };
        };
        const cases = (v) => nivs.map((n, i) => enCase((v || [])[i], i));
        const prixFond = (m) => { const x = parseFloat(String(m || '').replace(/\s/g, '').replace(',', '.')); return remise && x ? (x * (100 - remise) / 100).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €' : ''; };
        return {
          has: groupes.length > 0 && nivs.length > 0, non: !(groupes.length > 0 && nivs.length > 0),
          etapes: (tfPart.etapes || orig.etapes || []).map((t, i) => ({ n: String(i + 1), t })), hasEtapes: (tfPart.etapes || orig.etapes || []).length > 0,
          cols: 'grid-template-columns: minmax(0, 1.3fr) repeat(' + nivs.length + ', minmax(0, 1fr))',
          niveaux: nivs.map((n, i) => {
            const f = prixFond(n.mois), nom = String(n.nom || n.id || '').replace(/^Partenaire\s+/i, '');
            return { nom, pourqui: n.pourqui || '', hasPourqui: !!n.pourqui, mois: n.mois || '', an: n.an || '', unite: n.unite || '', star: i === star, cls: 'tfc-niv' + (i === star ? ' is-star' : ''),
              fond: f, fondLib: '−' + remise + ' % :', hasFond: !!f, btn: 'tfc-btn' + (i === star ? ' is-or' : ''),
              go: () => this.go('contact', { subject: 'Partenariat — ' + (n.nom || n.id), profile: 'Entreprise', contactSent: false, formError: '' }) };
          }),
          groupes: groupes.map((g) => ({ titre: g.groupe || '', note: g.note || '', hasNote: !!g.note,
            lignes: (g.lignes || []).filter((l) => l && l.t).map((l) => ({ t: l.t, d: l.d || '', hasD: !!l.d, v: cases(l.v) })) })),
          valeur: valeur ? { t: valeur.t || '', d: valeur.d || '', hasD: !!valeur.d, v: cases(valeur.v) } : { t: '', d: '', hasD: false, v: [] }, hasValeur: !!valeur
        };
      })(),
      carteGo: () => this.go('contact', { subject: 'Partenariat — à la carte', profile: 'Entreprise', contactSent: false, formError: '' })
    };
    const partnerTiers = tiersDef.map(([id, label, line, min, h]) => ({ label, line, min, h, items: partners.filter((p) => tierOf(p) === id) })).filter((t) => t.items.length);
    // Tableau des partenaires : le mur bleu nuit ; survol, toucher ou clavier = fiche du partenaire à côté
    const boardOrdre = (p) => tiersDef.findIndex((t) => t[0] === tierOf(p));
    const boardSel = partners.find((p) => p.id === s.boardSel) || null;
    // Filtre « Voir par club » : seuls les partenaires du club choisi restent allumés sur le mur
    const pbClubsIds = [];
    partners.forEach((p) => pClubs(p).forEach((id) => { if (pbClubsIds.indexOf(id) < 0) pbClubsIds.push(id); }));
    const pbClub = pbClubsIds.indexOf(s.pbClub) >= 0 ? s.pbClub : null;
    const pbEteint = (p) => !!(pbClub && pClubs(p).indexOf(pbClub) < 0);
    // Le mur des partenaires (js/mur-partenaires.js) : fond bleu nuit, logos passés en blanc, répétés en quinconce avec BE+.
    // Un partenaire ajouté dans l'admin entre tout seul dans le motif ; « murImage » = logo déjà blanc fourni par le partenaire.
    const CM = typeof window !== 'undefined' && window.CasaMur;
    if (!this._murPret) this._murPret = () => { if (this._murT) return; this._murT = setTimeout(() => { this._murT = null; this.setState({ tick: (this.state.tick || 0) + 1 }); }, 40); };
    const murListe = [{ be: true, id: '_be' }].concat(partners.slice().sort((a, b) => boardOrdre(a) - boardOrdre(b)));
    const murCases = (colonnes, rangs) => {
      if (!CM || s.view !== 'partners') return [];
      const vus = {};
      return CM.motif(murListe, colonnes, rangs).map((c) => {
        const p = c.item, style = 'left:' + c.x.toFixed(3) + '%;top:' + c.y.toFixed(3) + '%;width:' + c.w.toFixed(3) + '%;height:' + c.h.toFixed(3) + '%';
        if (p.be) { const be = CM.blanc('assets/logo-be-transparent.svg', this._murPret, true); return { isBe: true, isP: false, style, img: be || '', hasBe: !!be, cls: 'pw-c pw-be' + (boardSel && !pbClub ? ' is-autre' : '') }; }
        const src = p.murImage || p.logo, url = src ? CM.blanc(src, this._murPret, !!p.murImage) : false, premier = !vus[p.id];
        vus[p.id] = true;
        const on = !!(boardSel && boardSel.id === p.id);
        return {
          isBe: false, isP: true, style, name: p.name, img: url || '', hasImg: !!url, noImg: url === false,
          cls: 'pw-c' + (on ? ' is-on' : '') + (boardSel && !on && !pbClub ? ' is-autre' : '') + (pbEteint(p) ? ' is-eteint' : ''), tab: premier ? '0' : '-1', hidden: premier ? 'false' : 'true', on: on ? 'true' : 'false',
          voir: () => { if (this.state.boardSel !== p.id) this.setState({ boardSel: p.id }); },
          choisir: () => this.setState({ boardSel: p.id })
        };
      });
    };
    const pBoard = {
      murOrdi: murCases(9, 5), murTel: murCases(3, 9),
      has: !!boardSel, vide: !boardSel,
      sel: boardSel ? (() => {
        const ct = this.partnerContact(boardSel);
        const tels = String(boardSel.telephone || '').split('\n').map((l) => l.trim()).filter(Boolean);
        return {
          name: boardSel.name, tier: 'Partenaire ' + tierOf(boardSel), sector: [boardSel.sector, boardSel.city].filter(Boolean).join(' · '),
          desc: boardSel.desc || '', hasDesc: !!boardSel.desc, perk: boardSel.perk || '', hasPerk: !!boardSel.perk,
          adresse: boardSel.adresse || '', hasAdresse: !!boardSel.adresse,
          tel: tels.join(' · '), hasTel: tels.length > 0, email: ct.email || '', hasEmail: !!ct.email,
          logo: boardSel.logo, hasLogo: boardSel.hasLogo, noLogo: boardSel.noLogo, mono: boardSel.mono, color: boardSel.color, logoFond: boardSel.logoFond,
          fiche: () => this.setState({ partnerId: boardSel.id }),
          clubs: pClubsVue(boardSel), hasClubs: pClubs(boardSel).length > 0
        };
      })() : {},
      filtre: (() => {
        // Recherche de club (remplace la rangée de boutons) : on tape le nom, la liste se resserre, un clic choisit le club
        const tousClubs = pbClubsIds.map((id) => clubV(clubById(id))).sort((a, b) => String(a.name).localeCompare(String(b.name), 'fr'));
        const q = s.pbQ || '', ouvert = !!s.pbOuvert;
        const trouves = tousClubs.filter((c) => cbMatch(q, [c.name, c.city, c.sport]));
        const choisir = (c) => { const pc = partners.filter((p) => pClubs(p).indexOf(c.id) >= 0); this.setState({ pbClub: c.id, pbQ: '', pbOuvert: false, boardSel: pc.length && !(boardSel && pc.indexOf(boardSel) >= 0) ? pc[0].id : this.state.boardSel }); };
        const selC = pbClub ? tousClubs.find((c) => c.id === pbClub) : null;
        return {
        has: pbClubsIds.length > 0, q, ph: 'Rechercher un club (' + tousClubs.length + ')',
        onQ: (e) => this.setState({ pbQ: e.target.value, pbOuvert: true }),
        ouvrir: () => { if (!this.state.pbOuvert) this.setState({ pbOuvert: true }); },
        fermer: () => setTimeout(() => { if (this.state.pbOuvert) this.setState({ pbOuvert: false }); }, 200),
        onKey: (e) => { if (!e) return; if (e.key === 'Escape') this.setState({ pbOuvert: false, pbQ: '' }); if (e.key === 'Enter' && trouves.length) { e.preventDefault(); choisir(trouves[0]); } },
        exp: ouvert ? 'true' : 'false', liste: ouvert && trouves.length > 0, aucun: ouvert && !trouves.length,
        sugg: trouves.map((c) => ({ name: c.name, sous: c.lieu, hasSous: !!c.lieu, ini: c.initials, mono: c.mono, logo: c.logo, hasLogo: c.hasLogo, noLogo: c.noLogo, cls: 'pb-sg' + (pbClub === c.id ? ' is-on' : ''), pick: () => choisir(c) })),
        hasSel: !!selC, sel: selC ? { name: selC.name, ini: selC.initials, mono: selC.mono, logo: selC.logo, hasLogo: selC.hasLogo, noLogo: selC.noLogo } : {},
        tousCls: 'pb-fc' + (pbClub ? '' : ' is-on'), tousOn: pbClub ? 'false' : 'true', tous: () => this.setState({ pbClub: null, pbQ: '' }),
        tousCls: 'pb-fc' + (pbClub ? '' : ' is-on'), tousOn: pbClub ? 'false' : 'true', tous: () => this.setState({ pbClub: null }),
        clubs: pbClubsIds.map((id) => clubV(clubById(id))).sort((a, b) => String(a.name).localeCompare(String(b.name), 'fr')).map((c) => ({
          name: c.name, ini: c.initials, mono: c.mono, logo: c.logo, hasLogo: c.hasLogo, noLogo: c.noLogo,
          cls: 'pb-fc' + (pbClub === c.id ? ' is-on' : ''), on: pbClub === c.id ? 'true' : 'false',
          pick: () => { const pc = partners.filter((p) => pClubs(p).indexOf(c.id) >= 0); this.setState({ pbClub: c.id, boardSel: pc.length && !(boardSel && pc.indexOf(boardSel) >= 0) ? pc[0].id : this.state.boardSel }); }
        })),
        txt: pbClub ? (() => { const n = partners.filter((p) => pClubs(p).indexOf(pbClub) >= 0).length; return n + ' partenaire' + (n > 1 ? 's' : '') + ' accompagne' + (n > 1 ? 'nt' : '') + ' ' + ((clubById(pbClub) || {}).name || 'ce club') + '.'; })() : 'Choisissez un club : seuls ses partenaires restent allumés sur le tableau.'
      }; })(),
      formats: [['a3', 'Affiche A3 portrait'], ['a3p', 'Affiche A3 paysage'], ['ecran', 'Écran 16:9'], ['carre', 'Carré réseaux'], ['mur', 'Mur de presse 3 × 2 m']].map(([id, label]) => ({ id, label, cls: 'pb-fmt' + (s.sponsorFmt === id ? ' is-on' : ''), on: s.sponsorFmt === id ? 'true' : 'false', pick: () => this.setState({ sponsorFmt: id }) })),
      png: () => this.exportSponsors('png'), jpg: () => this.exportSponsors('jpg'), pdf: () => this.exportSponsors('pdf'), svg: () => this.exportSponsors('svg'), print: () => this.exportSponsors('print')
    };
    // Page d'un club : ses partenaires (cochés dans l'admin › Partenaires), en bandeau « Ils soutiennent le club » sous l'en-tête
    const cpParts = partners.filter((p) => pClubs(p).indexOf(curC.id) >= 0).sort((a, b) => (pPrincipal(b).indexOf(curC.id) >= 0 ? 1 : 0) - (pPrincipal(a).indexOf(curC.id) >= 0 ? 1 : 0) || boardOrdre(a) - boardOrdre(b));
    const cpPrincipal = cpParts.find((p) => pPrincipal(p).indexOf(curC.id) >= 0) || null;
    club.ptn = {
      has: cpParts.length > 0,
      // Bandeau « Ils soutiennent le club » sous l'en-tête : chaque partenaire en blanc, le principal en premier
      bande: cpParts.map((p) => { const u = CM && s.view === 'club' ? CM.blanc(p.murImage || p.logo, this._murPret, !!p.murImage) : null; const pr = !!(cpPrincipal && cpPrincipal.id === p.id);
        return { name: p.name, img: u || '', hasImg: !!u, noImg: !u, role: pr ? 'Partenaire principal' : '', hasRole: pr, aria: p.name + (pr ? ', partenaire principal' : ''), open: () => this.setState({ partnerId: p.id }) }; }),
    };
    // Bilan mensuel des partenaires (js/bilan-partenaires.js) : vues comptées sans donnée personnelle, une fois par jour et par emplacement
    if (typeof window !== 'undefined' && window.CasaBilan) {
      const CB = window.CasaBilan;
      if (s.view === 'partners') CB.vus(partners.map((p) => p.id), 'vue', 'partenaires');
      if (s.view === 'partners' && boardSel) CB.compter(boardSel.id, 'fiche', 'tableau');
      if (s.view === 'club' && curC && curC.id) CB.vus(cpParts.map((p) => p.id), 'vue', 'club:' + curC.id);
      if (s.partnerId) CB.compter(s.partnerId, 'fiche', 'complete');
    }
    // Espace partenaire (js/espace-partenaire.js) : fiches publiées (produits, offres, cartes cadeaux) et accès « Mon espace partenaire »
    const esPart = typeof CasaEspacePartenaire !== 'undefined' ? CasaEspacePartenaire.pourSite(this) : { on: false, nom: '', open: () => {}, offres: [], hasOffres: false, de: () => [] };
    const ptRaw = X.partners.find((p) => p.id === s.partnerId);
    const claimed = ptRaw && s.claimed.indexOf(ptRaw.id) >= 0;
    const ptBase = ptRaw || X.partners[0] || {};
    const ptOlisto = !!ptRaw && ptRaw.id === 'olisto';
    const ptOffres = ptRaw ? esPart.de(ptRaw.id) : [];
    // horaires remis en ordre (js/mise-en-forme.js) : « Du lundi au samedi : 9h30 – 19h »
    const ptHoraires = window.CasaMiseEnForme ? window.CasaMiseEnForme.horairesLignes(ptBase.horaires || '') : String(ptBase.horaires || '').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => { const i = l.indexOf(':'); return i > 0 ? { j: l.slice(0, i).trim(), h: l.slice(i + 1).trim() } : { j: l, h: '' }; });
    const ptSite = cbPartnerLink(ptBase.site, ptBase.id, 'site');
    const pt = Object.assign({}, ptBase, {
      siteHref: ptSite, appHref: cbPartnerLink(ptBase.app, ptBase.id, 'application'),
      hasSite: !!ptSite, hasApp: !!cbPartnerLink(ptBase.app, ptBase.id, 'application'),
      siteLabel: /facebook\.com/i.test(ptSite) ? 'Page Facebook ↗' : /instagram\.com/i.test(ptSite) ? 'Page Instagram ↗' : 'Visiter le site ↗',
      logo: ptBase.logo || '', hasLogo: !!ptBase.logo, noLogo: !ptBase.logo,
      hasPerk: !!ptBase.perk,
      offres: ptOffres, hasOffres: ptOffres.length > 0,
      hasAdresse: !!ptBase.adresse, mapsHref: ptBase.adresse ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(ptBase.name + ', ' + ptBase.adresse) : '',
      // un numéro par ligne : « 07 00 00 00 00 - Prénom Nom »
      tels: String(ptBase.telephone || '').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => { const m = l.match(/^([+0-9][0-9 .+()]*[0-9])\s*(?:[-–—:·]\s*)?(.*)$/); const num = m ? m[1].trim() : l; return { num, nom: m ? m[2].trim() : '', hasNom: !!(m && m[2].trim()), href: 'tel:' + num.replace(/[^0-9+]/g, '').replace(/^0/, '+33') }; }),
      hasTel: !!String(ptBase.telephone || '').trim(), logoFond: ptBase.logoFond || '#ffffff',
      email: this.partnerContact(ptBase).email, emailA: this.partnerContact(ptBase).email.split('@')[0], emailB: this.partnerContact(ptBase).email ? '@' + this.partnerContact(ptBase).email.split('@').slice(1).join('@') : '', hasEmail: !!this.partnerContact(ptBase).email, mailHref: this.partnerContact(ptBase).mailHref,
      horaires: ptHoraires, hasHoraires: ptHoraires.length > 0, hasInfos: !!(ptBase.adresse || ptBase.telephone || ptBase.email || ptHoraires.length),
      note: 'Partenaire Casa Besports.',
      clubs: ptRaw ? pClubsVue(ptRaw) : [], hasClubs: !!(ptRaw && pClubs(ptRaw).length),
      // OlistO : page dédiée ; autres vrais partenaires : bouton seulement s'ils offrent un avantage
      hasClaim: ptOlisto || !(ptRaw && ptRaw.real) || !!ptBase.perk,
      claimLabel: ptOlisto ? 'Découvrir l’offre OlistO' : claimed ? 'Avantage enregistré ✓' : (subscribed ? 'Profiter de l’avantage' : 'Réservé aux abonnés BE+'),
      claim: () => { if (ptOlisto) { this.go('olisto'); return; } if (!subscribed) { this.go('offers', { offerTab: 'BE+' }); return; } if (!claimed) { this.setState({ claimed: s.claimed.concat([ptRaw.id]) }); this.say('Avantage ajouté à Mon espace'); } }
    });

    // ---------- Gazette (liseuse, édition « Le bandeau ») ----------
    const G = this.gazette();
    const NP = G.pages.length;
    const pIdx = Math.max(0, Math.min(NP - 1, s.page || 0));
    const pgRaw = G.pages[pIdx];
    const gzGo = (i) => this.gzGo(i);
    const initials2 = (t) => t.replace(/^(AS|ES|FC|CS|US|UC|SC)\s/, '').split(/[\s-]+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
    // Titre : le début posé sur le bandeau noir, comme le logo ; la suite en noir sur le papier
    const splitT = (t, band) => {
      t = String(t || '');
      if (band && t.indexOf(band) === 0) return { a: band, b: t.slice(band.length) };
      const w = t.split(' ');
      if (w.length <= 2) return { a: t, b: '' };
      const k = w[0].length <= 3 ? 2 : 1;
      return { a: w.slice(0, k).join(' '), b: ' ' + w.slice(k).join(' ') };
    };
    const tt = splitT(pgRaw.title, pgRaw.band);
    const chocI = G.idx('choc'), chocP = G.pages[chocI];
    const gzCh = pgRaw.kind !== 'choc' ? pgRaw.choc : null;
    const K = pgRaw.kind;
    // Page de publicité (carton « La publicité ») : pleine page = une affiche ; demi-page = une ou deux (la place libre devient « Votre marque ici »)
    const gzPubDemi = pgRaw.format === 'demi';
    const gzPub = K !== 'pub' ? [] : (pgRaw.annonces || []).filter((a) => a && (a.partenaire || a.nom || a.affiche)).slice(0, gzPubDemi ? 2 : 1).map((a) => {
      const p = cbPartenaire(a.partenaire) || {};
      const nom = String(a.nom || p.name || 'Annonceur'), url = a.lien || p.site || '';
      const lien = url ? (cbPartnerLink(url, a.partenaire || cbNormSport(nom), 'gazette') || url) : '';
      const texte = a.texte || p.perk || '';
      return { isVide: false, isAn: true, nom, affiche: a.affiche || '', hasAffiche: !!a.affiche, noAffiche: !a.affiche, logo: p.logo || '', hasLogo: !!p.logo, noLogo: !p.logo,
        mono: (nom[0] || '?').toUpperCase(), fond: p.logoFond || '#ffffff', couleur: p.color || '#163a5f', texte, hasTexte: !!texte, secteur: [p.sector, p.city].filter(Boolean).join(' · '),
        legal: /cr[ée]dit/i.test((p.sector || '') + ' ' + (p.desc || '') + ' ' + texte) ? 'Un crédit vous engage et doit être remboursé. Vérifiez vos capacités de remboursement avant de vous engager.' : '',
        cta: lien ? 'Découvrir l’offre →' : p.id ? 'Voir la fiche →' : '', hasCta: !!(lien || p.id),
        open: () => { if (lien) { try { window.open(lien, '_blank', 'noopener'); } catch (e) { /* bloqué */ } } else if (p.id) { this.setState({ readerOpen: false }); this.go('partners', { partnerId: p.id }); } } };
    });
    if (K === 'pub' && (gzPubDemi ? gzPub.length < 2 : !gzPub.length)) gzPub.push({ isVide: true, isAn: false, open: () => { this.setState({ readerOpen: false }); this.go('work'); } });
    const pg = Object.assign({}, pgRaw, {
      isCover: K === 'cover', isToc: K === 'toc', isArticle: K === 'article', isBrief: K === 'brief', isQa: K === 'qa', isNumber: K === 'number', isStory: K === 'story', isPortrait: K === 'portrait', isChalk: K === 'chalk', isAgenda: K === 'agenda', isQuiz: K === 'quiz', isAds: K === 'ads', isPub: K === 'pub', isBack: K === 'back',
      pubCls: gzPubDemi ? 'is-demi' : 'is-pleine', pubAnnonces: gzPub,
      isChoc: K === 'choc', isDebat: K === 'debat', isRetro: K === 'retro', isLexique: K === 'lexique', isHumeur: K === 'humeur',
      pageCls: K === 'choc' ? 'is-noir' : K === 'cover' ? 'is-une' : '',
      hasRunning: ['cover', 'back'].indexOf(K) < 0, showH: K !== 'choc' && K !== 'pub', tA: tt.a, tB: tt.b, hasTB: !!tt.b, hasScript: !!pgRaw.script,
      // article : chapô court (ou absent) et pas de score → photo en pleine largeur sous le chapô ; sinon chapô et photo côte à côte
      artCls: (() => {
        const M = pgRaw.mise || 'auto';
        if (K !== 'article') return '';
        if (M === 'haut') return 'is-wide gz-imgfirst';
        if (M === 'milieu' || M === 'bas') return 'is-wide';
        if (M === 'gauche') return 'gz-imgfirst';
        if (M === 'droite') return '';
        return !pgRaw.score && String(pgRaw.kicker || '').length < 160 ? 'is-wide' : '';
      })(),
      // format de l'image choisi dans l'espace admin (sinon celui du modèle de page)
      imgRatio: ({ paysage: '16 / 9', classique: '4 / 3', carre: '1 / 1', portrait: '3 / 4', panoramique: '21 / 9', libre: 'auto' })[pgRaw.imgFormat] || ({ qa: '16 / 9', story: '21 / 9', portrait: '3 / 4', back: '16 / 9', number: '4 / 3' })[K] || (K === 'article' && ((pgRaw.mise === 'haut' || pgRaw.mise === 'milieu' || pgRaw.mise === 'bas') || (!pgRaw.mise || pgRaw.mise === 'auto') && !pgRaw.score && String(pgRaw.kicker || '').length < 160) ? '16 / 9' : '4 / 3'),
      revCls: K === 'portrait' && pgRaw.mise === 'gauche' ? 'gz-imgfirst' : K === 'number' && pgRaw.mise === 'droite' ? 'gz-imglast' : '',
      colCls: ({ '1': 'gz-c1', '2': 'gz-c2', '3': 'gz-c3' })[String(pgRaw.colonnes || '')] || '',
      hasImgGrid: !!pgRaw.img && !(K === 'article' && pgRaw.mise === 'bas'), hasImgBas: !!pgRaw.img && K === 'article' && pgRaw.mise === 'bas',
      hasKicker: !!pgRaw.kicker, hasImg: !!pgRaw.img, hasQuote: !!pgRaw.quote, hasQuoteBy: !!pgRaw.quoteBy, hasAside: !!pgRaw.aside, hasCols3: (pgRaw.cols3 || []).length > 0, hasScore: !!pgRaw.score, hasParas: (pgRaw.paras || []).length > 0,
      score: pgRaw.score ? Object.assign({}, pgRaw.score, { hi: initials2(pgRaw.score.home), ai: initials2(pgRaw.score.away) }) : { home: '', away: '', hs: '', as: '', cap: '', hi: '', ai: '' },
      aside: pgRaw.aside || { h: '', t: '' }, figClass: pgRaw.tilt ? 'gz-cadre' : '', dropClass: pgRaw.drop ? 'gz-drop' : '', imgFit: pgRaw.imgLight || pgRaw.imgFormat === 'libre' ? 'contain' : 'cover', hasStrip: !!(pgRaw.strip || []).length, strip: pgRaw.strip || [],
      hasChoc: !!gzCh, choc: gzCh ? { t: gzCh.t, src: gzCh.src || '', hasSrc: !!gzCh.src, hasGo: !!gzCh.go, goLabel: 'Lire le détail choc · p. ' + (chocP ? chocP.n : '') } : { t: '', src: '', hasSrc: false, hasGo: false, goLabel: '' },
      // nouvelles rubriques
      stats: pgRaw.stats || [], why: pgRaw.why || '', src: pgRaw.src || '', bigA: pgRaw.bigA || '', bigB: pgRaw.bigB || '', who: pgRaw.who || '',
      pourH: (pgRaw.pour || {}).h || '', pourPts: (pgRaw.pour || {}).pts || [], contreH: (pgRaw.contre || {}).h || '', contrePts: (pgRaw.contre || {}).pts || [], note: pgRaw.note || '',
      timeline: (pgRaw.timeline || []).map((x, i) => Object.assign({ n: String(i + 1), hasKm: !!x.km }, x)), num: pgRaw.num || { big: '', l: '' },
      entries: pgRaw.entries || [],
      baro: (pgRaw.baro || []).map((b) => ({ h: b.h, t: b.t, cls: 'is-' + b.dir, sym: { up: '↑', down: '↓', flat: '→' }[b.dir] || '→', aria: { up: 'En hausse', down: 'En baisse', flat: 'Stable' }[b.dir] || '' })),
      classement: (pgRaw.classement || []).map((x, i) => ({ n: String(i + 1), t: x.t })), clT: pgRaw.clT || '', clSub: pgRaw.clSub || ''
    });
    const tocItem = (p) => ({ p: p.n, rubric: p.rubric, title: p.title, thumb: p.img || p.thumb || '', hasThumb: !!(p.img || p.thumb), noThumb: !(p.img || p.thumb), glyph: p.glyph || '·', cls: p.id === 'choc' ? 'is-choc' : '', go: () => gzGo(p.i) });
    const tocSecs = G.secs.map((label) => ({ label, items: G.pages.filter((p) => p.sec === label).map(tocItem) })).filter((x) => x.items.length);
    const gzStrip = G.strip.map((i) => { const p = G.pages[i]; return { h: p.rubric, t: p.title, p: 'P. ' + p.n, cls: p.id === 'choc' ? 'is-choc' : '', go: () => gzGo(i) }; });
    const thumbs = G.pages.map((p, i) => ({ n: p.id === 'choc' ? '🔥' : p.n, cur: i === pIdx ? 'page' : 'false', cls: p.id === 'choc' ? 'is-choc' : '', label: 'Page ' + p.n + ' : ' + p.title, go: () => gzGo(i) }));
    const quiz = G.quiz.map(([qq, opts, good], qi) => ({ n: String(qi + 1), q: qq, img: G.quizImgs[qi], opts: opts.map((t, oi) => {
      const pick = s.quizAns[qi];
      const answered = pick !== undefined;
      const right = oi === good, chosen = pick === oi;
      return { t: answered && right ? '✓ ' + t : answered && chosen ? '✕ ' + t : t, cls: answered ? (right ? 'is-ok' : chosen ? 'is-ko' : 'is-dim') : '', pressed: chosen ? 'true' : 'false',
        pick: () => { if (!answered) this.setState({ quizAns: Object.assign({}, s.quizAns, { [qi]: oi }) }); } };
    }) }));
    const quizScore = String(G.quiz.filter(([, , good], qi) => s.quizAns[qi] === good).length);
    // La question qui divise : l’avis reste sur l’appareil ; pour qu’il compte, le lecteur l’envoie à la rédaction (formulaire de contact → CRM)
    const voteTxt = { pour: 'je garde le dimanche 15 h', contre: 'il est temps de changer d’horaire' };
    const gzVote = { done: !!voteTxt[s.gzVote], msg: voteTxt[s.gzVote] ? 'Votre avis : ' + voteTxt[s.gzVote] + '. Envoyez-le à la rédaction pour qu’il compte dans le prochain numéro.' : '',
      opts: [['pour', 'Je garde le dimanche 15 h'], ['contre', 'Je change d’horaire']].map(([id, label]) => ({ label, pressed: s.gzVote === id ? 'true' : 'false', pick: () => { this.setState({ gzVote: id }); this.writeLS('cb-gz-vote', id); } })),
      send: () => this.go('contact', { subject: 'Gazette · La question qui divise', message: 'Mon avis : ' + (voteTxt[s.gzVote] || '') + '.\n\n', contactSent: false, formError: '' }) };
    const readerSizes = ['15px', '17px', '19px'];

    // ---------- Espace rédaction ----------
    const me = this.me();
    const isAdmin = me.role === 'admin';
    const posts = this.posts();
    const ST = { draft: ['Brouillon', '#ebe6db', '#3f4f61'], review: ['En relecture', '#fff1d6', '#7a5208'], corrections: ['Corrections demandées', '#fde2e4', '#9b1c2b'], scheduled: ['Programmé', '#dfe8f5', '#20406e'], published: ['Publié', '#d8efe6', '#11583f'], rejected: ['Refusé', '#e6e6e6', '#555'] };
    const stV = (p) => ({ sLabel: ST[p.status][0], sBg: ST[p.status][1], sFg: ST[p.status][2] });
    const posteIds = new Set(posts.map((p) => p.id));
    const listPosts = isAdmin ? posts.concat(D.articles.filter((a) => !posteIds.has(a.id) && !a.brouillon && (!a.publierLe || new Date(a.publierLe) <= new Date())).map((a) =>
      Object.assign({}, a, { status: 'published', online: true, fromActualites: true, updatedAt: a.modifieLe || a.publierLe || a.creeLe || '' }))) : posts;
    const pending = posts.filter((p) => p.status === 'review');
    const openEdit = (p, mode) => this.go('studio', { studioTab: 'edit', editId: p.id, edMode: mode || 'write', reviewNote: '', aiOutKind: null, formError: '' });
    const isClubRole = s.role === 'club';
    // Outils réservés de la rédaction : visibles par l'administrateur et par les personnes qu'il autorise
    // (Espace admin › Abonnés › « Outils réservés », supabase/outils-redaction.sql). Personne d'autre ne les voit.
    const outils = isAdmin ? ['reseau', 'certifications', 'crm', 'exports'] : s.role === 'writer' && Array.isArray(s.outils) ? s.outils : [];
    const canMR = outils.indexOf('reseau') >= 0, canCertif = outils.indexOf('certifications') >= 0;
    const canCrm = outils.indexOf('crm') >= 0, canExports = outils.indexOf('exports') >= 0;
    const canReseau = canMR || canCertif;
    const studioTabs = isClubRole ? [['club', 'Mon club'], ['clist', 'Mes contenus'], ['fiche', 'Fiche du club'], ['charte', 'Bonnes pratiques'], ['guides', 'Manuels et exemples']]
      : [['dash', 'Tableau de bord'], ['list', 'Articles'], ['queue', 'Relecture'], ['une', 'La une'], ['prod', 'Éditions · Gazette'], ['media', 'Médiathèque'], ['fil', 'Le Fil'], ['ia', 'IA'], ['team', 'Équipe et règles'], ['guides', 'Manuels et exemples']].concat(canReseau ? [['reseau', canMR ? 'Réseau' : 'Certifications']] : []).concat(canExports ? [['exports', 'Exports']] : []).concat(canCrm ? [['crm', 'CRM & agents']] : []);
    const curTab = s.studioTab;
    const studioNav0 = studioTabs.map(([id, label]) => ({ label, bg: curTab === id || (curTab === 'edit' && id === 'list') ? 'var(--inv-bg)' : 'transparent', fg: curTab === id || (curTab === 'edit' && id === 'list') ? 'var(--on-inv)' : 'var(--text)', hasBadge: id === 'queue' && pending.length > 0, badge: String(pending.length), go: () => this.setState({ studioTab: id }), cur: curTab === id || (curTab === 'edit' && id === 'list') || (curTab === 'cedit' && id === 'clist') ? 'page' : 'false' }));
    const roleSwitch = [['admin', 'Admin', ''], ['writer', 'Chef d’édition', 'collaborateur'], ['writer', 'Rédactrice', 'redacteur'], ['club', 'Correspondant club', '']].map(([id, label, sr]) => { const on = s.role === id && (id === 'admin' || id === 'club' || (s.staffRole || 'redacteur') === sr); return { label, bg: on ? 'var(--inv-bg)' : 'var(--surface)', fg: on ? 'var(--on-inv)' : 'var(--text)', border: on ? 'var(--ink)' : 'var(--line-2)', pick: () => this.setState(Object.assign({ role: id, studioTab: id === 'club' ? 'club' : ['club', 'clist', 'fiche', 'charte', 'cedit'].indexOf(s.studioTab) >= 0 ? 'dash' : s.studioTab }, sr ? { staffRole: sr } : {})) }; });
    const kpis = [['review', 'À relire', 'var(--gold-text)'], ['corrections', 'Corrections', 'var(--danger)'], ['draft', 'Brouillons', 'var(--text-2)'], ['scheduled', 'Programmés', 'var(--text)']].map(([st, l, color]) => ({ v: String(posts.filter((p) => p.status === st).length), l, color, go: () => this.setState({ studioTab: 'list', stFilter: st }) }))
      .concat([{ v: String(D.articles.length + posts.filter((p) => p.status === 'published').length), l: 'Publiés', color: 'var(--success)', go: () => this.setState({ studioTab: 'list', stFilter: 'published' }) }]);
    const mine = posts.filter((p) => this.rxMine(p));
    const dashSrc = isAdmin ? pending : mine.filter((p) => p.status !== 'published');
    const dashList = dashSrc.map((p) => Object.assign({ title: p.title, author: p.author, updated: p.updated, open: () => openEdit(p, isAdmin && p.status === 'review' ? 'preview' : 'write') }, stV(p)));
    const activity = posts.reduce((acc, p) => acc.concat(p.log.map((l) => ({ who: l.who, what: l.what + ' — « ' + p.title + ' »', when: l.when, dot: /Approuv|publi/i.test(l.what) ? '#18705f' : /Correction|Refus/i.test(l.what) ? 'var(--danger)' : '#e8a830' }))), []).reverse().slice(0, 7);
    const stFiltersDef = [['all', 'Tous'], ['review', 'En relecture'], ['corrections', 'Corrections'], ['draft', 'Brouillons'], ['scheduled', 'Programmés'], ['published', 'Publiés']];
    const stFilters = stFiltersDef.map(([id, label]) => Object.assign(pill(s.stFilter === id), { label, n: String(id === 'all' ? listPosts.length : listPosts.filter((p) => p.status === id).length), pick: () => this.setState({ stFilter: id }) }));
    const stq = norm(s.stQ);
    const stRows0 = posts.filter((p) => (s.stFilter === 'all' || p.status === s.stFilter) && (!stq || norm(p.title + ' ' + p.author).includes(stq)))
      .map((p) => Object.assign({ title: p.title, author: p.author, sport: p.sport, updated: p.updated, canReview: isAdmin && p.status === 'review', edit: () => openEdit(p, 'write'), review: () => openEdit(p, 'preview') }, stV(p)));
    const queue = pending.map((p) => ({ title: p.title, author: p.author, updated: p.updated, words: String(this.checksOf(p).words), score: String(this.checksOf(p).score), review: () => openEdit(p, 'preview'), isClub: p.source === 'club', club: p.clubName || ((clubById(p.clubId) || {}).name || '') }));
    const edRaw = posts.find((p) => p.id === s.editId) || posts[0] || { id: '', author: '', status: 'draft', updated: '', sport: 'Football', tag: '', clubs: [], img: IMG_DEFAUT, alt: '', premium: false, schedule: '', title: 'Aucun article', dek: '', body: '', log: [] };
    const chk = this.checksOf(edRaw);
    const edLocked = edRaw.status === 'published' || (!isAdmin && (!this.rxMine(edRaw) || ['review', 'scheduled', 'rejected'].indexOf(edRaw.status) >= 0));
    const ed = Object.assign({}, edRaw, stV(edRaw), {
      titleLen: String(edRaw.title.length), titleColor: edRaw.title.length > 80 ? 'var(--danger)' : 'var(--muted)',
      words: String(chk.words), read: Math.max(1, Math.round(chk.words / 200)) + ' min de lecture', blocks: this.blocksOf(edRaw.body, true),
      score: String(chk.score), scoreW: chk.score + '%', scoreColor: chk.score >= 75 ? 'var(--success)' : chk.score >= 50 ? 'var(--gold-text)' : 'var(--danger)', checks: chk.list,
      correction: edRaw.status === 'corrections', lastNote: edRaw.note || '', log: edRaw.log.slice().reverse()
    });
    const upd = (patch) => this.setPost(edRaw.id, patch);
    const sportOpts = ['Football', 'Basketball', 'Rugby', 'Water-polo', 'Trail', 'Handball', 'Natation', 'Tennis', 'Judo', 'Autre'].map((v) => ({ v }));
    // La sélection concerne tous les clubs, pas seulement les premiers du catalogue.
    const edClubQuery = s.edClubFilter && s.edClubFilter.id === edRaw.id ? s.edClubFilter.q : '';
    const edClubNeedle = norm(edClubQuery);
    const edClubIds = new Set((edRaw.clubs || []).map((id) => (clubById(id) || {}).id || id));
    const edClubSorted = D.clubs.slice().sort(cbAlpha);
    const edClubOwned = edClubSorted.filter((c) => edClubIds.has(c.id));
    const edClubHits = edClubSorted.filter((c) => !edClubIds.has(c.id) && (!edClubNeedle || edClubNeedle.split(/\s+/).every((word) => norm(c.name + ' ' + c.city + ' ' + c.sport).includes(word))));
    const edClubs = edClubOwned.concat(edClubHits.slice(0, 16)).map((c) => {
      const on = edClubIds.has(c.id);
      return { label: c.name + (c.city ? ' · ' + c.city : ''), on: on ? 'true' : 'false', bg: on ? 'var(--inv-bg)' : 'var(--surface)', fg: on ? 'var(--on-inv)' : 'var(--text)', border: on ? 'var(--ink)' : 'var(--line-2)',
        pick: () => upd({ clubs: on ? (edRaw.clubs || []).filter((id) => ((clubById(id) || {}).id || id) !== c.id) : (edRaw.clubs || []).concat([c.id]) }) };
    });
    const onEdClubQuery = (e) => this.setState({ edClubFilter: { id: edRaw.id, q: e.target.value } });
    // Image de une : photos envoyées en ligne (médiathèque) d'abord, puis la photothèque Casa Besports
    const enLigne = (u) => !!u && !/^(blob:|data:)/.test(u);
    const mediaPhotos = ((RXD && RXD.media) || []).filter((m) => m.kind === 'photo' && enLigne(m.src) && m.source !== 'casa' && !libImgs.some((l) => l.src === m.src)).slice(0, 30);
    const edImgs = mediaPhotos.concat(libImgs).map((m) => ({ src: m.src, ring: edRaw.img === m.src ? accent : 'transparent', pick: () => upd({ img: m.src }) }));
    // Barre d'outils : insère à l'endroit du curseur (ou transforme le texte sélectionné), plus à la fin du texte
    const insBody = (snip) => { const E2 = RXV && RXV.ed; if (E2 && E2.inserer) E2.inserer(snip); else upd({ body: edRaw.body + (typeof snip === 'function' ? snip('') : snip) }); };
    const blocR = (f) => (typeof CasaRedac !== 'undefined' && CasaRedac.bloc ? CasaRedac.bloc(f) : (t) => '\n\n' + f(t || '') + '\n\n');
    const toolbar = [['Intertitre', blocR((t) => '## ' + (t.replace(/^#+\s*/, '') || 'Intertitre')), 'Insérer un intertitre'], ['Citation', blocR((t) => '> « ' + (t.replace(/^>\s*/, '').replace(/^«\s*|\s*»$/g, '') || 'Citation') + ' »'), 'Insérer une citation'], ['Liste', (t) => '\n' + (t ? t.split('\n').map((l) => '- ' + l).join('\n') : '- Élément') + '\n', 'Insérer une liste'], ['Paragraphe', '\n\nNouveau paragraphe.', 'Insérer un paragraphe']].map(([label, snip, aria]) => ({ label, aria, run: () => insBody(snip) }));
    const edModes = [['write', 'Rédaction'], ['preview', 'Aperçu']].map(([id, label]) => ({ label, bg: s.edMode === id ? 'var(--inv-bg)' : 'var(--surface)', fg: s.edMode === id ? 'var(--on-inv)' : 'var(--ink)', pick: () => this.setState({ edMode: id }) }));
    // assistant de rédaction
    const STOP = new Set('les des une pour dans avec sur par aux que qui est son ses leur leurs plus mais nous vous elle elles ils cette ces entre comme tout tous sans sont ont fait faire avant apres depuis encore deja aussi bien tres'.split(' '));
    const kw = (() => { const f = {}; norm(this.textOf(edRaw.title + ' ' + edRaw.dek + ' ' + edRaw.body)).split(/[^a-z0-9]+/).filter((w) => w.length > 4 && !STOP.has(w)).forEach((w) => { f[w] = (f[w] || 0) + 1; }); return Object.keys(f).sort((a, b) => f[b] - f[a]).slice(0, 6); })();
    const cap = (w) => w ? w[0].toUpperCase() + w.slice(1) : w;
    const sents = this.sentences(this.textOf(edRaw.body.split('\n').filter((l) => !/^##\s/.test(l.trim())).join('\n')));
    let aiOut = [], aiOutTitle = '';
    if (s.aiOutKind === 'titles') {
      aiOutTitle = 'Propositions de titres';
      const core = edRaw.title.split(/[:—–-]/)[0].trim() || cap(kw[0] || 'Le sport local');
      const opts = [core + ' : ' + (edRaw.tag ? edRaw.tag.toLowerCase() : 'le récit'), cap(kw[0] || 'Cotentin') + ', ' + (kw[1] || 'la saison') + ' et ' + (kw[2] || 'les ambitions'), edRaw.sport + ' · ' + core];
      aiOut = opts.map((t) => ({ t, canApply: !edLocked, apply: () => upd({ title: t.slice(0, 80) }) }));
    } else if (s.aiOutKind === 'dek') {
      aiOutTitle = 'Proposition de chapeau';
      const d = sents.slice(0, 2).join(' ').slice(0, 220);
      aiOut = [{ t: d || 'Ajoutez du texte pour générer un chapeau.', canApply: !!d && !edLocked, apply: () => upd({ dek: d }) }];
    } else if (s.aiOutKind === 'proof') {
      aiOutTitle = 'Relecture automatique';
      const issues = [];
      sents.filter((x) => x.split(/\s+/).length > 35).forEach((x) => issues.push('Phrase longue : « ' + x.slice(0, 60) + '… »'));
      const dbl = this.textOf(edRaw.body).match(/\b(\w+)\s+\1\b/i); if (dbl) issues.push('Mot répété : « ' + dbl[0] + ' »');
      if (/  /.test(edRaw.body)) issues.push('Double espace détecté');
      if ((edRaw.body.match(/!/g) || []).length > 2) issues.push('Beaucoup de points d’exclamation');
      if (!edRaw.alt.trim()) issues.push('Image sans texte alternatif');
      aiOut = (issues.length ? issues : ['Aucun problème détecté.']).map((t) => ({ t, canApply: false, apply: () => {} }));
    } else if (s.aiOutKind === 'seo') {
      aiOutTitle = 'Référencement';
      const slug = norm(edRaw.title).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70);
      aiOut = [{ t: 'URL : /actualites/' + slug, canApply: false, apply: () => {} }, { t: 'Meta : ' + (edRaw.dek || sents[0] || '').slice(0, 155), canApply: false, apply: () => {} }, { t: 'Mots-clés : ' + kw.join(', '), canApply: false, apply: () => {} }];
    }
    const aiTools = [['titles', 'Titres'], ['dek', 'Chapeau'], ['proof', 'Relecture'], ['seo', 'Référencement']].map(([id, label]) => ({ label, run: () => this.setState({ aiOutKind: id }) }));
    const staffRole = isAdmin ? 'admin' : (s.staffRole || 'redacteur');
    const W0 = (s.wxLive || {})[s.wxCity || 'Cherbourg'] || this.wxDemo(s.wxCity || 'Cherbourg');
    const wxText = !W0.live ? '' : (W0.days || []).slice(1, 4).map((d) => new Date(d.date + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long' }) + ' ' + d.max + '° / ' + d.min + '°, pluie ' + d.pp + ' %').join(' · ') + ' (' + (s.wxCity || 'Cherbourg') + ')';
    const RXV = typeof CasaRedac !== 'undefined' ? CasaRedac.vals(this, { isAdmin, staffRole, canExports, clubRole: s.role === 'club', posts, listPosts, ARTS, G: this.gazette(), libImgs, videos: D.videos, edRaw, upd, edLocked, checksOf: (p) => this.checksOf(p), blocksOf: (b) => this.blocksOf(b), clubById,
      openEditById: (id) => { const p = this.posts().find((x) => x.id === id); if (p) openEdit(p, 'write'); }, go: (v, x) => this.go(v, x), table: X.tables.r2, matches: allM, wxText }) : { ed: {}, list: { rows: [] }, badges: {}, aide: {}, dlg: {}, wf: {} };
    RXV.crumb = (studioTabs.find((t) => t[0] === s.studioTab) || ['', s.studioTab === 'edit' || s.studioTab === 'cedit' ? 'Éditeur' : 'Tableau de bord'])[1];
    // Manuels et exemples : un manuel par outil de la rédaction (js/manuels.js)
    const manCopier = (kind, A, CH) => {
      const at = new Date().toISOString();
      if (kind === 'club') {
        const club = clubById(s.clubRoleId) || D.clubs[0]; const m = CasaReseau.modele('cr'); const comp = m.compose(CH, club.name); const id = 'c' + Date.now();
        const p = { id, author: me.name, status: 'draft', updated: 'à l’instant', updatedAt: at, type: m.type, sport: club.sport === 'Multisport' ? 'Autre' : club.sport, tag: m.tag, clubs: [club.id], img: '', alt: '', credit: '', premium: false, schedule: '',
          title: comp.title.slice(0, 80), dek: comp.dek, body: comp.body, log: [{ who: me.name, when: 'à l’instant', at, what: 'Brouillon créé à partir de l’exemple du manuel (compte rendu de match).' }], source: 'club', clubId: club.id, clubName: club.name, clubForm: { modele: m.id, champs: Object.assign({}, CH), photoOk: false } };
        this.setState({ posts: [p].concat(posts), studioTab: 'cedit', clubEditId: id, manId: null });
        this.say('Brouillon créé : remplacez l’exemple par votre match.');
        return;
      }
      const id = 'n' + Date.now();
      const p = { id, author: me.name, authorId: window.CasaAuth && window.CasaAuth.user ? window.CasaAuth.user.id : undefined, status: 'draft', updated: 'à l’instant', updatedAt: at, type: A.type, sport: A.sport, tag: A.tag, clubs: [], img: IMG_DEFAUT, alt: A.alt, premium: false, schedule: '',
        title: A.titre, dek: A.chapeau, body: A.corps, log: [{ who: me.name, when: 'à l’instant', at, what: 'Brouillon créé à partir de l’exemple du manuel.' }] };
      if (typeof CasaRedac !== 'undefined') p.versions = CasaRedac.addVersion(p, me.name, 'Brouillon créé (exemple du manuel)');
      this.setState({ posts: [p].concat(posts), studioTab: 'edit', editId: id, edMode: 'write', aiOutKind: null, manId: null });
      this.say('Brouillon créé : remplacez l’exemple par votre article.');
    };
    const MAN = typeof CasaManuels !== 'undefined' ? CasaManuels.vals(this, { isAdmin, staffRole: s.staffRole || 'redacteur', clubRole: isClubRole, outils, tab: s.studioTab, go: (t) => this.setState({ studioTab: t }), lineup: () => this.openLineup({ sport: s.dSport || null }), causeries: () => this.openCauseries({ demo: true }), copier: manCopier,
      aideOpen: (id) => this.setState({ rxu: Object.assign({}, s.rxu || {}, { aideOpen: true, aideId: id }) }) }) : { items: [], ici: { show: false } };
    const studioNav = studioNav0.map((n, i) => { const id = studioTabs[i][0]; const b = id === 'fil' ? RXV.badges.fil : id === 'prod' ? RXV.badges.prod : 0; return b ? Object.assign({}, n, { hasBadge: true, badge: String(b) }) : n; });
    const team = X.team.map((m) => ({ name: m.id === 'admin' ? (s.role === 'admin' && s.name.trim() ? s.name : m.name) : m.name, mail: m.mail, role: m.role === 'admin' ? 'Administrateur principal' : 'Rédacteur', c1: '✓', c2: '✓', c3: m.role === 'admin' ? '✓' : '—', c4: m.role === 'admin' ? '✓' : '—' }));

    const goals = ['Visibilité', 'Sponsoring maillot', 'Contenus de marque', 'Événement'].map((g) => Object.assign(pill(s.goal === g), { label: g, pick: () => this.setState({ goal: g }) }));

    // ---------- compte ----------
    const followList = s.follows.map((id) => clubById(id)).filter(Boolean).map((c) => ({ name: c.name, open: () => this.go('club', { clubId: c.id }), remove: () => this.toggleIn('follows', c.id, '', 'Vous ne suivez plus ' + c.name) }))
      .concat(s.followPlayers.map((id) => D.players.find((p) => p.id === id)).filter(Boolean).map((p) => ({ name: p.name, open: () => this.go('player', { playerId: p.id }), remove: () => this.toggleIn('followPlayers', p.id, '', 'Vous ne suivez plus ' + p.name) })));
    const alerts = [['matchs', 'Scores en direct de mes clubs'], ['videos', 'Nouvelles vidéos']].map(([id, label]) => ({ label, on: !!s.alerts[id], toggle: () => this.setState({ alerts: Object.assign({}, s.alerts, { [id]: !s.alerts[id] }) }) }));
    // Nouveaux articles : chacun choisit ce qu'il reçoit sur cet appareil (js/notifications.js, supabase/redaction-ia.sql)
    const artCur = window.CasaNotif && window.CasaNotif.articles ? window.CasaNotif.articles() : 'tous';
    const artChoix = [['tous', 'Tous'], ['suivis', 'Mes clubs'], ['aucun', 'Aucun']].map(([id, label]) => ({ label, on: artCur === id, toggle: () => {
      if (!window.CasaNotif || !window.CasaNotif.choisirArticles) return;
      window.CasaNotif.choisirArticles(id).then(() => { this.setState({ artNotif: id }); this.say(id === 'aucun' ? 'Vous ne recevrez plus les nouveaux articles' : id === 'suivis' ? 'Vous recevrez les articles de vos clubs suivis' : 'Vous recevrez tous les nouveaux articles'); }, (e) => this.say((e && e.message) || 'Réglage impossible pour le moment'));
    } }));
    const savedArticles = allA.filter((a) => s.saved.indexOf(a.id) >= 0);
    const gazLabel = { num: 'Gazette numérique', pap: 'Gazette papier', duo: 'Gazette papier + numérique' }[s.subs.gazette];
    const subStatus = [s.subs.casab ? 'BE+' : null, gazLabel || null].filter(Boolean).join(' · ') || 'Compte gratuit';

    // ---------- recherche ----------
    // Tout ce qui a un lien avec les lettres tapées : personnes (membres BE+, correspondants, joueurs), rubriques, contenus.
    // Chaque mot tapé doit se retrouver, dans n'importe quel ordre (« martin elo » trouve « Élodie Martin »), sans tenir compte des accents.
    const sq = norm(s.sq.trim());
    let sResults = [];
    // Clubs où je peux ajouter quelqu'un au Vestiaire (correspondant, encadrant, administrateur)
    const VSD = (typeof CasaVestiaire !== 'undefined' && CasaVestiaire._data) || {};
    const staffClubs = [];
    if (s.role === 'club' && s.clubRoleId) staffClubs.push(s.clubRoleId);
    (VSD.mine || []).forEach((m) => { if (m.statut === 'valide' && m.staff && staffClubs.indexOf(m.club) < 0) staffClubs.push(m.club); });
    Object.keys(VSD.clubs || {}).forEach((k) => { if (VSD.clubs[k] && VSD.clubs[k].staff && staffClubs.indexOf(k) < 0) staffClubs.push(k); });
    const AN = typeof CasaAnnuaire !== 'undefined' ? CasaAnnuaire.vals(this, { staffClubs }) : { on: false, invit: [], hasInvit: false, reg: {}, fiche: { open: false } };
    // Toutes les rubriques du site et de l'appli, avec les mots qu'on tape pour les chercher
    const rubSearch = [
      ['Le Terrain', 'live', 'scores direct résultats classements calendrier matchs championnat'], ['Calendrier de toute la saison', 'live', 'calendrier saison matchs dates'],
      ['Actualités', 'news', 'articles infos news'], ['Vidéos', 'videos', 'video replay résumé'], ['Analyse vidéo Pro', 'videos:analyse', 'analyse vidéo match entraînement ralenti coach'], ['Clubs et disciplines', 'disciplines', 'clubs sports disciplines'],
      ['Clubs', 'clubs', 'club équipe'], ['Joueurs', 'players', 'joueurs joueuses effectif'], ['Le Vestiaire', 'vestiaire', 'vestiaire planning entraînement convocation présence covoiturage club'],
      ['Causeries d’avant-match', 'vestiaire', 'causerie coach compo tactique vestiaire'], ['Club House', 'clubhouse', 'club house fil entraide communauté'],
      ['Discussions', 'clubhouse:discussions', 'discussions chat messages groupe privé huis clos amis'], ['Ma carte membre', 'carte', 'carte membre numéro qr points niveau album avantages'],
      ['Le récap du lundi', 'recap', 'récap recap lundi newsletter lettre scores résultats week-end'], ['Le podcast', 'podcast', 'podcast émission audio casa studio'], ['Jeux', 'jeux', 'jeux quiz grille du jour cartes'], ['La Bibliothèque', 'bibliotheque', 'bibliothèque livres livre numérique ebook epub pdf lecture lire'], ['Vos avis sur BE+', 'avis', 'avis note notes étoiles commentaire commentaires témoignage témoignages'], ['Ma compo AR', 'ar:lineup', 'compo réalité augmentée ar caméra terrain'], ['Banc Tactique', 'ar:banc', 'banc tactique tableau blanc schéma coach séance vidéo'],
      ['Casa Line Up', 'lineup', 'line up compo composition équipe terrain tactique'], ['Les Échappées', 'culture', 'échappées culture parcours patrimoine nature randonnée trail course marche vélo carnet de bord lieux musées billetterie'],
      ['Les Escales du Cotentin', 'culture:parcours', 'escales parcours randonnée gps balade patrimoine'], ['Handisport et sport adapté', 'handisport', 'handisport handicap adapté'],
      ['Autour de moi', 'map', 'carte autour de moi territoire proche'], ['Météo', 'meteo', 'météo temps prévisions'], ['Boutique', 'shop', 'boutique maillots achats cherwood atelier'],
      ['Abonnements et offres', 'offers', 'abonnement offres be+ prix tarif'], ['La Gazette du Cotentin', 'offers:gazette', 'gazette magazine journal papier'],
      ['Partenaires', 'partners', 'partenaires sponsors'], ['Casa PRO', 'work', 'pro clubs marques collectivités analyse vidéo'], ['À propos', 'about', 'à propos histoire équipe'],
      ['Contact', 'contact', 'contact écrire message'], ['Mon espace', 'account', 'mon espace compte profil réglages invitations confidentialité'],
      ['Me retrouver et m’ajouter', 'account', 'confidentialité invitations ajout direct demande retrouver nom'], ['Mon quotidien', 'private', 'quotidien agenda listes budget journée'],
      ['Mon CV', 'cv', 'cv curriculum certification'], ['Ma trajectoire', 'trajectoire', 'trajectoire stats statistiques progression athlète'], ['BE+ Cloud', 'cloud', 'cloud stockage videos vidéos fichiers matchs sauvegarde'],
      ['Mon badge BE+', 'badge:mon', 'badge correspondant'], ['Trombinoscope des correspondants', 'badge:trombi', 'trombinoscope correspondants badges'],
      ['Vérifier une carte membre', 'verifier', 'vérifier carte certificat'], ['L’application', 'app', 'application installer téléphone'], ['Informations légales', 'legal', 'mentions légales cgv confidentialité']
    ].concat(s.role === 'admin' ? [['Administration', 'admin', 'admin administration abonnés gestion']] : []).concat(s.role ? [['Rédaction', 'studio', 'rédaction articles écrire']] : []);
    const goRub = (v) => () => {
      this.setState({ searchOpen: false });
      if (v === 'clubhouse:discussions') this.go('clubhouse', { chTab: 'discussions' }); else if (v === 'clubhouse:carte') this.go('carte');
      else if (v === 'videos:analyse') this.go('video', { videoId: 'analyse' });
      else if (v === 'ar:lineup') this.openAR('lineup'); else if (v === 'ar:banc') this.openAR('banc'); else if (v === 'lineup') this.openLineup({}); else if (v === 'trajectoire') this.openTrajectoire({}); else if (v === 'cloud') this.openCloud({});
      else if (v === 'culture:parcours') this.go('culture', { cuTab: 'parcours' }); else if (v === 'offers:gazette') this.go('offers', { offerTab: 'La Gazette' });
      else if (v === 'badge:mon') { if (window.CasaBadge) window.CasaBadge.ouvrir(); } else if (v === 'badge:trombi') { if (window.CasaBadge) window.CasaBadge.trombinoscope(); }
      else this.go(v);
    };
    if (sq) {
      const mots = sq.split(/\s+/).filter(Boolean);
      const m = (t) => { const n = norm(String(t || '').replace(/[’'-]/g, ' ')); return mots.every((w) => n.includes(w)); };
      const mesConv = ((typeof CasaDiscussions !== 'undefined' && CasaDiscussions._D && CasaDiscussions._D.groupes) || []);
      sResults = []
        .concat(typeof CasaAnnuaire !== 'undefined' ? CasaAnnuaire.global(this, s.sq) : [])
        .concat(rubSearch.filter(([label, , mk]) => m(label + ' ' + mk)).map(([label, v]) => ({ label, sub: 'Rubrique', kind: 'Rubrique', go: goRub(v) })))
        .concat(mesConv.filter((g) => m((g.type === 'prive' ? g.autre_pseudo : g.nom) || '')).slice(0, 6).map((g) => ({ label: g.type === 'prive' ? (g.autre_pseudo || 'Conversation privée') : g.nom, sub: g.type === 'prive' ? 'Conversation privée' : 'Groupe de discussion · ' + g.membres + ' membre' + (g.membres > 1 ? 's' : ''), kind: 'Discussion', go: () => { this.setState({ searchOpen: false }); this.go('clubhouse', { chTab: 'discussions' }); CasaDiscussions.ouvrirLien(this, g.id); } })))
        .concat(ARTS.filter((a) => m(a.title + ' ' + a.dek + ' ' + a.tag)).map((a) => ({ label: a.title, sub: a.tag + ' · ' + a.date, kind: 'Article', go: () => this.go('article', { articleId: a.id }) })))
        .concat(X.products.filter((p) => m(p.name + ' ' + p.short + ' ' + lineName[p.line])).map((p) => ({ label: p.name, sub: lineName[p.line] + ' · ' + eur0(p.price), kind: 'Boutique', go: () => this.go('product', { productId: p.id, color: 0, size: null, qty: 1 }) })))
        .concat(allM.filter((x) => m(x.home + ' ' + x.away)).map((x) => ({ label: cbNomEquipe(x.home, x.sport) + ' – ' + cbNomEquipe(x.away, x.sport), sub: x.compLabel + ' · ' + x.dateLabel + ' · ' + x.scoreMid, kind: 'Match', go: () => this.go('live', { dSport: x.sport, dComp: x.compId, dTab: x.status === 'up' ? 'agenda' : 'results', matchId: x.id }) })))
        .concat(D.videos.filter((v) => m(v.title + ' ' + v.dek)).map((v) => ({ label: v.title, sub: v.date, kind: 'Vidéo', go: () => this.go('video', { videoId: v.id }) })))
        .concat(D.clubs.filter((c) => m(c.name + ' ' + c.city + ' ' + c.sport)).map((c) => ({ label: c.name, sub: c.sport + ' · ' + c.city, kind: 'Club', go: () => this.go('club', { clubId: c.id, clubTab: 'articles' }) })))
        .concat(D.players.filter((p) => m(p.name + ' ' + p.role + ' ' + p.clubLabel)).map((p) => ({ label: p.name, sub: p.role + ' · ' + p.clubLabel, kind: 'Joueur', go: () => this.go('player', { playerId: p.id }) })))
        .concat(D.sports.filter((x) => m(x)).map((x) => ({ label: x, sub: 'Discipline', kind: 'Discipline', go: () => this.go('discipline', { discId: x }) })))
        .concat((((window.CASA_HANDISPORT || {}).disciplines) || []).filter((d) => d && d.nom && m(d.nom + ' ' + (d.famille || '') + ' handisport ' + (d.mots || []).join(' '))).map((d) => ({ label: d.nom, sub: (d.famille || 'Handisport') + ' · pratiques et clubs', kind: 'Handisport', go: () => this.go('handisport') })))
        .concat(m('gazette') ? [{ label: 'La Gazette du Cotentin', sub: 'Abonnement numérique, papier ou les deux', kind: 'Mag', go: () => this.go('offers', { offerTab: 'La Gazette' }) }] : [])
        .concat(X.places.filter((p) => m(p.name + ' ' + p.desc + ' ' + p.moment)).map((p) => ({ label: p.name, sub: 'Lieu de légende · ' + p.year, kind: 'Histoire', go: () => this.setState({ searchOpen: false, placeOpen: true, placeIdx: X.places.indexOf(p) }) })))
        .concat(X.partners.filter((p) => m(p.name + ' ' + p.sector + ' ' + p.city)).map((p) => ({ label: p.name, sub: p.sector + (p.real ? ' · partenaire' : ' · partenaire fictif'), kind: 'Partenaire', go: () => this.setState({ searchOpen: false, partnerId: p.id }) })))
        .concat(this.culture().flat.filter((w) => m(w.title + ' ' + w.author + ' ' + w.technique)).map((w, i) => ({ label: w.title, sub: 'Exposition · salle ' + w.room, kind: 'Œuvre', go: () => this.setState({ searchOpen: false, workIdx: this.culture().flat.indexOf(w) }) })))
        .concat(this.culture().venues.filter((v) => m(v.name + ' ' + v.city + ' ' + v.desc)).map((v) => ({ label: v.name, sub: v.kind + ' · ' + v.city, kind: 'Les Échappées', go: () => this.go('culture', { cuTab: 'lieux' }) })))
        .concat(this.culture().routes.filter((r) => m(r.name + ' ' + r.area + ' ' + r.sport)).map((r) => ({ label: r.name, sub: r.sport + ' · ' + r.area, kind: 'Parcours', go: () => this.go('culture', { cuTab: 'parcours', pcOpen: r.id }) })))
        .concat(this.chData().posts.filter((p) => m(p.text + ' ' + p.author)).map((p) => ({ label: p.text.slice(0, 60), sub: 'Club House · ' + p.author, kind: 'Club House', go: () => this.go('clubhouse', { chTab: 'fil' }) })))
        .concat(this.chData().ads.filter((a) => m(a.title + ' ' + a.text + ' ' + a.where)).map((a) => ({ label: a.title, sub: 'Annonce · ' + a.where, kind: 'Annonce', go: () => this.go('clubhouse', { chTab: 'annonces' }) })))
        .concat(this.chData().events.filter((e) => m(e.title + ' ' + e.place)).map((e) => ({ label: e.title, sub: 'Événement · ' + e.place, kind: 'Événement', go: () => this.go('clubhouse', { chTab: 'fil' }) })))
        .slice(0, 40);
    }
    const quick = [['Scores en direct', 'Le Terrain', () => this.go('live', { dTab: 'live' })], ['Classement Régional 2', 'Le Terrain', () => this.go('live', { dSport: 'Football', dComp: 'r2', dTab: 'table' })], ['La Gazette du Cotentin', 'Abonnement', () => this.go('offers', { offerTab: 'La Gazette' })], ['Carte des clubs', 'Territoire', () => this.go('map')]]
      // Raccourcis vers le dernier article et le premier produit réellement en ligne (plus de lien vers un contenu disparu)
      .concat((() => { const a0 = (this.allArticles() || [])[0]; return a0 ? [[a0.title, 'Article', () => this.go('article', { articleId: a0.id })]] : []; })())
      .concat((() => { const p0 = (X.products || [])[0]; return p0 ? [[p0.name, 'Boutique', () => this.go('product', { productId: p0.id, color: 0, size: null, qty: 1 })]] : []; })())
      .map(([label, kind, go]) => ({ label, kind, go }));

    // ---------- fil d'Ariane ----------
    const labelOf = { handisport: 'Handisport', podcast: 'Le podcast', trophees: 'Les Trophées BE+', jeux: 'Jeux', vestiaire: 'Le Vestiaire', news: 'Actualités', videos: 'Vidéos', disciplines: 'Disciplines', clubs: 'Clubs', players: 'Joueurs', map: 'Territoire', offers: 'Abonnements', partners: 'Partenaires', about: 'À propos', work: 'Casa PRO', contact: 'Contact', account: 'Mon espace', live: 'Le Terrain', shop: 'Boutique', studio: 'Rédaction', legal: 'Informations juridiques', meteo: 'Météo', private: 'Mon quotidien', culture: 'Les Échappées', clubhouse: 'Club House', olisto: 'Partenaires', app: 'L’application', verifier: 'Vérification' };
    const crumbsRaw = [['Accueil', () => this.go('home')]];
    if (labelOf[activeSec] && activeSec !== 'home') crumbsRaw.push([labelOf[activeSec], () => this.go(activeSec)]);
    const leaf = { article: curA.tag, video: curV.title, discipline: dName, club: curC.name, player: curP.name, checkout: sp.name, product: curPr.name, order: 'Commande', live: s.dSport, cv: 'Mon CV' }[s.view];
    if (leaf) crumbsRaw.push([leaf, null]);
    const crumbs = crumbsRaw.map(([label, go], i) => ({ label, go: go || (() => {}), sep: i < crumbsRaw.length - 1 ? '›' : '' }));

    // ---------- Travailler avec Casa Besports : un seul formulaire (Contact), pré-rempli selon le bouton choisi ----------
    const toContact = (subject, profile) => () => this.go('contact', { contactSent: false, subject, profile, formError: '' });
    // ---------- Casa PRO (accès dédié : clubs, marques, collectivités, sportifs, médias) ----------
    // Les chiffres sont calculés en direct à partir des données publiées sur le site : rien n'est estimé.
    const nf = (n) => Number(n || 0).toLocaleString('fr-FR');
    const proComps = Object.keys(X.comps).reduce((t, k) => t + (X.comps[k] || []).length, 0);
    const proSports = Object.keys(X.comps).filter((k) => (X.comps[k] || []).length).length;
    const proStats = [
      { n: nf(D.clubs.length), l: 'clubs référencés' },
      { n: nf(proComps), l: 'compétitions suivies' },
      { n: nf(X.matches.length), l: 'matchs (14 jours avant et après)' },
      { n: nf(proSports), l: 'disciplines avec résultats' }
    ].filter((x) => x.n !== '0');
    const proOffre = (id, num, titre, promesse, items, cta, sujet, profil) => ({ id, num, titre, promesse, items: items.map((t) => ({ t })), cta, go: toContact(sujet, profil), sel: s.proTab === id, pick: () => this.setState({ proTab: id }) });
    const proOffres = [
      proOffre('clubs', '01', 'Clubs', 'Votre club, visible partout où le Cotentin suit son sport.', ['Fiche club avec logo, niveau, année de création, stade', 'Résultats et classements mis à jour automatiquement (handball, volley)', 'Reportages, interviews, résumés de rencontres', 'Vidéos de présentation et couverture de vos événements'], 'Référencer mon club', 'Casa PRO · club', 'Club'),
      proOffre('marques', '02', 'Marques & entreprises', 'Associez votre marque aux histoires que les gens d’ici lisent jusqu’au bout.', ['Encarts sponsors nets au cœur des articles (décor gazette)', 'Page partenaire et liens suivis vers votre site', 'Vidéos promotionnelles et contenus de marque', 'Collections et collaborations, comme Cherwood × Casa'], 'Devenir partenaire', 'Casa PRO · partenariat', 'Entreprise'),
      proOffre('collectivites', '03', 'Collectivités & organisateurs', 'Votre événement raconté avant, pendant et après.', ['Couverture d’événements et captation vidéo', 'Agenda et résultats sur Le Terrain', 'Interviews et contenus pour vos propres canaux', 'Mise en avant du territoire (carte, lieux, culture)'], 'Couvrir mon événement', 'Casa PRO · événement', 'Autre'),
      proOffre('sportifs', '04', 'Sportifs & éducateurs', 'Votre parcours, mis en forme et certifiable.', ['CV Casa dans la charte du média, certifiable par l’équipe', 'Portrait, interview, présentation de parcours', 'Profil joueur relié à votre club', 'Mise en lumière de vos projets'], 'Proposer mon histoire', 'Casa PRO · sportif', 'Joueur'),
      proOffre('medias', '05', 'Médias & fédérations', 'Des données locales propres, sourcées, à jour.', ['Classements et résultats repris des sources officielles, avec la source citée', 'Couverture Manche d’abord, puis toute la Normandie', 'Échange de contenus et partenariats éditoriaux', 'Contact direct avec la rédaction'], 'Parler à la rédaction', 'Casa PRO · média', 'Média')
    ];
    const proCur = proOffres.find((o) => o.sel) || proOffres[0];
    proOffres.forEach((o) => { o.on = o === proCur; o.cls = o === proCur ? 'pro-tab on' : 'pro-tab'; });
    const cherwood = {
      img: 'assets/casa-x-cherwood-napoleon.png',
      alt: 'Illustration Casa × Cherwood : la statue équestre de Napoléon face à la mer, à Cherbourg, près de la Plage Verte',
      go: () => this.go('shop', { shopLine: 'Cherwood × Casa' })
    };
    const workVals = {
      cols: [
        { titre: 'Pour les clubs', items: ['Reportages', 'Vidéos de présentation', 'Interviews', 'Résumés de rencontres', 'Formules de couverture médiatique', 'Prestations audiovisuelles'], cta: 'Demander un devis', go: toContact('Demande de devis · club', 'Club') },
        { titre: 'Pour les entreprises', items: ['Sponsoring', 'Publicité', 'Partenariats', 'Vidéos promotionnelles', 'Communication audiovisuelle', 'Visibilité auprès des communautés sportives locales'], cta: 'Devenir partenaire', go: toContact('Devenir partenaire', 'Entreprise') },
        { titre: 'Pour les organisateurs', items: ['Couverture d’événements', 'Interviews', 'Captation vidéo', 'Production de contenus'], cta: 'Demander un devis', go: toContact('Demande de devis · événement', 'Autre') },
        { titre: 'Pour les sportifs', items: ['Portraits', 'Présentations de parcours', 'Interviews', 'Mise en lumière des projets'], cta: 'Proposer une histoire', go: toContact('Proposer une histoire', 'Joueur') }
      ].map((c) => Object.assign(c, { items: c.items.map((t) => ({ t })) })),
      devis: toContact('Demande de devis', ''), partenaire: toContact('Devenir partenaire', 'Entreprise'), histoire: toContact('Proposer une histoire', ''), redaction: toContact('Message à la rédaction', ''),
      stats: proStats, hasStats: proStats.length > 0, offres: proOffres, cur: proCur, rdv: toContact('Casa PRO · rendez-vous', ''),
      // Tarifs de l'onglet choisi (contenus/tarifs.js) et Club PRO (contenus/offres-pro.js, payable en ligne)
      tarifs: (() => {
        const tf = (k, sujet, profil) => { const b = TF[k]; return b && Array.isArray(b.lignes) && b.lignes.length ? { titre: b.titre || '', intro: b.intro || '', hasIntro: !!b.intro, lignes: b.lignes.map(tfLigne), astuce: b.astuce || '', hasAstuce: !!b.astuce, go: toContact(sujet, profil) } : null; };
        const niv = tfPart.niveaux && tfPart.niveaux.length ? { titre: tfPart.titre || 'Devenir partenaire', intro: tfPart.intro || '', hasIntro: !!tfPart.intro, lignes: tfPart.niveaux.map((n) => ({ t: n.nom || n.id, d: (n.perks || []).slice(0, 3).join(' · '), hasD: true, prix: (n.mois || '') + (n.unite ? ' ' + n.unite : '') + ' / mois' })).concat((tfPart.carte || []).map(tfLigne)), astuce: tfPart.fondateur || '', hasAstuce: !!tfPart.fondateur, go: toContact('Casa PRO · partenariat', 'Entreprise') } : null;
        const parTab = { clubs: [tf('clubs', 'Casa PRO · couverture du club', 'Club')], marques: [niv], collectivites: [tf('collectivites', 'Casa PRO · événement', 'Autre'), tf('marees', 'Les Trophées BE+ · parrainage', 'Entreprise')], sportifs: [tf('sportifs', 'Casa PRO · sportif', 'Joueur')], medias: [] };
        return (parTab[proCur.id] || []).filter(Boolean);
      })(),
      clubPro: (() => {
        if (proCur.id !== 'clubs') return [];
        const e2 = (n) => (Math.round(Number(n || 0) * 100) / 100).toFixed(2).replace('.', ',').replace(',00', '') + ' €';
        return ['club-pro', 'club-pro-video'].map((id) => X.subPlans[id]).filter((P) => P && !P.masque && P.mois > 0).map((P) => ({
          name: P.name, mois: e2(P.mois), an: e2(P.an), star: P.id === 'club-pro', cls: P.id === 'club-pro' ? 'tf-niv is-star' : 'tf-niv', tag: P.id === 'club-pro' ? 'Le plus utile' : 'Le pack',
          perks: (P.perks || []).map((t) => ({ t })), actif: !!s.clubPro, inactif: !s.clubPro,
          mensuel: () => this.go('checkout', { subPlan: P.id, step: 1, isGift: false, period: 'mois' }),
          annuel: () => this.go('checkout', { subPlan: P.id, step: 1, isGift: false, period: 'an' }),
          vestiaire: () => this.go('vestiaire') }));
      })(),
      voir: () => { try { const el = document.getElementById('pro-offres'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} },
      public: () => this.go('home'),
      ar: (() => {
        const P = X.subPlans['ar-pro'] || { mois: 0, an: 0, perks: [], name: 'Analyse vidéo Pro' };
        const e2 = (n) => (Math.round(Number(n || 0) * 100) / 100).toFixed(2).replace('.', ',').replace(',00', '') + ' €';
        const actif = !!s.arPro;
        return { name: P.name, mois: e2(P.mois), an: e2(P.an), economie: P.mois && P.an ? 'soit ' + e2(P.an / 12) + ' par mois' : '',
          perks: (P.perks || []).map((t) => ({ t })), actif, inactif: !actif,
          essayer: () => this.go('video', { videoId: 'analyse' }), compo: () => this.openAR('lineup'),
          mensuel: () => this.go('checkout', { subPlan: 'ar-pro', step: 1, isGift: false, period: 'mois' }),
          annuel: () => this.go('checkout', { subPlan: 'ar-pro', step: 1, isGift: false, period: 'an' }),
          devis: toContact('Analyse vidéo Pro · plusieurs équipes', 'Club') };
      })()
    };
    // Analyse vidéo Pro : uniquement dans la rubrique Vidéos (bloc #analyse-video) ; Casa PRO, la fiche de match et l'après-paiement y mènent
    const vidPro = (() => { const A = workVals.ar; const pro = !!(s.arPro || s.role === 'admin');
      return { pro, essai: !pro, statut: pro ? 'Pro actif · vidéo entière' : 'Essai gratuit · 5 premières minutes', prix: A.mois && A.mois !== '0 €' ? A.mois + ' par mois' : '',
        ouvrir: () => this.openAnalyse(),
        teaser: () => this.openTeaserAnalyse(),
        offre: () => { this.go('work'); setTimeout(() => { try { const el = document.getElementById('pro-ar'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }, 300); } }; })();
    workVals.hasTarifs = workVals.tarifs.length > 0; workVals.hasClubPro = workVals.clubPro.length > 0; workVals.clubProActif = !!s.clubPro;
    // Réseaux sociaux du pied de page (contenus/reseaux.js, modifiables dans l'admin) : un réseau sans adresse est masqué
    const RSX = window.CASA_RESEAUX || {};
    const reseaux = [['instagram', 'Instagram'], ['youtube', 'YouTube'], ['tiktok', 'TikTok'], ['facebook', 'Facebook'], ['x', 'X'], ['linkedin', 'LinkedIn']]
      .filter(([k]) => /^https:\/\/\S+$/.test(String(RSX[k] || '').trim())).map(([k, label]) => ({ label, href: String(RSX[k]).trim() }));
    // Pied de page : seulement les liens qu'on ne retrouve pas dans « Toutes les rubriques » (les avis ont leur bouton, sous « Devenir ambassadeur »)
    const footLinks = [['Casa PRO', 'work'], ['Contact', 'contact'], ['FAQ BE+', 'diapos:faq'], ['Découvrir BE+ en diapos', 'diapos:presentation'], ['Bienvenue en 5 écrans', 'bienvenue'], ['Vérifier une carte membre', 'verifier'], ['Trombinoscope des correspondants', 'badge:trombi']].map(([label, v]) => ({ label, go: v === 'bienvenue' ? () => { if (window.CasaBienvenue) window.CasaBienvenue.ouvrir(0); } : v === 'badge:trombi' ? () => { if (window.CasaBadge) window.CasaBadge.trombinoscope(); } : /^diapos:/.test(v) ? () => this.openDiapos(v.slice(7)) : () => this.go(v) }));

    const progress = { handisport: 30, home: 8, news: 20, article: 45, video: 45, videos: 20, disciplines: 20, discipline: 40, clubs: 20, club: 45, players: 20, player: 60, map: 30, offers: 30, checkout: 30 + s.step * 17, partners: 40, about: 40, contact: 50, account: 50, live: 35, shop: 25, product: 55, order: 85, studio: 50, legal: 40, meteo: 30, private: 45, culture: 35, clubhouse: 40, olisto: 45, app: 30, cv: 60, verifier: 40 }[s.view] || 10;

    // ---------- thèmes ----------
    const THEME_DEFS = [
      ['auto', 'Automatique', 'Auto', 'Suit votre appareil', 'Clair le jour, bleu nuit le soir, selon les réglages de votre appareil.', { bg: '#e9efee', bar: '#10283a', card: '#ffffff', line: '#d3dedc', text: '#10283a', acc: '#10283a', split: '50%' }],
      ['light', 'Clair', 'Clair', 'Marée, le jour', 'Fond brume, titres bleu de rade et bandeau bleu : les couleurs de la rade de Cherbourg.', { bg: '#e9efee', bar: '#10283a', card: '#ffffff', line: '#d3dedc', text: '#10283a', acc: '#10283a', split: '0%' }],
      ['dark', 'Sombre', 'Sombre', 'Marée, la nuit', 'Fond bleu nuit et boutons couleur soleil : pour lire le soir sans éblouissement.', { bg: '#0c1d2a', bar: '#10283a', card: '#122838', line: '#1f3a4d', text: '#ffffff', acc: '#f2b33d', split: '0%' }],
      ['noir', 'Noir absolu', 'Noir', 'Contraste maximal', 'Noir pur et blanc pur : le contraste le plus fort, idéal sur écran OLED.', { bg: '#000000', bar: '#000000', card: '#0a0a0a', line: '#333333', text: '#ffffff', acc: '#ffffff', split: '0%' }],
      ['paper', 'Papier journal', 'Papier', 'Encre et papier', 'Papier grisé, encre noire et texte à empattements, comme un quotidien imprimé.', { bg: '#f1eee7', bar: '#111111', card: '#f8f6f1', line: '#bdb6a7', text: '#111111', acc: '#111111', split: '0%' }]
    ];
    const curTheme = THEME_DEFS.find((t) => t[0] === s.theme) ? s.theme : 'light';
    const themes = THEME_DEFS.map(([id, name, short, desc, long, sw]) => {
      const on = id === curTheme;
      return Object.assign({}, sw, { id, name, short, desc, long, checked: on ? 'true' : 'false', isOn: on,
        rowBg: on ? 'var(--surface-2)' : 'transparent', ring: on ? 'var(--acc)' : 'var(--line-2)', dotBg: on ? 'var(--acc)' : 'transparent',
        chipBg: on ? 'var(--inv-bg)' : 'var(--surface)', chipFg: on ? 'var(--on-inv)' : 'var(--text)', chipBorder: on ? 'var(--inv-bg)' : 'var(--line-2)',
        pick: () => this.setTheme(id) });
    });
    const themeName = THEME_DEFS.find((t) => t[0] === curTheme)[1];
    const effectiveDark = curTheme === 'dark' || curTheme === 'noir' || (curTheme === 'auto' && s.sysDark);
    // Textes juridiques : contenus/legal.js
    const LEGAL = window.CASA_LEGAL || { mentions: { title: 'Mentions légales', sections: [] } };
    const legalDoc = LEGAL[s.legalDoc] ? s.legalDoc : 'mentions';
    const legal = { title: LEGAL[legalDoc].title, sections: LEGAL[legalDoc].sections.map(([hh, p]) => ({ h: hh, p })) };
    const legalOrder = [['mentions', 'Mentions légales'], ['confidentialite', 'Confidentialité'], ['cgv', 'CGV'], ['cgu', 'CGU']];
    const legalTabs = legalOrder.map(([id, label]) => Object.assign(pill(id === legalDoc), { label, sel: id === legalDoc ? 'true' : 'false', pick: () => this.setState({ legalDoc: id }) }));
    const legalLinks = legalOrder.map(([id, label]) => ({ label, go: () => this.go('legal', { legalDoc: id }) }));
    // ---------- date du jour ----------
    const now0 = new Date();
    const DOWL = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
    const todayLabel = DOWL[now0.getDay()] + ' ' + now0.getDate() + ' ' + MONTHS_L[now0.getMonth()].toLowerCase();
    const hr = now0.getHours();
    const firstName = (s.name || '').trim().split(' ')[0];
    const greeting = (hr < 5 ? 'Bonne nuit' : hr < 18 ? 'Bonjour' : 'Bonsoir') + (firstName ? ', ' + firstName : '');
    const fmtDay = (iso) => { const d = pd(iso); return d ? DOW[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()] : ''; };
    const eur2 = (n) => (Math.round(n * 100) / 100).toFixed(2).replace('.', ',') + ' €';

    // ---------- météo ----------
    const wxBase = ['Cherbourg', 'Beaumont-Hague', 'Valognes', 'Barfleur', 'Barneville-Carteret', 'Carentan', 'Saint-Lô', 'Avranches'];
    const wxExtra = s.wxExtra || [];
    const wxCityNames = wxBase.concat(wxExtra.map((x) => x.name).filter((n) => wxBase.indexOf(n) < 0));
    const wxCity = wxCityNames.indexOf(s.wxCity) >= 0 ? s.wxCity : 'Cherbourg';
    const W = (s.wxLive || {})[wxCity] || this.wxDemo(wxCity);
    const [nowLabel, nowIco] = this.wxIcon(W.cur.code);
    const dayV = (d, i) => { const [label, ico] = this.wxIcon(d.code); const dd = pd(d.date); return { dow: i === 0 ? 'Aujourd’hui' : i === 1 ? 'Demain' : (dd ? DOW[dd.getDay()] + ' ' + dd.getDate() : ''), label, ico, max: d.max + '°', min: d.min + '°', p: d.pp + ' %', w: d.wind + ' km/h', rawMax: d.max, rawMin: d.min }; };
    const days = W.days.map(dayV);
    const tMin = Math.min.apply(null, W.days.map((d) => d.min)), tMax = Math.max.apply(null, W.days.map((d) => d.max));
    days.forEach((d) => { d.barL = Math.round((d.rawMin - tMin) / Math.max(1, tMax - tMin) * 100) + '%'; d.barW = Math.max(6, Math.round((d.rawMax - d.rawMin) / Math.max(1, tMax - tMin) * 100)) + '%'; });
    const d0 = W.days[0];
    const cG = '#2e9e6b', cO = '#e8a830', cR = '#d0473e';
    const play = [
      { sport: 'Football / rugby', color: d0.pp > 75 || W.cur.wind > 50 ? cO : cG, verdict: d0.pp > 75 ? 'Terrain lourd possible' : W.cur.wind > 50 ? 'Vent fort' : 'Bonnes conditions' },
      { sport: 'Course / trail', color: W.cur.wind > 40 ? cO : cG, verdict: W.cur.wind > 40 ? 'Vent fort sur le littoral' : 'Idéal' },
      { sport: 'Vélo', color: d0.pp > 60 ? cO : cG, verdict: d0.pp > 60 ? 'Chaussée glissante' : 'Bonnes conditions' },
      { sport: 'Voile / sports nautiques', color: W.cur.gust > 55 ? cR : W.cur.wind > 30 ? cO : cG, verdict: W.cur.gust > 55 ? 'Rafales dangereuses' : W.cur.wind > 30 ? 'Mer agitée, prudence' : 'Conditions favorables' }
    ];
    const adviceShort = W.cur.wind > 30 ? 'prévoir un coupe-vent' : d0.pp > 60 ? 'parapluie conseillé' : 'idéal pour sortir';
    const wx = { city: wxCity, nowTemp: W.cur.t + '°', nowFeels: W.cur.feels + '°', nowLabel, nowIco, nowWind: W.cur.wind + ' km/h ' + W.cur.dir, nowGust: W.cur.gust + ' km/h', nowHum: W.cur.hum + ' %', nowRain: (W.cur.rain || 0).toString().replace('.', ',') + ' mm',
      hours: W.hours.map((h) => { const [, ico] = this.wxIcon(h.code); return { h: String(h.h).padStart(2, '0') + ' h', t: h.t + '°', ico, p: h.pp + ' %' }; }),
      days, next3: days.slice(1, 4), play, adviceShort, sunrise: W.sunrise, sunset: W.sunset, waves: W.waves, loading: !!s.wxLoading,
      source: W.live ? 'Prévisions Open-Meteo · en direct' : 'Connexion au service météo…', srcColor: W.live ? 'var(--success)' : 'var(--gold-text)',
      updated: W.live ? 'Mis à jour à ' + new Date(W.at).toTimeString().slice(0, 5) + ' · actualisé toutes les 10 min' : 'Estimation en attendant les données en direct',
      credit: W.live ? 'Données météo : Open-Meteo.com (CC BY 4.0). Vigilance et marées : à relier aux flux officiels Météo-France et SHOM.' : 'Prévisions en cours de chargement depuis Open-Meteo. Si elles n’apparaissent pas, vérifiez votre connexion puis rechargez la page.' };
    wx.cityTemp = wxCity + (W.live ? ' ' + W.cur.t + '°' : '');
    // Pas de données en direct : on n'affiche aucun chiffre inventé, seulement des tirets
    if (!W.live) {
      const NA = '—';
      Object.assign(wx, { nowTemp: NA, nowFeels: NA, nowLabel: 'Météo indisponible', nowWind: NA, nowGust: NA, nowHum: NA, nowRain: NA, sunrise: NA, sunset: NA, waves: NA, adviceShort: 'prévisions en cours de chargement',
        hours: wx.hours.map((h) => Object.assign({}, h, { t: NA, p: NA })), play: play.map((pc) => Object.assign({}, pc, { color: 'var(--muted)', verdict: 'En attente des prévisions' })) });
      wx.days = days.map((d) => Object.assign({}, d, { max: NA, min: NA, p: NA, w: NA, barL: '0%', barW: '0%' })); wx.next3 = wx.days.slice(1, 4);
    }
    const wxCities = wxBase.map((c) => Object.assign(pill(c === wxCity), { label: c, pick: () => { this.setState({ wxCity: c }); this.writeLS('cb-wx-city', c); this.fetchWeather(c); } }));
    const wxMine = wxExtra.map((x) => Object.assign(pill(x.name === wxCity), { label: x.name, region: x.region, pick: () => { this.setState({ wxCity: x.name }); this.writeLS('cb-wx-city', x.name); this.fetchWeather(x.name); }, remove: () => this.wxRemove(x.name) }));
    const wxFind = { q: s.wxQ || '', onQ: (e) => { const v = e.target.value; this.setState({ wxQ: v, wxNone: false }); clearTimeout(this._wxT); this._wxT = setTimeout(() => this.wxSearch(v), 350); },
      go: () => this.wxSearch(s.wxQ), busy: !!s.wxSearching, none: !!s.wxNone && !!(s.wxQ || '').trim(), hasRes: (s.wxRes || []).length > 0,
      res: (s.wxRes || []).map((r) => ({ name: r.name, region: r.region, add: () => this.wxAdd(r) })), hasMine: wxMine.length > 0, mine: wxMine };
    const weather = wxCityNames.slice(0, 4).map((c) => { const Wc = (s.wxLive || {})[c] || this.wxDemo(c); const [label, ico] = this.wxIcon(Wc.cur.code); return { city: c, label: Wc.live ? label : 'Indisponible', ico, temp: Wc.live ? Wc.cur.t + '°' : '—', wind: Wc.live ? Wc.cur.wind + ' km/h' : '—', sun: Wc.cur.code <= 2, cloud: Wc.cur.code === 3 || Wc.cur.code === 45, rain: Wc.cur.code > 45 }; });
    const wxT = wxCityNames.slice(0, 4);
    if (s.view === 'live' && (s.dSport === 'Football' || s.dSport === 'Rugby' || s.dSport === 'Trail')) this.meteoTerrain(wxT);
    const wxAt = Math.max(0, ...wxT.map((c) => ((s.wxLive || {})[c] || {}).at || 0));
    const wxMaj = wxAt ? 'Temps réel · mis à jour à ' + new Date(wxAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : 'Temps réel · chargement…';

    // ---------- accueil épuré et personnalisable ----------
    const MD = this.modDefs();
    // Le Vestiaire (nouveau bloc) se place juste après la une, même pour ceux qui avaient déjà composé leur accueil
    const mods0 = (s.mods && s.mods.length && !s.mods.some((m) => m && m.id === 'vestiaire')) ? (() => { const a = s.mods.slice(); const i = a.findIndex((m) => m && m.id === 'une'); a.splice(i + 1, 0, { id: 'vestiaire', on: true }); return a; })() : s.mods;
    const modsState0 = (mods0 && mods0.length) ? mods0.filter((m) => m && MD.some((x) => x[0] === m.id)).concat(MD.filter((x) => !mods0.some((m) => m && m.id === x[0])).map((d) => ({ id: d[0], on: d[3] !== false }))) : this.defaultMods();
    // « Mon essentiel » arrive en tête pour les abonnés qui avaient déjà composé leur accueil
    const modsState = modsState0.filter((m) => m.id !== 'essentiel');
    const homeMods = modsState.filter((m) => m.on).map((m) => { const def = MD.find((x) => x[0] === m.id); return { id: m.id, cls: def[2], isEssentiel: m.id === 'essentiel' && !!s.loggedIn, isUne: m.id === 'une', isResultats: m.id === 'resultats', isPortes: m.id === 'portes', isCherwood: m.id === 'cherwood', isRubriques: m.id === 'rubriques', isMeteo: m.id === 'meteo', isPrivate: m.id === 'private', isRdv: m.id === 'rdv' && rdv.has, isActus: m.id === 'actus', isShop: m.id === 'shop', isTable: m.id === 'table', isGazette: m.id === 'gazette', isLieu: m.id === 'lieu', isVideos: m.id === 'videos', isOeuvre: m.id === 'oeuvre', isCultureMod: m.id === 'culture', isClubMod: m.id === 'clubhouse', isVestiaire: m.id === 'vestiaire' }; });
    const move = (i, dlt) => { const a = modsState.slice(); const j = i + dlt; if (j < 0 || j >= a.length) return; const t = a[i]; a[i] = a[j]; a[j] = t; this.setMods(a); };
    const modRows = modsState.map((m, i) => ({ label: MD.find((x) => x[0] === m.id)[1], on: m.on, essentiel: MD.find((x) => x[0] === m.id)[3] !== false, toggle: () => this.setMods(modsState.map((x, k) => k === i ? { id: x.id, on: !x.on } : x)), up: () => move(i, -1), down: () => move(i, 1) }));
    const layouts = [['dashboard', 'Tableau de bord', 'Blocs personnalisables'], ['magazine', 'Magazine', 'Grand visuel et récits']].map(([id, label, desc]) => ({ label, desc, checked: s.homeLayout === id ? 'true' : 'false', border: s.homeLayout === id ? 'var(--acc)' : 'var(--line)', pick: () => this.setLayout(id) }));
    // Sports et clubs favoris de l'abonné : ils passent en tête du bandeau, des résultats et des actus
    const nrm = (x) => String(x || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const favS = Array.isArray(s.favSports) ? s.favSports : [];
    const favC = Array.isArray(s.favClubs) ? s.favClubs : [];
    const favClubObjs = D.clubs.filter((c) => favC.indexOf(c.id) >= 0);
    const hasFav = favS.length > 0 || favClubObjs.length > 0;
    const teamFav = (team, sport) => { const tn = nrm(team); return favClubObjs.some((c) => c.sport === sport && ((nrm(c.name) && tn.indexOf(nrm(c.name).split(' ').slice(0, 2).join(' ')) === 0) || (c.city && tn.indexOf(nrm(c.city)) >= 0))); };
    const favMatch = (m) => favS.indexOf(m.sport) >= 0 || teamFav(m.home, m.sport) || teamFav(m.away, m.sport);
    const favArt = (a) => favS.indexOf(a.sport) >= 0 || (Array.isArray(a.clubs) && a.clubs.some((id) => favC.indexOf(id) >= 0));
    const uneIds = RXD ? RXD.une.map((x) => x.id) : [];
    const uneArts = uneIds.map((id) => allA.find((a) => a.id === id)).filter(Boolean);
    const baseOrder = uneArts.concat(allA.filter((a) => uneArts.indexOf(a) < 0));
    const homeOrder = hasFav ? baseOrder.filter(favArt).concat(baseOrder.filter((a) => !favArt(a))) : baseOrder;
    // À la une en carrousel premium (flèches, points) : les 5 premiers articles, dans l'ordre de la rédaction
    const uneListe = homeOrder.slice(0, 5);
    const uneN = uneListe.length;
    const uneI = uneN ? (((s.uneIdx || 0) % uneN) + uneN) % uneN : 0;
    const uneA = uneListe[uneI];
    const une = Object.assign({}, uneA || EMPTY_ART);
    une.multi = uneN > 1;
    une.pos = uneN ? (uneI + 1) + ' / ' + uneN : '';
    une.prev = (e) => { if (e) { e.stopPropagation(); e.preventDefault(); } this.setState({ uneIdx: uneI - 1 }); };
    une.next = (e) => { if (e) { e.stopPropagation(); e.preventDefault(); } this.setState({ uneIdx: uneI + 1 }); };
    une.points = uneListe.map((x, i) => ({ on: i === uneI ? 'true' : 'false', lbl: 'Article ' + (i + 1) + ' sur ' + uneN, go: (e) => { if (e) { e.stopPropagation(); e.preventDefault(); } this.setState({ uneIdx: i }); } }));
    // L'image à la une ouvre toujours l'article à la une (ou les Actualités tant qu'aucun article n'est publié)
    if (!une.open) une.open = () => this.go('news');
    une.cta = uneA ? 'Lire l’article' : 'Voir les actualités';
    // Priorité géographique : Cotentin et Manche d'abord, puis la Normandie, puis le national
    const ZONE_RANG = { Manche: 0, '': 0, National: 1, Normandie: 2, Calvados: 3, Orne: 4, Eure: 5, 'Seine-Maritime': 6 };
    const zoneRang = (m) => { const c = compDe(m.sport, m.compId); const z = (c && c.zone) || ''; return ZONE_RANG[z] != null ? ZONE_RANG[z] : 7; };
    const recent = (m) => { const d = pd(m.date); return !d || (Date.now() - d.getTime()) < 8 * 864e5; };
    const allScores = allM.filter((m) => m.status === 'live').concat(allM.filter((m) => m.status === 'done' && m.hs !== '–' && recent(m)).sort((a, b) => (zoneRang(a) - zoneRang(b)) || (a.date > b.date ? -1 : 1)));
    const favScores = hasFav ? allScores.filter(favMatch) : [];
    const dashScores = (favScores.length ? favScores : allScores).slice(0, 8);
    // Résultats regroupés par compétition (titre une seule fois), 4 matchs sur téléphone
    const resMax = (typeof window !== 'undefined' && window.innerWidth < 640) ? 4 : 8;
    const resGroups = [];
    const capFirst = (x) => { const v = String(x || '').split(' · ')[0].trim(); return v ? v.charAt(0).toUpperCase() + v.slice(1) : ''; };
    dashScores.slice(0, resMax).forEach((m) => { let g = resGroups.find((x) => x.sport === m.sport); if (!g) { g = { sport: m.sport, matches: [] }; resGroups.push(g); } const comp = m.compLabel && m.compLabel !== m.sport ? capFirst(m.compLabel) : ''; g.matches.push(Object.assign({}, m, { comp, hasComp: !!comp, isLiveM: m.status === 'live' })); });
    const resNote = !hasFav ? 'Cotentin et Manche d’abord' : favScores.length ? 'Vos sports et vos clubs' : 'Rien pour vos favoris cette semaine : toute la Manche';
    // ---------- Le week-end : le fil des scores et des récits, jour par jour (accueil, carte vivante, radio du terrain) ----------
    const WK_J = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
    const WK_M = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
    const wkT0 = new Date(); wkT0.setHours(0, 0, 0, 0);
    const wkEcart = (iso) => { const d = pd(String(iso || '').slice(0, 10)); return d ? Math.round((d - wkT0) / 864e5) : null; };
    const wkJour = (iso) => { const d = pd(iso), k = wkEcart(iso); const base = WK_J[d.getDay()] + ' ' + d.getDate() + ' ' + WK_M[d.getMonth()]; return k === 0 ? 'Aujourd’hui' : k === -1 ? 'Hier · ' + base : k === 1 ? 'Demain · ' + base : base; };
    const wkCourt = (iso) => { const d = pd(iso), k = wkEcart(iso); return k === 0 ? 'Aujourd’hui' : k === -1 ? 'Hier' : k === 1 ? 'Demain' : WK_J[d.getDay()].slice(0, 3) + '. ' + d.getDate(); };
    const wkVilles = Object.keys(D.cities || {});
    const wkVilleEq = (t) => { const id = (X.teamClub || {})[t]; const c = id && clubById(id); if (c && c.city) return c.city; const tn = ' ' + nrm(t) + ' '; return wkVilles.find((v) => tn.indexOf(' ' + nrm(v) + ' ') >= 0) || ''; };
    const wkNiv = (m) => { const c = compDe(m.sport, m.compId) || {}; return !c.niveau || c.niveau === 'Seniors' ? 0 : 1; };
    const wkMs = allM.filter((m) => { const k = wkEcart(m.date); return k != null && k >= -8 && k <= 7 && (m.status === 'live' || m.status === 'up' || (m.status === 'done' && m.hs !== '–')); });
    const wkPool = hasFav && wkMs.some(favMatch) ? wkMs.filter(favMatch) : wkMs;
    const wkArts = homeOrder.filter((a) => { const k = wkEcart(a.pubIso); return k != null && k >= -8 && k <= 0; });
    const wkGarde = (d) => { const k = wkEcart(d); if (k == null || k < -3 || k > 7) return false; const j = pd(d).getDay(); return k === 0 || j === 0 || j === 6 || wkPool.some((m) => m.date === d && m.status === 'live') || wkArts.some((a) => String(a.pubIso).slice(0, 10) === d); };
    const wkDays = wkPool.map((m) => m.date).concat(wkArts.map((a) => String(a.pubIso).slice(0, 10))).filter((d, i, t) => d && t.indexOf(d) === i && wkGarde(d)).sort();
    const wkPasse = wkDays.filter((d) => wkEcart(d) <= 0);
    const wkDay = wkDays.indexOf(s.wkDay) >= 0 ? s.wkDay : (wkDays.find((d) => wkEcart(d) === 0 && wkPool.some((m) => m.date === d && m.status !== 'up')) || wkPasse[wkPasse.length - 1] || wkDays[0] || '');
    const wkTri = (a, b) => ((b.status === 'live') - (a.status === 'live')) || (wkNiv(a) - wkNiv(b)) || (zoneRang(a) - zoneRang(b)) || String(a.time || '').localeCompare(String(b.time || ''));
    const wkDuJour = wkPool.filter((m) => m.date === wkDay).sort(wkTri);
    const wkMax = resMax + 2;
    const wkScoreTxt = (m) => cbNomEquipe(m.home, m.sport) + (m.status === 'up' ? ' contre ' + cbNomEquipe(m.away, m.sport) + (m.time ? ', à ' + m.time.replace(':', ' heures ') : '') : ' ' + m.hs + ', ' + cbNomEquipe(m.away, m.sport) + ' ' + m.as);
    const wkMatchIt = (m) => { const comp = m.compLabel && m.compLabel !== m.sport ? capFirst(m.compLabel) : ''; const v = wkVilleEq(m.home) || wkVilleEq(m.away);
      return Object.assign({}, m, { homeN: String(m.homeN || '').replace(/\.{2,}/g, '.'), awayN: String(m.awayN || '').replace(/\.{2,}/g, '.'), isMatch: true, isRecit: false, comp, hasComp: !!comp, isLiveM: m.status === 'live', isUp: m.status === 'up', notUp: m.status !== 'up',
        heure: m.status === 'live' ? 'Direct' : m.status === 'up' ? (m.time || 'À venir') : 'Final', heureCls: m.status === 'live' ? 'is-live' : m.status === 'up' ? 'is-up' : '', ville: v, hasVille: !!v,
        goVille: () => { if (v) this.go('map', { city: v }); } }); };
    const radioT = s.listening ? (s.radioT || '') : '';
    const wkRecitIt = (a) => { const titre = 'Récit · ' + a.title; const on = radioT === titre;
      return { isMatch: false, isRecit: true, id: a.id, title: a.title, dek: a.dek || '', tag: a.tag || a.sport || 'Récit', img: a.img || '', hasImg: !!a.img, open: a.open, heure: 'Récit',
        ecouter: () => this.radio(titre, [a.title, a.dek, a.premium && !subscribed ? cbPhrase(a.body) + ' La suite est réservée aux abonnés BE+.' : String(a.body || '').split(/\n\s*\n/).map((x) => cbTexte(x)).filter(Boolean).join('\n')].filter(Boolean).join('.\n')),
        ecLabel: on ? 'Arrêter' : 'Écouter', ecPressed: on ? 'true' : 'false' }; };
    const wkRecits = wkArts.filter((a) => String(a.pubIso).slice(0, 10) === wkDay).map(wkRecitIt);
    const wkItems = wkRecits.slice(0, 1).concat(wkDuJour.slice(0, wkMax).map(wkMatchIt), wkRecits.slice(1));
    const wkReste = Math.max(0, wkDuJour.length - wkMax);
    const wkDernier = null; // l'article le plus récent est déjà à la une juste au-dessus : pas de doublon
    const wkJournalT = 'Le journal du terrain · ' + (wkDay ? wkJour(wkDay) : '');
    // ---------- Le récap du lundi : tous les scores du week-end et les meilleures histoires de la semaine (page #/recap) ----------
    const rcLundiDe = (d) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
    const rcFait = allM.filter((m) => m.status === 'done' && m.hs !== '–' && pd(m.date));
    const rcDans = (L, d) => { const a = new Date(L); a.setDate(a.getDate() - 7); return d >= a && d < L; };
    let rcL0 = rcLundiDe(new Date());
    // Rien de joué la semaine passée (trêve, saisie en retard) : on ouvre le dernier récap qui a des scores
    if (!rcFait.some((m) => rcDans(rcL0, pd(m.date))) && rcFait.length) { const der = rcFait.reduce((a, m) => (m.date > a ? m.date : a), ''); rcL0 = rcLundiDe(pd(der)); rcL0.setDate(rcL0.getDate() + 7); }
    const rcOff = Math.max(0, Math.min(52, +s.rcOff || 0));
    const rcL = new Date(rcL0); rcL.setDate(rcL.getDate() - 7 * rcOff);
    const rcSam = new Date(rcL); rcSam.setDate(rcSam.getDate() - 2); const rcDim = new Date(rcL); rcDim.setDate(rcDim.getDate() - 1);
    const rcMs = rcFait.filter((m) => rcDans(rcL, pd(m.date))).sort((a, b) => (zoneRang(a) - zoneRang(b)) || (wkNiv(a) - wkNiv(b)) || (a.date > b.date ? 1 : -1));
    const rcGroups = [];
    rcMs.forEach((m) => {
      let g = rcGroups.find((x) => x.sport === m.sport); if (!g) { g = { sport: m.sport, comps: [], n: 0 }; rcGroups.push(g); }
      const cl = m.compLabel && m.compLabel !== m.sport ? capFirst(m.compLabel) : 'Matchs'; let c = g.comps.find((x) => x.titre === cl); if (!c) { c = { titre: cl, matches: [] }; g.comps.push(c); }
      c.matches.push(Object.assign({}, m, { jourC: wkCourt(m.date) })); g.n++;
    });
    // Par sport : les 8 premiers résultats (Cotentin et Manche d'abord), le reste sur demande
    const rcOuv = s.rcOpen || {};
    rcGroups.forEach((g) => {
      g.nTxt = g.n + ' match' + (g.n > 1 ? 's' : '');
      const tout = !!rcOuv[g.sport]; let reste = tout ? 1e9 : 8;
      g.comps = g.comps.map((c) => { const mm = c.matches.slice(0, Math.max(0, reste)); reste -= mm.length; return Object.assign({}, c, { matches: mm }); }).filter((c) => c.matches.length);
      g.cache = Math.max(0, g.n - 8); g.hasPlus = g.cache > 0;
      g.plusTxt = tout ? 'Réduire' : 'Voir les ' + g.cache + ' autres résultats · ' + g.sport;
      g.plus = () => this.setState({ rcOpen: Object.assign({}, rcOuv, { [g.sport]: !tout }) });
    });
    const rcArtsSem = baseOrder.filter((a) => { const d = pd(String(a.pubIso || '').slice(0, 10)); const fin = new Date(rcL); fin.setDate(fin.getDate() + 1); const deb = new Date(rcL); deb.setDate(deb.getDate() - 7); return d && d >= deb && d < fin; });
    const rcArtsAvant = rcArtsSem.length ? [] : allA.filter((a) => { const d = pd(String(a.pubIso || '').slice(0, 10)); return d && d < rcL; }).sort((a, b) => (String(a.pubIso) < String(b.pubIso) ? 1 : -1)).slice(0, 3);
    const rcHist = (rcArtsSem.length ? rcArtsSem : rcArtsAvant).slice(0, 6).map((a) => ({ id: a.id, title: a.title, dek: a.dek || '', hasDek: !!a.dek, img: a.img || '', hasImg: !!a.img, tag: a.tag || a.sport || 'Récit', when: a.pubLabel || '', open: a.open }));
    const rcFmt = (d) => d.getDate() + ' ' + WK_M[d.getMonth()];
    const recap = {
      titre: 'Le récap du lundi ' + rcL.getDate() + ' ' + WK_M[rcL.getMonth()] + ' ' + rcL.getFullYear(),
      weekend: 'Week-end du samedi ' + rcSam.getDate() + (rcSam.getMonth() !== rcDim.getMonth() ? ' ' + WK_M[rcSam.getMonth()] : '') + ' et dimanche ' + rcFmt(rcDim),
      groups: rcGroups, has: rcGroups.length > 0, none: !rcGroups.length, nb: rcMs.length + ' résultat' + (rcMs.length > 1 ? 's' : ''),
      hist: rcHist, hasHist: rcHist.length > 0, noHist: !rcHist.length, histT: rcArtsSem.length ? 'Les meilleures histoires de la semaine' : 'Les derniers récits',
      dernier: rcOff === 0, pasDernier: rcOff > 0,
      avant: () => this.setState({ rcOff: rcOff + 1 }), apres: () => this.setState({ rcOff: Math.max(0, rcOff - 1) }), dernierRecap: () => this.setState({ rcOff: 0 })
    };
    const wkJournal = () => {
      if (!wkDay) return '';
      const parSport = {}; wkDuJour.slice(0, 12).forEach((m) => { (parSport[m.sport] = parSport[m.sport] || []).push(m); });
      const lignes = ['Le journal du terrain, BE+. ' + wkJour(wkDay).replace(' · ', ', ') + '.'];
      Object.keys(parSport).forEach((sp) => { lignes.push(sp + '.'); parSport[sp].forEach((m) => lignes.push(wkScoreTxt(m) + '.')); });
      if (wkReste) lignes.push('Et ' + (wkReste + Math.max(0, wkDuJour.length - 12 - wkReste)) + ' autres rencontres à retrouver sur le Terrain.');
      wkArts.filter((a) => String(a.pubIso).slice(0, 10) === wkDay).forEach((a) => lignes.push('À lire : ' + a.title + '. ' + (a.dek || '')));
      lignes.push('Bon sport dans le Cotentin.');
      return lignes.join('\n');
    };
    const wk = {
      has: wkDays.length > 0, none: !wkDays.length, note: resNote,
      jours: wkDays.map((d) => { const on = d === wkDay; const n = wkPool.filter((m) => m.date === d).length; return { label: wkCourt(d), n: n ? String(n) : '', hasN: n > 0, live: wkPool.some((m) => m.date === d && m.status === 'live'), cls: on ? 'is-on' : '', sel: on ? 'true' : 'false', pick: () => this.setState({ wkDay: d }) }; }),
      jourLabel: wkDay ? wkJour(wkDay) : '', items: wkItems, hasItems: wkItems.length > 0, reste: wkReste ? '+ ' + wkReste + ' autre' + (wkReste > 1 ? 's' : '') + ' rencontre' + (wkReste > 1 ? 's' : '') + ' ce jour' : '', hasReste: wkReste > 0,
      dernier: wkDernier || {}, hasDernier: !!wkDernier,
      radio: () => this.go('podcast'), radioLabel: 'Écouter le podcast', radioPressed: 'false',
      journal: () => this.radio(wkJournalT, wkJournal()), journalOn: radioT === wkJournalT, journalLabel: radioT === wkJournalT ? 'Arrêter la lecture' : 'Écouter le résumé lu', journalPressed: radioT === wkJournalT ? 'true' : 'false',
      // carte vivante : ce qui se joue, commune par commune
      villes: (() => { const vs = {}; wkPool.filter((m) => m.date === wkDay).forEach((m) => { [wkVilleEq(m.home), wkVilleEq(m.away)].filter((v, i, t) => v && t.indexOf(v) === i).forEach((v) => { (vs[v] = vs[v] || []).push(m); }); });
        return Object.keys(vs).sort((a, b) => (vs[b].some((m) => m.status === 'live') - vs[a].some((m) => m.status === 'live')) || (vs[b].length - vs[a].length)).map((v) => ({ nom: v, n: String(vs[v].length), live: vs[v].some((m) => m.status === 'live'), sel: s.city === v ? 'true' : 'false', cls: s.city === v ? 'is-on' : '',
          matchs: vs[v].sort(wkTri).slice(0, 4).map(wkMatchIt), plus: vs[v].length > 4 ? '+ ' + (vs[v].length - 4) + ' sur le Terrain' : '', hasPlus: vs[v].length > 4,
          pick: () => { this.setState({ city: v }); const ll = D.cities[v]; if (ll && typeof CasaReseau !== 'undefined') CasaReseau.ui(this, { panel: 'wk', focus: { k: 'w' + v + Date.now(), lat: ll[0], lon: ll[1], zoom: 13 } }); } })); })()
    };
    wk.villesN = wk.villes.length + (wk.villes.length > 1 ? ' communes' : ' commune'); wk.hasVilles = wk.villes.length > 0; wk.noVilles = !wk.villes.length;
    wk.villesWk = wk.villes.map((v) => v.nom);
    const dashNews = homeOrder.slice(0, 4);
    const dashProducts = homeProducts.slice(0, 3);
    const dashTable = (X.tables.r2 || []).slice(0, 4).map((r, i) => ({ rank: String(i + 1), team: cbNomEquipe(r.team), pts: String(r.pts) }));
    const dashVideos = videos.slice(0, 2);
    // Un bloc d'accueil facultatif sans contenu réel ne s'affiche pas : il réapparaît dès qu'il y a des articles, des produits, un classement ou des vidéos
    const emptyMod = { actus: !dashNews.length, shop: !dashProducts.length, table: !dashTable.length, videos: !dashVideos.length };
    const homeModsShown = homeMods.filter((m) => !emptyMod[m.id] && (m.id !== 'rdv' || m.isRdv) && (m.id !== 'essentiel' || m.isEssentiel));
    // « Mon essentiel » : ce dont l'abonné connecté a besoin, en un coup d'œil
    // Mes clubs, le podcast, la Gazette, Mon quotidien et l'abonnement sont déjà dans la barre du bas et le menu : on ne garde ici que ce qui n'y est pas
    const essentiel = [
      { k: 'Ma compo AR', t: 'Composez votre équipe et posez-la sur le vrai terrain, en réalité augmentée', go: () => this.openAR('lineup'), ico: 'M4 7l8-4 8 4v10l-8 4-8-4z M4 7l8 4 8-4 M12 11v10' }
    ];
    // Les deux portes d'entrée : passionné (abonnement) et pro (Casa PRO)
    const portes = s.loggedIn
      ? { passionTxt: 'Choisissez vos sports, vos clubs et vos rubriques : votre accueil se compose à votre goût.', passionCta: 'Personnaliser mon accueil', passionGo: () => this.setState({ customizeOpen: true }) }
      : { passionTxt: 'Scores, récits, Gazette et Club House. Abonnez-vous et composez votre propre accueil.', passionCta: 'Je m’abonne', passionGo: () => this.go('offers') };
    // Choix des favoris (fenêtre « Personnaliser mon accueil »)
    const sportList = D.sports.concat(D.clubs.map((c) => c.sport)).filter((x, i, a) => x && a.indexOf(x) === i && x !== 'Multisport');
    // Rangé par catégories : 4 onglets (Sports, Clubs, Rubriques, Apparence), sports par famille, clubs par discipline
    const sportChipV = (sp) => { const on = favS.indexOf(sp) >= 0; return { label: sp, pressed: on ? 'true' : 'false', cls: on ? 'on' : '', toggle: () => this.setFav('sports', on ? favS.filter((x) => x !== sp) : favS.concat([sp])) }; };
    const sportChips = sportList.map(sportChipV);
    const sportFams = cbFamilles(sportList).map((f) => { const n = f.sports.filter((x) => favS.indexOf(x) >= 0).length; return { label: f.label, chips: f.sports.map(sportChipV), count: n ? n + ' choisi' + (n > 1 ? 's' : '') : '' }; });
    const cfq = nrm(s.cfQ);
    const clubPool = D.clubs.slice().sort(cbAlpha).filter((c) => favC.indexOf(c.id) < 0 && !cbClubDouteux(c.name) && (!favS.length || favS.indexOf(c.sport) >= 0) && (!cfq || nrm(c.name + " " + c.city).indexOf(cfq) >= 0))
      .sort((a, b) => ((ZONE_RANG[a.zone || ''] != null ? ZONE_RANG[a.zone || ''] : 7) - (ZONE_RANG[b.zone || ''] != null ? ZONE_RANG[b.zone || ''] : 7)) || (a.name > b.name ? 1 : -1));
    const favClubChip = (c, on) => ({ label: c.name, sub: [c.sport, c.city].filter(Boolean).join(' · '), city: c.city || '', pressed: on ? 'true' : 'false', cls: on ? 'on' : '', bg: on ? 'var(--ink)' : 'var(--surface)', fg: on ? 'var(--bg)' : 'var(--text)', toggle: () => this.setFav('clubs', on ? favC.filter((x) => x !== c.id) : favC.concat([c.id])) });
    const favClubChips = favClubObjs.map((c) => favClubChip(c, true)).concat(clubPool.slice(0, 24).map((c) => favClubChip(c, false)));
    const pzMore = s.pzMore || {};
    const clubSportsOrd = sportList.concat(['Multisport']).filter((sp) => clubPool.some((c) => c.sport === sp));
    const clubGroups = clubSportsOrd.map((sp) => { const all = clubPool.filter((c) => c.sport === sp); const open = !!cfq || !!pzMore[sp]; const lim = open ? all : all.slice(0, 6);
      return { sport: sp, n: String(all.length), rows: lim.map((c) => favClubChip(c, false)), hasMore: all.length > lim.length, more: 'Voir les ' + (all.length - lim.length) + ' autres', showMore: () => this.setState({ pzMore: Object.assign({}, pzMore, { [sp]: true }) }) }; });
    const pzTabsDef = [['sports', 'Sports'], ['clubs', 'Clubs'], ['rubriques', 'Rubriques'], ['apparence', 'Apparence']];
    const pzTab = pzTabsDef.some((t) => t[0] === s.pzTab) ? s.pzTab : 'sports';
    const pzCount = { sports: favS.length, clubs: favClubObjs.length };
    const homePerso = { locked: !s.loggedIn, open: !!s.loggedIn, sportChips, sportFams, clubChips: favClubChips, clubGroups, noClubGroup: clubGroups.length === 0, favClubs: favClubObjs.map((c) => favClubChip(c, true)), hasFavClubs: favClubObjs.length > 0,
      sportsFiltre: favS.length > 0, sportsFiltreTxt: 'Clubs de vos sports : ' + favS.join(', '),
      tabs: pzTabsDef.map(([id, label]) => ({ label, sel: id === pzTab ? 'true' : 'false', cls: id === pzTab ? 'on' : '', n: pzCount[id] ? String(pzCount[id]) : '', hasN: !!pzCount[id], pick: () => this.setState({ pzTab: id }) })),
      tSports: pzTab === 'sports', tClubs: pzTab === 'clubs', tRubriques: pzTab === 'rubriques', tApparence: pzTab === 'apparence',
      clubMore: clubPool.length > 24, cfQ: s.cfQ || '', onCfQ: (e) => this.setState({ cfQ: e.target.value }), hasFav, favLabel: favS.concat(favClubObjs.map((c) => c.name)).join(' · '),
      clearFav: () => { this.setFav('sports', []); this.setFav('clubs', []); }, login: () => this.setState({ customizeOpen: false, loginOpen: true, linkSent: false }), offers: () => this.go('offers') };
    const ldj = X.places[now0.getDate() % X.places.length];
    const lieuDuJour = Object.assign({}, ldj, { open: () => this.setState({ placeOpen: true, placeIdx: X.places.indexOf(ldj) }) });
    const quickChips = [['Scores en direct', () => this.go('live', { dTab: 'live' }), '#e03040'], ['Météo', () => this.go('meteo'), '#6aa6c8'], ['Mon quotidien', () => this.go('private'), accent], ['Compo en AR', () => this.openAR('lineup'), '#e03040'], ['Club House', () => this.go('clubhouse'), '#2e9e6b'], ['Les Échappées', () => this.go('culture'), '#b07acc'], ['La Gazette', () => this.setState({ readerOpen: true, page: 0 }), '#9a6410'], ['Boutique', () => this.go('shop'), '#1f3b33']].map(([label, go, dot]) => ({ label, go, dot }));

    // ---------- espace privé ----------
    const P0 = this.priv();
    const pfm = Object.assign({ quick: '', evTitle: '', evDate: this.addDays(0), evTime: '18:00', evPlace: '', evCat: 'Sport', item: '', rideMatch: 'd6', rideFrom: '', rideSeats: '3', bLabel: '', bAmount: '', bCat: 'Équipement', dName: '', dWho: 'Moi', dDate: this.addDays(30), sSport: 'Football', sMin: '45', sFeel: 'Moyen', cName: '', cRole: '', cTel: '' }, s.pf || {});
    pfm.goal = String(P0.goal || 150);
    const setPf = (k) => (e) => this.setState({ pf: Object.assign({}, pfm, { [k]: e.target.value }) });
    ['quick', 'evTitle', 'evDate', 'evTime', 'evPlace', 'item', 'rideMatch', 'rideFrom', 'rideSeats', 'bLabel', 'bAmount', 'bCat', 'dName', 'dWho', 'dDate', 'sSport', 'sMin', 'sFeel', 'cName', 'cRole', 'cTel'].forEach((k) => { pfm['on' + k[0].toUpperCase() + k.slice(1)] = setPf(k); });
    pfm.onGoal = (e) => this.setPriv({ goal: Math.max(30, +e.target.value || 150) });
    const nid = () => Math.random().toString(36).slice(2, 9);
    const CATS = { Sport: '#2e9e6b', Club: '#e8a830', Santé: '#d0473e', Famille: '#6aa6c8', Culture: '#b07acc', Travail: '#8e7cc3', Match: '#e03040' };
    const tIso = this.addDays(0);
    const reminderEvents = s.reminders.map((id) => allM.find((m) => m.id === id)).filter((m) => m && m.date).map((m) => ({ id: 'r-' + m.id, title: cbNomEquipe(m.home, m.sport) + ' – ' + cbNomEquipe(m.away, m.sport), date: m.date, time: m.time, cat: 'Match', place: '', reminder: true }));
    const allEvents = P0.events.concat(reminderEvents).sort((a, b) => (a.date + a.time < b.date + b.time ? -1 : 1));
    const evV = (e) => ({ title: e.title, time: e.time || '', cat: e.cat, place: e.place ? ' · ' + e.place : '', color: CATS[e.cat] || '#8f9aa8', canDelete: !e.reminder, remove: () => { this.setPriv({ events: P0.events.filter((x) => x.id !== e.id) }); this.say('Événement supprimé'); } });
    const upcoming = allEvents.filter((e) => e.date >= tIso);
    const byDay = {}; upcoming.forEach((e) => { (byDay[e.date] = byDay[e.date] || []).push(e); });
    const agendaDays = Object.keys(byDay).sort().slice(0, 14).map((d) => ({ label: d === tIso ? 'Aujourd’hui · ' + fmtDay(d) : d === this.addDays(1) ? 'Demain · ' + fmtDay(d) : fmtDay(d), items: byDay[d].map(evV) }));
    const todayEv = allEvents.filter((e) => e.date === tIso);
    const listKey = ['courses', 'sac', 'todo'].indexOf(s.pvList) >= 0 ? s.pvList : 'courses';
    const LISTN = { courses: 'Courses', sac: 'Sac de sport', todo: 'À faire' };
    const itemV = (lk) => (it) => ({ text: it.text, done: it.done, deco: it.done ? 'line-through' : 'none', color: it.done ? 'var(--muted)' : 'var(--text)',
      toggle: () => this.setPriv({ lists: Object.assign({}, P0.lists, { [lk]: P0.lists[lk].map((x) => x.id === it.id ? Object.assign({}, x, { done: !x.done }) : x) }) }),
      remove: () => this.setPriv({ lists: Object.assign({}, P0.lists, { [lk]: P0.lists[lk].filter((x) => x.id !== it.id) }) }) });
    const note = P0.notes.find((n) => n.id === P0.noteId) || P0.notes[0];
    const docV = (d) => { const days = Math.round((pd(d.date) - this.today0()) / 86400000); const st = days < 0 ? ['Expiré', 'var(--danger)', 'var(--danger-bg)'] : days <= 30 ? ['Expire dans ' + days + ' j', 'var(--note-fg)', 'var(--note-bg)'] : ['Valide', 'var(--success)', 'var(--surface-2)'];
      return { name: d.name, who: d.who, dateLabel: fmtDay(d.date), status: st[0], color: st[1], bg: st[2], days, remove: () => this.setPriv({ docs: P0.docs.filter((x) => x.id !== d.id) }) }; };
    const docs = P0.docs.map(docV).sort((a, b) => a.days - b.days);
    const alertDoc = docs.find((d) => d.days <= 30);
    const weekBars = []; let weekMin = 0;
    for (let i = 6; i >= 0; i--) { const iso = this.addDays(-i); const v = P0.sessions.filter((x) => x.date === iso).reduce((a, x) => a + (+x.min || 0), 0); weekMin += v; const dd = pd(iso); weekBars.push({ d: DOW[dd.getDay()].slice(0, 3), v: v ? String(v) : '', raw: v }); }
    const maxBar = Math.max(60, ...weekBars.map((b) => b.raw));
    weekBars.forEach((b) => { b.h = Math.round(b.raw / maxBar * 110) + 'px'; b.color = b.raw ? 'var(--acc)' : 'var(--line)'; });
    const monthPrefix = tIso.slice(0, 7), yearPrefix = tIso.slice(0, 4);
    const monthTotal = P0.budget.filter((b) => b.date.slice(0, 7) === monthPrefix).reduce((a, b) => a + b.amount, 0);
    const yearTotal = P0.budget.filter((b) => b.date.slice(0, 4) === yearPrefix).reduce((a, b) => a + b.amount, 0);
    const bcats = ['Licences', 'Équipement', 'Déplacements', 'Abonnements', 'Autre'].map((c) => { const t = P0.budget.filter((b) => b.cat === c && b.date.slice(0, 4) === yearPrefix).reduce((a, b) => a + b.amount, 0); return { label: c, total: eur2(t), pct: (yearTotal ? Math.round(t / yearTotal * 100) : 0) + '%', raw: t }; }).filter((c) => c.raw > 0);
    const upMatches = allM.filter((m) => m.status === 'up' && m.date).sort(byDate);
    const pvTabsDef = [['jour', 'Ma journée'], ['agenda', 'Agenda'], ['listes', 'Listes'], ['notes', 'Notes'], ['covoit', 'Covoiturage'], ['budget', 'Budget sport'], ['docs', 'Documents'], ['activite', 'Activité'], ['contacts', 'Contacts']];
    const pvTab = pvTabsDef.some((t) => t[0] === s.pvTab) ? s.pvTab : 'jour';
    const todoLeft = P0.lists.todo.filter((x) => !x.done).length;
    const pv = {
      tJour: pvTab === 'jour', tAgenda: pvTab === 'agenda', tListes: pvTab === 'listes', tNotes: pvTab === 'notes', tCovoit: pvTab === 'covoit', tBudget: pvTab === 'budget', tDocs: pvTab === 'docs', tActivite: pvTab === 'activite', tContacts: pvTab === 'contacts',
      goAgenda: () => this.setState({ pvTab: 'agenda' }), goListes: () => this.setState({ pvTab: 'listes', pvList: 'todo' }), goDocs: () => this.setState({ pvTab: 'docs' }), goActivite: () => this.setState({ pvTab: 'activite' }), goBudget: () => this.setState({ pvTab: 'budget' }),
      today: todayEv.map(evV), noToday: todayEv.length === 0, todayCount: String(todayEv.length), nextEvent: (upcoming[0] ? (upcoming[0].date === tIso ? '' : fmtDay(upcoming[0].date) + ' · ') + upcoming[0].time + ' ' + upcoming[0].title : 'Aucun événement'),
      todoLeft: String(todoLeft), todoTop: P0.lists.todo.slice(0, 4).map(itemV('todo')), hasAlertDoc: !!alertDoc, alertDoc: alertDoc ? alertDoc.name + ' (' + alertDoc.who + ') : ' + alertDoc.status.toLowerCase() : '',
      addQuick: () => { if (!pfm.quick.trim()) return; this.setPriv({ lists: Object.assign({}, P0.lists, { todo: P0.lists.todo.concat([{ id: nid(), text: pfm.quick.trim(), done: false }]) }) }); this.setState({ pf: Object.assign({}, pfm, { quick: '' }) }); },
      docsTop: docs.slice(0, 3), weekMin: String(weekMin), goal: String(P0.goal || 150), goalPct: Math.min(100, Math.round(weekMin / (P0.goal || 150) * 100)) + '%', monthLabel: MONTHS_L[now0.getMonth()].toLowerCase(), monthTotal: eur2(monthTotal),
      agendaDays, agendaEmpty: agendaDays.length === 0,
      cats: Object.keys(CATS).filter((c) => c !== 'Match').map((c) => ({ label: c, color: CATS[c], bg: pfm.evCat === c ? CATS[c] : 'var(--surface)', fg: pfm.evCat === c ? '#ffffff' : 'var(--text)', pick: () => this.setState({ pf: Object.assign({}, pfm, { evCat: c }) }) })),
      addEvent: () => { if (!pfm.evTitle.trim() || !pfm.evDate) { this.say('Indiquez un titre et une date'); return; } this.setPriv({ events: P0.events.concat([{ id: nid(), title: pfm.evTitle.trim(), date: pfm.evDate, time: pfm.evTime, cat: pfm.evCat, place: pfm.evPlace.trim() }]) }); this.setState({ pf: Object.assign({}, pfm, { evTitle: '', evPlace: '' }) }); this.say('Ajouté à votre agenda'); },
      listTabs: ['courses', 'sac', 'todo'].map((k) => Object.assign(pill(k === listKey), { label: LISTN[k], left: String(P0.lists[k].filter((x) => !x.done).length), pick: () => this.setState({ pvList: k }) })),
      items: P0.lists[listKey].map(itemV(listKey)), itemsEmpty: P0.lists[listKey].length === 0, itemsLeft: String(P0.lists[listKey].filter((x) => !x.done).length),
      itemPh: listKey === 'courses' ? 'Ajouter un article…' : listKey === 'sac' ? 'Ajouter au sac…' : 'Ajouter une tâche…',
      addItem: () => { if (!pfm.item.trim()) return; this.setPriv({ lists: Object.assign({}, P0.lists, { [listKey]: P0.lists[listKey].concat([{ id: nid(), text: pfm.item.trim(), done: false }]) }) }); this.setState({ pf: Object.assign({}, pfm, { item: '' }) }); },
      clearDone: () => this.setPriv({ lists: Object.assign({}, P0.lists, { [listKey]: P0.lists[listKey].filter((x) => !x.done) }) }),
      notes: P0.notes.map((n) => ({ title: n.title || 'Sans titre', preview: (n.text || '').replace(/\n/g, ' ').slice(0, 50), bg: note && n.id === note.id ? 'var(--surface-2)' : 'var(--surface)', border: note && n.id === note.id ? 'var(--acc)' : 'var(--line)', pick: () => this.setPriv({ noteId: n.id }) })),
      hasNote: !!note, noNote: !note, note: note || { title: '', text: '' },
      newNote: () => { const n = { id: nid(), title: 'Nouvelle note', text: '' }; this.setPriv({ notes: [n].concat(P0.notes), noteId: n.id }); },
      onNoteTitle: (e) => this.setPriv({ notes: P0.notes.map((n) => n.id === note.id ? Object.assign({}, n, { title: e.target.value }) : n) }),
      onNoteText: (e) => this.setPriv({ notes: P0.notes.map((n) => n.id === note.id ? Object.assign({}, n, { text: e.target.value }) : n) }),
      deleteNote: () => { const rest = P0.notes.filter((n) => n.id !== note.id); this.setPriv({ notes: rest, noteId: rest[0] ? rest[0].id : null }); this.say('Note supprimée'); },
      rides: P0.rides.map((r) => { const m = allM.find((x) => x.id === r.matchId); return { match: m ? cbNomEquipe(m.home, m.sport) + ' – ' + cbNomEquipe(m.away, m.sport) : 'Match', when: m ? fmtDay(m.date) + ' · ' + m.time : '', from: r.from, driver: r.mine ? 'vous conduisez' : r.driver, seats: String(r.seats),
        btnLabel: r.mine ? 'Retirer' : r.joined ? 'Inscrit ✓' : 'Réserver une place', btnBg: r.joined ? 'var(--inv-bg)' : 'var(--surface)', btnFg: r.joined ? 'var(--on-inv)' : 'var(--ink)',
        act: () => { if (r.mine) { this.setPriv({ rides: P0.rides.filter((x) => x.id !== r.id) }); return; } if (!r.joined && r.seats < 1) { this.say('Plus de place disponible'); return; } this.setPriv({ rides: P0.rides.map((x) => x.id === r.id ? Object.assign({}, x, { joined: !x.joined, seats: x.seats + (x.joined ? 1 : -1) }) : x) }); this.say(r.joined ? 'Réservation annulée' : 'Place réservée'); } }; }),
      matchOpts: upMatches.map((m) => ({ v: m.id, l: fmtDay(m.date) + ' · ' + cbNomEquipe(m.home, m.sport) + ' – ' + cbNomEquipe(m.away, m.sport) })),
      addRide: () => { if (!pfm.rideFrom.trim()) { this.say('Indiquez un lieu de départ'); return; } this.setPriv({ rides: [{ id: nid(), matchId: pfm.rideMatch, from: pfm.rideFrom.trim(), driver: 'vous', seats: Math.max(1, +pfm.rideSeats || 1), mine: true, joined: false }].concat(P0.rides) }); this.setState({ pf: Object.assign({}, pfm, { rideFrom: '' }) }); this.say('Trajet publié'); },
      budget: P0.budget.slice().sort((a, b) => (a.date > b.date ? -1 : 1)).map((b) => ({ label: b.label, cat: b.cat, amount: eur2(b.amount), date: fmtDay(b.date).replace(/^\S+ /, ''), remove: () => this.setPriv({ budget: P0.budget.filter((x) => x.id !== b.id) }) })),
      budgetCats: bcats, yearTotal: eur2(yearTotal), yearLabel: yearPrefix,
      addBudget: () => { const a = parseFloat(String(pfm.bAmount).replace(',', '.')); if (!pfm.bLabel.trim() || !(a > 0)) { this.say('Libellé et montant requis'); return; } this.setPriv({ budget: P0.budget.concat([{ id: nid(), label: pfm.bLabel.trim(), amount: a, cat: pfm.bCat, date: tIso }]) }); this.setState({ pf: Object.assign({}, pfm, { bLabel: '', bAmount: '' }) }); this.say('Dépense ajoutée'); },
      docs, addDoc: () => { if (!pfm.dName.trim() || !pfm.dDate) { this.say('Nom et échéance requis'); return; } this.setPriv({ docs: P0.docs.concat([{ id: nid(), name: pfm.dName.trim(), who: pfm.dWho.trim() || 'Moi', date: pfm.dDate }]) }); this.setState({ pf: Object.assign({}, pfm, { dName: '' }) }); this.say('Document suivi'); },
      weekBars, sessions: P0.sessions.slice().sort((a, b) => (a.date > b.date ? -1 : 1)).slice(0, 8).map((x) => ({ date: fmtDay(x.date).replace(/^\S+ /, ''), sport: x.sport, min: String(x.min), feel: x.feel })),
      addSession: () => { const mn = +pfm.sMin; if (!(mn > 0)) { this.say('Durée invalide'); return; } this.setPriv({ sessions: P0.sessions.concat([{ id: nid(), date: tIso, sport: pfm.sSport, min: mn, feel: pfm.sFeel }]) }); this.say('Séance enregistrée'); },
      contacts: P0.contacts.map((c) => ({ name: c.name, role: c.role, tel: 'tel:' + (c.tel || '').replace(/\s/g, ''), remove: () => this.setPriv({ contacts: P0.contacts.filter((x) => x.id !== c.id) }) })),
      addContact: () => { if (!pfm.cName.trim()) { this.say('Nom requis'); return; } this.setPriv({ contacts: P0.contacts.concat([{ id: nid(), name: pfm.cName.trim(), role: pfm.cRole.trim(), tel: pfm.cTel.trim() }]) }); this.setState({ pf: Object.assign({}, pfm, { cName: '', cRole: '', cTel: '' }) }); this.say('Contact ajouté'); },
      exportData: () => { try { navigator.clipboard.writeText(JSON.stringify(P0, null, 2)); this.say('Données copiées dans le presse-papiers'); } catch (e) { this.say('Copie impossible sur cet appareil'); } },
      resetData: () => { const empty = { events: [], lists: { courses: [], sac: [], todo: [] }, notes: [], rides: [], budget: [], docs: [], sessions: [], contacts: [], goal: 150, noteId: null }; this.setPriv(empty); this.say('Espace privé vidé'); }
    };
    const pvTabs = pvTabsDef.map(([id, label]) => ({ label, sel: id === pvTab ? 'true' : 'false', bg: id === pvTab ? 'var(--inv-bg)' : 'var(--surface)', fg: id === pvTab ? 'var(--on-inv)' : 'var(--text)', border: id === pvTab ? 'var(--inv-bg)' : 'var(--line-2)',
      hasBadge: (id === 'docs' && docs.filter((d) => d.days <= 30).length > 0) || (id === 'listes' && todoLeft > 0), badge: id === 'docs' ? String(docs.filter((d) => d.days <= 30).length) : String(todoLeft), pick: () => this.setState({ pvTab: id }) }));

    // ---------- culture ----------
    const CU = this.culture();
    // Culture : deux rubriques seulement (Parcours sport & patrimoine, Lieux de culture)
    const cuTabsDef = [['parcours', 'Parcours'], ['lieux', 'Lieux à visiter'], ['carnet', 'Mon carnet de bord']];
    const cuTab = cuTabsDef.some((t) => t[0] === s.cuTab) ? s.cuTab : 'parcours';
    const cuTabs = cuTabsDef.map(([id, label]) => Object.assign(pill(id === cuTab), { label, sel: id === cuTab ? 'true' : 'false', pick: () => this.setState({ cuTab: id }) }));
    let flatIdx = 0;
    const rooms = CU.rooms.map((r) => Object.assign({}, r, { works: r.works.map((w) => { const idx = flatIdx++; return Object.assign({}, w, { open: () => this.setState({ workIdx: idx }) }); }) }));
    const kinds = ['Tous', 'Musée', 'Patrimoine', 'Spectacle'];
    const cuKind = kinds.indexOf(s.cuKind) >= 0 ? s.cuKind : 'Tous';
    const votes = s.votes || {};
    const entries = CU.entries.map((e) => { const mine = !!votes[e.id]; return Object.assign({}, e, { n: e.base + (mine ? 1 : 0) }); });
    const topN = Math.max.apply(null, entries.map((e) => e.n));
    const cuf = Object.assign({ title: '', author: '', rights: false }, s.cuf || {});
    // Cadeau de réservation BE+ (t-shirt, sur demande) : la demande part dans la Messagerie de l'admin (table « messages »)
    const CVt = (window.CASA_VISITES && window.CASA_VISITES.culture) || {};
    const meCg = s.loggedIn ? { name: s.name || '', email: s.email || '' } : {};
    const cgf0 = Object.assign({ nom: meCg.name || '', email: meCg.email || '', date: '', ref: '', tshirt: 'BE+', taille: '', ok: false }, s.cgf || {});
    const cgSet = (k) => (e) => this.setState({ cgf: Object.assign({}, cgf0, { [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }), cgErr: '' });
    const cg = Object.assign({}, cgf0, {
      notSent: !s.cgSent, sent: !!s.cgSent, hasErr: !!s.cgErr, err: s.cgErr || '', sendLabel: s.cgBusy ? 'Envoi…' : 'Envoyer ma demande',
      onNom: cgSet('nom'), onEmail: cgSet('email'), onDate: cgSet('date'), onRef: cgSet('ref'), onOk: () => this.setState({ cgf: Object.assign({}, cgf0, { ok: !cgf0.ok }), cgErr: '' }),
      tailles: ['XS', 'S', 'M', 'L', 'XL', 'XXL'].map((t) => { const on = cgf0.taille === t; return Object.assign(pill(on), { label: t, on: on ? 'true' : 'false', pick: () => this.setState({ cgf: Object.assign({}, cgf0, { taille: t }), cgErr: '' }) }); }),
      close: () => this.setState({ cgLieu: null, cgSent: false, cgErr: '' }),
      send: () => {
        if (s.cgBusy) return;
        const f = cgf0, lieu = CU.venues.find((v) => v.name === s.cgLieu);
        const manque = !f.nom.trim() ? 'Indiquez votre nom.' : !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email.trim()) ? 'Indiquez une adresse e-mail valide.' : !f.date ? 'Indiquez la date de votre visite.' : !f.ref.trim() ? 'Indiquez votre numéro de réservation ou de billet.' : !f.taille ? 'Choisissez une taille.' : !f.ok ? 'Cochez la case d’accord pour envoyer la demande.' : '';
        if (manque || !lieu) { this.setState({ cgErr: manque || 'Lieu introuvable.' }); return; }
        const d = { source: 'Cadeau billetterie', nom: f.nom.trim(), email: f.email.trim(), telephone: '', ville: lieu.city, profil: 'Visiteur', sujet: 'Cadeau de réservation · ' + lieu.name,
          message: 'Demande de cadeau de réservation BE+\nLieu : ' + lieu.name + ' (' + lieu.city + ')' + (lieu.gest ? '\nGestionnaire : ' + lieu.gest : '') + '\nDate de la visite : ' + f.date.split('-').reverse().join('/') + '\nRéservation : ' + f.ref.trim() + '\nT-shirt : ' + (f.tshirt || 'BE+') + ', taille ' + f.taille,
          consentement: 'oui', page: location.href };
        const A = window.CasaAuth;
        if (!A || !A.saveLead) { this.setState({ cgErr: 'Envoi impossible pour le moment. Écrivez-nous depuis la page Contact.' }); return; }
        this.setState({ cgBusy: true, cgErr: '' });
        A.saveLead(d).then(() => this.setState({ cgBusy: false, cgSent: true, cgf: Object.assign({}, cgf0, { ref: '', date: '', ok: false }) }),
          () => this.setState({ cgBusy: false, cgErr: 'L’envoi n’a pas abouti. Vérifiez votre connexion et réessayez.' }));
      }
    });
    const cu = {
      tExpo: cuTab === 'expo', tParcours: cuTab === 'parcours', tLieux: cuTab === 'lieux', tConcours: cuTab === 'concours', rooms,
      pc: cuTab === 'parcours' ? this.parcoursVue(CU) : null,
      tCarnet: cuTab === 'carnet', cb: cuTab === 'carnet' ? this.carnetVue(CU) : null,
      kinds: kinds.map((k) => Object.assign(pill(k === cuKind), { label: k, pick: () => this.setState({ cuKind: k, cuCar: 0 }) })),
      cadeauTitre: CVt.cadeauTitre || 'Votre cadeau de réservation BE+', cadeauTexte: CVt.cadeauTexte || '', cg,
      venues: CU.venues.filter((v) => cuKind === 'Tous' || v.kind === cuKind).map((v) => Object.assign({}, v, { hasLink: !!v.placeId && X.places.some((p) => p.id === v.placeId), storyLabel: 'Le moment d’histoire',
        story: () => this.setState({ placeOpen: true, placeIdx: X.places.findIndex((p) => p.id === v.placeId) }),
        hasGest: !!v.gest,
        billetterie: v.billetterie || ('https://www.google.com/search?q=' + encodeURIComponent(v.name + ' ' + v.city + ' billetterie officielle')),
        billetLabel: v.billetterie ? 'Réserver ma visite' : 'Trouver la billetterie',
        formOn: s.cgLieu === v.name, cadeauOuvert: s.cgLieu === v.name ? 'true' : 'false',
        cadeau: () => this.setState({ cgLieu: s.cgLieu === v.name ? null : v.name, cgSent: false, cgErr: '', cgf: Object.assign({}, cgf0, { tshirt: 'BE+' }) }),
        tshirts: ['BE+'].concat(v.casaX ? ['Casa × ' + v.gest] : []).map((t) => { const on = (cgf0.tshirt || 'BE+') === t; return Object.assign(pill(on), { label: 'T-shirt ' + t, on: on ? 'true' : 'false', pick: () => this.setState({ cgf: Object.assign({}, cgf0, { tshirt: t }) }) }); }),
        map: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(v.name + ' ' + v.city),
        plan: () => this.planEvent('Visite : ' + v.name, this.nextSaturday(), '14:30', 'Culture', v.city) })),
      entries: entries.map((e) => { const mine = !!votes[e.id]; return { title: e.title, img: e.img, author: e.author, votes: String(e.n), isTop: e.n === topN, pressed: mine ? 'true' : 'false', aria: (mine ? 'Retirer mon vote pour ' : 'Voter pour ') + e.title,
        bg: mine ? 'var(--acc)' : 'var(--surface)', fg: mine ? 'var(--on-acc)' : 'var(--text)', border: mine ? 'var(--acc)' : 'var(--line-2)', fill: mine ? 'currentColor' : 'none',
        vote: () => { const nv = Object.assign({}, votes, { [e.id]: !mine }); this.setState({ votes: nv }); this.writeLS('cb-votes', nv); if (!mine) this.say('Merci pour votre vote'); } }; }),
      notSent: !s.cuSent, sent: !!s.cuSent,
      submit: () => { if (!cuf.title.trim() || !cuf.author.trim() || !cuf.rights) { this.say('Titre, nom et attestation requis'); return; } this.setState({ cuSent: true }); }
    };
    // Carrousel 3D « en verre » des lieux de culture (flèches, glisser, toucher une carte) : la carte du centre mène à sa fiche
    {
      const vs = cu.venues, n = vs.length, ci = n ? Math.max(0, Math.min(n - 1, s.cuCar || 0)) : 0;
      const pick = (i) => this.setState({ cuCar: Math.max(0, Math.min(n - 1, i)) });
      let x0 = null;
      cu.car = { has: n > 1, pos: n ? (ci + 1) + ' / ' + n : '', prev: () => pick(ci - 1), next: () => pick(ci + 1),
        prevOff: ci <= 0 ? 'true' : 'false', nextOff: ci >= n - 1 ? 'true' : 'false',
        down: (e) => { x0 = (e.touches ? e.touches[0] : e).clientX; },
        up: (e) => { if (x0 == null) return; const x = (e.changedTouches ? e.changedTouches[0] : e).clientX, dx = x - x0; x0 = null; if (Math.abs(dx) > 40) pick(ci + (dx < 0 ? 1 : -1)); },
        cards: vs.map((v, i) => { const d = i - ci, ad = Math.abs(d); const pl = v.placeId ? X.places.find((p) => p.id === v.placeId) : null;
          return { name: v.name, kind: v.kind, city: v.city, desc: v.desc, img: pl ? pl.img : '', hasImg: !!(pl && pl.img), noImg: !(pl && pl.img), lettre: v.name.replace(/^(L[ea]s?|L’|La|Le|Les)\s*/i, '').charAt(0).toUpperCase(),
            centre: d === 0 ? 'true' : 'false', hidden: ad > 2 ? 'true' : 'false',
            style: 'transform: translateX(calc(-50% + ' + (d * 58) + '%)) translateZ(' + (-ad * 120) + 'px) rotateY(' + (-Math.sign(d) * Math.min(ad, 2) * 24) + 'deg); z-index: ' + (10 - ad) + '; opacity: ' + (ad > 2 ? 0 : 1 - ad * .18),
            go: () => { if (d !== 0) { pick(i); return; } try { const el = document.getElementById('cu-ve-' + i); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (err) {} } }; }) };
      cu.venues.forEach((v, i) => { v.anchor = 'cu-ve-' + i; v.vedette = i === ci ? 'true' : 'false'; });
    }
    cuf.onTitle = (e) => this.setState({ cuf: Object.assign({}, cuf, { title: e.target.value }) });
    cuf.onAuthor = (e) => this.setState({ cuf: Object.assign({}, cuf, { author: e.target.value }) });
    cuf.onRights = () => this.setState({ cuf: Object.assign({}, cuf, { rights: !cuf.rights }) });
    const woRaw = s.workIdx != null ? CU.flat[s.workIdx] : null;
    const woN = CU.flat.length;
    const wo = Object.assign({}, woRaw || CU.flat[0], {
      prev: () => this.setState({ workIdx: (s.workIdx + woN - 1) % woN }), next: () => this.setState({ workIdx: (s.workIdx + 1) % woN }),
      hasAction: !!woRaw && ['poster', 'place', 'article', 'product'].indexOf(woRaw.kind) >= 0,
      actionLabel: woRaw ? ({ poster: 'Acheter l’affiche d’art', place: 'Garder ce lieu en fond d’écran', article: 'Lire l’article', product: 'Voir en boutique' })[woRaw.kind] || '' : '',
      action: () => { if (!woRaw) return; this.setState({ workIdx: null });
        if (woRaw.kind === 'poster') this.go('product', { productId: 'affiche', color: 0, size: null, qty: 1 });
        else if (woRaw.kind === 'place') { this.setState({ placeOverride: woRaw.placeId }); this.say(woRaw.title + ' en arrière-plan'); }
        else if (woRaw.kind === 'article') this.go('article', { articleId: woRaw.articleId });
        else if (woRaw.kind === 'product') this.go('product', { productId: woRaw.productId, color: 0, size: null, qty: 1 }); }
    });
    const oeuvre = Object.assign({}, CU.flat[now0.getDate() % woN], { open: () => this.setState({ workIdx: now0.getDate() % woN }) });
    const routeDuJour = CU.routes[now0.getDay() % Math.max(1, CU.routes.length)] || { name: 'Les Escales du Cotentin', sport: 'Marche' };
    const cultureHome = { route: routeDuJour.name, routeSport: routeDuJour.sport, venue: (CU.venues[now0.getDate() % Math.max(1, CU.venues.length)] || { name: '' }).name, open: () => this.go('culture', { cuTab: 'parcours' }), openVenues: () => this.go('culture', { cuTab: 'lieux' }) };

    // ---------- Mon quotidien : extensions ----------
    const P1 = this.priv();
    const members = P1.members || [];
    const memberById = (id) => members.find((m) => m.id === id) || members[0] || { name: 'Moi', color: '#0f2236' };
    const mFilter = s.pvMember || 'all';
    pv.agendaDays = pv.agendaDays.map((d) => Object.assign({}, d)); // copie
    const evWho = (e) => e.who || 'me';
    const upcoming2 = P1.events.concat(s.reminders.map((id) => allM.find((m) => m.id === id)).filter((m) => m && m.date).map((m) => ({ id: 'r-' + m.id, title: cbNomEquipe(m.home, m.sport) + ' – ' + cbNomEquipe(m.away, m.sport), date: m.date, time: m.time, cat: 'Match', reminder: true, who: 'me' })))
      .filter((e) => e.date >= tIso && (mFilter === 'all' || evWho(e) === mFilter)).sort((a, b) => (a.date + a.time < b.date + b.time ? -1 : 1));
    const byDay2 = {}; upcoming2.forEach((e) => { (byDay2[e.date] = byDay2[e.date] || []).push(e); });
    pv.agendaDays = Object.keys(byDay2).sort().slice(0, 14).map((d) => ({ label: d === tIso ? 'Aujourd’hui · ' + fmtDay(d) : d === this.addDays(1) ? 'Demain · ' + fmtDay(d) : fmtDay(d),
      items: byDay2[d].map((e) => Object.assign(evV(e), { who: members.length > 1 ? ' · ' + memberById(evWho(e)).name : '', color: memberById(evWho(e)).color })) }));
    pv.agendaEmpty = pv.agendaDays.length === 0;
    pv.memberFilter = [{ id: 'all', name: 'Tout le monde', color: 'var(--acc)' }].concat(members).map((m) => Object.assign(pill(m.id === mFilter), { label: m.name, dot: m.color, pick: () => this.setState({ pvMember: m.id }) }));
    pv.memberOpts = members.map((m) => ({ v: m.id, l: m.name }));
    pfm.evWho = (s.pf && s.pf.evWho) || 'me';
    pfm.onEvWho = (e) => this.setState({ pf: Object.assign({}, pfm, { evWho: e.target.value }) });
    pv.addEvent = () => { if (!pfm.evTitle.trim() || !pfm.evDate) { this.say('Indiquez un titre et une date'); return; } this.setPriv({ events: P1.events.concat([{ id: nid(), title: pfm.evTitle.trim(), date: pfm.evDate, time: pfm.evTime, cat: pfm.evCat, place: pfm.evPlace.trim(), who: pfm.evWho }]) }); this.setState({ pf: Object.assign({}, pfm, { evTitle: '', evPlace: '' }) }); this.say('Ajouté à votre agenda'); };
    pv.members = members.map((m) => { const nx = P1.events.filter((e) => evWho(e) === m.id && e.date >= tIso).sort((a, b) => (a.date + a.time < b.date + b.time ? -1 : 1))[0];
      return { name: m.name, role: m.role, color: m.color, initial: m.name.trim()[0].toUpperCase(), next: nx ? 'Prochain : ' + fmtDay(nx.date) + ' · ' + nx.time + ' · ' + nx.title : 'Aucun événement à venir', canRemove: m.id !== 'me',
        agenda: () => this.setState({ pvTab: 'agenda', pvMember: m.id }), remove: () => this.setPriv({ members: members.filter((x) => x.id !== m.id) }) }; });
    const PAL = ['#2e9e6b', '#6aa6c8', '#b07acc', '#d0473e', '#e8a830', '#3a4a78'];
    pfm.mName = (s.pf && s.pf.mName) || ''; pfm.mRole = (s.pf && s.pf.mRole) || '';
    pfm.onMName = setPf('mName'); pfm.onMRole = setPf('mRole');
    pv.addMember = () => { if (!pfm.mName.trim()) { this.say('Prénom requis'); return; } this.setPriv({ members: members.concat([{ id: nid(), name: pfm.mName.trim(), role: pfm.mRole.trim(), color: PAL[members.length % PAL.length] }]) }); this.setState({ pf: Object.assign({}, pfm, { mName: '', mRole: '' }) }); this.say('Membre ajouté'); };
    // repas
    const meals = P1.meals || {};
    const sportDays = new Set(P1.events.filter((e) => e.cat === 'Sport' || e.cat === 'Match').map((e) => e.date).concat(s.reminders.map((id) => (allM.find((m) => m.id === id) || {}).date)));
    const setMeal = (iso, k, v) => this.setPriv({ meals: Object.assign({}, meals, { [iso]: Object.assign({}, meals[iso] || {}, { [k]: v }) }) });
    pv.meals = [0, 1, 2, 3, 4, 5, 6].map((i) => { const iso = this.addDays(i); const m = meals[iso] || {}; return { day: i === 0 ? 'Aujourd’hui' : fmtDay(iso), lunch: m.lunch || '', dinner: m.dinner || '', color: i === 0 ? 'var(--gold-text)' : 'var(--text)', hasTag: sportDays.has(iso), tag: 'Jour de sport',
      onLunch: (e) => setMeal(iso, 'lunch', e.target.value), onDinner: (e) => setMeal(iso, 'dinner', e.target.value) }; });
    pv.todayLunch = (meals[tIso] || {}).lunch || 'Rien de prévu'; pv.todayDinner = (meals[tIso] || {}).dinner || 'Rien de prévu';
    pv.mealIdeas = ['Pâtes complètes au poulet', 'Riz, saumon et légumes', 'Omelette et patates douces', 'Soupe de légumes et pain complet', 'Quinoa, pois chiches et feta', 'Bowl de riz, œufs et avocat'].map((label) => ({ label,
      pick: () => { const free = [0, 1, 2, 3, 4, 5, 6].map((i) => this.addDays(i)).find((iso) => !(meals[iso] || {}).dinner); if (!free) { this.say('Tous les soirs sont déjà prévus'); return; } setMeal(free, 'dinner', label); this.say('Placé ' + (free === tIso ? 'ce soir' : 'le ' + fmtDay(free))); } }));
    const ING = [['pâte', 'Pâtes'], ['poulet', 'Poulet'], ['riz', 'Riz'], ['saumon', 'Saumon'], ['légume', 'Légumes de saison'], ['omelette', 'Œufs'], ['œuf', 'Œufs'], ['patate', 'Patates douces'], ['soupe', 'Légumes pour la soupe'], ['pain', 'Pain complet'], ['quinoa', 'Quinoa'], ['pois chiche', 'Pois chiches'], ['feta', 'Feta'], ['avocat', 'Avocats'], ['salade', 'Salade'], ['poisson', 'Poisson'], ['fromage', 'Fromage'], ['yaourt', 'Yaourts'], ['fruit', 'Fruits']];
    pv.mealsToList = () => { const txt = Object.keys(meals).filter((d) => d >= tIso && d <= this.addDays(6)).map((d) => ((meals[d].lunch || '') + ' ' + (meals[d].dinner || '')).toLowerCase()).join(' ');
      const need = []; ING.forEach(([k, v]) => { if (txt.includes(k) && need.indexOf(v) < 0) need.push(v); });
      const have = new Set(P1.lists.courses.map((x) => x.text.toLowerCase()));
      const add = need.filter((v) => !have.has(v.toLowerCase()));
      if (!add.length) { this.say(need.length ? 'Tout est déjà sur votre liste' : 'Aucun ingrédient reconnu'); return; }
      this.setPriv({ lists: Object.assign({}, P1.lists, { courses: P1.lists.courses.concat(add.map((t) => ({ id: nid(), text: t, done: false }))) }) }); this.say(add.length + ' ingrédient(s) ajouté(s) aux courses'); };
    // habitudes
    const habits = P1.habits || [];
    const last7 = [6, 5, 4, 3, 2, 1, 0].map((i) => this.addDays(-i));
    pv.habitDays = last7.map((iso) => { const dd = pd(iso); return { l: DOW[dd.getDay()].slice(0, 2) + ' ' + dd.getDate(), color: iso === tIso ? 'var(--gold-text)' : 'var(--muted)' }; });
    const toggleHabit = (h, iso) => this.setPriv({ habits: habits.map((x) => x.id === h.id ? Object.assign({}, x, { log: Object.assign({}, x.log, { [iso]: !(x.log || {})[iso] }) }) : x) });
    const streakOf = (h) => { let n = 0; let i = (h.log || {})[tIso] ? 0 : 1; while ((h.log || {})[this.addDays(-i)]) { n++; i++; } return n; };
    pv.habits = habits.map((h) => ({ name: h.name, streak: String(streakOf(h)), remove: () => this.setPriv({ habits: habits.filter((x) => x.id !== h.id) }),
      cells: last7.map((iso) => { const on = !!(h.log || {})[iso]; return { mark: on ? '✓' : '', pressed: on ? 'true' : 'false', aria: h.name + ' le ' + fmtDay(iso), bg: on ? 'var(--acc)' : 'var(--surface)', border: on ? 'var(--acc)' : 'var(--line-2)', toggle: () => toggleHabit(h, iso) }; }) }));
    pv.habitsToday = habits.slice(0, 4).map((h) => { const on = !!(h.log || {})[tIso]; return { name: h.name, mark: on ? '✓' : '', bg: on ? 'var(--acc)' : 'transparent', border: on ? 'var(--acc)' : 'var(--line-2)', toggle: () => toggleHabit(h, tIso) }; });
    pfm.habit = (s.pf && s.pf.habit) || ''; pfm.onHabit = setPf('habit');
    pv.addHabit = () => { if (!pfm.habit.trim()) return; this.setPriv({ habits: habits.concat([{ id: nid(), name: pfm.habit.trim(), log: {} }]) }); this.setState({ pf: Object.assign({}, pfm, { habit: '' }) }); };
    // rappels récurrents
    const recurs = P1.recurs || [];
    const DOWN = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
    const recV = (r) => { const occ = this.recurNext(r, tIso); const done = !!(r.done || {})[occ]; const nextShown = done ? this.recurNext(r, this.isoOf(new Date(new Date(occ + 'T00:00:00').getTime() + 86400000))) : occ;
      return { title: r.title, freq: r.freq === 'day' ? 'Chaque jour' : r.freq === 'week' ? 'Chaque ' + DOWN[+r.dow] : 'Le ' + r.dom + ' de chaque mois', next: nextShown === tIso ? 'aujourd’hui' : fmtDay(nextShown), isToday: occ === tIso && !done,
        mark: done ? '✓' : '', pressed: done ? 'true' : 'false', aria: (done ? 'Annuler : ' : 'Marquer comme fait : ') + r.title, bg: done ? 'var(--acc)' : 'transparent', border: done ? 'var(--acc)' : 'var(--line-2)', deco: done ? 'line-through' : 'none', op: done ? '.65' : '1', occ,
        toggle: () => this.setPriv({ recurs: recurs.map((x) => x.id === r.id ? Object.assign({}, x, { done: Object.assign({}, x.done, { [occ]: !done }) }) : x) }), remove: () => this.setPriv({ recurs: recurs.filter((x) => x.id !== r.id) }) }; };
    pv.recurs = recurs.map(recV).sort((a, b) => (a.occ < b.occ ? -1 : 1));
    pv.recursToday = pv.recurs.filter((r) => r.occ === tIso);
    pv.noRecursToday = pv.recursToday.length === 0;
    ['rTitle', 'rFreq', 'rDow', 'rDom'].forEach((k) => { pfm[k] = (s.pf && s.pf[k]) || ({ rTitle: '', rFreq: 'week', rDow: '1', rDom: '5' })[k]; pfm['on' + k[0].toUpperCase() + k.slice(1)] = setPf(k); });
    pv.rIsWeek = pfm.rFreq === 'week'; pv.rIsMonth = pfm.rFreq === 'month';
    pv.addRecur = () => { if (!pfm.rTitle.trim()) { this.say('Indiquez le rappel'); return; } this.setPriv({ recurs: recurs.concat([{ id: nid(), title: pfm.rTitle.trim(), freq: pfm.rFreq, dow: +pfm.rDow, dom: Math.min(28, Math.max(1, +pfm.rDom || 1)), done: {} }]) }); this.setState({ pf: Object.assign({}, pfm, { rTitle: '' }) }); this.say('Rappel ajouté'); };
    pv.goRappels = () => this.setState({ pvTab: 'rappels' }); pv.goRepas = () => this.setState({ pvTab: 'repas' }); pv.goHabitudes = () => this.setState({ pvTab: 'habitudes' });
    // minuteur
    const fmtS = (n) => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
    const phaseInfo = { ready: ['Prêt', 'var(--gold-on-inv)'], work: ['Effort', '#4fd1a6'], rest: ['Récupération', '#6aa6c8'], done: ['Terminé', 'var(--gold-on-inv)'] }[s.tmPhase] || ['Prêt', 'var(--gold-on-inv)'];
    const phaseLen = s.tmPhase === 'rest' ? s.tmRest : s.tmWork;
    const setTm = (k, min) => (e) => { const v = Math.max(min, parseInt(e.target.value, 10) || min); const patch = { [k]: v }; if (!s.tmRunning && s.tmPhase === 'ready' && k === 'tmWork') patch.tmLeft = v; this.setState(patch); };
    const tm = { phase: phaseInfo[0], phaseColor: phaseInfo[1], display: fmtS(s.tmPhase === 'ready' ? s.tmWork : s.tmLeft), round: String(s.tmRound), rounds: String(s.tmRounds), work: String(s.tmWork), rest: String(s.tmRest),
      pct: s.tmPhase === 'ready' ? '0%' : s.tmPhase === 'done' ? '100%' : Math.round((1 - s.tmLeft / Math.max(1, phaseLen)) * 100) + '%',
      toggleLabel: s.tmRunning ? 'Pause' : s.tmPhase === 'ready' || s.tmPhase === 'done' ? 'Démarrer' : 'Reprendre', toggle: () => (s.tmRunning ? this.tmPause() : this.tmStart()), reset: () => this.tmReset(),
      total: fmtS(s.tmWork * s.tmRounds + s.tmRest * Math.max(0, s.tmRounds - 1)),
      onWork: setTm('tmWork', 5), onRest: setTm('tmRest', 0), onRounds: setTm('tmRounds', 1),
      presets: [['30/30 × 10', 30, 30, 10], ['Tabata 20/10 × 8', 20, 10, 8], ['Côtes 60/90 × 6', 60, 90, 6]].map(([label, w, r, n]) => ({ label, pick: () => { clearInterval(this._tmI); this.setState({ tmWork: w, tmRest: r, tmRounds: n, tmRunning: false, tmPhase: 'ready', tmLeft: w, tmRound: 1 }); } })) };
    // navigation groupée
    const PVI = { jour: 'M12 3v2M12 19v2M5 12H3M21 12h-2M7 7l-1.4-1.4M17 7l1.4-1.4M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0', agenda: 'M4 5h16v15H4z M4 9h16 M8 3v4 M16 3v4', rappels: 'M12 8v5l3 2 M5 3L2 6 M19 3l3 3 M12 21a8 8 0 1 0 0-16a8 8 0 0 0 0 16z', famille: 'M9 11a3 3 0 1 0 0-6a3 3 0 0 0 0 6z M17 11a2.5 2.5 0 1 0 0-5 M3 20c.8-3.5 3.2-5 6-5s5.2 1.5 6 5 M16 15c2.6 0 4.4 1.4 5 4',
      listes: 'M9 6h11 M9 12h11 M9 18h11 M4 6h.01 M4 12h.01 M4 18h.01', repas: 'M7 3v8 M5 3v4a2 2 0 0 0 4 0V3 M7 11v10 M17 3c-2 2-2 6 0 8v10', notes: 'M5 4h14v16H5z M8 9h8 M8 13h8 M8 17h5', budget: 'M3 7h18v12H3z M3 11h18 M7 15h3', docs: 'M6 3h8l4 4v14H6z M14 3v4h4',
      activite: 'M3 12h4l3-8 4 16 3-8h4', minuteur: 'M10 2h4 M12 14l3-3 M12 22a8 8 0 1 0 0-16a8 8 0 0 0 0 16z', habitudes: 'M4 12l5 5L20 6', victoire: 'M8 21h8 M12 17v4 M7 4h10v5a5 5 0 0 1-10 0z M7 6H4v1a3 3 0 0 0 3 3 M17 6h3v1a3 3 0 0 1-3 3', covoit: 'M5 16l1.5-5h11L19 16 M4 16h16v3H4z M7 19v2 M17 19v2 M7.5 13.5h.01 M16.5 13.5h.01', contacts: 'M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2z M12 11a2.5 2.5 0 1 0 0-5 M8.5 15c.6-1.8 2-2.6 3.5-2.6s2.9.8 3.5 2.6' };
    const PVL = { jour: 'Ma journée', victoire: 'Victoire du jour', agenda: 'Agenda', listes: 'Listes', activite: 'Activité', budget: 'Budget sport' };
    const pvTab2 = PVL[s.pvTab] ? s.pvTab : 'jour';
    ['tRepas', 'tHabitudes', 'tRappels', 'tMinuteur', 'tFamille', 'tNotes', 'tDocs', 'tContacts', 'tCovoit'].forEach((k) => { pv[k] = false; });
    Object.keys(PVL).forEach((k) => { pv['t' + k[0].toUpperCase() + k.slice(1)] = pvTab2 === k; });
    const badges = { listes: todoLeft };
    // L'essentiel : 6 outils seulement (les autres données restent gardées sur l'appareil, simplement plus affichées)
    const pvGroups = [['Ma semaine', ['jour', 'victoire', 'agenda', 'listes']], ['Mon sport', ['activite', 'budget']]]
      .map(([label, ids]) => ({ label, tabs: ids.map((id) => ({ label: PVL[id], ico: PVI[id], cur: id === pvTab2 ? 'page' : 'false', bg: id === pvTab2 ? 'var(--inv-bg)' : 'transparent', fg: id === pvTab2 ? 'var(--on-inv)' : 'var(--text)', hasBadge: !!badges[id], badge: String(badges[id] || 0), pick: () => this.setState({ pvTab: id }) })) }));
    const pvTitle = PVL[pvTab2];

    // ---------- Victoire de la journée : 3 étapes (physique, mentale, spirituelle) ----------
    // Une victoire par étape suffit. Gardé sur l'appareil, comme le reste de Mon quotidien (P.wins[date]).
    const WIN_STEPS = [
      { id: 'physique', n: '1', titre: 'Victoire physique', dek: 'Bouger, même un peu.', ico: 'M6 7v10 M18 7v10 M3 10v4 M21 10v4 M6 12h12', ph: '5 km, 30 min, séance haut du corps…',
        choix: [['course', 'Course'], ['marche', 'Marche'], ['entrainement', 'Entraînement']] },
      { id: 'mentale', n: '2', titre: 'Victoire mentale', dek: 'Nourrir la tête.', ico: 'M9 18h6 M10 21h4 M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z', ph: '20 pages, un dessin, une leçon…',
        choix: [['lecture', 'Lecture'], ['creation', 'Création'], ['apprentissage', 'Apprentissage']] },
      { id: 'spirituelle', n: '3', titre: 'Victoire spirituelle', dek: 'Prendre un temps pour soi.', ico: 'M12 3c2 3 4 4.5 4 8a4 4 0 0 1-8 0c0-3.5 2-5 4-8z M5 21h14', ph: '10 min, une gratitude, une pensée…',
        choix: [['priere', 'Prière'], ['meditation', 'Méditation'], ['journal', 'Écriture du journal']] }
    ];
    const wins = P1.wins || {};
    const winOf = (iso) => wins[iso] || {};
    const winCount = (iso) => WIN_STEPS.filter((st) => winOf(iso)[st.id]).length;
    const setWin = (patch) => this.setPriv({ wins: Object.assign({}, wins, { [tIso]: Object.assign({}, winOf(tIso), patch) }) });
    const wToday = winOf(tIso);
    const wN = winCount(tIso);
    const wCur = WIN_STEPS.findIndex((st) => !wToday[st.id]);
    const wStreak = (() => { let n = 0; let i = wN === 3 ? 0 : 1; while (winCount(this.addDays(-i)) === 3) { n++; i++; } return n; })();
    const wTotal = Object.keys(wins).filter((iso) => winCount(iso) === 3).length;
    const wNotes = wToday.notes || {};
    pv.win = {
      n: String(wN), done: wN === 3, notDone: wN < 3,
      titre: wN === 3 ? 'Victoire de la journée remportée' : wN === 0 ? 'Trois étapes pour gagner votre journée' : 'Encore ' + (3 - wN) + ' étape' + (3 - wN > 1 ? 's' : '') + ' pour gagner la journée',
      sub: wN === 3 ? 'Physique, mentale et spirituelle : les trois sont cochées. Bravo, à demain.' : 'Une activité par étape suffit. Touchez celle que vous avez faite aujourd’hui.',
      streak: wStreak ? wStreak + ' jour' + (wStreak > 1 ? 's' : '') + ' de suite' : 'Première série à lancer', total: String(wTotal),
      segs: WIN_STEPS.map((st) => ({ bg: wToday[st.id] ? 'var(--sun, #f2b33d)' : 'var(--line-2)' })),
      steps: WIN_STEPS.map((st, i) => {
        const pick = wToday[st.id] || '';
        const ok = !!pick;
        return { n: st.n, titre: st.titre, dek: st.dek, ico: st.ico, ok, okCls: ok ? 'is-ok' : '', mark: ok ? '✓' : st.n, cur: i === wCur ? 'is-cur' : '', etat: ok ? 'Gagnée · ' + st.choix.find((c) => c[0] === pick)[1] : i === wCur ? 'À faire maintenant' : 'À faire',
          choix: st.choix.map(([id, label]) => ({ label, pressed: pick === id ? 'true' : 'false', cls: pick === id ? 'is-on' : '',
            pick: () => { const pa = { [st.id]: pick === id ? '' : id }; setWin(pa); if (pick !== id && winCount(tIso) + (ok ? 0 : 1) === 3) this.say('Victoire de la journée remportée'); } })),
          note: wNotes[st.id] || '', ph: st.ph, aria: 'Précision pour la ' + st.titre.toLowerCase(),
          onNote: (e) => setWin({ notes: Object.assign({}, wNotes, { [st.id]: String(e.target.value || '').slice(0, 140) }) }) };
      }),
      hist: last7.map((iso) => { const dd = pd(iso); const w = winOf(iso); return { l: DOW[dd.getDay()].slice(0, 2) + ' ' + dd.getDate(), today: iso === tIso ? 'is-today' : '', full: winCount(iso) === 3 ? 'is-full' : '',
        aria: fmtDay(iso) + ' : ' + winCount(iso) + ' victoire(s) sur 3', dots: WIN_STEPS.map((st) => ({ cls: w[st.id] ? 'is-on' : '' })) }; }),
      reset: () => { const c = Object.assign({}, wins); delete c[tIso]; this.setPriv({ wins: c }); this.say('Journée remise à zéro'); },
      go: () => this.setState({ pvTab: 'victoire' })
    };
    // ---------- Club House ----------
    const CHD = this.chData();
    const chState = CHD;
    const saveCh = (patch) => { const v = Object.assign({}, this.chData(), patch); this._ch = v; this.writeLS('cb-clubhouse-v3', v); this.setState({ chRev: (s.chRev || 0) + 1 }); };
    const needLogin = () => { if (!s.loggedIn) { this.setState({ loginOpen: true, linkSent: false }); this.say('Connectez-vous pour participer au Club House'); return true; } return false; };
    const meName = s.role === 'admin' ? (s.name.trim() || 'Administrateur principal') : s.role === 'writer' ? (s.name.trim() || 'Rédaction') : (s.name.trim() || (s.email ? s.email.split('@')[0] : 'Vous'));
    const myPosts = chState.posts.filter((p) => p.mine).length;
    const myComments = chState.posts.reduce((a, p) => a + p.comments.filter((c) => c.mine).length, 0);
    const myAds = chState.ads.filter((a) => a.mine).length;
    const myRsvp = Object.keys(chState.rsvp || {}).filter((k) => chState.rsvp[k]).length;
    const myCulture = Object.keys(s.votes || {}).filter((k) => s.votes[k]).length;
    const myPronos = Object.keys(s.pronos || {}).length;
    const P2 = this.priv();
    const myRides = s.loggedIn ? P2.rides.filter((r) => r.mine || r.joined).length : 0;
    const pts = s.loggedIn ? myPronos * 10 + (chState.pollVote != null ? 5 : 0) + myCulture * 2 + s.orders.length * 50 + myPosts * 5 + myComments * 2 + myRsvp * 10 + myAds * 5 + myRides * 5 + (s.subs.casab ? 100 : 0) : 0;
    const LV = [['Supporter', 0, '#9aa6b4'], ['Fidèle', 100, '#6aa6c8'], ['Ultra', 250, '#e8a830'], ['Légende', 500, '#d0473e']];
    const lvIdx = LV.reduce((a, l, i) => (pts >= l[1] ? i : a), 0);
    const nextLv = LV[lvIdx + 1];
    const hash = [...this.profileKey()].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
    const qr = [];
    for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) { const finder = (x < 3 && y < 3) || (x > 5 && y < 3) || (x < 3 && y > 5); const on = finder ? !(x % 6 === 1 && y % 6 === 1) : ((hash >> ((x * 9 + y) % 29)) & 1) === 1; qr.push({ c: on ? (s.cardColor === 'noir' ? '#0b0b0b' : '#141a21') : 'transparent' }); }
    const BADGES = [['Premier prono', 'Pronostiquer un match du Terrain', myPronos > 0], ['Plume', 'Publier au Club House', myPosts > 0], ['Tribune', 'Participer à un événement', myRsvp > 0], ['Œil de lynx', 'Voter au concours photo', myCulture > 0], ['Entraide', 'Annonce ou covoiturage', myAds + myRides > 0], ['Abonné', 'Être abonné BE+', !!s.subs.casab]];
    // Album à vignettes : chaque geste réel du supporter colle une vignette, et chaque club suivi a la sienne
    const ALBUM = BADGES.concat([['Mon club', 'Suivre un club', s.follows.length > 0], ['Fan', 'Suivre un joueur', s.followPlayers.length > 0], ['Lecteur', 'Garder un récit dans ses favoris', s.saved.length > 0],
      ['Auditeur', 'Écouter la radio du terrain', (+this.readLS('cb-radio-n', 0) || 0) > 0 || !!s.radioT], ['Rappel', 'Activer un rappel de match', s.reminders.length > 0], ['Maillot', 'Commander à la boutique', s.orders.length > 0]]);
    const albumClubs = s.follows.map((id) => clubById(id)).filter(Boolean).map((c) => ({ num: 'C', name: c.name, how: [c.sport, c.city].filter(Boolean).join(' · '), ok: true, isClub: true, logo: c.logo || '', hasLogo: !!c.logo, noLogo: !c.logo, ini: initials(c.name), open: () => this.go('club', { clubId: c.id, clubTab: 'articles' }) }));
    const albumV = (() => {
      const v = ALBUM.map(([name, how, ok], i) => ({ num: String(i + 1).padStart(2, '0'), name, how, ok, isClub: false, ini: name.split(/[\s’']+/).map((w) => w.charAt(0)).join('').slice(0, 2).toUpperCase(), hasLogo: false, noLogo: true, logo: '', open: () => {} }));
      const all = v.concat(albumClubs).map((x) => Object.assign(x, { cls: x.ok ? 'is-ok' : 'is-vide', status: x.ok ? (x.isClub ? 'Club suivi' : 'Collée') : 'À gagner' }));
      const n = v.filter((x) => x.ok).length;
      return { items: all, n: String(n), total: String(v.length), pct: Math.round(n / v.length * 100) + '%', clubs: String(albumClubs.length), hasClubs: albumClubs.length > 0 };
    })();
    const authU = window.CasaAuth && window.CasaAuth.user;
    const memberNo = s.loggedIn ? cbMemberNo(authU ? authU.id : hash.toString(16).padStart(10, '0')) : '';
    const memberQr = memberNo ? cbQr(cbSiteUrl() + '?membre=' + memberNo) : null;
    const chMe = { name: s.loggedIn ? meName : 'Visiteur', points: String(pts), level: LV[lvIdx][0], number: memberNo || 'Connectez-vous',
      hasQr: !!memberQr, noQr: !memberQr, qrD: memberQr ? memberQr.d : '', qrVb: memberQr ? memberQr.vb : '0 0 1 1',
      qrBig: !!s.qrBig && !!memberQr, openQr: () => { if (window.CasaAvantages) window.CasaAvantages.ouvrirCarte(() => this.setState({ qrBig: true })); else this.setState({ qrBig: true }); }, closeQr: () => this.setState({ qrBig: false }),
      pct: nextLv ? Math.round((pts - LV[lvIdx][1]) / (nextLv[1] - LV[lvIdx][1]) * 100) + '%' : '100%',
      toNext: !s.loggedIn ? 'Connectez-vous pour cumuler des points' : nextLv ? 'Encore ' + (nextLv[1] - pts) + ' pts pour le niveau ' + nextLv[0] : 'Niveau maximal atteint', qr,
      badges: BADGES.map(([name, how, ok]) => ({ name, how, status: ok ? 'Obtenu' : 'À débloquer', stColor: ok ? 'var(--success)' : 'var(--muted)', border: ok ? 'var(--acc)' : 'var(--line)', op: ok ? '1' : '.7' })),
      album: albumV,
      perks: X.partners.map((p) => { const claimed = s.claimed.indexOf(p.id) >= 0; return { name: p.name, id: p.id, hasLogo: !!p.logo, logo: p.logo || '', logoFond: p.logoFond || '#fff', perk: p.perk, status: claimed ? 'Activé' : s.subs.casab ? 'Disponible' : 'Avec BE+', stColor: claimed ? 'var(--success)' : 'var(--gold-text)', open: () => this.setState({ partnerId: p.id }) }; }) };
    // Club House épuré : trois onglets. Les événements se résument au « prochain rendez-vous » du fil, et les points à la carte membre (le classement n'est plus affiché)
    // Discussions (js/discussions.js, supabase/discussions.sql) : le chat entre amis, groupes ouverts ou à huis clos, conversations privées
    const DC = typeof CasaDiscussions !== 'undefined' ? CasaDiscussions.vals(this, { V: s.view, memberNo }) : { badge: 0, hasBadge: false, badgeTxt: '0' };
    const chTabsDef = [['fil', 'Le fil'], ['discussions', DC.hasBadge ? 'Discussions · ' + DC.badgeTxt : 'Discussions'], ['annonces', 'Entraide']]; // « Ma carte » a sa propre page (#/carte), dans le menu Plus
    const chTab = chTabsDef.some((t) => t[0] === s.chTab) ? s.chTab : 'fil';
    const chTabs = chTabsDef.map(([id, label]) => Object.assign(pill(id === chTab), { label, sel: id === chTab ? 'true' : 'false', pick: () => { this.setState({ chTab: id }); } }));
    const ROOMS = ['Général', 'Football', 'Basket', 'Water-polo', 'Trail & course'];
    const room = ['Tous'].concat(ROOMS).indexOf(s.chRoom) >= 0 ? s.chRoom : 'Tous';
    const PCOL = ['#2e9e6b', '#6aa6c8', '#b07acc', '#d0473e', '#e8a830', '#3a4a78', '#8a4b2a'];
    const chf = Object.assign({ text: '', room: 'Général', comment: '', adType: 'Propose', adCat: 'Matériel', adTitle: '', adText: '', adWhere: '' }, s.chf || {});
    ['text', 'room', 'comment', 'adType', 'adCat', 'adTitle', 'adText', 'adWhere'].forEach((k) => { chf['on' + k[0].toUpperCase() + k.slice(1)] = (e) => this.setState({ chf: Object.assign({}, chf, { [k]: e.target.value }) }); });
    chf.left = String(500 - chf.text.length);
    const arts = this.allArticles();
    const updPost = (id, fn) => saveCh({ posts: chState.posts.map((p) => (p.id === id ? fn(p) : p)) });
    const chPosts = chState.posts.filter((p) => room === 'Tous' || p.room === room).map((p, i) => { const a = p.articleId ? arts.find((x) => x.id === p.articleId) : null; const open = !!(s.chOpen || {})[p.id];
      return { author: p.author, initial: p.author.trim()[0].toUpperCase(), color: p.staff ? '#0f2236' : PCOL[[...p.author].reduce((x, c) => x + c.charCodeAt(0), 0) % PCOL.length], isStaff: !!p.staff, room: p.room, time: p.time, text: p.text, mine: !!p.mine,
        hasLink: !!a, linkImg: a ? a.img : '', linkTag: a ? a.tag : '', linkTitle: a ? a.title : '', openLink: () => a && this.go('article', { articleId: a.id }),
        likes: String(p.likes + (p.liked ? 1 : 0)), likePressed: p.liked ? 'true' : 'false', likeBg: p.liked ? 'var(--acc)' : 'var(--surface)', likeFg: p.liked ? 'var(--on-acc)' : 'var(--text)', likeBorder: p.liked ? 'var(--acc)' : 'var(--line-2)', likeFill: p.liked ? 'currentColor' : 'none',
        like: () => { if (needLogin()) return; updPost(p.id, (q) => Object.assign({}, q, { liked: !q.liked })); },
        commentsLabel: p.comments.length ? p.comments.length + ' commentaire' + (p.comments.length > 1 ? 's' : '') : 'Commenter', open, comments: p.comments,
        toggleComments: () => this.setState({ chOpen: Object.assign({}, s.chOpen, { [p.id]: !open }) }),
        comment: () => { if (needLogin() || !chf.comment.trim()) return; updPost(p.id, (q) => Object.assign({}, q, { comments: q.comments.concat([{ author: meName, text: chf.comment.trim(), mine: true }]) })); this.setState({ chf: Object.assign({}, chf, { comment: '' }) }); this.say('Commentaire publié · +2 pts'); },
        remove: () => saveCh({ posts: chState.posts.filter((q) => q.id !== p.id) }) }; });
    // Sondage : contenus/clubhouse.js (modifiable dans l'espace administrateur) ; le vote est mémorisé par question
    const SD = (window.CASA_CLUBHOUSE || {}).sondage || {};
    const poll = { q: SD.question || '', opts: (SD.options || []).filter(Boolean).map((t) => ({ t: String(t), v: 0 })) };
    if (chState.pollQ !== poll.q && chState.pollVote != null) chState.pollVote = null;
    const pollTotal = poll.opts.reduce((a, o, i) => a + o.v + (chState.pollVote === i ? 1 : 0), 0);
    const pollV = { has: !!(poll.q && poll.opts.length), q: poll.q, total: String(pollTotal), opts: poll.opts.map((o, i) => { const v = o.v + (chState.pollVote === i ? 1 : 0); const pc = pollTotal ? Math.round(v / pollTotal * 100) : 0; const mine = chState.pollVote === i;
      return { t: o.t, pct: pc + ' %', w: pc + '%', bar: mine ? 'var(--acc)' : 'var(--line-2)', border: mine ? 'var(--acc)' : 'var(--line)', pressed: mine ? 'true' : 'false',
        vote: () => { if (needLogin()) return; saveCh({ pollVote: mine ? null : i, pollQ: poll.q }); if (!mine) this.say('Vote enregistré · +5 pts'); } }; }) };
    const evDate = (iso) => { const d = pd(iso); return { dow: DOW[d.getDay()], day: String(d.getDate()), mon: MONTHS[d.getMonth()] }; };
    const chEvents = chState.events.slice().sort((a, b) => (a.date < b.date ? -1 : 1)).map((e) => { const going = !!(chState.rsvp || {})[e.id];
      return Object.assign({}, e, evDate(e.date), { going: String(e.going + (going ? 1 : 0)), btnLabel: going ? 'J’y vais ✓' : 'J’y vais', btnBg: going ? 'var(--inv-bg)' : 'var(--surface)', btnFg: going ? 'var(--on-inv)' : 'var(--ink)',
        rsvp: () => { if (needLogin()) return; saveCh({ rsvp: Object.assign({}, chState.rsvp, { [e.id]: !going }) });
          if (!going) { const PP = this.priv(); this.setPriv({ events: PP.events.concat([{ id: 'ch-' + e.id, title: e.title, date: e.date, time: e.time, cat: 'Club', place: e.place, who: 'me' }]) }); this.say('Inscrit · ajouté à votre agenda · +10 pts'); }
          else { const PP = this.priv(); this.setPriv({ events: PP.events.filter((x) => x.id !== 'ch-' + e.id) }); } } }); });
    const nextEv = chEvents[0] || { title: '—', date: tIso, time: '', place: '' };
    const AD_CATS = ['Tout', 'Matériel', 'Bénévolat', 'Joueurs', 'Stages', 'Covoiturage'];
    const adCat = AD_CATS.indexOf(s.chAdCat) >= 0 ? s.chAdCat : 'Tout';
    const TYPE_C = { Propose: ['var(--surface-2)', 'var(--success)'], Recherche: ['var(--note-bg)', 'var(--note-fg)'], Donne: ['var(--danger-bg)', 'var(--danger)'] };
    const chAds = chState.ads.filter((a) => adCat === 'Tout' || a.cat === adCat).map((a) => ({ type: a.type, cat: a.cat, title: a.title, text: a.text, author: a.author, where: a.where, time: a.time, mine: !!a.mine, typeBg: TYPE_C[a.type][0], typeFg: TYPE_C[a.type][1],
      contactLabel: a.mine ? 'Mon annonce' : 'Contacter', contact: () => { if (a.mine || needLogin()) return; this.say('Message envoyé à ' + a.author); }, remove: () => saveCh({ ads: chState.ads.filter((x) => x.id !== a.id) }) }));
    const board = [];
    if (s.loggedIn) board.push({ name: meName + ' (vous)', p: pts, me: true });
    const boardV = board.sort((a, b) => b.p - a.p).map((b, i) => { const li = LV.reduce((a, l, k) => (b.p >= l[1] ? k : a), 0); return { rank: String(i + 1), name: b.name, points: b.p + ' pts', level: LV[li][0], weight: b.me ? '900' : '700', bg: b.me ? 'var(--surface-2)' : 'var(--surface)', rankBg: i < 3 ? 'var(--acc)' : 'var(--surface-2)', rankFg: i < 3 ? '#080f1a' : 'var(--ink)' }; });
    const ch = { tFil: chTab === 'fil', tDiscussions: chTab === 'discussions', tAnnonces: chTab === 'annonces', tEvents: chTab === 'events', tLigue: chTab === 'ligue', tCarte: chTab === 'carte',
      posts: chPosts, rooms: ['Tous'].concat(ROOMS).map((r) => Object.assign(pill(r === room), { label: r, pick: () => this.setState({ chRoom: r }) })), roomOpts: ROOMS.map((v) => ({ v })),
      publish: () => { if (needLogin()) return; if (chf.text.trim().length < 3) { this.say('Écrivez quelques mots'); return; } saveCh({ posts: [{ id: 'm' + Date.now(), author: meName, room: chf.room, time: 'à l’instant', text: chf.text.trim().slice(0, 500), likes: 0, liked: false, comments: [], mine: true, staff: !!s.role }].concat(chState.posts) }); this.setState({ chf: Object.assign({}, chf, { text: '' }), chRoom: 'Tous' }); this.say('Publié au Club House · +5 pts'); },
      poll: pollV, nextEvent: chEvents[0] ? { title: nextEv.title, when: fmtDay(nextEv.date) + ' · ' + nextEv.time, place: nextEv.place } : { title: 'Aucun rendez-vous pour l’instant', when: 'Bientôt annoncé', place: 'Club House' }, nextGo: chEvents[0] ? chEvents[0].rsvp : null, nextLabel: chEvents[0] ? chEvents[0].btnLabel : '', hasNext: !!chEvents[0], goEvents: () => this.setState({ chTab: 'events' }), goCard: () => this.go('carte'), goPronos: () => this.go('live', { dTab: 'pronos' }),
      adCats: AD_CATS.map((c) => Object.assign(pill(c === adCat), { label: c, pick: () => this.setState({ chAdCat: c }) })), showAds: adCat !== 'Covoiturage', showRides: adCat === 'Covoiturage', ads: chAds,
      publishAd: () => { if (needLogin()) return; if (!chf.adTitle.trim()) { this.say('Titre requis'); return; } saveCh({ ads: [{ id: 'a' + Date.now(), type: chf.adType, cat: chf.adCat, title: chf.adTitle.trim(), text: chf.adText.trim(), author: meName, where: chf.adWhere.trim() || 'Cotentin', time: 'à l’instant', mine: true }].concat(chState.ads) }); this.setState({ chf: Object.assign({}, chf, { adTitle: '', adText: '', adWhere: '' }) }); this.say('Annonce publiée · +5 pts'); },
      addRide: () => { if (needLogin()) return; pv.addRide(); },
      events: chEvents, board: boardV,
      scale: [['Un pronostic', '+10'], ['Un événement « J’y vais »', '+10'], ['Une publication', '+5'], ['Une annonce ou un covoiturage', '+5'], ['Le sondage de la semaine', '+5'], ['Un commentaire', '+2'], ['Un vote au concours photo', '+2'], ['Une commande boutique', '+50'], ['Abonnement BE+', '+100']].map(([what, p]) => ({ what, pts: p })) };
    const CARDS0 = { gold: { line: '#3a2706', land: 'rgba(58,39,6,.10)' }, argent: { line: '#1d2a38', land: 'rgba(29,42,56,.08)' }, noir: { line: '#e8b64c', land: 'rgba(232,182,76,.07)' } };
    const CARDS = { gold: { name: 'Gold', bg: 'linear-gradient(135deg, #7a561a 0%, #c8973a 22%, #f3dc9a 46%, #e2b65a 60%, #9a6c22 100%)', fg: '#23180a', sub: '#4d3712', acc: '#3a2706', qrBg: '#fff7e0', shine: '.35', logoOp: '.28', blend: 'multiply', sw: 'linear-gradient(135deg,#9a6c22,#f3dc9a,#c8973a)' },
      argent: { name: 'Argent', bg: 'linear-gradient(135deg, #6d747c 0%, #aeb6be 24%, #f2f4f6 48%, #c4cbd2 64%, #7d858e 100%)', fg: '#141a21', sub: '#3c454f', acc: '#1d2a38', qrBg: '#ffffff', shine: '.45', logoOp: '.22', blend: 'multiply', sw: 'linear-gradient(135deg,#7d858e,#f2f4f6,#aeb6be)' },
      noir: { name: 'Noire', bg: 'linear-gradient(135deg, #050505 0%, #171717 50%, #0c0c0c 100%)', fg: '#f6edd6', sub: '#b9ad94', acc: '#e8b64c', qrBg: '#f6edd6', shine: '.08', logoOp: '.3', blend: 'normal', sw: 'linear-gradient(135deg,#050505,#2a2a2a)' } };
    const cardKey = CARDS[s.cardColor] ? s.cardColor : 'noir';
    const card = Object.assign({}, CARDS[cardKey], CARDS0[cardKey]);
    const cardColors = [['gold', 'Gold'], ['argent', 'Argent'], ['noir', 'Noire']].map(([id, label]) => ({ label, sw: CARDS[id].sw, checked: id === cardKey ? 'true' : 'false', ring: id === cardKey ? 'var(--acc)' : 'var(--line-2)', pick: () => { this.setState({ cardColor: id }); this.writeLS('cb-card-color', id); this.say('Carte ' + CARDS[id].name.toLowerCase() + ' sélectionnée'); } }));
    const chHome = { post: chState.posts[0] ? chState.posts[0].author + ' : ' + chState.posts[0].text.slice(0, 90) + (chState.posts[0].text.length > 90 ? '…' : '') : '', event: nextEv.title + ' · ' + fmtDay(nextEv.date), points: String(pts), level: LV[lvIdx][0], go: () => this.go('clubhouse') };
    // ---------- OlistO ----------
    const num = (v, d) => { const x = parseFloat(String(v).replace(',', '.')); return isFinite(x) ? x : d; };
    const oM = num(s.olM, 180000), oD = Math.max(1, Math.min(30, num(s.olD, 20))), oT = Math.max(0, num(s.olT, 3.5)), oA = Math.max(0, num(s.olA, 0.25)), oR = Math.max(0, num(s.olR, 3600)), oC = Math.max(0, num(s.olC, 150));
    const nM = oD * 12, rM = oT / 100 / 12;
    const base = rM > 0 ? oM * rM / (1 - Math.pow(1 + rM, -nM)) : oM / nM;
    const insM = oM * oA / 100 / 12;
    const monthly = base + insM;
    const debtPct = oR > 0 ? (monthly + oC) / oR * 100 : 0;
    const e0 = (n) => Math.round(n).toLocaleString('fr-FR') + ' €';
    const setOl = (k) => (e) => this.setState({ [k]: e.target.value });
    const olP = (X.partners || []).find((p) => p.id === 'olisto') || {};
    const olSite = cbPartnerLink(olP.site, 'olisto', 'site');
    const olK = this.partnerContact(olP);
    const olRdv = this.olistoRdv(olP);
    const ol = { siteHref: olSite, hasSite: !!olSite, rdv: olRdv, hasContact: !!(olK.email || olK.tel), nom: olK.nom, email: olK.email, tel: olK.tel, hasMail: !!olK.email, hasTel: !!olK.tel, mailHref: olK.email ? olK.mailHref + '?subject=' + encodeURIComponent('Mon projet (vu sur Casa Besports)') : '', telHref: olK.telHref, m: String(s.olM ?? 180000), d: String(s.olD ?? 20), t: String(s.olT ?? 3.5), a: String(s.olA ?? 0.25), r: String(s.olR ?? 3600), c: String(s.olC ?? 150),
      onM: setOl('olM'), onD: setOl('olD'), onT: setOl('olT'), onA: setOl('olA'), onR: setOl('olR'), onC: setOl('olC'),
      monthly: e0(monthly), ins: e0(insM), interest: e0(base * nM - oM), debt: (Math.round(debtPct * 10) / 10).toString().replace('.', ',') + ' %',
      debtW: Math.min(100, debtPct / 50 * 100) + '%', debtColor: debtPct <= 33 ? 'var(--success)' : debtPct <= 35 ? 'var(--gold-text)' : 'var(--danger)',
      callback: () => this.go('contact', { subject: 'Projet avec OlistO — être rappelé', profile: 'Autre', contactSent: false }),
      services: [
        ['Projet immobilier', 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z', 'Achat de résidence principale ou secondaire, investissement locatif, immobilier neuf : le courtier met les banques en concurrence et monte votre dossier.', ['Étude de votre capacité d’emprunt', 'Négociation du taux et des garanties', 'Suivi jusqu’à la signature'], 'Parler de mon projet'],
        ['Regroupement de crédits', 'M4 7h16M4 12h10M4 17h6 M17 14l3 3-3 3', 'Rassembler plusieurs crédits en un seul pour alléger la mensualité et simplifier son budget.', ['Analyse de vos crédits en cours', 'Une seule mensualité', 'Attention : la durée et le coût total peuvent augmenter'], 'Étudier un regroupement'],
        ['Assurance emprunteur', 'M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6z M9 12l2 2 4-4', 'Comparer les contrats pour protéger votre prêt au juste prix, à la souscription ou en cours de prêt.', ['Comparaison de contrats', 'Changement possible à tout moment (loi Lemoine)', 'Garanties équivalentes exigées par la banque'], 'Comparer mon assurance']
      ].map(([title, ico, text, pts, cta]) => ({ title, ico, text, points: pts.map((t) => ({ t })), cta, go: () => this.go('contact', { subject: 'OlistO — ' + title, profile: 'Autre', contactSent: false }) })),
      faq: [['Pourquoi passer par un courtier ?', 'Le courtier compare les offres de plusieurs banques et assureurs, négocie pour vous et vous accompagne dans le montage du dossier. Il doit être immatriculé à l’ORIAS.'],
        ['Peut-on changer d’assurance emprunteur ?', 'Oui. Depuis la loi Lemoine de 2022, l’assurance d’un prêt immobilier peut être résiliée à tout moment, à condition de présenter des garanties équivalentes.'],
        ['Le regroupement de crédits est-il toujours intéressant ?', 'Il réduit généralement la mensualité, mais allonge souvent la durée et peut augmenter le coût total. Une étude personnalisée est indispensable.']].map(([q, a]) => ({ q, a }))
    };
    // ---------- CRM ----------
    const CR = this.crmData();
    const crmTabsDef = [['home', 'Vue d’ensemble'], ['contacts', 'Contacts'], ['pipe', 'Pipeline'], ['tasks', 'Tâches'], ['agents', 'Agents autonomes']];
    const crmTab = crmTabsDef.some((x) => x[0] === s.crmTab) ? s.crmTab : 'home';
    const AGD = { qualif: ['Agent Qualification', 'Analyse chaque nouveau contact venu du site (formulaires, boutique, newsletter, OlistO, Club House), calcule un score, le classe et crée une tâche de rappel pour les plus chauds.'],
      relance: ['Agent Relances', 'Surveille les affaires sans activité depuis 7 jours, rédige l’e-mail de relance et planifie la vérification de la réponse.'],
      fidel: ['Agent Fidélisation', 'Repère les abonnés à fidéliser et prépare une offre personnalisée (formule annuelle, avantage partenaire).'],
      hygiene: ['Agent Qualité des données', 'Fusionne les doublons, normalise les e-mails et signale les consentements RGPD à vérifier.'],
      rapport: ['Agent Rapport', 'Calcule la valeur du pipeline, le taux de réussite et les tâches en retard pour le tableau de bord.'] };
    const STAGES = ['Nouveau', 'Qualifié', 'Proposition', 'Négociation', 'Gagné', 'Perdu'];
    const STC = { Nouveau: '#9aa6b4', Qualifié: '#6aa6c8', Proposition: '#e8a830', Négociation: '#c8881a', Gagné: '#2e9e6b', Perdu: '#d0473e' };
    const openDeals = CR.deals.filter((d) => ['Gagné', 'Perdu'].indexOf(d.stage) < 0);
    const lateTasks = CR.tasks.filter((k) => !k.done && k.due < tIso);
    const eurK = (n) => Math.round(n).toLocaleString('fr-FR') + ' €';
    const updC = (patch) => this.saveCrm(Object.assign({}, this.crmData(), patch));
    const ago = (iso) => { const n = Math.round((this.today0() - new Date(iso + 'T00:00:00')) / 86400000); return n <= 0 ? 'aujourd’hui' : n === 1 ? 'hier' : 'il y a ' + n + ' j'; };
    const cq = (s.crmQ || '').toLowerCase();
    const cType = s.crmType || 'Tous';
    const selC = CR.contacts.find((c) => c.id === s.crmSel);
    const ownerF = s.crmOwner || 'Tous';
    const tasksF = CR.tasks.filter((k) => ownerF === 'Tous' || (ownerF === 'Agents' ? k.owner !== 'humain' : k.owner === 'humain'));
    const tkV = (k) => ({ title: k.title, rel: k.rel || '—', due: fmtDay(k.due), done: k.done, deco: k.done ? 'line-through' : 'none', op: k.done ? '.6' : '1', owner: k.owner === 'humain' ? 'Vous' : k.owner,
      ownerBg: k.owner === 'humain' ? 'var(--surface-2)' : 'var(--inv-bg)', ownerFg: k.owner === 'humain' ? 'var(--text)' : 'var(--gold-on-inv)',
      toggle: () => updC({ tasks: this.crmData().tasks.map((x) => x.id === k.id ? Object.assign({}, x, { done: !x.done }) : x) }) });
    const agentsOn = Object.keys(CR.agents).filter((k) => CR.agents[k].on).length;
    const crm = {
      title: ({ home: 'Vue d’ensemble', contacts: 'Contacts', pipe: 'Pipeline commercial', tasks: 'Tâches', agents: 'Agents autonomes' })[crmTab],
      tabs: crmTabsDef.map(([id, label]) => ({ label, sel: id === crmTab ? 'true' : 'false', color: id === crmTab ? 'var(--ink)' : 'var(--muted)', line: id === crmTab ? 'var(--acc)' : 'transparent',
        hasBadge: (id === 'home' && CR.approvals.length > 0) || (id === 'tasks' && lateTasks.length > 0), badge: String(id === 'home' ? CR.approvals.length : lateTasks.length), pick: () => this.setState({ crmTab: id }) })),
      tHome: crmTab === 'home', tContacts: crmTab === 'contacts', tPipe: crmTab === 'pipe', tTasks: crmTab === 'tasks', tAgents: crmTab === 'agents',
      agentsStatus: agentsOn + ' agent(s) actif(s)' + (s.view === 'studio' && s.studioTab === 'crm' ? ' · en surveillance' : ''), agentsColor: agentsOn ? 'var(--success)' : 'var(--muted)', pulse: agentsOn ? 'pulse' : '',
      runAll: () => { Object.keys(this.crmData().agents).forEach((k) => this.runAgent(k)); this.say('Agents lancés'); },
      kpis: [[String(CR.contacts.length), 'Contacts', 'var(--ink)', 'contacts'], [String(CR.contacts.filter((c) => c.status === 'nouveau').length), 'Nouveaux à qualifier', 'var(--gold-text)', 'contacts'],
        [eurK(openDeals.reduce((a, d) => a + d.amount, 0)), 'Pipeline ouvert', 'var(--ink)', 'pipe'], [String(CR.deals.filter((d) => d.stage === 'Gagné').length), 'Affaires gagnées', 'var(--success)', 'pipe'],
        [String(lateTasks.length), 'Tâches en retard', lateTasks.length ? 'var(--danger)' : 'var(--ink)', 'tasks']].map(([v, l, color, tab]) => ({ v, l, color, go: () => this.setState({ crmTab: tab }) })),
      stageBars: STAGES.map((st) => { const ds = CR.deals.filter((d) => d.stage === st); const tot = ds.reduce((a, d) => a + d.amount, 0); const mx = Math.max(1, ...STAGES.map((x) => CR.deals.filter((d) => d.stage === x).reduce((a, d) => a + d.amount, 0))); return { label: st + ' (' + ds.length + ')', value: eurK(tot), w: Math.round(tot / mx * 100) + '%', color: STC[st] }; }),
      reportLine: CR.report || 'Le rapport sera calculé au prochain passage de l’Agent Rapport.',
      approvalCount: String(CR.approvals.length), noApprovals: CR.approvals.length === 0, goAgents: () => this.setState({ crmTab: 'agents' }),
      approvals: CR.approvals.slice(0, 4).map((a) => ({ agent: a.agent, when: a.when, title: a.title, text: a.text,
        ok: () => { const C2 = JSON.parse(JSON.stringify(this.crmData())); C2.approvals = C2.approvals.filter((x) => x.id !== a.id);
          if (a.kind === 'relance') { C2.deals = C2.deals.map((d) => d.id === a.dealId ? Object.assign({}, d, { last: tIso }) : d); C2.tasks.unshift({ id: 't' + Date.now(), dealId: a.dealId, title: 'Vérifier la réponse · ' + a.title.replace('Relancer ', ''), due: this.addDays(3), rel: 'Relance validée', owner: 'Agent Relances', done: false }); }
          if (a.kind === 'fidel') C2.contacts = C2.contacts.map((c) => c.id === a.contactId ? Object.assign({}, c, { tags: c.tags.concat(['Offre annuelle proposée']) }) : c);
          C2.log.unshift({ agent: 'vous', text: 'avez approuvé : ' + a.title + ' (envoi simulé)', when: this.crmNow(), dot: '#2e9e6b' }); this.saveCrm(C2); this.say('Action approuvée'); },
        no: () => { const C2 = JSON.parse(JSON.stringify(this.crmData())); C2.approvals = C2.approvals.filter((x) => x.id !== a.id); C2.log.unshift({ agent: 'vous', text: 'avez refusé : ' + a.title, when: this.crmNow(), dot: '#d0473e' }); if (a.dealId) C2.deals = C2.deals.map((d) => d.id === a.dealId ? Object.assign({}, d, { last: tIso }) : d); this.saveCrm(C2); } })),
      feed: (CR.log.length ? CR.log : [{ agent: 'système', text: 'Les agents démarrent. Lancez-les ou attendez le prochain passage.', when: '', dot: '#9aa6b4' }]).slice(0, 12).map((l) => ({ agent: (AGD[l.agent] || [l.agent === 'vous' ? 'Vous' : 'Système'])[0], text: l.text, when: l.when, dot: l.dot })),
      q: s.crmQ || '', onQ: (e) => this.setState({ crmQ: e.target.value }),
      typeChips: ['Tous', 'Partenaire', 'Club', 'Annonceur', 'Abonné', 'Supporter', 'Prospect'].map((x) => Object.assign(pill(x === cType), { label: x, pick: () => this.setState({ crmType: x }) })),
      contacts: CR.contacts.filter((c) => (cType === 'Tous' || c.type === cType) && (!cq || (c.name + ' ' + c.org + ' ' + c.city + ' ' + c.email).toLowerCase().includes(cq))).map((c) => ({ name: c.name, org: c.org || '—', city: c.city || '—', type: c.type, source: c.source,
        score: c.score == null ? 'nouveau' : String(c.score), scoreBg: c.score == null ? 'var(--note-bg)' : c.score >= 60 ? 'var(--success)' : 'var(--surface-2)', scoreFg: c.score == null ? 'var(--note-fg)' : c.score >= 60 ? '#fff' : 'var(--text)',
        last: ago(c.last), bg: s.crmSel === c.id ? 'var(--surface-2)' : 'transparent', open: () => this.setState({ crmSel: c.id }) })),
      hasSel: !!selC, noSel: !selC,
      sel: selC ? { name: selC.name, org: selC.org || '—', city: selC.city || '—', type: selC.type, source: selC.source, email: selC.email || '—', phone: selC.phone || '—', consent: selC.consent === 'oui' ? 'oui' : selC.consent === 'non' ? 'non' : 'à vérifier', tags: (selC.tags || []).map((t) => ({ t })), notes: (selC.notes.length ? selC.notes : [{ when: '', by: '', text: 'Aucune note.' }]).slice(-5).reverse() } : { name: '', org: '', city: '', type: '', source: '', email: '', phone: '', consent: '', tags: [], notes: [] },
      noteDraft: s.crmNote || '', onNote: (e) => this.setState({ crmNote: e.target.value }),
      addNote: () => { if (!selC || !(s.crmNote || '').trim()) return; updC({ contacts: this.crmData().contacts.map((c) => c.id === selC.id ? Object.assign({}, c, { last: tIso, notes: c.notes.concat([{ when: tIso, by: 'Vous', text: s.crmNote.trim() }]) }) : c) }); this.setState({ crmNote: '' }); },
      selTask: () => { if (!selC) return; updC({ tasks: [{ id: 't' + Date.now(), title: 'Contacter ' + selC.name, due: this.addDays(2), rel: selC.org || selC.source, owner: 'humain', done: false }].concat(this.crmData().tasks) }); this.say('Tâche créée'); },
      selDeal: () => { if (!selC) return; updC({ deals: this.crmData().deals.concat([{ id: 'd' + Date.now(), title: 'Nouvelle opportunité', org: selC.org || selC.name, contactId: selC.id, amount: 0, stage: 'Nouveau', last: tIso, next: 'Qualifier le besoin' }]) }); this.setState({ crmTab: 'pipe' }); },
      selErase: () => { if (!selC) return; const C2 = this.crmData(); updC({ contacts: C2.contacts.filter((c) => c.id !== selC.id), deals: C2.deals.filter((d) => d.contactId !== selC.id) }); this.setState({ crmSel: null }); this.say('Contact et données associées supprimés'); },
      columns: STAGES.map((st, si) => { const ds = CR.deals.filter((d) => d.stage === st); return { label: st, count: String(ds.length), total: eurK(ds.reduce((a, d) => a + d.amount, 0)),
        deals: ds.map((d) => ({ title: d.title, org: d.org, amount: d.amount ? eurK(d.amount) : 'à chiffrer', next: d.next, color: STC[st], age: ago(d.last),
          back: () => si > 0 && updC({ deals: this.crmData().deals.map((x) => x.id === d.id ? Object.assign({}, x, { stage: STAGES[si - 1], last: tIso }) : x) }),
          fwd: () => si < STAGES.length - 1 && updC({ deals: this.crmData().deals.map((x) => x.id === d.id ? Object.assign({}, x, { stage: STAGES[si + 1], last: tIso }) : x) }) })) }; }),
      dTitle: s.crmDTitle || '', dOrg: s.crmDOrg || '', dAmount: s.crmDAmount || '',
      onDTitle: (e) => this.setState({ crmDTitle: e.target.value }), onDOrg: (e) => this.setState({ crmDOrg: e.target.value }), onDAmount: (e) => this.setState({ crmDAmount: e.target.value }),
      addDeal: () => { if (!(s.crmDTitle || '').trim()) { this.say('Titre requis'); return; } updC({ deals: this.crmData().deals.concat([{ id: 'd' + Date.now(), title: s.crmDTitle.trim(), org: (s.crmDOrg || '').trim() || '—', contactId: null, amount: Math.max(0, +s.crmDAmount || 0), stage: 'Nouveau', last: tIso, next: 'Qualifier le besoin' }]) }); this.setState({ crmDTitle: '', crmDOrg: '', crmDAmount: '' }); },
      ownerChips: ['Tous', 'Vous', 'Agents'].map((x) => Object.assign(pill(x === ownerF), { label: x, pick: () => this.setState({ crmOwner: x }) })),
      taskGroups: [['En retard', 'var(--danger)', (k) => !k.done && k.due < tIso], ['À faire', 'var(--ink)', (k) => !k.done && k.due >= tIso], ['Terminées', 'var(--muted)', (k) => k.done]]
        .map(([label, color, f]) => { const it = tasksF.filter(f).sort((a, b) => (a.due < b.due ? -1 : 1)); return { label, color, count: String(it.length), items: it.slice(0, 12).map(tkV) }; }),
      tTitle: s.crmTTitle || '', tDue: s.crmTDue || this.addDays(1), onTTitle: (e) => this.setState({ crmTTitle: e.target.value }), onTDue: (e) => this.setState({ crmTDue: e.target.value }),
      addTask: () => { if (!(s.crmTTitle || '').trim()) return; updC({ tasks: [{ id: 't' + Date.now(), title: s.crmTTitle.trim(), due: s.crmTDue || this.addDays(1), rel: '—', owner: 'humain', done: false }].concat(this.crmData().tasks) }); this.setState({ crmTTitle: '' }); },
      agents: Object.keys(AGD).map((id) => { const A = CR.agents[id]; return { name: AGD[id][0], desc: AGD[id][1], on: A.on, status: A.on ? (A.mode === 'auto' ? 'Actif · autonome' : 'Actif · avec validation') : 'En pause', stColor: A.on ? 'var(--success)' : 'var(--muted)', filter: A.on ? 'none' : 'grayscale(1) opacity(.6)',
        runs: String(A.runs), actions: String(A.actions), last: A.last ? A.last.slice(0, 5) : '—',
        toggle: () => { const C2 = JSON.parse(JSON.stringify(this.crmData())); C2.agents[id].on = !A.on; this.saveCrm(C2); },
        modes: [['suggest', 'Validation'], ['auto', 'Autonome']].map(([m, label]) => ({ label, pressed: A.mode === m ? 'true' : 'false', bg: A.mode === m ? 'var(--inv-bg)' : 'var(--surface)', fg: A.mode === m ? 'var(--on-inv)' : 'var(--text)', border: A.mode === m ? 'var(--inv-bg)' : 'var(--line-2)', pick: () => { const C2 = JSON.parse(JSON.stringify(this.crmData())); C2.agents[id].mode = m; this.saveCrm(C2); } })),
        run: () => { this.runAgent(id); this.say(AGD[id][0] + ' lancé'); } }; })
    };
    // ---------- application & immersion ----------
    const appUrl = (typeof window !== 'undefined' && window.CASA_APP_URL) || 'https://claude.ai/artifact/3Z1QbNeNwNDmCizUsTPHJ6';
    const inApp = typeof window !== 'undefined' && !!window.CASA_APP;
    const arModes = [['lineup', 'Réalité augmentée', 'Ma compo en AR', 'Neuf disciplines, votre équipe sur le vrai terrain, à son vrai emplacement (photos aériennes, bâtiments, soleil réel), avec le ballon et le règlement. Posez-le sur votre table et proposez la compo au Club House.'], ['banc', 'Tableau blanc', 'Banc Tactique', 'Expliquez vos schémas, déplacements et mouvements pour chaque discipline, puis animez-les et exportez-les en vidéo.']].map(([id, tag, title, text]) => ({ tag, title, text, open: () => this.openAR(id) }))
      .concat([{ tag: 'Jeux', title: 'Le quiz du bus', text: 'Foot, basket, hand, volley et hockey : un quiz entre coéquipiers sur la route du match, sur un seul téléphone qu’on se passe ou chacun sur le sien en même temps, avec chrono et classement. Et chaque jour, Devine le joueur : son parcours sur la carte, ses clubs numérotés dans l’ordre.', open: () => this.go('jeux') }]);
    const PWA = typeof window !== 'undefined' && window.CasaPWA;
    const pwaIn = !!(PWA && PWA.installee());
    const installLabel = pwaIn ? 'Application installée' : 'Installer l’application';
    const installApp = () => {
      if (!PWA) { this.say('Ouvrez le site dans Chrome (Android) ou Safari (iPhone) pour installer l’application.'); return; }
      PWA.install().then((r) => {
        if (r === 'deja') this.say('Vous êtes dans l’application.');
        else if (r === 'ok') this.say('Application installée sur votre écran d’accueil');
        else if (r === 'ios') this.say('Sur iPhone : touchez le bouton Partager de Safari, puis « Sur l’écran d’accueil ».');
        else if (r === 'manuel') this.say('Menu du navigateur → « Installer l’application » ou « Ajouter à l’écran d’accueil ».');
      });
    };
    // ---------- notifications (js/notifications.js, docs/NOTIFICATIONS.md) ----------
    const NT = typeof window !== 'undefined' && window.CasaNotif;
    const nEtat = s.notifEtat || (NT && NT.dernier()) || 'non-supporte';
    const notif = {
      on: nEtat === 'actif', off: nEtat !== 'actif', busy: !!s.notifBusy,
      label: s.notifBusy ? 'Un instant…' : nEtat === 'actif' ? 'Désactiver les notifications' : 'Activer les notifications',
      etat: ({ actif: 'Notifications activées sur cet appareil.', inactif: 'Recevez les grands résultats, la Gazette et les infos de vos clubs, dès leur sortie.', bloque: 'Notifications bloquées : autorisez-les dans les réglages de votre navigateur (icône à gauche de l’adresse, ou Réglages › Notifications), puis rechargez la page.', installer: 'Sur iPhone et iPad, les notifications marchent dans l’application installée : Safari › bouton Partager › « Sur l’écran d’accueil », puis ouvrez l’appli et touchez « Activer les notifications ».', 'non-supporte': 'Ce navigateur ne permet pas les notifications. Essayez Chrome, Edge, Firefox ou Safari à jour.' })[nEtat] || '',
      toggle: () => {
        if (!NT) { this.say('Notifications indisponibles sur ce navigateur.'); return; }
        if (s.notifBusy) return;
        if (nEtat === 'installer') { this.say('Sur iPhone : Safari › Partager › « Sur l’écran d’accueil », puis activez les notifications dans l’appli.'); return; }
        this.setState({ notifBusy: true });
        const p = nEtat === 'actif' ? NT.desactiver() : NT.activer();
        p.then((e) => { this.setState({ notifBusy: false, notifEtat: e }); this.say(e === 'actif' ? 'Notifications activées' : 'Notifications désactivées'); },
          (e) => { this.setState({ notifBusy: false }); this.say((e && e.message) || 'Activation impossible'); });
      }
    };
    const fermerProposition=()=>{
      try { localStorage.setItem('be-notif-'+this._authFor,'1'); } catch (_) {}
      this.setState({proposeNotif:false});
    };
    const pensee = {
      visible:!!s.pensee, texte:s.pensee, busy:!!s.penseeBusy, reglable:s.penseeActive!=null && (notif.on || s.penseeActive),
      label:s.penseeBusy?'Un instant…':s.penseeActive?'Arrêter les citations sur mes appareils':'Recevoir la citation à 8 h sur mes appareils',
      toggle:async()=>{
        const id=this._authFor;
        if(!id || s.penseeBusy) return;
        this.setState({penseeBusy:true});
        try {
          await window.CasaAuth.db(c=>s.penseeActive?c.from('be_citations').delete().eq('user_id',id):c.from('be_citations').insert({user_id:id}));
          if(this._authFor===id) this.setState({penseeActive:!s.penseeActive});
        } catch (_) { this.say('Impossible de modifier la préférence. Réessayez.'); }
        finally { if(this._authFor===id) this.setState({penseeBusy:false}); }
      }
    };
    const installSteps = [['Sur Android', 'Ouvrez l’application dans Chrome, puis touchez « Installer l’application » (ou menu ⋮ → « Ajouter à l’écran d’accueil »).'],
      ['Sur iPhone', 'Ouvrez l’application dans Safari, touchez le bouton Partager puis « Sur l’écran d’accueil ».'],
      ['Sur ordinateur', 'Dans Chrome ou Edge, cliquez sur l’icône d’installation dans la barre d’adresse.']].map(([title, text]) => ({ title, text }));
    // ---------- barre d'onglets mobile ----------
    const TAB_ICONS = { vestiaire: 'M8 3l-5 3 2 5 3-1v11h8V10l3 1 2-5-5-3a4 4 0 0 1-8 0z', podcast: 'M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3z M5 11a7 7 0 0 0 14 0 M12 18v3 M8 21h8', clubs: 'M3 21V10l9-6 9 6v11 M9 21v-6h6v6 M7 11h.01 M17 11h.01', home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', live: 'M4 20V10M10 20V4M16 20v-7M22 20H2', news: 'M5 4h12v16H5z M17 8h2v10a2 2 0 0 1-2 2 M8 8h6 M8 12h6 M8 16h4', meteo: 'M7 18h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 1.5A3.3 3.3 0 0 0 7 18z', private: 'M4 5h16v15H4z M4 9h16 M8 3v4 M16 3v4 M8 13h3 M8 16h6' };
    // Barre du bas : Terrain, Actus, Vidéos, Clubs, Vestiaire (le logo du haut ramène à l'accueil, le podcast est dans « Plus »)
    Object.assign(TAB_ICONS, { live: 'M8 21h8 M12 17v4 M7 4h10v5a5 5 0 0 1-10 0z M7 6H4v1a3 3 0 0 0 3 3 M17 6h3v1a3 3 0 0 1-3 3', videos: 'M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20z M10 8l6 4-6 4z', clubs: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z', vestiaire: 'M9 11a4 4 0 1 0 0-8a4 4 0 1 0 0 8z M2 21v-1a6 6 0 0 1 12 0v1 M16 3.1a4 4 0 0 1 0 7.8 M22 21v-1a6 6 0 0 0-4-5.6' });
    const tabBar = [['live', 'Terrain'], ['news', 'Actus'], ['videos', 'Vidéos'], ['clubs', 'Clubs'], ['vestiaire', 'Vestiaire']].map(([id, label]) => { const on = activeSec === id || (id === 'home' && s.view === 'home'); return { label, ico: TAB_ICONS[id], sym: id === 'home', pic: id !== 'home', color: on ? 'var(--ink)' : 'var(--muted)', bar: on ? 'var(--acc)' : 'transparent', cur: on ? 'page' : 'false', go: () => this.go(id) }; });
    const V = s.view === 'disciplines' ? 'clubs' : s.view; // ancienne page Disciplines → Clubs
    const n = rubSel ? rubCount(rubSel) : newsArticles.length;
    // ---------- réseau local (carte, commerces, espace club, administration) et profil membre (photo, CV, certification) ----------
    const rsCtx = { D, V, me, isAdmin, staffRole: s.role ? staffRole : '', role: s.role, posts, publishedArticles: ARTS, clubRoleId: s.role === 'club' ? s.clubRoleId : '', canReseau, canMR, canCertif, clubId: s.clubId, wkVilles: wk.villesWk,
      setPost: (id, patch, line) => this.setPost(id, patch, line), blocksOf: (b) => this.blocksOf(b), go: (v, x) => this.go(v, x) };
    const CVV = typeof CasaCV !== 'undefined' ? CasaCV.vals(this, rsCtx) : { prof: {}, cv: {}, verif: {}, adm: {}, avatar: '' };
    rsCtx.cvPending = typeof CasaCV !== 'undefined' && canCertif && s.studioTab === 'reseau' ? CasaCV.pending(this) : 0;
    if (s.view === 'map') this.chargeCarte();
    const RS = typeof CasaReseau !== 'undefined' ? CasaReseau.vals(this, rsCtx) : { carte: {}, com: {}, club: {}, adm: {}, fiche: { has: false, lignes: [] } };
    // ---------- Le Vestiaire : planning, présences et fil des clubs (js/vestiaire.js, supabase/vestiaire.sql) ----------
    const VS = typeof CasaVestiaire !== 'undefined' ? CasaVestiaire.vals(this, { V }) : { home: { on: false }, page: { off: true } };
    // ---------- le podcast : émissions et réactions d'après-match (contenus/podcast.js, modifiable dans l'admin) ----------
    const podCat = (e) => { const t = nrm(e.type + ' ' + e.qui); if (/joueu/.test(t)) return 'joueur'; if (/coach|entraineu/.test(t)) return 'coach'; if (/staff|dirige|kine|prepa|presiden|benevol/.test(t)) return 'staff'; if (/support|fan|tribune/.test(t)) return 'supporter'; return 'emission'; };
    const POD_LAB = { emission: 'Émission', joueur: 'Réaction joueur', coach: 'Réaction coach', staff: 'Réaction staff', supporter: 'Réaction supporter' };
    const podAll = this.podEpisodes();
    const podF = s.podF || 'tout';
    const podEp = (e) => { const on = s.podId === e.id; return { title: e.title, dek: e.dek || '', hasDek: !!e.dek, kind: POD_LAB[e.cat], who: [e.nom, e.club].filter(Boolean).join(' · '), hasWho: !!(e.nom || e.club),
      meta: [e.date ? pd(e.date) && pd(e.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) : '', e.duree || ''].filter(Boolean).join(' · '), img: e.img || '', hasImg: !!e.img, hasAudio: !!e.audio,
      on, playLabel: on && s.podPlaying ? 'Pause' : 'Écouter', pressed: on && s.podPlaying ? 'true' : 'false', cls: on ? 'is-on' : '', play: () => this.podPlay(e),
      // Casa Studio : lecteur plein écran, ambiance de l'épisode (fond maison par défaut ou image choisie), contenu sponsorisé signalé
      studio: () => { if (e.audio && !e.video && s.podId !== e.id) this.podPlay(e); this.openStudio(e.id); }, hasVideo: !!e.video, noVideo: !e.video, emission: e.emission || '', hasEmission: !!e.emission,
      fondVideo: (window.CasaMedia || String)(e.fondVideo || ''), hasFondVideo: !!e.fondVideo,
      fond: e.fondPerso || ('assets/studio/' + (['gold-edition', 'classic-microphone', 'studio-session', 'warm-studio', 'platine-vinyle', 'cassette-or', 'argentique', 'studio-couchant'].indexOf(e.fond) >= 0 ? e.fond : (e.cat === 'emission' ? 'studio-session' : 'warm-studio')) + '-paysage.jpg'),
      sponsor: e.sponsor ? 'Contenu sponsorisé · avec ' + e.sponsor : '', hasSponsor: !!e.sponsor, invite: e.invite ? 'Invité : ' + [e.invite, e.inviteRole].filter(Boolean).join(', ') : '', hasInvite: !!e.invite }; };
    const podList = podAll.filter((e) => podF === 'tout' || (podF === 'reactions' ? e.cat !== 'emission' : e.cat === podF));
    // Le livre audio de la semaine (contenus/livres-audio.js, admin › « Podcast · Livre audio de la semaine ») :
    // affiché seulement si les droits sont vérifiés (domaine public ou accord écrit), écoute et téléchargement gratuits pour tous
    const today = new Date(); const todayK = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
    // Raisons pour lesquelles un livre n'est pas montré au public (affichées seulement dans l'aperçu de l'admin)
    const livPb = (l) => [l.droitsVerifies !== true ? 'cochez « Droits vérifiés »' : '', !(l.audio || l.telecharger) ? 'ajoutez le fichier à écouter ou le lien de téléchargement' : '',
      l.semaine && !cbIso(l.semaine) ? 'date de semaine illisible (écrivez 30-11-2026 ou utilisez le calendrier)' : '', cbIso(l.semaine) > todayK ? 'semaine à venir : visible à partir du ' + cbIso(l.semaine).split('-').reverse().join('/') : '', l.actif === false ? 'cochez « Affiché sur le site »' : ''].filter(Boolean);
    const livAll = (Array.isArray(window.CASA_LIVRES_AUDIO) ? window.CASA_LIVRES_AUDIO : [])
      .filter((l) => l && l.titre && (window.CASA_APERCU || !livPb(l).length))
      .sort((a, b) => cbIso(b.semaine) > cbIso(a.semaine) ? 1 : -1);
    const livItem = (l, i) => { const id = 'livre-' + (l.id || i), on = s.podId === id; const d = l.semaine ? pd(l.semaine) : null;
      const pb = window.CASA_APERCU ? livPb(l) : [];
      return { alerte: pb.length ? 'Aperçu seulement, pas encore visible par le public : ' + pb.join(' ; ') + '.' : '', hasAlerte: pb.length > 0, titre: l.titre, auteur: l.auteur || '', hasAuteur: !!l.auteur, lu: [l.lecteur ? 'Lu par ' + l.lecteur : '', l.duree || ''].filter(Boolean).join(' · '), hasLu: !!(l.lecteur || l.duree),
        semaine: d ? 'Semaine du ' + d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) : '', resume: l.resume || '', hasResume: !!l.resume, pourquoi: l.pourquoi || '', hasPourquoi: !!l.pourquoi,
        img: l.img || 'assets/studio/gold-edition-paysage.jpg', fondVideo: (window.CasaMedia || String)(l.fondVideo || ''), hasFondVideo: !!l.fondVideo, hasVideo: !!l.video, noVideo: !l.video, studio: () => { if (l.audio && !l.video && s.podId !== id) this.podPlay({ id, title: l.titre + (l.auteur ? ' · ' + l.auteur : ''), audio: l.audio }); this.openStudio(id); }, hasAudio: !!l.audio, hasDl: !!l.telecharger, dl: l.telecharger || '',
        droits: [l.licence || 'Libre de droits', l.source ? 'enregistrement ' + l.source : ''].filter(Boolean).join(' · '), lienSource: l.lienSource || '', hasSource: !!l.lienSource,
        on, cls: on ? 'is-on' : '', playLabel: on && s.podPlaying ? 'Pause' : 'Écouter', pressed: on && s.podPlaying ? 'true' : 'false',
        play: () => this.podPlay({ id, title: l.titre + (l.auteur ? ' · ' + l.auteur : ''), audio: l.audio }) }; };
    const livres = livAll.map(livItem);
    const podcast = {
      une: podAll[0] ? podEp(podAll[0]) : {}, hasUne: !!podAll[0] && podF !== 'livres',
      list: podF === 'livres' ? [] : (podF === 'tout' ? podList.slice(1) : podList).map(podEp), hasList: podF !== 'livres' && (podF === 'tout' ? podList.length > 1 : podList.length > 0), vide: podF !== 'livres' && podAll.length > 0 && !podList.length,
      has: podAll.length > 0 || livAll.length > 0, none: !podAll.length && !livAll.length,
      livre: livres[0] || {}, hasLivre: livres.length > 0 && (podF === 'tout' || podF === 'livres'), livresAvant: podF === 'livres' ? livres.slice(1) : [], hasLivresAvant: podF === 'livres' && livres.length > 1,
      admin: s.role === 'admin' && !window.CASA_APERCU,
      ajoutEpisode: () => { if (window.CasaAdmin && window.CasaAdmin.editSection) window.CasaAdmin.editSection('CASA_PODCAST'); },
      ajoutLivre: () => { if (window.CasaAdmin && window.CasaAdmin.editSection) window.CasaAdmin.editSection('CASA_LIVRES_AUDIO'); },
      filtres: [['tout', 'Tout'], ['livres', 'Livres audio'], ['emission', 'Émissions'], ['reactions', 'Réactions d’après-match'], ['joueur', 'Joueurs'], ['coach', 'Coachs'], ['staff', 'Staffs'], ['supporter', 'Supporters']]
        .filter(([id]) => id === 'tout' || id === 'emission' || id === 'reactions' || (id === 'livres' ? livAll.length > 0 : podAll.some((e) => e.cat === id))).map(([id, label]) => ({ label, sel: podF === id ? 'true' : 'false', cls: podF === id ? 'is-on' : '', pick: () => this.setState({ podF: id }) })),
      envoyer: () => this.go('contact'),
      mini: { on: !!s.podId, titre: s.podT || '', pct: s.podPct || '0%', playing: !!s.podPlaying, paused: !s.podPlaying, toggle: () => this.podToggle(), stop: () => this.podStop(), label: s.podPlaying ? 'Pause' : 'Reprendre' }
    };
    return {
      podcast, essentiel, isPodcast: V === 'podcast', goPodcast: () => this.go('podcast'),
      isTrophees: V === 'trophees' && (!!(window.CASA_TROPHEES || {}).public || s.role === 'admin'), isTropheesBientot: V === 'trophees' && !(window.CASA_TROPHEES || {}).public && s.role !== 'admin', tr: typeof CasaTrophees !== 'undefined' && V === 'trophees' ? CasaTrophees.vals(this) : { adm: {} }, goTrophees: () => this.go('trophees'),
      // Jeux : le quiz du bus (tous sports) et Devine le joueur (js/jeux.js)
      shr: typeof CasaPartage !== 'undefined' && s.shr ? CasaPartage.vals(this, { libImgs }) : { open: false },
      // Bibliothèque : livres numériques gratuits ou payants (js/bibliotheque.js)
      // Avis sur BE+ : notes, commentaires et photo facultative (js/avis.js, supabase/avis.sql)
      isAvis: V === 'avis', av: V === 'avis' && typeof CasaAvis !== 'undefined' ? CasaAvis.vals(this) : { repart: [], liste: [], mien: {}, form: { etoiles: [] } },
      isBibliotheque: V === 'bibliotheque', bib: V === 'bibliotheque' && typeof CasaBibliotheque !== 'undefined' ? CasaBibliotheque.vals(this) : { fiche: {}, filtres: [], genres: [], livres: [] },
      isJeux: V === 'jeux', goJeux: () => this.go('jeux'), jx: V === 'jeux' && typeof CasaJeux !== 'undefined' ? CasaJeux.vals(this, { D }) : { tabs: [], quiz: {}, net: {}, grille: {} },
      isVestiaire: V === 'vestiaire', vs: VS.page, vsHome: VS.home, goVestiaire: () => this.go('vestiaire'), goVestiaireClub: () => this.go('vestiaire', { vsClub: s.clubId }),
      mb: { q: s.mbQ || '', onQ: (e) => this.setState({ mbQ: e.target.value, mbRes: null }), check: () => this.checkMember(s.mbQ), busy: s.mbRes === 'busy',
        ok: s.mbRes === 'ok', off: s.mbRes === 'off', none: s.mbRes === 'none', bad: s.mbRes === 'bad', format: s.mbRes === 'format',
        prenom: (s.mbInfo && s.mbInfo.prenom) || 'Membre', depuis: s.mbInfo && s.mbInfo.depuis ? 'Membre depuis ' + new Date(s.mbInfo.depuis).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }) : '' },
      rs: RS, cvv: CVV, isCv: V === 'cv', isVerifier: V === 'verifier', goCv: () => this.go('cv'), goTrajectoire: () => this.openTrajectoire(), goCloud: () => this.openCloud({}), goAmbassadeur: () => { if (window.CasaAmbassadeur) window.CasaAmbassadeur.ouvrir(); }, amb: (() => { const f = window.CasaAmbassadeur && window.CasaAmbassadeur.fiche ? window.CasaAmbassadeur.fiche() : null; return f && f.statut === 'actif' ? { cls: 'on', t: 'Code ' + f.code + ' · mon tableau de bord, ma vitrine, mes accès' } : { cls: '', t: f && f.statut === 'pause' ? 'En pause · reprendre quand je veux' : 'Portez la marque · commissions sur vos ventes · accès privilégiés aux événements' }; })(), goVerifier: () => this.go('verifier', { verifId: '' }),
      hasAvatar: !!CVV.avatar, avatar: CVV.avatar, showInitial: s.loggedIn && !CVV.avatar,
      isClubRole, notClubRole: !isClubRole, canReseau, stReseau: s.studioTab === 'reseau' && canReseau, stClubAny: isClubRole && ['club', 'clist', 'fiche', 'charte', 'cedit'].indexOf(s.studioTab) >= 0,
      newPostLabel: isClubRole ? 'Nouveau contenu' : 'Nouvel article',
      accent, heroOpacity: showBg ? Math.min(1, k * 2.2) : 0, sectionOpacity: showBg ? k * 0.45 : 0, progressW: progress + '%',
      nav, moreNav, menuGroups, rubriques, menuOpen: s.menuOpen, menuWrapCls: s.menuOpen ? 'is-menu' : '', toggleMenu: () => this.setState({ menuOpen: !s.menuOpen, themeMenuOpen: false, moreOpen: false }),
      moreOpen: s.moreOpen, moreExp: s.moreOpen ? 'true' : 'false', toggleMore: () => this.setState({ moreOpen: !s.moreOpen }),
      espBurgerClass: V === 'account' && s.loggedIn ? 'esp-menu' : '',
      drawerOpen: !!(s.menuOpen || s.moreOpen), closeDrawer: () => this.setState({ menuOpen: false, moreOpen: false }),
      gateways,
      // Le Direct BE+ (js/direct.js) : bandeau des matchs en direct en haut de la rubrique Vidéos
      dir: typeof window !== 'undefined' && window.CasaDirect ? window.CasaDirect.vals(this, { isAdmin: () => this.state.role === 'admin' || (this.state.role === 'writer' && Array.isArray(this.state.outils) && this.state.outils.indexOf('direct') >= 0), adminSeul: () => this.state.role === 'admin', connect: () => this.setState({ loginOpen: true, linkSent: false }), offres: () => this.go('offers', { offerTab: 'BE+' }) })
        : { enDirect: [], hasLive: false, prochains: [], hasProchains: false, termines: [], hasTermines: false, vide: true, isAdmin: false, regie: () => {}, apercu: () => {} },
      // BE+ TV (chaînes officielles gratuites) et multi-écran des directs BE+ (js/chaines.js, contenus/chaines.js)
      tv: typeof window !== 'undefined' && window.CasaChaines ? window.CasaChaines.vals(this, { plus: () => this.pcPlus(), isAdmin: () => this.state.role === 'admin', connect: () => this.setState({ loginOpen: true, linkSent: false }), offres: () => this.go('offers', { offerTab: 'BE+' }) })
        : { titre: '', intro: '', has: false, chips: [], items: [], multi: () => {}, plus: false, multiReserve: false },
      isHome: V === 'home', isNews: V === 'news', isArticle: V === 'article', isVideos: V === 'videos', isVideo: V === 'video',
      isDisciplines: V === 'disciplines', isDiscipline: V === 'discipline', isClubs: V === 'clubs', isClub: V === 'club',
      isPlayers: V === 'players', isPlayer: V === 'player', isMap: V === 'map', isOffers: V === 'offers', isCheckout: V === 'checkout',
      vidPro, isPartners: V === 'partners', partTarifs, isAbout: V === 'about', isWork: V === 'work', work: workVals, cherwood, isContact: V === 'contact', isAccount: V === 'account',
      isLive: V === 'live', isShop: V === 'shop', isProduct: V === 'product', isOrder: V === 'order',
      showCrumbs: V !== 'home', crumbs, back: () => this.back(),
      goHome: () => this.go('home'), goNews: () => this.go('news'), goVideos: () => this.go('videos'), goClubs: () => this.go('clubs'),
      goPlayers: () => this.go('players'), goMap: () => this.go('map'), goOffers: () => this.go('offers'), goPartners: () => this.go('partners'), goPro: () => this.go('work', { proTab: 'clubs' }),
      goLive: () => this.go('live'), goShop: () => this.go('shop'), goGazette: () => this.go('offers', { offerTab: 'La Gazette' }),
      goContact: () => this.go('contact', { contactSent: false }), goWork: () => this.go('work'), goAccount: () => (s.loggedIn ? this.go('account') : this.setState({ loginOpen: true, linkSent: false })),
      goCheckout: () => this.go('checkout', { subPlan: 'casab', step: 1 }),
      openFeatured: () => this.go('article', { articleId: 'pointe-hague' }),
      openESPH: () => this.go('club', { clubId: 'esph', clubTab: 'matchs' }), openAvranches: () => this.go('club', { clubId: 'us-avranches', clubTab: 'matchs' }),
      rdv, openCupMatch: () => rdv.open(),
      toggleRemind: () => { this.toggleIn('reminders', 'm-cfa-avranches', 'Rappel activé : on vous prévient avant le coup d’envoi', 'Rappel retiré'); },
      remindLabel: s.reminders.indexOf('m-cfa-avranches') >= 0 ? 'Rappel activé ✓' : 'Me le rappeler', remindBg: s.reminders.indexOf('m-cfa-avranches') >= 0 ? 'var(--inv-bg)' : 'var(--surface)', remindFg: s.reminders.indexOf('m-cfa-avranches') >= 0 ? 'var(--on-inv)' : 'var(--ink)',
      hasFeed: feed.length > 0, feed,
      homeArticles: homeOrder.slice(0, 3), homeProducts, videos, vidFmt, lpVideos, hasVideosAll: D.videos.length > 3, videosVide: lpVideos.active && !videos.length, noVideos: !D.videos.length, cityDots,
      q: s.q, onQ: (e) => this.setState({ q: e.target.value }), chips, newsArticles, newsRows, newsRubChips, newsRubVide, newsRubCur: rubCur ? { titre: rubCur.label, accroche: rubCur.accroche } : { titre: '', accroche: '' }, newsEmpty: n === 0 && !newsRubVide, countLabel: n + (n > 1 ? ' articles' : ' article'),
      resetNews: () => this.setState({ q: '', cat: 'Tous', premiumOnly: false, savedOnly: false, newsRub: '' }),
      // Administrateur : importer des articles (Word, PDF, page web, tableur, photos, JSON) depuis la page Actualités, comme dans la boutique
      newsAdmin: s.role === 'admin' && !!window.CasaAdmin,
      newsImport: () => { if (window.CasaAdmin && window.CasaAdmin.importerArticles) window.CasaAdmin.importerArticles(); },
      newsImportFiles: (e) => { const f = Array.prototype.slice.call((e.target && e.target.files) || []); try { e.target.value = ''; } catch (er) {} if (f.length && window.CasaAdmin && window.CasaAdmin.importerArticles) window.CasaAdmin.importerArticles(f); },
      newsGerer: () => { if (window.CasaAdmin && window.CasaAdmin.editSection) window.CasaAdmin.editSection('CASA_ARTICLES'); },
      togglePremiumOnly: () => this.setState({ premiumOnly: !s.premiumOnly }), premiumPressed: s.premiumOnly ? 'true' : 'false', premBg: s.premiumOnly ? 'var(--inv-bg)' : 'var(--surface)', premFg: s.premiumOnly ? 'var(--on-inv)' : 'var(--ink)',
      toggleSavedOnly: () => this.setState({ savedOnly: !s.savedOnly }), savedPressed: s.savedOnly ? 'true' : 'false', savBg: s.savedOnly ? 'var(--inv-bg)' : 'var(--surface)', savFg: s.savedOnly ? 'var(--on-inv)' : 'var(--ink)', savedCount: String(s.saved.length),
      proposeTopic: () => this.go('contact', { subject: 'Proposition de sujet', profile: 'Autre', contactSent: false }),
      proposePlayer: () => this.go('contact', { subject: 'Ma fiche joueur', profile: 'Joueur', contactSent: false, formError: '' }),
      submitResult: () => this.go('contact', { subject: 'Transmettre un résultat — ' + s.dSport, profile: 'Club', contactSent: false }),
      badgeOpen: () => { if (window.CasaBadge) window.CasaBadge.ouvrir(); }, trombiOpen: () => { if (window.CasaBadge) window.CasaBadge.trombinoscope(); },
      lu: { open: () => this.openLineup({ sport: s.dSport || null }), club: () => this.openLineup({ club: s.view === 'club' ? s.clubId : null }), has: !!s.lineupN, n: String(s.lineupN || 0) },
      orderRecap: () => this.go('contact', { subject: 'Résumé vidéo d’un match (220 € TTC)' + (s.view === 'club' ? ' — ' + curC.name : ''), profile: 'Club', contactSent: false }),
      art: artObj, gzSide, related, locked, unlocked: !locked, fontSize: fontSizes[s.fontStep],
      fontUp: () => this.setState({ fontStep: Math.min(3, s.fontStep + 1) }), fontDown: () => this.setState({ fontStep: Math.max(0, s.fontStep - 1) }),
      toggleSummary: () => this.setState({ summary: !s.summary }), summaryOpen: s.summary, summaryPressed: s.summary ? 'true' : 'false', sumBg: s.summary ? 'var(--inv-bg)' : 'var(--surface)', sumFg: s.summary ? 'var(--on-inv)' : 'var(--ink)',
      toggleListen: () => this.ecouter(curA, locked), listening: (s.listening && !s.radioT), voixPct: s.voixPct || '0%', listenPressed: (s.listening && !s.radioT) ? 'true' : 'false', lisBg: (s.listening && !s.radioT) ? 'var(--inv-bg)' : 'var(--surface)', lisFg: (s.listening && !s.radioT) ? 'var(--on-inv)' : 'var(--ink)', listenLabel: (s.listening && !s.radioT) ? 'En écoute' : (maree ? 'Écouter le récit' : 'Écouter'),
      reactions,
      share: () => {
        // Partage de la page affichée, avec son adresse lisible (/actualites/…)
        const url = cbUrlOf(s); const title = document.title;
        this.audience(s, 'partage');
        if (navigator.share) { navigator.share({ title, url }).catch(() => {}); return; }
        try { navigator.clipboard.writeText(url).then(() => this.say('Lien copié'), () => this.say(url)); } catch (e) { this.say(url); }
      },
      vid: curV, otherVideos: videos.filter((v) => v.id !== curV.id), playing: s.playing, notPlaying: !s.playing, togglePlay: () => this.setState({ playing: !s.playing }),
      vidFileUrl: (window.CasaMedia || String)((curV && curV.url) || ''), vidEmbed: curVS.embed || '', vidIsEmbed: !!curVS.embed, vidIsFile: curVS.kind === 'fichier', vidIsLink: curVS.kind === 'lien', vidIsNone: curVS.kind === 'vide', vidOpenLabel: curVS.label, vidHasOpen: !!curVS.label,
      playLabel: s.playing ? 'Pause' : 'Lire la vidéo', playState: s.playing ? 'Lecture en cours' : 'Prêt à lire', vidDim: s.playing ? 0.9 : 0.75,
      isHandisport: V === 'handisport', hs, goHandisport: () => this.go('handisport'),
      disciplines, disc, clubChips, clubFams: lpClubs.active ? [] : clubFams, clubFamSports, hasFamSports: clubFamSports.length > 0 && !lpClubs.active, clubList, lpClubs, clubDisc, goClubsAll: () => this.go('clubs', { clubSport: 'Tous' }), club, clubTabs, tabArticles: s.clubTab === 'articles', tabStaff: s.clubTab === 'staff', tabPlayers: s.clubTab === 'players', tabInfos: s.clubTab === 'infos', tabMatches: s.clubTab === 'matchs', tabAlbum: s.clubTab === 'album',
      roleChips: lpJoueurs.active ? [] : roleChips, sportChips: plSportChips, hasSportChips: plSportChips.length > 0 && !lpJoueurs.active, zoneChips, playerList, lpJoueurs, playerCount: playerList.length + (playerList.length > 1 ? ' profils' : ' profil'), noPlayerList: playerList.length === 0, hasLibres, pl, cityName: s.city, cityClubs,
      // terrain
      lvSponsor: (() => {
        // « Présenté par » (Admin › Encarts sponsors, emplacement Résultats) : le partenaire du sport affiché
        const e = cbEncarts('resultats', s.dSport)[0];
        return e ? { on: true, nom: e.nom, img: e.img, hasImg: !!e.img, noImg: !e.img, fond: e.fond, texte: e.texte, hasTexte: !!e.texte, sport: s.dSport, lien: e.lien || '/partenaires', target: e.lien ? '_blank' : '_self' } : { on: false };
      })(),
      dSports, dComps, hasComps: dComps.length > 0, dZones, hasZones: dZones.length > 0, dNivs, hasNivs: dNivs.length > 0, dSportName: s.dSport, dTabs, sportEmpty: !sportHasData, sportHasData,
      isDemo: sportHasData, srcLabel: (spMaj ? 'Données officielles' + (spAuto.source ? ' (' + spAuto.source.replace(/\s*\(.*\)$/, '') + ')' : '') + ' · mise à jour ' + new Date(spMaj).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) : 'Résultats vérifiés par la rédaction'), srcColor: 'var(--gold-text)',
      // « Mettre à jour » : l'administrateur et les membres autorisés (outil « Mise à jour du Terrain »)
      canMajTerrain: s.role === 'admin' || (s.role === 'writer' && Array.isArray(s.outils) && s.outils.indexOf('terrain') >= 0),
      majTerrain: () => { if (window.CasaAdmin && window.CasaAdmin.openTerrain) window.CasaAdmin.openTerrain(); },
      updatedAgo: spMaj ? new Date(spMaj).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '—',
      ptsRule: ({ Handball: 'Victoire 3 pts · nul 2 pts · défaite 1 pt (barème de la FFHandball, pénalités déduites).', Basketball: 'Victoire 2 pts · défaite 1 pt.', Rugby: 'Victoire 4 pts · nul 2 pts · défaite 0 pt, plus les points de bonus.', 'Volley-ball': 'Points selon le score en sets (barème FFVolley).' })[s.dSport] || 'Victoire 3 pts · nul 1 pt · défaite 0 pt.',
      tabLive: s.dTab === 'live', tabResults: s.dTab === 'results', tabAgenda: s.dTab === 'agenda', tabCal: s.dTab === 'cal', tabTable: s.dTab === 'table', tabPronos: s.dTab === 'pronos',
      liveCards, noLive: liveM.length === 0, resultRows, noResults: resultRows.length === 0, agendaRows, noAgenda: agendaRows.length === 0,
      hasTable: !!tbl, noTable: !tbl, tableRows, scorerRows, hasScorers: scorerRows.length > 0, scorerUnit: s.dSport === 'Basketball' ? 'Points' : s.dSport === 'Rugby' ? 'Essais' : 'Buts', scorerTitle: s.dSport === 'Basketball' ? 'Meilleurs marqueurs' : s.dSport === 'Rugby' ? 'Meilleurs marqueurs d’essais' : 'Meilleurs buteurs',
      calHead: ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((l) => ({ l })), calCells, calTitle: MONTHS_L[month] + ' ' + year,
      calPrev: () => this.setState(month === 0 ? { calMonth: 11, calYear: year - 1, calDay: 1 } : { calMonth: month - 1, calYear: year, calDay: 1 }),
      calNext: () => this.setState(month === 11 ? { calMonth: 0, calYear: year + 1, calDay: 1 } : { calMonth: month + 1, calYear: year, calDay: 1 }),
      calDayLabel: s.calDay + ' ' + MONTHS_L[month].toLowerCase(), calDayMatches, calDayEmpty: calDayMatches.length === 0,
      pronoRows, pronoCount,
      matchOpen: !!mxRaw, mx, closeMatch: () => this.setState({ matchId: null }),
      // boutique
      proposerMaillot:()=>this.go('contact',{subject:'Devis club — maillots personnalisés',contactSent:false,formError:''}),
      shopPosters, hasShopPosters: shopPosters.length > 0, shopPres, showTrailer, trailer, crea, creaBanner, maillots, atl, filExpo,
      introOn: !!s.introOn, skipIntro: () => { clearTimeout(this._introT); this.setState({ introOn: false }); },
      goShopVikings: () => this.go('shop', { shopLine: 'Collection Vikings' }),
      freeShip: FREE + ' €', shopLines, shopSort: s.shopSort, onShopSort: (e) => this.setState({ shopSort: e.target.value }), showCherwoodBanner: s.shopLine === 'Cherwood × Casa' || s.shopLine === 'Tout',
      shopProducts, lpShop, shopVide: lpShop.active && !shopProducts.length, prod, crossSell, sizeGuide: s.sizeGuide,
      prodTabs: [['details', 'Détails'], ['livraison', 'Livraison et retours'], ['etiquette', 'Sur l’étiquette']].map(([id, label]) => ({ label, sel: (s.prodTab || 'details') === id ? 'true' : 'false', pick: () => this.setState({ prodTab: id }) })),
      prodTD: (s.prodTab || 'details') === 'details', prodTL: s.prodTab === 'livraison', prodTE: s.prodTab === 'etiquette', toggleSizeGuide: () => this.setState({ sizeGuide: !s.sizeGuide }),
      persoName: s.persoName, persoNum: s.persoNum, onPersoName: (e) => this.setState({ persoName: e.target.value }), onPersoNum: (e) => this.setState({ persoNum: e.target.value.replace(/\D/g, '').slice(0, 2) }), persoPrice: '8 €',
      qty: String(s.qty), qtyUp: () => this.setState({ qty: s.qty + 1 }), qtyDown: () => this.setState({ qty: Math.max(1, s.qty - 1) }),
      lineTotal: eur((unit + persoFee) * s.qty), prodError: s.prodError,
      addToCart: () => {
        if(prod.rupture) { this.say('Ce produit est en rupture de stock.'); return; }
        if(prod.duo && !variantes.some(v=>v.raw===s.size)){this.setState({prodError:'Choisissez la taille et la pointure.'});return;}
        if (curPr.sizes && !s.size) { this.setState({ prodError: 'Choisissez une ' + (curPr.priceBySize ? 'valeur' : 'taille') + '.' }); return; }
        const perso = curPr.perso && s.persoName.trim() ? (s.persoName.toUpperCase() + (s.persoNum ? ' ' + s.persoNum : '')) : '';
        this.addLine(curPr, ci, s.size, s.qty, perso, unit + persoFee);
      },
      cartOpen: s.cartOpen, openCart: () => this.setState({ cartOpen: true, menuOpen: false }),
      // Icône panier du haut : ouvre la boutique ; le panier s'ouvre s'il contient des articles ou si l'on est déjà dans la boutique
      openShopCart: () => (cartCount > 0 || s.view === 'shop' || s.view === 'product' ? this.setState({ cartOpen: true, menuOpen: false, moreOpen: false }) : this.go('shop')), closeCart: () => this.setState({ cartOpen: false }),
      cartLines, cartCount: String(cartCount), hasCart: cartCount > 0, cartEmpty: cartCount === 0, cartAria: 'Panier, ' + cartCount + ' article(s)',
      cartSub: eur(sub), hasDiscount: disc10 > 0, discount: eur(disc10), cartNet: eur(net),
      shipMsg: net >= FREE ? 'Livraison offerte ✓' : 'Plus que ' + eur(FREE - net) + ' pour la livraison offerte', shipPct: Math.min(100, Math.round(net / FREE * 100)) + '%',
      goOrder: () => this.go('order', { orderDone: false }), shipOpts, shipCost: shipPrice ? eur(shipPrice) : 'Offerte', needAddress: s.ship === 'home',
      giftWrap: s.giftWrap, toggleGift: () => this.setState({ giftWrap: !s.giftWrap }), orderTotal: eur(total), orderOpen: !s.orderDone, orderDone: s.orderDone, orderNo: s.orderNo,
      payBusy: !!s.payBusy, payLabel: s.payBusy ? 'Ouverture du paiement sécurisé…' : 'Payer ' + eur(total),
      orderNote: !s.orderPaid ? 'Le paiement en ligne ouvre très bientôt : l’équipe Casa Besports vous recontacte par e-mail pour régler votre commande.' : s.ship === 'cherwood' ? 'Votre commande vous attend chez Cherwood, à Cherbourg, sous 24 h.' : s.ship === 'stade' ? 'Retrait au stand Casa Besports lors du prochain grand match.' : 'Livraison prévue sous 2 à 4 jours ouvrés.',
      placeOrder: () => {
        if (!s.name.trim() || !validEmail || (s.ship === 'home' && !s.address.trim())) { this.setState({ formError: 'Nom, e-mail valide' + (s.ship === 'home' ? ' et adresse' : '') + ' requis.' }); return; }
        if (s.cart.some(l=>!X.products.some(p=>p.id===l.id && p.disponibilite!=='rupture'))) {this.setState({formError:'Retirez les articles indisponibles avant de commander.'});return;}
        if (!s.cart.length) { this.setState({ formError: 'Votre panier est vide.' }); return; }
        if (s.payBusy) return;
        // Paiement en ligne (Stripe) : les prix sont recalculés côté serveur. Sinon (pas encore activé), la commande part à l'équipe.
        const lignes = s.cart.map((l) => { const p = X.products.find((x) => x.id === l.id); return { id: l.id, size: l.size, qty: l.qty, perso: l.perso || '', variant: l.code || (p && p.colors[l.color] ? p.colors[l.color].name : ''), ...(l.config ? { config: l.config } : {}) }; });
        // Maillots dessinés à la main : le dessin (déjà déposé) part à l’équipe dans la Messagerie, avec la composition
        const dessins = s.cart.filter((l) => l.piece && l.piece.chemin);
        if (dessins.length && window.CasaAuth && window.CasaAuth.saveLead) { try { window.CasaAuth.saveLead({ source: 'Boutique', nom: s.name.trim(), email: s.email.trim(), sujet: 'Maillot dessiné à la main', message: dessins.map((l) => '• ' + l.size + (l.perso ? ' · ' + l.perso : '') + ' · ' + l.config).join('\n'), consentement: 'non', page: 'boutique', pieces: dessins.map((l) => l.piece) }).catch(() => {}); } catch (e) {} }
        try { if (window.CasaAudience) s.cart.forEach((l) => window.CasaAudience.compter('produit', l.id, 'commande')); } catch (e) {}
        this.payOnline({ type: 'commande', lignes, livraison: s.ship, emballage: !!s.giftWrap, email: s.email.trim(), nom: s.name.trim() }, () => {
        const no = 'CB-' + String(Date.now()).slice(-6);
        try { if (window.CasaAudience) s.cart.forEach((l) => window.CasaAudience.compter('produit', l.id, 'achat')); } catch (e) {}
        this.crmCapture({ name: s.name.trim(), email: s.email, city: s.city || '', source: 'Boutique', type: 'Supporter', consent: '?', note: 'Commande ' + no + ' · ' + eur(total) });
        this.setState({ orderDone: true, orderNo: no, orderPaid: false, cart: [], formError: '', orders: s.orders.concat([{ label: 'Commande ' + no, detail: cartCount + ' article(s) · ' + eur(total), status: 'À régler' }]) });
        try { window.scrollTo(0, 0); } catch (e) {}
        });
      },
      // abonnements
      offerTabs, periods, offerCards, offerTabGazette: s.offerTab === 'La Gazette' || s.offerTab === 'Tout',
      subName: sp.name, subPrice: eur(priceOf(s.subPlan)) + ' ' + perLabel, subNote: period === 'an' ? '2 mois offerts · paiement annuel' : 'Sans engagement · résiliable à tout moment',
      subNeedsAddress, isGift: s.isGift && !sp.arPro && !sp.clubPro, giftOk: !sp.arPro && !sp.clubPro, toggleIsGift: () => this.setState({ isGift: !s.isGift }),
      subJeunes: !!sp.jeunes, jeuneOk: !!s.jeuneOk, toggleJeune: () => this.setState({ jeuneOk: !s.jeuneOk }),
      jeuneLabel: s.isGift ? 'Je certifie que le bénéficiaire a moins de 26 ans, ou qu’il est étudiant ou apprenti.' : 'Je certifie avoir moins de 26 ans, ou être étudiant ou apprenti. L’équipe peut demander un justificatif.',
      subFamille: !!sp.famille && !s.isGift, subClubPro: !!sp.clubPro,
      nameLabel: s.isGift ? 'Prénom du bénéficiaire' : 'Prénom', emailLabel: s.isGift ? 'E-mail du bénéficiaire' : 'E-mail',
      steps, step1: s.step === 1, step2: s.step === 2, step3: s.step === 3, step4: s.step === 4,
      nextStep: () => { if (s.subPending) this.setState({ subPending: false }); if (s.step === 2 && (!s.name.trim() || !validEmail || (sp.paper && !s.address.trim()))) { this.setState({ formError: 'Prénom, e-mail valide' + (sp.paper ? ' et adresse postale' : '') + ' requis.' }); return; } if (s.step === 2 && sp.jeunes && !s.jeuneOk) { this.setState({ formError: 'Cochez la case qui certifie l’âge ou le statut pour BE+ Jeunes.' }); return; } if (s.step === 2 && sp.clubPro && !s.loggedIn) { this.setState({ formError: 'Club PRO : connectez-vous d’abord avec le compte du correspondant ou de l’encadrant du club.' }); return; } this.setState({ step: s.step + 1, formError: '' }); },
      prevStep: () => this.setState({ step: Math.max(1, s.step - 1), formError: '' }),
      confirmSub: () => {
        if (s.payBusy) return;
        this.payOnline({ type: 'abonnement', formule: s.subPlan, periode: period === 'an' ? 'an' : 'mois', cadeau: !!s.isGift && !sp.arPro && !sp.clubPro, jeunes: sp.jeunes ? !!s.jeuneOk : undefined, email: s.email.trim(), nom: s.name.trim(), adresse: sp.paper ? s.address.trim() : '' }, () => {
        // Paiement en ligne pas encore activé : la demande part à l'équipe, sans activer l'abonnement
        this.crmCapture({ name: s.name.trim(), email: s.email, source: 'Abonnement', type: s.isGift ? 'Supporter' : 'Abonné', consent: '?', note: sp.name + (s.isGift ? ' (cadeau)' : '') + ' · paiement à régler' });
        this.setState({ step: 4, subPending: true, orders: s.orders.concat([{ label: sp.name + (s.isGift ? ' (cadeau)' : ''), detail: eur(priceOf(s.subPlan)) + ' ' + perLabel, status: 'À régler' }]) });
        this.say('Demande d’abonnement envoyée');
        });
      },
      doneTitle: s.subPending ? 'Demande envoyée, merci ' + (s.name || '') : s.isGift ? 'Cadeau envoyé à ' + (s.name || 'votre proche') : 'Bienvenue, ' + (s.name || 'supporter'),
      doneText: !s.subPending && sp.clubPro ? 'Dernière étape : ouvrez le Vestiaire de votre club et touchez « Activer Club PRO ». Le badge et la vitrine de vos sponsors apparaissent alors sur la fiche du club.' + (sp.arPro ? ' L’Analyse vidéo Pro est déjà débloquée sur ce compte.' : '') : !s.subPending && sp.famille && !s.isGift ? 'BE+ Famille est actif. Ajoutez vos 3 proches dans Mon espace : il leur suffit ensuite de se connecter avec leur adresse e-mail.' : !s.subPending && sp.arPro ? 'L’Analyse vidéo Pro est débloquée sur ce compte : vidéo entière, rapport, captures et montage des temps forts.' : s.subPending ? 'Le paiement en ligne ouvre très bientôt. L’équipe Casa Besports vous écrit à ' + (s.email || 'votre adresse') + ' pour régler ' + sp.name + ' ; l’abonnement sera activé dès le paiement reçu.' : s.isGift ? 'Un e-mail avec la carte cadeau vient de partir.' : sp.gazette ? (sp.paper ? 'Votre premier numéro papier part au prochain bouclage. La liseuse est déjà ouverte.' : 'Le dernier numéro est disponible dans la liseuse.') : 'Tous les contenus Premium sont débloqués.',
      doneCta: () => (!s.subPending && sp.clubPro ? this.go('vestiaire') : !s.subPending && sp.famille && !s.isGift ? this.go('account') : !s.subPending && sp.arPro ? this.go('video', { videoId: 'analyse' }) : s.subPending ? this.go('offers') : sp.gazette && !s.isGift ? this.setState({ readerOpen: true, page: 0 }) : this.go('article', { articleId: 'pointe-hague' })), doneCtaLabel: !s.subPending && sp.clubPro ? 'Ouvrir le Vestiaire' : !s.subPending && sp.famille && !s.isGift ? 'Ajouter mes proches' : !s.subPending && sp.arPro ? 'Ouvrir l’analyse vidéo' : s.subPending ? 'Revenir aux abonnements' : sp.gazette && !s.isGift ? 'Ouvrir la Gazette' : 'Lire un article Premium',
      subPayLabel: s.payBusy ? 'Ouverture du paiement sécurisé…' : 'Payer ' + eur(priceOf(s.subPlan)) + ' ' + perLabel, payError: s.step === 3 ? s.formError : '',
      cancelLabel: s.paidSubs ? 'Gérer ou résilier' : 'Résilier',
      // Abonnement payé en ligne : espace client Stripe (carte, factures, résiliation)
      cancelSub: () => {
        if (s.paidSubs && window.CasaPaiement) { window.CasaPaiement.portail().catch((e) => this.say(e.message)); return; }
        this.setState({ subs: { casab: false, gazette: null } }); this.say('Abonnements résiliés');
      },
      // liseuse
      readerOpen: s.readerOpen, openReader: () => this.setState({ readerOpen: true, page: 0, menuOpen: false }), closeReader: () => this.setState({ readerOpen: false }),
      pageNo: String(pIdx + 1), pageTotal: String(NP), pg, tocSecs, gzStrip, thumbs, quiz, gzOlisto: () => this.go('olisto'), ...(() => {
        // Page « Les partenaires » de la Gazette : les vrais partenaires (section Partenaires), le premier Platinum en grand
        const vrais = partners.filter((p) => p.real !== false);
        const main = vrais.find((p) => /platinum/i.test(p.tier || '')) || null;
        const ouvrir = (p) => () => { this.setState({ readerOpen: false }); if (p.id === 'olisto') this.go('olisto'); else this.go('partners', { partnerId: p.id }); };
        return {
          adMain: main ? { name: main.name, kick: 'Partenaire ' + main.tier, tag: main.perk || main.sector || '', txt: main.desc || main.sector || '', legal: /cr[ée]dit/i.test((main.sector || '') + ' ' + (main.desc || '')) ? 'Un crédit vous engage et doit être remboursé. Vérifiez vos capacités de remboursement avant de vous engager.' : '', open: ouvrir(main) } : null,
          hasAdMain: !!main,
          adPartners: vrais.filter((p) => p !== main).map((p) => Object.assign({}, p, { perk: p.perk || '', hasLogo: !!p.logo, noLogo: !p.logo, open: ouvrir(p) }))
        };
      })(), quizScore, quizTotal: String(G.quiz.length),
      pagePrev: () => this.gzGo(pIdx - 1), pageNext: () => this.gzGo(pIdx + 1), noPrev: pIdx === 0, noNext: pIdx >= NP - 1,
      prevLabel: pIdx > 0 ? 'Page précédente : ' + G.pages[pIdx - 1].title : 'Première page', nextLabel: pIdx < NP - 1 ? 'Page suivante : ' + G.pages[pIdx + 1].title : 'Dernière page',
      gotoToc: () => this.gzGo(G.idx('toc')), gotoChoc: () => this.gzGo(chocI), chocPage: chocP ? chocP.n : 0, hasChoc: G.pages.some((p) => p.kind === 'choc'),
      gzCover: (() => { const N = window.CASA_GAZETTE_NUMERO || {}; return { numero: 'N°' + (N.numero || '1'), date: N.date || '', mention: N.mention || '', surtitre: N.surtitre || '', titre: N.titre || 'La Gazette du Cotentin', accroche: N.accroche || '', image: N.image || 'assets/gz_cover.jpg', legende: N.legende || '', hasLegende: !!N.legende, numDate: 'N°' + (N.numero || '1') + (N.date ? ' · ' + N.date : '') }; })(), gzProg: Math.round((pIdx + 1) / NP * 100) + '%', gzCanEdit: s.role === 'admin' && !window.CASA_APERCU, gzEdit: () => { this.setState({ readerOpen: false }); if (window.CasaAdmin && window.CasaAdmin.editGazette) window.CasaAdmin.editGazette(pIdx); }, gzVote, gzCount: String(NP),
      // Thème de La Gazette : Marée (comme le site), Papier journal (noir et blanc) ou Couchant ; gardé sur l'appareil
      gzThemeCls: 'gz-th-' + (s.gzTheme || this.readLS('cb-gz-theme', 'maree')), gzThemeLabel: { maree: 'Marée', papier: 'Papier', couchant: 'Couchant' }[s.gzTheme || this.readLS('cb-gz-theme', 'maree')] || 'Marée',
      gzThemes: [['maree', 'Marée'], ['papier', 'Papier journal'], ['couchant', 'Couchant']].map(([id, label]) => { const on = (s.gzTheme || this.readLS('cb-gz-theme', 'maree')) === id; return { label, id, sel: on ? 'true' : 'false', cls: on ? 'is-on' : '', pick: () => { this.writeLS('cb-gz-theme', id); this.setState({ gzTheme: id }); } }; }),
      readerSize: readerSizes[s.readerFont], readerFontLabel: ['A', 'A+', 'A++'][s.readerFont], readerFont: () => this.setState({ readerFont: (s.readerFont + 1) % 3 }),
      goGazetteFromReader: () => this.go('offers', { offerTab: 'La Gazette' }),
      // formulaires
      name: s.name, email: s.email, address: s.address, subject: s.subject, profile: s.profile, message: s.message, formError: s.formError,
      onName: (e) => this.setState({ name: e.target.value }), onEmail: (e) => this.setState({ email: e.target.value }), onAddress: (e) => this.setState({ address: e.target.value }), onSubject: (e) => this.setState({ subject: e.target.value }),
      onProfile: (e) => this.setState({ profile: e.target.value }), onMessage: (e) => this.setState({ message: e.target.value }),
      contactOpen: !s.contactSent, contactSent: s.contactSent,
      // Fiche joueur (profil « Joueur ») : accord explicite avant toute publication (RGPD, droit à l'image)
      isJoueurForm: s.profile === 'Joueur', jDisc: s.jDisc || '', jClub: s.jClub || '', jPoste: s.jPoste || '', jPhoto: s.jPhoto || '', jAge: !!s.jAge, jPub: !!s.jPub, jDroits: !!s.jDroits,
      onJDisc: (e) => this.setState({ jDisc: e.target.value }), onJClub: (e) => this.setState({ jClub: e.target.value }), onJPoste: (e) => this.setState({ jPoste: e.target.value }), onJPhoto: (e) => this.setState({ jPhoto: e.target.value }),
      onJAge: (e) => this.setState({ jAge: !!e.target.checked }), onJPub: (e) => this.setState({ jPub: !!e.target.checked }), onJDroits: (e) => this.setState({ jDroits: !!e.target.checked }),
      sendContact: () => { const joueur = s.profile === 'Joueur';
        if (joueur && (!s.name.trim() || !validEmail || !(s.jDisc || '').trim() || !(s.jClub || '').trim())) { this.setState({ formError: 'Nom, e-mail valide, discipline et club sont requis.' }); return; }
        if (joueur && (!s.jAge || !s.jPub)) { this.setState({ formError: 'Cochez les deux accords obligatoires pour que votre fiche puisse être publiée.' }); return; }
        if (joueur) { const fiche = 'FICHE JOUEUR — à ajouter dans Admin › Contenus › Joueurs après vérification\nNom : ' + s.name.trim() + '\nDiscipline : ' + s.jDisc.trim() + '\nClub : ' + s.jClub.trim() + '\nPoste : ' + ((s.jPoste || '').trim() || '—') + '\nPhoto : ' + ((s.jPhoto || '').trim() || 'à envoyer en réponse à ce message') + '\nAccords donnés le ' + new Date().toLocaleString('fr-FR') + ' : 15 ans ou plus, ou accord du représentant légal ✓ · publication du nom, club, poste et photo ✓ · droits sur la photo ' + (s.jDroits ? '✓' : 'non confirmés (ne pas publier la photo)') + '\n\n' + (s.message || '').trim();
          this.setState({ contactSent: true, formError: '' }); this.crmCapture({ avecPieces: true, name: s.name.trim(), email: s.email, source: 'Fiche joueur', type: 'Joueur', consent: 'oui', subject: s.subject || 'Fiche joueur', profile: 'Joueur', message: fiche, note: 'Fiche joueur — ' + s.jDisc.trim() + ' · ' + s.jClub.trim() }); return; }
        if (!s.name.trim() || !validEmail || !s.message.trim()) { this.setState({ formError: 'Nom, e-mail valide et message sont requis.' }); return; } this.setState({ contactSent: true, formError: '' }); const isOl = /olisto/i.test(s.subject || ''); if (isOl) this.forwardOlisto({ nom: s.name.trim(), email: s.email.trim(), telephone: (s.olPhone || '').trim(), sujet: s.subject || '', message: s.message.trim() }); this.crmCapture({ avecPieces: true, name: s.name.trim(), email: s.email, phone: isOl ? (s.olPhone || '').trim() : '', source: isOl ? 'Formulaire OlistO' : /^Maillot sur mesure/.test(s.subject||'') ? 'Maillot sur mesure' : 'Formulaire contact', type: ({ Club: 'Club', Annonceur: 'Annonceur', Partenaire: 'Partenaire' })[s.profile] || 'Supporter', consent: '?', subject: s.subject, profile: s.profile, message: s.message.trim(), note: (s.subject ? s.subject + ' — ' : '') + s.message.trim().slice(0, 200) }); },
      olForm: (() => {
        const K = this.partnerContact((X.partners || []).find((p) => p.id === 'olisto'));
        const on = /olisto/i.test(s.subject || '') && !!(K.email || K.tel);
        const body = (s.message || '').trim() + '\n\n' + (s.name || '').trim() + (s.olPhone ? ' · ' + s.olPhone : '') + (s.email ? ' · ' + s.email : '');
        return { on, nom: K.nom || 'OlistO', email: K.email, tel: K.tel, mailHref: K.mailHref, telHref: K.telHref, phone: s.olPhone || '', onPhone: (e) => this.setState({ olPhone: e.target.value }),
          sentOk: on && s.olFwd === 'ok', sentKo: on && s.olFwd === 'ko' && !!K.email, mailFull: K.email ? K.mailHref + '?subject=' + encodeURIComponent(s.subject || 'Demande OlistO') + '&body=' + encodeURIComponent(body) : '' };
      })(),
      newMessage: () => this.setState({ contactSent: false, message: '', subject: '', olFwd: null, ctPieces: [], ctPjEtat: null, ctPjErr: '' }),
      // Pièces jointes du formulaire de contact (5 au plus, 10 Mo chacune)
      ctPj: (() => {
        const A = window.CasaAuth, on = !!(A && A.on && A.uploadPiece), L = s.ctPieces || [];
        const ext = (n) => { const e = String(n || '').split('.'); return e.length > 1 ? e.pop().slice(0, 4).toUpperCase() : 'FICHIER'; };
        const kb = (o) => o >= 1048576 ? (o / 1048576).toFixed(1).replace('.', ',') + ' Mo' : Math.max(1, Math.round(o / 1024)) + ' Ko';
        return { on, accept: on ? A.PIECES_ACCEPT : '', liste: L.map((p) => ({ nom: p.nom, taille: kb(p.taille), ext: ext(p.nom), retirer: () => this.setState({ ctPieces: (this.state.ctPieces || []).filter((x) => x.id !== p.id) }) })),
          has: L.length > 0, plein: L.length >= 5, pasPlein: L.length < 5,
          onFichiers: (e) => {
            const files = e && e.target && e.target.files ? Array.from(e.target.files) : []; try { e.target.value = ''; } catch (er) {}
            const cur = (this.state.ctPieces || []).slice();
            files.forEach((f) => { if (cur.length >= 5) { this.say('5 pièces jointes au plus'); return; } const er = A.pieceOk(f); if (er) { this.say(er); return; } cur.push({ id: Math.random().toString(36).slice(2), file: f, nom: f.name, taille: f.size }); });
            this.setState({ ctPieces: cur });
          },
          envoi: s.ctPjEtat === 'envoi', ok: s.ctPjEtat === 'ok', ko: s.ctPjEtat === 'ko', err: s.ctPjErr || '', n: String(s.ctPjN || 0), nPlur: (s.ctPjN || 0) > 1 ? 's' : '' };
      })(),
      goals, partnerContact: () => this.go('contact', { subject: 'Partenariat — ' + s.goal, profile: 'Entreprise', contactSent: false }),
      nlOpen: !s.nlDone, nlDone: s.nlDone, nlEmail: s.nlEmail, onNl: (e) => this.setState({ nlEmail: e.target.value }),
      subscribeNl: () => { if (/.+@.+\..+/.test(s.nlEmail)) { this.setState({ nlDone: true }); this.crmCapture({ email: s.nlEmail, name: s.nlEmail.split('@')[0], source: 'Newsletter', consent: 'oui', note: 'Inscription au récap du lundi' }); } else this.say('Saisissez un e-mail valide'); },
      // compte
      loggedIn: s.loggedIn, loggedOut: !s.loggedIn, initial: (s.name || s.email || 'C')[0].toUpperCase(),
      accountLabel: s.loggedIn ? 'Mon espace' : 'Connexion', accountBg: s.loggedIn ? 'var(--inv-bg)' : 'var(--surface)', accountFg: s.loggedIn ? 'var(--on-inv)' : 'var(--text)',
      accountClick: () => (s.loggedIn ? this.go('account') : this.setState({ loginOpen: true, linkSent: false, formError: '' })),
      subscribed, notSubscribed: !subscribed, subStatus,
      displayName: s.name || s.email.split('@')[0] || 'supporter',
      alerts, artChoix, followList, noFollows: followList.length === 0, savedArticles, noSaved: savedArticles.length === 0,
      orders: s.orders, noOrders: s.orders.length === 0, famille: window.CasaOffres && V === 'account' ? window.CasaOffres.famille(this) : { show: false },
      logout: () => { if (window.CasaAuth && window.CasaAuth.on) window.CasaAuth.signOut().catch(() => {}); this.setState({ loggedIn: false, role: null, subs: { casab: false, gazette: null } }); this.go('home'); this.say('Vous êtes déconnecté'); },
      loginOpen: s.loginOpen, openLogin: () => this.setState({ loginOpen: true, linkSent: false, formError: '', loginMode: 'password', resetSent: false }), closeLogin: () => this.setState({ loginOpen: false }),
      linkSent: s.linkSent, linkNotSent: !s.linkSent,
      sendLink: () => {
        if (!validEmail) { this.setState({ formError: 'Saisissez un e-mail valide.' }); return; }
        if (!authLive) { this.setState({ linkSent: true, formError: '' }); return; }
        if (this.dupWarn(s.email.trim().toLowerCase())) return;
        this.setState({ authBusy: true, formError: '' });
        window.CasaAuth.sendEmail(s.email.trim().toLowerCase(), s.name.trim()).then(() => this.setState({ authBusy: false, linkSent: true, codeType: 'email', mailCode: '', formError: '', lienMsg: '' }), (e) => this.setState({ authBusy: false, formError: e.message }));
      },
      // Code à 6 chiffres de l'e-mail : connecte ICI (appli BE+ comprise), même si le lien s'ouvre ailleurs
      mailCode: s.mailCode, onMailCode: (e) => this.setState({ mailCode: e.target.value }),
      codeIsReset: s.codeType === 'recovery', codeIsLogin: s.codeType !== 'recovery',
      verifyMailLabel: s.authBusy ? 'Vérification…' : 'Valider le code et me connecter',
      verifyMail: () => {
        const code = String(s.mailCode || '').replace(/\D/g, '');
        if (!/^\d{6,10}$/.test(code)) { this.setState({ formError: 'Saisissez le code à 6 chiffres reçu par e-mail.' }); return; }
        if (!authLive) { this.setState({ loggedIn: true, loginOpen: false, linkSent: false }); return; }
        this.setState({ authBusy: true, formError: '' });
        window.CasaAuth.verifyEmailCode(s.email, code, s.codeType).then(() => this.setState({ authBusy: false, mailCode: '' }), (e) => this.setState({ authBusy: false, formError: e.message }));
      },
      lienMsg: s.lienMsg || '', closeLienMsg: () => this.setState({ lienMsg: '' }),
      backFromLink: () => this.setState({ linkSent: false, resetSent: false, mailCode: '', formError: '', loginMode: s.codeType === 'recovery' ? 'reset' : 'email' }),
      resendMail: () => {
        if (!authLive) return;
        this.setState({ authBusy: true, formError: '', mailCode: '' });
        const A = window.CasaAuth, mail = s.email.trim().toLowerCase();
        (s.codeType === 'recovery' ? A.resetPassword(mail) : A.sendEmail(mail, s.name.trim())).then(() => { this.setState({ authBusy: false }); this.say('Nouvel e-mail envoyé à ' + mail); }, (e) => this.setState({ authBusy: false, formError: e.message }));
      },
      authLive, authDemo: !authLive, authBusy: s.authBusy,
      loginByEmail: s.loginMode === 'email', loginByPhone: s.loginMode === 'phone',
      loginByEmailAria: s.loginMode === 'email' ? 'true' : 'false', loginByPhoneAria: s.loginMode === 'phone' ? 'true' : 'false',
      loginEmailCls: s.loginMode === 'email' ? 'btn btn-dark' : 'btn btn-ghost', loginPhoneCls: s.loginMode === 'phone' ? 'btn btn-dark' : 'btn btn-ghost',
      setLoginEmail: () => this.setState({ loginMode: 'email', formError: '' }), setLoginPhone: () => this.setState({ loginMode: 'phone', formError: '' }),
      // ----- mot de passe -----
      loginByPw: s.loginMode === 'password', loginBySignup: s.loginMode === 'email' || s.loginMode === 'phone', loginByReset: s.loginMode === 'reset',
      loginNotReset: s.loginMode !== 'reset',
      loginPwCls: s.loginMode === 'password' || s.loginMode === 'reset' ? 'btn btn-dark' : 'btn btn-ghost', loginNewCls: s.loginMode === 'email' || s.loginMode === 'phone' ? 'btn btn-dark' : 'btn btn-ghost',
      loginPwAria: s.loginMode === 'password' ? 'true' : 'false', loginNewAria: s.loginMode === 'email' || s.loginMode === 'phone' ? 'true' : 'false',
      setLoginPw: () => this.setState({ loginMode: 'password', formError: '', resetSent: false, pwFailId: '' }), setLoginNew: () => this.setState({ loginMode: 'email', formError: '' }),
      setLoginReset: () => this.setState({ loginMode: 'reset', formError: '', resetSent: false, email: s.email || (/@/.test(s.loginId) ? s.loginId : '') }),
      loginId: s.loginId, onLoginId: (e) => this.setState({ loginId: e.target.value }), pw: s.pw, onPw: (e) => this.setState({ pw: e.target.value }), pwType: s.pwShow ? 'text' : 'password', pwEye: s.pwShow ? 'Masquer' : 'Voir', pwEyeAria: s.pwShow ? 'Masquer le mot de passe' : 'Afficher le mot de passe', pwShown: s.pwShow ? 'true' : 'false', togglePwShow: (e) => { if (e && e.preventDefault) e.preventDefault(); this.setState({ pwShow: !s.pwShow }); }, pw2: s.pw2, onPw2: (e) => this.setState({ pw2: e.target.value }),
      pwLoginLabel: s.authBusy ? 'Connexion…' : 'Se connecter',
      pwLogin: () => {
        if (!s.loginId.trim() || !s.pw) { this.setState({ formError: 'Saisissez votre identifiant et votre mot de passe.' }); return; }
        if (!authLive) { this.setState({ loggedIn: true, loginOpen: false }); return; }
        this.setState({ authBusy: true, formError: '' });
        window.CasaAuth.signInPassword(s.loginId, s.pw).then(() => this.setState({ authBusy: false, pw: '', pwFailId: '' }), (e) => {
          const id = s.loginId.trim(), mail = /@/.test(id);
          if (e && e.code === 'identifiants') this.setState({ authBusy: false, pwFailId: id, formError: mail ? e.message : 'Mot de passe refusé. Pas de souci : recevez un code par SMS pour vous connecter tout de suite (et choisir un nouveau mot de passe si besoin).' });
          else this.setState({ authBusy: false, formError: e.message });
        });
      },
      // Mot de passe refusé : connexion en un geste par un code (e-mail ou SMS), sans créer de nouveau compte
      pwFail: !!s.pwFailId, pwFailLabel: s.authBusy ? 'Envoi…' : (/@/.test(s.pwFailId) ? 'Recevoir un code par e-mail' : 'Recevoir un code par SMS'),
      pwFailCode: () => {
        const id = s.pwFailId;
        if (!/@/.test(id)) { this.setState({ loginMode: 'phone', phone: id, codeSent: false, pwFailId: '', formError: '' }); return; }
        const mail = id.toLowerCase();
        this.setState({ authBusy: true, formError: '' });
        window.CasaAuth.sendCode(mail).then(() => this.setState({ authBusy: false, email: mail, linkSent: true, codeType: 'email', mailCode: '', pwFailId: '' }), (e) => this.setState({ authBusy: false, formError: e.message }));
      },
      resetSent: s.resetSent, resetNotSent: !s.resetSent, resetLabel: s.authBusy ? 'Envoi…' : 'Recevoir le lien de réinitialisation',
      sendReset: () => {
        if (!validEmail) { this.setState({ formError: 'Saisissez l’e-mail de votre compte.' }); return; }
        if (!authLive) { this.setState({ resetSent: true }); return; }
        this.setState({ authBusy: true, formError: '' });
        window.CasaAuth.resetPassword(s.email).then(() => this.setState({ authBusy: false, resetSent: true, linkSent: true, codeType: 'recovery', mailCode: '', email: s.email.trim().toLowerCase() }), (e) => this.setState({ authBusy: false, formError: e.message }));
      },
      pwOpen: s.pwOpen && s.loggedIn, hasPassword: s.hasPassword,
      // Anti-doublon : identifiant du compte, e-mail à ajouter si le compte a été créé par SMS, vérification de la connexion
      pwIdent: (() => { const A = window.CasaAuth; const i = A && A.identifiant ? A.identifiant() : null; return i ? i.label : (s.email || s.phone || ''); })(),
      pwHasIdent: !!(window.CasaAuth && window.CasaAuth.identifiant && window.CasaAuth.identifiant()),
      pwNeedEmail: !!(authLive && window.CasaAuth.user && !window.CasaAuth.user.email && !window.CasaAuth.user.emailPending && window.CasaAuth.user.phone),
      pwEmail: s.pwEmail || '', onPwEmail: (e) => this.setState({ pwEmail: e.target.value, dupFound: '' }),
      dupFound: s.dupFound || '', noDup: !s.dupFound,
      dupDeleteLabel: s.authBusy ? 'Suppression…' : 'Supprimer ce nouveau compte et me connecter avec mon e-mail',
      dupDelete: () => {
        const mail = s.dupFound;
        if (!confirm('Ce compte créé avec votre mobile va être supprimé. Vous vous connecterez ensuite avec ' + mail + '. Continuer ?')) return;
        this.setState({ authBusy: true, formError: '' });
        window.CasaAuth.deleteDuplicate().then(() => { this.setState({ authBusy: false, pwOpen: false, dupFound: '', loggedIn: false, loginOpen: true, loginMode: 'email', email: mail, loginId: mail, linkSent: false }); this.say('Compte en double supprimé : connectez-vous avec ' + mail); }, (e) => this.setState({ authBusy: false, formError: e.message }));
      },
      dupKeep: () => this.setState({ dupFound: '', pwEmail: '', formError: '' }),
      pwChecked: !!(s.pwCheck && s.pwCheck.verifie), pwCheckFailed: !!(s.pwCheck && !s.pwCheck.verifie),
      pwCheckIdent: (s.pwCheck && s.pwCheck.identifiant) || '', pwCheckWhy: (s.pwCheck && s.pwCheck.raison) || '',
      pwEmailSent: s.pwEmailSent || '', hasPwEmailSent: !!s.pwEmailSent, pwTitle: s.hasPassword && !(window.CasaAuth && window.CasaAuth.recovery) ? 'Changer mon mot de passe' : (window.CasaAuth && window.CasaAuth.recovery ? 'Nouveau mot de passe' : 'Vous êtes connecté'),
      pwWelcome: !s.hasPassword && !(window.CasaAuth && window.CasaAuth.recovery), pwNotWelcome: !(!s.hasPassword && !(window.CasaAuth && window.CasaAuth.recovery)),
      pwBtnLabel: s.hasPassword ? 'Changer mon mot de passe' : 'Créer mon mot de passe', pwDone: s.pwDone, pwNotDone: !s.pwDone, pwSaveLabel: s.authBusy ? 'Enregistrement…' : 'Enregistrer le mot de passe',
      openPw: () => this.setState({ pwOpen: true, pw: '', pw2: '', pwDone: false, formError: '' }),
      closePw: () => { const u = window.CasaAuth && window.CasaAuth.user; if (u && !s.hasPassword) this.writeLS('cb-pw-later-' + u.id, true); if (window.CasaAuth) window.CasaAuth.recovery = false; this.setState({ pwOpen: false, formError: '' }); },
      savePw: () => {
        if (String(s.pw).length < 8) { this.setState({ formError: 'Le mot de passe doit contenir au moins 8 caractères.' }); return; }
        if (s.pw !== s.pw2) { this.setState({ formError: 'Les deux mots de passe ne sont pas identiques.' }); return; }
        if (!authLive) { this.setState({ pwDone: true, hasPassword: true }); return; }
        const A = window.CasaAuth, mail = String(s.pwEmail || '').trim().toLowerCase();
        const needMail = !!(A.user && !A.user.email && !A.user.emailPending && A.user.phone);
        if (needMail && mail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) { this.setState({ formError: 'Adresse e-mail invalide (ou laissez la case vide).' }); return; }
        this.setState({ authBusy: true, formError: '', dupFound: '' }); this._pwFlow = true;
        // 1. Compte créé par SMS : on rattache l'e-mail AVANT le mot de passe. Supabase refuse une adresse déjà prise
        //    par un autre compte : on le dit tout de suite au lieu de laisser deux comptes pour la même personne.
        const etape1 = needMail && mail ? A.linkEmail(mail).then(() => mail) : Promise.resolve('');
        etape1.then((envoye) =>
          // 2. Mot de passe, puis reconnexion de contrôle avec l'identifiant du compte
          A.setPassword(s.pw).then((res) => { A.recovery = false; this.setState({ authBusy: false, pwDone: true, hasPassword: true, pw: '', pw2: '', pwCheck: res, pwEmailSent: envoye }); }),
        (e) => { if (e && e.code === 'existe') this.setState({ authBusy: false, dupFound: mail }); else throw e; })
          .catch((e) => this.setState({ authBusy: false, formError: e.message })).then(() => { this._pwFlow = false; });
      },
      phone: s.phone, onPhone: (e) => this.setState({ phone: e.target.value }), smsCode: s.smsCode, onSmsCode: (e) => this.setState({ smsCode: e.target.value }),
      codeSent: s.codeSent, codeNotSent: !s.codeSent,
      sendLinkLabel: s.authBusy ? 'Envoi…' : 'Recevoir mon code par e-mail', sendSmsLabel: s.authBusy ? 'Envoi…' : 'Recevoir un code par SMS', verifyLabel: s.authBusy ? 'Vérification…' : 'Valider le code',
      sendSms: () => {
        const ph = window.CasaAuth ? window.CasaAuth.phone(s.phone) : '';
        if (!ph) { this.setState({ formError: 'Saisissez un numéro de mobile valide (ex. 06 12 34 56 78).' }); return; }
        if (!authLive) { this.setState({ phone: ph, codeSent: true, formError: '' }); return; }
        if (this.dupWarn(ph)) return;
        this.setState({ authBusy: true, formError: '', phone: ph });
        window.CasaAuth.sendSms(ph, s.name.trim()).then(() => this.setState({ authBusy: false, codeSent: true }), (e) => this.setState({ authBusy: false, formError: e.message }));
      },
      verifySms: () => {
        const code = String(s.smsCode || '').replace(/\s/g, '');
        if (!/^\d{6,8}$/.test(code)) { this.setState({ formError: 'Saisissez le code reçu par SMS.' }); return; }
        if (!authLive) { this.setState({ loggedIn: true, loginOpen: false, codeSent: false, smsCode: '' }); this.applyProfileTheme(s.phone); this.say('Connecté. Bienvenue !'); return; }
        this.setState({ authBusy: true, formError: '' });
        window.CasaAuth.verifySms(s.phone, code).then(() => this.setState({ authBusy: false }), (e) => this.setState({ authBusy: false, formError: e.message }));
      },
      resetSms: () => this.setState({ codeSent: false, smsCode: '', formError: '' }),
      doLogin: () => { this.setState({ loggedIn: true, loginOpen: false }); this.applyProfileTheme(s.email.trim().toLowerCase() || 'compte'); this.say('Connecté. Bienvenue !'); },
      partagerPage: () => { this.setState({ menuOpen: false, moreOpen: false, themeMenuOpen: false }); if (window.CasaPartager) window.CasaPartager.ouvrir(this); },
      searchOpen: s.searchOpen, openSearch: () => this.setState({ searchOpen: true, sq: '', anFiche: null, anF: {}, menuOpen: false, moreOpen: false }), closeSearch: () => this.setState({ searchOpen: false, anFiche: null }),
      sq: s.sq, onSq: (e) => this.setState({ sq: e.target.value, anFiche: null }), noSq: !sq, sResults, sEmpty: !!sq && sResults.length === 0 && !(typeof CasaAnnuaire !== 'undefined' && CasaAnnuaire.attente(s.sq)), quick,
      an: AN, sPending: !!sq && typeof CasaAnnuaire !== 'undefined' && CasaAnnuaire.attente(s.sq), sPeopleHint: !!sq && sq.length >= 2 && !s.loggedIn, sLogin: () => this.setState({ searchOpen: false, loginOpen: true, linkSent: false }), noFiche: !AN.fiche.open,
      footLinks, reseaux, goAvis: () => this.go('avis'), rkPied: { installer: cbRocherLien(true) }, hasToast: !!s.toast, toast: s.toast,
      themeAttr: curTheme, themingClass: s.themeAnim ? 'cb-theming' : '', themes, themeName, themeCur: themes.find((t) => t.isOn) || themes[0], themeMenuOpen: s.themeMenuOpen, themeMenuExp: s.themeMenuOpen ? 'true' : 'false',
      toggleThemeMenu: () => this.setState({ themeMenuOpen: !s.themeMenuOpen, moreOpen: false }),
      openThemeFromFooter: () => { try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {} this.setState({ themeMenuOpen: true, hdrY: '0' }); },
      themeStatus: curTheme === 'auto' ? 'Automatique (actuellement ' + (s.sysDark ? 'sombre' : 'clair') + ')' : themeName,
      themeIconSun: curTheme === 'light', themeIconMoon: curTheme === 'dark' || curTheme === 'noir', themeIconPaper: curTheme === 'paper', themeIconAuto: curTheme === 'auto',
      themeSavedNote: s.loggedIn ? 'Enregistré sur cet appareil et dans votre profil.' : 'Enregistré sur cet appareil. Connectez-vous pour le retrouver partout.',
      weather, wxMaj, showWeather: s.dSport === 'Football' || s.dSport === 'Rugby' || s.dSport === 'Trail',
      about: (() => {
        let A = window.CASA_APROPOS || {}; const en = window.CasaLang && window.CasaLang.lang === 'en';
        // Une ancienne version enregistrée en ligne (sans chronologie « etapes ») ne doit pas masquer l'histoire du fichier
        if (!(A.etapes && A.etapes.length) && window.CasaAuth && CasaAuth.originalContent) { const O = CasaAuth.originalContent('CASA_APROPOS'); if (O && O.etapes && O.etapes.length) A = O; }
        const has = (v) => Array.isArray(v) ? v.length > 0 : !!v;
        const pick = (k) => (en && has(A[k + 'En'])) ? A[k + 'En'] : A[k];
        const arr = (k) => (pick(k) || []).filter(Boolean).map((t) => ({ t }));
        // Chronologie : nouvelle forme (etapes) ou ancienne forme (dates) si une version en ligne l'utilise encore
        // Page « dans le phare » : chaque étape du parcours monte d'un niveau, de la porte à la chambre de veille
        const NAV_POS = ['porte', 'palier', 'escalier', 'palier2', 'veille'];
        // Noms et cadrage des lieux, et photos sur le plan oui/non : contenus/visites.js (Espace admin › Visites À propos et Culture)
        const VA = (window.CASA_VISITES && window.CASA_VISITES.apropos) || {}, avecPhotos = VA.photos === true;
        const L = {};
        (VA.lieux || []).forEach((l) => { if (l && l.cle) L[l.cle] = l; });
        const lieu = (cle, defFr, defEn) => { const l = L[cle] || {}; const n = (en ? l.nomEn : l.nom) || (en ? defEn : defFr);
          return { n, x: l.x != null && l.x !== '' ? String(l.x) : '', y: l.y != null && l.y !== '' ? String(l.y) : '', k: l.zoom ? String(l.zoom) : '', d: l.cadre || '' }; };
        const photoPlan = (u) => avecPhotos ? (u || '') : '';
        const NAV_LIEU = [lieu('porte', 'La porte', 'The door'), lieu('palier', 'Le premier palier', 'The first landing'), lieu('escalier', 'L’escalier', 'The staircase'), lieu('palier2', 'Le dernier palier', 'The last landing'), lieu('veille', 'La chambre de veille', 'The watch room')];
        // Immersion BE+ : photo choisie pour chaque chapitre dans l'admin (0 = ouverture, puis une par étape), sinon celle de l'À propos
        const PI = Array.isArray(VA.photosImmersion) ? VA.photosImmersion : [];
        const imPhoto = (i, def) => { const x = PI[i] || {}; return x.photo ? { src: x.photo, credit: x.credit || '' } : { src: def || '', credit: '' }; };
        const etEn = en ? (A.etapesEn || []) : [];
        let etapes = (A.etapes || []).filter((e) => e && (e.annee || e.titre)).map((e, i) => {
          const x = etEn[i] || {};
          const ps = (x.paragraphes && x.paragraphes.length ? x.paragraphes : (e.paragraphes || (e.texte ? [e.texte] : []))).filter(Boolean);
          return { annee: x.annee || e.annee || '', titre: x.titre || e.titre || '', photo: photoPlan(e.photo), img: imPhoto(i + 1, e.photo).src, credit: imPhoto(i + 1, e.photo).credit, hasCredit: !!imPhoto(i + 1, e.photo).credit, hasPhoto: !!imPhoto(i + 1, e.photo).src, chap: en ? 'Chapter ' + String(i + 1).padStart(2, '0') : 'Chapitre ' + String(i + 1).padStart(2, '0'), alt: x.alt || e.alt || '', paras: ps.map((t) => ({ t })), side: i % 2 ? 'ab-step ab-rev' : 'ab-step', num: String(i + 1).padStart(2, '0'), pos: NAV_POS[Math.min(i, NAV_POS.length - 1)], l: NAV_LIEU[Math.min(i, NAV_POS.length - 1)] };
        });
        if (!etapes.length) etapes = (A.dates || []).filter((d) => d && d.annee).map((d, i) => ({ annee: d.annee, titre: (en && d.titreEn) || d.titre || '', photo: '', hasPhoto: false, alt: '', paras: [{ t: (en && d.texteEn) || d.texte || '' }], side: i % 2 ? 'ab-step ab-rev' : 'ab-step', num: String(i + 1).padStart(2, '0'), pos: NAV_POS[Math.min(i, NAV_POS.length - 1)], l: NAV_LIEU[Math.min(i, NAV_POS.length - 1)] }));
        let manifeste = arr('manifeste'); if (!manifeste.length) manifeste = arr('paragraphes');
        manifeste = manifeste.map((m, i) => ({ t: m.t, cls: i === 0 ? 'abn-chapo' : 'abn-p' }));
        const piliers = (pick('piliers') || []).filter((p) => p && p.titre).map((p, i) => ({ titre: p.titre, texte: p.texte || '', num: String(i + 1).padStart(2, '0') }));
        const appel = arr('appel');
        // Présentation choisie dans Espace admin › Visites À propos et Culture : « immersion » (par défaut, plein écran BE+) ou « phare » (le plan)
        // « modeApropos » (nouveau réglage) l'emporte sur l'ancien « affichage » : 'gravure' (par défaut), 'immersion' ou 'phare'
        let pres = VA.modeApropos || VA.affichage || 'gravure';
        // Essai d'une présentation sans toucher au réglage : adresse avec ?apropos=feuille (ou gravure, immersion, phare)
        try { const q = (window.location.search.match(/[?&]apropos=(feuille|gravure|immersion|phare)/) || [])[1]; if (q) pres = q; } catch (e) {}
        const feuille = pres === 'feuille', gravure = pres === 'gravure', phare = pres === 'phare', immersion = !gravure && !phare && !feuille;
        // « La feuille de match » (contenus/apropos-feuille.js) : la page lue comme la feuille d'une rencontre, sans photo
        const F = window.CASA_FEUILLE || {};
        const fArr = (k) => (Array.isArray(F[k]) ? F[k] : []);
        const fm = Object.assign({}, F, {
          entete: fArr('entete'), composition: fArr('composition'), capitaine: fArr('capitaine'),
          observations: fArr('observations').map((t) => ({ t })), hasSigImg: !!F.signatureImage, noSigImg: !F.signatureImage, domicile: F.domicile || {}, visiteur: F.visiteur || {},
          signer: () => { try { this.go('contact', { contactSent: false }); } catch (e) {} },
          lire: () => { try { const el = document.getElementById('abf-compo'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }
        });
        // La gravure de la cité face à la mer : image principale de l'À propos (ouverture de la Chronique et de l'Immersion)
        const gvSrc = VA.gravureImage || '';
        const ROM = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
        const gv = {
          src: gvSrc, has: !!gvSrc,
          legende: (en ? VA.gravureLegendeEn : VA.gravureLegende) || VA.gravureLegende || '', credit: VA.gravureCredit || '', hasCredit: !!VA.gravureCredit,
          planche: en ? 'Plate' : 'Planche', chap: en ? 'The chronicle' : 'La chronique', planches: en ? 'The plates of our story' : 'Les planches de notre histoire',
          tours: en ? 'Three towers, one wall' : 'Trois tours, un même rempart', loupe: en ? 'Move the magnifier over the engraving' : 'Promenez la loupe sur la gravure',
          defiler: en ? 'Turn the page' : 'Tourner la page'
        };
        etapes.forEach((e, i) => { e.rom = ROM[Math.min(i + 1, ROM.length - 1)]; e.cote = i % 2 ? 'abg-pl abg-droite' : 'abg-pl'; });
        piliers.forEach((p, i) => { p.rom = ROM[Math.min(i, ROM.length - 1)]; });
        const imOuv = gvSrc ? { src: gvSrc, credit: VA.gravureCredit || '' } : imPhoto(0, A.photo || IMG_DEFAUT);
        return {
          immersion, phare, gravure, gv, feuille, fm,
          im: en ? { defiler: 'Scroll', parcours: 'The journey', raison: 'Why we exist', conviction: 'Our conviction', ensemble: 'Together', ouverture: 'Opening', manifeste: 'Manifesto', son: 'Sound' }
            : { defiler: 'Défiler', parcours: 'Le parcours', raison: 'La raison d’être', conviction: 'La conviction', ensemble: 'Ensemble', ouverture: 'Ouverture', manifeste: 'Le manifeste', son: 'Son' },
          surtitre: pick('surtitre') || 'Notre histoire', titre: pick('titre') || 'Casa Besports', soustitre: pick('soustitre') || '', intro: pick('intro') || '', hasIntro: !!pick('intro'),
          photo: A.photo || IMG_DEFAUT, imOuv, imFond: imPhoto(0, A.photo || IMG_DEFAUT), photoPlan: photoPlan(A.photo || IMG_DEFAUT), photoAlt: pick('photoAlt') || '',
          manifeste, hasManifeste: manifeste.length > 0, citation: pick('citation') || '', hasQuote: !!pick('citation'), manifesteFin: pick('manifesteFin') || '', hasManifesteFin: !!pick('manifesteFin'),
          etapes, hasEtapes: etapes.length > 0, frise: en ? 'Our story, step by step' : 'Notre histoire, étape par étape',
          raisonSurtitre: pick('raisonSurtitre') || 'Notre raison d’être', raisonTitre: pick('raisonTitre') || '', piliers, hasPiliers: piliers.length > 0,
          signatureSurtitre: pick('signatureSurtitre') || '', signature: pick('signature') || '', signatureSuite: pick('signatureSuite') || '', hasSignature: !!pick('signature'),
          appelTitre: pick('appelTitre') || '', appel, appelFin: pick('appelFin') || '', hasAppel: !!pick('appelTitre') || appel.length > 0,
          manifesteSurtitre: en ? 'Our manifesto' : 'Le manifeste', appelSurtitre: en ? 'Join the adventure' : 'Rejoindre l’aventure', finSurtitre: en ? 'Welcome aboard' : 'Bienvenue à bord',
          lIntro: lieu('intro', 'Le phare', 'The lighthouse'), lTour: lieu('tour', 'La tour en granite', 'The granite tower'), lLanterne: lieu('lanterne', 'La lanterne, le cap', 'The lantern, our course'), lFeu: lieu('feu', 'Le feu, la lumière', 'The beam, the light'), lPlans: lieu('plans', 'Les plans du phare', 'The plans'),
          decouvrir: () => { try { const el = document.getElementById('ab-histoire'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }
        };
      })(),
      langLabel: window.CasaLang && window.CasaLang.lang === 'en' ? 'FR' : 'EN', langAria: window.CasaLang && window.CasaLang.lang === 'en' ? 'Passer le site en français' : 'Switch the site to English', toggleLang: () => { if (window.CasaLang) window.CasaLang.toggle(); },
      langNom: ({ en: 'English', it: 'Italiano' })[window.CasaLang && window.CasaLang.lang] || 'Français',
      langues: [['fr', 'Français', 'Le site en français'], ['en', 'English', 'The site in English'], ['it', 'Italiano', 'Il sito in italiano']].map(([code, label, sub]) => { const on = ((window.CasaLang && window.CasaLang.lang) || 'fr') === code; return { code, label, sub, checked: on ? 'true' : 'false', border: on ? 'var(--acc)' : 'var(--line)', pick: () => { if (window.CasaLang && !on) window.CasaLang.set(code); } }; }),
      isLegal: V === 'legal', legal, legalTabs, legalLinks, legalMaj: 'Dernière mise à jour : ' + ((window.CASA_LEGAL_MAJ) || '—') + ' · Les passages entre [crochets] sont à compléter.',
      weather, wx, wxCities, wxFind, isMeteo: V === 'meteo', goMeteo: () => this.go('meteo'), goPrivate: () => this.go('private'), goTable: () => this.go('live', { dSport: 'Football', dComp: 'r2', dTab: 'table' }),
      isHomeDash: V === 'home' && s.homeLayout !== 'magazine', isHomeMag: V === 'home' && s.homeLayout === 'magazine', toMagazine: () => this.setLayout('magazine'), toDashboard: () => this.setLayout('dashboard'),
      homeMods: homeModsShown, noModules: homeModsShown.length === 0, modRows, layouts, customizeOpen: s.customizeOpen, openCustomize: () => this.setState({ customizeOpen: true }), closeCustomize: () => this.setState({ customizeOpen: false }), resetModules: () => this.setMods(this.defaultMods()),
      une, wk, recap, isRecap: V === 'recap', goRecap: () => this.go('recap', { rcOff: 0 }), rdo: { on: !!(s.listening && s.radioT), titre: s.radioT || '', pct: s.voixPct || '0%', stop: () => this.stopVoix(), goWk: () => this.go('home') }, dashScores, resGroups, hasScores: dashScores.length > 0, noScores: dashScores.length === 0, resNote, portes, hp: homePerso, dashNews, dashProducts, dashTable, dashVideos, lieuDuJour, quickChips, todayLabel, greeting,
      isPrivate: V === 'private', pv, pf: pfm, pvTabs, tabBar,
      diaposPres: () => this.openDiapos('presentation'), diaposFaq: () => this.openDiapos('faq'),
      isApp: V === 'app', appUrl, arModes, notif, installSteps, pensee, fermerProposition,
      proposerNotif:!!s.loggedIn && !!s.proposeNotif && ['inactif','installer'].includes(nEtat) && !s.loginOpen && !s.pwOpen,
      accepterNotif:()=>{
        // Compte tout neuf : on active les notifications ET la pensée du jour à 8 h (désactivables dans Mon espace)
        fermerProposition();
        if (!NT) { this.say('Notifications indisponibles sur ce navigateur.'); return; }
        if (nEtat === 'installer') { this.say('Sur iPhone : Safari › Partager › « Sur l’écran d’accueil », puis activez les notifications dans l’appli.'); return; }
        const id=this._authFor;
        this.setState({ notifBusy: true });
        NT.activer().then((e) => {
          this.setState({ notifBusy: false, notifEtat: e });
          if (!id || !window.CasaAuth.db) { this.say('Notifications activées'); return; }
          window.CasaAuth.db(c=>c.from('be_citations').upsert({user_id:id},{onConflict:'user_id',ignoreDuplicates:true}))
            .then(()=>{ if(this._authFor===id) this.setState({penseeActive:true}); this.say('Notifications activées. La pensée du jour arrivera chaque matin à 8 h.'); },
              ()=>this.say('Notifications activées'));
        }, (e) => { this.setState({ notifBusy: false }); this.say((e && e.message) || 'Activation impossible'); });
      },
      proposeTexte: nEtat === 'installer' ? 'Sur iPhone et iPad, installez d’abord l’application (Safari › Partager › « Sur l’écran d’accueil ») puis activez les notifications depuis Mon espace.' : 'Chaque matin à 8 h, la pensée du jour (Hillel l’Ancien, Sénèque, Marc Aurèle…), et les infos de vos clubs dès leur sortie. Vous pourrez tout régler dans Mon espace.', installApp, installLabel, openArHub: () => this.openAR('hub'), openLineupAR: () => this.openAR('lineup'), goApp: () => this.go('app'), appHint: pwaIn ? 'Vous êtes dans l’application.' : 'Gratuite, sans passer par un store. Fonctionne sur téléphone, tablette et ordinateur.',
      isOlisto: V === 'olisto', ol, goOlisto: () => this.go('olisto'),
      clubsSwitch: [['clubs', 'Clubs et disciplines', 'Tous les sports, les clubs et leurs résultats'], ['players', 'Joueurs', 'Les profils du Cotentin'], ['clubhouse', 'Club House', 'La communauté des supporters'], ['handisport', 'Handisport', 'Le sport adapté, par discipline']].map(([v, label, sub]) => ({ label, sub, sel: V === v ? 'true' : 'false', cls: V === v ? 'is-on' : '', go: () => this.go(v) })),
      isClubhouse: V === 'clubhouse', isCarte: V === 'carte', dc: DC.page || { off: true }, dcBadge: DC.hasBadge, dcBadgeTxt: DC.badgeTxt, goDiscussions: () => this.go('clubhouse', { chTab: 'discussions' }), card, cardColors, chTabs, ch, chf, chMe, chLevelColor: LV[lvIdx][2], chHome, goClubhouse: () => this.go('clubhouse'),
      pvGroups, pvTitle, tm, isCulture: V === 'culture', cuTabs, cu,
      // Haut de la page Culture : titre et textes seuls (contenus/visites.js, Espace admin › Visites À propos et Culture), thème BE+ comme les autres pages
      cuHero: (() => {
        const C = (window.CASA_VISITES && window.CASA_VISITES.culture) || {};
        const paras = String(C.texte || '').split(/\n\s*\n/).map((t) => t.trim()).filter(Boolean).map((t) => ({ t }));
        return { surtitre: C.surtitre || '', hasSurtitre: !!C.surtitre, titre: C.titre || 'Les Échappées', chapo: C.chapo || '', hasChapo: !!C.chapo, paras };
      })(),
      cuGo: (() => { const vers = (t) => () => { this.setState({ cuTab: t }); setTimeout(() => { try { const el = document.getElementById('cu-contenu'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }, 60); };
        return { expo: vers('expo'), parcours: vers('parcours'), lieux: vers('lieux'), concours: vers('concours'), oeuvre: () => { const CU = this.culture(); if (CU.flat.length) this.setState({ workIdx: new Date().getDate() % CU.flat.length }); } }; })(), cuf, workOpen: !!woRaw, wo, closeWork: () => this.setState({ workIdx: null }), oeuvre, cultureHome, goCulture: () => this.go('culture'),
      hdrY: s.hdrY, showToTop: s.scrolled, toTop: () => { try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {} },
      bg, bgModes, bgColorOpts, teintes, teinteLibre, place, places, placeOpacity, placeOpen: s.placeOpen, pp, togglePlace: () => this.setState({ placeOpen: !s.placeOpen, placeIdx: X.places.indexOf(placeRaw) }), closePlace: () => this.setState({ placeOpen: false }),
      esPart, espFeatsCls: esPart.on ? 'n6' : 'n5',
      partners, partnerTiers, pboard: pBoard, partnerOpen: !!ptRaw, pt, closePartner: () => this.setState({ partnerId: null }),
      aiOpen: s.aiOpen, aiClosed: !s.aiOpen, aiAria: s.aiOpen ? 'Fermer Casa IA' : 'Ouvrir Casa IA, l’assistant', toggleAi: () => this.setState({ aiOpen: !s.aiOpen }),
      aiMode: (typeof window !== 'undefined' && window.CASA_IA_CONNECTEE && s.loggedIn) ? 'Mode connecté · sport du monde entier, sources citées' : 'Sport local à international · répond et agit sur le site',
      aiMsgs: s.aiMsgs.map((m) => ({ isBot: m.role !== 'user', text: m.text, actions: m.actions || [], align: m.role === 'user' ? 'flex-end' : 'flex-start', bg: m.role === 'user' ? 'var(--inv-bg)' : 'var(--surface)', fg: m.role === 'user' ? 'var(--on-inv)' : 'var(--text)', border: m.role === 'user' ? 'var(--ink)' : 'var(--line)' })),
      aiTyping: s.aiTyping, aiInput: s.aiInput, onAiInput: (e) => this.setState({ aiInput: e.target.value }), onAiKey: (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); this.aiAsk(e.target.value); } }, aiSend: () => this.aiAsk(s.aiInput),
      aiReset: () => this.setState({ aiMsgs: [{ role: 'bot', text: 'Nouvelle conversation. Que puis-je faire pour vous ?', actions: [] }] }),
      aiSuggest: ((typeof window !== 'undefined' && window.CASA_IA && window.CASA_IA.suggestions) || ['Qui est Casa Besports ?', 'Scores en direct', 'Météo à Cherbourg']).map((l) => ({ label: l, run: () => this.aiAsk(l) })),
      openAdmin: () => this.go('admin'),
      // Mon espace : cloche des notifications et résumés d'une ligne des rubriques repliées
      esp: (() => {
        const pl = (n, un, plur) => n + ' ' + (n > 1 ? plur : un);
        const nF = followList.length, nS = savedArticles.length, nO = s.orders.length, nM = ((CVV.prof && CVV.prof.mrs) || []).length;
        const bloque = nEtat === 'bloque' || nEtat === 'installer' || nEtat === 'non-supporte';
        return {
          bellCls: nEtat === 'actif' ? 'is-on' : bloque ? 'is-blocked' : '',
          settingsExpanded: s.espNotifOpen ? 'true' : 'false',
          settingsClosed: !s.espNotifOpen,
          toggleSettings: () => this.setState({ espNotifOpen: !s.espNotifOpen }),
          profil: [CVV.prof && CVV.prof.hasPhoto ? 'Photo ajoutée' : 'Ajouter une photo', CVV.prof && CVV.prof.cvStatut ? 'CV : ' + String(CVV.prof.cvStatut).toLowerCase() : '', AN.on ? 'qui peut me trouver' : ''].filter(Boolean).join(' · '),
          abo: subStatus + (nO ? ' · ' + pl(nO, 'commande', 'commandes') : ''),
          suivis: [nF ? pl(nF, 'suivi', 'suivis') : 'Aucun suivi', nS ? pl(nS, 'favori', 'favoris') : 'aucun favori', nM ? pl(nM, 'mise en relation', 'mises en relation') : ''].filter(Boolean).join(' · '),
          ecrire: s.accReq && s.accReq.statut === 'en_attente' ? 'Demande envoyée, en attente' : 'Demander l’accès à l’espace rédaction'
        };
      })(),
      acctId: s.email || s.phone || '—', acctRole: s.role === 'admin' ? 'administrateur' : s.role === 'writer' ? (s.staffRole === 'collaborateur' ? 'rédaction · chef d’édition' : 'rédaction · rédacteur') : s.role === 'club' ? 'correspondant de club' : 'abonné' + (s.srvRole === 'erreur' ? ' (rôle non vérifié par le serveur)' : ''),
      accShow: s.loggedIn && !s.role, accNone: !s.accReq || s.accReq.statut === 'refusee', accPending: !!s.accReq && s.accReq.statut === 'en_attente', accRefused: !!s.accReq && s.accReq.statut === 'refusee',
      accMotif: s.accMotif, onAccMotif: (e) => this.setState({ accMotif: e.target.value }), accSend: () => this.requestAccess(), accBtn: s.accBusy ? 'Envoi…' : 'Demander l’accès',
      accDate: s.accReq && s.accReq.cree_le ? new Date(s.accReq.cree_le).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) : '',
      isStaff: !!s.role, isAdmin, notAdmin: !isAdmin, hasPending: pending.length > 0, pendingCount: String(pending.length),
      goStudio: () => (s.role ? this.go('studio', { studioTab: s.role === 'club' ? 'club' : isAdmin && pending.length ? 'queue' : 'dash' }) : this.setState({ loginOpen: true, linkSent: false })),
      isStudio: V === 'studio' && !!s.role, me, studioNav, roleSwitch, showRoleSwitch: false, kpis, dashList, dashListEmpty: dashList.length === 0, dashListTitle: isAdmin ? 'À relire en priorité' : 'Mes articles en cours', activity, notClubTabs: !isClubRole,
      stCrm: s.studioTab === 'crm' && canCrm, crm, stGuides: s.studioTab === 'guides', man: MAN,
      stDash: s.studioTab === 'dash' && !isClubRole, stList: s.studioTab === 'list' && !isClubRole, stQueue: s.studioTab === 'queue' && !isClubRole, stEdit: s.studioTab === 'edit' && !isClubRole, stMedia: s.studioTab === 'media' && !isClubRole, stTeam: s.studioTab === 'team' && !isClubRole,
      rx: RXV, stRowsEmpty: (RXV.list && RXV.list.rows || []).length === 0,
      stRows: (RXV.list && RXV.list.rows ? RXV.list.rows : []).map((r) => {
        const p = listPosts.find((x) => x.id === r.id);
        return Object.assign({}, r, stV(p), { title: String(r.title || '').trim() || '(Sans titre)',
          editLabel: p.fromActualites ? 'Modifier dans Rédaction' : 'Éditer',
          canReview: isAdmin && p.status === 'review', edit: () => p.fromActualites ? this.rxEditActualite(p.id) : openEdit(p, 'write'), review: () => openEdit(p, 'preview'),
          canDelete: !p.fromActualites && this.rxCanDelete(p), canShare: !p.fromActualites && typeof CasaPartage !== 'undefined' && (isAdmin || this.rxMine(p)) && CasaPartage.enLigne(p),
          share: () => CasaPartage.open(this, p.id), delSure: s.rxDelSure === p.id, delLabel: s.rxDelSure === p.id ? (p.online ? 'Confirmer : supprimer et retirer du site' : 'Confirmer la suppression') : 'Supprimer', del: () => this.rxDelete(p)
        });
      }),
      stFilters, stQ: s.stQ, onStQ: (e) => this.setState({ stQ: e.target.value }), goStudioList: () => this.setState({ studioTab: 'list' }),
      queue, queueEmpty: queue.length === 0, queueHint: isAdmin ? 'En tant qu’administrateur principal, vous seul pouvez approuver et publier.' : 'Vos articles soumis attendent la validation de l’administrateur principal.',
      newPost: () => { if (isClubRole) { this.setState({ studioTab: 'club' }); return; } const id = 'n' + Date.now(); const at = new Date().toISOString(); const p = { id, author: me.name, authorId: window.CasaAuth && window.CasaAuth.user ? window.CasaAuth.user.id : undefined, status: 'draft', updated: 'à l’instant', updatedAt: at, type: 'article', sport: 'Football', tag: '', clubs: [], img: IMG_DEFAUT, alt: '', premium: false, schedule: '', title: 'Nouvel article', dek: '', body: '', log: [{ who: me.name, when: 'à l’instant', at, what: 'Brouillon créé.' }] }; if (typeof CasaRedac !== 'undefined') p.versions = CasaRedac.addVersion(p, me.name, 'Brouillon créé'); this.setState({ posts: [p].concat(posts), studioTab: 'edit', editId: id, edMode: 'write', aiOutKind: null }); },
      ed, edLocked, edLockMsg: edRaw.status === 'review' ? 'En attente de validation par l’administrateur principal.' : edRaw.status === 'published' ? 'Article publié.' : edRaw.status === 'scheduled' ? 'Publication programmée.' : 'Lecture seule : article d’un autre membre.',
      edWrite: s.edMode === 'write', edPreview: s.edMode === 'preview', edModes, sportOpts, edClubs, edClubQuery, onEdClubQuery, edClubNoHits: !!edClubNeedle && !edClubHits.length && !edClubOwned.some((c) => edClubNeedle.split(/\s+/).every((word) => norm(c.name + ' ' + c.city + ' ' + c.sport).includes(word))), edImgs, toolbar,
      edTitle: (e) => upd({ title: e.target.value }), edDek: (e) => upd({ dek: e.target.value }), edSport: (e) => upd({ sport: e.target.value }), edTag: (e) => upd({ tag: e.target.value }),
      edSchedule: (e) => upd({ schedule: e.target.value }), edAlt: (e) => upd({ alt: e.target.value }), edBody: (e) => upd({ body: e.target.value }), edPremium: () => {
        if (!edRaw.premium && /\/storage\/v1\/object\/public\/site\/redaction\/[a-f0-9-]+\/videos\//i.test(String(edRaw.video && edRaw.video.url || ''))) { this.say('Retirez le lien de la vidéo publique avant de rendre l’article réservé aux abonnés.'); return; }
        upd({ premium: !edRaw.premium });
      },
      shrBtn: { show: !!edRaw.id && typeof CasaPartage !== 'undefined' && (isAdmin || this.rxMine(edRaw)), open: () => CasaPartage.open(this, edRaw.id), label: typeof CasaPartage !== 'undefined' && CasaPartage.enLigne(edRaw) ? 'Partager sur mes réseaux' : 'Préparer le partage' },
      edCanSave: !edLocked, edCanSubmit: !isAdmin && !edLocked && ['draft', 'corrections'].indexOf(edRaw.status) >= 0, edCanPublishDirect: isAdmin && !!edRaw.id && ['draft', 'corrections'].indexOf(edRaw.status) >= 0,
      edSave: () => { this.setPost(edRaw.id, {}, 'Brouillon enregistré.'); this.say(s.rxSrv === 'ok' ? 'Brouillon enregistré en ligne' : 'Brouillon enregistré'); },
      edCanDelete: !!edRaw.id && this.rxCanDelete(edRaw), edDelSure: s.rxDelSure === edRaw.id, edDelete: () => this.rxDelete(edRaw),
      edDelLabel: s.rxDelSure === edRaw.id ? (edRaw.online ? 'Confirmer : supprimer et retirer du site' : 'Confirmer la suppression') : (edRaw.status === 'draft' ? 'Supprimer ce brouillon' : 'Supprimer cet article'),
      rxSrvSql: !!s.role && s.rxSrv === 'sql', rxSrvErr: !!s.role && s.rxSrv === 'erreur', rxSrvMsg: s.rxSrvMsg || '', rxSrvOk: !!s.role && s.rxSrv === 'ok',
      rxSrvLabel: s.rxSavedAt ? 'Articles enregistrés en ligne · dernier enregistrement à ' + new Date(s.rxSavedAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : 'Articles enregistrés en ligne' + (isAdmin ? ' · vous voyez ceux de toute l’équipe' : ' · vous seul voyez vos articles (et l’administrateur)'),
      edSubmit: () => this.rxGuard('soumettre', edRaw, (lev) => { this.setPost(edRaw.id, { status: 'review' }, 'Article soumis à la relecture.' + (lev ? ' Contraintes levées : ' + lev + '.' : '')); this.say('Soumis à l’administrateur principal'); }),
      edPublish: () => this.rxGuard('publier', edRaw, () => { this.setPost(edRaw.id, { status: 'published' }, 'Publié par l’administrateur principal.'); this.say('Article publié dans Actualités'); }),
      showDecision: isAdmin && edRaw.status === 'review', reviewNote: s.reviewNote, onReviewNote: (e) => this.setState({ reviewNote: e.target.value }),
      approvePublish: () => this.rxGuard('publier', edRaw, () => { this.setPost(edRaw.id, { status: 'published' }, 'Approuvé et publié.' + (s.reviewNote.trim() ? ' Note : ' + s.reviewNote.trim() : '')); this.setState({ reviewNote: '', formError: '' }); this.say('Publié : visible dans Actualités'); }),
      approveSchedule: () => this.rxGuard('publier', edRaw, () => { const when = edRaw.schedule || '2026-10-09T18:00'; this.setPost(edRaw.id, { status: 'scheduled', schedule: when }, 'Approuvé, publication programmée le ' + when.replace('T', ' à ') + '.'); this.setState({ reviewNote: '' }); this.say('Publication programmée'); }),
      requestChanges: () => { if (!s.reviewNote.trim()) { this.setState({ formError: 'Ajoutez une note pour expliquer les corrections attendues.' }); return; } this.setPost(edRaw.id, { status: 'corrections', note: s.reviewNote.trim() }, 'Corrections demandées : ' + s.reviewNote.trim()); this.setState({ reviewNote: '', formError: '' }); this.say('Corrections demandées au rédacteur'); },
      rejectPost: () => { this.setPost(edRaw.id, { status: 'rejected' }, 'Article refusé.' + (s.reviewNote.trim() ? ' Motif : ' + s.reviewNote.trim() : '')); this.setState({ reviewNote: '' }); this.say('Article refusé'); },
      commentDraft: s.commentDraft, onCommentDraft: (e) => this.setState({ commentDraft: e.target.value }),
      addComment: () => { if (!s.commentDraft.trim()) return; this.setPost(edRaw.id, {}, 'Commentaire : ' + s.commentDraft.trim()); this.setState({ commentDraft: '' }); },
      aiTools, aiOut, aiOutTitle, hasAiOut: aiOut.length > 0, mediaLib: libImgs, team,
      inviteEmail: s.inviteEmail, onInvite: (e) => this.setState({ inviteEmail: e.target.value }), sendInvite: () => { if (!/.+@.+\..+/.test(s.inviteEmail)) { this.say('E-mail invalide'); return; } this.setState({ inviteEmail: '' }); this.say('Invitation envoyée'); }
    };
  }

  // ---------- Créations de l’Atelier (Studio Boutique) : la collection « Créations Casa » ----------
  // Sur la plateforme, le serveur fournit les articles publiés (cb-bridge.js) ; ailleurs (aperçu, application seule),
  // les packs exportés par l’Atelier s’importent ici et restent sur l’appareil.
  creaDb() {
    if (this._creaP) return this._creaP;
    this._creaP = new Promise((res) => { try { const r = window.indexedDB.open('casa-boutique-atelier', 1); r.onupgradeneeded = () => r.result.createObjectStore('produits'); r.onsuccess = () => res(r.result); r.onerror = () => res(null); } catch (e) { res(null); } });
    return this._creaP;
  }
  creaDo(mode, fn) { return this.creaDb().then((db) => new Promise((res) => { if (!db) return res(null); try { const rq = fn(db.transaction('produits', mode).objectStore('produits')); rq.onsuccess = () => res(rq.result); rq.onerror = () => res(null); } catch (e) { res(null); } })); }
  // En ligne (Supabase branché) : les créations sont rangées dans « Boutique : produits » (table site_contenu, écriture réservée à l’admin).
  // Sans base : ancien mode, rangées sur l’appareil (IndexedDB).
  creaOnline() { return !!(window.CasaAuth && window.CasaAuth.on && window.CasaAuth.saveContent); }
  creaInit() { if (this.creaOnline()) return; this.creaDo('readonly', (st) => st.getAll()).then((list) => { if (list && list.length) this.setCreated(list); }); }
  creaRaw() { return this.creaOnline() ? ((window.CASA_PRODUITS || []).filter((o) => o && o.line === 'atelier')) : (this._crea || []); }
  creaSave(list) {
    const reste = (window.CASA_PRODUITS || []).filter((o) => !(o && o.line === 'atelier'));
    return window.CasaAuth.saveContent('CASA_PRODUITS', reste.concat(list));
  }
  // Photos du pack (data:image…) envoyées dans le stockage « site » (dépôt réservé à l’admin) : renvoie le produit avec leurs adresses
  creaUpload(a) {
    const id = String(a.id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 60) || ('art-' + Date.now()); const vus = {}; let k = 0;
    const up = (u) => {
      const m = typeof u === 'string' && /^data:image\/(jpeg|png|webp);base64,(.+)$/.exec(u); if (!m) return Promise.resolve(u);
      if (vus[u]) return vus[u];
      const bin = atob(m[2]); const arr = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      const path = 'boutique/' + id + '-' + Date.now().toString(36) + '-' + (k++) + '.' + (m[1] === 'jpeg' ? 'jpg' : m[1]);
      return (vus[u] = window.CasaAuth.uploadImage(new Blob([arr], { type: 'image/' + m[1] }), path));
    };
    const p = Object.assign({}, a);
    return Promise.all([up(p.img), Promise.all((Array.isArray(p.gallery) ? p.gallery : []).map(up)), Promise.all((Array.isArray(p.imgsByColor) ? p.imgsByColor : []).map((r) => Promise.all((Array.isArray(r) ? r : [r]).map(up))))])
      .then(([img, gallery, rows]) => Object.assign(p, { img, gallery, imgsByColor: rows }));
  }
  creaNorm(p) {
    const s = (v, n) => String(v == null ? '' : v).slice(0, n); const ok = (u) => (typeof u === 'string' && /^(data:image\/(jpeg|png|webp);base64,|\/media\/boutique\/|https:\/\/|assets\/[\w./-]+$)/.test(u) ? u : '');
    const rows = (Array.isArray(p.imgsByColor) && p.imgsByColor.length ? p.imgsByColor : [Array.isArray(p.gallery) && p.gallery.length ? p.gallery : [p.img]]).map((r) => (Array.isArray(r) ? r : [r]).map(ok).filter(Boolean)).filter((r) => r.length);
    const colors = (Array.isArray(p.colors) ? p.colors : []).map((c) => ({ name: s(c && c.name, 40) || 'Coloris', hex: /^#[0-9a-fA-F]{6}$/.test(String(c && c.hex)) ? c.hex : '#ffffff' })); while (colors.length < rows.length) colors.push({ name: 'Coloris', hex: '#ffffff' });
    return { disponibilite: p.disponibilite || 'disponible', id: s(p.id, 80), line: 'atelier', name: s(p.name, 80) || 'Création Casa', short: s(p.short, 80), desc: s(p.desc, 700), price: Math.max(1, Math.round((+p.price || 0) * 100) / 100), type: s(p.type, 12) || 'tee', supportName: s(p.supportName, 40), technique: s(p.technique, 120),
      colors: colors.length ? colors.slice(0, Math.max(1, rows.length)) : [{ name: 'Unique', hex: '#ffffff' }], sizes: Array.isArray(p.sizes) && p.sizes.length ? p.sizes.map((z) => s(z, 12)) : null, perso: p.perso === 'num' || p.perso === 'text' ? p.perso : null,
      flag: s(p.flag, 30), mark: '', pop: 40, isNew: !!p.isNew, img: rows.length ? rows[0][0] : null, gallery: rows.length ? rows[0] : [], imgsByColor: rows, views: Array.isArray(p.views) ? p.views.map((v) => s(v, 30)) : [], status: p.status || 'publie' };
  }
  // les créations publiées rejoignent le catalogue ; un panier ne garde que des articles encore en vente
  setCreated(list) {
    this._crea = (list || []).map((p) => this.creaNorm(p)).filter((p) => p.id && p.img); this._m = null;
    const X = this.more(); this.setState({ creaN: (this.state.creaN || 0) + 1, cart: this.state.cart.filter((l) => X.products.some((p) => p.id === l.id)) });
  }
  // Lecture tolérante d’un fichier JSON : pack de l’Atelier, liste d’articles, export Shopify/WooCommerce, un seul article,
  // JSON Lines, commentaires, virgules en trop, « window.X = […] ». Renvoie null si illisible, sinon la liste des articles trouvés.
  creaParse(txt) {
    let t = String(txt == null ? '' : txt).replace(/^\uFEFF/, '').trim();
    const essai = (x) => { try { return { v: JSON.parse(x) }; } catch (e) { return null; } };
    let r = essai(t);
    if (!r) {
      // retire commentaires, affectation JS, point-virgule final et virgules en trop
      const n = t.replace(/^\s*\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^[^\[{]*?=\s*/, '').replace(/;\s*$/, '').replace(/,\s*([\]}])/g, '$1').trim();
      r = essai(n);
      if (!r) { const lignes = t.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map(essai); if (lignes.length && lignes.every(Boolean)) r = { v: lignes.map((x) => x.v) }; }
      if (!r) { const a = n.indexOf('['), b = n.lastIndexOf(']'), c = n.indexOf('{'), d = n.lastIndexOf('}'); r = (a >= 0 && b > a && (c < 0 || a < c) ? essai(n.slice(a, b + 1)) : null) || (c >= 0 && d > c ? essai(n.slice(c, d + 1)) : null); }
    }
    if (!r) return null;
    let j = r.v; if (typeof j === 'string') { const k = essai(j); if (k) j = k.v; }
    const isObj = (o) => o && typeof o === 'object' && !Array.isArray(o);
    const NOM = ['name', 'nom', 'title', 'titre', 'libelle', 'libellé', 'label', 'designation', 'désignation', 'produit', 'product', 'article'];
    const aDuNom = (o) => isObj(o) && NOM.some((k) => o[k] != null && (typeof o[k] === 'string' || typeof o[k] === 'number' || isObj(o[k])));
    const PLUS = /^(price|prix|tarif|amount|montant|regular_price|variants|img|image|images|photo|photos|picture|thumbnail|description|desc|body_html|sku)$/i;
    if (isObj(j) && Array.isArray(j.articles) && j.articles.some(isObj)) return j.articles.filter(isObj).slice(0, 300);
    // cherche la plus grande liste d’objets qui ressemblent à des articles, à n’importe quelle profondeur
    let best = null; let bestN = 0;
    const fouille = (o, prof) => {
      if (prof > 6 || !o || typeof o !== 'object') return;
      if (Array.isArray(o)) { const n = o.filter(aDuNom).reduce((t, x) => t + 1 + (Object.keys(x).some((k) => PLUS.test(k)) ? 1000 : 0), 0); if (n > bestN) { bestN = n; best = o.filter(isObj); } o.forEach((x) => fouille(x, prof + 1)); return; }
      Object.keys(o).forEach((k) => fouille(o[k], prof + 1));
    };
    fouille(j, 0);
    if (best) return best.slice(0, 300);
    if (aDuNom(j)) return [j];
    if (isObj(j) && Object.keys(j).length && Object.keys(j).every((k) => aDuNom(j[k]))) return Object.keys(j).map((k) => Object.assign({ id: k }, j[k])).slice(0, 300);
    if (Array.isArray(j)) return j.filter(isObj).slice(0, 300);
    return isObj(j) && Object.keys(j).length ? [j] : [];
  }
  // Ramène un article de n’importe quel format aux champs de la boutique (name, price, img, gallery, colors, sizes…)
  creaFromAny(a) {
    const o = Object.assign({}, a || {});
    // déjà au format de l’Atelier : on n’y touche pas
    if (typeof o.name === 'string' && o.name && (typeof o.img === 'string' || Array.isArray(o.imgsByColor)) && isFinite(+o.price) && +o.price > 0) return o;
    const low = {}; Object.keys(o).forEach((k) => { low[k.toLowerCase()] = o[k]; });
    const pick = (...ks) => { for (const k of ks) { const v = low[k]; if (v != null && v !== '') return v; } return undefined; };
    const txt = (v) => (v == null ? '' : typeof v === 'object' ? String(v.fr || v.rendered || v.value || v.text || v.name || '') : String(v));
    const sansHtml = (v) => txt(v).replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').trim();
    const num = (v) => { if (v == null) return NaN; if (typeof v === 'number') return v; if (isFinite(+v.amount)) return +v.amount; if (v.value != null) return num(v.value); const m = String(v).replace(/\s/g, '').replace(',', '.').match(/-?\d+(\.\d+)?/); return m ? +m[0] : NaN; };
    const url = (v) => (typeof v === 'string' ? v.trim() : v && typeof v === 'object' ? String(v.src || v.url || v.href || v.original || v.large || v.medium || v.full || '').trim() : '');
    const liste = (v) => (Array.isArray(v) ? v : v == null ? [] : typeof v === 'string' ? v.split(/[,;|]/) : [v]);
    const variants = Array.isArray(low.variants) ? low.variants.filter((x) => x && typeof x === 'object') : [];
    const p = Object.assign({}, o);
    p.name = txt(pick('name', 'nom', 'title', 'titre', 'libelle', 'libellé', 'label', 'designation', 'désignation', 'produit', 'product', 'article')).trim();
    let prix = num(pick('price', 'prix', 'prix_ttc', 'prixttc', 'tarif', 'amount', 'montant', 'regular_price', 'sale_price', 'unit_price', 'unit_amount'));
    if (!isFinite(prix) && variants.length) prix = num(variants[0].price || variants[0].prix);
    if (isFinite(prix) && low.unit_amount != null && pick('price', 'prix', 'tarif') == null) prix = num(low.unit_amount) / 100;
    p.price = isFinite(prix) ? prix : 0;
    const imgs = []; const ajoute = (v) => liste(v).forEach((x) => { const u = url(x); const v2 = u.replace(/^\/\//, 'https://').replace(/^http:\/\//, 'https://'); if (/^(data:image\/(jpeg|png|webp);base64,|\/media\/boutique\/|https:\/\/|assets\/[\w./-]+$)/.test(v2) && imgs.indexOf(v2) < 0) imgs.push(v2); });
    ajoute(pick('img', 'image', 'photo', 'picture', 'thumbnail', 'vignette', 'featured_image', 'cover', 'visuel', 'image_url', 'imageurl', 'photo_url'));
    ajoute(pick('gallery', 'galerie', 'images', 'photos', 'pictures', 'medias', 'media', 'visuels'));
    if (!(Array.isArray(o.imgsByColor) && o.imgsByColor.length)) { delete p.imgsByColor; p.gallery = imgs.length ? imgs : ['assets/image-par-defaut.jpg']; p.img = p.gallery[0]; }
    p.desc = sansHtml(pick('desc', 'description', 'descriptif', 'body_html', 'body', 'content', 'contenu', 'details', 'détails', 'texte', 'text'));
    p.short = sansHtml(pick('short', 'short_description', 'resume', 'résumé', 'subtitle', 'sous_titre', 'sous-titre', 'soustitre', 'accroche', 'tagline'));
    if (!p.short && p.desc) p.short = p.desc.split(/[.\n]/)[0].slice(0, 80);
    const ref = pick('id', 'sku', 'ref', 'reference', 'référence', 'slug', 'handle', 'code');
    p.id = String(ref != null ? ref : (p.name || 'article').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || ('art-' + Date.now())).slice(0, 80);
    // tailles et couleurs : champs directs, options Shopify ou attributs WooCommerce
    const opts = (Array.isArray(low.options) ? low.options : []).concat(Array.isArray(low.attributes) ? low.attributes : []).filter((x) => x && typeof x === 'object');
    const opt = (re) => { const f = opts.find((x) => re.test(String(x.name || x.nom || ''))); return f ? liste(f.values || f.options || f.valeurs).map((v) => txt(v).trim()).filter(Boolean) : []; };
    let tailles = liste(pick('sizes', 'tailles', 'taille', 'size', 'pointures')).map((v) => txt(v).trim()).filter(Boolean); if (!tailles.length) tailles = opt(/size|taille|pointure/i);
    p.sizes = tailles.length ? tailles : (Array.isArray(o.sizes) ? o.sizes : null);
    const coul = liste(pick('colors', 'couleurs', 'couleur', 'color', 'coloris')).concat(low.colors || low.couleurs || low.couleur || low.color || low.coloris ? [] : opt(/colou?r|couleur|coloris/i));
    if (coul.length) p.colors = coul.map((c) => (c && typeof c === 'object' ? { name: txt(c.name || c.nom || c.label), hex: c.hex || c.code || c.value } : { name: txt(c).trim(), hex: /^#[0-9a-f]{6}$/i.test(String(c).trim()) ? String(c).trim() : '#ffffff' })).filter((c) => c.name || c.hex);
    const typ = String(pick('type', 'categorie', 'catégorie', 'category', 'product_type') || '').toLowerCase();
    p.type = /sweat|hood|capuche/.test(typ) ? 'hoodie' : /veste|jacket/.test(typ) ? 'jacket' : /casquette|cap/.test(typ) ? 'cap' : (/^(tee|hoodie|jacket|cap|sweat|polo|short|tote|mug|legging|pant|zip)$/.test(String(o.type || '')) ? o.type : 'tee');
    if (/rupture|out.?of.?stock|epuise|épuisé/i.test(String(pick('disponibilite', 'disponibilité', 'stock_status', 'availability') || ''))) p.disponibilite = 'rupture';
    return p;
  }
  creaImport(file) {
    if (this.state.role !== 'admin') { this.say('Réservé à l’administrateur du site.'); return; }
    if (!file) return; if (file.size > 90e6) { this.setState({ creaMsg: 'Fichier trop lourd.' }); return; }
    const fr = new FileReader();
    fr.onload = () => {
      const arts = this.creaParse(fr.result);
      if (arts === null) { this.setState({ creaMsg: 'Ce fichier n’est pas lisible comme du JSON. Vérifiez qu’il s’ouvre bien dans un éditeur de texte.' }); return; }
      if (!arts.length) { this.setState({ creaMsg: 'Aucun article trouvé dans ce fichier JSON.' }); return; }
      const now = new Date().toISOString();
      const propre = (a) => { const p = this.creaFromAny(a); delete p.design; delete p.cost; delete p.costNote; p.id = String(p.id || ('art-' + Date.now())).slice(0, 80); p.line = 'atelier'; p.status = 'publie'; p.importedAt = now; return p; };
      if (this.creaOnline()) {
        const prets = []; const errs = [];
        const next = (i) => {
          if (i >= arts.length) {
            if (!prets.length) { this.setState({ creaMsg: 'Aucun article importé' + (errs.length ? ' : ' + errs.join(' ; ') : '.') }); return; }
            const ids = prets.map((p) => p.id); const list = this.creaRaw().filter((p) => ids.indexOf(p.id) < 0).concat(prets);
            this.creaSave(list).then(() => this.setState({ creaMsg: prets.length + ' article(s) en ligne dans la collection Créations Casa' + (errs.length ? ' · ' + errs.join(' ; ') : '') + '.', creaOpen: true, shopLine: 'Créations Casa' }),
              (e) => this.setState({ creaMsg: 'Enregistrement impossible : ' + (e && e.message || 'erreur') }));
            return;
          }
          const a = propre(arts[i]); this.setState({ creaMsg: 'Envoi des photos (' + (i + 1) + '/' + arts.length + ')…' });
          this.creaUpload(a).then((p) => { prets.push(p); next(i + 1); }, (e) => { errs.push((a.name || a.id) + ' : ' + (e && e.message || 'photo refusée')); next(i + 1); });
        };
        next(0); return;
      }
      Promise.all(arts.map((a) => { const p = propre(a); return this.creaDo('readwrite', (st) => st.put(p, p.id)); }))
        .then(() => this.creaDo('readonly', (st) => st.getAll())).then((list) => { this.setCreated(list || []); this.setState({ creaMsg: arts.length + ' article(s) ajouté(s) à la collection Créations Casa (sur cet appareil).', creaOpen: true, shopLine: 'Créations Casa' }); });
    };
    fr.onerror = () => this.setState({ creaMsg: 'Lecture du fichier impossible.' }); fr.readAsText(file);
  }
  creaSet(id, status) {
    if (this.state.role !== 'admin') return;
    if (this.creaOnline()) { const list = this.creaRaw().map((p) => (p.id === id ? Object.assign({}, p, { status }) : p)); this.creaSave(list).then(() => this.say(status === 'publie' ? 'Article remis dans la boutique' : 'Article retiré de la boutique'), (e) => this.say(e && e.message || 'Erreur')); return; }
    this.creaDo('readonly', (st) => st.get(id)).then((p) => (p ? this.creaDo('readwrite', (st) => st.put(Object.assign(p, { status }), id)) : null)).then(() => this.creaDo('readonly', (st) => st.getAll())).then((list) => { this.setCreated(list || []); this.say(status === 'publie' ? 'Article remis dans la boutique' : 'Article retiré de la boutique'); });
  }
  creaDel(id) {
    if (this.state.role !== 'admin') return;
    if (this.state.creaSure !== id) { this.setState({ creaSure: id }); clearTimeout(this._creaT); this._creaT = setTimeout(() => this.setState({ creaSure: '' }), 4000); return; }
    this.setState({ creaSure: '' });
    if (this.creaOnline()) { this.creaSave(this.creaRaw().filter((p) => p.id !== id)).then(() => this.say('Article supprimé'), (e) => this.say(e && e.message || 'Erreur')); return; }
    this.creaDo('readwrite', (st) => st.delete(id)).then(() => this.creaDo('readonly', (st) => st.getAll())).then((list) => { this.setCreated(list || []); this.say('Article supprimé de cet appareil'); });
  }

  // Ouvre l’Atelier patchwork dans la boutique et y descend
  openPatchwork() {
    const patch = Object.assign({}, this.state.patch || {}, { open: true });
    if (this.state.view !== 'shop') this.go('shop', { shopLine: 'Tout', patch }); else this.setState({ patch, cartOpen: false });
    setTimeout(() => { try { const el = document.getElementById('atelier-patchwork'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }, 400);
  }
  filFermer(sansAnim) { if (window.CasaFil) window.CasaFil.fermer(this, sansAnim); }
  filTourner() { if (window.CasaFil) window.CasaFil.tourner(this); }
  addLine(p, color, size, qty, perso, unit, extra) {
    if (p.disponibilite === 'rupture') {this.say('Ce produit est en rupture de stock.');return;}
    const u = unit ?? (p.priceBySize ? p.priceBySize[Math.max(0, p.sizes.indexOf(size))] : p.price);
    const cart = this.state.cart.slice();
    // extra (Atelier patchwork, js/patchwork.js) : { config: composition lisible, code: code court envoyé au paiement }
    const cfg = (extra && extra.config) || '';
    const i = cart.findIndex((l) => l.id === p.id && l.color === color && l.size === size && l.perso === perso && (l.config || '') === cfg);
    if (i >= 0) cart[i] = Object.assign({}, cart[i], { qty: cart[i].qty + qty });
    else cart.push(Object.assign({ id: p.id, color, size, qty, perso, unit: u }, cfg ? Object.assign({ config: cfg, code: extra.code || '' }, extra.piece ? { piece: extra.piece } : {}) : {}));
    this.setState({ cart, prodError: '' });
    try { if (window.CasaAudience) window.CasaAudience.compter('produit', p.id, 'panier'); } catch (e) {}
    this.say(p.name + ' ajouté au panier');
  }
}
window.Component = Component;

