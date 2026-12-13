"""Regenerate the README screenshots and demo GIF from the bundled demos.

usage:  pip install playwright && playwright install chromium
        python docs/shoot.py            # screenshots + gif (gif needs ffmpeg on PATH)
env:    SCRATCHCOAT_BROWSER=msedge|chrome to use an installed browser channel
"""
import asyncio, os, pathlib, shutil, subprocess, sys
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
IMG = ROOT / "docs" / "images"; IMG.mkdir(parents=True, exist_ok=True)
TMP = ROOT / "docs" / ".video"; TMP.mkdir(exist_ok=True)
JOB = (ROOT / "demo" / "jobline" / "index.html").as_uri()
FB = (ROOT / "demo" / "fieldbook" / "index.html").as_uri()
SR = "document.getElementById('scratchcoat').shadowRoot"
VIEW = {"width": 1440, "height": 900}
ERR = []


async def ready(pg):
    await pg.wait_for_function("!!window.scratchStudio", timeout=30000)
    await pg.wait_for_timeout(900)


async def hover_opt(pg, pid, oid):
    await pg.locator(f'#scratchcoat [data-card="{pid}"]').scroll_into_view_if_needed()
    await pg.locator(f'#scratchcoat .dopt[data-pid="{pid}"][data-dec-opt="{oid}"] .dl').hover()


async def shot(b, name, url, steps=None, clip=None):
    ctx = await b.new_context(viewport=VIEW, device_scale_factor=1)
    pg = await ctx.new_page()
    pg.on("pageerror", lambda e: ERR.append(f"{name}: {e}"))
    await pg.goto(url); await ready(pg)
    if steps:
        await steps(pg)
    await pg.screenshot(path=str(IMG / f"{name}.png"), clip=clip)
    print("saved", name)
    await ctx.close()


async def gif(b):
    # CDP screencast frames + system ffmpeg (no Playwright ffmpeg download needed)
    ctx = await b.new_context(viewport={"width": 1280, "height": 800})
    pg = await ctx.new_page()
    await pg.goto(JOB + "?fresh=1&skin=frost#/dashboard"); await ready(pg)
    cdp = await ctx.new_cdp_session(pg)
    frames = []

    async def on_frame(ev):
        (TMP / f"fr{len(frames):05d}.jpg").write_bytes(__import__("base64").b64decode(ev["data"]))
        frames.append(ev["metadata"]["timestamp"])
        try: await cdp.send("Page.screencastFrameAck", {"sessionId": ev["sessionId"]})
        except Exception: pass
    cdp.on("Page.screencastFrame", lambda ev: asyncio.ensure_future(on_frame(ev)))
    await cdp.send("Page.startScreencast", {"format": "jpeg", "quality": 90, "maxWidth": 1280, "maxHeight": 800})
    await pg.wait_for_timeout(600)
    bubble = await pg.evaluate(f"(() => {{ const r = {SR}.querySelector('.bubble').getBoundingClientRect(); return [r.x + r.width/2, r.y + r.height/2] }})()")
    await pg.mouse.move(900, 500); await pg.mouse.move(*bubble, steps=20); await pg.wait_for_timeout(300)
    await pg.mouse.click(*bubble); await pg.wait_for_timeout(1400)
    for d in ("a", "b", "c", "current"):
        await pg.locator(f'#scratchcoat [data-design="{d}"]').hover(); await pg.wait_for_timeout(250)
        await pg.locator(f'#scratchcoat [data-design="{d}"]').click(); await pg.wait_for_timeout(1300)
    await pg.evaluate("app.go('#/jobs')"); await pg.wait_for_timeout(700)
    await pg.locator('#scratchcoat [data-tab="decisions"]').click(); await pg.wait_for_timeout(700)
    await hover_opt(pg, "jobs-cards", "cards"); await pg.wait_for_timeout(1500)
    await pg.locator('#scratchcoat .duse[data-dec-use="jobs-cards"][data-opt="cards"]').click(); await pg.wait_for_timeout(1000)
    await pg.mouse.move(500, 450, steps=10)
    await pg.keyboard.down("Alt"); await pg.keyboard.down("Shift"); await pg.keyboard.down("KeyP")
    await pg.wait_for_timeout(1400)
    await pg.keyboard.up("KeyP"); await pg.keyboard.up("Shift"); await pg.keyboard.up("Alt")
    await pg.wait_for_timeout(1400)
    await cdp.send("Page.stopScreencast"); await pg.wait_for_timeout(300)
    await ctx.close()
    ff = shutil.which("ffmpeg")
    if not ff:
        print("ffmpeg not found; skipped gif"); return
    lines = []
    for i, t in enumerate(frames):
        d = (frames[i + 1] - t) if i + 1 < len(frames) else 0.5
        lines += [f"file 'fr{i:05d}.jpg'", f"duration {max(d, 0.001):.4f}"]
    lines.append(f"file 'fr{len(frames) - 1:05d}.jpg'")
    (TMP / "list.txt").write_text("\n".join(lines))
    out = IMG / "demo.gif"
    vf = "fps=12,scale=960:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=160:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle"
    subprocess.run([ff, "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(TMP / "list.txt"), "-vf", vf, "-loop", "0", str(out)], check=True)
    print("saved demo.gif", out.stat().st_size // 1024, "KB")


async def main():
    only = sys.argv[1:]
    async with async_playwright() as p:
        ch = os.environ.get("SCRATCHCOAT_BROWSER")
        b = await p.chromium.launch(**({"channel": ch} if ch else {}))
        if not only or "shots" in only:
            J = JOB + "?fresh=1&open=1&instant=1"
            await shot(b, "01-hero-frost", J + "&skin=frost&tab=project#/dashboard")

            async def design_b(pg):
                await pg.locator('#scratchcoat [data-design="b"]').click(); await pg.wait_for_timeout(900)
            await shot(b, "02-alternative-design-onyx", J + "&skin=onyx&tab=color#/dashboard", design_b)

            async def preview_cards(pg):
                await hover_opt(pg, "jobs-cards", "cards"); await pg.wait_for_timeout(800)
            await shot(b, "03-decisions-live-preview", J + "&skin=frost&tab=decisions#/jobs", preview_cards)

            async def play(pg):
                await pg.evaluate("scratchStudio.set('duration', 900); scratchStudio.set('stagger', 70); scratchStudio.set('motionStyle', 'Slide')")
                await pg.locator('#scratchcoat [data-play="entrance"]').click(); await pg.wait_for_timeout(650)
            await shot(b, "04-motion-play-on-page", J + "&skin=frost&tab=motion#/dashboard", play)

            await shot(b, "05-prism-type", FB + "?fresh=1&open=1&instant=1&skin=prism&tab=type&design=a")

            async def menu(pg):
                await pg.locator('#scratchcoat [data-act="menu"]').click(); await pg.wait_for_timeout(500)
            await shot(b, "06-export-menu", J + "&skin=frost&tab=parts#/board", menu)

            await shot(b, "00-bubble", JOB + "?fresh=1&skin=frost#/dashboard",
                       clip={"x": 1440 - 360, "y": 900 - 220, "width": 360, "height": 220})
        if not only or "gif" in only:
            await gif(b)
        await b.close()
    shutil.rmtree(TMP, ignore_errors=True)
    if ERR:
        print("PAGE ERRORS", ERR); sys.exit(1)

asyncio.run(main())
