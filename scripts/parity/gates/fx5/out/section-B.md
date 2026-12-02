<!-- Gate FX5 group, round 1, checker B (fx5c, fx5d). Wall time about 23:05 - 23:26 AST 2026-12-02. -->

## fx5c-geometry-loss-salary.md

Checked: no prototype side (inventory «Prototype»: none of the three has a prototype text; not re-verified by grep).
Code at every cited line (`wizardErrors.ts:62`, `:65-71`, `:93`, `:126-136`; `ParcelWizard.tsx:164-171`;
`StepSections.tsx:131-146`; `parcelFields.ts:44-66`; `LossDialog.tsx:84`, `:176-187`, `:195`; mock `plantings.ts:932-946`,
`:1001-1011`, `:1087-1105`, `tenure.ts` `geometryAmountViolation`, `land.ts:1039`, `employees.ts:374-399`,
`finance.ts:3393`; `CatalogDeleteDialog.tsx:72-83`, `StaffFormDialog.tsx:216-226`, `StaffStatusCell.tsx:54-57`), BR-106
(`BACKEND_REQUESTS.md:1139-1160`), AN-332 (`API_NEEDS.md:341`), Q656 / Q657 (`docs/questions/fx5.md:100-134`). Live app
`/orchards/f1k2`, `/orchards/f1k3`, `/plantings?parcel=f1k1`, `/registry/staff` at 1280 and 390: own script
`scripts/parity/gates/fx5/B-c.mjs`, outputs `out/B-c-1280.txt`, `out/B-c-1280-S.txt`, `out/B-c-390.txt` (no run
printed «RELOAD»). Roles: sahib@, muhasib@ (salary toggle switched off in the page's mock module). Vitest
`fx5cGeometryLossSalary.test.tsx` + `fx5dOwnerDefaults.test.tsx` 26 / 26 green; `npm run i18n:check` ok (4751 keys).
Result: pass (no bug / risk; 3 nits)

Holds (measured):

- FX5c-3 / C-2 (mock): «Cərgə arası» 1 000 000 000 000 on leased f1k2 → one PATCH, 422 `3.4.5-amount`, wizard on step
  «2 Cərgələr», Q656 a text once in the step callout (1280: 634.75 × 18.75 at y 162; 390: 292 × 56.25), lease text 0,
  no toast, `rowSpacingCm` stays 220 in the mock, overflow 0 (both widths).
- FX5c-2 (stub `treeSpacingCm`): step «1 Yer», Q656 text under the field (1280: 458 × 30; 390: 342 × 30), one
  `aria-invalid` input, no toast. Same for `rowSpacingCm` (C7).
- FX5c-5 (stub `sectionGapCm`, f1k3 with sections): step «3 Seksiya», `section-gap` `aria-invalid`, Q656 text under it
  (1280: 928 × 15; 390: 342 × 30).
- FX5c-4 (stub `sectionLengthsCm`, f1k3): step 3, Q656 text in the callout, no field marked.
- FX5c-6 (stub `contractAreaM2`): step 1, lease text («Bu məbləğ … müqavilə sahəsini azaldın») once, Q656 text 0.
- FX5c-8: every case above lands on the named field's step.
- C-10 wizard: «Yadda saxla» double click → 1 PATCH (C7).
- FX5c-9 / C-8 (stub 503 on the move, then the move again): the two move POSTs carry the same `clientUuid`, one move
  added in the mock, dialog closed after success (1280 and 390). C-7 / L1 of the builder not re-run (code: `clientUuids`
  per mode, `LossDialog.tsx:84`, `:195`).
- C-9: loss fails, Escape (dialog closes, 0 dialogs), reopen, loss fails → the two keys differ.
- C-10 loss: «Yadda saxla» double click → 1 POST, 1 loss, success toast.
- FX5c-11 (code read): mock loss with a key of another loss row (move, other planting, deleted) → 409 DUPLICATE
  `details.field clientUuid` (`plantings.ts:937-946`); a same-planting non-move earlier loss is replayed 201.
- FX5c-12: 409 DUPLICATE (stub, on the move) → generic toast «Xəta baş verdi. Yenidən cəhd edin.», dialog stays, no
  field marked.
- FX5c-13 / FX5c-14 / C-12: Mühasib with «Maaşı dəyişə bilər» off deletes Elşən Quliyev (double click) → 1 DELETE,
  403 `FORBIDDEN_SCOPE 3.10.5-pending-salary`, toast = Q657 a text, not deleted in the mock, the «Silinsin?» dialog stays
  (it is `dismissible={false}`, so Escape keeps it, `CatalogDeleteDialog.tsx:95`), overflow 0 (1280 and 390).
- C-14: the same Mühasib deletes Elnur Məmmədov → «Elnur Məmmədov silindi», no 4xx (1280 and 390). Whether Elnur has an
  owed month was not computed independently (the S0 mock read failed); the delete going through is consistent with
  `isOwedSalary` being false for him.
- A plain 403 without the rule on the delete (stub) → «Bu əməliyyat üçün icazəniz yoxdur.» (the Q657 text only for the
  rule).
- Labelling of the assumed rules (brief risk 1): BR-106 and AN-332 say both rules come from the BX1 read, not openapi,
  and that the mock names the first SENT size key; the mock comments (`tenure.ts`, `employees.ts:381-382`) say the same.
  If the backend names another size field, the app still maps all five (C2 .. C6 stubs above).
- FX5c-15 n-a: `employees.ts:32` DELETERS = OWNER, ACCOUNTANT; Menecer cannot delete.

| id  | severity | finding | prototype | app |
| --- | -------- | ------- | --------- | --- |
| B-1 | nit | A 422 `3.4.5-amount` naming `sectionGapCm` on a parcel WITHOUT sections jumps to step 3 and shows nothing: no text, no marked field, no toast (stub, f1k2: Q656 count 0, `aria-invalid` 0, toasts []). The gap input is rendered only in the sections branch (`StepSections.tsx:131-146`), so `form.setError('sectionGap')` has nowhere to show. Reachable only if the backend names that field when the app sends `sectionGapCm: 0` (`parcelFields.ts:63-64`), which AN-332 / BR-106 leave open. Cheap guard: the step callout when `hasSections` is false. | n-a | `out/B-c-1280.txt` C4; `wizardErrors.ts:131-136` |
| B-2 | nit | The Q657 a text names roles («yalnız maaşı görən rol (Sahib, Mühasib)»), but the rule (mock and BR-106) is the «Maaşı dəyişə bilər» toggle; the only reachable mock case is a Mühasib with that toggle off, who then reads that the Mühasib can do it. The wording is the owner's own Default a, so not a bug; worth a word to the owner when Q657 is answered. | n-a | `az.json:1210`; `out/B-c-1280-S.txt` S1 |
| B-3 | nit | The mock `/parcels/preview` answer for a 1e12 m row spacing fails the app's contract check (console «[api] Response of /parcels/preview does not match the contract», twice), already listed by the builder as «not this slice»; still open, no AN / follow-up named for it. | n-a | `out/B-c-1280.txt` C1 console |

Owner questions: none new (B-2 maps onto Q657, unanswered, Default a).

Not verified:

- C-7 (loss lost-answer then move) and C-11 by a live request with a reused key: covered by code read and the builder's
  L1 / unit tests, not by my own run (the UI cannot send a move's key on a loss).
- The geometry rule against a real backend (only the BX1 read exists); Menecer / Viewer roles on the wizard and the loss
  dialog (not part of the changed mapping).
- «Kamran Əliyev» C-14 attempt failed on my own locator (timeout), not counted.

## fx5d-owner-defaults.md

Checked: prototype by source P:1179 (season card margin `#15803d`), P:2153 / P:2123 (Kassa row texts) and the
inventory's own live run `scripts/parity/fx5/out/fx5-proto.txt` (not re-run: no prototype state changes in this slice).
Code `PlantingHistory.tsx:25-32`, `:61-72`; `PayablesSection.tsx:161-167`; `ReceivablesSection.tsx:151-152`;
`PartyBalanceDialog.tsx:86-88`, `:150-152`; `CatalogImportDialog.tsx:1-195`; `ImportModal.tsx` (`headerOnly`,
`countsOther`); `importConfig.ts` `catalogImportCsv`; `schemas.ts` `catalogImportResultSchema`; mock `parties.ts`
`farmScopedRecords` and its four callers; `mocks/plantings.ts:1581-1585`; BR-96 (`BACKEND_REQUESTS.md:979-986`), AN-333
(`API_NEEDS.md:343`); Q385 (`MORNING_QUESTIONS.md:1767-1777`), Q646 (`bf.md:173-188`), Q651 (`bf1x.md:129-145`), Q658
(`fx5.md:136-150`). Live app `/plantings?parcel=f2k2&tab=history`, `/finance?tab=cash`, `/registry/{workers,materials,
varieties,tasks}` at 1280 and 390: own script `scripts/parity/gates/fx5/B-d.mjs`, outputs `out/B-d-1280.txt`,
`out/B-d-1280-en.txt`, `out/B-d-390.txt` (the «RELOAD» lines there are my own language switch reload, read-only steps).
Roles: sahib@ (Quba, «Bütün bağlar», English), menecer@, baxis@, muhasib@ (Quba, «Bütün bağlar»), teskilat@ / sezon@.
Result: pass (no bug / risk; 2 nits)

Holds (measured):

- FX5d-1 / D-1: Şamaxı f2k2 «Tarixçə» 2024 «Mənfəət −1 500 ₼» rgb(220, 38, 38) (= `--color-danger` #dc2626) for
  Menecer and Viewer, 1280 and 390, and in English («Profit −1 500 ₼»). FX5d-3 / D-4: «— maya qeydi yoxdur»,
  «gözlənilir» rgb(21, 128, 61) (#15803d, P:1179). Overflow 0. FX5d-2 (0 / positive) by code (`:68`, `< 0` only) and the
  builder's M2, not my run.
- FX5d-4: `mocks/plantings.ts:1582` e9 2024 margin −150 000 qəpik.
- FX5d-5 / FX5d-7 / D-5: Mühasib Quba «Verəcək — kənar» six rows «son hərəkət dd.mm.yyyy» incl. «son hərəkət —»,
  «son ödəniş» 0. FX5d-6 / D-6: «Bütün bağlar» «Quba Bağı · son hərəkət …» and «Şamaxı Bağı · son hərəkət 25.10.2026»
  (1280 and 390). D-7: English «last movement 06.10.2026», «last movement —». `lastPayment` key gone, i18n parity ok.
- FX5d-8: Receivables keep «son hərəkət {date} · {age}» (English run: «last movement 02.10.2026 · 90+ days»); balance
  dialog keys unchanged (code).
- Roles (registry Günəmuzd): «İmport» for Menecer; only «İxrac» for Viewer, Mühasib and Sahib «Bütün bağlar» (Q161 b,
  Q162 a, view-only «Bütün bağlar»).
- FX5d-9 .. FX5d-12, D-9 (Menecer): Sahib's «Bütün bağlar» Sortlar export (header ends «Bağ») into Şamaxı → «0 yeni · 3
  dəyişiksiz (ötürülür) · 0 xəta · başqa bağ — 9», every Quba row «DƏYİŞİKSİZ … — başqa bağ», «Yaz — 0 qeyd» disabled,
  overflow 0 (1280 and 390).
- D-8 / W1 write (Materiallar, Sahib Quba): own export + a new Quba row + a new Şamaxı row → «1 yeni · 13 dəyişiksiz ·
  0 xəta · başqa bağ — 9», «Yaz — 1 qeyd»; «Yaz» double click → exactly 1 write POST (`dryRun:false`), toast «İmport: 1
  yeni, 22 ötürüldü», the Quba row listed, the Şamaxı row not written.
- D-12 .. D-15 / Q658 a (workers paste): same name in Quba and Şamaxı rows → Quba YENİ, Şamaxı «başqa bağ» (no «faylda
  təkrar ad»); «  Quba Bağı  » trimmed → YENİ; «Qəbələ Bağı» → XƏTA «bu bağ tapılmadı», «Yaz — 0 qeyd» (all or nothing);
  a row with only a «Bağ» cell is not sent (template cells empty). 1280 and 390.
- Failed dry run (stub 500): «Yoxlama alınmadı: Xəta baş verdi. Yenidən cəhd edin.», «Yaz — 0 qeyd» disabled; Escape
  closes the modal.
- Builder's change of FX5d-9 / FX5d-10 (the dialog sends every row with «Bağ» last; the backend skips OTHER_FARM): it
  meets Q651 a (another orchard's rows passed over unchecked, counted «başqa bağ — N», only the picked orchard's rows
  checked and written) and Q658 a (empty = picked orchard, unknown = XƏTA, all or nothing), measured above. The rows
  and «Build result» describe it; the catalogue import routes are BR-only anyway (BR-96 .. BR-103), so the rule sits in
  the same BR as the rest of the import (AN-333 open, labelled «NOT IN BACKEND YET» on the schema).

| id  | severity | finding | prototype | app |
| --- | -------- | ------- | --------- | --- |
| B-4 | nit | The mock checks «Bağ» against the CALLER's farms (`userFromRequest(request)?.farms`, the four catalogue handlers), while BR-96 (`BACKEND_REQUESTS.md:981-984`) and Q658 a say the farms of the caller's ORGANISATION. A Manager scoped to one orchard of a multi-orchard organisation would get «bu bağ tapılmadı» XƏTA (all or nothing, nothing written) for a real sibling orchard instead of «başqa bağ». Not reachable with the demo writers (Sahib, Menecer hold all farms, `mocks/fixtures.ts:82`, `:133`). | n-a | `src/mocks/handlers/parties.ts` `farmScopedRecords`; `workerCategories.ts`, `materialsCatalog.ts`, `varieties.ts`, `taskTypes.ts` import POST |
| B-5 | nit | Ref drift: FX5d-8 cites `PartyBalanceDialog.tsx:86`, `:150`; the `lastMove` texts are at `:87-88`, `:151-152`. | n-a | grep `lastMove` |

Owner questions: none.

Not verified:

- A negative margin in the prototype live (owner data has none, as the inventory says); FX5d-2 with a 0 / positive
  number by my own run.
- teskilat@ «Bütün bağlar» → sezon@ round trip: the season organisation's Günəmuzd export has the header only (0 rows),
  so nothing was compared (`out/B-d-1280.txt` S1).
- The import caps (Q654) are checked on the whole «Bütün bağlar» file, other orchards' rows included; whether a large
  organisation's file can pass a cap its own orchard's part would pass was not measured.
- D-16 (manual «— yoxdur» on «Bağ») and the header-off case: the builder's N1 only, not my run.
