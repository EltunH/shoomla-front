---
type: module
updated: 2026-10-29
tags: [module, materials, stock]
---
# Materials and Stock

«Materiallar & Anbar» (materials and stock): per-orchard stock in three states (Anbarda, Sahədə işlək, Yararsız),
batches with FIFO value, purchases (`MA-`), stocktakes, disposals, bulk retro price, transfer (`TR-`) and tara.
Fifth module, after [[Field Work]], which already reads its batches (`GET /v1/materials/batches`, AN-61). Feeds
Finance (maya from FIFO values). Status row in [[Module Status]].

- Phase 16, started 2026-10-29 (owner «davam edək» on the recommendation: MVP-1, feeds Finance).
- **16a done (repo fa7e866)**: spec `docs/design/MATERIALS_SPEC.md` (sections 0-11), API needs AN-78..AN-91 (see
  [[API Needs]]), owner questions Q39-Q49 with defaults proposed, not yet applied (see [[Open Questions]]).

- Owner answers 2026-10-29: Q39-Q46, Q49 as recommended (Operator view only; one row per batch; no «Yararsız» in
  the purchase drawer; «Sahədə işlək» card «tezliklə»; stocktake reason on a typed difference; price required for
  cash; purchases listed and voided in Finance; spent unpriced batches in the bulk price list; tara in iteration 3).
  Q47: «Bütün bağlar» shows the org total, view only; writes need one farm (prototype P:9374) - AN-92. Q48 withdrawn:
  the prototype settles it (category chosen in Registry -> Materials «Kateqoriya», Task 15b, P:7953); backend gap
  AN-79.
- **16b done (repo 09201c5)**: `src/features/materials` (schemas with nullish money keys, api + hooks, permissions),
  `src/pages/MaterialsPage.tsx`, mocks `src/mocks/materials.ts` (MA-001..MA-009, MA-006 void, disposals, kassa
  balances, system materials) and `src/mocks/handlers/materials.ts` (stock, summary, batches - moved from the field
  work handler -, disposals, purchases + preview, idempotent on `clientUuid`). Header «İxrac» / «Alış» and segment
  «Tara» shown «tezliklə»; read-only banner for Operator. A purchase also refreshes the field-work batch picker
  (`fieldWorkKeys.stock`). New shared helpers: `apiAllPages`, `signalOption` (`shared/api`), mock `seesMoney`
  (`mocks/session.ts`). Field work may spend INVENTORY batches (posts, wire) like the prototype, which excludes only
  saplings (P:14719).
- **16c done (repo 3fa6e69)**: `components/StockView.tsx`, `StockGroup.tsx` - category cards (state counts per
  category from the summary), value strip, state cards («Sahədə işlək» «tezliklə»), unpriced banner (button in 16f),
  client search (folds I / İ / ı and NBSP; the backend has no text filter, AN-80), Anbarda / Yararsız groups with
  batch and disposal lines. «Bütün bağlar»: reads without `farmId`, farm name per row (AN-92 mock). Texnika / Aqreqat
  cards «tezliklə» (V2 mirror moved to iteration 2). The field-work batch key lives under `materialKeys`, so a
  purchase and a completion refresh each other (field work imports materials, never the reverse). `formatQuantity`
  is in `shared/lib/format`. Measured at 1280 / 390 against the prototype: repo VISUAL_DIFF «Materials 16c».
- **16d done (repo 0766935)**: `components/PurchaseDrawer.tsx` (F1 «Yeni anbar elementi», Drawer width `wide` =
  `min(80vw,840px)`, P:8450). Fields: material (`GET /v1/materials/catalog?farmId`, new read + mock, active rows,
  shape AN-80), quantity, price, Tip (default «Sərmayə»), Ödəniş (default «Nağd», plus «Köhnə qeyd» = `retro`),
  Tapşırıq verən / Ödəyən (only once a price is typed and not retro, like P:13773; payer not on credit), credit due
  date (optional, `min` today), supplier (`useSuppliersQuery` from registry; required on credit), date (`max` today).
  Form rules in `purchaseFormSchema`; `isQuantity` / `isPrice` check the value at the API scale (0,0004 L is 0
  milli). Request body per pay method in `toRequest` (retro sends no persons or pay method). «Xərc», kassa line and
  overdraft box come from `POST /v1/purchases/preview` (AN-81), debounced 300 ms, shown only while fresh; save
  waits for a fresh answer and an overdraft answer disables it. Errors: 422 R-26 / R-28 / 3.0.9-3 / 3.10.5-fk on the
  blamed field, 409 OVERDRAFT callout (hidden once the form changes), others toast; the drawer cannot close while
  saving. Toast «Alış yazıldı — MA-№». Employees come from field work (`useEmployeesQuery`, `MILLI`, `toScaled`,
  `isDecimal` re-exported there). Pickers (owner correction 2026-10-29, repo a0dd580): material, persons and supplier are
  the prototype's search picker `mkSel` (shared `SearchSelect`: search fold İ/I/ı + ə/e, «×» clear, empty text,
  sticky add row). Supplier quick add («+ «ad» — yeni təchizatçı kimi əlavə et») and full form (registry
  `PartyFormDialog`, `onSaved` picks it) work; material and worker full forms show «tezliklə» (their modules are not
  built). Save grey until the form is complete (`matOk`), «Xərc» «0 ₼» without an amount (P:5119), due date only on a
  priced credit purchase, supplier note red on every priced credit purchase, no star on Material / price (as the
  prototype). Only difference left: «—» in «Xərc» while a new preview answer is pending (backend-math rule). Compared
  with the prototype at 1280 / 390.

