# Host API

Everything here is optional. A page with nothing but `<script src="scratchcoat.js"></script>` still gets the full studio, built from what the page scan finds. Define these globals **before** the script tag.

## `window.SCRATCH_DESIGNS`

The designs in the switcher. `current` is the design as built; `a`, `b` and `c` are alternatives. Any fields you leave out fall back to the defaults below, and extra keys (for example a saved reviewer baseline) appear between Current and A.

```js
window.SCRATCH_DESIGNS = {
  current: { name: "Current", radius: 8, palette: "slate", accent: "#2f6fed" },
  a: { name: "Calm editorial", tag: "A", radius: 14, font: "Aptos", headFont: "Georgia", palette: "paper" },
};
window.SCRATCH_DEFAULT_DESIGN = "current"; // design the page opens on
```

| Field | Default | Notes |
|---|---|---|
| `name` | `"Current"` | Shown under the letter in the switcher |
| `radius`, `border`, `shadow`, `density` | 8, 1, 20, 16 | Shape and spacing |
| `font`, `headFont` | `"Segoe UI"` | One of `System`, `Segoe UI`, `Aptos`, `Bahnschrift`, `Georgia`, `Cambria`, `Trebuchet`, `Verdana`, `Cascadia`, `Neutral`, `Modern`, `Editorial`, `Classic`, `Technical`, `Friendly`, `Code` |
| `size`, `scale`, `weight`, `tracking`, `leading` | 14, 1.25, 600, 0, 1.5 | Type |
| `palette` | `"slate"` | `slate`, `sage`, `paper`, `ink`, `coral` |
| `accent`, `success`, `warning`, `danger` | blue, green, amber, red | Hex colors |
| `mode` | `"light"` | `light` or `dark` |
| `motionStyle`, `easing`, `duration`, `stagger`, `hoverLift`, `pressShrink` | Fade, Ease out, 180, 0, 2, 0 | Motion |
| `btnStyle`, `cardStyle`, `inputStyle`, `badgeShape`, `navStyle`, `avatarShape`, `chartTone`, `striping` | `"As is"` | Component styles |
| `maxWidth` | 1800 | Content width |

### The `--ui-*` contract

If your app's CSS reads these custom properties, every studio slider maps straight onto your styles:

`--ui-bg --ui-surface --ui-text --ui-muted --ui-line --ui-border --ui-accent --ui-success --ui-warning --ui-danger --ui-radius --ui-shadow --ui-lift --ui-space --ui-font --ui-head-font --ui-size --ui-scale --ui-weight --ui-tracking --ui-leading --ui-dur --ui-ease`

Apps that don't use them still work: the studio writes override CSS for the components it found.

## `window.SCRATCH_CONTROLS`

Extra knobs for things only your app has. Each control targets either a CSS variable (`var`) or a selector and property (`selector` + `prop`). The starting value is read from the page unless you pass `value`.

```js
window.SCRATCH_CONTROLS = [
  { label: "Chart height", tip: "Height of the revenue chart.", var: "--chart-h", type: "range", min: 160, max: 360, step: 10, unit: "px" },
  { label: "Logo color", selector: ".logo", prop: "background-color", type: "color" },
];
```

Types: `range`, `color`, `select` (with `options: [...]`), `text`.

## `window.SCRATCH_DECISIONS`

App-specific proposals for the Decisions tab. Each option either carries `css` (best, because it ends up in the CSS export) or an `apply(h)` function, or both.

```js
window.SCRATCH_DECISIONS = [{
  id: "jobs-cards",               // stable id, used in exports and saved state
  kind: "component",              // or "animation"
  title: "Jobs table → job cards",
  why: "One line, written for a non-designer.",
  target: "main table",           // selector shown in exports
  replaces: ["auto-table"],       // hide built-in proposals this one supersedes
  options: [
    { id: "cards", label: "Job cards", desc: "Short subtitle",
      how: "A sentence a coding agent can implement literally.",
      apply: (h) => h.tableCards("main table", { label: "Jobs" }) },
    { id: "rail", label: "Status rail", css: "tbody tr:has(.late) td:first-child{box-shadow:inset 4px 0 red}" },
  ],
}];
window.SCRATCH_DECISIONS_SKIP = ["auto-cmdk"]; // hide built-in proposals by id
```

`apply(h)` may return a cleanup function or `{ revert, refresh, replay }`. `h.preview` is true while the user is only hovering the option.

Helpers on `h`:

| Helper | What it does |
|---|---|
| `h.tableCards(selector, { label })` | Renders a card view next to a table and hides the table. Clicks and checkboxes on a card are forwarded to the real row, so the app's handlers keep working. |
| `h.staggerIn(elements, { duration, gap, style, easing })` | Entrance animation with the current motion settings. Returns the total time in ms. |
| `h.countUp(textNodes, ms)` / `h.bigNumbers()` | Count-up animation for large numbers. |
| `h.toast(message)` | Shows a sample toast. |
| `h.mark(selector, attr)` | Adds an attribute so `css` can target it. Returns `{ refresh, revert }`. |
| `h.onRoute(fn)` | Re-runs `fn` after hash or history navigation. Returns an unsubscribe function. |
| `h.$(sel)`, `h.$$(sel)`, `h.visible(sel)` | Query helpers that skip the studio's own nodes. |
| `h.state`, `h.duration`, `h.easing`, `h.spring`, `h.reduced` | Current design values. |

Structural options must never move or delete the app's own nodes. Render a separate layer and hide the originals instead; the studio does this for you in `tableCards`.

## Other globals

- `window.SCRATCH_MOBILE = "native"` tells the phone preview your app already has a real mobile layout, so it shouldn't generate one.
- `window.SCRATCH_NOTES` is an array of strings (or a function returning one) added to the coding-agent prompt export.

## Script tag options

`<script src="scratchcoat.js" data-skin="onyx"></script>` picks the panel skin (`frost`, `onyx`, `prism`).

## URL parameters

`?open=1`, `?instant=1`, `?skin=…`, `?design=a`, `?tab=project|decisions|shape|type|color|parts|layout|motion|pins`, `?fresh=1` (ignore saved state).

## `window.scratchStudio`

Available after load, handy for tests and agents:

```js
scratchStudio.open(instant) / .close()
scratchStudio.state()                 // current design values
scratchStudio.set("radius", 12)       // set any control
scratchStudio.setTab("decisions")
scratchStudio.proposals()             // [{ id, kind, title, source, options }]
scratchStudio.decide("jobs-cards", "cards")
scratchStudio.decisions()             // { proposalId: optionId }
scratchStudio.play("entrance")        // entrance | view | hover | dialog | toast | skeleton
scratchStudio.undo() / .redo()
scratchStudio.export()                // JSON object
scratchStudio.exportCSS()             // string
scratchStudio.exportPrompt()          // string for a coding agent
```

State is saved to `localStorage` per page path.
