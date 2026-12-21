# Match Express · mise en service sur casabesports.fr

Brouillons privés seulement : aucune publication, aucune notification, aucune table existante modifiée.

1. **Base** (projet casabesports) : lancer `supabase/match-express.sql`. Crée le schéma privé `be_match_express` (file + interrupteur), lisible uniquement par le serveur. La file démarre en pause.
2. **Fonction** `match-express-agent` (Verify JWT désactivé : la fonction vérifie elle-même le propriétaire AAL2 et le secret de relance). Secrets :
   - `BE_MATCH_EXPRESS_STAGE=production` et `BE_MATCH_EXPRESS_PROJECT_URL=https://kexofvitykxrjknnlyvf.supabase.co` (les deux sont exigés : double clé)
   - `BE_MATCH_EXPRESS_OWNER_UID` = identifiant du compte admin de Kader (un seul propriétaire)
   - `BE_MATCH_EXPRESS_WORKER_SECRET` (aléatoire, 32 caractères minimum, jamais dans Git)
   - `BE_MATCH_EXPRESS_PREVIEW_ORIGIN=https://casabesports.fr`
3. **Relance** : secrets Vault `be_match_express_url` et `be_match_express_worker`, puis `supabase/match-express-relance.sql` (refuse tout autre projet).
4. **Site** : `window.CASA_MATCH_EXPRESS_MODE = 'live'` dans `js/config.js`. Le panneau n'apparaît que dans Rédaction › Articles pour l'admin ; le serveur refuse tout autre compte et toute session sans double authentification.
5. **Premier usage** : Rédaction › Articles › BE+ Match Express › activer la double authentification (QR code), puis « Réactiver le traitement ».

Arrêt d'urgence : bouton « Mettre en pause » dans le panneau, ou `update be_match_express.control set paused=true;`.
