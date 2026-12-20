(() => {
  "use strict";
  if (document.getElementById("be-zoom")) return;
  const css = document.createElement("style");
  css.textContent = `


.bn-vitrine .be-photo{position:absolute;inset:0;width:100%;height:100%;padding:0;border:0;background:transparent;cursor:zoom-in}
.bn-vitrine .be-photo img{width:100%;height:100%;object-fit:contain;display:block}
.bn-vitrine .be-vues{position:absolute;top:calc(100% + 9px);left:0;display:flex;gap:.45rem;max-width:100%;overflow:auto;padding:2px}
.bn-vitrine .be-vues button{flex-shrink:0}
.bn-vitrine .be-photo span{position:absolute;right:8px;top:8px;background:#10283a;color:white;font:600 13px/1 system-ui;padding:9px 11px}
#be-zoom{box-sizing:border-box;position:fixed;inset:0;margin:auto;padding:0;border:0;width:100vw;height:100dvh;max-width:none;max-height:none;background:#f2ebe2;color:#10283a;font:15px system-ui}
#be-zoom[open]{display:grid;grid-template-rows:auto minmax(0,1fr) auto}
#be-zoom::backdrop{background:#10283a}
#be-zoom header,#be-zoom footer{position:static;display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:8px;background:#10283a;color:white;padding:10px 12px;margin:0}
#be-zoom header{justify-content:space-between;padding-top:max(12px,env(safe-area-inset-top))}
#be-zoom b{flex:1;min-width:0}
#be-zoom footer{padding-bottom:max(12px,env(safe-area-inset-bottom))}
#be-zoom button{font:600 15px system-ui;cursor:pointer;background:white;color:#10283a;border:0;min-width:44px;min-height:44px;padding:8px}
#be-zoom button:disabled{opacity:.5}
#be-zoom section{margin:0;padding:0;overflow:hidden;position:relative;touch-action:none;cursor:zoom-in;user-select:none;max-width:none}
#be-zoom img{position:absolute;top:50%;left:50%;max-width:none;max-height:none;transform-origin:center;pointer-events:none}
#be-zoom output{font:14px system-ui;color:white;min-width:50px;text-align:center}
`;
  document.head.append(css);
  const modal = document.createElement("dialog");
  modal.id = "be-zoom";
  modal.setAttribute("aria-label", "Agrandissement du produit");
  modal.innerHTML =
    '<header><b></b><button type="button" aria-label="Fermer">Fermer ×</button></header><section><img draggable="false" alt=""></section><footer><button aria-label="Réduire">−</button><output aria-live="polite"></output><button aria-label="Agrandir">+</button><button>100 %</button><button>Vue entière</button></footer>';
  document.body.append(modal);
  const [close, minus, plus, native, reset] = modal.querySelectorAll("button"),
    stage = modal.querySelector("section"),
    photo = stage.firstChild,
    info = modal.querySelector("output");
  let x = 0,
    y = 0,
    z = 1,
    min = 1,
    prev,
    oldOverflow,
    points = new Map(),
    moved = false,
    start;
  function draw() {
    const w = photo.naturalWidth * z,
      h = photo.naturalHeight * z;
    const mx = Math.max(0, (w - stage.clientWidth) / 2),
      my = Math.max(0, (h - stage.clientHeight) / 2);
    x = Math.max(-mx, Math.min(mx, x));
    y = Math.max(-my, Math.min(my, y));
    photo.style.width = w + "px";
    photo.style.height = h + "px";
    photo.style.transform =
      "translate(-50%,-50%) translate(" + x + "px," + y + "px)";
    info.textContent =
      Math.round(z * 100) + " %" + (z > 1.001 ? " · interpolé" : "");
    stage.style.cursor = z > min ? "grab" : "zoom-in";
    minus.disabled = z <= min;
    plus.disabled = z >= 4;
  }
  function fit() {
    if (!photo.naturalWidth || !modal.open) return;
    min = Math.min(
      1,
      stage.clientWidth / photo.naturalWidth,
      stage.clientHeight / photo.naturalHeight,
    );
    z = min;
    x = y = 0;
    draw();
  }
  function zoom(value, a = 0, b = 0) {
    const next = Math.max(min, Math.min(4, value));
    x = a - ((a - x) * next) / z;
    y = b - ((b - y) * next) / z;
    z = next;
    draw();
  }
  function position(e) {
    const r = stage.getBoundingClientRect();
    return [e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2];
  }
  function open(image) {
    if (modal.open) return;
    prev = image.closest("button");
    oldOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    modal.querySelector("b").textContent = photo.alt = image.alt || "BE+";
    modal.showModal();
    photo.onload = fit;
    photo.src = image.src;
    if (photo.complete) fit();
    close.focus();
  }
  close.onclick = () => modal.close();
  modal.onclose = () => {
    points.clear();
    document.documentElement.style.overflow = oldOverflow;
    prev?.focus({ preventScroll: true });
    photo.removeAttribute("src");
  };
  minus.onclick = () => zoom(z / 1.5);
  plus.onclick = () => zoom(z < 1 ? Math.min(1, z * 1.5) : z * 1.5);
  reset.onclick = fit;
  native.onclick = () => zoom(1);
  stage.onwheel = (e) => {
    e.preventDefault();
    zoom(z * Math.exp(-e.deltaY * 0.002), ...position(e));
  };
  stage.onpointerdown = (e) => {
    if (e.button !== 0) return;
    stage.setPointerCapture(e.pointerId);
    start = position(e);
    points.set(e.pointerId, start);
    moved = points.size > 1;
  };
  function pair() {
    const [a, b] = points.values();
    return [
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      Math.hypot(a[0] - b[0], a[1] - b[1]),
    ];
  }
  stage.onpointermove = (e) => {
    const p = points.get(e.pointerId);
    if (!p) return;
    const q = position(e),
      last = points.size === 2 ? pair() : null;
    points.set(e.pointerId, q);
    if (last) {
      const [a, b, d] = pair();
      x += a - last[0];
      y += b - last[1];
      zoom((z * d) / Math.max(1, last[2]), a, b);
      moved = true;
    } else {
      if (Math.hypot(q[0] - start[0], q[1] - start[1]) > 4) moved = true;
      if (moved) {
        x += q[0] - p[0];
        y += q[1] - p[1];
        draw();
      }
    }
  };
  stage.onpointerup = (e) => {
    if (!points.has(e.pointerId)) return;
    points.delete(e.pointerId);
    if (!moved && !points.size) {
      if (z > min) fit();
      else zoom(min < 0.98 ? 1 : 2, ...position(e));
    }
  };
  stage.onpointercancel = (e) => points.delete(e.pointerId);
  modal.onkeydown = (e) => {
    if (e.key === "+" || e.key === "=") zoom(z * 1.5);
    if (e.key === "-") zoom(z / 1.5);
    if (e.key === "0") fit();
    if (e.key.startsWith("Arrow")) {
      e.preventDefault();
      x += { ArrowLeft: 50, ArrowRight: -50 }[e.key] || 0;
      y += { ArrowUp: 50, ArrowDown: -50 }[e.key] || 0;
      draw();
    }
  };
  window.addEventListener("resize", () => {
    if (modal.open) fit();
  });

  // Fiche vêtement : glisser du doigt sur la photo pour passer à l'angle suivant ou précédent
  let swipe = null;
  document.addEventListener("touchstart", (e) => {
    const v = e.target.closest(".px-galerie .bn-vitrine");
    swipe = v && e.touches.length === 1 && v.querySelector(".px-nav") ? { v, x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
  }, { passive: true });
  document.addEventListener("touchend", (e) => {
    if (!swipe) return;
    const t = e.changedTouches[0], dx = t.clientX - swipe.x, dy = t.clientY - swipe.y, v = swipe.v;
    swipe = null;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.3) return;
    const b = v.querySelector(dx < 0 ? ".px-nav-next" : ".px-nav-prev");
    if (b) b.click();
  }, { passive: true });

  document.addEventListener("click", (e) => {
    const trigger = e.target.closest(".bn-vitrine .be-photo");
    if (trigger) open(trigger.querySelector("img"));
  });
})();
