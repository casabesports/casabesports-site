/*
 * Casa Besports — BE+ TV : les chaînes de sport et de documentaires GRATUITES de la page Vidéos.
 * Modifiable ici ou dans Espace admin › Contenus du site › Chaînes gratuites (BE+ TV).
 *
 * Règle : seulement des chaînes OFFICIELLES, lues avec le lecteur officiel de l'éditeur (YouTube, Dailymotion,
 * Twitch…). C'est l'éditeur qui décide si sa vidéo se laisse intégrer : si une vidéo est bloquée, le lecteur
 * affiche « Vidéo non disponible » et le bouton « Sur la chaîne officielle » l'ouvre chez lui.
 * Jamais de lien pirate ni de flux TV recopié (beIN, Canal+, L'Équipe TV en direct… ne s'intègrent pas).
 *
 * Modèle d'une chaîne :
 * { id: 'olympics', nom: 'Olympics', cat: 'docs',            // cat : 'competitions', 'docs' ou 'france'
 *   sports: 'Tous les sports olympiques', desc: 'Une phrase',
 *   youtube: 'UC…',                                           // identifiant de la chaîne YouTube (commence par UC) :
 *                                                              //   onglet « Direct » = son direct du moment, « Vidéos » = ses dernières vidéos
 *   lien: '',                                                  // OU un autre lecteur officiel : Twitch, Dailymotion, Vimeo, lien .m3u8 autorisé…
 *   site: 'https://…',                                         // la page officielle (bouton « Sur la chaîne officielle »)
 *   couleur: '#10283a', sigle: '', actif: true }              // sigle = lettres de la pastille (vide = automatique) ; actif décoché = cachée
 * Identifiants YouTube vérifiés le 2026-12-25 dans Wikidata (propriété « identifiant de chaîne YouTube »).
 */
