/* Le décor des coupures est réservé aux vidéos natives verticales en plein écran sur ordinateur. */
(function () {
  'use strict';
  var query = window.matchMedia && window.matchMedia('(min-width: 760px) and (hover: hover) and (pointer: fine)');
  var app = document.getElementById('app');
  if (!query || !app) return;
  var items = new Map(), active = null;
  var svgNS = 'http://www.w3.org/2000/svg';
  var art = new URL('../assets/videos/coupures-de-la-rade.webp', document.currentScript.src).href;
  var copy = [
    ['L’or du geste', 'Le nombre d’or, voisin de 1,618, est une proportion. Dans le sport, il invite à regarder l’équilibre, sans dicter le bon geste.'],
    ['L’espace juste', 'Au basket, s’écarter libère un couloir. Au football, un appel ouvre la passe. La bonne distance ne se calcule pas d’avance : elle se lit dans le jeu.']
  ];
  function elem(tag, type, text) {
    var el = document.createElement(tag); if (type) el.className = type;
    if (text) el.textContent = text; return el;
  }
  function rail(side, index, viewBox) {
    var wrap = elem('aside', 'cb-pc-paper cb-pc-paper-' + side);
    var svg = document.createElementNS(svgNS, 'svg');
    // Des vues disjointes du papier source : aucun élément de la maquette de lecteur n’est affiché.
    svg.setAttribute('viewBox', viewBox); svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');
    var image = document.createElementNS(svgNS, 'image');
    image.setAttribute('href', art); image.setAttribute('width','1672'); image.setAttribute('height','941');
    svg.appendChild(image); wrap.appendChild(svg);
    var words = elem('div', 'cb-pc-paper-copy');
    words.appendChild(elem('strong', '', copy[index][0]));
    words.appendChild(elem('p', '', copy[index][1])); wrap.appendChild(words);
    if (side === 'right') wrap.appendChild(elem('span','cb-pc-paper-mark','BE+'));
    return wrap;
  }
  function field(item) {
    if (item.paper) return;
    item.paper = elem('div', 'cb-pc-papers');
    item.paper.appendChild(rail('left', 0, '26 40 565 865'));
    item.paper.appendChild(rail('right', 1, '1078 94 545 809'));
    item.stage.appendChild(item.paper);
  }
  function label(item, open) {
    var name = open ? 'Quitter le plein écran' : 'Plein écran';
    item.button.setAttribute('aria-label', name);
    item.button.setAttribute('aria-expanded', String(open));
    item.button.title = name;
    item.button.textContent = open ? '×' : '⛶';
  }
  function focus(item) {
    if (!item.button.isConnected || item.button.hidden) return;
    try { item.button.focus({preventScroll:true}); } catch (_) { item.button.focus(); }
  }
  function inertSiblings(stage) {
    var changed = [], node = stage;
    if (!('inert' in HTMLElement.prototype)) return changed;
    for (; node.parentElement && node !== document.body; node = node.parentElement) {
      Array.from(node.parentElement.children).forEach(function (child) {
        if (child !== node && child instanceof HTMLElement && !child.inert) {
          child.inert = true; changed.push(child);
        }
      });
    }
    return changed;
  }
  function restore(item, giveFocus) {
    if (active !== item) return;
    active = null;
    if (item.top) {
      try { item.stage.hidePopover(); } catch (_) {}
      item.stage.removeAttribute('popover');
    }
    item.top = false; item.native = false;
    item.stage.classList.remove('cb-pc-story-open');
    item.stage.removeAttribute('role'); item.stage.removeAttribute('aria-modal'); item.stage.removeAttribute('aria-label');
    item.host.style.removeProperty('--cb-pc-hold');
    document.documentElement.classList.remove('cb-pc-story-lock');
    (item.inert || []).forEach(function (node) { node.inert = false; }); item.inert = [];
    if (item.paper) { item.paper.remove(); item.paper = null; }
    label(item, false);
    if (giveFocus) focus(item);
  }
  function close(item, giveFocus) {
    if (active !== item) return;
    var native = document.fullscreenElement === item.stage;
    restore(item, giveFocus && !native);
    if (native && document.exitFullscreen) {
      try {
        Promise.resolve(document.exitFullscreen()).then(function () { if (giveFocus && !active) focus(item); }).catch(function () {});
      } catch (_) {}
    }
  }
  function inWindow(item) {
    if (active !== item || !item.stage.isConnected) return;
    if (typeof item.stage.showPopover === 'function') {
      try {
        item.stage.setAttribute('popover','manual'); item.stage.showPopover(); item.top = true;
      } catch (_) { item.stage.removeAttribute('popover'); }
    }
    focus(item);
  }
  function open(item) {
    if (!item.desktop || !item.stage.isConnected || active) return;
    active = item; item.native = false; item.top = false;
    item.host.style.setProperty('--cb-pc-hold', Math.ceil(item.stage.getBoundingClientRect().height) + 'px');
    field(item);
    item.stage.classList.add('cb-pc-story-open');
    item.stage.setAttribute('role','dialog'); item.stage.setAttribute('aria-modal','true');
    item.stage.setAttribute('aria-label','Vidéo verticale en plein écran');
    document.documentElement.classList.add('cb-pc-story-lock');
    label(item, true); item.inert = inertSiblings(item.stage);
    if (document.fullscreenEnabled && item.stage.requestFullscreen) {
      try {
        Promise.resolve(item.stage.requestFullscreen()).then(function () {
          if (active !== item) {
            if (document.fullscreenElement === item.stage && document.exitFullscreen) document.exitFullscreen().catch(function () {});
            return;
          }
          item.native = document.fullscreenElement === item.stage;
          if (!item.native) inWindow(item);
          else focus(item);
        }, function () { inWindow(item); });
      } catch (_) { inWindow(item); }
    } else inWindow(item);
  }
  function mark(item, on) {
    if (!on && active === item) close(item, false);
    if (item.desktop !== on) {
      item.desktop = on;
      if (on) {
        item.controlsList = item.video.getAttribute('controlslist');
        var tokens = (item.controlsList || '').split(/\s+/).filter(Boolean);
        if (!tokens.includes('nofullscreen')) tokens.push('nofullscreen');
        item.video.setAttribute('controlslist', tokens.join(' '));
      } else {
        if (item.controlsList == null) item.video.removeAttribute('controlslist');
        else item.video.setAttribute('controlslist', item.controlsList);
      }
    }
    item.host.classList.toggle('cb-pc-portrait', on);
    item.button.hidden = !on;
    if (!on) item.stage.style.removeProperty('--cb-pc-ratio');
  }
  function sync(item) {
    var v = item.video, ratio = v.videoWidth / v.videoHeight;
    var on = query.matches && v.readyState >= 1 && ratio > 0 && ratio < 1;
    if (on) item.stage.style.setProperty('--cb-pc-ratio', String(ratio));
    mark(item, on);
  }
  function setup(v) {
    var stage = v.closest('[data-be-story-stage]'), host = stage && stage.closest('[data-be-story-host]');
    if (!host) return;
    var button = elem('button','cb-pc-story-toggle');
    button.type = 'button'; button.hidden = true;
    var item = {video:v, stage:stage, host:host, button:button, desktop:false, src:v.getAttribute('src')};
    item.sync = function () { sync(item); };
    item.reset = function () { mark(item, false); };
    button.addEventListener('click', function () { if (active === item) close(item, true); else open(item); });
    label(item, false); stage.appendChild(button); items.set(v,item);
    ['loadedmetadata','resize'].forEach(function (event) { v.addEventListener(event,item.sync); });
    ['emptied','error'].forEach(function (event) { v.addEventListener(event,item.reset); });
    sync(item);
  }
  function scan() {
    items.forEach(function (item,v) {
      if (!app.contains(v) || !item.stage.contains(item.button)) {
        mark(item,false);
        ['loadedmetadata','resize'].forEach(function (event) { v.removeEventListener(event,item.sync); });
        ['emptied','error'].forEach(function (event) { v.removeEventListener(event,item.reset); });
        item.button.remove(); items.delete(v);
        if (!app.contains(v)) { try { v.pause(); } catch (_) {} }
      } else if (item.src !== v.getAttribute('src')) {
        item.src = v.getAttribute('src'); mark(item,false);
      }
    });
    app.querySelectorAll('video[data-be-portrait-video]').forEach(function (v) { if (!items.has(v)) setup(v); });
  }
  document.addEventListener('fullscreenchange', function () {
    if (!active) return;
    if (document.fullscreenElement === active.stage) active.native = true;
    else if (active.native) restore(active,true);
  });
  document.addEventListener('keydown', function (e) {
    if (!active || e.defaultPrevented) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(active,true); }
  }, true);
  document.addEventListener('focusin', function (e) {
    if (active && !active.stage.contains(e.target)) focus(active);
  });
  function screenChanged() { items.forEach(sync); }
  if (query.addEventListener) query.addEventListener('change',screenChanged);
  else if (query.addListener) query.addListener(screenChanged);
  if (window.MutationObserver) new MutationObserver(scan).observe(app,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});
  scan();
})();
