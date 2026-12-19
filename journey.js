/* The browser owns scroll position and history. The character follows the closest scene. */
(() => {
  const sections = [...document.querySelectorAll(".episode")];
  const stops = [...document.querySelectorAll(".stop")];
  const rail = document.querySelector(".trail");
  if (!rail) return;
  document.documentElement.classList.add("in-chapter");
  // Open a shared link directly on its scene. Keep smooth movement for later chapter changes.
  const initial = sections.find((scene) => location.hash === "#" + scene.id)?.querySelector(".scene-art");
  if (initial) {
    initial.fetchPriority = "high";
    initial.loading = "eager";
  }
  addEventListener("pageshow", () => document.documentElement.classList.remove("opening-chapter"), { once: true });
  const walker = rail.querySelector(".traveller");
  let active = -2,
    pending = false;
  function sync() {
    pending = false;
    const viewport = window.innerHeight;
    const middle = viewport * 0.53;
    let index = -1;
    for (let i = 0; i < sections.length; i++) {
      if (sections[i].getBoundingClientRect().top > middle) break;
      index = i;
    }
    if (index === active) return;
    const prev = active;
    active = index;

    walker.classList.toggle("reverse", index < prev);
    rail.style.setProperty("--progress", Math.max(0, index) / (stops.length - 1));
    stops.forEach((a, i) => {
      a.classList.toggle("passed", i < index);
      if (i === index) a.setAttribute("aria-current", "step");
      else a.removeAttribute("aria-current");
    });
  }
  const update = () => {
    if (!pending) {
      pending = true;
      requestAnimationFrame(sync);
    }
  };
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update, { passive: true });
  addEventListener("pageshow", update);
  document.fonts.ready.then(update);
  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(update);
    observer.observe(document.querySelector(".journey"));
  }
  // Move focus through chapter links without taking over navigation keys on the page.
  rail.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const i = stops.indexOf(event.target);
    if (i < 0) return;
    const where = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: stops.length - 1 }[event.key];
    if (typeof where !== "number") return;
    event.preventDefault();
    stops[(where + stops.length) % stops.length].focus({ preventScroll: true });
  });
  sync();
})();

/* A small palette swap for the jacket and its matching map sprite. */
(() => {
  const map = document.querySelector(".journey");
  const change = map.querySelector(".outfit");
  const note = map.querySelector("#outfit-note");
  const jackets = [
    ["", "Cardinal red"],
    ["gold", "Marigold"],
    ["pine", "Pine green"],
    ["lake", "Lake blue"],
    ["plum", "Plum"],
  ];
  let index = 0;
  try {
    const saved = sessionStorage.getItem("ds-coat");
    index = Math.max(
      0,
      jackets.findIndex(([k]) => k === saved),
    );
    if (index) map.dataset.jacket = jackets[index][0];
  } catch {}
  if (!change) return;
  change.hidden = false;
  change.addEventListener("click", () => {
    index = (index + 1) % jackets.length;
    const [key, label] = jackets[index];
    try {
      sessionStorage.setItem("ds-coat", key);
    } catch {}
    if (key) map.dataset.jacket = key;
    else delete map.dataset.jacket;
    note.textContent = label + " jacket selected.";
  });
})();
