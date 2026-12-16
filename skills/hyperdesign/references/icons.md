# Icons

One set, in `icons/`: 79 shapes from [Lucide](https://lucide.dev) 1.92.0 (ISC, see `icons/NOTICE.md`), drawn with round-ended lines on a 24 grid. Never mix in a second set or an emoji.

## Files

- `icons/svg/<name>.svg`: one file per icon, `currentColor`, for copying into a project.
- `icons/sprite.svg`: every icon as a `<symbol id="i-<name>">`. Inline it once at the top of `<body>` and draw with `<svg class="icon"><use href="#i-truck"/></svg>`. (Inline, because `<use>` of an outside file fails on `file://` and across origins.)
- `icons/icons.json`: the shapes as data, by group, for tools.
- React: `<Icon name="truck" />` from `@hyperdesign/react`.

`python3 tools/build_icons.py` rebuilds the sprite, the JSON, the React data and the copies inlined in the gallery and the Waybill page.

## Sizes

| Token | Size | Stroke | Use |
| --- | --- | --- | --- |
| `--icon-sm` | 16px | `--icon-stroke-sm` 2 | Beside labels, captions, in chips and table headers |
| `--icon-md` | 20px | `--icon-stroke-md` 1.75 | Beside body text, in buttons and menus. The default |
| `--icon-lg` | 24px | `--icon-stroke-lg` 1.5 | On its own: empty states, feature tiles |

The stroke is in grid units, so all three look the same weight on screen (about 1.3 to 1.5px).

## Rules

- An icon takes the colour of the text beside it. Status icons take the status colour: `info`, `circle-check`, `triangle-alert`, `circle-alert` for info, success, warning, danger, so a banner or toast says its tone in shape as well as colour.
- Beside a word, the icon is hidden from screen readers (`aria-hidden`). Alone in a button, the button gets `aria-label`. Alone and meaningful outside a button, the icon gets `role="img"` and a label.
- One icon per meaning across the product: `x` closes and removes, `trash-2` deletes for good, `undo-2` undoes, `chevron-*` moves within a set, `arrow-*` goes somewhere or shows a change.
- Before the label in a button, after it only for `arrow-right` and `external-link`.
- `loader-circle` spins only while something is loading, and stops under reduced motion.

## The set

- **Actions:** check, x, plus, minus, pencil, copy, trash-2, upload, download, link, external-link, printer, refresh-cw, rotate-ccw, undo-2, filter, sliders-horizontal, search, scan-barcode, log-in, log-out
- **Navigation:** chevrons and arrows in four directions, chevrons-up-down, arrow-up-right, menu, ellipsis, ellipsis-vertical, house, layout-dashboard, grip-vertical, command, list
- **Objects:** user, users, bell, inbox, mail, calendar, calendar-range, clock, file, file-text, folder, lock, eye, eye-off, settings, globe, star, heart, tag, credit-card, receipt, store, package, truck, map-pin, chart-line, chart-column, sun, moon, zap, shield-check, sparkles, monitor
- **Status:** info, circle-alert, triangle-alert, circle-check, circle-x, circle-help, loader-circle

To add one, copy its SVG from the same Lucide version into `icons/svg/`, add its name to a group in `icons/groups.json`, and run the build.
