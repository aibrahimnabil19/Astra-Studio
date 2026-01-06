/* Astra Studio — vanilla interactions
   ----------------------------------------------------- */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

/* -------------------------
   Theme
-------------------------- */
const themeToggle = $("#themeToggle");
const themeText = $("#themeText");

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem("astra_theme", theme);
  themeText.textContent = theme === "light" ? "Light" : "Dark";
  // update meta theme-color for nicer mobile address bar tint
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", theme === "light" ? "#eef2ff" : "#0b0f1a");
}

(function initTheme() {
  const saved = localStorage.getItem("astra_theme");
  if (saved) return applyTheme(saved);

  const prefersLight = window.matchMedia?.("(prefers-color-scheme: light)")?.matches;
  applyTheme(prefersLight ? "light" : "dark");
})();

themeToggle?.addEventListener("click", () => {
  const cur = document.documentElement.dataset.theme || "dark";
  applyTheme(cur === "dark" ? "light" : "dark");
  toast("Theme toggled", `Now using ${document.documentElement.dataset.theme} mode.`);
});

/* -------------------------
   Mobile nav
-------------------------- */
const navToggle = $("#navToggle");
const navLinks = $("#navLinks");

navToggle?.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("is-open");
  navToggle.setAttribute("aria-expanded", String(isOpen));
});

/* Close nav when clicking a link (mobile) */
$$(".nav__link").forEach(a => {
  a.addEventListener("click", () => {
    if (navLinks.classList.contains("is-open")) {
      navLinks.classList.remove("is-open");
      navToggle?.setAttribute("aria-expanded", "false");
    }
  });
});

/* -------------------------
   Header shadow on scroll + progress bar
-------------------------- */
const header = $("#header");
const progressBar = $("#progressBar");

function onScroll() {
  const y = window.scrollY || 0;
  header?.classList.toggle("is-scrolled", y > 6);

  const doc = document.documentElement;
  const max = doc.scrollHeight - doc.clientHeight;
  const pct = max > 0 ? (y / max) * 100 : 0;
  if (progressBar) progressBar.style.width = `${pct}%`;
}

window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

/* Back to top */
$("#backToTop")?.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

/* Year */
$("#year").textContent = String(new Date().getFullYear());

/* -------------------------
   Reveal on scroll
-------------------------- */
const revealEls = $$(".reveal");
const io = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.classList.add("is-in");
      io.unobserve(e.target);
    }
  });
}, { threshold: 0.12 });

revealEls.forEach(el => io.observe(el));

/* -------------------------
   Active nav link based on sections
-------------------------- */
const sections = ["work", "services", "process", "pricing", "faq", "contact"]
  .map(id => document.getElementById(id))
  .filter(Boolean);

const navMap = new Map();
$$(".nav__link").forEach(a => {
  const id = a.getAttribute("href")?.replace("#", "");
  if (id) navMap.set(id, a);
});

const sectionIO = new IntersectionObserver((entries) => {
  // choose the most visible intersecting section
  const visible = entries
    .filter(e => e.isIntersecting)
    .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

  if (!visible) return;
  const id = visible.target.id;
  navMap.forEach(link => link.classList.remove("is-active"));
  navMap.get(id)?.classList.add("is-active");
}, { threshold: [0.2, 0.35, 0.55] });

sections.forEach(s => sectionIO.observe(s));

/* -------------------------
   Case study filter
-------------------------- */
const filterBtns = $$(".pill--tab[data-filter]");
const workCards = $$(".cards--work .card");

filterBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    filterBtns.forEach(b => {
      b.classList.remove("is-active");
      b.setAttribute("aria-selected", "false");
    });
    btn.classList.add("is-active");
    btn.setAttribute("aria-selected", "true");

    const f = btn.dataset.filter;
    workCards.forEach(card => {
      const match = f === "all" || card.dataset.category === f;
      card.style.display = match ? "" : "none";
    });

    toast("Filtered work", f === "all" ? "Showing everything." : `Showing: ${f}`);
  });
});

/* -------------------------
   Toast system
-------------------------- */
const toasts = $("#toasts");
function toast(title, msg, timeout = 3400) {
  if (!toasts) return;

  const el = document.createElement("div");
  el.className = "toast";
  el.innerHTML = `
    <div class="toast__dot" aria-hidden="true"></div>
    <div>
      <div class="toast__title">${escapeHtml(title)}</div>
      <div class="toast__msg">${escapeHtml(msg)}</div>
    </div>
    <button class="toast__close" aria-label="Dismiss">✕</button>
  `;

  const close = () => {
    el.style.transition = "opacity .18s ease, transform .18s ease";
    el.style.opacity = "0";
    el.style.transform = "translateY(8px)";
    window.setTimeout(() => el.remove(), 180);
  };

  el.querySelector(".toast__close")?.addEventListener("click", close);
  toasts.appendChild(el);

  window.setTimeout(close, timeout);
}

