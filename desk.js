const $ = (s, el = document) => el.querySelector(s);
const all = (s, el = document) => [...el.querySelectorAll(s)];
const menu = $(".menu"),
  nav = $("#navigation"),
  narrow = matchMedia("(max-width:700px)");
function toggleNav(open = false) {
  menu.hidden = !narrow.matches;
  nav.hidden = narrow.matches && !open;
  nav.classList.toggle("pop", narrow.matches);
  menu.setAttribute("aria-expanded", String(open));
  menu.firstChild.textContent = open ? "Close " : "Menu ";
}
toggleNav();
narrow.addEventListener("change", () => toggleNav());
menu.onclick = () => toggleNav(nav.hidden);
document.addEventListener("click", (e) => {
  if (narrow.matches && !nav.hidden && !e.target.closest(".mast")) toggleNav();
});
const find = $(".finder"),
  search = $(".search"),
  query = $("input", find),
  results = $("nav", find);
const directory = [
  ["Home", "./", "daniel sultan desk"],
  ["Future Mississauga", "future-mississauga.html", "buildings 3d map square one blender skyline city"],
  ["Compare the skyline", "future-mississauga.html#project-city", "proposals slider downtown"],
  ["Finance study tools", "cire.html", "investmentregulation.ca ifc prep cire exams practice quiz"],
  ["Mac apps and Raycast", "software.html", "software remo roku minigames berry wordkit extensions"],
  ["Projects", "portfolio.html", "independent work board game synapse experiments"],
  [
    "Banking experience",
    "history.html",
    "jobs td bmo neo financial personal banking associate customer service representative work history",
  ],
  ["Education and awards", "history.html#education", "scholarship rbc ignite live boldly grant"],
  ["About Daniel", "about.html", "bio"],
  ["Contact", "contact.html", "email linkedin github"],
  ["Résumé (PDF)", "assets/Daniel-Sultan-Public-Resume.pdf?v=20261213b", "resume cv"],
  ["Sources and credits", "proof.html", "attribution"],
];
function showMatches() {
  const q = query.value.trim().toLowerCase().split(/\s+/);
  results.replaceChildren();
  for (let [name, url, words] of directory) {
    if (!q.every((w) => (name + " " + words).toLowerCase().includes(w))) continue;
    const a = document.createElement("a");
    a.href = url;
    a.textContent = name;
    const mark = document.createElement("span");
    mark.textContent = "↗";
    mark.setAttribute("aria-hidden", "true");
    a.append(mark);
    a.onclick = () => find.close();
    results.append(a);
  }
  $("p", find).textContent = results.childElementCount ? "" : "No matches. Try “city”, “Mac” or “banking”.";
}
search.hidden = false;
search.onclick = () => {
  toggleNav();
  query.value = "";
  showMatches();
  find.showModal();
  query.focus();
};
$("button", find).onclick = () => find.close();
find.onclick = (e) => {
  if (e.target === find) find.close();
};
query.oninput = showMatches;
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    find.open ? find.close() : search.click();
  }
  if (e.key === "Escape" && narrow.matches && !nav.hidden) {
    toggleNav();
    menu.focus();
  }
  if (!find.open) return;
  const links = all("a", find),
    i = links.indexOf(document.activeElement);
  if (e.key === "Enter" && document.activeElement === query && links.length) {
    e.preventDefault();
    links[0].click();
  }
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    const j = i + (e.key === "ArrowDown" ? 1 : -1);
    (links[j] || query).focus();
  }
});
const cup = $(".coffee");
if (cup) {
  cup.hidden = false;
  const note = $("span", cup);
  const setCup = (open) => {
    note.hidden = !open;
    cup.setAttribute("aria-expanded", String(open));
    if (open)
      note.textContent =
        new Intl.DateTimeFormat("en-US", {
          timeZone: "America/Toronto",
          hour: "numeric",
          minute: "2-digit",
        }).format(new Date()) + " in Mississauga ☕";
  };
  cup.onclick = () => setCup(note.hidden);
  cup.onblur = () => setCup(false);
  cup.onkeydown = (e) => {
    if (e.key === "Escape") setCup(false);
  };
}
const work = $("#work");
if (work) {
  const panes = all(".demo"),
    tabs = all(".choices a");
  function select(id, scroll) {
    const pane = panes.find((p) => p.id === id) || panes[0];
    for (const p of panes) p.hidden = p !== pane;
    tabs.forEach((tab) => {
      if (tab.hash === "#" + pane.id) tab.setAttribute("aria-current", "true");
      else tab.removeAttribute("aria-current");
    });
    if (scroll) {
      const tab = tabs.find((a) => a.hash === "#" + pane.id);
      tab.focus({ preventScroll: true });
      work.scrollIntoView({
        behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "instant" : "smooth",
      });
    }
  }
  const fromUrl = () =>
    ({
      "#portfolio-ifc": "project-learning",
      "#portfolio-cire": "project-learning",
      "#portfolio-caps-lock": "project-software",
    })[location.hash] || location.hash.slice(1);
  select(fromUrl(), false);
  for (const a of all("[data-go]"))
    a.onclick = (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if (location.hash !== a.hash) history.pushState(null, "", a.hash);
      select(a.hash.slice(1), true);
    };
  window.addEventListener("hashchange", () => select(fromUrl(), location.hash.startsWith("#project-")));
}
for (const range of all(".scene input")) {
  range.addEventListener("input", () => {
    range.parentElement.style.setProperty("--split", range.value + "%");
    range.setAttribute(
      "aria-valuetext",
      range.value + "% existing, " + (100 - Number(range.value)) + "% with proposals",
    );
  });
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
for (const quiz of all(".quiz")) {
  const question = $("h3", quiz),
    options = $(".options", quiz),
    feedback = $("[role=status]", quiz),
    next = $(".again", quiz);
  let i = 0;
  function render() {
    const [prompt, answers, correct, explanation] = questions[i];
    $(".qmeta span", quiz).textContent = "Practice · " + (i + 1) + " of " + questions.length;
    question.textContent = prompt;
    options.replaceChildren();
    feedback.textContent = "";
    next.hidden = true;
    answers.forEach((answer, j) => {
      const b = document.createElement("button"),
        letter = document.createElement("b");
      letter.textContent = "ABCD"[j];
      b.append(letter, answer);
      b.onclick = () => {
        for (const button of options.children) button.disabled = true;
        options.children[correct].classList.add("correct");
        if (j !== correct) b.classList.add("wrong");
        feedback.textContent =
          (j === correct ? "Correct. " : "The answer is " + answers[correct] + ". ") + explanation;
        next.hidden = false;
        next.textContent = i === questions.length - 1 ? "Try again ↻" : "Next question →";
      };
      options.append(b);
    });
  }
  next.onclick = () => {
    i = (i + 1) % questions.length;
    render();
    question.focus({ preventScroll: true });
  };
  render();
  quiz.hidden = false;
}
const copy = $("#copy-email");
if (copy && navigator.clipboard) {
  copy.hidden = false;
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText($(".mail").textContent.trim());
      $("#feedback").textContent = "Email address copied.";
    } catch {
      $("#feedback").textContent = "Select the email address above to copy it.";
    }
  };
}
