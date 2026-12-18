# Components

Every component reads only `--color-*`, `--space-*`, `--radius-*`, `--text-*`, `--duration-*`, `--ease-*` and `--icon-*` variables, and draws its icons from `icons/` (see `icons.md`). Each one below lists its states and its motion; all of them are drawn in `components/gallery.html`. Where a saved reel gave the idea, the source is named (see `sources.md`).

## Controls

**Button** (primary, secondary, ghost, danger; sm 32px, md 40px, lg 48px tall, hit area 44px minimum).
States: default, hover (`primary-hover`), focus-visible (2px `focus` ring, 2px offset), pressed (`primary-pressed`, `scale(0.97)` over `--duration-instant`), disabled (50% opacity, no pointer), loading (label stays for width, a spinner replaces the icon, `aria-busy`). One primary per view.

**Icon button.** Square, same heights as Button; needs `aria-label`. The icon is `--icon-md` (`--icon-sm` in the sm size) and hidden from screen readers, since the label names the button.

**Hold-to-confirm button** (reel: 13 microinteractions part 2). For destructive actions instead of a dialog: a fill grows left to right over 1.2s while held, releases back with `--ease-spring-snappy` if let go early, fires on full. Keyboard: hold Space or Enter; an `aria-describedby` hint says "Hold to delete". Reduced motion: the fill still shows progress, without the spring.

**Input** (text, email, password, search, textarea). Label above, always visible; hint below in `text-subtle`; error below in `danger-text` with `aria-invalid` and `aria-describedby`.
States: empty, hover (`border-strong`), focus (ring), filled, error, disabled, read-only. **Live feedback** (reel: microinteractions part 2): validate on blur, then on every keystroke once a field has been wrong, and show the fix as it happens (a check replaces the error). Font size 16px or more on phones so iOS does not zoom.

**Select / combobox.** Native `<select>` first. A custom list needs arrow keys, type-ahead, Esc, and the selected option announced.

**Toggle switch** (reels: on/off toggle, sliding bulb switch). Track 44 x 26, thumb 20; on = `primary` track, off = `border-strong` outline. The thumb slides with `--ease-spring` and squashes 10% wider while pressed. `role="switch"` with `aria-checked`. A label says what it turns on, not "On/Off". Use a toggle only when the change applies at once; in a form with Save, use a checkbox.

**Checkbox and radio.** 20px boxes, a 44px hit area through the label. The tick draws in with a 150ms stroke animation.

**Tabs with a sliding highlight** (reel: 13 microinteractions part 1). One pill highlight moves between tabs with `--ease-spring` (it does not fade out and in), measured from the active tab's box. Arrow keys move between tabs, `aria-selected`, panel linked by `aria-controls`. On phones the list scrolls sideways inside itself.

**Segmented control.** Same sliding highlight inside a `surface-sunken` track; 2 to 5 options.

**Bottom tab bar** (reel: elevate your tab bar). Phone only, 3 to 5 items, icon and short label always shown, active item gets the `primary-text` colour and a small pill behind the icon; bar sits on `surface` with a top `border`, respects `env(safe-area-inset-bottom)`. No floating, blurred bar unless the direction asks for it.

**Slider.** Track 4px in `border-strong`, filled part in `primary`, thumb 20px `surface` with `shadow-2` and a 44px hit area. Shows its value beside it or in a tooltip while dragging; arrow keys step, Page Up/Down step by ten, Home/End jump. `role="slider"` with `aria-valuenow` and a `aria-valuetext` that reads as words ("40 minutes"). The thumb follows the finger directly and settles with `--ease-spring-snappy` on release.

**File upload.** A dropzone (`surface-sunken`, 1px dashed `border-strong`, `radius-lg`) that is also a button: click or Enter opens the picker. Says what it takes and the size limit before anything is dropped. Drag over: `primary` dashed border and `primary-tint` fill. Each file becomes a row with name, size, a progress bar, and a remove button; errors sit on the row in `danger-text` ("This file is 12 MB; the limit is 10 MB") and keep the other files.

**Date picker (single date).** A text field that takes typed dates in the user's format plus a calendar button; the calendar opens in a popover, today ringed, the picked day filled in `primary`. Keyboard as in the range picker below.

## Navigation

**Top bar.** Sticky, 64px, `background` at 88% with a 12px blur and a bottom `border`. Brand on the left, 3 to 5 links, then the actions: at most one primary button. The current page's link is `text`, the rest `text-muted`, with a `surface-sunken` hover. Below 860px the links fold into a menu button (icon button, `aria-expanded`) that stays at the right edge (the actions group takes the free space once the links are hidden, so the button never sits beside the brand) and opens a bottom sheet holding the links, the theme switch and the primary action.

