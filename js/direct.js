/*!
 * Casa Besports — LE DIRECT BE+ : la retransmission des matchs en direct (rubrique Vidéos).
 *  - Lecteur haute qualité : HLS et LL-HLS (hls.js ou natif), DASH (dash.js), WebRTC (WHEP), fichiers vidéo,
 *    YouTube, Twitch, Facebook, Vimeo, Dailymotion, Kick, Cloudflare Stream, et tout lecteur intégrable (iframe).
 *    Nouvelle source demain = un « adaptateur » de plus : CasaDirect.adaptateurs.ajouter({ ... }).
 *  - Plein écran (avec la tribune par-dessus), image dans l'image du téléphone, mini-lecteur dans un coin
 *    de l'écran pendant qu'on navigue ailleurs sur le site.
 *  - Panneau latéral : la Tribune (discussion, émojis, sondage), le Fil du match, les Stats en temps réel,
 *    les Compos (avec les changements), les Infos de l'équipe Casa Besports.
 *  - La Régie (administrateur) : tout se pilote d'ici, pendant le match.
 *  - Le Ballon du buteur : à chaque but, « Qui a marqué ? » ; un gagnant tiré au sort repart avec le ballon (supabase/ballon-buteur.sql).
 * Données : Supabase (supabase/direct.sql). Aperçu sans base : ?direct=apercu (match fictif, vidéo assets/direct/apercu/reel.mp4).
 * Branché dans js/app.js (rubrique Vidéos, lien ?direct=…) et js/admin.js (onglet « Direct BE+ »).
 */
