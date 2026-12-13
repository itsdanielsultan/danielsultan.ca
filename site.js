const clockFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Toronto",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});
function localTime() {
  const now = new Date(),
    parts = Object.fromEntries(clockFormat.formatToParts(now).map(({ type, value }) => [type, value]));
  const minute = Number(parts.minute),
    hour = Number(parts.hour);
  document.querySelector("#time").textContent =
    hour + ":" + parts.minute + " " + parts.dayPeriod.replaceAll(".", "").toUpperCase();
  document.querySelector("#hours").setAttribute("transform", "rotate(" + (hour * 30 + minute / 2) + " 20 20)");
  document.querySelector("#minutes").setAttribute("transform", "rotate(" + minute * 6 + " 20 20)");
  document.querySelector(".clock").classList.add("ready");
}
localTime();
setInterval(localTime, 15000);
const menu = document.querySelector(".menu"),
  nav = document.querySelector("#navigation"),
  small = matchMedia("(max-width:760px)");
function toggle(open) {
  menu.hidden = !small.matches;
  nav.hidden = small.matches && !open;
  menu.setAttribute("aria-expanded", String(open));
  menu.firstChild.textContent = open ? "Close " : "Menu ";
}
toggle(false);
small.addEventListener("change", () => toggle(false));
menu.addEventListener("click", () => toggle(nav.hidden));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && small.matches && !nav.hidden) {
    toggle(false);
    menu.focus();
  }
});
const copy = document.querySelector("#copy-email");
if (copy && navigator.clipboard) {
  copy.hidden = false;
  copy.onclick = async () => {
    const status = document.querySelector("#feedback");
    try {
      await navigator.clipboard.writeText(document.querySelector(".mail").textContent.trim());
      status.textContent = "Email address copied.";
    } catch {
      status.textContent = "Select the email address above to copy it.";
    }
  };
}
for (const gallery of document.querySelectorAll(".gallery")) {
  const stage = gallery.querySelector(".stage"),
    slides = [...gallery.querySelectorAll(".slide")],
    dialog = gallery.querySelector("dialog");
  let index = 0;
  function show(n) {
    index = (n + slides.length) % slides.length;
    slides.forEach((el, i) => (el.hidden = i !== index));
    const current = slides[index],
      img = current.querySelector("img");
    const count = [index + 1, slides.length].map((num) => String(num).padStart(2, "0")).join(" / ");
    gallery.querySelector(".count").textContent = count;
    if (dialog.open) {
      const large = img.cloneNode();
      large.loading = "eager";
      dialog.querySelector(".full").replaceChildren(large);
      dialog.querySelector(".details").textContent =
        count + " · " + current.querySelector("a").textContent.trim();
    }
  }
  stage.querySelector(".controls").hidden = false;
  const zoom = stage.querySelector(".zoom");
  zoom.hidden = false;
  zoom.onclick = () => {
    dialog.showModal();
    show(index);
  };
  dialog.querySelector(".close").onclick = () => dialog.close();
  for (const b of gallery.querySelectorAll(".prev,.next"))
    b.onclick = () => show(index + (b.matches(".prev") ? -1 : 1));
  gallery.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      show(index + (e.key === "ArrowRight" ? 1 : -1));
    }
  });
  let start;
  gallery.addEventListener(
    "touchstart",
    (e) => {
      start = e.touches.length === 1 ? e.touches[0] : null;
    },
    { passive: true },
  );
  gallery.addEventListener(
    "touchend",
    (e) => {
      if (!start) return;
      const dx = e.changedTouches[0].clientX - start.clientX,
        dy = e.changedTouches[0].clientY - start.clientY;
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.7) show(index + (dx < 0 ? 1 : -1));
      start = null;
    },
    { passive: true },
  );
}
