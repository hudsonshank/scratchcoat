import asyncio, json, pathlib, re, sys, time
from playwright.async_api import async_playwright

# End-to-end browser QA for the scratchcoat studio against the bundled demo apps.
# usage:  pip install playwright && playwright install chromium
#         python tests/qa.py [fieldbook] [jobline]
# env:    SCRATCHCOAT_BROWSER=msedge|chrome to use an installed browser channel instead of bundled Chromium
import os
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "tests" / "out"; OUT.mkdir(parents=True, exist_ok=True)
PAGES = {
    "fieldbook": (ROOT / "demo" / "fieldbook" / "index.html").as_uri(),
    "jobline": (ROOT / "demo" / "jobline" / "index.html").as_uri(),
}
only = sys.argv[1:] or list(PAGES)
SR = "document.getElementById('scratchcoat').shadowRoot"
HOSTANIMS = """() => document.getAnimations().filter(a => { const t = a.effect && a.effect.target; return t && t.nodeType === 1 && !t.closest('[data-sns-dec]') && t.id !== 'scratchcoat' && !t.getRootNode().host; }).length"""
results = {}


def check(page, name, ok, detail=""):
    results.setdefault(page, []).append({"check": name, "pass": bool(ok), "detail": detail})
    print(("PASS " if ok else "FAIL ") + f"[{page}] {name}" + (f"  ({detail})" if detail else ""))


async def new_page(b, page):
    ctx = await b.new_context(viewport={"width": 1440, "height": 900})
    pg = await ctx.new_page()
    log = {"pageerror": [], "console": [], "failed": [], "network": []}
    pg.on("pageerror", lambda e: log["pageerror"].append(str(e)[:300]))
    pg.on("console", lambda m: log["console"].append(m.text[:300]) if m.type == "error" else None)
    pg.on("requestfailed", lambda r: log["failed"].append(r.url[:160]))
    pg.on("request", lambda r: log["network"].append(r.url[:160]) if not re.match(r"^(file|data|blob):", r.url) else None)
    return ctx, pg, log


async def ready(pg):
    await pg.wait_for_function("!!window.scratchStudio", timeout=30000)
    await pg.wait_for_timeout(900)


async def shadow_count(pg, sel):
    return await pg.evaluate(f"(s) => {SR}.querySelectorAll(s).length", sel)


