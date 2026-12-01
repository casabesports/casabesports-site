# Assistant IA de rédaction : articles et pages de la Gazette

Des photos en vrac et quelques notes, même écrites vite : l'assistant rédige un article complet au ton Casa Besports, qui met en avant les femmes et les hommes du territoire. Vous validez tout avant que quoi que ce soit n'apparaisse sur le site.

## 0. La version gratuite (sans clé, avec votre abonnement Claude)

Tant qu'aucune clé n'est créée, l'assistant fonctionne **gratuitement** grâce à la tâche planifiée « Rédaction quotidienne » (voir `docs/AUTOMATISATIONS.md`) :

1. Admin › Articles › **✦ Rédiger avec l'IA** (ou Gazette › **✦ Écrire une page avec l'IA**) : ajoutez vos photos, vos notes, l'angle, la longueur, les clubs.
2. Cliquez **1 · Télécharger mes consignes** : un fichier `notes.txt` est créé avec tous vos réglages.
3. Cliquez **2 · Déposer photos + consignes sur GitHub** : glissez **un dossier par sujet** (photos + `notes.txt`), puis « Commit changes ».
4. Le lendemain vers 6 h 45, Claude rédige (recherche web, recadrages, sources, liste « À vérifier ») et l'article arrive dans Admin › Articles en **Brouillon**. Une page de Gazette arrive masquée en brouillon.
5. Vous relisez, cochez « En ligne », enregistrez : la notification part aux abonnés selon votre choix.

Plus rapide : envoyez photos et notes à Claude dans votre projet, il prépare le brouillon tout de suite.

## 1. Ce qu'il fait

- **Grand titre, surtitre, chapeau, intertitres, chute**, à la longueur choisie (brève 150 mots → grand format 1 300 mots, ou un nombre précis).
- **Photos** : il les regarde, choisit la photo de une, place les autres dans le texte, écarte les floues ou les doublons, propose un **recadrage** pour chacune (format, centre, zoom). Chaque recadrage vous est soumis : « Valider », « Ajuster » (l'outil de rognage s'ouvre déjà cadré), « Photo entière » ou « Écarter ».
- **Recherche web liée à l'angle** (case cochée par défaut) : fédérations, clubs, presse locale. Les sources retenues sont listées, avec des liens, et écrites en bas de l'article.
- **Rien d'inventé** : aucune citation entre guillemets qui ne vienne de vos notes, aucun score ou nom ajouté. Ce qui est incertain va dans la liste « À vérifier », rappelée en haut de l'éditeur jusqu'à ce que vous cliquiez « J'ai tout vérifié ».
- **Retouche** : « plus court », « insiste sur la coach », « titre plus sobre »… l'IA reprend sa proposition.
- **Toujours un brouillon** : l'article s'ouvre dans l'éditeur en « Brouillon (invisible sur le site) ».
- **La Gazette** : même chose pour une page du mensuel (31 pages), dans le carton choisi : Article, Le visage, L'histoire ou L'entretien. La page s'ajoute au chemin de fer, à relire.

Où : **Admin › Contenus du site › Articles › « ✦ Rédiger avec l'IA »** et **Admin › Contenus du site › La Gazette › « ✦ Écrire une page avec l'IA »**.

## 2. Prévenir les abonnés

Dans l'éditeur de chaque article, le bloc **« Prévenir les abonnés à la publication »** :

- Ne prévenir personne ;
- Tous ceux qui acceptent les articles ;
- Seulement ceux qui suivent les clubs liés ou cette discipline.

La notification part **une seule fois**, quand l'article est en ligne et que vous cliquez « Enregistrer et publier ». Article programmé : elle part au premier enregistrement après l'heure de mise en ligne.

Chaque abonné décide aussi, dans **Mon espace** (quand ses notifications sont activées), ligne **« Nouveaux articles »** : Tous, Mes clubs, ou Aucun.

## 3. Le coût

L'assistant utilise Claude (Anthropic), le modèle le plus récent (Claude Opus 5.5), payé à l'usage sur votre compte API :

| | Prix indicatif |
|---|---|
| Article sans recherche web | environ 10 à 15 centimes |
| Article avec recherche web | environ 20 à 40 centimes |
| Retouche | environ 10 centimes |

