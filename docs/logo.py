"""Render the project logo: the studio's own palette bubble, cut out as a transparent PNG.

usage: python docs/logo.py   (needs playwright + pillow; SCRATCHCOAT_BROWSER optional)
Writes docs/images/logo.png (512px) and logo-256.png.
"""
import asyncio, io, os, pathlib
from playwright.async_api import async_playwright
from PIL import Image, ImageDraw, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parent.parent
IMG = ROOT / "docs" / "images"
STUDIO = (ROOT / "studio" / "scratchcoat.js").as_uri()
# The bubble is liquid glass, so it needs something behind it to refract: a soft wash in the demo palette.
PAGE = f"""<!doctype html><html><head><style>
html,body{{margin:0;height:100%;background:transparent}}
.wash{{position:fixed;right:0;bottom:0;width:112px;height:112px;
  background:radial-gradient(60% 60% at 30% 30%,#7fb2ff 0%,transparent 70%),
             radial-gradient(60% 60% at 75% 70%,#ff8fb1 0%,transparent 70%),
             radial-gradient(70% 70% at 70% 25%,#ffd36e 0%,transparent 70%),#e9eefc}}
</style></head><body><div class="wash"></div><script src="{STUDIO}"></script></body></html>"""
SCALE = 8


async def main():
    tmp = ROOT / "docs" / "_logo.html"; tmp.write_text(PAGE, encoding="utf-8")
    async with async_playwright() as p:
        ch = os.environ.get("SCRATCHCOAT_BROWSER")
        b = await p.chromium.launch(**({"channel": ch} if ch else {}))
        pg = await b.new_page(viewport={"width": 400, "height": 300}, device_scale_factor=SCALE)
        await pg.goto(tmp.as_uri() + "?fresh=1&skin=frost")
        await pg.wait_for_function("!!window.scratchStudio"); await pg.wait_for_timeout(800)
        r = await pg.evaluate("(() => { const r = document.getElementById('scratchcoat').shadowRoot.querySelector('.bubble').getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height} })()")
        png = await pg.screenshot(clip={"x": r["x"], "y": r["y"], "width": r["w"], "height": r["h"]}, omit_background=True)
        await b.close()
    tmp.unlink()
    im = Image.open(io.BytesIO(png)).convert("RGBA")
    n = im.width
    big = Image.new("L", (n * 4, n * 4), 0)
    ImageDraw.Draw(big).ellipse((2, 2, n * 4 - 3, n * 4 - 3), fill=255)
    mask = big.resize((n, n), Image.LANCZOS)
    im.putalpha(mask)
    out = im.resize((512, 512), Image.LANCZOS)
    out.save(IMG / "logo.png", optimize=True)
    out.resize((256, 256), Image.LANCZOS).save(IMG / "logo-256.png", optimize=True)
    print("saved logo.png", n, "px source")

asyncio.run(main())