$$("[data-toast]").forEach(btn => {
  btn.addEventListener("click", () => {
    toast("Demo action", btn.dataset.toast || "Done.");
  });
});

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => (
    { "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]
  ));
}

/* -------------------------
   Counters (hero stats)
-------------------------- */
const counters = $$("[data-counter]");
const counterIO = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target;
    const target = Number(el.dataset.counter || "0");
    animateCounter(el, target);
    counterIO.unobserve(el);
  });
}, { threshold: 0.6 });

counters.forEach(c => counterIO.observe(c));

function animateCounter(el, target) {
  const prefersReduce = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  if (prefersReduce) { el.textContent = String(target); return; }

  const start = 0;
  const dur = 900;
  const t0 = performance.now();

  function tick(t) {
    const p = Math.min(1, (t - t0) / dur);
    const eased = 1 - Math.pow(1 - p, 3);
    const val = Math.round(start + (target - start) * eased);
    el.textContent = String(val);
    if (p < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

/* -------------------------
   Testimonials carousel
-------------------------- */
const quotes = $$(".quote");
const dots = $$(".dotbtn");
const prevQuote = $("#prevQuote");
const nextQuote = $("#nextQuote");
let quoteIndex = 0;
let quoteTimer = null;

function showQuote(i) {
  quoteIndex = (i + quotes.length) % quotes.length;
  quotes.forEach((q, idx) => q.classList.toggle("is-active", idx === quoteIndex));
  dots.forEach((d, idx) => d.classList.toggle("is-active", idx === quoteIndex));
}

function startCarousel() {
  stopCarousel();
  quoteTimer = window.setInterval(() => showQuote(quoteIndex + 1), 4200);
}
function stopCarousel() {
  if (quoteTimer) window.clearInterval(quoteTimer);
  quoteTimer = null;
}

prevQuote?.addEventListener("click", () => showQuote(quoteIndex - 1));
nextQuote?.addEventListener("click", () => showQuote(quoteIndex + 1));
dots.forEach((d, idx) => d.addEventListener("click", () => showQuote(idx)));

const carousel = $("#carouselViewport")?.parentElement;
carousel?.addEventListener("mouseenter", stopCarousel);
carousel?.addEventListener("mouseleave", startCarousel);
startCarousel();

/* -------------------------
   Pricing toggle (monthly/yearly)
-------------------------- */
const billingToggle = $("#billingToggle");
let isYearly = false;

function formatPrice(n) {
  // basic formatting; tweak as desired
  return `$${Number(n).toLocaleString()}`;
}

function applyBilling() {
  const prices = $$(".price");
  prices.forEach(p => {
    const base = p.dataset.price;
    const year = p.dataset.priceYear;
    const val = isYearly ? year : base;
    p.textContent = formatPrice(val);
  });

  billingToggle?.classList.toggle("is-on", isYearly);
  billingToggle?.setAttribute("aria-pressed", String(isYearly));

  $("#billMonthly")?.classList.toggle("muted", isYearly);
  $("#billYearly")?.classList.toggle("muted", !isYearly);
}

billingToggle?.addEventListener("click", () => {
  isYearly = !isYearly;
  applyBilling();
  toast("Billing updated", isYearly ? "Yearly pricing applied (-15%)." : "Monthly pricing applied.");
});
applyBilling();

/* -------------------------
   FAQ accordion
-------------------------- */
const faqBtns = $$(".faq__item");
faqBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    const expanded = btn.getAttribute("aria-expanded") === "true";
    // close all (nice UX)
    faqBtns.forEach(b => {
      b.setAttribute("aria-expanded", "false");
      const panel = b.nextElementSibling;
      if (panel) panel.hidden = true;
    });

    btn.setAttribute("aria-expanded", String(!expanded));
    const panel = btn.nextElementSibling;
    if (panel) panel.hidden = expanded;
  });
});

/* -------------------------
   Contact form validation (demo)
-------------------------- */
const contactForm = $("#contactForm");

function setError(name, message) {
  const el = $(`[data-error-for="${name}"]`);
  if (el) el.textContent = message || "";
}

function validateEmail(v) {
  // intentionally simple; good enough for demo
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(v);
}

