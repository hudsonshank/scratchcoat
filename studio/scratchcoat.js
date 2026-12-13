/* scratchcoat design studio v0.5
 * Drop into any scratch copy of a UI. The host page may expose design tokens as CSS variables on :root
 * (--ui-* is the built-in contract), window.SCRATCH_DESIGNS = { current, a, b, c } and
 * window.SCRATCH_CONTROLS = [{ label, tip, var | selector+prop, type: color|range|select|text, min, max, step, unit }].
 * window.SCRATCH_DECISIONS = [{ id, title, why, kind: "component"|"animation", target, replaces?: [autoId],
 *   options: [{ id, label, desc?, how?, css?, apply?(h), revert?(h) }] }] adds app-specific proposals to the
 * Decisions tab; window.SCRATCH_DECISIONS_SKIP = [autoId] hides built-in ones.
 * On load the studio scans the page: every :root custom property becomes a control, and component
 * sections only appear for parts that exist (buttons, cards, tables, inputs, nav, badges, avatars, charts, icons).
 * Everything else lives in a shadow root so the host's CSS never leaks in and ours never leaks out.
 * URL params: ?skin=frost|onyx|prism&design=a&open=1&instant=1&tab=decisions&fresh=1
 * Keyboard: Alt+Shift+P hold = peek at the original, tap = toggle before/after.
 */
