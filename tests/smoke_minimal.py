"""Smoke test: the README's host snippet works on a bare page.

usage: python tests/smoke_minimal.py   (SCRATCHCOAT_BROWSER=msedge|chrome optional)
"""
import asyncio, os, pathlib, sys
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / "tests" / "fixtures" / "minimal.html").as_uri()
fails = []


def check(name, ok, detail=""):
    print(("PASS " if ok else "FAIL ") + name + (f"  ({detail})" if detail else ""))
    if not ok: fails.append(name)


async def main():
    async with async_playwright() as p:
        ch = os.environ.get("SCRATCHCOAT_BROWSER")
        b = await p.chromium.launch(**({"channel": ch} if ch else {}))
        pg = await b.new_page(viewport={"width": 1280, "height": 800})
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        await pg.goto(URL + "?fresh=1&open=1&instant=1")
        await pg.wait_for_function("!!window.scratchStudio", timeout=30000); await pg.wait_for_timeout(600)
        designs = await pg.evaluate("[...document.getElementById('scratchcoat').shadowRoot.querySelectorAll('[data-design]')].map(b => b.dataset.design)")
        check("four designs in the switcher", designs == ["current", "a", "b", "c"], str(designs))
        await pg.locator('#scratchcoat [data-design="b"]').click(); await pg.wait_for_timeout(500)
        check("design B applies dark mode", await pg.evaluate("document.documentElement.dataset.uiMode") == "dark")
        await pg.locator('#scratchcoat [data-design="current"]').click(); await pg.wait_for_timeout(300)
        props = {x["id"] for x in await pg.evaluate("scratchStudio.proposals()")}
        check("app decision registered", "jobs-cards" in props, str(sorted(props)))
        await pg.evaluate("scratchStudio.decide('jobs-cards', 'cards')"); await pg.wait_for_timeout(400)
        n = await pg.evaluate("document.querySelectorAll('.sns-card').length")
        check("tableCards renders one card per row", n == 3, f"cards={n}")
        await pg.evaluate("scratchStudio.decide('jobs-cards', 'rail')"); await pg.wait_for_timeout(300)
        rail = await pg.evaluate("getComputedStyle(document.querySelector('tbody tr td')).boxShadow")
        check("CSS-only option applies", "inset" in rail, rail)
        exp = await pg.evaluate("scratchStudio.export()")
        check("JSON export includes the decision", any(d["id"] == "jobs-cards" and d["chosen"] == "rail" for d in exp["decisions"]))
        check("no page or console errors", not errs, str(errs[:3]))
        await b.close()
    print("FAILED", len(fails), fails)
    sys.exit(1 if fails else 0)

asyncio.run(main())