contactForm?.addEventListener("submit", (e) => {
  e.preventDefault();

  const fd = new FormData(contactForm);
  const name = String(fd.get("name") || "").trim();
  const email = String(fd.get("email") || "").trim();
  const budget = String(fd.get("budget") || "").trim();
  const message = String(fd.get("message") || "").trim();

  let ok = true;

  setError("name", "");
  setError("email", "");
  setError("budget", "");
  setError("message", "");

  if (name.length < 2) { setError("name", "Please enter your name."); ok = false; }
  if (!validateEmail(email)) { setError("email", "Enter a valid email address."); ok = false; }
  if (!budget) { setError("budget", "Please choose a budget range."); ok = false; }
  if (message.length < 10) { setError("message", "Tell me a bit more (10+ characters)."); ok = false; }

  if (!ok) {
    toast("Check the form", "A few fields need attention.");
    return;
  }

  // Demo success
  contactForm.reset();
  toast("Message sent", `Thanks, ${name.split(" ")[0]} — we’ll reply soon.`);
});

/* Newsletter form */
$("#newsletterForm")?.addEventListener("submit", (e) => {
  e.preventDefault();
  const input = e.currentTarget.querySelector('input[type="email"]');
  const v = String(input?.value || "").trim();
  if (!validateEmail(v)) {
    toast("Try again", "That email doesn’t look right.");
    return;
  }
  input.value = "";
  toast("You’re in!", "Monthly ideas, zero spam.");
});

/* -------------------------
   Modal + wizard
-------------------------- */
const modal = $("#modal");
const openModalBtn = $("#openModal");
const closeModalBtn = $("#closeModal");

function openModal() {
  modal.classList.add("is-open");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  toast("Demo opened", "Explore the onboarding wizard.");
}
function closeModal() {
  modal.classList.remove("is-open");
  modal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

openModalBtn?.addEventListener("click", openModal);
closeModalBtn?.addEventListener("click", closeModal);

modal?.addEventListener("click", (e) => {
  if (e.target?.dataset?.close) closeModal();
});

window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (modal?.classList.contains("is-open")) closeModal();
    if (palette?.classList.contains("is-open")) closePalette();
  }
});

/* Wizard logic */
const wizard = $("#wizard");
const wizardSteps = $$(".wizard__step", wizard);
const panels = $$(".wizard__panel", wizard);
const nextBtn = $("#wizardNext");
const backBtn = $("#wizardBack");

let step = 0;
let vibe = "Calm";
let goal = "Launch";

function setAccentByVibe(v) {
  // subtle vibe shift: we just change CSS custom properties a bit
  // Calm: teal/purple, Bold: warmer, Playful: punchy
  const root = document.documentElement;
  if (v === "Bold") {
    root.style.setProperty("--accent", "28 92% 60%");
    root.style.setProperty("--accent2", "312 92% 64%");
  } else if (v === "Playful") {
    root.style.setProperty("--accent", "158 92% 58%");
    root.style.setProperty("--accent2", "220 92% 62%");
  } else {
    root.style.setProperty("--accent", "164 92% 58%");
    root.style.setProperty("--accent2", "282 92% 64%");
  }
}

function showStep(i) {
  step = Math.max(0, Math.min(2, i));
  wizardSteps.forEach((s, idx) => s.classList.toggle("is-active", idx === step));
  panels.forEach((p, idx) => {
    const active = idx === step;
    p.classList.toggle("is-active", active);
    p.hidden = !active;
  });

  backBtn.disabled = step === 0;
  nextBtn.textContent = step === 2 ? "Finish" : "Next";
}

wizardSteps.forEach((s, idx) => s.addEventListener("click", () => showStep(idx)));

function bindChoices(panelIndex, onPick) {
  const panel = panels[panelIndex];
  if (!panel) return;
  const choices = $$(".choice", panel);
  choices.forEach(c => c.addEventListener("click", () => {
    choices.forEach(x => x.classList.remove("is-selected"));
    c.classList.add("is-selected");
    onPick(c.dataset.choice || "");
  }));
}

bindChoices(0, (v) => {
  vibe = v || "Calm";
  $("#planVibe").textContent = vibe;
  setAccentByVibe(vibe);
});
bindChoices(1, (g) => {
  goal = g || "Launch";
  $("#planGoal").textContent = goal;
});

backBtn?.addEventListener("click", () => showStep(step - 1));
nextBtn?.addEventListener("click", () => {
  if (step < 2) {
    showStep(step + 1);
    return;
  }
  closeModal();
  toast("Plan generated", `${vibe} vibe • ${goal} goal • ship fast.`);
});
showStep(0);