(function () {
  'use strict';
  var LIBS = { hls: 'js/vendor/hls-1.7.3/hls.min.js', dash: 'js/vendor/dashjs-4.7.4/dash.mediaplayer.min.js' };
  var REACTIONS = ['⚽', '🔥', '👏', '😱', '💪', '❤️', '😂', '🙌', '😤', '🧤'];
  var EMOJIS = '⚽ 🏀 🤾 🏐 🏉 🥅 🧤 🏆 🥇 📣 🔥 ⚡ 💪 👏 🙌 👊 🤝 👀 💯 ❤️ 💙 💛 😀 😂 🤣 😍 🥳 😎 🤩 😮 😱 😤 😡 😢 🤯 🙏 🎉 🎶 🥁 🍻 🌊 ⚓'.split(' ');
  var SPORTS = {
    football: { label: 'Football', minute: true, stats: ['Possession (%)', 'Tirs', 'Tirs cadrés', 'Corners', 'Fautes', 'Hors-jeu', 'Cartons jaunes', 'Cartons rouges'], periodes: ['1re mi-temps', 'Mi-temps', '2e mi-temps', 'Prolongations', 'Tirs au but', 'Fin du match'] },
    futsal: { label: 'Futsal', minute: false, stats: ['Tirs', 'Tirs cadrés', 'Fautes', 'Corners', 'Cartons jaunes'], periodes: ['1re période', 'Mi-temps', '2e période', 'Fin du match'] },
    basket: { label: 'Basket', minute: false, stats: ['Tirs réussis', 'Paniers à 3 pts', 'Lancers francs', 'Rebonds', 'Passes décisives', 'Interceptions', 'Balles perdues', 'Fautes'], periodes: ['1er quart-temps', '2e quart-temps', 'Mi-temps', '3e quart-temps', '4e quart-temps', 'Prolongation', 'Fin du match'] },
    handball: { label: 'Handball', minute: true, stats: ['Tirs', 'Arrêts', 'Buts sur 7 m', 'Exclusions 2 min', 'Pertes de balle', 'Cartons jaunes'], periodes: ['1re mi-temps', 'Mi-temps', '2e mi-temps', 'Prolongation', 'Fin du match'] },
    volley: { label: 'Volley', minute: false, stats: ['Points en attaque', 'Aces', 'Contres', 'Erreurs de service', 'Fautes'], periodes: ['Set 1', 'Set 2', 'Set 3', 'Set 4', 'Set 5', 'Fin du match'] },
    rugby: { label: 'Rugby', minute: true, stats: ['Possession (%)', 'Territoire (%)', 'Plaquages', 'Mêlées gagnées', 'Touches gagnées', 'Pénalités concédées', 'Cartons jaunes'], periodes: ['1re mi-temps', 'Mi-temps', '2e mi-temps', 'Fin du match'] },
    autre: { label: 'Autre sport', minute: false, stats: ['Actions', 'Fautes'], periodes: ['En cours', 'Pause', 'Fin'] }
  };
  var EVT = {
    but: ['⚽', 'But'], carton_jaune: ['🟨', 'Carton jaune'], carton_rouge: ['🟥', 'Carton rouge'], changement: ['🔁', 'Changement'],
    periode: ['⏱️', 'Période'], temps_fort: ['⚡', 'Temps fort'], arret: ['🧤', 'Arrêt'], info: ['📣', 'Info BE+'], autre: ['•', 'Autre']
  };
  var STATUTS = { a_venir: 'À venir', en_direct: 'En direct', pause: 'Pause', termine: 'Terminé' };

  // ---------------------------------------------------------------- outils
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(sel, el) { return (el || root).querySelector(sel); }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function sportDe(d) { return SPORTS[d && d.sport] || SPORTS.autre; }
  function court(d, c) { return (d[c + '_court'] || d[c + '_nom'] || '').slice(0, 14); }
  function initiales(n) { return String(n || '?').split(/[\s’'·-]+/).filter(Boolean).map(function (w) { return w.charAt(0); }).join('').slice(0, 3).toUpperCase(); }
  function urlOk(u) { return /^https?:\/\//i.test(String(u || '')) || /^(assets|js)\//.test(String(u || '')); }
  function heure(iso) { var d = new Date(iso); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function quand(iso) {
    if (!iso) return ''; var d = new Date(iso), j = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'][d.getDay()];
    var m = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'][d.getMonth()];
    return j + ' ' + d.getDate() + ' ' + m + ' · ' + pad(d.getHours()) + 'h' + pad(d.getMinutes());
  }
  function secondes(d) {
    if (!d) return 0; var s = d.chrono_base || 0;
    if (d.chrono_depuis) s += Math.max(0, (Date.now() - new Date(d.chrono_depuis).getTime()) / 1000);
    return Math.floor(s);
  }
  function chrono(d) {
    if (!d || d.statut === 'a_venir') return d && d.debut_prevu ? quand(d.debut_prevu) : '';
    if (d.statut === 'termine') return 'Terminé';
    var s = secondes(d);
    if (sportDe(d).minute) return (Math.floor(s / 60) + 1) + '’';
    return pad(Math.floor(s / 60)) + ':' + pad(s % 60);
  }
  function minuteAuto() { return S.d ? (sportDe(S.d).minute ? (Math.floor(secondes(S.d) / 60) + 1) + '’' : pad(Math.floor(secondes(S.d) / 60)) + ':' + pad(secondes(S.d) % 60)) : ''; }
  function charge(src) {
    if (window.CasaCharge) return window.CasaCharge([src]);
    return new Promise(function (ok, ko) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = ko; document.head.appendChild(s); });
  }

  // ---------------------------------------------------------------- les adaptateurs (une source = un adaptateur)
  // Chaque adaptateur : { id, nom, test(url) → vrai si c'est sa source, monter(boite, url, ctx) → contrôleur }
  // Contrôleur : { video (si lecteur maison), detruire(), niveaux(), choisir(i), actuel(), latence(), versDirect() }
  var ADAPT = [];
  function ajouter(def) { ADAPT = ADAPT.filter(function (a) { return a.id !== def.id; }); ADAPT.push(def); ADAPT.sort(function (a, b) { return (b.priorite || 0) - (a.priorite || 0); }); }
  function detecter(url, force) {
    url = String(url || '').trim(); if (!url) return null;
    if (force) { var f = ADAPT.filter(function (a) { return a.id === force; })[0]; if (f) return f; }
    for (var i = 0; i < ADAPT.length; i++) { try { if (ADAPT[i].test(url)) return ADAPT[i]; } catch (e) {} }
    return null;
  }
  function nouvelleVideo(boite) {
    var v = document.createElement('video');
    v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', ''); v.setAttribute('x-webkit-airplay', 'allow');
    v.setAttribute('autopictureinpicture', ''); v.autoplay = true; v.muted = true; v.preload = 'auto'; v.className = 'cd-video';
    try { v.disableRemotePlayback = false; v.autoPictureInPicture = true; } catch (e) {}
    boite.appendChild(v); return v;
  }
  function cadre(boite, src, titre) {
    var f = document.createElement('iframe');
    f.src = src; f.title = titre || 'Lecteur du direct'; f.className = 'cd-iframe';
    f.setAttribute('allow', 'autoplay; fullscreen; picture-in-picture; encrypted-media; clipboard-write; web-share');
    f.setAttribute('allowfullscreen', ''); f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    boite.appendChild(f);
    return { cadre: true, detruire: function () { f.src = 'about:blank'; f.remove(); } };
  }
  function haut(h) { return h >= 2160 ? '4K' : h >= 1440 ? '1440p' : h >= 1080 ? '1080p HD' : h >= 720 ? '720p HD' : h ? h + 'p' : ''; }

  // HLS et LL-HLS (le format de la plupart des directs : Cloudflare Stream, Mux, OBS + serveur, YouTube côté serveur…)
  ajouter({ id: 'hls', nom: 'HLS / LL-HLS', priorite: 50, test: function (u) { return /\.m3u8(\?|#|$)/i.test(u) || /\/manifest\/video\.m3u8/i.test(u); },
    monter: function (boite, url, ctx) {
      var v = nouvelleVideo(boite), H = null, mort = false, essais = 0;
      var natif = v.canPlayType('application/vnd.apple.mpegurl') && !(window.MediaSource || window.ManagedMediaSource);
      var c = { video: v, detruire: function () { mort = true; try { if (H) H.destroy(); } catch (e) {} v.removeAttribute('src'); v.load(); v.remove(); },
        niveaux: function () { return H ? H.levels.map(function (l, i) { return { i: i, label: haut(l.height) || Math.round(l.bitrate / 1000) + ' kb/s', h: l.height || 0 }; }) : []; },
        choisir: function (i) { if (!H) return; if (i === 'auto') { H.currentLevel = -1; H.nextLevel = -1; } else if (i === 'max') { H.currentLevel = H.levels.length - 1; } else H.currentLevel = i; },
        actuel: function () { if (H && H.levels[H.currentLevel]) return haut(H.levels[H.currentLevel].height); return v.videoHeight ? haut(v.videoHeight) : ''; },
        latence: function () { try { if (H && H.latency) return H.latency; } catch (e) {} return null; },
        auDirect: function () { try { if (H && H.liveSyncPosition) return v.currentTime > H.liveSyncPosition - 4; } catch (e) {} return true; },
        versDirect: function () { try { if (H && H.liveSyncPosition) v.currentTime = H.liveSyncPosition; else if (v.seekable.length) v.currentTime = v.seekable.end(v.seekable.length - 1) - 1; } catch (e) {} v.play().catch(function () {}); } };
      if (natif) { v.src = url; ctx.pret(c); return c; }
      charge(LIBS.hls).then(function () {
        if (mort) return;
        var Hls = window.Hls;
        if (!Hls || !Hls.isSupported()) { v.src = url; ctx.pret(c); return; }
        H = new Hls({ lowLatencyMode: true, enableWorker: true, capLevelToPlayerSize: false, startLevel: -1, abrEwmaDefaultEstimate: 6000000,
          backBufferLength: 30, maxBufferLength: 20, liveSyncDurationCount: 3, testBandwidth: true });
        H.on(Hls.Events.MANIFEST_PARSED, function () {
          var pref = ls('cd-qualite') || 'auto';
          if (pref === 'max') H.currentLevel = H.levels.length - 1;
          else if (/^\d+$/.test(pref)) { var k = H.levels.findIndex(function (l) { return String(l.height) === pref; }); if (k >= 0) H.currentLevel = k; }
          else H.nextLevel = H.levels.length - 1;   // « Auto » démarre au plus haut, puis s'adapte à la connexion
          ctx.pret(c);
        });
        H.on(Hls.Events.LEVEL_SWITCHED, function () { ctx.maj(); });
        H.on(Hls.Events.ERROR, function (e, data) {
          if (!data || !data.fatal) return;
          if (data.type === Hls.ErrorTypes.MEDIA_ERROR && essais < 3) { essais++; H.recoverMediaError(); return; }
          if (data.type === Hls.ErrorTypes.NETWORK_ERROR && essais < 4) { essais++; setTimeout(function () { if (!mort) H.startLoad(); }, 1500 * essais); return; }
          ctx.erreur('Le flux HLS ne répond pas');
        });
        H.loadSource(url); H.attachMedia(v);
      }).catch(function () { ctx.erreur('Le lecteur HLS n’a pas pu se charger'); });
      return c;
    } });

  // MPEG-DASH (.mpd)
  ajouter({ id: 'dash', nom: 'MPEG-DASH', priorite: 50, test: function (u) { return /\.mpd(\?|#|$)/i.test(u); },
    monter: function (boite, url, ctx) {
      var v = nouvelleVideo(boite), P = null, mort = false;
      var c = { video: v, detruire: function () { mort = true; try { if (P) P.reset(); } catch (e) {} v.remove(); },
        niveaux: function () { try { return P ? P.getBitrateInfoListFor('video').map(function (b, i) { return { i: i, label: haut(b.height) || Math.round(b.bitrate / 1000) + ' kb/s', h: b.height }; }) : []; } catch (e) { return []; } },
        choisir: function (i) { if (!P) return; var auto = i === 'auto'; P.updateSettings({ streaming: { abr: { autoSwitchBitrate: { video: auto } } } }); if (!auto) { var n = c.niveaux().length; P.setQualityFor('video', i === 'max' ? n - 1 : i, true); } },
        actuel: function () { return v.videoHeight ? haut(v.videoHeight) : ''; },
        latence: function () { try { return P ? P.getCurrentLiveLatency() : null; } catch (e) { return null; } },
        auDirect: function () { try { return !P || P.getCurrentLiveLatency() < 8; } catch (e) { return true; } },
        versDirect: function () { try { P.seek(P.duration()); } catch (e) {} v.play().catch(function () {}); } };
      charge(LIBS.dash).then(function () {
        if (mort) return; if (!window.dashjs) { ctx.erreur('Le lecteur DASH n’a pas pu se charger'); return; }
        P = window.dashjs.MediaPlayer().create();
        P.updateSettings({ streaming: { abr: { initialBitrate: { video: 8000 } }, delay: { liveDelay: 4 }, liveCatchup: { enabled: true } } });
        P.on('error', function () { ctx.erreur('Le flux DASH ne répond pas'); });
        P.on('streamInitialized', function () { if ((ls('cd-qualite') || 'auto') === 'max') c.choisir('max'); ctx.pret(c); });
        P.on('qualityChangeRendered', function () { ctx.maj(); });
        P.initialize(v, url, true);
      }).catch(function () { ctx.erreur('Le lecteur DASH n’a pas pu se charger'); });
      return c;
    } });

  // WebRTC par WHEP (latence inférieure à une seconde : Cloudflare Stream, OBS 30+, Dolby/Millicast, Ant Media, MediaMTX…)
  ajouter({ id: 'webrtc', nom: 'WebRTC (WHEP, temps réel)', priorite: 60, test: function (u) { return /^whep:/i.test(u) || /\/whep(\/|\?|$)/i.test(u) || /\/webRTC\/play/i.test(u); },
    monter: function (boite, url, ctx) {
      url = url.replace(/^whep:/i, 'https:');
      var v = nouvelleVideo(boite), pc = null, lieu = null, mort = false;
      var c = { video: v, temps_reel: true, detruire: function () { mort = true; try { if (lieu) fetch(lieu, { method: 'DELETE' }).catch(function () {}); } catch (e) {} try { pc.close(); } catch (e) {} v.srcObject = null; v.remove(); },
        niveaux: function () { return []; }, actuel: function () { return v.videoHeight ? haut(v.videoHeight) : ''; }, latence: function () { return 0.5; }, auDirect: function () { return true; }, versDirect: function () {} };
      if (!window.RTCPeerConnection) { setTimeout(function () { ctx.erreur('Ce navigateur ne lit pas le WebRTC'); }, 0); return c; }
      pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.cloudflare.com:3478' }], bundlePolicy: 'max-bundle' });
      pc.addTransceiver('video', { direction: 'recvonly' }); pc.addTransceiver('audio', { direction: 'recvonly' });
      var flux = new MediaStream();
      pc.ontrack = function (e) { flux.addTrack(e.track); if (v.srcObject !== flux) { v.srcObject = flux; ctx.pret(c); } };
      pc.onconnectionstatechange = function () { if (!mort && (pc.connectionState === 'failed')) ctx.erreur('La liaison temps réel a été coupée'); };
      pc.createOffer().then(function (o) { return pc.setLocalDescription(o); }).then(function () {
        return new Promise(function (ok) { if (pc.iceGatheringState === 'complete') return ok(); var t = setTimeout(ok, 2000); pc.addEventListener('icegatheringstatechange', function () { if (pc.iceGatheringState === 'complete') { clearTimeout(t); ok(); } }); });
      }).then(function () {
        return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/sdp' }, body: pc.localDescription.sdp });
      }).then(function (r) {
        if (!r.ok) throw new Error('WHEP ' + r.status);
        var l = r.headers.get('Location'); if (l) lieu = new URL(l, url).href;
        return r.text();
      }).then(function (sdp) { if (!mort) return pc.setRemoteDescription({ type: 'answer', sdp: sdp }); })
        .catch(function () { if (!mort) ctx.erreur('Le serveur temps réel (WHEP) ne répond pas'); });
      return c;
    } });

  // Cloudflare Stream : lien du tableau de bord → manifeste HLS (lecteur maison, qualité au choix)
  ajouter({ id: 'cloudflare', nom: 'Cloudflare Stream', priorite: 40, test: function (u) { return /(cloudflarestream\.com|videodelivery\.net)\//i.test(u) && !/\.m3u8|\.mpd|\/webRTC\//i.test(u); },
    monter: function (boite, url, ctx) {
      var m = url.match(/^(https:\/\/[^/]+)\/([a-f0-9]{32})/i);
      if (!m) return cadre(boite, url, 'Cloudflare Stream');
      return ADAPT.filter(function (a) { return a.id === 'hls'; })[0].monter(boite, m[1] + '/' + m[2] + '/manifest/video.m3u8', ctx);
    } });

  ajouter({ id: 'fichier', nom: 'Fichier vidéo (MP4, WebM)', priorite: 30, test: function (u) { return /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(u); },
    monter: function (boite, url, ctx) { var v = nouvelleVideo(boite); v.src = url; v.loop = false; var c = { video: v, detruire: function () { v.removeAttribute('src'); v.load(); v.remove(); }, niveaux: function () { return []; }, actuel: function () { return v.videoHeight ? haut(v.videoHeight) : ''; }, latence: function () { return null; }, auDirect: function () { return true; }, versDirect: function () {} }; setTimeout(function () { ctx.pret(c); }, 0); return c; } });

  // Plateformes : leur propre lecteur intégré (qualité gérée par elles, jusqu'à la 4K selon la source)
  ajouter({ id: 'youtube', nom: 'YouTube Live', priorite: 20, test: function (u) { return /(youtube\.com|youtu\.be)\//i.test(u); },
    monter: function (boite, u) {
      var id = (u.match(/(?:v=|youtu\.be\/|\/live\/|\/embed\/|\/shorts\/)([\w-]{11})/) || [])[1];
      var ch = (u.match(/\/channel\/(UC[\w-]{22})/) || [])[1];
      var src = id ? 'https://www.youtube-nocookie.com/embed/' + id : ch ? 'https://www.youtube.com/embed/live_stream?channel=' + ch : u;
      return cadre(boite, src + (src.indexOf('?') > 0 ? '&' : '?') + 'autoplay=1&mute=1&playsinline=1&rel=0&modestbranding=1', 'YouTube');
    } });
  ajouter({ id: 'twitch', nom: 'Twitch', priorite: 20, test: function (u) { return /twitch\.tv\//i.test(u); },
    monter: function (boite, u) {
      var p = '&parent=' + encodeURIComponent(location.hostname || 'localhost') + '&autoplay=true&muted=true';
      var vid = (u.match(/\/videos\/(\d+)/) || [])[1], chn = (u.match(/twitch\.tv\/([\w]+)/) || [])[1];
      return cadre(boite, 'https://player.twitch.tv/?' + (vid ? 'video=v' + vid : 'channel=' + chn) + p, 'Twitch');
    } });
  ajouter({ id: 'facebook', nom: 'Facebook Live', priorite: 20, test: function (u) { return /(facebook\.com|fb\.watch)\//i.test(u); },
    monter: function (boite, u) { return cadre(boite, 'https://www.facebook.com/plugins/video.php?href=' + encodeURIComponent(u) + '&show_text=false&autoplay=true&mute=1', 'Facebook'); } });
  ajouter({ id: 'vimeo', nom: 'Vimeo (vidéo ou événement en direct)', priorite: 20, test: function (u) { return /vimeo\.com\//i.test(u); },
    monter: function (boite, u) {
      var ev = (u.match(/vimeo\.com\/event\/(\d+)/) || [])[1], id = (u.match(/vimeo\.com\/(?:video\/)?(\d+)/) || [])[1];
      return cadre(boite, ev ? 'https://vimeo.com/event/' + ev + '/embed?autoplay=1&muted=1' : 'https://player.vimeo.com/video/' + id + '?autoplay=1&muted=1&playsinline=1', 'Vimeo');
    } });
  ajouter({ id: 'dailymotion', nom: 'Dailymotion', priorite: 20, test: function (u) { return /(dailymotion\.com|dai\.ly)\//i.test(u); },
    monter: function (boite, u) { var id = (u.match(/(?:video\/|dai\.ly\/)([a-z0-9]+)/i) || [])[1]; return cadre(boite, 'https://geo.dailymotion.com/player.html?video=' + id + '&mute=true', 'Dailymotion'); } });
  ajouter({ id: 'kick', nom: 'Kick', priorite: 20, test: function (u) { return /kick\.com\//i.test(u); },
    monter: function (boite, u) { var chn = (u.match(/kick\.com\/([\w-]+)/) || [])[1]; return cadre(boite, 'https://player.kick.com/' + chn + '?muted=true', 'Kick'); } });
  // Instagram (reel ou publication) : intégration officielle d'Instagram, carte verticale centrée et mise à l'échelle de l'image
  ajouter({ id: 'instagram', nom: 'Instagram (reel)', priorite: 20, test: function (u) { return /instagram\.com\/(?:[\w.]+\/)?(reels?|p|tv)\/[\w-]+/i.test(u); },
    monter: function (boite, u) {
      var m = u.match(/instagram\.com\/(?:[\w.]+\/)?(reels?|p|tv)\/([\w-]+)/i), genre = /^reels?$/i.test(m[1]) ? 'reel' : m[1].toLowerCase();
      // Rognage : seule une bande horizontale au centre de l'image du reel reste visible (en-tête, bordures et bas de carte Instagram cachés)
      // LW × LH = taille réelle du lecteur ; (CX, CY) = point de l'image placé au centre du cadre ; VW/VH = zone visible maximale sans bordure
      var LW = 400, LH = 900, CX = 200, CY = 360, VW = 360, VH = 240, w = document.createElement('div'); w.className = 'cd-insta';
      var f = document.createElement('iframe');
      f.src = 'https://www.instagram.com/' + genre + '/' + m[2] + '/embed/'; f.title = 'Vidéo Instagram'; f.width = LW; f.height = LH;
      f.setAttribute('allow', 'autoplay; fullscreen; picture-in-picture; encrypted-media; clipboard-write; web-share');
      f.setAttribute('allowfullscreen', ''); f.setAttribute('scrolling', 'no'); f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
      w.appendChild(f); boite.appendChild(w);
      function ajuster() { var r = boite.getBoundingClientRect(); if (!r.width || !r.height) return; var k = Math.max(r.width / VW, r.height / VH); f.style.transform = 'translate(' + (r.width / 2 - CX * k) + 'px,' + (r.height / 2 - CY * k) + 'px) scale(' + k + ')'; }
      var ro = null; try { ro = new ResizeObserver(ajuster); ro.observe(boite); } catch (e) { window.addEventListener('resize', ajuster); }
      ajuster(); setTimeout(ajuster, 300);
      return { cadre: true, detruire: function () { try { if (ro) ro.disconnect(); else window.removeEventListener('resize', ajuster); } catch (e) {} f.src = 'about:blank'; w.remove(); } };
    } });
  // Dernier recours : tout autre lecteur qui se laisse intégrer (lien « embed » fourni par la plateforme)
  ajouter({ id: 'iframe', nom: 'Lecteur intégré (autre plateforme)', priorite: 0, test: function (u) { return /^https:\/\//i.test(u); },
    monter: function (boite, u) { return cadre(boite, u, 'Lecteur du direct'); } });

  // ---------------------------------------------------------------- état
  var root = null, S = null, app = null, ctxApp = {}, tic = null, canal = null, bc = null, demoT = null, liste = null, listeT = 0;
  function etatVierge() {
    return { id: null, d: null, src: null, acces: null, evts: [], msgs: [], votes: {}, monVote: null, onglet: 'tribune', compoCote: 'dom',
      mode: 'page', fs: false, panneauFs: false, ctrl: null, adapt: null, srcUsee: '', secours: false, erreur: '', son: false, apercu: false,
      reac: [], totalReac: 0, camp: null, regie: false, regieVue: 'match', qualiteMenu: false, emojis: false, vus: {}, infoT: null, nonLus: 0,
      ballonRep: {}, ballonGain: {}, ballonN: {}, ballonListe: null, ballonTirage: null, balLu: false, balCle: '' };
  }
  function C() { return window.CasaAuth && window.CasaAuth.on ? window.CasaAuth : null; }
  function connecte() { var A = C(); return !!(A && A.user); }
  // La régie : administrateur ou membre de l'équipe autorisé (outil « Régie du direct ») ; Supabase le revérifie à chaque écriture
  function admin() { return !!(ctxApp.isAdmin && ctxApp.isAdmin()); }
  function roleRegie() { return ctxApp.adminSeul && ctxApp.adminSeul() ? 'Administrateur' : 'Équipe autorisée'; }
  function db(fn) { return C().db(fn); }
  function rpc(n, a) { return db(function (c) { return c.rpc(n, a || {}); }); }
  function say(m) { var t = $('.cd-toast'); if (!t) return; t.textContent = m; t.classList.add('is-on'); clearTimeout(say._t); say._t = setTimeout(function () { t.classList.remove('is-on'); }, 3200); }
  function manque(e) { return /does not exist|schema cache|PGRST20|42P01|42883|Could not find/i.test(String(e && e.message || e)); }
  function errTxt(e) { return manque(e) ? 'Le Direct n’est pas encore installé dans Supabase : lancez supabase/direct.sql (voir docs/DIRECT.md).' : String(e && e.message || e || 'Erreur').replace(/^.*?ERROR:\s*/, ''); }

  // ---------------------------------------------------------------- l'aperçu (match fictif, sans base de données)
  // Vidéo de l'aperçu : le reel Casa Besports (fichier fourni, remis à l'horizontale), lu en boucle et en plein cadre
  // (l'ancienne animation de synthèse reste dans assets/direct/apercu/direct.m3u8)
  var APERCU_VIDEO = 'assets/direct/apercu/reel.mp4';
  function apercuDonnees() {
    var t0 = Date.now() - (62 * 60 + 14) * 1000;
    var d = { id: 'apercu', titre: 'Match d’aperçu', sport: 'football', competition: 'Aperçu du Direct BE+ · match fictif', lieu: 'Stade imaginaire', debut_prevu: new Date(t0).toISOString(),
      dom_nom: 'Les Marées FC', dom_court: 'MARÉES', dom_couleur: '#10283a', ext_nom: 'Phare Athletic', ext_court: 'PHARE', ext_couleur: '#c8102e',
      score_dom: 2, score_ext: 1, statut: 'en_direct', periode: '2e mi-temps', chrono_base: 45 * 60, chrono_depuis: new Date(Date.now() - (17 * 60 + 14) * 1000).toISOString(),
      stats: { 'Possession (%)': [56, 44], 'Tirs': [11, 7], 'Tirs cadrés': [5, 3], 'Corners': [6, 2], 'Fautes': [9, 12], 'Hors-jeu': [1, 3], 'Cartons jaunes': [1, 2], 'Cartons rouges': [0, 0] },
      compo: {
        dom: { schema: '4-3-3', coach: 'Coach Marées', titulaires: [{ n: 1, nom: 'L. Gardien' }, { n: 2, nom: 'T. Latéral' }, { n: 4, nom: 'M. Roc' }, { n: 5, nom: 'K. Digue', cap: true }, { n: 3, nom: 'E. Couloir' }, { n: 6, nom: 'S. Ancre' }, { n: 8, nom: 'N. Houle' }, { n: 10, nom: 'A. Vague' }, { n: 7, nom: 'J. Écume' }, { n: 9, nom: 'Y. Large' }, { n: 11, nom: 'R. Embrun' }],
          remplacants: [{ n: 16, nom: 'P. Second' }, { n: 12, nom: 'B. Grève' }, { n: 14, nom: 'C. Ressac' }, { n: 15, nom: 'D. Jusant' }, { n: 17, nom: 'F. Amer' }] },
        ext: { schema: '4-4-2', coach: 'Coach Phare', titulaires: [{ n: 1, nom: 'O. Vigie' }, { n: 2, nom: 'G. Feu' }, { n: 5, nom: 'H. Balise', cap: true }, { n: 4, nom: 'I. Fanal' }, { n: 3, nom: 'U. Falaise' }, { n: 7, nom: 'Z. Cap' }, { n: 6, nom: 'V. Rocher' }, { n: 8, nom: 'W. Écueil' }, { n: 11, nom: 'X. Pointe' }, { n: 9, nom: 'Q. Lanterne' }, { n: 10, nom: 'E. Optique' }],
          remplacants: [{ n: 16, nom: 'A. Relève' }, { n: 13, nom: 'B. Brise' }, { n: 14, nom: 'C. Rafale' }, { n: 18, nom: 'D. Grain' }] }
      },
      sondage: { id: 's1', question: 'Le joueur du match pour l’instant ?', options: ['A. Vague (Marées)', 'Y. Large (Marées)', 'Q. Lanterne (Phare)'], ouvert: true },
      affiche: 'assets/direct/apercu/affiche.jpg', acces: 'tous', publie: true,
      // Partenaires de l'aperçu : les vrais partenaires de la page Partenaires, avec leur propre avantage (rien d'inventé)
      pubs: { campagnes: (window.CASA_PARTENAIRES || []).filter(function (x) { return x && x.real !== false && x.id; }).slice(0, 4).map(function (x) {
        return { id: x.id, nom: x.name, logo: x.logo || '', texte: x.perk || x.sector || '', lien: x.site || '', code: '' }; }), presente: null, but: null, auto_mitemps: true } };
    if (d.pubs.campagnes.length) { d.pubs.presente = d.pubs.campagnes[0].id; d.pubs.but = (d.pubs.campagnes[2] || d.pubs.campagnes[0]).id; }
    // Ballon du buteur de l'aperçu : question ouverte sur le but de la 61’, un gagnant fictif sur le premier but
    d.ballon = { actif: true, partenaire: d.pubs.but || null, lot: 'Le ballon du but, dédicacé par le buteur', retrait: 'En main propre au stade à la fin du match, ou chez le partenaire dans les 15 jours', duree: 90,
      q: { id: 'qa', evt: 9, equipe: 'dom', minute: '61’', question: 'Qui vient de marquer pour Les Marées FC ?', options: ['J. Écume', 'Y. Large', 'N. Houle'], bonne: 1, fin: new Date(Date.now() + 78000).toISOString(), ouvert: true, tire: false, gagnant: null },
      gagnants: [{ q: 'q0', pseudo: 'Nina L.', minute: '18’', joueur: 'A. Vague' }] };
    var evts = [
      [1, 'periode', null, '1’', '', '', 'Coup d’envoi ! Le Direct BE+ est lancé.'],
      [2, 'info', null, '1’', '', '', 'Bienvenue dans la tribune BE+ : réagissez, votez, commentez. Restez respectueux, on est entre passionnés.', true],
      [3, 'but', 'dom', '18’', 'A. Vague', 'J. Écume', 'Frappe enroulée au second poteau, sur un centre de J. Écume.'],
      [4, 'carton_jaune', 'ext', '27’', 'V. Rocher', '', 'Tacle en retard au milieu de terrain.'],
      [5, 'but', 'ext', '39’', 'Q. Lanterne', '', 'De la tête sur corner. Tout est à refaire.'],
      [6, 'periode', null, '45+2’', '', '', 'Mi-temps : 1-1.'],
      [7, 'info', null, '46’', '', '', 'Reprise. Ambiance au top en tribune, merci aux bénévoles du club pour l’accueil !'],
      [8, 'changement', 'ext', '58’', 'X. Pointe', 'C. Rafale', ''],
      [9, 'but', 'dom', '61’', 'Y. Large', 'A. Vague', 'Contre éclair conclu du plat du pied.'],
      [10, 'carton_jaune', 'dom', '62’', 'S. Ancre', '', ''],
      [11, 'changement', 'dom', '63’', 'R. Embrun', 'C. Ressac', '']
    ].map(function (e) { return { id: e[0], direct_id: 'apercu', type: e[1], equipe: e[2], minute: e[3], joueur: e[4], joueur2: e[5], texte: e[6], epingle: !!e[7], cree_le: new Date(t0 + e[0] * 300000).toISOString() }; });
    var noms = [['Lena_50', 'dom'], ['Tom du port', 'dom'], ['Capitaine Hague', 'ext'], ['Marée bleue', 'dom'], ['Gardien du phare', 'ext'], ['Jules 14', 'dom'], ['Nina', 'ext']];
    var textes = ['Quel but de Large, il était seul au monde 🔥', 'La défense du Phare est à la rue', 'On y croit encore ! Allez le Phare 💪', 'Le 10 des Marées est intenable ce soir', 'Arbitre, il y avait faute avant 😤', 'Ambiance de folie au stade 🥁', 'Ça manque de rythme côté Phare'];
    var msgs = textes.map(function (t, i) { return { id: i + 1, direct_id: 'apercu', pseudo: noms[i][0], camp: noms[i][1], texte: t, cree_le: new Date(Date.now() - (7 - i) * 40000).toISOString() }; });
    return { d: d, src: { principale: APERCU_VIDEO, secours: '', type: '' }, evts: evts, msgs: msgs, votes: { 0: 41, 1: 33, 2: 18 } };
  }
  function apercuAnimer() {
    clearInterval(demoT);
    var noms = ['Lena_50', 'Tom du port', 'Capitaine Hague', 'Marée bleue', 'Gardien du phare', 'Jules 14', 'Nina', 'Supporter du large'];
    var phrases = ['Allez les Marées 🌊', 'Superbe parade du gardien !', 'Il reste du temps, on lâche rien', 'Le pressing est énorme là', 'Corner pour le Phare !', 'Quelle ambiance ce soir 🎶', 'Belle image, on voit tout en HD 👀', 'Changement bien vu du coach'];
    var n = 100;
    demoT = setInterval(function () {
      if (!S || !S.apercu) return clearInterval(demoT);
      var k = Math.floor(Math.random() * REACTIONS.length);
      for (var i = 0; i < 1 + Math.floor(Math.random() * 3); i++) recevoirReaction({ e: REACTIONS[(k + i) % 5], c: Math.random() < 0.62 ? 'dom' : 'ext' });
      if (Math.random() < 0.16) { n++; var p = Math.floor(Math.random() * noms.length); ajouterMessage({ id: n, pseudo: noms[p], camp: p % 3 === 2 ? 'ext' : 'dom', texte: phrases[Math.floor(Math.random() * phrases.length)], cree_le: new Date().toISOString() }); }
    }, 900);
  }
  // Aperçu : la régie et le lecteur restent synchronisés entre deux onglets du même navigateur
  function apercuDiffuser() { try { if (bc) bc.postMessage({ d: S.d, evts: S.evts, src: S.src }); } catch (e) {} }

  // ---------------------------------------------------------------- chargement en ligne
  function chargerListe(force) {
    var A = C(); if (!A) return Promise.resolve([]);
    if (!force && liste && Date.now() - listeT < 30000) return Promise.resolve(liste);
    listeT = Date.now();
    return db(function (c) { return c.from('directs').select('id, titre, sport, competition, dom_nom, dom_court, dom_logo, ext_nom, ext_court, ext_logo, score_dom, score_ext, statut, periode, chrono_base, chrono_depuis, debut_prevu, affiche, publie, replay').order('debut_prevu', { ascending: true, nullsFirst: false }).limit(40); })
      .then(function (r) { liste = r || []; if (app) app.setState({ cdTick: Date.now() }); return liste; })
      .catch(function () { liste = liste || []; return liste; });
  }
  function charger(id) {
    return Promise.all([
      db(function (c) { return c.from('directs').select('*').eq('id', id).maybeSingle(); }),
      rpc('direct_source', { d: id }).catch(function () { return []; }),
      db(function (c) { return c.from('directs_evenements').select('*').eq('direct_id', id).order('id', { ascending: true }).limit(500); }),
      db(function (c) { return c.from('directs_messages').select('*').eq('direct_id', id).order('id', { ascending: false }).limit(120); })
    ]).then(function (r) {
      if (!r[0]) throw new Error('Ce direct n’existe pas ou n’est pas encore publié.');
      S.d = r[0]; var s = (r[1] || [])[0] || {};
      S.acces = s.autorise === false ? (s.raison || 'abonnes') : null;
      S.src = s.autorise === false ? null : { principale: s.principale || '', secours: s.secours || '', type: s.type || '' };
      S.evts = r[2] || []; S.msgs = (r[3] || []).reverse();
      S.evts.forEach(function (e) { S.vus['e' + e.id] = 1; });
      return chargerVotes();
    });
  }
  function chargerVotes() {
    var sd = S.d && S.d.sondage; if (!sd || S.apercu) return Promise.resolve();
    return rpc('direct_resultats', { d: S.id, s: sd.id }).then(function (r) { S.votes = {}; (r || []).forEach(function (x) { S.votes[x.choix] = Number(x.n); }); rendrePanneau(); }).catch(function () {});
  }
  function ecouter() {
    var A = C(); if (!A || S.apercu) return;
    Promise.resolve(A.client()).then(function (c) {
      if (!S || !c.channel) return;
      canal = c.channel('direct-' + S.id, { config: { broadcast: { self: false, ack: false } } })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'directs', filter: 'id=eq.' + S.id }, function (p) { if (p.new && p.new.id) majMatch(p.new); })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'directs_evenements', filter: 'direct_id=eq.' + S.id }, function (p) {
          if (p.eventType === 'DELETE') { S.evts = S.evts.filter(function (e) { return e.id !== (p.old && p.old.id); }); rendreTout(); return; }
          if (p.new) ajouterEvt(p.new);
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'directs_messages', filter: 'direct_id=eq.' + S.id }, function (p) {
          if (p.eventType === 'DELETE' || (p.new && p.new.masque && !admin())) { var id = (p.old && p.old.id) || (p.new && p.new.id); S.msgs = S.msgs.filter(function (m) { return m.id !== id; }); rendreTribune(); return; }
          if (p.new) ajouterMessage(p.new);
        })
        .on('broadcast', { event: 'r' }, function (x) { recevoirReaction(x && x.payload); })
        .on('broadcast', { event: 'v' }, function () { chargerVotes(); })
        .subscribe();
    }).catch(function () {});
    // Filet de sécurité : relecture régulière si le temps réel est coupé
    clearInterval(ecouter._t);
    ecouter._t = setInterval(function () { if (S && S.id && !S.apercu && document.visibilityState !== 'hidden') charger(S.id).then(function () { rendreTout(); }).catch(function () {}); }, 45000);
  }
  function majMatch(n) {
    var avant = S.d || {}; S.d = Object.assign({}, S.d, n);
    if (S.apercu) apercuDiffuser();
    if (avant.sondage && n.sondage && avant.sondage.id !== n.sondage.id) { S.votes = {}; S.monVote = null; }
    if (n.ballon !== undefined && JSON.stringify(avant.ballon || {}) !== JSON.stringify(n.ballon || {})) ballonChange(avant.ballon, n.ballon);
    rendreTout();
  }
  function ajouterEvt(e) {
    var i = S.evts.findIndex(function (x) { return x.id === e.id; });
    if (i >= 0) S.evts[i] = e; else S.evts.push(e);
    S.evts.sort(function (a, b) { return a.id - b.id; });
    if (!S.vus['e' + e.id]) { S.vus['e' + e.id] = 1; annoncer(e); }
    if (S.apercu) apercuDiffuser();
    rendreTout();
  }
  function ajouterMessage(m) {
    if (S.msgs.some(function (x) { return x.id === m.id; })) return;
    S.msgs.push(m); if (S.msgs.length > 200) S.msgs.shift();
    if (S.onglet !== 'tribune') { S.nonLus++; rendreOnglets(); }
    rendreTribune();
  }

  // ---------------------------------------------------------------- styles
  var CSS = '' +
'.cd-root{--cd-nuit:#0b1d2b;--cd-nuit2:#10283a;--cd-nuit3:#17364d;--cd-or:#f2b33d;--cd-brume:#e9efee;--cd-vert:#2f6b4f;--cd-rouge:#e5484d;--cd-trait:rgba(233,239,238,.12);position:fixed;inset:0;z-index:9000;background:var(--cd-nuit);color:var(--cd-brume);font-family:"League Spartan",Mulish,system-ui,sans-serif;display:flex;flex-direction:column;overscroll-behavior:contain}' +
'.cd-root [hidden]{display:none!important}.cd-root *{box-sizing:border-box}:where(.cd-root) button{font:inherit;color:inherit;cursor:pointer}.cd-k{font-family:"League Spartan","Arial Black",sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.02em}' +
'.cd-top{display:flex;align-items:center;gap:.7rem;padding:calc(.55rem + env(safe-area-inset-top,0px)) 1rem .55rem;border-bottom:1px solid var(--cd-trait);background:var(--cd-nuit2)}' +
'.cd-back,.cd-ib{background:transparent;border:1px solid var(--cd-trait);border-radius:0;padding:.42rem .8rem;font-size:14px;display:inline-flex;align-items:center;gap:.4rem;white-space:nowrap}.cd-back:hover,.cd-ib:hover{border-color:var(--cd-or)}' +
'.cd-brand{display:flex;align-items:center;gap:.55rem;min-width:0}.cd-brand img{height:26px;width:auto}.cd-brand b{font-size:15px;color:var(--cd-or)}.cd-brand span{font-size:13px;color:rgba(233,239,238,.7);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
'.cd-sp{flex:1}.cd-ib.is-or{background:var(--cd-or);color:var(--cd-nuit2);border-color:var(--cd-or);font-weight:700}' +
'.cd-main{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) 410px}' +
'.cd-left{min-width:0;overflow:auto;padding:1rem 1rem 2rem}.cd-side{border-left:1px solid var(--cd-trait);display:flex;flex-direction:column;min-height:0;background:var(--cd-nuit2)}' +
'.cd-stage{position:relative;width:100%;aspect-ratio:16/9;background:#000;overflow:hidden;border-radius:0;box-shadow:0 30px 60px -30px #000;max-height:calc(100vh - 220px);margin:0 auto}' +
'.cd-slot,.cd-slot>video,.cd-slot>iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:#000;object-fit:contain}' +
'.cd-poster{position:absolute;inset:0;background:#05101a center/cover no-repeat;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:.8rem;text-align:center;padding:1rem}.cd-poster::before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(11,29,43,.35),rgba(11,29,43,.85))}.cd-poster>*{position:relative}' +
'.cd-poster h3{margin:0;font:800 clamp(1.2rem,3vw,2rem)/1.05 "League Spartan",sans-serif;text-transform:uppercase}.cd-poster p{margin:0;max-width:42ch;color:rgba(233,239,238,.85)}' +
'.cd-bug{position:absolute;top:14px;left:14px;display:flex;align-items:stretch;font:800 15px/1 "League Spartan",sans-serif;text-transform:uppercase;box-shadow:0 8px 20px -10px #000;pointer-events:none;z-index:3}' +
'.cd-bug>span{display:flex;align-items:center;padding:.45rem .6rem}.cd-bug .t{background:var(--cd-nuit2);color:#fff}.cd-bug .sc{background:var(--cd-or);color:var(--cd-nuit2);font-size:17px;letter-spacing:.06em}.cd-bug .ch{background:#fff;color:var(--cd-nuit2);font-variant-numeric:tabular-nums}.cd-bug i{display:inline-block;width:4px;align-self:stretch;margin:-.45rem .5rem -.45rem -.6rem}' +
'.cd-live{position:absolute;top:14px;right:14px;display:flex;gap:.4rem;z-index:3;pointer-events:none}.cd-pill{display:inline-flex;align-items:center;gap:.35rem;padding:.32rem .55rem;border-radius:0;font:800 12px/1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.06em;background:rgba(11,29,43,.82);color:#fff}.cd-pill.is-rouge{background:var(--cd-rouge)}.cd-pill.is-rouge::before{content:"";width:7px;height:7px;border-radius:50%;background:#fff;animation:cdPulse 1.4s infinite}.cd-pill.is-or{background:var(--cd-or);color:var(--cd-nuit2)}' +
'@keyframes cdPulse{50%{opacity:.25}}' +
'.cd-logo-bug{position:absolute;right:16px;bottom:62px;height:22px;opacity:.85;z-index:2;pointer-events:none}' +
'.cd-fx{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:4}.cd-fly{position:absolute;bottom:10%;font-size:30px;animation:cdFly 3.2s ease-out forwards;will-change:transform,opacity;filter:drop-shadow(0 4px 6px rgba(0,0,0,.4))}' +
'@keyframes cdFly{0%{transform:translate(0,0) scale(.6);opacity:0}12%{opacity:1;transform:translate(0,-20px) scale(1.15)}100%{transform:translate(var(--dx),-340px) scale(.9);opacity:0}}' +
'.cd-goal{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;z-index:5;pointer-events:none;background:radial-gradient(ellipse at center,rgba(242,179,61,.38),transparent 65%);animation:cdGoal 3.6s ease forwards}.cd-goal b{font:900 clamp(3rem,11vw,8rem)/.9 "League Spartan",sans-serif;color:#fff;text-shadow:0 6px 0 var(--cd-nuit2),0 10px 30px rgba(0,0,0,.6);letter-spacing:.04em;animation:cdGoalT 3.6s ease forwards}' +
'@keyframes cdGoal{0%{opacity:0}10%{opacity:1}80%{opacity:1}100%{opacity:0}}@keyframes cdGoalT{0%{transform:scale(.3) rotate(-6deg)}14%{transform:scale(1.1) rotate(-2deg)}22%{transform:scale(1) rotate(-2deg)}100%{transform:scale(1.04) rotate(-2deg)}}' +
'.cd-info{position:absolute;left:14px;right:14px;bottom:60px;display:flex;align-items:stretch;z-index:4;transform:translateY(140%);opacity:0;transition:.45s cubic-bezier(.2,.9,.3,1);pointer-events:none}.cd-info.is-on{transform:none;opacity:1}' +
'.cd-info .k{background:var(--cd-or);color:var(--cd-nuit2);padding:.55rem .75rem;font:800 13px/1.1 "League Spartan",sans-serif;text-transform:uppercase;display:flex;align-items:center;white-space:nowrap}.cd-info .x{background:rgba(11,29,43,.92);padding:.55rem .8rem;font-size:15px;line-height:1.3;flex:1;min-width:0}' +
'.cd-ctrl{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:center;gap:.25rem;padding:2.2rem .6rem .5rem;background:linear-gradient(0deg,rgba(5,16,26,.9),transparent);z-index:6;opacity:0;transition:opacity .25s}.cd-stage:hover .cd-ctrl,.cd-stage.is-ui .cd-ctrl,.cd-stage:focus-within .cd-ctrl{opacity:1}' +
'.cd-cb{background:transparent;border:0;width:40px;height:40px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;color:#fff}.cd-cb:hover{background:rgba(255,255,255,.12)}.cd-cb svg{width:22px;height:22px}' +
'.cd-cb.is-txt{width:auto;padding:0 .7rem;border-radius:0;font:800 12px/1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.05em;gap:.35rem}.cd-cb.is-retard{background:rgba(255,255,255,.14)}' +
'.cd-qmenu{position:absolute;right:.6rem;bottom:3.4rem;background:var(--cd-nuit2);border:1px solid var(--cd-trait);border-radius:0;padding:.35rem;z-index:7;min-width:220px;box-shadow:0 20px 40px -20px #000}.cd-qmenu button{display:flex;width:100%;justify-content:space-between;gap:1rem;background:transparent;border:0;padding:.55rem .7rem;border-radius:0;font-size:14px;text-align:left}.cd-qmenu button:hover{background:var(--cd-nuit3)}.cd-qmenu button.is-on{color:var(--cd-or);font-weight:700}.cd-qmenu small{color:rgba(233,239,238,.6)}' +
'.cd-pbtn{background:var(--cd-or);color:var(--cd-nuit2);border:0;border-radius:0;padding:.55rem .9rem;font:800 12.5px/1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.04em}' +
'.cd-unmute{position:absolute;left:10px;bottom:10px;z-index:7;width:34px;height:34px;border-radius:50%;border:0;background:rgba(5,16,26,.72);color:#fff;display:flex;align-items:center;justify-content:center;padding:0;box-shadow:0 0 0 2px var(--cd-or);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)}.cd-unmute svg{width:17px;height:17px}.cd-stage:hover .cd-unmute,.cd-stage.is-ui .cd-unmute{opacity:0;pointer-events:none}' +
'.cd-cast{position:absolute;inset:0;z-index:9;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.5rem;background:rgba(5,16,26,.96);text-align:center;padding:1rem}.cd-cast svg{width:44px;height:44px;color:var(--cd-or)}.cd-cast b{font:800 15px/1.2 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.05em}.cd-cast small{color:rgba(233,239,238,.7);font-size:13px}' +
'.cd-board{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:1rem;padding:1.1rem 1rem;margin-top:1rem;background:var(--cd-nuit2);border-top:3px solid var(--cd-or)}' +
'.cd-ens{display:flex;gap:.8rem;align-items:flex-start}.cd-ens img{width:52px;height:52px;object-fit:contain;flex:none;padding:4px}.cd-ens p{margin:.2rem 0}.cd-ens small{color:rgba(233,239,238,.65);font-size:12.5px}.cd-ens a{text-decoration:none}' +
'.cd-hdm{grid-column:1/-1;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:.3rem .7rem;padding-top:.7rem;border-top:1px solid var(--cd-trait);text-align:center}.cd-hdm .k{font:800 11.5px/1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.08em;color:var(--cd-or)}.cd-hdm b{font:800 15px/1.2 "League Spartan",sans-serif;text-transform:uppercase}.cd-hdm small{font-size:12.5px;color:rgba(233,239,238,.7)}' +
'.cd-hdm .st i{font-style:normal;opacity:.3;font-size:15px}.cd-hdm .st i.on{color:var(--cd-or);opacity:1}.cd-hdm .st i.mi{opacity:1}.cd-hdm .st i.mi{background:linear-gradient(90deg,var(--cd-or) 50%,rgba(233,239,238,.28) 50%);-webkit-background-clip:text;background-clip:text;color:transparent}' +
'.cd-stars{display:flex;gap:.3rem}.cd-stars button{background:transparent;border:1px solid var(--cd-trait);width:44px;height:44px;font-size:24px;line-height:1;padding:0}.cd-stars button:not(.is-on){opacity:.4}.cd-stars button.is-on{color:var(--cd-or);border-color:var(--cd-or)}.cd-stars button:not([disabled]):hover{border-color:var(--cd-or)}.cd-stars button[disabled]{cursor:default}' +
'.cd-team{display:flex;align-items:center;gap:.8rem;min-width:0}.cd-team.ext{flex-direction:row-reverse;text-align:right}.cd-team .c{display:none}.cd-team b{font:800 clamp(1rem,2.2vw,1.45rem)/1.2 "League Spartan",sans-serif;text-transform:uppercase;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding-top:.1em}.cd-team small{display:block;font-size:12.5px;color:rgba(233,239,238,.65);margin-top:.3rem;line-height:1.35}' +
'.cd-crest{flex:0 0 auto;width:52px;height:52px;border-radius:50%;display:flex;align-items:center;justify-content:center;font:800 15px/1 "League Spartan",sans-serif;color:#fff;border:2px solid var(--cd-or);overflow:hidden;background:#000}.cd-crest img{width:100%;height:100%;object-fit:contain;background:#fff}' +
'.cd-score{text-align:center}.cd-score b{display:block;font:900 clamp(2rem,5vw,3.2rem)/1 "League Spartan",sans-serif;letter-spacing:.06em;font-variant-numeric:tabular-nums}.cd-score span{display:inline-block;margin-top:.35rem;font:800 12px/1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.06em;color:var(--cd-or)}' +
'.cd-react{display:flex;flex-wrap:wrap;align-items:center;gap:.8rem 1rem;padding:.9rem 1rem;background:rgba(16,40,58,.55);border:1px solid var(--cd-trait);border-top:0}' +
'.cd-emos{display:flex;gap:.3rem;flex-wrap:wrap}.cd-emo{width:42px;height:42px;border-radius:50%;border:1px solid var(--cd-trait);background:var(--cd-nuit2);font-size:20px;display:flex;align-items:center;justify-content:center;transition:transform .12s}.cd-emo:active{transform:scale(.85)}.cd-emo:hover{border-color:var(--cd-or)}' +
'.cd-ferveur{flex:1 1 240px;min-width:200px}.cd-ferveur .h{display:flex;justify-content:space-between;font:800 11.5px/1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.06em;color:rgba(233,239,238,.75);margin-bottom:.4rem}' +
'.cd-bar{display:flex;height:10px;border-radius:0;overflow:hidden;background:var(--cd-nuit3)}.cd-bar i{display:block;height:100%;transition:width .8s ease}' +
'.cd-camp{display:flex;gap:.35rem;align-items:center;font-size:13px;color:rgba(233,239,238,.75)}.cd-camp button{border:1px solid var(--cd-trait);background:transparent;border-radius:0;padding:.3rem .65rem;font-size:13px}.cd-camp button.is-on{background:var(--cd-or);color:var(--cd-nuit2);border-color:var(--cd-or);font-weight:700}' +
'.cd-tabs{display:flex;border-bottom:1px solid var(--cd-trait);overflow-x:auto;scrollbar-width:none;flex:0 0 auto}.cd-tabs::-webkit-scrollbar{display:none}' +
'.cd-tab{flex:1 0 auto;background:transparent;border:0;border-bottom:3px solid transparent;padding:.85rem .5rem .7rem;font:800 12px/1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.05em;color:rgba(233,239,238,.6);position:relative}.cd-tab.is-on{color:#fff;border-bottom-color:var(--cd-or)}.cd-tab .n{position:absolute;top:5px;right:2px;background:var(--cd-rouge);color:#fff;border-radius:0;font-size:10px;padding:2px 5px}' +
'.cd-pane{flex:1;min-height:0;overflow:auto;padding:1rem}.cd-pane h4{margin:0 0 .7rem;font:800 13px/1.1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.06em;color:var(--cd-or)}' +
'.cd-msg{display:flex;gap:.6rem;padding:.45rem 0;align-items:flex-start}.cd-av{flex:0 0 30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;font:800 11px/1 "League Spartan",sans-serif;color:#fff}.cd-msg .w{min-width:0;flex:1}.cd-msg .p{font-weight:800;font-size:13px}.cd-msg .p small{font-weight:600;color:rgba(233,239,238,.5);margin-left:.35rem}.cd-msg .t{font-size:14.5px;line-height:1.4;word-wrap:break-word}.cd-msg .m{background:transparent;border:0;color:rgba(233,239,238,.45);font-size:12px;padding:0 .2rem}' +
'.cd-msg.is-staff .p{color:var(--cd-or)}.cd-msg.is-masque{opacity:.4}' +
'.cd-input{border-top:1px solid var(--cd-trait);padding:.6rem .7rem calc(.6rem + env(safe-area-inset-bottom,0px));display:flex;gap:.4rem;align-items:center;flex:0 0 auto;position:relative;background:var(--cd-nuit2)}' +
'.cd-input input{flex:1;min-width:0;background:var(--cd-nuit);border:1px solid var(--cd-trait);border-radius:0;color:#fff;padding:.7rem .95rem;font:inherit;font-size:16px}.cd-input input:focus{outline:0;border-color:var(--cd-or)}' +
'.cd-send{background:var(--cd-or);color:var(--cd-nuit2);border:0;border-radius:0;width:42px;height:42px;display:flex;align-items:center;justify-content:center;flex:0 0 auto}.cd-send svg{width:19px;height:19px}' +
'.cd-emopick{position:absolute;left:.6rem;right:.6rem;bottom:100%;background:var(--cd-nuit2);border:1px solid var(--cd-trait);border-radius:0;padding:.5rem;display:grid;grid-template-columns:repeat(auto-fill,minmax(36px,1fr));gap:.15rem;box-shadow:0 -20px 40px -20px #000}.cd-emopick button{background:transparent;border:0;font-size:22px;padding:.25rem;border-radius:0}.cd-emopick button:hover{background:var(--cd-nuit3)}' +
'.cd-login{display:flex;gap:.5rem;align-items:center;justify-content:space-between;width:100%;font-size:14px;color:rgba(233,239,238,.8)}' +
'.cd-poll{border:1px solid rgba(242,179,61,.45);background:rgba(242,179,61,.07);padding:.85rem;margin-bottom:1rem}.cd-poll p{margin:0 0 .6rem;font-weight:800}.cd-opt{position:relative;display:block;width:100%;text-align:left;border:1px solid var(--cd-trait);background:var(--cd-nuit);padding:.55rem .7rem;margin-top:.35rem;font-size:14px;overflow:hidden}.cd-opt i{position:absolute;inset:0 auto 0 0;background:rgba(242,179,61,.22);transition:width .6s}.cd-opt span{position:relative;display:flex;justify-content:space-between;gap:.6rem}.cd-opt.is-on{border-color:var(--cd-or)}' +
'.cd-evt{display:grid;grid-template-columns:48px 30px 1fr;gap:.55rem;padding:.7rem 0;border-bottom:1px solid var(--cd-trait);align-items:start}.cd-evt .mn{font:800 15px/1.4 "League Spartan",sans-serif;color:var(--cd-or);text-align:right}.cd-evt .ic{font-size:19px;line-height:1.3;text-align:center}.cd-evt b{display:block;font-size:14.5px}.cd-evt p{margin:.15rem 0 0;font-size:13.5px;color:rgba(233,239,238,.75);line-height:1.4}.cd-evt .eq{font:800 10.5px/1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.06em;color:rgba(233,239,238,.55);margin-top:.3rem;display:block}' +
'.cd-evt.is-but{background:linear-gradient(90deg,rgba(242,179,61,.13),transparent)}.cd-evt.is-info .ic{filter:none}.cd-in{color:#4ade80}.cd-out{color:#ff8a8f}' +
'.cd-stat{margin-bottom:.95rem}.cd-stat .h{display:grid;grid-template-columns:3rem 1fr 3rem;align-items:baseline;font-size:13.5px;margin-bottom:.35rem}.cd-stat .h b{font:800 17px/1 "League Spartan",sans-serif;font-variant-numeric:tabular-nums}.cd-stat .h b:last-child{text-align:right}.cd-stat .h span{text-align:center;color:rgba(233,239,238,.78)}' +
'.cd-dual{display:grid;grid-template-columns:1fr 1fr;gap:4px}.cd-dual>div{height:7px;background:var(--cd-nuit3);display:flex}.cd-dual>div:first-child{justify-content:flex-end}.cd-dual i{display:block;height:100%;transition:width .7s}' +
'.cd-sw{display:flex;gap:.35rem;margin-bottom:.9rem}.cd-sw button{flex:1;border:1px solid var(--cd-trait);background:transparent;padding:.55rem;font:800 12.5px/1 "League Spartan",sans-serif;text-transform:uppercase}.cd-sw button.is-on{background:var(--cd-or);color:var(--cd-nuit2);border-color:var(--cd-or)}' +
'.cd-pitch{width:100%;height:auto;display:block;margin-bottom:.9rem}.cd-li{display:flex;align-items:center;gap:.6rem;padding:.42rem 0;border-bottom:1px solid var(--cd-trait);font-size:14.5px}.cd-li .no{flex:0 0 28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;font:800 12.5px/1 "League Spartan",sans-serif;background:var(--cd-nuit3)}.cd-li .cap{font:800 10px/1 "League Spartan",sans-serif;background:var(--cd-or);color:var(--cd-nuit2);padding:3px 4px;border-radius:0}.cd-li .mv{margin-left:auto;font-size:12.5px;white-space:nowrap}' +
'.cd-card{background:var(--cd-nuit);border:1px solid var(--cd-trait);padding:.85rem;margin-bottom:.8rem}.cd-card.is-pin{border-color:rgba(242,179,61,.55)}.cd-card .by{display:flex;align-items:center;gap:.45rem;font:800 11.5px/1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.06em;color:var(--cd-or);margin-bottom:.45rem}.cd-card .by img{height:16px}.cd-card p{margin:0;line-height:1.45;font-size:14.5px}.cd-card small{display:block;margin-top:.4rem;color:rgba(233,239,238,.55);font-size:12px}' +
'.cd-kv{display:grid;grid-template-columns:auto 1fr;gap:.35rem .9rem;font-size:13.5px}.cd-kv dt{color:rgba(233,239,238,.6)}.cd-kv dd{margin:0}' +
'.cd-vide{color:rgba(233,239,238,.6);font-size:14px;text-align:center;padding:1.5rem .5rem}' +
'.cd-toast{position:fixed;left:50%;bottom:calc(1.2rem + env(safe-area-inset-bottom,0px));transform:translate(-50%,150%);background:var(--cd-or);color:var(--cd-nuit2);padding:.7rem 1rem;font-weight:700;font-size:14px;z-index:9100;transition:transform .3s,visibility .3s;visibility:hidden;max-width:92vw;text-align:center;box-shadow:0 14px 30px -10px #000}.cd-toast.is-on{transform:translate(-50%,0);visibility:visible}' +
// Régie
'.cd-rg label{display:block;font-size:12.5px;color:rgba(233,239,238,.7);margin:.55rem 0 .25rem}.cd-rg input,.cd-rg select,.cd-rg textarea{width:100%;background:var(--cd-nuit);border:1px solid var(--cd-trait);color:#fff;padding:.55rem .65rem;font:inherit;font-size:15px;border-radius:0}.cd-rg textarea{min-height:110px;font-size:14px}.cd-rg input:focus,.cd-rg textarea:focus,.cd-rg select:focus{outline:0;border-color:var(--cd-or)}' +
'.cd-row{display:flex;gap:.4rem;flex-wrap:wrap;align-items:center}.cd-row>*{flex:1 1 auto}.cd-b{border:1px solid var(--cd-trait);background:var(--cd-nuit3);padding:.6rem .75rem;font-weight:700;font-size:14px}.cd-b:hover{border-color:var(--cd-or)}.cd-b.is-or{background:var(--cd-or);color:var(--cd-nuit2);border-color:var(--cd-or)}.cd-b.is-on{outline:2px solid var(--cd-or)}.cd-b.is-dan{background:transparent;color:#ff8a8f;border-color:rgba(255,138,143,.4)}.cd-b.sm{padding:.35rem .55rem;font-size:13px;flex:0 0 auto}' +
'.cd-rgnav{display:flex;flex-wrap:wrap;gap:.3rem;margin-bottom:.9rem}.cd-rgnav button{border:1px solid var(--cd-trait);background:transparent;padding:.4rem .6rem;font-size:12.5px;font-weight:700}.cd-rgnav button.is-on{background:#fff;color:var(--cd-nuit2)}' +
'.cd-sc{display:grid;grid-template-columns:1fr auto 1fr;gap:.6rem;align-items:center;text-align:center;margin:.4rem 0 .8rem}.cd-sc b{font:900 2.2rem/1 "League Spartan",sans-serif}.cd-sc .cd-row{justify-content:center}' +
'.cd-st{display:grid;grid-template-columns:auto 2.2rem 1fr 2.2rem auto;gap:.3rem;align-items:center;font-size:13px;padding:.25rem 0}.cd-st span{text-align:center}.cd-st b{text-align:center;font-variant-numeric:tabular-nums}' +
'.cd-regie-btn{display:inline-flex;align-items:center;gap:.5rem;background:#05101a;border:1px solid rgba(229,72,77,.55);border-radius:0;padding:.42rem .7rem;font:800 12.5px/1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.08em;color:#fff}.cd-regie-btn:hover{border-color:#e5484d}' +
'.cd-regie-btn .rec{width:9px;height:9px;border-radius:50%;background:#7a2a2d;box-shadow:inset 0 0 0 1px rgba(255,255,255,.2)}.cd-regie-btn.is-air .rec{background:#e5484d;box-shadow:0 0 0 3px rgba(229,72,77,.25);animation:cdPulse 1.4s infinite}' +
'.cd-regie-btn .r{font-size:10px;letter-spacing:.06em;color:var(--cd-or);border:1px solid rgba(242,179,61,.5);padding:2px 4px;border-radius:0}.cd-regie-btn.is-on{background:#e5484d;border-color:#e5484d}.cd-regie-btn.is-on .rec{background:#fff}.cd-regie-btn.is-on .r{color:#fff;border-color:rgba(255,255,255,.6)}' +
'.cd-sep{width:1px;align-self:stretch;margin:.2rem .2rem;background:var(--cd-trait)}' +
'.cd-brand b{white-space:nowrap}@media (max-width:1000px){.cd-root.is-regie .cd-react,.cd-root.is-regie .cd-board{display:none}}@media (max-width:480px){.cd-root.is-staff .cd-brand b{display:none}}' +
'.cd-bug .ps{background:#fff;color:var(--cd-nuit2);gap:.35rem;font-size:9.5px;letter-spacing:.06em;padding:.3rem .5rem}.cd-bug .ps{white-space:nowrap}.cd-bug .ps i{font-style:normal;display:inline;width:auto;margin:0;align-self:center}.cd-bug .ps img{height:18px;max-width:64px;object-fit:contain}' +
'.cd-pub{position:absolute;inset:0;z-index:4;pointer-events:none}.cd-pub>*{pointer-events:auto}' +
'.cd-ad-band{position:absolute;left:14px;right:14px;bottom:60px;display:flex;align-items:stretch;background:#fff;color:var(--cd-nuit2);box-shadow:0 18px 40px -18px #000;animation:cdAdIn .55s cubic-bezier(.2,.9,.3,1)}' +
'.cd-ad-band .lg{flex:0 0 auto;display:flex;align-items:center;justify-content:center;padding:.4rem .7rem;border-right:3px solid var(--cd-or);min-width:90px}.cd-ad-band .lg img{max-height:42px;max-width:120px;object-fit:contain}.cd-ad-band .tx{flex:1;min-width:0;padding:.5rem .8rem;display:flex;flex-direction:column;justify-content:center}.cd-ad-band .k{font:800 10px/1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.1em;color:#8a6d1f}.cd-ad-band b{font:800 15px/1.2 "League Spartan",sans-serif;margin-top:.2rem}.cd-ad-band small{font-size:12.5px;color:#3d4a55}' +
'.cd-root .cd-ad-go{flex:0 0 auto;align-self:center;margin:0 .6rem;background:var(--cd-nuit2);color:#fff;border:0;padding:.55rem .75rem;font:800 12px/1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.05em;cursor:pointer;white-space:nowrap}.cd-ad-code{display:inline-block;margin-left:.4rem;border:1.5px dashed var(--cd-nuit2);padding:1px 6px;font:800 12px/1.4 "League Spartan",sans-serif;letter-spacing:.06em}' +
'.cd-ad-timer{position:absolute;left:0;bottom:0;height:3px;background:var(--cd-or);animation:cdAdT linear forwards}@keyframes cdAdT{from{width:100%}to{width:0}}@keyframes cdAdIn{from{transform:translateY(30px);opacity:0}}' +
'.cd-stage.is-lshape .cd-slot{inset:0 26% 22% 0;transition:inset .6s cubic-bezier(.2,.9,.3,1)}.cd-slot{transition:inset .6s cubic-bezier(.2,.9,.3,1)}' +
'.cd-ad-lr,.cd-ad-lb{background:linear-gradient(135deg,var(--cd-nuit2),#05101a);color:#fff;animation:cdAdF .5s}.cd-ad-lr{position:absolute;top:0;right:0;width:26%;bottom:22%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.6rem;padding:.8rem;text-align:center;border-left:3px solid var(--cd-or)}.cd-ad-lr img{max-width:80%;max-height:38%;object-fit:contain;background:#fff;padding:.5rem}.cd-ad-lr b{font:800 clamp(.8rem,1.6vw,1.15rem)/1.15 "League Spartan",sans-serif;text-transform:uppercase}' +
'.cd-ad-lb{position:absolute;left:0;right:0;bottom:0;height:22%;display:flex;align-items:center;gap:1rem;padding:0 1rem;border-top:3px solid var(--cd-or)}.cd-ad-lb .k{font:800 clamp(.6rem,1.1vw,.8rem)/1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.1em;color:var(--cd-or)}.cd-ad-lb p{margin:0;flex:1;font-size:clamp(.75rem,1.4vw,1rem);line-height:1.3}@keyframes cdAdF{from{opacity:0}}' +
'.cd-ad-full{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 30%,#17364d,#05101a 70%);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.7rem;text-align:center;padding:1.2rem;animation:cdAdF .6s}.cd-ad-full .k{font:800 clamp(.65rem,1.3vw,.85rem)/1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.14em;color:var(--cd-or)}' +
'.cd-ad-full .lgb{background:#fff;padding:clamp(.6rem,1.6vw,1.1rem) clamp(.9rem,2.6vw,1.8rem);box-shadow:0 0 0 3px var(--cd-or)}.cd-ad-full .lgb img{display:block;max-height:clamp(40px,11vw,110px);max-width:min(60vw,360px);object-fit:contain}.cd-ad-full b{font:900 clamp(1rem,2.6vw,1.9rem)/1.1 "League Spartan",sans-serif;text-transform:uppercase;max-width:30ch}.cd-ad-full p{margin:0;color:rgba(233,239,238,.85);max-width:46ch;font-size:clamp(.8rem,1.5vw,1rem)}' +
'.cd-ad-dots{display:flex;gap:6px}.cd-ad-dots i{width:22px;height:3px;background:rgba(255,255,255,.25)}.cd-ad-dots i.is-on{background:var(--cd-or)}.cd-ad-rep{position:absolute;top:14px;right:14px;font:800 11px/1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.08em;background:rgba(255,255,255,.1);padding:.35rem .5rem}.cd-stage.is-lshape .cd-ctrl{background:none}@media (max-width:700px){.cd-bug .ps i{display:none}.cd-bug .ps img{height:14px;max-width:44px}.cd-ad-band small{display:none}.cd-ad-band b{font-size:13px}.cd-ad-band .lg{min-width:64px}.cd-ad-band .lg img{max-height:30px;max-width:80px}.cd-root .cd-ad-go{padding:.45rem .55rem;font-size:11px}.cd-ad-lr{gap:.35rem;padding:.4rem}.cd-ad-lr b{font-size:.72rem}.cd-ad-lr .cd-ad-go{margin:0;font-size:10px;padding:.35rem .4rem;white-space:normal}.cd-ad-lb{padding-left:58px;gap:.5rem}.cd-ad-lb p{font-size:.78rem}}' +
'.cd-offre{border:1px solid var(--cd-or);background:linear-gradient(135deg,rgba(242,179,61,.16),rgba(242,179,61,.04));padding:.75rem .8rem;margin-bottom:1rem;display:grid;grid-template-columns:auto 1fr;gap:.2rem .7rem;align-items:center}.cd-offre .lg{grid-row:span 3;background:#fff;padding:.35rem;width:58px;height:58px;display:flex;align-items:center;justify-content:center}.cd-offre .lg img{max-width:100%;max-height:100%;object-fit:contain}.cd-offre .k{font:800 10.5px/1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.1em;color:var(--cd-or)}.cd-offre b{font-size:14.5px}.cd-offre .bt{grid-column:1/-1;display:flex;gap:.5rem;align-items:center;margin-top:.45rem}.cd-offre .bt .cd-ad-go{margin:0;background:var(--cd-or);color:var(--cd-nuit2)}.cd-offre .cd-ad-code{border-color:var(--cd-or);color:var(--cd-or)}' +
'.cd-goal small{position:absolute;bottom:18%;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:.5rem;background:#fff;color:var(--cd-nuit2);padding:.35rem .7rem;font:800 11px/1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.08em;white-space:nowrap}.cd-goal small img{height:22px;max-width:90px;object-fit:contain}' +
'.cd-pubs{display:flex;flex-direction:column;gap:.5rem}.cd-pubc{display:grid;grid-template-columns:46px 1fr;gap:.25rem .6rem;border:1px solid var(--cd-trait);background:#05101a;padding:.55rem;align-items:center}.cd-pubc.is-air{border-color:#e5484d;box-shadow:inset 3px 0 0 #e5484d}.cd-pubc .lg{grid-row:span 2;width:46px;height:46px;background:#fff;display:flex;align-items:center;justify-content:center;padding:3px}.cd-pubc .lg img{max-width:100%;max-height:100%;object-fit:contain}.cd-pubc b{font-size:14px}.cd-pubc small{color:rgba(233,239,238,.6);font-size:12px}.cd-pubc .fm{grid-column:1/-1;display:grid;grid-template-columns:repeat(4,1fr);gap:.3rem;margin-top:.35rem}.cd-pubc .fm button{font-size:11.5px;padding:.45rem .2rem}' +
'.cd-kpi{display:grid;grid-template-columns:repeat(3,1fr);gap:1px;background:var(--cd-trait);border:1px solid var(--cd-trait);margin-bottom:.6rem}.cd-kpi div{background:#05101a;padding:.5rem;text-align:center}.cd-kpi b{display:block;font:900 1.3rem/1 "League Spartan",sans-serif;font-variant-numeric:tabular-nums}.cd-kpi small{font-size:11px;color:rgba(233,239,238,.6)}' +
'@media (max-width:1000px){.cd-ad-band{left:8px;right:8px;bottom:46px}.cd-ad-band .lg{min-width:64px;padding:.3rem .45rem}.cd-ad-band .lg img{max-height:30px;max-width:80px}.cd-ad-band b{font-size:12.5px}.cd-ad-band small{display:none}.cd-ad-go{padding:.45rem .55rem;font-size:10.5px;margin:0 .4rem}.cd-ad-lb p{font-size:.78rem;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}}' +
'.cd-tabrec{display:inline-block;width:7px;height:7px;border-radius:50%;background:#e5484d;margin-right:.35rem;vertical-align:1px}' +
'.cd-rghead{display:grid;grid-template-columns:1fr auto;gap:.5rem .8rem;align-items:center;background:#05101a;border:1px solid var(--cd-trait);border-left:3px solid #e5484d;padding:.75rem .85rem;margin-bottom:.7rem}' +
'.cd-rgk{display:block;font:900 20px/1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.08em;color:#fff}.cd-rgs{display:block;font-size:12px;color:rgba(233,239,238,.6);margin-top:.25rem;letter-spacing:.02em}' +
'.cd-onair{display:inline-flex;align-items:center;gap:.4rem;padding:.38rem .6rem;border:1px solid var(--cd-trait);font:800 11.5px/1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.08em;color:rgba(233,239,238,.6)}.cd-onair i{width:8px;height:8px;border-radius:50%;background:#55606a}' +
'.cd-onair.is-air{background:#e5484d;border-color:#e5484d;color:#fff}.cd-onair.is-air i{background:#fff;animation:cdPulse 1.4s infinite}.cd-onair.is-pause{border-color:var(--cd-or);color:var(--cd-or)}.cd-onair.is-pause i{background:var(--cd-or)}' +
'.cd-rgmeta{grid-column:1/-1;display:flex;justify-content:space-between;gap:.6rem;font-size:12px;color:rgba(233,239,238,.65);border-top:1px solid var(--cd-trait);padding-top:.5rem}.cd-rgclock{font:800 13px/1 "League Spartan",sans-serif;color:var(--cd-or);font-variant-numeric:tabular-nums}' +
'.cd-rgnav{display:grid;grid-template-columns:repeat(3,1fr);gap:1px;background:var(--cd-trait);border:1px solid var(--cd-trait);margin-bottom:.8rem}.cd-rgnav button{display:flex;flex-direction:column;align-items:center;gap:.3rem;border:0;background:var(--cd-nuit);padding:.55rem .2rem .5rem;font:700 11px/1.1 Mulish,sans-serif;color:rgba(233,239,238,.7);text-align:center;border-bottom:2px solid transparent}.cd-rgnav button svg{width:18px;height:18px}.cd-rgnav button:hover{color:#fff}.cd-rgnav button.is-on{background:var(--cd-nuit3);color:#fff;border-bottom-color:var(--cd-or)}.cd-rgnav button.is-on svg{color:var(--cd-or)}' +
'.cd-rgnote{font-size:12px;color:var(--cd-or);border:1px dashed rgba(242,179,61,.45);padding:.45rem .6rem;margin:0 0 .7rem}' +
'.cd-rgcard{background:var(--cd-nuit);border:1px solid var(--cd-trait);padding:.75rem .8rem .85rem;margin-bottom:.7rem}.cd-rgcard h5{margin:0 0 .6rem;font:800 11.5px/1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.1em;color:rgba(233,239,238,.55);display:flex;align-items:center;gap:.5rem}.cd-rgcard h5::after{content:"";flex:1;height:1px;background:var(--cd-trait)}' +
'.cd-seg{display:grid;grid-template-columns:repeat(4,1fr);border:1px solid var(--cd-trait)}.cd-seg button{display:flex;align-items:center;justify-content:center;gap:.35rem;border:0;border-right:1px solid var(--cd-trait);background:transparent;padding:.6rem .2rem;font-size:12.5px;font-weight:700;color:rgba(233,239,238,.75)}.cd-seg button:last-child{border-right:0}.cd-seg button i{width:7px;height:7px;border-radius:50%;background:#55606a}' +
'.cd-seg button.is-on{color:#fff;background:var(--cd-nuit3)}.cd-seg .is-en_direct{background:#e5484d!important}.cd-seg .is-en_direct i{background:#fff;animation:cdPulse 1.4s infinite}.cd-seg .is-pause i{background:var(--cd-or)}.cd-seg .is-a_venir i{background:#3a5a8c}.cd-seg .is-termine i{background:#999}' +
'.cd-clockrow{display:flex;align-items:baseline;justify-content:space-between;gap:.6rem;background:#05101a;border:1px solid var(--cd-trait);padding:.45rem .7rem;margin-bottom:.55rem}.cd-bigclock{font:900 2.3rem/1 "League Spartan",sans-serif;font-variant-numeric:tabular-nums;color:#fff;letter-spacing:.02em}.cd-clockst{font:800 11px/1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.08em;color:rgba(233,239,238,.55)}.cd-clockst.is-run{color:#4ade80}' +
'.cd-console{display:grid;grid-template-columns:1fr auto 1fr;align-items:stretch;gap:.5rem}.cd-cteam{border:1px solid var(--cd-trait);border-top:3px solid var(--eq);background:#05101a;padding:.55rem .5rem;text-align:center;display:flex;flex-direction:column;gap:.35rem}.cd-cteam .n{font:800 12px/1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.06em;color:rgba(233,239,238,.75)}.cd-cteam b{font:900 2.8rem/1 "League Spartan",sans-serif;font-variant-numeric:tabular-nums}' +
'.cd-cbtn{display:grid;grid-template-columns:40px 1fr;gap:.3rem}.cd-cbtn .is-moins{padding:.55rem 0;font-size:18px;line-height:1}.cd-cbtn .is-but{background:var(--cd-or);color:var(--cd-nuit2);border-color:var(--cd-or);font:900 13px/1 "League Spartan",sans-serif;letter-spacing:.06em}.cd-cdash{align-self:center;font:900 1.6rem/1 "League Spartan",sans-serif;color:rgba(233,239,238,.4)}' +
'.cd-rg .cd-row>input{flex:1 1 120px}' +
'.cd-hint{font-size:12.5px;color:rgba(233,239,238,.6);margin:.35rem 0 0;line-height:1.4}.cd-det{font-size:13px;padding:.45rem .6rem;background:rgba(47,107,79,.25);border:1px solid rgba(74,222,128,.3);margin-top:.35rem}.cd-det.is-ko{background:rgba(229,72,77,.15);border-color:rgba(229,72,77,.4)}' +
'.cd-lst{display:flex;flex-direction:column;gap:.45rem}.cd-lst button{display:flex;justify-content:space-between;gap:.6rem;text-align:left;border:1px solid var(--cd-trait);background:var(--cd-nuit);padding:.7rem .8rem;font-size:14px}.cd-lst button:hover{border-color:var(--cd-or)}.cd-lst small{color:rgba(233,239,238,.6)}' +
// Plein écran : l'image partout, la tribune et les stats en volet par-dessus
'.cd-root.is-fs .cd-top,.cd-root.is-fs .cd-board,.cd-root.is-fs .cd-react{display:none}.cd-root.is-fs .cd-main{display:block;position:relative}.cd-root.is-fs .cd-left{padding:0;height:100%;overflow:hidden}.cd-root.is-fs .cd-stage{max-height:none;height:100%;aspect-ratio:auto;border-radius:0}' +
'.cd-root.is-fs .cd-side{position:absolute;top:0;right:0;bottom:0;width:min(400px,86vw);background:rgba(11,29,43,.9);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);transform:translateX(102%);transition:transform .35s;z-index:8}.cd-root.is-fs.is-volet .cd-side{transform:none}' +
'.cd-root.is-fs.is-volet .cd-ctrl{right:min(400px,86vw)}.cd-root.is-fs.is-volet .cd-info{right:calc(min(400px,86vw) + 14px)}.cd-fsbtn{display:none}.cd-root.is-fs .cd-fsbtn{display:inline-flex}' +
// Mini-lecteur dans un coin de l'écran
'.cd-root.is-mini{inset:auto;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));width:min(380px,58vw);height:auto;border-radius:0;overflow:hidden;box-shadow:0 24px 50px -16px rgba(0,0,0,.7),0 0 0 2px var(--cd-or);touch-action:none}' +
'.cd-root.is-mini .cd-top,.cd-root.is-mini .cd-side,.cd-root.is-mini .cd-board,.cd-root.is-mini .cd-react,.cd-root.is-mini .cd-ctrl,.cd-root.is-mini .cd-info,.cd-root.is-mini .cd-logo-bug,.cd-root.is-mini .cd-live,.cd-root.is-mini .cd-unmute,.cd-root.is-fs .cd-unmute{display:none}' +
'.cd-root.is-mini .cd-main{display:block}.cd-root.is-mini .cd-left{padding:0;overflow:hidden}.cd-root.is-mini .cd-stage{border-radius:0;max-height:none}.cd-root.is-mini .cd-bug{top:6px;left:6px;font-size:11px}.cd-root.is-mini .cd-bug .sc{font-size:12px}.cd-root.is-mini .cd-bug>span{padding:.3rem .4rem}.cd-root.is-mini .cd-fly{font-size:20px}' +
'.cd-minibar{display:none}.cd-root.is-mini .cd-minibar{display:flex;position:absolute;right:6px;bottom:6px;gap:4px;z-index:9}.cd-minibar button{width:34px;height:34px;border-radius:50%;border:0;background:rgba(11,29,43,.85);color:#fff;display:flex;align-items:center;justify-content:center}.cd-minibar svg{width:17px;height:17px}' +
'.cd-root.is-mini.at-l{right:auto;left:12px}.cd-root.is-mini.at-t{bottom:auto;top:calc(12px + env(safe-area-inset-top,0px))}' +
'@media (max-width:760px){.cd-root.is-mini:not(.at-t){bottom:calc(84px + env(safe-area-inset-bottom,0px))}}' +
// Téléphone et tablette
'@media (max-width:1000px){.cd-main{display:flex;flex-direction:column;overflow:hidden}.cd-left{overflow:visible;padding:0;flex:0 0 auto}.cd-stage{border-radius:0;max-height:none}' +
'.cd-board{margin-top:0;padding:.6rem .8rem;gap:.5rem;border-top-width:2px}.cd-crest{width:34px;height:34px;font-size:11px}.cd-team{gap:.5rem}.cd-team small{display:none}.cd-team .l{display:none}.cd-team .c{display:block}.cd-score b{font-size:1.9rem}.cd-score span{font-size:11px;margin-top:.2rem}' +
'.cd-react{padding:.5rem .8rem .6rem;gap:.45rem .8rem;border-left:0;border-right:0}.cd-emos{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;width:100%}.cd-emos::-webkit-scrollbar{display:none}.cd-emo{width:36px;height:36px;font-size:17px;flex:0 0 auto}.cd-ferveur{flex:1 1 150px;min-width:0}.cd-ferveur .h{font-size:10.5px;margin-bottom:.3rem}.cd-ferveur .h span:nth-child(2){display:none}.cd-camp{font-size:12px}.cd-camp button{padding:.25rem .5rem;font-size:12px}' +
'.cd-side{border-left:0;flex:1 1 auto;min-height:0}.cd-tab{padding:.75rem .45rem .6rem;font-size:11.5px;letter-spacing:.03em}' +
'.cd-cb{width:34px;height:34px}.cd-cb svg{width:19px;height:19px}.cd-cb.is-txt{padding:0 .5rem;font-size:11px}.cd-ctrl{padding:1.6rem .35rem .3rem;gap:0}.cd-brand span{display:none}.cd-top .cd-hide-m{display:none}.cd-top{gap:.45rem;padding-left:.7rem;padding-right:.7rem}.cd-bug{top:8px;left:8px;font-size:11.5px}.cd-bug .sc{font-size:12.5px}.cd-bug>span{padding:.32rem .42rem}.cd-live{top:8px;right:8px}.cd-live .cd-pill:not(.is-rouge){display:none}.cd-info{left:8px;right:8px;bottom:52px}.cd-info .x{font-size:13px}.cd-info .k{font-size:11.5px}.cd-logo-bug{display:none}}' +
'@media (max-width:1000px){.cd-root.is-fs .cd-stage{position:relative}}' +
// Vidéo qui remplit tout l’espace (plus de bandes noires) + fond Cap de Carteret
'.cd-slot{container-type:size;overflow:hidden}.cd-slot>video{object-fit:cover}' +
'.cd-slot>iframe{inset:auto;left:50%;top:50%;width:max(100%,calc(100cqh * 16 / 9));height:max(100%,calc(100cqw * 9 / 16));transform:translate(-50%,-50%)}' +
'.cd-stage.is-lshape .cd-slot>video{object-fit:contain}.cd-stage.is-lshape .cd-slot>iframe{inset:0;left:0;top:0;width:100%;height:100%;transform:none}' +
'.cd-insta{position:absolute;inset:0;overflow:hidden;background:#000}.cd-insta>iframe{position:absolute;left:0;top:0;width:400px;height:900px;border:0;background:#000;transform-origin:0 0}' +
'.cd-root{background:linear-gradient(180deg,rgba(11,29,43,.35),rgba(11,29,43,.7)),url(assets/direct/fond-cap-carteret.jpg) center 62%/cover no-repeat,var(--cd-nuit)}' +
'.cd-top{background:rgba(16,40,58,.78);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}.cd-side{background:rgba(16,40,58,.74);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}' +
'.cd-board{background:rgba(16,40,58,.88);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}.cd-react{background:rgba(11,29,43,.8);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}' +
'.cd-input{background:rgba(16,40,58,.92)}.cd-root.is-mini{background:#000}' +
'@media (max-width:1000px) and (orientation:portrait){.cd-root:not(.is-mini):not(.is-fs) .cd-stage{aspect-ratio:16/10;max-height:none}}' +
'@media (max-width:1000px) and (orientation:landscape) and (max-height:520px){.cd-main{flex-direction:row}.cd-left{flex:1 1 auto;overflow:auto}.cd-side{flex:0 0 min(330px,42vw);border-left:1px solid var(--cd-trait)}.cd-root:not(.is-fs) .cd-top{padding-top:.4rem;padding-bottom:.4rem}}' +
'@media (prefers-reduced-motion:reduce){.cd-fly,.cd-goal,.cd-goal b{animation-duration:.01s}}' +
// Couleurs « BE+ éclairé » (demande du 2026-12-16) : bleu BE+ plus clair à la place du bleu nuit, or et blanc inchangés
'.cd-root{--cd-trait:rgba(233,239,238,.16);background:linear-gradient(180deg,rgba(29,79,122,.25),rgba(29,79,122,.55)),url(assets/direct/fond-cap-carteret.jpg) center 62%/cover no-repeat,#1d4f7a}' +
'.cd-root .cd-top,.cd-root .cd-board,.cd-root .cd-side,.cd-root .cd-trh,.cd-root .cd-input,.cd-root .cd-qmenu,.cd-root .cd-emopick{background:#1d4f7a}.cd-root .cd-react{background:#1a4669}' +
'.cd-root .cd-input input,.cd-root .cd-opt,.cd-root .cd-card,.cd-root .cd-lst button,.cd-root .cd-emo{background:#163d5c}' +
'.cd-root .cd-bar,.cd-root .cd-dual>div,.cd-root .cd-b,.cd-root .cd-li .no,.cd-root .cd-seg button.is-on,.cd-root .cd-qmenu button:hover,.cd-root .cd-emopick button:hover{background:#2b6596}' +
'.cd-root .cd-msg .tg:not(.is-be),.cd-root .cd-av{color:color-mix(in srgb,var(--c) 55%,#fff);border-color:color-mix(in srgb,var(--c) 55%,#fff);box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--c) 55%,#fff);opacity:1}.cd-root .cd-msg .tg:not(.is-be){box-shadow:none}' +
'.cd-root.is-fs .cd-side,.cd-root.is-fs .cd-trh{background:rgba(29,79,122,.94)}.cd-root.is-mini{background:#000}' +
// Couleurs : BLANC par défaut (panneaux blancs, texte bleu nuit, choisi le 2026-12-16) ; ?theme=clair (bleu très clair) ou ?theme=bleu (bleu BE+) restent possibles
'.cd-root.th-clair .cd-top,.cd-root.th-clair .cd-board,.cd-root.th-clair .cd-side,.cd-root.th-clair .cd-trh,.cd-root.th-clair .cd-input{background:#3a75a8}.cd-root.th-clair .cd-react{background:#346d9e}' +
'.cd-root.th-clair .cd-input input,.cd-root.th-clair .cd-opt,.cd-root.th-clair .cd-card,.cd-root.th-clair .cd-lst button,.cd-root.th-clair .cd-emo{background:#2d5f8a}.cd-root.th-clair .cd-bar,.cd-root.th-clair .cd-dual>div,.cd-root.th-clair .cd-b,.cd-root.th-clair .cd-li .no{background:#5089bb}' +
'.cd-root.th-clair{--cd-trait:rgba(255,255,255,.2);background:linear-gradient(180deg,rgba(58,117,168,.2),rgba(58,117,168,.45)),url(assets/direct/fond-cap-carteret.jpg) center 62%/cover no-repeat,#3a75a8}' +
'.cd-root.th-blanc{--cd-trait:rgba(16,40,58,.13);background:linear-gradient(180deg,rgba(233,239,238,.25),rgba(233,239,238,.6)),url(assets/direct/fond-cap-carteret.jpg) center 62%/cover no-repeat,#e9efee}' +
'.cd-root.th-blanc .cd-top,.cd-root.th-blanc .cd-board,.cd-root.th-blanc .cd-side,.cd-root.th-blanc .cd-trh,.cd-root.th-blanc .cd-input{background:#fff;color:#10283a}.cd-root.th-blanc .cd-react{background:#f3f6f7;color:#10283a}' +
'.cd-root.th-blanc :is(.cd-top,.cd-board,.cd-react,.cd-side,.cd-input) *{color:inherit}.cd-root.th-blanc :is(.cd-top,.cd-board,.cd-react,.cd-side,.cd-input) small,.cd-root.th-blanc .cd-tab:not(.is-on),.cd-root.th-blanc .cd-msg .m,.cd-root.th-blanc .cd-camp,.cd-root.th-blanc .cd-ferveur .h{color:rgba(16,40,58,.62)}' +
'.cd-root.th-blanc .cd-input input,.cd-root.th-blanc .cd-opt,.cd-root.th-blanc .cd-card,.cd-root.th-blanc .cd-lst button,.cd-root.th-blanc .cd-emo{background:#eef3f6}.cd-root.th-blanc .cd-camp,.cd-root.th-blanc .cd-camp>*{background:transparent}.cd-root.th-blanc .cd-camp button:not(.is-on){background:#fff}.cd-root.th-blanc .cd-input input::placeholder{color:rgba(16,40,58,.5)}' +
'.cd-root.th-blanc .cd-bar,.cd-root.th-blanc .cd-dual>div,.cd-root.th-blanc .cd-b,.cd-root.th-blanc .cd-li .no,.cd-root.th-blanc .cd-seg button.is-on{background:#dbe5ea}' +
'.cd-root.th-blanc :is(.cd-top,.cd-board,.cd-react,.cd-side,.cd-input) :is(.cd-score span,.cd-pane h4,.mn,.by,.k,h4){color:#a8700a}.cd-root.th-blanc .cd-tab.is-on{color:#10283a}' +
'.cd-root.th-blanc :is(.cd-top,.cd-board,.cd-react,.cd-side,.cd-input) :is(.cd-pbtn,.cd-send,.cd-b.is-or,.cd-camp button.is-on,.cd-ib.is-or,.cd-msg .tg.is-be,.cd-li .cap){color:#10283a}.cd-root.th-blanc .cd-camp button.is-on{background:#10283a;color:#fff}' +
'.cd-root.th-blanc .cd-msg .tg:not(.is-be),.cd-root.th-blanc .cd-av{color:color-mix(in srgb,var(--c) 75%,#10283a);border-color:color-mix(in srgb,var(--c) 75%,#10283a);box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--c) 75%,#10283a);background:#fff}.cd-root.th-blanc .cd-msg .tg:not(.is-be){box-shadow:none}' +
'.cd-root.th-blanc .cd-board .cd-crest{color:#fff}.cd-root.th-blanc .cd-out,.cd-root.th-blanc .lv{color:#c8102e}.cd-root.th-blanc .cd-in{color:#1d7a46}.cd-root.th-blanc .cd-brand b{color:#a8700a}.cd-root.th-blanc.is-fs .cd-side,.cd-root.th-blanc.is-fs .cd-trh{background:rgba(255,255,255,.96)}' +
// Plein écran sur iPhone : tout reste hors de l’encoche, de l’heure et de la batterie (zones sûres) ; en portrait, la vidéo entière, centrée
'.cd-root{--cd-st:env(safe-area-inset-top,0px);--cd-sr:env(safe-area-inset-right,0px);--cd-sb:env(safe-area-inset-bottom,0px);--cd-sl:env(safe-area-inset-left,0px)}' +
'.cd-root.is-fs .cd-bug{top:calc(8px + var(--cd-st));left:calc(8px + var(--cd-sl))}.cd-root.is-fs .cd-live{top:calc(8px + var(--cd-st));right:calc(8px + var(--cd-sr))}' +
'.cd-root.is-fs .cd-ctrl{padding-left:calc(.6rem + var(--cd-sl));padding-right:calc(.6rem + var(--cd-sr));padding-bottom:calc(.5rem + var(--cd-sb))}.cd-root.is-fs .cd-info{left:calc(14px + var(--cd-sl));right:calc(14px + var(--cd-sr));bottom:calc(60px + var(--cd-sb))}' +
'.cd-root.is-fs .cd-logo-bug{right:calc(16px + var(--cd-sr));bottom:calc(62px + var(--cd-sb))}.cd-root.is-fs .cd-side{padding-top:var(--cd-st);padding-right:var(--cd-sr);padding-bottom:var(--cd-sb)}' +
'.cd-root.is-fs.is-volet .cd-ctrl{right:calc(min(400px,86vw) + var(--cd-sr))}' +
'@media (orientation:portrait){.cd-root.is-fs .cd-bug .ps i{display:inline}.cd-root.is-fs .cd-bug{top:max(calc(8px + var(--cd-st)),calc(50% - 28.125vw - 46px))}.cd-root.is-fs .cd-live{top:max(calc(8px + var(--cd-st)),calc(50% - 28.125vw - 88px))}}' +
'@media (orientation:portrait){.cd-root.is-fs .cd-slot{background:#000}.cd-root.is-fs .cd-slot>video{object-fit:contain}.cd-root.is-fs .cd-slot>iframe{inset:0;left:0;top:0;width:100%;height:100%;transform:none}}' +
// --- Tribune et barre de réactions, version « pro » : League Spartan partout, normale pour les messages ---
'.cd-tab{font:700 12px/1 "League Spartan",sans-serif;letter-spacing:.09em;padding:.95rem .7rem .8rem;color:rgba(233,239,238,.55);transition:color .15s}.cd-tab:hover{color:#fff}.cd-tab.is-on{color:#fff}' +
'.cd-react{gap:.7rem 1.4rem}.cd-emos{gap:.35rem}.cd-emo{width:38px;height:38px;font-size:18px;background:rgba(255,255,255,.04)}' +
'.cd-ferveur .h{font:600 10.5px/1 "League Spartan",sans-serif;letter-spacing:.12em;color:rgba(233,239,238,.6);align-items:baseline}.cd-ferveur{flex:1 1 300px}.cd-ferveur .h span{white-space:nowrap}.cd-ferveur .h .c{overflow:hidden;text-overflow:ellipsis;margin:0 .6rem}.cd-ferveur .h b{font-weight:800;color:#fff;font-size:12px;letter-spacing:.02em}.cd-ferveur .h .c{color:var(--cd-or)}' +
'.cd-bar{height:6px;gap:2px;background:transparent}.cd-bar i{border-radius:0}.cd-bar.is-calme i{opacity:.35}' +
'.cd-camp{gap:.6rem}.cd-camp .l{font:600 10.5px/1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.12em;color:rgba(233,239,238,.6)}.cd-camp .sg{display:inline-flex;border:1px solid var(--cd-trait);border-radius:0;padding:3px;background:rgba(0,0,0,.18)}' +
'.cd-root .cd-camp button{border:0;border-radius:0;background:transparent;padding:.45rem .75rem;font:700 12px/1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.06em;color:rgba(233,239,238,.75);display:inline-flex;align-items:center;gap:.4rem}.cd-camp button i{width:8px;height:8px;border-radius:50%}.cd-root .cd-camp button.is-on{background:#fff;color:var(--cd-nuit2)}' +
'.cd-trh{position:sticky;top:-1rem;z-index:2;margin:-1rem -1rem .6rem;padding:.8rem 1rem;display:flex;align-items:center;gap:.6rem;background:var(--cd-nuit2);border-bottom:1px solid var(--cd-trait)}.cd-root.is-fs .cd-trh{background:#0b1d2b}.cd-trh b{font:800 14px/1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.08em;color:#fff}.cd-trh small{margin-left:auto;font:500 12px/1 "League Spartan",sans-serif;color:rgba(233,239,238,.5)}' +
'.cd-trh .lv{display:inline-flex;align-items:center;gap:.35rem;background:rgba(229,72,77,.14);color:#ff8a8d;border-radius:0;padding:.3rem .45rem;font:800 10px/1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.1em}.cd-trh .lv i{width:6px;height:6px;border-radius:50%;background:var(--cd-rouge);animation:cdLv 1.4s infinite}@keyframes cdLv{50%{opacity:.25}}' +
'.cd-msg{gap:.7rem;padding:.55rem .5rem;margin:0 -.5rem;border-radius:0;transition:background .15s}.cd-msg:hover{background:rgba(255,255,255,.035)}' +
'.cd-av{flex:0 0 32px;height:32px;border-radius:0;background:rgba(255,255,255,.06);color:var(--c);box-shadow:inset 0 0 0 1.5px var(--c);font:700 11.5px/1 "League Spartan",sans-serif;letter-spacing:.02em}' +
'.cd-msg .p{display:flex;align-items:center;gap:.45rem;font-size:13px;line-height:1.2;margin-bottom:.18rem}.cd-msg .p b{font:700 13.5px/1.2 "League Spartan",sans-serif;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}' +
'.cd-msg .tg{flex:0 0 auto;font:700 9.5px/1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.08em;color:var(--c);border:1px solid var(--c);border-radius:0;padding:.2rem .32rem .14rem;opacity:.9}.cd-msg .tg.is-be{background:var(--cd-or);border-color:var(--cd-or);color:var(--cd-nuit2);opacity:1}' +
'.cd-msg time{margin-left:auto;flex:0 0 auto;font:500 11px/1 "League Spartan",sans-serif;color:rgba(233,239,238,.4);font-variant-numeric:tabular-nums}' +
'.cd-msg .t{font:400 15px/1.45 "League Spartan",sans-serif;color:rgba(233,239,238,.92);letter-spacing:.005em}.cd-msg.is-staff .t{color:#fff}' +
'.cd-trvide{display:flex;flex-direction:column;align-items:center;text-align:center;padding:2.2rem 1rem 1.5rem;gap:.55rem}.cd-trvide .ic{width:54px;height:54px;border-radius:0;display:flex;align-items:center;justify-content:center;background:rgba(242,179,61,.12);color:var(--cd-or);margin-bottom:.3rem}.cd-trvide .ic svg{width:26px;height:26px}' +
'.cd-trvide b{font:800 16px/1.1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.06em;color:#fff}.cd-trvide p{margin:0;font:400 14.5px/1.45 "League Spartan",sans-serif;color:rgba(233,239,238,.6);max-width:30ch}' +
'.cd-trvide .sg{display:flex;flex-wrap:wrap;justify-content:center;gap:.4rem;margin-top:.7rem}.cd-root .cd-trvide .sg button{border:1px solid var(--cd-trait);background:rgba(255,255,255,.04);border-radius:0;padding:.5rem .8rem;font:500 13px/1 "League Spartan",sans-serif;color:#fff}.cd-root .cd-trvide .sg button:hover{border-color:var(--cd-or)}' +
'.cd-input{gap:.5rem;padding:.7rem .8rem calc(.7rem + env(safe-area-inset-bottom,0px));background:var(--cd-nuit)}' +
'.cd-input input{border-radius:0;background:rgba(255,255,255,.05);font:400 16px/1.2 "League Spartan",sans-serif;padding:.8rem .95rem;letter-spacing:.01em}.cd-input input::placeholder{color:rgba(233,239,238,.4)}' +
'.cd-root .cd-emobtn{flex:0 0 auto;width:40px;height:44px;border:0;background:transparent;font-size:21px;border-radius:0;opacity:.85}.cd-root .cd-emobtn:hover{background:rgba(255,255,255,.06);opacity:1}' +
'.cd-send{width:44px;height:44px;border-radius:0}.cd-send svg{width:18px;height:18px}' +
'.cd-pane h4{font:800 12px/1.1 "League Spartan",sans-serif;letter-spacing:.1em}' +
'.cd-bal{border:1px solid var(--cd-or);background:linear-gradient(135deg,rgba(242,179,61,.16),rgba(242,179,61,.03));padding:.85rem .9rem;margin-bottom:1rem;position:relative}.cd-bal.is-live{box-shadow:0 0 0 3px rgba(242,179,61,.25)}' +
'.cd-root .cd-bal .hd{display:flex;flex-wrap:wrap;align-items:baseline;gap:.15rem .6rem;margin-bottom:.55rem}.cd-root .cd-bal .hd .k,.cd-root .cd-bal .dj .k{flex-basis:100%;font:800 10.5px/1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.1em;color:var(--cd-or)}.cd-root .cd-bal .hd b{font:800 17px/1.1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.02em}' +
'.cd-root .cd-bal .par{display:inline-flex;align-items:center;gap:.35rem;font-size:12.5px;opacity:.8}.cd-bal .par img{height:20px;width:auto;max-width:70px;object-fit:contain;background:#fff;padding:2px}' +
'.cd-bal .qq{margin:0 0 .5rem;font-weight:800;font-size:15px;line-height:1.3}.cd-bal .qq span{display:block;font:800 11px/1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.08em;opacity:.65;margin-bottom:.3rem}' +
'.cd-balop{display:flex;justify-content:space-between;align-items:center;width:100%;text-align:left;border:1px solid var(--cd-trait);background:var(--cd-nuit);padding:.62rem .75rem;margin-top:.35rem;font-size:14.5px;font-weight:700}.cd-balop:not([disabled]):hover{border-color:var(--cd-or)}.cd-balop[disabled]{cursor:default;opacity:.6}.cd-balop.is-on{opacity:1;border-color:var(--cd-or);background:rgba(242,179,61,.18)}.cd-balop i{font-style:normal;font-size:12px;color:var(--cd-or)}' +
'.cd-bal .tm{height:5px;background:rgba(233,239,238,.15);margin-top:.65rem;overflow:hidden}.cd-bal .tm i{display:block;height:100%;background:var(--cd-or);transition:width 1s linear}.cd-root .cd-bal-t{display:block;margin-top:.45rem;font-size:12.5px;opacity:.8}.cd-bal-t b{font-variant-numeric:tabular-nums}' +
'.cd-bal .lg{display:flex;align-items:center;justify-content:space-between;gap:.6rem;margin-top:.6rem;font-size:13px}.cd-bal .gg{margin:0 0 .3rem;font-size:14.5px;line-height:1.35}.cd-bal .moi{background:var(--cd-or);color:#10283a;padding:.55rem .7rem;font-weight:700;font-size:13.5px;margin:.4rem 0}' +
'.cd-bal .dj{display:flex;flex-wrap:wrap;gap:.3rem .8rem;margin-top:.7rem;padding-top:.55rem;border-top:1px solid var(--cd-trait);font-size:12.5px}' +
'.cd-bal details{margin-top:.6rem;font-size:12.5px}.cd-bal summary{cursor:pointer;opacity:.75}.cd-balreg{margin:.5rem 0 0;padding-left:1.1rem;font-size:12.5px;line-height:1.45}.cd-balreg li{margin-bottom:.3rem}' +
'.cd-balrg{display:flex;flex-wrap:wrap;gap:.35rem}.cd-balrg span{border:1px solid var(--cd-trait);padding:.3rem .55rem;font-size:13px}.cd-balrg .is-bon{border-color:var(--cd-or);font-weight:800}.cd-balg{display:flex;justify-content:space-between;align-items:center;gap:.6rem;padding:.5rem 0;border-bottom:1px solid var(--cd-trait);font-size:13.5px}.cd-balg a{color:inherit}' +
'.cd-balsc{position:absolute;top:58px;left:50%;transform:translateX(-50%);z-index:6;max-width:calc(100% - 28px)}.cd-bq{display:flex;align-items:center;gap:.55rem;border:0;background:var(--cd-or);color:#10283a;padding:.5rem .8rem;font:800 13px/1.1 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.04em;box-shadow:0 10px 26px -10px rgba(0,0,0,.7);animation:cdBq 2.4s ease-in-out infinite;white-space:nowrap}.cd-root .cd-bq{color:#10283a}.cd-bq b{background:#10283a;color:#fff;padding:.25rem .45rem;font-variant-numeric:tabular-nums}.cd-bq .ic{font-size:16px}' +
'@keyframes cdBq{50%{transform:scale(1.04)}}.cd-goal small.cd-goal-bal{position:absolute;bottom:30%;background:none;transform:none;display:block;padding:0 1rem;white-space:normal;left:0;right:0;text-align:center;font:800 clamp(12px,1.8vw,17px)/1.2 "League Spartan",sans-serif;text-transform:uppercase;letter-spacing:.05em;color:#fff;text-shadow:0 2px 8px rgba(0,0,0,.7)}' +
'.cd-root.th-blanc .cd-bal{background:linear-gradient(135deg,#fff6e0,#fffdf7);border-color:#a8700a}.cd-root.th-blanc .cd-side .cd-bal .k{color:#a8700a}.cd-root.th-blanc .cd-balop{background:#fff;border-color:rgba(16,40,58,.18)}.cd-root.th-blanc .cd-balop.is-on{background:#fde9b8;border-color:#a8700a}.cd-root.th-blanc .cd-side .cd-balop i{color:#a8700a}.cd-root.th-blanc .cd-bal .tm{background:rgba(16,40,58,.1)}.cd-root.th-blanc .cd-bal .tm i{background:#a8700a}.cd-root.th-blanc .cd-side .cd-bal .moi{background:#10283a;color:#fff}.cd-root.th-blanc .cd-balrg .is-bon{border-color:#a8700a}' +
'.cd-root.th-blanc .cd-side .cd-rg :is(.cd-rgcard,.cd-rghead,.cd-rgnav){color:#e9efee}.cd-root.th-blanc .cd-side .cd-rg .cd-rgcard h5{color:rgba(233,239,238,.6)}.cd-root.th-blanc .cd-side .cd-rg .cd-hint{color:rgba(233,239,238,.62)}.cd-root.th-blanc .cd-side .cd-rg .cd-b:not(.is-dan){color:#10283a}.cd-root.th-blanc .cd-side .cd-rg .cd-rghead .cd-onair{color:#fff}' +
'@media (max-width:760px){.cd-balsc{top:46px}.cd-bq{font-size:11px;padding:.4rem .6rem;gap:.4rem}.cd-bq .ic{font-size:13px}}' +
'@media (max-width:760px){.cd-tab{font-size:11px;letter-spacing:.07em;padding:.8rem .55rem .65rem}.cd-root .cd-react{gap:.5rem .8rem;padding:.55rem .8rem .6rem}.cd-emo{width:34px;height:34px;font-size:16px}.cd-camp{width:100%;justify-content:space-between}.cd-root .cd-camp button{padding:.38rem .65rem;font-size:11px}.cd-trh{padding:.65rem 1rem}}';

  // ---------------------------------------------------------------- icônes
  var ICO = {
    play: '<path d="M8 5v14l11-7z" fill="currentColor"/>', pause: '<path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/>',
    son: '<path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>',
    muet: '<path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    pip: '<rect x="2.5" y="4.5" width="19" height="15" rx="2" stroke="currentColor" stroke-width="2" fill="none"/><rect x="12" y="11" width="8" height="6" rx="1" fill="currentColor"/>',
    coin: '<path d="M4 4h16v16H4z" stroke="currentColor" stroke-width="2" fill="none"/><path d="M13 13h6v6h-6z" fill="currentColor"/><path d="M6 6l5 5M6 10V6h4" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>',
    fs: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round"/>',
    fsx: '<path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round"/>',
    hd: '<rect x="2.5" y="5.5" width="19" height="13" rx="2" stroke="currentColor" stroke-width="2" fill="none"/><path d="M7 9v6M7 12h3M10 9v6M13.5 9v6h1.5a3 3 0 0 0 0-6z" stroke="currentColor" stroke-width="1.8" fill="none"/>',
    agrandir: '<path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round"/>',
    x: '<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
    chat: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4h0A1.5 1.5 0 0 1 4 14.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M8.5 8.5h7M8.5 11.5h4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    send: '<path d="M3 11.5L21 3l-8.5 18-2-7.5z" fill="currentColor"/>',
    cast: '<path d="M2 16a6 6 0 0 1 6 6M2 12a10 10 0 0 1 10 10M2 20h.01" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M2 8V6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-6" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>',
    airplay: '<path d="M5 17H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-1" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M12 15l5 6H7z" fill="currentColor"/>',
    volet: '<path d="M3 5h18v14H3z" stroke="currentColor" stroke-width="2" fill="none"/><path d="M14 5v14" stroke="currentColor" stroke-width="2"/><path d="M16.5 9h2.5M16.5 12h2.5M16.5 15h2.5" stroke="currentColor" stroke-width="1.6"/>'
  };
  function ic(n) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICO[n] + '</svg>'; }

  // ---------------------------------------------------------------- construction de l'écran
  function construire() {
    if (!document.getElementById('cd-css')) { var st = document.createElement('style'); st.id = 'cd-css'; st.textContent = CSS; document.head.appendChild(st); }
    root = document.createElement('div');
    root.className = 'cd-root'; var thm = 'blanc'; try { thm = new URLSearchParams(location.search).get('theme') || 'blanc'; } catch (e) {} if (thm === 'clair' || thm === 'blanc') root.classList.add('th-' + thm); // blanc par défaut (choix du 2026-12-16) ; ?theme=bleu ou clair pour les anciens essais
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Le Direct BE+');
    root.innerHTML =
      '<header class="cd-top">' +
        '<button type="button" class="cd-back" data-a="fermer">← <span class="cd-hide-m">Vidéos</span></button>' +
        '<div class="cd-brand"><img src="assets/logo-be.svg" alt="BE+"><b class="cd-k">Le Direct</b><span class="cd-comp"></span></div>' +
        '<span class="cd-sp"></span>' +
        '<button type="button" class="cd-regie-btn" data-a="regie" hidden title="Régie du direct (réservée à l’équipe)"><span class="rec" aria-hidden="true"></span><span class="t">Régie</span><span class="r cd-hide-m">Équipe</span></button><span class="cd-sep cd-regie-sep" hidden aria-hidden="true"></span>' +
        '<button type="button" class="cd-ib" data-a="partager" aria-label="Partager">↗ <span class="cd-hide-m">Partager</span></button>' +
        '<button type="button" class="cd-ib" data-a="mini" title="Continuer à regarder dans un coin de l’écran">' + '<span class="cd-hide-m">Coin d’écran</span><span aria-hidden="true" style="width:18px;height:18px;display:inline-flex">' + ic('coin') + '</span></button>' +
      '</header>' +
      '<div class="cd-main">' +
        '<div class="cd-left">' +
          '<div class="cd-stage" tabindex="-1">' +
            '<div class="cd-slot"></div>' +
            '<div class="cd-poster" hidden></div>' +
            '<div class="cd-bug"></div><div class="cd-live"></div>' +
            '<img class="cd-logo-bug" src="assets/logo-be.svg" alt="">' +
            '<div class="cd-pub" aria-live="polite"></div>' +
            '<div class="cd-fx"></div>' +
            '<div class="cd-info"><span class="k"></span><span class="x"></span></div>' +
            '<div class="cd-balsc"></div>' +
            '<button type="button" class="cd-unmute" data-a="son" hidden aria-label="Activer le son" title="Activer le son">' + ic('muet') + '</button>' +
            '<div class="cd-cast" hidden></div>' +
            '<div class="cd-ctrl"></div>' +
            '<div class="cd-minibar"><button type="button" data-a="son2" aria-label="Son"></button><button type="button" data-a="page" aria-label="Agrandir">' + ic('agrandir') + '</button><button type="button" data-a="fermer" aria-label="Fermer le direct">' + ic('x') + '</button></div>' +
          '</div>' +
          '<div class="cd-board"></div>' +
          '<div class="cd-react"></div>' +
        '</div>' +
        '<aside class="cd-side" aria-label="Tribune, fil du match, statistiques, compositions et infos">' +
          '<div class="cd-tabs" role="tablist"></div>' +
          '<div class="cd-pane"></div>' +
          '<div class="cd-input"></div>' +
        '</aside>' +
      '</div>' +
      '<div class="cd-toast" role="status" aria-live="polite"></div>';
    document.body.appendChild(root);
    root.addEventListener('click', clic);
    root.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target && e.target.matches('.cd-input input')) { e.preventDefault(); envoyer(); } if (e.key === 'Escape' && S.mode === 'page' && !S.fs) fermer(); });
    var st0 = $('.cd-stage'), uiT = null;
    st0.addEventListener('pointermove', function () { st0.classList.add('is-ui'); clearTimeout(uiT); uiT = setTimeout(function () { st0.classList.remove('is-ui'); }, 2600); });
    st0.addEventListener('dblclick', function (e) { if (S.mode === 'page' && !e.target.closest('button')) basculerFs(); });
    glisserMini();
    document.addEventListener('fullscreenchange', finFs); document.addEventListener('webkitfullscreenchange', finFs);
  }

  // ---------------------------------------------------------------- rendus
  function rendreTout() { if (!root) return; rendreEntete(); rendreBug(); rendreTableau(); rendreReactions(); rendreOnglets(); rendrePanneau(); rendreSaisie(); majSession(); }
  function rendreEntete() {
    var d = S.d || {};
    $('.cd-comp').textContent = [d.competition, d.lieu].filter(Boolean).join(' · ');
    $('.cd-regie-btn').hidden = !admin(); $('.cd-regie-sep').hidden = !admin();
    $('.cd-regie-btn').classList.toggle('is-on', !!S.regie); $('.cd-regie-btn').classList.toggle('is-air', !!(S.d && S.d.statut === 'en_direct'));
  }
  function crest(d, c) {
    var logo = d[c + '_logo'], col = d[c + '_couleur'] || (c === 'dom' ? '#10283a' : '#f2b33d');
    return '<span class="cd-crest" style="background:' + esc(col) + '">' + (urlOk(logo) ? '<img src="' + esc(logo) + '" alt="">' : esc(initiales(d[c + '_court'] || d[c + '_nom']))) + '</span>';
  }
  function rendreBug() {
    var d = S.d; if (!d) return;
    var live = d.statut === 'en_direct', pause = d.statut === 'pause';
    $('.cd-bug').innerHTML = '<span class="t"><i style="background:' + esc(d.dom_couleur || '#10283a') + '"></i>' + esc(court(d, 'dom')) + '</span><span class="sc">' + d.score_dom + '-' + d.score_ext + '</span><span class="t">' + esc(court(d, 'ext')) + '<i style="background:' + esc(d.ext_couleur || '#f2b33d') + ';margin:-.45rem -.6rem -.45rem .5rem"></i></span>' +
      (d.statut !== 'a_venir' ? '<span class="ch cd-chrono">' + esc(chrono(d)) + '</span>' : '') +
      (camp(pubs().presente) ? '<span class="ps"><i>Présenté par</i> ' + (urlOk(camp(pubs().presente).logo) ? '<img src="' + esc(camp(pubs().presente).logo) + '" alt="' + esc(camp(pubs().presente).nom) + '">' : esc(camp(pubs().presente).nom)) + '</span>' : '');
    rendrePub(); rendreBallonScene();
    var q = S.ctrl && S.ctrl.actuel ? S.ctrl.actuel() : '';
    $('.cd-live').innerHTML = (live ? '<span class="cd-pill is-rouge">En direct</span>' : pause ? '<span class="cd-pill is-or">' + esc(d.periode || 'Pause') + '</span>' : d.statut === 'termine' ? '<span class="cd-pill">Terminé</span>' : '<span class="cd-pill">À venir</span>') +
      (q ? '<span class="cd-pill">' + esc(q) + '</span>' : '') + (S.ctrl && S.ctrl.temps_reel ? '<span class="cd-pill is-or">Temps réel</span>' : '') + (S.apercu ? '<span class="cd-pill is-or">Aperçu</span>' : '');
  }
  function buteurs(c) {
    return S.evts.filter(function (e) { return e.type === 'but' && e.equipe === c; }).map(function (e) { return esc(e.joueur || 'But') + ' ' + esc(e.minute || ''); }).join(', ');
  }
  function rendreTableau() {
    var d = S.d; if (!d) return;
    $('.cd-board').innerHTML =
      '<div class="cd-team dom">' + crest(d, 'dom') + '<div style="min-width:0"><b class="l">' + esc(d.dom_nom) + '</b><b class="c">' + esc(court(d, 'dom')) + '</b><small>' + (buteurs('dom') ? '⚽ ' + buteurs('dom') : '&nbsp;') + '</small></div></div>' +
      '<div class="cd-score"><b>' + (d.statut === 'a_venir' ? 'VS' : d.score_dom + ' – ' + d.score_ext) + '</b><span class="cd-chrono2">' + esc(d.statut === 'en_direct' ? (d.periode ? d.periode + ' · ' : '') + chrono(d) : d.statut === 'pause' ? (d.periode || 'Pause') : d.statut === 'termine' ? 'Terminé' : chrono(d) || 'À venir') + '</span></div>' +
      '<div class="cd-team ext">' + crest(d, 'ext') + '<div style="min-width:0"><b class="l">' + esc(d.ext_nom) + '</b><b class="c">' + esc(court(d, 'ext')) + '</b><small>' + (buteurs('ext') ? '⚽ ' + buteurs('ext') : '&nbsp;') + '</small></div></div>' +
      (function () { var j = joueurDuMatch(); if (!j) return '';
        return '<div class="cd-hdm"><span class="k">Joueur du match</span><b>' + esc(j.nom) + '</b>' + (j.votes ? '<span class="st" aria-label="' + virgule(j.moyenne) + ' sur 5">' + etoiles(j.moyenne) + '</span><small>' + virgule(j.moyenne) + ' / 5 · ' + j.votes + ' note' + (j.votes > 1 ? 's' : '') + (j.enCours ? ' · vote en cours' : '') + '</small>' : '<small>' + (j.pc ? 'élu par ' + j.pc + ' % du public' : 'élu par le public') + '</small>') + '</div>'; })();
  }
  // Couleurs d'équipe lisibles sur le fond bleu nuit, et toujours différentes entre les deux camps
  function couleurCamp(c) {
    var d = S.d || {}, sombre = function (x) { return !x || /^#(0|1)[0-9a-f]([0-3][0-9a-f]){2}$/i.test(x); };
    var dom = sombre(d.dom_couleur) ? '#f2b33d' : d.dom_couleur, ext = sombre(d.ext_couleur) ? '#e9efee' : d.ext_couleur;
    if (String(ext).toLowerCase() === String(dom).toLowerCase()) ext = String(dom).toLowerCase() === '#e9efee' ? '#f2b33d' : '#e9efee';
    return c === 'dom' ? dom : ext;
  }
  function ferveur() {
    var t = Date.now() - 45000, a = 0, b = 0;
    S.reac = S.reac.filter(function (r) { return r.t > t; });
    S.reac.forEach(function (r) { if (r.c === 'dom') a++; else if (r.c === 'ext') b++; });
    var tot = a + b; return { dom: tot ? Math.round(a * 100 / tot) : 50, ext: tot ? 100 - Math.round(a * 100 / tot) : 50, n: S.reac.length };
  }
  function rendreReactions() {
    var d = S.d; if (!d) return; var f = ferveur();
    $('.cd-react').innerHTML =
      '<div class="cd-emos" aria-label="Réagir en direct">' + REACTIONS.slice(0, 8).map(function (e) { return '<button type="button" class="cd-emo" data-a="reac" data-e="' + e + '" aria-label="Réagir ' + e + '">' + e + '</button>'; }).join('') + '</div>' +
      '<div class="cd-ferveur"><div class="h"><span>' + esc(court(d, 'dom')) + ' <b>' + f.dom + '%</b></span><span class="c">La ferveur' + (f.n ? ' · ' + f.n + ' réaction' + (f.n > 1 ? 's' : '') : '') + '</span><span><b>' + f.ext + '%</b> ' + esc(court(d, 'ext')) + '</span></div>' +
        '<div class="cd-bar' + (f.n ? '' : ' is-calme') + '"><i style="width:' + f.dom + '%;background:' + esc(couleurCamp('dom')) + '"></i><i style="width:' + f.ext + '%;background:' + esc(couleurCamp('ext')) + '"></i></div></div>' +
      '<div class="cd-camp"><span class="l">Je soutiens</span><div class="sg" role="group" aria-label="Je soutiens">' + ['dom', 'ext'].map(function (c) { return '<button type="button" data-a="camp" data-c="' + c + '" aria-pressed="' + (S.camp === c) + '" class="' + (S.camp === c ? 'is-on' : '') + '"><i style="background:' + esc(couleurCamp(c)) + '"></i>' + esc(court(d, c)) + '</button>'; }).join('') + '</div></div>';
  }
  function majFerveur() {
    var d = S.d, f = ferveur(), h = $('.cd-ferveur'); if (!h || !d) return;
    h.querySelector('.h').innerHTML = '<span>' + esc(court(d, 'dom')) + ' ' + f.dom + '%</span><span>La ferveur · ' + f.n + ' réactions</span><span>' + f.ext + '% ' + esc(court(d, 'ext')) + '</span>';
    var i = h.querySelectorAll('.cd-bar i'); i[0].style.width = f.dom + '%'; i[1].style.width = f.ext + '%';
  }
  var ONGLETS = [['tribune', 'Tribune'], ['fil', 'Le fil'], ['stats', 'Stats'], ['compo', 'Compos'], ['infos', 'Infos BE+']];
  function rendreOnglets() {
    if (!admin() && (S.regie || S.onglet === 'regie')) { S.regie = false; if (S.onglet === 'regie') S.onglet = 'tribune'; }
    var l = (admin() && S.regie ? [['regie', 'Régie']] : []).concat(ONGLETS);
    root.classList.toggle('is-regie', S.onglet === 'regie'); root.classList.toggle('is-staff', admin());
    $('.cd-tabs').innerHTML = l.map(function (o) { return '<button type="button" role="tab" class="cd-tab' + (S.onglet === o[0] ? ' is-on' : '') + '" aria-selected="' + (S.onglet === o[0]) + '" data-a="onglet" data-o="' + o[0] + '">' + (o[0] === 'regie' ? '<i class="cd-tabrec" aria-hidden="true"></i>' : '') + o[1] + (o[0] === 'tribune' && S.nonLus ? '<span class="n">' + S.nonLus + '</span>' : '') + '</button>'; }).join('');
  }
  function rendrePanneau() {
    var p = $('.cd-pane'); if (!p || !S.d) return;
    if (S.onglet === 'regie') { var act = document.activeElement; if (act && p.contains(act) && /INPUT|TEXTAREA|SELECT/.test(act.tagName)) return; p.innerHTML = vueRegie(); return; }
    if (S.onglet === 'tribune') return rendreTribune();
    p.innerHTML = S.onglet === 'fil' ? vueFil() : S.onglet === 'stats' ? vueStats() : S.onglet === 'compo' ? vueCompo() : vueInfos();
  }
  function couleurPseudo(n) { var h = 0; String(n || '').split('').forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) >>> 0; }); return ['#2f6b4f', '#3a5a8c', '#7a4f8f', '#b5532f', '#2a7f8f', '#8a6d1f'][h % 6]; }
  // Joueur du match élu par le public (sondage type « hdm ») puis noté sur 5 étoiles (sondage type « note »).
  // Tout passe par le sondage existant (table directs_votes, aucune installation en plus) ; à la clôture de la note,
  // la régie enregistre { moyenne, votes } dans le sondage du match, qui reste affiché après le coup de sifflet final.
  function noteEnDirect(sd) {
    var n = 0, t = 0; for (var i = 0; i < 5; i++) { var k = S.votes[i] || 0; n += k; t += k * (i + 1); }
    return { moyenne: n ? Math.round(t * 10 / n) / 10 : 0, votes: n };
  }
  function elu(sd) {
    if (!sd || sd.type !== 'hdm' || !Array.isArray(sd.options)) return null;
    var best = -1, nb = 0, tot = 0; sd.options.forEach(function (o, i) { var k = S.votes[i] || 0; tot += k; if (k > nb) { nb = k; best = i; } });
    return best < 0 ? null : { nom: sd.options[best], votes: nb, pc: tot ? Math.round(nb * 100 / tot) : 0 };
  }
  function joueurDuMatch() {
    var sd = S.d && S.d.sondage; if (!sd) return null;
    if (sd.type === 'note' && sd.joueur) { var r = sd.resultat || noteEnDirect(sd); return { nom: sd.joueur, moyenne: r.moyenne, votes: r.votes, enCours: !!sd.ouvert }; }
    if (sd.type === 'hdm' && !sd.ouvert) { var e = elu(sd); return e ? { nom: e.nom, moyenne: 0, votes: 0, pc: e.pc, enCours: false } : null; }
    return null;
  }
  function etoiles(m) { var h = ''; for (var i = 1; i <= 5; i++) h += '<i class="' + (m >= i - .25 ? 'on' : m >= i - .75 ? 'mi' : '') + '">★</i>'; return h; }
  function virgule(x) { return String(x).replace('.', ','); }
  function vueSondage() {
    var sd = S.d.sondage; if (!sd || !sd.question || !Array.isArray(sd.options)) return '';
    if (sd.type === 'note') {
      var r = sd.resultat || noteEnDirect(sd), mine = S.monVote;
      return '<div class="cd-poll cd-note"><h4>⭐ Joueur du match · ' + (sd.ouvert ? 'notez sa prestation' : 'note du public') + '</h4><p><b>' + esc(sd.joueur) + '</b>' + (sd.hdm && sd.hdm.pc ? ' <small>élu par ' + sd.hdm.pc + ' % des votants</small>' : '') + '</p>' +
        '<div class="cd-stars" role="group" aria-label="Note sur 5">' + [1, 2, 3, 4, 5].map(function (k) { return '<button type="button" data-a="voter" data-i="' + (k - 1) + '" aria-label="' + k + ' sur 5" class="' + (mine != null && k <= mine + 1 ? 'is-on' : '') + '"' + (sd.ouvert ? '' : ' disabled') + '>★</button>'; }).join('') + '</div>' +
        '<small style="display:block;margin-top:.45rem;opacity:.75;font-size:12.5px">' + (r.votes ? 'Moyenne ' + virgule(r.moyenne) + ' / 5 · ' + r.votes + ' note' + (r.votes > 1 ? 's' : '') : 'Soyez le premier à noter') + (mine != null ? ' · votre note : ' + (mine + 1) + ' / 5' : '') + '</small></div>';
    }
    var tot = 0; sd.options.forEach(function (o, i) { tot += S.votes[i] || 0; });
    return '<div class="cd-poll"><h4>📊 Votre avis ' + (sd.ouvert ? '· sondage en direct' : '· sondage clos') + '</h4><p>' + esc(sd.question) + '</p>' +
      sd.options.map(function (o, i) { var n = S.votes[i] || 0, pc = tot ? Math.round(n * 100 / tot) : 0; return '<button type="button" class="cd-opt' + (S.monVote === i ? ' is-on' : '') + '" data-a="voter" data-i="' + i + '"' + (sd.ouvert ? '' : ' disabled') + '><i style="width:' + pc + '%"></i><span><span>' + esc(o) + '</span><b>' + pc + '%</b></span></button>'; }).join('') +
      '<small style="display:block;margin-top:.45rem;color:rgba(233,239,238,.55);font-size:12px">' + tot + ' vote' + (tot > 1 ? 's' : '') + (S.monVote != null ? ' · merci pour votre vote' : '') + '</small></div>';
  }
  function rendreTribune() {
    if (S.onglet !== 'tribune') return; var p = $('.cd-pane'); if (!p) return;
    var bas = p.scrollHeight - p.scrollTop - p.clientHeight < 80;
    var msgs = S.msgs.map(function (m) {
      var col = m.camp ? couleurCamp(m.camp) : couleurPseudo(m.pseudo);
      return '<div class="cd-msg' + (m.masque ? ' is-masque' : '') + (m.staff ? ' is-staff' : '') + '"><span class="cd-av" style="--c:' + esc(col || '#3a5a8c') + '">' + esc(initiales(m.pseudo)) + '</span><div class="w"><div class="p"><b>' + esc(m.pseudo || 'Supporter') + '</b>' + (m.staff ? '<span class="tg is-be">BE+</span>' : m.camp ? '<span class="tg" style="--c:' + esc(col) + '">' + esc(court(S.d, m.camp)) + '</span>' : '') + '<time>' + heure(m.cree_le) + '</time>' +
        (admin() && !S.apercu ? ' <button type="button" class="m" data-a="masquer" data-id="' + m.id + '">' + (m.masque ? 'Rétablir' : 'Masquer') + '</button>' : '') + '</div><div class="t">' + esc(m.texte) + '</div></div></div>';
    }).join('');
    var tete = '<div class="cd-trh"><span class="lv"><i></i>En direct</span><b>La Tribune</b><small>' + (S.msgs.length ? S.msgs.length + ' message' + (S.msgs.length > 1 ? 's' : '') : 'Ouverte') + '</small></div>';
    var vide = '<div class="cd-trvide"><span class="ic">' + ic('chat') + '</span><b>La tribune est ouverte</b><p>Soyez le premier à donner votre avis sur le match.</p><div class="sg">' +
      ['Allez ' + court(S.d, 'dom') + ' !', 'Allez ' + court(S.d, 'ext') + ' !', 'Quel match 🔥'].map(function (t) { return '<button type="button" data-a="sugg" data-t="' + esc(t) + '">' + esc(t) + '</button>'; }).join('') + '</div></div>';
    p.innerHTML = vueOffre() + vueBallon() + vueSondage() + tete + (msgs || vide);
    var bq0 = balQ();
    if ((S.balHaut || !rendreTribune._fait) && balOuvert(bq0) && S.ballonRep[bq0.id] == null) { p.scrollTop = 0; S.balHaut = false; }
    else if (bas || !rendreTribune._fait) p.scrollTop = p.scrollHeight;
    rendreTribune._fait = true;
  }
  function rendreSaisie() {
    var z = $('.cd-input'); if (!z) return;
    if (S.onglet !== 'tribune') { z.hidden = true; return; } z.hidden = false;
    if (!connecte() && !S.apercu) { z.innerHTML = '<div class="cd-login"><span>Connectez-vous pour écrire dans la tribune.</span><button type="button" class="cd-b is-or sm" data-a="connexion">Se connecter</button></div>'; return; }
    if (z.querySelector('input')) return;
    z.innerHTML = '<button type="button" class="cd-emobtn" data-a="emojis" aria-label="Émojis">😀</button><input type="text" maxlength="280" placeholder="Votre avis sur le match…" aria-label="Écrire dans la tribune" enterkeyhint="send"><button type="button" class="cd-send" data-a="envoyer" aria-label="Envoyer">' + ic('send') + '</button>';
  }
  function vueFil() {
    if (!S.evts.length) return '<div class="cd-vide">Le fil du match démarre au coup d’envoi : buts, cartons, changements et temps forts s’afficheront ici en direct.</div>';
    return '<h4>Le fil du match</h4>' + S.evts.slice().reverse().map(function (e) {
      var t = EVT[e.type] || EVT.autre, eq = e.equipe ? S.d[e.equipe + '_nom'] : '';
      var titre = e.type === 'changement' ? '<span class="cd-in">↑ ' + esc(e.joueur2 || '') + '</span> &nbsp;<span class="cd-out">↓ ' + esc(e.joueur || '') + '</span>'
        : e.type === 'but' ? 'BUT ! ' + esc(e.joueur || '') + (e.joueur2 ? ' <small style="font-weight:600;color:rgba(233,239,238,.6)">(passe : ' + esc(e.joueur2) + ')</small>' : '')
        : e.type === 'info' ? 'L’équipe Casa Besports' : esc(t[1]) + (e.joueur ? ' · ' + esc(e.joueur) : '');
      return '<div class="cd-evt' + (e.type === 'but' ? ' is-but' : '') + (e.type === 'info' ? ' is-info' : '') + '"><span class="mn">' + esc(e.minute || '') + '</span><span class="ic">' + t[0] + '</span><div><b>' + titre + '</b>' + (e.texte ? '<p>' + esc(e.texte) + '</p>' : '') + (eq ? '<span class="eq">' + esc(eq) + '</span>' : '') +
        (admin() && S.regie && !S.apercu ? '<button type="button" class="cd-b is-dan sm" style="margin-top:.4rem" data-a="supEvt" data-id="' + e.id + '">Retirer</button>' : '') + '</div></div>';
    }).join('');
  }
  function vueStats() {
    var d = S.d, st = d.stats || {}, keys = Object.keys(st);
    if (!keys.length) return '<div class="cd-vide">Les statistiques du match seront mises à jour en direct par l’équipe Casa Besports.</div>';
    var cd = d.dom_couleur === '#10283a' ? '#f2b33d' : d.dom_couleur, ce = d.ext_couleur || '#e9efee';
    return '<div class="cd-stat"><div class="h"><b>' + esc(court(d, 'dom')) + '</b><span>Statistiques en direct</span><b>' + esc(court(d, 'ext')) + '</b></div></div>' + keys.map(function (k) {
      var v = st[k] || [0, 0], a = Number(v[0]) || 0, b = Number(v[1]) || 0, m = Math.max(a, b, 1), pc = /%/.test(k);
      if (pc) return '<div class="cd-stat"><div class="h"><b>' + a + '%</b><span>' + esc(k.replace(/\s*\(%\)/, '')) + '</span><b>' + b + '%</b></div><div class="cd-bar" style="height:9px"><i style="width:' + a + '%;background:' + esc(cd) + '"></i><i style="width:' + (100 - a) + '%;background:' + esc(ce) + '"></i></div></div>';
      return '<div class="cd-stat"><div class="h"><b>' + a + '</b><span>' + esc(k) + '</span><b>' + b + '</b></div><div class="cd-dual"><div><i style="width:' + (a * 100 / m) + '%;background:' + esc(cd) + '"></i></div><div><i style="width:' + (b * 100 / m) + '%;background:' + esc(ce) + '"></i></div></div></div>';
    }).join('') + '<p class="cd-hint">Statistiques saisies en direct par l’équipe Casa Besports.</p>';
  }
  function mouvements(c) {
    var mv = {};
    S.evts.forEach(function (e) {
      if (e.equipe !== c) return; var k = function (n) { return String(n || '').trim().toLowerCase(); };
      if (e.type === 'changement') { if (e.joueur) (mv[k(e.joueur)] = mv[k(e.joueur)] || []).push('<span class="cd-out">↓ ' + esc(e.minute) + '</span>'); if (e.joueur2) (mv[k(e.joueur2)] = mv[k(e.joueur2)] || []).push('<span class="cd-in">↑ ' + esc(e.minute) + '</span>'); }
      if (e.type === 'but' && e.joueur) (mv[k(e.joueur)] = mv[k(e.joueur)] || []).push('⚽ ' + esc(e.minute));
      if ((e.type === 'carton_jaune' || e.type === 'carton_rouge') && e.joueur) (mv[k(e.joueur)] = mv[k(e.joueur)] || []).push((e.type === 'carton_jaune' ? '🟨 ' : '🟥 ') + esc(e.minute));
    });
    return function (n) { return (mv[String(n || '').trim().toLowerCase()] || []).join(' '); };
  }
  function terrain(cp, col) {
    // Plan simple vu de dessus : gardien en bas, lignes du schéma (ex. 4-3-3) vers le haut
    var tit = cp.titulaires || [], rangs = String(cp.schema || '').split('-').map(Number).filter(function (n) { return n > 0; });
    if (!tit.length || !rangs.length || rangs.reduce(function (a, b) { return a + b; }, 0) !== tit.length - 1) return '';
    var W = 300, H = 380, pts = [[W / 2, H - 34, tit[0]]], k = 1;
    rangs.forEach(function (n, r) { var y = H - 34 - (r + 1) * ((H - 80) / rangs.length); for (var i = 0; i < n; i++) pts.push([W * (i + 1) / (n + 1), y, tit[k++]]); });
    var s = '<svg class="cd-pitch" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Composition ' + esc(cp.schema) + '"><rect width="' + W + '" height="' + H + '" fill="#1e5a36"/>';
    for (var b = 0; b < 8; b++) s += '<rect y="' + (b * H / 8) + '" width="' + W + '" height="' + (H / 16) + '" fill="#22633c"/>';
    s += '<g fill="none" stroke="rgba(255,255,255,.55)" stroke-width="2"><rect x="8" y="8" width="' + (W - 16) + '" height="' + (H - 16) + '"/><line x1="8" y1="' + H / 2 + '" x2="' + (W - 8) + '" y2="' + H / 2 + '"/><circle cx="' + W / 2 + '" cy="' + H / 2 + '" r="34"/><rect x="' + (W / 2 - 70) + '" y="' + (H - 70) + '" width="140" height="62"/><rect x="' + (W / 2 - 70) + '" y="8" width="140" height="62"/></g>';
    pts.forEach(function (p) {
      var j = p[2] || {}, nom = String(j.nom || '').split(' ').slice(-1)[0];
      s += '<g transform="translate(' + p[0] + ',' + p[1] + ')"><circle r="14" fill="' + esc(col) + '" stroke="#fff" stroke-width="2"/><text y="4.5" text-anchor="middle" font-family="League Spartan,Arial Black,sans-serif" font-weight="800" font-size="12" fill="#fff">' + esc(j.n || '') + '</text>' +
        '<text y="29" text-anchor="middle" font-family="Mulish,sans-serif" font-weight="700" font-size="10.5" fill="#fff">' + esc(nom.slice(0, 12)) + (j.cap ? ' (C)' : '') + '</text></g>';
    });
    return s + '</svg>';
  }
  function vueCompo() {
    var d = S.d, c = S.compoCote, cp = (d.compo || {})[c] || {}, mv = mouvements(c);
    var col = d[c + '_couleur'] || (c === 'dom' ? '#10283a' : '#f2b33d'); if (col === '#10283a') col = '#17364d';
    var sw = '<div class="cd-sw"><button type="button" data-a="cote" data-c="dom" class="' + (c === 'dom' ? 'is-on' : '') + '">' + esc(d.dom_nom) + '</button><button type="button" data-a="cote" data-c="ext" class="' + (c === 'ext' ? 'is-on' : '') + '">' + esc(d.ext_nom) + '</button></div>';
    if (!(cp.titulaires || []).length) return sw + '<div class="cd-vide">La composition sera publiée par l’équipe Casa Besports avant le coup d’envoi.</div>';
    var li = function (j) { return '<div class="cd-li"><span class="no">' + esc(j.n || '') + '</span><span>' + esc(j.nom || '') + '</span>' + (j.cap ? '<span class="cap">C</span>' : '') + '<span class="mv">' + mv(j.nom) + '</span></div>'; };
    return sw + (cp.schema ? '<h4>Titulaires · ' + esc(cp.schema) + '</h4>' : '<h4>Titulaires</h4>') + terrain(cp, col) + cp.titulaires.map(li).join('') +
      ((cp.remplacants || []).length ? '<h4 style="margin-top:1.1rem">Remplaçants</h4>' + cp.remplacants.map(li).join('') : '') +
      (cp.coach ? '<p class="cd-hint" style="margin-top:.9rem">Entraîneur : <b style="color:#fff">' + esc(cp.coach) + '</b></p>' : '');
  }
  // « Regarder ensemble » : les partenaires (bars, restaurants…) qui diffusent les matchs du Direct BE+.
  // Champ « diffusion » de la fiche partenaire (Espace admin › Partenaires) : vide = pas affiché. Rien n'est ajouté sans leur accord.
  function lieuxEnsemble() {
    return (window.CASA_PARTENAIRES || []).filter(function (x) { return x && x.real !== false && x.name && String(x.diffusion || '').trim(); });
  }
  function vueEnsemble() {
    var l = lieuxEnsemble(); if (!l.length) return '';
    return '<h4 style="margin-top:1.2rem">Regarder ensemble</h4>' + l.map(function (x) {
      var adr = String(x.adresse || '').split('\n')[0].trim();
      var carte = adr ? 'https://www.openstreetmap.org/search?query=' + encodeURIComponent(adr) : '';
      return '<div class="cd-card cd-ens">' + (x.logo ? '<img src="' + esc(x.logo) + '" alt="" style="background:' + esc(x.logoFond || '#fff') + '">' : '') + '<div><b>' + esc(x.name) + '</b><p>' + esc(x.diffusion) + '</p>' + (adr ? '<small>' + esc(adr) + '</small>' : '') +
        '<div class="cd-row" style="margin-top:.45rem">' + (carte ? '<a class="cd-b sm" href="' + esc(carte) + '" target="_blank" rel="noopener">Itinéraire</a>' : '') + (x.id ? '<button type="button" class="cd-b sm" data-a="fichepart" data-id="' + esc(x.id) + '">Voir la fiche</button>' : '') + '</div></div></div>';
    }).join('');
  }
  function vueInfos() {
    var d = S.d, infos = S.evts.filter(function (e) { return e.type === 'info'; }).slice().reverse();
    infos.sort(function (a, b) { return (b.epingle ? 1 : 0) - (a.epingle ? 1 : 0); });
    var src = S.adapt ? S.adapt.nom : '';
    return '<h4>Le mot de l’équipe Casa Besports</h4>' + (infos.length ? infos.map(function (e) { return '<div class="cd-card' + (e.epingle ? ' is-pin' : '') + '"><div class="by"><img src="assets/logo-be.svg" alt="">' + (e.epingle ? '📌 Épinglé' : 'Casa Besports') + ' · ' + esc(e.minute || heure(e.cree_le)) + '</div><p>' + esc(e.texte) + '</p></div>'; }).join('') : '<div class="cd-vide">Les infos de la rédaction pendant la rencontre apparaîtront ici.</div>') +
      '<h4 style="margin-top:1.2rem">Le match</h4><dl class="cd-kv">' +
        (d.competition ? '<dt>Compétition</dt><dd>' + esc(d.competition) + '</dd>' : '') + '<dt>Discipline</dt><dd>' + esc(sportDe(d).label) + '</dd>' +
        (d.lieu ? '<dt>Lieu</dt><dd>' + esc(d.lieu) + '</dd>' : '') + (d.debut_prevu ? '<dt>Coup d’envoi</dt><dd>' + esc(quand(d.debut_prevu)) + '</dd>' : '') +
        (src ? '<dt>Diffusion</dt><dd>' + esc(src) + '</dd>' : '') + '</dl>' +
      vueEnsemble() +
      '<h4 style="margin-top:1.2rem">Bien regarder le direct</h4><div class="cd-card"><p>⤢ <b>Plein écran</b> : la tribune et les stats restent accessibles avec le bouton du volet.<br>▣ <b>Coin d’écran</b> : le match continue dans un coin pendant que vous naviguez sur le site.<br>⧉ <b>Image dans l’image</b> : le match reste à l’écran même quand vous ouvrez une autre application (selon le téléphone).<br>HD <b>Qualité</b> : « Auto » démarre au maximum et s’adapte à votre connexion.<br>📺 <b>Sur la TV</b> : le bouton TV envoie le match sur un Chromecast, une TV Android/Google TV (depuis Chrome) ou une Apple TV / TV AirPlay (depuis l’iPhone, l’iPad ou le Mac). La tribune reste sur votre téléphone.</p></div>';
  }

  // ---------------------------------------------------------------- la régie (administrateur)
  function v(n) { var el = root.querySelector('[data-f="' + n + '"]'); return el ? (el.type === 'checkbox' ? el.checked : el.value) : ''; }
  function opt(list, cur) { return list.map(function (o) { var k = Array.isArray(o) ? o[0] : o, l = Array.isArray(o) ? o[1] : o; return '<option value="' + esc(k) + '"' + (String(cur) === String(k) ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join(''); }
  function lignesJoueurs(l) { return (l || []).map(function (j) { return (j.n ? j.n + ' ' : '') + (j.nom || '') + (j.cap ? ' (C)' : ''); }).join('\n'); }
  function lireJoueurs(t) {
    return String(t || '').split('\n').map(function (l) { l = l.trim(); if (!l) return null; var m = l.match(/^(\d{1,3})[\s.\-)]+(.*)$/), cap = /\((c|cap|capitaine)\)\s*$/i.test(l); var nom = (m ? m[2] : l).replace(/\((c|cap|capitaine)\)\s*$/i, '').trim(); return { n: m ? Number(m[1]) : null, nom: nom, cap: cap || undefined }; }).filter(Boolean);
  }
  var RG_NAV = [['match', 'Match', 'M4 4h16v16H4zM4 12h16M12 4v16'], ['evt', 'Événement', 'M13 2L4 14h7l-1 8 9-12h-7z'], ['stats', 'Stats', 'M5 20V10M12 20V4M19 20v-7'], ['compo', 'Compos', 'M7 7a3 3 0 1 0 0-.1M17 7a3 3 0 1 0 0-.1M2 20a5 5 0 0 1 10 0M12 20a5 5 0 0 1 10 0'],
    ['info', 'Info BE+', 'M4 10v4h3l6 5V5L7 10zM17 9a4 4 0 0 1 0 6'], ['sondage', 'Sondage', 'M4 5h16M4 12h10M4 19h6'], ['ballon', 'Ballon', 'M12 21a9 9 0 1 0 0-18a9 9 0 0 0 0 18zM12 7.5l4 2.9-1.5 4.7h-5L8 10.4zM12 3v4.5M16 10.4l4.6-1.3M14.5 15.1l2.6 4.1M9.5 15.1l-2.6 4.1M8 10.4L3.4 9.1'], ['reglages', 'Réglages', 'M12 15a3 3 0 1 0 0-6a3 3 0 0 0 0 6zM19 12l2-1-1-3-2 .3-1.5-1.5L17 5l-3-1-1 2h-2L10 4 7 5l.5 2.3L6 8.7 4 8.4 3 11l2 1v0l-2 1 1 3 2-.3 1.5 1.5L7 19l3 1 1-2h2l1 2 3-1-.5-2.3 1.5-1.5 2 .3 1-3z'], ['pubs', 'Partenaires', 'M3 11l15-6v14L3 13zM7 12.5V18h3v-4.3M21 9v4'], ['liste', 'Tous les directs', 'M4 6h16M4 12h16M4 18h16']];
  function vueRegie() {
    var d = S.d, sp = sportDe(d), vu = S.regieVue;
    var air = d.statut === 'en_direct' ? ['is-air', 'À l’antenne'] : d.statut === 'pause' ? ['is-pause', 'Pause'] : d.statut === 'termine' ? ['', 'Terminé'] : ['', 'Hors antenne'];
    var head = '<div class="cd-rghead"><div><span class="cd-rgk">Régie</span><span class="cd-rgs">Contrôle du direct</span></div><span class="cd-onair ' + air[0] + '"><i></i>' + air[1] + '</span>' +
      '<div class="cd-rgmeta"><span>🔒 Accès réservé · ' + esc(roleRegie()) + '</span><span class="cd-rgclock cd-chrono">' + esc(chrono(d)) + '</span></div></div>';
    var nav = '<div class="cd-rgnav" role="tablist">' + RG_NAV.map(function (o) { return '<button type="button" role="tab" aria-selected="' + (vu === o[0]) + '" data-a="rgvue" data-v="' + o[0] + '" class="' + (vu === o[0] ? 'is-on' : '') + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + o[2] + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>' + o[1] + '</button>'; }).join('') + '</div>';
    var h = '<div class="cd-rg">' + head + nav + (S.apercu ? '<p class="cd-rgnote">Aperçu : rien n’est enregistré, les réglages s’affichent seulement sur cet appareil.</p>' : '');
    if (vu === 'match') {
      var dc = function (c) { var x = d[c + '_couleur'] || (c === 'dom' ? '#10283a' : '#f2b33d'); return x === '#10283a' ? '#3a5a8c' : x; };
      h += '<section class="cd-rgcard"><h5>Antenne</h5><div class="cd-seg">' + Object.keys(STATUTS).map(function (k) { return '<button type="button" class="' + (d.statut === k ? 'is-on is-' + k : '') + '" data-a="statut" data-s="' + k + '"><i></i>' + STATUTS[k] + '</button>'; }).join('') + '</div>' +
        '<div class="cd-row" style="margin-top:.55rem"><select data-f="periode" aria-label="Période">' + opt([['', 'Période…']].concat(sp.periodes.map(function (x) { return [x, x]; })), d.periode) + '</select><button type="button" class="cd-b sm" data-a="periode">Afficher</button></div></section>' +
        '<section class="cd-rgcard"><h5>Chrono</h5><div class="cd-clockrow"><b class="cd-bigclock cd-chrono">' + esc(chrono(d) || '0’') + '</b><span class="cd-clockst ' + (d.chrono_depuis ? 'is-run' : '') + '">' + (d.chrono_depuis ? '● En marche' : '❚❚ Arrêté') + '</span></div>' +
          '<div class="cd-row"><button type="button" class="cd-b' + (d.chrono_depuis ? ' is-on' : ' is-or') + '" data-a="chrono" data-c="go">▶ Lancer</button><button type="button" class="cd-b" data-a="chrono" data-c="stop">❚❚ Arrêter</button>' +
          '<input data-f="chmin" inputmode="numeric" placeholder="min" aria-label="Minutes" style="max-width:74px;flex:0 0 74px"><button type="button" class="cd-b" data-a="chrono" data-c="set">Régler</button></div>' +
          '<p class="cd-hint">Mi-temps : « Arrêter », puis « Régler » sur 45 et « Lancer » à la reprise.</p></section>' +
        '<section class="cd-rgcard"><h5>Score</h5><div class="cd-console">' + ['dom', 'ext'].map(function (c, i) { return (i ? '<span class="cd-cdash">–</span>' : '') + '<div class="cd-cteam" style="--eq:' + esc(dc(c)) + '"><span class="n">' + esc(court(d, c)) + '</span><b>' + d['score_' + c] + '</b><div class="cd-cbtn"><button type="button" class="cd-b is-moins" data-a="score" data-c="' + c + '" data-n="-1" aria-label="Retirer un point à ' + esc(d[c + '_nom']) + '">−</button><button type="button" class="cd-b is-but" data-a="but" data-c="' + c + '">+ BUT</button></div></div>'; }).join('') + '</div>' +
          '<div class="cd-row" style="margin-top:.6rem"><input data-f="buteur" placeholder="Buteur (avant « + BUT »)" list="cd-joueurs"><input data-f="passeur" placeholder="Passeur (facultatif)" list="cd-joueurs"></div>' +
          '<datalist id="cd-joueurs">' + ['dom', 'ext'].map(function (c) { var cp = (d.compo || {})[c] || {}; return (cp.titulaires || []).concat(cp.remplacants || []).map(function (j) { return '<option value="' + esc(j.nom) + '">'; }).join(''); }).join('') + '</datalist>' +
          '<p class="cd-hint">« + BUT » ajoute le point, publie le but dans le fil et lance l’animation chez tous les spectateurs.</p></section>';
    } else if (vu === 'evt') {
      h += '<section class="cd-rgcard"><h5>Nouvel événement</h5><label>Type</label><select data-f="etype">' + opt(Object.keys(EVT).filter(function (k) { return k !== 'info'; }).map(function (k) { return [k, EVT[k][0] + ' ' + EVT[k][1]]; }), 'changement') + '</select>' +
        '<label>Équipe</label><select data-f="eequipe">' + opt([['dom', d.dom_nom], ['ext', d.ext_nom], ['', 'Aucune']], 'dom') + '</select>' +
        '<div class="cd-row"><div><label>Minute</label><input data-f="emin" value="' + esc(minuteAuto()) + '"></div></div>' +
        '<label>Joueur (sortant pour un changement)</label><input data-f="ej1" list="cd-joueurs"><label>Joueur entrant (changement) ou passeur (but)</label><input data-f="ej2" list="cd-joueurs">' +
        '<datalist id="cd-joueurs">' + ['dom', 'ext'].map(function (c) { var cp = (d.compo || {})[c] || {}; return (cp.titulaires || []).concat(cp.remplacants || []).map(function (j) { return '<option value="' + esc(j.nom) + '">'; }).join(''); }).join('') + '</datalist>' +
        '<label>Commentaire (facultatif)</label><input data-f="etxt" maxlength="300"><div class="cd-row" style="margin-top:.7rem"><button type="button" class="cd-b is-or" data-a="evt">Publier l’événement</button></div>' +
        '<p class="cd-hint">Un but publié ici n’ajoute pas de point : utilisez « + BUT » dans Match pour le score et le fil en une fois.</p></section>';
    } else if (vu === 'stats') {
      var st = d.stats || {}, keys = Object.keys(st).length ? Object.keys(st) : sp.stats;
      h += '<section class="cd-rgcard"><h5>Stats en direct</h5>' + keys.map(function (k) { var x = st[k] || [0, 0], pas = /%/.test(k) ? 5 : 1; return '<div class="cd-st"><button type="button" class="cd-b sm" data-a="stat" data-k="' + esc(k) + '" data-c="0" data-n="-' + pas + '">−</button><b>' + (x[0] || 0) + '</b><span>' + esc(k) + '<br><button type="button" class="cd-b sm" style="margin-top:.2rem" data-a="stat" data-k="' + esc(k) + '" data-c="0" data-n="' + pas + '">+ ' + esc(court(d, 'dom')) + '</button> <button type="button" class="cd-b sm" style="margin-top:.2rem" data-a="stat" data-k="' + esc(k) + '" data-c="1" data-n="' + pas + '">+ ' + esc(court(d, 'ext')) + '</button></span><b>' + (x[1] || 0) + '</b><button type="button" class="cd-b sm" data-a="stat" data-k="' + esc(k) + '" data-c="1" data-n="-' + pas + '">−</button></div>'; }).join('') +
        '<label>Ajouter une statistique</label><div class="cd-row"><input data-f="newstat" placeholder="ex. Arrêts du gardien (ou Possession (%))"><button type="button" class="cd-b sm" data-a="addstat">Ajouter</button></div><p class="cd-hint">Une statistique avec « (%) » s’affiche en barre partagée ; quand l’une monte, l’autre descend.</p></section>';
    } else if (vu === 'compo') {
      h += ['dom', 'ext'].map(function (c) { var cp = (d.compo || {})[c] || {}; return '<h4 style="margin-top:.6rem">' + esc(d[c + '_nom']) + '</h4><div class="cd-row"><div><label>Schéma</label><input data-f="' + c + 'schema" value="' + esc(cp.schema || '') + '" placeholder="4-3-3"></div><div><label>Entraîneur</label><input data-f="' + c + 'coach" value="' + esc(cp.coach || '') + '"></div></div>' +
        '<label>Titulaires : un par ligne, « numéro nom », (C) pour le capitaine, le gardien en premier</label><textarea data-f="' + c + 'tit" placeholder="1 Prénom Nom&#10;5 Prénom Nom (C)">' + esc(lignesJoueurs(cp.titulaires)) + '</textarea>' +
        '<label>Remplaçants</label><textarea data-f="' + c + 'rem" style="min-height:70px">' + esc(lignesJoueurs(cp.remplacants)) + '</textarea>'; }).join('') +
        '<div class="cd-row" style="margin-top:.8rem"><button type="button" class="cd-b is-or" data-a="compo">Publier les compositions</button></div><p class="cd-hint">Les changements publiés dans le fil s’affichent tout seuls à côté des joueurs (↑ entrée, ↓ sortie).</p>';
    } else if (vu === 'info') {
      h += '<section class="cd-rgcard"><h5>Message de l’équipe Casa Besports</h5><textarea data-f="info" maxlength="400" placeholder="Ex. : Changement de gardien côté visiteurs, blessure à l’épaule. Plus d’infos à la mi-temps."></textarea>' +
        '<label style="display:flex;gap:.5rem;align-items:center"><input type="checkbox" data-f="epingle" style="width:auto"> Épingler en haut des infos</label><p class="cd-hint">L’info s’affiche en bandeau sur l’image chez tous les spectateurs, puis reste dans l’onglet « Infos BE+ ».</p>' +
        '<div class="cd-row" style="margin-top:.7rem"><button type="button" class="cd-b is-or" data-a="info">Publier l’info</button></div></section>';
    } else if (vu === 'sondage') {
      var sd = d.sondage || {};
      h += '<section class="cd-rgcard"><h5>Sondage en direct</h5><label>Question</label><input data-f="squestion" value="' + esc(sd.question || '') + '" placeholder="Le joueur du match ?"><label>Réponses (une par ligne, 2 à 6)</label><textarea data-f="soptions" style="min-height:90px">' + esc((sd.options || []).join('\n')) + '</textarea>' +
        '<input type="hidden" data-f="stype" value=""><div class="cd-row" style="margin-top:.7rem"><button type="button" class="cd-b is-or" data-a="sondage" data-c="lancer">Lancer un nouveau sondage</button>' + (sd.id ? '<button type="button" class="cd-b" data-a="sondage" data-c="' + (sd.ouvert ? 'clore' : 'rouvrir') + '">' + (sd.ouvert ? 'Clore' : 'Rouvrir') + '</button><button type="button" class="cd-b is-dan" data-a="sondage" data-c="retirer">Retirer</button>' : '') + '</div>';
      var el = elu(sd), jm = joueurDuMatch();
      h += '<h5 style="margin-top:1.1rem">Joueur du match (vote du public)</h5><p class="cd-hint">1. « Préparer » remplit la question avec les buteurs, passeurs et titulaires : gardez 2 à 6 noms puis « Lancer ». 2. À la fin du match, « Clore ». 3. « Faire noter » ouvre la note sur 5 étoiles du joueur élu. 4. « Clore » enregistre la moyenne, affichée sous le score, même en replay.</p>' +
        '<div class="cd-row"><button type="button" class="cd-b" data-a="sondage" data-c="hdm-prep">Préparer « Joueur du match »</button>' +
        (sd.type === 'hdm' && !sd.ouvert && el ? '<button type="button" class="cd-b is-or" data-a="sondage" data-c="note">Faire noter ' + esc(el.nom) + ' sur 5</button>' : '') + '</div>' +
        (jm ? '<p class="cd-hint" style="margin-top:.5rem">Affiché : ' + esc(jm.nom) + (jm.votes ? ' · ' + virgule(jm.moyenne) + ' / 5 (' + jm.votes + ' notes)' : '') + '</p>' : '') + '</section>';
    } else if (vu === 'reglages') {
      var s = S.src || {};
      h += '<h4>Le match</h4><label>Titre (facultatif)</label><input data-f="titre" value="' + esc(d.titre) + '"><div class="cd-row"><div><label>Discipline</label><select data-f="sport">' + opt(Object.keys(SPORTS).map(function (k) { return [k, SPORTS[k].label]; }), d.sport) + '</select></div><div><label>Coup d’envoi</label><input type="datetime-local" data-f="debut" value="' + esc(d.debut_prevu ? new Date(new Date(d.debut_prevu).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '') + '"></div></div>' +
        '<label>Compétition</label><input data-f="competition" value="' + esc(d.competition) + '"><label>Lieu</label><input data-f="lieu" value="' + esc(d.lieu) + '">' +
        ['dom', 'ext'].map(function (c) { return '<h4 style="margin-top:1rem">' + (c === 'dom' ? 'Équipe à domicile' : 'Équipe visiteuse') + '</h4><div class="cd-row"><div style="flex:2"><label>Nom</label><input data-f="' + c + '_nom" value="' + esc(d[c + '_nom']) + '"></div><div style="flex:0 0 110px"><label>Nom court</label><input data-f="' + c + '_court" maxlength="10" value="' + esc(d[c + '_court'] || '') + '"></div><div style="flex:0 0 64px"><label>Couleur</label><input type="color" data-f="' + c + '_couleur" value="' + esc(d[c + '_couleur'] || '#10283a') + '" style="padding:2px;height:40px"></div></div><label>Logo (adresse de l’image, facultatif)</label><input data-f="' + c + '_logo" value="' + esc(d[c + '_logo'] || '') + '" placeholder="https://…">'; }).join('') +
        '<h4 style="margin-top:1rem">La diffusion</h4><label>Source principale (lien du direct)</label><input data-f="src1" value="' + esc(s.principale || '') + '" placeholder="https://…/video.m3u8, lien YouTube, Twitch, Facebook, Vimeo…"><div class="cd-det" data-det="1"></div>' +
        '<label>Source de secours (facultatif : utilisée si la principale coupe)</label><input data-f="src2" value="' + esc(s.secours || '') + '"><div class="cd-det" data-det="2"></div>' +
        '<label>Type de source</label><select data-f="srctype">' + opt([['', 'Reconnu tout seul (conseillé)']].concat(ADAPT.map(function (a) { return [a.id, a.nom]; })), s.type || '') + '</select>' +
        '<label>Image d’attente (avant le coup d’envoi)</label><input data-f="affiche" value="' + esc(d.affiche || '') + '" placeholder="https://…">' +
        '<label>Qui peut regarder ?</label><select data-f="acces">' + opt([['tous', 'Tout le monde'], ['membres', 'Membres connectés'], ['abonnes', 'Abonnés seulement']], d.acces) + '</select>' +
        '<label>Replay après le match (lien, facultatif)</label><input data-f="replay" value="' + esc(d.replay || '') + '">' +
        '<label style="display:flex;gap:.5rem;align-items:center;margin-top:.8rem"><input type="checkbox" data-f="publie" style="width:auto"' + (d.publie ? ' checked' : '') + '> Publié (visible dans Vidéos)</label>' +
        '<div class="cd-row" style="margin-top:.8rem"><button type="button" class="cd-b is-or" data-a="reglages">Enregistrer</button><button type="button" class="cd-b" data-a="tester">Tester la source</button></div>' +
        (S.apercu ? '' : '<div class="cd-row" style="margin-top:1.4rem"><button type="button" class="cd-b is-dan" data-a="supprimer">Supprimer ce direct</button></div>');
    } else if (vu === 'ballon') {
      h += vueRegieBallon();
    } else if (vu === 'pubs') {
      if (!S.pubStatsLu) { S.pubStatsLu = true; chargerStatsPub().then(function () { if (S.regieVue === 'pubs') rendrePanneauForce(); }); }
      h += vuePubs();
    } else if (vu === 'liste') {
      h += '<section class="cd-rgcard"><h5>Tous les directs</h5><div class="cd-row" style="margin-bottom:.8rem"><button type="button" class="cd-b is-or" data-a="nouveau">+ Nouveau direct</button></div><div class="cd-lst cd-liste">' + listeHtml() + '</div>';
    }
    return h + '</div>';
  }
  function listeHtml() {
    if (S.apercu) return '<div class="cd-vide">Dans l’aperçu, seul le match fictif existe. En ligne, vos directs apparaissent ici.</div>';
    if (!liste) { chargerListe(true).then(function () { var l = $('.cd-liste'); if (l) l.innerHTML = listeHtml(); }); return '<div class="cd-vide">Chargement…</div>'; }
    if (!liste.length) return '<div class="cd-vide">Aucun direct pour l’instant.</div>';
    return liste.map(function (x) { return '<button type="button" data-a="ouvrir" data-id="' + x.id + '"><span><b>' + esc(x.dom_nom) + ' – ' + esc(x.ext_nom) + '</b><br><small>' + esc(quand(x.debut_prevu) || 'Date à fixer') + '</small></span><small>' + esc(STATUTS[x.statut] || '') + (x.publie ? '' : ' · brouillon') + '</small></button>'; }).join('');
  }
  function majDetection() {
    [1, 2].forEach(function (k) {
      var el = root.querySelector('[data-det="' + k + '"]'); if (!el) return;
      var u = v('src' + k), a = detecter(u, k === 1 ? v('srctype') : '');
      el.hidden = !u; el.className = 'cd-det' + (a ? '' : ' is-ko');
      el.textContent = a ? 'Reconnu : ' + a.nom + (a.id === 'iframe' ? ' (le lien doit être le lien « intégrer / embed » de la plateforme)' : '') : 'Lien non reconnu : vérifiez qu’il commence par https://';
    });
  }
  // Écritures : en ligne (Supabase) ou dans l'aperçu (sur l'appareil)
  function ecrire(patch) {
    if (S.apercu) { majMatch(patch); return Promise.resolve(); }
    return db(function (c) { return c.from('directs').update(patch).eq('id', S.id).select('*'); }).then(function (r) { if (r && r[0]) majMatch(r[0]); }).catch(function (e) { say(errTxt(e)); });
  }
  function publierEvt(e) {
    e.direct_id = S.id;
    if (S.apercu) { e.id = Date.now(); e.cree_le = new Date().toISOString(); ajouterEvt(e); return Promise.resolve(e); }
    return db(function (c) { return c.from('directs_evenements').insert(e).select('*'); }).then(function (r) { if (r && r[0]) { ajouterEvt(r[0]); return r[0]; } }).catch(function (er) { say(errTxt(er)); });
  }
  function actionRegie(a, el) {
    var d = S.d;
    if (a === 'statut') {
      var s = el.getAttribute('data-s'), p = { statut: s };
      if (s === 'en_direct' && !d.chrono_depuis && d.statut === 'a_venir') { p.chrono_depuis = new Date().toISOString(); p.periode = p.periode || sportDe(d).periodes[0]; publierEvt({ type: 'periode', minute: '1’', texte: 'Coup d’envoi !' }); }
      if (s === 'termine' || s === 'pause') { if (d.chrono_depuis) { p.chrono_base = secondes(d); p.chrono_depuis = null; } if (s === 'termine') { p.periode = 'Fin du match'; publierEvt({ type: 'periode', minute: minuteAuto(), texte: 'Fin du match : ' + d.score_dom + '-' + d.score_ext + '.' }); } }
      return ecrire(p);
    }
    if (a === 'periode') { var per = v('periode'); if (per) publierEvt({ type: 'periode', minute: minuteAuto(), texte: per }); return ecrire({ periode: per }); }
    if (a === 'chrono') {
      var c = el.getAttribute('data-c');
      if (c === 'go') return ecrire({ chrono_depuis: d.chrono_depuis || new Date().toISOString(), statut: d.statut === 'a_venir' || d.statut === 'pause' ? 'en_direct' : d.statut });
      if (c === 'stop') return ecrire({ chrono_base: secondes(d), chrono_depuis: null });
      var mn = parseInt(v('chmin'), 10); if (isNaN(mn)) return say('Indiquez les minutes');
      return ecrire({ chrono_base: mn * 60, chrono_depuis: d.chrono_depuis ? new Date().toISOString() : null });
    }
    if (a === 'score') { var k = 'score_' + el.getAttribute('data-c'), o = {}; o[k] = Math.max(0, (d[k] || 0) + Number(el.getAttribute('data-n'))); return ecrire(o); }
    if (a === 'but') {
      var cc = el.getAttribute('data-c'), ob = {}; ob['score_' + cc] = (d['score_' + cc] || 0) + 1;
      var bu = v('buteur'), pa = v('passeur');
      return ecrire(ob).then(function () { return publierEvt({ type: 'but', equipe: cc, minute: minuteAuto(), joueur: bu || null, joueur2: pa || null }); }).then(function (ev) { say('But publié : ' + S.d.score_dom + '-' + S.d.score_ext); if (ev) setTimeout(function () { balApresBut(ev); }, 1200); });
    }
    if (a === 'evt') {
      var t = v('etype'); if (!t) return;
      return publierEvt({ type: t, equipe: v('eequipe') || null, minute: v('emin') || minuteAuto(), joueur: v('ej1') || null, joueur2: v('ej2') || null, texte: v('etxt') || null }).then(function () { say('Événement publié'); S.regieVue = 'evt'; rendrePanneauForce(); });
    }
    if (a === 'stat') {
      var key = el.getAttribute('data-k'), side = Number(el.getAttribute('data-c')), n = Number(el.getAttribute('data-n'));
      var stt = JSON.parse(JSON.stringify(d.stats || {})); if (!Object.keys(stt).length) sportDe(d).stats.forEach(function (x) { stt[x] = /%/.test(x) ? [50, 50] : [0, 0]; });
      var val = stt[key] || [0, 0]; val[side] = Math.max(0, (Number(val[side]) || 0) + n);
      if (/%/.test(key)) { val[side] = Math.min(100, val[side]); val[1 - side] = 100 - val[side]; }
      stt[key] = val; return ecrire({ stats: stt }).then(rendrePanneauForce);
    }
    if (a === 'addstat') { var ns = v('newstat').trim(); if (!ns) return; var s2 = JSON.parse(JSON.stringify(d.stats || {})); if (!Object.keys(s2).length) sportDe(d).stats.forEach(function (x) { s2[x] = /%/.test(x) ? [50, 50] : [0, 0]; }); s2[ns] = /%/.test(ns) ? [50, 50] : [0, 0]; return ecrire({ stats: s2 }).then(rendrePanneauForce); }
    if (a === 'compo') {
      var cp = {}; ['dom', 'ext'].forEach(function (c2) { cp[c2] = { schema: v(c2 + 'schema').trim(), coach: v(c2 + 'coach').trim(), titulaires: lireJoueurs(v(c2 + 'tit')), remplacants: lireJoueurs(v(c2 + 'rem')) }; });
      return ecrire({ compo: cp }).then(function () { say('Compositions publiées'); });
    }
    if (a === 'info') {
      var tx = v('info').trim(); if (!tx) return say('Écrivez le message');
      return publierEvt({ type: 'info', minute: d.statut === 'a_venir' ? '' : minuteAuto(), texte: tx, epingle: !!v('epingle') }).then(function () { say('Info publiée'); rendrePanneauForce(); });
    }
    if (a === 'sondage') {
      var c3 = el.getAttribute('data-c'), sd = d.sondage || {};
      if (c3 === 'hdm-prep') {
        var noms = [], aj = function (n) { n = String(n || '').replace(/^\d+\s+/, '').replace(/\s*\(C\)$/, '').trim(); if (n && noms.indexOf(n) < 0) noms.push(n); };
        S.evts.filter(function (e) { return e.type === 'but'; }).forEach(function (e) { aj(e.joueur); aj(e.joueur2); });
        ['dom', 'ext'].forEach(function (c) { ((d.compo && d.compo[c] && d.compo[c].titulaires) || []).forEach(function (j) { aj(j.nom); }); });
        var qf = root.querySelector('[data-f="squestion"]'), of = root.querySelector('[data-f="soptions"]'), tf = root.querySelector('[data-f="stype"]');
        if (qf) qf.value = 'Qui est le joueur du match ?'; if (of) of.value = noms.slice(0, 6).join('\n'); if (tf) tf.value = 'hdm';
        return say(noms.length ? 'Vérifiez les noms (6 au plus), puis « Lancer »' : 'Écrivez 2 à 6 noms, puis « Lancer »');
      }
      if (c3 === 'note') {
        var e1 = elu(sd); if (!e1) return say('Aucun vote pour le joueur du match');
        S.votes = {}; S.monVote = null;
        return ecrire({ sondage: { id: 's' + Date.now().toString(36), type: 'note', joueur: e1.nom, hdm: { votes: e1.votes, pc: e1.pc }, question: 'Notez la prestation de ' + e1.nom, options: ['1', '2', '3', '4', '5'], ouvert: true } }).then(function () { say('Note sur 5 ouverte'); rendrePanneauForce(); });
      }
      if (c3 === 'clore' && sd.type === 'note') return ecrire({ sondage: Object.assign({}, sd, { ouvert: false, resultat: noteEnDirect(sd) }) }).then(function () { say('Note enregistrée'); rendrePanneauForce(); });
      if (c3 === 'lancer') { var q = v('squestion').trim(), ops = v('soptions').split('\n').map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 6); if (!q || ops.length < 2) return say('Une question et au moins 2 réponses'); S.votes = {}; S.monVote = null; var sty = v('stype') === 'hdm' || /joueur du match/i.test(q) ? 'hdm' : undefined; return ecrire({ sondage: Object.assign({ id: 's' + Date.now().toString(36), question: q, options: ops, ouvert: true }, sty ? { type: sty } : {}) }).then(function () { say('Sondage lancé'); }); }
      if (c3 === 'retirer') return ecrire({ sondage: null });
      return ecrire({ sondage: Object.assign({}, sd, { ouvert: c3 === 'rouvrir' }) });
    }
    if (a === 'reglages') {
      var debut = v('debut');
      var p2 = { titre: v('titre'), sport: v('sport'), competition: v('competition'), lieu: v('lieu'), debut_prevu: debut ? new Date(debut).toISOString() : null, affiche: v('affiche') || null, acces: v('acces'), replay: v('replay') || null, publie: !!v('publie') };
      ['dom', 'ext'].forEach(function (c4) { p2[c4 + '_nom'] = v(c4 + '_nom') || (c4 === 'dom' ? 'Domicile' : 'Extérieur'); p2[c4 + '_court'] = v(c4 + '_court') || null; p2[c4 + '_logo'] = v(c4 + '_logo') || null; p2[c4 + '_couleur'] = v(c4 + '_couleur'); });
      var src = { principale: v('src1').trim(), secours: v('src2').trim(), type: v('srctype') };
      var changeSrc = JSON.stringify(src) !== JSON.stringify(S.src || {});
      var fin = function () { S.src = src; if (changeSrc) lancerLecteur(); say('Réglages enregistrés'); chargerListe(true); };
      if (S.apercu) { majMatch(p2); fin(); return; }
      return ecrire(p2).then(function () { return db(function (c) { return c.from('directs_sources').upsert(Object.assign({ direct_id: S.id }, src), { onConflict: 'direct_id' }); }); }).then(fin).catch(function (e) { say(errTxt(e)); });
    }
    if (a === 'tester') { majDetection(); var u = v('src1').trim(); if (!u) return say('Collez d’abord le lien du direct'); S.src = { principale: u, secours: v('src2').trim(), type: v('srctype') }; lancerLecteur(); say('Source chargée dans le lecteur (rien n’est enregistré)'); return; }
    if (a === 'supprimer') { if (!confirm('Supprimer définitivement ce direct, son fil et sa tribune ?')) return; return db(function (c) { return c.from('directs').delete().eq('id', S.id); }).then(function () { say('Direct supprimé'); chargerListe(true); fermer(); }).catch(function (e) { say(errTxt(e)); }); }
    if (a === 'nouveau') {
      if (S.apercu) return say('Dans l’aperçu, ouvrez la régie en ligne pour créer un vrai direct.');
      return db(function (c) { return c.from('directs').insert({ titre: '', publie: false, statut: 'a_venir' }).select('id'); }).then(function (r) { chargerListe(true); ouvrir(r[0].id, { regie: true, vue: 'reglages' }); }).catch(function (e) { say(errTxt(e)); });
    }
    if (a === 'ouvrir') return ouvrir(el.getAttribute('data-id'), { regie: true });
  }
  function rendrePanneauForce() { var act = document.activeElement; if (act && act.blur && root.contains(act)) act.blur(); rendrePanneau(); }

  // ---------------------------------------------------------------- lecteur
  function lancerLecteur() {
    var slot = $('.cd-slot'), poster = $('.cd-poster');
    if (S.ctrl) { try { S.ctrl.detruire(); } catch (e) {} S.ctrl = null; }
    slot.innerHTML = ''; S.erreur = '';
    var d = S.d || {}, src = S.src;
    var aff = urlOk(d.affiche) ? 'url("' + String(d.affiche).replace(/"/g, '') + '")' : '';
    function attente(titre, texte, bouton) {
      poster.hidden = false; poster.style.backgroundImage = aff;
      poster.innerHTML = '<span class="cd-pill' + (d.statut === 'en_direct' ? ' is-rouge' : '') + '">' + esc(STATUTS[d.statut] || '') + '</span><h3>' + esc(titre) + '</h3>' + (texte ? '<p>' + esc(texte) + '</p>' : '') + (bouton || '');
      rendreControles();
    }
    if (S.acces) {
      return attente('Direct réservé', S.acces === 'membres' ? 'Ce match est réservé aux membres Casa Besports connectés (gratuit).' : 'Ce match est réservé aux abonnés BE+.',
        S.acces === 'membres' || !connecte() ? '<button type="button" class="cd-pbtn" data-a="connexion">Se connecter</button>' : '<button type="button" class="cd-pbtn" data-a="offres">Voir les abonnements</button>');
    }
    var url = src && (S.secours && src.secours ? src.secours : src.principale);
    if (!url) {
      if (d.statut === 'termine' && d.replay) { url = d.replay; }
      else return attente(d.statut === 'termine' ? 'Match terminé' : d.statut === 'a_venir' ? 'Le direct commence bientôt' : 'Le direct va reprendre', d.statut === 'a_venir' ? (d.debut_prevu ? 'Coup d’envoi ' + quand(d.debut_prevu) + '. Restez ici : l’image s’affichera toute seule.' : 'Restez ici : l’image s’affichera toute seule.') : 'L’image du match arrive dans un instant.');
    }
    var a = detecter(url, S.secours ? '' : src && src.type);
    if (!a) return attente('Source non reconnue', 'Le lien du direct n’est pas valide.');
    poster.hidden = true; S.adapt = a; S.srcUsee = url;
    S.ctrl = a.monter(slot, url, {
      pret: function (c) { if (S && S.ctrl === c) { brancherVideo(c); rendreBug(); rendreControles(); } },
      maj: function () { rendreBug(); rendreControles(); },
      erreur: function (m) {
        if (!S) return;
        if (!S.secours && src && src.secours) { S.secours = true; say('Coupure : bascule sur la source de secours'); lancerLecteur(); return; }
        S.erreur = m; attente('Image momentanément coupée', m + '. Nouvelle tentative dans quelques secondes…');
        clearTimeout(lancerLecteur._t); lancerLecteur._t = setTimeout(function () { if (S && S.erreur) { S.secours = false; lancerLecteur(); } }, 8000);
      }
    });
    rendreControles();
  }
  function brancherVideo(c) {
    var vd = c.video; if (!vd) return;
    vd.muted = !S.son; var p = vd.play(); if (p && p.catch) p.catch(function () { vd.muted = true; S.son = false; vd.play().catch(function () {}); rendreControles(); });
    ['play', 'pause', 'volumechange', 'enterpictureinpicture', 'leavepictureinpicture', 'loadedmetadata', 'resize'].forEach(function (ev) { vd.addEventListener(ev, function () { rendreControles(); if (ev === 'resize' || ev === 'loadedmetadata') rendreBug(); }); });
    if (S.apercu && /apercu/.test(S.srcUsee)) vd.loop = true;
    try { if (window.WebKitPlaybackTargetAvailabilityEvent) vd.addEventListener('webkitplaybacktargetavailabilitychanged', function (ev) { S.airplay = ev.availability === 'available'; rendreControles(); }); } catch (e) {}
    chargerCast();
    try { if (navigator.wakeLock) { vd.addEventListener('playing', function () { navigator.wakeLock.request('screen').then(function (w) { S.verrou = w; }).catch(function () {}); }); } } catch (e) {}
  }
  function rendreControles() {
    var z = $('.cd-ctrl'); if (!z) return; var c = S.ctrl, vd = c && c.video, d = S.d || {};
    var un = $('.cd-unmute'); if (un) un.hidden = !(vd && vd.muted && !S.son && !$('.cd-poster:not([hidden])'));
    var mb = root.querySelector('[data-a="son2"]'); if (mb) { mb.innerHTML = ic(vd && !vd.muted ? 'son' : 'muet'); mb.hidden = !vd; }
    var h = '';
    if (vd) {
      h += '<button type="button" class="cd-cb" data-a="lecture" aria-label="' + (vd.paused ? 'Lecture' : 'Pause') + '">' + ic(vd.paused ? 'play' : 'pause') + '</button>';
      h += '<button type="button" class="cd-cb" data-a="son" aria-label="' + (vd.muted ? 'Activer le son' : 'Couper le son') + '">' + ic(vd.muted ? 'muet' : 'son') + '</button>';
      if (d.statut === 'en_direct' && c.auDirect) { var au = c.auDirect(); h += '<button type="button" class="cd-cb is-txt' + (au ? '' : ' is-retard') + '" data-a="direct" title="Revenir au direct"><span style="width:8px;height:8px;border-radius:50%;background:' + (au ? '#e5484d' : '#999') + '"></span>' + (au ? 'Direct' : 'Revenir au direct') + '</button>'; }
    } else if (c && c.cadre) h += '<span class="cd-cb is-txt" style="opacity:.75;pointer-events:none">Lecteur ' + esc(S.adapt ? S.adapt.nom : '') + '</span>';
    h += '<span style="flex:1"></span>';
    if (c && c.niveaux && c.niveaux().length) h += '<button type="button" class="cd-cb is-txt" data-a="qualite" aria-haspopup="menu">' + ic('hd').replace('<svg', '<svg style="width:20px;height:20px"') + esc((ls('cd-qualite') || 'auto') === 'auto' ? 'Auto' : (ls('cd-qualite') === 'max' ? 'Max' : ls('cd-qualite') + 'p')) + '</button>';
    if (vd && (document.pictureInPictureEnabled || vd.webkitSupportsPresentationMode)) h += '<button type="button" class="cd-cb" data-a="pip" aria-label="Image dans l’image" title="Image dans l’image (le match reste à l’écran dans les autres applis)">' + ic('pip') + '</button>';
    if (castDispo()) h += '<button type="button" class="cd-cb" data-a="cast" aria-label="Envoyer sur la TV" title="Envoyer sur la TV (Chromecast, AirPlay)">' + ic(airplayDispo() && !chromecastDispo() ? 'airplay' : 'cast') + '</button>';
    h += '<button type="button" class="cd-cb" data-a="mini" aria-label="Coin d’écran" title="Coin d’écran (continuer à naviguer sur le site)">' + ic('coin') + '</button>';
    h += '<button type="button" class="cd-cb cd-fsbtn" data-a="volet" aria-label="Tribune et stats" title="Tribune, fil et stats">' + ic('volet') + '</button>';
    h += '<button type="button" class="cd-cb" data-a="fs" aria-label="' + (S.fs ? 'Quitter le plein écran' : 'Plein écran') + '">' + ic(S.fs ? 'fsx' : 'fs') + '</button>';
    if (S.qualiteMenu && c && c.niveaux) {
      var pref = ls('cd-qualite') || 'auto';
      h += '<div class="cd-qmenu" role="menu"><button type="button" data-a="q" data-q="auto" class="' + (pref === 'auto' ? 'is-on' : '') + '"><span>Auto</span><small>démarre au maximum</small></button><button type="button" data-a="q" data-q="max" class="' + (pref === 'max' ? 'is-on' : '') + '"><span>Maximum</span><small>toujours la meilleure</small></button>' +
        c.niveaux().slice().reverse().map(function (n) { return '<button type="button" data-a="q" data-q="' + n.h + '" data-i="' + n.i + '" class="' + (pref === String(n.h) ? 'is-on' : '') + '"><span>' + esc(n.label) + '</span></button>'; }).join('') + '</div>';
    }
    z.innerHTML = h;
  }
  function basculerFs() {
    if (S.fs) { quitterFs(); return; }
    var el = root, req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (req) { try { var p = req.call(el, { navigationUI: 'hide' }); if (p && p.catch) p.catch(function () { pseudoFs(); }); } catch (e) { pseudoFs(); } }
    else pseudoFs();
    S.fs = true; root.classList.add('is-fs'); rendreControles();
    try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function () {}); } catch (e) {}
  }
  function pseudoFs() { S.fs = true; S.pseudo = true; root.classList.add('is-fs'); }
  function quitterFs() {
    var x = document.exitFullscreen || document.webkitExitFullscreen;
    if ((document.fullscreenElement || document.webkitFullscreenElement) && x) x.call(document);
    S.fs = false; S.pseudo = false; root.classList.remove('is-fs', 'is-volet'); rendreControles();
    try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) {}
  }
  function finFs() { if (!S || !root) return; if (!(document.fullscreenElement || document.webkitFullscreenElement) && S.fs && !S.pseudo) { S.fs = false; root.classList.remove('is-fs', 'is-volet'); rendreControles(); } }
  function pip() {
    var vd = S.ctrl && S.ctrl.video; if (!vd) return;
    if (document.pictureInPictureElement) { document.exitPictureInPicture().catch(function () {}); return; }
    if (vd.requestPictureInPicture) vd.requestPictureInPicture().catch(function () { say('L’image dans l’image n’est pas disponible ici : utilisez le coin d’écran.'); });
    else if (vd.webkitSetPresentationMode) vd.webkitSetPresentationMode(vd.webkitPresentationMode === 'picture-in-picture' ? 'inline' : 'picture-in-picture');
  }
  function modeMini(on) {
    if (on && S.fs) quitterFs();
    S.mode = on ? 'mini' : 'page';
    root.classList.toggle('is-mini', on);
    document.documentElement.style.overflow = on ? '' : 'hidden';
    if (!on) root.classList.remove('at-l', 'at-t'), root.style.transform = '';
    rendreControles();
  }
  function glisserMini() {
    var x0 = 0, y0 = 0, act = false, bouge = false;
    root.addEventListener('pointerdown', function (e) { if (S.mode !== 'mini' || e.target.closest('button')) return; act = true; bouge = false; x0 = e.clientX; y0 = e.clientY; try { root.setPointerCapture(e.pointerId); } catch (er) {} });
    root.addEventListener('pointermove', function (e) { if (!act) return; var dx = e.clientX - x0, dy = e.clientY - y0; if (Math.abs(dx) + Math.abs(dy) > 6) bouge = true; root.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; });
    root.addEventListener('pointerup', function (e) {
      if (!act) return; act = false; root.style.transform = '';
      if (!bouge) { modeMini(false); return; }
      root.classList.toggle('at-l', e.clientX < innerWidth / 2); root.classList.toggle('at-t', e.clientY < innerHeight / 2);
    });
  }
  function majSession() {
    var d = S.d; if (!d || !('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({ title: d.dom_nom + ' ' + d.score_dom + '-' + d.score_ext + ' ' + d.ext_nom, artist: 'Le Direct BE+ · Casa Besports', album: d.competition || '', artwork: [{ src: 'assets/app/icon-512.png', sizes: '512x512', type: 'image/png' }] });
      navigator.mediaSession.setActionHandler('enterpictureinpicture', function () { pip(); });
    } catch (e) {}
  }


  // ---------------------------------------------------------------- sur la TV : Chromecast (Chrome, Android) et AirPlay (iPhone, iPad, Mac)
  // Les flux maison (HLS, DASH, fichier) partent sur la TV ; les lecteurs YouTube, Twitch… gardent leur propre bouton TV.
  var CAST_SDK = 'https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1', castPret = false, castCharge = false, castSession = null;
  function typeFlux() { var id = S && S.adapt && S.adapt.id; return id === 'hls' || id === 'cloudflare' ? 'application/x-mpegurl' : id === 'dash' ? 'application/dash+xml' : id === 'fichier' ? 'video/mp4' : ''; }
  function airplayDispo() { var vd = S && S.ctrl && S.ctrl.video; return !!(vd && vd.webkitShowPlaybackTargetPicker && window.WebKitPlaybackTargetAvailabilityEvent && S.airplay); }
  function chromecastDispo() { return castPret && !!typeFlux(); }
  function castDispo() { return !!(S && S.ctrl && S.ctrl.video && typeFlux()) && (airplayDispo() || chromecastDispo()); }
  function chargerCast() {
    if (castCharge || !window.chrome || /iPhone|iPad|iPod/.test(navigator.userAgent)) return; castCharge = true;
    window.__onGCastApiAvailable = function (ok) {
      if (!ok || !window.cast || !cast.framework) return;
      try {
        cast.framework.CastContext.getInstance().setOptions({ receiverApplicationId: chrome.cast.media.DEFAULT_MEDIA_RECEIVER_APP_ID, autoJoinPolicy: chrome.cast.AutoJoinPolicy.ORIGIN_SCOPED });
        castPret = true; if (root) rendreControles();
        cast.framework.CastContext.getInstance().addEventListener(cast.framework.CastContextEventType.SESSION_STATE_CHANGED, function (e) {
          if (e.sessionState === 'SESSION_ENDED') finCast(false);
        });
      } catch (er) {}
    };
    var sc = document.createElement('script'); sc.src = CAST_SDK; sc.async = true; document.head.appendChild(sc);
  }
  function caster() {
    var vd = S.ctrl && S.ctrl.video; if (!vd) return;
    if (airplayDispo() && !chromecastDispo()) { try { vd.webkitShowPlaybackTargetPicker(); } catch (e) {} return; }
    if (!chromecastDispo()) { say('Aucune TV trouvée : vérifiez que la TV ou le Chromecast est sur le même Wi-Fi.'); return; }
    var ctx = cast.framework.CastContext.getInstance();
    ctx.requestSession().then(function () {
      castSession = ctx.getCurrentSession(); if (!castSession) return;
      var url = new URL(S.srcUsee, location.href).href, d = S.d;
      var mi = new chrome.cast.media.MediaInfo(url, typeFlux());
      mi.streamType = S.d.statut === 'termine' ? chrome.cast.media.StreamType.BUFFERED : chrome.cast.media.StreamType.LIVE;
      if (typeFlux() === 'application/x-mpegurl') { try { mi.hlsSegmentFormat = chrome.cast.media.HlsSegmentFormat.TS; mi.hlsVideoSegmentFormat = chrome.cast.media.HlsVideoSegmentFormat.TS; } catch (e) {} }
      var md = new chrome.cast.media.GenericMediaMetadata(); md.title = d.dom_nom + ' – ' + d.ext_nom; md.subtitle = 'Le Direct BE+ · Casa Besports';
      md.images = [new chrome.cast.Image(new URL(urlOk(d.affiche) ? d.affiche : 'assets/app/icon-512.png', location.href).href)]; mi.metadata = md;
      var rq = new chrome.cast.media.LoadRequest(mi); rq.autoplay = true;
      return castSession.loadMedia(rq).then(function () {
        try { vd.pause(); } catch (e) {}
        var nom = ''; try { nom = castSession.getCastDevice().friendlyName; } catch (e) {}
        var z = $('.cd-cast'); z.hidden = false;
        z.innerHTML = ic('cast') + '<b>Sur la TV' + (nom ? ' · ' + esc(nom) : '') + '</b><small>La tribune, le fil et les stats restent ici, sur votre écran.</small><button type="button" class="cd-pbtn" data-a="castStop" style="margin-top:.4rem">Reprendre ici</button>';
      });
    }).catch(function (e) { if (e && e !== 'cancel') say('Envoi sur la TV impossible pour le moment.'); });
  }
  function finCast(arreter) {
    if (arreter) try { cast.framework.CastContext.getInstance().endCurrentSession(true); } catch (e) {}
    castSession = null; var z = root && $('.cd-cast'); if (z) { z.hidden = true; z.innerHTML = ''; }
    var vd = S && S.ctrl && S.ctrl.video; if (vd) { try { if (S.ctrl.versDirect) S.ctrl.versDirect(); vd.play().catch(function () {}); } catch (e) {} }
  }


  // ---------------------------------------------------------------- partenaires et publicité pendant le direct
  // directs.pubs = { campagnes: [{ id, nom, logo, texte, lien, code }], presente: id, but: id, auto_mitemps: bool,
  //                  antenne: { id, format: 'bandeau' | 'ecran' | 'plein', fin }, offre: { id, fin } }
  var PUB_FORMATS = [['bandeau', 'Bandeau', 15], ['ecran', 'Écran partagé', 30], ['plein', 'Plein écran', 20], ['offre', 'Offre en tribune', 900]];
  function pubs() { return (S && S.d && S.d.pubs) || {}; }
  function camp(id) { return (pubs().campagnes || []).filter(function (c) { return c.id === id; })[0] || null; }
  function lienPub(c) {
    if (!c || !/^https:\/\//i.test(c.lien || '')) return '';
    try { var u = new URL(c.lien); u.searchParams.set('utm_source', 'casabesports'); u.searchParams.set('utm_medium', 'direct'); u.searchParams.set('utm_campaign', 'direct-' + (S.id || '')); u.searchParams.set('ref', 'casabesports'); return u.href; } catch (e) { return ''; }
  }
  var vuesPub = {};
  function compterPub(id, type) {
    if (!id) return;
    if (type === 'vue') { var k = id + ':' + ((pubs().antenne || {}).fin || '') + ':' + ((pubs().offre || {}).fin || ''); if (vuesPub[k]) return; vuesPub[k] = 1; }
    if (S.apercu) { S.pubStats = S.pubStats || {}; var st = S.pubStats[id] = S.pubStats[id] || { vues: 0, clics: 0 }; st[type === 'vue' ? 'vues' : 'clics']++; return; }
    rpc('direct_pub_compter', { d: S.id, p: id, t: type }).catch(function () {});
  }
  function logoPub(c) { return c && urlOk(c.logo) ? '<img src="' + esc(c.logo) + '" alt="' + esc(c.nom) + '">' : '<b style="font:900 18px/1 League Spartan,sans-serif;color:#10283a">' + esc(initiales(c && c.nom)) + '</b>'; }
  function boutonPub(c, libelle) { var l = lienPub(c); return l ? '<button type="button" class="cd-ad-go" data-a="pubclic" data-id="' + esc(c.id) + '">' + esc(libelle || 'Voir l’offre') + ' →</button>' : ''; }
  function antenneActive() {
    var P = pubs(), a = P.antenne;
    if (a && a.id && new Date(a.fin).getTime() > Date.now() && camp(a.id)) return a;
    // Mi-temps : les partenaires tournent tout seuls sur l'image
    if (S.d.statut === 'pause' && P.auto_mitemps && (P.campagnes || []).length) {
      var l = P.campagnes, i = Math.floor(Date.now() / 9000) % l.length;
      return { id: l[i].id, format: 'plein', auto: true, rang: i, total: l.length };
    }
    return null;
  }
  var pubCle = '';
  function rendrePub() {
    var z = root && $('.cd-pub'); if (!z || !S.d) return;
    var a = antenneActive(), st = $('.cd-stage');
    var cle = a ? a.id + a.format + (a.fin || '') + (a.auto ? a.rang : '') : '';
    st.classList.toggle('is-lshape', !!(a && a.format === 'ecran'));
    if (cle === pubCle) return; pubCle = cle;
    if (!a) { z.innerHTML = ''; return; }
    var c = camp(a.id), reste = a.fin ? Math.max(1, (new Date(a.fin).getTime() - Date.now()) / 1000) : 9;
    compterPub(c.id, 'vue');
    if (a.format === 'bandeau') z.innerHTML = '<div class="cd-ad-band"><span class="lg">' + logoPub(c) + '</span><span class="tx"><span class="k">Partenaire du direct</span><b>' + esc(c.texte || c.nom) + (c.code ? '<span class="cd-ad-code">' + esc(c.code) + '</span>' : '') + '</b><small>' + esc(c.nom) + '</small></span>' + boutonPub(c) + '<i class="cd-ad-timer" style="animation-duration:' + reste + 's"></i></div>';
    else if (a.format === 'ecran') z.innerHTML = '<div class="cd-ad-lr">' + (urlOk(c.logo) ? '<img src="' + esc(c.logo) + '" alt="' + esc(c.nom) + '">' : '') + '<b>' + esc(c.nom) + '</b>' + boutonPub(c) + '</div><div class="cd-ad-lb"><span class="k">Avec</span><p>' + esc(c.texte || '') + (c.code ? ' <span class="cd-ad-code" style="border-color:#f2b33d;color:#f2b33d">' + esc(c.code) + '</span>' : '') + '</p></div>';
    else z.innerHTML = '<div class="cd-ad-full">' + (a.auto ? '<span class="cd-ad-rep">' + esc(S.d.periode || 'Mi-temps') + ' · reprise bientôt</span>' : '') + '<span class="k">' + (a.auto ? 'La mi-temps avec nos partenaires' : 'Partenaire du direct') + '</span><span class="lgb">' + logoPub(c) + '</span><b>' + esc(c.texte || c.nom) + '</b>' + (c.code ? '<p>Code : <span class="cd-ad-code" style="border-color:#f2b33d;color:#f2b33d">' + esc(c.code) + '</span></p>' : '') + boutonPub(c, 'J’en profite') +
      (a.auto && a.total > 1 ? '<span class="cd-ad-dots">' + Array.apply(null, Array(a.total)).map(function (x, i) { return '<i class="' + (i === a.rang ? 'is-on' : '') + '"></i>'; }).join('') + '</span>' : '') + '</div>';
  }
  function offreActive() { var o = pubs().offre; return o && o.id && new Date(o.fin).getTime() > Date.now() && camp(o.id) ? o : null; }
  function vueOffre() {
    var o = offreActive(); if (!o) return ''; var c = camp(o.id); compterPub(c.id, 'vue');
    var mn = Math.max(1, Math.round((new Date(o.fin).getTime() - Date.now()) / 60000));
    return '<div class="cd-offre"><span class="lg">' + logoPub(c) + '</span><span class="k">Offre du direct · encore ' + mn + ' min</span><b>' + esc(c.texte || c.nom) + '</b><small style="color:rgba(233,239,238,.65);font-size:12px">' + esc(c.nom) + '</small><div class="bt">' + boutonPub(c, 'J’en profite') + (c.code ? '<span class="cd-ad-code">' + esc(c.code) + '</span>' : '') + '</div></div>';
  }
  function sponsorBut() { var c = camp(pubs().but); return c ? '<small>But présenté par ' + (urlOk(c.logo) ? '<img src="' + esc(c.logo) + '" alt="' + esc(c.nom) + '">' : esc(c.nom)) + '</small>' : ''; }
  function vuePubs() {
    var P = pubs(), l = P.campagnes || [], a = P.antenne && new Date(P.antenne.fin).getTime() > Date.now() ? P.antenne : null, o = offreActive();
    var tot = { vues: 0, clics: 0 }, stats = S.pubStats || {};
    l.forEach(function (c) { var x = stats[c.id] || {}; tot.vues += x.vues || 0; tot.clics += x.clics || 0; });
    var optC = [['', 'Aucun']].concat(l.map(function (c) { return [c.id, c.nom]; }));
    var h = '<section class="cd-rgcard"><h5>À l’antenne</h5>' + (a || o ? '<p style="margin:0 0 .5rem;font-size:13.5px"><span class="cd-onair is-air" style="margin-right:.4rem"><i></i>Pub</span>' + esc((camp((a || o).id) || {}).nom || '') + ' · ' + esc(a ? (PUB_FORMATS.filter(function (f) { return f[0] === a.format; })[0] || [])[1] : 'Offre en tribune') + '</p><button type="button" class="cd-b is-dan" data-a="pubstop">■ Rendre l’antenne</button>' : '<p class="cd-hint" style="margin:0">Aucune publicité en cours. Choisissez un partenaire et un format ci-dessous.</p>') + '</section>' +
      '<section class="cd-rgcard"><h5>Habillage du direct</h5><label>« Présenté par » (logo permanent à côté du score)</label><select data-f="ppresente">' + opt(optC, P.presente || '') + '</select>' +
        '<label>« But présenté par » (dans l’animation de chaque but)</label><select data-f="pbut">' + opt(optC, P.but || '') + '</select>' +
        '<label style="display:flex;gap:.5rem;align-items:center;margin-top:.6rem"><input type="checkbox" data-f="pauto" style="width:auto"' + (P.auto_mitemps ? ' checked' : '') + '> À la mi-temps, faire tourner les partenaires en plein écran (automatique)</label>' +
        '<div class="cd-row" style="margin-top:.6rem"><button type="button" class="cd-b is-or" data-a="pubhab">Appliquer l’habillage</button></div></section>' +
      '<section class="cd-rgcard"><h5>Diffuser un partenaire</h5>' + (l.length ? '<div class="cd-pubs">' + l.map(function (c) {
        var x = stats[c.id] || {}, air = (a && a.id === c.id) || (o && o.id === c.id);
        return '<div class="cd-pubc' + (air ? ' is-air' : '') + '"><span class="lg">' + logoPub(c) + '</span><b>' + esc(c.nom) + '</b><small>' + esc(c.texte || '') + (S.pubStats ? ' · ' + (x.vues || 0) + ' vues · ' + (x.clics || 0) + ' clics' : '') + '</small><div class="fm">' + PUB_FORMATS.map(function (f) { return '<button type="button" class="cd-b sm" data-a="pubgo" data-id="' + esc(c.id) + '" data-f="' + f[0] + '" title="' + (f[0] === 'offre' ? '15 minutes' : f[2] + ' secondes') + '">' + f[1] + '</button>'; }).join('') + '</div></div>';
      }).join('') + '</div>' : '<p class="cd-hint">Ajoutez d’abord un partenaire ci-dessous.</p>') + '</section>' +
      '<section class="cd-rgcard"><h5>Mesure pour vos partenaires</h5><div class="cd-kpi"><div><b>' + l.length + '</b><small>partenaires</small></div><div><b>' + tot.vues + '</b><small>affichages</small></div><div><b>' + tot.clics + '</b><small>clics</small></div></div><button type="button" class="cd-b sm" data-a="pubstats">Actualiser</button> <button type="button" class="cd-b sm" data-a="pubrapport">Copier le rapport</button><p class="cd-hint">Affichages et clics comptés par partenaire : un bilan concret à présenter à chaque sponsor après le match.</p></section>' +
      '<section class="cd-rgcard"><h5>Ajouter un partenaire</h5><div class="cd-row"><select data-f="pdepuis">' + opt([['', 'Depuis la page Partenaires…']].concat((window.CASA_PARTENAIRES || []).map(function (x) { return [x.id, x.name]; })), '') + '</select><button type="button" class="cd-b sm" data-a="pubimport">Importer</button></div>' +
        '<label>Nom</label><input data-f="pnom"><label>Logo (adresse de l’image)</label><input data-f="plogo" placeholder="https://… ou assets/partenaires/…"><label>Message (court)</label><input data-f="ptexte" maxlength="90" placeholder="Ex. : -10 % ce soir pour les supporters"><div class="cd-row"><div style="flex:2"><label>Lien (https://…)</label><input data-f="plien"></div><div><label>Code promo</label><input data-f="pcode" maxlength="20"></div></div>' +
        '<div class="cd-row" style="margin-top:.6rem"><button type="button" class="cd-b is-or" data-a="pubadd">Ajouter</button></div>' +
        (l.length ? '<label style="margin-top:.8rem">Retirer un partenaire de ce direct</label><div class="cd-row"><select data-f="pretire">' + opt(optC.slice(1), '') + '</select><button type="button" class="cd-b sm is-dan" data-a="pubdel">Retirer</button></div>' : '') +
        '<p class="cd-hint">N’ajoutez que des partenaires qui ont donné leur accord. Les liens portent la marque « vient de Casa Besports » (utm).</p></section>';
    return h;
  }
  function actionPub(a, el) {
    var P = JSON.parse(JSON.stringify(pubs())); P.campagnes = P.campagnes || [];
    var maj = function (msg) { return ecrire({ pubs: P }).then(function () { pubCle = ''; rendrePub(); rendrePanneauForce(); if (msg) say(msg); }); };
    if (a === 'pubgo') {
      var f = el.getAttribute('data-f'), id = el.getAttribute('data-id'), def = PUB_FORMATS.filter(function (x) { return x[0] === f; })[0];
      var fin = new Date(Date.now() + def[2] * 1000).toISOString();
      if (f === 'offre') P.offre = { id: id, fin: fin }; else P.antenne = { id: id, format: f, fin: fin };
      return maj(def[1] + ' à l’antenne');
    }
    if (a === 'pubstop') { P.antenne = null; P.offre = null; return maj('Antenne rendue'); }
    if (a === 'pubhab') { P.presente = v('ppresente') || null; P.but = v('pbut') || null; P.auto_mitemps = !!v('pauto'); return maj('Habillage appliqué'); }
    if (a === 'pubimport') {
      var x = (window.CASA_PARTENAIRES || []).filter(function (y) { return y.id === v('pdepuis'); })[0]; if (!x) return;
      [['pnom', x.name], ['plogo', x.logo || ''], ['ptexte', x.perk || ''], ['plien', x.site || '']].forEach(function (k) { var i = root.querySelector('[data-f="' + k[0] + '"]'); if (i) i.value = k[1]; });
      return;
    }
    if (a === 'pubadd') {
      var nom = v('pnom').trim(); if (!nom) return say('Le nom du partenaire est obligatoire');
      var lien = v('plien').trim(); if (lien && !/^https:\/\//i.test(lien)) return say('Le lien doit commencer par https://');
      P.campagnes.push({ id: 'p' + Date.now().toString(36), nom: nom, logo: v('plogo').trim(), texte: v('ptexte').trim(), lien: lien, code: v('pcode').trim() });
      return maj('Partenaire ajouté');
    }
    if (a === 'pubdel') { var r = v('pretire'); if (!r) return; P.campagnes = P.campagnes.filter(function (c) { return c.id !== r; }); ['presente', 'but'].forEach(function (k) { if (P[k] === r) P[k] = null; }); if (P.antenne && P.antenne.id === r) P.antenne = null; if (P.offre && P.offre.id === r) P.offre = null; return maj('Partenaire retiré'); }
    if (a === 'pubstats') return chargerStatsPub().then(rendrePanneauForce);
    if (a === 'pubrapport') {
      var st = S.pubStats || {}, d = S.d;
      var t = 'Le Direct BE+ · ' + d.dom_nom + ' – ' + d.ext_nom + (d.debut_prevu ? ' · ' + quand(d.debut_prevu) : '') + '\n' + (P.campagnes || []).map(function (c) { var y = st[c.id] || {}; return '• ' + c.nom + ' : ' + (y.vues || 0) + ' affichages, ' + (y.clics || 0) + ' clics'; }).join('\n');
      if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { say('Rapport copié'); }); return;
    }
  }
  function chargerStatsPub() {
    if (S.apercu) return Promise.resolve();
    return rpc('direct_pub_stats', { d: S.id }).then(function (r) { S.pubStats = {}; (r || []).forEach(function (x) { S.pubStats[x.pub] = { vues: Number(x.vues), clics: Number(x.clics) }; }); }).catch(function () {});
  }

  // ---------------------------------------------------------------- le Ballon du buteur (jeu gratuit pendant le direct)
  // directs.ballon = { actif, partenaire (id d'un partenaire du direct), lot, retrait, duree (s),
  //                    q: { id, evt, equipe, minute, question, options, bonne, fin, ouvert, tire, gagnant }, gagnants: [{ q, pseudo, minute, joueur }] }
  // À chaque but (« + BUT » avec le nom du buteur), la question « Qui a marqué ? » s'affiche ; un gagnant est tiré au sort
  // parmi les bonnes réponses (côté serveur, supabase/ballon-buteur.sql). Gratuit : un compte gratuit suffit.
  var BAL_LOT = 'Le ballon du but, dédicacé par le buteur', BAL_RETRAIT = 'En main propre au stade à la fin du match, ou chez le partenaire dans les 15 jours';
  function ballon() { return (S && S.d && S.d.ballon) || {}; }
  function balQ() { var B = ballon(); return B.actif && B.q && Array.isArray(B.q.options) ? B.q : null; }
  function balReste(q) { return q && q.fin ? Math.max(0, Math.ceil((new Date(q.fin).getTime() - Date.now()) / 1000)) : 0; }
  function balOuvert(q) { return !!(q && q.ouvert && !q.tire && balReste(q) > 0); }
  function mmss(s) { return Math.floor(s / 60) + ':' + pad(s % 60); }
  function balNorm(n) { return String(n || '').trim().toLowerCase(); }
  function melanger(l) { l = l.slice(); for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = l[i]; l[i] = l[j]; l[j] = t; } return l; }
  // Trois choix : le buteur + deux joueurs de la feuille de match (son équipe d'abord), dans le désordre
  function balChoix(e) {
    if (!e || !e.joueur) return null;
    var d = S.d, noms = function (c) { var cp = (d.compo || {})[c] || {}; return (cp.titulaires || []).slice(1).concat(cp.remplacants || []).map(function (j) { return j.nom; }); };
    var pris = {}; pris[balNorm(e.joueur)] = 1;
    var autres = melanger(noms(e.equipe)).concat(melanger(noms(e.equipe === 'dom' ? 'ext' : 'dom'))).filter(function (n) { if (!n || pris[balNorm(n)]) return false; pris[balNorm(n)] = 1; return true; }).slice(0, 2);
    if (autres.length < 2) return null;
    var ops = melanger([e.joueur].concat(autres));
    return { options: ops, bonne: ops.indexOf(e.joueur) };
  }
  function balLancer(e, ch) {
    var B = JSON.parse(JSON.stringify(ballon())), duree = Number(B.duree) || 90;
    B.q = { id: 'q' + Date.now().toString(36), evt: e.id || null, equipe: e.equipe || null, minute: e.minute || '', question: 'Qui vient de marquer' + (e.equipe ? ' pour ' + S.d[e.equipe + '_nom'] : '') + ' ?',
      options: ch.options, bonne: ch.bonne, fin: new Date(Date.now() + duree * 1000).toISOString(), ouvert: true, tire: false, gagnant: null };
    S.ballonN = {}; S.ballonTirage = null;
    return ecrire({ ballon: B }).then(function () { say('Question du Ballon du buteur lancée (' + duree + ' s)'); });
  }
  // Appelé après « + BUT » : la question part toute seule si le jeu est actif et qu'aucun tirage n'attend
  function balApresBut(e) {
    var B = ballon(); if (!B.actif || !e) return;
    if (B.q && !B.q.tire) return say('Ballon du buteur : faites d’abord le tirage de la question précédente (onglet Ballon)');
    var ch = balChoix(e);
    if (!ch) return say(e.joueur ? 'Ballon du buteur : ajoutez les compositions pour proposer 3 choix, ou lancez la question à la main' : 'Ballon du buteur : indiquez le buteur pour lancer la question');
    return balLancer(e, ch);
  }
  function balPartenaire() { return camp(ballon().partenaire); }
  function reglementBallon() {
    var B = ballon(), c = balPartenaire(), duree = Number(B.duree) || 90;
    return '<ol class="cd-balreg">' +
      '<li><b>Organisateur.</b> Casa Besports (SASU), éditeur du site et de l’application BE+. Contact : page Contact du site.</li>' +
      '<li><b>Gratuit, sans obligation d’achat.</b> Ouvert à toute personne qui a un compte Casa Besports, même gratuit. L’abonnement BE+ n’est pas nécessaire.</li>' +
      '<li><b>Déroulement.</b> Pendant un match diffusé dans Le Direct BE+, à chaque but, la question « Qui a marqué ? » s’affiche pendant ' + duree + ' secondes. Une seule réponse par compte et par question, sans modification possible.</li>' +
      '<li><b>Tirage au sort.</b> À la fin du temps, un gagnant est tiré au sort par ordinateur parmi les bonnes réponses. Une même personne gagne au plus un ballon par match. Sans bonne réponse, aucun ballon n’est attribué pour ce but.</li>' +
      '<li><b>Le lot.</b> ' + esc(B.lot || BAL_LOT) + (c ? ', offert par ' + esc(c.nom) : '') + '. Remise : ' + esc(B.retrait || BAL_RETRAIT) + '. Le lot n’est ni échangeable ni remboursable en argent. Sans réponse du gagnant sous 7 jours, il peut être remis en jeu.</li>' +
      '<li><b>Mineurs.</b> Participation avec l’accord d’un parent ou responsable légal, présent à la remise du lot.</li>' +
      '<li><b>Loyauté.</b> Un seul compte par personne. Les comptes multiples ou toute tentative de fraude entraînent l’exclusion du jeu.</li>' +
      '<li><b>Données.</b> La réponse sert seulement au tirage et à contacter le gagnant. Le prénom et l’initiale du nom du gagnant sont affichés dans le direct. Aucune photo de remise n’est publiée sans son accord.</li>' +
      '<li><b>Incident.</b> En cas de problème technique (coupure du direct, erreur de saisie), Casa Besports peut écourter, annuler ou relancer une question.</li></ol>';
  }
  function vueBallon() {
    var B = ballon(); if (!B.actif) return '';
    var q = balQ(), c = balPartenaire(), rep = q ? S.ballonRep[q.id] : null, h = '';
    h += '<div class="cd-bal' + (balOuvert(q) ? ' is-live' : '') + '"><div class="hd"><span class="k">À gagner pendant le direct</span><b>Le Ballon du buteur</b>' +
      (c ? '<span class="par">offert par ' + (urlOk(c.logo) ? '<img src="' + esc(c.logo) + '" alt="">' : '') + esc(c.nom) + '</span>' : '') + '</div>';
    if (q && !q.tire) {
      var reste = balReste(q), duree = Number(B.duree) || 90;
      h += '<p class="qq"><span>⚽ But' + (q.minute ? ' · ' + esc(q.minute) : '') + '</span>' + esc(q.question) + '</p>' +
        q.options.map(function (o, i) { return '<button type="button" class="cd-balop' + (rep === i ? ' is-on' : '') + '" data-a="balrep" data-i="' + i + '"' + (balOuvert(q) && rep == null ? '' : ' disabled') + '>' + esc(o) + (rep === i ? ' <i>✓ ma réponse</i>' : '') + '</button>'; }).join('');
      if (balOuvert(q)) h += '<div class="tm"><i class="cd-bal-bar" style="width:' + Math.min(100, reste * 100 / duree) + '%"></i></div><small class="cd-bal-t">' + (rep != null ? 'Réponse enregistrée · tirage au sort parmi les bonnes réponses dans ' : 'Encore ') + '<b>' + mmss(reste) + '</b>' + (rep != null ? '' : ' pour répondre') + '</small>' +
        (!connecte() && !S.apercu ? '<div class="lg"><span>Un compte gratuit suffit pour jouer.</span><button type="button" class="cd-b is-or sm" data-a="connexion">Se connecter</button></div>' : '');
      else h += '<small class="cd-bal-t">Temps écoulé · tirage au sort en cours…' + (rep != null ? ' Votre réponse est bien enregistrée.' : '') + '</small>';
    } else if (q && q.tire) {
      var bon = q.options[q.bonne];
      h += S.ballonGain[q.id] ? '<p class="gg">🏆 <b>Vous</b> gagnez le ballon du but de ' + esc(bon) + (q.minute ? ' (' + esc(q.minute) + ')' : '') + '.</p>' : q.gagnant ? '<p class="gg">🏆 <b>' + esc(q.gagnant) + '</b> gagne le ballon du but de ' + esc(bon) + (q.minute ? ' (' + esc(q.minute) + ')' : '') + '.</p>' : '<p class="gg">Personne n’a trouvé ' + esc(bon) + ' cette fois. Prochaine chance au prochain but !</p>';
      if (S.ballonGain[q.id]) h += '<div class="moi">🎉 C’est vous ! L’équipe Casa Besports vous contacte pour la remise. ' + esc(B.retrait || BAL_RETRAIT) + '.</div>';
      h += '<small class="cd-bal-t">À chaque but, une nouvelle question et un nouveau tirage.</small>';
    } else h += '<p class="qq" style="font-weight:600">À chaque but, la question « Qui a marqué ? » s’affiche ici pendant ' + (Number(B.duree) || 90) + ' secondes. Répondez juste : un gagnant est tiré au sort et repart avec le ballon.</p>';
    var g = (B.gagnants || []).filter(function (x) { return !q || x.q !== q.id; });
    if (g.length) h += '<div class="dj"><span class="k">Déjà gagnés ce match</span>' + g.map(function (x) { return '<span>⚽ ' + esc(x.minute || '') + ' · ' + esc(x.pseudo) + '</span>'; }).join('') + '</div>';
    return h + '<details><summary>Gratuit, sans obligation d’achat · Règlement du jeu</summary>' + reglementBallon() + '</details></div>';
  }
  // Rappel sur l'image (visible aussi en plein écran) : un toucher ouvre la question dans la tribune
  function rendreBallonScene() {
    var z = root && $('.cd-balsc'); if (!z) return; var q = balQ();
    if (!balOuvert(q)) { if (z.innerHTML) z.innerHTML = ''; return; }
    var rep = S.ballonRep[q.id] != null, t = mmss(balReste(q));
    var el = z.querySelector('b'); if (el && z.getAttribute('data-q') === q.id + rep) { el.textContent = t; return; }
    z.setAttribute('data-q', q.id + rep);
    z.innerHTML = '<button type="button" class="cd-bq" data-a="balvoir"><span class="ic">⚽</span><span>' + (rep ? 'Réponse enregistrée · tirage dans' : 'Ballon à gagner · qui a marqué ?') + '</span><b>' + t + '</b></button>';
  }
  function majBallonTemps() {
    var q = balQ(); if (!q) return;
    var ouvert = balOuvert(q), cle = q.id + ':' + ouvert;
    if (S.balCle !== cle) { if (ouvert && S.balCle) S.balHaut = true; S.balCle = cle; if (S.onglet === 'tribune') rendreTribune(); else if (S.onglet === 'regie' && S.regieVue === 'ballon') rendrePanneau(); }
    rendreBallonScene();
    if (!ouvert) return;
    var r = balReste(q), duree = Number(ballon().duree) || 90;
    root.querySelectorAll('.cd-bal-t b').forEach(function (b) { b.textContent = mmss(r); });
    root.querySelectorAll('.cd-bal-bar').forEach(function (b) { b.style.width = Math.min(100, r * 100 / duree) + '%'; });
  }
  function repondreBallon(n) {
    var q = balQ(); if (!balOuvert(q)) return say('Temps écoulé pour cette question');
    if (S.ballonRep[q.id] != null) return;
    if (!S.apercu && !connecte()) { say('Connectez-vous (compte gratuit) pour participer'); return; }
    var fin = function () { S.ballonRep[q.id] = n; ls('cd-bal-' + q.id, String(n)); rendreTribune(); rendreBallonScene(); say('Réponse enregistrée. Bonne chance !'); };
    if (S.apercu) return fin();
    rpc('ballon_repondre', { d: S.id, q: q.id, c: n }).then(fin).catch(function (e) { if (/déjà répondu/i.test(String(e && e.message || e))) { S.ballonRep[q.id] = -1; rendreTribune(); } say(errTxt(e)); });
  }
  // Le gagnant voit tout de suite que c'est lui (la base ne lui montre que sa propre ligne)
  function verifierGain() {
    var q = balQ(); if (!q || !q.tire || !q.gagnant || S.ballonGain[q.id] != null) return;
    if (S.apercu) { S.ballonGain[q.id] = q.gagnant === 'Vous'; return; }
    if (!connecte()) return;
    S.ballonGain[q.id] = false;
    db(function (c) { return c.from('directs_ballon_gagnants').select('id').eq('direct_id', S.id).eq('question', q.id).limit(1); })
      .then(function (r) { if (r && r.length) { S.ballonGain[q.id] = true; bandeau('Ballon du buteur', 'Bravo, vous avez gagné le ballon ! L’équipe Casa Besports vous contacte.'); rendreTribune(); } }).catch(function () {});
  }
  function ballonChange(avant, apres) {
    var a = (avant || {}).q || {}, n = (apres || {}).q || {};
    if (n.id && n.id === a.id && n.tire && !a.tire) bandeau('Ballon du buteur', n.gagnant ? 'Gagné par ' + n.gagnant + ' · félicitations !' : 'Pas de bonne réponse : le ballon reste en jeu au prochain but.');
    if (n.id && n.id !== a.id && balOuvert(n)) bandeau('Ballon à gagner', 'Qui a marqué ? Répondez dans la tribune pour tenter de gagner le ballon.');
    verifierGain();
  }
  // ----- la régie du jeu
  function compterBallon() {
    var q = balQ(); if (!q) return Promise.resolve();
    if (S.apercu) { S.ballonN = { tous: 27 + Object.keys(S.ballonRep).length, bons: 19 }; return Promise.resolve(); }
    return rpc('ballon_participants', { d: S.id, q: q.id }).then(function (r) { var x = (r || [])[0] || {}; S.ballonN = { tous: Number(x.tous) || 0, bons: x.bons == null ? null : Number(x.bons) }; }).catch(function () {});
  }
  function chargerGagnants() {
    if (S.apercu) { S.ballonListe = (ballon().gagnants || []).map(function (g, i) { return { id: i + 1, pseudo: g.pseudo, joueur: g.joueur, minute: g.minute, email: '', remis: false }; }); return Promise.resolve(); }
    return rpc('ballon_gagnants', { d: S.id }).then(function (r) { S.ballonListe = r || []; }).catch(function (e) { S.ballonListe = []; say(errTxt(e)); });
  }
  function vueRegieBallon() {
    var B = ballon(), q = balQ(), P = pubs(), optC = [['', 'Casa Besports (aucun partenaire)']].concat((P.campagnes || []).map(function (c) { return [c.id, c.nom]; }));
    var buts = S.evts.filter(function (e) { return e.type === 'but' && e.joueur; }).slice().reverse();
    if (!S.balLu) { S.balLu = true; Promise.all([compterBallon(), chargerGagnants()]).then(function () { if (S.regieVue === 'ballon') rendrePanneauForce(); }); }
    var h = '<section class="cd-rgcard"><h5>Le jeu</h5><label style="display:flex;gap:.5rem;align-items:center"><input type="checkbox" data-f="bactif" style="width:auto"' + (B.actif ? ' checked' : '') + '> Faire gagner le ballon du but pendant ce match</label>' +
      '<label>Ballon offert par (partenaire du direct, onglet Partenaires)</label><select data-f="bpart">' + opt(optC, B.partenaire || '') + '</select>' +
      '<label>Le lot</label><input data-f="blot" maxlength="120" value="' + esc(B.lot || BAL_LOT) + '">' +
      '<label>Remise du lot</label><input data-f="bretrait" maxlength="160" value="' + esc(B.retrait || BAL_RETRAIT) + '">' +
      '<label>Temps pour répondre</label><select data-f="bduree">' + opt([['60', '60 secondes'], ['90', '90 secondes'], ['120', '2 minutes'], ['180', '3 minutes']], String(B.duree || 90)) + '</select>' +
      '<div class="cd-row" style="margin-top:.7rem"><button type="button" class="cd-b is-or" data-a="balreg">Enregistrer</button></div>' +
      '<p class="cd-hint">Jeu actif : à chaque « + BUT » avec le nom du buteur, la question « Qui a marqué ? » part toute seule avec 3 choix tirés des compositions.</p></section>';
    h += '<section class="cd-rgcard"><h5>Question en cours</h5>';
    if (q) {
      var ouvert = balOuvert(q), n = S.ballonN || {};
      h += '<p style="margin:0 0 .4rem;font-weight:700">' + esc(q.question) + (q.minute ? ' <small>(' + esc(q.minute) + ')</small>' : '') + '</p><div class="cd-balrg">' + q.options.map(function (o, i) { return '<span class="' + (i === q.bonne ? 'is-bon' : '') + '">' + (i === q.bonne ? '✓ ' : '') + esc(o) + '</span>'; }).join('') + '</div>' +
        '<p style="margin:.5rem 0;font-size:13.5px">' + (ouvert ? '<span class="cd-onair is-air" style="margin-right:.4rem"><i></i>Ouverte</span>reste <span class="cd-bal-t"><b>' + mmss(balReste(q)) + '</b></span>' : q.tire ? '🏆 Tirage fait : ' + (q.gagnant ? '<b>' + esc(q.gagnant) + '</b>' : 'aucune bonne réponse') : 'Fermée · prête pour le tirage') +
        ' · ' + (n.tous != null ? n.tous + ' réponse' + (n.tous > 1 ? 's' : '') + (n.bons != null ? ', dont ' + n.bons + ' bonne' + (n.bons > 1 ? 's' : '') : '') : '…') + ' <button type="button" class="cd-b sm" data-a="balcompte">Actualiser</button></p>' +
        (S.ballonTirage && S.ballonTirage.q === q.id && S.ballonTirage.email ? '<p class="cd-hint" style="margin:.2rem 0 .5rem">Contact du gagnant (visible par la régie seulement) : <a href="mailto:' + esc(S.ballonTirage.email) + '">' + esc(S.ballonTirage.email) + '</a></p>' : '') +
        '<div class="cd-row">' + (ouvert ? '<button type="button" class="cd-b" data-a="balclore">Clore maintenant</button>' : '') + (!q.tire ? '<button type="button" class="cd-b is-or" data-a="baltirer"' + (ouvert ? ' disabled title="Attendez la fin du temps"' : '') + '>🎲 Tirer au sort le gagnant</button>' : '') +
        '<button type="button" class="cd-b is-dan" data-a="balretirer">Retirer</button></div>';
    } else h += '<p class="cd-hint" style="margin:0">' + (B.actif ? 'Aucune question pour l’instant : elle partira au prochain but.' : 'Activez le jeu ci-dessus pour proposer la question à chaque but.') + '</p>';
    h += '</section><section class="cd-rgcard"><h5>Lancer à la main</h5>' + (buts.length ? '<label>But</label><select data-f="bbut">' + opt(buts.map(function (e) { return [e.id, (e.minute ? e.minute + ' · ' : '') + e.joueur + ' (' + (S.d[e.equipe + '_court'] || S.d[e.equipe + '_nom'] || '') + ')']; }), '') + '</select>' +
      '<label>Choix proposés (facultatif) : un par ligne, la bonne réponse en premier</label><textarea data-f="bchoix" rows="3" placeholder="Laissez vide pour 3 choix automatiques"></textarea>' +
      '<div class="cd-row" style="margin-top:.6rem"><button type="button" class="cd-b is-or" data-a="balmain">Lancer la question</button></div>' : '<p class="cd-hint" style="margin:0">Les buts avec un buteur apparaîtront ici.</p>') + '</section>';
    var L = S.ballonListe;
    h += '<section class="cd-rgcard"><h5>Gagnants du match</h5>' + (!L ? '<p class="cd-hint">Chargement…</p>' : !L.length ? '<p class="cd-hint" style="margin:0">Aucun gagnant pour l’instant.</p>' : '<div class="cd-lst">' + L.map(function (g) {
      return '<div class="cd-balg"><span><b>' + esc(g.pseudo || 'Gagnant') + '</b><br><small>' + esc((g.minute ? g.minute + ' · ' : '') + 'but de ' + (g.joueur || '')) + (g.email ? ' · <a href="mailto:' + esc(g.email) + '">' + esc(g.email) + '</a>' : '') + '</small></span><button type="button" class="cd-b sm' + (g.remis ? ' is-on' : '') + '" data-a="balremis" data-id="' + esc(g.id) + '">' + (g.remis ? '✓ Remis' : 'Marquer remis') + '</button></div>';
    }).join('') + '</div>') + '<p class="cd-hint">Contactez le gagnant par e-mail, puis remettez le ballon (avec un parent pour un mineur). Pas de photo publiée sans son accord.</p></section>' +
      '<section class="cd-rgcard"><h5>Règlement affiché aux spectateurs</h5><details><summary class="cd-hint" style="cursor:pointer">Lire le règlement</summary>' + reglementBallon() + '</details><p class="cd-hint">Le jeu reste gratuit : un compte gratuit suffit, jamais d’abonnement obligatoire (sinon c’est une loterie interdite). Le club doit être d’accord pour le ballon.</p></section>';
    return h;
  }
  function actionBallon(a, el) {
    var B = JSON.parse(JSON.stringify(ballon())), q = B.q;
    if (a === 'balreg') {
      B.actif = !!v('bactif'); B.partenaire = v('bpart') || null; B.lot = v('blot').trim() || BAL_LOT; B.retrait = v('bretrait').trim() || BAL_RETRAIT; B.duree = Number(v('bduree')) || 90;
      return ecrire({ ballon: B }).then(function () { say(B.actif ? 'Ballon du buteur activé' : 'Ballon du buteur désactivé'); rendrePanneauForce(); });
    }
    if (a === 'balcompte') return Promise.all([compterBallon(), chargerGagnants()]).then(rendrePanneauForce);
    if (a === 'balmain') {
      if (!B.actif) return say('Activez d’abord le jeu');
      if (q && !q.tire && !confirm('Une question n’a pas encore été tirée au sort. La remplacer ?')) return;
      var e = S.evts.filter(function (x) { return String(x.id) === String(v('bbut')); })[0]; if (!e) return say('Choisissez un but');
      var l = v('bchoix').split('\n').map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 4), ch;
      if (l.length) { if (l.length < 2) return say('Au moins 2 choix'); var ops = melanger(l); ch = { options: ops, bonne: ops.indexOf(l[0]) }; }
      else { ch = balChoix(e); if (!ch) return say('Pas assez de joueurs dans les compositions : écrivez les choix'); }
      return balLancer(e, ch).then(rendrePanneauForce);
    }
    if (!q) return;
    if (a === 'balclore') { B.q.ouvert = false; B.q.fin = new Date().toISOString(); return ecrire({ ballon: B }).then(rendrePanneauForce); }
    if (a === 'balretirer') { if (!confirm('Retirer cette question ? Les réponses ne seront pas tirées au sort.')) return; B.q = null; return ecrire({ ballon: B }).then(rendrePanneauForce); }
    if (a === 'baltirer') {
      if (balOuvert(q)) return say('Attendez la fin du temps');
      if (S.apercu) {
        var moi = S.ballonRep[q.id] === q.bonne, pseudo = moi ? 'Vous' : ['Lena M.', 'Tom R.', 'Nina L.', 'Jules P.'][Math.floor(Math.random() * 4)];
        B.q.ouvert = false; B.q.tire = true; B.q.gagnant = pseudo; B.gagnants = (B.gagnants || []).concat([{ q: q.id, pseudo: pseudo, minute: q.minute, joueur: q.options[q.bonne] }]);
        S.ballonTirage = { q: q.id, email: '' }; S.balLu = false; return ecrire({ ballon: B }).then(rendrePanneauForce);
      }
      return rpc('ballon_tirer', { d: S.id, q: q.id }).then(function (r) {
        var x = (r || [])[0] || {}; S.ballonTirage = { q: q.id, email: x.email || '' };
        say(x.pseudo ? 'Gagnant : ' + x.pseudo + ' (' + x.bonnes + ' bonne' + (x.bonnes > 1 ? 's' : '') + ' réponse' + (x.bonnes > 1 ? 's' : '') + ' sur ' + x.reponses + ')' : 'Aucune bonne réponse (' + (x.reponses || 0) + ' réponse' + (x.reponses > 1 ? 's' : '') + ')');
        return db(function (c) { return c.from('directs').select('*').eq('id', S.id).maybeSingle(); });
      }).then(function (d) { if (d) majMatch(d); S.balLu = false; rendrePanneauForce(); }).catch(function (e) { say(errTxt(e)); });
    }
    if (a === 'balremis') {
      var id = el.getAttribute('data-id'), g = (S.ballonListe || []).filter(function (x) { return String(x.id) === String(id); })[0]; if (!g) return;
      if (S.apercu) { g.remis = !g.remis; return rendrePanneauForce(); }
      return rpc('ballon_remis', { g: Number(id), r: !g.remis }).then(function () { g.remis = !g.remis; rendrePanneauForce(); }).catch(function (e) { say(errTxt(e)); });
    }
  }

  // ---------------------------------------------------------------- réactions, annonces
  var dernierEnvoi = 0, rafale = 0;
  function voler(e, cote) {
    var fx = $('.cd-fx'); if (!fx || fx.childElementCount > 40) return;
    var s = document.createElement('span'); s.className = 'cd-fly'; s.textContent = e;
    var base = cote === 'dom' ? 8 + Math.random() * 30 : cote === 'ext' ? 62 + Math.random() * 30 : 20 + Math.random() * 60;
    s.style.left = base + '%'; s.style.setProperty('--dx', (Math.random() * 80 - 40) + 'px'); s.style.animationDuration = (2.6 + Math.random() * 1.4) + 's';
    fx.appendChild(s); setTimeout(function () { s.remove(); }, 4200);
  }
  function recevoirReaction(p) { if (!p || REACTIONS.indexOf(p.e) < 0) return; S.reac.push({ t: Date.now(), c: p.c }); voler(p.e, p.c); majFerveur(); }
  function reagir(e) {
    var t = Date.now(); if (t - dernierEnvoi < 1000) rafale++; else rafale = 0; dernierEnvoi = t;
    voler(e, S.camp); S.reac.push({ t: t, c: S.camp }); majFerveur();
    if (rafale > 5) return;   // pas plus de 5 envois par seconde vers les autres
    if (canal) try { canal.send({ type: 'broadcast', event: 'r', payload: { e: e, c: S.camp } }); } catch (er) {}
  }
  function annoncer(e) {
    if (e.type === 'but') {
      var fx = $('.cd-stage'); var g = document.createElement('div'); g.className = 'cd-goal'; g.innerHTML = '<b>BUT !</b>' + sponsorBut() + (ballon().actif ? '<small class="cd-goal-bal">⚽ Le ballon est à gagner : répondez dans la tribune</small>' : ''); fx.appendChild(g); setTimeout(function () { g.remove(); }, 3700);
      for (var i = 0; i < 14; i++) setTimeout(function () { voler(['⚽', '🔥', '🎉', '👏'][Math.floor(Math.random() * 4)], e.equipe); }, i * 90);
      bandeau('But · ' + (e.minute || ''), (e.joueur || 'But') + ' (' + (S.d[e.equipe + '_nom'] || '') + ')' + (e.joueur2 ? ', passe de ' + e.joueur2 : '') + ' · ' + S.d.score_dom + '-' + S.d.score_ext);
    } else if (e.type === 'info') bandeau('Casa Besports', e.texte);
    else if (e.type === 'changement') bandeau('Changement · ' + (e.minute || ''), '↑ ' + (e.joueur2 || '') + '  ↓ ' + (e.joueur || '') + (e.equipe ? ' (' + S.d[e.equipe + '_nom'] + ')' : ''));
    else if (e.type === 'carton_rouge' || e.type === 'carton_jaune') bandeau(EVT[e.type][1] + ' · ' + (e.minute || ''), (e.joueur || '') + (e.equipe ? ' (' + S.d[e.equipe + '_nom'] + ')' : ''));
  }
  function bandeau(k, x) {
    var b = $('.cd-info'); if (!b) return;
    b.querySelector('.k').textContent = k; b.querySelector('.x').textContent = x; b.classList.add('is-on');
    clearTimeout(S.infoT); S.infoT = setTimeout(function () { b.classList.remove('is-on'); }, 8000);
  }

  // ---------------------------------------------------------------- tribune : écrire, voter, modérer
  function envoyer() {
    var i = $('.cd-input input'); if (!i) return; var t = i.value.trim(); if (!t) return;
    i.value = ''; S.emojis = false; var pk = $('.cd-emopick'); if (pk) pk.remove();
    if (S.apercu) { ajouterMessage({ id: Date.now(), pseudo: 'Vous', camp: S.camp, texte: t, cree_le: new Date().toISOString() }); return; }
    db(function (c) { return c.from('directs_messages').insert({ direct_id: S.id, texte: t, camp: S.camp }).select('*'); })
      .then(function (r) { if (r && r[0]) ajouterMessage(r[0]); })
      .catch(function (e) { i.value = t; say(errTxt(e)); });
  }
  function voter(n) {
    var sd = S.d.sondage; if (!sd || !sd.ouvert) return;
    if (S.apercu) { if (S.monVote != null) S.votes[S.monVote]--; S.votes[n] = (S.votes[n] || 0) + 1; S.monVote = n; rendreTribune(); return; }
    if (!connecte()) { say('Connectez-vous pour voter'); return; }
    rpc('direct_voter', { d: S.id, s: sd.id, c: n }).then(function () { S.monVote = n; ls('cd-vote-' + sd.id, String(n)); return chargerVotes(); }).then(function () { if (canal) try { canal.send({ type: 'broadcast', event: 'v', payload: {} }); } catch (e) {} }).catch(function (e) { say(errTxt(e)); });
  }

  // ---------------------------------------------------------------- clics
  function clic(e) {
    var b = e.target.closest('[data-a]'); if (!b || !root.contains(b)) { if (S.qualiteMenu && !e.target.closest('.cd-qmenu')) { S.qualiteMenu = false; rendreControles(); } return; }
    var a = b.getAttribute('data-a'), vd = S.ctrl && S.ctrl.video;
    if (a === 'fermer') return fermer();
    if (a === 'mini') return modeMini(true);
    if (a === 'page') return modeMini(false);
    if (a === 'fs') return basculerFs();
    if (a === 'volet') { root.classList.toggle('is-volet'); return; }
    if (a === 'pip') return pip();
    if (a === 'cast') return caster();
    if (a === 'pubclic') { var cp = camp(b.getAttribute('data-id')), lp = lienPub(cp); if (lp) { compterPub(cp.id, 'clic'); window.open(lp, '_blank', 'noopener'); } return; }
    if (a === 'castStop') return finCast(true);
    if (a === 'lecture' && vd) { if (vd.paused) vd.play().catch(function () {}); else vd.pause(); return; }
    if ((a === 'son' || a === 'son2') && vd) { vd.muted = !vd.muted; S.son = !vd.muted; if (vd.paused) vd.play().catch(function () {}); rendreControles(); return; }
    if (a === 'direct' && S.ctrl) { S.ctrl.versDirect(); setTimeout(rendreControles, 600); return; }
    if (a === 'qualite') { S.qualiteMenu = !S.qualiteMenu; rendreControles(); return; }
    if (a === 'q') { var q = b.getAttribute('data-q'); ls('cd-qualite', q); S.ctrl.choisir(q === 'auto' || q === 'max' ? q : Number(b.getAttribute('data-i'))); S.qualiteMenu = false; rendreControles(); setTimeout(rendreBug, 1500); return; }
    if (a === 'reac') return reagir(b.getAttribute('data-e'));
    if (a === 'camp') { S.camp = S.camp === b.getAttribute('data-c') ? null : b.getAttribute('data-c'); ls('cd-camp-' + S.id, S.camp || ''); rendreReactions(); return; }
    if (a === 'onglet') { S.onglet = b.getAttribute('data-o'); if (S.onglet === 'tribune') { S.nonLus = 0; rendreTribune._fait = false; } rendreOnglets(); rendrePanneau(); rendreSaisie(); if (S.onglet === 'regie') majDetection(); return; }
    if (a === 'cote') { S.compoCote = b.getAttribute('data-c'); rendrePanneau(); return; }
    if (a === 'voter') return voter(Number(b.getAttribute('data-i')));
    if (a === 'envoyer') return envoyer();
    if (a === 'emojis') {
      var z = $('.cd-input'), pk = z.querySelector('.cd-emopick'); if (pk) { pk.remove(); return; }
      pk = document.createElement('div'); pk.className = 'cd-emopick'; pk.innerHTML = EMOJIS.map(function (x) { return '<button type="button" data-a="emo" data-e="' + x + '">' + x + '</button>'; }).join(''); z.appendChild(pk); return;
    }
    if (a === 'sugg') { var si = $('.cd-input input'); if (si) { si.value = b.getAttribute('data-t'); si.focus(); } else if (!connecte() && !S.apercu) say('Connectez-vous pour écrire dans la tribune'); return; }
    if (a === 'emo') { var inp = $('.cd-input input'); if (inp) { inp.value += b.getAttribute('data-e'); inp.focus(); } return; }
    if (a === 'connexion') { modeMini(true); if (ctxApp.connect) ctxApp.connect(); return; }
    if (a === 'offres') { modeMini(true); if (ctxApp.offres) ctxApp.offres(); return; }
    if (a === 'fichepart') { modeMini(true); if (app && app.go) app.go('partners', { partnerId: b.getAttribute('data-id') }); return; }
    if (a === 'partager') {
      var url = (typeof cbSiteUrl === 'function' ? cbSiteUrl() : location.origin + '/') + '?direct=' + encodeURIComponent(S.id), d = S.d;
      var titre = d.dom_nom + ' – ' + d.ext_nom + ' en direct sur BE+';
      if (navigator.share) navigator.share({ title: titre, url: url }).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { say('Lien du direct copié'); });
      return;
    }
    if (a === 'regie') { if (!admin()) return; S.regie = !S.regie; S.onglet = S.regie ? 'regie' : 'tribune'; rendreTout(); if (S.regie) majDetection(); return; }
    if (a === 'rgvue') { if (!admin()) return; S.regieVue = b.getAttribute('data-v'); rendrePanneauForce(); majDetection(); return; }
    if (a === 'masquer') { if (!admin()) return; var id = Number(b.getAttribute('data-id')), m = S.msgs.filter(function (x) { return x.id === id; })[0]; if (!m) return; db(function (c) { return c.from('directs_messages').update({ masque: !m.masque }).eq('id', id); }).then(function () { m.masque = !m.masque; rendreTribune(); }).catch(function (er) { say(errTxt(er)); }); return; }
    if (a === 'supEvt') { if (!admin()) return; var eid = Number(b.getAttribute('data-id')); if (!confirm('Retirer cet événement du fil ?')) return; db(function (c) { return c.from('directs_evenements').delete().eq('id', eid); }).then(function () { S.evts = S.evts.filter(function (x) { return x.id !== eid; }); rendreTout(); }).catch(function (er) { say(errTxt(er)); }); return; }
    if (a === 'balrep') return repondreBallon(Number(b.getAttribute('data-i')));
    if (a === 'balvoir') { S.onglet = 'tribune'; S.nonLus = 0; if (S.fs) root.classList.add('is-volet'); rendreOnglets(); rendrePanneau(); rendreSaisie(); var bz = $('.cd-bal'); if (bz) { $('.cd-pane').scrollTop = 0; if (!S.fs && window.innerWidth < 900) bz.scrollIntoView({ behavior: 'smooth', block: 'center' }); } return; }
    if (admin()) { if (/^pub/.test(a)) actionPub(a, b); else if (/^bal/.test(a)) actionBallon(a, b); else actionRegie(a, b); }
  }

  // ---------------------------------------------------------------- ouvrir, fermer
  function ouvrir(id, o) {
    o = o || {};
    if (root && S && S.id === id) { modeMini(false); if (o.regie && admin()) { S.regie = true; S.onglet = 'regie'; if (o.vue) S.regieVue = o.vue; rendreTout(); } return; }
    if (root) fermer(true);
    S = etatVierge(); S.id = id; S.apercu = id === 'apercu' || !C();
    if (S.apercu && id !== 'apercu') S.id = 'apercu';
    S.camp = ls('cd-camp-' + S.id) || null;
    S.regie = !!(o.regie && admin()); if (S.regie) { S.onglet = 'regie'; S.regieVue = o.vue || 'match'; }
    construire(); document.documentElement.style.overflow = 'hidden';
    var lancer = function () {
      if (!S) return;
      if (S.d && S.d.sondage && !S.apercu) { var mv = ls('cd-vote-' + S.d.sondage.id); if (mv != null && mv !== '') S.monVote = Number(mv); }
      var bq = S.d && S.d.ballon && S.d.ballon.q; if (bq && !S.apercu) { var br = ls('cd-bal-' + bq.id); if (br != null && br !== '') S.ballonRep[bq.id] = Number(br); } verifierGain();
      rendreTout(); lancerLecteur(); ecouter();
      clearInterval(tic); tic = setInterval(function () { if (!S || !S.d) return; rendrePub(); majBallonTemps(); if (S.onglet === 'tribune' && pubs().offre && Date.now() % 30000 < 1000) rendreTribune(); root.querySelectorAll('.cd-chrono').forEach(function (el) { el.textContent = chrono(S.d); }); var c2 = $('.cd-chrono2'); if (c2 && S.d.statut === 'en_direct') c2.textContent = (S.d.periode ? S.d.periode + ' · ' : '') + chrono(S.d); if (Date.now() % 5000 < 1000) { majFerveur(); if (S.ctrl && S.ctrl.auDirect) rendreControles(); } }, 1000);
    };
    if (S.apercu) {
      var A = apercuDonnees(); S.d = A.d; S.src = A.src; S.evts = A.evts; S.msgs = A.msgs; S.votes = A.votes;
      S.evts.forEach(function (e) { S.vus['e' + e.id] = 1; });
      try { bc = new BroadcastChannel('cd-apercu'); bc.onmessage = function (m) { if (!m.data) return; var nv = m.data.evts || []; var neufs = nv.filter(function (e) { return !S.vus['e' + e.id]; }); S.evts = nv; neufs.forEach(function (e) { S.vus['e' + e.id] = 1; annoncer(e); }); var srcCh = JSON.stringify(m.data.src) !== JSON.stringify(S.src); S.d = m.data.d; S.src = m.data.src; rendreTout(); if (srcCh) lancerLecteur(); }; } catch (e) {}
      lancer(); apercuAnimer();
      if (!o.regie) setTimeout(function () { if (S && S.apercu) bandeau('Aperçu', 'Score et tribune fictifs : voici à quoi ressemblera le Direct BE+.'); }, 1200);
      return;
    }
    S.d = { dom_nom: '…', ext_nom: '…', score_dom: 0, score_ext: 0, statut: 'a_venir', stats: {}, compo: {} };
    rendreTout();
    charger(id).then(lancer).catch(function (e) {
      $('.cd-poster').hidden = false; $('.cd-poster').innerHTML = '<h3>Direct indisponible</h3><p>' + esc(errTxt(e)) + '</p>';
    });
  }
  function fermer(silence) {
    if (!root) return;
    if (S && S.fs) quitterFs();
    if (castSession) finCast(true);
    if (S && S.ctrl) try { S.ctrl.detruire(); } catch (e) {}
    if (S && S.verrou) try { S.verrou.release(); } catch (e) {}
    clearInterval(tic); clearInterval(demoT); clearInterval(ecouter._t); clearTimeout(lancerLecteur._t);
    if (canal) { try { canal.unsubscribe(); } catch (e) {} canal = null; }
    if (bc) { try { bc.close(); } catch (e) {} bc = null; }
    try { if (document.pictureInPictureElement) document.exitPictureInPicture(); } catch (e) {}
    root.remove(); root = null; S = null; document.documentElement.style.overflow = '';
    try { if ('mediaSession' in navigator) navigator.mediaSession.metadata = null; } catch (e) {}
    if (!silence && /[?&]direct=/.test(location.search)) try { var u = new URL(location.href); u.searchParams.delete('direct'); u.searchParams.delete('regie'); history.replaceState(history.state, '', u.pathname + (u.search || '') + u.hash); } catch (e) {}
    if (app) app.setState({ cdTick: Date.now() });
  }

  // ---------------------------------------------------------------- rubrique Vidéos (bandeau « Le Direct BE+ »)
  function vals(a, o) {
    app = a; o = o || {}; ctxApp = o;
    var A = C(); if (A && (!liste || Date.now() - listeT > 60000)) chargerListe();
    var l = (liste || []).filter(function (x) { return x.publie || o.isAdmin && o.isAdmin(); });
    var carte = function (x) {
      var live = x.statut === 'en_direct' || x.statut === 'pause';
      return { id: x.id, dom: x.dom_nom, ext: x.ext_nom, domC: initiales(x.dom_court || x.dom_nom), extC: initiales(x.ext_court || x.ext_nom), score: x.statut === 'a_venir' ? 'VS' : x.score_dom + ' – ' + x.score_ext,
        etat: live ? (x.statut === 'pause' ? (x.periode || 'Pause') : 'En direct · ' + chrono(x)) : x.statut === 'termine' ? 'Terminé' + (x.replay ? ' · replay' : '') : quand(x.debut_prevu) || 'Bientôt',
        comp: x.competition || '', isLive: live, brouillon: !x.publie, img: urlOk(x.affiche) ? x.affiche : 'assets/direct/apercu/affiche.jpg', open: function () { ouvrir(x.id); } };
    };
    var enDirect = l.filter(function (x) { return x.statut === 'en_direct' || x.statut === 'pause'; }).map(carte);
    var prochains = l.filter(function (x) { return x.statut === 'a_venir'; }).slice(0, 4).map(carte);
    var termines = l.filter(function (x) { return x.statut === 'termine'; }).slice(-3).reverse().map(carte);
    var ad = !!(o.isAdmin && o.isAdmin());
    return { enDirect: enDirect, hasLive: !!enDirect.length, prochains: prochains, hasProchains: !!prochains.length, termines: termines, hasTermines: !!termines.length,
      vide: !enDirect.length && !prochains.length && !termines.length, isAdmin: ad,
      regie: function () { ouvrirRegie(); }, apercu: function () { ouvrir('apercu'); } };
  }
  function ouvrirRegie() {
    if (!admin()) return;
    if (!C()) return ouvrir('apercu', { regie: true });
    chargerListe(true).then(function (l) {
      var cur = (l || []).filter(function (x) { return x.statut === 'en_direct' || x.statut === 'pause'; })[0] || (l || []).filter(function (x) { return x.statut === 'a_venir'; })[0] || (l || [])[0];
      if (cur) ouvrir(cur.id, { regie: true });
      else db(function (c) { return c.from('directs').insert({ titre: '', publie: false, statut: 'a_venir' }).select('id'); }).then(function (r) { ouvrir(r[0].id, { regie: true, vue: 'reglages' }); }).catch(function (e) { alert(errTxt(e)); });
    });
  }

  window.CasaDirect = {
    ouvrir: ouvrir, fermer: fermer, regie: ouvrirRegie, vals: vals, liste: chargerListe,
    adaptateurs: { ajouter: ajouter, detecter: detecter, liste: function () { return ADAPT.slice(); } },
    // Contexte de l'application (admin, connexion) : posé par js/app.js
    contexte: function (o) { ctxApp = Object.assign({}, ctxApp, o || {}); },
    _etat: function () { return S; },
    // Pour le multi-écran (js/chaines.js) : la source d'un direct (droits vérifiés par la base), le chrono et la vidéo d'aperçu
    source: function (id) {
      if (id === 'apercu' || !C()) return Promise.resolve({ url: APERCU_VIDEO, type: '', acces: null });
      return rpc('direct_source', { d: id }).then(function (r) { var s = (r || [])[0] || {}; return s.autorise === false ? { url: '', acces: s.raison || 'abonnes' } : { url: s.principale || s.secours || '', secours: s.secours || '', type: s.type || '', acces: null }; });
    },
    chrono: chrono, statuts: STATUTS, apercuVideo: APERCU_VIDEO, connecte: connecte
  };
  // Lien direct : ?direct=<identifiant> (ou ?direct=apercu), ?regie=1 pour la régie
  window.addEventListener('load', function () {
    try { var q = new URLSearchParams(location.search), id = q.get('direct'); if (id && (/^[0-9a-f-]{36}$/i.test(id) || id === 'apercu')) setTimeout(function () { ouvrir(id, { regie: q.get('regie') === '1' }); }, 700); } catch (e) {}
  });
})();
