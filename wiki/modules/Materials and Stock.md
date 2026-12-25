---
type: module
updated: 2026-12-24
tags: [module, materials, stock]
---
# Materials and Stock

> **Backend sync (Phase BS, 2026-12-24).** Source: repo `docs/backend/sync-2026-12/c1.md` (stock), `c2.md` (tara); `recountDue` from commit `c534e66a`. Wins over older lines of this page where they differ.
> - Every preview (purchase, stocktake, transfer, tara) is live; a 4xx keeps the save shut with its reason, a 5xx leaves it open.
> - A writer without the money right gets only «Nisyə» without beh and «Köhnə qeyd»; a hidden price is not sent on an edit.
> - The Menecer writes a tara deposit (Q757 a) at Finance «Tam» on the orchard whose kassa it is; paying one back also needs the
>   money right. The money of a tara purchase stays hidden from the Menecer.
> - A tara movement has no void: a counter-receipt corrects it. Voiding a tara purchase takes back the money only, the tara stays.
> - Field return and write-off take no `clientUuid` (BI-5): after a lost answer the dialog closes and asks to check the list.
> - A tara purchase saved without a price by someone who cannot see it enters at 0 (BI-4). The receipt preview refuses a
>   switched-off type on a return transfer, the save allows it (BI-7).
> - Q762 a (owner 2026-12-25): with another orchard's place picked and no tara type of the same name there, receipt and count leave the
>   type empty until a pick (changes the «else its first» of Q89 a).

