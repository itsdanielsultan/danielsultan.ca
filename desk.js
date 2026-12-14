// A small static site. Links, the main gallery and the project index also work without JS.
const $ = (sel, root = document) => root.querySelector(sel);
const all = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const root = document.documentElement;
const lighting = $(".lighting");
const color = $('meta[name="theme-color"]');

function applyLight(value) {
  const dark = value === "night";
  root.dataset.light = value;
  const label = dark ? "Switch to day" : "Switch to night";
  lighting.title = label;
  lighting.setAttribute("aria-label", label);
  color.content = "#0b1637";
  updatePictures(value, all("[data-timed]"));
  document.dispatchEvent(new CustomEvent("sitecolor", { detail: value }));
}
function timedURL(url, value) {
  return url.replace(/-(day|night)(?=-sm\.webp|\.webp|\.svg)/g, "-" + value);
}
function updatePictures(value, nodes) {
  for (const asset of nodes) {
    for (const key of ["srcset", "src"]) {
      const attr = asset.getAttribute(key);
      if (attr) {
        const next = timedURL(attr, value);
        if (attr !== next) asset.setAttribute(key, next);
      }
    }
  }
}
lighting.hidden = false;
applyLight(root.dataset.light || "day");
// Hold the current colours until the visible panorama and character are ready.
// Prepare just the crop and density already selected by the browser.
let preparing;
function finishLighting() {
  preparing = null;
  lighting.removeAttribute("aria-busy");
  lighting.style.removeProperty("cursor");
}
async function prepareLight(value) {
  const token = {};
  preparing = token;
  lighting.setAttribute("aria-busy", "true");
  lighting.style.cursor = "progress";
  const swaps = all(".backdrop img, .daniel, .room img, .postmark img")
    .filter((node) => {
      const box = node.getBoundingClientRect();
      return box.bottom > 0 && box.top < innerHeight;
    })
    .map((node) => {
      const image = new Image();
      image.src = timedURL(node.currentSrc || node.src, value);
      return image;
    });
  try {
    await Promise.all(swaps.map((image) => image.decode()));
    return token === preparing;
  } catch {
    if (token === preparing) lighting.title = "Couldn’t load the illustration. Try again.";
    return false;
  } finally {
    if (token === preparing) finishLighting();
  }
}
lighting.addEventListener("click", async () => {
  // A second click cancels a pending change on a slow connection.
  if (preparing) return finishLighting();
  const next = root.dataset.light === "night" ? "day" : "night";
  if ("decode" in HTMLImageElement.prototype && !(await prepareLight(next))) return;
  applyLight(next);
  try {
    localStorage.setItem("ds-light", next);
  } catch {}
});
window.addEventListener("pagehide", finishLighting);
window.addEventListener("pageshow", (e) => {
  if (e.persisted)
    try {
      applyLight(localStorage.getItem("ds-light") === "night" ? "night" : "day");
    } catch {}
});
// The two menus are ordinary lists of links. Tab works even without scripting.
(() => {
  const menu = $(".compact"),
    mast = $(".mast"),
    summary = $("summary", menu);
  const groups = all(".group", mast),
    desktop = matchMedia("(min-width:1051px)");
  function collapse(except) {
    for (const node of groups)
      if (except !== node) {
        node.classList.remove("expanded");
        $(".sub", node).setAttribute("aria-expanded", "false");
      }
  }
  function flip(node, open) {
    collapse(node);
    node.classList.toggle("expanded", open);
    $(".sub", node).setAttribute("aria-expanded", String(open));
  }
  for (const group of groups) {
    const button = $(".sub", group);
    button.hidden = false;
    button.addEventListener("click", () => flip(group, !group.classList.contains("expanded")));
    group.addEventListener("keydown", (e) => {
      if (!desktop.matches || e.metaKey || e.ctrlKey || e.altKey) return;
      const links = all(".drops a", group),
        index = links.indexOf(e.target);
      if (e.key === "Escape" && group.classList.contains("expanded")) {
        e.preventDefault();
        e.stopPropagation();
        collapse();
        button.focus();
        return;
      }
      if (!["ArrowUp", "ArrowDown"].includes(e.key)) return;
      e.preventDefault();
      flip(group, true);
      const direction = e.key === "ArrowDown" ? 1 : -1;
      const to =
        index === -1 ? (direction > 0 ? 0 : links.length - 1) : (index + direction + links.length) % links.length;
      links[to].focus();
    });
  }
  function close() {
    collapse();
    menu.open = false;
  }
  function outside(e) {
    if (!mast.contains(e.target)) close();
    else if (!e.target.closest(".group")) collapse();
    else collapse(e.target.closest(".group"));
  }
  document.addEventListener("pointerdown", outside);
  document.addEventListener("focusin", outside);
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || e.defaultPrevented) return;
    if (menu.open) summary.focus();
    close();
  });
  mast.addEventListener("click", (e) => {
    if (e.target.closest("a,.lighting")) close();
  });
  desktop.addEventListener("change", close);
  addEventListener("pagehide", close);
})();

