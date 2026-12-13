# Contributing

Thanks for helping make scratchcoat better. Bug reports, demo hosts, new Decisions proposals and browser fixes are all welcome.

## Ground rules

- **One file, zero dependencies.** `studio/scratchcoat.js` has to keep working when someone drops it into a page opened from `file://` with no network. No build step, no npm packages at runtime, no CDN calls.
- **Never break the host.** Everything the studio renders lives in its shadow root. Structural changes on the page render a separate view layer (`[data-sns-dec]`) and *hide* the originals instead of moving or deleting them, so the app's own event handlers and state keep working.
- **Respect reduced motion.** Any new animation must honor both the OS setting and the studio's own Reduce motion switch.
- **Keep the tests green.** Run both suites before opening a PR.

## Setup

```bash
pip install playwright
playwright install chromium
python tests/qa.py            # full end-to-end suite on both demos
python tests/smoke_minimal.py # README snippet on a bare page
```

Set `SCRATCHCOAT_BROWSER=msedge` (or `chrome`) to test in an installed browser instead of the bundled Chromium.

If your change affects how the panel looks, regenerate the README images with `python docs/shoot.py` (the GIF needs `ffmpeg` on your PATH) and include them in the PR.

## Adding a built-in Decisions proposal

Built-in proposals live in the `AUTO` list in `studio/scratchcoat.js`. Each one needs:

- a `when()` guard so it only appears if the page has the parts it acts on,
- a one-line `why` written for a non-designer,
- options with either `css` (preferred) or an `apply(h)` that returns a cleanup,
- a `how` sentence per option that a coding agent can act on literally.

Add a check for it in `tests/qa.py` if it touches the DOM.

## Fonts

The panel fonts are embedded as base64. After changing anything in `studio/fonts`, run `python tools/embed_fonts.py`.

## Reporting bugs

Please include the browser and version, the page (a demo or a minimal repro), and the JSON from **Copy as JSON** if the bug is about a design state.
