# BE+ • Mise en service et vérifications

## Avant la mise en ligne

1. Tester avec un projet de préproduction et deux comptes distincts. Vérifier les prérequis de [Notifications](NOTIFICATIONS.md), les tables d’administration et les achats de livres. Activer Vault, Cron et pg_net dans Supabase.
2. Générer un secret aléatoire privé de 32 octets ou plus. Enregistrer la même valeur dans les secrets des fonctions sous `BEPLUS_HOOK_SECRET` et dans Vault sous `beplus_secret`. Créer dans Vault `beplus_url` avec l’URL HTTPS complète de la fonction notifications du projet, terminée par `/functions/v1/notifications`, et `beplus_anon` avec la clé JWT anon du projet pour la passerelle. Ne jamais utiliser la clé service_role ici. Ne mettre aucun secret dans le dépôt.
3. Déployer les fonctions Supabase `notifications` et `paiement` depuis cette version, en conservant la configuration JWT du projet. Le contrôle serveur de rupture dépend de la seconde fonction.
4. Exécuter [alertes-beplus.sql](../supabase/alertes-beplus.sql) avec le rôle postgres dans l’éditeur SQL. La migration installe les déclencheurs sur les tables présentes et programme l’envoi à 8 h, heure de Paris, pour une base en UTC. La réexécuter si un module de demandes est ajouté ensuite. Cette étape active les alertes dans le projet choisi.
5. Vérifier le site avant publication. Les diapos déjà personnalisées dans la base restent prioritaires. Reporter les nouvelles pages dans ces versions en conservant les modifications éditoriales. Les modèles fournis comportent 23 et 26 diapositives.

## Recette sur appareils de test

- Créer un compte et choisir « Plus tard ». Vérifier que le navigateur ne demande aucune permission. Activer ensuite la cloche dans Mon espace. Sur iPhone, utiliser l’application installée. La pensée quotidienne apparaît dans Mon espace. Son envoi nécessite un choix distinct et concerne tous les appareils inscrits de ce compte. Le cycle initial comporte onze pensées, dont une adaptation de Hillel, Avot 1,14.
- Vérifier que seul un administrateur confirmé de la table equipe, connecté sur un appareil inscrit, reçoit les demandes. Tester contact, OlistO, demande d’accès, CV, récompense, partenaire et composition destinée à la rédaction. Les réponses sortantes et les compositions privées sont exclues. Une source inconnue reste « Contact ». Le clic ouvre l’administration. Les demandes hors des tables suivies, notamment un formulaire uniquement Netlify, ne déclenchent aucune alerte.
- Contrôler les statuts dans Cron et les réponses HTTP de pg_net. Un envoi en échec ne bloque pas la demande et ne sera pas rejoué automatiquement. Pour suspendre les deux flux, retirer le secret de la fonction. Pour suspendre la seule pensée, désactiver le travail be-pensee dans Cron.
- Dans la boutique, vérifier les états disponible, sur commande et rupture, y compris un panier ancien. Un article sur commande reste payable. Les paires de tailles au format XS / 36 sont séparées si le tarif est commun. Les autres grilles gardent le fonctionnement initial.
- Pour chaque livre vendu sur BE+, vérifier le prix, les droits et le fichier privé rangé sous l’identifiant du livre. Après paiement test, télécharger et ouvrir le PDF ou EPUB avec le compte acheteur. Le lien signé expire après une heure. Vérifier le refus avec un autre compte. Un livre vendu par un tiers reste géré par ce vendeur.
- Ajouter un partenaire, vérifier le mur mobile et l’affiche exportée. Ouvrir une fiche de club, renseigner un nom, une fonction et le groupe Bureau. Contrôler la présentation publique et l’affiliation d’un joueur. Les cinq raccourcis récents restent locaux au compte et au navigateur.

## Deux concepts à valider avec les clubs

**Le ballon du but.** Avant le coup d’envoi, un QR code du direct ouvre un pronostic gratuit sur le premier buteur local. Verrouiller les réponses au coup d’envoi. Tirer au sort parmi les bonnes réponses après validation du résultat. En cas de 0-0 ou d’absence de bonne réponse, inclure tous les participants. Faire dédicacer le ballon après le match et filmer sa remise avec accord. Annoncer « ballon du but » uniquement si le club peut identifier et céder le ballon utilisé. Sinon annoncer un ballon dédicacé. Variante en direct, ouvrir à la pause un pronostic sur le premier buteur de la deuxième période. Aucun concours n’est activé par ce code.

**Les clubs de mon parcours.** La boutique ouvre une demande de devis. Le client fournit les photos de deux à quatre maillots et précise les éléments à préserver. Proposer un devant en panneaux asymétriques, un fanion intérieur au col et les cinq traits BE+ à l’ourlet. Faire confirmer les droits d’usage des écussons, une maquette, le prix et le délai avant toute découpe. Aucun envoi de tissu ni paiement automatique.
