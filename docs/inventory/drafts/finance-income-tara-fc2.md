# Inventory: finance - Gəlir drawer tara block «Yüklə qayıdan tara getdi …» (group FC, slice FC2, audit D-10)

Status: draft
Scope: group FC, slice FC2, audit D-10 (`docs/AUDIT_2026-11-03.md:344`). The sale's tara block in «Yeni gəlir»: switch,
tara lines (type, count, «Qayıdır» / «Qayıtmır», farm balance, delete), messages, the save gate, and what the save
writes: one `TA-` receipt per line (Göndərmə or Satışla çıxış to the customer, note «Satış yükü ilə — {GS}[ · qayıtmır]»)
and one automatic «Qablaşdırma» expense for the priced «Qayıtmır» lines (retro: maya up, kassa untouched, linked to the
sale). Not here: the pending «Onlarda qaldı» receipt that opens the drawer from Tara (built, S3 B11d2,
`taraIncomeStateSchema`, `src/features/finance/schemas.ts:287-299`), the tara module itself (built B11).
Owner / source answers: D-10 «Q49 (a): Tara is built in iteration 3 against mocks, «tezliklə» until then»
(`docs/OWNER_QUESTIONS_2026-11-03.md:453`); Tara is built (B11 inventories `docs/inventory/materials-tara-*.md`
complete), so the «tezliklə» is stale; OQ-1 a. Money rule: «satışla gedən qayıtmayan tara → avto Məsrəf «Qablaşdırma»
(maya artır, kassa toxunulmur)» (`sources/uploads/agri/texniki-hesabat/03-modullar/3.08-finance.md:185`); «tara alışı
= Sərmayə» (same line); receipts 8 kinds, no negative balance («mənfi yazı BLOK», `3.07-materials.md:243`).
Prototype: P:5883-5914 (markup), P:15561-15565 (`_giTL`, types of the sale farm, `giTaraOk2`), P:15688-15699 (rows,
`giTaraAdd`, `giTaraTgl`), P:15711-15724 (save part: moves, auto expense, audit), P:15654 (`giOk`). Re-read 2026-11-19.
Maps: `wiki/prototype/Finance Income Drawer Logic.md` §5-§7; `Materials Tara Logic.md` (kinds `gonder`, `satis`,
balances), `Materials Tara Modals Logic.md` §8 (cancel warning on a record whose note holds «TA-NNN»).
Gate: docs/inventory/gates/bg6-finance.md
API: AN-90 (tara), AN-122 (sale preview / body), AN-96 (preview); proposed extension below.

Draft convention as `finance-date-fix-fc1.md`.

## Live runs (2026-11-19)

`SHOOMLA_OWNER_DATA=… node scripts/parity/s3-fc/fc2-proto.mjs 1280 {block|edges|farms|notypes|save|roles}`, `… 390
block`; outputs `scripts/parity/s3-fc/out/fc2-proto-*.txt`. Sahib, Quba Bağı.

