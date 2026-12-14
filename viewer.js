// The illustrated landscapes are losslessly packed at their native resolution.
// When the grid is large enough to see, draw the visible cells as sharp SVG paths.
(() => {
  const dialog = $("#viewer");
  if (!dialog || !dialog.showModal) return;
  const stage = $(".stage", dialog),
    viewport = $(".viewport", dialog);
  const fit = $("#fit"),
    minus = $(".minus", dialog),
    plus = $(".plus", dialog),
    close = $(".close", dialog);
  const next = $(".next", dialog),
    prev = $(".prev", dialog),
    info = $(".viewer-info", dialog);
  const caption = $("#caption"),
    title = $("#viewer-title"),
    counter = $("#counter");
  const contacts = new Map();
  const node = (tag, attributes = {}) => {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [key, value] of Object.entries(attributes)) svg.setAttribute(key, value);
    return svg;
  };
  const limit = (x, a, b) => Math.max(a, Math.min(x, b));
  const worldLayer = () => {
    // These are the registration points of the feet on the four painted ledges.
    const img = $(".backdrop img"),
      person = $(".daniel"),
      shade = all(".outfit .coat").find((p) => getComputedStyle(p).display !== "none");
    const coat = shade?.cloneNode(true);
    if (coat) {
      coat.removeAttribute("class");
      for (const path of all("path", coat)) {
        const name = path.style.fill.match(/--thread-\w/);
        if (name) path.style.fill = getComputedStyle(shade).getPropertyValue(name[0]);
      }
    }
    return { url: img.currentSrc, person: person.currentSrc, coat, detail: img.alt };
  };
  let items = [],
    index = 0,
    model = null,
    token = 0,
    zoom = 1,
    centreX = 0,
    centreY = 0,
    source = null;
  let pending = false,
    cache = null,
    initial = null,
    gesture = null,
    lastTap = null;
  function bounds() {
    const view = stage.getBoundingClientRect();
    const { width: w, height: h } = model;
    const k = Math.min(view.width / w, view.height / h) * zoom;
    const wide = view.width / k,
      tall = view.height / k;
    centreX = wide >= w ? w / 2 : limit(centreX, wide / 2, w - wide / 2);
    centreY = tall >= h ? h / 2 : limit(centreY, tall / 2, h - tall / 2);
    return { left: centreX - wide / 2, top: centreY - tall / 2, wide, tall, k, view };
  }
  function queue() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(paint);
  }
  function paint() {
    pending = false;
    if (!dialog.open || !model || !stage.clientWidth) return;
    const { left, top, wide, tall, k } = bounds();
    const { svg, width, height, base, layer, original, pixel } = model;
    svg.setAttribute("viewBox", [left, top, wide, tall].join(" "));
    const label = Number(zoom.toFixed(1)) + "×";
    if (fit.textContent !== label) $("span", fit).textContent = label;
    fit.setAttribute("aria-label", "Zoom " + label + ". Fit to screen");
    // Keep the active button focused at either end of the range.
    minus.setAttribute("aria-disabled", String(zoom === 1));
    plus.setAttribute("aria-disabled", String(zoom === model.max));
    stage.classList.toggle("can-pan", zoom > 1);
    const vector =
      pixel &&
      zoom > 1 &&
      (k >= 2 || zoom >= 4) &&
      Math.min(width, wide) * Math.min(height, tall) <= 82000 &&
      window.pixelGeometry &&
      !model.fallback;
    if (!vector) {
      layer.replaceChildren();
      cache = null;
      base.style.visibility = "visible";
      return;
    }
    const x = Math.max(0, Math.floor(left)),
      y = Math.max(0, Math.floor(top));
    const x2 = Math.min(width, Math.ceil(left + wide)),
      y2 = Math.min(height, Math.ceil(top + tall));
    if (
      cache &&
      (cache.x2 - cache.x) * (cache.y2 - cache.y) < Math.max(512, 5 * wide * tall) &&
      cache.x <= x &&
      cache.y <= y &&
      cache.x2 >= x2 &&
      cache.y2 >= y2
    )
      return;
    // Pad the render a little so that panning inside a cell is cheap.
    const pad = Math.ceil(Math.max(x2 - x, y2 - y) * 0.08) + 1;
    cache = {
      x: Math.max(0, x - pad),
      y: Math.max(0, y - pad),
      x2: Math.min(width, x2 + pad),
      y2: Math.min(height, y2 + pad),
    };
    try {
      if (!model.rgba) {
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const c = canvas.getContext("2d", { willReadFrequently: true });
        c.imageSmoothingEnabled = false;
        c.drawImage(original, 0, 0);
        model.rgba = c.getImageData(0, 0, width, height).data;
        canvas.width = canvas.height = 0;
      }
      const { body } = window.pixelGeometry(model.rgba, width, cache.x, cache.y, cache.x2, cache.y2);
      // Geometry contains only paths, integer cell coordinates and hex fills.
      layer.innerHTML = body;
      base.style.visibility = "hidden";
    } catch {
      model.fallback = true;
      layer.replaceChildren();
      base.style.visibility = "visible";
    }
  }
  function scale(value, pos) {
    if (!model) return;
    const { view, k } = bounds();
    const next = limit(value, 1, model.max);
    if (pos) {
      const factor = (1 - zoom / next) / k;
      centreX += (pos.x - view.left - view.width / 2) * factor;
      centreY += (pos.y - view.top - view.height / 2) * factor;
    }
    zoom = next;
    bounds();
    queue();
  }
  function move(dx, dy) {
    if (!model) return;
    const { k } = bounds();
    centreX -= dx / k;
    centreY -= dy / k;
    bounds();
    queue();
  }
  function addPerson(svg, item, w, h) {
    const type = item.url.split("/").pop().split("-")[0];
    const [x, y, size] = {
      square: [0.83196, 0.18268, 0.28861],
      portrait: [0.83523, 0.1469, 0.18826],
      panorama: [0.88242, 0.22863, 0.4246],
    }[type] || [0.8456, 0.22863, 0.4246];
    const height = h * size,
      width = (height * 72) / 104;
    const actor = node("svg", {
      x: w * x - width / 2,
      y: h * (1 - y - size),
      width,
      height,
      viewBox: "0 0 72 104",
      "shape-rendering": "crispEdges",
    });
    const body = node("image", { href: item.person, width: 72, height: 104 });
    actor.append(body);
    if (item.coat) actor.append(...Array.from(item.coat.children).map((v) => v.cloneNode(true)));
    svg.append(actor);
    // Keep the original vector paths, including at zooms larger than a texture.
    fetch(item.person)
      .then((r) => r.text())
      .then((markup) => {
        if (!actor.isConnected) return;
        const from = new DOMParser().parseFromString(markup, "image/svg+xml");
        const paths = all("path", from).map((p) =>
          node("path", { fill: p.getAttribute("fill"), d: p.getAttribute("d") }),
        );
        if (paths.length) body.replaceWith(...paths);
      })
      .catch(() => {});
  }
  async function show(i) {
    if (!dialog.open || !items.length) return;
    const id = ++token;
    index = (i + items.length) % items.length;
    const item = items[index],
      many = items.length > 1;
    model = null;
    zoom = 1;
    cache = null;
    lastTap = null;
    viewport.replaceChildren();
    title.textContent = item.title;
    caption.textContent = item.detail;
    next.hidden = prev.hidden = counter.hidden = !many;
    counter.textContent = many ? index + 1 + " / " + items.length : "";
    info.classList.toggle("solo", !many);
    stage.setAttribute("aria-busy", "true");
    try {
      const original = new Image();
      original.src = item.url;
      await original.decode();
      if (id !== token) return;
      const width = original.naturalWidth,
        height = original.naturalHeight;
      const pixel = item.url.includes("/arcade/");
      const svg = node("svg", {
        width: "100%",
        height: "100%",
        preserveAspectRatio: "none",
        role: "img",
        "aria-label": item.alt || item.detail,
      });
      const base = node("image", { href: original.src, width, height, class: pixel ? "gridded" : "capture" });
      const layer = node("g", { "shape-rendering": "crispEdges", class: "cells" });
      svg.append(base, layer);
      if (item.person) addPerson(svg, item, width, height);
      model = { width, height, svg, base, layer, original, pixel, max: pixel ? 512 : 12 };
      centreX = width / 2;
      centreY = height / 2;
      viewport.replaceChildren(svg);
      paint();
    } catch {
      if (id !== token) return;
      const link = document.createElement("a");
      link.href = item.url;
      link.textContent = "Open the original illustration";
      viewport.replaceChildren(link);
    } finally {
      if (id === token) stage.setAttribute("aria-busy", "false");
    }
  }

  function open(el) {
    source = el;
    let at = 0;
    const data = el.dataset;
    if (data.gallery) {
      items = JSON.parse(data.gallery).map(([url, detail]) => ({ url, title: data.title, detail }));
      at = Number(data.initial || 0);
    } else if (data.zoom === "world") items = [{ ...worldLayer(), title: "Over the Credit River" }];
    else if (data.zoom === "desk") {
      const desk = $(".room img");
      items = [{ url: desk.currentSrc || desk.src, title: "My desk", detail: desk.alt }];
    } else {
      const set = all("[data-album]").filter((n) => n.dataset.title === data.title);
      at = Math.max(0, set.indexOf(el));
      items = set.map((n) => ({
        url: n.href,
        title: n.dataset.album,
        detail: n.dataset.caption || $("img", n)?.alt || "",
        alt: $("img", n)?.alt,
      }));
    }
    dialog.showModal();
    close.focus({ preventScroll: true });
    show(at);
  }
  for (const el of all("[data-album],[data-zoom],[data-gallery]")) {
    el.hidden = false;
    el.setAttribute("aria-haspopup", "dialog");
    el.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button > 0) return;
      e.preventDefault();
      open(el);
    });
  }
  plus.onclick = () => scale(zoom * 2);
  minus.onclick = () => scale(zoom / 2);
  fit.onclick = () => scale(1);
  next.onclick = () => show(index + 1);
  prev.onclick = () => show(index - 1);
  close.onclick = () => dialog.close();
  dialog.addEventListener("close", () => {
    if (source?.closest(".memory") && items.length) {
      const showing = all(".memory a[data-album]")[index];
      if (showing && showing !== source) {
        source = showing;
        document.dispatchEvent(new CustomEvent("albumchange", { detail: index }));
      }
    }
    ++token;
    model = null;
    items = [];
    contacts.clear();
    viewport.replaceChildren();
    initial = gesture = lastTap = null;
    if (source?.isConnected) source.focus({ preventScroll: true });
    source = null;
  });
  dialog.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "+" || e.key === "=") plus.click();
    else if (e.key === "-" || e.key === "_") minus.click();
    else if (e.key === "0" || e.key === "Home") fit.click();
    else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      const sign = e.key === "ArrowLeft" ? -1 : 1;
      if (zoom > 1) move(-stage.clientWidth * 0.18 * sign, 0);
      else if (items.length > 1) show(index + sign);
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (zoom > 1) move(0, stage.clientHeight * 0.18 * (e.key === "ArrowUp" ? 1 : -1));
    } else return;
    e.preventDefault();
  });
  function measure() {
    const [a, b] = contacts.values();
    if (!a) return null;
    if (!b) return { x: a.x, y: a.y, d: 0 };
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)) };
  }
  const point = (e) => ({ x: e.clientX, y: e.clientY });
  stage.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || !model) return;
    stage.setPointerCapture(e.pointerId);
    contacts.set(e.pointerId, point(e));
    gesture = measure();
    initial = contacts.size === 1 ? { ...gesture, t: performance.now() } : null;
    stage.classList.add("dragging");
  });
  stage.addEventListener("pointermove", (e) => {
    if (!contacts.has(e.pointerId)) return;
    contacts.set(e.pointerId, point(e));
    const p = measure();
    if (gesture.d && p.d) scale((zoom * p.d) / gesture.d, gesture);
    if (zoom > 1) move(p.x - gesture.x, p.y - gesture.y);
    gesture = p;
  });
  function release(e) {
    if (!contacts.delete(e.pointerId)) return;
    gesture = measure();
    if (gesture) return;
    stage.classList.remove("dragging");
    if (initial && e.type === "pointerup") {
      const now = performance.now(),
        dx = e.clientX - initial.x,
        dy = e.clientY - initial.y;
      if (zoom === 1 && items.length > 1 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.6)
        show(index + (dx < 0 ? 1 : -1));
      else if (Math.hypot(dx, dy) < 8 && now - initial.t < 450) {
        if (
          e.pointerType === "mouse" ||
          (lastTap && now - lastTap.t < 360 && Math.hypot(lastTap.x - initial.x, lastTap.y - initial.y) < 28)
        ) {
          scale(zoom > 1 ? 1 : 3, point(e));
          lastTap = null;
        } else lastTap = initial;
      }
    }
    initial = null;
  }
  stage.addEventListener("pointerup", release);
  stage.addEventListener("pointercancel", release);
  stage.addEventListener("lostpointercapture", release);
  stage.addEventListener(
    "wheel",
    (e) => {
      if (e.metaKey || e.ctrlKey || !model) return;
      e.preventDefault();
      const dy = e.deltaY * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? 300 : 1);
      scale(zoom * Math.pow(2, -limit(dy, -180, 180) / 300), point(e));
    },
    { passive: false },
  );
  if ("ResizeObserver" in window) new ResizeObserver(queue).observe(stage);
  else window.addEventListener("resize", queue);
})();
