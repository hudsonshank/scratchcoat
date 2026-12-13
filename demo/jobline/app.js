/* Jobline sample app. Classic script (works from file://), renders every view client-side.
   All styling comes from CSS custom properties in app.css; this file only builds markup. */
(function () {
  "use strict";
  const D = window.JOBLINE;
  const ICONS = window.LUCIDE_ICONS || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const phoneMQ = window.matchMedia("(max-width: 640px)");
  const isPhone = () => phoneMQ.matches;

  // ---------- small render helpers ----------
  function I(name, cls) {
    const body = ICONS[name];
    if (!body) { console.warn("missing icon", name); return ""; }
    return `<svg class="i${cls ? " " + cls : ""}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  }
  const money = (n) => "$" + Math.round(n).toLocaleString("en-US");
  const moneyK = (n) => (n >= 1e6 ? "$" + (n / 1e6).toFixed(2) + "M" : "$" + (n / 1e3).toFixed(n >= 1e5 ? 0 : 1) + "K");
  const fmtDate = (d) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const fmtLong = (d) => d.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });
  const hhmm = (h) => { const H = Math.floor(h), M = Math.round((h - H) * 60); const hr = ((H + 11) % 12) + 1; return hr + ":" + String(M).padStart(2, "0") + (H < 12 ? " AM" : " PM"); };
  const hShort = (h) => { const H = Math.floor(h), M = Math.round((h - H) * 60); const hr = ((H + 11) % 12) + 1; return hr + (M ? ":" + String(M).padStart(2, "0") : ""); };
  const statusOf = (id) => D.STATUSES.find((s) => s.id === id);
  const badge = (sid) => { const s = statusOf(sid); return `<span class="badge ${s.cls}">${s.label}</span>`; };
  const jobById = (id) => D.jobs.find((j) => j.id === id);
  const today0 = new Date(D.NOW); today0.setHours(0, 0, 0, 0);
  const isOverdue = (j) => j.due < today0 && !["invoiced", "closed"].includes(j.status);
  function av(pid, size) {
    const p = D.P[pid];
    return `<span class="avatar t${p.tone}${size ? " " + size : ""}" data-tip="${esc(p.name)}">${p.initials}</span>`;
  }
  const faces = (ids, max = 3) => `<span class="faces">${ids.slice(0, max).map((id) => av(id, "sm")).join("")}${ids.length > max ? `<span class="faces-more">+${ids.length - max}</span>` : ""}</span>`;
  const crewDot = (cid) => `<span class="dot t${D.C[cid].tone}" aria-hidden="true"></span>`;
  const progress = (pct, label) => `<div class="progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"${label ? ` aria-label="${esc(label)}"` : ""}><span style="width:${pct}%"></span></div>`;
  const empty = (icon, title, text, action) => `<div class="empty"><span class="empty-icon">${I(icon)}</span><p class="empty-title">${title}</p><p class="empty-text">${text}</p>${action || ""}</div>`;

  const VIEWS = {
    dashboard: { title: "Dashboard", icon: "layout-dashboard" },
    board: { title: "Board", icon: "square-kanban" },
    schedule: { title: "Schedule", icon: "calendar-days" },
    jobs: { title: "Jobs", icon: "briefcase" },
    messages: { title: "Messages", icon: "message-square" },
    settings: { title: "Settings", icon: "settings" },
  };

  // ---------- app chrome ----------
  function buildChrome() {
    const navItem = (k) => `<a href="#/${k}" data-route="${k}" data-tip="${VIEWS[k].title}" data-tip-side="right">${I(VIEWS[k].icon)}<span class="nav-label">${VIEWS[k].title}</span>${k === "messages" ? `<span class="nav-count" aria-label="3 unread">3</span>` : ""}</a>`;
    $("#sidebar").innerHTML = `
      <div class="brand"><span class="logo" aria-hidden="true">${I("wrench")}</span><span class="brand-text"><b>Jobline</b><small>Halvorsen Mechanical</small></span></div>
      <nav aria-label="Main">
        <p class="nav-heading">Workspace</p>
        ${["dashboard", "board", "schedule", "jobs"].map(navItem).join("")}
        <p class="nav-heading">Team</p>
        ${["messages", "settings"].map(navItem).join("")}
      </nav>
      <div class="side-foot">
        <div class="usage"><div class="usage-row"><span>Field licenses</span><span class="num">14 / 16</span></div>${progress(88, "Field licenses used")}</div>
      </div>`;
    $("#topbar").innerHTML = `
      <a class="icon-btn tb-back" href="#/jobs" aria-label="Back" hidden>${I("chevron-left")}</a>
      <span class="logo tb-logo" aria-hidden="true">${I("wrench")}</span>
      <div class="crumbs" aria-label="Breadcrumb"></div>
      <p class="tb-title"></p>
      <div class="tb-actions">
        <button class="search-trigger" type="button" data-act="palette" aria-label="Search">${I("search")}<span class="st-text">Search jobs, customers…</span><kbd>Ctrl K</kbd></button>
        <button class="btn btn-primary tb-new" type="button" data-act="new-job">${I("plus")}<span>New job</span></button>
        <button class="icon-btn tb-plus" type="button" data-act="new-job" aria-label="New job">${I("plus")}</button>
        <button class="icon-btn tb-bell" type="button" data-act="notifications" aria-label="Notifications" data-tip="Notifications">${I("bell")}<span class="ping" aria-hidden="true"></span></button>
        <button class="icon-btn tb-theme" type="button" data-act="theme" aria-label="Toggle dark mode" data-tip="Toggle theme">${I("moon", "when-light")}${I("sun", "when-dark")}</button>
        <button class="avatar-btn" type="button" data-act="account" aria-label="Account menu">${av("dh")}</button>
      </div>`;
    const tab = (k, label, icon) => `<a href="#/${k}" data-route="${k}">${I(icon)}<span>${label}</span></a>`;
    $("#tabbar").innerHTML = tab("dashboard", "Home", "house") + tab("board", "Board", "square-kanban") + tab("schedule", "Schedule", "calendar-days") + tab("jobs", "Jobs", "briefcase") +
      `<button type="button" data-act="more" class="tab-more" aria-label="More">${I("ellipsis")}<span>More</span></button>`;
  }

  function setChrome(r) {
    const key = r.view === "job" ? "jobs" : r.view;
    $$("#sidebar nav a, #tabbar a").forEach((a) => { if (a.dataset.route === key) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    $("#tabbar .tab-more").classList.toggle("on", key === "messages" || key === "settings");
    let crumbs = [["Halvorsen Mechanical", null]], title = VIEWS[key].title, back = null;
    if (r.view === "job") { const j = jobById(r.id); crumbs.push(["Jobs", "#/jobs"], [j ? j.name : r.id, null]); title = j ? j.id : "Job"; back = "#/jobs"; }
    else if (r.view === "messages" && r.id) { const c = D.conversations.find((x) => x.id === r.id); crumbs.push(["Messages", "#/messages"], [c ? c.name : "", null]); title = c ? c.name : "Messages"; back = "#/messages"; }
    else crumbs.push([VIEWS[key].title, null]);
    $("#topbar .crumbs").innerHTML = `<ol>${crumbs.map(([t, h], i) => `<li>${i ? I("chevron-right", "sep") : ""}${h ? `<a href="${h}">${esc(t)}</a>` : `<span${i === crumbs.length - 1 ? ' aria-current="location"' : ""}>${esc(t)}</span>`}</li>`).join("")}</ol>`;
    $("#topbar .tb-title").textContent = title;
    const b = $("#topbar .tb-back"); b.hidden = !back; if (back) b.setAttribute("href", back);
    document.body.classList.toggle("has-back", !!back);
    document.body.classList.toggle("in-thread", r.view === "messages" && !!r.id);
    document.title = title + " · Jobline";
  }

  // ---------- router ----------
  function parse() {
    const h = (location.hash || "").replace(/^#\/?/, "");
    const [a, b] = h.split("/");
    if (a === "jobs" && b) return { view: "job", id: decodeURIComponent(b) };
    if (a === "messages") return { view: "messages", id: b || null };
    return { view: VIEWS[a] ? a : "dashboard" };
  }
  let route = null;
  function render() {
    const r = parse();
    const sameView = route && route.view === r.view && r.view !== "job" && r.view !== "messages";
    route = r;
    closeAll();
    setChrome(r);
    const main = $("#main");
    main.dataset.view = r.view;
    main.innerHTML = Views[r.view].html(r);
    if (Views[r.view].mount) Views[r.view].mount(r);
    if (!sameView) window.scrollTo(0, 0);
  }
  function go(to) { const h = to.startsWith("#") ? to : "#/" + to.replace(/^\//, ""); if (location.hash === h) render(); else location.hash = h; }

  // ---------- charts (hand-built SVG) ----------
  const niceMax = (v) => { const p = Math.pow(10, Math.floor(Math.log10(v))); const n = v / p; return (n <= 1.2 ? 1.2 : n <= 1.5 ? 1.5 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 3 ? 3 : n <= 4 ? 4 : n <= 5 ? 5 : n <= 6 ? 6 : n <= 8 ? 8 : 10) * p; };
  function lineChart(host) {
    const W = Math.max(260, host.clientWidth), H = Math.max(140, host.clientHeight || 240);
    const data = D.weeks, n = data.length;
    const pad = { l: 44, r: 8, t: 10, b: 26 };
    const step = niceMax(Math.max(...data.map((d) => d.billed)) * 1.04 / 4), max = step * 4;
    const x = (i) => pad.l + (i * (W - pad.l - pad.r)) / (n - 1);
    const y = (v) => pad.t + (1 - v / max) * (H - pad.t - pad.b);
    let g = "";
    for (let k = 0; k <= 4; k++) {
      const v = (max * k) / 4, yy = y(v).toFixed(1);
      g += `<line class="gl" x1="${pad.l}" x2="${W - pad.r}" y1="${yy}" y2="${yy}"/><text class="ax" x="${pad.l - 8}" y="${yy}" dy="0.32em" text-anchor="end">${v ? "$" + Math.round(v / 1000) + "K" : "$0"}</text>`;
    }
    const every = W < 420 ? 3 : W < 640 ? 2 : 1;
    data.forEach((d, i) => { if ((n - 1 - i) % every === 0) g += `<text class="ax" x="${x(i).toFixed(1)}" y="${H - 6}" text-anchor="${i === 0 ? "start" : i === n - 1 ? "end" : "middle"}">${d.label}</text>`; });
    const pts = (k) => data.map((d, i) => x(i).toFixed(1) + "," + y(d[k]).toFixed(1)).join(" ");
    const area = `${pad.l},${y(0)} ${pts("billed")} ${x(n - 1)},${y(0)}`;
    host.innerHTML = `<svg class="chart" role="img" aria-label="Billed versus collected, last 12 weeks" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
      ${g}<polygon class="area s1" points="${area}"/>
      <polyline class="ln s2" points="${pts("collected")}"/><polyline class="ln s1" points="${pts("billed")}"/>
      <line class="guide" x1="0" x2="0" y1="${pad.t}" y2="${H - pad.b}" visibility="hidden"/>
      <circle class="pt s1" r="4" visibility="hidden"/><circle class="pt s2" r="4" visibility="hidden"/></svg>
      <div class="viz-tip" hidden></div>`;
    const svg = host.firstElementChild, tip = host.lastElementChild, guide = $(".guide", svg), p1 = $(".pt.s1", svg), p2 = $(".pt.s2", svg);
    function show(i) {
      const d = data[i], xx = x(i);
      [guide, p1, p2].forEach((e) => e.setAttribute("visibility", "visible"));
      guide.setAttribute("x1", xx); guide.setAttribute("x2", xx);
      p1.setAttribute("cx", xx); p1.setAttribute("cy", y(d.billed)); p2.setAttribute("cx", xx); p2.setAttribute("cy", y(d.collected));
      tip.innerHTML = `<b>Week of ${d.label}</b><span><i class="key s1"></i>Billed<em>${money(d.billed)}</em></span><span><i class="key s2"></i>Collected<em>${money(d.collected)}</em></span>`;
      tip.hidden = false;
      const tw = tip.offsetWidth; tip.style.left = Math.min(Math.max(xx - tw / 2, 0), W - tw) + "px"; tip.style.top = Math.max(0, y(d.billed) - tip.offsetHeight - 14) + "px";
    }
    svg.addEventListener("pointermove", (e) => { const r = svg.getBoundingClientRect(); const i = Math.round(((e.clientX - r.left - pad.l) / (W - pad.l - pad.r)) * (n - 1)); show(Math.min(n - 1, Math.max(0, i))); });
    svg.addEventListener("pointerleave", () => { tip.hidden = true; [guide, p1, p2].forEach((e) => e.setAttribute("visibility", "hidden")); });
  }
  function barChart(host) {
    const W = Math.max(240, host.clientWidth);
    const rows = D.crewHours.map((h) => ({ ...h, c: D.C[h.crew], cap: D.C[h.crew].members.length * 40 + 40 }));
    const labelW = W < 420 ? 84 : 128, pad = { r: 40, t: 4, b: 24 }, rowH = 40, bh = 14;
    const H = pad.t + rows.length * rowH + pad.b, max = 200;
    const x = (v) => labelW + (v / max) * (W - labelW - pad.r);
    let g = "";
    for (let v = 0; v <= max; v += 50) g += `<line class="gl" x1="${x(v).toFixed(1)}" x2="${x(v).toFixed(1)}" y1="${pad.t}" y2="${H - pad.b}"/><text class="ax" x="${x(v).toFixed(1)}" y="${H - 6}" text-anchor="middle">${v}h</text>`;
    let bars = "", labels = "";
    rows.forEach((r, i) => {
      const yc = pad.t + i * rowH + rowH / 2;
      labels += `<text class="lbl" x="0" y="${yc}" dy="0.32em">${esc(W < 420 ? r.c.short : r.c.name)}</text><text class="val" x="${(x(Math.max(r.hours, r.cap)) + 8).toFixed(1)}" y="${yc}" dy="0.32em">${r.hours}</text>`;
      bars += `<rect class="bar s${i % 2 ? 2 : 1}" data-i="${i}" x="${labelW}" y="${yc - bh / 2}" width="${(x(r.hours) - labelW).toFixed(1)}" height="${bh}" rx="3"/>`;
      g += `<line class="cap" x1="${x(r.cap).toFixed(1)}" x2="${x(r.cap).toFixed(1)}" y1="${yc - 11}" y2="${yc + 11}"/>`;
    });
    host.innerHTML = `<svg class="chart" role="img" aria-label="Hours logged by crew this week" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${g}${bars}${labels}</svg><div class="viz-tip" hidden></div>`;
    const tip = host.lastElementChild;
    $$("rect", host).forEach((b) => {
      b.addEventListener("pointerenter", () => {
        const r = rows[+b.dataset.i];
        tip.innerHTML = `<b>${esc(r.c.name)}</b><span>Logged<em>${r.hours} h</em></span><span>Capacity<em>${r.cap} h</em></span><span>Utilization<em>${Math.round((r.hours / r.cap) * 100)}%</em></span>`;
        tip.hidden = false; tip.style.left = Math.min(x(r.hours) - 20, W - tip.offsetWidth) + "px"; tip.style.top = (+b.getAttribute("y") + bh + 8) + "px";
      });
      b.addEventListener("pointerleave", () => { tip.hidden = true; });
    });
  }
  const vizRO = "ResizeObserver" in window ? new ResizeObserver((ents) => {
    for (const e of ents) {
      const el = e.target, w = Math.round(e.contentRect.width), h = Math.round(e.contentRect.height);
      if (el._wh === w + "x" + h) continue; el._wh = w + "x" + h;
      (el.dataset.viz === "line" ? lineChart : barChart)(el);
    }
  }) : null;
  function mountCharts(root) {
    $$("[data-viz]", root).forEach((el) => { (el.dataset.viz === "line" ? lineChart : barChart)(el); el._wh = el.clientWidth + "x" + el.clientHeight; if (vizRO) vizRO.observe(el); });
  }

  // ---------- views ----------
  const Views = {};
  const pageHead = (title, sub, actions) => `<div class="page-head"><div class="ph-text"><h1>${title}</h1>${sub ? `<p class="sub">${sub}</p>` : ""}</div>${actions ? `<div class="ph-actions">${actions}</div>` : ""}</div>`;

  Views.dashboard = {
    html() {
      const last4 = D.weeks.slice(-4), prev4 = D.weeks.slice(-8, -4);
      const billed = last4.reduce((a, w) => a + w.billed, 0), billedPrev = prev4.reduce((a, w) => a + w.billed, 0);
      const coll = last4.reduce((a, w) => a + w.collected, 0);
      const dBill = ((billed - billedPrev) / billedPrev) * 100;
      const active = D.jobs.filter((j) => ["scheduled", "progress"].includes(j.status)).length;
      const kpi = (label, icon, value, delta, up, note) => `<div class="card kpi" data-ui-animate>
          <div class="kpi-top"><span class="kpi-label">${label}</span><span class="kpi-icon">${I(icon)}</span></div>
          <p class="kpi-value num">${value}</p>
          <p class="kpi-foot"><span class="delta ${up ? "up" : "down"}">${I(up ? "trending-up" : "trending-down")}${delta}</span><span>${note}</span></p></div>`;
      const todayRows = D.today.map((t) => { const j = jobById(t.job); const c = D.C[t.crew]; return `<li><a class="today-row" href="#/jobs/${j.id}">
          <span class="tr-time num">${t.time}</span>
          <span class="tr-main"><span class="tr-title">${esc(j.name)}</span><span class="tr-sub">${esc(t.task)}</span></span>
          <span class="tr-crew">${crewDot(t.crew)}<span>${c.name}</span></span>
          <span class="tr-prog">${progress(t.progress, "Progress")}<span class="num">${t.progress}%</span></span></a></li>`; }).join("");
      const acts = D.activity.map((a) => `<li class="feed-item">${av(a.who)}<div class="feed-body"><p><b>${D.P[a.who].name}</b> ${a.what} <span class="feed-obj">${esc(a.obj)}</span></p><time>${a.ago}</time></div></li>`).join("");
      return pageHead("Operations overview", `${fmtLong(D.NOW)} · ${active} jobs scheduled or in progress`,
        `<div class="seg" role="group" aria-label="Range"><button type="button" aria-pressed="false">4W</button><button type="button" aria-pressed="true">12W</button><button type="button" aria-pressed="false">YTD</button></div>
         <button class="btn btn-secondary" type="button" data-act="export">${I("download")}<span>Export</span></button>`) +
        `<section class="kpi-row" aria-label="Key figures">
          ${kpi("Billed, last 4 weeks", "receipt", moneyK(billed), Math.abs(dBill).toFixed(1) + "%", dBill >= 0, "vs prior 4 weeks")}
          ${kpi("Collected", "landmark", moneyK(coll), Math.round((coll / billed) * 100) + "%", true, "of billed")}
          ${kpi("Open work orders", "clipboard-list", "64", "11 overdue", false, "3 more than last week")}
          ${kpi("Crew utilization", "gauge", "87%", "3 pts", true, "target 85%")}
        </section>
        <div class="dash-grid">
          <section class="card span-2" data-ui-animate>
            <div class="card-head"><div><h2>Billed vs collected</h2><p class="card-sub">Weekly, last 12 weeks</p></div>
              <div class="legend"><span><i class="key s1"></i>Billed</span><span><i class="key s2"></i>Collected</span></div></div>
            <div class="viz viz-line" data-viz="line"></div>
          </section>
          <section class="card" data-ui-animate>
            <div class="card-head"><div><h2>Hours by crew</h2><p class="card-sub">This week · tick marks capacity</p></div></div>
            <div class="viz viz-bar" data-viz="bar"></div>
            <dl class="mini-stats"><div><dt>Logged</dt><dd class="num">${D.crewHours.reduce((a, h) => a + h.hours, 0)} h</dd></div><div><dt>Capacity</dt><dd class="num">${D.crewHours.reduce((a, h) => a + D.C[h.crew].members.length * 40 + 40, 0)} h</dd></div><div><dt>Overtime</dt><dd class="num">26 h</dd></div></dl>
          </section>
          <section class="card span-2" data-ui-animate>
            <div class="card-head"><div><h2>Today's dispatch</h2><p class="card-sub">5 crews on site · 2 service calls unassigned</p></div><a class="link" href="#/schedule">Open schedule ${I("arrow-right")}</a></div>
            <ul class="today-list">${todayRows}</ul>
          </section>
          <section class="card" data-ui-animate>
            <div class="card-head"><div><h2>Activity</h2><p class="card-sub">Across all jobs</p></div></div>
            <ul class="feed">${acts}</ul>
          </section>
        </div>`;
    },
    mount() {
      mountCharts($("#main"));
      $$(".seg button", $("#main")).forEach((b) => b.addEventListener("click", () => { $$(".seg button", b.parentElement).forEach((x) => x.setAttribute("aria-pressed", String(x === b))); }));
    },
  };

  // ----- board -----
  const board = { showAllClosed: false, crew: "" };
  Views.board = {
    html() {
      const crewOpts = `<option value="">All crews</option>` + D.crews.map((c) => `<option value="${c.id}"${board.crew === c.id ? " selected" : ""}>${c.name}</option>`).join("");
      return pageHead("Board", `<span class="when-wide">Drag a card to another column to update its stage</span><span class="when-phone">Swipe between stages · tap a card for details</span>`,
        `<label class="select-wrap"><span class="sr-only">Crew</span><select class="select" id="board-crew">${crewOpts}</select>${I("chevron-down")}</label>`) +
        `<div class="board-steps" aria-hidden="true"><p class="bs-label"></p><div class="bs-bars">${D.STATUSES.map(() => "<span></span>").join("")}</div></div>
         <div class="board" id="board">${boardCols()}</div>`;
    },
    mount() {
      const el = $("#board");
      $("#board-crew").addEventListener("change", (e) => { board.crew = e.target.value; el.innerHTML = boardCols(); stepSync(); });
      el.addEventListener("click", (e) => {
        const more = e.target.closest("[data-more-closed]"); if (more) { board.showAllClosed = true; el.innerHTML = boardCols(); return; }
        const add = e.target.closest("[data-add-lead]"); if (add) { openModal("new-job"); return; }
        const card = e.target.closest(".kcard"); if (card && !card._dragged) go("#/jobs/" + card.dataset.id);
      });
      el.addEventListener("dragstart", (e) => {
        const card = e.target.closest(".kcard"); if (!card) return;
        e.dataTransfer.setData("text/plain", card.dataset.id); e.dataTransfer.effectAllowed = "move";
        requestAnimationFrame(() => card.classList.add("dragging")); el.classList.add("is-dragging");
      });
      el.addEventListener("dragend", (e) => { const c = e.target.closest(".kcard"); if (c) c.classList.remove("dragging"); el.classList.remove("is-dragging"); $$(".drop-target", el).forEach((x) => x.classList.remove("drop-target")); });
      el.addEventListener("dragover", (e) => { const body = e.target.closest(".col-body"); if (!body) return; e.preventDefault(); e.dataTransfer.dropEffect = "move"; $$(".drop-target", el).forEach((x) => x !== body && x.classList.remove("drop-target")); body.classList.add("drop-target"); });
      el.addEventListener("dragleave", (e) => { const body = e.target.closest(".col-body"); if (body && !body.contains(e.relatedTarget)) body.classList.remove("drop-target"); });
      el.addEventListener("drop", (e) => {
        const body = e.target.closest(".col-body"); if (!body) return; e.preventDefault();
        const id = e.dataTransfer.getData("text/plain"), j = jobById(id), to = body.dataset.status;
        if (!j || j.status === to) { body.classList.remove("drop-target"); return; }
        const from = j.status; moveJob(j, to, from);
      });
      el.addEventListener("scroll", stepSync, { passive: true });
      $$(".bs-bars span").forEach((s, i) => s.addEventListener("click", () => scrollToCol(i)));
      stepSync();
    },
  };
  function moveJob(j, to, from) {
    j.status = to; if (to === "invoiced" || to === "closed") j.progress = 100;
    const el = $("#board"); if (el) { el.innerHTML = boardCols(); stepSync(); }
    toast(`${j.id} moved to ${statusOf(to).label}`, { action: "Undo", onAction: () => { j.status = from; const b = $("#board"); if (b) { b.innerHTML = boardCols(); stepSync(); } } });
  }
  function scrollToCol(i) { const el = $("#board"); const col = el && el.children[i]; if (col) el.scrollTo({ left: col.offsetLeft - el.offsetLeft - parseFloat(getComputedStyle(el).paddingLeft || 0), behavior: "smooth" }); }
  function stepSync() {
    const el = $("#board"); if (!el) return;
    const cols = [...el.children]; if (!cols.length) return;
    const w = cols[0].offsetWidth + parseFloat(getComputedStyle(el).columnGap || 0);
    const i = Math.min(cols.length - 1, Math.max(0, Math.round(el.scrollLeft / w)));
    $$(".bs-bars span").forEach((s, k) => s.classList.toggle("on", k === i));
    const s = D.STATUSES[i], n = cols[i].dataset.count;
    const lab = $(".bs-label"); if (lab) lab.innerHTML = `<b>${s.label}</b><span>${n} ${n === "1" ? "job" : "jobs"} · ${i + 1} of ${cols.length}</span>`;
  }
  function boardCols() {
    return D.STATUSES.map((s) => {
      let list = D.jobs.filter((j) => j.status === s.id && (!board.crew || j.crew === board.crew));
      const total = list.length, sum = list.reduce((a, j) => a + j.value, 0);
      let more = "";
      if (s.id === "closed" && !board.showAllClosed && list.length > 4) { more = `<button type="button" class="btn btn-ghost col-more" data-more-closed>Show ${list.length - 4} more closed</button>`; list = list.slice(0, 4); }
      const cards = list.map((j) => {
        const od = isOverdue(j);
        return `<div class="kcard" draggable="true" data-id="${j.id}" tabindex="0">
          <div class="kc-top"><span class="kc-id num">${j.id}</span><span class="kc-trade">${j.trade}</span>${j.priority === "High" ? `<span class="kc-flag" data-tip="High priority">${I("flag")}</span>` : ""}</div>
          <p class="kc-title">${esc(j.name)}</p>
          <p class="kc-cust">${esc(j.customer)}</p>
          ${s.id === "progress" ? `<div class="kc-prog">${progress(j.progress, "Progress")}<span class="num">${j.progress}%</span></div>` : ""}
          <div class="kc-foot"><span class="kc-due${od ? " late" : ""}">${I(od ? "circle-alert" : "calendar")}${od ? "Overdue" : fmtDate(j.due)}</span><span class="kc-val num">${moneyK(j.value)}</span>${faces(j.techs, 2)}</div>
        </div>`;
      }).join("");
      const emptyState = !total ? empty("package", s.id === "parts" ? "Nothing waiting on parts" : "No jobs here", s.id === "parts" ? "Jobs move here when a purchase order is backordered. Drop a card to flag it." : "Drop a card here to move it.") : "";
      return `<section class="col" data-status="${s.id}" data-count="${total}" aria-label="${s.label}">
        <header class="col-head"><span class="col-dot ${s.cls}" aria-hidden="true"></span><h2>${s.label}</h2><span class="col-count num">${total}</span><span class="col-sum num">${total ? moneyK(sum) : ""}</span>
          ${s.id === "lead" ? `<button type="button" class="icon-btn sm" data-add-lead aria-label="Add lead" data-tip="Add lead">${I("plus")}</button>` : ""}</header>
        <div class="col-body" data-status="${s.id}">${cards}${emptyState}${more}</div></section>`;
    }).join("");
  }

  // ----- schedule -----
  const sched = { week: 0, day: 2, off: new Set() };
  const H0 = 7, H1 = 18;
  Views.schedule = {
    html() {
      const mon = new Date(today0); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7) + sched.week * 7);
      const days = [0, 1, 2, 3, 4].map((i) => { const d = new Date(mon); d.setDate(d.getDate() + i); return d; });
      const fri = days[4];
      const evs = D.weekEvents(sched.week).filter((e) => !sched.off.has(e.crew));
      const isToday = (i) => sched.week === 0 && i === 2;
      const chips = D.crews.map((c) => `<button type="button" class="crew-chip" data-crew="${c.id}" aria-pressed="${!sched.off.has(c.id)}">${crewDot(c.id)}${c.name}</button>`).join("");
      const hours = []; for (let h = H0; h < H1; h++) hours.push(h);
      const now = D.NOW.getHours() + D.NOW.getMinutes() / 60;
      const cols = days.map((d, i) => {
        const de = layoutDay(evs.filter((e) => e.day === i));
        return `<div class="cal-day${isToday(i) ? " today" : ""}" role="gridcell" aria-label="${fmtLong(d)}">
          ${de.map((e) => `<a class="event t${D.C[e.crew].tone}" href="#/jobs/${e.job}" style="--s:${e.start - H0};--l:${e.end - e.start};--lane:${e.lane};--lanes:${e.lanes}">
            <span class="ev-title">${esc(e.title)}</span><span class="ev-meta num">${hShort(e.start)}–${hShort(e.end)} · ${esc(e.where)}</span></a>`).join("")}
          ${isToday(i) ? `<div class="now-line" style="--s:${now - H0}"><span class="sr-only">Now</span></div>` : ""}</div>`;
      }).join("");
      const range = `${fmtDate(days[0])} – ${fmtDate(fri)}, ${fri.getFullYear()}`;
      const dayEvs = evs.filter((e) => e.day === sched.day).sort((a, b) => a.start - b.start || a.crew.localeCompare(b.crew));
      let agenda = "", nowPlaced = !isToday(sched.day);
      dayEvs.forEach((e) => {
        if (!nowPlaced && e.start > now) { agenda += `<li class="ag-now"><span class="num">${hhmm(now)}</span></li>`; nowPlaced = true; }
        const c = D.C[e.crew], j = jobById(e.job);
        agenda += `<li><a class="ag-item t${c.tone}" href="#/jobs/${e.job}"><span class="ag-time num"><b>${hhmm(e.start)}</b><span>${hhmm(e.end)}</span></span><span class="ag-body"><span class="ag-title">${esc(e.title)}</span><span class="ag-sub">${esc(j.name)}</span><span class="ag-meta">${crewDot(e.crew)}${c.name} · ${esc(e.where)}</span></span>${I("chevron-right", "ag-chev")}</a></li>`;
      });
      if (!nowPlaced) agenda += `<li class="ag-now"><span class="num">${hhmm(now)}</span></li>`;
      if (!dayEvs.length) agenda = `<li>${empty("calendar-x", "No visits scheduled", "Turn crews back on above, or pick another day.")}</li>`;
      return pageHead("Schedule", `Week of ${range}`,
        `<div class="week-nav"><button type="button" class="icon-btn" data-week="-1" aria-label="Previous week" data-tip="Previous week">${I("chevron-left")}</button><button type="button" class="btn btn-secondary" data-week="0">Today</button><button type="button" class="icon-btn" data-week="1" aria-label="Next week" data-tip="Next week">${I("chevron-right")}</button></div>`) +
        `<div class="crew-filter" role="group" aria-label="Crews">${chips}</div>
        <div class="day-strip" role="tablist" aria-label="Day">${days.map((d, i) => `<button type="button" role="tab" aria-selected="${i === sched.day}" data-day="${i}" class="daychip${isToday(i) ? " is-today" : ""}"><span>${d.toLocaleDateString("en-US", { weekday: "short" })}</span><b class="num">${d.getDate()}</b><i>${evs.filter((e) => e.day === i).length}</i></button>`).join("")}</div>
        <ol class="agenda">${agenda}</ol>
        <section class="card cal" data-ui-animate role="grid" aria-label="Week of ${range}">
          <div class="cal-head"><span></span>${days.map((d, i) => `<div class="cal-dh${isToday(i) ? " today" : ""}"><span>${d.toLocaleDateString("en-US", { weekday: "short" })}</span><b class="num">${d.getDate()}</b></div>`).join("")}</div>
          <div class="cal-body"><div class="cal-gutter">${hours.map((h) => `<span class="num">${hShort(h)} ${h < 12 ? "AM" : "PM"}</span>`).join("")}${sched.week === 0 ? `<span class="now-label num" style="--s:${now - H0}">${hShort(now)}</span>` : ""}</div>${cols}</div>
        </section>`;
    },
    mount() {
      const m = $("#main");
      $$("[data-week]", m).forEach((b) => b.addEventListener("click", () => { const v = +b.dataset.week; sched.week = v === 0 ? 0 : sched.week + v; if (v === 0) sched.day = 2; render(); }));
      $$(".crew-chip", m).forEach((b) => b.addEventListener("click", () => { const c = b.dataset.crew; if (sched.off.has(c)) sched.off.delete(c); else sched.off.add(c); render(); }));
      $$(".daychip", m).forEach((b) => b.addEventListener("click", () => { sched.day = +b.dataset.day; render(); }));
      const now = $(".cal .now-line"); if (now && !isPhone()) { const body = $(".cal-body"); body.scrollTop = 0; }
    },
  };
  function layoutDay(evs) {
    evs = evs.slice().sort((a, b) => a.start - b.start || b.end - a.end);
    const out = []; let cluster = [], laneEnds = [], clusterEnd = -1;
    const flush = () => { const n = laneEnds.length; cluster.forEach((e) => (e.lanes = n)); out.push(...cluster); cluster = []; laneEnds = []; };
    for (const e0 of evs) {
      const e = { ...e0 };
      if (e.start >= clusterEnd && cluster.length) flush();
      let lane = laneEnds.findIndex((end) => end <= e.start);
      if (lane < 0) { lane = laneEnds.length; laneEnds.push(e.end); } else laneEnds[lane] = e.end;
      e.lane = lane; cluster.push(e); clusterEnd = Math.max(clusterEnd, e.end);
    }
    if (cluster.length) flush();
    return out;
  }

  // ----- jobs table -----
  const jt = { q: "", status: "", trade: "", sort: "status", dir: 1, page: 0, sel: new Set(), loading: false };
  const PER = 10;
  function jobsFiltered() {
    const q = jt.q.trim().toLowerCase();
    let list = D.jobs.filter((j) => (!jt.status || j.status === jt.status) && (!jt.trade || j.trade === jt.trade) &&
      (!q || (j.name + " " + j.id + " " + j.customer).toLowerCase().includes(q)));
    const k = jt.sort, dir = jt.dir;
    list.sort((a, b) => { const va = k === "status" ? D.STATUSES.findIndex((s) => s.id === a.status) : a[k], vb = k === "status" ? D.STATUSES.findIndex((s) => s.id === b.status) : b[k]; return ((va > vb ? 1 : va < vb ? -1 : 0) || (a.due - b.due)) * dir; });
    return list;
  }
  Views.jobs = {
    html() {
      const total = D.jobs.reduce((a, j) => a + j.value, 0);
      const opt = (v, l, cur) => `<option value="${v}"${v === cur ? " selected" : ""}>${l}</option>`;
      return pageHead("Jobs", `${D.jobs.length} jobs · ${moneyK(total)} contract value`,
        `<button class="btn btn-secondary" type="button" data-act="export">${I("download")}<span>Export</span></button>`) +
        `<div class="toolbar">
          <label class="search-field">${I("search")}<span class="sr-only">Search jobs</span><input class="input" type="search" id="job-q" placeholder="Search by job, customer or ID" value="${esc(jt.q)}" autocomplete="off"></label>
          <label class="select-wrap"><span class="sr-only">Status</span><select class="select" id="job-status">${opt("", "All statuses", jt.status)}${D.STATUSES.map((s) => opt(s.id, s.label, jt.status)).join("")}</select>${I("chevron-down")}</label>
          <label class="select-wrap"><span class="sr-only">Trade</span><select class="select" id="job-trade">${opt("", "All trades", jt.trade)}${D.TRADES.map((t) => opt(t, t, jt.trade)).join("")}</select>${I("chevron-down")}</label>
        </div>
        <div id="jobs-body"></div>
        <div class="bulkbar" id="bulkbar" role="region" aria-label="Bulk actions" hidden></div>`;
    },
    mount() {
      const m = $("#main");
      let t;
      $("#job-q").addEventListener("input", (e) => { clearTimeout(t); t = setTimeout(() => { jt.q = e.target.value; jt.page = 0; loadJobs(); }, 180); });
      $("#job-status").addEventListener("change", (e) => { jt.status = e.target.value; jt.page = 0; loadJobs(); });
      $("#job-trade").addEventListener("change", (e) => { jt.trade = e.target.value; jt.page = 0; loadJobs(); });
      const body = $("#jobs-body");
      body.addEventListener("click", (e) => {
        const s = e.target.closest("[data-sort]");
        if (s) { const k = s.dataset.sort; if (jt.sort === k) jt.dir *= -1; else { jt.sort = k; jt.dir = k === "value" ? -1 : 1; } loadJobs(); return; }
        const p = e.target.closest("[data-page]");
        if (p && !p.disabled) { jt.page = +p.dataset.page; loadJobs(); return; }
        if (e.target.closest("[data-clear]")) { jt.q = ""; jt.status = ""; jt.trade = ""; $("#job-q").value = ""; $("#job-status").value = ""; $("#job-trade").value = ""; loadJobs(); return; }
        const row = e.target.closest("[data-row]");
        if (row && !e.target.closest("input,a,label,button")) go("#/jobs/" + row.dataset.row);
      });
      body.addEventListener("change", (e) => {
        const cb = e.target;
        if (cb.id === "sel-all") { const ids = pageRows().map((j) => j.id); ids.forEach((id) => (cb.checked ? jt.sel.add(id) : jt.sel.delete(id))); drawJobs(); return; }
        if (cb.dataset.sel) { if (cb.checked) jt.sel.add(cb.dataset.sel); else jt.sel.delete(cb.dataset.sel); drawJobs(); }
      });
      $("#bulkbar").addEventListener("click", (e) => {
        const b = e.target.closest("[data-bulk]"); if (!b) return;
        const n = jt.sel.size, act = b.dataset.bulk;
        if (act === "clear") { jt.sel.clear(); drawJobs(); }
        else if (act === "export") toast(`Exported ${n} ${n === 1 ? "job" : "jobs"} to CSV`);
        else if (act === "assign") openMenu(b, D.crews.map((c) => ({ label: c.name, sub: c.focus, html: crewDot(c.id), onClick: () => { jt.sel.forEach((id) => { const j = jobById(id); j.crew = c.id; j.techs = c.members.slice(0, 2); }); toast(`Assigned ${n} ${n === 1 ? "job" : "jobs"} to ${c.name}`); drawJobs(); } })), { title: `Assign ${n} ${n === 1 ? "job" : "jobs"}`, up: true });
        else if (act === "status") openMenu(b, D.STATUSES.map((s) => ({ label: s.label, html: `<span class="col-dot ${s.cls}"></span>`, onClick: () => { jt.sel.forEach((id) => (jobById(id).status = s.id)); toast(`Moved ${n} ${n === 1 ? "job" : "jobs"} to ${s.label}`); drawJobs(); } })), { title: "Change status", up: true });
      });
      drawJobs();
      void m;
    },
  };
  function pageRows() { const list = jobsFiltered(); const pages = Math.max(1, Math.ceil(list.length / PER)); if (jt.page >= pages) jt.page = pages - 1; return list.slice(jt.page * PER, jt.page * PER + PER); }
  function loadJobs() { jt.loading = true; drawJobs(); clearTimeout(loadJobs.t); loadJobs.t = setTimeout(() => { jt.loading = false; drawJobs(); }, 400); }
  function sortTh(k, label, cls) {
    const on = jt.sort === k;
    return `<th class="${cls || ""}" aria-sort="${on ? (jt.dir > 0 ? "ascending" : "descending") : "none"}"><button type="button" class="th-sort" data-sort="${k}">${label}${I(on ? (jt.dir > 0 ? "arrow-up" : "arrow-down") : "chevrons-up-down")}</button></th>`;
  }
  function drawJobs() {
    const body = $("#jobs-body"); if (!body) return;
    const list = jobsFiltered(), rows = pageRows(), pages = Math.max(1, Math.ceil(list.length / PER));
    const allOn = rows.length && rows.every((j) => jt.sel.has(j.id)), someOn = rows.some((j) => jt.sel.has(j.id));
    let tbody;
    if (jt.loading) tbody = Array.from({ length: PER }, (_, i) => `<tr class="skel-row"><td class="c-check"><span class="skel sq"></span></td><td><span class="skel" style="width:${62 + ((i * 37) % 30)}%"></span><span class="skel thin" style="width:30%"></span></td><td class="c-cust"><span class="skel" style="width:70%"></span></td><td class="c-trade"><span class="skel" style="width:50%"></span></td><td><span class="skel" style="width:76px;height:20px"></span></td><td class="c-crew"><span class="skel" style="width:52px;height:24px"></span></td><td><span class="skel" style="width:48px"></span></td><td class="r"><span class="skel" style="width:64px;margin-left:auto"></span></td></tr>`).join("");
    else if (!rows.length) tbody = `<tr class="empty-row"><td colspan="8">${empty("search-x", jt.q ? `No jobs match “${esc(jt.q)}”` : "No jobs match these filters", "Try a different job name, customer or job number, or clear the filters.", `<button type="button" class="btn btn-secondary" data-clear>Clear filters</button>`)}</td></tr>`;
    else tbody = rows.map((j) => {
      const od = isOverdue(j), on = jt.sel.has(j.id);
      return `<tr data-row="${j.id}"${on ? ' class="selected" aria-selected="true"' : ""}>
        <td class="c-check"><label class="check"><input type="checkbox" data-sel="${j.id}"${on ? " checked" : ""} aria-label="Select ${j.id}"><span class="check-box">${I("check")}</span></label></td>
        <td class="c-job"><a href="#/jobs/${j.id}" class="cell-title">${esc(j.name)}</a><span class="cell-sub num">${j.id} · ${j.po}</span></td>
        <td class="c-cust"><span class="cell-main">${esc(j.customer)}</span><span class="cell-sub">${esc(D.CU[j.customer].city)}</span></td>
        <td class="c-trade">${j.trade}</td>
        <td class="c-status">${badge(j.status)}</td>
        <td class="c-crew">${faces(j.techs, 3)}</td>
        <td class="c-due num${od ? " late" : ""}">${od ? `<span data-tip="Past due date">${I("circle-alert")}${fmtDate(j.due)}</span>` : fmtDate(j.due)}</td>
        <td class="c-val r num">${money(j.value)}</td></tr>`;
    }).join("");
    const cards = jt.loading ? Array.from({ length: 4 }, () => `<li class="job-card skel-card"><span class="skel" style="width:70%"></span><span class="skel thin" style="width:45%"></span><span class="skel" style="width:40%;height:20px"></span></li>`).join("")
      : !rows.length ? `<li class="jc-empty">${empty("search-x", jt.q ? `No jobs match “${esc(jt.q)}”` : "No jobs match these filters", "Try a different job name, customer or job number.", `<button type="button" class="btn btn-secondary" data-clear>Clear filters</button>`)}</li>`
      : rows.map((j) => { const od = isOverdue(j), on = jt.sel.has(j.id); return `<li class="job-card${on ? " selected" : ""}" data-row="${j.id}">
          <label class="check jc-check"><input type="checkbox" data-sel="${j.id}"${on ? " checked" : ""} aria-label="Select ${j.id}"><span class="check-box">${I("check")}</span></label>
          <div class="jc-main"><a href="#/jobs/${j.id}" class="cell-title">${esc(j.name)}</a><span class="cell-sub num">${j.id} · ${esc(j.customer)}</span>
          <div class="jc-meta">${badge(j.status)}<span class="jc-due num${od ? " late" : ""}">${I(od ? "circle-alert" : "calendar")}${od ? "Overdue · " : ""}${fmtDate(j.due)}</span><span class="jc-val num">${money(j.value)}</span></div></div></li>`; }).join("");
    const from = list.length ? jt.page * PER + 1 : 0, to = Math.min(list.length, jt.page * PER + PER);
    const pg = []; for (let i = 0; i < pages; i++) pg.push(`<button type="button" class="pg${i === jt.page ? " on" : ""}" data-page="${i}"${i === jt.page ? ' aria-current="page"' : ""} aria-label="Page ${i + 1}">${i + 1}</button>`);
    const pagerInner = `<span class="pager-info num">${list.length ? `${from}–${to} of ${list.length} jobs` : "0 jobs"}</span>
        <div class="pager-nav"><button type="button" class="icon-btn sm" data-page="${jt.page - 1}"${jt.page === 0 ? " disabled" : ""} aria-label="Previous page">${I("chevron-left")}</button>${pg.join("")}<button type="button" class="icon-btn sm" data-page="${jt.page + 1}"${jt.page >= pages - 1 ? " disabled" : ""} aria-label="Next page">${I("chevron-right")}</button></div>`;
    body.innerHTML = `<section class="card table-card" data-ui-animate><table class="table${jt.loading ? " is-loading" : ""}" aria-busy="${jt.loading}">
      <thead><tr><th class="c-check"><label class="check"><input type="checkbox" id="sel-all" aria-label="Select all on this page"${allOn ? " checked" : ""}><span class="check-box">${I(allOn || !someOn ? "check" : "minus")}</span></label></th>
        ${sortTh("name", "Job")}${sortTh("customer", "Customer", "c-cust")}<th class="c-trade">Trade</th>${sortTh("status", "Status")}<th class="c-crew">Crew</th>${sortTh("due", "Due")}${sortTh("value", "Value", "r")}</tr></thead>
      <tbody>${tbody}</tbody></table>
      <div class="pager">${pagerInner}</div></section>
      <ul class="job-cards">${cards}</ul>
      <div class="pager pager-phone">${pagerInner}</div>`;
    const sa = $("#sel-all"); if (sa) sa.indeterminate = !allOn && someOn;
    const bar = $("#bulkbar"), n = jt.sel.size;
    bar.hidden = !n; document.body.classList.toggle("has-bulk", !!n);
    bar.innerHTML = n ? `<span class="bb-count"><b class="num">${n}</b> selected</span>
      <button type="button" class="btn btn-ghost" data-bulk="assign">${I("user-plus")}<span>Assign</span></button>
      <button type="button" class="btn btn-ghost" data-bulk="status">${I("arrow-right-left")}<span>Change status</span></button>
      <button type="button" class="btn btn-ghost" data-bulk="export">${I("download")}<span>Export</span></button>
      <button type="button" class="icon-btn" data-bulk="clear" aria-label="Clear selection" data-tip="Clear selection">${I("x")}</button>` : "";
  }

  // ----- job detail -----
  const detail = { tab: "overview" };
  const MATS = {
    HVAC: [["Carrier 48FC 15-ton packaged RTU", 1, 38400, "Delivered"], ["Curb adapter, 48FC to existing curb", 1, 2150, "Delivered"], ["Economizer kit w/ enthalpy sensor", 1, 1280, "Delivered"], ["1-1/4\" black iron gas pipe, 21 ft", 4, 96, "Delivered"], ["Honeywell T7350 programmable stat", 1, 412, "Ordered"], ["MERV 13 filters 20x25x2", 12, 18, "Backordered"]],
    Plumbing: [["A.O. Smith BTH-199 water heater", 2, 9850, "Delivered"], ["2\" Type L copper, 20 ft", 6, 182, "Delivered"], ["Watts LF009 backflow preventer", 1, 1340, "Ordered"], ["Thermostatic mixing valve", 1, 865, "Delivered"], ["Pipe insulation 1-1/2\", 6 ft", 14, 9, "Delivered"]],
    Boiler: [["Lochinvar FTXL 850 MBH boiler", 2, 31200, "Delivered"], ["Taco 2400 circulator", 4, 1180, "Delivered"], ["Zone valve, 2\" motorized", 8, 640, "Backordered"], ["Stainless flue kit, 8\"", 2, 2240, "Ordered"], ["Glycol, 55 gal drum", 2, 780, "Delivered"]],
    Controls: [["Distech ECY VAV controller", 18, 515, "Delivered"], ["Space temp sensor w/ setpoint", 18, 88, "Delivered"], ["BACnet router", 1, 1260, "Delivered"], ["18/4 plenum cable, 1000 ft", 3, 310, "Ordered"]],
    Refrigeration: [["Copeland ZS38 scroll compressor", 1, 4120, "Delivered"], ["Filter drier, 7/8\"", 2, 64, "Delivered"], ["R-448A refrigerant, 25 lb", 2, 395, "Ordered"], ["Pressure control, dual", 1, 182, "Delivered"]],
  };
  const TASKS = ["Pull mechanical permit", "Confirm crane and street closure", "Lock out and disconnect existing unit", "Set new unit and seal curb", "Reconnect gas, power and condensate", "Startup and combustion test", "Air balance report", "Owner training and closeout docs"];
  function detailData(j) {
    const r = D.prng(parseInt(j.id.slice(2), 10));
    const done = Math.round((j.progress / 100) * TASKS.length);
    const tasks = TASKS.map((t, i) => ({ t, done: i < done, who: [j.pm, ...j.techs][i % (j.techs.length + 1)], due: new Date(j.start.getTime() + i * 2 * 864e5) }));
    const mats = (MATS[j.trade] || MATS.HVAC).map(([n, q, c, st]) => ({ n, q, c, st }));
    const billedPct = j.status === "closed" || j.status === "invoiced" ? 1 : Math.min(0.9, j.progress / 100);
    const inv = [];
    if (billedPct > 0) { inv.push({ id: "INV-" + (2240 + Math.floor(r() * 50)), date: new Date(j.start.getTime() + 7 * 864e5), amt: Math.round(j.value * Math.min(0.4, billedPct)), st: "Paid" }); }
    if (billedPct > 0.4) inv.push({ id: "INV-" + (2290 + Math.floor(r() * 9)), date: new Date(D.NOW.getTime() - 6 * 864e5), amt: Math.round(j.value * (billedPct - 0.4)), st: j.status === "closed" ? "Paid" : "Sent" });
    const cos = [{ id: "CO-" + (11 + Math.floor(r() * 6)), t: j.trade === "Boiler" ? "Add zone valves on 2nd floor loop" : "Replace corroded curb flashing", amt: 2000 + Math.round(r() * 80) * 100, st: "Approved" }, { id: "CO-" + (18 + Math.floor(r() * 4)), t: "After-hours crane lift premium", amt: 1850, st: "Pending" }];
    const files = [["Signed proposal.pdf", "pdf", "412 KB", j.pm], ["Mechanical permit " + "BLD-26-0" + (4400 + Math.floor(r() * 90)) + ".pdf", "pdf", "188 KB", "gw"], ["Roof plan markup.pdf", "pdf", "2.4 MB", j.pm], ["Site photos, " + fmtDate(D.NOW) + ".zip", "zip", "18.6 MB", j.techs[0]], ["Equipment submittal.pdf", "pdf", "6.1 MB", j.pm], ["Startup checklist.xlsx", "xlsx", "64 KB", j.techs[1] || j.techs[0]]];
    return { tasks, mats, inv, cos, files };
  }
  const comments = {};
  function commentsFor(j) {
    if (!comments[j.id]) comments[j.id] = [
      { who: j.pm, t: "Mon 4:12 PM", text: `Crane is confirmed for ${fmtDate(j.start)}. ${j.contact} asked us to keep the north entrance clear until 10 AM.` },
      { who: j.techs[0], t: "Tue 7:05 AM", text: "Old unit disconnected and capped. Found some rust on the curb flashing; photos are in Files. Probably a change order." },
      { who: "dh", t: "Tue 9:30 AM", text: `@${D.P[j.pm].name.split(" ")[0]} send the flashing CO before we close the roof. Customer already verbally approved.` },
    ];
    return comments[j.id];
  }
  const commentHTML = (c) => `<li class="comment">${av(c.who)}<div class="cm-body"><p class="cm-head"><b>${D.P[c.who].name}</b><time>${c.t}</time></p><p>${esc(c.text)}</p></div></li>`;
  Views.job = {
    html(r) {
      const j = jobById(r.id);
      if (!j) return `<div class="card">${empty("search-x", "Job not found", `There is no job with number ${esc(r.id)}.`, `<a class="btn btn-secondary" href="#/jobs">Back to jobs</a>`)}</div>`;
      const dd = detailData(j), crew = D.C[j.crew];
      const billed = dd.inv.reduce((a, i) => a + i.amt, 0), cost = Math.round(j.value * (j.progress / 100) * 0.71);
      const tabs = [["overview", "Overview"], ["tasks", "Tasks", dd.tasks.filter((t) => !t.done).length], ["materials", "Materials", dd.mats.length], ["invoices", "Invoices", dd.inv.length], ["files", "Files", dd.files.length]];
      return `<div class="detail-head">
          <div class="dh-text"><p class="dh-kicker num">${j.id} · ${j.trade} · ${j.priority} priority</p>
            <div class="dh-title"><h1>${esc(j.name)}</h1>${badge(j.status)}</div>
            <ul class="dh-meta"><li>${I("building-2")}${esc(j.customer)}</li><li>${I("map-pin")}${esc(j.site)}</li><li>${I("calendar")}${fmtDate(j.start)} – ${fmtDate(j.due)}</li><li>${I("user")}PM ${D.P[j.pm].name}</li></ul></div>
          <div class="dh-actions"><button type="button" class="btn btn-secondary" data-act="log-time">${I("clock")}<span>Log time</span></button>
            <button type="button" class="btn btn-secondary" data-act="job-actions" aria-haspopup="menu">Actions${I("chevron-down")}</button>
            <button type="button" class="btn btn-primary" data-act="invoice">${I("receipt")}<span>Create invoice</span></button></div>
        </div>
        <section class="card stat-strip" data-ui-animate>
          <div class="stat"><span class="stat-label">Contract value</span><b class="num">${money(j.value)}</b><span class="stat-sub">incl. ${dd.cos.filter((c) => c.st === "Approved").length} approved change order</span></div>
          <div class="stat"><span class="stat-label">Billed to date</span><b class="num">${money(billed)}</b><span class="stat-sub num">${Math.round((billed / j.value) * 100)}% of contract</span></div>
          <div class="stat"><span class="stat-label">Cost to date</span><b class="num">${money(cost)}</b><span class="stat-sub num">Margin ${j.progress ? "29.0" : "—"}%</span></div>
          <div class="stat"><span class="stat-label">Complete</span><b class="num">${j.progress}%</b>${progress(j.progress, "Job progress")}</div>
        </section>
        <div class="detail-grid">
          <div class="detail-main">
            <div class="tabs" role="tablist" aria-label="Job sections">${tabs.map(([k, l, n]) => `<button type="button" role="tab" id="tab-${k}" aria-controls="panel" aria-selected="${detail.tab === k}" data-tab="${k}">${l}${n !== undefined ? `<span class="tab-count num">${n}</span>` : ""}</button>`).join("")}</div>
            <div class="card tab-panel" id="panel" role="tabpanel" aria-labelledby="tab-${detail.tab}" data-ui-animate>${tabPanel(j, dd)}</div>
          </div>
          <aside class="detail-side">
            <section class="card" data-ui-animate><h2 class="side-h">Details</h2>
              <dl class="kv"><dt>Site contact</dt><dd>${esc(j.contact)}<span class="cell-sub">(612) 555-01${String(parseInt(j.id.slice(2)) % 90 + 10)}</span></dd>
              <dt>Crew</dt><dd><span class="kv-crew">${crewDot(j.crew)}${crew.name}</span>${faces(crew.members, 4)}</dd>
              <dt>Customer PO</dt><dd class="num">${j.po}</dd>
              <dt>Permit</dt><dd><span class="badge ok">Issued</span><span class="cell-sub num">BLD-26-04417 · exp. Feb 14</span></dd>
              <dt>Inspection</dt><dd><span class="badge warn">Requested</span><span class="cell-sub">Rough-in · City of ${esc(D.CU[j.customer].city)}</span></dd></dl></section>
            <section class="card comments-card" data-ui-animate><h2 class="side-h">Comments <span class="tab-count num" id="cm-count">${commentsFor(j).length}</span></h2>
              <ul class="comments" id="comments">${commentsFor(j).map(commentHTML).join("")}</ul>
              <form class="composer-mini" id="cm-form"><label class="sr-only" for="cm-text">Add a comment</label><textarea class="input" id="cm-text" rows="2" placeholder="Add a comment. Use @ to mention someone."></textarea>
                <div class="cm-actions"><button type="button" class="icon-btn sm" aria-label="Attach file" data-tip="Attach file">${I("paperclip")}</button><button type="submit" class="btn btn-primary sm">Comment</button></div></form></section>
          </aside>
        </div>`;
    },
    mount(r) {
      const j = jobById(r.id); if (!j) return;
      const dd = detailData(j);
      const tl = $(".tabs");
      tl.addEventListener("click", (e) => { const b = e.target.closest("[role=tab]"); if (b) selectTab(b.dataset.tab); });
      tl.addEventListener("keydown", (e) => {
        if (!["ArrowRight", "ArrowLeft"].includes(e.key)) return;
        const ts = $$("[role=tab]", tl), i = ts.findIndex((t) => t.getAttribute("aria-selected") === "true");
        const n = ts[(i + (e.key === "ArrowRight" ? 1 : -1) + ts.length) % ts.length]; selectTab(n.dataset.tab); n.focus();
      });
      function selectTab(k) {
        detail.tab = k;
        $$("[role=tab]", tl).forEach((t) => t.setAttribute("aria-selected", String(t.dataset.tab === k)));
        const p = $("#panel"); p.setAttribute("aria-labelledby", "tab-" + k); p.innerHTML = tabPanel(j, dd);
      }
      $("#panel").addEventListener("change", (e) => {
        const cb = e.target.closest("[data-task]"); if (!cb) return;
        dd.tasks[+cb.dataset.task].done = cb.checked; cb.closest(".task").classList.toggle("done", cb.checked);
      });
      $("#cm-form").addEventListener("submit", (e) => {
        e.preventDefault(); const ta = $("#cm-text"), v = ta.value.trim(); if (!v) { ta.focus(); return; }
        const c = { who: "dh", t: "Just now", text: v }; commentsFor(j).push(c);
        $("#comments").insertAdjacentHTML("beforeend", commentHTML(c)); $("#cm-count").textContent = commentsFor(j).length; ta.value = ""; toast("Comment posted");
      });
    },
  };
  function tabPanel(j, dd) {
    const t = detail.tab;
    if (t === "overview") {
      const ms = [["Proposal signed", true], ["Submittals approved", true], ["Permit issued", true], ["Equipment delivered", j.progress > 20], ["Install", j.progress >= 100, j.progress > 20 && j.progress < 100], ["Startup and balance", j.progress >= 100], ["Final inspection", j.status === "closed"]];
      const bud = [["Labor", 0.62, 0.71], ["Equipment", 0.81, 0.78], ["Materials", 0.55, 0.49], ["Subcontract (crane, electrical)", 0.4, 0.33]];
      return `<div class="ov-grid"><div><h3 class="panel-h">Scope</h3><p class="prose">Remove the existing ${j.trade === "HVAC" ? "15-ton rooftop unit (RTU-2) serving the lobby and exam rooms 101–112" : "equipment serving the main mechanical room"} and install new high-efficiency equipment on the existing structure. Includes gas and electrical reconnection, controls integration with the building automation system, startup, test and balance, and owner training. Work in occupied areas is limited to 6:00 AM–10:00 AM.</p>
        <h3 class="panel-h">Budget vs actual</h3><ul class="budget">${bud.map(([n, used, prog]) => `<li><div class="bud-row"><span>${n}</span><span class="num">${Math.round(used * 100)}% used</span></div>${progress(Math.round(used * 100), n)}<span class="bud-note num">${Math.round(prog * 100)}% of work complete</span></li>`).join("")}</ul></div>
        <div><h3 class="panel-h">Milestones</h3><ol class="milestones">${ms.map(([n, done, cur]) => `<li class="${done ? "done" : cur ? "current" : ""}"><span class="ms-dot">${done ? I("check") : ""}</span><span>${n}</span>${cur ? `<span class="badge info">Today</span>` : ""}</li>`).join("")}</ol></div></div>`;
    }
    if (t === "tasks") return `<div class="panel-bar"><h3 class="panel-h">Tasks</h3><span class="muted num">${dd.tasks.filter((x) => x.done).length} of ${dd.tasks.length} complete</span></div><ul class="tasks">${dd.tasks.map((x, i) => `<li class="task${x.done ? " done" : ""}"><label class="check"><input type="checkbox" data-task="${i}"${x.done ? " checked" : ""}><span class="check-box">${I("check")}</span><span class="task-t">${x.t}</span></label><span class="task-due num">${fmtDate(x.due)}</span>${av(x.who, "sm")}</li>`).join("")}</ul>`;
    if (t === "materials") { const tot = dd.mats.reduce((a, m) => a + m.q * m.c, 0); const cls = { Delivered: "ok", Ordered: "info", Backordered: "warn" };
      return `<div class="panel-bar"><h3 class="panel-h">Materials</h3><span class="muted num">${money(tot)} total</span></div><div class="table-scroll"><table class="table compact"><thead><tr><th>Item</th><th class="r">Qty</th><th class="r c-hide">Unit cost</th><th class="r">Total</th><th>Status</th></tr></thead><tbody>${dd.mats.map((m) => `<tr><td>${esc(m.n)}</td><td class="r num">${m.q}</td><td class="r num c-hide">${money(m.c)}</td><td class="r num">${money(m.q * m.c)}</td><td><span class="badge ${cls[m.st]}">${m.st}</span></td></tr>`).join("")}</tbody></table></div>`; }
    if (t === "invoices") { const cls = { Paid: "ok", Sent: "info", Draft: "", Approved: "ok", Pending: "warn" };
      return `<div class="panel-bar"><h3 class="panel-h">Invoices</h3></div>${dd.inv.length ? `<div class="table-scroll"><table class="table compact"><thead><tr><th>Invoice</th><th>Date</th><th class="r">Amount</th><th>Status</th></tr></thead><tbody>${dd.inv.map((i) => `<tr><td class="num">${i.id}</td><td class="num">${fmtDate(i.date)}</td><td class="r num">${money(i.amt)}</td><td><span class="badge ${cls[i.st]}">${i.st}</span></td></tr>`).join("")}</tbody></table></div>` : empty("receipt", "No invoices yet", "Create the first progress invoice once work starts.")}
        <div class="panel-bar"><h3 class="panel-h">Change orders</h3></div><div class="table-scroll"><table class="table compact"><thead><tr><th>CO</th><th>Description</th><th class="r">Amount</th><th>Status</th></tr></thead><tbody>${dd.cos.map((c) => `<tr><td class="num">${c.id}</td><td>${esc(c.t)}</td><td class="r num">${money(c.amt)}</td><td><span class="badge ${cls[c.st]}">${c.st}</span></td></tr>`).join("")}</tbody></table></div>`; }
    const fi = { pdf: "file-text", zip: "file-archive", xlsx: "file-spreadsheet" };
    return `<div class="panel-bar"><h3 class="panel-h">Files</h3><button type="button" class="btn btn-secondary sm" data-act="upload">${I("upload")}<span>Upload</span></button></div><ul class="files">${dd.files.map(([n, k, s, who]) => `<li><span class="file-icon">${I(fi[k])}</span><span class="file-main"><span class="file-name">${esc(n)}</span><span class="cell-sub num">${s} · ${D.P[who].name}</span></span><button type="button" class="icon-btn sm" aria-label="Download ${esc(n)}" data-tip="Download">${I("download")}</button></li>`).join("")}</ul>`;
  }

  // ----- settings -----
  const settingsInit = { company: "Halvorsen Mechanical, Inc.", license: "PC-061442", email: "billing@halvorsen-mech", phone: "(612) 555-0148", address: "2915 Lyndale Ave N\nMinneapolis, MN 55411", tz: "America/Chicago", fy: "2027-01-01", terms: "net30" };
  let settings = { ...settingsInit }, attempted = true, droppedFiles = [{ name: "halvorsen-logo.svg", size: 14200 }];
  const emailOK = (v) => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v.trim());
  const phoneOK = (v) => v.replace(/\D/g, "").length === 10;
  function fieldState(k) {
    if (!attempted) return null;
    if (k === "company") return settings.company.trim() ? null : { err: "Company name is required." };
    if (k === "email") return emailOK(settings.email) ? { ok: "Invoices will be sent from this address." } : { err: "Enter a full email address, like billing@halvorsen.example." };
    if (k === "phone") return phoneOK(settings.phone) ? { ok: "Looks good." } : { err: "Enter a 10-digit phone number." };
    return null;
  }
  const fmtSize = (b) => (b > 1e6 ? (b / 1e6).toFixed(1) + " MB" : Math.max(1, Math.round(b / 1000)) + " KB");
  Views.settings = {
    html() {
      const f = (k, label, type, opts = {}) => {
        const st = fieldState(k), id = "f-" + k;
        const msg = st && st.err ? `<p class="field-msg err" id="${id}-msg">${I("circle-alert")}${st.err}</p>` : st && st.ok ? `<p class="field-msg ok" id="${id}-msg">${I("circle-check")}${st.ok}</p>` : opts.help ? `<p class="field-help" id="${id}-msg">${opts.help}</p>` : "";
        const cls = st && st.err ? " is-error" : st && st.ok ? " is-ok" : "";
        const aria = `${st && st.err ? ' aria-invalid="true"' : ""}${msg ? ` aria-describedby="${id}-msg"` : ""}`;
        const ctl = type === "textarea" ? `<textarea class="input" id="${id}" data-k="${k}" rows="3"${aria}>${esc(settings[k])}</textarea>`
          : type === "select" ? `<span class="select-wrap block"><select class="select" id="${id}" data-k="${k}"${aria}>${opts.options.map(([v, l]) => `<option value="${v}"${settings[k] === v ? " selected" : ""}>${l}</option>`).join("")}</select>${I("chevron-down")}</span>`
          : `<input class="input" id="${id}" data-k="${k}" type="${type}" value="${esc(settings[k])}"${opts.ac ? ` autocomplete="${opts.ac}"` : ""}${aria}>`;
        return `<div class="field${cls}${opts.wide ? " wide" : ""}"><label for="${id}">${label}${opts.req ? `<span class="req" aria-hidden="true">*</span>` : ""}</label>${ctl}${msg}</div>`;
      };
      const tog = (id, label, desc, on) => `<li class="toggle-row"><div><p class="tr-label" id="${id}-l">${label}</p><p class="field-help">${desc}</p></div><label class="switch"><input type="checkbox" role="switch" id="${id}" aria-labelledby="${id}-l"${on ? " checked" : ""}><span class="switch-track"><span class="switch-thumb"></span></span></label></li>`;
      const radio = (v, label, desc) => `<label class="radio-row"><input type="radio" name="terms" value="${v}"${settings.terms === v ? " checked" : ""}><span class="radio-dot"></span><span><span class="tr-label">${label}</span><span class="field-help">${desc}</span></span></label>`;
      const cb = (label, on) => `<label class="check check-row"><input type="checkbox"${on ? " checked" : ""}><span class="check-box">${I("check")}</span><span>${label}</span></label>`;
      const errs = ["company", "email", "phone"].filter((k) => { const s = fieldState(k); return s && s.err; }).length;
      const sec = (id, title, desc, body) => `<section class="card form-card" id="${id}" data-ui-animate><div class="fc-head"><h2>${title}</h2><p class="card-sub">${desc}</p></div><div class="fc-body">${body}</div></section>`;
      return pageHead("Settings", "Company profile and defaults for everyone at Halvorsen Mechanical") +
        `<div class="settings-layout"><nav class="subnav" aria-label="Settings sections">${[["s-company", "Company profile", "building-2"], ["s-notify", "Notifications", "bell"], ["s-billing", "Billing defaults", "receipt"], ["s-brand", "Branding", "image"]].map(([h, l, ic], i) => `<a href="#/settings" data-jump="${h}"${i === 0 ? ' class="on"' : ""}>${I(ic)}${l}</a>`).join("")}</nav>
        <form class="settings-form" id="settings-form" novalidate>
          ${errs ? `<div class="callout risk" role="alert">${I("circle-alert")}<div><b>${errs === 1 ? "1 field needs" : errs + " fields need"} attention</b><p>Fix the highlighted ${errs === 1 ? "field" : "fields"} below, then save again.</p></div></div>` : ""}
          ${sec("s-company", "Company profile", "Shown on work orders, invoices and customer emails.", `<div class="form-grid">
            ${f("company", "Company name", "text", { req: true, ac: "organization" })}
            ${f("license", "Contractor license number", "text", { help: "Minnesota DLI license, printed on every work order." })}
            ${f("email", "Billing email", "email", { req: true, ac: "email" })}
            ${f("phone", "Office phone", "tel", { req: true, ac: "tel" })}
            ${f("address", "Mailing address", "textarea", { wide: true })}
            ${f("tz", "Time zone", "select", { options: [["America/Chicago", "Central Time (Chicago)"], ["America/Denver", "Mountain Time (Denver)"], ["America/New_York", "Eastern Time (New York)"]] })}
            ${f("fy", "Fiscal year starts", "date", { help: "Used for year-to-date reports." })}</div>`)}
          ${sec("s-notify", "Notifications", "Emails and alerts sent to you. Crews set their own in the mobile app.", `<ul class="toggle-list">
            ${tog("n-daily", "Daily dispatch summary", "Email at 6:00 AM with every crew's assignments for the day.", true)}
            ${tog("n-overdue", "Overdue invoice alerts", "When an invoice passes its due date by 7 days.", true)}
            ${tog("n-permit", "Permit expiration reminders", "14 and 5 days before a permit on an active job expires.", true)}
            ${tog("n-msg", "Customer replies", "When a customer answers in Messages.", false)}</ul>`)}
          ${sec("s-billing", "Billing defaults", "Applied to new invoices. You can change them per invoice.", `<fieldset class="fieldset"><legend>Payment terms</legend><div class="radio-group">
            ${radio("receipt", "Due on receipt", "Service calls and small jobs.")}${radio("net15", "Net 15", "Payment due 15 days after the invoice date.")}${radio("net30", "Net 30", "Standard for commercial accounts.")}${radio("net45", "Net 45", "Schools and public agencies.")}</div></fieldset>
            <fieldset class="fieldset"><legend>Include on invoices</legend><div class="check-group">${cb("Itemized labor hours", true)}${cb("Material line items", true)}${cb("Job site photos", false)}${cb("Technician signature", true)}</div></fieldset>`)}
          ${sec("s-brand", "Branding", "Your logo appears on invoices, proposals and the customer portal.", `<div class="dropzone" id="dropzone" tabindex="0" role="button" aria-label="Upload logo: drop a file or press Enter to browse">
            <span class="dz-icon">${I("cloud-upload")}</span><p class="dz-title">Drop your logo here, or <span class="link">browse</span></p><p class="field-help">SVG, PNG or JPG, up to 2 MB. Shown at 160 × 48 px.</p><input type="file" id="dz-input" accept=".svg,.png,.jpg,.jpeg" multiple hidden></div>
            <ul class="dz-files" id="dz-files">${dzFiles()}</ul>`)}
          <div class="form-actions"><p class="fa-note">${I("info")}Changes apply to new documents only.</p><button type="button" class="btn btn-secondary" data-act="settings-cancel">Cancel</button><button type="submit" class="btn btn-primary">Save changes</button></div>
        </form></div>`;
    },
    mount() {
      const form = $("#settings-form");
      form.addEventListener("input", (e) => {
        const k = e.target.dataset.k; if (!k) return; settings[k] = e.target.value;
        if (["email", "phone", "company"].includes(k) && attempted) refreshField(k);
      });
      form.addEventListener("change", (e) => { if (e.target.name === "terms") settings.terms = e.target.value; const k = e.target.dataset.k; if (k) settings[k] = e.target.value; });
      form.addEventListener("submit", (e) => {
        e.preventDefault(); attempted = true;
        const bad = ["company", "email", "phone"].filter((k) => { const s = fieldState(k); return s && s.err; });
        render();
        if (bad.length) { const el = $("#f-" + bad[0]); if (el) { el.focus(); el.scrollIntoView({ block: "center" }); } toast("Fix the highlighted fields before saving", { tone: "risk" }); }
        else { toast("Settings saved"); }
      });
      $("[data-act=settings-cancel]").addEventListener("click", () => { settings = { ...settingsInit }; attempted = false; render(); toast("Changes discarded"); });
      $$(".subnav a").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); $$(".subnav a").forEach((x) => x.classList.toggle("on", x === a)); const t = $("#" + a.dataset.jump); if (t) t.scrollIntoView({ behavior: "smooth", block: "start" }); }));
      const dz = $("#dropzone"), inp = $("#dz-input");
      ["dragenter", "dragover"].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add("drag-over"); }));
      dz.addEventListener("dragleave", (e) => { if (!dz.contains(e.relatedTarget)) dz.classList.remove("drag-over"); });
      dz.addEventListener("drop", (e) => { e.preventDefault(); dz.classList.remove("drag-over"); addFiles(e.dataTransfer.files); });
      dz.addEventListener("click", () => inp.click());
      dz.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); inp.click(); } });
      inp.addEventListener("change", () => addFiles(inp.files));
      $("#dz-files").addEventListener("click", (e) => { const b = e.target.closest("[data-rm]"); if (!b) return; droppedFiles.splice(+b.dataset.rm, 1); $("#dz-files").innerHTML = dzFiles(); });
    },
  };
  function dzFiles() { return droppedFiles.map((f, i) => `<li>${I("file-image")}<span class="file-name">${esc(f.name)}</span><span class="cell-sub num">${fmtSize(f.size)}</span><button type="button" class="icon-btn sm" data-rm="${i}" aria-label="Remove ${esc(f.name)}">${I("x")}</button></li>`).join(""); }
  function addFiles(list) { [...(list || [])].forEach((f) => droppedFiles.push({ name: f.name, size: f.size })); const ul = $("#dz-files"); if (ul) ul.innerHTML = dzFiles(); if (list && list.length) toast(`${list.length} ${list.length === 1 ? "file" : "files"} added`); }
  function refreshField(k) {
    const el = $("#f-" + k); if (!el) return; const field = el.closest(".field"), st = fieldState(k);
    field.classList.toggle("is-error", !!(st && st.err)); field.classList.toggle("is-ok", !!(st && st.ok));
    if (st && st.err) el.setAttribute("aria-invalid", "true"); else el.removeAttribute("aria-invalid");
    let m = $("#f-" + k + "-msg"); if (!m) { m = document.createElement("p"); m.id = "f-" + k + "-msg"; field.appendChild(m); el.setAttribute("aria-describedby", m.id); }
    m.className = st && st.err ? "field-msg err" : st && st.ok ? "field-msg ok" : "field-help";
    m.innerHTML = st ? I(st.err ? "circle-alert" : "circle-check") + (st.err || st.ok) : "";
  }

  // ----- messages -----
  function convAvatar(c) {
    if (c.kind === "crew") return `<span class="avatar t${D.C[c.crew].tone} crew-av">${I("users")}</span>`;
    if (c.kind === "person") return av(c.who);
    return `<span class="avatar t5">${c.name.split(" ").map((w) => w[0]).join("")}</span>`;
  }
  Views.messages = {
    html(r) {
      const cur = D.conversations.find((c) => c.id === r.id) || D.conversations[0];
      const list = D.conversations.map((c) => `<li><a class="convo${c.id === cur.id ? " on" : ""}" href="#/messages/${c.id}"${c.id === cur.id ? ' aria-current="true"' : ""}>${convAvatar(c)}<span class="cv-main"><span class="cv-top"><b>${esc(c.name)}</b><time class="num">${c.ago}</time></span><span class="cv-bottom"><span class="cv-last">${esc(c.last)}</span>${c.unread ? `<span class="badge info count num">${c.unread}</span>` : ""}</span></span></a></li>`).join("");
      const sub = cur.kind === "crew" ? D.C[cur.crew].members.map((m) => D.P[m].name.split(" ")[0]).join(", ") + " and you" : cur.kind === "customer" ? cur.org + " · Customer" : D.P[cur.who].role;
      const msgs = cur.messages.map((m, i) => {
        const mine = m.who === "dh", prev = cur.messages[i - 1], grouped = prev && prev.who === m.who;
        const name = m.who === "x" ? cur.name : D.P[m.who].name;
        const face = m.who === "x" ? `<span class="avatar t5 sm">${cur.name.split(" ").map((w) => w[0]).join("")}</span>` : av(m.who, "sm");
        return `<li class="msg${mine ? " mine" : ""}${grouped ? " grouped" : ""}">${mine ? "" : grouped ? `<span class="msg-spacer"></span>` : face}<div class="msg-col">${!mine && !grouped ? `<p class="msg-name">${esc(name)}<time>${m.t}</time></p>` : ""}<div class="bubble">${esc(m.text)}${m.attach ? `<span class="attach">${I("image")}${esc(m.attach)}<span class="num">2.1 MB</span></span>` : ""}</div>${mine ? `<p class="msg-time">${m.t} · Read</p>` : ""}</div></li>`;
      }).join("");
      return pageHead("Messages", "Crews, customers and office") +
        `<section class="card messenger${r.id ? " show-thread" : ""}" data-ui-animate>
          <div class="convos"><label class="search-field">${I("search")}<span class="sr-only">Search messages</span><input class="input" type="search" placeholder="Search messages"></label><ul class="convo-list">${list}</ul></div>
          <div class="thread">
            <header class="thread-head">${convAvatar(cur)}<div><p class="th-name">${esc(cur.name)}</p><p class="th-sub">${esc(sub)}</p></div>
              <div class="th-actions"><button type="button" class="icon-btn" aria-label="Call" data-tip="Call">${I("phone")}</button><button type="button" class="icon-btn" aria-label="Conversation details" data-tip="Details">${I("info")}</button></div></header>
            <ol class="msgs" id="msgs"><li class="day-sep"><span>Today</span></li>${msgs}</ol>
            <form class="composer" id="composer"><button type="button" class="icon-btn" aria-label="Attach file" data-tip="Attach file">${I("paperclip")}</button><label class="sr-only" for="msg-text">Message</label><textarea class="input" id="msg-text" rows="1" placeholder="Message ${esc(cur.name)}"></textarea><button type="submit" class="btn btn-primary send" aria-label="Send">${I("send-horizontal")}</button></form>
          </div></section>`;
    },
    mount(r) {
      const cur = D.conversations.find((c) => c.id === r.id) || D.conversations[0];
      const box = $("#msgs"); box.scrollTop = box.scrollHeight;
      const ta = $("#msg-text");
      ta.addEventListener("input", () => { ta.style.height = "auto"; ta.style.height = Math.min(ta.scrollHeight, 140) + "px"; });
      ta.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); $("#composer").requestSubmit(); } });
      $("#composer").addEventListener("submit", (e) => {
        e.preventDefault(); const v = ta.value.trim(); if (!v) return;
        cur.messages.push({ who: "dh", t: "Now", text: v }); cur.last = v; cur.ago = "Now";
        box.insertAdjacentHTML("beforeend", `<li class="msg mine"><div class="msg-col"><div class="bubble">${esc(v)}</div><p class="msg-time">Now · Sent</p></div></li>`);
        ta.value = ""; ta.style.height = ""; box.scrollTop = box.scrollHeight; if (isPhone()) window.scrollTo(0, document.body.scrollHeight);
      });
      if (r.id && isPhone()) window.scrollTo(0, document.body.scrollHeight);
    },
  };

  // ---------- overlays: menus, modals, sheets, palette, toasts, tooltips ----------
  const layer = () => $("#layer");
  let openMenuEl = null, lastFocus = null;
  function closeMenu() { if (openMenuEl) { openMenuEl.remove(); openMenuEl = null; } }
  function openMenu(anchor, items, opts = {}) {
    closeMenu(); closePopover();
    if (isPhone()) return openSheet(items, opts);
    const m = document.createElement("div");
    m.className = "menu"; m.setAttribute("role", "menu");
    m.innerHTML = (opts.title ? `<p class="menu-title">${esc(opts.title)}</p>` : "") + items.map((it, i) => it.sep ? `<hr class="menu-sep">` : `<button type="button" role="menuitem" class="menu-item${it.danger ? " danger" : ""}" data-i="${i}">${it.icon ? I(it.icon) : it.html || ""}<span class="mi-text">${esc(it.label)}${it.sub ? `<small>${esc(it.sub)}</small>` : ""}</span>${it.kbd ? `<kbd>${it.kbd}</kbd>` : ""}</button>`).join("");
    layer().appendChild(m); openMenuEl = m;
    const r = anchor.getBoundingClientRect(), mw = m.offsetWidth, mh = m.offsetHeight;
    let left = opts.alignLeft ? r.left : r.right - mw; left = Math.max(8, Math.min(left, innerWidth - mw - 8));
    let top = r.bottom + 6; if (opts.up || top + mh > innerHeight - 8) top = Math.max(8, r.top - mh - 6);
    m.style.left = left + "px"; m.style.top = top + "px";
    m.addEventListener("click", (e) => { const b = e.target.closest("[data-i]"); if (!b) return; const it = items[+b.dataset.i]; closeMenu(); if (it.onClick) it.onClick(); });
    m.addEventListener("keydown", (e) => {
      const bs = $$(".menu-item", m), i = bs.indexOf(document.activeElement);
      if (e.key === "ArrowDown") { e.preventDefault(); bs[(i + 1) % bs.length].focus(); }
      if (e.key === "ArrowUp") { e.preventDefault(); bs[(i - 1 + bs.length) % bs.length].focus(); }
      if (e.key === "Escape") { closeMenu(); anchor.focus(); }
    });
    const first = $(".menu-item", m); if (first) first.focus({ preventScroll: true });
  }
  function openSheet(items, opts) {
    openModal("sheet", { items, title: opts.title });
  }

  let popEl = null;
  function closePopover() { if (popEl) { popEl.remove(); popEl = null; } }
  function openNotifications(anchor) {
    closeMenu(); closePopover();
    if (isPhone()) { openModal("notifications"); return; }
    const p = document.createElement("div"); p.className = "popover"; p.setAttribute("role", "dialog"); p.setAttribute("aria-label", "Notifications");
    p.innerHTML = notifHTML(); layer().appendChild(p); popEl = p;
    const r = anchor.getBoundingClientRect(); p.style.top = r.bottom + 8 + "px"; p.style.left = Math.max(8, Math.min(r.right - p.offsetWidth, innerWidth - p.offsetWidth - 8)) + "px";
    p.addEventListener("click", (e) => { if (e.target.closest("[data-markread]")) { $(".tb-bell .ping").remove(); closePopover(); toast("All notifications marked as read"); } });
  }
  const notifHTML = () => `<div class="pop-head"><p>Notifications</p><button type="button" class="btn btn-ghost sm" data-markread>Mark all read</button></div><ul class="notifs">${D.notifications.map((n) => `<li><span class="notif-icon ${n.tone}">${I(n.icon)}</span><div><p>${esc(n.text)}</p><span class="cell-sub">${esc(n.sub)} · ${n.ago}</span></div></li>`).join("")}</ul>`;

  let modalEl = null;
  function closeModal() {
    if (!modalEl) return;
    const el = modalEl; modalEl = null; el.classList.add("closing");
    document.body.classList.remove("modal-open");
    setTimeout(() => el.remove(), 160);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  function openModal(name, data = {}) {
    if (modalEl) { modalEl.remove(); modalEl = null; }
    closeMenu(); closePopover(); closePalette();
    lastFocus = document.activeElement;
    const wrap = document.createElement("div"); wrap.className = "overlay";
    let inner = "", cls = "modal", label = "";
    if (name === "new-job") {
      label = "New job"; cls += " modal-form";
      inner = `<header class="modal-head"><div><h2 id="modal-title">New job</h2><p class="card-sub">Creates a lead you can schedule from the board.</p></div><button type="button" class="icon-btn" data-close aria-label="Close">${I("x")}</button></header>
        <form id="nj-form" novalidate><div class="modal-body form-grid">
          <div class="field wide"><label for="nj-name">Job name<span class="req" aria-hidden="true">*</span></label><input class="input" id="nj-name" placeholder="e.g. Lakeview Clinic RTU-3 replacement" autocomplete="off"><p class="field-help" id="nj-name-msg">Customer and scope, as it should appear on the work order.</p></div>
          <div class="field"><label for="nj-cust">Customer</label><span class="select-wrap block"><select class="select" id="nj-cust">${D.customers.map((c) => `<option>${esc(c.name)}</option>`).join("")}</select>${I("chevron-down")}</span></div>
          <div class="field"><label for="nj-trade">Trade</label><span class="select-wrap block"><select class="select" id="nj-trade">${D.TRADES.map((t) => `<option>${t}</option>`).join("")}</select>${I("chevron-down")}</span></div>
          <div class="field"><label for="nj-date">Target start</label><input class="input" id="nj-date" type="date" value="2026-12-14"></div>
          <div class="field"><label for="nj-val">Estimated value</label><span class="input-affix"><span>$</span><input class="input" id="nj-val" inputmode="numeric" value="24,500"></span></div>
          <div class="field wide"><label for="nj-notes">Notes for the estimator</label><textarea class="input" id="nj-notes" rows="3" placeholder="Access, equipment tags, hours the site is open"></textarea></div>
        </div>
        <footer class="modal-foot"><button type="button" class="btn btn-secondary" data-close>Cancel</button><button type="submit" class="btn btn-primary">Create job</button></footer></form>`;
    } else if (name === "more") {
      label = "More"; cls += " modal-sheet-only";
      const dark = document.documentElement.dataset.uiMode === "dark";
      inner = `<ul class="sheet-list">
        <li><a href="#/messages" class="sheet-item">${I("message-square")}<span>Messages</span><span class="nav-count">3</span></a></li>
        <li><a href="#/settings" class="sheet-item">${I("settings")}<span>Settings</span>${I("chevron-right", "sheet-chev")}</a></li>
        <li><label class="sheet-item">${I("moon")}<span>Dark mode</span><span class="switch"><input type="checkbox" role="switch" id="more-dark"${dark ? " checked" : ""}><span class="switch-track"><span class="switch-thumb"></span></span></span></label></li>
        <li><button type="button" class="sheet-item" data-act="notifications-sheet">${I("bell")}<span>Notifications</span><span class="nav-count">4</span></button></li>
        <li><button type="button" class="sheet-item" data-act="palette">${I("search")}<span>Search</span></button></li>
        <li><button type="button" class="sheet-item" data-act="signout">${I("log-out")}<span>Sign out</span></button></li></ul>
        <p class="sheet-note">Sample app · synthetic data</p>`;
    } else if (name === "notifications") {
      label = "Notifications"; cls += " modal-sheet-only";
      inner = notifHTML();
    } else if (name === "sheet") {
      label = data.title || "Actions"; cls += " modal-sheet-only action-sheet";
      inner = `${data.title ? `<p class="sheet-title">${esc(data.title)}</p>` : ""}<ul class="sheet-list">${data.items.map((it, i) => it.sep ? "" : `<li><button type="button" class="sheet-item${it.danger ? " danger" : ""}" data-i="${i}">${it.icon ? I(it.icon) : it.html || ""}<span>${esc(it.label)}${it.sub ? `<small>${esc(it.sub)}</small>` : ""}</span></button></li>`).join("")}</ul><button type="button" class="btn btn-secondary sheet-cancel" data-close>Cancel</button>`;
    }
    wrap.innerHTML = `<div class="backdrop" data-close></div><div class="${cls}" role="dialog" aria-modal="true" aria-label="${esc(label)}"><span class="grab" aria-hidden="true"></span>${inner}</div>`;
    layer().appendChild(wrap); modalEl = wrap; document.body.classList.add("modal-open");
    wrap.addEventListener("click", (e) => {
      if (e.target.closest("[data-close]")) { closeModal(); return; }
      const it = e.target.closest("[data-i]"); if (it && data.items) { const x = data.items[+it.dataset.i]; closeModal(); if (x.onClick) x.onClick(); return; }
      if (e.target.closest("a.sheet-item")) closeModal();
    });
    const md = $("#more-dark", wrap); if (md) md.addEventListener("change", () => setTheme(md.checked ? "dark" : "light"));
    const f = $("#nj-form", wrap);
    if (f) f.addEventListener("submit", (e) => {
      e.preventDefault(); const nm = $("#nj-name", wrap), v = nm.value.trim(), field = nm.closest(".field"), msg = $("#nj-name-msg", wrap);
      if (!v) { field.classList.add("is-error"); nm.setAttribute("aria-invalid", "true"); msg.className = "field-msg err"; msg.innerHTML = I("circle-alert") + "Give the job a name so crews can find it."; nm.focus(); return; }
      const n = D.jobs.length, id = "J-" + (1042 + n * 3 + 1);
      const cust = $("#nj-cust", wrap).value, trade = $("#nj-trade", wrap).value, crew = { HVAC: "svn", Plumbing: "plb", Boiler: "hyd", Controls: "hyd", Refrigeration: "svs" }[trade];
      const st = new Date(($("#nj-date", wrap).value || "2026-12-14") + "T00:00");
      D.jobs.unshift({ id, name: v, customer: cust, site: D.CU[cust].street + ", " + D.CU[cust].city + ", MN", contact: D.CU[cust].contact, trade, status: "lead", crew, techs: D.C[crew].members.slice(0, 2), pm: "mo", start: st, due: new Date(st.getTime() + 10 * 864e5), value: parseInt($("#nj-val", wrap).value.replace(/\D/g, ""), 10) || 0, progress: 0, priority: "Normal", po: "PO-pending" });
      closeModal(); toast(`${id} created as a lead`, { action: "View", onAction: () => go("#/jobs/" + id) });
      if (["jobs", "board", "dashboard"].includes(route.view)) render();
    });
    const mEl = $(".modal", wrap); mEl.tabIndex = -1;
    const focusT = name === "new-job" && !isPhone() ? $("#nj-name", wrap) : mEl;
    setTimeout(() => focusT && focusT.focus({ preventScroll: true }), 30);
  }

  // command palette
  let palEl = null;
  function closePalette() { if (palEl) { palEl.remove(); palEl = null; document.body.classList.remove("modal-open"); } }
  function openPalette() {
    closeMenu(); closePopover(); if (modalEl) { modalEl.remove(); modalEl = null; }
    if (palEl) { $("input", palEl).focus(); return; }
    lastFocus = document.activeElement;
    palEl = document.createElement("div"); palEl.className = "overlay pal-overlay";
    palEl.innerHTML = `<div class="backdrop" data-close></div><div class="palette" role="dialog" aria-modal="true" aria-label="Command palette">
      <div class="pal-input">${I("search")}<input id="pal-q" type="text" role="combobox" aria-expanded="true" aria-controls="pal-list" aria-autocomplete="list" placeholder="Go to a page or search jobs…" autocomplete="off"><button type="button" class="btn btn-ghost sm pal-cancel" data-close>Cancel</button><kbd class="pal-esc">Esc</kbd></div>
      <ul class="pal-list" id="pal-list" role="listbox"></ul>
      <div class="pal-foot"><span><kbd>↑</kbd><kbd>↓</kbd> to navigate</span><span><kbd>Enter</kbd> to open</span><span><kbd>Esc</kbd> to close</span></div></div>`;
    layer().appendChild(palEl); document.body.classList.add("modal-open");
    const q = $("#pal-q", palEl), ul = $("#pal-list", palEl);
    let items = [], cur = 0;
    function draw() {
      const s = q.value.trim().toLowerCase();
      const views = Object.entries(VIEWS).filter(([, v]) => !s || v.title.toLowerCase().includes(s)).map(([k, v]) => ({ kind: "Go to", label: v.title, icon: v.icon, to: "#/" + k }));
      const acts = [{ kind: "Actions", label: "Create new job", icon: "plus", act: () => openModal("new-job") }, { kind: "Actions", label: "Toggle dark mode", icon: "moon", act: () => setTheme(document.documentElement.dataset.uiMode === "dark" ? "light" : "dark") }].filter((a) => !s || a.label.toLowerCase().includes(s));
      const jobs = D.jobs.filter((j) => !s || (j.name + " " + j.id + " " + j.customer).toLowerCase().includes(s)).slice(0, s ? 8 : 5).map((j) => ({ kind: "Jobs", label: j.name, sub: j.id + " · " + j.customer, icon: "briefcase", to: "#/jobs/" + j.id, status: j.status }));
      items = [...views, ...acts, ...jobs]; cur = Math.min(cur, Math.max(0, items.length - 1));
      let last = "";
      ul.innerHTML = items.length ? items.map((it, i) => { const h = it.kind !== last ? `<li class="pal-group" role="presentation">${it.kind}</li>` : ""; last = it.kind; return h + `<li role="option" id="pal-${i}" class="pal-item" data-i="${i}" aria-selected="${i === cur}">${I(it.icon)}<span class="pal-text">${esc(it.label)}${it.sub ? `<small class="num">${esc(it.sub)}</small>` : ""}</span>${it.status ? badge(it.status) : `<span class="pal-hint">${it.to ? "Jump to" : "Run"}</span>`}</li>`; }).join("")
        : `<li class="pal-empty">${empty("search-x", `No results for “${esc(q.value)}”`, "Search by job name, job number or customer.")}</li>`;
      q.setAttribute("aria-activedescendant", items.length ? "pal-" + cur : "");
    }
    function run(i) { const it = items[i]; if (!it) return; closePalette(); if (it.to) go(it.to); else it.act(); }
    q.addEventListener("input", () => { cur = 0; draw(); });
    q.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); cur = (cur + (e.key === "ArrowDown" ? 1 : -1) + items.length) % Math.max(1, items.length); draw(); const a = $("[aria-selected=true]", ul); if (a) a.scrollIntoView({ block: "nearest" }); }
      if (e.key === "Enter") { e.preventDefault(); run(cur); }
    });
    ul.addEventListener("click", (e) => { const li = e.target.closest("[data-i]"); if (li) run(+li.dataset.i); });
    ul.addEventListener("pointermove", (e) => { const li = e.target.closest("[data-i]"); if (li && +li.dataset.i !== cur) { cur = +li.dataset.i; $$(".pal-item", ul).forEach((x) => x.setAttribute("aria-selected", String(+x.dataset.i === cur))); } });
    palEl.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) closePalette(); });
    draw(); setTimeout(() => q.focus(), 20);
  }

  // toasts
  function toast(msg, opts = {}) {
    let box = $("#toasts");
    const t = document.createElement("div"); t.className = "toast" + (opts.tone ? " " + opts.tone : ""); t.setAttribute("role", "status");
    t.innerHTML = `${I(opts.tone === "risk" ? "circle-alert" : "circle-check", "toast-icon")}<span class="toast-msg">${esc(msg)}</span>${opts.action ? `<button type="button" class="toast-action">${esc(opts.action)}</button>` : ""}<button type="button" class="icon-btn sm toast-x" aria-label="Dismiss">${I("x")}</button>`;
    box.appendChild(t);
    const kill = () => { if (!t.isConnected) return; t.classList.add("out"); setTimeout(() => t.remove(), 200); };
    t.addEventListener("click", (e) => { if (e.target.closest(".toast-action")) { opts.onAction && opts.onAction(); kill(); } if (e.target.closest(".toast-x")) kill(); });
    setTimeout(kill, opts.ms || 4200);
    while (box.children.length > 3) box.firstElementChild.remove();
  }

  // tooltips
  const tip = document.createElement("div"); tip.className = "tooltip"; tip.setAttribute("role", "tooltip"); tip.hidden = true;
  let tipFor = null;
  function showTip(el) {
    if (!el.dataset.tip || window.matchMedia("(hover: none)").matches) return;
    if (el.closest("#sidebar") && !window.matchMedia("(min-width: 641px) and (max-width: 1099px)").matches) return;
    tipFor = el; tip.textContent = el.dataset.tip; tip.hidden = false;
    const r = el.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
    if (el.dataset.tipSide === "right") { tip.style.left = r.right + 10 + "px"; tip.style.top = r.top + r.height / 2 - th / 2 + "px"; tip.dataset.side = "right"; }
    else { let top = r.top - th - 8; tip.dataset.side = "top"; if (top < 4) { top = r.bottom + 8; tip.dataset.side = "bottom"; } tip.style.top = top + "px"; tip.style.left = Math.max(4, Math.min(r.left + r.width / 2 - tw / 2, innerWidth - tw - 4)) + "px"; }
  }
  function hideTip() { tip.hidden = true; tipFor = null; }
  document.addEventListener("mouseover", (e) => { const el = e.target.closest("[data-tip]"); if (el !== tipFor) { hideTip(); if (el) showTip(el); } });
  document.addEventListener("focusin", (e) => { const el = e.target.closest && e.target.closest("[data-tip]"); if (el && el.matches(":focus-visible")) showTip(el); });
  document.addEventListener("focusout", hideTip);
  window.addEventListener("scroll", hideTip, { passive: true });

  // theme
  function setTheme(next) {
    if (window.scratchStudio && window.scratchStudio.set) window.scratchStudio.set("mode", next);
    else document.documentElement.dataset.uiMode = next;
    try { localStorage.setItem("jobline-mode", next); } catch (e) { /* storage blocked */ }
  }

  function closeAll() { closeMenu(); closePopover(); closePalette(); if (modalEl) { modalEl.remove(); modalEl = null; document.body.classList.remove("modal-open"); } hideTip(); }

  // global clicks
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-act]");
    if (openMenuEl && !e.target.closest(".menu") && !a) closeMenu();
    if (popEl && !e.target.closest(".popover") && !(a && a.dataset.act === "notifications")) closePopover();
    if (!a) return;
    const act = a.dataset.act;
    if (act === "palette") { openPalette(); }
    else if (act === "new-job") openModal("new-job");
    else if (act === "theme") setTheme(document.documentElement.dataset.uiMode === "dark" ? "light" : "dark");
    else if (act === "notifications") { if (popEl) closePopover(); else openNotifications(a); }
    else if (act === "more") openModal("more");
    else if (act === "notifications-sheet") openModal("notifications");
    else if (act === "export") toast("Export started. We'll email the CSV to dana@halvorsen.example");
    else if (act === "log-time") toast("Timer started for " + (jobById(route.id) || {}).id);
    else if (act === "invoice") toast("Draft invoice created");
    else if (act === "upload") toast("Choose files to upload");
    else if (act === "signout") toast("Sign out is disabled in the sample app");
    else if (act === "account") openMenu(a, [{ label: "Dana Halvorsen", sub: "dana@halvorsen.example", html: av("dh") }, { sep: true }, { label: "Profile", icon: "user" }, { label: "Settings", icon: "settings", onClick: () => go("#/settings") }, { label: "Keyboard shortcuts", icon: "keyboard", kbd: "?" }, { sep: true }, { label: "Sign out", icon: "log-out", onClick: () => toast("Sign out is disabled in the sample app") }], {});
    else if (act === "job-actions") openMenu(a, [{ label: "Edit job", icon: "pencil" }, { label: "Create change order", icon: "file-plus" }, { label: "Print work order", icon: "printer", kbd: "Ctrl P" }, { label: "Duplicate", icon: "copy" }, { sep: true }, { label: "Archive job", icon: "archive", danger: true, onClick: () => toast("Archived " + route.id, { action: "Undo" }) }], { title: "Job actions" });
  });
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); if (palEl) closePalette(); else openPalette(); return; }
    if (e.key === "Escape") { if (palEl) closePalette(); else if (modalEl) closeModal(); else { closeMenu(); closePopover(); } }
  });
  window.addEventListener("hashchange", render);
  window.addEventListener("resize", () => { closeMenu(); closePopover(); if (route && route.view === "board") stepSync(); });

  // ---------- boot ----------
  try { const m = localStorage.getItem("jobline-mode"); if (m === "dark" && !document.documentElement.dataset.uiMode) document.documentElement.dataset.uiMode = "dark"; } catch (e) { /* storage blocked */ }
  buildChrome();
  document.body.appendChild(tip);
  render();

  window.app = {
    go, openModal, closeModal, toast, openPalette, closePalette,
    openMore: () => openModal("more"),
    selectJobs: (n) => { pageRows().slice(0, n).forEach((j) => jt.sel.add(j.id)); drawJobs(); },
    clearSelection: () => { jt.sel.clear(); drawJobs(); },
    setTheme, moveJob: (id, to) => { const j = jobById(id); if (j) moveJob(j, to, j.status); },
  };
})();