**Sidebar.** 232px on `surface` with a right `border`, a list of 4 to 8 items (icon plus label, 40px tall). The current item: `primary-tint` fill and `primary-text`, `aria-current="page"`. Counts sit at the end as neutral badges. Groups get a `caption` heading in `text-subtle`. Below 860px it becomes the bottom tab bar (up to 5 items) or moves into the menu sheet.

**Breadcrumbs.** A `nav` with `aria-label="Breadcrumb"`; links in `text-muted`, the current page in `text` with `aria-current="page"`, separated by a `text-subtle` chevron. On phones only the parent shows, as a back link.

**Pagination.** Previous and Next as buttons, page numbers between them (first, last, current and its neighbours, with an ellipsis); the current page is a `primary-tint` square with `aria-current="page"`. Shows "41 to 60 of 312". On phones: Previous, "Page 3 of 16", Next. For feeds, a Load more button beats infinite scroll.

**Footer.** Top `border`, `space-12` padding. Brand and one line about the product, then 2 to 4 columns of links under `label` headings in `text-subtle`; links in `text-muted`. Two columns on phones, the brand block across both.

## Overlays

Every overlay sits on `surface-raised` with `shadow-3` (in dark, the lighter surface and its edge give the depth), uses the `--z-*` scale, closes on Esc and returns focus to what opened it.

**Dropdown menu.** Opens under its button (flips above near the screen edge), `radius-md`, `space-1` padding, items 36px tall with an optional icon and shortcut hint. Arrow keys move, type-ahead jumps, Enter picks; a destructive item sits last in `danger-text` behind a divider. Appears with a 4px rise and fade over `--duration-fast` with `--ease-out`, from its origin corner. `role="menu"` with `menuitem`s.

**Tooltip.** Only for an icon's name or a shortcut, never for anything the user must read to proceed. Shows after 500ms on hover and at once on keyboard focus; `text` inverted (`text` fill, `background` label), `caption` step, `radius-sm`, an 8px gap. Linked with `aria-describedby`. On touch, a long press shows it.

**Popover.** Like a menu but holds content (a mini form, details, the date picker): `radius-lg`, `space-4` padding, a heading, focus moves into it. Clicking outside closes it unless it holds unsaved input.

**Drawer.** A side panel for details or editing without leaving the list: from the right, 420px (full width on phones, where it becomes the bottom sheet), slides in with `--ease-spring`, overlay behind on phones only. Header with title and close button, body scrolls, footer holds the actions. The list behind stays usable on desktop when the drawer is non-modal.

**Command palette.** Opens on Cmd/Ctrl+K and from a search button in the top bar. A centred dialog, 560px wide, with an input on top and grouped results (Pages, Actions, Recent) under `caption` headings; the highlighted row is `surface-sunken`, shortcut hints at the end in `text-subtle`. Arrow keys move, Enter runs, Esc closes. Empty query shows recent items; no result says so and offers to search everywhere. Scales from 0.98 and fades over `--duration-fast`.

## Content

**Card.** `surface`, 1px `border`, `radius-lg`, padding `space-5` or `space-6`, `shadow-1` at rest. A clickable card raises to `shadow-2` and `translateY(-2px)` on hover; the whole card is one link, not a card with three. Cards grow from their origin when opened (reel: microinteractions part 1).

**Stat with count-up** (reel: microinteractions part 1). Label, big number (`h2` step, tabular numbers), change vs. last period in `success-text` or `danger-text` with an arrow and the period named. The number counts up once, on first view, over `--duration-page`; never on every re-render, and not under reduced motion.

**Chart card** (reel: dashboard dataviz set). Title says the finding, not the metric name ("Signups doubled after launch"). One series in `chart-1`, a comparison in `border-strong` (dashed); several series take `chart-1` to `chart-5` in order, never more than five (group the rest as Other); gridlines in `border`; direct labels instead of a legend where possible; a table view for screen readers.

**Table.** Header row on `surface-sunken`, `label` step; rows 44px, numbers right-aligned and tabular; sticky header on scroll; states: loading (skeleton rows), empty, sorted (arrow on the sorted column, `aria-sort`), paginated.

**Wallet card stack** (reel: Billetera). Cards on one spot, each one behind peeking out 44px lower and 4% smaller; picking one brings it to the front with `--ease-spring-bouncy` and the rest close the gap behind it. It is a radio group: the front card is the checked one, arrow keys bring the next card forward, and each card says its name and "ending in 4242" to screen readers. Cards are printed objects, so they stay light in both themes. With less motion asked the cards swap places with no movement.

