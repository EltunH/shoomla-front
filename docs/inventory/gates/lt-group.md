# Gate: LT - sidebar groups (LT1) and dashboard text pass (LT2) (group gate, round 1)

Date: 2026-12-20
Checked: one fresh checker on `scripts/parity/gates/lt/R1-BRIEF.md`, 19:18 - 19:27 (+04, wall time about 9 min). Inventories
`docs/inventory/drafts/lt1-nav-groups.md` (LT-1 .. LT-14), `docs/inventory/drafts/lt2-dashboard-text.md` (per-string fate
table, layout notes, LT2-1 .. LT2-17). Reference: the owner decision of 2026-12-20 as the brief states it (prototype parity
n-a for every row). Commits `09eeaa00`, `e038258f`, `6805a7dd`; the working tree `src/` equals HEAD (`git diff HEAD -- src/`
is empty, the `M` marks are line endings only). Code read: the whole `git diff 09eeaa00~1 HEAD -- src/app src/features
src/shared/ui` (623 lines), the i18n diff, the test diffs of ds1 .. ds5, fx1, permsParityRe5. Live, my own runs on the
owner's mock server 5173 (`scripts/parity/gates/lt/`, outputs in `out/`): `r1-nav.mjs` (Sahib 1280 aside, orchard detail
`/orchards/f1k1`, `/registry/customers`, collapsed rail, Operator 1280, Sahib 390 drawer), `r1-dash.mjs` (Sahib 1280 / 960
/ 390 layout, every «i» at 390, keyboard, mouse on every «i», card hit test of 4 points per card and a real click per card,
`yeni@` signals, `aqronom@` / `operator@` / `baxis@`), `r1-roles.mjs` (`menecer@`, `muhasib@`, `aqronom@`, `operator@`,
`sezonbaxis@`, `teskilat@`: landing, every «i» text). Tests: `npx vitest run src/test/ds src/test/lt
src/test/fx1MePermissions.test.tsx src/test/permsParityRe5.test.tsx src/test/registryCatalogRc1.test.tsx` 12 files, 145
passed (`out/r1-vitest.txt`); `npm run i18n:check` ok, en 5867 keys parity with az (`out/r1-i18n.txt`);
`scripts/check-rtl.mjs` ok (`out/r1-rtl.txt`). E2E not run by me.
Result: pass

Overall: 0 bug, 0 risk, 3 nit, 1 q.

## Findings

| G-n | severity | inventory row | finding                                                                                                                                                                                                                                                                                                                                                                                                  | evidence                                                                                                                                                                    |
| --- | -------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-1 | nit      | LT2-14        | The behaviour row says «one column on the phone»; the inventory's own Layout section, the code (`grid-cols-2 ... xl:grid-cols-4`, `DebtsYearRow.tsx:235`) and the live 390 run all give 2 × 2 (cards 175 px wide, two per row). The row text is wrong, the build is right. Fix the row.                                                                                                                  | `out/r1-dash.txt` «layout 390» years `[14,911,175,78],[201,911,175,78],[14,1001,..],[201,1001,..]`.                                                                         |
| G-2 | nit      | LT2-7 (code)  | `SignalStrip.tsx` still builds `none = t('dashboard.signals.none')` and uses it as the value of every off signal (`employeeDebt.on ? ... : none` etc.), but off signals are now filtered out before render (`shown = list.filter(on or info)`): the off-value branches and the `signals.none` key are dead for the screen. Harmless; remove with the next touch of the file (key still in both locales). | code read `SignalStrip.tsx:68`, `:83-88`, `:150-151`; grep `dashboard.signals.none` only in SignalStrip and two tests asserting it is absent.                               |
| G-3 | nit      | LT-7          | The active side bar is `inset-y-2` of its row, so on «Reyestr» (row 44 px because of the chevron spacer) it is 28 px, on the other rows 23 px (39 px rows), 27 px in the 390 drawer. Follows the pre-existing row heights; visible only when Reyestr is active. Owner taste, no change needed unless the owner wants one bar height.                                                                     | `out/r1-nav.txt` bars `h:23` (dashboard, orchards, finance, field-work), `h:28` (Reyestr), `h:27` (390).                                                                    |
| G-4 | q        | LT2-7 / LT2-9 | When no signal is on but the S5 attendance chip shows (days filled), the strip reads the chip and then «Siqnal yoxdur» beside it (ds2 B2-15 pins exactly this for the Viewer). It matches the inventory row («Siqnal yoxdur» when none is on), but next to a visible chip it can read as a contradiction; «Başqa siqnal yoxdur» there would avoid it. Default: keep as built (S5 is info, not a signal). | code `SignalStrip.tsx:558-565` (`shown.some(on)` picks the text); `src/test/ds2DashboardSignals.test.tsx` B2-15. Not reached live (no demo orchard has S5 days this month). |

