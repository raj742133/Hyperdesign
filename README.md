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

**[Docs](https://raj742133.github.io/Hyperdesign/)** · **[Flows](#flows)** · **[Effects](#effects)** · **[Components](#components)** · **[Icons](#icons)** · **[Patterns](#patterns)** · **[React](#react)** · **[Waybill](#waybill-the-sample-site)** · **[Tokens](#tokens)** · **[Start](#start)**

</div>

<br>

**hyperdesign is a design system an agent can follow as exactly as a person can.** You edit one `tokens.json`. It becomes one `tokens.css`, a `DESIGN.md` that agents read before any UI change, specs for 87 components in every state, 79 icons, 9 patterns, a React library of 94 components (landing-page effects, GPU backgrounds, showcase pieces and scroll effects among them), and a contrast check that runs before anything ships.

<table>
<tr>
<td align="center" width="20%"><h3>82</h3><sub>components, each with states, keys and words</sub></td>
<td align="center" width="20%"><h3>79</h3><sub>icons at three sizes, one weight</sub></td>
<td align="center" width="20%"><h3>74</h3><sub>React components, 94 tests</sub></td>
<td align="center" width="20%"><h3>42</h3><sub>colour roles, light and dark</sub></td>
<td align="center" width="20%"><h3>57</h3><sub>contrast pairs checked per theme</sub></td>
</tr>
</table>

<br>

## Flows

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/flows-dark.svg">
  <img alt="Six animated flow components: steps whose line fills and check draws in, a timeline that takes a new event, a three-step setup flow, an onboarding checklist with a progress ring, progress rings, and a task flow that runs, fails and offers Retry" src="assets/flows-light.svg" width="100%">
</picture>

<p align="center"><sub>Looped here to show the motion. In a product each one moves only when its state changes, and reduced motion freezes it on the end.</sub></p>

| Flow | What moves | React |
| --- | --- | --- |
| Animated steps | The line fills with the spring, the check draws in, the ring hops to the next step | `<Steps playIn />` |
| Timeline | A new event rises in at the top and pulses once, older ones fold away | `<Timeline />` |
| Step flow | Panels slide forward and back, the frame eases to the new height, focus goes to the heading | `<StepFlow />` |
| Onboarding checklist | Each tick draws in and the ring fills, then the list folds once all are done | `<OnboardingChecklist />` |
| Progress ring | The arc fills with the spring and reads out in words | `<ProgressRing />` |
| Task flow | Stages run, finish or fail with a reason and Retry, each change read out | `<TaskFlow />` |

<br>

## Effects

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/effects-dark.svg">
  <img alt="Six animated effects: a headline whose words rise in out of a blur with two words painted, an aurora of drifting lights behind a headline, a number whose digits roll into place and a word that cycles, spotlight cards lit by a moving pointer, a light that laps the border of a pricing card, and two rows of shop names that scroll without end" src="assets/effects-light.svg" width="100%">
</picture>

<p align="center"><sub>The showy layer for landing pages, launches and empty heroes, written from scratch on the same tokens. Loops pause off screen; reduced motion stills every one.</sub></p>

| Group | Effects | React |
| --- | --- | --- |
| Text | Words or letters rise in out of a blur, letters that decode, words painted with a drifting gradient, a light that sweeps across a label, digits that roll, one word in a headline that cycles, a headline that types and deletes its last words | `<TextReveal />` `<ScrambleText />` `<GradientText />` `<ShinyText />` `<RollingNumber />` `<WordCycle />` `<Typewriter />` |
| Backgrounds | Drifting aurora, a grid or dots that light under the pointer, a spotlight that follows it, film grain, joined particles on a canvas | `<Aurora />` `<GridPattern />` `<Spotlight />` `<Grain />` `<Particles />` |
| GPU backgrounds | Silk folds of four colours that lean to the pointer, rays of light from the top, flowing lines that bend round the pointer, a dot grid that glows under it and ripples on a click. WebGL, with a CSS gradient where it is missing | `<MeshGradient />` `<LightRays />` `<FlowLines />` `<DotField />` |
| Surfaces | Cards that lean in 3D, cards whose surface and border light up near the pointer, a button pulled towards it, a light that laps a border, sparks where a click lands | `<TiltCard />` `<SpotlightCard />` `<SpotlightGroup />` `<Magnetic />` `<GlowBorder />` `<ClickSpark />` |
| Scroll | Blocks that play in on view one after another, an endless row with a Pause button, a reading progress bar | `<Reveal />` `<Marquee />` `<ScrollProgress />` |
| Heroes | A landing hero built from the rest: a background (any of the above), a headline that rises in, the actions and a product picture | `<Hero />` |
| Showcase | A dock that swells under the pointer, a bento grid of feature cards, a carousel and a swipeable card stack, a feed that fills in row by row, a terminal that types its commands, browser and phone frames | `<Dock />` `<BentoGrid />` `<Carousel />` `<CardStack />` `<AnimatedList />` `<Terminal />` `<DeviceFrame />` |
| Scroll effects | A hero that zooms out into a card, feature cards that stack as you scroll, a big title that shrinks into a bar, full-height sections that snap, pictures uncovered by a wipe, and tilt-in and blur-in reveals | `<ScrollZoom />` `<StackingCards />` `<ShrinkHeader />` `<SnapSections />` `<MaskReveal />` `<Reveal variant="tilt" />` |
| Interactions | Lights that run along lines between nodes, a before and after slider, a card that grows into a dialog and back, a wallet of cards to pick from, a receipt that prints out of a slot | `<BeamDiagram />` `<CompareSlider />` `<ExpandableCard />` `<WalletStack />` `<SuccessReceipt />` |

Charts and inputs for working screens came in 1.8.0 too: a sparkline, a line chart you can read point by point with the arrow keys, a donut, a bar list, one-time code, tag and number fields, and a date-range picker with a comparison period. Every chart keeps its numbers in words for screen readers.

Every effect takes colour roles (`primary`, `accent`, `chart-3`), never hex, so it follows light and dark and any brand the tokens are built from. They are CSS, a canvas and small WebGL shaders written for this library, with no animation library, and they render on the server with their text in place. The rules for when to use one, and when not to, are in [`components.md`](skills/hyperdesign/references/components.md#effects).

<br>

## Components

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/components-dark.svg">
  <img alt="Buttons, inputs, toggles, tabs, badges, a toast, progress steps, a stat card and a skeleton, each in its states" src="assets/components-light.svg" width="100%">
</picture>

<br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/catalog-dark.svg">
  <img alt="Sixteen more components: top bar, sidebar, breadcrumbs and pagination, filter chips, slider, file upload, date picker, dropdown menu, tooltip and popover, command palette, avatars and chips, banners, pricing card, accordion, data table, empty state and keyboard keys" src="assets/catalog-light.svg" width="100%">
</picture>

Every component has its anatomy, states, keyboard map, words and motion in [`components.md`](skills/hyperdesign/references/components.md). Open [`gallery.html`](skills/hyperdesign/components/gallery.html) in a browser to try them all, in both themes.

<details>
<summary><b>All 87 components</b></summary>
<br>

| Group | Components |
| --- | --- |
| Controls | Button, icon button, hold-to-confirm button, input with live feedback, select and combobox, toggle switch, checkbox and radio, tabs with a sliding highlight, segmented control, bottom tab bar, slider, file upload, date picker |
| Navigation | Top bar, sidebar, breadcrumbs, pagination, footer |
| Overlays | Dropdown menu, tooltip, popover, drawer, command palette |
| Content | Card, stat with count-up, chart card, table, wallet card stack, avatar, accordion, pricing card, chip, progress bar, banner, keyboard key, band |
| Feedback | Toast, modal and sheet, skeleton to content, empty state, error state, success receipt, connected progress, selection toolbar, theme switch, loader |
| Flows | Animated steps, timeline, step flow, onboarding checklist, progress ring, task flow |
| Effects | Text reveal, scramble text, gradient text, shiny text, rolling number, word cycle, typewriter, aurora, grid pattern, spotlight, grain, particles, tilt card, spotlight card, magnetic, glow border, click spark, reveal, marquee, scroll progress, effects hero |
| Backgrounds | Mesh gradient, light rays, flow lines, dot field |
| Showcase | Dock, bento grid, carousel, card stack, animated list, terminal, device frame |
| Scroll | Scroll zoom, stacking cards, shrink header, snap sections, mask reveal |
| Charts | Sparkline, line chart, donut chart, bar list |
| Inputs | One-time code field, tag field, number field |
| Interactions | Animated beams, compare slider, expanding card |
| Dates and pages | Date-range picker with a comparison period, hero |

</details>

<br>

## Icons

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/icons-dark.svg">
  <img alt="The 79 icons in four groups, actions, navigation, objects and status, with a truck drawn at the three sizes" src="assets/icons-light.svg" width="100%">
</picture>

Lucide shapes, credited in [`icons/NOTICE.md`](skills/hyperdesign/icons/NOTICE.md), sized and stroked from the tokens. Use them as single [SVGs](skills/hyperdesign/icons/svg), as the inline [`sprite.svg`](skills/hyperdesign/icons/sprite.svg), or as `<Icon name="truck" />` in React. [`icons.md`](skills/hyperdesign/references/icons.md) says which size goes where and when an icon needs a label.

<br>

## Patterns

How the components combine into the screens most products need, in [`patterns.md`](skills/hyperdesign/references/patterns.md). [`guidance.md`](skills/hyperdesign/references/guidance.md) adds interface writing, accessibility and versions.

<table>
<tr>
<td width="33%" valign="top"><b>Forms</b><br><sub>One column, labels always visible, errors that say how to fix it, every value kept on failure.</sub></td>
<td width="33%" valign="top"><b>Sign-in and sign-up</b><br><sub>Email first, rules shown before the first try, one banner that blames neither field.</sub></td>
<td width="33%" valign="top"><b>Onboarding</b><br><sub>A step flow for 3 to 5 screens, then a checklist for what can wait. End on the product.</sub></td>
</tr>
<tr>
<td valign="top"><b>Search and filtering</b><br><sub>Results as you type, filters as chips with a count, the query kept in the address.</sub></td>
<td valign="top"><b>Tables and bulk actions</b><br><sub>Skeleton rows, a selection toolbar, a drawer for details, cards on phones.</sub></td>
<td valign="top"><b>Settings</b><br><sub>One long page with headings; toggles apply at once; danger sits last.</sub></td>
</tr>
<tr>
<td valign="top"><b>Empty, loading and error</b><br><sub>All four designed for every screen, partial data included.</sub></td>
<td valign="top"><b>Dashboards</b><br><sub>Open with the finding, one chart per question, the title states the answer.</sub></td>
<td valign="top"><b>Marketing pages</b><br><sub>One headline, a real product view, proof with sources, one closing band.</sub></td>
</tr>
</table>

<br>

## React

[`packages/react`](packages/react) is `@hyperdesign/react`: 108 components built only from the tokens, icons included, keyboard and screen-reader ready, tested in a simulated browser. It isn't on npm yet, so build and pack it from this repo:

```bash
cd packages/react && npm install && npm run build && npm pack
cd ../../../your-app && npm install ../hyperdesign/packages/react/hyperdesign-react-0.7.0.tgz
```

```tsx
import "@hyperdesign/react/tokens.css";
import "@hyperdesign/react/styles.css";
import { Button, Icon, Steps, TaskFlow } from "@hyperdesign/react";

export function Shipping({ at, stages, retry }) {
  return (
    <>
      <Steps playIn current={at} steps={[{ label: "Packed" }, { label: "Picked up" }, { label: "Delivered" }]} />
      <TaskFlow stages={stages} onRetry={retry} />
      <Button><Icon name="printer" /> Print labels</Button>
    </>
  );
}
```

<details>
<summary><b>All 108 React components</b></summary>
<br>

| Group | Components |
| --- | --- |
| Controls | `Button`, `IconButton`, `HoldButton`, `TextField`, `Select`, `Switch`, `Checkbox`, `Radio`, `RadioGroup`, `Tabs`, `SegmentedControl`, `BottomTabBar`, `Slider`, `FileUpload`, `Spinner` |
| Navigation | `TopBar`, `Sidebar`, `Breadcrumbs`, `Pagination`, `Footer`, `useCommandK` |
| Overlays | `Modal`, `Drawer`, `Menu`, `Tooltip`, `Popover`, `CommandPalette` |
| Content | `Card`, `Stat`, `ChartCard`, `Table`, `Avatar`, `AvatarGroup`, `Accordion`, `PricingCard`, `Chip`, `ProgressBar`, `Banner`, `Badge`, `Kbd`, `Band` |
| Feedback | `ToastProvider` and `useToast`, `Skeleton`, `EmptyState`, `ErrorState`, `SelectionToolbar`, `ThemeSwitch` |
| Dates | `Calendar`, `DatePicker`, `DateRangePicker` |
| Flows | `Steps`, `Timeline`, `StepFlow`, `OnboardingChecklist`, `ProgressRing`, `TaskFlow` |
| Effects | `TextReveal`, `ScrambleText`, `GradientText`, `ShinyText`, `RollingNumber`, `WordCycle`, `Typewriter`, `Aurora`, `GridPattern`, `Spotlight`, `Grain`, `Particles`, `TiltCard`, `SpotlightCard`, `SpotlightGroup`, `Magnetic`, `GlowBorder`, `ClickSpark`, `Reveal`, `Marquee`, `ScrollProgress`, `Hero`, with `useInView` and `useReducedMotion` |
| Backgrounds | `MeshGradient`, `LightRays`, `FlowLines`, `DotField` (WebGL and canvas, with a CSS fallback) |
| Showcase | `Dock`, `BentoGrid`, `BentoCard`, `Carousel`, `CardStack`, `AnimatedList`, `Terminal`, `DeviceFrame` |
| Scroll | `ScrollZoom`, `StackingCards`, `ShrinkHeader`, `SnapSections`, `MaskReveal` |
| Charts | `Sparkline`, `LineChart`, `DonutChart`, `BarList` |
| Inputs | `OtpField`, `TagField`, `NumberField` |
| Interactions | `BeamDiagram`, `BeamNode`, `CompareSlider`, `ExpandableCard`, `WalletStack`, `SuccessReceipt` |
| Icons | `Icon`, with `ICON_NAMES` |

Props, the rules it keeps and the tests are in the [package README](packages/react/README.md).

</details>

<br>

## Waybill, the sample site

[`examples/website`](examples/website) is Waybill, a made-up shipping app built only from the system to test it on a real site: a landing page, features with live demos, pricing, sign-in and an order dashboard, in light and dark, from phone to desktop. Its hero has an aurora and a grid that lights under the pointer, a headline that rises in, and a dashboard card that leans towards the pointer; a row of shops scrolls under it, and the feature cards light up where the pointer is. Its "how it works" steps play in with the spring, and the tracking demo moves a parcel through the animated steps.

Clone the repo and open `examples/website/index.html` in a browser. No build step. On sign-in, the password `wrongpass` shows the error state.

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

<br>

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

## Docs

**[raj742133.github.io/Hyperdesign](https://raj742133.github.io/Hyperdesign/)** is the documentation site, built with hyperdesign itself. Every component and flow runs live on its page with its variants, states, props and a snippet to copy, next to its spec. It also has getting started, the tokens in light and dark, all 79 icons with search, and the 9 patterns. Press ⌘K (Ctrl K) to search, and switch the theme from the top bar.

The site is static and lives in [`docs/`](docs/). It is built from the React source, the specs and the demos in [`docs-src/`](docs-src/):

```bash
node tools/build_docs.mjs          # needs npm install in packages/react first
node tools/build_docs.mjs --check  # fails if docs/ is out of date
```

<br>

## Start

```bash
python3 skills/hyperdesign/scripts/ds.py init ./my-app            # DESIGN.md + design/tokens.css
python3 skills/hyperdesign/scripts/ds.py palette --brand '#E4572E' # your colour, every role derived
python3 skills/hyperdesign/scripts/ds.py --project ./my-app contrast
```

Import `design/tokens.css` once and style only with its variables. As a Claude Code plugin: `/plugin marketplace add raj742133/hyperdesign`, then `/plugin install hyperdesign@hyperdesign`. Nothing to install beyond Python 3.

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
| [`icons/`](skills/hyperdesign/icons) | 79 icons: SVGs, sprite, JSON, Lucide licence |
| [`tools/build_icons.py`](tools/build_icons.py) | Rebuilds the sprite, the React icon data and the inlined copies |
| [`tools/readme_art.py`](tools/readme_art.py) | Draws every picture on this page from the tokens, the animated one too |
| [`tests/`](tests) | `python3 -m unittest discover tests` |

</details>

<br>

## Credits

MIT licensed. The library index in `skills/hyperdesign/library/` is by **Sitepeel ([sitepeel.dev](https://sitepeel.dev))**, maintained at [Josephbadigar/design-md](https://github.com/Josephbadigar/design-md), used unmodified under [CC BY 4.0](skills/hyperdesign/library/LICENSE-CC-BY-4.0) ([notice](skills/hyperdesign/library/NOTICE.md)); brand names belong to their owners. The DESIGN.md format follows Google's Stitch. Icon shapes are from [Lucide](https://lucide.dev) (ISC; some from Feather, MIT), [notice](skills/hyperdesign/icons/NOTICE.md). Component and motion ideas came from 29 saved design posts, listed in [`sources.md`](skills/hyperdesign/references/sources.md); no code was copied from them.

<br>

<p align="center"><sub>Every picture on this page is drawn from <code>tokens.json</code>, so it changes when the system does.</sub></p>