**Avatar.** A circle in three sizes (24, 32, 40px) showing a photo or initials on `primary-tint` with `primary-text`. A group overlaps by a quarter with a 2px `background` ring and ends with "+3". Presence is an 8px dot in `success` with a `surface` ring. The person's name is always in text nearby or in `aria-label`.

**Accordion.** Rows with a 44px header button (`aria-expanded`), a `+` that turns to `x` with `--ease-spring-snappy`, the panel below separated by a `border`. Opens with height and fade over `--duration-base`. Several may stay open; `details`/`summary` is the default build.

**Pricing card.** A card per plan: name, price in `h1` with the period in `body-sm`, one line on who it suits, the main action, then ticks in `success`. The recommended plan gets a 2px `primary` border, `shadow-2` and one badge; never more than one. A Monthly/Yearly segmented control above changes the prices in place.

**Chip.** For filters and tags: 32px tall, `radius-pill`, `border-strong` outline; selected fills `primary-tint` with `primary-text` and a check. Removable chips end with a 24px x button that has its own label ("Remove Paris").

**Progress bar.** 8px track in `surface-sunken`, fill in `primary` (or a status colour when it measures something good or bad), `radius-pill`; with a label and the value as words ("3 of 5 steps", "72%"). `role="progressbar"`. Indeterminate only when there is truly no measure.

**Banner.** Inline, across the content it is about: `*-tint` fill, `*-text`, an icon, one or two sentences and at most one action. `role="status"`, or `role="alert"` for errors. Dismissible only if nothing is lost by dismissing.

**Keyboard key.** `kbd` in `font-mono`, `caption` step, `surface-sunken` fill and a 1px `border`, for shortcuts in menus, tooltips and the command palette.

**Band.** A full-width section in a brand fill for one message on a marketing page: `primary` with `on-primary` text and `on-primary-muted` for the secondary line, or `accent` with `on-accent`. One band per page; the rest of the page stays on `background` and `surface-sunken`.

## Feedback

**Toast.** Bottom centre on phones, bottom right on desktop; slides up 8px and fades in over `--duration-base` with `--ease-out`; announced with `role="status"` (errors `role="alert"`); stays 5s, pauses on hover and focus; never the only place an error is shown.

**Modal and sheet.** Overlay `overlay`; panel `surface-raised`, `radius-xl`, `shadow-3`. Modal scales from 0.96 and fades; a phone sheet slides up with `--ease-spring`. Focus moves in and is trapped, Esc closes, focus returns to the trigger, the page behind does not scroll.

**Skeleton to content** (reel: microinteractions part 2). Skeleton blocks match the real layout in `skeleton`; content cross-fades in over `--duration-base`; a skeleton that lasts past 300ms gets a slow shimmer; layout does not jump when content arrives.

**Empty state** (reel: microinteractions part 2). Says what will appear here and why it is empty, offers the first action as the primary button; when the first item arrives the empty state fades and the item grows in from where it will live.

**Error state.** Says what happened in plain words and what to do; a Retry button; keeps anything the user typed.

**Success receipt** (reel: receipt print animation). After a payment or a finished task: the first time it is seen, the receipt slides down out of a slot over `--duration-slow` with `--ease-out`, the check draws in, then the amount counts up to its value. It is a section named by its title ("Payment sent"), the exact amount is always there for screen readers, the details are a list of label and value, and it ends with a way out (Done, Download). With less motion asked everything is in place at once.

**Connected progress** (reel: microinteractions part 2; the moving version is under Flows, animated steps). Steps joined by a line that fills between them as each completes; current step has the `focus` ring style; completed steps show a check. `aria-current="step"`.

**Selection toolbar** (reel: microinteractions part 2). When items or text are selected, a small toolbar rises from the selection with `--ease-spring-snappy`, showing the count and 2 to 4 actions. Esc clears.

**Theme switch** (reel: microinteractions part 2). A sun and moon that cross over in the switch's thumb; the page itself changes colour in one `--duration-base` cross-fade, never a flash. Three settings: light, dark, system.

**Loader.** A spinner only inside a control or for under a second; otherwise a skeleton. The infinity-loader reel is a reference for a brand moment, not for everyday waits.

## Flows

Components that show something moving through stages. The motion says what changed: a line fills because a step finished, a check draws because something is done. They animate only when the state changes, or once when they first scroll into view; never on a loop. With less motion asked, each change is a colour cross-fade of `--duration-fast` and nothing moves (the tokens already do this through `--motion-distance` and the spring fallbacks).

