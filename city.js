// All three planning-status views share a camera. Architectural views are
// a separate, matched pair that follow the day/night control.
(() => {
  const figure = $(".comparison"),
    scene = $(".panorama"),
    slider = $("#compare");
  const tabs = $(".switches"),
    labels = all(".badge"),
    key = $(".legend");
  const left = $(".before", scene),
    right = $(".after", scene),
    handle = $(".handle");
  const hint = $("#slider-help");
  let selected = "future",
    current = "future",
    version = 0;
  const src = (mode, kind) => {
    if (mode !== "render") return "assets/work/status-" + kind + ".webp";
    return (
      "assets/studio/" +
      kind +
      "-" +
      (root.dataset.light || "day") +
      (scene.clientWidth * devicePixelRatio > 1000 ? "" : "-sm") +
      ".webp"
    );
  };
  function compare() {
    const value = +slider.value;
    scene.style.setProperty("--split", value + "%");
    labels[0].hidden = value === 100 || (scene.clientWidth * (100 - value)) / 100 < 81;
    labels[1].hidden = value === 0 || (scene.clientWidth * value) / 100 < 166;
    const end = current === "construction" ? "with construction" : "with proposals";
    slider.setAttribute("aria-valuetext", value + "% " + end + ", " + (100 - value) + "% existing");
  }
  async function switchTo(mode) {
    selected = mode;
    const id = ++version;
    const pair = [src(mode, "existing"), src(mode, mode === "construction" ? "construction" : "future")];
    figure.setAttribute("aria-busy", "true");
    try {
      await Promise.all(
        pair.map(async (path) => {
          const img = new Image();
          img.src = path;
          if (img.decode) await img.decode();
        }),
      );
      if (id !== version) return;
      [left.src, right.src] = pair;
      current = mode;
      scene.dataset.mode = mode;
      const construction = mode === "construction",
        render = mode === "render";
      right.alt = render
        ? "An architectural view of the skyline with proposed towers."
        : construction
          ? "Blue towers mark construction around Square One."
          : "Blue towers are under construction. Pink towers show proposals and approvals.";
      key.hidden = render;
      for (const item of all(".proposed,.pending", key)) item.hidden = construction;
      for (const btn of all("button", tabs)) btn.setAttribute("aria-pressed", String(btn.dataset.mode === mode));
      labels[1].textContent = construction ? "Under construction" : "With proposals";
      hint.textContent = "Drag to compare";
      if (+slider.value < 8) slider.value = "73";
      compare();
    } catch {
      if (id === version) {
        selected = current;
        hint.textContent = "That view didn’t load. Try again.";
      }
    } finally {
      if (id === version) figure.removeAttribute("aria-busy");
    }
  }
  for (const el of [left, handle, hint, tabs, slider]) el.hidden = false;
  slider.addEventListener("input", compare);
  for (const btn of all("button", tabs)) btn.addEventListener("click", () => switchTo(btn.dataset.mode));
  document.addEventListener("sitecolor", () => {
    if (selected === "render") switchTo(selected);
  });
  if ("ResizeObserver" in window) new ResizeObserver(compare).observe(scene);
  else addEventListener("resize", compare);
  compare();
})();
