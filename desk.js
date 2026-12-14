// A small static site. Links, the main gallery and the project index also work without JS.
const $ = (sel, root = document) => root.querySelector(sel);
const all = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const root = document.documentElement;
const lighting = $(".lighting");
const color = $('meta[name="theme-color"]');
const home = document.body.classList.contains("home");
function applyLight(value) {
  const dark = value === "night";
  root.dataset.light = value;
  const label = dark ? "Switch to day" : "Switch to night";
  lighting.title = label;
  lighting.setAttribute("aria-label", label);
  color.content = home && !root.classList.contains("in-story") && !dark ? "#1395fb" : "#0b1637";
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
  const swaps = all(".backdrop img, .daniel, .room img")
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
  if (home && "decode" in HTMLImageElement.prototype && !(await prepareLight(next))) return;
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
const menu = $(".menu"),
  nav = $("#journey-menu");
const small = matchMedia("(max-width:840px)");
function showMenu(open = false) {
  menu.hidden = false;
  menu.setAttribute("aria-expanded", String(open));
  menu.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  nav.classList.toggle("open", open);
}
showMenu();
menu.addEventListener("click", () => {
  const open = !nav.classList.contains("open");
  showMenu(open);
  if (open) $("a", nav).focus({ preventScroll: true });
});
small.addEventListener("change", () => showMenu());
document.addEventListener("click", (ev) => {
  if (nav.classList.contains("open") && !ev.target.closest(".menu")) showMenu();
});
document.addEventListener("focusin", (ev) => {
  if (nav.classList.contains("open") && !ev.target.closest("#journey-menu,.menu")) showMenu();
});
document.addEventListener("keydown", (ev) => {
  if (ev.key === "Escape" && nav.classList.contains("open")) {
    showMenu();
    menu.focus();
  }
});
for (const d of all("dialog")) {
  $(".close", d).addEventListener("click", () => d.close());
  d.addEventListener("click", (ev) => {
    if (ev.target !== d) return;
    const r = d.getBoundingClientRect();
    if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) d.close();
  });
}
const search = $(".search"),
  finder = $(".finder"),
  results = $("nav", finder),
  input = $("input", finder);