**Animated steps** (the connected progress, moving). Vertical on phones and in narrow columns, horizontal from 640px when there are 5 or fewer steps. When a step finishes: its dot fills with `primary` over `--duration-base`; the check draws in (stroke from 0 to full) over `--duration-base` with `--ease-out`, starting 60ms later; the line from it to the next step fills along its length with `--ease-spring` over `--duration-spring`; the next dot's focus ring grows from 0.6 to 1 with `--ease-spring-bouncy`. Going back a step runs the same in reverse with `--ease-in` over `--duration-fast`. On first paint the steps show their state with no motion, unless the list plays in once as it scrolls into view (steps fill one after another, 120ms apart, 5 at most). `aria-current="step"` on the current step; a done step's text ends with "(done)" for screen readers; a polite live region says "Step 3 of 4, Design" when the step changes.

**Timeline** (an order's or a record's history). A vertical list of events, newest first or oldest first but never mixed: each has a dot, a title, a time (`<time datetime>`, shown as "Today, 14:32" or "16 Dec") and an optional line of detail. The latest event's dot is `primary`; earlier ones `border-strong`; an upcoming expected event is a hollow dot with the expected time in `text-subtle`. On first view the events rise `8px × --motion-distance` and fade in, 60ms apart, 8 at most (the rest appear at once). A new event arriving live slides in at its end with `--ease-spring-snappy`, its dot pulses once (ring from 1 to 1.8 and fading, one cycle, never repeating), and a polite live region reads its title. Long histories show the latest 5 with "Show 12 earlier events".

**Step flow** (a wizard: one task split into 3 to 5 screens). Animated steps on top, one panel below, Back and Next at the bottom (Next is primary and names the next step: "Next: Payment"; the last says what it does: "Place order"). Next slides the current panel out to the left and the new one in from the right, `24px × --motion-distance` with a fade, over `--duration-slow` with `--ease-out`; Back mirrors it. The panel's height animates between screens with `--ease-spring`. Focus moves to the new panel's heading, so screen readers hear where they are. Next checks the panel's fields first; if any are wrong it stays, shows the inline errors and focuses the first one. Answers are kept when going Back. Steps already finished can be clicked to go back to them; steps ahead cannot.

**Onboarding checklist** (getting set up, on the home screen). A card titled with what it gets them ("Get your first parcel out"), a progress ring with "2 of 5", and 3 to 6 tasks; each task is a row with a check circle, a title, one line of why, and the action that does it (a button or link that goes to the place, never the check itself). When a task is done, the check draws in, the title dims to `text-muted` (never struck through, which is hard to read), and the ring advances with `--ease-spring`. When all are done the ring completes, the card says "You're set up" with a one-line summary, and collapses to its header after 4 seconds or on Dismiss, with `--ease-in-out` over `--duration-slow`. The order is the order that works, not alphabetical. It can be dismissed at any time and brought back from Settings or Help.

**Progress ring** (determinate progress in a small space: a checklist, an upload, a storage meter). A circle 40 to 96px across, `border` track and `primary` arc (`danger` above a limit that matters), stroke 4px (6px from 64px up), the value or "2 of 5" in the centre in `text-label` or larger. The arc moves to a new value with `--ease-spring` over `--duration-spring`; the centre number counts with it. `role="progressbar"` with `aria-valuenow`, `aria-valuemin`, `aria-valuemax` and `aria-valuetext` in words ("2 of 5 tasks done"). Never spins: a wait of unknown length is a spinner or a skeleton.

**Task flow** (a process the product runs by itself, shown live: uploading, then checking, then publishing). A vertical list of stages joined by a line. A waiting stage is a hollow dot and `text-subtle`; the running stage has a spinner in its dot and its title in `text`, with live detail under it ("Checking 120 of 312 rows"); a finished stage draws its check and shows how long it took in `text-subtle`; a failed stage shows `danger` with an alert icon, a one-line reason in words and a Retry button, and the stages after it stay waiting. The line below a stage fills when it finishes, with `--ease-spring`. A polite live region reads each change ("Checking finished. Publishing."); on failure it reads the reason. Cancel is available while it runs if cancelling is safe.

## Effects

The showy layer, for landing pages, launches and empty heroes: the places where a page is meant to be looked at. Inside a working product, keep to the components above; an effect on a settings screen is noise. Use one or two effects on a screen, not five. Every colour is a role (`primary`, `accent`, the chart colours), every timing a motion token, and every effect has a still version: with less motion asked, loops stop, play-ins show at once and pointer effects stay flat. Loops pause while off screen and while the tab is hidden. All of them render on the server with their text in place, so nothing is missing before the script runs.

