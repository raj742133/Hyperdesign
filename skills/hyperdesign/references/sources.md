# Sources and credit

## Sitepeel DESIGN.md library

https://github.com/Josephbadigar/design-md, by **Sitepeel (sitepeel.dev)**, https://sitepeel.dev, CC BY 4.0. hyperdesign bundles its index (`library/design-md-index.json`, unmodified, with `library/NOTICE.md` and the licence) and uses the DESIGN.md format for this system's own `DESIGN.md`. Individual DESIGN.md files are downloaded only when a project asks (`ds.py ref HOST`), each saved with the credit at the top. Brand names belong to their owners; each file measures the public site and is not the brand's official design system.

How the design phase uses it: after the owner names 2-3 products they like, `ds.py find` looks them up (or finds sites with a near accent, the same fonts, or the same theme), `ds.py ref` saves the closest one or two to `docs/design-reference/`, and the direction borrows structure and ratios from them: scale, density, radius, how surfaces step. Never a brand's colours, fonts or logo as they are.

## Saved design reels (29, sorted Dec 15)

What each one gave the system. Posts were read signed out; where only the first frame or caption could be seen, the line says so, and nothing was taken from the parts that could not be read. No code was copied from any post.

| # | Post | Used for |
|---|---|---|
| 1 | code_x_sg, "Touch Grass" micro-interaction | motion menu: a playful press response |
| 2 | code_x_sg, infinity loader | Loader note: a brand moment, not an everyday wait |
| 3 | code_x_sg, on/off toggle switch | Toggle switch spec |
| 4 | code_x_sg, sliding bulb switch | Toggle switch: the thumb as the light source, theme switch idea |
| 5 | uiuxmanuel, 10 UI ideas (part 1, weather card) | card and stat patterns |
| 6 | bee_ui.ux and vistora.club, wireframe layout animation | skeleton-to-content (layout draws in before content) |
| 9 | moxen.studio, Parangon date-range picker | Date-range picker with a ghost comparison period (`DateRangePicker`, 1.8.0) |
| 10 | iusmanshams, receipt print animation | Success receipt spec (`SuccessReceipt`, 1.8.0) |
| 11 | funcode8, text to flower garden | type play reference only (Video system too) |
| 12 | moxen.studio, dashboard dataviz set | Chart card spec; Charts section (sparkline, line chart, donut, bar list, 1.8.0) |
| 13 | moxen.studio, Billetera wallet stack | Wallet card stack spec (`WalletStack`, 1.8.0) |
| 14 | ui.ux.jam, design-system kits (Banhaten shown) | the token-roles approach; kits to compare against |
| 16 | suraj.dsgn, classy colour palettes | premium palette guidance, warm neutrals |
| 17 | justinbuilds.mov, why iOS feels so nice | springs as the motion base, three spring tokens |
| 18 | dharu_design.ai, colour combos (slide 7 saved) | deep greyed hues on warm off-white |
| 19 | Anime.js (animejs.com, juliangarnier/anime) | motion library choice for sequences |
| 22 | itxaiguy, style keywords part 2 (first frame only: skeuomorphism) | style vocabulary for the direction; other names not visible |
| 23 | techinsixty, Sakuga VFX (MIT) | optional playful component set; check licence per use |
| 25 | githubsignals, Material 3 Expressive skill | Android/Flutter direction option; not bundled |
| 26 | quanovaai, 60/30/10 colour rule | rule 1 in DESIGN.md |
| 30 | arshan.adili, elevate your tab bar | Bottom tab bar spec (the resource behind its comment was not opened) |
| 31 | buildwithomar, "Unslop" skill | polish step 10 (which repo it is, erkamyaman/unslop-anything or another author, is still unconfirmed; not bundled) |
| 32 | shiv.remastered, 13 microinteractions part 1 | sliding tabs, count-up, grow from origin, springs |
| 36 | jonahwest.ai, 7 hero sections (names via comment, not opened) | hero note only |
| 37 | shiv.remastered, 13 microinteractions part 2 | hold to confirm, live input, skeleton, theme switch, progress, selection toolbar, empty state |
| 38 | thedzianis, golden-ratio palette rule | `ds.py palette` |
| 39 | thedzianis, 10 more design hacks (tips 1-2 visible) | alpha borders, matched icon stroke; tips 3-10 not read |
| 40 | 21st_dev, 6 components (21st.dev) | hero and component idea source; rebuild on tokens, check each licence |
| 41 | charles.unemployed, UI polish checklist (one tip visible) | polish step 1; his skill behind the comment was not opened |

## Component libraries looked at for ideas (1.8.0)

Ideas only: each piece was written from scratch on these tokens, and no code, markup or styles were copied from any of them.

| Library | Licence | Idea taken |
|---|---|---|
| Magic UI (magicui.design) | MIT | animated beams between nodes (`BeamDiagram`) |
| Aceternity UI (ui.aceternity.com) | its own licence, not used for code | before and after compare slider (`CompareSlider`) |
| Motion Primitives (motion-primitives.com) | MIT | a card that grows into a dialog (`ExpandableCard`) |
| Origin UI (originui.com) | MIT | one-time code, tag and number fields (`OtpField`, `TagField`, `NumberField`) |
| 21st.dev, "Peak chart" | per component, not used for code | a pill on a line chart's highest point (`LineChart` `peak`) |

## Vendored skills this system works with (already in the pack)

The icon shapes in `icons/` are from Lucide 1.92.0 (lucide.dev, ISC; some derived from Feather, MIT); licence and notice in `icons/NOTICE.md`.

Impeccable (pbakaus, Apache-2.0), Taste skill (Leonxlnx, MIT), Emil Kowalski's skills (MIT), Hallmark (nutlope, MIT), Better Icons (better-auth, MIT). Their licences and pinned commits are in `design-pack/packs/*/NOTICE.md`. UI UX Pro Max is not used anywhere.
