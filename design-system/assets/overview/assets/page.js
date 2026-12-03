/* Marlon Mello — one page: Home → Highlights → Timeline → (portal) → Bio.
   Structure from giselebundchen.com, motion and type scale from Grotesk Zero. */
"use strict";
{
gsap.registerPlugin(ScrollTrigger);
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const touch = matchMedia("(pointer: coarse)").matches;
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const clamp01 = v => Math.min(Math.max(v, 0), 1);

/* ---------- substrate: one smooth scroll for the whole page ---------- */
let lenis = null;
if (!reduce) {
  lenis = new Lenis({ duration: 1.1, smoothWheel: true });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
window.lenis = lenis;
document.addEventListener("click", e => {
  const a = e.target.closest("[data-to]");
  if (!a) return;
  const el = document.querySelector(a.dataset.to);
  if (!el) return;
  e.preventDefault();
  if (lenis) lenis.scrollTo(el, { duration: 1.6 }); else el.scrollIntoView();
});

/* ---------- cursor ---------- */
if (!touch && !reduce) {
  const cur = $("#cursor");
  let cx = innerWidth / 2, cy = innerHeight / 2, tx = cx, ty = cy;
  addEventListener("pointermove", e => { tx = e.clientX; ty = e.clientY; });
  gsap.ticker.add(() => { cx += (tx - cx) * 0.22; cy += (ty - cy) * 0.22;
    cur.style.transform = `translate(${cx}px,${cy}px) translate(-50%,-50%)`; });
  document.addEventListener("pointerover", e => cur.classList.toggle("is-link", !!e.target.closest("a,button,.ev,.lic-row,.frame")));
} else { $("#cursor").style.display = "none"; }

/* ---------- diagonal hairline (source: corner to corner through the centre, 2 s easeInOutExpo) ---------- */
const lineSvg = $("#lineSvg"), linePath = $("#linePath");
let lineDone = reduce;
function drawLine() {
  const w = innerWidth, h = innerHeight, x1 = w / 2 - h / 2, x2 = w / 2 + h / 2;
  lineSvg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  linePath.setAttribute("d", `M${x1} ${h} L${x2} 0`);
  const len = Math.hypot(x2 - x1, h);
  linePath.style.strokeDasharray = len;
  linePath.style.strokeDashoffset = lineDone ? 0 : len;
}
drawLine(); addEventListener("resize", drawLine);

/* ---------- section index + faint line once past home ---------- */
const ROOMS = [["home", "home"], ["highlights", "highlights"], ["timeline", "timeline"], ["bio", "bio"]];
ScrollTrigger.create({ trigger: "#home", start: "bottom 70%", onEnter: () => document.body.classList.add("past-home"),
  onLeaveBack: () => document.body.classList.remove("past-home") });

/* ---------- title rows: build chars, rise when reached ---------- */
$$(".r-title [data-chars]").forEach(row => {
  row.innerHTML = row.dataset.chars.split("").map(c => `<span class="ch">${c}</span>`).join("");
});
function rise(scope, trigger, extra) {
  const r = $(scope);
  const tl = gsap.timeline({ paused: true });
  tl.fromTo(r.querySelectorAll(".r-title .row > span"), { y: "115%" }, { y: 0, duration: 1.1, ease: "expo.out", stagger: 0.12 })
    .fromTo(r.querySelectorAll(".r-sub"), { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.8, ease: "expo.out" }, "-=0.6");
  if (extra) extra(tl);
  if (reduce) { tl.progress(1); return; }
  ScrollTrigger.create({ trigger: trigger || scope, start: "top 70%", once: true, onEnter: () => tl.play() });
}

/* ---------- 01 home: veil, blur lifts, line draws, the halves leave the diagonal ---------- */
const veil = $("#veil");
function homeIn() {
  return gsap.timeline()
    .to("#homeBlur", { autoAlpha: 0, duration: 4, ease: "none" })
    .to(linePath, { strokeDashoffset: 0, duration: 2, ease: "expo.inOut", onComplete: () => lineDone = true }, "<")
    .fromTo(".lk-marlon img", { x: 0, xPercent: 112 }, { x: 0, xPercent: 0, duration: 1.1, ease: "expo.out" }, 1.4)
    .fromTo(".lk-mello img", { x: 0, xPercent: -112 }, { x: 0, xPercent: 0, duration: 1.1, ease: "expo.out" }, "<0.12")
    .fromTo(".lk-crown", { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: "expo.out" }, "-=0.6")
    .fromTo(".home-nav li", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6, stagger: 0.08 }, "-=0.4")
    .fromTo(".home-social li", { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: "expo.out", stagger: 0.1 }, "<0.1")
    .to("#home .reg-cross", { opacity: 0.9, duration: 0.6 }, "<")
    .add(() => document.body.classList.add("home-ready"));
}
if (reduce) { veil.style.display = "none"; document.body.classList.add("home-ready"); }
else {
  if (lenis) lenis.stop();
  gsap.timeline({ delay: 0.25 })
    .to(veil, { yPercent: -100, duration: 0.9, ease: "power3.inOut" })
    .set(veil, { display: "none" })
    .add(homeIn(), "-=0.3")
    .add(() => lenis && lenis.start(), 1.6);
}
/* home sinks a little as Highlights arrives */
if (!reduce) gsap.to("#home .lockup", { yPercent: -18, opacity: 0.2, ease: "none",
  scrollTrigger: { trigger: "#home", start: "top top", end: "bottom top", scrub: true } });

/* ---------- 02 highlights: pinned horizontal reel + parallax + ribbon on scroll speed ---------- */
{
  const CR = '<img class="cr" src="assets/brand/crown-light.svg" alt="">';
  const WM = '<img class="wm" src="assets/brand/wordmark-line-light.svg" alt="">';
  const LINE = `${WM} ${CR} Model ${CR} São Paulo ${CR} Runway ${CR} Editorial ${CR} `;
  $("#ribbon1").innerHTML = `<span>${LINE.repeat(4)}</span><span>${LINE.repeat(4)}</span>`;
  rise("#highlights", "#highlights");
  if (!reduce) {
    const track = $("#reel");
    const dist = () => track.scrollWidth - innerWidth;
    const move = gsap.to(track, { x: () => -dist(), ease: "none",
      scrollTrigger: { trigger: "#hlPin", start: "top top", end: () => "+=" + dist(), pin: true, scrub: 0.6, invalidateOnRefresh: true } });
    $$("#highlights .frame").forEach(f => {
      gsap.fromTo(f, { clipPath: "inset(0 0 0 28%)" }, { clipPath: "inset(0 0 0 0%)", duration: 1, ease: "expo.out",
        scrollTrigger: { trigger: f, containerAnimation: move, start: "left 90%" } });
      gsap.fromTo(f.querySelector("img"), { xPercent: -8 }, { xPercent: 0, ease: "none",
        scrollTrigger: { trigger: f, containerAnimation: move, start: "left right", end: "right left", scrub: true } });
    });
    gsap.from(".knock-logo", { yPercent: 30, opacity: 0, duration: 1.5, ease: "expo.out",
      scrollTrigger: { trigger: ".knock-panel", containerAnimation: move, start: "left 70%" } });
    const r = { x: 0 };
    gsap.ticker.add((t, dt) => {
      const v = lenis ? Math.abs(lenis.velocity) / 40 : 0;
      r.x -= dt * 0.0022 * (1 + Math.min(v, 3)); if (r.x <= -50) r.x += 50;
      $("#ribbon1").style.transform = `translate3d(${r.x}%,0,0)`;
    });
  }
}

/* ---------- 03 timeline: rows drive the year and the detent rail ---------- */
{
  const evs = $$("#tlRows .ev"), rail = $("#tlRail");
  evs.forEach((_, i) => { const n = document.createElement("i"); n.style.left = (i / (evs.length - 1) * 100) + "%"; rail.appendChild(n); });
  let cur = -1;
  const stampIt = el => { el.classList.remove("stamped"); void el.offsetWidth; el.classList.add("stamped"); };
  const apply = i => {
    if (i === cur) return; cur = i;
    evs.forEach((e, k) => e.classList.toggle("cur", k === i));
    const y = $("#yearWord");
    if (y.textContent !== evs[i].dataset.year) { y.textContent = evs[i].dataset.year; stampIt(y); }
    $("#tlNum").textContent = `${String(i + 1).padStart(2, "0")} / ${String(evs.length).padStart(2, "0")}`;
    const k = $("#tlName"); k.textContent = evs[i].dataset.kind; stampIt(k);
    $("#tlTick").style.left = (i / (evs.length - 1) * 100) + "%";
  };
  evs.forEach((e, i) => ScrollTrigger.create({ trigger: e, start: "top 55%", end: "bottom 55%", onToggle: s => { if (s.isActive) apply(i); } }));
  apply(0);
  rise("#timeline", "#timeline", tl => tl.fromTo("#yearWord", { y: 0, yPercent: 115 }, { y: 0, yPercent: 0, duration: 1.1, ease: "expo.out" }, 0.2)
    .to("#tlHud", { opacity: 1, duration: 0.6 }, "-=0.5"));
  const anims = {
    case: el => gsap.fromTo(el, { letterSpacing: "0.2em", opacity: 0.4 }, { letterSpacing: "0em", opacity: 1, duration: 0.6, ease: "expo.out" }),
    blade: el => gsap.fromTo(el, { skewY: -6, yPercent: 18, opacity: 0.3 }, { skewY: 0, yPercent: 0, opacity: 1, duration: 0.7, ease: "expo.out" }),
    arrows: el => gsap.fromTo(el, { x: -16, opacity: 0.3 }, { x: 0, opacity: 1, duration: 0.5, ease: "back.out(1.6)" }),
  };
  evs.forEach(e => { const d = e.querySelector(".demo"); e.addEventListener("pointerenter", () => { if (!reduce) anims[d.dataset.anim](d); }); });
  if (!reduce) ScrollTrigger.batch("#tlRows .ev", { start: "top 92%",
    onEnter: els => gsap.from(els, { y: 30, autoAlpha: 0, duration: 0.7, ease: "expo.out", stagger: 0.08 }) });
}

/* ---------- portal: through the O of MARLON, the stroke becomes the ink of Bio ---------- */
{
  const stage = $("#portalStage"), oWrap = $("#oWrap"), line = $("#portalLine");
  const oGlyph = stage.querySelector(".o-glyph"), shards = $$(".shard"), eyebrow = stage.querySelector(".portal-eyebrow");
  const FLIP = 0.69, prox = { p: 0 };
  if (!reduce) {
    gsap.to(prox, { p: 1, ease: "none",
      scrollTrigger: { trigger: "#portal", start: "top bottom", end: "bottom bottom", scrub: 0.6, invalidateOnRefresh: true },
      onUpdate: () => {
        const p = prox.p, travel = clamp01((p - 0.15) / 0.597);
        if (p < FLIP + 0.03) {
          oGlyph.style.fontSize = (64 * Math.pow(46, travel)).toFixed(2) + "vmin";
          /* Anton's O is narrow: steer into the left stroke, not the counter */
          oWrap.style.transform = `translate3d(${(30 * gsap.parseEase("power2.inOut")(clamp01((travel - 0.1) / 0.7))).toFixed(2)}%,0,0)`;
        }
        eyebrow.style.opacity = 1 - clamp01((p - 0.42) / 0.16);
        stage.classList.toggle("inked", p >= FLIP);
        const ip = clamp01((p - 0.40) / 0.60), lk = clamp01((p - 0.66) / 0.10);
        line.style.opacity = lk;
        line.style.transform = `translate(-50%,-50%) translateY(${(1 - lk) * 22}px)`;
        shards.forEach((sh, i) => {
          const depth = sh.classList.contains("s-near") ? 190 : sh.classList.contains("s-mid") ? 130 : 85;
          sh.style.transform = `translate3d(${((i % 2 ? 1 : -1) * ip * 7).toFixed(2)}vw,${(-ip * depth).toFixed(2)}vh,0)`;
        });
        stage.style.backgroundColor = gsap.utils.interpolate("#EFE9E1", "#0E0E0E")(clamp01((p - 0.613) / 0.077));
        oWrap.style.opacity = p >= FLIP ? 0 : 1;
      } });
  } else { stage.classList.add("inked"); stage.style.backgroundColor = "#0E0E0E"; oWrap.style.display = "none"; line.style.opacity = 1; }
}

/* ---------- 04 bio: photograph, word-breath, measures, contact, mark ---------- */
{
  rise("#bio", ".bio-text", tl => tl.fromTo("#bioImg", { clipPath: "inset(0 0 0 28%)" }, { clipPath: "inset(0 0 0 0%)", duration: 1.2, ease: "expo.out" }, 0));
  const p = $("#bioText");
  p.innerHTML = p.textContent.trim().split(/\s+/).map((w, i) => `<span class="w${i % 9 === 4 ? " hot" : ""}">${w}</span>`).join(" ");
  const words = $$("#bioText .w");
  if (!reduce) {
    ScrollTrigger.create({ trigger: "#bioText", start: "top 80%", end: "bottom 45%", scrub: 0.4,
      onUpdate: s => { const n = Math.floor(clamp01(s.progress / 0.9) * words.length); words.forEach((w, i) => w.classList.toggle("on", i < n)); } });
  } else words.forEach(w => w.classList.add("on"));

  const M = [["1.93", "height"], ["92", "chest"], ["70", "waist"], ["92", "hips"], ["43 BR", "shoes"], ["BLOND", "hair"], ["BROWN", "eyes"]];
  const word = $("#measWord"), hud = $("#measHud"), rail = $("#measRail");
  M.forEach((_, i) => { const n = document.createElement("i"); n.style.left = (i / (M.length - 1) * 100) + "%"; rail.appendChild(n); });
  let det = -1;
  const apply = i => {
    if (i === det) return; det = i;
    word.textContent = M[i][0];
    $("#measNum").textContent = `${String(i + 1).padStart(2, "0")} / ${String(M.length).padStart(2, "0")}`;
    const k = $("#measName"); k.textContent = M[i][1]; k.classList.remove("stamped"); void k.offsetWidth; k.classList.add("stamped");
  };
  if (!reduce) {
    const st = { p: 0 };
    gsap.to(st, { p: 1, ease: "none",
      scrollTrigger: { trigger: "#measures", start: "top bottom", end: "bottom bottom", scrub: 0.5, invalidateOnRefresh: true },
      onUpdate: () => {
        const q = st.p;
        word.style.transform = `translateY(${(1 - gsap.parseEase("expo.out")(clamp01((q - 0.08) / 0.34))) * 115}%)`;
        hud.style.opacity = clamp01((q - 0.30) / 0.12);
        const wp = clamp01((q - 0.44) / 0.52);
        apply(Math.round(wp * (M.length - 1)));
        $("#measTick").style.left = (wp * 100) + "%";
      } });
    ScrollTrigger.batch("#contact .led-row, #contact .lic-row", { start: "top 92%",
      onEnter: els => gsap.from(els, { y: 30, autoAlpha: 0, duration: 0.7, ease: "expo.out", stagger: 0.06 }) });
    gsap.fromTo(".foot-crown", { yPercent: 16 }, { yPercent: -6, ease: "none",
      scrollTrigger: { trigger: "#credits", start: "top bottom", end: "bottom bottom", scrub: true } });
  } else { word.style.transform = "none"; hud.style.opacity = 1; apply(0); }

  if (!reduce) gsap.fromTo("#footLogo", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 1.4, ease: "expo.out",
    scrollTrigger: { trigger: "#credits", start: "top 75%" } });
}