- **16e done (repo d055d60)**: Operator on this module is view (matrix V, Q39 a); e2e `e2e/materials.spec.ts`
  (Sahib buys 10 L Topaz, 7,50 -> 17,50 L; Operator sees no «Alış»); VISUAL_DIFF «Materials 16d».
- **Pickers (repo d055d60)**: the drawer's pickers are [[SearchSelect]] bound through `FormSearchSelect`.
- **16f done (repo d055d60)**: «Toplu qiymət ver» on the unpriced banner (writers, one farm) opens
  `components/BulkPriceDialog.tsx` (F3, Modal variant `list`, 520px): rows from `GET /v1/materials/batches?unpriced=
  true` incl. spent batches («0 kq — tam sərf olunub», Q46 a), meta «{bağ} anbarı · {miqdar}» with the raw quantity
  like the prototype, lock text from `lockedBy` (AN-88) and the save refused with the prototype toast when a typed
  batch is locked; prices typed with a comma (text input, not number). `POST /v1/price-overrides` (body
  `[{batchId, unitPrice}]`, answer `{count}`, both inferred) is mocked: one override per batch, unpriced only, 423
  R-52 for a locked batch. Save grey until one price is typed; toast «{N} qeydə qiymət verildi»; the farm and
  all-farms reads refresh. Gap: a farm whose only unpriced batches are spent gets no banner until AN-78 counts them.

- **16g done (repo eaebb28, cloud session)**: «Sayım» on Anbarda rows (writers, one farm; `aria-label`
  «{material} — sayım») opens `components/StocktakeDialog.tsx` (F2, Modal `confirm` with width `wide`: the prototype
  card has 5+ children, so its `:has(> *:nth-child(5))` rule makes it 880px at desktop). «Sistemdə» is the stock row's
  `inStockMilli` written raw like the prototype (`format.ts` `rawQuantity`, shared with bulk price); «Fiziki sayım»
  is decimal text. The difference box text comes from `POST /v1/stocktakes/preview` (AN-85, mocked, debounced
  300 ms, «—» until fresh, the error text on a failed preview); the reason field (≥ 3) shows when the typed count is
  not equal to the shown stock (owner Q43 a, an equality check). Save grey until complete; one line
  `{materialId, countedMilli, systemMilli, reason?}`; toast per answer `direction`. 409 `STALE_UPDATE`: toast
  «Anbar qalığı bu arada dəyişib …» (inferred text), stock re-read, «Sistemdə» shows the new figure, the modal stays.
  «Transfer» sits before «Sayım» disabled with «tezliklə» (more than one farm, not saplings) until 16h. Material rows
  are now a `div` with a stretched name button (`after:inset-0`) so row buttons can sit beside it; the row button's
  accessible name is the material name only (tests look the total up on the parent row). Mock `POST /v1/stocktakes`:
  FIFO shortage, surplus to the oldest live batch or a new unpriced `SAY-` batch, one line per material, 409 on a
  moved stock, 422 `reason`. Measured against the prototype at 1280 / 390 (repo VISUAL_DIFF «Materials 16g»).
  Parity in a cloud session: the prototype's unpkg scripts were served from npm tarballs via Playwright `route`.