> **S3 B11e2b (2026-11-12): «Bağlararası köçürmə» (M-02, AN-90).** `TransferBlock` in `TaraView.tsx` (P:3021-3047,
> P:11469-11479) reads `GET /v1/tara/transfers`: the backend nets every farm-to-farm `kocur` per pair and type (a
> transfer back is a return) and answers the in rows held by the scope's farms, the out rows the active farm owns (none
> in «Bütün bağlar») and qR = min(net, the holder's balance) as `returnMilli`. «Qaytar» (writers, one farm, OQ-25 a)
> opens «Tara qəbzi» as kocur with `typeIdTo`, `ret` and the note «Qaytarma — {owner}-dan köçürülmüş tara» (P:11478); a
> picked or derived type change clears the link (P:11774); an off holder type stays returnable and shows its own name
> (owner Q97 default a); the block sits under the empty card (P:3015). Every tara figure now prints raw with a dot
> (`taraQty` / `taraRaw`, P:11476-11587; the journal count difference keeps «−»). Inventory
> `docs/inventory/materials-tara-interfarm.md` (gate 2 rounds + closeout), tests
> `src/test/materialsTaraInterfarm.test.tsx` (15), live `scripts/parity/s3-b11/kocur-app.mjs width [write]`. B11 Tara is
> complete; next B12 Land list (draft `docs/inventory/drafts/land-list-b12.md`).
>
> **Owner Q96 b (2026-11-14, `dbbc1f6`): the tara type form focuses «Ad» only on a fine pointer.** `TaraTypeForm.tsx`
> `autoFocus={window.matchMedia('(pointer: fine)').matches}`: with a mouse / trackpad the focus moves into «Ad» when the
> checks answer (new and edit); on touch no field takes it (the dialog keeps it on «İmtina»), so no on-screen keyboard
> opens by itself. The prototype moves no focus (P:6332-6340). Inventory `docs/inventory/materials-tara-focus-pointer.md`,
> tests `src/test/materialsTaraTypeForm.test.tsx`, live script `scripts/parity/s3-fw19/tara-focus-app.mjs`. Gate fw19 G-1: a second open on touch
> rendered «Ad» at once from the cached checks and Radix focused it; `Modal` gained `focusField` (false = the card takes
> the focus), fix `2b192ee`, test «Q96 b B-5». Group gate `docs/inventory/gates/fw19-owner-answers.md`: round 1 fail (19 min 8 s), fix `2b192ee`, round 2 pass (5 min
> 23 s).
>
> **S3 B11e2a (2026-11-12): Tara type form (M-02, AN-90).** `TaraTypeForm.tsx`: the header «Tara növü» (writers) opens
> «Yeni tara növü · {farm}», the row pencil «Redaktə · {type}» opens «Tara növü — redaktə · {farm}» (P:6332-6382,
> P:11709-11738); «Bütün bağlar» answers both with the error toast «Əvvəl bağ seçin …» (OQ-2 c). The backend answers the
> checks (`POST /v1/tara/types/preview` → `duplicate` by the folded name `_nrmNm` in the farm list incl. off types,
> `similarMaterial` by a shared 5-letter root against the farm catalogue minus chemicals and seedlings, `units` = base
> five + «Reyestr → Vahidlər»); the form keeps the pure checks (name ≥ 2, new unit, price for an opening stock, opening
> stock ≥ 0) and waits for the answer to the typed name before «Yadda saxla». Save `POST /v1/tara/types` /
> `PUT /v1/tara/types/{id}`: the backend trims, defaults life to 5, adds a new unit to the registry (owner Q95 a: a case
> twin takes the listed unit) and writes the opening `sayim` receipt «İlkin qalıq». Price and opening stock go as integer
> qepik / milli (gate G-2 kept, docs/ARCHITECTURE.md:45). Mock seed: registry unit «cüt» (`seedRegUnits`). Inventory
> `docs/inventory/materials-tara-type-form.md`, tests `src/test/materialsTaraTypeForm.test.tsx` (16), live scripts
> `scripts/parity/s3-b11/type-geo.mjs proto|app width state`, `type-app.mjs width [write]`. B11e2b («Bağlararası
> köçürmə», draft `docs/inventory/drafts/materials-tara-interfarm.md`) is next.
>
> **S3 B11e1 (2026-11-11): Tara count, type delete, stale balance (M-02, AN-90).** `TaraCountForm.tsx`: «Sayım» (one farm
> only, OQ-2 c) opens the count on the active farm's first active type; places, types, the system figure and the
> difference come from `POST /tara/counts/preview` (the typed total debounced; another farm takes its same-name type,
> owner Q89 a; a new figure keeps the last difference of the same place and type until its answer lands, gate G-3); no
> difference → error toast and nothing written, else `POST /tara/counts` (a shortfall also a Ziyan
> row). The row trash (`DeleteType` in `TaraView.tsx`): «Bütün bağlar» → the «Əvvəl bağ seçin» toast, a type with
> receipts → error toast (every «!» toast is the prototype's error kind, P:7538), else ««{name}» silinsin?» (380; Escape closes, a typed reason asks first: Q717 a, OB6 `e36efaac`) → `DELETE /tara/types/{id}`. Finance:
> `VoidExpenseDialog` reads `taraReceiptId` from the void answer and swaps to «Say balansı köhnə qaldı»; «Sayıma keç»
> (tara writers) navigates to Materiallar with router state `{taraCount}`, which `MaterialsView` turns into the Tara tab
> and the open count (the toasts of that path run in an effect, gate G-4). `Modal` takes an extra `className` (these cards pad 22 under 960 px). Inventory
> `docs/inventory/materials-tara-count.md`.

> **S3 B11d2 (2026-11-11): Tara «Tara qəbzi» money toggles (M-02, AN-90).** `TaraMoneyBlock.tsx`: `MoneyToggleRow` (the
> whole row is a `<label>` around a 36 × 20 `Switch size="toggle"`) and `AlisMoneyBlock` («Cəm məbləğ» shows the receipt
> value until a figure is typed and falls back to it when the field is left empty, the supplier list = registry
> customers + suppliers of the receipt farm one per name, «Nağd / Nisyə», the due date, «Tapşırıq verən» / «Ödəyən» with
> R-53; the worker add row stays «Tezliklə», F-15 / AR-02). The form keeps `finOn` (alış) and one `maya` flag for satış and
> qaldı over a kind change. Rules 10-11 are form input checks and the backend's. Save paths: alış with money sends
> `money`, the answer's `capexDocNo` makes the toast «{id} yazıldı · {SR} sərmayəyə düşdü[ (nisyə → verəcək)]»; satış with
> the toggle writes the receipt, then navigates to `/finance?tab=opex` with router state `{taraExpense}` (the Məsrəf drawer
> prefilled: «Qablaşdırma», the buyer, value, receipt date, note «Export tarası — …»); qaldı with the toggle writes
> nothing, navigates to `/finance?tab=income` with `{taraIncome}` (the receipt request travels along; the Gəlir save sends it
> as `taraMove` and the backend writes both; closing the drawer toasts «Tara qəbzi YAZILMADI …»). The preview's `moneyLink`
> gives the next `TA-` number, the registry party and the category. Owner Q91 a: qayıt keeps the active farm's types and
> lands on the receiving farm's same-name type (`typeIdTo`). Owner Q92 (Gəlir date empty, as the prototype) default a.
> Inventory `docs/inventory/materials-tara-receipt-money.md`.

> **S3 B11d1 (2026-11-11): Tara «Tara qəbzi» form core (M-02, AN-90).** `TaraReceiptForm`: seven kinds, the per-kind
> «Haradan» / «Hara» lists, the balance line, the value and the over / deposit checks come from `POST
> /tara/receipts/preview` (typed figures debounced, kind / type / place asked at once; lists kept by kind and type);
> the save `POST /tara/receipts` returns `{id, lossRecorded}` (an itki writes a Ziyan row, a kocur lands on the
> receiving farm's same-name type). Openers: header «Yeni tara qəbzi» and the location detail «Qaytar», writers in one
> farm only (OQ-2 c). The satış maya, qaldı income and alış money toggles are «Tezliklə» until S3 B11d2. Owner Q89 a,
> Q90 a applied, Q91 open. Inventory `docs/inventory/materials-tara-receipt-form.md`, gate 2 rounds + closeout.

> **S3 B11c (2026-11-11): Tara «Qəbz jurnalı» and «Tara qəbzi — {id}» (M-02, AN-90).** The backend page (`GET
> /tara/receipts`): newest first, the active farm's receipts plus every receipt without an orchard side the user may
> read, search (I / İ / ı / i fold), kind / type / date filters, «Filtri təmizlə», «x / y qəbz», paging by 30; filters in
> `useStockViewStore`. The detail (`GET /tara/receipts/{id}`, 403 outside the scope) shows the value at the type price
> and the active money record whose note names the receipt. Modal `sections` gives the Tara detail cards their prototype
> strips. Build `e4191b0`, gate round 1 fail (`bb3c284`), round 2 fail, closeout; inventory
> `docs/inventory/materials-tara-journal.md`.

> **S3 B11b (2026-11-11): Tara «Balans — kimdə nə var» and its modals (M-02, AN-90).** The backend balance answer
> (`GET /tara/balances`) gives the sums, places in order, party ages against `cfgTaraDays`, the warning, the deposit
> (no money: none) and the FIFO batches; the type filter and place search filter the loaded rows and live in
> `useStockViewStore`. A place opens its detail (types, batches, «Qaytar» waits for B11d); a type row opens «harada nə
> qədər» (`GET /tara/types/{id}/places`). Build `c8e79d2`, gate round 1 fail (`09ed840`), round 2 fail, closeout;
> inventory `docs/inventory/materials-tara-balance.md`.

> **S3 B11a (2026-11-11): Tara tab frame and «Tara növləri» (M-02, AN-90, owner Q49 a).** The «Tara» segment opens the
> tab (kept in `useStockViewStore`); the mock (`src/mocks/tara.ts`) holds types per farm, `TA-` receipts and the
> prototype's `taraCalc` balances. Built: intro, the empty card, the types table with the backend «bağda / kənarda»
> totals and the «Aktiv» toggle. Balance, inter-farm and journal blocks, the receipt, count, type form and delete show
> «Tezliklə» until B11b..B11e. Owner Q88 (prices for a role without money, the phone row, column alignment). Build
> `17ad693`, gate round 1 fail (`2fbb857`), round 2 pass (`105335f`), inventory `docs/inventory/materials-tara-types.md`.

> **S3 B10b (2026-11-11): Texnika / Aqreqat «Reyestrə güzgü» (M-05, AN-176).** The machine cards pick the mirror: the
> stock blocks hide and the machines of that kind in the farm scope list (badge «Özügedən» / «Aqreqat», «{type}[ ·
> {model}] · {farm}», «Reyestrdə bax» → `/machinery`; the Operator is sent on to Sahə işləri as in the prototype). The
> cards, state filter and search live in `useStockViewStore` (session): a farm switch and a module round trip keep them,
> a sign-out clears them (owner Q87). Build `9b30fbb`, gate round 1 fail (`1f21c96`), round 2 pass (`14636a3`), inventory
> `docs/inventory/materials-machine-mirror.md`.

> **S3 B10a (2026-11-11): header «İxrac» and the stock CSV «Anbar balansı» (M-03, AN-89).** Every reader of the view
> (Operator and Baxış too) opens the shared export drawer preset to `anbar`; the backend file has one row per record the
> screen lists (field records and trees, live batches «{doc} · {date}», Yararsız lines), qty and price raw with a decimal
> comma, «BƏLİ» for an orphan, no price column without money. A type without money downloads for every reader of a view
> that opens the drawer (gate G-1; replaced 2026-11-15 by owner Q131 b: a type only for the readers of its module, see
> [[Finance]]; the stock screen mock still scopes by its own `farmsOf`, repo `findings.md` 2026-11-15). Build `c5b685e`, gate round 1 fail (`553ad1a`), round 2 pass (`ae37444`), inventory
> `docs/inventory/materials-export.md`. Owner questions Q85 (spent batches at 0), Q86 (bulk price in the CSV).

> **S3 B9b (2026-11-11): orphan field rows (M-06, AN-87).** A field record whose own rows run past the kvartal's row
> count is an orphan: the row chip «diqqət», the place chip «silinmiş cərgəyə istinad» and, for writers with one farm,
> the pills «anbara qaytar» / «ziyan yaz». The dialogs prefill the full qty, read it as a number field (0.004 tolerance),
> and move it back to stock («{farm} anbarı») or into «Yararsız» with one manual Ziyan row «Silinmiş cərgəyə istinad —
> …»; a whole move takes the record out of the field. Seed orphans: Anker (priced) and Gripler (unpriced). Build
> `e590367`, gate 2 rounds (`c7d6323`, closeout `db69c4d`), inventory `docs/inventory/materials-field-orphans.md`. Owner
> question Q84 (a field record with no catalogue material).

> **S3 B9a (2026-11-11): Anbar «Sahədə işlək» group (M-01, AN-87, owner Q42 a).** The state card counts the field
> records and filters; the group comes first with one row per farm and name (backend total and record count) and one
> place line per stored record (owner Q40 a): field material «{product} · {n}-ci kvartal[ · cərgə a–b]» (kept at 0) and
> one tree row «Ağac ({product}) — {sort}» per planting («… · {n}-ci seksiya» on a section); field rows count as
> inventar; «{n} yer» on every group row; planting and kvartal writes refresh it. Build `5fb48e3`, gate 2 rounds
> (`9e337f6`, closeout), inventory `docs/inventory/materials-field-group.md`. NEXT B9b: orphan rows and their dialogs.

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

- **16g done (repo 0231a8e, cloud session)**: «Sayım» (`clipboard-check`, writers, one farm, title «Sayım — fiziki
  qalığı sistemlə tutuşdur») on every Anbarda row opens `components/StocktakeDialog.tsx` (F2, P:6079-6110, logic
  P:14650-14686; [[Modal]] `narrowWide` + variant `confirm`: 430px, 880px from 960px like the prototype's 5+ child
  rule; the sub line «Anbarda — fiziki qalığı sistemlə tutuşdurun» sits under the header line, not as a description).
  «Sistemdə» = the stock row's `inStockMilli`, raw like the prototype («7,5 L»). Count is a text input with a decimal
  keyboard. Difference box text and colour from `POST /v1/stocktakes/preview` (AN-85, mocked; body
  `{farmId, lines:[{materialId, countedMilli, systemMilli}]}`, answer `lines[{materialId, differenceMilli ≥ 0,
  direction EQUAL|SHORTAGE|SURPLUS}]`, all inferred), debounced 300 ms, shown only while fresh («—» meanwhile). The
  reason field opens on the equality check typed ≠ shown (Q43 a); save grey until a count and, on a difference, a
  reason of 3+ (`stocktakeFormSchema(systemMilli)`), and until the preview answer is fresh. Save = `POST
  /v1/stocktakes` with one line (`reason` only on a difference; no idempotency key, M-n has none); toasts per
  previewed direction. Errors: 409 `STALE_UPDATE` -> red callout «Bu arada anbar qalığı dəyişib…» (inferred text),
  the farm reads refresh and «Sistemdə» shows the new figure, modal stays; 422 `lines.N.reason` / `countedMilli` on
  the field; others toast; no close while saving. The mock writes per M-n: FIFO shortage, surplus to the oldest live
  batch or a new unpriced `source: STOCKTAKE` batch; 403 `FORBIDDEN_SCOPE` outside the user's farms; one line per
  material. «Transfer» (`arrow-right-left`, `#0369a1`) shown disabled «tezliklə» with 2+ farms, not on saplings
  (category SEEDLING). Material rows: a full-row toggle button (`absolute inset-0`, name = name + farm + total via
  `aria-labelledby`) with the row buttons above it, so no button nests; the total column shrinks on a phone like the
  prototype. Parity at 1280 / 390: modal pixel-equal at 1280; repo VISUAL_DIFF «Materials 16g». Gap: the prototype
  also writes a Ziyan row for a shortage; that is the backend's (stocktake line = Ziyan source, PMt:45).

- **16h done (2026-10-30)**: `components/TransferDialog.tsx` (F4 «Anbarlararası transfer — {ad}», 880px at 1280):
  FIFO split, value, unpriced quantity and debt text from `POST /v1/stock-transfers/preview` (AN-86, mocked), `TR-`
  write with idempotency key per body, R-52 on both farms, 409 `STOCK_INSUFFICIENT`, row button «Transfer» live
  (not on saplings, more than one farm). Gap: the debt is not in Balanslar yet, inter-farm debts are 17o (AN-102).
- **16i done (2026-10-30)**: «Beh» on a priced credit purchase (AN-83): `advance{amount, paidById}`; preview answers
  `advanceIssue` and overdraft for the beh; the mock writes a real `ÖD-` payment against the purchase, so the kassa
  and the supplier debt follow (`db.payments`). «Ödəyən» lists only employees with `canPayOut` (AN-91, 422 `R-53`).
- 16h / 16i came from the cloud branches `claude/materials-16h` / `-16i`, ported onto Finance on 2026-10-30; that
  line's older 16g was dropped for main's. Preview helpers: `shared/hooks/useDebouncedBody.ts` (`isFreshAnswer`).
- **S3 B4 Anbar figures done (2026-11-10, audit M-07, M-08; repo `686b687`, fixes `b46ace3`, closeout `f195108`)**:
  two unpriced counts like the prototype: the value strip counts unpriced batches in stock, the banner reads the
  backend `pricelessCount` (stock + field, AN-172); Yararsız lines name their origin («Yolda qırıldı», «Ziyan — … ·
  anbar», «sahə: {kvartal}» when sent) with the unit price, not the line total (AN-166); lines as the backend returns them
  (no frontend merge, Q40 a), oldest first; a role without money gets neither count nor unit price. Open: «Toplu qiymət
  ver» cannot list field rows yet (AN-172), a Ziyan from a kvartal writes no line (AN-87), «{n} yer» (AN-80). Inventory
  `docs/inventory/materials-stock-figures.md`, gate 2 rounds + closeout.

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
| 16f-16i | Iteration 2: bulk price + lock flag, stocktake with preview, transfer (mocked), beh + payer list - done |

Iteration 3: «Sahədə işlək» rows and orphan modals (AN-87), Tara (AN-90), stock export (AN-89).

## Not verified (spec section 10)

Purchase / stock / disposal response field names (no `openapi.json`); R-53 cash permission on `paidById`; who reads
`GET /v1/stock-disposals`; masked money as `null` vs absent key (schemas accept both).

## Next

Iteration 2 is done. Left: the V2 machinery mirror behind the Texnika / Aqreqat cards, then iteration 3 (spec 8.3).
Current work is Finance: see [[Finance]] «Next». Source: repo `task_plan.md` phases 16-17.

## Group F2 term texts (2026-11-16)

- Anbar foot note, orphan place tip and return text, the kvartal detail field materials and its «Yararsız» dialog, the
  row card material share (F2e `6a270c2`) name the orchard's own term. Under «Bütün bağlar» the foot note keeps the base
  term (Q137 a); the orphan tip takes its field row's own orchard (gate G-7, Q147 b, fix `e066c18`).
- Server-written names («… · 4-cü kvartal», «Kvartaldan yararsız — …») still carry the literal word: AN-193
  ([[API Needs]]).
- Inventories (complete) in repo `docs/inventory/`: `materials-term-writeoff-f2e.md`. Gate `docs/inventory/gates/term-f2.md` (one group gate, see [[log]]).

## Group IM opening stock import `anb` (2026-11-17)

Audit M-04. Owner answers `docs/questions/import-im.md` Q160 .. Q172 and `MORNING_QUESTIONS.md` Q187 .. Q190 (all a).

- IM3 `b952a92`: header «İmport» (P:271-273) on both segments, Anbar and Tara (Q172 a), for the stock writers on one
  orchard (Owner, Manager; Q161 b, Q162 a), opens the shared [[ImportModal]] as «İmport — Anbar ilkin qalığı — «köhnə
  qeyd» kimi» (`src/features/materials/components/StockImportDialog.tsx`, fields and synonyms
  `src/features/materials/importConfig.ts`): Material *, Miqdar *, Qiymət (₼/vahid), Qeyd; the owner's header-line
  template (Q164 a).
- The backend does every rule (AN-200, replaces AN-165; mock `POST /v1/imports/stock` in
  `src/mocks/handlers/materials.ts`): closed period, whole-cell numbers (Q163 b), the orchard's catalogue, quantity
  > 0, duplicates in the file, rows imported before skipped; all or nothing (Q160 b). Rounding as the purchase form
  (Q187 a), raw numbers in the preview (Q188 a), the prototype texts «… əvvəl Reyestr → Materiallar» although the tab
  comes with AR-02 (Q189 a), the all-or-nothing info note (Q190 a).
- A write adds one batch per new row: no document, no date (`receivedOn` nullable in the batch schema), `source`
  IMPORT, place «{bağ} anbarı», first in FIFO before every dated batch (Q171 a, P:9419-9420); no kassa, debt or expense
  line. The stock re-reads and lists it as its own line; the value strip and «Toplu qiymət ver» count it when unpriced.
- Gate G-4 fix `a0652e8`: the «Dövr kilidi» dialog ([[Finance]]) counts an undated imported batch in every closed
  period, as the prototype `_lkNoPr` (P:16125), and reads its open items anew on every open. G-9 (`2a3dc98`): the
  LOCKED row («bu günün tarixi bağlı dövrdədir») is reachable only through the backend, since the app refuses a lock on
  today or later (R-52-date).
- Tests `src/test/materialsImportIm3.test.tsx` (seen red first). Inventory (complete) in repo `docs/inventory/`:
  `materials-import-anb-im3.md`. Gate `docs/inventory/gates/registry-import-im.md` (one group gate, see [[log]]).

## Tara without an automatic packaging expense (BW3a, 2026-11-19)

Owner Q453 b (Z-07 b): tara reaches the season maya through depreciation and the sale residual, written by the backend
(AN-281, not mocked, Q465 a). The Gəlir sale tara block no longer prices «Qayıtmır» lines (text only, Q464 a); the
sale preview has no tara value; a satış tara receipt has no money toggle and opens no Məsrəf drawer (the router state
`{taraExpense}` and `ExpenseDrawer` `tara` are gone); the alış toggle text follows Z-07 b (Q466 a). The «Qablaşdırma»
category and manual expenses stay. The B11d2 notes above about `{taraExpense}` and the satış toggle are superseded.
Commit `9dee912`; tests `src/test/financeTaraBw3a.test.tsx`; inventory `docs/inventory/drafts/bw3-tara.md`.

## Tara deposit in the kassa (BW3b, 2026-11-20)

Owner Q460 a: the deposit is money. Built on the Q467 defaults; live on the backend since 2026-12-24, where the Menecer
writes it too (Q757 a): a typed deposit asks for one kassa person, «Qəbul edən» (gonder / satış, R-53 in) or «Ödəyən» (qayıt /
qaldı, R-53 out), from the persons of the receipt's farm kassa; the deposit field only for a role that writes finance
(Menecer writes the receipt alone); the backend's R-01 refusal of a deposit paid back shows under the deposit field and
holds the save until the figure changes; the mock books the kassa entry with the receipt and the Kassa journal names it
«Tara depoziti — {TA-id} · {tərəf}» (no void of its own). The hint says the deposit goes to the kassa (overrides P:6242).
Commit `1fe106c` (budget `9786da9`, 904 KB); tests `src/test/materialsTaraDepositBw3b.test.tsx`; live run
`scripts/parity/s3-bw/bw3b-app.mjs`.

- BW8h1 (2026-11-22): the Anbar reads parse `StockLineResponseDTO`, `BatchResponseDTO` and `DisposalResponseDTO`: a base material by its label, the unit by its short from `unitId` (a piece «əd»), the category and the «Bütün bağlar» farm from the catalogue row (a role without the catalogue read sees no categories, Q585); the batch read sends no `state` (also field work's «Tamamla») and the readers keep the batches with stock; line labels by source («MA-… · date», «{farm} anbarı», «Sayım · date»); the summary, the field state and the orphan moves stay called (`pending` BR-56 / BR-41) and their failure leaves «—» while the groups render. Drift BW8h 27 → 21. Tests `src/test/contractBW8h1.test.tsx`; draft «BW8h1 built».
- BW8h2 (2026-12-01): the purchase sends `CreatePurchaseRequestDTO` and reads `PurchaseResponseDTO` (`retro`, `paidByUser`); the beh stays inside the credit purchase (`advance`, owner Q548 a, `pending` BR-73, no payment request); the preview stays called (`pending` BR-08) and the save no longer waits for it (no answer: «Xərc» and the kassa balance «—»; 409 `HARD_CAP_RETRO` has its own text); the bulk price sends `{clientUuid, farmId, items}`, counts the rows answered, names its batches from the stock rows and asks «Gecikmə səbəbi» after a 422 R-07f (owner Q547 a). Drift BW8h 21 → 19. Tests `src/test/contractBW8h2.test.tsx`; draft «BW8h2 built».
- BW8h3 (2026-12-01): the stocktake sends `CreateStocktakeRequestDTO` with one `clientUuid` per open dialog and reads `StocktakeResponseDTO` (the toast from the sign of `differenceMilli`; 422 R-12 on the reason field); the stocktake and transfer previews stay called (`pending` BR-08) and no save waits for them (a 404 shows «—»); the transfer stays on its pending routes (BR-57; a 404 write says it is not on the backend yet); the opening import posts the template CSV to `POST /v1/imports/opening-stock` (numbers rounded per Q187 a) and lists `ImportResultDTO` / the 422 `IM-rows` lines with the app's texts by column (a repeated line is a skip «faylda təkrar»; names as typed, Q591). Drift BW8h 19 → 15. Tests `src/test/contractBW8h3.test.tsx`; draft «BW8h3 built».
- BW8h4 (2026-12-01): the tara types read `GET /v1/tara-types` (`TaraTypeResponseDTO`; the unit by its short from `unitId`, so a piece reads «əd»; the counts «bağda / kənarda» and the row total are BR-55 extras, «—» without them, no app sum); the type form takes the units from «Reyestr › Vahidlər» by id, a «+ Yeni vahid» is written first (`POST /v1/units`, Q495 a; hidden for a writer who does not cover every farm; «ƏDƏD» takes the listed unit, Q95 a), sends `CreateTaraTypeRequestDTO` with one `clientUuid` per open form, no `similarReason` (a similar inventory material is a warning only, Q252 a), life 1 .. 50 (empty or 0 left out, Q592); the edit and «Aktiv» are a `PATCH` with `updatedAt` (409 toast and re-read); the delete asks a reason (Q547 a) and sends `?farmId&reason` (422 `3.7.5-tara-type-used` → the «qəbzlər var» toast); refusals on their fields (`3.10.5-unique` «Ad», `3.7.5-unit` «Vahid», `3.7.5-tara-opening` «İlkin qalıq»); the type preview stays called (`pending` BR-08). Drift BW8h 15 → 9. Tests `src/test/contractBW8h4.test.tsx`; draft «BW8h4 built».
- BW8h5 (2026-12-01): the tara balance reads `GET /v1/tara/balances` (paged flat `TaraBalanceResponseDTO` rows, grouped by place in the order sent: the store first, then the parties by name; the place total, ages, batches, deposit and owning farms are BR-55 / BR-52 / BR-50 / BR-05 row extras, «—» or nothing without them; the sums «Bizdə · Kənarda» come from the pending summary, a 404 reads «—» and the block still renders); «harada nə qədər» is the same read with `typeId` (the total from the type row; the own store shows at 0 as P:11497); the inter-farm block stays on its pending route (a 404 hides it); the journal reads `GET /v1/tara-moves` in pages of 30 (enum kinds mapped to the app's kind keys, OPENING «İlkin qalıq», `docNo` shown, names joined: farms from the session, parties by the BR-55 name or the farm's parties, types by id), the counter's total from `farmId=all&limit=1`, the search sends `q` (owner Q546 b, `pending` BR-55; the real backend's refusal by name shows «Mətnlə axtarış hələ serverdə yoxdur …»); the receipt detail stays pending by the move id (a 404 shows the row with «—» for the writer and value). Units of these readers follow `unitId` («əd»). Drift BW8h 9 → 4. Tests `src/test/contractBW8h5.test.tsx`; draft «BW8h5 built».
- BW8h6 (2026-12-01): every tara receipt kind writes its own `POST /v1/tara-moves/{ships,sales,returns,losses,transfers,purchases}` and the count `POST /v1/tara-moves/counts` (one `clientUuid` per open form, the party by id: places are `p:{partyId}`, the answer's `docNo` in the toast); «Onlarda qaldı» stays on the pending `POST /tara/receipts` (BR-51) and both previews stay pending (BR-08). The deposit rides on the ship / sale / return (owner Q543 a, `pending` BR-50), a party's return into another farm sends `toFarmId` (Q549 a, new BR-83), the «Alış» form is unchanged (Q544 b: the type's price `unitPrice`, a typed total `totalQepik`, the switch off or the Menecer `noMoneyRecord`, `pending` BR-77; the Sərmayə event shares the TA- number); a real backend's refusal of a pending key by name says which feature waits. The backend's 409 STOCK_INSUFFICIENT shows under «Say» without a number, 3.7.5-tara-backdate under «Tarix», 3.7.5-tara-inactive under «Tara növü»; the count's 3.7.5-tara-count-same reads «Fərq yoxdur — qəbz yazılmadı.», R-12 sits under the reason. A preview 404 switches either form to the backend lists (owner Q545 a): types, farms, the farm's parties, the holders and «var» from `GET /v1/tara/balances?typeId`; figures «—», save open. Drift BW8h 4 → 0 (group closed). Tests `src/test/contractBW8h6.test.tsx`; draft «BW8h6 built».

## Gate BG5 (Phase BG, 2026-12-02)

Report `docs/inventory/gates/bg5-materials-tara.md`: round 1 (1 h 47 min, mostly browser-lock waits) 7 bug / 4 risk /
22 nit / 1 q; round 2 (32 min) every fix holds, new G-35 risk and four nits; closeout (`134f325`) `Result: closed`.

- Anbar search (G-1, Q398 b): no «N qeyd» count and no group counts until the backend sends them; a search with no hit
  shows «Axtarışa uyğun qeyd yoxdur.» (`materials.stock.noMatch`, owner question Q613, default b built).
- The purchase drawer keeps the last picks after a close: material and persons per farm, «Tip» and «Ödəniş» always;
  amount, price, supplier and date reset (G-9, P:16648).
- Stocktake: one key per count and reason as typed, so a retry after a written-but-lost answer sends the same key
  (G-10, G-36); import «Yaz» refusals (422 IM-rows, 423 lock) name the line and keep the modal (G-11); stocktake,
  transfer and bulk price close on Escape / outside click / «İmtina» when untouched and ask first when changed (Q717 a,
  OB6 `e36efaac`; was «stay open», G-34, G-38).
- Tara: the type form «Vahid» lists piece-like units only, no ha / t / ₼ / cərgə (G-18); places and «harada» follow the prototype order
  (G-23); a new type's opening stock is a «Sayım» receipt in the journal (G-24, BR-86 asks the backend's `kind=COUNT`
  to include OPENING); the deposit field is text and takes «12,5» as 12,50 ₼ (owner question Q612, default b built)
  and its refusals name the reason (G-27); with the sale preview failed, the Gəlir tara block still reads
  the types and shows «Qalıq dəyəri: —.» with its text (G-31).
- Mock scope: the tara reads, type farm names and open deposits use the user's own orchards (G-25, G-35, `eaf344a`).
- The min-stock alert (G-6) belongs to the Xəbərdarlıqlar feed: it reads `GET /v1/alerts` kind `stock_below_min`, not
  a frontend rule over `belowMinimum` (G-39); built in BF2d `2dc3fda1` (2026-12-02), see [[Alerts]].
- Nits left: G-7, G-19, G-21, G-28, G-29, G-33.

## Frontend fixes before the backend handoff (FF, 2026-12-02)

Items FF-e and FF-X-4 of `docs/backend/FINAL-2026-12.md` «Frontend fixes before handoff»; table
`docs/inventory/drafts/ff-frontend-fixes.md`; gate `docs/inventory/gates/ff-frontend-fixes.md` (closeout `Result:
closed`).

- FF-e-1, FF-e-3, FF-e-4 (`1d433da3`): «Onlarda qaldı» (`POST /v1/tara/receipts` and the other-income `taraMove`)
  carries the form's `clientUuid` (one per open form) and only the BR-51 keys built by `leftBody`, never the «Qaytar»
  keys `typeIdTo` / `ret` (the form keeps the link over a kind change, P:11620); the receipt «Qeyd» and the count
  «Fərqin səbəbi» stop at 200.
- FF-e-5, FF-e-6 (`c3cb59c1`): tara and catalogue preview bodies type `farmId` as one farm; the transfer preview
  comment says FIFO over the sender's live «Anbarda» batches.
- FF-e-7 (`c9d2a1ae`): the opening-stock import reads `matched[]` (BR-82 proposal) and names a matched line by the
  catalogue spelling («Parsinka (stolba)», «Topaz 100 EC»); without it the typed name stays.
- FF-X-4 (`61932465`): the bulk-price meta line and the stock search write «{farm} anbarı» / «{farm} store» from the
  farm; the batch `place` text is no longer read. Field material `places[].location` stays as sent (BR-41 has no parts).
- Open owner question Q631 (credit tara purchase without a supplier: where the debt sits and how it is paid; OD-e-1):
  Tövsiyəm / Default a (the debt stays on the event, a supplier written later makes it an ordinary supplier debt),
  built c (the mock writes the Sərmayə event `payment: OWED`, `partyId` null, and no payment route pays it,
  `src/mocks/handlers/tara.ts:1550-1559`); a is a later fix slice. Superseded 2026-12-02 by BF3 below.

## Party-less credit tara purchase (BF3, group BF, 2026-12-02)

Q631 a / Q639 a built in `1bd5b971` (budget `715edf81`): the tara receipt form still sends «Nisyə» without a supplier
(«Təchizatçı (istəyə bağlı)», Q593 a, `TaraMoneyBlock.tsx`); the Sərmayə record it makes now stays «veriləcək» with
remaining = the amount (it was shown «ödənilib»), and its detail takes the supplier once later («TƏCHİZATÇI YAZ»,
`PATCH /v1/finance/events/{id}/party`, BR-98, AN-330), after which it is that supplier's ordinary debt. Gate G-4 note
texts, owner questions Q646 .. Q648 and the details: [[Finance]] «Party-less credit tara purchase». The «tara N gündür
kənarda» alert now comes from the tara balances (gate G-19, [[Alerts]]).

## Contract leftovers (FX5b, group FX5, 2026-12-02)

Inventory `docs/inventory/drafts/fx5b-import-amount-caps.md`; owner Q654 a, Q655 a (`docs/questions/fx5.md`, built on
Default); gate `docs/inventory/gates/fx5-group.md` (round 1 risk G-4 fixed in `24f14398`, round 2 pass). Commit
`a0d20071`.

- Opening stock import `anb`: `StockImportDialog.tsx:82` checks the caps before the dry run is sent with the shared
  `src/shared/lib/importCaps.ts` (more than 20 000 rows → «Faylda 20 000-dən çox sətir var …»; more than 102 400
  characters or a write body over 100 KB in UTF-8 bytes → «Fayl çox böyükdür (100 KB-dan çox) …»), 0 requests, «Yaz —
  0 qeyd» off; see [[ImportModal]] «Import caps». The path is `/imports/opening-stock` (`materialsApi.ts:193`). The
  opening-stock mock has no 400 body cap (the frontend stops such a file first; gate round 2 accepted).
- Late price (bulk price, `POST /v1/price-overrides`): 422 `3.0.9-2` toasts «Bu qiymət sistemin saxlaya biləcəyindən
  böyükdür», the dialog stays with the price kept (`BulkPriceDialog.tsx:106-111`, key `materials.bulkPrice.priceTooBig`).
  The rule exists only in the BX1 read (`bx1-c-registry-land-finance.md:83`); the mock range is an ASSUMPTION
  (`src/mocks/handlers/materials.ts:1318-1325`), and if the real range has a lower bound the «böyükdür» text would be
  wrong for a too-small price (AN-331, BR-105).
- Material and tara purchase amount past SUMMED_AMOUNT_MAX: api-need (FX5b-15 / -16, AN-331, BR-105): openapi names no
  rule, field or cap, so the generic error stays and the owner's text «Məbləğ çox böyükdür — miqdarı və ya qiyməti
  azaldın» is not built.

## Opening-stock import toast timing (NT-38, group NT / NTF, 2026-12-04)

Gate `docs/inventory/gates/nt-group.md` G-3 (stock part), inventory `docs/inventory/drafts/nt-gate-nits.md` «NTF build».
NTF `79039938`: the opening-stock import's `onSettled: refreshAfter` (`useMaterialsMutations.ts`) held the toast and
the close until the stock reads ended; now they follow the write's answer. Live with `GET /v1/materials/stock` held
4 s: toast 103 / 73 ms, closed 945 / 893 ms (1280 / 390). A refused write still lists its lines: the modal re-reads its
own dry run (`ImportModal.tsx:156-160`; `contractBW8h3.test.tsx` F-11 green). Test `ntfGateNits.test.tsx` NT-38.
NT-31 (opening-stock mock without a 400 body cap) stays n-a, as accepted in gate FX5 round 2. The Materiallar view-only
banner uses the [[Callout]] `readOnly` tone (NT-10, `381c46c7`).

## Transfer card size (AV1 M-13, group AV, 2026-12-05)

AV1 `05c1a191`, inventory `docs/inventory/drafts/av1-shell-fieldwork.md` M-13, gate `docs/inventory/gates/av-group.md`
round 1 pass. The «Transfer» dialog (`TransferDialog.tsx`) has 22 px side padding below 960 (`max-lg:px-[22px]`) and the
quantity row's hint line at `line-height: normal`: card 880 × 536.5 at 1280 and 350 × 598 at 390, equal to the prototype
(P:6478, P:6501-6508). Residuals kept: date input 38 vs 39 px, at 390 the inputs split 147 / 147 vs the prototype's
142 / 152 (native date min-content).
