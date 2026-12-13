---
name: scratchcoat
description: Use when a user wants to redesign, restyle or compare design options for a web UI. Makes a scratch copy of the UI with a live design studio, then applies the user's exported choices to the real code.
license: MIT
---

# scratchcoat

scratchcoat turns a copy of any web UI into a live design studio: a liquid-glass panel with sliders, Current/A/B/C alternative designs, live component and animation proposals, and exports (JSON, CSS, coding-agent prompt). The user designs on the scratch copy. You apply the result to the real code.

The studio is one self-contained file: `studio/scratchcoat.js` next to this SKILL.md. Full host API: `docs/API.md`.

## When to use

- "Give me a few redesign options for this page"
- "I don't like how this looks but I can't say why"
- "Let me play with the colors / spacing / fonts / animations"
- Any UI feedback round where the user is not going to write a spec

## Workflow

### 1. Make a scratch copy, never touch the real app

Pick whichever is cheapest:

- **Static page or simple app:** copy the built HTML/CSS/JS into a scratch folder (e.g. `scratch/<page>/index.html`).
- **SPA with a dev server:** add the script tag only in a scratch entry point or behind a dev-only query flag, not in the production bundle. Revert it afterwards.
- **Needs a backend:** capture the rendered page (save the DOM plus stylesheets) or record API responses and replay them with a fetch shim so the scratch copy works offline.

Use synthetic or sample data. Scrub real names, emails and customer data from anything you save. Never commit the studio into the user's production code.

### 2. Inject the studio

Copy `studio/scratchcoat.js` into the scratch folder and add, as the last element in `<body>`:

```html
<script src="scratchcoat.js"></script>
```

This alone works. The studio scans the page and builds controls for what is there.

### 3. Tailor it (this is where you add the most value)

Before the script tag, define:

- `window.SCRATCH_DESIGNS`: map the app's real tokens into `current`, then design **three genuinely different alternatives** (`a`, `b`, `c`) with short evocative names. Vary several things at once (type pairing, palette, density, radius, motion) so each one feels like a direction, not a tweak.
- `window.SCRATCH_CONTROLS`: knobs for things only this app has (chart height, sidebar tint, logo color, key number size). Point them at CSS variables where you can.
- `window.SCRATCH_DECISIONS`: 3-6 app-specific proposals for the screens that matter most. Each gets a one-line `why` in plain language and options with `css` or `apply(h)`. Write every `how` so a developer could implement it without seeing the preview. Use `replaces` / `SCRATCH_DECISIONS_SKIP` to hide built-in proposals that don't fit.

Rules for decisions: hide originals, never move or delete them (use `h.tableCards` or your own view layer), so the app's handlers keep working. Honor `h.reduced` for animations.

### 4. Verify before you hand it over

Open the scratch copy in a real browser (Playwright is fine) and check:

- the page renders exactly like the real app with the panel closed,
- no console errors,
- each of Current/A/B/C applies and looks intentional (take a screenshot of each and look at it),
- each custom decision previews and commits.

`window.scratchStudio` exposes `open`, `set`, `decide`, `proposals`, `export` and more for scripted checks.

### 5. Hand it to the user

Give them the file path (or a `file://` link) and three sentences:

1. Click the palette bubble in the bottom right.
2. Flip Current/A/B/C, drag anything, and try the Decisions tab (hover to preview, "Use this" to keep). Hold Alt+Shift+P to compare with the original.
3. When it looks right, open the menu next to **Copy design**, choose **Copy prompt for a coding agent** (or Copy as JSON) and paste it back here.

### 6. Apply the export to the real code

The prompt export lists the token values, component styles, decisions ("Do this: ...") and the user's free-text notes and pins. Treat it as the spec:

- Map token changes onto the app's existing design tokens / theme, not one-off overrides.
- Implement each chosen decision as a real component change. The studio's previews are CSS and view-layer approximations; build the real thing.
- Ask about anything the notes say that the values contradict.
- Show before/after screenshots of the real app when done.

## Pitfalls

- Opening the scratch copy from `file://` is fine; the studio makes no network requests and embeds its own fonts.
- The studio stores state in `localStorage` per path. Add `?fresh=1` to start clean.
- Keyboard: Alt+Shift+P is peek. It is ignored while typing in inputs.
- If the app has its own Ctrl+K command palette, skip the built-in one with `SCRATCH_DECISIONS_SKIP = ["auto-cmdk"]`.