- **16h done (repo 831c55e, cloud session)**: «Transfer» on Anbarda rows (writers, one farm, more than one farm of
  the user, not saplings; `aria-label` «Anbarlararası transfer — {material}») opens `components/TransferDialog.tsx`
  (F4, Modal `confirm` width `wide`, 880px like the prototype). Fields: «Haradan» locked box (the picked farm),
  «Haraya» native select of the user's other farms (prototype native; a change clears «İstəyən»), «Miqdar ({unit})»
  decimal text with the hint «mövcud: {X}» (preview `availableMilli` once answered, else the stock row), «Tarix»
  (`max` today), «İstəyən» (receiving farm employees) and «Təhvil verən» (sending farm employees) as [[SearchSelect]],
  «Qeyd». Split box, «Dəyər», debt line and the amber unpriced box come from `POST /v1/stock-transfers/preview`
  (AN-86, mocked; fresh only; error text on a failed preview); the over-stock line shows the preview's
  `insufficient`. Save (grey `#e2e8f0` like the prototype) posts `POST /v1/stock-transfers` with a `clientUuid` per
  request body; toast «Transfer edildi — {X} borc yazıldı»; both farms and «Bütün bağlar» re-read. 409
  `STOCK_INSUFFICIENT` toast; 422 on the blamed field (`toFarmId` `3.10.5-fk` = the receiving catalogue has no such
  material, inferred). Mock: FIFO shares become `TR-` batches (`source: TRANSFER`) of the same-named material of the
  receiving farm at their own price, dated by `businessDate`. The debounced preview plumbing of the purchase drawer,
  stocktake and transfer is one hook, `hooks/useDebouncedBody` (third occurrence). Repo VISUAL_DIFF «Materials 16h».

- **16i done (repo 820deea, cloud session)**: purchase drawer «Beh — qabaqcadan ödəniş (₼)» (optional, under the
  due date, priced credit only). A beh shows «Ödəyən» and sends `advance{amount, paidById}` (AN-83, inferred). The
  preview gets `advanceAmount` and answers `advanceIssue: OVER_AMOUNT` («Beh alış məbləğinə bərabər/böyükdür …») and
  counts the beh in `overdraft` (BALANCE «kassasında qalıq X — beh bundan çox ola bilməz», PAST_DATE low point); both
  show on the beh field and block the save; the cash overdraft callout is for cash / bank only. 409 OVERDRAFT on credit
  says to lower the beh. Toast «Alış + beh {X} ödənildi» (prototype text, no doc number). «Ödəyən» options are
  active employees with `canPayOut !== false` (AN-91, R-53, inferred flag on `GET /v1/employees`; mock: the f1
  drivers may not pay); 422 `paidById` `R-53` shows «Bu şəxsin kassadan ödəmə icazəsi yoxdur …». The 422 text
  mapping of the drawer is a rule table (`serverFieldMessage`). Gap found, not fixed (field work scope): the
  complete modal's wage «Ödəyən» (P:15230 `payerOnly`) does not filter by `canPayOut` yet.

## Backend state (spec framing)

The `materials` branch (M-1..M-16, M-5b) is on `main` since 2026-09-25: catalogue, purchase `MA-` (cash / bank /
credit / «köhnə qeyd»), list, detail, void, stock read, batch read, bulk price override, disposals, single-step
stocktakes, sapling take. R-52 lock and W5 machinery / fuel are on `main` too. Not built: transfer `TR-`, the
«Sahədə işlək» state, tara, beh, stock export, a multi-farm stock total.

## Iteration split (spec section 8)

| Sub | Scope |
| --- | --- |
| 16b | Skeleton `features/materials`, mocks, header «Alış», segment («Tara» «tezliklə»), one farm required (Q47) |
| 16c | Category cards, value strip, state cards, unpriced banner, search, Anbarda / Yararsız groups |
| 16d | Purchase drawer incl. «Köhnə qeyd», persons, credit due date; «Xərc», kassa line, overdraft from a mocked preview (AN-81) |
| 16e | Roles (Q39: Operator view only), docs, wiki - done |
| 16f-16i | Iteration 2: bulk price + lock flag, stocktake with preview, transfer, beh + payer list - done |

Iteration 3: «Sahədə işlək» rows and orphan modals (AN-87), Tara (AN-90), stock export (AN-89).

## Not verified (spec section 10)

Purchase / stock / disposal response field names (no `openapi.json`); R-53 cash permission on `paidById`; who reads
`GET /v1/stock-disposals`; masked money as `null` vs absent key (schemas accept both).

## Next

Iterations 1-2 are done. Owner choice: iteration 3 (spec 8.3: «Sahədə işlək» rows and orphan modals F5 against AN-87
mocks, the Tara tab AN-90, stock export AN-89) or the next module (Finance is fed by this one). Small follow-up: the
field-work wage payer list should use `canPayOut` like the purchase «Ödəyən».
