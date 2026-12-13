<div align="center">

<img src="docs/images/logo.png" width="140" alt="scratchcoat logo: the studio's paint palette bubble">

# scratchcoat

**Give your UI a fresh coat of paint, on a scratch copy, before anyone touches the real code.**

One script tag turns any web UI into a live design studio. Drag sliders, flip between alternative designs, try new components and animations right on the real page, then export exactly what you chose as JSON, CSS or a prompt for your coding agent.

[![QA](https://github.com/hudsonshank/scratchcoat/actions/workflows/qa.yml/badge.svg)](https://github.com/hudsonshank/scratchcoat/actions/workflows/qa.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![Zero dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)
![Works offline](https://img.shields.io/badge/works-offline-8b7bff)

**[▶ Try the live demo](https://hudsonshank.github.io/scratchcoat/demo/jobline/?open=1#/dashboard)** · [Project page](https://hudsonshank.github.io/scratchcoat/)

<img src="docs/images/demo.gif" width="900" alt="Opening the studio, switching between designs, previewing job cards live and peeking at the original">

</div>

## Why

Design feedback usually goes like this: someone says "make it feel cleaner", a developer guesses, and you go round again. Nobody has to describe the feel in words with scratchcoat. Anyone, technical or not, can poke at the real interface until it looks right, then hand over a precise, machine-readable record of what they picked.

It is built for the agent era. Your coding agent makes a scratch copy of the app, drops in scratchcoat, you design, and the agent applies your export to the real codebase.

## Features

| | |
|---|---|
| **Current / A / B / C** | Flip between the design as built and three alternatives in one click. Each design remembers its own tweaks. |
| **Found on this page** | The studio scans the page and only shows controls for what exists: buttons, cards, tables, inputs, nav, badges, avatars, charts, icons. Every `:root` CSS variable becomes a control automatically. |
| **Decisions** | Proposes real alternatives (table to cards, modal to side sheet, status chip styles, skeletons, toasts, command palette, view transitions, list stagger and more). Hover to preview it live on the page, click **Use this** to keep it. The app's own click handlers keep working. |
| **Play on page** | Run entrance, view-change, hover/press, dialog, toast and skeleton animations on the real page with your speed and easing settings. |
| **Before / after** | Hold <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd> to peek at the original, tap it to toggle. |
| **Device frames** | Phone and tablet previews in a real 390px or tablet frame, so your media queries actually fire. |
| **Pins** | Click any element and leave a note on it. |
| **Exports** | Copy as JSON, copy CSS variables, copy a ready-to-paste prompt for a coding agent, or download the JSON. |
| **Undo, redo, reset** | Everything is undoable, including decisions. State persists across reloads. |
| **Three skins** | Frost, Onyx and Prism liquid-glass panels. Lives in a shadow root, so it never fights your CSS. |
| **Offline, zero deps** | One self-contained JS file (fonts embedded). No build step, no network calls, works from `file://`. |

<table>
<tr>
<td width="50%"><img src="docs/images/03-decisions-live-preview.png" alt="Decisions tab previewing job cards on the page"><br><sub><b>Decisions.</b> Hovering "Job cards" previews the change on the live page.</sub></td>
<td width="50%"><img src="docs/images/02-alternative-design-onyx.png" alt="Design B, dark, in the Onyx skin"><br><sub><b>Alternatives.</b> Design B "Night shift" in the Onyx skin.</sub></td>
</tr>
<tr>
<td><img src="docs/images/04-motion-play-on-page.png" alt="Entrance animation playing on the page"><br><sub><b>Play on page.</b> The panel fades out of the way while the animation runs on the real UI.</sub></td>
<td><img src="docs/images/06-export-menu.png" alt="Export menu with JSON, CSS and coding agent prompt"><br><sub><b>Export.</b> JSON, CSS variables or a prompt your coding agent can act on.</sub></td>
</tr>
</table>

## Try it in 10 seconds

**In your browser:** open the [live demo](https://hudsonshank.github.io/scratchcoat/demo/jobline/?open=1#/dashboard). Nothing to install.

**Locally:**

```bash
git clone https://github.com/hudsonshank/scratchcoat
```

Open `demo/jobline/index.html` in Chrome, Edge or Safari, then click the palette bubble in the bottom right corner. No server needed.

* `demo/jobline/` is a multi-screen field-service app (dashboard, board, schedule, jobs, detail tabs, settings, messages, modals).
* `demo/fieldbook/` is a single-page project list, the smallest possible host.

Both demos use made-up companies and synthetic data.

## Use it on your own app

1. **Make a scratch copy.** Save a static copy of the page you want to redesign, or run your dev server. Don't add scratchcoat to production builds.
2. **Add one script tag, last in the body:**

   ```html
   <script src="path/to/scratchcoat.js"></script>
   ```

   Or load it straight from the hosted copy, with no download:

   ```html
   <script src="https://hudsonshank.github.io/scratchcoat/studio/scratchcoat.js"></script>
   ```

3. **Open the page** and click the bubble. That's it. The studio scans the page and builds its controls from what it finds.
4. **Export** when you're happy. Paste the prompt into your coding agent, or hand the JSON to whoever owns the code.

URL options for screenshots, tests and links you share:

```
?open=1          open the panel on load        ?skin=frost|onyx|prism
?design=a        start on design A, B or C     ?tab=decisions
?instant=1       skip the opening animation    ?fresh=1   ignore saved state
```

## Make it smarter about your app (optional)

Everything below is optional. Without it, scratchcoat still works from what it scans.

```html
<script>
// Three alternative designs next to the current one
window.SCRATCH_DESIGNS = {
  current: { name: "Current", radius: 8, font: "System", palette: "slate", accent: "#2f6fed", mode: "light" },
  a: { name: "Calm editorial", radius: 14, font: "Aptos", headFont: "Georgia", palette: "paper", accent: "#b5452a" },
  b: { name: "Dense pro", radius: 4, density: 11, palette: "ink", mode: "dark", accent: "#8b7bff" },
  c: { name: "Soft & friendly", radius: 22, shadow: 55, palette: "sage", motionStyle: "Spring" },
};

// Knobs that only make sense for this app
window.SCRATCH_CONTROLS = [
  { label: "Chart height", var: "--chart-h", type: "range", min: 160, max: 360, step: 10, unit: "px" },
  { label: "Logo color", selector: ".logo", prop: "background-color", type: "color" },
];

// App-specific proposals for the Decisions tab
window.SCRATCH_DECISIONS = [{
  id: "jobs-cards", kind: "component", title: "Jobs table → job cards", target: "main table",
  why: "Status and due date sit right under the job name instead of four columns away.",
  options: [
    { id: "cards", label: "Job cards", how: "Render jobs as a grid of cards...",
      apply: (h) => h.tableCards("main table", { label: "Jobs" }) },
    { id: "rail", label: "Status rail", css: "tbody tr:has(.late) td:first-child{box-shadow:inset 4px 0 red}" },
  ],
}];
</script>
```

The full host API (design fields, palettes, control types, decision options, the `window.scratchStudio` JS API) is in [docs/API.md](docs/API.md). If your app themes with the built-in `--ui-*` CSS variables, every slider maps straight onto your tokens.

## Use it with a coding agent

[`SKILL.md`](SKILL.md) is an agent skill (Claude Code, Codex, Hermes and anything else that reads `SKILL.md` files). It teaches the agent to:

1. make a safe scratch copy of your UI,
2. inject scratchcoat with alternatives and decisions tailored to your app,
3. hand it to you to play with,
4. take your export and apply it to the real code.

Claude Code example:

```bash
mkdir -p ~/.claude/skills/scratchcoat
cp SKILL.md ~/.claude/skills/scratchcoat/
cp -r studio ~/.claude/skills/scratchcoat/
```

Then ask: *"use scratchcoat to give me a few redesign options for the settings page."*

## Browser support

Developed and tested end to end in Chromium (Chrome and Edge). The before/after crossfade uses View Transitions (Chromium 111+, Safari 18+); other browsers fall back to an instant swap. Safari and Firefox haven't been through the test suite yet, so reports and PRs are welcome.

## Develop

```bash
pip install playwright && playwright install chromium
python tests/qa.py           # 53 end-to-end checks on both demos
python tests/smoke_minimal.py  # the README snippet on a bare page
python docs/shoot.py         # regenerate README screenshots and the GIF (gif needs ffmpeg)
python docs/logo.py          # regenerate the logo from the live bubble (needs pillow)
python tools/embed_fonts.py  # after changing studio/fonts
```

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Credits

* Panel typefaces: [Bricolage Grotesque](https://fonts.google.com/specimen/Bricolage+Grotesque), [Fraunces](https://fonts.google.com/specimen/Fraunces) and [DM Mono](https://fonts.google.com/specimen/DM+Mono), all SIL Open Font License 1.1 (see `studio/fonts`).
* Demo icons: [Lucide](https://lucide.dev), ISC license (see `demo/jobline/vendor/lucide`).

## License

[MIT](LICENSE) © Hudson Shank
