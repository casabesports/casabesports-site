/* ================================================================
   FONDS DE NAVIGATION — l'image derrière chaque page du site
   ================================================================
   Pour changer le fond d'une page :
   1. déposez votre photo dans le dossier assets/fonds/ (format .jpg, 1600 px de large suffit)
   2. remplacez le chemin de la page ci-dessous, par exemple :
        accueil: ['assets/fonds/ma-photo.jpg', 'center 40%'],
      Le 2e réglage cadre la photo : 'center 20%' montre le haut, 'center 80%' le bas.
   Pour qu'une page n'ait pas de photo : laissez le chemin vide, par exemple  boutique: ['', 'center'],
   (2026-12-28 : les images d'origine des fonds ont été retirées à la demande, aucune page n'a d'image par défaut)

   modeParDefaut = ce que voit un nouveau visiteur :
     'aucun'  fond uni (blanc ou noir)
     'photo'  les photos ci-dessous
     'lieux'  les illustrations des lieux (contenus/lieux.js)
   Chaque visiteur peut ensuite choisir dans « Mon espace › Apparence ».

   COULEURS
     photos = 'maree'         ton des photos de fond : 'maree' (la signature, bleu de la rade),
                              'nb' (noir et blanc) ou 'couleur' (telles qu'elles ont été prises)
     teinte = ''              couleur de fond de tout le site, par exemple '#1d4e89' (vide = blanc ou noir)
     Une page peut avoir sa propre couleur en 3e réglage : accueil: ['assets/…jpg', 'center 35%', '#1d4e89'],
   ================================================================ */
window.CASA_FONDS = {
  modeParDefaut: 'aucun',
  photos: 'maree',
  photosEnCouleur: false,
  teinte: '',
  pages: {
    accueil:      ['', 'center 35%'],
    actualites:   ['', 'center 40%'],
    direct:       ['', 'center 30%'],
    videos:       ['', 'center 40%'],
    disciplines:  ['', 'center 30%'],
    clubs:        ['', 'center 40%'],
    joueurs:      ['', 'center 45%'],
    boutique:     ['', 'center 35%'],
    abonnements:  ['', 'center 50%'],
    compte:       ['', 'center 50%'],
    quotidien:    ['', 'center 45%'],
    clubhouse:    ['', 'center 40%'],
    culture:      ['', 'center 30%'],
    meteo:        ['', 'center 35%'],
    partenaires:  ['', 'center 40%'],
    apropos:      ['', 'center 40%'],
    contact:      ['', 'center 30%'],
    mentions:     ['', 'center 50%'],
    application:  ['', 'center 40%'],
    redaction:    ['', 'center 30%']
  }
};
