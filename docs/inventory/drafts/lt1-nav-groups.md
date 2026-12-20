# LT1 - sidebar groups and active side bar (inventory + behaviour table)

Status: closed (owner-decision rows, no prototype P:line, so it stays in drafts; gate docs/inventory/gates/lt-group.md Result: pass, nits closed in lt-group.closeout.md)
Source: owner decision 2026-12-20 (chat, mockup `dark.html` sidebar screenshot): three group heads, the small side bar
on the active item; no counter on «Xəbərdarlıqlar». Style rule: the current style stays; the group head reuses the
existing `groupHeadClasses` of the Registry sub-nav (`src/app/layout/SidebarNav.tsx:37`), the bar uses `brand-600`.
Prototype parity: n-a (owner deviation; the prototype nav is a flat list, P:8606).

Code: `src/app/layout/SidebarNav.tsx` (desktop aside `AppLayout.tsx:157`, phone drawer `AppLayout.tsx:32`, both `px-3`).
`MODULES` order (`src/shared/config/routes.ts:3`) stays: it also orders the permission columns.

## Rows

| Id    | Element                        | Input / action                                   | Expected result                                                                                                | Status |
| ----- | ------------------------------ | ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- | ------ |
| LT-1  | Dashboard link                 | any role that sees it                            | first item, no head above it                                                                                   | built  |
| LT-2  | Head «Təsərrüfat»              | Sahib                                            | above Bağlar & Torpaq, Əkmələr & Mövsümlər, Sahə işləri, Aqronomluq, Suvarma & Göllər, Texnika (in this order) | built  |
| LT-3  | Head «Pul və anbar»            | Sahib                                            | above Maliyyə, Materiallar & Anbar                                                                             | built  |
| LT-4  | Head «Sistem»                  | Sahib                                            | above Reyestr, Xəbərdarlıqlar, Audit jurnalı                                                                   | built  |
| LT-5  | Head of a group the role lacks | Operator (sees fieldWork, materials, irrigation) | «Təsərrüfat» and «Pul və anbar» shown, «Sistem» absent                                                         | built  |
| LT-6  | Heads on the collapsed rail    | desktop collapse                                 | no head text; icons keep the group order                                                                       | built  |
| LT-7  | Active side bar                | open a module                                    | 3px `brand-600` bar at the aside's start edge beside the active item only; none on the others                  | built  |
| LT-8  | Active side bar, RTL           | `dir=rtl`                                        | bar on the start (right) edge (logical `start` utilities, check-rtl guard)                                     | built  |
| LT-9  | Registry chevron + sub-nav     | click chevron                                    | unchanged (existing tests)                                                                                     | built  |
| LT-10 | Logout                         | bottom of the list                               | unchanged, after the divider                                                                                   | built  |
| LT-11 | Alerts counter                 | Sahib, 31 alerts                                 | no counter in the nav (owner 2026-12-20)                                                                       | built  |
| LT-12 | Phone drawer                   | 390, open menu                                   | same heads and bar as the desktop aside                                                                        | built  |
| LT-13 | i18n                           | az / en                                          | `shell.navGroups.farm / money / system` in both locales, parity check                                          | built  |
| LT-14 | Two «Sistem» heads             | Reyestr open                                     | sidebar group + Registry sub-nav head both read «Sistem»; Q751 (default a, built a)                            | built  |
