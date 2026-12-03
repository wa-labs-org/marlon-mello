/* Catalog behaviour: views on the hash, the Overview frame as live background, and the specimens'
   own motion (reused from the Overview: lockup split, veil, rows rise, text pressure, stamp, reveal). */
"use strict";
{
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const touch = matchMedia("(pointer: coarse)").matches;
const frame = $("#overview-frame"), comp = $("#view-components");
const post = m => { try { frame.contentWindow.postMessage(m, "*"); } catch (e) {} };

/* ---------- views ---------- */
function show() {
  const h = location.hash.slice(1) || "overview";
  const isComp = h === "components" || h.startsWith("components-");
  document.body.classList.toggle("components", isComp);
  $("#nav-overview").classList.toggle("on", !isComp);
  $("#nav-components").classList.toggle("on", isComp);
  post({ ds: isComp ? "bg" : "page" });
  if (isComp) {
    const target = h.startsWith("components-") && document.getElementById(h);
    requestAnimationFrame(() => { if (target) target.scrollIntoView(); else comp.scrollTop = 0; });
  }
}
addEventListener("hashchange", show);
frame.addEventListener("load", () => setTimeout(show, 50));
addEventListener("message", e => { if (e.data && e.data.ds === "ready") document.body.classList.add("ds-overview-ready"); });
show();

/* sidebar follows the group in view */
const groups = $$(".ds-group");
comp.addEventListener("scroll", () => {
  let cur = groups[0];
  for (const g of groups) if (g.getBoundingClientRect().top < innerHeight * 0.35) cur = g;
  $$("#ds-side a").forEach(a => a.classList.toggle("on", a.getAttribute("href") === "#" + cur.id));
}, { passive: true });

/* ---------- lockup split (Overview homeIn, minus the line) ---------- */
function lockup() {
  return gsap.timeline()
    .fromTo("#dsLockup .lk-marlon img", { x: 0, xPercent: 112 }, { x: 0, xPercent: 0, duration: 1.1, ease: "expo.out" })
    .fromTo("#dsLockup .lk-mello img", { x: 0, xPercent: -112 }, { x: 0, xPercent: 0, duration: 1.1, ease: "expo.out" }, "<0.12")
    .fromTo("#dsLockup .lk-crown", { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: "expo.out" }, "-=0.6")
    .fromTo("#dsLockup .home-nav li", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6, stagger: 0.08 }, "-=0.4");
}
$("#replayLockup").addEventListener("click", lockup);

/* ---------- home background (blur lifts 4 s, line draws 2 s expo.inOut) ---------- */
const dsLine = $("#dsLine");
const lineLen = Math.hypot(340, 340);
dsLine.style.strokeDasharray = lineLen;
function homeBg() {
  gsap.timeline()
    .fromTo("#dsBlur", { autoAlpha: 1 }, { autoAlpha: 0, duration: 4, ease: "none" })
    .fromTo(dsLine, { strokeDashoffset: lineLen }, { strokeDashoffset: 0, duration: 2, ease: "expo.inOut" }, "<");
}
$("#replayHome").addEventListener("click", homeBg);

/* ---------- portal (time-played version of the scroll scene) ---------- */
function portal() {
  const o = $("#dsO"), box = $("#dsPortal"), p = { v: 0 };
  gsap.set(box, { backgroundColor: "#EFE9E1" }); gsap.set(o, { opacity: 1, xPercent: 0 });
  gsap.timeline()
    .to(p, { v: 1, duration: 1.8, ease: "power2.in", onUpdate: () => {
      o.style.fontSize = (240 * Math.pow(30, p.v)).toFixed(1) + "px";
      o.style.transform = `translateX(${(30 * p.v).toFixed(2)}%)`;
      box.style.backgroundColor = gsap.utils.interpolate("#EFE9E1", "#0E0E0E")(Math.min(Math.max((p.v - 0.8) / 0.2, 0), 1));
    } })
    .set(o, { opacity: 0 })
    .add(() => { o.style.fontSize = "240px"; o.style.transform = "none"; }, "+=0.6")
    .to(o, { opacity: 1, duration: 0.4 })
    .set(box, { backgroundColor: "#EFE9E1" }, "<");
}
$("#replayPortal").addEventListener("click", portal);

/* ---------- veil ---------- */
$("#replayVeil").addEventListener("click", () => gsap.timeline()
  .set("#dsVeil", { display: "flex", yPercent: 0 })
  .to("#dsVeil", { yPercent: -100, duration: 0.9, ease: "power3.inOut" }, 0.5)
  .set("#dsVeil", { yPercent: 0 }, "+=0.8"));

/* ---------- rows rise ---------- */
$("#replayRise").addEventListener("click", () =>
  gsap.fromTo("#dsRise .row > span", { y: "115%" }, { y: 0, duration: 1.1, ease: "expo.out", stagger: 0.12 }));

