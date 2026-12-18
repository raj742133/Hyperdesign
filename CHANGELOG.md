# Changelog

Versions follow `skills/hyperdesign/references/guidance.md`: major when something an app relies on changes, minor when something is added, patch when a value is tuned.

## 1.8.0

Added
- Charts, written from scratch as SVG on the chart colour roles: a sparkline that says its range in words, a line chart (up to five series, a crosshair tooltip, arrow keys to read each point aloud, an optional pill on the peak), a donut chart that shows a slice's share when its row is hovered or focused and groups past five as Other, and a bar list for rankings. Every chart keeps its numbers in a table or list for screen readers, draws in once when first seen and is still with less motion asked.
- Inputs for values a text box handles badly: a one-time code field (one real input with `autocomplete="one-time-code"`, so paste and the phone's suggestion work), a tag field (Enter or a comma adds, duplicates are refused, two Backspaces remove) and a number field (a spinbutton with locale formatting, hold-to-repeat buttons and a value that rolls in from the way it moved).
- `DateRangePicker`, the spec that had no component: presets, two months, a range previewed under the pointer, and a comparison period (previous period or same dates last year) drawn as a dashed ghost outline. Nothing changes until Apply. With `comparePeriod` and `formatRange` helpers.
- Interactions: animated beams between nodes, a before and after compare slider, a card that grows into a dialog and shrinks back to its place, the wallet card stack and the success receipt (both specs that had no component). Each has a still version and says its meaning in words.
- Charts, Inputs and Interactions sections in `references/components.md`, sound and haptics guidance in `references/guidance.md`, credit in `references/sources.md` for the libraries whose ideas were used (no code copied), and a docs page with live demos for each.
- `@hyperdesign/react` 0.7.0 with 14 more components and 21 more tests.

Fixed
- The docs build no longer trips when a demo calls a method such as `toLocaleString`.

## 1.7.0

Added
- Scroll effects, written from scratch on the tokens: a hero that zooms out from full-bleed into a framed card as you scroll (`ScrollZoom`), feature cards that pin and pile up with the covered ones stepping back (`StackingCards`), a big page title that shrinks into a slim pinned bar (`ShrinkHeader`), full-height panels that snap one at a time with dots to jump between them (`SnapSections`), and pictures uncovered by a wipe from any side as they settle from a slight zoom (`MaskReveal`). The scroll-linked ones write one variable a frame and move only transforms, so nothing re-renders or reflows while scrolling; they follow the nearest scrolling box or the page, and hold their settled state with less motion asked.
- `Reveal variant="tilt"`: a block that stands up from 14 degrees back, for galleries.
- A Scroll section in `references/components.md`, a docs page for each with live demos, and new demos for blur in and tilt in on the Reveal page.
- `@hyperdesign/react` 0.6.0 with 5 more components, the `scrollParent` helper and 10 more tests.

## 1.6.0

Added
- GPU backgrounds, written from scratch as small WebGL shaders on the colour roles: a mesh gradient of silk folds, light rays from the top, flow lines that bend round the pointer, and a dot field that glows under the pointer and ripples on a click (2D canvas). They start on screen, sleep off screen and in a hidden tab, draw one still frame under reduced motion, and show a CSS gradient of the same roles where WebGL is missing or lost. `Hero` takes them as `background="mesh" | "rays" | "flow" | "dots"`.
- Showcase components for landing pages: a dock that swells under the pointer, a bento grid of feature cards, a carousel with scroll snap, dots and an autoplay you can pause, a card stack you can swipe or step through, an animated list that fills in row by row, a terminal that types its commands, and browser and phone frames. Each is keyboard and screen-reader ready (one name per dock item, slides named "2 of 4", only the front card reachable, the terminal's whole transcript read at once).
- Three more effects: shiny text, a typewriter that keeps the headline's width, and click sparks.
- Specs for all 14 in `references/components.md` (new Backgrounds and Showcase sections), a docs page each with live demos, and new tiles on the docs home.
- `@hyperdesign/react` 0.5.0 with 15 more components and 16 more tests.

Fixed
- Horizontal steps no longer run neighbouring labels together when they're narrow, and the docs home has room between the hero and the numbers.

## 1.5.0

Added
- Effects, a showy layer for landing pages written from scratch on the tokens: text reveal, scramble text, gradient text, rolling number, word cycle, aurora, grid pattern, spotlight, grain, particles, tilt card, spotlight card, magnetic, glow border, reveal, marquee, scroll progress and an effects hero. Each has a spec in `references/components.md` with when to use it and when not. They take colour roles, never hex, so they follow light, dark and any brand; loops pause off screen and every effect stills under reduced motion.
- `@hyperdesign/react` 0.4.0: 19 effect components (`TextReveal`, `ScrambleText`, `GradientText`, `RollingNumber`, `WordCycle`, `Aurora`, `GridPattern`, `Spotlight`, `Grain`, `Particles`, `TiltCard`, `SpotlightCard`, `SpotlightGroup`, `Magnetic`, `GlowBorder`, `Reveal`, `Marquee`, `ScrollProgress`, `Hero`) and the hooks `useInView` and `useReducedMotion`. CSS and one small canvas, no animation library. 22 more tests.
- A docs page for each effect with a live demo and a snippet to copy; the docs home uses an aurora, grain and a text reveal.
- Waybill's landing page uses them: an aurora and a grid that lights under the pointer in the hero, a headline that rises in, a dashboard card that tilts, a marquee of shops with a Pause button, and feature cards lit where the pointer is.
- An Effects section and picture in the README.

## 1.4.0

Added
- A documentation site in `docs/`, built with hyperdesign itself and ready for GitHub Pages: getting started, foundations with every token in light and dark, all 79 icons with search, the 9 patterns, guidance, and a page for each of the 55 React components. Each component page runs its examples live next to a snippet to copy, and lists its props (read from the TypeScript source), its type shapes and its spec. Search with ⌘K, and a theme switch.
- `tools/build_docs.mjs` builds the site from `packages/react/src`, the references and `docs-src/demos.tsx`; `--check` fails when `docs/` is out of date. 5 more tests open every page in jsdom and check that it renders, that every link resolves, that snippets carry their imports and that search finds pages and icons.

Fixed
- `useTheme` and `ThemeSwitch` no longer break a page where reading storage throws, as in a sandboxed frame; the theme follows the system and the switch still works for the visit.

## 1.3.0

Added
- An icon set: 79 icons from Lucide 1.92.0 (ISC, credited in `icons/NOTICE.md`) in four groups, as single SVGs, an inline sprite and JSON, with `references/icons.md` for the rules. Tokens `--icon-sm`, `--icon-md`, `--icon-lg` (16, 20, 24px) and a stroke for each, so all three read the same weight. `tools/build_icons.py` keeps every copy in step.
- `@hyperdesign/react` 0.3.0: `Icon`, `ICONS` and `ICON_NAMES`. Banners and toasts show their tone as an icon too.
- An Icons section in the gallery and a picture of the set in the README.

Changed
- React components draw their icons from the set instead of text glyphs and one-off SVGs: close and remove buttons, calendar arrows, breadcrumbs, the menu button, sort arrows, stat changes, ticks. Icons default to 20px (was 18px).
- Waybill uses the set in place of its own drawn icons, and adds icons to the stat changes and the phone menu.

## 1.2.0

Added
- Flows, components that show something moving through stages, with specs and gallery drawings: animated steps (the line fills with the spring, the check draws in, the next ring grows), timeline (plays in once; live events slide in and pulse once), step flow (panels slide the way you're going, focus moves to the new heading), onboarding checklist (with a progress ring; folds away once done), progress ring, task flow (live stages, with Retry on a failure). Motion runs only on a change of state or once on first view, and drops to a fade under reduced motion.
- `packages/react`: `@hyperdesign/react` 0.2.0, the components as a React library built only from the tokens, now with the flows: `Steps` (animated), `Timeline`, `StepFlow`, `OnboardingChecklist`, `ProgressRing`, `TaskFlow`. 61 tests run in jsdom. Not published to npm.

Changed
- The onboarding pattern uses a step flow and an onboarding checklist.

Fixed
- Top bar spec and Waybill: on phones the menu button stays at the right edge instead of sitting next to the brand.

## 1.1.0

Added
- Colour roles `on-primary-muted` (secondary text on a primary band) and `chart-1` to `chart-5` (chart series), measured in both themes: 57 pairs per theme now pass.
- Component specs: slider, file upload, single date picker, top bar, sidebar, breadcrumbs, pagination, footer, dropdown menu, tooltip, popover, drawer, command palette, avatar, accordion, pricing card, chip, progress bar, banner, keyboard key, band. All drawn in the gallery, with checkbox and radio styles that were missing.
- `references/patterns.md`: forms, sign-in, onboarding, search, tables and bulk actions, settings, empty and error states, dashboards, marketing pages.
- `references/guidance.md`: interface writing, accessibility rules, versioning.
- `ds.py palette` now derives `on-primary-muted` and `chart-1` from the brand colour too.

Changed
- The chart card spec uses `chart-1` to `chart-5` instead of `primary` and `accent`.
- `SKILL.md` and `DESIGN.md` say how to load the Geist fonts, which `tokens.css` names but does not load.

## 1.0.0

First release: tokens, DESIGN.md, 24 component specs, gallery, `ds.py`.
