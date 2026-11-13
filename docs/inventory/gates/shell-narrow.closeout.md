# Closeout: shell-narrow

Date: 2026-11-13
Result: closed

Round 2 (`shell-narrow.md`) confirmed G-2 .. G-5 fixed, kept G-6 (n-a, I-10), took G-7 and G-8 as owner questions
Q107 and Q108, left G-1 open and found G-9 (bug, caused by the G-5 fix), G-10, G-11 (nits) and G-12 (risk). The builder
closed them here: each code fix has a test seen red before it, and the whole table of the sidebar was re-run live on
both sides at 820, 900 and 1280, collapsed and expanded (`gate2-narrow-sidebar.mjs`, `gate2-narrow-expand-rows.mjs`).

| id   | fix file:line                                                                                                                                                                                                                                                                                                    | test name                                                                                  |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| G-1  | scripts/parity/fin-a/tabs-lock.mjs:11, scripts/parity/s3-b10/gate-mirror-r2-app.mjs:17, scripts/parity/s3-b11/gate-money-app-flow.mjs:20 (phone branch at `< 820`); no saved script opens a menu at `< 960` any more (grep of `scripts/parity` for 960 with «menyu», `button:visible`, `PHONE`, `isPhone`: none) | none (scripts, no app code)                                                                |
| G-9  | src/app/layout/SidebarNav.tsx:90 and :131 (label `overflow-hidden whitespace-nowrap`, P:8607), src/app/layout/AppLayout.tsx:46 (`overflow-x-hidden`)                                                                                                                                                             | gate G-9: nav labels never wrap while the sidebar width animates                           |
| G-10 | src/app/layout/SidebarNav.tsx:126 («Çıxış» keeps `px-3` when collapsed, P:254)                                                                                                                                                                                                                                   | gate G-10, G-11: «Çıxış» keeps the 12px padding when collapsed and has the green nav hover |
| G-11 | src/app/layout/SidebarNav.tsx:126 (`hover:bg-brand-50 hover:text-brand-700`, P:31)                                                                                                                                                                                                                               | gate G-10, G-11: «Çıxış» keeps the 12px padding when collapsed and has the green nav hover |
| G-12 | no code: inventory I-5 no longer says the row fits; I-6 and owner Q106 (open, default a applied) now state the sideways page scroll at 820-887 with the numbers of the gate; the prototype page scrolls there too (908 wide)                                                                                     | none (owner question)                                                                      |

Live after the fixes (`gate2-narrow-expand-rows.mjs proto 900` / `app 900`): through the whole expand and collapse the
tallest row is 39 (Reyestr 44) and the aside scrollWidth equals its width less the border on both sides.
`gate2-narrow-sidebar.mjs proto|app 820 1280`: every row, «Çıxış» included, x 12, 211 (39 collapsed) × 39, padding
10px 12px, icon x 24; hover rgb(240, 253, 244) / rgb(21, 128, 61) on the module rows and on «Çıxış», on both sides.

Not checked by the gate and not checked here: `prefers-reduced-motion`, the collapsed Registry row on the registry
page, the sidebar of the other roles at 820-959 live, a long farm name in the prototype.