async def run_page(b, page):
    url = PAGES[page]
    ctx, pg, log = await new_page(b, page)
    route = "#/jobs" if page == "jobline" else ""
    # ---------- 1. old v3 (Simple-mode) state migrates without errors ----------
    await pg.goto(url + route); await ready(pg)
    key = await pg.evaluate("'sns:v3:' + location.pathname")
    await pg.evaluate("""(k) => localStorage.setItem(k, JSON.stringify({ v: 3, active: 'current', uiMode: 'simple', feedback: 'old note', pins: [],
        states: { current: { radius: 12, vibe: { bold: .5, dense: 0, playful: 0, sharp: 0 }, vibeBase: { weight: 600 } } } }))""", key)
    await pg.goto(url + "?open=1&instant=1" + route); await ready(pg)
    st = await pg.evaluate("scratchStudio.state()")
    tab_on = await pg.evaluate(f"{SR}.querySelector('[role=tab].on')?.dataset.tab")
    check(page, "v3 localStorage (uiMode simple, vibe) migrates", st.get("radius") == 12 and "vibe" not in st and "vibeBase" not in st and tab_on == "project" and not log["pageerror"],
          f"radius={st.get('radius')} vibe={'vibe' in st} tab={tab_on}")
    await pg.evaluate("localStorage.clear()")

    # ---------- 2. Advanced only ----------
    await pg.goto(url + "?fresh=1&open=1&instant=1&tab=decisions" + route); await ready(pg)
    tabs = await pg.evaluate(f"[...{SR}.querySelectorAll('[data-tab]')].map(b => b.dataset.tab)")
    simple = await pg.evaluate(f"({{ ui: {SR}.querySelectorAll('[data-ui],[data-vibe],[data-preset],.uim').length, words: /\\b(Simple|Advanced|Vibe|Presets)\\b/.test({SR}.querySelector('.panel').innerText) }})")
    check(page, "no Simple/Advanced toggle, vibe sliders or presets", simple["ui"] == 0 and not simple["words"] and not set(tabs) & {"vibe", "presets", "colors"}, f"tabs={tabs} {simple}")

    # ---------- 3. Decisions tab lists proposals ----------
    props = await pg.evaluate("scratchStudio.proposals()")
    cards = await shadow_count(pg, ".dcard")
    summ = await pg.evaluate(f"{SR}.querySelector('.dsum')?.innerText.replace(/\\s+/g,' ')")
    check(page, "Decisions tab lists proposals with counts + filter", cards >= 3 and cards == len(props) and "decided" in (summ or "") and await shadow_count(pg, "[data-dec-filter]") == 3,
          f"{cards} cards: {[p['id'] for p in props]} | {summ}")
    kinds = {p["kind"] for p in props}
    check(page, "proposals include components and animations", kinds == {"component", "animation"}, str(kinds))

    # pick the structural proposal for this page
    pid = {"jobline": "jobs-cards", "fieldbook": "auto-table"}[page]
    cssp, cssopt, csssel, cssprop = {"jobline": ("auto-status", "outline", ".badge", "background-color"),
                                     "fieldbook": ("auto-status", "outline", ".pill", "background-color")}[page]
    opt = await pg.locator(f'#scratchcoat .dopt[data-pid="{pid}"][data-dec-opt="cards"]').count()
    check(page, f"{pid} offers Original + card alternative", opt == 1 and await pg.locator(f'#scratchcoat .dopt[data-pid="{pid}"][data-dec-opt="original"]').count() == 1)

    # ---------- 4. hover previews live, leaving reverts ----------
    await pg.locator(f'#scratchcoat [data-card="{pid}"]').scroll_into_view_if_needed()
    await pg.locator(f'#scratchcoat .dopt[data-pid="{pid}"][data-dec-opt="cards"] .dl').hover(); await pg.wait_for_timeout(400)
    prev = await pg.evaluate("({ cards: document.querySelectorAll('.sns-card').length, tableHidden: [...document.querySelectorAll('table')].some(t => t.hasAttribute('data-sns-dhide') && getComputedStyle(t).display === 'none') })")
    banner = await pg.evaluate(f"{SR}.querySelector('.banner').hidden ? '' : {SR}.querySelector('.banner').innerText")
    await pg.mouse.move(300, 450); await pg.wait_for_timeout(500)
    after = await pg.evaluate("document.querySelectorAll('.sns-card').length")
    check(page, "hovering an option previews it on the page; leaving reverts", prev["cards"] > 0 and prev["tableHidden"] and after == 0 and "Previewing" in banner,
          f"preview cards={prev['cards']} hidden={prev['tableHidden']} banner='{banner}' after={after}")

    # ---------- 5. Use this commits (via real click) ----------
    await pg.locator(f'#scratchcoat .duse[data-dec-use="{pid}"][data-opt="cards"]').click(); await pg.wait_for_timeout(600)
    n_cards = await pg.evaluate("document.querySelectorAll('.sns-card').length")
    tbl = await pg.evaluate("(() => { const t = [...document.querySelectorAll('table')].find(t => t.hasAttribute('data-sns-dhide')); return t ? { inDom: t.isConnected, display: getComputedStyle(t).display } : null })()")
    check(page, "Use this commits: card view rendered, original table kept in DOM but hidden", n_cards > 0 and tbl and tbl["inDom"] and tbl["display"] == "none", f"cards={n_cards} table={tbl} decisions={await pg.evaluate('scratchStudio.decisions()')} live={await pg.evaluate('scratchStudio.live()')} tables={await pg.evaluate("[...document.querySelectorAll('main table')].map(t => t.className + ':' + t.hasAttribute('data-sns-dhide'))")} url={pg.url[-30:]}")
    if page == "jobline":
        await pg.evaluate("document.querySelector('.sns-card input[type=checkbox]').closest('.sns-card').querySelector('input[type=checkbox]').click()"); await pg.wait_for_timeout(500)
        sel = await pg.evaluate("document.querySelectorAll('main table input[type=checkbox]:checked').length")
        bulk = await pg.evaluate("!document.getElementById('bulkbar').hidden")
        check(page, "checkbox on a card selects the real row (app handler, bulk bar shows)", sel >= 1 and bulk, f"checked={sel} bulkbar={bulk}")
        await pg.evaluate("app.clearSelection()"); await pg.wait_for_timeout(300)
        await pg.evaluate("document.querySelector('.sns-card .cell-title').closest('.sns-card').click()"); await pg.wait_for_timeout(700)
        check(page, "card click opens the job (app's own link)", "#/jobs/J-" in pg.url, pg.url.split("#")[-1])
        await pg.evaluate("app.go('#/jobs')"); await pg.wait_for_timeout(900)
        check(page, "card view re-renders after the app re-renders the table", await pg.evaluate("document.querySelectorAll('.sns-card').length") > 0)

    # CSS decision (computed style change)
    before_css = await pg.evaluate(f"getComputedStyle(document.querySelector(\"{csssel}\")).getPropertyValue('{cssprop}')")
    await pg.evaluate(f"scratchStudio.decide('{cssp}', '{cssopt}')"); await pg.wait_for_timeout(300)
    after_css = await pg.evaluate(f"getComputedStyle(document.querySelector(\"{csssel}\")).getPropertyValue('{cssprop}')")
    check(page, f"CSS decision {cssp}={cssopt} changes computed style on the host", before_css != after_css, f"{before_css} -> {after_css}")

    # ---------- 6. persists: tab switch, design switch, close, reload ----------
    await pg.locator('#scratchcoat [data-tab="shape"]').click(); await pg.wait_for_timeout(300)
    a1 = await pg.evaluate("document.querySelectorAll('.sns-card').length")
    await pg.locator('#scratchcoat [data-design="a"]').click(); await pg.wait_for_timeout(500)
    a2 = await pg.evaluate("document.querySelectorAll('.sns-card').length")
    await pg.locator('#scratchcoat [data-design="current"]').click(); await pg.wait_for_timeout(400)
    await pg.locator("#scratchcoat .close").click(); await pg.wait_for_timeout(700)
    a3 = await pg.evaluate(f"({{ cards: document.querySelectorAll('.sns-card').length, panelHidden: {SR}.querySelector('.panel').hidden, css: getComputedStyle(document.querySelector(\"{csssel}\")).getPropertyValue('{cssprop}') }})")
    await pg.wait_for_timeout(400)
    await pg.goto(url + route); await ready(pg)
    a4 = await pg.evaluate("({ cards: document.querySelectorAll('.sns-card').length, d: scratchStudio.decisions() })")
    check(page, "committed alternative survives tab switch, design A switch, panel close and reload",
          a1 > 0 and a2 > 0 and a3["cards"] > 0 and a3["panelHidden"] and a3["css"] == after_css and a4["cards"] > 0 and a4["d"].get(pid) == "cards" and a4["d"].get(cssp) == cssopt,
          f"tab={a1} designA={a2} closed={a3} reload={a4}")

    # ---------- 7. exports ----------
    js = await pg.evaluate("scratchStudio.export()")
    dj = {d["id"]: d for d in js.get("decisions", [])}
    css = await pg.evaluate("scratchStudio.exportCSS()")
    prompt = await pg.evaluate("scratchStudio.exportPrompt()")
    title = dj.get(pid, {}).get("title", "?")
    check(page, "JSON export has a decisions section with the chosen option",
          dj.get(pid, {}).get("chosen") == "cards" and dj[pid]["status"] == "changed" and dj.get(cssp, {}).get("chosen") == cssopt and any(d["status"] == "undecided" for d in dj.values()),
          json.dumps({k: dj[k]["chosen"] for k in (pid, cssp)}))
    check(page, "CSS export carries the expressible decision CSS", "Decisions (from the Decisions tab)" in css and dj[cssp]["css"][:40] in css and "needs a component or script change" in css)
    check(page, "coding-agent prompt lists the decisions as concrete instructions", "Decisions (each was previewed" in prompt and title in prompt and "Do this:" in prompt, prompt[prompt.find("Decisions ("):][:220].replace("\n", " | "))

    # ---------- 8. undo / redo / reset (history is per session, so make a fresh change first) ----------
    await pg.evaluate("scratchStudio.open(true)"); await pg.wait_for_timeout(300)
    other = [o for o in next(p for p in props if p["id"] == pid)["options"] if o != "cards"][0]
    await pg.evaluate(f"scratchStudio.decide('{pid}', '{other}')"); await pg.wait_for_timeout(500)
    u0 = await pg.evaluate("({ d: scratchStudio.decisions(), cards: document.querySelectorAll('.sns-card').length })")
    await pg.evaluate("scratchStudio.undo()"); await pg.wait_for_timeout(500)
    u1 = await pg.evaluate("({ d: scratchStudio.decisions(), cards: document.querySelectorAll('.sns-card').length })")
    await pg.evaluate("scratchStudio.redo()"); await pg.wait_for_timeout(500)
    u2 = await pg.evaluate("({ d: scratchStudio.decisions(), cards: document.querySelectorAll('.sns-card').length })")
    await pg.evaluate("scratchStudio.undo()"); await pg.wait_for_timeout(500)
    check(page, "undo reverts a decision on the page, redo restores it", u0["d"][pid] == other and u0["cards"] == 0 and u1["d"][pid] == "cards" and u1["cards"] > 0 and u2["d"][pid] == other and u2["cards"] == 0,
          f"switch to {other}: {u0} | undo: {u1} | redo: {u2}")
    await pg.locator('#scratchcoat [data-act="reset"]').click(); await pg.wait_for_timeout(500)
    r1 = await pg.evaluate("({ d: scratchStudio.decisions(), cards: document.querySelectorAll('.sns-card').length, hidden: document.querySelectorAll('[data-sns-dhide]').length, style: document.getElementById('sns-decisions').textContent.length })")
    await pg.evaluate("scratchStudio.undo()"); await pg.wait_for_timeout(500)
    r2 = await pg.evaluate("({ d: scratchStudio.decisions(), cards: document.querySelectorAll('.sns-card').length })")
    check(page, "Reset reverts every decision (DOM + CSS), Ctrl+Z brings them back", not r1["d"] and r1["cards"] == 0 and r1["hidden"] == 0 and r1["style"] == 0 and r2["d"].get(pid) == "cards" and r2["cards"] > 0, f"reset={r1} undo={r2}")

    # ---------- 9. peek: tooltip, shortcut hold/tap, ignored while typing ----------
    tip = await pg.evaluate(f"(() => {{ const b = {SR}.querySelector('.peek'); return {{ tip: b.dataset.tip, aria: b.getAttribute('aria-label'), keys: b.getAttribute('aria-keyshortcuts') }} }})()")
    await pg.locator("#scratchcoat .peek").hover(); await pg.wait_for_timeout(500)
    shown = await pg.evaluate(f"{SR}.querySelector('.tip').hidden ? '' : {SR}.querySelector('.tip').textContent")
    check(page, "before/after tooltip + aria-label state the shortcut", "(Alt+Shift+P)" in tip["tip"] and "Alt+Shift+P" in tip["aria"] and "(Alt+Shift+P)" in shown, f"{tip} | shown='{shown}'")
    await pg.locator('#scratchcoat [data-act="menu"]').click(); await pg.wait_for_timeout(300)
    keys = await pg.evaluate(f"{SR}.querySelector('.menu .keys')?.innerText.replace(/\\s+/g,' ')")
    check(page, "keyboard-shortcuts list in the footer menu", bool(keys) and "Alt Shift P" in keys and "peek" in keys.lower(), keys)
    await pg.locator('#scratchcoat [data-act="menu"]').click()
    await pg.mouse.move(300, 450)
    await pg.keyboard.down("Alt"); await pg.keyboard.down("Shift"); await pg.keyboard.down("KeyP")
    await pg.wait_for_timeout(60)
    vt = await pg.evaluate("document.documentElement.classList.contains('sns-vt')")
    await pg.wait_for_timeout(600)
    held = await pg.evaluate("({ peek: scratchStudio.peeking(), cards: document.querySelectorAll('.sns-card').length, hidden: document.querySelectorAll('[data-sns-dhide]').length })")
    await pg.keyboard.up("KeyP"); await pg.keyboard.up("Shift"); await pg.keyboard.up("Alt"); await pg.wait_for_timeout(600)
    rel = await pg.evaluate("({ peek: scratchStudio.peeking(), cards: document.querySelectorAll('.sns-card').length })")
    check(page, "hold Alt+Shift+P peeks at the original without decisions (crossfade), release returns", held["peek"] and held["cards"] == 0 and held["hidden"] == 0 and not rel["peek"] and rel["cards"] > 0,
          f"viewTransition={vt} held={held} released={rel}")
    results.setdefault(page + "-info", {})["viewTransitionUsed"] = vt
    await pg.keyboard.press("Alt+Shift+KeyP"); await pg.wait_for_timeout(500)
    t1 = await pg.evaluate("scratchStudio.peeking()")
    await pg.keyboard.press("Alt+Shift+KeyP"); await pg.wait_for_timeout(500)
    t2 = await pg.evaluate("scratchStudio.peeking()")
    check(page, "tap Alt+Shift+P toggles before/after", t1 is True and t2 is False, f"{t1} {t2}")
    await pg.locator("#scratchcoat textarea.fb").click()
    await pg.keyboard.press("Alt+Shift+KeyP"); await pg.wait_for_timeout(400)
    ta = await pg.evaluate("scratchStudio.peeking()")
    host_input = {"jobline": "main input[type=search]", "fieldbook": ".search"}[page]
    await pg.locator(host_input).first.click(); await pg.keyboard.press("Alt+Shift+KeyP"); await pg.wait_for_timeout(400)
    hi = await pg.evaluate("scratchStudio.peeking()")
    check(page, "shortcut ignored while typing (studio textarea and the app's own input)", ta is False and hi is False, f"textarea={ta} hostInput={hi}")
    await pg.mouse.click(700, 120) if page != "jobline" else await pg.locator("main h1").first.click()

    # ---------- 10. Play on page ----------
    if page == "jobline": await pg.evaluate("app.go('#/dashboard')"); await pg.wait_for_timeout(900)
    await pg.evaluate("scratchStudio.setTab('motion')"); await pg.wait_for_timeout(300)
    await pg.evaluate("scratchStudio.set('duration', 700); scratchStudio.set('stagger', 60); scratchStudio.set('motionStyle', 'Slide')")
    await pg.locator('#scratchcoat [data-play="entrance"]').click(); await pg.wait_for_timeout(120)
    mid = await pg.evaluate(f"(() => {{ const p = {SR}.querySelector('.panel'), cs = getComputedStyle(p); return {{ anims: ({HOSTANIMS})(), ghost: p.classList.contains('ghost'), pe: cs.pointerEvents, banner: {SR}.querySelector('.banner').innerText }} }})()")
    await pg.wait_for_timeout(300)
    op = await pg.evaluate(f"+getComputedStyle({SR}.querySelector('.panel')).opacity")
    if page == "jobline": await pg.screenshot(path=str(OUT / "qa-motion-mid.png"))
    await pg.wait_for_timeout(3500)
    end = await pg.evaluate(f"({{ playing: scratchStudio.playing(), ghost: {SR}.querySelector('.panel').classList.contains('ghost') }})")
    check(page, "Play on page (Entrance) animates host elements; panel fades + clicks pass through; returns after",
          mid["anims"] >= 3 and mid["ghost"] and mid["pe"] == "none" and op < 0.5 and "Playing on page" in mid["banner"] and not end["playing"] and not end["ghost"],
          f"hostAnimations={mid['anims']} panelOpacity={op:.2f} pointerEvents={mid['pe']} after={end}")
    per = {}
    for k in ("view", "hover", "dialog", "toast", "skeleton"):
        await pg.evaluate(f"scratchStudio.play('{k}')"); await pg.wait_for_timeout(250)
        per[k] = await pg.evaluate(f"({{ host: ({HOSTANIMS})(), all: document.getAnimations().length, playing: scratchStudio.playing() }})")
        await pg.evaluate("scratchStudio.stopPlay()"); await pg.wait_for_timeout(200)
    check(page, "every Play on page demo runs (view, hover/press, dialog, toast, skeleton)", all(v["playing"] == k and v["all"] > 0 for k, v in per.items()) and per["view"]["host"] > 0 and per["skeleton"]["host"] > 0, json.dumps(per))
    await pg.locator('#scratchcoat .playbar [data-act="loop"]').click(); await pg.wait_for_timeout(200)
    await pg.locator('#scratchcoat [data-play="hover"]').click(); await pg.wait_for_timeout(3200)
    lp = await pg.evaluate("scratchStudio.playing()")
    await pg.keyboard.press("Escape"); await pg.wait_for_timeout(300)
    lp2 = await pg.evaluate(f"({{ playing: scratchStudio.playing(), panelOpen: !{SR}.querySelector('.panel').hidden }})")
    check(page, "Loop on page keeps replaying; Esc stops it (panel stays open)", lp == "hover" and lp2["playing"] is None and lp2["panelOpen"], f"after 3.2s={lp} after Esc={lp2}")
    await pg.evaluate("scratchStudio.setLoop(false)")
    await pg.evaluate("scratchStudio.set('reduceMotion', 'On')"); await pg.wait_for_timeout(200)
    rm1 = await pg.evaluate(f"({{ r: scratchStudio.play('entrance'), note: !!{SR}.querySelector('.note'), host: ({HOSTANIMS})() }})")
    await pg.evaluate("scratchStudio.set('reduceMotion', 'Off')")
    await pg.emulate_media(reduced_motion="reduce"); await pg.wait_for_timeout(200)
    rm2 = await pg.evaluate("scratchStudio.play('entrance')")
    await pg.emulate_media(reduced_motion="no-preference")
    check(page, "reduced motion (studio switch and OS setting): note instead of playing", rm1["r"] is False and rm1["note"] and rm2 is False, f"switch={rm1} os={rm2}")

    log["network"] = [u for u in log["network"]]
    check(page, "0 page errors, 0 console errors, 0 failed requests", not log["pageerror"] and not log["console"] and not log["failed"], json.dumps({k: v[:3] for k, v in log.items()}))
    check(page, "0 network requests (works fully offline)", not log["network"], str(log["network"][:3]))
    await ctx.close()


async def m():
    async with async_playwright() as p:
        ch = os.environ.get("SCRATCHCOAT_BROWSER")
        b = await p.chromium.launch(**({"channel": ch} if ch else {}))
        for page in only:
            try:
                await run_page(b, page)
            except Exception as e:
                check(page, "script ran to the end", False, str(e).split("\n")[0][:300])
        await b.close()
    (OUT / ("qa-" + "-".join(only) + ".json")).write_text(json.dumps(results, indent=1))
    fails = [(k, r["check"]) for k, v in results.items() if isinstance(v, list) for r in v if not r["pass"]]
    print("TOTAL", sum(len(v) for v in results.values() if isinstance(v, list)), "FAILED", len(fails), fails)
    if fails: sys.exit(1)

asyncio.run(m())