/* ---------- stamp ---------- */
{
  const M = [["01 / 07", "height"], ["02 / 07", "chest"], ["03 / 07", "waist"], ["04 / 07", "hips"], ["05 / 07", "shoes"], ["06 / 07", "hair"], ["07 / 07", "eyes"]];
  let i = 0;
  $("#replayStamp").addEventListener("click", () => {
    i = (i + 1) % M.length;
    $("#dsStampN").textContent = M[i][0];
    const k = $("#dsStampK"); k.textContent = M[i][1]; k.classList.remove("stamped"); void k.offsetWidth; k.classList.add("stamped");
  });
}

/* ---------- clip reveal ---------- */
$("#replayFrame").addEventListener("click", () => {
  gsap.fromTo("#dsFrame", { clipPath: "inset(0 0 0 28%)" }, { clipPath: "inset(0 0 0 0%)", duration: 1, ease: "expo.out" });
  gsap.fromTo("#dsFrame img", { xPercent: -8 }, { xPercent: 0, duration: 1.4, ease: "power2.out" });
});

/* ---------- rail ticks ---------- */
for (let k = 0; k < 7; k++) { const n = document.createElement("i"); n.style.left = (k / 6 * 100) + "%"; $("#dsRail").appendChild(n); }

/* ---------- row hover demos (Overview timeline) ---------- */
const anims = {
  case: el => gsap.fromTo(el, { letterSpacing: "0.2em", opacity: 0.4 }, { letterSpacing: "0em", opacity: 1, duration: 0.6, ease: "expo.out" }),
  blade: el => gsap.fromTo(el, { skewY: -6, yPercent: 18, opacity: 0.3 }, { skewY: 0, yPercent: 0, opacity: 1, duration: 0.7, ease: "expo.out" }),
};
$$("[data-ds-demo]").forEach(e => { const d = e.querySelector(".demo"); e.addEventListener("pointerenter", () => { if (!reduce) anims[d.dataset.anim](d); }); });

/* ---------- ribbon ---------- */
{
  const CR = '<img class="cr" src="assets/overview/assets/brand/crown-light.svg" alt="">';
  const WM = '<img class="wm" src="assets/overview/assets/brand/wordmark-line-light.svg" alt="">';
  const LINE = `${WM} ${CR} Model ${CR} São Paulo ${CR} Runway ${CR} Editorial ${CR} `;
  const rb = $("#dsRibbon");
  rb.innerHTML = `<span>${LINE.repeat(3)}</span><span>${LINE.repeat(3)}</span>`;
  if (!reduce) { const r = { x: 0 }; gsap.ticker.add((t, dt) => { r.x -= dt * 0.0022; if (r.x <= -50) r.x += 50; rb.style.transform = `translate3d(${r.x}%,0,0)`; }); }
}

/* ---------- text pressure (same rule as the Overview) ---------- */
{
  const gs = $$("[data-ds-pressure]").map(el => ({ el, chars: [...el.querySelectorAll(".ch")] }));
  const REST = "'wght' 900, 'wdth' 40, 'slnt' 0, 'opsz' 144";
  gs.forEach(g => g.chars.forEach(c => c.style.fontVariationSettings = REST));
  const mouse = { x: 0, y: 0 }, cur = { x: 0, y: 0 };
  let on = false;
  const pt = (x, y) => { mouse.x = x; mouse.y = y; if (!on) { cur.x = x; cur.y = y; } on = true; };
  addEventListener("pointermove", e => pt(e.clientX, e.clientY), { passive: true });
  addEventListener("touchmove", e => { const t = e.touches[0]; if (t) pt(t.clientX, t.clientY); }, { passive: true });
  const attr = (d, max, min, maxV) => Math.min(maxV, Math.max(min, maxV - Math.abs((maxV * d) / max) + min));
  if (!reduce) gsap.ticker.add(() => {
    if (!on || !document.body.classList.contains("components")) return;
    cur.x += (mouse.x - cur.x) / 15; cur.y += (mouse.y - cur.y) / 15;
    for (const g of gs) {
      const box = g.el.getBoundingClientRect();
      if (box.bottom < -100 || box.top > innerHeight + 100) continue;
      const maxDist = Math.max(box.width / 2, 420);
      for (const ch of g.chars) {
        const r = ch.getBoundingClientRect();
        const d = Math.hypot(cur.x - (r.left + r.width / 2), cur.y - (r.top + r.height / 2));
        ch.style.fontVariationSettings = `'wght' ${Math.floor(attr(d, maxDist, 600, 1000))}, 'wdth' ${Math.floor(attr(d, maxDist, 45, 100))}, 'slnt' ${-(attr(d, maxDist, 0, 1) * 10).toFixed(2)}, 'opsz' 144`;
      }
    }
  });
}
}