// Keep old chapter and project links usable after the split.
(() => {
  const page = document.body.classList[0].slice(2);
  const pages = {};
  function to(path, names, hash = false) {
    for (const id of names.split(" ")) pages[id] = path + ".html" + (hash ? "#" + id : "");
  }
  if (page === "index" || page === "portfolio") {
    to(
      "story",
      "beginning creators-club coaching parking-lot first-command graduation study-notes building-a-city today",
      true,
    );
    to("story", "story");
    to("album", "album");
    to("history", "experience");
    to("history", "td bmo neo-financial", true);
    to("portfolio", "work desk portfolio-list on-my-desk");
    to("future-mississauga", "future portfolio-future project-city select-city");
    to("software", "mac project-software select-software");
    to("cire", "study-tools portfolio-cire portfolio-ifc project-learning select-learning");
    to("raycast", "raycast portfolio-raycast portfolio-caps-lock");
    to("synapse", "synapse portfolio-synapse");
    to("about", "about contact", true);
    to("writing", "writing");
  }
  if (page === "about") {
    to("writing", "writing");
    to("history", "experience");
    to("portfolio", "independent-work miniature");
  }
  if (page === "software") {
    to("raycast", "raycast");
    to(
      "raycast",
      "caps-lock motion-cues motion microsoft-word word affinity pocket-scratchpad scratch plasticity cleft-notes brain-fm downie highlight sunflower alter-actions wikihow cotypist launchos-layout-search cluely beeper spokenly",
      true,
    );
  }
  function redirect() {
    const id = location.hash.slice(1);
    if (id && !document.getElementById(id) && Object.hasOwn(pages, id)) location.replace(pages[id]);
  }
  redirect();
  addEventListener("hashchange", redirect);
})();

const cup = $(".coffee");
if (cup) {
  const note = $("span", cup);
  const present = (on) => {
    note.hidden = !on;
    cup.setAttribute("aria-expanded", String(on));
    if (on)
      note.textContent =
        new Intl.DateTimeFormat("en-CA", {
          timeZone: "America/Toronto",
          hour: "numeric",
          minute: "2-digit",
        }).format(new Date()) + " in Mississauga";
  };
  cup.hidden = false;
  cup.onclick = () => present(note.hidden);
  cup.onblur = () => present(false);
  cup.onkeydown = (ev) => {
    if (ev.key === "Escape") present(false);
  };
  document.addEventListener("pointerdown", (ev) => {
    if (!cup.contains(ev.target)) present(false);
  });
}
const earlier = $(".earlier");
if (earlier) {
  function reveal() {
    const anchor = document.getElementById(location.hash.slice(1));
    if (anchor && earlier.contains(anchor)) {
      earlier.open = true;
      requestAnimationFrame(() => anchor.scrollIntoView({ block: "start" }));
    }
  }
  reveal();
  addEventListener("hashchange", reveal);
}
// A mailto link stays usable if the browser denies clipboard access.
const copy = $("#copy-email");
if (copy && navigator.clipboard) {
  const message = $("#feedback"),
    mail = $(".mail");
  copy.hidden = false;
  copy.onclick = async () => {
    const address = mail.textContent.trim();
    try {
      if (!address.includes("@")) throw new Error("Unavailable");
      await navigator.clipboard.writeText(address);
      message.textContent = "Email address copied.";
    } catch {
      const r = document.createRange();
      r.selectNodeContents(mail);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(r);
      message.textContent = "The address is selected. Use your copy command.";
    }
  };
}
const localTime = $("[data-time]");
if (localTime) {
  const nowFormat = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Toronto",
    hour: "numeric",
    minute: "2-digit",
  });
  const showTime = () => {
    const now = new Date();
    localTime.dateTime = now.toISOString();
    localTime.textContent = nowFormat.format(now).toLowerCase();
  };
  showTime();
  setInterval(showTime, 30000);
}