Soit environ 3 à 12 € pour 30 articles par mois. Le coût de chaque rédaction et le total du mois s'affichent dans l'assistant. Une limite de 40 appels par heure protège d'une erreur (réglable).

Conseil : fixez un plafond mensuel dans la console Anthropic (étape 1), par exemple 20 €.

## 4. Mise en place (une seule fois, environ 15 minutes)

### Étape 1 : créer la clé API Claude

1. Allez sur https://console.anthropic.com et créez un compte (ou connectez-vous). Si Casa IA a déjà une clé, vous pouvez réutiliser la même : passez à l'étape 3.
2. **Billing** (Facturation) : ajoutez une carte bancaire et achetez un premier crédit (5 € suffisent pour essayer).
3. **Limits** : fixez un plafond de dépense mensuel (par exemple 20 €).
4. **API keys** › **Create Key** › nom « casabesports-redaction » › copiez la clé (elle commence par `sk-ant-`). Elle ne s'affiche qu'une fois.

⚠️ Ne collez jamais cette clé dans un fichier du site ni sur GitHub : elle va uniquement dans Supabase.

### Étape 2 : ranger la clé dans Supabase

Supabase › votre projet › **Edge Functions** › **Secrets** › **Add new secret** :

- Name : `ANTHROPIC_API_KEY`
- Value : la clé copiée

### Étape 3 : lancer le fichier SQL

Supabase › **SQL Editor** › **New query** › collez tout le fichier `supabase/redaction-ia.sql` › **Run**. Vous devez lire « Success ».

Il crée le journal des coûts, le choix « Nouveaux articles » des abonnés et la liste des articles déjà annoncés.

### Étape 4 : déployer la fonction « redaction-ia »

Supabase › **Edge Functions** › **Deploy a new function** › **Via Editor** :

1. Nom : `redaction-ia`
2. Remplacez tout le code par le contenu de `supabase/functions/redaction-ia/index.ts`
3. **Deploy function**
4. Laissez « Verify JWT » **activé**.

### Étape 5 : redéployer la fonction « notifications »

Supabase › **Edge Functions** › `notifications` › **Code** › remplacez tout par le contenu de `supabase/functions/notifications/index.ts` › **Deploy**. (« Verify JWT » reste **désactivé** pour celle-ci, comme avant.)

### Étape 6 : essayer

Site › Admin › Contenus du site › Articles › **« ✦ Rédiger avec l'IA »**. En haut de la fenêtre, « Ce mois-ci : 0 rédaction · 0,00 € » veut dire que tout est branché.

## 5. Réglages facultatifs (secrets Supabase)

- `REDACTION_IA_MAX_HEURE` : nombre d'appels par heure (40 par défaut).
- `EUR_PAR_USD` : taux de change pour l'estimation du coût (0.92 par défaut).

## 6. Si ça ne marche pas

| Message | Que faire |
|---|---|
| « Une étape à faire une seule fois » dans l'assistant | Étapes 2 et 4 pas encore faites |
| « Presque prêt. Lancez supabase/redaction-ia.sql » | Étape 3 |
| « Clé ANTHROPIC_API_KEY refusée » | Clé mal copiée ou supprimée : refaites l'étape 1 puis 2 |
| « Limite de 40 appels par heure atteinte » | Attendez, ou augmentez `REDACTION_IA_MAX_HEURE` |
| « Annonce des articles pas encore installée » | Étape 3, puis étape 5 |
| L'assistant tourne plus de 2 minutes | Moins de photos, ou décochez la recherche web |

## 7. Les fichiers

- `js/redaction-ia.js` : la fenêtre de l'assistant (photos, notes, proposition, recadrages, validation).
- `js/admin.js` : boutons, bloc « Prévenir les abonnés », envoi de la notification à la publication.
- `supabase/functions/redaction-ia/index.ts` : l'appel au modèle (ligne éditoriale Casa Besports, recherche web, format de la réponse).
- `supabase/functions/notifications/index.ts` : actions `article` et `preferences`.
- `supabase/redaction-ia.sql` : journal des coûts, choix des abonnés, articles annoncés.

Pour changer le ton ou les règles d'écriture : modifiez le texte `LIGNE` au début de `supabase/functions/redaction-ia/index.ts`, puis redéployez la fonction (étape 4).
