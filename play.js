function symbol(name) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  const path = document.createElementNS(ns, "path");
  const icon = {
    right: "M9 2h3v2h2v2h2v2h2v4h-2v2h-2v2h-2v2H9v-3h2v-2h2v-1H1V8h12V7h-2V5H9Z",
    restart: "M6 1h9v2h3v3h2v8h-2v3h-3v2H5v-2H2v-4h3v2h2v1h7v-2h2V6h-2V4H8v2H6v1h4v3H1V1h3v4h1V3h1Z",
    check: "M16 3h3v4h-3v3h-3v3h-3v3H8v2H6v-2H4v-3H1V9h3v2h3v2h1v-3h3V7h3V5h2Z",
    x: "M2 2h4v3h3v3h2V5h3V2h4v4h-3v3h-3v2h3v3h3v4h-4v-3h-3v-3H9v3H6v3H2v-4h3v-3h3V9H5V6H2Z",
    miss: "M2 8h16v4H2Z",
  };
  svg.setAttribute("viewBox", "0 0 20 20");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("shape-rendering", "crispEdges");
  svg.setAttribute("class", "px");
  path.setAttribute("fill", "currentColor");
  path.setAttribute("d", icon[name]);
  svg.append(path);
  return svg;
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
        : "Check your pattern or pick up a tile to move it.";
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
    report.textContent = "Study the pattern. When you’re ready, hide the tiles and put them back from memory.";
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
        : "A check marks a match. A cross marks a wrong guess. A dash shows a missing tile.";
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
