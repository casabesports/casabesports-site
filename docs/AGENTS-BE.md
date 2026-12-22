# Agents BE+ et réponses automatiques

Onglet **Espace admin › Agents BE+** (code : `js/agents.js`, base : `supabase/agents-beplus.sql`).

Les agents tournent **dans votre base Supabase**, jour et nuit, même navigateur fermé. Aucune IA payante, aucun coût en plus.

| Agent (nom choisi le 2026-12-22, modifiable) | Quand | Ce qu'il fait |
|---|---|---|
| Gabriel | à chaque message reçu | reconnaît le sujet (mots-clés) et prépare la réponse du bon modèle. Dans la Messagerie : bouton « ⚡ Réponse suggérée », vous relisez, puis Envoyer |
| Raphaël | 9 h et 18 h | vous prévient s'il reste des messages « À traiter » depuis plus de 24 h, des fiches partenaires ou des demandes d'accès en attente |
| Metatron | 8 h | résumé des dernières 24 h (messages, inscriptions, commandes, total à traiter) |
| Michaël | 10 h, 14 h, 18 h, 22 h | signalements des Discussions et de BE+ Cloud encore ouverts |

Les alertes arrivent comme les autres alertes administrateur (notification sur votre téléphone, notifications activées dans Mon espace).
Chaque agent se renomme (tapez le nom, puis Entrée), se met en pause, change d'heures de passage ou se lance tout de suite.

Les tâches Claude sont rappelées en bas de l'onglet et se gèrent sur claude.ai › Code › Tâches planifiées (voir `docs/AUTOMATISATIONS.md`) :
- « Rédaction quotidienne » et « Résultats et classements » ;
- **César** (développement de BE+, chaque lundi vers 7 h 40 ; consignes `automatisations/cesar-developpement.md`) ;
- **Prospection et médias** (opportunités commerciales et publicité gratuite, mardi et vendredi vers 8 h 20 ; consignes `automatisations/prospection.md`). Il prépare les e-mails, n'envoie jamais rien.
Leurs rapports vont dans les fichiers privés du projet Claude (dossier `agents/`), jamais dans ce dépôt public.

## Mise en place (une seule fois)
1. Supabase › SQL Editor › New query : collez `supabase/agents-beplus.sql`, puis « Run ». (Il faut que `alertes-beplus.sql` ait déjà été lancé.)
2. Facultatif, seulement pour l'envoi automatique d'e-mails : redéployez la fonction `notifications` (Verify JWT désactivé).

## Envoi automatique (coupé par défaut)
Un e-mail ne part tout seul que si **les deux** sont cochés : « Envoi automatique des e-mails » sur Gabriel **et** « Envoyer tout seul » sur le modèle.
Garde-fous : une seule réponse automatique par adresse et par 24 h, jamais à un « Re : », à une réponse automatique ou à une adresse « no-reply ». Le texte envoyé vient toujours du modèle enregistré, jamais du visiteur.
Chaque envoi apparaît dans la Messagerie (« Envoyés ») et dans le journal de l'onglet.

## Tout arrêter
Décochez « En service » sur chaque agent, ou dans Supabase : `SELECT cron.unschedule('be-agents');`
