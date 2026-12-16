# @hyperdesign/react

React components for [Hyperdesign](../../README.md), built only from its tokens. Every colour, space, radius, type step and motion value comes from `tokens.css`, so a change to `tokens.json` restyles every component, in light and dark.

## Install

It isn't on npm yet. Build it from this repo and install the packed file:

```bash
cd packages/react
npm install
npm run build
npm pack                         # makes hyperdesign-react-0.4.0.tgz
cd ../../../your-app && npm install ../hyperdesign/packages/react/hyperdesign-react-0.4.0.tgz
```

React 18 or 19 is a peer dependency. There are no other runtime dependencies.

## Use

Load the fonts, then the tokens, then the component styles, once:

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;700&family=Geist+Mono:wght@400;500&display=swap" rel="stylesheet">
```

```tsx
import "@hyperdesign/react/tokens.css";
import "@hyperdesign/react/styles.css";
import { Button, TextField, ToastProvider, useToast } from "@hyperdesign/react";

function Save() {
  const toast = useToast();
  return <Button onClick={() => toast({ message: "Saved", tone: "success" })}>Save</Button>;
}

export default function App() {
  return (
    <ToastProvider>
      <TextField label="Email" hint="We send receipts here" validate={(v) => (v.includes("@") ? undefined : "Add the @ and the domain.")} />
      <Save />
    </ToastProvider>
  );
}
```

To use your own brand, run `ds.py palette --brand '#E4572E'` in the Hyperdesign repo and load your generated `tokens.css` instead of the one shipped here.

## What's in it

Each component follows its spec in [`components.md`](../../skills/hyperdesign/references/components.md): states, keyboard, screen-reader names and motion.

| Group | Components |
| --- | --- |
| Controls | `Button`, `IconButton`, `HoldButton`, `TextField` (input and textarea, with live feedback), `Select`, `Switch`, `Checkbox`, `Radio`, `RadioGroup`, `Tabs`, `SegmentedControl`, `BottomTabBar`, `Slider`, `FileUpload`, `Spinner` |
| Navigation | `TopBar` (folds into a menu sheet below 860px), `Sidebar`, `Breadcrumbs`, `Pagination`, `Footer`, `useCommandK` |
| Overlays | `Modal` (a sheet on phones), `Drawer`, `Menu`, `Tooltip`, `Popover`, `CommandPalette` |
| Content | `Card`, `Stat` (counts up once), `ChartCard`, `Table` (sorting, loading, empty), `Avatar`, `AvatarGroup`, `Accordion`, `PricingCard`, `Chip`, `ProgressBar`, `Banner`, `Badge`, `Kbd`, `Band` |
| Feedback | `ToastProvider` and `useToast`, `Skeleton`, `EmptyState`, `ErrorState`, `SelectionToolbar`, `ThemeSwitch` and `useTheme` |
| Dates | `Calendar`, `DatePicker` (takes typed dates in the person's own order) |
| Icons | `Icon` (79 icons, `sm`, `md` or `lg`; give it a `label` only when it carries meaning on its own), `ICONS`, `ICON_NAMES` |
| Flows | `Steps` (animated: the line fills with the spring, the check draws in, optional play-in), `Timeline`, `StepFlow`, `OnboardingChecklist`, `ProgressRing`, `TaskFlow` |

Helpers are exported too: `pageRange`, `matchCommands`, `sortRows`, `initials`, `formatBytes`, `monthGrid`, `parseDate`, `formatDate`, `addDays`, `addMonths`.

Not built yet, still spec only: the wallet card stack, the success receipt and the date-range picker with a comparison period.

## Rules it keeps

- Overlays close on Esc and give focus back to what opened them; modal ones keep Tab inside and stop the page behind from scrolling.
- Lists of options (tabs, segmented control, menu, calendar) move with the arrow keys, Home and End.
- Motion uses the token springs and durations, and drops to an instant change under `prefers-reduced-motion`.
- Hit areas are at least 44px, even on small buttons.

## Tests

```bash
npm test
```

94 tests run the components in a simulated browser (jsdom): keyboard paths, focus return, screen-reader names, sorting, file size errors, typed dates, steps that stagger and read out where you are, a wizard that keeps answers and moves focus, live stages that announce a failure, effects that split text for the eye but keep it whole for screen readers, pointer lighting, a marquee that pauses, and every effect stilled under reduced motion. They also check that the styles use no raw colours, that every variable is a real token, that every class a component uses has a style, and that the package ships the current `tokens.css`. Five of them open every page of the docs site and check it renders and its links resolve.