/* ---------- TextPressure (React Bits): width, weight and slant swell near the pointer ----------
   Same rule as the component: the pointer is eased (1/15 per frame); every glyph reads its distance to
   it, over half the word's width, and maps that to the axes, so the nearest letters grow widest and
   heaviest and lean in. Before the pointer arrives (and on touch until a finger drags) the letters sit
   at rest: heavy and condensed, next to Anton. */
{
  const groups = $$(".r-title:not(.r-logo)").map(el => ({
    el, chars: [...el.querySelectorAll(".ch, .fch:not(.sp)")],
    big: el.id === "footMark"   /* the end mark spreads across the page like the demo */
  }));
  const REST = "'wght' 900, 'wdth' 40, 'slnt' 0, 'opsz' 144";
  const mouse = { x: innerWidth / 2, y: innerHeight / 2 }, cursor = { x: mouse.x, y: mouse.y };
  let active = false;
  const point = (x, y) => { mouse.x = x; mouse.y = y; active = true; };
  addEventListener("pointermove", e => point(e.clientX, e.clientY), { passive: true });
  addEventListener("touchmove", e => { const t = e.touches[0]; if (t) point(t.clientX, t.clientY); }, { passive: true });
  const attr = (d, max, min, maxV) => Math.min(maxV, Math.max(min, maxV - Math.abs((maxV * d) / max) + min));
  if (!reduce) gsap.ticker.add(() => {
    if (!active) return;
    cursor.x += (mouse.x - cursor.x) / 15;
    cursor.y += (mouse.y - cursor.y) / 15;
    for (const g of groups) {
      const box = g.el.getBoundingClientRect();
      if (box.bottom < -100 || box.top > innerHeight + 100) continue;
      const maxDist = Math.max(box.width / 2, g.big ? 1 : 420);
      for (const ch of g.chars) {
        const r = ch.getBoundingClientRect();
        const d = Math.hypot(cursor.x - (r.left + r.width / 2), cursor.y - (r.top + r.height / 2));
        /* titles keep a legible floor far from the pointer; the end mark runs the full demo range */
        const wdth = Math.floor(attr(d, maxDist, g.big ? 25 : 45, g.big ? 151 : 100));
        const wght = Math.floor(attr(d, maxDist, g.big ? 200 : 600, 1000));
        const slnt = -(attr(d, maxDist, 0, 1) * 10).toFixed(2);
        ch.style.fontVariationSettings = `'wght' ${wght}, 'wdth' ${wdth}, 'slnt' ${slnt}, 'opsz' 144`;
      }
    }
  });
  groups.forEach(g => g.chars.forEach(ch => ch.style.fontVariationSettings = REST));
}

/* section index: created last so the Highlights pin is already counted */
ROOMS.forEach(([id, name], i) => ScrollTrigger.create({ trigger: "#" + id, start: "top 50%", end: "bottom 50%",
  onToggle: s => { if (s.isActive) $("#roomIndex").textContent = `${String(i + 1).padStart(2, "0")} / 04 · ${name}`; } }));

addEventListener("load", () => ScrollTrigger.refresh());
}