**Text reveal** (a headline that arrives). The text splits into words (or letters for a short word) that rise `0.45em × --motion-distance` and fade in with `--ease-spring` over `--duration-spring`, 45ms apart (22ms for letters); a blur variant starts them blurred 8px. It plays once, when it first scrolls into view. Screen readers get the sentence once, whole; the pieces are hidden from them. Words can be picked out with the gradient. One per screen, on the main heading.

**Scramble text** (a short label that decodes). Letters cycle through capitals and digits and settle left to right over about 900ms. For short labels, numbers and codes (under 24 characters), never for a sentence. The settled text holds the width, so nothing around it moves.

**Gradient text** (a few words painted). The words are filled with a gradient of 2 or 3 colour roles that drifts slowly across them (8 seconds a cycle, linear). Two to four words at most, inside a heading; never a whole paragraph, and never as the only way a meaning is shown.

**Rolling number** (a figure that rolls in). Each digit is a column that rolls from 0 to its value with `--ease-spring`, 40ms apart from the left, when it scrolls into view; a change of value rolls from the old digits to the new. Commas and units stay still. Screen readers get the formatted number once.

**Word cycle** (one word in a headline that changes). The word swaps for the next every 2.4 seconds: the old one leaves upwards with `--ease-in`, the new one rises in with `--ease-spring`. It stops on the first word after 3 rounds, pauses on hover and off screen, and screen readers hear "shops or brands or makers". The space is as wide as the widest word, so the line never shifts.

**Aurora** (a soft light behind a hero). Three or four large blurred circles of colour roles at about 30% (55% when bold) drifting slowly (22 seconds a cycle). It sits behind the content and takes no clicks. With less motion asked it stays still.

**Grid pattern** (lines or dots behind a section). A 32px grid in `border` (dots in `border-strong`), faded out towards the edges or the bottom so it never meets the content hard. An optional glow in `primary` follows the pointer across the parent.

**Spotlight** (a pool of light that follows the pointer). A large soft circle of a colour role at about 16% that follows the mouse across its parent, and rests at the top when the pointer leaves.

**Grain** (film grain over a fill). A still grey noise at about 7% laid over the effects under it, which takes the plastic look off gradients. It never moves.

**Particles** (drifting dots, joined when near). Dots in a colour role drift slowly on a canvas, joined by faint lines when close, and lean away from the pointer. Under 140 dots, at most twice the screen's resolution, drawn only while on screen; with less motion asked, one still frame.

**Tilt card** (a card that leans towards the pointer). Up to 8 degrees in 3D and a 2% lift while the pointer is over it, with a soft highlight under the pointer; it springs back flat with `--ease-spring-snappy` when the pointer leaves. Mouse and pen only.

**Spotlight card** (a card lit where the pointer is). The surface glows in `primary-tint` and the border lights in a colour role around the pointer. In a spotlight group, the light carries across all the cards, so the ones near the pointer glow at their edges too.

**Magnetic** (a button that pulls towards the pointer). The button moves up to 30% of its size towards the pointer while it is near, and springs back with `--ease-spring-bouncy`. For the one main action on a landing page.

**Glow border** (a light that travels round the edge). A thin arc of two colour roles that laps the border every 6 seconds, with a soft glow behind it. For the one thing on a page that should be looked at, such as the recommended plan.

**Reveal** (a block that plays in on scroll). A block, or each of its children in turn, rises `24px × --motion-distance`, fades, scales from 94%, unblurs (blur in, to lead the eye to one line), or stands up from 14 degrees back (tilt in, for a gallery) as it first scrolls into view, with `--ease-spring`. Children are staggered, 9 at most; the rest come with the ninth.

**Marquee** (a row that scrolls without end). Logos, quotes or chips scroll sideways at about 40px a second, faded at both ends. It pauses on hover, on focus, off screen, and for good with its Pause button. The loop copy is hidden from screen readers and cannot be tabbed into. With less motion asked the row stands still and wraps.

**Scroll progress** (how far through the page). A 3px bar in a colour role across the top of the page, or of one scrolling panel, that fills as it is read. It is decoration; screen readers skip it.

**Effects hero** (a landing hero built from the effects). A background (aurora, grid, particles or spotlight) with grain, an eyebrow, a headline that rises in with picked-out words painted, one line under it and one or two actions; an optional product picture sits beside the copy and drops below it on phones. One `h1`.

**Shiny text** (a sheen across a short line). A narrow band of a colour role, lighter at its middle, sweeps across the words every 3.2 seconds with `--ease-in-out` and rests between sweeps. The words keep their own colour under it, so they read the same with or without the sheen. For a badge, an eyebrow or a "new" label; never body text. With less motion asked there is no sheen.