const pages = [
  ["My story", "./#beginning", "arcade life school soccer creator childhood"],
  ["Album", "album.html", "photographs memories illustrations photos pictures"],
  ["Projects", "portfolio.html", "all gallery"],
  ["Explore my desk", "./#desk", "objects blender 3d illustrated table"],
  [
    "Future Mississauga",
    "future-mississauga.html",
    "buildings atlas model city blender skyline square one downtown towers",
  ],
  ["Mac apps", "software.html", "software macOS apple utilities"],
  ["Finance study tools", "cire.html", "exam finance learning flashcards"],
  [
    "Work experience",
    "history.html",
    "td personal banking associate bmo customer service representative neo financial sales specialist tim hortons teaching camp tutor coaching",
  ],
  ["About Daniel", "about.html", "profile sultan background"],
  ["Spin the miniature", "about.html#miniature", "3d desk blender model mississauga skyline turn rotate city"],
  ["Contact", "contact.html", "email linkedin github message"],
  ["Résumé", "assets/Daniel-Sultan-Public-Resume.pdf?v=20261213f", "pdf resume cv"],
  ["Raycast extensions", "software.html#raycast", "mac developer launcher desktop commands"],
  ["Electromagnetic crane", "portfolio.html#crane", "electromagnet coil washers physics"],
  ["Synapse", "synapse.html", "physical game memory play board tiles"],
  ["Erindale Community Centre", "portfolio.html#erindale", "model fusion floor design centre"],
  ["Regulation Change Desk", "portfolio.html#regulation-change-desk", "study software prototype changes finance"],
  ["StudyBuy", "portfolio.html#studybuy", "study books prototype shopping"],
  ["Pocket Outside", "portfolio.html#pocket-outside", "walk browser park"],
  ["Little Pile", "portfolio.html#little-pile", "notes browser markdown"],
  ["Scope Slip", "portfolio.html#scope-slip", "freelance browser outline"],
  ["Remo", "software.html#remo", "mac roku tv remote"],
  ["Wordkit", "software.html#wordkit", "mac offline text json"],
  ["Minigames by Berry", "software.html#berry", "offline games mac"],
  ["Mic Mini Monitor", "software.html#mic", "mac microphones recording battery"],
  ["IFC Prep", "cire.html#ifc-prep", "finance investment funds canada"],
  ["InvestmentRegulation.ca", "cire.html#cire", "finance canadian investment regulatory exam cire"],
  ["Calculus", "portfolio.html#calculus", "math lessons"],
  [
    "Recognition and education",
    "history.html#education",
    "school woodlands Ontario Scholar scholarship rbc ignite grant live boldly",
  ],
  ["Writing and art", "about.html#writing", "medium subway one more version haarlem art"],
  ["Credits", "proof.html", "source references licence attribution openstreetmap ontario city"],
  ...[
    "Caps Lock",
    "Motion Cues",
    "Microsoft Word",
    "Affinity",
    "Pocket Scratchpad",
    "Plasticity",
    "Cleft Notes",
    "Brain.fm",
    "Downie",
    "Highlight AI",
    "Sunflower",
    "Alter Actions",
    "wikiHow",
    "Cotypist",
    "LaunchOS Layout Search",
    "Cluely",
  ].map((name) => [
    name,
    "software.html#" + name.toLowerCase().replace(/[ .]/g, "-").replace("highlight-ai", "highlight"),
    "raycast extension",
  ]),
];
const fold = (s) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
function searchSite() {
  results.replaceChildren();
  const terms = fold(input.value.trim()).split(/\s+/);
  for (const [name, href, keywords] of pages) {
    if (!terms.every((q) => fold(name + " " + keywords).includes(q))) continue;
    const a = document.createElement("a");
    a.href = href;
    a.textContent = name;
    const icon = document.createElement("span");
    icon.textContent = "↗";
    icon.setAttribute("aria-hidden", "true");
    a.append(icon);
    a.onclick = () => finder.close();
    results.append(a);
    if (!terms[0] && results.childElementCount === 8) break;
  }
  results.scrollTop = 0;
  $("[role=status]", finder).textContent = results.childElementCount
    ? ""
    : "No matches. Try “city”, “Mac” or “banking”.";
}
if (typeof finder.showModal === "function") search.hidden = false;
search.addEventListener("click", () => {
  showMenu();
  input.value = "";
  searchSite();
  finder.showModal();
  input.focus();
});
input.addEventListener("input", searchSite);
finder.addEventListener("keydown", (ev) => {
  if (ev.altKey || ev.shiftKey || ev.ctrlKey || ev.metaKey) return;
  const links = all("a", results),
    n = links.indexOf(document.activeElement);
  if (ev.key === "Enter" && document.activeElement === input && links.length) {
    ev.preventDefault();
    links[0].click();
  }
  if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
    ev.preventDefault();
    const focus = links[n + (ev.key === "ArrowDown" ? 1 : -1)] || input;
    focus.focus();
  }
});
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
if (home) {
  const legacy = {
    "#td": "history.html#td",
    "#bmo": "history.html#bmo",
    "#neo-financial": "history.html#neo-financial",
    "#experience": "history.html",
    "#work": "portfolio.html",
    "#story": "./#beginning",
    "#album": "album.html",
    "#select-city": "./#desk",
    "#select-software": "./#desk",
    "#select-learning": "./#desk",
    "#project-city": "future-mississauga.html",
    "#project-learning": "cire.html",
    "#project-software": "software.html",
  };
  if (Object.hasOwn(legacy, location.hash)) location.replace(legacy[location.hash]);
}

