/*
 * Casa Besports — sources sûres pour mettre à jour Le Terrain (espace « Mise à jour du Terrain »).
 * Réservé à l'administrateur et aux personnes qu'il autorise (Espace admin › Abonnés › Outils réservés › Mise à jour du Terrain).
 * Modifiable en ligne depuis cet espace (bouton « Modifier les liens ») : la version en ligne passe avant ce fichier.
 *
 * Une discipline : nom (tel qu'il apparaît dans Le Terrain), auto (true si la tâche « Résultats et classements » la met à jour seule),
 * note (ce qu'il faut savoir), liens : une ligne par lien.
 * Un lien : type (resultats, agenda, calendrier, classement, clubs), titre, niveau (District, Ligue, National…), url, astuce (quoi faire sur la page).
 * Uniquement des sites officiels (fédérations, ligues, comités) ou des sources de presse reconnues, marquées « presse ».
 */
window.CASA_SOURCES_TERRAIN = {
  "disciplines": [
    {
      "nom": "Football",
      "auto": false,
      "note": "La FFF refuse la lecture automatique : on copie la page, on fait une capture ou on télécharge le PDF, puis on importe.",
      "liens": [
        { "type": "resultats", "titre": "District de la Manche · Épreuves", "niveau": "District (D1 à D5, coupes de la Manche, jeunes, féminines)", "url": "https://manche.fff.fr/competitions/", "astuce": "Choisissez la compétition puis l’onglet Résultats. Copiez toute la page (Ctrl+A, Ctrl+C) ou faites une capture, puis importez." },
        { "type": "resultats", "titre": "Ligue de Normandie · Épreuves", "niveau": "Régional (R1, R2, R3, coupes de Normandie)", "url": "https://normandie.fff.fr/competitions/", "astuce": "Même démarche : compétition, puis Résultats. Le groupe de chaque équipe de la Manche est indiqué en haut." },
        { "type": "resultats", "titre": "FFF · Épreuves nationales", "niveau": "National 1, National 2, National 3, Coupe de France", "url": "https://epreuves.fff.fr/", "astuce": "Cherchez la compétition (ex. National 1, groupe B) : résultats par journée." },
        { "type": "resultats", "titre": "Ouest-France Foot amateur", "niveau": "Presse · résultats et buteurs du week-end", "url": "https://footamateur.ouest-france.fr/", "astuce": "Utile le dimanche soir quand les sites officiels ne sont pas encore à jour. Vérifiez ensuite sur le site officiel." },
        { "type": "agenda", "titre": "District de la Manche · Prochains matchs", "niveau": "District", "url": "https://manche.fff.fr/competitions/", "astuce": "Compétition, puis Calendrier : prenez la journée qui arrive (date, heure, terrain)." },
        { "type": "agenda", "titre": "Ligue de Normandie · Prochains matchs", "niveau": "Régional", "url": "https://normandie.fff.fr/competitions/", "astuce": "Compétition, puis Calendrier, journée suivante." },
        { "type": "calendrier", "titre": "District de la Manche · Calendriers de la saison", "niveau": "District · toute la saison (PDF)", "url": "https://manche.fff.fr/simple/calendriers-26-27/", "astuce": "Téléchargez le PDF de la division et importez-le tel quel : les dates et les équipes sont lues automatiquement." },
        { "type": "calendrier", "titre": "FFF · Calendriers des épreuves nationales", "niveau": "National", "url": "https://epreuves.fff.fr/", "astuce": "Compétition, puis Calendrier : copiez la saison entière." },
        { "type": "classement", "titre": "District de la Manche · Classements", "niveau": "District", "url": "https://manche.fff.fr/competitions/", "astuce": "Compétition, puis Classement. Capture ou copier-coller : choisissez « Classement » à l’import." },
        { "type": "classement", "titre": "Ligue de Normandie · Classements", "niveau": "Régional", "url": "https://normandie.fff.fr/competitions/", "astuce": "Compétition, puis Classement." },
        { "type": "classement", "titre": "Classement National", "niveau": "Presse · National 1, groupe B (Avranches, Granville)", "url": "https://classementnational.fr/division/national-1-groupe-b/", "astuce": "Classement complet à jour le lendemain de la journée." },
        { "type": "clubs", "titre": "FFF · Annuaire des ligues et districts", "niveau": "Clubs, adresses, terrains", "url": "https://www.fff.fr/competition", "astuce": "Pour retrouver la fiche officielle d’un club. Effectifs et staffs : à demander au club (accord écrit pour les joueurs, accord des parents pour un mineur)." }
      ]
    },
    {
      "nom": "Basketball",
      "auto": false,
      "note": "La FFBB refuse la lecture automatique : copier-coller, capture ou export, puis import.",
      "liens": [
        { "type": "resultats", "titre": "FFBB · Compétitions", "niveau": "Comité de la Manche, Ligue de Normandie, championnats de France", "url": "https://competitions.ffbb.com/", "astuce": "Cherchez « Manche » (comité) ou « Normandie » (ligue), choisissez la division et la poule, puis Résultats." },
        { "type": "agenda", "titre": "FFBB · Rencontres à venir", "niveau": "Toutes divisions", "url": "https://competitions.ffbb.com/", "astuce": "Division, poule, puis la journée suivante : date, heure, salle." },
        { "type": "calendrier", "titre": "FFBB · Calendrier de la poule", "niveau": "Toute la saison", "url": "https://competitions.ffbb.com/", "astuce": "Onglet Calendrier de la poule : copiez toute la page." },
        { "type": "classement", "titre": "FFBB · Classement de la poule", "niveau": "Toutes divisions", "url": "https://competitions.ffbb.com/", "astuce": "Onglet Classement : capture ou copier-coller, puis « Classement » à l’import." },
        { "type": "clubs", "titre": "FFBB · Fiches des clubs", "niveau": "Clubs, salles, équipes engagées", "url": "https://competitions.ffbb.com/", "astuce": "Cherchez le club : équipes engagées et salle. Effectifs et staffs : à demander au club." }
      ]
    },
    {
      "nom": "Handball",
      "auto": true,
      "note": "Mis à jour automatiquement chaque jour (7 h 15 et 22 h 15) depuis le site de la fédération. À la main seulement si un match manque.",
      "liens": [
        { "type": "resultats", "titre": "FFHandball · Comité de la Manche", "niveau": "Départemental", "url": "https://www.ffhandball.fr/competitions/saison-2026-2027-22/departemental/o-comite-de-la-manche-80/", "astuce": "Déjà lu automatiquement. Ouvrez-le pour vérifier un score qui manque." },
        { "type": "resultats", "titre": "FFHandball · Ligue de Normandie", "niveau": "Régional", "url": "https://www.ffhandball.fr/competitions/saison-2026-2027-22/regional/o-ligue-de-normandie-18/", "astuce": "Déjà lu automatiquement." },
        { "type": "agenda", "titre": "FFHandball · Prochains matchs (Manche)", "niveau": "Départemental", "url": "https://www.ffhandball.fr/competitions/saison-2026-2027-22/departemental/o-comite-de-la-manche-80/", "astuce": "Déjà lu automatiquement." },
        { "type": "calendrier", "titre": "FFHandball · Calendriers (Normandie)", "niveau": "Régional", "url": "https://www.ffhandball.fr/competitions/saison-2026-2027-22/regional/o-ligue-de-normandie-18/", "astuce": "Les calendriers de la saison sont relus chaque matin." },
        { "type": "classement", "titre": "FFHandball · Classements (Manche)", "niveau": "Départemental", "url": "https://www.ffhandball.fr/competitions/saison-2026-2027-22/departemental/o-comite-de-la-manche-80/", "astuce": "Déjà lu automatiquement." },
        { "type": "clubs", "titre": "FFHandball · Clubs de la Manche", "niveau": "Clubs et équipes engagées", "url": "https://www.ffhandball.fr/competitions/saison-2026-2027-22/departemental/o-comite-de-la-manche-80/", "astuce": "Les clubs trouvés dans les classements sont ajoutés tout seuls. Effectifs et staffs : à demander au club." }
      ]
    },
    {
      "nom": "Volley-ball",
      "auto": true,
      "note": "Mis à jour automatiquement chaque jour depuis le site des résultats de la FFVolley (Manche, Calvados, national). Si le site officiel est en panne, les données d’avant sont gardées.",
      "liens": [
        { "type": "resultats", "titre": "FFVolley · Comité de la Manche", "niveau": "Départemental", "url": "https://www.ffvbbeach.org/ffvbapp/resu/vbspo_home.php?codent=PTLB50", "astuce": "Déjà lu automatiquement. Choisissez la poule pour vérifier un score." },
        { "type": "resultats", "titre": "FFVolley · Comité du Calvados", "niveau": "Départemental", "url": "https://www.ffvbbeach.org/ffvbapp/resu/vbspo_home.php?codent=PTLB14", "astuce": "Déjà lu automatiquement." },
        { "type": "agenda", "titre": "FFVolley · Prochains matchs (Manche)", "niveau": "Départemental", "url": "https://www.ffvbbeach.org/ffvbapp/resu/vbspo_home.php?codent=PTLB50", "astuce": "Poule, puis Calendrier." },
        { "type": "calendrier", "titre": "FFVolley · Calendriers complets", "niveau": "Départemental et national", "url": "https://www.ffvbbeach.org/ffvbapp/resu/vbspo_home.php?codent=PTLB50", "astuce": "Les calendriers de la saison sont relus chaque jour." },
        { "type": "classement", "titre": "FFVolley · Classements", "niveau": "Départemental et national", "url": "https://www.ffvbbeach.org/ffvbapp/resu/vbspo_home.php?codent=PTLB50", "astuce": "Déjà lu automatiquement." },
        { "type": "clubs", "titre": "FFVolley · Clubs engagés", "niveau": "Clubs", "url": "https://www.ffvbbeach.org/ffvbapp/resu/vbspo_home.php?codent=PTLB50", "astuce": "Effectifs et staffs : à demander au club." }
      ]
    },
    {
      "nom": "Rugby",
      "auto": false,
      "note": "La FFR interdit la lecture automatique : copier-coller ou capture, puis import.",
      "liens": [
        { "type": "resultats", "titre": "FFR · Compétitions", "niveau": "Ligue de Normandie, fédérales, régionales", "url": "https://competitions.ffr.fr/", "astuce": "Choisissez la compétition et la poule, puis Résultats. Copiez la page ou faites une capture." },
        { "type": "agenda", "titre": "FFR · Rencontres à venir", "niveau": "Toutes compétitions", "url": "https://competitions.ffr.fr/", "astuce": "Poule, puis la journée suivante." },
        { "type": "calendrier", "titre": "FFR · Calendrier de la poule", "niveau": "Toute la saison", "url": "https://competitions.ffr.fr/", "astuce": "Calendrier complet de la poule : copiez toute la page." },
        { "type": "classement", "titre": "FFR · Classement de la poule", "niveau": "Toutes compétitions", "url": "https://competitions.ffr.fr/", "astuce": "Classement : capture ou copier-coller." },
        { "type": "clubs", "titre": "FFR · Clubs", "niveau": "Clubs de Normandie", "url": "https://competitions.ffr.fr/", "astuce": "Effectifs et staffs : à demander au club." }
      ]
    },
    {
      "nom": "Water-polo",
      "auto": false,
      "note": "La Coupe de la Manche n’est pas publiée en ligne par la fédération : calendrier et résultats à demander aux clubs ou au comité, puis à importer (photo de l’affiche, tableau, PDF).",
      "liens": [
        { "type": "resultats", "titre": "FFN · Compétitions (extranat)", "niveau": "Compétitions fédérales", "url": "https://ffn.extranat.fr/webffn/competitions.php", "astuce": "Choisissez la saison et la compétition. Pour la Coupe de la Manche : feuille de résultats envoyée par les clubs." },
        { "type": "agenda", "titre": "FFN · Calendrier des compétitions", "niveau": "Compétitions fédérales", "url": "https://ffn.extranat.fr/webffn/competitions.php", "astuce": "Pour la Coupe de la Manche : demandez le calendrier aux clubs (photo ou PDF à importer)." },
        { "type": "calendrier", "titre": "FFN · Compétitions de la saison", "niveau": "Toute la saison", "url": "https://ffn.extranat.fr/webffn/competitions.php", "astuce": "Calendrier de la saison par compétition." },
        { "type": "classement", "titre": "FFN · Classements", "niveau": "Compétitions fédérales", "url": "https://ffn.extranat.fr/webffn/competitions.php", "astuce": "Coupe de la Manche : classement envoyé par les clubs." },
        { "type": "clubs", "titre": "FFN · Clubs", "niveau": "Clubs", "url": "https://ffn.extranat.fr/webffn/competitions.php", "astuce": "Effectifs et staffs : à demander au club." }
      ]
    },
    {
      "nom": "Natation",
      "auto": false,
      "note": "Résultats officiels des meetings et championnats sur le site de la FFN.",
      "liens": [
        { "type": "resultats", "titre": "FFN · Résultats des compétitions", "niveau": "Meetings, départementaux, régionaux, nationaux", "url": "https://ffn.extranat.fr/webffn/competitions.php?idact=nat", "astuce": "Choisissez la compétition (ville : Cherbourg, Saint-Lô, Caen…), puis Résultats. Copiez ou téléchargez le PDF." },
        { "type": "agenda", "titre": "FFN · Prochaines compétitions", "niveau": "Toutes", "url": "https://ffn.extranat.fr/webffn/competitions.php?idact=nat&idaff=1", "astuce": "Les compétitions à venir apparaissent en premier." },
        { "type": "calendrier", "titre": "FFN · Calendrier de la saison", "niveau": "Toutes", "url": "https://ffn.extranat.fr/webffn/competitions.php?idact=nat", "astuce": "Filtrez par saison." },
        { "type": "classement", "titre": "FFN · Classements par épreuve", "niveau": "Toutes", "url": "https://ffn.extranat.fr/webffn/competitions.php?idact=nat", "astuce": "Le classement de chaque épreuve est sur la page Résultats de la compétition." },
        { "type": "clubs", "titre": "FFN · Clubs", "niveau": "Clubs", "url": "https://ffn.extranat.fr/webffn/competitions.php?idact=nat", "astuce": "Nageurs : seulement avec leur accord (accord des parents pour un mineur)." }
      ]
    },
    {
      "nom": "Judo",
      "auto": false,
      "note": "Calendrier et résultats des tournois et championnats sur le site de la fédération.",
      "liens": [
        { "type": "resultats", "titre": "FFJudo · Résultats", "niveau": "Départemental, régional, national", "url": "https://www.ffjudo.com/", "astuce": "Rubrique Compétitions › Résultats. Copiez le tableau ou téléchargez le PDF." },
        { "type": "agenda", "titre": "FFJudo · Calendrier des compétitions", "niveau": "Toutes", "url": "https://www.ffjudo.com/", "astuce": "Rubrique Compétitions › Calendrier, filtre Normandie." },
        { "type": "calendrier", "titre": "FFJudo · Saison complète", "niveau": "Toutes", "url": "https://www.ffjudo.com/", "astuce": "Calendrier de la saison." },
        { "type": "classement", "titre": "FFJudo · Podiums", "niveau": "Toutes", "url": "https://www.ffjudo.com/", "astuce": "Podiums par catégorie sur la page de la compétition." },
        { "type": "clubs", "titre": "FFJudo · Trouver un club", "niveau": "Clubs", "url": "https://www.ffjudo.com/", "astuce": "Judokas : seulement avec leur accord (accord des parents pour un mineur)." }
      ]
    },
    {
      "nom": "Tennis",
      "auto": false,
      "note": "Tournois, championnats par équipes et résultats sur Ten’Up, l’application officielle de la FFT.",
      "liens": [
        { "type": "resultats", "titre": "Ten’Up · Résultats", "niveau": "Tournois et championnats par équipes", "url": "https://tenup.fft.fr/", "astuce": "Recherchez le tournoi ou le championnat (Normandie), puis Résultats." },
        { "type": "agenda", "titre": "Ten’Up · Tournois à venir", "niveau": "Toutes", "url": "https://tenup.fft.fr/", "astuce": "Recherche de tournois autour de Cherbourg : dates et catégories." },
        { "type": "calendrier", "titre": "Ten’Up · Championnats par équipes", "niveau": "Toute la saison", "url": "https://tenup.fft.fr/", "astuce": "Calendrier de la poule de chaque équipe." },
        { "type": "classement", "titre": "Ten’Up · Classement de la poule", "niveau": "Championnats par équipes", "url": "https://tenup.fft.fr/", "astuce": "Classement de la poule : capture ou copier-coller." },
        { "type": "clubs", "titre": "Ten’Up · Clubs", "niveau": "Clubs", "url": "https://tenup.fft.fr/", "astuce": "Joueurs : seulement avec leur accord." }
      ]
    },
    {
      "nom": "Trail",
      "auto": false,
      "note": "Courses et résultats officiels sur le site de la Fédération française d’athlétisme.",
      "liens": [
        { "type": "resultats", "titre": "FFA · Résultats des courses", "niveau": "Toutes courses labellisées", "url": "https://bases.athle.fr/asp.net/accueil.aspx", "astuce": "Rubrique Résultats : cherchez la course (Manche), puis copiez le classement ou téléchargez-le." },
        { "type": "agenda", "titre": "FFA · Calendrier des courses", "niveau": "Manche et Normandie", "url": "https://bases.athle.fr/asp.net/accueil.aspx", "astuce": "Rubrique Calendrier, filtre Hors stade / Trail, département 50." },
        { "type": "calendrier", "titre": "FFA · Calendrier de la saison", "niveau": "Toute la saison", "url": "https://bases.athle.fr/asp.net/accueil.aspx", "astuce": "Calendrier complet par mois." },
        { "type": "classement", "titre": "FFA · Classements des courses", "niveau": "Toutes", "url": "https://bases.athle.fr/asp.net/accueil.aspx", "astuce": "Classement scratch et par catégorie sur la page Résultats." },
        { "type": "clubs", "titre": "FFA · Clubs", "niveau": "Clubs", "url": "https://bases.athle.fr/asp.net/accueil.aspx", "astuce": "Coureurs : seulement avec leur accord." }
      ]
    },
    {
      "nom": "Tennis de table",
      "auto": false,
      "aVenir": true,
      "note": "À venir sur Le Terrain. L’API officielle de la FFTT est gratuite mais demande un identifiant (demande à faire par Casa Besports).",
      "liens": [
        { "type": "resultats", "titre": "FFTT · Résultats", "niveau": "Championnats par équipes", "url": "https://www.fftt.com/", "astuce": "Rubrique Compétitions : division, poule, puis Résultats." },
        { "type": "classement", "titre": "FFTT · Classements", "niveau": "Championnats par équipes", "url": "https://www.fftt.com/", "astuce": "Classement de la poule." }
      ]
    }
  ]
};
