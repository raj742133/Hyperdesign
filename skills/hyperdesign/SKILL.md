---
name: hyperdesign
description: hyperdesign, a design system for agents and people - role-based colour tokens (light and dark), a 1.25 type scale, a 4px spacing grid, springs for motion, specs for 87 components (animated flows, landing-page effects, GPU backgrounds, showcase pieces and scroll effects among them), an icon set of 79 and a gallery of them in every state, patterns for common flows, writing and accessibility guidance, in the DESIGN.md format. Use when designing a product, to write its tokens and DESIGN.md; when building its front end, as the only source of styles and components, to derive a palette from one brand colour, or to pull a credited reference from the Sitepeel DESIGN.md library.
---

# hyperdesign

The base a front end is designed and built on, by an agent or a person. Its **roles** (colour roles, type steps, spacing, radius, motion, component specs) are fixed; its **values** are defaults until a project's direction replaces them. Taste skill or Hallmark decide the look; this system is what the look is written into, and what the build imports.

| File | What it is |
| --- | --- |
| `DESIGN.md` | The system as a DESIGN.md: token block, then the rules. Copied to a project's root. |
| `tokens/tokens.json` | Source of truth. Edit this, then `ds.py build`. |
| `tokens/tokens.css` | Generated. The one file the build imports: light, dark (system or `data-theme`), reduced motion, type classes. |
| `references/foundations.md` | Colour, type and motion: the reasoning and where it came from. |
| `references/components.md` | Every component: anatomy, states, motion, accessibility. |
| `references/patterns.md` | Flows built from the components: forms, sign-in, onboarding, search, tables, settings, states, dashboards, marketing pages. |
| `references/guidance.md` | Interface writing, accessibility rules, versioning. |
| `references/icons.md` | The icon set: 79 Lucide shapes, sizes, when an icon needs a label, how to add one. |
| `references/polish.md` | The ten-point polish pass before each gate. |
| `references/sources.md` | Credit: the Sitepeel DESIGN.md library and the 29 saved design reels. |
| `components/gallery.html` | Every component in every state, light and dark, built only from `tokens.css`. |
| `library/` | Index of the Sitepeel DESIGN.md library (CC BY 4.0, credited in `NOTICE.md`). |
| `scripts/ds.py` | build, contrast, palette, find, ref, init (standard library only). |

## When designing (HyperSkill's design phase calls this)

1. **References.** Take the owner's 2-3 reference products. Look each up: `ds.py find --font NAME`, `--near HEX`, `--theme dark`, `--category Fintech`. Save the closest one or two: `ds.py ref linear.app` writes `docs/design-reference/linear.app.md` with Sitepeel's credit on top. Borrow structure and ratios, never a brand's colours, fonts or logo.
2. **Start the project's system.** `ds.py init .` copies `DESIGN.md` to the project root and `tokens.json` + `tokens.css` to `design/`. Existing files are kept unless `--force`.
3. **Fill the values from the direction.** Taste skill or Hallmark has picked the look; write its fonts, radius and motion feel into `design/tokens.json`. For colour, `ds.py palette --brand HEX` derives every brand role from one colour (golden-ratio rule) and measures it; keep or adjust, never rename a role.
4. **Rebuild and measure.** `ds.py --project . build` rewrites `design/tokens.css` and the token block of the project's `DESIGN.md`; `ds.py --project . contrast` must report 0 failures in light and dark. Paste its output into `docs/design.md`: that is the `contrast-measured` gate evidence.
5. **Mockups.** Build each core screen in `docs/design/` from `tokens.css` and the specs in `references/components.md`, with its empty and error state and a phone-width view. Open `components/gallery.html` next to them as the reference for states.
6. **Polish and check.** `references/polish.md`, then an accessibility and phone-width check (in HyperSkill: `hs-a11y-review`, `hs-responsive`, `impeccable`).

## When building the front end

Import the project's `design/tokens.css` once, after the fonts: `tokens.css` names Geist and Geist Mono but does not load them, so add `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;650&family=Geist+Mono:wght@400&display=swap">` (or self-host them) first, or the page falls back to the system font. Build the base components from `references/components.md` before any screen, and put them on a `/design` page in every state (the gallery is the model). Components use only the `--color-*`, `--space-*`, `--radius-*`, `--text-*`, `--duration-*`, `--ease-*` and `--icon-*` variables, and icons only from `icons/` (inline the `sprite.svg` symbols, or use the React `Icon`); a value outside them is a bug. A change to the look goes into `design/tokens.json`, then `ds.py --project . build`, then `ds.py --project . contrast`.

## Effects, for landing pages only

`references/components.md#effects` specs a showy layer: text that rises in or decodes, an aurora, a grid that lights under the pointer, cards that tilt or light up, a marquee, scroll reveals and a hero built from them. In React they are `TextReveal`, `Aurora`, `SpotlightCard`, `Marquee`, `Hero` and the rest. Use them on marketing pages, launches and first-run heroes, at most one moving background and one headline effect per view. Keep them out of the product's working screens (forms, tables, settings), where motion only marks a change of state. Every effect takes colour roles, pauses off screen and stills under reduced motion. `references/components.md#backgrounds` adds WebGL backgrounds (`MeshGradient`, `LightRays`, `FlowLines`, `DotField`, also `Hero background="mesh"`) with a CSS fallback, and `#showcase` the pieces a landing page is built from: `Dock`, `BentoGrid`, `Carousel`, `CardStack`, `AnimatedList`, `Terminal`, `DeviceFrame`. `#scroll` adds effects tied to scrolling: `ScrollZoom` (a hero that zooms out into a card), `StackingCards`, `ShrinkHeader`, `SnapSections` and `MaskReveal`, one scroll-linked piece per screen. Reach for these before any outside component library.

## Commands

```
python3 scripts/ds.py build [--check]
python3 scripts/ds.py contrast [--all] [--json]
python3 scripts/ds.py palette --brand '#E4572E'
python3 scripts/ds.py find --near '#E4572E' --theme light --limit 10
python3 scripts/ds.py ref stripe.com --out docs/design-reference
python3 scripts/ds.py init PROJECT_DIR
```

`ref` downloads from raw.githubusercontent.com (the address in the index); offline, pass `--from FILE`.

## Limits

- Default values are a neutral start, not a brand. A project that ships them unchanged has skipped its direction.
- `contrast` measures the token pairs the roles promise; text over images, gradients or opacity still need measuring on the built page.
- The library's DESIGN.md files measure public sites; they are references, not licences to copy a brand.
