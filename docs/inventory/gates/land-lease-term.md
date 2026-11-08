# Gate: land-lease-term

Date: 2026-11-08
Checked: prototype P:553-583, P:10675-10694, P:7974, app /orchards/f1k1, f1k2, f1k3, f1k4, f2k1, f2k2, f2k3, f2k4
(MSW tenure rows and two material notes changed in the page), widths 1280 / 390, role sahib (round 2; round 1 covered
the other roles, the fixes have no role condition), owner data agri-data-2026-11-03.json
Result: pass

Round 2 of 2 (confirm round). Scripts: `scripts/parity/land/gate-lease/r2/lease2.mjs proto|app <width>` (every state,
the cells of the grid, the notice box, the gap above and below it, the material note after it) and
`scripts/parity/land/gate-lease/r2/icon.mjs proto|app <width>` (the icon against the box and the text, unrounded;
`LEASE_END=<date>` changes the prototype end date). Run both with
`node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs`. Raw output in `scripts/parity/land/gate-lease/r2/out/`.

## Round 2

Open findings (nits only, none blocks the result):

| id  | severity (bug / risk / nit / q) | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | prototype                        | app                                                                          |
| --- | ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- | ---------------------------------------------------------------------------- |
| G-6 | nit                             | The notice icon sits 1px lower than in the prototype. Both sides put the text span 10px below the box top; the prototype icon is at box+11 (`margin-top:1px`), the app icon at box+12 (`mt-[2px]`). Same at 1280 and 390 (`r2/out/icon.txt`). The app centres the icon on the first line (offset 0); the prototype centre is 1px above it (offset -1).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | P:567 `flex:none;margin-top:1px` | `src/features/land/components/ParcelAttributes.tsx:84` (`mt-[2px]`)          |
| G-7 | nit                             | Outside this slice and not a regression (the column gap was 14 before round 1 too). The gap from the notice to the material note below it is 14px; the prototype has 12. The `-mt-0.5` on the notice only fixes the gap above it. Measured at both widths: prototype notice→note 12, app 14 (f2k1, f2k4). With no notice, the prototype grid→note gap is also 12 (`margin-top:12px`), so the column gap of 14 is the cause. One fix would cover both gaps: `gap-3` on the column and no `-mt-0.5`. The material note box also differs from the prototype. App: the amber `Callout` with `triangle-alert`, 12.5px / 400 #92400e, border #fde68a, radius 10, padding 10px 13px, 40.8px high at 1280. Prototype: `sticky-note` 14 #b45309, 12px / 400 #78350f, bg #fffbeb, border #fef3c7, radius 9, padding 9px 12px, 38px high at 1280. `docs/design/LAND_SPEC.md:185` also says `sticky-note`. I found no audit row for it (grep of `docs/AUDIT_2026-11-03.md` for note / Callout): the material note needs its own row in the next land inventory. | P:578-583                        | `ParcelAttributes.tsx:113` (`gap-[14px]`), `:155` (`Callout tone="warning"`) |

Fixes confirmed (live, both sides, 1280 and 390, `r2/out/{proto,app}-{1280,390}.txt`):

- G-1, fixed: the pay part prints «—».
  - Lease with only a start and no fee or pay: prototype and app (f1k4) both «— haqq qeyd olunmayıb · — · müqavilə: 1 Mart 2021 → —», cell 215x49 at 1280 and 154x65 at 390 on both sides.
  - App seed f2k2 («İcarə (pai)», no fee or pay): «— haqq qeyd olunmayıb · — · müqavilə: 10 Yanvar 2022 → 10 Yanvar 2027».
  - With a pay schedule the label is unchanged on both sides («İllik», «Rüblük»).
- G-2, fixed: the notice box is the prototype's orange box, the same in every notice state on both sides:
  - text 12px / 600 rgb(154,52,18), line 18px;
  - bg rgb(255,247,237), border 1px rgb(254,215,170), radius 9px, padding 9px 12px;
  - flex, gap 8px, `align-items:flex-start`;
  - one `calendar-clock` icon, 14x14, rgb(234,88,12), `flex 0 0 auto`;
  - box 445x56 (2 lines) and 445x38 (1 line) at 1280, 324x56 at 390;
  - 12px gap above the box at both widths.