**Typewriter** (a phrase typed out). One phrase in a headline is typed letter by letter (about 55ms each, a little uneven, like a person) behind a caret in `primary`, held 1.6 seconds, deleted faster and followed by the next. It stops on the last phrase after two rounds, pauses off screen, and keeps the width of the longest phrase so the line never shifts. Screen readers hear "labels or returns or tracking" once. With less motion asked it shows the first phrase and no caret.

**Click spark** (a burst where a click lands). Eight short strokes in a colour role fly 18px out from the point of the click and fade in about half a second; a key press bursts from the middle of the control. A reward for a click that matters (a first label printed, a plan chosen), once on a screen. It never stands in for the result of the click. Nothing under less motion.

## Backgrounds

Backgrounds drawn on the GPU with WebGL, for the one hero or band on a page that should feel alive. They follow every rule of the effects above: colour roles only, one moving background per view, behind the content and never under body text without a scrim. They start once on screen, stop off screen and while the tab is hidden, draw one still frame with less motion asked, and fall back to a CSS gradient of the same roles where WebGL is missing. Each costs one canvas at up to twice the screen's resolution (the mesh and rays at one, since they are soft).

**Mesh gradient** (silk folds of colour). Four colour roles, one per corner, folded into each other by layered noise so they flow like silk, drifting through one slow cycle in about a minute, with a soft shading in the folds and a dither so nothing bands. Softness (0.35 by default) mixes in the page background; heroes behind text want 0.5 or more. The folds lean towards the pointer. Text over it uses `text`, never a colour, and is checked against the lightest fold.

**Light rays** (shafts of light from above). Shafts in one colour role fall from the top edge (centre, left or right) in a cone, shimmering slowly; they fade out by the bottom of the box and glow at the source. The source leans towards the pointer. Over a dark band they read as light; over a light page, as a tint, so keep intensity at 0.6 or lower there.

**Flow lines** (threads in a current). Up to 32 thin lines, coloured from the first role to the last, flow across the box in slow waves and gather towards the pointer where it is, faded at both sides. For a section about connections or data moving: integrations, sync, a pipeline. Lines 1.2px with a faint glow.

**Dot field** (a grid that answers the pointer). A grid of dots in `border-strong`, 22px apart, that swell and take a colour role within 140px of the pointer, and ripple outwards from a click: a ring that pushes the dots aside and lights them as it passes, gone in 1.6 seconds. It draws nothing while nothing moves, so a still field costs nothing. Mouse and pen only for the glow; a tap still ripples.

## Showcase

The larger pieces a landing page is built from, each one a whole section or the centre of one. They are components, not effects: every one works with a keyboard and a screen reader on its own terms, and has a still version.

**Dock** (a row of apps that swells under the pointer). Square items (48px) on a frosted bar; the one under the pointer grows to 1.6 times, its neighbours less, so the row bulges and pushes apart, following the pointer every frame and springing back with `--ease-spring-snappy` when it leaves. Each item's name shows above it on hover and on focus, and is its accessible name; the open one has a dot under it. Links when they go somewhere, buttons when they act. Touch, keyboard and less motion get a plain row. For an app's launcher or a playful nav on a landing page, never as the main navigation of a product.

**Bento grid** (features in cards of mixed sizes). Three columns (four on very wide layouts) of cards that are one cell, two across (wide), two down (tall) or two by two (lg), packed densely; two columns on tablets, one on phones. Each card has a visual on top (a chart, a picture, a live component on `surface-sunken`) and its title and one line under it, with an icon in `primary-tint` when there is no visual. A card with a link is one link as a whole; on hover it lifts 3px, its visual leans in 3% and the arrow moves on. Lead with the lg card, and keep to six or seven cards.

**Carousel** (slides you swipe through). Slides in a row that snap into place as they are swiped or scrolled; one in view (up to the number set on wide screens, two on tablets, one on phones). Previous and Next buttons wrap round, a dot for each stop shows where you are and the current one stretches, and the arrow keys move it while the row has focus. It is a carousel region named by its label; each slide is "3 of 8". It does not move on its own unless asked to, and then it pauses on hover, on focus and off screen, and has a Pause button; it never moves on its own with less motion asked.

**Card stack** (cards stacked to be flicked through). The cards sit on one spot with the next two peeking out behind, each 12px higher and 5% smaller. Next throws the top card off to the side, turning 10 degrees, and it comes round to the back; a mouse, pen or finger can flick it away past 80px, and it springs back if let go sooner. Only the top card is read out and can be reached with Tab, and a count ("2 of 5") says where you are. For testimonials or a few examples, not for anything someone needs to compare.