## Holds (measured)

- Style frozen (risk 1), diff read class by class: InfoTip panel `z-40 animate-fade rounded-[11px] border border-border
bg-surface shadow-menu` equals the FarmSwitcher menu (`FarmSwitcher.tsx:63`); live computed radius 11px, shadow
  `rgba(15,23,42,0.12) 0 12px 28px`, bg white, border `rgb(226,232,240)`, text 12.5px / 500 / `rgb(71,85,105)` (`text-compact`,
  `text-ink-3`, existing tokens). Trigger `text-subtle hover:text-ink-3`, Lucide `Info` 14px: existing tokens. Nav group head
  reuses `groupHeadClasses` (live 10px 700 `rgb(148,163,184)` 0.6px uppercase, identical to the Registry sub-nav head on
  `/registry/customers`). Bar `bg-brand-600` `rgb(22,163,74)` 3px (owner spec). Every other new class is layout: `relative`,
  `h-full`, `pe-10`, `absolute top-4 end-[14px]`, `xl:grid-cols-2/4`, `flex-1`, `flex items-center gap-1.5`, `mb-[14px]`
  (yield head took the removed sub's margin), `self-center max-md:w-full`. No font size, colour, radius or shadow changed
  on an existing element.
- Nothing lost (risk 2): every row of the per-string fate table checked against the diff and live. Hero subs, debt lines with
  every amount (kənar + nisyə, bağlararası), year subs with the long label parts and «Ziyan — 2026», chart sub, yield sub are
  in their «i» (all 11 texts read live, `out/r1-dash.txt` «390 tips», `out/r1-roles.txt`). Removed: `dashboard.subtitle`,
  `signals.employeeDebtValue`, `signals.attendanceNone`, the `paydayValue` «Bu gün … Ödə» tail, each with the owner reason in
  the table. No figure left the screen without an «i»: hero / debt / year values and the debt bars stay on the cards; the S1
  «— nəfər/briqada» count was «—» (no number). `grep -rn` of the removed keys in `src/` (non-test): no use left.
- InfoTip (risk 3), 1280 Sahib: Tab from the first hero link lands on «İzah»; Enter opens; Escape closes (0 dialogs) and
  focus is back on «İzah»; Space opens; an outside click closes; URL unchanged. A mouse click on each of the 11 «i» opens one
  dialog and keeps `/`. No «i» sits inside an `<a>` (0 of 11). Hit test of 4 points per card (start-bottom, just beside the
  «i», end-bottom, end-top corner) on all 9 link cards: every point is the card's own link; a real `page.mouse.click`
  beside the «i» lands on each card's target (`/finance?tab=cash`, `/finance`, `...section=receivable|payable`,
  `?tab=income|opex|capex|write-offs`). Accessible name `İzah` (az), `Explanation` (en key). 390: all 11 panels inside the
  viewport (x 130 .. 264, right edge <= 390).
