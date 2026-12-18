# Guidance: words, accessibility, sound and haptics, versions

## Writing in the interface

- **Plain and short.** Everyday words, sentence case, no jargon the user didn't bring. Say "Delete" and "Save", not "Proceed".
- **Buttons are verbs that name the result:** "Create account", "Send invite", "Print 24 labels". Never "OK", "Submit" or "Click here".
- **Errors** say what happened and what to do, without blame: "That email is already in use. Sign in instead?" Never "Invalid input" or an error code alone.
- **Empty states** say what will appear and give the first action: "No returns yet. When a customer starts one, it shows up here."
- **Confirmations** name the thing and the consequence: "Delete 3 orders? This can't be undone."
- **Numbers and dates** in the reader's format; relative times ("2 minutes ago") for recent events, full dates for anything older than a week.
- **Voice** stays the same everywhere: calm, direct, a little warm. No exclamation marks in errors, no jokes in anything about money or loss.
- **Labels over icons.** An icon without a word needs an `aria-label` and a tooltip; most need the word.

## Accessibility

The rules every component here already follows, and every screen built from them must keep:

1. Contrast: `ds.py contrast` passes in both themes (4.5:1 text, 3:1 controls, focus and chart series). Colour is never the only signal: status has an icon or word, chart lines have labels.
2. Keyboard: everything reachable and usable by keyboard in a sensible order; no traps except inside an open modal, which Esc closes.
3. Focus: always visible (2px `focus` ring, 2px offset); moved on purpose when content opens or closes, and returned to what opened it.
4. Names: every control has a visible label or an `aria-label`; images that carry meaning have alt text, decoration has none.
5. Structure: one `h1` per page, headings in order, landmarks (`header`, `nav`, `main`, `footer`), lists as lists, tables with headers.
6. Announcements: toasts and live results use `role="status"`; errors use `role="alert"`; loading uses `aria-busy`.
7. Targets: 44px minimum hit area; 16px or larger text in inputs on phones.
8. Motion: everything respects `prefers-reduced-motion` (the tokens turn moves into short fades); nothing flashes more than three times a second.
9. Zoom and reflow: works at 200% zoom and at 320px wide with no sideways scrolling.
10. Check with a screen reader (VoiceOver or NVDA) on the main flow before release, not only with an automated audit.

## Sound and haptics

Off by default, and never the only signal. Most interfaces need neither; when one does, keep it small:

- **When.** Only for moments that matter and are rare: a payment sent, a long job finished, a hold-to-confirm reaching full, an error that stops the task. Never for hover, typing, scrolling, page loads or anything that repeats.
- **Sound.** Short (under 200ms), soft, and the same family everywhere: one tone for done, one lower tone for a problem. Play it only after something the person did in that tab, never on arrival. A setting turns all sounds off, and the system's silent mode is respected. Everything a sound says is also on screen in words.
- **Haptics (phones).** A light tap when a hold-to-confirm completes, a switch flips or a pull-to-refresh lets go; a double tap for an error. Use the platform's named feedback (success, warning, selection) instead of custom patterns, and never buzz for something the person didn't do.
- **Motion and sound together.** The sound lands on the frame where the motion settles (the check finishing, the receipt stopping), not when it starts. With less motion asked, keep the sound and the haptic if the person has them on; they are not motion.
- **On the web,** vibration works on few browsers and sound needs a gesture first, so treat both as extras.

## Versions

The version in `tokens.json` (and the plugin manifest) follows semantic versioning, read from the point of view of an app that uses the system:

- **Major (2.0.0):** something an app relies on goes away or changes meaning: a role, token or component is renamed or removed, a spec's behaviour changes. List the change and how to move in `CHANGELOG.md`.
- **Minor (1.1.0):** something is added: a new role, token, component or pattern. Existing apps keep working.
- **Patch (1.0.1):** a value is tuned (a colour, a duration) or a spec is clarified, and contrast still passes.

Never rename a role in place: add the new one, mark the old one deprecated in `CHANGELOG.md` for one minor version, then remove it in the next major. Projects that ran `ds.py init` keep their own copy and choose when to take an update.