window.CASA_CHAINES = {
  titre: 'BE+ TV · chaînes gratuites',
  intro: 'Des chaînes officielles de sport et de documentaires, gratuites, en direct ou à la demande.',
  chaines: [
    { id: 'sport-en-france', nom: 'Sport en France', sigle: 'SEF', cat: 'france', sports: 'Tous les sports français', desc: 'La chaîne gratuite du Comité national olympique et sportif français.', youtube: 'UCYAzhARb2dwI3_R_72r8hbA', site: 'https://www.sportenfrance.com/', couleur: '#1f4e8c', actif: true },
    { id: 'fff', nom: 'FFF', cat: 'france', sports: 'Football', desc: 'Équipes de France, Coupe de France, football amateur.', youtube: 'UCeJlXGyEl7kBgQJKADAHM3A', site: 'https://www.fff.fr/', couleur: '#0d2a5c', actif: true },
    { id: 'ffhandball', nom: 'FF Handball', sigle: 'FFHB', cat: 'france', sports: 'Handball', desc: 'Les Bleus, les Bleues et le handball français.', youtube: 'UCadsf0L4QgqQoSt8osPkdEg', site: 'https://www.ffhandball.fr/', couleur: '#1b3f7a', actif: true },
    { id: 'ffbb', nom: 'FFBB', cat: 'france', sports: 'Basket', desc: 'Équipes de France et basket français.', youtube: 'UCiVpag6u4Eh5JNY2xrMdbQg', site: 'https://www.ffbb.com/', couleur: '#163a6b', actif: true },
    { id: 'ffr', nom: 'FF Rugby', sigle: 'FFR', cat: 'france', sports: 'Rugby', desc: 'Le XV de France et le rugby français.', youtube: 'UCnH0bSmQqDBfNj9kZzCaINw', site: 'https://www.ffr.fr/', couleur: '#122f5a', actif: true },
    { id: 'lequipe', nom: 'L’Équipe', cat: 'france', sports: 'Tous les sports', desc: 'Les vidéos de L’Équipe (la chaîne TV en direct, elle, ne s’intègre pas).', youtube: 'UCyIV8rkza5Uk_sJIhqilBvQ', site: 'https://www.lequipe.fr/', couleur: '#b5121b', actif: true },
    { id: 'tour-de-france', nom: 'Tour de France', cat: 'france', sports: 'Cyclisme', desc: 'Résumés, étapes et coulisses de la Grande Boucle.', youtube: 'UCSpycUnuU0IVF7gGIhGojhg', site: 'https://www.letour.fr/', couleur: '#c9a100', actif: true },

    { id: 'world-rugby', nom: 'World Rugby', sigle: 'WR', cat: 'competitions', sports: 'Rugby', desc: 'Matchs, tournois à 7 et compétitions internationales, souvent en direct.', youtube: 'UCE28rwYoaV7jvU6GVzdu_GQ', site: 'https://www.world.rugby/', couleur: '#0a3d2e', actif: true },
    { id: 'ihf', nom: 'IHF Handball', cat: 'competitions', sports: 'Handball', desc: 'La fédération internationale : compétitions jeunes, beach handball, directs.', youtube: 'UCUhAEljbC3MwnI9-ueItMQA', site: 'https://www.ihf.info/', couleur: '#0b3b6f', actif: true },
    { id: 'world-athletics', nom: 'World Athletics', sigle: 'WA', cat: 'competitions', sports: 'Athlétisme', desc: 'Meetings, championnats et records.', youtube: 'UCQk7fWv15ChjMJLCRVmtApw', site: 'https://worldathletics.org/', couleur: '#5a1a6e', actif: true },
    { id: 'judo', nom: 'Judo (IJF)', sigle: 'IJF', cat: 'competitions', sports: 'Judo', desc: 'Les tournois du circuit mondial, en direct et en entier.', youtube: 'UCeYa3QaP2n7I8SpGSqD-kUQ', site: 'https://www.ijf.org/', couleur: '#1d2f6b', actif: true },
    { id: 'ski', nom: 'FIS Ski', cat: 'competitions', sports: 'Ski et snowboard', desc: 'Coupe du monde et sports d’hiver.', youtube: 'UCQpOWEzEsynzO0FA174SvDQ', site: 'https://www.fis-ski.com/', couleur: '#2a5d8a', actif: true },
    { id: 'world-aquatics', nom: 'World Aquatics', cat: 'competitions', sports: 'Natation, plongeon, water-polo', desc: 'Les sports aquatiques internationaux.', youtube: 'UCZko_COpTM4_d2kPrxZfzFg', site: 'https://www.worldaquatics.com/', couleur: '#0a5a7a', actif: true },
    { id: 'wsl', nom: 'World Surf League', sigle: 'WSL', cat: 'competitions', sports: 'Surf', desc: 'Les épreuves du circuit mondial de surf en direct.', youtube: 'UChuLeaTGRcfzo0UjL-2qSbQ', site: 'https://www.worldsurfleague.com/', couleur: '#0e4b5a', actif: true },
    { id: 'world-sailing', nom: 'World Sailing', cat: 'competitions', sports: 'Voile', desc: 'Régates et voile olympique.', youtube: 'UCihBCFVwHKZT_jHc3Y3j8YA', site: 'https://www.sailing.org/', couleur: '#123f66', actif: true },
    { id: 'triathlon', nom: 'World Triathlon', cat: 'competitions', sports: 'Triathlon', desc: 'Les courses du circuit mondial.', youtube: 'UCXRVKD6l-LrX5TmGJqQFFoQ', site: 'https://triathlon.org/', couleur: '#1b4b75', actif: true },
    { id: 'uci', nom: 'UCI Cyclisme', cat: 'competitions', sports: 'Cyclisme, VTT, BMX', desc: 'Championnats du monde et coupes du monde.', youtube: 'UCloqTh1nPpW13LCntQglS-Q', site: 'https://www.uci.org/', couleur: '#3b3b8f', actif: true },
    { id: 'paralympics', nom: 'Paralympics', cat: 'competitions', sports: 'Handisport', desc: 'Le Comité paralympique international : épreuves et portraits.', youtube: 'UCi8n36NkW2uCQSFZNiYtuMQ', site: 'https://www.paralympic.org/', couleur: '#2b2f77', actif: true },

    { id: 'olympics', nom: 'Olympics', cat: 'docs', sports: 'Tous les sports olympiques', desc: 'Documentaires, histoires d’athlètes et grands moments olympiques.', youtube: 'UCTl3QQTvqHFjurroKxexy2Q', site: 'https://www.olympics.com/fr/', couleur: '#0b2545', actif: true },
    { id: 'red-bull', nom: 'Red Bull', cat: 'docs', sports: 'Sports extrêmes', desc: 'Films, documentaires et événements en direct.', youtube: 'UCblfuW_4rakIf2h6aqANefA', site: 'https://www.redbull.com/fr-fr/', couleur: '#1a2a4f', actif: true },
    { id: 'fifa', nom: 'FIFA', cat: 'docs', sports: 'Football', desc: 'Archives, histoires de Coupe du monde et documentaires.', youtube: 'UCpcTrCXblq78GZrTUTLWeBw', site: 'https://www.fifa.com/', couleur: '#0c3c78', actif: true },
    { id: 'ina', nom: 'INA', cat: 'docs', sports: 'Archives (dont le sport)', desc: 'Les archives de la télévision française : grands moments du sport.', youtube: 'UCPlxmWbGbwVM2baH8q7MK6w', site: 'https://www.ina.fr/', couleur: '#2a2a2a', actif: true }
  ]
};