- Signals (risk 4): Sahib: two amber cards «İşçilərə borc 2 235 ₼» (sum alone, LT2-10) and «Gecikmiş alacaq — nisyə»,
  links unchanged (`/finance?tab=cash&section=payable&type=EMPLOYEE,WORKER`, `/finance?tab=cash`), then «Başqa siqnal
  yoxdur»; no grey chips. `yeni@` (empty «Test Bağı»): no chip, only «Siqnal yoxdur». `sezonbaxis@` / `teskilat@`: «Baxım
  vaxtı çatan texnika · 1 maşın» then «Başqa siqnal yoxdur». ds2 tests cover S0 without the tail, S5 with / without days.
- Layout (risk 5): 1280 hero 3 × 91 px, debts 2 × 96, years 4 in one row × 96 (134 px wide); 960 hero 3 × 91, debts stacked
  96 / 96 at y 370 / 480 beside year rows at y 370 / 480 (2 × 2, 96 each); 390 hero 3 × 82, debts 96 / 96, years 2 × 2 × 78.
  No horizontal overflow at any width. Every hero, debt and year label is one line (client rects) at all three widths.
  Hero / card `padding-inline-end` 40 px at every width (the «i» never covers text).
- Sidebar (risk 6): Sahib order «İdarə paneli», #Təsərrüfat (Bağlar & Torpaq, Əkmələr & Mövsümlər, Sahə işləri, Aqronomluq,
  Suvarma & Göllər, Texnika), #Pul və anbar (Maliyyə, Materiallar & Anbar), #Sistem (Reyestr, Xəbərdarlıqlar, Audit
  jurnalı); no alerts counter. Operator: #Təsərrüfat (Sahə işləri, Suvarma & Göllər), #Pul və anbar (Materiallar & Anbar),
  no «Sistem», no dashboard. Collapsed rail: 0 heads, icons in group order, one bar. 390 drawer: same heads, one bar. One bar
  only, on the active item: `/` dashboard, `/orchards/f1k1` Bağlar & Torpaq (nested), `/registry/customers` Reyestr with
  the sub-nav item «Müştərilər» `aria-current`; bar at x 0 of the aside. Registry sub-nav and «Çıxış» after the divider
  unchanged (screenshot `out/nav-registry-1280.png`). Q751 not a finding.
- Roles (risk 7): `aqronom@` lands on `/orchards`, `operator@` on `/field-work` (neither reaches the dashboard, 0 «i»);
  `menecer@`, `muhasib@`, `baxis@`, `sezonbaxis@`, `teskilat@` see money: 11 «i», none empty (text lengths 17 .. 99). The
  chart money-hidden branch (`IncomeExpenseChart.tsx:48-56`) is untouched by the diff and has no «i».
- i18n (risk 8): `shell.navGroups.farm|money|system` = Təsərrüfat / Pul və anbar / Sistem, Farm / Money and stock / System;
  `common.explain` İzah / Explanation; `dashboard.signals.othersNone|allNone` Başqa siqnal yoxdur / Siqnal yoxdur, No other
  signals / No signals; `dashboard.year.expenseShort|capexShort` Xərc / Sərmayə, Expense / Capex. `i18n:check` ok.
- Regressions (risk 9): 145 / 145 green. The ds1 .. ds5 changes move each assertion to the new place (subs and debt lines read
  inside the opened «i» dialog with `not.toContain` on the link, off signals asserted absent plus the muted line, S0 value
  without the tail, layout classes `grid-cols-1 xl:grid-cols-2` and not `md:grid-cols-2`); no assertion dropped without a
  replacement. fx1 / permsParityRe5 now sort the expected nav by `NAV_GROUPS` order (derived, not hard-coded).

## Not verified

- S5 attendance chip with days live (no demo orchard has days this month): covered by ds2 B2-10 / B2-15 only.
- The dashboard money-hidden state live: no demo role reaches the dashboard without «Pul məbləğlərini görür»; code read only.
- RTL bar on the right edge live (LT-8): logical `-start-3` / `rounded-e` read, check-rtl ok, not opened with `dir=rtl`.
- `npm run e2e` (not run by me); red-first evidence of the LT tests (not asked by the brief).