(() => {
  const q = new URLSearchParams(location.search);
  const SCRIPT = document.currentScript;
  const FRAME = q.get("sns-frame") === "1";
  const applied = { vars: [] };
  let hostStyle = null;
  // Writes tokens + generated override CSS into the host document. Shared with the viewport-preview iframe.
  function applyPayload(p) {
    const de = document.documentElement;
    for (const k of applied.vars) if (!(k in p.vars)) de.style.removeProperty(k);
    for (const [k, v] of Object.entries(p.vars)) de.style.setProperty(k, v);
    applied.vars = Object.keys(p.vars);
    if (!hostStyle) { hostStyle = document.createElement("style"); hostStyle.id = "sns-host"; (document.head || de).appendChild(hostStyle); }
    hostStyle.textContent = p.css;
    if (p.mode) de.dataset.uiMode = p.mode;
    de.classList.toggle("sns-loading", !!p.loading);
  }
  const MOBILE = FRAME ? mobileAdapter() : null;
  if (FRAME) { // phone/tablet preview: mirror whatever the parent studio applies, no UI
    // Device screens use overlay scrollbars, so the layout gets the full 390px, not 375px.
    const fst = document.createElement("style"); fst.id = "sns-frame";
    fst.textContent = "html{scrollbar-width:none}html::-webkit-scrollbar{display:none}";
    (document.head || document.documentElement).appendChild(fst);
    addEventListener("message", (e) => {
      const d = e.data; if (!d || d.sns !== "apply") return;
      applyPayload(d.p);
      const de = document.documentElement;
      if (d.safe) { de.style.setProperty("--safe-top", d.safe[0] + "px"); de.style.setProperty("--safe-bottom", d.safe[1] + "px"); }
      MOBILE.set(d.adapt || false);
      if (!MOBILE.sent) { MOBILE.sent = true; requestAnimationFrame(() => requestAnimationFrame(() => parent.postMessage({ sns: "applied", w: innerWidth, h: innerHeight }, "*"))); }
    });
    parent.postMessage({ sns: "ready" }, "*");
    return;
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", main); else main();

  function main() {
  const SKIN = q.get("skin") || (SCRIPT && SCRIPT.dataset.skin) || "frost";
  const KEY = "sns:v3:" + location.pathname;
  const PEEK_KEY = "Alt+Shift+P"; // before/after chord (Alt+Shift+B is taken by Edge and Chrome: favorites/bookmarks bar)
  const RM = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const cap = (v) => (/^[a-z]/.test(v) ? v[0].toUpperCase() + v.slice(1) : v);

  const FONTS = {
    "System": "system-ui, sans-serif", "Segoe UI": '"Segoe UI", system-ui, sans-serif',
    "Aptos": 'Aptos, "Segoe UI", sans-serif', "Bahnschrift": 'Bahnschrift, "Segoe UI", sans-serif',
    "Georgia": "Georgia, serif", "Cambria": "Cambria, Georgia, serif", "Trebuchet": '"Trebuchet MS", sans-serif',
    "Verdana": "Verdana, sans-serif", "Cascadia": '"Cascadia Code", Consolas, monospace',
  };
  const PAIRS = { "Neutral": ["Segoe UI", "Segoe UI"], "Modern": ["Aptos", "Aptos"], "Editorial": ["Aptos", "Georgia"], "Classic": ["Cambria", "Cambria"],
    "Technical": ["Bahnschrift", "Bahnschrift"], "Friendly": ["Trebuchet", "Trebuchet"], "Code": ["Cascadia", "Cascadia"] };
  const PALETTES = {
    slate: { accent: "#2f6fed", light: ["#f4f6f9", "#ffffff", "#1b2430", "#677487", "#e3e8ef"], dark: ["#0f141b", "#171e27", "#e7edf5", "#8a97a8", "#263140"] },
    sage:  { accent: "#2f8f6a", light: ["#f3f5f0", "#fdfdfb", "#1f2a22", "#6b7a6e", "#e1e7dd"], dark: ["#101511", "#18201a", "#e6ede6", "#8fa293", "#26322a"] },
    paper: { accent: "#b5452a", light: ["#f6f1e8", "#fffcf6", "#2a2118", "#7a6b5a", "#e8dfd0"], dark: ["#17130e", "#211b14", "#efe6d8", "#a8988a", "#33291f"] },
    ink:   { accent: "#8b7bff", light: ["#eef0f7", "#ffffff", "#151826", "#646b85", "#dde1ee"], dark: ["#0c0d14", "#151724", "#e9eaf5", "#8d91ad", "#24273a"] },
    coral: { accent: "#f0603e", light: ["#fff6f3", "#ffffff", "#2b1a17", "#86655e", "#f2ddd7"], dark: ["#160e0c", "#211614", "#f6e9e5", "#a98d86", "#3a2722"] },
  };
  const SPRING = "linear(0,0.009,0.035 2.1%,0.141,0.281 6.7%,0.723 12.9%,0.938 16.7%,1.017,1.077,1.121,1.149 24.3%,1.159,1.163,1.161,1.154 29.9%,1.129 32.8%,1.051 39.6%,1.017 43.1%,0.991,0.977 51%,0.974 53.8%,0.975 57.1%,0.997 69.8%,1.003 76.9%,1)";
  // ---------- panel typefaces ----------
  // Bricolage Grotesque (UI), Fraunces italic (headings), DM Mono (values). All SIL OFL 1.1, licenses in studio/fonts.
  // Embedded as data URLs so a scratch file opened from disk works offline. @font-face has to live in the
  // document (Chrome ignores it inside a shadow root); the SnS- names keep it from colliding with the host's fonts.
  if (!document.getElementById("sns-fonts")) {
    const d = FONT_DATA();
    const st = document.createElement("style");
    st.id = "sns-fonts";
    st.textContent = `@font-face{font-family:"SnS Bricolage";src:url(data:font/woff2;base64,${d.bricolage}) format("woff2");font-weight:400 700;font-display:swap}
@font-face{font-family:"SnS Fraunces";src:url(data:font/woff2;base64,${d.fraunces}) format("woff2");font-style:italic;font-weight:600;font-display:swap}
@font-face{font-family:"SnS DM Mono";src:url(data:font/woff2;base64,${d.mono}) format("woff2");font-weight:400;font-display:swap}`;
    (document.head || document.documentElement).appendChild(st);
  }

  // ---------- faint paint splatter on the open panel ----------
  // Generated from fixed seeds, so it looks hand-flicked but is identical on every open.
  function rng(seed) { let s = seed >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }
  function splatSVG(seed, size, color) {
    // Flat clip-art splat (Hudson's reference): solid color, no outline, fat arms ending in round blobs,
    // satellite drops. Shapes are merged with a "goo" filter so the necks between them look like liquid.
    const r = rng(seed), c = size / 2, R = size * 0.17, TAU = Math.PI * 2, f = (v) => v.toFixed(1);
    let g = `<circle cx="${f(c)}" cy="${f(c)}" r="${f(R)}"/>`;
    const n = 6 + Math.floor(r() * 4), off = r() * TAU;
    for (let i = 0; i < n; i++) {
      const a = off + (i / n) * TAU + (r() - 0.5) * 0.5, len = R * (1.15 + r() * 1.05), w = R * (0.22 + r() * 0.2);
      const ex = c + Math.cos(a) * len, ey = c + Math.sin(a) * len, px = -Math.sin(a), py = Math.cos(a);
      const bx = c + Math.cos(a) * R * 0.6, by = c + Math.sin(a) * R * 0.6;
      g += `<path d="M${f(bx + px * w)} ${f(by + py * w)}L${f(ex + px * w * 0.45)} ${f(ey + py * w * 0.45)}L${f(ex - px * w * 0.45)} ${f(ey - py * w * 0.45)}L${f(bx - px * w)} ${f(by - py * w)}Z"/>`;
      g += `<circle cx="${f(ex)}" cy="${f(ey)}" r="${f(w * (0.75 + r() * 0.35))}"/>`;
      const ba = a + TAU / n / 2; // little bump between arms
      g += `<circle cx="${f(c + Math.cos(ba) * R * 0.95)}" cy="${f(c + Math.sin(ba) * R * 0.95)}" r="${f(R * (0.18 + r() * 0.14))}"/>`;
    }
    for (let i = 0; i < 7; i++) {
      const a = r() * TAU, dist = R * (2.25 + r() * 0.8);
      g += `<circle cx="${f(c + Math.cos(a) * dist)}" cy="${f(c + Math.sin(a) * dist)}" r="${f(R * (0.07 + r() * 0.11))}"/>`;
    }
    const id = "goo" + seed;
    return `<svg viewBox="0 0 ${size} ${size}" style="width:${size}px;height:${size}px" aria-hidden="true">
      <filter id="${id}" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="${f(R * 0.11)}"/>
        <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -10"/></filter>
      <g filter="url(#${id})" fill="${color}">${g}</g></svg>`;
  }
  // Colors are the four paint dots on the palette bubble.
  const SPLATS = [
    { seed: 7, size: 300, color: "#ff5f6d", at: "top:-120px;right:-125px", rot: 18 },
    { seed: 23, size: 340, color: "#4c8dff", at: "bottom:-150px;left:-150px", rot: -34 },
    { seed: 41, size: 170, color: "#ffc24b", at: "top:50%;right:-80px", rot: 72 },
    { seed: 58, size: 130, color: "#3ddc97", at: "top:30%;left:-62px", rot: 140 },
  ];
  let splatHTML = "";
  // The panel's glass is drawn by inner layers (see open/close): backdrop blur, tinted fill with the rim shading, and a
  // frosted veil that stands in for the blur while the panel morphs.
  const GLASS_LAYERS = `<i class="gl gl-blur" aria-hidden="true"></i><i class="gl gl-bg" aria-hidden="true"></i><i class="gl gl-veil" aria-hidden="true"></i>`;
  const splats = () => (splatHTML ||= `<div class="splat" aria-hidden="true">${SPLATS.map((s) =>
    `<span style="${s.at};transform:rotate(${s.rot}deg)">${splatSVG(s.seed, s.size, s.color)}</span>`).join("")}</div>`);

  const EASE = { "Ease out": "cubic-bezier(.16,1,.3,1)", "Ease in-out": "cubic-bezier(.65,0,.35,1)", "Linear": "linear", "Spring": SPRING, "Snappy": "cubic-bezier(.2,.9,.1,1)" };

  // ---------- color helpers ----------
  const cx = document.createElement("canvas").getContext("2d");
  function rgb(c) {
    cx.fillStyle = "#000"; cx.fillStyle = String(c).trim();
    const v = cx.fillStyle;
    if (v[0] === "#") return [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16));
    const m = v.match(/[\d.]+/g); return m ? m.slice(0, 3).map(Number) : [0, 0, 0];
  }
  const hex = (c) => "#" + rgb(c).map((x) => Math.round(x).toString(16).padStart(2, "0")).join("");
  const isColor = (v) => !!v && window.CSS.supports("color", v) && !/^(inherit|initial|unset|currentcolor|transparent)$/i.test(v);
  const lum = (c) => rgb(c).reduce((a, x, i) => { x /= 255; x = x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; return a + x * [0.2126, 0.7152, 0.0722][i]; }, 0);
  function ratio(a, b) { const [x, y] = [lum(a), lum(b)].sort((p, r) => r - p); return (x + 0.05) / (y + 0.05); }
  const norm = (v) => (isColor(v) ? hex(v) : String(v).replace(/\s+/g, "").toLowerCase());

  // ---------- scan the host page ----------
  const COMPS = [
    { id: "buttons", label: "Buttons", sel: 'button, [role="button"], .btn, .button, input[type="submit"], input[type="button"]' },
    { id: "cards", label: "Cards", sel: '.card, [class*="card"]:not([class*="card-"],[class*="card_"],[class*="cards"]), .tile, article' },
    { id: "tables", label: "Tables", sel: 'table, [role="table"], [role="grid"]' },
    { id: "inputs", label: "Inputs", sel: 'input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="color"]):not([type="submit"]):not([type="button"]):not([type="hidden"]), select, textarea' },
    { id: "nav", label: "Nav links", sel: 'nav a, [role="navigation"] a, .sidebar a, [role="tab"]' },
    { id: "badges", label: "Badges", sel: '.pill, .badge, .tag, .chip, [class*="badge"]:not([class*="badge-"],[class*="badge_"]), [class*="pill"]:not([class*="pill-"],[class*="pill_"])' },
    { id: "avatars", label: "Avatars", sel: '.av, .avatar, [class*="avatar"]:not([class*="avatar-"],[class*="avatar_"])' },
    { id: "charts", label: "Charts", sel: 'canvas, .chart, [class*="chart"]:not([class*="chart-"],[class*="chart_"]), [class*="graph"]:not([class*="graph-"],[class*="graph_"]), svg[role="img"]' },
    { id: "icons", label: "Icons", sel: "svg[stroke]" },
  ];
  const SEL = Object.fromEntries(COMPS.map((c) => [c.id, c.sel]));
  function cssPath(el) {
    if (el.id) return "#" + window.CSS.escape(el.id);
    const parts = [];
    for (let e = el; e && e.nodeType === 1 && e !== document.documentElement; e = e.parentElement) {
      if (e.id) { parts.unshift("#" + window.CSS.escape(e.id)); break; }
      let p = e.tagName.toLowerCase();
      const cls = [...e.classList].filter((c) => !/^sns/.test(c)).slice(0, 2);
      if (cls.length) p += "." + cls.map((c) => window.CSS.escape(c)).join(".");
      const par = e.parentElement;
      if (par) { const sib = [...par.children].filter((x) => x.tagName === e.tagName); if (sib.length > 1) p += `:nth-of-type(${sib.indexOf(e) + 1})`; }
      parts.unshift(p);
      try { if (document.querySelectorAll(parts.join(" > ")).length === 1) return parts.join(" > "); } catch {}
    }
    return parts.join(" > ");
  }
  function token(name, v) {
    const t = { name, value: v, type: "text" };
    if (isColor(v)) return { ...t, type: "color" };
    const m = v.match(/^(-?\d*\.?\d+)(px|rem|em|%|ms|s|vh|vw)?$/);
    if (!m) return t;
    const x = +m[1], u = m[2] || "";
    let min = 0, max, step;
    if (u === "ms") { max = Math.max(1000, x * 3); step = 10; }
    else if (u === "s") { max = Math.max(2, x * 3); step = 0.05; }
    else if (u === "px") { max = /border|stroke|line/.test(name) ? 8 : Math.max(/radius/.test(name) ? 40 : 48, Math.ceil(x * 3)); step = x % 1 || x < 4 ? 0.5 : 1; }
    else if (u === "em" || u === "rem") { if (Math.abs(x) < 0.2) { min = -0.05; max = 0.15; step = 0.005; } else { max = Math.max(3, x * 3); step = 0.05; } }
    else if (u) { max = 100; step = 1; }
    else if (/weight/.test(name)) { min = 100; max = 900; step = 100; }
    else if (x <= 3) { max = Math.max(2, +(x * 2).toFixed(2)); step = 0.01; }
    else { max = Math.ceil(x * 3); step = 1; }
    return { ...t, type: "num", unit: u, min, max: +max.toFixed(3), step };
  }
  function scan() {
    const de = document.documentElement, cs = getComputedStyle(de), names = new Set();
    const walk = (rules) => { for (const r of rules) {
      if (r.selectorText && r.selectorText.split(",").some((x) => /^\s*(:root|html)\s*$/.test(x)))
        for (const p of r.style) if (p.startsWith("--")) names.add(p);
      if (r.cssRules) try { walk(r.cssRules); } catch {}
    } };
    let blocked = false;
    for (const sh of document.styleSheets) { if (sh.ownerNode && /^sns-/.test(sh.ownerNode.id || "")) continue; try { walk(sh.cssRules); } catch { blocked = true; } }
    // file:// pages: Chromium treats linked stylesheets as cross-origin, so cssRules is unreadable.
    // The computed style of <html> still lists every custom property that reaches :root.
    if (blocked) for (const p of cs) if (p.startsWith("--") && !/^--(sns|safe)-/.test(p)) names.add(p);
    const tokens = [...names].map((n) => token(n, cs.getPropertyValue(n).trim()));
    const vis = (el) => el.getClientRects().length > 0;
    const found = {};
    for (const c of COMPS) found[c.id] = [...document.querySelectorAll(c.sel)].filter((el) => vis(el) &&
      (c.id !== "icons" || el.getBoundingClientRect().width <= 48)).length;
    const main = document.querySelector("main, [role='main']");
    const aside = [...document.querySelectorAll("aside, .sidebar, [role='complementary'], nav")].find((el) => {
      const r = el.getBoundingClientRect(); return r.height > innerHeight * 0.5 && r.width > 80 && r.width < 420; });
    const grids = [...(main || document.body).querySelectorAll("*")].filter((el) => {
      const c = getComputedStyle(el); return c.display.includes("grid") && parseFloat(c.columnGap) > 0 && el.children.length > 1; });
    const td = document.querySelector("td, [role='cell']"), ic = document.querySelector("svg[stroke]");
    const M = {
      rowHeight: td ? Math.round(parseFloat(getComputedStyle(td).paddingTop)) : 10,
      iconStroke: ic ? +(parseFloat(ic.getAttribute("stroke-width")) || 1.5) : 1.5,
      sidebarWidth: aside ? Math.round(aside.getBoundingClientRect().width) : 240,
      gap: grids[0] ? Math.round(parseFloat(getComputedStyle(grids[0]).columnGap)) : 16,
      pagePad: main ? Math.round(parseFloat(getComputedStyle(main).paddingLeft)) : 24,
    };
    let semVars = false;
    for (const [k, n] of [["success", "--ui-success"], ["warning", "--ui-warning"], ["danger", "--ui-danger"]]) {
      const v = cs.getPropertyValue(n).trim(); if (isColor(v)) { M[k] = hex(v); semVars = true; } }
    const ap = aside && aside.parentElement;
    return { tokens, found, M, semVars, sels: {
      main: main && cssPath(main), aside: aside && cssPath(aside),
      asideParent: ap && getComputedStyle(ap).display.includes("grid") ? cssPath(ap) : null,
      asideFirst: !!ap && ap.firstElementChild === aside, grids: grids.map(cssPath) } };
  }
  const SC = scan();
  const S = SC.sels;
  const CUSTOM = (Array.isArray(window.SCRATCH_CONTROLS) ? window.SCRATCH_CONTROLS : []).map((c, i) => {
    const id = c.id || "c" + i, cs = getComputedStyle(document.documentElement);
    let base = c.value;
    if (base === undefined) {
      let raw = "";
      if (c.var) raw = cs.getPropertyValue(c.var).trim();
      else if (c.selector) { const el = document.querySelector(c.selector); if (el) raw = getComputedStyle(el).getPropertyValue(c.prop); }
      base = c.type === "color" ? (isColor(raw) ? hex(raw) : "#000000") : c.type === "range" ? parseFloat(raw) || c.min || 0 : raw;
    }
    if (c.type === "range") base = +(Math.round(base / (c.step || 1)) * (c.step || 1)).toFixed(4);
    return { ...c, id, base, unit: c.unit || "" };
  });

  // ---------- design state ----------
  const DEFAULT = { name: "Current", radius: 8, border: 1, shadow: 20, density: 16, font: "Segoe UI", headFont: "Segoe UI", size: 14, scale: 1.25,
    weight: 600, tracking: 0, leading: 1.5, palette: "slate", accent: "#2f6fed", mode: "light", motionStyle: "Fade", duration: 180,
    easing: "Ease out", stagger: 0, hoverLift: 2, success: "#1f9d63", warning: "#c98a00", danger: "#d2483a",
    btnStyle: "As is", cardStyle: "As is", striping: "Off", inputStyle: "As is", badgeShape: "As is", navStyle: "As is",
    avatarShape: "As is", chartTone: "As is", maxWidth: 1800, pressShrink: 0, reduceMotion: "Off", skeleton: "Shimmer" };
  const AS_IS = { ...DEFAULT, ...SC.M };
  const fresh = (src) => ({ ...AS_IS, ...src, vars: {}, custom: Object.fromEntries(CUSTOM.map((c) => [c.id, c.base])) });
  const SRC = Object.assign({ current: DEFAULT }, window.SCRATCH_DESIGNS || {});
  // Host designs: current first, then any extra host designs (e.g. a reviewer's saved baseline), then a/b/c.
  const ORDER = ["current", ...Object.keys(SRC).filter((k) => !["current", "a", "b", "c"].includes(k)), "a", "b", "c"].filter((k) => SRC[k]);
  // The design the page opens on (host may set window.SCRATCH_DEFAULT_DESIGN); "current" otherwise.
  const DFLT = ORDER.includes(window.SCRATCH_DEFAULT_DESIGN) ? window.SCRATCH_DEFAULT_DESIGN : "current";
  const DESIGNS = Object.fromEntries(ORDER.map((k) => [k, fresh(SRC[k])]));
  const states = Object.fromEntries(ORDER.map((k) => [k, clone(DESIGNS[k])]));
  const isLetter = (k) => /^[a-c]$/.test(k);
  const dTag = (k) => (k === "current" ? "Current" : SRC[k].tag || (isLetter(k) ? k.toUpperCase() : DESIGNS[k].name));
  const dShort = (k) => (k === "current" ? "current design" : isLetter(k) ? "design " + k.toUpperCase() : DESIGNS[k].name);
  const dName = (k) => (k === "current" ? "Current (as built)" : isLetter(k) ? `Design ${k.toUpperCase()} (${DESIGNS[k].name})` : DESIGNS[k].name);
  let active = DFLT, feedback = "", pins = [], vp = "desktop", decisions = {};
  let peeking = false, picking = false, loadingPreview = false, tokFilter = "", frameWin = null, lastPayload = null;
  let tab = "project", decFilter = "all", loopOn = false;
  let stored = null;
  if (!q.has("fresh")) try { stored = JSON.parse(localStorage.getItem(KEY)); } catch {}
  // v3 (<= v4 studio) and v4 (v5 studio) share the key. v3 carried Simple-mode state (uiMode, vibe, vibeBase): dropped here.
  if (stored && (stored.v === 3 || stored.v === 4)) {
    for (const k of ORDER) if (stored.states && stored.states[k] && typeof stored.states[k] === "object") {
      const { vibe, vibeBase, ...rest } = stored.states[k]; void vibe; void vibeBase;
      states[k] = { ...states[k], ...rest };
    }
    feedback = typeof stored.feedback === "string" ? stored.feedback : ""; pins = Array.isArray(stored.pins) ? stored.pins : [];
    if (stored.decisions && typeof stored.decisions === "object") decisions = { ...stored.decisions };
    if (typeof stored.tab === "string") tab = stored.tab;
    loopOn = !!stored.loop;
    if (stored.dflt === DFLT) { if (ORDER.includes(stored.active)) active = stored.active; }
    else if (DFLT !== "current") {
      // The host introduced a new default design (built from the reviewer's own export): open on it once and put
      // "Current" back to as built, since the tweaks saved on it are now that design.
      states.current = clone(DESIGNS.current);
    } else if (ORDER.includes(stored.active)) active = stored.active;
  }
  if (ORDER.includes(q.get("design"))) active = q.get("design");

  // ---------- controls ----------
  const CTRL = {};
  const def = (k, label, tip, o = {}) => (CTRL[k] = { k, label, tip, ...o });
  const ASIS = (...o) => ({ type: "seg", options: ["As is", ...o] });
  def("radius", "Corner radius", "How rounded corners are on buttons, cards and fields.", { min: 0, max: 28, step: 1, unit: "px" });
  def("border", "Border weight", "Thickness of outlines around cards and fields.", { min: 0, max: 3, step: 0.5, unit: "px" });
  def("shadow", "Shadow depth", "How much things seem to float above the page.", { min: 0, max: 100, step: 1, unit: "%" });
  def("density", "Spacing", "Space inside and between elements.", { min: 8, max: 28, step: 1, unit: "px" });
  def("font", "Body font", "Typeface for everyday text.", { type: "select", options: Object.keys(FONTS) });
  def("headFont", "Heading font", "Typeface for titles.", { type: "select", options: Object.keys(FONTS) });
  def("size", "Base size", "Size of normal text. 14-16px reads well.", { min: 12, max: 18, step: 0.5, unit: "px" });
  def("scale", "Heading scale", "How much bigger each heading level gets.", { min: 1.1, max: 1.6, step: 0.01, unit: "×" });
  def("weight", "Heading weight", "How heavy titles look.", { min: 400, max: 800, step: 100, unit: "" });
  def("tracking", "Letter spacing", "Space between letters.", { min: -0.03, max: 0.05, step: 0.005, unit: "em" });
  def("leading", "Line height", "Space between lines of text.", { min: 1.2, max: 1.8, step: 0.05, unit: "" });
  def("palette", "Palette", "Starting set of background, text and line colors.", { type: "swatches" });
  def("accent", "Accent", "Brand color for buttons, links and highlights.", { type: "color" });
  def("mode", "Mode", "Light or dark background.", { type: "seg", options: ["light", "dark"] });
  def("success", "Success", "Color for good news, like 'On track'.", { type: "color" });
  def("warning", "Warning", "Color for things that need attention soon.", { type: "color" });
  def("danger", "Danger", "Color for errors and risks.", { type: "color" });
  def("motionStyle", "Entrance", "How items appear when the page loads.", { type: "seg", options: ["Fade", "Slide", "Spring", "Scale"] });
  def("easing", "Easing", "The feel of movement: smooth, steady or bouncy.", { type: "select", options: Object.keys(EASE) });
  def("duration", "Speed", "How long animations take. Lower feels snappier.", { min: 80, max: 900, step: 10, unit: "ms" });
  def("stagger", "Stagger", "Delay between items appearing one after another.", { min: 0, max: 120, step: 5, unit: "ms" });
  def("hoverLift", "Hover lift", "How far cards and buttons rise under the mouse.", { min: 0, max: 8, step: 1, unit: "px" });
  def("pressShrink", "Press shrink", "How much buttons shrink while clicked.", { min: 0, max: 10, step: 1, unit: "%", fmt: (v) => (v ? v + "%" : "Off") });
  def("reduceMotion", "Reduce motion", "Turns animation off for people sensitive to movement.", { type: "seg", options: ["Off", "On"] });
  def("skeleton", "Placeholder", "How empty boxes look while content loads.", { type: "seg", options: ["Shimmer", "Pulse", "Static"] });
  def("btnStyle", "Main buttons", "Solid fill, soft tint, outline only, or text only.", ASIS("Solid", "Soft", "Outline", "Ghost"));
  def("cardStyle", "Card style", "How content boxes stand off the page.", ASIS("Flat", "Outlined", "Elevated", "Glass"));
  def("rowHeight", "Row height", "Space above and below each table row.", { min: 2, max: 22, step: 1, unit: "px" });
  def("striping", "Striped rows", "Shade every other row so eyes can follow it across.", { type: "seg", options: ["Off", "On"] });
  def("inputStyle", "Field style", "How text boxes and dropdowns are drawn.", ASIS("Filled", "Outline", "Underline"));
  def("badgeShape", "Badge shape", "Shape of status tags like 'On track'.", ASIS("Pill", "Rounded", "Square"));
  def("navStyle", "Current page", "How the menu marks the page you're on.", ASIS("Fill", "Bar", "Text"));
  def("avatarShape", "Avatar shape", "Shape of the initials and profile pictures.", ASIS("Circle", "Rounded", "Square"));
  def("chartTone", "Chart color", "Accent color, a softer tint, or several colors.", ASIS("Accent", "Soft", "Multi"));
  def("iconStroke", "Icon stroke", "Line thickness of outline icons.", { min: 0.75, max: 3, step: 0.25, unit: "px" });
  def("maxWidth", "Content width", "Widest the main content gets on big screens.", { min: 640, max: 1800, step: 20, unit: "px", fmt: (v) => (v >= 1800 ? "Full" : v + "px") });
  def("sidebarWidth", "Sidebar width", "Width of the side menu.", { min: 140, max: 360, step: 2, unit: "px" });
  def("gap", "Grid gap", "Space between cards in a grid.", { min: 0, max: 48, step: 1, unit: "px" });
  def("pagePad", "Page padding", "Space between the window edge and the content.", { min: 0, max: 80, step: 2, unit: "px" });
  const COMP_OF = { btnStyle: "buttons", pressShrink: "buttons", cardStyle: "cards", rowHeight: "tables", striping: "tables", inputStyle: "inputs",
    badgeShape: "badges", navStyle: "nav", avatarShape: "avatars", chartTone: "charts", iconStroke: "icons" };
  const LAYOUT_OK = { maxWidth: () => S.main, sidebarWidth: () => S.aside, gap: () => S.grids.length, pagePad: () => S.main };
  const GROUPS = { shape: ["radius", "border", "shadow", "density"], type: ["font", "headFont", "size", "scale", "weight", "tracking", "leading"],
    color: ["palette", "accent", "mode", "success", "warning", "danger"],
    components: ["btnStyle", "cardStyle", "rowHeight", "striping", "inputStyle", "badgeShape", "navStyle", "avatarShape", "chartTone", "iconStroke"],
    layout: ["maxWidth", "sidebarWidth", "gap", "pagePad"],
    motion: ["motionStyle", "easing", "duration", "stagger", "hoverLift", "pressShrink", "reduceMotion", "skeleton"] };
  const ALLK = Object.values(GROUPS).flat();
  const avail = (k) => (!COMP_OF[k] || SC.found[COMP_OF[k]] > 0) && (!LAYOUT_OK[k] || !!LAYOUT_OK[k]());
  const CURATED_VAR = { "--ui-radius": "radius", "--ui-border": "border", "--ui-space": "density", "--ui-size": "size", "--ui-scale": "scale",
    "--ui-weight": "weight", "--ui-leading": "leading", "--ui-tracking": "tracking", "--ui-accent": "accent", "--ui-dur": "duration",
    "--ui-lift": "hoverLift", "--ui-success": "success", "--ui-warning": "warning", "--ui-danger": "danger" };

  // ---------- generate the host CSS ----------
  function hostCSS(s, forExport) {
    const o = [], A = s.accent, F = SC.found, on = (k) => s[k] !== AS_IS[k] && avail(k), is = (x) => `:is(${x})`;
    const PRIMARY = document.querySelector('.btn-primary,[data-variant="primary"]') ? '.btn-primary,[data-variant="primary"]' : SEL.buttons;
    if (F.buttons && on("btnStyle")) o.push(`${is(PRIMARY)}:not(.ghost,.secondary,[class*="ghost"],[class*="secondary"],[class*="outline"]){${{
      Solid: `background:${A}!important;color:#fff!important;border-color:transparent!important`,
      Soft: `background:color-mix(in srgb,${A} 15%,transparent)!important;color:${A}!important;border-color:transparent!important;box-shadow:none!important`,
      Outline: `background:transparent!important;color:${A}!important;border-color:transparent!important;box-shadow:inset 0 0 0 1.5px ${A}!important`,
      Ghost: `background:transparent!important;color:${A}!important;border-color:transparent!important;box-shadow:none!important` }[s.btnStyle]}}`);
    if (F.cards && on("cardStyle")) {
      o.push(`${is(SEL.cards)}{${{
        Flat: "box-shadow:none!important;border-color:transparent!important",
        Outlined: "box-shadow:none!important;border:1px solid color-mix(in srgb,currentColor 18%,transparent)!important",
        Elevated: "border-color:transparent!important;box-shadow:0 1px 2px rgba(15,20,30,.06),0 14px 34px -12px rgba(15,20,30,.34)!important",
        Glass: "background:color-mix(in srgb,var(--ui-surface,#fff) 58%,transparent)!important;-webkit-backdrop-filter:blur(16px) saturate(1.5);backdrop-filter:blur(16px) saturate(1.5);border:1px solid color-mix(in srgb,#fff 45%,transparent)!important;box-shadow:0 10px 30px -14px rgba(15,20,30,.35),inset 0 1px 0 rgba(255,255,255,.35)!important" }[s.cardStyle]}}`);
      if (s.cardStyle === "Glass") o.push(`body{background-image:radial-gradient(55% 45% at 12% 8%,color-mix(in srgb,${A} 22%,transparent),transparent),radial-gradient(50% 50% at 92% 85%,color-mix(in srgb,${s.success} 18%,transparent),transparent)!important;background-attachment:fixed!important}`);
    }
    if (F.tables) {
      if (on("rowHeight")) o.push(`${is(SEL.tables)} :is(td,[role="cell"],[role="gridcell"]){padding-top:${s.rowHeight}px!important;padding-bottom:${s.rowHeight}px!important}`);
      if (s.striping === "On") o.push(`${is(SEL.tables)} tr:nth-child(even) > td{background:color-mix(in srgb,currentColor 5%,transparent)!important}`);
    }
    if (F.inputs && on("inputStyle")) {
      o.push(`${is(SEL.inputs)}{font:inherit;color:inherit;${{
        Filled: "background:color-mix(in srgb,currentColor 7%,transparent)!important;border:1px solid transparent!important;border-radius:var(--ui-radius,8px)!important",
        Outline: "background:transparent!important;border:1.5px solid color-mix(in srgb,currentColor 30%,transparent)!important;border-radius:var(--ui-radius,8px)!important",
        Underline: "background:transparent!important;border:0!important;border-bottom:1.5px solid color-mix(in srgb,currentColor 35%,transparent)!important;border-radius:0!important" }[s.inputStyle]}}`);
      o.push(`${is(SEL.inputs)}:focus{border-color:${A}!important;outline:2px solid color-mix(in srgb,${A} 35%,transparent)!important;outline-offset:1px}`);
    }
    if (F.badges && on("badgeShape")) o.push(`${is(SEL.badges)}{border-radius:${{ Pill: "999px", Rounded: "6px", Square: "2px" }[s.badgeShape]}!important}`);
    if (F.avatars && on("avatarShape")) o.push(`${is(SEL.avatars)}{border-radius:${{ Circle: "50%", Rounded: "30%", Square: "4px" }[s.avatarShape]}!important}`);
    if (F.nav && on("navStyle")) o.push(`${is(SEL.nav)}:is(.on,.active,.selected,.is-active,[aria-current="page"],[aria-selected="true"]){${{
      Fill: `background:color-mix(in srgb,${A} 14%,transparent)!important;color:${A}!important;box-shadow:none!important`,
      Bar: `background:transparent!important;color:var(--ui-text,inherit)!important;box-shadow:inset 3px 0 0 ${A}!important;border-radius:0 var(--ui-radius,8px) var(--ui-radius,8px) 0!important`,
      Text: `background:transparent!important;color:${A}!important;box-shadow:none!important;font-weight:700!important` }[s.navStyle]}}`);
    if (F.icons && on("iconStroke")) o.push(`svg[stroke],svg[stroke] *{stroke-width:${s.iconStroke}px!important}`);
    if (F.charts && on("chartTone")) {
      const CH = is(SEL.charts);
      if (s.chartTone === "Multi") [A, s.success, s.warning, s.danger].forEach((c, i) => o.push(`${CH} > :nth-child(4n+${i + 1}){background:${c}!important}${CH} :is(rect,path,circle):nth-child(4n+${i + 1}){fill:${c}}`));
      else { const c = s.chartTone === "Soft" ? `color-mix(in srgb,${A} 38%,var(--ui-surface,#fff))` : A; o.push(`${CH} > *{background:${c}!important}${CH} :is(rect,path,circle){fill:${c}}`); }
    }
    if (!SC.semVars) {
      const sem = { success: ".ok,.success,.is-success,.positive", warning: ".warn,.warning,.is-warning,.pending", danger: ".risk,.danger,.error,.is-danger,.negative" };
      for (const k in sem) if (on(k)) o.push(`:is(${sem[k]}){color:${s[k]}!important}${is(SEL.badges)}:is(${sem[k]}){background:color-mix(in srgb,${s[k]} 15%,transparent)!important}`);
    }
    if (S.main && on("maxWidth")) o.push(`@media (min-width:700px){${S.main}{max-width:${s.maxWidth}px!important;width:100%;margin-inline:auto!important}}`);
    if (S.aside && on("sidebarWidth")) {
      o.push(`@media (min-width:1100px){${S.aside}{width:${s.sidebarWidth}px!important;min-width:0!important}` +
        (S.asideParent ? `${S.asideParent}{grid-template-columns:${S.asideFirst ? `${s.sidebarWidth}px minmax(0,1fr)` : `minmax(0,1fr) ${s.sidebarWidth}px`}!important}` : "") + "}");
    }
    if (S.grids.length && on("gap")) o.push(`@media (min-width:700px){${S.grids.join(",")}{gap:${s.gap}px!important}}`);
    if (S.main && on("pagePad")) o.push(`@media (min-width:700px){${S.main}{padding:${Math.round(s.pagePad * 0.875)}px ${s.pagePad}px!important}}`);
    if (F.buttons && on("pressShrink")) o.push(`${is(SEL.buttons)}:active{transform:scale(${1 - s.pressShrink / 100})!important;transition:transform ${Math.min(s.duration, 120)}ms ${EASE[s.easing]}!important}`);
    if (s.reduceMotion === "On") o.push("*,*::before,*::after{transition-duration:0s!important;transition-delay:0s!important;animation-duration:0s!important;animation-iteration-count:1!important;scroll-behavior:auto!important}");
    for (const c of CUSTOM) if (c.selector && s.custom[c.id] !== c.base) o.push(`${c.selector}{${c.prop}:${s.custom[c.id]}${c.type === "range" ? c.unit : ""}!important}`);
    if (loadingPreview && !forExport && F.cards) {
      const anim = s.reduceMotion === "On" || RM() || s.skeleton === "Static" ? "none" : s.skeleton === "Pulse" ? "sns-pu 1.4s ease-in-out infinite" : "sns-sh 1.4s linear infinite";
      const t = (n) => `color-mix(in srgb,var(--ui-text,#000) ${n}%,transparent)`;
      o.push(`@keyframes sns-sh{from{background-position:100% 0}to{background-position:0 0}}@keyframes sns-pu{50%{opacity:.45}}`);
      o.push(`html.sns-loading ${is(SEL.cards)} :is(h1,h2,h3,h4,p,small,b,strong,span,td,th,a,li,img,i){color:transparent!important;border-color:transparent!important;box-shadow:none!important;background:linear-gradient(90deg,${t(7)} 25%,${t(15)} 37%,${t(7)} 63%) 0 0/400% 100%!important;border-radius:6px;animation:${anim}!important}`);
    }
    return o.join("\n");
  }
  function payload(s, forExport) {
    const pal = PALETTES[s.palette] || PALETTES.slate;
    const [bg, surface, text, muted, line] = pal[s.mode] || pal.light;
    const p = s.shadow / 100;
    const vars = {
      "--ui-radius": s.radius + "px", "--ui-border": s.border + "px", "--ui-space": s.density + "px",
      "--ui-shadow": `0 ${(1 + p * 10).toFixed(1)}px ${(2 + p * 30).toFixed(1)}px -${(p * 6).toFixed(1)}px rgba(15,20,30,${(0.05 + p * 0.16).toFixed(2)})`,
      "--ui-font": FONTS[s.font], "--ui-head-font": FONTS[s.headFont], "--ui-size": s.size + "px", "--ui-scale": String(s.scale),
      "--ui-weight": String(s.weight), "--ui-tracking": s.tracking + "em", "--ui-leading": String(s.leading),
      "--ui-bg": bg, "--ui-surface": surface, "--ui-text": text, "--ui-muted": muted, "--ui-line": line, "--ui-accent": s.accent,
      "--ui-success": s.success, "--ui-warning": s.warning, "--ui-danger": s.danger,
      "--ui-dur": s.duration + "ms", "--ui-ease": EASE[s.easing], "--ui-lift": s.hoverLift + "px",
    };
    for (const c of CUSTOM) if (c.var && s.custom[c.id] !== c.base) vars[c.var] = s.custom[c.id] + (c.type === "range" ? c.unit : "");
    Object.assign(vars, s.vars);
    return { vars, css: hostCSS(s, forExport), mode: s.mode, loading: loadingPreview && !forExport };
  }
  for (const t of SC.tokens) { const b = payload(DESIGNS.current, true).vars[t.name]; t.base = b !== undefined ? b : t.value; }

  function apply(s, replay) {
    lastPayload = payload(s);
    applyPayload(lastPayload);
    postFrame();
    host.style.setProperty("--acc", s.accent);
    if (replay && s.reduceMotion !== "On") entrance([...document.querySelectorAll("[data-ui-animate]")], s);
    livePanel(s); pinsSoon();
  }
  function frames(style) {
    return {
      Fade: [{ opacity: 0 }, { opacity: 1 }],
      Slide: [{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }],
      Spring: [{ opacity: 0, transform: "scale(.7)" }, { opacity: 1, transform: "none" }],
      Scale: [{ opacity: 0, transform: "scale(.94)", filter: "blur(4px)" }, { opacity: 1, transform: "none", filter: "none" }],
    }[style];
  }
  function entrance(els, s) {
    if (RM()) return;
    els.forEach((el, i) => el.animate(frames(s.motionStyle), { duration: s.duration, easing: EASE[s.easing], delay: i * s.stagger, fill: "backwards" }));
  }

  // ---------- shadow DOM shell ----------
  const host = document.createElement("div");
  host.id = "scratchcoat";
  host.className = SKIN;
  document.body.appendChild(host);
  const root = host.attachShadow({ mode: "open" });
  const ICON_PALETTE = `<svg viewBox="0 0 32 32" aria-hidden="true"><defs>
      <linearGradient id="pg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity=".55"/></linearGradient></defs>
    <path d="M16 4C9 4 4 9.1 4 15.6 4 22.2 9.3 28 15.6 28c1.6 0 2.5-1.1 2.5-2.3 0-.7-.3-1.2-.7-1.6-.4-.4-.7-1-.7-1.6 0-1.3 1.1-2.3 2.4-2.3h2.8c3.3 0 6.1-2.6 6.1-5.8C28 8.7 22.6 4 16 4z" fill="url(#pg)" stroke="rgba(15,23,42,.35)" stroke-width="1"/>
    <circle cx="9.6" cy="15" r="2.1" fill="#ff5f6d"/><circle cx="12.2" cy="9.6" r="2.1" fill="#ffc24b"/>
    <circle cx="18.4" cy="8.6" r="2.1" fill="#3ddc97"/><circle cx="23.2" cy="12.8" r="2.1" fill="#4c8dff"/></svg>`;
  const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const I = {
    shape: "M4 9V6a2 2 0 0 1 2-2h3M15 4h3a2 2 0 0 1 2 2v3M20 15v3a2 2 0 0 1-2 2h-3M9 20H6a2 2 0 0 1-2-2v-3",
    type: "M5 7V5h14v2M12 5v14M9 19h6",
    color: "M12 3a9 9 0 1 0 0 18 1.7 1.7 0 0 0 1.3-2.9 1.7 1.7 0 0 1 1.3-2.9H17a4 4 0 0 0 4-4c0-4.4-4-8.2-9-8.2z",
    motion: "M3 12h4l3-8 4 16 3-8h4",
    decide: "M9 4H5a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1h4a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1zM19 14h-4a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1h4a1 1 0 0 0 1-1v-4a1 1 0 0 0-1-1zM7 10v4a3 3 0 0 0 3 3h4M17 14v-4a3 3 0 0 0-3-3h-4",
    play: "M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.7l-12-7.5A1 1 0 0 0 7 4.5z", stop: "M6 6h12v12H6z", loop: "M17 2l3 3-3 3M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3M20 13v2a4 4 0 0 1-4 4H4",
    layers: "M12 3l9 5-9 5-9-5zM3 13l9 5 9-5", target: "M12 3v3M12 18v3M3 12h3M18 12h3M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", check: "M5 12.5l4.5 4.5L19 7.5", kbd: "M3 6h18v12H3zM7 10h1M11 10h2M16 10h1M7 14h10",
    presets: "M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6l-5.4 2.9 1.2-6-4.5-4.2 6.1-.7z",
    project: "M8 8l-4 4 4 4M16 8l4 4-4 4M14 5l-4 14",
    parts: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM16.5 13a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7z",
    layout: "M3 4h18v16H3zM9 4v16M9 10h12",
    pin: "M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
    undo: "M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3", redo: "M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3",
    cross: "M12 2v5M12 17v5M2 12h5M17 12h5M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z",
    compare: "M4 5h16v14H4zM12 3v18M7 9l-1.5 3L7 15M17 9l1.5 3L17 15",
    phone: "M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2",
    tablet: "M5 3h14a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2",
    desktop: "M3 4h18v12H3zM8 20h8M12 16v4",
    x: "M6 6l12 12M18 6L6 18", copy: "M8 8h11v11H8zM5 16V5h11", dl: "M12 4v11M7 10l5 5 5-5M5 20h14", up: "M6 15l6-6 6 6",
    reset: "M4 12a8 8 0 1 0 2.3-5.7M4 4v4h4", note: "M4 5h16v11H8l-4 4z", eye: "M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
    hand: "M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11V4.5a1.5 1.5 0 0 1 3 0V12M14 11.5V6a1.5 1.5 0 0 1 3 0v8a7 7 0 0 1-7 7 6 6 0 0 1-5-3l-2.4-4.3a1.5 1.5 0 0 1 2.6-1.5L8 15",
    load: "M12 3v3M12 18v3M4.2 7l2.6 1.5M17.2 15.5l2.6 1.5M4.2 17l2.6-1.5M17.2 8.5L19.8 7",
    access: "M12 5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM5 8l7 1.5L19 8M12 9.5V14l-3 7M12 14l3 7",
    contrast: "M12 3a9 9 0 1 0 0 18zM12 3a9 9 0 0 1 0 18",
    code: "M5 7l5 5-5 5M12 19h7", css: "M8 8l-4 4 4 4M16 8l4 4-4 4", json: "M8 4H7a2 2 0 0 0-2 2v4l-2 2 2 2v4a2 2 0 0 0 2 2h1M16 4h1a2 2 0 0 1 2 2v4l2 2-2 2v4a2 2 0 0 1-2 2h-1",
  };
  const TABS = [{ id: "project", t: "This project", i: I.project }, { id: "decisions", t: "Decisions", i: I.decide }, { id: "shape", t: "Shape", i: I.shape },
    { id: "type", t: "Type", i: I.type }, { id: "color", t: "Color", i: I.color }, { id: "parts", t: "Components", i: I.parts }, { id: "layout", t: "Layout", i: I.layout },
    { id: "motion", t: "Motion", i: I.motion }, { id: "pins", t: "Notes", i: I.pin }];
  const VPS = [{ id: "phone", label: "Phone", w: 390, h: 844, safe: [47, 34], i: I.phone }, { id: "tablet", label: "Tablet", w: 820, h: 1180, safe: [24, 20], i: I.tablet }, { id: "desktop", label: "Full width", w: 0, i: I.desktop }];
  if (q.get("tab")) tab = q.get("tab");
  if (!TABS.some((x) => x.id === tab)) tab = "project"; // old Simple-only tabs (vibe, presets, colors) land on This project

  root.innerHTML = `<style>${CSS()}</style>
    <div class="vp" hidden></div>
    <div class="pinlayer"></div>
    <div class="hl" hidden><b></b></div>
    <button class="bubble glass" aria-label="Open design studio">${ICON_PALETTE}</button>
    <section class="panel glass" role="dialog" aria-label="Design studio" hidden></section>
    <div class="banner glass" hidden></div>
    <div class="composer glass" hidden></div>
    <div class="toast glass" hidden></div>
    <div class="tip" role="tooltip" hidden></div>`;
  const $ = (s) => root.querySelector(s);
  const bubble = $(".bubble"), panel = $(".panel"), toast = $(".toast"), tipEl = $(".tip"), stage = $(".vp"), pinLayer = $(".pinlayer"),
    hl = $(".hl"), banner = $(".banner"), composer = $(".composer");

  // ---------- rendering ----------
  const fmt = (c, v) => (c.fmt ? c.fmt(+v) : c.unit === "×" ? (+v).toFixed(2) + "×" : c.k === "tracking" ? (+v).toFixed(3) + "em" : c.k === "leading" ? (+v).toFixed(2) : +v + c.unit);
  const pctR = (min, max, v) => Math.min(100, Math.max(0, ((v - min) / (max - min)) * 100)).toFixed(1) + "%";
  const pct = (c, v) => pctR(c.min, c.max, v);
  const sec = (icon, title, inner, cls = "") => `<div class="sec ${cls}"><h4>${svg(icon)}${title}</h4>${inner}</div>`;
  const tipA = (t) => `data-tip="${esc(t)}"`;
  function control(k, s, val = s[k]) {
    const c = CTRL[k], tip = tipA(c.tip);
    if (c.type === "select")
      return `<label class="row inline"><span ${tip}>${c.label}</span><span class="sel"><select data-k="${k}">${c.options.map((o) => `<option ${o === val ? "selected" : ""} ${FONTS[o] && /font/i.test(k) ? `style="font-family:${FONTS[o].replace(/"/g, "'")}"` : ""}>${o}</option>`).join("")}</select></span></label>`;
    if (c.type === "seg") {
      const wide = c.options.length > 3;
      const seg = `<div class="seg ${wide ? "full" : ""}">${c.options.map((o) => `<button data-seg="${k}" data-v="${o}" class="${o === val ? "on" : ""}" aria-pressed="${o === val}">${cap(o)}</button>`).join("")}</div>`;
      return wide ? `<div class="row"><div class="lab"><span ${tip}>${c.label}</span></div>${seg}</div>` : `<div class="row inline"><span ${tip}>${c.label}</span>${seg}</div>`;
    }
    if (c.type === "color")
      return `<label class="row inline"><span ${tip}>${c.label}</span><span class="color"><input type="color" data-k="${k}" value="${val}"><code>${String(val).toUpperCase()}</code></span></label>`;
    if (c.type === "swatches")
      return `<div class="row"><div class="lab"><span ${tip}>${c.label}</span><output>${val}</output></div><div class="sw">${Object.entries(PALETTES).map(([n, p]) =>
        `<button data-pal="${n}" class="${n === val ? "on" : ""}" ${tipA(cap(n) + " palette")} aria-label="${n} palette">${[p.light[0], p.light[3], p.dark[1], p.accent].map((x) => `<i style="background:${x}"></i>`).join("")}</button>`).join("")}</div></div>`;
    const v = Math.min(c.max, Math.max(c.min, val));
    return `<div class="row"><div class="lab"><span ${tip}>${c.label}</span><output>${fmt(c, v)}</output></div>
      <input type="range" data-k="${k}" min="${c.min}" max="${c.max}" step="${c.step}" value="${v}" style="--p:${pct(c, v)}" aria-label="${c.label}"></div>`;
  }
  function measure(k) {
    const qs = (x) => { try { return x && document.querySelector(x); } catch { return null; } };
    const cs = (x) => { const el = qs(x); return el ? getComputedStyle(el) : null; };
    if (k === "gap") { const c = cs(S.grids[0]); return c ? Math.round(parseFloat(c.columnGap)) : AS_IS.gap; }
    if (k === "pagePad") { const c = cs(S.main); return c ? Math.round(parseFloat(c.paddingLeft)) : AS_IS.pagePad; }
    if (k === "sidebarWidth") { const el = qs(S.aside); return el ? Math.round(el.getBoundingClientRect().width) : AS_IS.sidebarWidth; }
    if (k === "rowHeight") { const el = document.querySelector("td, [role='cell']"); return el ? Math.round(parseFloat(getComputedStyle(el).paddingTop)) : AS_IS.rowHeight; }
    return AS_IS[k];
  }
  const liveOr = (s, k) => (s[k] !== AS_IS[k] ? s[k] : measure(k));
  const cssv = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  function contrastRows() {
    const g = cssv, bs = getComputedStyle(document.body);
    const text = g("--ui-text") || bs.color, surface = g("--ui-surface") || bs.backgroundColor, accent = g("--ui-accent") || states[active].accent, muted = g("--ui-muted");
    const rows = [{ label: "Text on surface", fg: text, bg: surface, tip: "Body text on cards. WCAG AA needs 4.5:1." }];
    if (muted) rows.push({ label: "Muted on surface", fg: muted, bg: surface, tip: "Secondary text like dates and labels. AA needs 4.5:1." });
    rows.push({ label: "Text on accent", fg: "#ffffff", bg: accent, tip: "White button text on the accent color. AA needs 4.5:1." });
    rows.forEach((r) => (r.r = ratio(r.fg, r.bg)));
    return rows;
  }
  const contrastHTML = () => contrastRows().map((r) => { const ok = r.r >= 4.5; return `<div class="cr" ${tipA(r.tip)}><span class="sw2" style="background:${r.bg};color:${r.fg}">Aa</span><span>${r.label}</span><b>${(Math.floor(r.r * 10) / 10).toFixed(1)}:1</b><em class="${ok ? "pass" : "fail"}">AA ${ok ? "pass" : "fail"}</em></div>`; }).join("");
  function pairSelect(s) {
    const cur = Object.keys(PAIRS).find((n) => PAIRS[n][0] === s.font && PAIRS[n][1] === s.headFont);
    return `<label class="row inline"><span ${tipA("Typefaces for everyday text and for titles.")}>Fonts</span><span class="sel"><select data-pair>${cur ? "" : `<option selected disabled>Custom</option>`}${Object.entries(PAIRS).map(([n, p]) => `<option ${n === cur ? "selected" : ""} style="font-family:${FONTS[p[1]].replace(/"/g, "'")}">${n}</option>`).join("")}</select></span></label>`;
  }
  function tokRow(t) {
    const live = cssv(t.name) || t.value, changed = norm(live) !== norm(t.base);
    let ctl;
    if (t.type === "color") ctl = `<span class="color sm"><input type="color" data-var="${t.name}" value="${hex(live)}" aria-label="${t.name}"><code>${hex(live).toUpperCase()}</code></span>`;
    else if (t.type === "num") {
      const v = parseFloat(live), mn = Math.min(t.min, v), mx = Math.max(t.max, v);
      ctl = `<span class="tnum"><input type="range" data-var="${t.name}" data-unit="${t.unit}" min="${mn}" max="${mx}" step="${t.step}" value="${v}" style="--p:${pctR(mn, mx, v)}" aria-label="${t.name}"><output>${+v.toFixed(3)}${t.unit}</output></span>`;
    } else ctl = `<input class="txt" data-var="${t.name}" value="${esc(live)}" spellcheck="false" aria-label="${t.name}">`;
    return `<div class="tok ${changed ? "chg" : ""}"><code class="tn" ${tipA("Found in your CSS: " + t.value)}>${t.name}</code>${ctl}<button class="rv" data-resetvar="${t.name}" ${tipA("Back to the original value")} aria-label="Reset ${t.name}">${svg(I.x)}</button></div>`;
  }
  const tokRows = () => SC.tokens.filter((t) => !tokFilter || t.name.includes(tokFilter.trim())).map(tokRow).join("") || `<p class="empty">No tokens match.</p>`;
  function customRow(c, s) {
    const v = s.custom[c.id], tip = tipA(c.tip || c.var || `${c.selector} → ${c.prop}`), L = esc(c.label);
    if (c.type === "color") return `<label class="row inline"><span ${tip}>${L}</span><span class="color"><input type="color" data-cid="${c.id}" value="${v}"><code>${String(v).toUpperCase()}</code></span></label>`;
    if (c.type === "range") return `<div class="row"><div class="lab"><span ${tip}>${L}</span><output>${v}${c.unit}</output></div><input type="range" data-cid="${c.id}" min="${c.min}" max="${c.max}" step="${c.step || 1}" value="${v}" style="--p:${pctR(c.min, c.max, v)}" aria-label="${L}"></div>`;
    if (c.type === "select") return `<label class="row inline"><span ${tip}>${L}</span><span class="sel"><select data-cid="${c.id}">${c.options.map((o) => `<option ${o === v ? "selected" : ""}>${esc(o)}</option>`).join("")}</select></span></label>`;
    return `<label class="row inline"><span ${tip}>${L}</span><input class="txt" data-cid="${c.id}" value="${esc(v)}"></label>`;
  }
  const BODY = {
    project: (s) => {
      const chips = COMPS.filter((c) => SC.found[c.id]).map((c) => `<button class="chip" data-go="parts" ${tipA(`${SC.found[c.id]} found on this page. Edit them under Components.`)}>${c.label}<code>${SC.found[c.id]}</code></button>`).join("");
      return sec(I.parts, "Found on this page", `<div class="chips">${chips || `<p class="empty">No known components found.</p>`}</div>`) +
        (CUSTOM.length ? sec(I.presets, "Declared by this app", CUSTOM.map((c) => customRow(c, s)).join("")) : "") +
        sec(I.code, `Tokens <code class="n">${SC.tokens.length}</code>`, SC.tokens.length ? `<input class="filter" type="search" placeholder="Filter, e.g. accent" value="${esc(tokFilter)}" aria-label="Filter tokens"><div class="toks">${tokRows()}</div>` : `<p class="empty">No CSS variables on :root.</p>`);
    },
    shape: (s) => sec(I.shape, "Shape", GROUPS.shape.map((k) => control(k, s)).join("")),
    type: (s) => sec(I.type, "Type", pairSelect(s) + GROUPS.type.map((k) => control(k, s)).join("")),
    color: (s) => sec(I.color, "Color", ["palette", "accent", "mode"].map((k) => control(k, s)).join("")) +
      sec(I.color, "Status colors", ["success", "warning", "danger"].map((k) => control(k, s)).join("")) + sec(I.contrast, "Readability", `<div class="crs">${contrastHTML()}</div>`),
    parts: (s) => { const P = { buttons: ["btnStyle"], cards: ["cardStyle"], tables: ["rowHeight", "striping"], inputs: ["inputStyle"], badges: ["badgeShape"], nav: ["navStyle"], avatars: ["avatarShape"], charts: ["chartTone"], icons: ["iconStroke"] };
      return COMPS.filter((c) => SC.found[c.id]).map((c) => sec(I.parts, `${c.label} <code class="n">${SC.found[c.id]}</code>`, P[c.id].map((k) => control(k, s, k === "rowHeight" ? liveOr(s, k) : s[k])).join(""))).join("") || `<p class="empty">No known components found on this page.</p>`; },
    layout: (s) => sec(I.layout, "Layout", GROUPS.layout.filter(avail).map((k) => control(k, s, k === "maxWidth" ? s[k] : liveOr(s, k))).join("") || `<p class="empty">No page regions found.</p>`),
    decisions: () => decisionsHTML(),
    motion: (s) => {
      const still = RM() || s.reduceMotion === "On";
      const pb = (kind, label, tip) => `<button class="play${playing && playing.kind === kind ? " on" : ""}" data-play="${kind}" ${tipA(tip)}>${svg(I.play)}${label}</button>`;
      return `<div class="playbar"><span class="pbt">${svg(I.target)}<span><b>Play on page</b><small>Runs on the real screen behind this panel</small></span></span>
          <button class="lp${loopOn ? " on" : ""}" data-act="loop" aria-pressed="${loopOn}" ${tipA("Keep replaying on the page until you press Stop or Esc")}>${svg(I.loop)}Loop</button>
          <button class="lp" data-act="stop" ${playing ? "" : "disabled"} ${tipA("Stop playing (Esc)")} aria-label="Stop playing">${svg(I.stop)}Stop</button></div>` +
        (still ? `<p class="note">${RM() ? "Your system asks for reduced motion" : "Reduce motion is on for this design"}, so Play on page shows a note instead of moving anything.</p>` : "") +
        sec(I.motion, "Page load", ["motionStyle", "easing", "duration", "stagger"].map((k) => control(k, s)).join("") +
          `<div class="mprev"><div class="stage"><i></i><i></i><i></i></div><button class="replay" data-act="replay">${svg(I.reset)}Replay</button></div>` +
          `<div class="plays">${pb("entrance", "Entrance", "Stagger the visible cards and rows on the page in, using these settings")}${pb("view", "View change", "Fade the main content out and back in, like moving between screens")}</div>`) +
        sec(I.hand, "Hover &amp; press", control("hoverLift", s) + control("pressShrink", s) +
          `<div class="hp"><button class="sbtn" ${tipA("Hover and click to feel it")}>Try me</button><div class="scard" ${tipA("Cards lift the same way")}><i></i><i></i></div></div>` +
          `<div class="plays">${pb("hover", "Hover &amp; press", "Lift and press a real button and card on the page")}</div>`) +
        sec(I.layers, "Dialogs &amp; toasts", `<p class="empty">Uses the speed and easing above.</p><div class="plays">${pb("dialog", "Dialog open", "Open a dialog on the page (a real open dialog, or a copy of a real card) with these settings")}${pb("toast", "Toast", "Slide a toast in and out on the page with these settings")}</div>`) +
        sec(I.load, "Loading", control("skeleton", s) + `<div class="lprev"><div class="skel ${s.skeleton.toLowerCase()}"><i></i><i></i><i></i></div><button class="replay ${loadingPreview ? "on" : ""}" data-act="loading" aria-pressed="${loadingPreview}" ${tipA("Show placeholders on the page itself")}>${svg(I.eye)}On page</button></div>` +
          `<div class="plays">${pb("skeleton", "Placeholders", "Show the loading placeholders over the real content for two seconds")}</div>`) +
        sec(I.access, "Accessibility", control("reduceMotion", s) + (RM() ? `<p class="empty">Your system asks for reduced motion, so previews stay still.</p>` : ""));
    },
    pins: () => sec(I.pin, "Pinned notes", `<button class="wide" data-act="pick">${svg(I.cross)}Pin a note to the page</button>` + (pins.length
      ? `<ol class="pinl">${pins.map((p, i) => `<li><span class="pn">${i + 1}</span><div><p>${esc(p.note)}</p><code ${tipA(p.selector)}>${esc(p.element)}</code></div><button class="rv show" data-unpin="${i}" ${tipA("Delete this note")} aria-label="Delete note ${i + 1}">${svg(I.x)}</button></li>`).join("")}</ol>`
      : `<p class="empty">No notes yet. Click the crosshair, then any part of the page.</p>`)),
  };
  const feedbackBox = () => `<div class="sec notes"><h4>${svg(I.note)}Anything the controls can't say</h4>
      <textarea class="fb" rows="2" placeholder="e.g. The table feels cramped. I like B's headings but want the current colors.">${esc(feedback)}</textarea></div>`;

  function render() {
    const s = states[active], tabs = TABS;
    if (!tabs.some((t) => t.id === tab)) tab = tabs[0].id;
    const cur = tab, idx = ORDER.indexOf(active);
    panel.innerHTML = `${GLASS_LAYERS}${splats()}
      <header>
        <div class="title"><span class="mini">${ICON_PALETTE}</span><div><b>Design studio</b><small>Scratch copy</small></div>
          <button class="close" aria-label="Close" ${tipA("Close (Esc)")}>${svg("M6 9l6 6 6-6")}</button></div>
        <div class="designs" style="--n:${ORDER.length};--i:${idx}"><span class="ind"></span>
          ${ORDER.map((k) => `<button data-design="${k}" class="${k === active ? "on" : ""}" ${tipA(dName(k))}><b>${esc(dTag(k))}</b><small>${k === "current" ? "As built" : esc(SRC[k].sub || DESIGNS[k].name)}</small></button>`).join("")}</div>
        <div class="tools">
          <button class="tb" data-act="undo" aria-label="Undo" ${tipA("Undo (Ctrl+Z)")}>${svg(I.undo)}</button>
          <button class="tb" data-act="redo" aria-label="Redo" ${tipA("Redo (Ctrl+Shift+Z)")}>${svg(I.redo)}</button><i class="sep"></i>
          <button class="tb pick" data-act="pick" aria-label="Pin a note" ${tipA("Pin a note: click this, then any part of the page")}>${svg(I.cross)}</button>
          <button class="tb peek" aria-label="Before / after (${PEEK_KEY})" aria-keyshortcuts="Alt+Shift+P" ${tipA(`Before / after: hold to peek, click to toggle (${PEEK_KEY})`)}>${svg(I.compare)}</button><i class="sep"></i>
          ${VPS.map((v) => `<button class="tb" data-vp="${v.id}" aria-label="${v.label}" ${tipA(v.w ? `${v.label} preview, ${v.w} × ${v.h}` : "Full width")}>${svg(v.i)}</button>`).join("")}
          <span class="count"></span></div>
        <nav class="tabs ${tabs.length > 5 ? "compact" : ""}" role="tablist">${tabs.map((x) => `<button role="tab" data-tab="${x.id}" class="${x.id === cur ? "on" : ""}" aria-selected="${x.id === cur}" aria-label="${x.t}" ${tabs.length > 5 ? tipA(x.t) : ""}>${svg(x.i)}<span>${x.t}</span></button>`).join("")}</nav>
      </header>
      <div class="body">${BODY[cur](s)}</div>
      <footer>${feedbackBox()}
        <div class="actions">
          <div class="split"><button class="primary" data-act="copy-json" ${tipA("Copy every setting, change and note as JSON")}>${svg(I.copy)}Copy design</button><button class="primary caret" data-act="menu" aria-label="More export options" aria-haspopup="menu" ${tipA("CSS, coding-agent prompt, download")}>${svg(I.up)}</button></div>
          <button class="icon" data-act="download" aria-label="Download JSON" ${tipA("Download JSON")}>${svg(I.dl)}</button>
          <button class="ghost" data-act="reset" ${tipA("Put this design back the way it started and undo every decision. Notes stay. Ctrl+Z brings it back.")}>${svg(I.reset)}Reset</button>
        </div>
        <div class="menu" role="menu" hidden>
          <button role="menuitem" data-act="copy-json">${svg(I.json)}<span>Copy as JSON<small>Everything, for tools</small></span></button>
          <button role="menuitem" data-act="copy-css">${svg(I.css)}<span>Copy CSS variables<small>Paste into a stylesheet</small></span></button>
          <button role="menuitem" data-act="copy-prompt">${svg(I.code)}<span>Copy prompt for a coding agent<small>Plain instructions + notes</small></span></button>
          <button role="menuitem" data-act="download">${svg(I.dl)}<span>Download JSON<small>Save a file</small></span></button>
          <div class="keys" aria-label="Keyboard shortcuts"><h5>${svg(I.kbd)}Keyboard shortcuts</h5>
            <dl><dt>Peek at the original (hold)</dt><dd><kbd>Alt</kbd><kbd>Shift</kbd><kbd>P</kbd></dd>
            <dt>Before / after (tap)</dt><dd><kbd>Alt</kbd><kbd>Shift</kbd><kbd>P</kbd></dd>
            <dt>Undo</dt><dd><kbd>Ctrl</kbd><kbd>Z</kbd></dd><dt>Redo</dt><dd><kbd>Ctrl</kbd><kbd>Shift</kbd><kbd>Z</kbd></dd>
            <dt>Stop playing, then close</dt><dd><kbd>Esc</kbd></dd>${decisionOn("auto-cmdk") ? `<dt>Command palette (decision)</dt><dd><kbd>Ctrl</kbd><kbd>K</kbd></dd>` : ""}</dl></div>
        </div>
      </footer>`;
    refreshTools(); livePanel(s); preview();
  }
  function refreshTools() {
    if (panel.hidden && !panel.innerHTML) return;
    const h = hist[active] || { u: [], r: [] }, b = (x) => panel.querySelector(x);
    if (!b(".tools")) return;
    b('[data-act="undo"]').disabled = !h.u.length; b('[data-act="redo"]').disabled = !h.r.length;
    b(".tools .pick").classList.toggle("on", picking); b(".tools .pick").setAttribute("aria-pressed", picking);
    b(".peek").classList.toggle("on", peeking); b(".peek").setAttribute("aria-pressed", peeking);
    panel.querySelectorAll("[data-vp]").forEach((x) => { x.classList.toggle("on", x.dataset.vp === vp); x.setAttribute("aria-pressed", x.dataset.vp === vp); });
    const n = changedList().length + decChangedCount();
    b(".count").innerHTML = n ? `<i class="dot"></i>${n} change${n > 1 ? "s" : ""}` : "No changes";
  }
  function livePanel(s) {
    if (!panel || panel.hidden) return;
    panel.style.setProperty("--md", s.duration + "ms"); panel.style.setProperty("--me", EASE[s.easing]);
    panel.style.setProperty("--ml", s.hoverLift + "px"); panel.style.setProperty("--mp", 1 - s.pressShrink / 100);
    panel.querySelectorAll(".crs").forEach((el) => (el.innerHTML = contrastHTML()));
    const sk = panel.querySelector(".skel"); if (sk) sk.className = "skel " + s.skeleton.toLowerCase() + (s.reduceMotion === "On" ? " still" : "");
    panel.querySelectorAll(".tok").forEach((row) => { const n = row.querySelector("[data-var]").dataset.var, t = SC.tokens.find((x) => x.name === n); row.classList.toggle("chg", norm(cssv(n)) !== norm(t.base)); });
  }

  // ---------- state changes, history, persistence ----------
  const hist = {};
  let lastSig = "", lastT = 0;
  function commit(sig) {
    const h = (hist[active] ||= { u: [], r: [] }), now = Date.now();
    if (sig && sig === lastSig && now - lastT < 700) { lastT = now; return; }
    h.u.push({ s: clone(states[active]), d: clone(decisions) }); if (h.u.length > 150) h.u.shift();
    h.r.length = 0; lastSig = sig || ""; lastT = now;
  }
  function step(from, to) {
    const h = hist[active];
    if (!h || !h[from].length) return say(from === "u" ? "Nothing to undo" : "Nothing to redo");
    if (peeking) setPeek(false);
    h[to].push({ s: clone(states[active]), d: clone(decisions) });
    const e = h[from].pop(); states[active] = e.s; decisions = e.d; lastSig = "";
    apply(states[active], false); applyDecisions(decisions); save(); render();
  }
  const undo = () => step("u", "r"), redo = () => step("r", "u");
  function save() {
    clearTimeout(save.t);
    save.t = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify({ v: 4, dflt: DFLT, states, active, feedback, pins, decisions, tab, loop: loopOn })); } catch {} }, 150);
  }
  function changed(after) { apply(states[active], after === "replay"); save(); refreshTools(); }
  function set(k, v, replay) {
    const s = states[active];
    if (peeking) setPeek(false);
    commit("k:" + k);
    s[k] = v;
    changed(replay ? "replay" : "");
  }
  function setMany(obj, replay) {
    const s = states[active];
    if (peeking) setPeek(false);
    commit(); Object.assign(s, obj);
    changed(replay ? "replay" : "");
  }
  function setVar(name, raw) {
    const s = states[active], key = CURATED_VAR[name];
    if (peeking) setPeek(false);
    commit("v:" + name);
    if (key) s[key] = CTRL[key].type === "color" ? hex(raw) : parseFloat(raw);
    else s.vars[name] = raw;
    changed();
  }
  function resetVar(name) {
    const s = states[active], key = CURATED_VAR[name];
    commit();
    if (key) s[key] = DESIGNS[active][key];
    else if (name.startsWith("--ui-") && !(name in s.vars)) { // palette-owned token: restore the palette's value by resetting palette + mode
      for (const k of ["palette", "mode", "shadow", "easing", "font", "headFont"]) s[k] = DESIGNS[active][k];
    }
    delete s.vars[name];
    changed(); render();
  }
  function setCustom(id, v) { if (peeking) setPeek(false); commit("c:" + id); states[active].custom[id] = v; changed(); }
  function changedList(s = states[active], base = DESIGNS[active]) {
    const out = [];
    for (const k of ALLK) if (avail(k) && JSON.stringify(s[k]) !== JSON.stringify(base[k])) out.push({ key: k, label: CTRL[k].label, from: base[k], to: s[k] });
    for (const [n, v] of Object.entries(s.vars)) if (v !== base.vars[n]) { const t = SC.tokens.find((x) => x.name === n); out.push({ key: n, label: n, from: t ? t.base : "", to: v }); }
    for (const c of CUSTOM) if (s.custom[c.id] !== base.custom[c.id]) out.push({ key: "custom:" + c.id, label: c.label, from: base.custom[c.id] + (c.type === "range" ? c.unit : ""), to: s.custom[c.id] + (c.type === "range" ? c.unit : "") });
    return out;
  }

  // ---------- compare (before / after) ----------
  // Peek shows the base design with no decisions applied. User-triggered swaps crossfade through a
  // View Transition (instant when reduced motion is asked for or the browser has no View Transitions).
  function crossfade(fn) {
    if (RM() || states[active].reduceMotion === "On" || !document.startViewTransition) return fn();
    const de = document.documentElement;
    crossfade.n = (crossfade.n || 0) + 1;
    if (!document.getElementById("sns-vt")) { const st = document.createElement("style"); st.id = "sns-vt";
      st.textContent = "html.sns-vt::view-transition-old(root),html.sns-vt::view-transition-new(root){animation-duration:340ms;animation-timing-function:cubic-bezier(.4,0,.2,1)}";
      (document.head || de).appendChild(st); }
    de.classList.add("sns-vt");
    try { const t = document.startViewTransition(fn); t.finished.finally(() => { if (--crossfade.n <= 0) { crossfade.n = 0; de.classList.remove("sns-vt"); } }); }
    catch { crossfade.n = 0; de.classList.remove("sns-vt"); fn(); }
  }
  function setPeek(on, anim) {
    if (on === peeking) { syncBanner(); refreshTools(); return; }
    peeking = on;
    const run = () => { apply(peeking ? DESIGNS[active] : states[active], false); applyDecisions(peeking ? {} : decisions); };
    if (anim) crossfade(run); else run();
    syncBanner(); refreshTools();
  }
  function syncBanner() {
    const k = `<kbd>Alt</kbd><kbd>Shift</kbd><kbd>P</kbd>`;
    if (playing) banner.innerHTML = `${svg(I.play)}Playing on page: ${esc(playing.label)}${loopOn ? " (looping)" : ""}<button class="bstop" data-act="stop" aria-label="Stop playing">${svg(I.stop)}Stop</button><kbd>Esc</kbd>`;
    else if (peeking) banner.innerHTML = `${svg(I.compare)}Before: original ${active === "current" ? "design" : esc(dShort(active))}${decChangedCount() ? ", no decisions" : ""}${k}`;
    else if (decPrev) banner.innerHTML = `${svg(I.eye)}Previewing: ${esc(decPrev)}`;
    else if (picking) { showPickBanner(); return; }
    banner.hidden = !(playing || peeking || decPrev);
  }
  banner.addEventListener("click", (e) => { if (e.target.closest(".bstop")) stopPlay(); });
  let peekDown = 0, peekWas = false;
  panel.addEventListener("pointerdown", (e) => { if (!e.target.closest(".peek") || e.button) return; peekDown = Date.now(); peekWas = peeking; setPeek(true, true); });
  addEventListener("pointerup", () => { if (!peekDown) return; const quick = Date.now() - peekDown < 280; peekDown = 0; setPeek(quick ? !peekWas : peekWas, true); });
  // Alt+Shift+P: hold to peek, tap to toggle. Alt+Shift+B (first idea) focuses the favorites/bookmarks bar in Edge and Chrome.
  let keyDown = 0, keyWas = false;
  const isPeekChord = (e) => e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && e.code === "KeyP";
  function peekKeyUp() { if (!keyDown) return; const quick = Date.now() - keyDown < 280; keyDown = 0; setPeek(quick ? !keyWas : keyWas, true); }
  addEventListener("keyup", (e) => { if (keyDown && (e.code === "KeyP" || e.key === "Alt" || e.key === "Shift")) peekKeyUp(); }, true);
  addEventListener("blur", peekKeyUp);

  // ---------- viewport preview ----------
  // A real device frame at a fixed CSS size (the iframe's own window is exactly w x h, so the host's
  // media queries see a phone), scaled down only if the screen is too small, centered over a dimmed page.
  const NATIVE_MOBILE = window.SCRATCH_MOBILE === "native";
  let adaptOn = !NATIVE_MOBILE;
  const devBezel = (d) => (d.id === "phone" ? 12 : 16);
  const SIG = `<svg viewBox="0 0 18 12" aria-hidden="true"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></svg>`;
  const WIFI = `<svg viewBox="0 0 16 12" aria-hidden="true"><path d="M8 2.2c2.3 0 4.4.9 6 2.4l1.2-1.3A10.4 10.4 0 0 0 8 .4 10.4 10.4 0 0 0 .8 3.3L2 4.6a8.6 8.6 0 0 1 6-2.4zm0 3.6c1.3 0 2.5.5 3.4 1.3l1.2-1.3A6.7 6.7 0 0 0 8 4a6.7 6.7 0 0 0-4.6 1.8l1.2 1.3c.9-.8 2.1-1.3 3.4-1.3zM8 9.4l2.2-2.3a3.2 3.2 0 0 0-4.4 0z"/></svg>`;
  const BATT = `<svg viewBox="0 0 27 13" aria-hidden="true"><rect x=".5" y=".5" width="23" height="12" rx="3.5" fill="none" stroke="currentColor" opacity=".4"/><rect x="2" y="2" width="20" height="9" rx="2"/><path d="M25 4.5v4c.8-.3 1.4-1.1 1.4-2s-.6-1.7-1.4-2z" opacity=".45"/></svg>`;
  function setVp(id) {
    vp = id;
    if (picking) stopPick();
    if (id === "desktop") { stage.hidden = true; stage.innerHTML = ""; frameWin = null; }
    else {
      const u = new URL(location.href), d = VPS.find((v) => v.id === id), B = devBezel(d);
      ["open", "instant", "tab", "ui", "design", "skin", "fresh"].forEach((k) => u.searchParams.delete(k));
      u.searchParams.set("sns-frame", "1");
      const sbar = id === "phone"
        ? `<div class="sbar"><b>9:41</b><span>${SIG}${WIFI}${BATT}</span></div><i class="island"></i>`
        : `<div class="sbar tab"><b>9:41&nbsp;&nbsp;Wed Dec 2</b><span>${WIFI}<em>100%</em>${BATT}</span></div>`;
      stage.innerHTML = `<div class="devwrap"><div class="dev ${id}" style="width:${d.w + B * 2}px;height:${d.h + B * 2}px;padding:${B}px">
          <div class="screen" style="width:${d.w}px;height:${d.h}px"><iframe title="${d.label} preview" width="${d.w}" height="${d.h}" src="${esc(u.href)}"></iframe>${sbar}<i class="homeind"></i></div></div></div>
        <div class="vpcap"><b>${d.label}</b><code>${d.w} × ${d.h}</code>
          <div class="seg" role="group" aria-label="Mobile layout">
            <button data-adapt="0" ${tipA(NATIVE_MOBILE ? "The app's own responsive layout for this device" : "The page as built, at this width")}>${NATIVE_MOBILE ? "App's own layout" : "As built"}</button>
            <button data-adapt="1" ${tipA("Generic mobile rules: stacked grids, tab bar from the side menu, tables as cards, 44px touch targets")}>Adapt for mobile</button></div>
          <span class="auto">Auto-adapted for mobile</span>
          <button class="vpx" data-vp="desktop" aria-label="Close preview" ${tipA("Back to full width")}>${svg(I.x)}</button></div>
        <div class="spin" aria-label="Loading preview"></div>`;
      stage.hidden = false; stage.classList.add("loading");
      frameWin = stage.querySelector("iframe").contentWindow;
      vpCaption(); layoutVp();
    }
    positionPins(); refreshTools();
  }
  function vpCaption() {
    stage.querySelectorAll("[data-adapt]").forEach((b) => { const on = (b.dataset.adapt === "1") === adaptOn; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
    const a = stage.querySelector(".auto"); if (a) a.hidden = !adaptOn;
  }
  function layoutVp() {
    if (vp === "desktop" || stage.hidden) return;
    const d = VPS.find((v) => v.id === vp), B = devBezel(d), fw = d.w + 2 * B, fh = d.h + 2 * B;
    const wrap = stage.querySelector(".devwrap"), dev = stage.querySelector(".dev"), cap = stage.querySelector(".vpcap");
    if (!wrap) return;
    const pr = panel.hidden ? null : panel.getBoundingClientRect(), right = (pr ? pr.left : innerWidth) - 28, capH = 62;
    const s = Math.min(1, (right - 28) / fw, (innerHeight - capH - 24) / fh), w = fw * s, h = fh * s;
    let left = (innerWidth - w) / 2; if (left + w > right) left = Math.max(28, right - w);
    const top = Math.max(14, (innerHeight - capH - h) / 2 + 6);
    Object.assign(wrap.style, { left: left + "px", top: top + "px", width: w + "px", height: h + "px" });
    dev.style.transform = `scale(${s})`;
    Object.assign(cap.style, { top: top + h + 14 + "px", left: left + w / 2 + "px" });
    const sp = stage.querySelector(".spin"); if (sp) Object.assign(sp.style, { left: left + w / 2 - 14 + "px", top: top + h / 2 - 14 + "px" });
  }
  addEventListener("resize", () => requestAnimationFrame(layoutVp));
  stage.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.adapt) { adaptOn = b.dataset.adapt === "1"; vpCaption(); postFrame(); }
    else if (b.dataset.vp) setVp(b.dataset.vp);
  });
  function postFrame() {
    if (!frameWin || !lastPayload) return;
    const d = VPS.find((v) => v.id === vp);
    frameWin.postMessage({ sns: "apply", p: { ...lastPayload, css: lastPayload.css + (decCSSText ? "\n" + decCSSText : "") }, safe: d && d.safe, adapt: adaptOn && d ? d.id : false }, "*");
    const sb = stage.querySelector(".screen"); if (sb) sb.classList.toggle("dark", lastPayload.mode === "dark");
  }
  addEventListener("message", (e) => {
    if (!e.data || !frameWin || e.source !== frameWin) return;
    if (e.data.sns === "ready") postFrame();
    else if (e.data.sns === "applied") {
      stage.classList.remove("loading"); stage.dataset.frameW = e.data.w; stage.dataset.frameH = e.data.h;
      const w = stage.querySelector(".devwrap");
      if (w && !RM()) w.animate([{ opacity: 0, transform: "translateY(18px) scale(.97)" }, { opacity: 1, transform: "none" }], { duration: 520, easing: SPRING });
    }
  });

  // ---------- element picker + pinned notes ----------
  const labelOf = (el) => {
    const t = (el.getAttribute("aria-label") || el.innerText || el.textContent || "").replace(/\s+/g, " ").trim(), c = [...el.classList].find((x) => !/^sns/.test(x));
    return el.tagName.toLowerCase() + (c ? "." + c : "") + (t ? ` "${t.length > 34 ? t.slice(0, 33) + "…" : t}"` : "");
  };
  const targetAt = (x, y) => { const el = document.elementFromPoint(x, y); return !el || el === host || el === document.documentElement || el === document.body ? null : el; };
  let pickEl = null, pickTrail = [];
  function showPickBanner() { banner.innerHTML = `${svg(I.cross)}Click any part of the page to pin a note<kbd>↑</kbd>bigger area<kbd>Esc</kbd>`; banner.hidden = false; }
  function startPick() {
    if (vp !== "desktop") return say("Switch to full width to pin notes");
    picking = true; showPickBanner(); document.documentElement.classList.add("sns-picking"); refreshTools();
    if (!document.getElementById("sns-pick")) { const st = document.createElement("style"); st.id = "sns-pick"; st.textContent = "html.sns-picking,html.sns-picking *{cursor:crosshair!important}"; document.head.appendChild(st); }
  }
  function stopPick(keepHL) { picking = false; syncBanner(); document.documentElement.classList.remove("sns-picking"); if (!keepHL) hl.hidden = true; refreshTools(); }
  function highlight(el) {
    pickEl = el;
    if (!el) { hl.hidden = true; return; }
    const r = el.getBoundingClientRect();
    Object.assign(hl.style, { left: r.left - 3 + "px", top: r.top - 3 + "px", width: r.width + 6 + "px", height: r.height + 6 + "px" });
    hl.querySelector("b").textContent = labelOf(el); hl.hidden = false;
  }
  document.addEventListener("mousemove", (e) => { if (!picking) return; const el = targetAt(e.clientX, e.clientY); if (pickTrail[0] !== el) { pickTrail = [el]; highlight(el); } }, true);
  for (const ev of ["pointerdown", "mousedown", "mouseup", "pointerup"]) document.addEventListener(ev, (e) => { if (picking && !e.composedPath().includes(host)) { e.preventDefault(); e.stopPropagation(); } }, true);
  document.addEventListener("click", (e) => {
    if (!picking || e.composedPath().includes(host)) return;
    e.preventDefault(); e.stopPropagation();
    const at = targetAt(e.clientX, e.clientY), el = pickEl && at && pickEl.contains(at) ? pickEl : at; if (!el) return;
    stopPick(true); highlight(el); compose(el);
  }, true);
  function compose(el) {
    const label = labelOf(el), selector = cssPath(el);
    composer.innerHTML = `<b>Note on <span>${esc(label)}</span></b><textarea rows="3" placeholder="What should change here?" aria-label="Note"></textarea>
      <div class="acts"><button class="ghost cc">Cancel</button><button class="primary cs">${svg(I.pin)}Pin note</button></div>`;
    composer.hidden = false;
    const r = el.getBoundingClientRect(), W = 292, H = composer.offsetHeight || 170, pr = panel.hidden ? null : panel.getBoundingClientRect();
    let top = r.bottom + 10; if (top + H > innerHeight - 12) top = Math.max(12, r.top - H - 10);
    let left = Math.min(Math.max(12, r.left), innerWidth - W - 12);
    if (pr && left + W > pr.left - 8 && top + H > pr.top) left = Math.max(12, pr.left - W - 14);
    Object.assign(composer.style, { top: top + "px", left: left + "px" });
    const ta = composer.querySelector("textarea"); ta.focus();
    const done = () => { composer.hidden = true; hl.hidden = true; };
    const ok = () => { const note = ta.value.trim(); if (!note) return ta.focus(); pins.push({ selector, element: label, note }); save(); done(); positionPins(); if (!panel.hidden) render(); say(`Pinned note ${pins.length}`); };
    composer.querySelector(".cc").onclick = done; composer.querySelector(".cs").onclick = ok;
    ta.onkeydown = (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) ok(); if (e.key === "Escape") { e.stopPropagation(); done(); } };
  }
  function positionPins() {
    pinLayer.innerHTML = vp !== "desktop" ? "" : pins.map((p, i) => {
      let el = null; try { el = document.querySelector(p.selector); } catch {}
      if (!el) return "";
      const r = el.getBoundingClientRect(); if (!r.width && !r.height) return "";
      return `<span class="pin" style="left:${Math.min(innerWidth - 16, Math.max(4, r.right - 8))}px;top:${Math.max(4, r.top - 12)}px" ${tipA(`${i + 1}. ${p.note}`)}>${i + 1}</span>`;
    }).join("");
  }
  function pinsSoon() { clearTimeout(pinsSoon.a); clearTimeout(pinsSoon.b); pinsSoon.a = setTimeout(positionPins, 30); pinsSoon.b = setTimeout(positionPins, 500); }
  addEventListener("scroll", () => requestAnimationFrame(positionPins), { capture: true, passive: true });
  addEventListener("resize", () => requestAnimationFrame(positionPins));

  // ---------- tooltips ----------
  let tipT;
  root.addEventListener("pointerover", (e) => {
    const t = e.target.closest && e.target.closest("[data-tip]");
    clearTimeout(tipT);
    if (!t) { tipEl.hidden = true; return; }
    tipT = setTimeout(() => showTip(t), 260);
  });
  host.addEventListener("pointerleave", () => { clearTimeout(tipT); tipEl.hidden = true; });
  root.addEventListener("focusin", (e) => { const t = e.target.closest && e.target.closest("[data-tip]"); if (t && t.matches(":focus-visible")) showTip(t); });
  root.addEventListener("focusout", () => (tipEl.hidden = true));
  function showTip(t) {
    if (!t.isConnected) return;
    tipEl.textContent = t.dataset.tip; tipEl.hidden = false;
    const r = t.getBoundingClientRect(), w = tipEl.offsetWidth, h = tipEl.offsetHeight;
    let top = r.top - h - 8; if (top < 8) top = r.bottom + 8;
    const left = Math.min(innerWidth - w - 8, Math.max(8, r.left + r.width / 2 - w / 2));
    Object.assign(tipEl.style, { top: top + "px", left: left + "px" });
  }

  // ---------- panel events (delegated, so re-rendering never loses handlers) ----------
  panel.addEventListener("input", (e) => {
    const t = e.target, d = t.dataset;
    if (t.matches("textarea.fb")) { feedback = t.value; save(); return; }
    if (t.matches(".filter")) { tokFilter = t.value; panel.querySelector(".toks").innerHTML = tokRows(); return; }
    if (t.type === "range") {
      const out = t.parentElement.querySelector("output");
      if (d.k) { const c = CTRL[d.k]; t.style.setProperty("--p", pct(c, t.value)); out.textContent = fmt(c, t.value); set(d.k, +t.value); if (["duration", "stagger"].includes(d.k)) preview(); }
      else if (d.var) { t.style.setProperty("--p", pctR(+t.min, +t.max, +t.value)); out.textContent = +(+t.value).toFixed(3) + d.unit; setVar(d.var, t.value + d.unit); }
      else if (d.cid) { const c = CUSTOM.find((x) => x.id === d.cid); t.style.setProperty("--p", pctR(c.min, c.max, +t.value)); out.textContent = t.value + c.unit; setCustom(d.cid, +t.value); }
      return;
    }
    if (t.type === "color") {
      t.nextElementSibling.textContent = t.value.toUpperCase();
      if (d.k) set(d.k, t.value); else if (d.var) setVar(d.var, t.value); else if (d.cid) setCustom(d.cid, t.value);
    }
  });
  panel.addEventListener("change", (e) => {
    const t = e.target, d = t.dataset;
    if (t.tagName === "SELECT" && d.k) { set(d.k, t.value); if (d.k === "easing") preview(); render(); }
    else if (t.tagName === "SELECT" && "pair" in d) { const [f, h] = PAIRS[t.value]; setMany({ font: f, headFont: h }); render(); }
    else if (d.var && t.classList.contains("txt")) setVar(d.var, t.value);
    else if (d.cid && (t.tagName === "SELECT" || t.classList.contains("txt"))) setCustom(d.cid, t.value);
  });
  const ACT = {
    undo, redo,
    pick: () => (picking ? stopPick() : startPick()),
    menu: () => { const m = panel.querySelector(".menu"); m.hidden = !m.hidden; },
    "copy-json": () => copy(JSON.stringify(exportJson(), null, 2), "Design copied as JSON"),
    "copy-css": () => copy(exportCSS(), "CSS variables copied"),
    "copy-prompt": () => copy(exportPrompt(), "Prompt copied for your coding agent"),
    download: () => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(exportJson(), null, 2)], { type: "application/json" }));
      a.download = `design-${(document.title || "ui").replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.json`; a.click(); say("Downloaded design JSON");
    },
    reset: () => { commit(); if (peeking) setPeek(false); states[active] = clone(DESIGNS[active]); decisions = {}; apply(states[active], true); applyDecisions(decisions); save(); render(); say("Reset to " + dShort(active) + ", decisions cleared · Ctrl+Z to undo"); },
    replay: () => { preview(); entrance([...document.querySelectorAll("[data-ui-animate]")], states[active]); },
    loading: () => { loadingPreview = !loadingPreview; apply(states[active]); render(); },
    loop: () => { loopOn = !loopOn; save(); if (!loopOn && playing) playing.last = true; render(); syncBanner(); },
    stop: () => stopPlay(),
  };
  panel.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const d = b.dataset, m = panel.querySelector(".menu");
    if (m && !m.hidden && d.act !== "menu") m.hidden = true;
    if (b.classList.contains("close")) close();
    else if (d.design) { if (peeking) setPeek(false); active = d.design; apply(states[active], true); save(); render(); }
    else if (d.tab) { tab = d.tab; save(); render(); }
    else if (d.go) { tab = d.go; save(); render(); }
    else if (d.play) playOnPage(d.play);
    else if (d.decUse) decide(d.decUse, d.opt);
    else if (d.decFilter) { decFilter = d.decFilter; render(); }
    else if (d.decLocate) locate(d.decLocate);
    else if (d.seg) { set(d.seg, d.v, d.seg === "motionStyle"); render(); }
    else if (d.pal) { setMany({ palette: d.pal, accent: PALETTES[d.pal].accent }); render(); }
    else if (d.vp) setVp(d.vp);
    else if (d.resetvar) resetVar(d.resetvar);
    else if (d.unpin !== undefined) { pins.splice(+d.unpin, 1); save(); positionPins(); render(); }
    else if (b.classList.contains("peek") && e.detail === 0) setPeek(!peeking); // keyboard toggle
    else if (d.act && ACT[d.act]) ACT[d.act](b, e);
  });
  async function copy(text, msg) {
    try { await navigator.clipboard.writeText(text); }
    catch { const ta = document.createElement("textarea"); ta.value = text; ta.style.cssText = "position:fixed;opacity:0"; root.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); }
    say(msg);
  }
  addEventListener("keydown", (e) => {
    const t = e.composedPath()[0], typing = t && (t.tagName === "TEXTAREA" || t.tagName === "SELECT" || (t.tagName === "INPUT" && !/^(range|checkbox|radio|color|button|submit|reset|file|image)$/.test(t.type)) || t.isContentEditable);
    if (isPeekChord(e)) {
      if (typing) return; // typing a capital P with Alt held in a field must still work
      e.preventDefault();
      if (e.repeat || keyDown) return;
      keyDown = Date.now(); keyWas = peeking; setPeek(true, true);
      return;
    }
    if (e.key === "Escape") {
      if (!composer.hidden) { composer.hidden = true; hl.hidden = true; return; }
      if (picking) return stopPick();
      if (playing) return stopPlay();
      if (peeking) return setPeek(false, true);
      if (!panel.hidden) close();
      return;
    }
    if (picking && pickEl && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault();
      if (e.key === "ArrowUp" && pickEl.parentElement && pickEl.parentElement !== document.body) { pickTrail.push(pickEl.parentElement); highlight(pickEl.parentElement); }
      else if (e.key === "ArrowDown" && pickTrail.length > 1) { pickTrail.pop(); highlight(pickTrail[pickTrail.length - 1]); }
      return;
    }
    if (panel.hidden || typing || !(e.ctrlKey || e.metaKey)) return;
    const k = e.key.toLowerCase();
    if (k === "z") { e.preventDefault(); e.shiftKey ? redo() : undo(); }
    else if (k === "y") { e.preventDefault(); redo(); }
  });

  let loop;
  function preview() {
    clearTimeout(loop);
    const st = panel.querySelector(".stage"); if (!st || panel.hidden) return;
    const s = states[active];
    if (RM() || s.reduceMotion === "On") return;
    [...st.children].forEach((el, i) => el.animate(frames(s.motionStyle), { duration: s.duration, easing: EASE[s.easing], delay: i * s.stagger, fill: "backwards" }));
    loop = setTimeout(preview, s.duration + s.stagger * 3 + 1400);
  }

  // ---------- exports ----------
  const baseName = () => dName(active);
  // Host notes for the coding agent (fixes the scratch copy applies everywhere, color decisions, ...).
  const hostNotes = () => { try { const n = typeof window.SCRATCH_NOTES === "function" ? window.SCRATCH_NOTES() : window.SCRATCH_NOTES; return Array.isArray(n) ? n.filter((x) => typeof x === "string" && x.trim()) : []; } catch { return []; } };
  // A host design other than Current is itself a change from the app as built: list it for the agent.
  const baseVsBuilt = () => (active === "current" ? [] : changedList(DESIGNS[active], DESIGNS.current));
  function exportJson() {
    const s = states[active], base = DESIGNS[active];
    const pick = (ks) => Object.fromEntries(ks.filter(avail).map((k) => [k, s[k]]));
    return {
      tool: "scratchcoat", version: 4, exportedAt: new Date().toISOString(), page: document.title, location: location.pathname,
      baseDesign: active, baseDesignName: active === "current" ? "Current" : base.name,
      ...(active === "current" ? {} : { baseVsAsBuilt: Object.fromEntries(baseVsBuilt().map((c) => [c.key, { from: c.from, to: c.to }])) }),
      ...(hostNotes().length ? { hostNotes: hostNotes() } : {}),
      settings: {
        shape: pick(GROUPS.shape), type: pick(GROUPS.type), color: pick(GROUPS.color), components: pick(GROUPS.components),
        layout: pick(GROUPS.layout), motion: pick(GROUPS.motion),
        projectTokens: { ...s.vars }, customControls: Object.fromEntries(CUSTOM.map((c) => [c.label, s.custom[c.id] + (c.type === "range" ? c.unit : "")])),
      },
      changedFromBase: Object.fromEntries(changedList().map((c) => [c.key, { from: c.from, to: c.to }])),
      tokens: payload(s, true).vars,
      contrast: Object.fromEntries(contrastRows().map((r) => [r.label, { ratio: +r.r.toFixed(2), wcagAA: r.r >= 4.5 }])),
      detected: { components: Object.fromEntries(COMPS.filter((c) => SC.found[c.id]).map((c) => [c.id, SC.found[c.id]])), tokens: SC.tokens.length },
      feedback: feedback.trim(),
      pins: pins.map((p, i) => ({ n: i + 1, selector: p.selector, element: p.element, note: p.note })),
      decisions: decisionsJson(),
    };
  }
  function exportCSS() {
    const s = states[active], p = payload(s, true), b = payload(DESIGNS[active], true).vars;
    const lines = Object.entries(p.vars).map(([k, v]) => `  ${k}: ${v};${b[k] !== v ? " /* changed */" : ""}`);
    return `/* ${document.title} · scratchcoat · based on ${baseName()} · ${new Date().toISOString().slice(0, 10)} */\n:root {\n${lines.join("\n")}\n}\n` +
      (p.mode === "dark" ? `/* Color mode: dark (html[data-ui-mode="dark"]) */\n` : "") +
      (p.css ? `\n/* Component, layout and motion overrides */\n${p.css.replace(/\}(?!\s*$)/g, "}\n")}\n` : "") + decisionsCSSExport();
  }
  const HOW = {
    btnStyle: (v) => ({ Solid: "accent fill, white text", Soft: "light accent tint, accent text", Outline: "transparent, 1.5px accent border, accent text", Ghost: "text only, in the accent color" }[v]),
    cardStyle: (v) => ({ Flat: "no shadow, no border", Outlined: "1px border, no shadow", Elevated: "no border, soft drop shadow", Glass: "translucent surface with backdrop blur" }[v]),
    inputStyle: (v) => ({ Filled: "tinted background, no border", Outline: "transparent with a visible border", Underline: "bottom border only" }[v]),
    navStyle: (v) => ({ Fill: "tinted accent background", Bar: "3px accent bar on the left edge", Text: "accent-colored bold text" }[v]),
    striping: (v) => (v === "On" ? "shade every other row" : "no striping"),
    reduceMotion: (v) => (v === "On" ? "disable transitions and animations" : "normal motion"),
  };
  const show = (v) => (typeof v === "string" ? v : JSON.stringify(v));
  function exportPrompt() {
    const s = states[active], ch = changedList(), L = [];
    const dl = decisionsPrompt();
    const show2 = (c, v) => (CTRL[c.key] && CTRL[c.key].unit !== undefined && typeof v === "number" ? fmt(CTRL[c.key], v) : show(v));
    L.push(`Restyle the "${document.title}" screen (${location.pathname.split("/").pop() || location.pathname}) to match the design below. ` +
      (decChangedCount() ? "Change the styling, and make the component and animation changes listed under Decisions; otherwise keep content, behavior and data flow as they are." : "Change styling only; keep content, behavior and markup structure as they are."));
    L.push("", `Starting point: ${baseName()}.`);
    const bv = baseVsBuilt();
    if (bv.length) {
      L.push("", `${baseName()} is not in the app yet. Apply these changes from the app as built first:`);
      bv.forEach((c) => L.push(`- ${c.label}: ${show2(c, c.from)} -> ${show2(c, c.to)}${HOW[c.key] && HOW[c.key](c.to) ? ` (${HOW[c.key](c.to)})` : ""}`));
    }
    const hn = hostNotes();
    if (hn.length) { L.push("", "Project notes:"); hn.forEach((x) => L.push(`- ${x}`)); }
    L.push("", "Changes from the starting point:");
    if (ch.length) ch.forEach((c) => L.push(`- ${c.label}: ${show2(c, c.from)} -> ${show2(c, c.to)}${HOW[c.key] && HOW[c.key](c.to) ? ` (${HOW[c.key](c.to)})` : ""}`));
    else L.push("- None. Keep the starting design.");
    L.push("", "Full design tokens (CSS custom properties on :root):");
    for (const [k, val] of Object.entries(payload(s, true).vars)) L.push(`- ${k}: ${val}`);
    L.push("", "Accessibility checks:");
    contrastRows().forEach((r) => L.push(`- ${r.label}: ${(Math.floor(r.r * 10) / 10).toFixed(1)}:1 (${r.r >= 4.5 ? "passes" : "FAILS"} WCAG AA for normal text)`));
    L.push(`- Respect prefers-reduced-motion${s.reduceMotion === "On" ? "; this design also turns motion off entirely" : ""}.`);
    if (dl.length) L.push("", ...dl);
    if (feedback.trim()) L.push("", "Reviewer notes:", feedback.trim());
    if (pins.length) { L.push("", "Notes pinned to specific elements:"); pins.forEach((p, i) => L.push(`${i + 1}. ${p.element} (CSS selector: ${p.selector}): ${p.note}`)); }
    L.push("", "When done, check the screen in light and dark mode and at phone width (390px).");
    return L.join("\n");
  }
  function say(t) {
    toast.textContent = t; toast.hidden = false;
    const pr = panel.hidden ? null : panel.getBoundingClientRect();
    toast.style.bottom = pr ? "28px" : "100px"; toast.style.right = pr ? innerWidth - pr.left + 12 + "px" : "28px";
    toast.animate([{ opacity: 0, transform: "translateY(8px) scale(.96)" }, { opacity: 1, transform: "none" }], { duration: RM() ? 1 : 380, easing: SPRING });
    clearTimeout(say.t); say.t = setTimeout(() => (toast.hidden = true), 1900);
  }

  // ---------- open / close with the bubble morphing into the card ----------
  // Compositor-only: the panel animates transform and opacity alone (no filter blur, no border-radius keyframes). Its
  // glass blur lives on an inner layer (.gl-blur) that is hidden while the panel moves, with a frosted veil standing in
  // for it, and fades in once the panel has settled, so the page behind is not re-blurred every frame. will-change is
  // set only while a morph runs. The contents enter as one group and the splats land with transform alone.
  let morph = [];
  const stopMorph = () => { morph.forEach((a) => a.cancel()); morph = []; };
  const settle = () => { panel.style.willChange = ""; panel.classList.remove("morph"); };
  function open(instant) {
    stopMorph();
    panel.hidden = false;
    render(); layoutVp();
    if (instant || RM() || states[active].reduceMotion === "On") { open.token = (open.token || 0) + 1; panel.style.opacity = ""; panel.style.transform = ""; settle(); bubble.style.visibility = "hidden"; return; }
    panel.classList.add("morph"); panel.style.willChange = "transform, opacity";
    // Lay the new panel out and paint it now, invisible, and start the motion two frames later: the one-off layout and
    // paint of the freshly rendered panel then lands before the animation clock starts instead of eating its first frames.
    panel.style.opacity = "0"; panel.style.transform = "scale(.16)";
    void panel.getBoundingClientRect();
    const token = (open.token = (open.token || 0) + 1);
    requestAnimationFrame(() => requestAnimationFrame(() => { if (token === open.token && !panel.hidden) startOpen(); }));
  }
  function startOpen() {
    panel.style.opacity = ""; panel.style.transform = "";
    morph.push(bubble.animate([{ transform: "scale(1)", opacity: 1 }, { transform: "scale(.55)", opacity: 0 }], { duration: 220, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" }));
    // the old single effect reached full opacity at 35% of the spring's eased progress, about 55 ms in
    morph.push(panel.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 70, easing: "cubic-bezier(.2,0,.2,1)" }));
    const grow = panel.animate([{ transform: "scale(.16)" }, { transform: "scale(1)" }], { duration: 720, easing: SPRING });
    morph.push(grow);
    grow.onfinish = () => { morph = morph.filter((a) => a !== grow); settle(); };
    const parts = [...panel.querySelectorAll(":scope > header, :scope > .body, :scope > footer")];
    parts.forEach((el) => morph.push(el.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 400, delay: 150, easing: "cubic-bezier(.16,1,.3,1)", fill: "backwards" })));
    if (!RM()) // paint lands just after the card settles
      panel.querySelectorAll(".splat > span").forEach((el, i) =>
        morph.push(el.animate([{ scale: 0 }, { scale: 1 }], { duration: 640, delay: 300 + i * 90, easing: SPRING, fill: "backwards" })));
  }
  function close() {
    endPreview(true);
    clearTimeout(loop);
    if (picking) stopPick();
    stopMorph();
    open.token = (open.token || 0) + 1; panel.style.opacity = ""; panel.style.transform = "";
    if (RM() || states[active].reduceMotion === "On") { panel.hidden = true; settle(); bubble.style.visibility = ""; layoutVp(); return; }
    panel.classList.add("morph"); panel.style.willChange = "transform, opacity";
    const a = panel.animate([{ transform: "scale(1)", opacity: 1 }, { transform: "scale(.16)", opacity: 0 }], { duration: 300, easing: "cubic-bezier(.5,0,.75,0)" });
    morph.push(a);
    a.onfinish = () => { morph = morph.filter((x) => x !== a); panel.hidden = true; settle(); layoutVp(); };
    bubble.style.visibility = "";
    morph.push(bubble.animate([{ transform: "scale(.55)", opacity: 0 }, { transform: "scale(1)", opacity: 1 }], { duration: 520, delay: 160, easing: SPRING, fill: "both" }));
  }
  bubble.onclick = () => open(false);

  // ---------- decisions: alternate components and animations, reviewed live on the page ----------
  // Every proposal is the original plus 1-3 alternatives that really run on the host. CSS options go into one
  // <style id="sns-decisions">. DOM options (e.g. a card view of a table) add a view layer marked data-sns-dec next
  // to the original, keep the original nodes in place (hidden with an attribute, never removed or moved) and forward
  // clicks to them, so framework-rendered apps keep their own event handlers and state.
  const OURS = "[data-sns-dec]";
  const isOurs = (n) => !!(n && n.nodeType === 1 && (n === host || (n.closest && n.closest(OURS)) || /^sns-/.test(n.id || "")));
  const vis = (el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";
  const inView = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
  const $$ = (sel, from = document) => { try { return [...from.querySelectorAll(sel)].filter((el) => !host.contains(el) && !isOurs(el)); } catch { return []; } };
  const visibleIn = (sel) => $$(sel).filter((el) => vis(el) && inView(el));
  const DLG = ':is([role="dialog"]:not([aria-modal="false"]), dialog[open], .modal)';
  const SPIN = '.spinner, .loader, [class*="spinner"], [class*="animate-spin"]';
  const BANNERS = '[role="alert"], .alert, .banner, .notice, .callout';
  const STICKY = '.form-actions, .modal-foot, form footer, form > .actions, [data-sticky-actions]';
  const TOASTS = '.toasts, .toaster, [data-sonner-toaster], [class*="toast-container"], [class*="Toastify"]';
  const SKEL = '.skel, .skeleton, [class*="skeleton"], .animate-pulse';
  const NAVITEMS = 'nav a, [role="navigation"] a, aside a, nav button, [role="tab"]';

  if (!document.getElementById("sns-dec-base")) {
    const st = document.createElement("style"); st.id = "sns-dec-base";
    st.textContent = `[data-sns-dhide]{display:none!important}
@keyframes sns-sh{from{background-position:100% 0}to{background-position:0 0}}@keyframes sns-pu{50%{opacity:.45}}
@keyframes sns-toast-in{from{opacity:0;translate:0 18px;scale:.96}to{opacity:1;translate:0 0;scale:1}}
@keyframes sns-toast-in-r{from{opacity:0;translate:48px 0}to{opacity:1;translate:0 0}}
@keyframes sns-sheet-in{from{translate:100% 0}to{translate:0 0}}
@keyframes sns-dlg-spring{from{opacity:0;scale:.9}to{opacity:1;scale:1}}@keyframes sns-dlg-drop{from{opacity:0;translate:0 -14px}to{opacity:1;translate:0 0}}
.sns-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:12px;padding:12px;color:inherit;font:inherit;text-align:left}
.sns-card{position:relative;display:flex;flex-direction:column;gap:10px;padding:14px 16px;border-radius:calc(var(--ui-radius,8px) + 4px);background:var(--ui-surface,#fff);
  border:var(--ui-border,1px) solid var(--ui-line,rgba(0,0,0,.12));box-shadow:0 1px 2px rgba(15,20,30,.05);cursor:pointer;transition:translate .2s,box-shadow .2s,border-color .2s;min-width:0}
.sns-card:hover{translate:0 -2px;box-shadow:0 12px 26px -14px rgba(15,20,30,.38);border-color:color-mix(in srgb,var(--ui-accent,#2f6fed) 45%,var(--ui-line,#ddd))}
.sns-card:focus-visible{outline:2px solid var(--ui-accent,#2f6fed);outline-offset:2px}
.sns-card.on{border-color:var(--ui-accent,#2f6fed);box-shadow:0 0 0 1px var(--ui-accent,#2f6fed)}
.sns-card-h{display:flex;align-items:center;gap:8px;font-weight:600;font-size:1.06em;min-width:0;padding-bottom:8px;border-bottom:var(--ui-border,1px) solid var(--ui-line,rgba(0,0,0,.1))}
.sns-card-h > *{min-width:0}.sns-card-t{flex:1;display:flex;flex-direction:column;align-items:flex-start;gap:2px}.sns-card-t > *{max-width:100%}
.sns-card dl{margin:0;display:grid;grid-template-columns:auto minmax(0,1fr);gap:7px 14px;font-size:.93em;align-items:center}
.sns-card dt{color:var(--ui-muted,#6b7280);font-size:.9em;font-weight:500;white-space:nowrap;text-transform:none;letter-spacing:0}
.sns-card dd{margin:0;min-width:0;display:flex;align-items:center;justify-content:flex-end;gap:6px;flex-wrap:wrap;text-align:right}
.sns-card dd > *{max-width:100%}.sns-card dd > div{min-height:0!important;height:auto!important;width:auto!important;padding:0!important;justify-content:flex-end!important}
.sns-card dd [class*="truncate"]{max-width:100%!important;white-space:normal!important;overflow:visible!important;text-overflow:clip!important}
.sns-card-wide{grid-column:1/-1;cursor:default}
.sns-demo-dlg{position:fixed;inset:0;z-index:2147483500;display:grid;place-items:center;pointer-events:none}
.sns-demo-bd{position:absolute;inset:0;background:rgba(10,14,22,.42)}
.sns-demo-dlg > .sns-demo-box{position:relative;width:min(560px,86vw);max-height:70vh;overflow:hidden;margin:0;background:var(--ui-surface,#fff);color:var(--ui-text,#111);
  border-radius:calc(var(--ui-radius,8px)*1.75);box-shadow:0 30px 80px -20px rgba(10,15,25,.55);translate:none;transform:none}
.sns-demo-toast{position:fixed;bottom:28px;z-index:2147483500;display:flex;align-items:center;gap:10px;padding:12px 16px;border-radius:calc(var(--ui-radius,8px) + 4px);
  background:var(--ui-text,#141a24);color:var(--ui-surface,#fff);font:500 14px/1.3 var(--ui-font,system-ui,sans-serif);box-shadow:0 18px 40px -14px rgba(10,15,25,.5);pointer-events:none}
.sns-tdot{width:8px;height:8px;border-radius:50%;background:var(--ui-success,#1f9d63);flex:none}
.sns-cursor{position:fixed;z-index:2147483600;width:24px;height:24px;margin:-3px 0 0 -3px;pointer-events:none}
.sns-cursor::after{content:"";position:absolute;left:-14px;top:-14px;width:52px;height:52px;border-radius:50%;border:2px solid var(--ui-accent,#2f6fed);opacity:0;scale:.3}
.sns-cursor.press::after{animation:sns-ring .5s ease-out}@keyframes sns-ring{0%{opacity:1;scale:.3}100%{opacity:0;scale:1.2}}
.sns-cmdk-hint{position:fixed;left:12px;bottom:48px;z-index:2147483000;display:flex;align-items:center;gap:6px;padding:6px 8px 6px 12px;border-radius:999px;cursor:pointer;
  font:500 12.5px/1 var(--ui-font,system-ui,sans-serif);color:var(--ui-text,#141a24);background:var(--ui-surface,#fff);border:1px solid var(--ui-line,#dde2ea);box-shadow:0 6px 18px -10px rgba(10,15,25,.4)}
.sns-cmdk-hint kbd,.sns-cmdk kbd{font:11px ui-monospace,Consolas,monospace;padding:2px 6px;border-radius:6px;background:color-mix(in srgb,var(--ui-text,#000) 7%,transparent)}
.sns-cmdk{position:fixed;inset:0;z-index:2147483550;display:flex;justify-content:center;align-items:flex-start;padding-top:14vh;background:rgba(10,14,22,.34);font:15px/1.35 var(--ui-font,system-ui,sans-serif)}
.sns-cmdk-card{width:min(560px,92vw);border-radius:calc(var(--ui-radius,8px) + 6px);background:var(--ui-surface,#fff);color:var(--ui-text,#141a24);box-shadow:0 30px 80px -20px rgba(10,15,25,.6);overflow:hidden}
.sns-cmdk input{width:100%;border:0;border-bottom:1px solid var(--ui-line,#dde2ea);padding:16px 18px;font:inherit;font-size:16px;background:transparent;color:inherit;outline:none}
.sns-cmdk ul{list-style:none;margin:0;padding:6px;max-height:46vh;overflow:auto}
.sns-cmdk li{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 12px;border-radius:var(--ui-radius,8px);cursor:pointer}
.sns-cmdk li small{color:var(--ui-muted,#6b7280)}
.sns-cmdk li[aria-selected="true"]{background:color-mix(in srgb,var(--ui-accent,#2f6fed) 12%,transparent);color:var(--ui-accent,#2f6fed)}
.sns-cmdk-card > small{display:block;padding:8px 16px 12px;color:var(--ui-muted,#6b7280);font-size:12px}`;
    (document.head || document.documentElement).appendChild(st);
  }

  // ----- helpers handed to every option's apply(h) -----
  function decEl(tag, attrs = {}, html = "") { const e = document.createElement(tag); e.setAttribute("data-sns-dec", ""); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); if (html) e.innerHTML = html; return e; }
  // Copy a cell's content for the view layer. Interactive copies are inert; a click on one is replayed on the original.
  function cloneInto(src, dst, map) {
    const c = src.cloneNode(true), a = [src, ...src.querySelectorAll("*")], b = [c, ...c.querySelectorAll("*")];
    b.forEach((el, i) => { el.removeAttribute("id"); if (el.matches("a,button,input,select,textarea,[tabindex],[role=button]")) { el.setAttribute("tabindex", "-1"); map.set(el, a[i]); } });
    dst.append(...c.childNodes);
  }
  function tableCards(sel, o = {}) {
    const lists = new Map();
    const textOf = (el) => (el.textContent || "").replace(/\s+/g, " ").trim();
    function draw(t, list) {
      // header: <thead>, or a first row made only of <th> (tables written without a thead)
      const hr = (t.tHead && t.tHead.rows[0]) || [...t.rows].find((r) => r.cells.length && [...r.cells].every((c) => c.tagName === "TH")), heads = hr ? [...hr.cells].map(textOf) : [];
      const rows = [...t.tBodies].flatMap((b) => [...b.rows]).filter((r) => r !== hr), map = new WeakMap();
      list.textContent = "";
      for (const r of rows) {
        const cells = [...r.cells];
        if (cells.length === 1 || r.querySelector("[colspan]")) { const w = decEl("div", { class: "sns-card sns-card-wide" }); cloneInto(cells[0], w, map); list.append(w); continue; }
        const card = decEl("div", { class: "sns-card" + (r.matches(".selected,[aria-selected=true]") ? " on" : ""), role: "listitem", tabindex: "0" });
        const sel0 = cells.findIndex((c) => !textOf(c) && c.querySelector("input[type=checkbox]"));
        const ti = typeof o.title === "number" ? o.title : cells.findIndex((c, i) => i !== sel0 && textOf(c));
        const head = document.createElement("div"); head.className = "sns-card-h";
        if (sel0 >= 0) cloneInto(cells[sel0], head, map);
        if (ti >= 0) { const tt = document.createElement("div"); tt.className = "sns-card-t"; cloneInto(cells[ti], tt, map); head.append(tt); }
        card.append(head);
        const dl = document.createElement("dl");
        cells.forEach((c, i) => {
          if (i === ti || i === sel0 || (o.skip || []).includes(heads[i]) || (o.skip || []).includes(i)) return;
          const tx = textOf(c);
          if ((!tx || /^[-–—]$/.test(tx)) && !c.querySelector("img,svg[role=img],.avatar,.av,[class*=avatar]")) return;
          const dt = document.createElement("dt"); dt.textContent = heads[i] || "";
          const dd = document.createElement("dd"); cloneInto(c, dd, map);
          dl.append(dt, dd);
        });
        if (dl.children.length) card.append(dl);
        const primary = r.querySelector(o.open || "a[href], button[data-testid*=open], button:not([title*=Edit i]):not([aria-label^=Edit]), [role=button]");
        const go = (e) => {
          const hit = e && e.composedPath ? e.composedPath().find((n) => map.has(n)) : null, orig = hit ? map.get(hit) : null;
          if (e) e.preventDefault();
          if (orig && orig.isConnected) orig.click(); else if (primary && primary.isConnected) primary.click(); else r.click();
        };
        card.addEventListener("click", go);
        card.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
        list.append(card);
      }
    }
    function refresh() {
      for (const [t, v] of lists) if (!t.isConnected || !t.matches(sel)) { v.mo.disconnect(); v.list.remove(); t.removeAttribute("data-sns-dhide"); lists.delete(t); }
      for (const t of $$(sel)) {
        if (lists.has(t) || t.tagName !== "TABLE" || !t.tBodies.length) continue;
        const list = decEl("div", { class: "sns-cards", role: "list", "aria-label": (o.label || "Records") + ", card view" });
        t.after(list); t.setAttribute("data-sns-dhide", "");
        const mo = new MutationObserver(() => { clearTimeout(mo.t); mo.t = setTimeout(() => draw(t, list), 50); });
        mo.observe(t, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["class", "aria-selected", "data-state"] });
        lists.set(t, { list, mo }); draw(t, list);
      }
    }
    refresh();
    return { refresh, revert() { for (const [t, v] of lists) { v.mo.disconnect(); v.list.remove(); t.removeAttribute("data-sns-dhide"); } lists.clear(); } };
  }
  // Mark host elements with an attribute so a CSS option can target exactly them (attributes only; React leaves them alone).
  function mark(sel, attr, keep = () => true) {
    const go = () => $$(sel).forEach((el) => { if (!el.hasAttribute(attr) && keep(el)) el.setAttribute(attr, ""); });
    go();
    return { refresh: go, revert: () => document.querySelectorAll(`[${attr}]`).forEach((el) => el.removeAttribute(attr)) };
  }
  function onRoute(fn) {
    const h = () => setTimeout(fn, 70);
    addEventListener("hashchange", h); addEventListener("popstate", h);
    return () => { removeEventListener("hashchange", h); removeEventListener("popstate", h); };
  }
  function staggerIn(els, o = {}) {
    if (RM() || states[active].reduceMotion === "On") return 0;
    const s = states[active], gap = o.gap ?? s.stagger, d = o.duration || s.duration;
    els.forEach((el, i) => el.animate(o.frames || frames(o.style || s.motionStyle), { duration: d, easing: o.easing || EASE[s.easing], delay: i * gap, fill: "backwards" }));
    return d + gap * els.length;
  }
  function listTargets() {
    // host cards and rows, plus our own card view when a decision has swapped a table for cards
    const c = [...visibleIn(`[data-ui-animate], ${SEL.cards}, tbody tr`), ...[...document.querySelectorAll(".sns-card")].filter((el) => vis(el) && inView(el))]
      .filter((el) => el.getBoundingClientRect().height < innerHeight * 0.8);
    return c.filter((el) => !c.some((o) => o !== el && el.contains(o))).slice(0, 40);
  }
  const NUMRE = /^\s*[$€£]?\s?-?\d[\d,]*(\.\d+)?\s?[%KMBkmb]?\s*$/;
  function bigNumbers() {
    const out = [], scope = $$("main, [role=main]")[0] || document.body;
    const w = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (NUMRE.test(n.nodeValue) ? 1 : 3) });
    for (let n = w.nextNode(); n && out.length < 24; n = w.nextNode()) { const el = n.parentElement; if (el && !isOurs(el) && !host.contains(el) && parseFloat(getComputedStyle(el).fontSize) >= 20 && vis(el)) out.push(n); }
    return out;
  }
  function countUp(nodes, d = 900) {
    if (RM() || states[active].reduceMotion === "On") return;
    for (const n of nodes) {
      const orig = n.nodeValue, m = orig.match(/^(\s*[$€£]?\s?-?)(\d[\d,]*(?:\.\d+)?)(.*)$/s); if (!m) continue;
      const target = parseFloat(m[2].replace(/,/g, "")), dec = (m[2].split(".")[1] || "").length, comma = m[2].includes(",");
      if (!(target > 0)) continue;
      const t0 = performance.now(); let last = orig;
      const tick = (now) => {
        if (n.nodeValue !== last) return; // the app changed it: stop and leave the app's value
        const k = Math.min(1, (now - t0) / d), v = target * (1 - Math.pow(1 - k, 3));
        let s = v.toFixed(dec); if (comma) s = Number(s).toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec });
        last = n.nodeValue = k < 1 ? m[1] + s + m[3] : orig;
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }
  function hostToast(msg, d = 300, hold = 1600, from = "up") {
    const pr = panel.hidden ? null : panel.getBoundingClientRect(), s = states[active];
    const t = decEl("div", { class: "sns-demo-toast", role: "status" }, `<span class="sns-tdot"></span>${esc(msg)}`);
    t.style.right = (pr ? innerWidth - pr.left + 24 : 104) + "px";
    document.body.appendChild(t);
    const kin = from === "right" ? [{ opacity: 0, transform: "translateX(48px)" }, { opacity: 1, transform: "none" }] : [{ opacity: 0, transform: "translateY(24px) scale(.96)" }, { opacity: 1, transform: "none" }];
    t.animate(kin, { duration: d, easing: from === "spring" ? SPRING : EASE[s.easing], fill: "both" });
    setTimeout(() => { if (t.isConnected) t.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(12px)" }], { duration: d * 0.7, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" }).onfinish = () => t.remove(); }, d + hold);
    return t;
  }
  function commandPalette() {
    const hint = decEl("button", { class: "sns-cmdk-hint", type: "button", "aria-label": "Open command palette (Ctrl+K)" }, `<span>Search and jump</span><kbd>Ctrl</kbd><kbd>K</kbd>`);
    document.body.appendChild(hint);
    let box = null, sel = 0, items = [];
    const all = () => { const seen = new Set(); return $$(NAVITEMS + ", main button, header button").filter(vis).map((el) => ({ el, t: (el.getAttribute("aria-label") || el.innerText || "").replace(/\s+/g, " ").trim(), nav: el.matches(NAVITEMS) }))
      .filter((x) => x.t && x.t.length < 48 && !seen.has(x.t.toLowerCase()) && seen.add(x.t.toLowerCase())).slice(0, 60); };
    const close = () => { if (box) { box.remove(); box = null; } };
    const draw = (qv) => {
      items = all().filter((x) => !qv || x.t.toLowerCase().includes(qv.toLowerCase())); sel = Math.min(sel, Math.max(0, items.length - 1));
      box.querySelector("ul").innerHTML = items.map((x, i) => `<li role="option" data-i="${i}" aria-selected="${i === sel}"><span>${esc(x.t)}</span><small>${x.nav ? "Go to" : "Run"}</small></li>`).join("") || `<li aria-disabled="true"><small>No matches</small></li>`;
    };
    const run = (i) => { const x = items[i]; close(); if (x && x.el.isConnected) x.el.click(); };
    const openP = () => {
      if (box) return;
      box = decEl("div", { class: "sns-cmdk", role: "dialog", "aria-label": "Command palette" }, `<div class="sns-cmdk-card"><input placeholder="Jump to a screen or run an action" aria-label="Search commands" role="combobox" aria-expanded="true"><ul role="listbox"></ul><small>Arrows to move · Enter to run · Esc to close</small></div>`);
      document.body.appendChild(box); sel = 0; draw("");
      const inp = box.querySelector("input"); inp.focus();
      if (!RM()) box.firstChild.animate([{ opacity: 0, transform: "translateY(-8px) scale(.97)" }, { opacity: 1, transform: "none" }], { duration: 320, easing: SPRING });
      inp.addEventListener("input", () => { sel = 0; draw(inp.value); });
      inp.addEventListener("keydown", (e) => {
        if (e.key === "Escape") { e.stopPropagation(); close(); }
        else if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + items.length) % Math.max(1, items.length); draw(inp.value); }
        else if (e.key === "Enter") { e.preventDefault(); run(sel); }
      });
      box.addEventListener("click", (e) => { const li = e.target.closest("li[data-i]"); if (li) run(+li.dataset.i); else if (e.target === box) close(); });
    };
    const key = (e) => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "k") { e.preventDefault(); e.stopPropagation(); box ? close() : openP(); } };
    addEventListener("keydown", key, true); hint.addEventListener("click", openP);
    return { revert() { removeEventListener("keydown", key, true); close(); hint.remove(); }, replay: openP };
  }
  const H = { el: decEl, $: (s) => $$(s)[0] || null, $$, visible: visibleIn, tableCards, mark, onRoute, staggerIn, countUp, bigNumbers, toast: hostToast, frames,
    get state() { return states[active]; }, get duration() { return states[active].duration; }, get easing() { return EASE[states[active].easing]; }, spring: SPRING,
    get reduced() { return RM() || states[active].reduceMotion === "On"; } };
  // An animation option: replays now while previewing, and again on every screen change once chosen.
  const animOpt = (play, extra = {}) => ({ ...extra, apply: (h) => { const off = onRoute(play); if (h.preview) setTimeout(play, 30); return { revert: off, replay: play }; } });

  // ----- built-in proposals, offered only when the scan finds the parts they act on -----
  const CARDS = `:is(${SEL.cards})`, BTNS = `:is(${SEL.buttons})`, BADGES = `:is(${SEL.badges})`;
  const AUTO = [
    { id: "auto-table", kind: "component", title: "Dense table → card list", target: "table",
      why: "Cards put each record's key facts in one glance, so people stop scanning sideways across a wide row.",
      when: () => $$("table").some((t) => vis(t) && t.tBodies[0] && t.tBodies[0].rows.length >= 2),
      options: [
        { id: "cards", label: "Card list", desc: "First column as title, the rest as label/value rows; the whole card opens the record",
          how: "Render the records as a responsive grid of cards (min 270px wide). First column is the card title; every other non-empty column becomes a label/value row; keep status chips and links; clicking the card opens the record like the row did. Keep the table as an optional view.",
          apply: (h) => h.tableCards("table") },
        { id: "roomy", label: "Roomy rows, sticky header", desc: "Taller rows, header stays visible, row hover highlight",
          how: "Keep the table but give rows 14px vertical padding, make the header row sticky (top:0, surface background), and tint the hovered row with 7% accent.",
          css: `table thead th{position:sticky;top:0;z-index:2;background:var(--ui-surface,#fff)!important}table tbody tr:hover > td{background:color-mix(in srgb,var(--ui-accent,#2f6fed) 7%,transparent)!important}table tbody td{padding-top:14px!important;padding-bottom:14px!important}` }] },
    { id: "auto-status", kind: "component", title: "Status text → clearer chips", target: SEL.badges,
      why: "Status is the first thing people look for; a stronger, consistent chip makes it readable at a glance.",
      when: () => SC.found.badges > 0,
      options: [
        { id: "dot", label: "Dot chips", desc: "Pill with a colored dot", how: "Render statuses as pills (999px radius) with a 0.5em dot in the status color before the label.",
          css: `${BADGES}{display:inline-flex!important;align-items:center;gap:.45em;border-radius:999px!important;padding:.2em .7em .2em .55em!important}${BADGES}::before{content:"";display:block;width:.5em;height:.5em;border-radius:50%;background:currentColor;flex:none}` },
        { id: "outline", label: "Outline chips", desc: "Transparent fill, 1.5px status-colored ring", how: "Render statuses as outline pills: transparent background, 1.5px ring in the status color.",
          css: `${BADGES}{background:transparent!important;box-shadow:inset 0 0 0 1.5px currentColor!important;border-color:transparent!important;border-radius:999px!important}` },
        { id: "strong", label: "Strong tint", desc: "Bolder fill, heavier label", how: "Render statuses with a 20% status-color fill and a 700-weight label.",
          css: `${BADGES}{background:color-mix(in srgb,currentColor 20%,transparent)!important;font-weight:700!important;border-color:transparent!important}` }] },
    { id: "auto-tabs", kind: "component", title: "Tabs → segmented control", target: '[role="tablist"]',
      why: "A segmented control shows every section as one object with an obvious selected state, which reads faster than thin underlines.",
      when: () => $$('[role="tablist"]').some((t) => vis(t) && t.querySelectorAll('[role="tab"]').length >= 2),
      options: [
        { id: "segmented", label: "Segmented control", desc: "Tinted track, raised selected segment", how: "Render tab lists as a segmented control: a 7% tinted track with 3px padding, tabs as rounded segments, the selected one raised on the surface color with a soft shadow; no underline.",
          css: `[role="tablist"]{display:inline-flex!important;width:auto!important;gap:2px!important;padding:3px!important;border:0!important;border-radius:calc(var(--ui-radius,8px) + 4px)!important;background:color-mix(in srgb,currentColor 7%,transparent)!important;box-shadow:none!important}[role="tablist"] [role="tab"]{height:auto!important;padding:6px 14px!important;border:0!important;border-radius:var(--ui-radius,8px)!important;background:transparent!important;box-shadow:none!important;transition:background-color .2s,box-shadow .2s,color .2s}[role="tablist"] [role="tab"][aria-selected="true"]{background:var(--ui-surface,#fff)!important;color:var(--ui-text,inherit)!important;box-shadow:0 1px 3px rgba(15,20,30,.16),0 0 0 1px rgba(15,20,30,.05)!important}[role="tablist"] [role="tab"]::after{display:none!important}` },
        { id: "pills", label: "Pill tabs", desc: "Separate pills, selected one filled with the accent", how: "Render tabs as separate pills with a hairline border; the selected tab is filled with the accent color and white text.",
          css: `[role="tablist"]{gap:6px!important;border:0!important;background:transparent!important;box-shadow:none!important;padding:0!important}[role="tablist"] [role="tab"]{border-radius:999px!important;padding:6px 14px!important;height:auto!important;border:1px solid color-mix(in srgb,currentColor 16%,transparent)!important;background:transparent!important;box-shadow:none!important}[role="tablist"] [role="tab"][aria-selected="true"]{background:var(--ui-accent,#2f6fed)!important;color:#fff!important;border-color:transparent!important}[role="tablist"] [role="tab"]::after{display:none!important}` }] },
    { id: "auto-dialog", kind: "component", title: "Centered modal → side sheet", target: DLG,
      why: "A side sheet keeps the list visible behind it, so people keep their place and can compare while they edit.",
      when: () => $$(DLG).length > 0 || $$('[aria-haspopup="dialog"]').length > 0,
      options: [
        { id: "sheet", label: "Side sheet", desc: "Full-height panel sliding in from the right", how: "Open dialogs as a right-hand side sheet: full viewport height, min(560px, 100vw) wide, rounded only on the left, sliding in from the right in about 400ms with an ease-out curve. Keep the backdrop, focus trap and Esc to close.",
          css: `${DLG}{position:fixed!important;top:0!important;right:0!important;bottom:0!important;left:auto!important;margin:0!important;transform:none!important;width:min(560px,100vw)!important;max-width:none!important;height:100vh!important;max-height:none!important;border-radius:calc(var(--ui-radius,8px)*2) 0 0 calc(var(--ui-radius,8px)*2)!important;overflow:auto!important;animation:sns-sheet-in .42s cubic-bezier(.16,1,.3,1) both!important;box-shadow:-24px 0 60px -20px rgba(10,15,25,.45)!important}` }] },
    { id: "auto-skeleton", kind: "component", title: "Spinners → skeleton loaders", target: SPIN,
      why: "A skeleton shows the shape of what is coming, so waiting feels shorter and the layout does not jump.",
      when: () => $$(SPIN).length > 0,
      options: [{ id: "skeleton", label: "Skeleton bar", desc: "Shimmering placeholder instead of a spinning icon", how: "Replace loading spinners with skeleton placeholders shaped like the content (shimmering 12px bars, 6px radius).",
        css: `:is(${SPIN}){width:100%!important;max-width:280px;height:12px!important;border:0!important;border-radius:6px!important;background:linear-gradient(90deg,color-mix(in srgb,currentColor 10%,transparent) 25%,color-mix(in srgb,currentColor 22%,transparent) 37%,color-mix(in srgb,currentColor 10%,transparent) 63%) 0 0/400% 100%!important;animation:sns-sh 1.4s linear infinite!important}:is(${SPIN}) *{display:none!important}` }] },
    { id: "auto-toast", kind: "component", title: "Inline banners → toasts", target: BANNERS,
      why: "Short confirmations shouldn't push the page down; a toast reports them and gets out of the way.",
      when: () => $$(BANNERS).some((el) => vis(el) && getComputedStyle(el).position !== "fixed"),
      options: [{ id: "toast", label: "Floating toast", desc: "Bottom-right card that springs in", how: "Show these messages as toasts in the bottom-right corner (max 420px wide, elevated, rounded) that spring in and auto-dismiss after about 5s; keep errors that need action inline.",
        css: `:is(${BANNERS}){position:fixed!important;right:24px!important;bottom:104px!important;left:auto!important;top:auto!important;z-index:2147483000!important;max-width:min(420px,calc(100vw - 48px))!important;margin:0!important;box-shadow:0 18px 40px -16px rgba(10,15,25,.45)!important;border-radius:calc(var(--ui-radius,8px) + 4px)!important;animation:sns-toast-in .5s ${SPRING} both!important}` }] },
    { id: "auto-sticky", kind: "component", title: "Sticky action bar", target: STICKY,
      why: "Save and Cancel stay in reach on long forms, so nobody scrolls hunting for them.",
      when: () => $$(STICKY).length > 0,
      options: [{ id: "sticky", label: "Sticky footer", desc: "Actions pinned to the bottom with a soft divider", how: "Make the form's action row sticky at the bottom of its scroll area with a translucent surface background and a soft top shadow.",
        css: `:is(${STICKY}){position:sticky!important;bottom:0!important;z-index:5!important;background:color-mix(in srgb,var(--ui-surface,#fff) 92%,transparent)!important;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);box-shadow:0 -10px 24px -18px rgba(10,15,25,.5)!important}` }] },
    { id: "auto-cmdk", kind: "component", title: "Add a command palette", target: "nav",
      why: "Power users jump to any screen or action by typing, instead of hunting through menus.",
      when: () => $$(NAVITEMS).filter(vis).length >= 4 && !$$('[cmdk-root], .palette, [aria-label*="command" i]').length,
      options: [{ id: "cmdk", label: "Ctrl+K palette", desc: "Search every menu item and button, Enter runs it", how: "Add a command palette on Ctrl+K / Cmd+K: a centered search box listing every navigation destination and primary action, filtered as you type, arrows + Enter to run, Esc to close. Add a small 'Search and jump Ctrl K' hint button.",
        apply: () => commandPalette() }] },
    { id: "anim-view", kind: "animation", title: "Screen change transition", target: "main",
      why: "A short fade-and-rise between screens shows that the view changed instead of a hard cut.",
      when: () => !!($$("main, [role=main]")[0] || S.main),
      options: [
        { id: "rise", label: "Fade and rise", desc: "Content fades in from 10px below", how: "On every route change, animate the main content from opacity 0 / translateY(10px) to rest over about 1.4x the base duration with the ease-out curve.",
          ...animOpt(() => { const m = $$("main, [role=main]")[0]; if (m && !H.reduced) m.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: H.duration * 1.4 + 60, easing: H.easing }); }) },
        { id: "slide", label: "Slide across", desc: "Content slides in from the right", how: "On every route change, slide the main content in from translateX(28px) with a fade, about 1.4x the base duration.",
          ...animOpt(() => { const m = $$("main, [role=main]")[0]; if (m && !H.reduced) m.animate([{ opacity: 0, transform: "translateX(28px)" }, { opacity: 1, transform: "none" }], { duration: H.duration * 1.4 + 60, easing: H.easing }); }) }] },
    { id: "anim-stagger", kind: "animation", title: "List stagger", target: `${SEL.cards}, tbody tr`,
      why: "Cards and rows arriving one after another guide the eye down the list instead of everything popping at once.",
      when: () => $$(`${SEL.cards}, tbody tr`).filter(vis).length >= 3,
      options: [
        { id: "rise", label: "Rise in, 35ms apart", desc: "Each item rises 14px and fades in", how: "When a list or grid renders, animate items in with opacity 0 -> 1 and translateY(14px) -> 0, 35ms apart (cap the total at about 600ms).",
          ...animOpt(() => staggerIn(listTargets(), { style: "Slide", gap: 35 })) },
        { id: "fade", label: "Quick fade cascade", desc: "Fade only, 20ms apart", how: "When a list or grid renders, fade items in 20ms apart.",
          ...animOpt(() => staggerIn(listTargets(), { style: "Fade", gap: 20 })) }] },
    { id: "anim-dialog", kind: "animation", title: "Dialog spring", target: DLG,
      why: "A small spring on open makes dialogs feel attached to the action that opened them.",
      when: () => $$(DLG).length > 0 || $$('[aria-haspopup="dialog"]').length > 0,
      options: [
        { id: "spring", label: "Spring open", desc: "Scales up from 90% with a slight overshoot", how: "Open dialogs with opacity 0 -> 1 and scale .9 -> 1 using a spring curve (about 550ms).",
          css: `${DLG}{animation:sns-dlg-spring .55s ${SPRING} both!important}`, apply: (h) => { if (h.preview) $$(DLG).filter(vis).forEach((d) => d.animate([{ opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1 }], { duration: 550, easing: SPRING })); } },
        { id: "drop", label: "Soft drop", desc: "Fades in while settling 14px down", how: "Open dialogs with a fade and a 14px downward settle over about 260ms, ease-out.",
          css: `${DLG}{animation:sns-dlg-drop .26s cubic-bezier(.16,1,.3,1) both!important}`, apply: (h) => { if (h.preview) $$(DLG).filter(vis).forEach((d) => d.animate([{ opacity: 0, translate: "0 -14px" }, { opacity: 1, translate: "0 0" }], { duration: 260, easing: "cubic-bezier(.16,1,.3,1)" })); } }] },
    { id: "anim-hover", kind: "animation", title: "Card hover lift", target: SEL.cards,
      why: "Cards that respond under the pointer tell people they are clickable before they click.",
      when: () => SC.found.cards > 0,
      options: [
        { id: "lift", label: "Lift and shadow", desc: "Rises 3px with a deeper shadow", how: "On hover, lift clickable cards by 3px and deepen their shadow over 220ms.",
          css: `[data-sns-lift]{transition:transform .22s var(--ui-ease,ease),box-shadow .22s!important}[data-sns-lift]:hover{transform:translateY(-3px)!important;box-shadow:0 14px 30px -14px rgba(15,20,30,.4)!important}`,
          apply: (h) => { const m = mark(SEL.cards, "data-sns-lift", (el) => el.getBoundingClientRect().height < 260 && !el.querySelector("table")); if (h.preview) $$("[data-sns-lift]").filter(inView).slice(0, 4).forEach((c, i) => c.animate([{ transform: "none" }, { transform: "translateY(-3px)", offset: 0.4 }, { transform: "translateY(-3px)", offset: 0.7 }, { transform: "none" }], { duration: 1100, delay: i * 90, easing: "ease-in-out" })); return m; } },
        { id: "ring", label: "Accent ring", desc: "Accent outline appears on hover", how: "On hover, show a 2px accent-colored ring (50% opacity) around clickable cards.",
          css: `[data-sns-lift]{transition:box-shadow .2s!important}[data-sns-lift]:hover{box-shadow:0 0 0 2px color-mix(in srgb,var(--ui-accent,#2f6fed) 55%,transparent)!important}`,
          apply: () => mark(SEL.cards, "data-sns-lift", (el) => el.getBoundingClientRect().height < 260 && !el.querySelector("table")) }] },
    { id: "anim-press", kind: "animation", title: "Button press feedback", target: SEL.buttons,
      why: "A tiny squish on press confirms the click landed, especially on touch screens.",
      when: () => SC.found.buttons > 0,
      options: [
        { id: "squish", label: "Press squish", desc: "Buttons shrink to 95% while held", how: "While a button is pressed, scale it to 0.95 over 70ms and spring back on release.",
          css: `${BTNS}{transition:transform .18s ${SPRING},background-color .15s,color .15s,box-shadow .15s,border-color .15s!important}${BTNS}:active{transform:scale(.95)!important;transition-duration:70ms!important}`,
          apply: (h) => { if (h.preview) visibleIn(".btn-primary, [data-variant=primary], button[type=submit], " + SEL.buttons).slice(0, 2).forEach((b) => b.animate([{ transform: "none" }, { transform: "scale(.95)", offset: 0.3 }, { transform: "none" }], { duration: 520, easing: "ease-out" })); } },
        { id: "dip", label: "Press dip", desc: "Buttons dip 1px and darken while held", how: "While a button is pressed, move it down 1px and darken it slightly (brightness .92).",
          css: `${BTNS}:active{transform:translateY(1px)!important;filter:brightness(.92)!important}` }] },
    { id: "anim-toast", kind: "animation", title: "Toast slide", target: TOASTS,
      why: "Toasts that slide in from their edge are noticed without startling anyone.",
      when: () => $$(TOASTS).length > 0,
      options: [
        { id: "up", label: "Spring up", desc: "Rises from below with a soft spring", how: "Animate new toasts in from 18px below with a spring curve, about 500ms.",
          css: `:is(${TOASTS}) > *{animation:sns-toast-in .5s ${SPRING} both!important}`, apply: (h) => { if (h.preview) hostToast("Saved. Toasts spring up like this.", 500, 1400, "spring"); } },
        { id: "right", label: "Slide from the right", desc: "Slides in from the screen edge", how: "Animate new toasts in from 48px to the right with an ease-out curve, about 350ms.",
          css: `:is(${TOASTS}) > *{animation:sns-toast-in-r .35s cubic-bezier(.16,1,.3,1) both!important}`, apply: (h) => { if (h.preview) hostToast("Saved. Toasts slide in like this.", 350, 1400, "right"); } }] },
    { id: "anim-count", kind: "animation", title: "Number count-up", target: "big numbers",
      why: "Key numbers counting up draw the eye to what changed and make the summary feel live.",
      when: () => bigNumbers().length > 0,
      options: [{ id: "count", label: "Count up on arrival", desc: "Large numbers tick up from zero in 0.9s", how: "When a screen with summary numbers appears, count each large number up from 0 to its value over about 900ms (ease-out), keeping its prefix, suffix and decimals; skip it under reduced motion.",
        ...animOpt(() => countUp(bigNumbers())) }] },
    { id: "anim-shimmer", kind: "animation", title: "Skeleton shimmer", target: SKEL,
      why: "A moving shimmer says 'still loading' more clearly than a static gray block.",
      when: () => $$(SKEL).length > 0,
      options: [
        { id: "shimmer", label: "Shimmer sweep", desc: "Light band sweeps across", how: "Animate skeleton placeholders with a left-to-right shimmer gradient, 1.4s loop.",
          css: `:is(${SKEL}){background:linear-gradient(90deg,color-mix(in srgb,currentColor 8%,transparent) 25%,color-mix(in srgb,currentColor 18%,transparent) 37%,color-mix(in srgb,currentColor 8%,transparent) 63%) 0 0/400% 100%!important;animation:sns-sh 1.4s linear infinite!important}` },
        { id: "pulse", label: "Soft pulse", desc: "Gently fades in and out", how: "Animate skeleton placeholders with a soft opacity pulse (1 -> .45 -> 1, 1.6s loop).",
          css: `:is(${SKEL}){animation:sns-pu 1.6s ease-in-out infinite!important}` }] },
  ];

  // ----- proposal list (host proposals first; grows as the app shows more screens) -----
  let PROPS = [], decCSSText = "", decStyle = null, decPrev = "", prevKey = "", prevT = 0;
  const seenAuto = new Set(), live = {};
  function hostProps() {
    const raw = Array.isArray(window.SCRATCH_DECISIONS) ? window.SCRATCH_DECISIONS : [];
    return raw.filter((p) => p && p.id && Array.isArray(p.options)).map((p) => ({ ...p, kind: p.kind === "animation" ? "animation" : "component",
      options: p.options.filter((o) => o && o.id && o.id !== "original").slice(0, 3) }));
  }
  function refreshProposals() {
    const hp = hostProps(), skip = new Set([...(window.SCRATCH_DECISIONS_SKIP || []), ...hp.flatMap((p) => p.replaces || [])]);
    for (const a of AUTO) if (!skip.has(a.id) && !seenAuto.has(a.id)) { let ok = a.id in decisions; if (!ok) try { ok = !!a.when(); } catch { ok = false; } if (ok) seenAuto.add(a.id); }
    const next = [...hp, ...AUTO.filter((a) => seenAuto.has(a.id) && !skip.has(a.id)).map((a) => ({ ...a, auto: true }))];
    const grew = next.length !== PROPS.length;
    PROPS = next;
    return grew;
  }
  const optOf = (p, oid) => (p && oid && oid !== "original" ? p.options.find((o) => o.id === oid) || null : null);
  const decChangedCount = () => PROPS.filter((p) => optOf(p, decisions[p.id])).length;
  const decisionOn = (id) => !!(decisions[id] && decisions[id] !== "original");
  function runOpt(p, o, preview) {
    if (!o.apply) return {};
    const h = Object.assign(Object.create(H), { preview: !!preview, proposal: p });
    try { const r = o.apply(h); return typeof r === "function" ? { revert: r } : r || {}; }
    catch (e) { console.warn("[scratchcoat] decision", p.id, o.id, "apply failed:", e); return {}; }
  }
  function stopOpt(p, cur) {
    try { if (cur.ctl && cur.ctl.revert) cur.ctl.revert(); } catch (e) { console.warn("[scratchcoat] decision", p.id, "revert failed:", e); }
    try { if (cur.opt.revert) cur.opt.revert(Object.create(H)); } catch (e) { console.warn("[scratchcoat] decision", p.id, "revert failed:", e); }
  }
  // Bring the page to exactly `map` (proposal id -> option id). Options already running are left alone.
  function applyDecisions(map, previewPid) {
    const css = [];
    for (const p of PROPS) {
      const want = optOf(p, map[p.id]), cur = live[p.id];
      if (want && want.css) css.push(`/* ${p.id} · ${want.id} */\n${want.css}`);
      if ((cur ? cur.opt : null) === want) { if (want && previewPid === p.id && cur.ctl && cur.ctl.replay) setTimeout(cur.ctl.replay, 30); continue; }
      if (cur) { stopOpt(p, cur); delete live[p.id]; }
      if (want) live[p.id] = { opt: want, ctl: runOpt(p, want, previewPid === p.id) };
    }
    decCSSText = css.join("\n");
    if (!decStyle) { decStyle = document.createElement("style"); decStyle.id = "sns-decisions"; }
    if (!decStyle.isConnected || decStyle.nextElementSibling) (document.head || document.documentElement).appendChild(decStyle);
    if (decStyle.textContent !== decCSSText) decStyle.textContent = decCSSText;
    postFrame();
  }
  function decRefresh() { for (const l of Object.values(live)) if (l.ctl && l.ctl.refresh) try { l.ctl.refresh(); } catch (e) { console.warn("[scratchcoat] refresh failed:", e); } }
  let drT;
  const decRefreshSoon = () => { clearTimeout(drT); drT = setTimeout(decRefresh, 120); };
  function decide(pid, oid) {
    const p = PROPS.find((x) => x.id === pid); if (!p) return false;
    if (oid !== "original" && !optOf(p, oid)) return false;
    if (peeking) setPeek(false);
    commit(); decisions[pid] = oid;
    clearTimeout(prevT); prevKey = ""; decPrev = ""; quietAt = lastPt; // the re-render puts new rows under a still pointer: don't preview them
    applyDecisions(decisions); save(); render(); syncBanner();
    const o = optOf(p, oid);
    say(o ? `Using “${o.label}”. It stays when you close the studio.` : `Keeping the original for “${p.title.split("→")[0].trim()}”`);
    return true;
  }
  function previewOpt(pid, oid) {
    clearTimeout(prevT);
    const key = pid + ":" + oid; if (key === prevKey) return;
    const p = PROPS.find((x) => x.id === pid); if (!p || playing) return;
    if (peeking) setPeek(false);
    prevKey = key;
    const o = optOf(p, oid);
    decPrev = `${p.title}: ${o ? o.label : "original"}`;
    applyDecisions({ ...decisions, [pid]: oid }, pid);
    panel.querySelectorAll(".dopt").forEach((r) => r.classList.toggle("pvw", r.dataset.pid === pid && r.dataset.decOpt === oid));
    syncBanner();
  }
  function endPreview(now) {
    clearTimeout(prevT);
    const done = () => { if (!prevKey) return; prevKey = ""; decPrev = ""; applyDecisions(decisions); panel.querySelectorAll(".dopt.pvw").forEach((r) => r.classList.remove("pvw")); syncBanner(); };
    if (now) done(); else prevT = setTimeout(done, 140);
  }
  let lastPt = null, quietAt = null;
  panel.addEventListener("pointermove", (e) => { lastPt = { x: e.clientX, y: e.clientY }; if (quietAt && Math.hypot(e.clientX - quietAt.x, e.clientY - quietAt.y) > 3) quietAt = null; });
  panel.addEventListener("pointerover", (e) => {
    if (quietAt && Math.hypot(e.clientX - quietAt.x, e.clientY - quietAt.y) <= 3) return;
    const r = e.target.closest && e.target.closest("[data-dec-opt]"); if (r) previewOpt(r.dataset.pid, r.dataset.decOpt); else if (prevKey) endPreview(); });
  panel.addEventListener("pointerleave", () => endPreview());
  panel.addEventListener("focusin", (e) => { const r = e.target.closest && e.target.closest("[data-dec-opt]"); if (r && r.matches(":focus-visible")) previewOpt(r.dataset.pid, r.dataset.decOpt); else if (prevKey) endPreview(); });
  function locate(pid) {
    const p = PROPS.find((x) => x.id === pid); if (!p) return;
    let el = null; try { el = $$(p.target || "x").filter(vis)[0]; } catch {}
    if (!el) el = [...document.querySelectorAll(".sns-cards")].filter(vis)[0];
    if (!el) return say("Not on this screen right now. Open a screen that has it, then preview again.");
    el.scrollIntoView({ block: "center", behavior: RM() ? "auto" : "smooth" });
    setTimeout(() => { highlight(el); hl.querySelector("b").textContent = p.title; setTimeout(() => { if (!picking) hl.hidden = true; }, 1400); }, RM() ? 0 : 420);
  }
  function decisionsHTML() {
    const list = PROPS;
    if (!list.length) return `<p class="empty">Nothing to propose on this screen yet. Open other screens of the app and come back; proposals appear for parts the studio has seen.</p>`;
    const st = (p) => (!decisions[p.id] ? "undecided" : decisions[p.id] === "original" ? "kept" : "changed");
    const n = { all: list.length, undecided: list.filter((p) => st(p) === "undecided").length, changed: list.filter((p) => st(p) === "changed").length };
    const head = `<div class="dsum"><div class="dcount"><b>${n.all - n.undecided}</b><span>of ${n.all} decided</span><small>${n.changed} changed · ${n.undecided} undecided</small></div>
      <div class="seg full dfilter" role="group" aria-label="Filter proposals">${[["all", "All", n.all], ["undecided", "Undecided", n.undecided], ["changed", "Changed", n.changed]]
        .map(([k, l, c]) => `<button data-dec-filter="${k}" class="${decFilter === k ? "on" : ""}" aria-pressed="${decFilter === k}">${l}<code>${c}</code></button>`).join("")}</div>
      <p class="dhint">${svg(I.eye)}<span>Hover or focus an option to try it on the page. <b>Use this</b> makes it the default.</span></p></div>`;
    const shown = list.filter((p) => decFilter === "all" || st(p) === decFilter);
    const group = (kind, title, icon) => { const g = shown.filter((p) => p.kind === kind); return g.length ? sec(icon, `${title} <code class="n">${g.length}</code>`, g.map(decCard).join("")) : ""; };
    return head + (group("component", "Components", I.parts) + group("animation", "Animations", I.motion) || `<p class="empty">No ${decFilter} proposals.</p>`);
  }
  function decCard(p) {
    const cur = decisions[p.id], o = optOf(p, cur);
    const status = !cur ? "Undecided" : cur === "original" ? "Kept original" : "Changed";
    const opts = [{ id: "original" }, ...p.options];
    return `<article class="dcard ${o ? "chg" : cur ? "kept" : ""}" data-card="${esc(p.id)}">
      <div class="dch"><b>${esc(p.title)}</b><span class="dst">${status}</span>
        <button class="rv show" data-dec-locate="${esc(p.id)}" aria-label="Show ${esc(p.title)} on the page" ${tipA("Scroll to it on the page")}>${svg(I.target)}</button></div>
      <p class="why">${esc(p.why || "")}</p>
      <div class="dopts">${opts.map((x, i) => { const orig = x.id === "original", on = (cur || "") === x.id;
        return `<div class="dopt${on ? " on" : ""}" data-dec-opt="${esc(x.id)}" data-pid="${esc(p.id)}">
          <span class="dl"><em>${orig ? "Original" : "Alt " + i}</em><b>${esc(orig ? "As built" : x.label)}</b>${!orig && x.desc ? `<small>${esc(x.desc)}</small>` : ""}</span>
          <button class="duse${on ? " on" : ""}" data-dec-use="${esc(p.id)}" data-opt="${esc(x.id)}" data-dec-opt="${esc(x.id)}" data-pid="${esc(p.id)}" aria-pressed="${on}"
            aria-label="${esc(orig ? `Keep the original for ${p.title}` : `Use ${x.label} for ${p.title}`)}">${on ? svg(I.check) + (orig ? "Kept" : "In use") : orig ? "Keep original" : "Use this"}</button></div>`; }).join("")}</div></article>`;
  }
  const howOf = (p, o) => o.how || `${p.title}: switch to "${o.label}"${o.desc ? ` (${o.desc})` : ""}.`;
  function decisionsJson() {
    return PROPS.map((p) => { const v = decisions[p.id] || null, o = optOf(p, v);
      return { id: p.id, kind: p.kind, title: p.title, why: p.why || "", target: p.target || null, source: p.auto ? "scan" : "app",
        status: !v ? "undecided" : v === "original" ? "kept-original" : "changed", chosen: v, chosenLabel: o ? o.label : v === "original" ? "Original" : null,
        options: [{ id: "original", label: "Original" }, ...p.options.map((x) => ({ id: x.id, label: x.label }))],
        ...(o ? { instructions: howOf(p, o), css: o.css ? o.css.trim() : null, needsCode: !!o.apply } : {}) }; });
  }
  function decisionsCSSExport() {
    const ch = PROPS.map((p) => [p, optOf(p, decisions[p.id])]).filter(([, o]) => o);
    if (!ch.length) return "";
    return "\n/* Decisions (from the Decisions tab) */\n" + ch.map(([p, o]) => (o.css
      ? `/* ${p.title}: ${o.label} */\n${o.css.trim().replace(/\}(?!\s*$)/g, "}\n")}\n`
      : `/* ${p.title}: ${o.label} needs a component or script change, not just CSS. See the coding-agent prompt. */\n`) + (o.apply && o.css ? `/* Also requires component/script changes. CSS alone is not the complete alternative; see the coding-agent prompt. */\n` : "")).join("");
  }
  function decisionsPrompt() {
    const ch = PROPS.filter((p) => decisions[p.id]);
    if (!ch.length) return [];
    const L = ["Decisions (each was previewed live on the page and chosen in the Decisions tab):"];
    ch.forEach((p, i) => { const o = optOf(p, decisions[p.id]);
      if (!o) { L.push(`${i + 1}. ${p.title}: keep the original. It was reviewed; do not change it.`); return; }
      L.push(`${i + 1}. ${p.title} -> ${o.label}${p.target ? ` (applies to: ${p.target})` : ""}.`, `   Why: ${p.why || ""}`, `   Do this: ${howOf(p, o)}`);
      if (o.css) L.push(`   Reference CSS from the prototype (adapt to the codebase's own components and tokens): ${o.css.replace(/\s+/g, " ").trim().slice(0, 700)}`);
    });
    L.push("   For every animation, respect prefers-reduced-motion (no movement when it is set).");
    return L;
  }

  // ---------- motion: play on the real page behind the panel ----------
  let playing = null;
  const DEMO = { entrance: "Entrance", view: "View change", hover: "Hover & press", dialog: "Dialog open", toast: "Toast", skeleton: "Placeholders" };
  const DEMOS = {
    entrance: (s) => { const els = listTargets(); if (!els.length) { say("No cards or rows in view to animate"); return 0; }
      els.forEach((el, i) => el.animate(frames(s.motionStyle), { duration: s.duration, easing: EASE[s.easing], delay: i * s.stagger, fill: "backwards" }));
      return s.duration + s.stagger * els.length; },
    view: (s) => { const m = visibleIn("main, [role=main]")[0] || (S.main && $$(S.main)[0]) || document.body, d = Math.max(140, s.duration), T = d * 2.4 + 120;
      m.animate([{ opacity: 1, transform: "none", offset: 0, easing: "cubic-bezier(.4,0,1,1)" }, { opacity: 0, transform: "translateY(-8px)", offset: 0.3 },
        { opacity: 0, transform: ({ Slide: "translateY(16px)", Spring: "scale(.96)", Scale: "scale(.97)" })[s.motionStyle] || "translateY(10px)", offset: 0.42, easing: EASE[s.easing] },
        { opacity: 1, transform: "none", offset: 1 }], { duration: T });
      return T; },
    hover: (s, pl) => {
      const btn = visibleIn(`.btn-primary, [data-variant="primary"], button[type="submit"], ${SEL.buttons}`).find((b) => { const r = b.getBoundingClientRect(); return r.width < 360 && r.height < 80 && r.right < (panel.hidden ? innerWidth : panel.getBoundingClientRect().left); });
      const card = visibleIn(SEL.cards).find((c) => { const r = c.getBoundingClientRect(); return r.height < 240 && r.width < 640 && r.right < (panel.hidden ? innerWidth : panel.getBoundingClientRect().left); });
      const lift = s.hoverLift, k = 1 - s.pressShrink / 100, T = 2000, E = EASE[s.easing];
      if (!lift && !s.pressShrink) say("Hover lift and press shrink are both 0, so the page won't move. Raise one to see it.");
      const up = `0 ${-lift}px`, kf = (press) => [{ translate: "0 0", scale: 1, offset: 0, easing: E }, { translate: up, scale: 1, offset: 0.22 }, { translate: up, scale: 1, offset: 0.44, easing: "ease-out" },
        { translate: up, scale: press ? k : 1, offset: 0.5, easing: E }, { translate: up, scale: 1, offset: 0.66 }, { translate: up, scale: 1, offset: 0.84, easing: E }, { translate: "0 0", scale: 1, offset: 1 }];
      if (btn) btn.animate(kf(true), { duration: T });
      if (card) card.animate(kf(false), { duration: T, delay: 200 });
      if (btn) { const r = btn.getBoundingClientRect(), c = decEl("div", { class: "sns-cursor" }, `<svg viewBox="0 0 24 24" width="24" height="24"><path d="M3 2l7 19 2.6-7.6L20 11z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>`);
        document.body.appendChild(c); pl.cleanup.push(() => c.remove());
        const x = r.left + r.width * 0.6, y = r.top + r.height * 0.6;
        c.animate([{ left: x + 90 + "px", top: y + 70 + "px", opacity: 0 }, { left: x + "px", top: y + "px", opacity: 1, offset: 0.2 }, { left: x + "px", top: y + "px", opacity: 1, offset: 0.86 }, { left: x + 60 + "px", top: y + 50 + "px", opacity: 0 }], { duration: T, fill: "both" });
        setTimeout(() => c.classList.add("press"), T * 0.47); }
      return T; },
    dialog: (s, pl) => {
      const d = Math.max(140, s.duration) * 1.6, E = EASE[s.easing], real = visibleIn(DLG)[0];
      if (real) { real.animate([{ opacity: 0, translate: "0 16px", scale: 0.92 }, { opacity: 1, translate: "0 0", scale: 1 }], { duration: d, easing: E }); return d; }
      const src = visibleIn(SEL.cards).find((c) => { const r = c.getBoundingClientRect(); return r.height > 60 && r.height < 420 && r.width < 900; });
      const wrap = decEl("div", { class: "sns-demo-dlg", "aria-hidden": "true" }, `<div class="sns-demo-bd"></div>`), bd = wrap.firstChild;
      const box = src ? src.cloneNode(true) : decEl("div", {}, "<b>Dialog</b>");
      box.querySelectorAll("[id]").forEach((e) => e.removeAttribute("id")); box.removeAttribute("id"); box.removeAttribute("data-ui-animate");
      box.setAttribute("data-sns-dec", ""); box.classList.add("sns-demo-box"); box.style.width = src ? Math.max(360, Math.min(560, src.getBoundingClientRect().width)) + "px" : "";
      wrap.append(box); document.body.appendChild(wrap); pl.cleanup.push(() => wrap.remove());
      bd.animate([{ opacity: 0 }, { opacity: 1 }], { duration: d * 0.6, fill: "both" });
      box.animate([{ opacity: 0, transform: "translateY(16px) scale(.92)" }, { opacity: 1, transform: "none" }], { duration: d, easing: E, fill: "both" });
      setTimeout(() => { if (!wrap.isConnected) return; bd.animate([{ opacity: 1 }, { opacity: 0 }], { duration: d * 0.5, fill: "forwards" });
        box.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(.96)" }], { duration: d * 0.5, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" }).onfinish = () => wrap.remove(); }, d + 1000);
      return d * 1.5 + 1000; },
    toast: (s, pl) => { const d = Math.max(140, s.duration) * 1.6, t = hostToast("Saved. Your changes are live.", d, 1500); pl.cleanup.push(() => t.remove()); return d * 1.7 + 1500; },
    skeleton: (s, pl) => {
      const off = () => { if (loadingPreview) { loadingPreview = false; apply(states[active]); if (!panel.hidden && tab === "motion") render(); } };
      loadingPreview = true; apply(states[active]); const t = setTimeout(off, 2000); pl.cleanup.push(() => { clearTimeout(t); off(); });
      return 2000; },
  };
  function playOnPage(kind) {
    const s = states[active];
    if (!DEMOS[kind]) return false;
    if (RM() || s.reduceMotion === "On") { say(RM() ? "Your system asks for reduced motion, so nothing plays on the page" : "Reduce motion is on for this design, so nothing plays on the page"); return false; }
    stopPlay(true); endPreview(true);
    playing = { kind, label: DEMO[kind], t: 0, cleanup: [] };
    panel.classList.add("ghost"); hl.hidden = true;
    syncBanner(); refreshPlay();
    const once = () => {
      if (!playing) return;
      let ms = 0;
      try { ms = DEMOS[kind](states[active], playing) || 0; } catch (e) { console.warn("[scratchcoat] play failed:", e); }
      playing.t = setTimeout(() => (playing && loopOn && !playing.last ? once() : stopPlay()), ms + (loopOn ? 700 : 300));
    };
    once();
    return true;
  }
  function stopPlay(quiet) {
    if (!playing) return;
    clearTimeout(playing.t); playing.cleanup.forEach((f) => { try { f(); } catch {} });
    playing = null; panel.classList.remove("ghost");
    syncBanner(); if (!quiet) refreshPlay();
  }
  function refreshPlay() {
    panel.querySelectorAll("[data-play]").forEach((b) => b.classList.toggle("on", !!playing && playing.kind === b.dataset.play));
    const st = panel.querySelector('.playbar [data-act="stop"]'); if (st) st.disabled = !playing;
  }

  // ---------- rescan when a single-page app swaps views ----------
  // Availability only grows, so controls never vanish while you work.
  function rescan(force) {
    let grew = false;
    for (const c of COMPS) {
      const n = [...document.querySelectorAll(c.sel)].filter((el) => !host.contains(el) && el.getClientRects().length > 0 &&
        (c.id !== "icons" || el.getBoundingClientRect().width <= 48)).length;
      if (n > (SC.found[c.id] || 0)) { SC.found[c.id] = n; grew = true; }
    }
    const grewP = refreshProposals();
    if (grewP && !peeking && !prevKey) applyDecisions(decisions);
    if (!grew && !grewP && !force) return;
    apply(states[active], false);
    const cur = tab, typing = root.activeElement && /^(TEXTAREA|INPUT|SELECT)$/.test(root.activeElement.tagName);
    if (!panel.hidden && !typing && ["project", "parts", "decisions"].includes(cur) && !decPrev) render(); else refreshTools();
  }
  let rsT;
  const rescanSoon = () => { clearTimeout(rsT); rsT = setTimeout(() => rescan(false), 350); };
  addEventListener("hashchange", rescanSoon); addEventListener("popstate", rescanSoon);
  // Our own view layers, toasts and demo nodes (data-sns-dec / #sns-*) don't count as the app changing.
  const relevant = (m) => { if (isOurs(m.target)) return false; const ns = [...m.addedNodes, ...m.removedNodes]; return !ns.length || !ns.every((n) => n.nodeType === 1 && isOurs(n)); };
  new MutationObserver((ms) => { if (ms.some(relevant)) { rescanSoon(); decRefreshSoon(); } })
    .observe(document.body, { childList: true, subtree: true });

  apply(states[active], false);
  refreshProposals(); applyDecisions(decisions);
  if (q.get("open") === "1") open(q.get("instant") === "1");
  positionPins();
  window.scratchStudio = { export: exportJson, exportCSS, exportPrompt, open, close, render: () => render(), scan: () => SC,
    undo, redo, setVp, setPeek, startPick, state: () => states[active],
    set: (k, v) => { if (!(k in CTRL)) return false; set(k, v, false); if (!panel.hidden) render(); return true; },
    setAdapt: (v) => { adaptOn = !!v; vpCaption(); postFrame(); }, rescan: () => rescan(true),
    proposals: () => PROPS.map((p) => ({ id: p.id, kind: p.kind, title: p.title, source: p.auto ? "scan" : "app", options: p.options.map((o) => o.id) })),
    decisions: () => ({ ...decisions }), decide: (pid, oid) => decide(pid, oid), preview: (pid, oid) => (oid ? previewOpt(pid, oid) : endPreview(true)),
    play: (k) => playOnPage(k), stopPlay: () => stopPlay(), playing: () => (playing ? playing.kind : null),
    setLoop: (v) => { loopOn = !!v; save(); if (!panel.hidden && tab === "motion") render(); }, setTab: (t) => { tab = t; save(); if (!panel.hidden) render(); },
    peeking: () => peeking, live: () => Object.fromEntries(Object.entries(live).map(([k, v]) => [k, v.opt.id])) };

  function CSS() {
    return `
:host{all:initial;--acc:#2f6fed;--f-sans:"SnS Bricolage","Segoe UI",system-ui,sans-serif;--f-serif:"SnS Fraunces",Georgia,serif;
  --f-mono:"SnS DM Mono",ui-monospace,Consolas,monospace;font-family:var(--f-sans);font-optical-sizing:auto;
  --g-bg:linear-gradient(150deg,rgba(255,255,255,.66),rgba(255,255,255,.30) 55%,rgba(255,255,255,.42));
  --g-text:#0d1526;--g-muted:rgba(13,21,38,.58);--g-rim:rgba(255,255,255,.75);--g-field:rgba(255,255,255,.5);
  --g-field-line:rgba(13,21,38,.08);--g-strong:#0d1526;--g-on-strong:#fff;--g-shadow:0 30px 60px -18px rgba(13,21,38,.45),0 10px 24px -10px rgba(13,21,38,.25);
  --g-input:rgba(255,255,255,.6);--g-menu:rgba(255,255,255,.985);--g-tip:rgba(13,21,38,.93);--g-on-tip:#fff}
:host(.onyx){--g-bg:linear-gradient(150deg,rgba(52,56,72,.62),rgba(18,20,30,.58) 60%,rgba(30,33,46,.62));--g-text:#f2f4fa;--g-muted:rgba(242,244,250,.58);
  --g-rim:rgba(255,255,255,.22);--g-field:rgba(255,255,255,.07);--g-field-line:rgba(255,255,255,.09);--g-strong:#fff;--g-on-strong:#0d1526;
  --g-input:rgba(255,255,255,.08);--g-menu:rgba(34,37,50,.97);--g-tip:rgba(250,251,255,.96);--g-on-tip:#0d1526}
:host(.prism){--g-bg:linear-gradient(150deg,rgba(255,255,255,.58),rgba(240,244,255,.26) 50%,rgba(255,246,252,.40))}
*{box-sizing:border-box}
[hidden]{display:none!important}
button{font:inherit;color:inherit;border:0;background:none;cursor:pointer}
svg{width:16px;height:16px;flex:none}
.glass{position:fixed;color:var(--g-text);background:var(--g-bg);-webkit-backdrop-filter:blur(26px) saturate(1.9);backdrop-filter:blur(26px) saturate(1.9);
  box-shadow:var(--g-shadow),inset 0 1px 0 var(--g-rim),inset 0 0 0 1px var(--g-rim),inset 0 -14px 28px -18px rgba(255,255,255,.55);isolation:isolate}
.glass::before{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:-1;
  background:radial-gradient(120% 70% at 18% -10%,rgba(255,255,255,.75),transparent 52%),radial-gradient(90% 60% at 110% 120%,rgba(255,255,255,.35),transparent 60%);opacity:.7}
:host(.onyx) .glass::before{opacity:.22}
:host(.prism) .glass::after{content:"";position:absolute;inset:0;border-radius:inherit;padding:1.5px;pointer-events:none;
  background:conic-gradient(from 210deg,#ff8fb1,#ffd36e,#7ff0c5,#7fb2ff,#c69bff,#ff8fb1);opacity:.85;
  -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude}
.bubble{right:24px;bottom:24px;width:64px;height:64px;border-radius:50%;display:grid;place-items:center;z-index:2147483646;
  transition:transform .5s ${SPRING};}
.bubble svg{width:34px;height:34px;filter:drop-shadow(0 2px 4px rgba(13,21,38,.25))}
.bubble:hover{transform:scale(1.07) rotate(-6deg)}
.bubble:focus-visible,.panel button:focus-visible,.composer button:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.panel{right:20px;bottom:20px;width:404px;height:min(748px,calc(100vh - 40px));border-radius:28px;z-index:2147483647;
  display:flex;flex-direction:column;transform-origin:calc(100% - 32px) calc(100% - 32px);overflow:hidden;font-size:13px}
.panel.glass{background:none;-webkit-backdrop-filter:none;backdrop-filter:none;box-shadow:var(--g-shadow)}
.panel > .gl{position:absolute;inset:0;border-radius:inherit;pointer-events:none}
.panel > .gl-blur{z-index:-3;-webkit-backdrop-filter:blur(26px) saturate(1.9);backdrop-filter:blur(26px) saturate(1.9);transition:opacity .22s ease}
.panel > .gl-veil{z-index:-3;background:rgba(236,240,246,.9);opacity:0;transition:opacity .22s ease}
.panel > .gl-bg{z-index:-2;background:var(--g-bg);box-shadow:inset 0 1px 0 var(--g-rim),inset 0 0 0 1px var(--g-rim),inset 0 -14px 28px -18px rgba(255,255,255,.55)}
.panel.morph{transition:none}
.panel.morph > :is(header,.body,footer),.panel.morph .splat > span{will-change:transform,opacity}
.panel.morph > .gl-blur{visibility:hidden;opacity:0;transition:none}
.panel.morph > .gl-veil{opacity:1;transition:none}
header{padding:14px 16px 8px;display:flex;flex-direction:column;gap:10px}
.title{display:flex;align-items:center;gap:10px}
.title b{display:block;font:italic 600 20px/1.05 var(--f-serif);letter-spacing:-.01em;white-space:nowrap}.title small{display:block;color:var(--g-muted);font-size:11.5px;margin-top:3px}
.mini{width:34px;height:34px;border-radius:11px;display:grid;place-items:center;background:var(--g-field);box-shadow:inset 0 0 0 1px var(--g-field-line);flex:none}
.mini svg{width:22px;height:22px}
.close{margin-left:auto;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:var(--g-field);box-shadow:inset 0 0 0 1px var(--g-field-line);flex:none}
.designs{position:relative;display:grid;grid-template-columns:repeat(var(--n),1fr);padding:4px;border-radius:16px;background:var(--g-field);box-shadow:inset 0 0 0 1px var(--g-field-line)}
.designs .ind{position:absolute;top:4px;bottom:4px;left:4px;width:calc((100% - 8px)/var(--n));border-radius:12px;transform:translateX(calc(var(--i)*100%));
  background:rgba(255,255,255,.92);box-shadow:0 4px 14px -4px rgba(13,21,38,.3),inset 0 0 0 1px rgba(255,255,255,.9);transition:transform .55s ${SPRING}}
:host(.onyx) .designs .ind{background:rgba(255,255,255,.16);box-shadow:inset 0 1px 0 rgba(255,255,255,.25),0 6px 16px -6px rgba(0,0,0,.5)}
.designs button{position:relative;padding:6px 2px;border-radius:12px;display:flex;flex-direction:column;align-items:center;line-height:1.15;min-width:0}
.designs b{font:italic 600 16px/1.1 var(--f-serif)}.designs small{font-size:10.5px;color:var(--g-muted);margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.tools{display:flex;align-items:center;gap:2px}
.tb{width:30px;height:30px;border-radius:10px;display:grid;place-items:center;color:var(--g-muted);transition:background .2s,color .2s}
.tb:hover{background:var(--g-field);color:var(--g-text)}
.tb.on{background:var(--g-strong);color:var(--g-on-strong)}
.tb:disabled{opacity:.32;cursor:default;background:none}
.tb svg{width:17px;height:17px}
.sep{width:1px;height:18px;background:var(--g-field-line);margin:0 5px}
.count{margin-left:auto;display:flex;align-items:center;gap:6px;color:var(--g-muted);font-size:11.5px;white-space:nowrap}
.dot{width:7px;height:7px;border-radius:50%;background:var(--acc);box-shadow:0 0 0 3px color-mix(in srgb,var(--acc) 25%,transparent)}
.tabs{display:flex;gap:2px;overflow-x:auto;scrollbar-width:none}
.tabs button{display:flex;align-items:center;gap:6px;padding:7px 10px;border-radius:999px;color:var(--g-muted);font-weight:550;white-space:nowrap;flex:none}
.tabs button:hover{color:var(--g-text)}
.tabs button.on{color:var(--g-text);background:var(--g-field);box-shadow:inset 0 0 0 1px var(--g-field-line)}
.tabs.compact button{padding:7px 9px}.tabs.compact button:not(.on) span{display:none}
.tabs svg{width:15px;height:15px}
.body{flex:1;min-height:0;overflow-y:auto;padding:2px 16px 8px;scrollbar-width:thin;scrollbar-color:var(--g-field-line) transparent;
  -webkit-mask:linear-gradient(transparent,#000 10px,#000 calc(100% - 14px),transparent);mask:linear-gradient(transparent,#000 10px,#000 calc(100% - 14px),transparent)}
.sec{padding:12px 12px 6px;margin:8px 0;border-radius:18px;background:var(--g-field);box-shadow:inset 0 0 0 1px var(--g-field-line)}
:host(.prism) .sec{background:rgba(255,255,255,.38)}
.sec h4{margin:0 0 6px;display:flex;align-items:center;gap:7px;font:italic 600 16px/1.2 var(--f-serif);color:var(--g-text)}
.sec h4 svg{width:14px;height:14px;color:var(--g-muted)}
code.n{font:11px var(--f-mono);font-style:normal;color:var(--g-muted);padding:1px 6px;border-radius:99px;background:var(--g-field);box-shadow:inset 0 0 0 1px var(--g-field-line)}
.row{padding:5px 0 7px}.row.inline{display:flex;align-items:center;justify-content:space-between;gap:10px}.row.end{display:flex;justify-content:flex-end;padding-top:0}
.row > span{font-weight:500}
[data-tip]{cursor:help}
button[data-tip],input[data-tip],.pin{cursor:pointer}
.row span[data-tip],.lab span[data-tip]{text-decoration:underline dotted color-mix(in srgb,currentColor 32%,transparent);text-underline-offset:3px}
.lab{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:3px}.lab span{font-weight:500}
output{font:11.5px var(--f-mono);color:var(--g-muted);letter-spacing:-.02em;white-space:nowrap}
input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:20px;background:transparent;margin:0}
input[type=range]::-webkit-slider-runnable-track{height:6px;border-radius:99px;background:linear-gradient(90deg,var(--acc) var(--p),var(--g-field-line) var(--p));box-shadow:inset 0 1px 1px rgba(0,0,0,.06)}
input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:18px;height:18px;margin-top:-6px;border-radius:50%;background:#fff;
  box-shadow:0 2px 6px rgba(13,21,38,.28),inset 0 0 0 .5px rgba(13,21,38,.12);transition:transform .3s ${SPRING}}
input[type=range]:active::-webkit-slider-thumb{transform:scale(1.18)}
input[type=range]:focus-visible{outline:2px solid var(--acc);outline-offset:2px;border-radius:6px}
.sel{position:relative}.sel::after{content:"";position:absolute;right:11px;top:50%;width:6px;height:6px;border-right:1.5px solid currentColor;border-bottom:1.5px solid currentColor;transform:translateY(-70%) rotate(45deg);opacity:.5;pointer-events:none}
select{-webkit-appearance:none;appearance:none;font:inherit;color:var(--g-text);padding:6px 28px 6px 11px;border-radius:10px;border:0;min-width:140px;
  background:var(--g-input);box-shadow:inset 0 0 0 1px var(--g-field-line),0 1px 2px rgba(13,21,38,.06)}
:host(.onyx) option{color:#0d1526}
.seg{display:flex;padding:3px;border-radius:11px;background:rgba(13,21,38,.05);box-shadow:inset 0 0 0 1px var(--g-field-line);flex:none}
:host(.onyx) .seg{background:rgba(0,0,0,.2)}
.seg.full{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;margin-top:3px}
.seg button{padding:5px 10px;border-radius:8px;font-size:12px;color:var(--g-muted);font-weight:550;white-space:nowrap}
.seg.full button{padding:5px 4px}
.seg button.on{background:rgba(255,255,255,.92);color:#0d1526;box-shadow:0 2px 8px -2px rgba(13,21,38,.25)}
.color{display:flex;align-items:center;gap:8px}.color code{font:11.5px var(--f-mono);color:var(--g-muted)}
input[type=color]{-webkit-appearance:none;width:30px;height:30px;border:0;border-radius:50%;padding:0;background:none;cursor:pointer;box-shadow:0 0 0 3px rgba(255,255,255,.8),0 2px 8px rgba(13,21,38,.25)}
.color.sm input[type=color]{width:20px;height:20px;box-shadow:0 0 0 2px rgba(255,255,255,.8),0 1px 4px rgba(13,21,38,.25)}
input[type=color]::-webkit-color-swatch-wrapper{padding:0}input[type=color]::-webkit-color-swatch{border:0;border-radius:50%}
.sw{display:grid;grid-template-columns:repeat(5,1fr);gap:7px;margin-top:4px}
.sw button{height:34px;border-radius:11px;display:grid;grid-template-columns:repeat(4,1fr);overflow:hidden;box-shadow:inset 0 0 0 1px var(--g-field-line);transition:transform .4s ${SPRING}}
.sw button:hover{transform:translateY(-2px)}.sw button.on{box-shadow:0 0 0 2px var(--g-strong),0 6px 14px -6px rgba(13,21,38,.4)}
.sw i{display:block}
.mprev,.lprev,.hp{display:flex;align-items:center;gap:10px;margin:6px 0 8px}
.stage{flex:1;height:58px;border-radius:13px;display:flex;align-items:center;justify-content:center;gap:8px;background:rgba(13,21,38,.04);box-shadow:inset 0 0 0 1px var(--g-field-line);overflow:hidden}
.stage i{width:46px;height:34px;border-radius:9px;background:linear-gradient(160deg,#fff,color-mix(in srgb,var(--acc) 22%,#fff));box-shadow:0 4px 10px -4px rgba(13,21,38,.35),inset 0 -6px 0 -3px color-mix(in srgb,var(--acc) 55%,transparent)}
.replay{display:flex;align-items:center;gap:5px;font-size:12px;padding:7px 10px;border-radius:10px;background:var(--g-input);box-shadow:inset 0 0 0 1px var(--g-field-line);white-space:nowrap}
.replay.on{background:var(--g-strong);color:var(--g-on-strong)}
.hp{padding:12px;border-radius:13px;background:rgba(13,21,38,.04);box-shadow:inset 0 0 0 1px var(--g-field-line)}
.sbtn,.scard{transition:transform var(--md) var(--me),box-shadow var(--md) var(--me)}
.sbtn{padding:9px 16px;border-radius:10px;background:var(--acc);color:#fff;font-weight:600;box-shadow:0 4px 12px -6px rgba(13,21,38,.5)}
.scard{flex:1;height:40px;border-radius:10px;background:var(--g-input);box-shadow:0 2px 6px -2px rgba(13,21,38,.2),inset 0 0 0 1px var(--g-field-line);display:grid;align-content:center;gap:5px;padding:0 12px}
.scard i{display:block;height:6px;border-radius:3px;background:var(--g-field-line)}.scard i+i{width:60%}
.sbtn:hover,.scard:hover{transform:translateY(calc(var(--ml)*-1));box-shadow:0 10px 20px -8px rgba(13,21,38,.4)}
.sbtn:active{transform:translateY(calc(var(--ml)*-1)) scale(var(--mp));transition-duration:90ms}
.skel{flex:1;display:grid;gap:7px;padding:11px 12px;border-radius:13px;background:rgba(13,21,38,.04);box-shadow:inset 0 0 0 1px var(--g-field-line)}
.skel i{display:block;height:8px;border-radius:4px;background:color-mix(in srgb,currentColor 10%,transparent)}.skel i:nth-child(2){width:80%}.skel i:nth-child(3){width:55%}
.skel.shimmer i{background:linear-gradient(90deg,color-mix(in srgb,currentColor 8%,transparent) 25%,color-mix(in srgb,currentColor 20%,transparent) 37%,color-mix(in srgb,currentColor 8%,transparent) 63%) 0 0/400% 100%;animation:sh 1.4s linear infinite}
.skel.pulse i{animation:pu 1.4s ease-in-out infinite}.skel.still i{animation:none}
@keyframes sh{from{background-position:100% 0}to{background-position:0 0}}@keyframes pu{50%{opacity:.4}}
.crs{display:grid;gap:6px;margin:2px 0 8px}
.cr{display:flex;align-items:center;gap:9px;padding:6px 8px;border-radius:11px;background:var(--g-input);box-shadow:inset 0 0 0 1px var(--g-field-line)}
.cr > span:nth-child(2){flex:1;font-weight:500}
.sw2{width:32px;height:24px;border-radius:7px;display:grid;place-items:center;font-weight:700;font-size:12px;box-shadow:inset 0 0 0 1px rgba(13,21,38,.08);flex:none}
.cr b{font:11.5px var(--f-mono)}
.cr em{font-style:normal;font-size:10.5px;font-weight:700;padding:2px 7px;border-radius:99px;white-space:nowrap}
.cr em.pass{background:#d9f5e6;color:#11643d}.cr em.fail{background:#fde1dc;color:#a3271a}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin:2px 0 8px}
.chip{display:flex;align-items:center;gap:6px;padding:5px 6px 5px 10px;border-radius:99px;background:var(--g-input);box-shadow:inset 0 0 0 1px var(--g-field-line);font-size:12px;font-weight:550}
.chip code{font:10.5px var(--f-mono);padding:1px 6px;border-radius:99px;background:var(--g-field-line)}
.filter,.txt{font:inherit;font-size:12px;color:var(--g-text);border:0;border-radius:9px;padding:6px 10px;background:var(--g-input);box-shadow:inset 0 0 0 1px var(--g-field-line);outline-color:var(--acc)}
.filter{width:100%;margin:2px 0 6px}
.toks{display:grid;margin-bottom:6px}
.tok{display:grid;grid-template-columns:minmax(0,1fr) 168px 22px;align-items:center;gap:8px;padding:4px 0;border-top:1px solid var(--g-field-line)}
.tok:first-child{border-top:0}
.tn{font:11.5px var(--f-mono);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:flex;align-items:center;gap:6px}
.tok.chg .tn::before{content:"";width:6px;height:6px;border-radius:50%;background:var(--acc);flex:none}
.tnum{display:grid;grid-template-columns:1fr 50px;align-items:center;gap:6px}.tnum output{text-align:right;font-size:10.5px;overflow:hidden;text-overflow:ellipsis}
.txt{width:100%;min-width:0;font:11px var(--f-mono);padding:5px 8px;text-overflow:ellipsis}
.row .txt{width:168px}
.rv{width:22px;height:22px;border-radius:50%;display:grid;place-items:center;color:var(--g-muted)}.rv svg{width:12px;height:12px}
.rv:hover{background:var(--g-field);color:var(--g-text)}
.tok:not(.chg) .rv{visibility:hidden}
.empty{margin:4px 0 8px;color:var(--g-muted);font-size:12px;line-height:1.45}
.wide{width:100%;display:flex;align-items:center;justify-content:center;gap:7px;height:36px;border-radius:12px;font-weight:600;background:var(--g-input);box-shadow:inset 0 0 0 1px var(--g-field-line);margin:2px 0 8px}
.pinl{list-style:none;margin:0 0 6px;padding:0;display:grid;gap:6px}
.pinl li{display:grid;grid-template-columns:22px 1fr 22px;gap:9px;align-items:start;padding:8px;border-radius:12px;background:var(--g-input);box-shadow:inset 0 0 0 1px var(--g-field-line)}
.pinl p{margin:0 0 3px;line-height:1.4}.pinl code{font:10.5px var(--f-mono);color:var(--g-muted);word-break:break-all}
.pn{width:22px;height:22px;border-radius:50% 50% 50% 4px;background:var(--acc);color:#fff;display:grid;place-items:center;font-size:11px;font-weight:700}
.notes textarea{width:100%;resize:none;font:inherit;color:var(--g-text);border:0;border-radius:12px;padding:9px 11px;line-height:1.45;
  background:var(--g-input);box-shadow:inset 0 0 0 1px var(--g-field-line);margin-bottom:6px;outline-color:var(--acc)}
.notes textarea::placeholder,.composer textarea::placeholder{color:var(--g-muted)}
footer{position:relative;padding:6px 16px 14px;border-top:1px solid var(--g-field-line)}
footer .notes{margin:4px 0 10px;padding-bottom:4px}
.actions{display:flex;gap:8px}
.actions button,.composer .acts button{display:flex;align-items:center;justify-content:center;gap:7px;height:40px;border-radius:13px;font-weight:600;transition:transform .35s ${SPRING}}
.actions button:active{transform:scale(.96)}
.split{flex:1;display:flex;gap:1px;border-radius:13px;box-shadow:0 8px 18px -8px rgba(13,21,38,.55)}
.split .primary{box-shadow:inset 0 1px 0 rgba(255,255,255,.18)}
.split .primary:first-child{flex:1;border-radius:13px 4px 4px 13px}.split .caret{width:38px;border-radius:4px 13px 13px 4px}
.primary{background:var(--g-strong);color:var(--g-on-strong)}
.icon{width:44px;background:var(--g-input);box-shadow:inset 0 0 0 1px var(--g-field-line)}
.ghost{padding:0 14px;background:transparent;color:var(--g-muted);box-shadow:inset 0 0 0 1px var(--g-field-line)}
.menu{position:absolute;left:16px;bottom:62px;width:300px;padding:6px;border-radius:16px;background:var(--g-menu);z-index:5;
  box-shadow:0 18px 40px -12px rgba(13,21,38,.45),inset 0 0 0 1px var(--g-field-line)}
.menu button{width:100%;display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:10px;text-align:left}
.menu button:hover,.menu button:focus-visible{background:var(--g-field-line)}
.menu span{display:flex;flex-direction:column;font-weight:600}.menu small{font-weight:400;color:var(--g-muted);font-size:11px}
.panel{transition:opacity .28s ease}
.panel.ghost{opacity:.1;pointer-events:none}
.playbar{position:sticky;top:0;z-index:3;display:flex;align-items:center;gap:6px;margin:8px 0 2px;padding:8px 8px 8px 12px;border-radius:16px;background:var(--g-input);box-shadow:inset 0 0 0 1px var(--g-field-line),0 6px 16px -12px rgba(13,21,38,.45);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}
.pbt{flex:1;display:flex;align-items:center;gap:8px;min-width:0}.pbt svg{color:var(--acc)}.pbt b{display:block;font:italic 600 15px/1.1 var(--f-serif)}.pbt small{display:block;color:var(--g-muted);font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lp{display:flex;align-items:center;gap:5px;font-size:12px;font-weight:600;padding:6px 9px;border-radius:10px;color:var(--g-muted);box-shadow:inset 0 0 0 1px var(--g-field-line)}
.lp svg{width:14px;height:14px}.lp.on{background:var(--g-strong);color:var(--g-on-strong);box-shadow:none}.lp:disabled{opacity:.4;cursor:default}
.plays{display:flex;flex-wrap:wrap;gap:6px;margin:2px 0 8px}
.play{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:600;padding:7px 11px 7px 9px;border-radius:999px;color:var(--g-text);background:color-mix(in srgb,var(--acc) 12%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--acc) 30%,transparent);transition:transform .35s ${SPRING}}
.play svg{width:12px;height:12px;color:var(--acc)}.play:hover{transform:translateY(-1px)}.play.on{background:var(--acc);color:#fff}.play.on svg{color:#fff}
.note{margin:8px 0 2px;padding:8px 11px;border-radius:12px;font-size:12px;line-height:1.45;background:color-mix(in srgb,#ffc24b 22%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,#ffc24b 45%,transparent)}
.dsum{margin:8px 0 2px;padding:10px 12px 8px;border-radius:18px;background:var(--g-field);box-shadow:inset 0 0 0 1px var(--g-field-line)}
.dcount{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap}.dcount b{font:500 22px/1 var(--f-mono);letter-spacing:-.03em}.dcount span{font-weight:600}
.dcount small{margin-left:auto;color:var(--g-muted);font:11px var(--f-mono)}
.dfilter{margin-top:8px}.dfilter code{font:10px var(--f-mono);margin-left:5px;opacity:.7}
.dhint{display:flex;align-items:center;gap:6px;margin:8px 0 0;color:var(--g-muted);font-size:11.5px;line-height:1.35}.dhint svg{width:14px;height:14px}
.dcard{padding:10px 0 10px;border-top:1px solid var(--g-field-line)}.sec h4 + .dcard{border-top:0;padding-top:2px}
.dch{display:flex;align-items:center;gap:8px}.dch b{flex:1;font-weight:650;font-size:13.5px;line-height:1.25}
.dst{font-size:10.5px;font-weight:700;padding:2px 8px;border-radius:99px;white-space:nowrap;color:var(--g-muted);box-shadow:inset 0 0 0 1px var(--g-field-line)}
.dcard.chg .dst{background:var(--acc);color:#fff;box-shadow:none}.dcard.kept .dst{background:var(--g-strong);color:var(--g-on-strong);box-shadow:none}
.why{margin:3px 0 7px;color:var(--g-muted);font-size:12px;line-height:1.42}
.dopts{display:grid;gap:5px}
.dopt{display:flex;align-items:center;gap:10px;padding:7px 7px 7px 10px;border-radius:12px;background:var(--g-input);box-shadow:inset 0 0 0 1px var(--g-field-line);transition:box-shadow .2s,background .2s}
.dopt.pvw{box-shadow:inset 0 0 0 1.5px var(--acc),0 6px 16px -10px color-mix(in srgb,var(--acc) 70%,transparent)}
.dopt.on{box-shadow:inset 0 0 0 1.5px var(--g-strong)}
.dl{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
.dl em{font:10.5px var(--f-mono);font-style:normal;color:var(--g-muted);text-transform:uppercase;letter-spacing:.04em}
.dl b{font-weight:600;font-size:12.5px}.dl small{color:var(--g-muted);font-size:11px;line-height:1.35}
.duse{display:flex;align-items:center;gap:4px;flex:none;font-size:11.5px;font-weight:650;padding:6px 10px;border-radius:9px;color:var(--g-text);box-shadow:inset 0 0 0 1px var(--g-field-line);background:var(--g-field)}
.duse svg{width:13px;height:13px}.duse:hover{background:var(--g-strong);color:var(--g-on-strong);box-shadow:none}
.duse.on{background:var(--g-strong);color:var(--g-on-strong);box-shadow:none}
.dopt[data-dec-opt="original"] .duse:not(.on){color:var(--g-muted)}
.keys{margin:4px 2px 2px;padding:8px 8px 4px;border-top:1px solid var(--g-field-line)}
.keys h5{display:flex;align-items:center;gap:7px;margin:0 0 6px;font:italic 600 14px var(--f-serif)}.keys h5 svg{width:15px;height:15px;color:var(--g-muted)}
.keys dl{margin:0;display:grid;grid-template-columns:1fr auto;gap:5px 8px;align-items:center;font-size:11.5px}.keys dt{color:var(--g-muted);white-space:nowrap}.keys dd{margin:0;display:flex;gap:3px;justify-content:flex-end}
.keys kbd,.dhint kbd{font:10.5px var(--f-mono);padding:2px 5px;border-radius:5px;background:var(--g-field);box-shadow:inset 0 0 0 1px var(--g-field-line),0 1px 0 var(--g-field-line)}
.bstop{display:flex;align-items:center;gap:5px;margin-left:6px;padding:5px 10px;border-radius:999px;font-size:12px;font-weight:700;background:var(--g-strong);color:var(--g-on-strong)}
.bstop svg{width:12px;height:12px}
.toast{right:28px;padding:9px 14px;border-radius:999px;font-size:12.5px;font-weight:600;z-index:2147483647}
.splat{position:absolute;inset:0;pointer-events:none;overflow:hidden;border-radius:inherit;opacity:.24;z-index:0}
header,.body,footer{position:relative;z-index:1}
.splat > span{position:absolute;display:block;line-height:0}
:host(.onyx) .splat{opacity:.2}
.tip{position:fixed;z-index:2147483647;max-width:240px;padding:7px 10px;border-radius:10px;background:var(--g-tip);color:var(--g-on-tip);
  font:500 12px/1.4 var(--f-sans);pointer-events:none;box-shadow:0 8px 22px -8px rgba(0,0,0,.45)}
.hl{position:fixed;z-index:2147483645;pointer-events:none;border:2px solid var(--acc);border-radius:8px;background:color-mix(in srgb,var(--acc) 10%,transparent);
  box-shadow:0 0 0 4px color-mix(in srgb,var(--acc) 18%,transparent);transition:all .12s ease-out}
.hl b{position:absolute;left:-2px;bottom:calc(100% + 6px);padding:3px 8px;border-radius:7px;background:var(--acc);color:#fff;font:600 11px/1.4 var(--f-sans);white-space:nowrap;max-width:320px;overflow:hidden;text-overflow:ellipsis}
.banner{top:16px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:8px;padding:9px 12px 9px 14px;border-radius:999px;font-size:12.5px;font-weight:600;z-index:2147483647;white-space:nowrap}
.banner kbd + kbd{margin-left:2px}.banner kbd{margin-left:4px;font:11px var(--f-mono);padding:2px 6px;border-radius:6px;background:var(--g-field);box-shadow:inset 0 0 0 1px var(--g-field-line)}
.composer{width:292px;padding:12px;border-radius:20px;z-index:2147483647;display:grid;gap:9px;font-size:13px}
.composer b{font:italic 600 15px/1.25 var(--f-serif)}.composer b span{font:500 12px var(--f-sans);color:var(--g-muted);font-style:normal;display:block;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.composer textarea{width:100%;resize:none;font:inherit;color:var(--g-text);border:0;border-radius:12px;padding:9px 11px;background:var(--g-input);box-shadow:inset 0 0 0 1px var(--g-field-line);outline-color:var(--acc)}
.composer .acts{display:flex;gap:8px;justify-content:flex-end}.composer .acts button{height:34px;padding:0 14px;border-radius:11px}
.composer .primary{box-shadow:0 8px 18px -8px rgba(13,21,38,.55)}
.pin{position:fixed;z-index:2147483644;width:24px;height:24px;border-radius:50% 50% 50% 4px;background:var(--acc);color:#fff;display:grid;place-items:center;
  font:700 12px var(--f-sans);box-shadow:0 0 0 2px #fff,0 6px 14px -4px rgba(13,21,38,.5)}
.vp{position:fixed;inset:0;z-index:2147483600;background:rgba(11,14,22,.58);-webkit-backdrop-filter:blur(6px) saturate(.8);backdrop-filter:blur(6px) saturate(.8)}
.devwrap{position:absolute}
.vp.loading .devwrap{visibility:hidden}
.dev{position:absolute;left:0;top:0;transform-origin:0 0;border-radius:60px;background:linear-gradient(145deg,#2a2e37,#0c0e13 40%,#1b1e25);
  box-shadow:0 0 0 1.5px #3a3f4a,inset 0 0 0 2px #050608,0 40px 90px -30px rgba(0,0,0,.75),0 18px 36px -18px rgba(0,0,0,.6)}
.dev.tablet{border-radius:38px}
.dev::before,.dev::after{content:"";position:absolute;background:#22262e;border-radius:2px}
.dev.phone::before{left:-3px;top:170px;width:3px;height:62px;box-shadow:0 84px 0 #22262e}.dev.phone::after{right:-3px;top:230px;width:3px;height:96px}
.dev.tablet::before{right:60px;top:-3px;width:56px;height:3px}.dev.tablet::after{display:none}
.screen{position:relative;overflow:hidden;border-radius:47px;background:#fff;color:#0b0d12;isolation:isolate}
.dev.tablet .screen{border-radius:22px}
.screen.dark{background:#0b0d12;color:#fff}
.screen iframe{display:block;border:0;background:transparent}
.sbar{position:absolute;left:0;right:0;top:0;height:47px;display:flex;align-items:center;justify-content:space-between;padding:3px 30px 0 46px;pointer-events:none;z-index:3;
  font:600 16px/1 -apple-system,"SF Pro Text","Segoe UI Variable Display","Segoe UI",system-ui,sans-serif;letter-spacing:-.01em}
.sbar span{display:flex;align-items:center;gap:6px}
.sbar svg{fill:currentColor;height:12px;width:auto}.sbar svg:last-child{height:13px}
.sbar.tab{height:24px;padding:0 22px;font-size:12.5px;font-weight:600}.sbar.tab svg{height:10px}.sbar.tab svg:last-child{height:11px}
.sbar em{font-style:normal;font-size:12px}
.island{position:absolute;top:11px;left:50%;width:124px;height:36px;margin-left:-62px;border-radius:20px;background:#000;z-index:4;pointer-events:none}
.homeind{position:absolute;left:50%;bottom:8px;width:136px;height:5px;margin-left:-68px;border-radius:3px;background:currentColor;opacity:.85;z-index:3;pointer-events:none}
.dev.tablet .homeind{width:300px;margin-left:-150px;bottom:6px}
.vpcap{position:absolute;transform:translateX(-50%);display:flex;align-items:center;gap:10px;padding:6px 6px 6px 14px;border-radius:999px;white-space:nowrap;color:#fff;font-size:12.5px;
  background:rgba(20,24,34,.72);box-shadow:inset 0 0 0 1px rgba(255,255,255,.12),0 10px 30px -12px rgba(0,0,0,.6);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
.vpcap b{font:italic 600 15px var(--f-serif)}.vpcap code{font:11.5px var(--f-mono);color:rgba(255,255,255,.62)}
.vpcap .seg{background:rgba(0,0,0,.28);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1)}
.vpcap .seg button{color:rgba(255,255,255,.7)}.vpcap .seg button.on{color:#0d1526}
.vpcap .auto{font-size:11px;font-weight:650;padding:3px 9px;border-radius:99px;background:color-mix(in srgb,var(--acc) 34%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--acc) 60%,transparent)}
.vpx{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;color:rgba(255,255,255,.75);background:rgba(255,255,255,.08)}
.vpx:hover{background:rgba(255,255,255,.16);color:#fff}
.spin{position:absolute;width:28px;height:28px;border-radius:50%;border:3px solid rgba(255,255,255,.2);border-top-color:#fff;animation:spin .8s linear infinite;display:none}
.vp.loading .spin{display:block}
@keyframes spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
`;
  }
  } // end main

  // ---------- "Adapt for mobile" (preview iframe only) ----------
  // For hosts with no phone layout of their own: generic mobile rules so the preview is a usable phone UI,
  // not a cropped desktop. Grids stack, the side menu becomes a bottom tab bar (+ More sheet), tables become
  // cards, inputs and buttons get 44px touch targets. Only data-sns-* marks touch the host's markup.
  function mobileAdapter() {
    let mode = false, mo = null, t = 0, nav = null, links = [], cur = 0;
    const ours = (el) => !!(el && el.closest && el.closest("#sns-mtop,#sns-mbar,#sns-msheet"));
    const MARKS = ["data-sns-hide", "data-sns-cols", "data-sns-wrap", "data-sns-cards", "data-sns-shell", "data-sns-fill", "data-sns-label"];
    const txt = (el) => (el.getAttribute("aria-label") || el.textContent || "").replace(/\s+/g, " ").trim();
    const CSSX = (tab) => `html.sns-adapt body{padding-bottom:calc(64px + var(--safe-bottom,0px))!important;overflow-x:hidden!important;min-width:0!important}
html.sns-adapt [data-sns-hide]{display:none!important}
html.sns-adapt [data-sns-shell]{display:block!important}
html.sns-adapt [data-sns-cols="1"]{grid-template-columns:minmax(0,1fr)!important}
html.sns-adapt [data-sns-cols="2"]{grid-template-columns:repeat(2,minmax(0,1fr))!important}
html.sns-adapt :is(main,[role=main]){padding:${tab ? "24px" : "16px"}!important;max-width:none!important;width:auto!important;margin:0!important}
html.sns-adapt [data-sns-wrap]{flex-wrap:wrap!important;row-gap:10px!important}
html.sns-adapt [data-sns-wrap] > :is(input,select,textarea){flex:1 1 100%!important;width:auto!important;margin:0!important}
html.sns-adapt [data-sns-fill]{max-width:100%!important;min-width:0!important}
html.sns-adapt :is(input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]),select,textarea){min-height:44px!important;font-size:16px!important;max-width:100%}
html.sns-adapt :is(button,[role=button],.btn,input[type=submit],input[type=button]):not(#sns-mbar *,#sns-msheet *){min-height:44px!important}
html.sns-adapt table[data-sns-cards]{display:block!important;width:100%!important;border:0!important}
html.sns-adapt [data-sns-cards] :is(tbody,tfoot,tr,td){display:block!important;width:auto!important}
html.sns-adapt [data-sns-cards] :is(thead,tr:has(> th)){display:none!important}
html.sns-adapt [data-sns-cards] tr{border:var(--ui-border,1px) solid var(--ui-line,#e3e8ef);border-radius:var(--ui-radius,10px);padding:4px 14px;margin:0 0 10px;background:color-mix(in srgb,var(--ui-surface,#fff) 70%,var(--ui-bg,#f4f6f9))}
html.sns-adapt [data-sns-cards] td{display:flex!important;justify-content:space-between;align-items:center;gap:12px;min-height:36px;padding:6px 0!important;border:0!important;text-align:right;background:none!important}
html.sns-adapt [data-sns-cards] td::before{content:attr(data-sns-label);color:var(--ui-muted,#677487);font-size:12.5px;font-weight:500;text-align:left}
html.sns-adapt [data-sns-cards] td:first-child{display:block!important;text-align:left;font-weight:600;font-size:15px;padding:10px 0 8px!important;border-bottom:var(--ui-border,1px) solid var(--ui-line,#e3e8ef)!important}
html.sns-adapt [data-sns-cards] td:first-child::before{display:none}
#sns-mtop{position:sticky;top:0;z-index:50;display:flex;align-items:center;gap:10px;height:calc(52px + var(--safe-top,0px));padding:var(--safe-top,0px) 16px 0;
  background:color-mix(in srgb,var(--ui-surface,#fff) 90%,transparent);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border-bottom:var(--ui-border,1px) solid var(--ui-line,#e3e8ef);
  font-family:var(--ui-font,system-ui);color:var(--ui-text,#1b2430)}
#sns-mtop .brandx{display:flex;align-items:center;gap:10px;font-weight:700;font-size:17px;min-width:0}
#sns-mtop .brandx *{margin:0!important}
#sns-mbar{position:fixed;left:0;right:0;bottom:0;z-index:60;display:grid;grid-auto-flow:column;grid-auto-columns:1fr;padding:6px ${tab ? "18%" : "4px"} var(--safe-bottom,0px);
  background:color-mix(in srgb,var(--ui-surface,#fff) 92%,transparent);-webkit-backdrop-filter:blur(16px) saturate(1.4);backdrop-filter:blur(16px) saturate(1.4);
  border-top:var(--ui-border,1px) solid var(--ui-line,#e3e8ef);font-family:var(--ui-font,system-ui)}
#sns-mbar button{all:unset;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;height:50px;min-width:0;color:var(--ui-muted,#677487);font-size:10.5px;font-weight:600;letter-spacing:.01em}
#sns-mbar button span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:0 2px}
#sns-mbar button.on{color:var(--ui-accent,#2f6fed)}
#sns-mbar svg{width:23px;height:23px;flex:none}
#sns-mbar i{width:23px;height:23px;border-radius:7px;display:grid;place-items:center;font:700 12px var(--ui-font,system-ui);font-style:normal;box-shadow:inset 0 0 0 1.6px currentColor}
#sns-msheet{position:fixed;inset:0;z-index:70;background:rgba(10,12,18,.38);display:flex;align-items:flex-end;font-family:var(--ui-font,system-ui)}
#sns-msheet[hidden]{display:none}
#sns-msheet > div{width:100%;background:var(--ui-surface,#fff);color:var(--ui-text,#1b2430);border-radius:18px 18px 0 0;padding:8px 12px calc(14px + var(--safe-bottom,0px));box-shadow:0 -12px 40px -12px rgba(0,0,0,.35)}
#sns-msheet .grab{width:38px;height:5px;border-radius:3px;background:var(--ui-line,#e3e8ef);margin:2px auto 10px}
#sns-msheet button{all:unset;box-sizing:border-box;cursor:pointer;width:100%;display:flex;align-items:center;gap:14px;min-height:50px;padding:0 10px;border-radius:12px;font-size:16px;font-weight:500}
#sns-msheet button:hover{background:color-mix(in srgb,var(--ui-text,#000) 6%,transparent)}
#sns-msheet svg{width:22px;height:22px;color:var(--ui-muted,#677487)}
#sns-msheet small{display:block;text-align:center;color:var(--ui-muted,#677487);font-size:12px;margin-top:8px}`;
    function findNav() {
      const c = [...document.querySelectorAll("aside, .sidebar, [role=complementary], [role=navigation], nav")]
        .filter((el) => !ours(el) && el.id !== "scratchcoat")
        .map((el) => ({ el, n: [...el.querySelectorAll("a[href], [role=link]")].filter((a) => txt(a)).length }))
        .filter((x) => x.n >= 3).sort((a, b) => b.n - a.n || (/aside|sidebar/i.test(b.el.tagName + b.el.className) ? 1 : 0) - (/aside|sidebar/i.test(a.el.tagName + a.el.className) ? 1 : 0));
      if (!c.length) return null;
      let el = c[0].el; const up = el.closest("aside, .sidebar"); if (up) el = up;
      return el;
    }
    const iconOf = (a) => { const s = a.querySelector("svg"); return s ? s.outerHTML : `<i>${esc(txt(a)[0] || "•")}</i>`; };
    function build() {
      const tab = mode === "tablet";
      let st = document.getElementById("sns-adapt-css");
      if (!st) { st = document.createElement("style"); st.id = "sns-adapt-css"; document.head.appendChild(st); }
      st.textContent = CSSX(tab);
      document.documentElement.classList.add("sns-adapt");
      const n = findNav();
      // the host already has its own bottom tab bar at this width: don't add a second one
      const ownBar = [...document.querySelectorAll("nav, [role=navigation], [role=tablist]")].some((el) => { if (ours(el)) return false;
        const r = el.getBoundingClientRect(); return getComputedStyle(el).position === "fixed" && r.height > 0 && r.bottom >= innerHeight - 2 && el.querySelectorAll("a, button").length >= 3; });
      if (n && n !== nav && !ownBar) {
        nav = n; links = [...n.querySelectorAll("a[href], [role=link]")].filter((a) => txt(a));
        cur = Math.max(0, links.findIndex((a) => a.matches(".on,.active,.is-active,.selected,[aria-current=page]")));
        n.setAttribute("data-sns-hide", "");
        if (n.parentElement && getComputedStyle(n.parentElement).display.includes("grid")) n.parentElement.setAttribute("data-sns-shell", "");
        const brand = n.querySelector(".brand, [class*=brand], .logo, [class*=logo]");
        let top = document.getElementById("sns-mtop"); if (top) top.remove();
        top = document.createElement("div"); top.id = "sns-mtop";
        top.innerHTML = `<div class="brandx">${brand ? brand.outerHTML : esc((document.title || "").split(/[-·|]/)[0].trim())}</div>`;
        document.body.prepend(top);
        drawBar();
      }
      for (const el of document.body.querySelectorAll("*")) {
        if (ours(el) || el.id === "scratchcoat" || el.hasAttribute("data-sns-cols") || el.closest("[data-sns-hide]")) continue;
        const cs = getComputedStyle(el);
        if (!cs.display.includes("grid") || el.hasAttribute("data-sns-shell")) continue;
        const cols = cs.gridTemplateColumns.split(/\s+/).filter((x) => x && x[0] !== "[").length;
        const kids = [...el.children].filter((k) => getComputedStyle(k).display !== "none");
        if (cols < 2 || kids.length < 2) continue;
        const small = kids.length >= 4 && kids.every((k) => k.getBoundingClientRect().height < 190 && !k.querySelector("table, canvas, svg[role=img], [class*=chart]"));
        if (tab) { if (cols > 2) el.setAttribute("data-sns-cols", "2"); }
        else el.setAttribute("data-sns-cols", small ? "2" : "1");
      }
      if (!tab) for (const tb of document.querySelectorAll("table:not([data-sns-cards])")) {
        if (ours(tb)) continue;
        const hr = tb.querySelector("thead tr") || [...tb.rows].find((r) => r.querySelector("th"));
        const heads = hr ? [...hr.cells].map((c) => txt(c)) : [];
        for (const r of tb.rows) if (r !== hr) [...r.cells].forEach((c, i) => c.setAttribute("data-sns-label", heads[i] || ""));
        tb.setAttribute("data-sns-cards", "");
      }
      requestAnimationFrame(() => { // measure after the rules above have laid out
        for (const el of document.body.querySelectorAll("*")) {
          if (ours(el) || el.id === "scratchcoat") continue;
          const cs = getComputedStyle(el);
          if (cs.display.includes("flex") && !cs.flexDirection.startsWith("column") && el.scrollWidth > el.clientWidth + 1 && cs.overflowX === "visible") el.setAttribute("data-sns-wrap", "");
          else if (!el.closest("table") && el.getBoundingClientRect().width > innerWidth + 1 && cs.position !== "fixed") el.setAttribute("data-sns-fill", "");
        }
      });
    }
    function drawBar() {
      let bar = document.getElementById("sns-mbar"); if (bar) bar.remove();
      bar = document.createElement("nav"); bar.id = "sns-mbar"; bar.setAttribute("aria-label", "Tab bar (auto-adapted)");
      const main = links.length <= 5 ? links : links.slice(0, 4), more = links.length <= 5 ? [] : links.slice(4);
      bar.innerHTML = main.map((a, i) => `<button data-i="${i}" class="${i === cur ? "on" : ""}">${iconOf(a)}<span>${esc(txt(a))}</span></button>`).join("") +
        (more.length ? `<button data-more class="${cur >= 4 ? "on" : ""}"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg><span>More</span></button>` : "");
      document.body.appendChild(bar);
      bar.onclick = (e) => { const b = e.target.closest("button"); if (!b) return; if ("more" in b.dataset) return sheet(more); go(+b.dataset.i); };
    }
    function go(i) { cur = i; const a = links[i]; drawBar(); const sh = document.getElementById("sns-msheet"); if (sh) sh.remove(); if (a) a.click(); }
    function sheet(more) {
      const sh = document.createElement("div"); sh.id = "sns-msheet";
      sh.innerHTML = `<div role="dialog" aria-label="More"><div class="grab"></div>${more.map((a, i) => `<button data-i="${i + 4}">${iconOf(a)}${esc(txt(a))}</button>`).join("")}<small>Auto-adapted for mobile by scratchcoat</small></div>`;
      sh.onclick = (e) => { const b = e.target.closest("button"); if (b) go(+b.dataset.i); else if (e.target === sh) sh.remove(); };
      document.body.appendChild(sh);
      sh.firstChild.animate([{ transform: "translateY(100%)" }, { transform: "none" }], { duration: 320, easing: "cubic-bezier(.16,1,.3,1)" });
    }
    function clear() {
      document.documentElement.classList.remove("sns-adapt");
      ["sns-adapt-css", "sns-mtop", "sns-mbar", "sns-msheet"].forEach((id) => { const el = document.getElementById(id); if (el) el.remove(); });
      for (const m of MARKS) document.querySelectorAll(`[${m}]`).forEach((el) => el.removeAttribute(m));
      nav = null;
    }
    return {
      sent: false,
      set(v) {
        if (v === mode) return;
        clear(); mode = v;
        if (mo) { mo.disconnect(); mo = null; }
        if (!v) return;
        build();
        mo = new MutationObserver((ms) => { if (ms.every((m) => ours(m.target) || [...m.addedNodes].every((x) => x.nodeType !== 1 || ours(x) || /^sns-/.test(x.id || "")))) return;
          clearTimeout(t); t = setTimeout(() => { mo.disconnect(); build(); mo.observe(document.body, { childList: true, subtree: true }); }, 120); });
        mo.observe(document.body, { childList: true, subtree: true });
      },
    };
  }
  function esc(v) { return String(v).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

  // BEGIN FONT_DATA (generated by studio/embed_fonts.py from studio/fonts/*.woff2; do not edit by hand)
  function FONT_DATA() { return {
    bricolage: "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",
    fraunces: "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",
    mono: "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",
  }; }
  // END FONT_DATA
})();
