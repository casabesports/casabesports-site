# Match Express · pilote Rédaction

**Périmètre : brouillons uniquement.** Aucun appel aux notifications, aucun changement de statut d’un article public, ni aucun accès à la bibliothèque privée des abonnés. Le pilote reste masqué dans BE+ tant que son mode n’est pas explicitement activé pour l’environnement de test.

## Parcours pilote

1. Dans Rédaction, la personne autorisée dépose une fiche match et deux références avec leurs scores domicile–extérieur. Une référence saisie n’est pas une source vérifiée par le système.
2. Le service traite le dossier indépendamment de la page : deux scores concordants donnent une brève factuelle « À relire » ; une divergence, un doublon de source ou des données insuffisantes bloquent le dossier avec un motif. Les notes ne deviennent pas des faits. Les citations exigent une attribution et une vérification déclarée.
3. Kader contrôle le résultat et l’intègre au circuit éditorial. L’agent ne possède aucune action de publication ni d’envoi. La pause ne relance rien toute seule.

## Coût et IA

Par défaut, le moteur prépare le brouillon à partir de règles et de gabarits : aucune clé d’IA, aucun jeton facturé, aucun transfert des notes à un fournisseur. Le compte ChatGPT personnel ne donne pas automatiquement accès à une API. Le dépôt contient un assistant Claude distinct, mais la fonction `redaction-ia` n’apparaissait pas dans les fonctions actives au moment du pilote. Ne pas déduire qu’une clé, un budget ou une autorisation de transfert ont été configurés.

Une future connexion à un modèle doit rester facultative, être limitée en coût et en fréquence, et rester en dehors du choix du score, des sources et des citations. Un échec du modèle ne doit jamais bloquer la brève factuelle.

## Mise en service

Prévisualiser PC et mobile avant mise en production. Réserver la configuration de la fonction et de la file à un projet distinct, avec utilisateurs fictifs et une identité de propriétaire testée. Séparer les secrets du traitement des droits visiteurs ; ne jamais mettre un secret dans le code servi au navigateur. Tester l’accès propriétaire contre un compte rédaction, la pause, les conflits de score, la reprise après interruption, les doublons et l’absence totale de publication/envoi. Ne pas connecter un aperçu public à des données réelles.