- G-3, fixed: the icon is 14x14 at both widths and in every state, at the text top (1px offset, G-6). At 390 it is no longer squeezed (round 1: 9-11px wide).
- G-4, fixed: the tests now cover «only start» (`test.each` row 3) and the EXPIRED notice. `npx vitest run src/test/land.test.tsx -t "LND-04|lease expiry notice|parcel card shows tenure"`: 7 passed. The «red before» claim was not verified (that needs an app-code revert, and this gate edits no app code).
- G-5, fixed: the behaviour table row cites «7 günə».
  - The prototype was checked live with a kvartal ending 2026-11-15 (`LEASE_END=2026-11-15`, 2026-11-08 01:26 UTC): «İcarə müqaviləsi 7 günə bitir (15 Noyabr 2026) — yeniləməni planlaşdırın.» (`r2/out/proto-7days.txt`).
  - App f1k3 shows the same text.

States re-checked (same term text on both sides at both widths):

- owned: no lease cell and no notice on either side;
- only end: «— → 1 Mart 2031»;
- only start: «1 Mart 2021 → —»;
- no dates: «— → —»;
- expired without a start: «— → 6 İyul 2026», with the notice «İcarə müqaviləsinin vaxtı keçib (6 İyul 2026) — yenilənməlidir.» (1 line at 1280, 2 at 390 on both sides);
- «İcarə (pai)» with both dates: «9 Yanvar 2024 → 3 Fevral 2027», with «87 günə bitir (3 Fevral 2027)» on both sides.

There is no horizontal page scroll in any state.

Cells next to the lease cell, unchanged since round 1 and outside this slice:

- The lease cell is 215 wide at 1280 and 154 at 390 on both sides.
- The prototype puts it in column 2 next to «Başlanğıc nöqtəsi». The app puts it in column 1 next to «Suvarma», because «Sıxlıq · bar ili» and «Yaradan» are missing (LND-16).
- The fee and annual parts differ as noted in round 1 (LND-05).

Regression check:

- The `-mt-0.5` puts the notice 12px under the grid on both sides.
- The notice is as wide as the column: 445 at 1280, 324 at 390.
- Below the notice, the app column gap gives 14 to the material note (G-7). When there is no material note, nothing in the app follows the notice in these states, so no other element moves.
- The prototype's next block after the notice, for the owner's Alma 4-cü kvartal, is «Sahədəki materiallar» at 13px. That section is absent in the app (audit LND-06).
- `node scripts/check-rtl.mjs`: ok.
- `npx eslint` on `ParcelAttributes.tsx` and `land.test.tsx`: no output.

## Round 1

Result of round 1: fail. Scripts: `scripts/parity/land/gate-lease/lease.mjs proto|app <width>`,
`scripts/parity/land/gate-lease/roles.mjs`; raw output in `scripts/parity/land/gate-lease/out/`.

| id  | severity (bug / risk / nit / q) | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | prototype                                                                                                    | app                                                                                                           |
| --- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| G-1 | bug                             | A lease without a pay schedule drops the «—» pay part. Prototype always prints «{fee} · {pay or —} · müqavilə: …»; the app leaves the part out. Live, lease with only a start and no fee/pay: prototype «— haqq qeyd olunmayıb · — · müqavilə: 1 Mart 2021 → —», app (f1k4) «— haqq qeyd olunmayıb · müqavilə: 1 Mart 2021 → —»; app seed f2k2 (pai, no pay) «— haqq qeyd olunmayıb · müqavilə: 10 Yanvar 2022 → 10 Yanvar 2027». The inventory scope says «the pay part unchanged», but no audit item or AN covers it. The inventory needs a row for it.                                                                                                                                                                                                                                                                                                                                                                                   | P:554 (markup `{{leaseFeeStr}} · {{leasePayStr}} · müqavilə:`), P:10693 `leasePayStr:(meta.leasePay\|\|'—')` | `src/features/land/components/ParcelAttributes.tsx:59` (`tenure.leasePay ? … : null`, then `filter(Boolean)`) |
| G-2 | bug                             | The expiry notice box is not the prototype's orange box. It is the amber `Callout tone="warning"` with a second icon. Measured at 1280 (expired and expiring): prototype text 12px / 600 rgb(154,52,18) #9a3412, line 18px, box bg #fff7ed, border #fed7aa, radius 9px, padding 9px 12px, gap above 12px, one icon `calendar-clock` 14x14 #ea580c. App: text 12.5px / 400 rgb(146,64,14) #92400e, line 18.75px, bg #fffbeb, border #fde68a, radius 10px, padding 10px 13px, gap above 14px, and two icons: Callout's `triangle-alert` 14x14 at x=299 plus `calendar-clock` at x=321, both #92400e. Box height for the 87-day expiring notice: 56px vs 60px. LAND_SPEC 2.2 item 1 (`docs/design/LAND_SPEC.md:183`) and TOKENS «Orange callout» also say orange. The tokens already exist (`--color-caution-tint/-border/-ink`, `--color-caution`, `src/app/styles.css:55-57, 91`). The inventory cites P:565-570 but has no row for the box. | P:565-570                                                                                                    | `ParcelAttributes.tsx:77-84`, `src/shared/ui/Callout.tsx:8, 15, 40`                                           |
| G-3 | bug                             | The notice's `calendar-clock` icon gets squeezed and is not top-aligned once the text wraps. It sits in an `inline-flex items-center` span with the text, with no `shrink-0`. Measured on the app: 1280, 2-line notice: 14x16 (class `size-4`, so 16x16 is intended), at y=530 against text top y=519 (vertically centred). 390: 10x16 (f1k3), 11x16 (f2k4), 10x16 (f2k1), 9x16 (f2k2). Prototype at 390: 14x14 at y=84 with text top y=84 (`flex:none; margin-top:1px`, `align-items:flex-start`).                                                                                                                                                                                                                                                                                                                                                                                                                                         | P:566-567                                                                                                    | `ParcelAttributes.tsx:78-79`                                                                                  |
| G-4 | nit                             | The behaviour table and tests have no row for «only a start» («müqavilə: 1 Mart 2021 → —») and none for the EXPIRED notice («İcarə müqaviləsinin vaxtı keçib (6 İyul 2026) — yenilənməlidir.»). Both are equal on both sides live (1280 / 390), but neither is covered by a test: `test.each` has both / end only / none, and the expiry test has EXPIRING only.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | P:10692, P:10677                                                                                             | `src/test/land.test.tsx` LND-04 `test.each`, «the lease expiry notice …»                                      |
| G-5 | nit                             | Behaviour table row I-3 gives «19 günə bitir» as the «prototype result». That is the backend value the test injects (`remainingDays: 19`), not a live prototype reading. The prototype counts days from the clock, so on 2026-11-08 the app (f1k3) shows «7 günə bitir (15 Noyabr 2026)». Label it as the test input or cite a live reading.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | P:10676                                                                                                      | `docs/inventory/drafts/land-lease-term.md:25`                                                                 |