**Animated list** (a feed that fills itself in). Rows appear one at a time, 0.9 seconds apart, the first time the list scrolls into view, newest at the top; a row added later slides in the same way, and the others move down smoothly instead of jumping. Rows are usually small notification cards. Before the script runs, and with less motion asked, every row is there at once.

**Terminal** (a command line that types). A dark window (dark in both themes) with three lights, a title and Replay. Commands, marked with a `$` in `primary`, are typed letter by letter; their output prints line by line, 0.4 seconds apart, success lines in green and quiet lines muted. It plays once when it scrolls into view and ends on a blinking caret. Screen readers get the whole session as one block of text. For developer tools: install steps, a CLI, an API call.

**Device frame** (a browser or a phone around a picture). A browser window with three lights and the address in a pill, or a phone 9 by 19.5 with rounded corners and an island. Put a screenshot or a live component inside. It is decoration: it carries no meaning of its own and no part of it is focusable.

## Scroll

Effects tied to scrolling, for landing pages and stories told down a page. The scroll-linked ones (zoom, stacking, shrinking header) follow the scroll position every frame through one variable, `--hd-p` from 0 to 1, and only move transforms, so nothing reflows while scrolling. They follow the nearest box that scrolls, or the page. With less motion asked, each holds its settled state. Use one scroll-linked piece per screen; two that move at once fight for the eye. Count-up numbers are `RollingNumber` and `Stat`; blur in and tilt in are variants of `Reveal`.

**Scroll zoom** (a hero that settles into a card). The picture fills the screen, then shrinks to 82% and rounds its corners into a framed card as you scroll one screen's height, pinned while it does; a caption (a title and one action) on a frosted panel rises in near its foot once it has nearly settled. For the opening of a landing page with a strong product shot. With less motion asked it is the framed card, 16 by 9, from the start, with its caption.

**Stacking cards** (a list that piles up as you scroll). Each card pins near the top, 16px lower than the one before so their edges show, and the cards it covers shrink back 5% and dim, so a list reads as a deck. For three to six feature or step cards. It is an ordered list named by its label; nothing is hidden from a screen reader. With less motion asked the cards still pin but do not shrink or dim.

**Shrink header** (a big title that shrinks into a bar). A page header with a large title (h1 size), a line under it and actions at the right. As you scroll it pins, the line fades and the title shrinks into a 64px bar, centred level with the actions, with a frosted background and a hairline under it once slim. Only the title moves; the page never reflows. For long pages that open on a title: settings, a document, a list. With less motion asked it switches between big and slim with no in-between.

**Snap sections** (full-height panels that snap). Panels the height of the box that snap into place one at a time as you scroll, swipe or press Page Down; the panel in view is at full strength and the others fade back. Dots at the right show where you are, the current one stretches, and each is a button ("Go to 2 of 3") that moves focus to its panel. Each panel is named "2 of 3" inside a region named by its label. For onboarding or a story in steps, never for content people need to compare or skim.

**Mask reveal** (a picture uncovered by a wipe). The first time a picture scrolls into view, a wipe uncovers it from the bottom (or top, left, right or the centre) over 0.9 seconds with `--ease-out`, while it settles from a 14% zoom. Rows of pictures go one after another, about 120ms apart. For portfolio and product shots, not for pictures someone came to the page to see first. With less motion asked the picture is simply there.

## Dates

**Date-range picker with a comparison period** (reel: Parangon). A field that opens a panel: presets down the left (Last 7 days, Last 30 days, This month, Last month, This year), two months side by side (one on phones), then a "Compare to" switch with Previous period or Same dates last year, a summary line ("1 to 14 Dec · 14 days") and Cancel and Apply. The first click picks the start and the second the end, with the range previewed under the pointer; the range fills in `primary-tint` with `primary` ends, and the comparison period draws as a dashed ghost outline so the two can be seen together. Days after today are off by default. Keyboard: arrows move days across both months, Page Up/Down move months, Enter picks; a polite live region says what to do next ("Start 1 December. Now pick the last day."). Nothing changes until Apply.

## Charts

Charts for dashboards and reports, drawn as SVG from the chart colour roles (`chart-1` to `chart-5`), so they follow the theme. Every chart answers one question, and its title says the answer ("Orders doubled in December"), not the measure ("Orders"). The numbers are never only in the picture: each chart has a table, a list or a label with every value for screen readers and for anyone who wants the figures. They draw in once when they first scroll into view (lines draw along their length, arcs and bars grow, over `--duration-slow` with `--ease-out`), then stay still; with less motion asked they are simply there. At most five series or slices; more get grouped as "Other". Use tabular numbers.

