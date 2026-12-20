/* BE+ mobile portrait reader. Enlarging and reducing never moves, clones or replays the video. */
(function () {
  'use strict';
  var query = window.matchMedia && window.matchMedia('(max-width:767px) and (pointer:coarse), (max-height:500px) and (pointer:coarse)');
  var app = document.getElementById('app');
  if (!app || !query) return;
  var players = new Map(), expanded = null;

  function setButton(item, fullscreen) {
    var button = item.button;
    button.hidden = !item.portrait;
    button.setAttribute('aria-label', fullscreen ? 'Réduire le lecteur vidéo' : 'Agrandir le lecteur vidéo');
    button.setAttribute('aria-expanded', String(fullscreen));
    button.title = button.getAttribute('aria-label');
  }
  function markInert(stage) {
    var nodes = [], at = stage;
    if (!window.HTMLElement || !('inert' in HTMLElement.prototype)) return nodes;
    for (; at.parentElement && at !== document.body; at = at.parentElement) {
      Array.prototype.forEach.call(at.parentElement.children, function (child) {
        if (child === at || !(child instanceof HTMLElement) || child.inert) return;
        child.inert = true; nodes.push(child);
      });
    }
    return nodes;
  }
  function focus(item, el) {
    if (el && el.isConnected && !el.hidden) {
      try { el.focus({ preventScroll: true }); } catch (_) { el.focus(); }
    }
  }
  function open(item) {
    if (!item.portrait || !item.stage.isConnected || expanded === item) return;
    if (expanded) reduce(expanded, false);
    expanded = item; item.opened = true;
    item.stage.classList.add('is-be-story-expanded');
    item.stage.setAttribute('role', 'dialog');
    item.stage.setAttribute('aria-modal', 'true');
    item.stage.setAttribute('aria-label', 'Lecteur vidéo');
    item.top = false;
    if (typeof item.stage.showPopover === 'function') {
      try { item.stage.setAttribute('popover', 'manual'); item.stage.showPopover(); item.top = true; }
      catch (_) { item.stage.removeAttribute('popover'); }
    }
    if (!item.top) document.body.classList.add('be-story-fallback');
    document.documentElement.classList.add('be-story-lock');
    item.inert = markInert(item.stage);
    item.videoTabindex = item.video.getAttribute('tabindex');
    item.video.setAttribute('tabindex', '0');
    setButton(item, true);
    focus(item, item.button);
  }
  function reduce(item, restoreFocus) {
    if (expanded !== item) return;
    expanded = null;
    if (item.top) {
      try { item.stage.hidePopover(); } catch (_) {}
      item.stage.removeAttribute('popover'); item.top = false;
    }
    item.stage.classList.remove('is-be-story-expanded');
    item.stage.removeAttribute('role');
    item.stage.removeAttribute('aria-modal');
    item.stage.removeAttribute('aria-label');
    (item.inert || []).forEach(function (node) { node.inert = false; });
    item.inert = [];
    if (item.videoTabindex == null) item.video.removeAttribute('tabindex');
    else item.video.setAttribute('tabindex', item.videoTabindex);
    document.body.classList.remove('be-story-fallback');
    document.documentElement.classList.remove('be-story-lock');
    setButton(item, false);
    if (restoreFocus) focus(item, item.button);
  }
  function fitted(item) {
    var video = item.video;
    var ratio = video.videoWidth / video.videoHeight;
    item.portrait = query.matches && video.readyState >= 1 && Number.isFinite(ratio) && ratio > 0 && ratio < 1;
    if (!item.portrait && expanded === item) reduce(item, false);
    item.host.classList.toggle('is-be-story-portrait', item.portrait);
    if (item.portrait) item.stage.style.setProperty('--be-story-ratio', String(ratio));
    else item.stage.style.removeProperty('--be-story-ratio');
    setButton(item, expanded === item);
    // La fiche vidéo a été ouverte volontairement ; dans un article, attendre un geste.
    if (item.portrait && !item.opened &&
        (video.getAttribute('data-be-portrait-video') === 'detail' || item.requested || !video.paused)) open(item);
  }
  function bind(video) {
    var stage = video.closest('[data-be-story-stage]');
    var host = stage && stage.closest('[data-be-story-host]');
    var button = stage && stage.querySelector('[data-be-story-toggle]');
    if (!host || !button) return;
    var item = { video: video, stage: stage, host: host, button: button, opened: false,
      requested: false, portrait: false, source: video.getAttribute('src') };
    players.set(video, item);
    item.metadata = function () { fitted(item); };
    item.reset = function () {
      if (expanded === item) reduce(item, false);
      item.opened = false; item.requested = false; item.portrait = false;
      item.host.classList.remove('is-be-story-portrait'); setButton(item, false);
    };
    item.play = function () {
      if (!query.matches) return;
      item.requested = true;
      if (item.portrait && !item.opened) open(item);
    };
    item.toggle = function () {
      if (expanded === item) reduce(item, true);
      else open(item);
    };
    video.addEventListener('loadedmetadata', item.metadata);
    video.addEventListener('resize', item.metadata);
    video.addEventListener('play', item.play);
    video.addEventListener('emptied', item.reset);
    video.addEventListener('error', item.reset);
    button.addEventListener('click', item.toggle);
    fitted(item);
  }
  function scan() {
    players.forEach(function (item, video) {
      if (!app.contains(video) || !item.stage.contains(item.button)) {
        if (expanded === item) reduce(item, false);
        video.removeEventListener('loadedmetadata', item.metadata);
        video.removeEventListener('resize', item.metadata);
        video.removeEventListener('play', item.play);
        video.removeEventListener('emptied', item.reset);
        video.removeEventListener('error', item.reset);
        item.button.removeEventListener('click', item.toggle);
        if (!app.contains(video)) { try { video.pause(); } catch (_) {} }
        players.delete(video);
        return;
      }
      var source = video.getAttribute('src');
      if (source !== item.source) { item.source = source; item.reset(); }
    });
    app.querySelectorAll('video[data-be-portrait-video]').forEach(function (video) {
      if (!players.has(video)) bind(video);
    });
  }
  // Les liens natifs connus proposent le même lecteur ; conserver leur href en repli.
  app.addEventListener('click', function (e) {
    if (!query.matches || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    var link = e.target.closest && e.target.closest('a[data-be-story-link]');
    if (!link || link.hasAttribute('download')) return;
    var locationBox = link.closest(link.getAttribute('data-be-story-link') === 'article' ? '.rx-artvideo' : '[data-be-story-detail-page]');
    var player = locationBox && locationBox.querySelector('video[data-be-portrait-video]');
    var item = player && players.get(player);
    if (!item || !item.portrait || !item.stage.isConnected || player.src !== link.href) return;
    e.preventDefault();
    open(item);
    if (player.paused) { try { var playing = player.play(); if (playing && playing.catch) playing.catch(function () {}); } catch (_) {} }
  });
  document.addEventListener('keydown', function (e) {
    if (!expanded) return;
    var item = expanded;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); reduce(item, true); }
    else if (e.key === 'Tab' && !item.stage.contains(document.activeElement)) {
      e.preventDefault(); focus(item, item.button);
    }
  }, true);
  document.addEventListener('focusin', function (e) {
    if (expanded && !expanded.stage.contains(e.target)) focus(expanded, expanded.button);
  });
  var rescope = function () { players.forEach(fitted); };
  if (query.addEventListener) query.addEventListener('change', rescope);
  else if (query.addListener) query.addListener(rescope);
  if (window.MutationObserver) new MutationObserver(scan).observe(app, { subtree: true, childList: true, attributes: true, attributeFilter: ['src'] });
  scan();
})();
