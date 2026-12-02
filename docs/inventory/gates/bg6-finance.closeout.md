# Closeout: bg6-finance

Date: 2026-12-02
Result: closed

Round 2 (`bg6-finance.md` «## Round 2») left one bug (G-43), one q (G-46) and the nits G-44, G-45, G-47 .. G-50 plus
the partly fixed G-5, G-6, G-11, G-16, G-30, G-41. Closeout agent C56 fixed G-43 with G-44 in one mock change (the
own-farms helpers of f88e123e), and G-47, G-49, G-50 in the app, each with a test seen red on the round 2 code and green
after; G-46 became owner question Q617 (Q600 a decides the case: Default a, Built a). Live reruns at 1280 and 390,
outputs in `scripts/parity/gates/closeout/bg56/out/`:

- G-43 / G-44 `g43-scope-{1280,390}.txt` (`bg6/r2/scope.mjs`): «Bütün bağlar» Əkmələr bos@ «0,0 ha · 0 kvartal · Ağac
  0 · 0 sort · —», teskilat@ «1,6 ha · 2 kvartal · 516 · 2 sort» (`/v1/plantings/kpis?farmId=all` 0 / 16000 m²),
  sahib@ unchanged «20,1 ha · 7 kvartal · 41 868 · 8 sort · 10 t»; direct reads as bos@ / teskilat@
  `plantings/kpis?farmId=f1` 403 FORBIDDEN_SCOPE, `farm-settings?farmId=f1` 403 FORBIDDEN_SCOPE,
  `parcels/f1k4/field-records` 404 «No such parcel», sahib@ 200; no other answer ≥ 400 after sign-in on any tab;
  overflow 0. The 1280 run printed one extra page load for bos@ (a dev-server reload; the run only reads, the mock reset
  changes no figure); the 390 run none.
- G-47 `g47-widths-{1280,390}.txt` (`bg6/r2/widths.mjs`): baxis@ Quba and sahib@ «Bütün bağlar» MS-002 880×513 with
  «Bu qeyd redaktə olunmur …» (round 2: 700×485), MS-001 700×436, sahib@ Quba MS-002 880×599 / MS-001 700×522 unchanged;
  350 wide at 390; overflow 0.
- G-49 `g49-overflow-{1280,390}.txt` (`bg6/r2/overflow.mjs`): after the 200-letter one-word «Xidmət / Digər gəlir»
  note and sale note, Gəlir, Kassa and the record detail overflow 0 at 390 (round 2: 935 px) and 1280 (round 2: 297).
- G-50 `g50-refused-{1280,390}.txt` (`closeout/bg56/g50-refused.mjs`, 422 through the page's MSW worker): void reason,
  supplier note and sale note «qeyd mətni» → «Mətn qəbul olunmadı — yoxlayıb dəyişin» `role=alert` (12px #dc2626 /
  #b91c1c), dialog kept, no toast, cleared by retyping; a 201-letter reason still «Ən çox 200 simvol yazın».

| id   | fix file:line                                                                                                                                                                                                                                                                            | test name                                                                                                                                                                                                                                                                                                       |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-43 | src/mocks/handlers/plantings.ts:603-605 (`heldFarmsOf`, 403 FORBIDDEN_SCOPE) (commit eaf344a7); row A-43 in docs/inventory/drafts/bw7-all-farms-finance.md                                                                                                                               | src/test/bg56CloseoutScope.test.ts «bos@ (only the empty Test Bağı) gets zero KPIs, not the Sahib’s», «teskilat@ gets the KPIs of Sezon Bağı + Böyük Bağ, not the Sahib’s», «regression: sahib@ «Bütün bağlar» keeps Quba + Şamaxı» (describe «G-43: «Bütün bağlar» planting KPIs are the user’s own orchards») |
| G-46 | q → owner question Q617 (`MORNING_QUESTIONS.md` «Q617 - Önbaxış olmadan PHI partiyalı sortun satışı: 422 `phiReason` gələndə nə görünsün», commit f4d7e3c3): Q600 a decides the case («PHI yalnız önbaxışla qalır …, 422-si bildirişlə»), Default a, Built a, Tövsiyəm b; no code change | none (no code change; Built a is the round 2 behaviour)                                                                                                                                                                                                                                                         |

Nits fixed in this closeout:

- G-44 src/mocks/handlers/plantings.ts:603-605; src/mocks/handlers/farmSettings.ts:219-231 (`inScope = holdsFarm`, the
  GET now checks it; every write route reads the same `inScope`); src/mocks/handlers/materials.ts:192-195
  (`parcelInScope`), :214-216 (`outOfScope`), the price-override batch check (`holdsFarm`) (commit eaf344a7); tests
  src/test/bg56CloseoutScope.test.ts describe «G-44: %s is refused a farm it does not hold» (bos@ and teskilat@):
  «GET /plantings/kpis?farmId=f1 → 403 FORBIDDEN_SCOPE», «GET /farm-settings?farmId=f1 → 403 FORBIDDEN_SCOPE», «PATCH
  /farm-settings on f1 → 403 FORBIDDEN_SCOPE» (round 2 code wrote Quba's settings: 200), «GET
  /parcels/f1k4/field-records → no Quba page (404)», «POST /stock-transfers/preview from f1 → 403 FORBIDDEN_SCOPE»;
  «G-44 regression: teskilat@ reads its own Sezon Bağı settings». Row A-44.
- G-47 src/features/finance/components/ExpenseDetailDialog.tsx:81-88 (`blockCount`: the box or the note is always one
  block), :145-153 (the no-edit note when the box is not shown) (commit 4f599604); tests
  src/test/bg6FixDialogWidths.test.tsx «G-47: Baxış gets the no-edit note in place of the box, so the debt record MS-002
  grows to 880 too»; src/test/financeDateFixFc1.test.tsx «B-20 (Q372 a; BG6 G-47): Baxış and Menecer have no box but the
  no-edit text», «B-21 (Q372 a, OQ-2 c; BG6 G-47): «Bütün bağlar» shows no box but the no-edit text». Rows B-20/G47,
  B-21/G47 in docs/inventory/drafts/finance-date-fix-fc1.md. No owner answer covered the note for viewers; Q372 a only
  removed the box.
- G-49 src/features/finance/components/IncomeCards.tsx:402-405 (`wrap-anywhere`) (commit 4f599604); test
  src/test/contractBW8j3.test.tsx «J3-14 G-49: a long unbroken note wraps inside the card». Row J-BG6-7.
- G-50 src/features/finance/components/VoidExpenseDialog.tsx:171-183, src/features/finance/components/PaymentDialog.tsx:164,
  src/features/finance/components/IncomeDrawer.tsx:502; `validation.textRefused` in src/shared/i18n/locales/az.json and
  en.json (commit 4f599604); tests src/test/bg6FixFinanceLimits.test.tsx «a 422 on `reason` names the field and keeps the
  dialog (G-50: no length text for a short reason)», «a 422 on `note` names the field (G-50: no length text for a short
  note)», «a 422 on `note` names the field, no generic toast (G-50: no length text for a short note)». Row J-BG6-8.
- G-48 doc fix, commit f4d7e3c3: Q616 context in `MORNING_QUESTIONS.md` says the header applies the orchard × fruit
  average (Q54 a, Q71 a, `sources/wiki/Decisions.md:26`, `:32`), while the prototype blends every sort of the orchard
  incl. Redhaven (P:12701-12702); its Default a no longer says «as the prototype».
- Partly fixed nits, finished as doc fixes: G-5 (`docs/API_NEEDS.md:135` AN-122 names the residual value of Q464 b),
  G-6 (`finance-income-tara-fc2.md` Readers and live paragraphs marked superseded by Q453 b), G-11
  (`finance-exports-fc3.md` E-14 «— sətir», Q606 a), G-16 (`finance-nits-fc5.md` A-1 / B-3 «1 976,54»), all commit
  f4d7e3c3; G-30 (`bw8j-finance-exports.md` BW8j4 built note: PHI preview only, late-due reason Q600 built a) and G-41
  (J8-16 cites P:13793-13794, markup P:6631), commit 4f599604.

Nit left: G-45 (the view-only banner box vs P:285-286). Measured before any change
(`closeout/bg56/g45-banner.mjs`, `out/g45-before-1280.txt`): all nine readers of `common.readOnlyRole` (Bağlar &
Torpaq, kvartal detail, Əkmələr, Sahə işləri, Materiallar, Maliyyə, Suvarma, Reyestr kataloq, Reyestr tərəflər) show
the same box (984×41, padding 10px 13px, border #f1f5f9, text #64748b, icon 14px, 22px under the header), so one shared
banner (9px 12px, #e2e8f0, #475569, eye 15px #64748b, line-height normal, margin -6px 0 14px) would make every reader
match. It was built and then reverted unpublished: Maliyyə's reader `src/features/finance/components/FinanceView.tsx:273`
is one of the working-tree files this closeout must not touch (another session's line-ending-only change), and the
brief allows the shared fix only when every reader matches. The neutral `Callout` itself is not the banner (other
neutral notes use it), so changing its tone was not an option.

Not verified: the materials write routes other than the stock-transfer preview were checked by code read only
(`outOfScope` at `materials.ts:214-216` serves the stocktake, transfer and its preview; the price-override batch check);
the farm-settings writes by the PATCH test only (the salary start, initial investment, lock and notice routes read the
same `inScope`).

## Round 1 findings (fixed before round 2, confirmed by round 2)

Fix commits from the report's round 2 scope (`bg6-finance.md:322`); file:line read in HEAD `f4d7e3c3`. Tests in the
file named.

| id   | fix file:line                                                                                                                                                                                                    | test name                                                                                                                                                                                                                                                                                                                                                         |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-1  | src/features/finance/components/ExpenseDetailDialog.tsx:46 (`grows` by `blockCount`), :81-88 (commit 20620b69; the box-or-note block G-47, 4f599604)                                                             | src/test/bg6FixDialogWidths.test.tsx «G-1: a record with one block (paid, the date fix box only) stays 700», «G-1: a record with two or more blocks (a debt: date fix box and the FIFO note) grows to 880»                                                                                                                                                        |
| G-18 | src/mocks/handlers/finance.ts:96 (`farmsOf = heldFarmsOf`), :814 (`inUserScope = holdsFarm`) (commit f88e123e)                                                                                                   | src/test/bg6FixFinanceScope.test.ts describe «G-18 %s «Bütün bağlar»» «%s lists no record of the demo farms», «the income summary counts no sale of the demo farms»; «G-18: teskilat@ is still refused a demo farm it does not hold», «G-18 regression: sahib@ «Bütün bağlar» keeps the demo farms»                                                               |
| G-19 | src/features/finance/components/FinanceView.tsx:273 (`common.readOnlyRole` for a role with no finance write) (commit 903e2bc1)                                                                                   | src/test/bg6FixFinanceBanner.test.tsx describe «G-19 view-only banner on Maliyyə»: «baxis@ on Quba «%s»: the banner», «sezonbaxis@ on Sezon Bağı: the banner», «baxis@ under «Bütün bağlar»: the banner, not the writers notice (A-20)», «%s on Quba: no banner (a finance writer)», «sahib@ under «Bütün bağlar»: the writers notice, no banner»                 |
| G-20 | src/mocks/handlers/finance.ts:96, :814 (the G-18 root cause: Quba records listed for bos@ / teskilat@ read Quba lookups) (commit f88e123e)                                                                       | the G-18 tests (no Quba record listed, so no Quba lookup read); live `scripts/parity/gates/bg6/fix-r1/g20-403.mjs`, round 2 `r2/out/scope-*.txt` (0 answers ≥ 400 after sign-in)                                                                                                                                                                                  |
| G-24 | src/features/finance/components/VoidExpenseDialog.tsx:20-21 (3 .. 200), :65-66, :171-183; src/mocks/handlers/finance.ts:7738, :7780 (the mock's 200 limit) (commit 99719de6; the 422 text G-50, 4f599604)        | src/test/bg6FixFinanceLimits.test.tsx describe «G-24 the record void reason (Q572 a)»: «201 letters: the field error, «Ləğv et» disabled, nothing sent; 200 letters go», «a 422 on `reason` names the field and keeps the dialog (G-50: no length text for a short reason)», «the mock backend refuses a 201-letter reason (VoidFinanceRequestDTO maxLength 200)» |
| G-25 | src/features/finance/components/PaymentDialog.tsx:44, :131-135, :164, :500 (commit 99719de6)                                                                                                                     | src/test/bg6FixFinanceLimits.test.tsx describe «G-25 the payment note (Q572 a)»: «201 letters: the field error and the save disabled; 200 letters save», «a 422 on `note` names the field (G-50: no length text for a short note)»                                                                                                                                |
| G-26 | src/features/finance/components/IncomeDrawer.tsx:118, :354-357, :502, :1373 (commit 99719de6)                                                                                                                    | src/test/bg6FixFinanceLimits.test.tsx describe «G-26 the sale note (Q572 a)»: «201 letters: the field error and the save disabled; 200 letters save», «a 422 on `note` names the field, no generic toast (G-50: no length text for a short note)»                                                                                                                 |
| G-28 | src/features/finance/records.ts:86-89 (`spentKassa`: OVERDRAFT with or without `details.balance`); `spentNoFigure` / `spentOpNoFigure` in az.json / en.json (commit 787878f0)                                    | src/test/bg6FixOverdraftText.test.tsx «a sale void without `details.balance`: the text without the figure», «a kassa operation void without `details.balance`: the text without the figure»                                                                                                                                                                       |
| G-34 | src/features/finance/components/IncomeDrawer.tsx:302-309 (`useSaleLotsQuery` while the preview is down); src/features/finance/api/useFinanceQueries.ts:215; src/features/finance/lotTake.ts:29 (commit 35dd3203) | src/test/bg6FixSaleLots.test.tsx «a grown sort with a purchase lot, preview 404: the lots read, own-or-lot, the lot line sent», «a sort only in a purchase lot, preview 404: the first lot line starts filled», «a grown sort without a purchase lot, preview 404: no lot block, the sale goes»                                                                   |
| G-35 | src/features/finance/components/SalaryDialog.tsx:277 (`grows`) (commit 20620b69)                                                                                                                                 | src/test/bg6FixDialogWidths.test.tsx «G-35: the salary modal grows to 880 from 960px up»                                                                                                                                                                                                                                                                          |

q ids of round 1 that became owner questions: G-21 → Q615 (Built a, no change), G-27 → Q614 (Built default b:
`IncomeDrawer.tsx:551-555`, commit e9528b4b; tests src/test/contractBW8j4.test.tsx J4-7, J4-13), G-36 → Q616 (Built a;
context corrected by G-48 here).

Nits fixed before round 2 (confirmed by round 2): G-3, G-10, G-15, G-22, G-29, G-37 (commit 9e585c7a and the fix
commits); G-5, G-6, G-11, G-16, G-30, G-41 finished here (list above).

Nits left open as listed in the report: G-2, G-4, G-7, G-8, G-9, G-12, G-13, G-14, G-17, G-23, G-31, G-32, G-33, G-38,
G-39, G-40, G-42 (round 1, not in this closeout's brief) and G-45 (above).