/* -------------------------
   Command palette (Ctrl+K)
-------------------------- */
const palette = $("#palette");
const paletteInput = $("#paletteInput");
const paletteList = $("#paletteList");
const commandBtn = $("#commandBtn");

const commands = [
  { title: "Go to Work", desc: "Jump to selected case studies", hint: "work", run: () => go("#work") },
  { title: "Go to Services", desc: "See what we do", hint: "services", run: () => go("#services") },
  { title: "Go to Process", desc: "How we build", hint: "process", run: () => go("#process") },
  { title: "Go to Pricing", desc: "See packages", hint: "pricing", run: () => go("#pricing") },
  { title: "Go to FAQ", desc: "Questions answered", hint: "faq", run: () => go("#faq") },
  { title: "Go to Contact", desc: "Send a message", hint: "contact", run: () => go("#contact") },
  { title: "Toggle Theme", desc: "Switch light/dark mode", hint: "theme", run: () => themeToggle?.click() },
  { title: "Open Demo Modal", desc: "Launch the onboarding demo", hint: "demo", run: () => openModal() },
  { title: "Toggle Billing", desc: "Monthly/yearly pricing", hint: "billing", run: () => billingToggle?.click() },
];

function go(hash) {
  closePalette();
  document.querySelector(hash)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function openPalette() {
  palette.classList.add("is-open");
  palette.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  paletteInput.value = "";
  renderCommands(commands);
  paletteInput.focus();
}

function closePalette() {
  palette.classList.remove("is-open");
  palette.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

commandBtn?.addEventListener("click", openPalette);

window.addEventListener("keydown", (e) => {
  const isMac = /Mac|iPhone|iPad|iPod/i.test(navigator.platform);
  const mod = isMac ? e.metaKey : e.ctrlKey;

  if (mod && e.key.toLowerCase() === "k") {
    e.preventDefault();
    if (palette.classList.contains("is-open")) closePalette();
    else openPalette();
  }
});

palette?.addEventListener("click", (e) => {
  if (e.target?.dataset?.close) closePalette();
});

let activeCmdIndex = 0;

function renderCommands(list) {
  paletteList.innerHTML = "";
  list.forEach((cmd, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cmd" + (idx === 0 ? " is-active" : "");
    btn.setAttribute("role", "option");
    btn.innerHTML = `
      <div class="cmd__left">
        <div class="cmd__title">${escapeHtml(cmd.title)}</div>
        <div class="cmd__desc">${escapeHtml(cmd.desc)}</div>
      </div>
      <div class="cmd__hint">${escapeHtml(cmd.hint)}</div>
    `;
    btn.addEventListener("click", () => cmd.run());
    paletteList.appendChild(btn);
  });
  activeCmdIndex = 0;
}

function setActiveCmd(i) {
  const items = $$(".cmd", paletteList);
  if (!items.length) return;
  activeCmdIndex = (i + items.length) % items.length;
  items.forEach((el, idx) => el.classList.toggle("is-active", idx === activeCmdIndex));
  items[activeCmdIndex].scrollIntoView({ block: "nearest" });
}

paletteInput?.addEventListener("input", () => {
  const q = paletteInput.value.trim().toLowerCase();
  const filtered = commands.filter(c =>
    c.title.toLowerCase().includes(q) ||
    c.desc.toLowerCase().includes(q) ||
    c.hint.toLowerCase().includes(q)
  );
  renderCommands(filtered.length ? filtered : [{ title: "No results", desc: "Try: pricing, theme, contact", hint: "—", run: () => {} }]);
});

paletteInput?.addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown") { e.preventDefault(); setActiveCmd(activeCmdIndex + 1); }
  if (e.key === "ArrowUp") { e.preventDefault(); setActiveCmd(activeCmdIndex - 1); }
  if (e.key === "Enter") {
    e.preventDefault();
    const items = $$(".cmd", paletteList);
    items[activeCmdIndex]?.click();
  }
  if (e.key === "Escape") closePalette();
});

/* -------------------------
   Hero glass tilt (pointer)
-------------------------- */
const glass = $(".glass");
let tiltRAF = null;

function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }

glass?.addEventListener("pointermove", (e) => {
  const prefersReduce = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  if (prefersReduce) return;

  const rect = glass.getBoundingClientRect();
  const x = (e.clientX - rect.left) / rect.width;   // 0..1
  const y = (e.clientY - rect.top) / rect.height;   // 0..1
  const rx = clamp((0.5 - y) * 10, -8, 8);
  const ry = clamp((x - 0.5) * 12, -10, 10);

  glass.classList.add("is-tilting");

  if (tiltRAF) cancelAnimationFrame(tiltRAF);
  tiltRAF = requestAnimationFrame(() => {
    glass.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg) translateY(-1px)`;
  });
});

glass?.addEventListener("pointerleave", () => {
  if (!glass) return;
  glass.style.transform = "";
  glass.classList.remove("is-tilting");
});

/* -------------------------
   Background canvas: drifting particles + lines
-------------------------- */
const canvas = $("#bg");
const ctx = canvas?.getContext?.("2d");
let particles = [];

function resizeCanvas() {
  if (!canvas || !ctx) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function makeParticles() {
  const count = Math.floor(Math.min(80, Math.max(36, window.innerWidth / 18)));
  particles = new Array(count).fill(0).map(() => ({
    x: Math.random() * window.innerWidth,
    y: Math.random() * window.innerHeight,
    vx: (Math.random() - 0.5) * 0.35,
    vy: (Math.random() - 0.5) * 0.35,
    r: Math.random() * 2.2 + 0.6,
  }));
}

function getAccentRGB() {
  // sample theme via CSS vars (HSL) and approximate by drawing colors using CSS itself
  // We'll just pick two fixed alpha colors for simplicity; looks great and is stable.
  const theme = document.documentElement.dataset.theme || "dark";
  return theme === "light"
    ? { a: "rgba(30, 80, 255, .16)", b: "rgba(160, 60, 255, .14)" }
    : { a: "rgba(100, 255, 220, .14)", b: "rgba(200, 120, 255, .12)" };
}

let lastT = 0;
function animate(t) {
  if (!canvas || !ctx) return;

  const prefersReduce = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  if (prefersReduce) return; // keep canvas static if user wants reduced motion

  const dt = Math.min(32, t - lastT);
  lastT = t;

  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

  const { a, b } = getAccentRGB();

  // subtle gradient wash
  const g = ctx.createLinearGradient(0, 0, window.innerWidth, window.innerHeight);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);

  // particles
  for (const p of particles) {
    p.x += p.vx * (dt * 0.06);
    p.y += p.vy * (dt * 0.06);

    if (p.x < -20) p.x = window.innerWidth + 20;
    if (p.x > window.innerWidth + 20) p.x = -20;
    if (p.y < -20) p.y = window.innerHeight + 20;
    if (p.y > window.innerHeight + 20) p.y = -20;

    ctx.beginPath();
    ctx.fillStyle = "rgba(255,255,255,.12)";
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // connecting lines
  for (let i = 0; i < particles.length; i++) {
    for (let j = i + 1; j < particles.length; j++) {
      const p1 = particles[i], p2 = particles[j];
      const dx = p1.x - p2.x, dy = p1.y - p2.y;
      const d2 = dx*dx + dy*dy;
      if (d2 < 130 * 130) {
        const alpha = 1 - d2 / (130 * 130);
        ctx.strokeStyle = `rgba(255,255,255,${0.08 * alpha})`;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
    }
  }

  requestAnimationFrame(animate);
}

function initCanvas() {
  if (!canvas || !ctx) return;
  resizeCanvas();
  makeParticles();
  lastT = performance.now();
  requestAnimationFrame(animate);
}

window.addEventListener("resize", () => {
  resizeCanvas();
  makeParticles();
});

initCanvas();

/* -------------------------
   Tiny “signal” animation (CSS background is already nice,
   but we add a moving overlay to flex a bit)
-------------------------- */
const signalLine = $("#signalLine");
let signalX = 0;

(function animateSignal(){
  if (!signalLine) return;
  const prefersReduce = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  if (prefersReduce) return;

  signalX = (signalX + 1.2) % 2000;
  signalLine.style.background = `
    linear-gradient(90deg,
      transparent 0%,
      rgba(255,255,255,.10) 15%,
      transparent 30%,
      transparent 100%
    )
  `;
  signalLine.style.backgroundSize = "220px 100%";
  signalLine.style.backgroundPosition = `${signalX}px 0`;
  requestAnimationFrame(animateSignal);
})();

/* -------------------------
   Smooth click-to-section (with offset feel)
-------------------------- */
$$('a[href^="#"]').forEach(a => {
  a.addEventListener("click", (e) => {
    const href = a.getAttribute("href");
    if (!href || href === "#") return;
    const target = document.querySelector(href);
    if (!target) return;

    e.preventDefault();
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  });
});

/* Subtle “impress me” default toast on first load */
window.addEventListener("load", () => {
  // Only show once per session
  if (sessionStorage.getItem("astra_welcomed")) return;
  sessionStorage.setItem("astra_welcomed", "1");
  toast("Welcome", "Press Ctrl+K for the command palette.");
});
