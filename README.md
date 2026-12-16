<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/hero-dark.svg">
  <img alt="hyperdesign: a card built from the system's own button, input, toggle and badge" src="assets/hero-light.svg" width="100%">
</picture>

<br>

**hyperdesign is a design system that an agent can follow as exactly as a person can.** One `tokens.json` becomes one `tokens.css`, a `DESIGN.md` that agents read before any UI change, specs for 24 components in every state, and a script that measures every colour pair before anything ships.

It is the design layer of [HyperSkill](https://github.com/raj742133/HyperSkill), and it works on its own in any project.

<br>

## Start

```bash
python3 skills/hyperdesign/scripts/ds.py init path/to/your-app
```

That puts `DESIGN.md` at the root of your app and `tokens.json` + `tokens.css` in `design/`. Import `design/tokens.css` once, then style only with its variables.

Make it yours from one brand colour: `palette` prints every brand role, derived and measured. Paste the ones you keep into `design/tokens.json`, then rebuild and check:

```bash
python3 skills/hyperdesign/scripts/ds.py palette --brand '#E4572E'
python3 skills/hyperdesign/scripts/ds.py --project path/to/your-app build
python3 skills/hyperdesign/scripts/ds.py --project path/to/your-app contrast
```

As a Claude Code plugin:

```text
/plugin marketplace add raj742133/hyperdesign
/plugin install hyperdesign@hyperdesign
```

Python 3 standard library only. Nothing to install.

<br>

## Colour, by role

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/palette-dark.svg">
  <img alt="Colour roles in groups: surfaces, text, brand and status, each with its hex and its contrast against the page" src="assets/palette-light.svg" width="100%">
</picture>

Components ask for a role (`--color-primary`, `--color-text-muted`), never a hex. Light and dark define the same 36 roles, so a theme switch changes values and nothing else. Borders are the text colour at low opacity, so they sit right on every surface. `ds.py contrast` measures 41 pairs per theme against WCAG: 4.5:1 for text, 3:1 for controls and focus. Today every pair passes in both.

`data-theme="dark"` or `"light"` on any element makes an island of that theme; without it, the system follows the operating system.

<br>

## Type

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/type-dark.svg">
  <img alt="Eleven type steps on a 1.25 ratio from a 16px body, display down to caption" src="assets/type-light.svg" width="100%">
</picture>

Eleven steps on a 1.25 ratio from a 16px body. Display, h1 and h2 scale fluidly between phone and desktop. Three weights: 400, 500, 650. Use a step, never a one-off size.

<br>

## Motion

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/motion-dark.svg">
  <img alt="Three spring curves: default, snappy and bouncy, with the time each takes to settle" src="assets/motion-light.svg" width="100%">
</picture>

Interface moves use short durations with an ease-out. Anything that follows a finger or settles into place uses a spring, sampled into a CSS `linear()` curve so it runs without JavaScript. Under reduced motion, every move becomes a short fade.

<br>

## Components

Each one has its anatomy, every state, its motion and its accessibility notes in [`components.md`](skills/hyperdesign/references/components.md), and is drawn in light and dark in [`gallery.html`](skills/hyperdesign/components/gallery.html). Open the gallery in a browser to see them move.

| Controls | Content | Feedback |
| --- | --- | --- |
| Button, icon button | Card | Toast |
| Hold-to-confirm button | Stat with count-up | Modal and sheet |
| Input with live feedback | Chart card | Skeleton to content |
| Select | Table | Empty state, error state |
| Toggle switch | Date-range picker with a comparison period | Success receipt |
| Checkbox and radio | | Connected progress steps |
| Tabs with a sliding highlight | | Selection toolbar |
| Segmented control, bottom tab bar | | Theme switch |

<br>

## How an agent uses it

`DESIGN.md` opens with the tokens as YAML, then twelve short rules and a "do not" list. An agent reads it before touching UI, and the rules are written to be checked, not admired:

- **Roles are fixed, values are not.** A project's direction changes colour, font, radius and motion values. It never renames a role, so every component spec keeps working.
- **Every state is designed.** Loading, empty, error and success; default, hover, focus-visible, pressed, disabled and loading for controls.
- **Focus is always visible** and touch targets are at least 44px.
- **A value outside the tokens is a bug.**

In HyperSkill, the design phase runs `init`, fills the values from the chosen direction, and keeps the `contrast` output as the evidence for its gate. The front-end phase imports `tokens.css` and builds the components from the specs before any screen.

<br>

## Borrow from real products, with credit

The [Sitepeel DESIGN.md library](https://github.com/Josephbadigar/design-md) measures 409 public sites. Its index ships here, so you can find a reference by font, theme or a colour you like and save it with its credit on top:

```bash
python3 skills/hyperdesign/scripts/ds.py find --near '#E4572E' --theme light
python3 skills/hyperdesign/scripts/ds.py ref linear.app --out docs/design-reference
```

Borrow structure and ratios from a reference: scale, density, how surfaces step. Not a brand's colours, fonts or logo.

<br>

## What's in the repo

| Path | What it is |
| --- | --- |
| [`skills/hyperdesign/DESIGN.md`](skills/hyperdesign/DESIGN.md) | The system as a DESIGN.md: generated token block, then the rules |
| [`skills/hyperdesign/tokens/tokens.json`](skills/hyperdesign/tokens/tokens.json) | The source of truth. Edit this, then `ds.py build` |
| [`skills/hyperdesign/tokens/tokens.css`](skills/hyperdesign/tokens/tokens.css) | Generated. Light, dark, theme islands, reduced motion, type classes |
| [`skills/hyperdesign/references/`](skills/hyperdesign/references) | Components, foundations, the ten-point polish pass, sources |
| [`skills/hyperdesign/components/gallery.html`](skills/hyperdesign/components/gallery.html) | Every component in every state, built only from `tokens.css` |
| [`skills/hyperdesign/scripts/ds.py`](skills/hyperdesign/scripts/ds.py) | `build`, `contrast`, `palette`, `find`, `ref`, `init` |
| [`skills/hyperdesign/library/`](skills/hyperdesign/library) | The Sitepeel index, its licence and its notice |
| [`tools/readme_art.py`](tools/readme_art.py) | Draws the pictures on this page from the tokens |
| [`tests/`](tests) | `python3 -m unittest discover tests` |

The pictures above are drawn from `tokens.json` by `tools/readme_art.py`, so they change when the system does.

<br>

## Credits and licence

hyperdesign is MIT licensed ([`LICENSE`](LICENSE)).

The DESIGN.md library index in `skills/hyperdesign/library/` is by **Sitepeel ([sitepeel.dev](https://sitepeel.dev))**, maintained at [Josephbadigar/design-md](https://github.com/Josephbadigar/design-md), and used under [CC BY 4.0](skills/hyperdesign/library/LICENSE-CC-BY-4.0). It is copied unmodified; see its [`NOTICE.md`](skills/hyperdesign/library/NOTICE.md). Brand names belong to their owners, and each library file measures a public site rather than that brand's official system.

The DESIGN.md format follows the one Google published with Stitch. The component and motion ideas came from 29 saved design posts, each listed with what it gave in [`sources.md`](skills/hyperdesign/references/sources.md); no code was copied from any of them.
