# Patterns

How the components combine into the flows most products need. Each pattern names its parts (specs in `components.md`) and the decisions that make it work. The sample site in `examples/website` shows most of them running.

## Forms

- One column. Labels above fields, always visible; never a placeholder as the label.
- Group related fields under a `h4` heading; at most about seven fields before a new step or section.
- Mark the optional fields "(optional)", not the required ones with a star, when most are required.
- Validate on blur, then live once a field has been wrong (input with live feedback). The error says how to fix it.
- One primary button at the end, named for what it does ("Create account", not "Submit"); secondary actions as ghost buttons to its left or below.
- On submit: the button shows its loading state and keeps its width; on failure, a banner at the top says what happened, focus moves to it, and every value stays.
- Long forms save as you go and say so ("Saved"), or warn before leaving with unsaved changes.

## Sign-in and sign-up

- Email first; offer passkeys or a one-time link where the product supports them, then the password.
- Show a password's rules before the first try, not as an error after it.
- A wrong email or password gets one banner that names neither as the culprit, plus a reset link.
- On phones the form fills the screen; on desktop a brand panel on one side is the one place for a picture.

## Onboarding

- Ask only what the first useful screen needs; everything else waits until it matters.
- Show where they are: a step flow with animated steps for 3 to 5 screens, with Back always available. After setup, an onboarding checklist on the home screen carries the tasks that can wait.
- Let them skip any step that isn't required, and say what skipping means.
- End on the product with their first item in place, not on a "You're all set" page.
- The empty states of the main screens carry the rest of the teaching: each offers the first action.

## Search and filtering

- The search field sits where the results are; on desktop, Cmd/Ctrl+K opens the command palette for searching everywhere.
- Results update as they type (after 150 to 250ms of quiet), with the query's words marked in the results.
- Filters are chips above the results; the count of results and a Clear all link sit with them.
- No results: say what was searched, suggest a fix (fewer filters, another spelling), and offer to search everywhere.
- Keep the query and filters in the address so a search can be shared and survives Back.

## Tables and bulk actions

- Header on `surface-sunken`, numbers right-aligned and tabular, the sorted column marked.
- Loading shows skeleton rows shaped like the data; empty shows the empty state inside the table's frame.
- Ticking rows raises the selection toolbar with the count and 2 to 4 actions; Esc clears.
- Row click opens a drawer with the details; only the checkbox selects.
- On phones each row becomes a stacked card of label and value pairs; never a table wider than the screen.

## Settings

- Group settings under headings in one long page, with the sidebar or section links to jump; tabs only when the groups are unrelated.
- A toggle applies at once and says so; anything that needs a Save uses checkboxes and fields with one Save at the end.
- Dangerous settings (delete the account, transfer ownership) sit last, in their own bordered section with `danger` actions behind hold-to-confirm or a typed confirmation.

## Empty, loading and error states

Every screen that shows data designs all four:

1. **Loading:** skeleton blocks in the shape of the content; past 300ms a slow shimmer; never a full-page spinner.
2. **Empty:** what will be here, why it is empty, and the first action as a primary button.
3. **Error:** what happened in plain words, what to do, a Retry; anything typed is kept.
4. **Partial:** some data and a banner for what failed, rather than a blank screen.

## Dashboards

- Open with the finding: a heading that says what changed, then 3 or 4 stats with their change and period, then the chart that shows it.
- One chart per question; its title states the answer ("Same-day shipping rose from 61% to 94%"), the series labelled at the line ends, not in a legend.
- A date-range control applies to the whole page and says which range is showing.
- Below the summary, the list of things to act on (latest orders, open issues), with a link to see all.
- Mark sample or placeholder data once, near the top.

## Marketing pages

- Top bar, a hero with one headline, one line and one primary action, and a real product view as the picture.
- Then how it works (connected progress or three steps), what it does (cards that each link somewhere), proof that is real (figures with their source, never invented testimonials), pricing, and one closing band with the action.
- One brand band per page; the footer closes it.