Round 1 rows confirmed (live, both sides, 1280 and 390):

- I-1, I-2: the term is always printed, «—» for a missing date, long `dateAz` form. Each state gave the same term text on both sides:
  - both dates: app f1k2 «1 Mart 2021 → 1 Mart 2031», f1k3 «15 Noyabr 2016 → 15 Noyabr 2026»;
  - only end: proto f1k2, app MSW «— → 1 Mart 2031»;
  - only start: «1 Mart 2021 → —»;
  - no dates: «— → —»;
  - expired without a start: «— → 6 İyul 2026»;
  - «İcarə (pai)» with single-digit days: «9 Yanvar 2024 → 3 Fevral 2027».
- I-3: the notice text with the long date is equal on both sides:
  - expired: «İcarə müqaviləsinin vaxtı keçib (6 İyul 2026) — yenilənməlidir.»;
  - expiring: «İcarə müqaviləsi 87 günə bitir (3 Fevral 2027) — yeniləməni planlaşdırın.» (87 days on both);
  - app f1k3: «7 günə bitir (15 Noyabr 2026)».
- «İcarə (pai)» gets the same lease block and notice on both sides.
- An owned kvartal shows no lease cell and no notice on either side (f1k1).
- The lease value cell matches on both sides:
  - text 13px / 600 #0f172a, tabular-nums, line-height normal;
  - label 11px #94a3b8;
  - cell width 215 at 1280 and 154 at 390.
- Wrapping is the same rule on both sides: normal white-space, so a date may break inside («1 Mart / 2031»). There is no overflow and no horizontal page scroll at 390. The exact break points differ only where the preceding fee/pay text differs (LND-05, G-1).
- Roles (app, f1k3): sahib, muhasib, menecer and baxis see the same term and notice. aqronom is sent to /orchards, a separate open item (audit LND-27, owner answer in `docs/OWNER_QUESTIONS_2026-11-03.md:438`), and the operator has no land detail. Prototype roles were checked by reading the code only: the lease cell and notice have no role condition (P:553-570).

## Notes (not findings)

- Day count: the prototype rounds `(UTC midnight of end − now)` with the clock (P:10676), so near an end date its count shifts by one around 12:00 UTC (16:00 Baku). The backend and mock count whole calendar days (`src/mocks/tenure.ts:66-68`, PM:159). This is a backend rule; the frontend only formats it. Not verified live on the prototype at the boundary.
- Out of scope and not judged here: the fee and annual part (LND-05: «illik 475,20 ₼» vs «illik ≈ 475 ₼ (sistem 3,96 ha)», no annual without a start in the mock), the «Mülkiyyət» cell without an owner for owned land, and the cell order (prototype column 2, app column 1; missing cells are LND-16).
