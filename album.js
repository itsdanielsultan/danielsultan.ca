(() => {
  const album = $(".album"),
    selector = $(".selector", album);
  const pages = all(".memory", album),
    buttons = all(".picks button", album),
    position = $("#position", album);
  let active = 0;
  const select = (number, save = false) => {
    active = (number + pages.length) % pages.length;
    buttons.forEach((el, i) => {
      el.setAttribute("aria-pressed", String(i === active));
      pages[i].hidden = i !== active;
    });
    position.textContent = active + 1 + " / " + pages.length;
    if (save) history.replaceState(null, "", "#" + pages[active].id);
  };
  function follow() {
    const key = location.hash.slice(1),
      anchor = document.getElementById(key);
    const idx = pages.indexOf(anchor?.closest(".memory"));
    if (idx >= 0) select(idx);
    else if (/^memory-\d+$/.test(key)) {
      const n = Number(key.split("-")[1]);
      const year = n < 4 ? 2024 : n < 13 ? 2025 : 2026;
      const replacement = document.getElementById("year-" + year)?.closest(".memory");
      select(Math.max(0, pages.indexOf(replacement)), true);
    } else select(0);
  }
  follow();
  selector.hidden = false;
  album.classList.add("open-book");
  buttons.forEach((el, i) => el.addEventListener("click", () => select(i, true)));
  $(".left", selector).addEventListener("click", () => select(active - 1, true));
  $(".right", selector).addEventListener("click", () => select(active + 1, true));
  addEventListener("hashchange", follow);
  document.addEventListener("albumchange", (e) => select(e.detail, true));
  document.addEventListener("keydown", (e) => {
    if (
      e.altKey ||
      e.shiftKey ||
      e.ctrlKey ||
      e.metaKey ||
      e.defaultPrevented ||
      $("#viewer").open ||
      e.target.closest("header")
    )
      return;
    if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    e.preventDefault();
    const focus = buttons.includes(document.activeElement);
    const viewing = document.activeElement.closest(".photograph");
    select(active + (e.key === "ArrowLeft" ? -1 : 1), true);
    if (focus) buttons[active].focus({ preventScroll: true });
    if (viewing) $("a", pages[active]).focus({ preventScroll: true });
  });
})();