**Sparkline** (a trend in a line of text or a stat). A small line, 120 by 32 by default, with an optional fill under it and a dot on the latest value. No axes or labels; its accessible name says the range in words ("Orders, last 4 weeks: from 3 to 12, high 12, low 3"). Tone is `primary`, or `success` and `danger` when up or down is good or bad.

**Line chart** (change over time, up to five series). Gridlines at round numbers in `border`, axis labels in `text-subtle`, lines 2px in the chart colours with an optional soft fill, and an optional pill on the highest point. Hover or a finger shows a crosshair and one tooltip with every series at that point; the chart is one focusable stop where Left and Right move through the points, Home and End jump to the ends and Esc closes the tooltip, and a polite live region reads the point ("Dec: Orders 280, Returns 12"). A legend names the series when there are two or more.

**Donut chart** (parts of one whole, five at most). A ring with a 2px gap between slices, the total and its label in the centre, and a legend with each slice's value and share. Hovering or focusing a slice's row lifts its arc and the centre shows its value and share ("UPS, 29%"). Not for comparing many parts or values that don't add up to a whole: use a bar list.

**Bar list** (a ranking: top pages, top shops, where orders come from). One row per item, largest first: a tinted bar as wide as its share of the largest, the name on it and the number at the end in tabular figures. A row can be a link. The bars grow in one after another, 60ms apart. Easier to read than a bar chart when names are long.

## Inputs

Fields for values that a plain text box handles badly. Each has its label above, a hint below and an error in words, like any field, and each works fully from the keyboard and with a screen reader.

**One-time code field** (a 4 to 8 character code from a text or an email). Looks like one box per character but is one real input, so paste, the phone's code suggestion (`autocomplete="one-time-code"`) and screen readers all work. Each character pops in with `--ease-spring-snappy`; the next empty box shows a blinking caret. Only digits are taken unless letters are allowed. When the last character goes in, it calls back with the code, so the form can submit without a button press. An error turns every box `danger` and says what to do ("That code has expired. Send a new one.").

**Tag field** (several short values: labels, emails, skills). Chips sit inside the field before the text. Enter or a comma adds a tag, a pasted list with commas adds each, the same tag twice is refused with a note, and Backspace in an empty field marks the last chip and removes it on the second press. Each chip has a remove button named "Remove fragile". Suggestions come from a list as you type. A polite live region says what was added or removed. A new chip grows in with `--ease-spring-snappy`.

**Number field** (a quantity, a price, a percentage). Minus and plus buttons either side of the value, which is formatted for the locale (currency, units, percent) and can be typed. Arrow keys step, Page Up and Down step by ten, Home and End go to the limits; holding a button repeats after a short pause. The new value rolls in from the direction it moved (`6px × --motion-distance`). A typed value is checked when the field is left: it is kept within the limits, and anything that isn't a number goes back to the last good value. The input is a spinbutton with its value in words.

## Interactions

Pieces that show a relationship by moving: what connects to what, before and after, a card that grows into its details. They belong on landing pages, onboarding and the few places in a product where the movement explains something. Each one has a still version with less motion asked, and its meaning is always in words too.

**Animated beams** (how things connect: sources flowing into a product, a product sending to services). Round nodes with an icon or logo and a label, joined by soft curved lines; a short light runs along each line, one after another, on a loop that pauses off screen. A line can run the other way. The drawing is hidden from screen readers and a sentence says the same thing ("Orders from Shopify and Etsy flow into Waybill, which sends them to UPS."). With less motion asked the lines stay and the lights stop.

**Compare slider** (before and after: a redesign, a photo edit, old and new pricing). Two pictures on top of each other with a handle down the middle; dragging anywhere moves the split, and "Before" and "After" tags fade as their side shrinks. The handle is a slider: arrow keys move it 2%, Page Up and Down 10%, and it reads "60% before, 40% after". The first time it is seen it nudges once to show it moves, unless someone has already touched it.

**Expanding card** (a card that grows into its details). A card in a grid that, when pressed, grows from where it sits into a dialog with the full content, with `--ease-spring` over `--duration-spring`, and shrinks back into its place on close. The page behind dims and stops scrolling, focus moves into the dialog and returns to the card, and Esc or the scrim closes it. With less motion asked the dialog fades in and out instead of growing. For a gallery of projects, team members or features where each has more to say.

## Pages

**Hero.** One headline, one line of support, one primary action; a real product image or a working component beats an illustration. Hero ideas that avoid the generic look (reels: 7 hero sections, 21st.dev components) are in `sources.md`; take the idea, rebuild it on these tokens, check its licence before copying any code.