- T-1 Off: box 744 × 47 (342 wide at 390), switch #cbd5e1. On: switch #16a34a, one row, type «Plastik yeşik» (first type),
  options «Plastik yeşik, Taxta palet, Bim, dwadsaw» (the farm's types), qty empty placeholder «say», «Qayıdır» on
  #16a34a, «anbarda: 20», ×; «Tara sətri»; help 10.5px #94a3b8 ««Qayıdır» → adi göndərmə … (pulu alışda çıxıb).»
- T-2 «Qayıtmır» (#b45309) with an empty count: «Kataloqda qiymət yoxdur — maya sətri yazılmayacaq; növə qiymət verin.»
  (the value is 0, so the no-price text shows for a priced type: prototype slip); count 3: «Dəyəri mayaya yazılacaq: 9 ₼
  (Qablaşdırma · kassa hərəkətsiz — pul alışda çıxıb)» 10.5px / 600 #b45309; back to «Qayıdır»: text gone.
- T-3 «Tara sətri» adds a row with the first type; × on both rows leaves the switch on with no row (save grey); switch
  off hides everything; on again → one fresh row (the old rows were dropped, `giTaraTgl` keeps `_giTL` only if non-empty).
- T-4 Counts with an ok sale: '' / 0 / −1 grey; 2.5 green (decimals pass); 20 (= balance) green; 21 and 99999 red 11px /
  600 #dc2626 «Anbarda bu qədər yoxdur.», grey. Type change updates «anbarda: 20 / 1 / 535 / 0».
- T-5 Type priced 0 (in-memory): «Qayıtmır» → the no-price text.
- T-6 Quba without types (in-memory): «Tara növü yoxdur — əvvəl Materiallar & Anbar → Tara → «+ Tara növü».» 11.5px / 600
  #b45309, one empty row with no options, save grey.
- T-7 Farm «Test»: its own four types («anbarda: 10»); Şamaxı Bağı: «dwadsaw» only, «anbarda: 0»; «Bütün bağlar»: the
  drawer opens on Quba Bağı with Quba's types. «Xidmət / Digər gəlir»: no tara block. Escape keeps the drawer.
- T-8 Save (Fuji 10 kq × 2, nisyə; Plastik yeşik 2 Qayıdır + Taxta palet 1 Qayıtmır, «Dəyəri mayaya yazılacaq: 15 ₼»),
  double click: one save, toast «Yadda saxlanıldı»; Gəlir GS-041 first; Məsrəf MS-120 «Bakı Marketləri ASC · 19.11.2026 ·
  Qablaşdırma · Göndərmə xərci — GS-041 · satışın partiya kartına düşür · qeyd: Export tarası — 1 Taxta palet (TA-035) ·
  satış: GS-041 · köhnə qeyd · 15 ₼»; Tara journal TA-035 «Satışla çıxış · Taxta palet · 1 ədəd · Quba Bağı → Bakı
  Marketləri ASC · Satış yükü ilə — GS-041 · qayıtmır», TA-034 «Göndərmə · Plastik yeşik · 2 ədəd · … · Satış yükü ilə —
  GS-041».
- T-9 Roles: Mühasib gets «Yeni gəlir» and the block; QA-S Baxış has no «Yeni gəlir».

App today (`out/fc-app-today-1280.txt`): the switch text shown disabled inside «Tezliklə»
(`src/features/finance/components/IncomeDrawer.tsx:1072-1090`, header comment `:148-149`, comment «Tara is not built (AN-90)»); drawer 840 wide
(390 at 390).

## Elements

| id   | element                                                                                                                                                                                                         | prototype                   | status   | ref                                                                                                | plan / app today                                                                                                                                                                                                                                                                                                                |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | -------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T-1  | Box on a sale only: border #e2e8f0, radius 10, padding 12px 14px, #fafbfc                                                                                                                                       | P:5883-5884, T-7            | built    | src/features/finance/components/IncomeDrawer.tsx:1072-1075                                         | reuse the box; drop `ComingSoon`                                                                                                                                                                                                                                                                                                |
| T-2  | Switch 36 × 20 (#16a34a / #cbd5e1, knob) + 12.5px / 600 #334155 text «Yüklə qayıdan tara getdi (bim, yeşik, palet…) — avto TA-qəbz …»                                                                           | P:5885-5887, T-1            | api-need | AN-90                                                                                              | today disabled (`:1076-1088`, 32 × 18); build the working switch (`role="switch"`, `aria-checked`)                                                                                                                                                                                                                              |
| T-3  | On → one row with the first active type of the sale's farm; off hides rows; on again with no rows → a fresh row                                                                                                 | P:15699, T-1, T-3           | api-need | AN-90                                                                                              | build                                                                                                                                                                                                                                                                                                                           |
| T-4  | No active type on the farm → amber 11.5px / 600 «Tara növü yoxdur — əvvəl Materiallar & Anbar → Tara → «+ Tara növü».»                                                                                          | P:5890-5891, T-6            | api-need | AN-90                                                                                              | build; types from `GET /v1/tara/types?farmId` (active only)                                                                                                                                                                                                                                                                     |
| T-5  | Row: type select (flex 1, 12.5px, radius 9) listing the farm's active types                                                                                                                                     | P:5896-5898, T-1            | api-need | AN-90                                                                                              | build                                                                                                                                                                                                                                                                                                                           |
| T-6  | Count `number min=0` 78 wide, placeholder «say»; decimals accepted                                                                                                                                              | P:5899, T-4                 | api-need | AN-90                                                                                              | build as the tara receipt count (milli, `TaraReceiptForm.tsx:113`)                                                                                                                                                                                                                                                              |
| T-7  | Segment «Qayıdır» (on #16a34a white) / «Qayıtmır» (on #b45309 white), 11px / 700, padding 7px 10px; default «Qayıdır»                                                                                           | P:5900-5903, P:15692-15693  | api-need | AN-90                                                                                              | build                                                                                                                                                                                                                                                                                                                           |
| T-8  | «anbarda: {farm balance of the type}» 11.5px / 700 #334155, 90 wide                                                                                                                                             | P:5904, P:15690             | api-need | AN-90                                                                                              | `inFarmMilli` of the type (backend figure)                                                                                                                                                                                                                                                                                      |
| T-9  | × «Sətri sil» 12px icon, border #e2e8f0, radius 8                                                                                                                                                               | P:5905, P:15696             | api-need | AN-90                                                                                              | build                                                                                                                                                                                                                                                                                                                           |
| T-10 | Count > balance → 11px / 600 #dc2626 «Anbarda bu qədər yoxdur.»                                                                                                                                                 | P:5907, T-4                 | api-need | AN-90                                                                                              | build from the balance figure; the backend refuses a negative balance (`3.07-materials.md:243`)                                                                                                                                                                                                                                 |
| T-11 | «Qayıtmır» → 10.5px / 600 #b45309 «Dəyəri mayaya yazılacaq: {fmt(count × price)} (Qablaşdırma · kassa hərəkətsiz — pul alışda çıxıb)»                                                                           | P:5908, P:15694-15695, T-2  | api-need | AN-122                                                                                             | the value from the sale preview (no frontend multiply); empty count: Q373; BW3a: reworded (owner Q453 b, Q464 a): «Qalıq dəyəri amortizasiya ilə mayaya düşür — ayrıca xərc yazılmır, kassaya toxunmur.», no figure; Q464 re-decided b (OA7, 2026-12-01): «Qalıq dəyəri: {value}» from `lines[].value`, «—» without the preview |
| T-12 | «Qayıtmır» on a type without price → «Kataloqda qiymət yoxdur — maya sətri yazılmayacaq; növə qiymət verin.»                                                                                                    | P:15695, T-5                | api-need | AN-122                                                                                             | build                                                                                                                                                                                                                                                                                                                           |
| T-13 | «Tara sətri» (plus 12, 11.5px / 600, radius 8) adds a row with the first type                                                                                                                                   | P:5912, P:15698, T-3        | api-need | AN-90                                                                                              | build                                                                                                                                                                                                                                                                                                                           |
| T-14 | Help 10.5px #94a3b8 ««Qayıdır» → adi göndərmə (geri gözlənilir). «Qayıtmır» (export yeşiyi) → dəyəri avto Məsrəfə (Qablaşdırma) yazılır …»                                                                      | P:5913, T-1                 | api-need | AN-90                                                                                              | build (az + en); BW3a: reworded (owner Q453 b): «… tara satışla gedir; qalıq dəyəri amortizasiya ilə mayaya düşür, xərc qeydi yazılmır, kassaya toxunmur.»                                                                                                                                                                      |
| T-15 | Save gate: tara off, or ≥ 1 row and every row has a type and 0 < count ≤ balance                                                                                                                                | P:15565, P:15654, T-4       | api-need | AN-122                                                                                             | add to the drawer's gate; the backend repeats it                                                                                                                                                                                                                                                                                |
| T-16 | Save: one receipt per row, `gonder` («Qayıdır») or `satis` («Qayıtmır»), from the sale farm to the customer, the sale date, note «Satış yükü ilə — {GS}[ · qayıtmır]»                                           | P:15715-15720, T-8          | api-need | AN-90                                                                                              | sale body `taraLines`; the mock writes the moves with the sale (one transaction)                                                                                                                                                                                                                                                |
| T-17 | Save: priced «Qayıtmır» rows → one expense «Qablaşdırma», retro (köhnə qeyd), paid, kassa untouched, party = customer, linked to the sale (`gsLinks`), note «Export tarası — {n name (TA-id), …} · satış: {GS}» | P:15718, P:15721-15723, T-8 | deferred | Q453 b (no automatic «Qablaşdırma» expense, `docs/questions/OPEN-2026-11-19.md:760`; gate BG6 G-6) | mock writes it; it reaches the sale's partiya card as «Göndərmə xərci» (T-8); BW3a: deferred (Q453 b): no expense record; the mock writes only the receipts                                                                                                                                                                     |
| T-18 | Audit «tara qəbzi (avto)» per row and «Məsrəf · yaradıldı (avto) · … · kassa hərəkətsiz»                                                                                                                        | P:15720, P:15723            | api-need | AN-90                                                                                              | backend audit (mock: no audit screen)                                                                                                                                                                                                                                                                                           |
| T-19 | Toast: «Yadda saxlanıldı» (beh and pending-qaldı toasts unchanged)                                                                                                                                              | P:15724, T-8                | built    | src/features/finance/components/IncomeDrawer.tsx:449-452                                           | reuse the drawer's save toast (`finance.incomeForm.saved` with the doc number)                                                                                                                                                                                                                                                  |
| T-20 | Not on «Xidmət / Digər gəlir»                                                                                                                                                                                   | P:5883 `giKindSale`, T-7    | built    | src/features/finance/components/IncomeDrawer.tsx:1072                                              | reuse `isSale`                                                                                                                                                                                                                                                                                                                  |
| T-21 | Farm change: the type list and balances follow the drawer's farm                                                                                                                                                | P:15563, T-7                | api-need | AN-90                                                                                              | reset the lines on a farm change (the type ids are per farm)                                                                                                                                                                                                                                                                    |
| T-22 | Roles: writers only (Sahib, Mühasib); Baxış has no drawer                                                                                                                                                       | T-9                         | built    | src/features/finance/permissions.ts:5                                                              | reuse                                                                                                                                                                                                                                                                                                                           |

## Behaviour table (tests red first)

| row  | input / action                                   | prototype result                                                                                                                | P:line                        |
| ---- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| B-1  | switch on                                        | one row, first type, count empty, «Qayıdır», «anbarda: N»                                                                       | P:15699, T-1                  |
| B-2  | count '' / 0 / −1                                | save grey, no message                                                                                                           | P:15565, T-4                  |
| B-3  | count 2.5                                        | ok                                                                                                                              | T-4                           |
| B-4  | count = balance                                  | ok                                                                                                                              | P:15565 (+0.004)              |
| B-5  | count = balance + 1 / 99999                      | «Anbarda bu qədər yoxdur.», grey                                                                                                | P:15691, T-4                  |
| B-6  | «Qayıtmır», count 3, price 3 ₼                   | «Qalıq dəyəri: 9 ₼ …», the backend residual `lines[].value` (Q464 re-decided b, OA7; BW3a Q464 a was the text without a figure) | P:15694, T-2                  |
| B-7  | «Qayıtmır», count empty                          | no-price text (slip)                                                                                                            | P:15694-15695, T-2            |
| B-8  | «Qayıtmır» on a type without price               | no-price text                                                                                                                   | P:15695, T-5                  |
| B-9  | «Tara sətri»                                     | second row, first type                                                                                                          | P:15698, T-3                  |
| B-10 | × on every row                                   | switch on, no row, save grey                                                                                                    | P:15565, T-3                  |
| B-11 | switch off then on                               | rows hidden, then one fresh row                                                                                                 | P:15699, T-3                  |
| B-12 | type change                                      | balance of that type                                                                                                            | P:15690, T-4                  |
| B-13 | farm without types                               | «Tara növü yoxdur …», grey                                                                                                      | P:5890-5891, T-6              |
| B-14 | another farm in the drawer                       | that farm's types                                                                                                               | P:15563, T-7                  |
| B-15 | «Xidmət / Digər gəlir»                           | no block                                                                                                                        | T-7                           |
| B-16 | save with a returning and a non-returning row    | TA gonder + TA satis, no expense (BW3a, deferred Q453 b; was auto Qablaşdırma 15 ₼ retro linked to the sale)                    | P:15711-15724, T-8            |
| B-17 | double click on save                             | one sale                                                                                                                        | T-8                           |
| B-18 | failed save (app: 422 negative balance, network) | n-a in the prototype; app: the drawer stays, lines kept, error toast                                                            | -                             |
| B-19 | Escape / outside click                           | drawer stays                                                                                                                    | T-7                           |
| B-20 | Mühasib / Baxış                                  | block / no drawer                                                                                                               | T-9                           |
| B-21 | «Bütün bağlar»                                   | drawer on a concrete farm (Quba), its types                                                                                     | T-7                           |
| B-22 | phone 390                                        | box 342 wide, row wraps                                                                                                         | `out/fc2-proto-390-block.txt` |

## Readers (live-check each after a tara sale)

Tara balances «Balans — kimdə nə var» (farm − , customer + for gonder; customer unchanged for satis), the type's «bağda /
kənarda», the receipt journal and receipt detail «Pul qeydi» («Mayaya yazılıb — {MS}» for satis), the «qayıtmır» alert
age, tara amortisation in Maya (satis takes FIFO), Məsrəf list (the auto row, «köhnə qeyd», no «Ödə»), Kassa (no
movement), the sale's partiya card «Göndərmə xərci», Maya (gsLinks cost stays out of the sort maya, `3.08-finance.md:179`),
the void of the auto expense (opens «Say balansı köhnə qaldı», built: `src/mocks/handlers/finance.ts:4109`), the void of
the sale (receipts stay; not verified in the prototype, see below). Superseded (gate BG6 G-6): the auto «Qablaşdırma»
expense is not built (T-17 `deferred` Q453 b; BW3a removed it), so its Məsrəf row, «Göndərmə xərci» line and void are not
readers any more.

## Proposed API need (extend AN-122 / AN-90 when built)

Sale body `taraLines: [{typeId, quantityMilli, returns: boolean}]`; sale preview adds per line `{balanceMilli, over,
packagingValueQepik | null}` and the gate flag; the backend writes the receipts and the expense in the sale's
transaction and refuses a negative balance (422). Boundary note: `taraApi.ts:3` imports `@/features/finance`, so
FinanceView reading `materials` tara queries would make a cycle; the sale preview (or a finance-side query on the same
endpoint) should carry the type list.

## Mock seed needs

Quba types with balances and prices (present), a farm without tara types (the mock farm «Test Bağı» of `yeni@`: check),
a type without a price.

## Open questions (in `docs/questions/finance-fc.md`)

- Q373 the value line for «Qayıtmır» before a count is typed.

## Not verified live

The void of a tara sale (what happens to its receipts), the sale detail lines for tara (none seen), the PHI / lot
blocks together with tara, Menecer.

## Build (2026-11-19, commit 45ef699; bundle budget 93073de)

Final status per element row: built 4 (T-1, T-19, T-20, T-22), api-need 18 (T-2 .. T-18, T-21: AN-90 / AN-122, the
mock carries them), coming-soon 0, deferred 0, n-a 0. Code: `src/features/finance/components/IncomeDrawer.tsx` (block
from the `role="switch"` button, gate in `canSave`, the farm reset, the `taraLines` 422), preview schema `tara`
(`src/features/finance/schemas.ts`), request `taraLines` (`types.ts`), mock `saleTara` / `writeSaleTara` and the
`taraLines` check in `incomeViolation` (`src/mocks/handlers/finance.ts`). Finance reads no materials tara query: types,
balances, the over check and the values are the sale preview's (boundary `taraApi.ts:3`; lint green).

| id   | final           | note                                                                                                           |
| ---- | --------------- | -------------------------------------------------------------------------------------------------------------- |
| T-1  | built           | box reused, `ComingSoon` removed; 744 × 47 off (prototype 744 × 47)                                            |
| T-2  | api-need AN-90  | switch 36 × 20 #16a34a / #cbd5e1, `aria-checked`; the whole row is the button                                  |
| T-3  | api-need AN-90  | on → one line; on again keeps the lines, with none a fresh line (`giTaraTgl` P:15700)                          |
| T-4  | api-need AN-90  | amber line once the preview answers an empty type list                                                         |
| T-5  | api-need AN-90  | native select of the farm's active types                                                                       |
| T-6  | api-need AN-90  | `type=number min=0` 78 wide «say»; decimals pass                                                               |
| T-7  | api-need AN-90  | «Qayıdır» #16a34a / «Qayıtmır» #b45309, 11px / 700, `aria-pressed`                                             |
| T-8  | api-need AN-90  | «anbarda: N» from `tara.types[].inFarmMilli`                                                                   |
| T-9  | api-need AN-90  | × «Sətri sil» (`aria-label`, `title`)                                                                          |
| T-10 | api-need AN-90  | «Anbarda bu qədər yoxdur.» 11px / 600 #dc2626 from `lines[].isOver`; lines of one type add up (owner Q380)     |
| T-11 | api-need AN-122 | value line 10.5px / 600 #b45309 from `lines[].value`, only with a count (Q373 a)                               |
| T-12 | api-need AN-122 | no-price line for an unpriced type only (Q373 a)                                                               |
| T-13 | api-need AN-90  | «Tara sətri»                                                                                                   |
| T-14 | api-need AN-90  | help text                                                                                                      |
| T-15 | api-need AN-122 | gate: off, or ≥ 1 line, each a type, a count > 0 and not over; the backend repeats (422 `taraLines`)           |
| T-16 | api-need AN-90  | mock: one receipt per line, `gonder` / `satis`, farm → customer, sale date, the note                           |
| T-17 | deferred Q453 b | no automatic «Qablaşdırma» expense (measured: no «Export tarası» row, gate BG6 `out/B-tara-save-1280.txt` R-3) |
| T-18 | api-need AN-90  | audit rows are the backend's (the mock has no audit store)                                                     |
| T-19 | built           | toast «{GS} — gəlir qeyd olundu» reused                                                                        |
| T-20 | built           | `isSale` reused                                                                                                |
| T-21 | api-need AN-90  | a farm change starts the lines again with that farm's first type                                               |
| T-22 | built           | writers only, reused                                                                                           |

Tests (seen red first): `src/test/financeIncomeTaraFc2.test.tsx` 13 tests (B-1 .. B-18, B-21 and the mock rules).

Live (`node scripts/parity/s3-fc/fc2-app.mjs {1280|390} block`, `1280 save`; `scripts/parity/s3-fc/out/fc2-app-*.txt`):
on → «Plastik yeşik», options «Plastik yeşik, Taxta palet, Bim», «anbarda: 43», «Qayıdır» green; '' / 0 grey; 99999 the
over line; «Qayıtmır» without a count no line; 3 → «Dəyəri mayaya yazılacaq: 9 ₼ …»; Taxta palet «anbarda: 11», 45 ₼;
two rows, × on both (switch on, grey), off / on → one fresh row; Şamaxı Bağı «Plastik yeşik, Bim» «anbarda: 50»;
«Xidmət / Digər gəlir» no switch. 390: box 342 × 80 off (prototype 342 × 80), on 342 × 253 with the row wrapped (owner
Q382), no sideways scroll. Save (Fuji 10 × 2, Bakı Marketləri, 2 Plastik yeşik + 1 Taxta palet «Qayıtmır»): one POST,
toast «GS-008 — gəlir qeyd olundu», drawer closed, GS-008 first row.

Readers checked live: Məsrəf MS-062 «19.11.2026 Qablaşdırma … qeyd: Export tarası — 1 Taxta palet (TA-036) · satış:
GS-008 köhnə qeyd 15 ₼», no «Ödə»; Kassa no MS-062 row (the sale's own +20 ₼ only); the sale's load card lists «MS-062 ·
Qablaşdırma»; Tara balances Quba 681, Bakı 37 (+2), types «Plastik yeşik bağda 41 · kənarda 37», «Taxta palet bağda 10 ·
kənarda 8»; journal TA-036 «Satışla çıxış … Satış yükü ilə — GS-008 · qayıtmır», TA-035 «Göndərmə …»; receipt detail
TA-036 «Dəyər 15 ₼», «Pul qeydi Mayaya yazılıb — MS-062»; the void of MS-062 → «Say balansı köhnə qaldı … TA-036»; the
void of GS-008 → the receipts stay (the prototype case not verified). This run predates BW3a (owner Q453 b): MS-062 and
its readers are gone; the gate BG6 round 1 measured no «Export tarası» / GS-008 Məsrəf row (`out/B-tara-save-1280.txt`
R-3), as T-17 `deferred` Q453 b says (gate G-6).

Left: Escape closes the drawer (owner OQ-18); the 390 row wraps (Q382); the Məsrəf row text of a load-linked expense
is the generic «Ümumi bağ xərci — …», not the prototype «Göndərmə xərci — GS · satışın partiya kartına düşür» (Q383,
every load cost, not this block). Not verified live: tara amortisation in Maya and the «qayıtmır» alert age after the
sale, the PHI / lot blocks together with tara, Mühasib and Baxış (reused gates, unit tests elsewhere).
