/* The browser owns scroll position and history. The character follows the closest scene. */
(() => {
  const sky = document.querySelector(".title-screen");
  const sections = [...document.querySelectorAll(".episode")];
  const stops = [...document.querySelectorAll(".stop")];
  const rail = document.querySelector(".trail");
  const walker = rail.querySelector(".traveller");
  const header = document.querySelector(".game-nav");
  const page = document.documentElement;
  const expand = header.querySelector(".expand-art");
  const lamp = header.querySelector(".lighting");
  const sceneLinks = sections.map((s) => s.querySelector(".vista"));
  expand.addEventListener("click", () => sceneLinks[active]?.click());
  const tint = document.querySelector('meta[name="theme-color"]');
  let active = -2,
    solid,
    pending = false;
  function sync() {
    pending = false;
    const viewport = window.innerHeight;
    const middle = viewport * 0.53;
    const pin = sky.getBoundingClientRect().top < -18;
    let index = -1;
    for (let i = 0; i < sections.length; i++) {
      if (sections[i].getBoundingClientRect().top > middle) break;
      index = i;
    }
    if (pin !== solid) {
      solid = pin;
      page.classList.toggle("in-story", pin);
      tint.content = pin || page.dataset.light === "night" ? "#0b1637" : "#1395fb";
    }
    const reading = index >= 0 && sections.at(-1).getBoundingClientRect().bottom > middle;
    if (lamp.hidden !== reading) {
      lamp.hidden = reading;
      expand.hidden = !reading;
      page.classList.toggle("in-chapter", reading);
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

/* Retain the three original Blender camera angles and their matching interaction areas. */
(() => {
  const desk = document.getElementById("desk");
  const mode = desk.querySelector(".desk-mode");
  mode.hidden = false;
  mode.addEventListener("click", () => {
    const render = desk.classList.toggle("original");
    const id = render ? "render-room" : "drawn-room";
    const scene = document.getElementById(id).content.cloneNode(true);
    updatePictures(document.documentElement.dataset.light || "day", scene.querySelectorAll("[data-timed]"));
    desk.querySelector(".room").replaceWith(scene);
    mode.textContent = render ? "View arcade art" : "View 3D render";
  });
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
  change.hidden = false;
  change.addEventListener("click", () => {
    index = (index + 1) % jackets.length;
    const [key, label] = jackets[index];
    if (key) map.dataset.jacket = key;
    else delete map.dataset.jacket;
    note.textContent = label + " jacket selected.";
  });
})();
