<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/hero-dark.svg">
  <img alt="hyperdesign: the same invite card built from the system, in its light and dark themes" src="assets/hero-light.svg" width="100%">
</picture>

<br>

<a href="LICENSE"><img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-2B45D8?style=flat-square"></a>
<a href="skills/hyperdesign/library/NOTICE.md"><img alt="Library index under CC BY 4.0" src="https://img.shields.io/badge/library-CC%20BY%204.0-17804B?style=flat-square"></a>
<img alt="Python 3, standard library only" src="https://img.shields.io/badge/python-stdlib%20only-16161A?style=flat-square">
<img alt="Claude Code plugin" src="https://img.shields.io/badge/Claude%20Code-plugin-C9D63B?style=flat-square&labelColor=16161A">

**[Start](#start)** · **[Components](#components)** · **[Tokens](#tokens)** · **[With HyperSkill](#with-hyperskill)** · **[Credits](#credits)**

</div>

<br>

**hyperdesign is a design system an agent can follow as exactly as a person can.** You edit one `tokens.json`. It becomes one `tokens.css`, a `DESIGN.md` that agents read before any UI change, specs for 50 components in every state, patterns for common flows, and a contrast check that runs before anything ships.

<br>

## Start

```bash
python3 skills/hyperdesign/scripts/ds.py init ./my-app            # DESIGN.md + design/tokens.css
python3 skills/hyperdesign/scripts/ds.py palette --brand '#E4572E' # your colour, every role derived
python3 skills/hyperdesign/scripts/ds.py --project ./my-app contrast
```

Import `design/tokens.css` once and style only with its variables. As a Claude Code plugin: `/plugin marketplace add raj742133/hyperdesign`, then `/plugin install hyperdesign@hyperdesign`. Nothing to install beyond Python 3.

<br>

## Components

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/components-dark.svg">
  <img alt="Buttons, inputs, toggles, tabs, badges, a toast, progress steps, a stat card and a skeleton, each in its states" src="assets/components-light.svg" width="100%">
</picture>

Every component has its anatomy, states, motion and accessibility notes in [`components.md`](skills/hyperdesign/references/components.md). Open [`gallery.html`](skills/hyperdesign/components/gallery.html) in a browser to see them move, in both themes.

[`patterns.md`](skills/hyperdesign/references/patterns.md) shows how they combine into forms, sign-in, onboarding, search, settings and dashboards, and [`guidance.md`](skills/hyperdesign/references/guidance.md) covers interface writing, accessibility and versions. [`examples/website`](examples/website) is a whole sample site built only from the system.

**React:** [`packages/react`](packages/react) has the components as an installable React library, built from the same tokens and tested in a simulated browser.

<br>

## Tokens

<table>
<tr>
<td width="50%" valign="top">

**Colour by role.** Components ask for `--color-primary`, never a hex. Light and dark define the same 42 roles, so a theme switch changes values, not code.

</td>
<td width="50%" valign="top">

**Measured, not eyeballed.** `contrast` checks 57 pairs per theme: 4.5:1 for text, 3:1 for controls, focus and chart series. Every pair passes today.

</td>
</tr>
</table>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/palette-dark.svg">
  <img alt="Colour roles in four groups, each with its hex and its contrast against the page" src="assets/palette-light.svg" width="100%">
</picture>

<br><br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/type-dark.svg">
  <img alt="Eleven type steps on a 1.25 ratio, display down to caption" src="assets/type-light.svg" width="100%">
</picture>

<p align="center"><sub>Eleven steps on a 1.25 ratio from a 16px body. Display, h1 and h2 scale fluidly. Three weights.</sub></p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/motion-dark.svg">
  <img alt="Three spring curves with the time each takes to settle" src="assets/motion-light.svg" width="100%">
</picture>

<p align="center"><sub>Springs compiled to CSS <code>linear()</code>, so they run without JavaScript. Reduced motion turns every move into a short fade.</sub></p>

<br>

## With HyperSkill

hyperdesign is the design layer of [HyperSkill](https://github.com/raj742133/HyperSkill), and it works the same in any project.

- **Design phase:** `init`, fill the values from the chosen direction, keep the `contrast` output as the gate's evidence.
- **Front-end phase:** import `tokens.css`, build the components from the specs before any screen.
- **The one rule:** roles are fixed, values are not. A value outside the tokens is a bug.

<details>
<summary><b>Borrow from real products, with credit</b></summary>
<br>

The [Sitepeel DESIGN.md library](https://github.com/Josephbadigar/design-md) measures 409 public sites, and its index ships here. `ds.py find --near '#E4572E'` finds sites with a close accent; `ds.py ref linear.app` saves one with its credit on top. Borrow structure and ratios, never a brand's colours, fonts or logo.

</details>

<details>
<summary><b>What's in the repo</b></summary>
<br>

| Path | What it is |
| --- | --- |
| [`DESIGN.md`](skills/hyperdesign/DESIGN.md) | The system for agents: token block, twelve rules, a "do not" list |
| [`tokens/`](skills/hyperdesign/tokens) | `tokens.json` (edit this) and the generated `tokens.css` |
| [`references/`](skills/hyperdesign/references) | Components, patterns, guidance, foundations, the polish pass, sources |
| [`components/gallery.html`](skills/hyperdesign/components/gallery.html) | Every component in every state |
| [`scripts/ds.py`](skills/hyperdesign/scripts/ds.py) | `build`, `contrast`, `palette`, `find`, `ref`, `init` |
| [`examples/website`](examples/website) | Waybill, a sample site built only from the system |
| [`packages/react`](packages/react) | `@hyperdesign/react`: the components for React, with tests (`npm test`) |
| [`tools/readme_art.py`](tools/readme_art.py) | Draws every picture on this page from the tokens |
| [`tests/`](tests) | `python3 -m unittest discover tests` |

</details>

<br>

## Credits

MIT licensed. The library index in `skills/hyperdesign/library/` is by **Sitepeel ([sitepeel.dev](https://sitepeel.dev))**, maintained at [Josephbadigar/design-md](https://github.com/Josephbadigar/design-md), used unmodified under [CC BY 4.0](skills/hyperdesign/library/LICENSE-CC-BY-4.0) ([notice](skills/hyperdesign/library/NOTICE.md)); brand names belong to their owners. The DESIGN.md format follows Google's Stitch. Component and motion ideas came from 29 saved design posts, listed in [`sources.md`](skills/hyperdesign/references/sources.md); no code was copied from them.

<br>

<p align="center"><sub>Every picture on this page is drawn from <code>tokens.json</code>, so it changes when the system does.</sub></p>