// Retain direct links to each project even after narrowing the list.
const filters = $(".filters");
if (filters) {
  const buttons = all("[data-show]", filters),
    cards = all("[data-kind]"),
    count = $("#list-count");
  filters.hidden = false;
  const filter = (tag) => {
    let shown = 0;
    for (const b of buttons) b.setAttribute("aria-pressed", String(b.dataset.show === tag));
    for (const item of cards) {
      item.hidden = tag !== "all" && !item.dataset.kind.split(" ").includes(tag);
      if (!item.hidden) shown++;
    }
    count.textContent = shown + (shown === 1 ? " project" : " projects");
    const heading = $(".project-index h2");
    if (heading)
      heading.textContent =
        tag === "all" ? "More projects" : $(".top-shelf article:not([hidden])") ? "More projects" : "Experiments";
  };
  for (const b of buttons)
    b.addEventListener("click", () => {
      filter(b.dataset.show);
      const target = document.getElementById(location.hash.slice(1));
      if (target?.closest("[data-kind]")?.hidden)
        history.replaceState(null, "", location.pathname + location.search);
    });
  const showDirect = () => {
    const target = document.getElementById(location.hash.slice(1));
    if (target?.closest("[data-kind]")?.hidden) {
      filter("all");
      target.scrollIntoView({ block: "start" });
    }
  };
  addEventListener("hashchange", showDirect);
  addEventListener("pageshow", showDirect);
}
const viewer = $("#lightbox");
if (viewer && typeof viewer.showModal === "function") {
  const stage = $(".stage", viewer);
  const photo = new Image(),
    caption = $("#photo-caption", viewer),
    counter = $("#counter", viewer);
  photo.id = "viewer-photo";
  photo.alt = "";
  stage.append(photo);
  const prev = $(".previous", viewer),
    next = $(".next", viewer);
  let items = [],
    current = 0,
    swipe = null;
  const move = (i) => {
    current = (i + items.length) % items.length;
    let [src, desc] = items[current];
    photo.classList.add("pending");
    photo.onload = () => {
      viewer.classList.toggle("tall", photo.naturalHeight > photo.naturalWidth);
      photo.classList.remove("pending");
    };
    photo.onerror = () => {
      photo.classList.remove("pending");
      caption.textContent = "This image could not be loaded. Try the link again.";
    };
    photo.alt = items[current][2] || desc;
    photo.src = src;
    caption.textContent = desc;
    counter.textContent = items.length > 1 ? current + 1 + " of " + items.length : "";
    prev.hidden = next.hidden = items.length === 1;
    const following = items[(current + 1) % items.length];
    if (items.length > 1) {
      const i = new Image();
      i.src = following[0];
    }
  };
  for (const el of all("[data-gallery], [data-album]")) {
    el.setAttribute("aria-haspopup", "dialog");
    el.addEventListener("click", (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      items = el.hasAttribute("data-album")
        ? all("[data-album]").map((a) => [a.href, a.dataset.album, a.querySelector("img").alt])
        : JSON.parse(el.dataset.gallery);
      $("#viewer-title", viewer).textContent = el.dataset.title;
      move(Number(el.dataset.initial) || 0);
      viewer.showModal();
      viewer.scrollTop = 0;
    });
  }
  prev.onclick = () => move(current - 1);
  next.onclick = () => move(current + 1);
  viewer.addEventListener("keydown", (ev) => {
    if (ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
    if (ev.key === "ArrowLeft" || ev.key === "ArrowRight") {
      ev.preventDefault();
      move(current + (ev.key === "ArrowLeft" ? -1 : 1));
    }
  });
  stage.addEventListener("pointerdown", (e) => {
    if (e.isPrimary) swipe = [e.clientX, e.clientY];
  });
  stage.addEventListener("pointercancel", () => (swipe = null));
  stage.addEventListener("pointerup", (e) => {
    if (!swipe) return;
    const dx = e.clientX - swipe[0],
      dy = e.clientY - swipe[1];
    if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.4 && items.length > 1)
      move(current + (dx > 0 ? -1 : 1));
    swipe = null;
  });
}
const range = $(".scene input[type=range]");
if (range) {
  const surface = range.parentElement,
    time = $(".time-view");
  range.hidden = time.hidden = false;
  function compare() {
    const p = Number(range.value);
    surface.style.setProperty("--split", p + "%");
    range.setAttribute("aria-valuetext", p + "% existing, " + (100 - p) + "% with proposals");
    const [first, second] = all(".scene-labels span", surface);
    const width = surface.clientWidth;
    first.style.visibility = (p * width) / 100 >= first.offsetWidth + width * 0.025 + 10 ? "visible" : "hidden";
    second.style.visibility =
      ((100 - p) * width) / 100 >= second.offsetWidth + width * 0.025 + 10 ? "visible" : "hidden";
    surface.style.setProperty("--knob", "clamp(24px," + p + "%,calc(100% - 24px))");
  }
  range.addEventListener("input", compare);
  new ResizeObserver(compare).observe(surface);
  document.fonts.ready.then(compare);
  compare();
  function sceneLight(mode) {
    time.dataset.view = mode;
    $("span", time).textContent = mode === "night" ? "Day view" : "Night view";
    updatePictures(mode, all("[data-timed]", surface));
  }
  time.onclick = () => sceneLight(time.dataset.view === "night" ? "day" : "night");
  document.addEventListener("sitecolor", (e) => sceneLight(e.detail));
  sceneLight(root.dataset.light || "day");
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

const questions = [
  [
    "A consumer price index increases from 125 to 130 over one year. What is the inflation rate measured by that change?",
    ["5.0%", "4.0%", "104.0%", "3.85%"],
    1,
    "The index rose by 5 points. Divide that change by the starting value of 125 to get 0.04, or 4%.",
  ],
  [
    "An investor buys $8,000 face value of a bond with a 4.5% annual coupon paid semi-annually. How much is each coupon payment?",
    ["$90", "$180", "$400", "$360"],
    1,
    "The annual payment is $8,000 × 4.5% = $360. The bond pays twice a year, so each payment is $180.",
  ],
  [
    "A bond with $1,000 face value and a 4% annual coupon trades for $950. What is its current yield, ignoring fees?",
    ["About 4.21%", "4.00%", "About 5.26%", "About 3.80%"],
    0,
    "The coupon pays $40 a year. Divide $40 by the $950 market price to get a current yield of about 4.21%.",
  ],
];

const quiz = $(".quiz");
if (quiz) {
  const title = $("h3", quiz),
    choices = $(".options", quiz),
    status = $("[role=status]", quiz);
  const next = $(".again", quiz);
  let index = 0;
  function showQuestion() {
    const [text, answers, key, explanation] = questions[index];
    title.textContent = text;
    $(".qmeta span", quiz).textContent = "Question " + (index + 1) + " of " + questions.length;
    choices.replaceChildren();
    status.textContent = "";
    next.hidden = true;
    for (const [i, answer] of answers.entries()) {
      const choice = document.createElement("button");
      const letter = document.createElement("b");
      letter.textContent = "ABCD"[i];
      choice.append(letter, document.createTextNode(answer));
      choice.onclick = () => {
        for (const button of choices.children) button.disabled = true;
        const correct = choices.children[key];
        correct.classList.add("correct");
        correct.append(symbol("check"));
        if (i !== key) {
          choice.classList.add("wrong");
          choice.append(symbol("x"));
        }
        status.textContent = (key === i ? "Correct. " : "The answer is " + answers[key] + ". ") + explanation;
        next.hidden = false;
        next.textContent = index + 1 === questions.length ? "Try again" : "Next question";
        next.append(symbol(index + 1 === questions.length ? "restart" : "right"));
        next.focus({ preventScroll: true });
        if (next.getBoundingClientRect().bottom > innerHeight) next.scrollIntoView({ block: "nearest" });
      };
      choices.append(choice);
    }
  }
  next.onclick = () => {
    index = (index + 1) % questions.length;
    showQuestion();
    title.focus({ preventScroll: true });
    const r = quiz.getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight) quiz.scrollIntoView({ block: "start" });
  };
  showQuestion();
  quiz.hidden = false;
}
function symbol(name) {
  const ns = "http://www.w3.org/2000/svg";
  const el = document.createElementNS(ns, "svg");
  const path = document.createElementNS(ns, "path");
  const d = {
    check: "m5 12 4 4 10-10",
    x: "m6 6 12 12M6 18 18 6",
    right: "M4 12h16m-7-7 7 7-7 7",
    restart: "M3 4v6h6M3 10a9 9 0 1 1 2 8",
    miss: "M5 12h14",
    left: "M20 12H4m7 7-7-7 7-7",
  };
  el.setAttribute("viewBox", "0 0 24 24");
  el.setAttribute("aria-hidden", "true");
  el.setAttribute("class", "icon");
  path.setAttribute("d", d[name]);
  path.setAttribute("stroke", "currentColor");
  path.setAttribute("stroke-linecap", "round");
  path.setAttribute("stroke-linejoin", "round");
  path.setAttribute("stroke-width", "2.3");
  path.setAttribute("fill", "none");
  el.appendChild(path);
  return el;
}
// Five rounds, no timer and no saved scores. Reuse cells to preserve keyboard focus.
const game = $(".game");
if (game) {
  const board = $(".board", game),
    turn = $("#round"),
    title = $("#play-title"),
    report = $("#play-report");
  const play = $("#play"),
    reset = $("#reset");
  const squares = [],
    selected = new Set();
  let pattern = [],
    round = 0,
    phase = "study",
    points = 0;
  let roving = 0;
  const size = 5,
    last = 5;
  const moveFocus = (index) => {
    squares[roving].tabIndex = -1;
    roving = index;
    squares[roving].tabIndex = 0;
  };
  for (let i = 0; i < size * size; i++) {
    const cell = document.createElement("button");
    cell.type = "button";
    cell.tabIndex = i === 0 ? 0 : -1;
    cell.addEventListener("focus", () => moveFocus(i));
    cell.addEventListener("click", () => {
      if (phase !== "place") return;
      moveFocus(i);
      if (selected.has(i)) selected.delete(i);
      else if (selected.size === pattern.length) {
        report.textContent =
          "You’ve placed all " + pattern.length + " tiles. Select one to move it, or check the pattern.";
        return;
      } else selected.add(i);
      const left = pattern.length - selected.size;
      report.textContent = left
        ? left === 1
          ? "One tile left."
          : left + " tiles left."
        : "Ready? You can move a tile or check your pattern.";
      play.disabled = left !== 0;
      paint();
    });
    cell.addEventListener("keydown", (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const step = { ArrowUp: -size, ArrowDown: size, ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      const target = i + step;
      if (Math.abs(step) === 1 && Math.floor(target / size) !== Math.floor(i / size)) return;
      if (squares[target]) squares[target].focus({ preventScroll: true });
    });
    squares.push(cell);
    board.appendChild(cell);
  }
  function paint() {
    squares.forEach((cell, i) => {
      const answer = pattern.includes(i),
        picked = selected.has(i);
      let state = "",
        mark = "",
        occupied = phase === "study" ? answer : picked;
      if (phase === "score") {
        if (picked && answer) {
          state = "match";
          mark = "check";
        } else if (answer) {
          state = "miss";
          mark = "miss";
        } else if (picked) {
          state = "off";
          mark = "x";
        }
        occupied = answer || picked;
      }
      cell.className = state;
      cell.setAttribute("aria-disabled", String(phase !== "place"));
      cell.setAttribute("aria-pressed", String(occupied));
      const kind = { match: "correct", miss: "missed", off: "incorrect" }[state] || (occupied ? "tile" : "empty");
      cell.setAttribute(
        "aria-label",
        "Row " + (1 + Math.floor(i / size)) + ", column " + (1 + (i % size)) + ", " + kind,
      );
      cell.replaceChildren();
      if (occupied) {
        const stone = document.createElement("span");
        stone.className = "stone";
        if (mark) stone.append(symbol(mark));
        cell.append(stone);
      }
    });
  }
  function setAction(label, icon = "right") {
    play.disabled = false;
    $("span", play).textContent = label;
    $("svg", play).replaceWith(symbol(icon));
  }
  function study(newRound) {
    round = newRound;
    if (round === 1) points = 0;
    const pool = Array.from({ length: 25 }, (_, i) => i);
    pattern = [];
    for (let i = 0; i < round + 2; i++) pattern.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    phase = "study";
    selected.clear();
    moveFocus(0);
    turn.textContent = "Round " + round + " of " + last;
    title.textContent = "Remember " + pattern.length + " tiles";
    report.textContent = "Take as long as you like. Each round adds one more tile.";
    setAction("Hide tiles");
    reset.hidden = round === 1;
    paint();
  }
  function place() {
    phase = "place";
    title.textContent = "Rebuild the pattern";
    report.textContent = "Select " + pattern.length + " squares. Select a square again to remove its tile.";
    setAction("Check pattern", "check");
    reset.hidden = false;
    play.disabled = true;
    paint();
    squares[0].focus({ preventScroll: true });
  }
  function score() {
    if (selected.size !== pattern.length) return;
    phase = "score";
    const n = pattern.filter((i) => selected.has(i)).length;
    points += n;
    const finish = round === last;
    title.textContent = n + " of " + pattern.length + " correct";
    const verdict =
      n === pattern.length
        ? "A perfect match."
        : "Checks are matches. Crosses mark misplaced tiles and dashes show the ones you missed.";
    report.textContent = verdict + (finish ? " You matched " + points + " of 25 tiles in five rounds." : "");
    setAction(finish ? "Play again" : "Next round", finish ? "restart" : "right");
    reset.hidden = finish;
    paint();
  }
  play.addEventListener("click", () => {
    if (phase === "study") place();
    else if (phase === "place") score();
    else study(round === last ? 1 : round + 1);
  });
  reset.addEventListener("click", () => {
    study(1);
    play.focus({ preventScroll: true });
  });
  game.hidden = false;
  study(1);
}

// Load the interactive miniature only if someone asks to handle it.
const miniature = $(".spin");
if (miniature) {
  const button = $(".turn-on", miniature);
  const original = $("img", miniature),
    controls = $(".spin-controls", miniature),
    status = $("[role=status]", miniature);
  button.hidden = false;
  button.onclick = async () => {
    if (button.disabled) return;
    button.disabled = true;
    const viaKeys = button.matches(":focus-visible");
    button.textContent = "Loading miniature…";
    const canvas = document.createElement("canvas");
    const tau = 2 * Math.PI;
    const startAngle = (28 / 360) * tau;
    let angle = startAngle,
      tilt = 0.413,
      drawing = null,
      turn = 0,
      last = 0;
    function still() {
      const frame = Math.round(((angle - startAngle) * 8) / tau + 8 * 1000) % 8;
      original.src = frame ? "assets/studio/turn-" + frame + ".webp" : "assets/studio/miniature.webp";
      original.alt = "The downtown miniature, angle " + (frame + 1) + " of 8.";
      status.textContent = original.alt;
    }
    function fallback() {
      drawing = null;
      canvas.remove();
      original.hidden = false;
      miniature.classList.remove("rendering");
      still();
    }
    function paint() {
      if (drawing) drawing(angle, tilt);
      else still();
    }
    function adjust(direction) {
      cancelAnimationFrame(turn);
      const from = angle,
        dist = (drawing ? tau / 12 : tau / 8) * direction;
      const begin = performance.now();
      const render = (t) => {
        const f = Math.max(0, Math.min(1, (t - begin) / 260));
        angle = from + (1 - (1 - f) ** 3) * dist;
        paint();
        if (f < 1) turn = requestAnimationFrame(render);
      };
      if (drawing && !matchMedia("(prefers-reduced-motion:reduce)").matches) turn = requestAnimationFrame(render);
      else {
        angle += dist;
        paint();
      }
    }
    function resetView() {
      cancelAnimationFrame(turn);
      angle = startAngle;
      tilt = 0.413;
      paint();
    }
    const reset = $(".start-angle", miniature);
    $(".turn-left", miniature).onclick = () => adjust(-1);
    $(".turn-right", miniature).onclick = () => adjust(1);
    reset.onclick = resetView;
    try {
      const mod = await import("./assets/studio/turntable.js");
      drawing = await mod.renderer(canvas);
      canvas.setAttribute(
        "aria-label",
        "3D miniature of Mississauga. Drag to turn, or use the arrow keys. Home resets the view.",
      );
      canvas.setAttribute("role", "img");
      canvas.tabIndex = 0;
      miniature.insertBefore(canvas, controls);
      original.hidden = true;
      miniature.classList.add("rendering");
      const observe = new ResizeObserver(() => {
        if (drawing) paint();
      });
      observe.observe(canvas);
      canvas.addEventListener("webglcontextlost", () => {
        observe.disconnect();
        fallback();
      });
      canvas.addEventListener("keydown", (e) => {
        if (e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
        if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home"].includes(e.key)) return;
        e.preventDefault();
        if (e.key === "ArrowLeft") adjust(-1);
        if (e.key === "ArrowRight") adjust(1);
        if (e.key === "Home") resetView();
        if (e.key === "ArrowUp" || e.key === "ArrowDown") {
          tilt = Math.max(0.21, Math.min(0.84, tilt + (e.key === "ArrowUp" ? 0.12 : -0.12)));
          paint();
        }
      });
      let hold = null;
      canvas.onpointerdown = (e) => {
        if (e.button !== 0 || !e.isPrimary) return;
        cancelAnimationFrame(turn);
        canvas.setPointerCapture(e.pointerId);
        hold = { x: e.clientX, y: e.clientY, u: angle, a: tilt };
      };
      canvas.onpointermove = (e) => {
        if (!hold || !canvas.hasPointerCapture(e.pointerId)) return;
        angle = hold.u - ((e.clientX - hold.x) * 6) / canvas.clientWidth;
        if (e.pointerType !== "touch")
          tilt = Math.max(0.21, Math.min(0.84, hold.a + (e.clientY - hold.y) * 0.006));
        cancelAnimationFrame(last);
        last = requestAnimationFrame(paint);
      };
      canvas.onlostpointercapture = () => {
        hold = null;
      };
      status.textContent = "Drag the miniature or use the arrow keys to look around.";
    } catch {
      fallback();
    }
    controls.hidden = false;
    button.hidden = true;
    paint();
    if (viaKeys) (drawing ? canvas : reset).focus({ preventScroll: true });
    if (drawing) adjust(1);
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
const panorama = $(".panorama");
if (panorama) {
  const eras = all("[data-era]", panorama);
  const choose = (era) => {
    const today = era === "existing";
    panorama.dataset.view = era;
    for (const b of eras) b.setAttribute("aria-pressed", String(era === b.dataset.era));
    $(".today-sky", panorama).setAttribute("aria-hidden", String(!today));
    $(".future-sky", panorama).setAttribute("aria-hidden", String(today));
  };
  for (const b of eras) b.onclick = () => choose(b.dataset.era);
  $(".era-switch", panorama).hidden = false;
}
