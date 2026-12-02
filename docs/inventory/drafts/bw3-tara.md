# BW3 - tara without the automatic «Qablaşdırma» expense, deposit to the kassa - inventory and behaviour table

Backend re-check 2026-11-20 (clone `w9` `82533ed`, openapi): `POST /v1/tara-moves/ships` and `/returns` take
`CreateTaraPartyMoveRequestDTO {clientUuid, farmId, typeId, businessDate, quantityMilli, partyId, reason?}`: no deposit
field, no kassa booking, no open-deposit read. BW3b is therefore built on the mock with the BR-50 shape; the deposit
keys are contract drift (BW8a `src/mocks/contractDrift.ts`, tagged BR-50) until the backend adds them.

Status: BW3a built 2026-11-19 (T-1 .. T-18, defaults Q464 a, Q465 a, Q466 a; see «BW3a build» below); BW3b built
2026-11-20 (T-19 .. T-23, Q467 defaults, no owner answer; see «BW3b build» below). Gate: group BW has no gate
(`task_plan.md:781` «No gate»); the builder's own live run stays.

Line numbers in `src/` were read on 2026-11-19 from the working tree while another agent was editing `src/`: grep again
before editing.

## Source decisions

- Q453 b (`docs/questions/backend-w9.md:237-254`, «Cavab:b» :254): no expense record for tara that leaves with a sale;
  tara reaches maya by depreciation / residual value.
- Z-07 b (`sources/uploads/agri/code-sessions/OWNER-QERARLAR-2.md:299`): «alış ÷ ömür hər sezon mayaya; qırılanda qalıq
  Ziyan; yeni tara yeni Sərmayə; pay sortlara yığılan kq ilə». Vault spec after Z-07 b
  (`sources/uploads/agri/texniki-hesabat/03-modullar/3.07-materials.md:248`): monthly depreciation on the 15th,
  «satışla gedən qayıtmayan tara → ~~avto Məsrəf «Qablaşdırma» …~~ → qalıq dəyəri mayaya (D9)», loss / count shortfall
  at the residual value, shares by harvested kg (D8); still «Qurulmayan: … depozit, satış formunda tara sətirləri».
- Müzakirə Q452 note (`backend-w9.md:427-428`): «Qablaşdırma» category stays (carton, labels, hand-written expenses);
  only the paths that write the tara value as an automatic «Qablaşdırma» go.
- Q460 a (`backend-w9.md:379-393`, «Cavab:a» :393) and Müzakirə (`backend-w9.md:433`): the tara deposit is money and
  posts to the kassa (taken from / paid back to the buyer). Backend has no deposit: BR-50
  (`docs/backend/w9/BACKEND_REQUESTS.md:585-593`).
- Backend side (no change asked): BR-54 (`BACKEND_REQUESTS.md:620-629`): «Tara that leaves with a sale writes no
  expense record … the frontend removes its own». Shipment figures exclude tara (`docs/backend/w9/cmp-finance.md:62`).
- Recheck list of the two built paths: `docs/backend/w9/recheck-2026-11-19.md:143-149`.
- «Bütün bağlar» view only: OQ-2 c (`docs/OWNER_QUESTIONS_2026-11-03.md:11`). The open Maliyyə write buttons in
  «Bütün bağlar» are BW7, not this slice.

## Prototype facts (read from `sources/agri FMS.dc.html`, not checked live in this draft)

- Sale tara block: rows P:5893-5908, value line `ln.expStr` P:5908 = P:15697 «Dəyəri mayaya yazılacaq: {v} (Qablaşdırma ·
  kassa hərəkətsiz — pul alışda çıxıb)», else «Kataloqda qiymət yoxdur — maya sətri yazılmayacaq; növə qiymət verin.»;
  help P:5912 «… «Qayıtmır» (export yeşiyi) → dəyəri avto Məsrəfə (Qablaşdırma) yazılır …».
- Sale save: P:15711-15724: one TA receipt per line (`satis` when «qayıtmır», else `gonder`, `depozit:null` P:15717);
  P:15721-15723 the automatic «Qablaşdırma» retro expense with `gsLinks` and its audit row. The load card splits these
  out as `taraLinks` (P:12466-12468, P:12499-12500).
- Tara receipt form: `tmVal` = qty × catalogue price (P:11631); maya toggle only for satış with a value (P:11663), markup
  P:6276-6279, label P:11783 «Yeşiyin dəyəri məhsul MAYASINA yazılsın … Saxlayanda Məsrəf formu avto-dolu açılacaq
  (Qablaşdırma).»; save opens Maliyyə › Məsrəf with `cat:'Qablaşdırma'` prefilled (P:11691). alış money label P:11787
  «… SƏRMAYƏ (kapital, mayaya düşmür) … xərcə yalnız itki/əskik (ziyan) və satışla gedən tara düşür.»
- Receipt detail: «Depozit» P:11604, «Dəyər (kataloq qiyməti ilə)» P:11605, «Pul qeydi» for qaldı / satış P:11606
  («Mayaya yazılıb — {MS}» for satış).
- Deposit: label P:11778 («Depozit alındı (₼) — istəyə bağlı» for satış / gonder, «Depozit qaytarıldı (₼) — bu tərəfdə
  açıq: …» otherwise), over-return refusal P:11653-11655, stored on the receipt P:11667, hint P:6242 «Depozit yalnız
  izlənir (tərəf kartında «açıq depozit») — kassa qeydini ayrıca yazın.»
- Every one of these prototype money paths is overruled by Q453 b / Q460 a; the prototype is the reference only for the
  parts that stay (receipts, balances, qaldı income).

## Code paths today (file:line, what changes)

Sale tara block (FC2):

1. `src/features/finance/components/IncomeDrawer.tsx:142-146` (doc «the save writes its receipts and the
   «Qablaşdırma» expense») - reword.
2. `src/features/finance/components/IncomeDrawer.tsx:1218-1230` value line from `answer.value` with
   `finance.incomeForm.taraValue` - text and figure change (T-1, Q-BW3-1).
3. `src/features/finance/components/IncomeDrawer.tsx:1242-1244` help `finance.incomeForm.taraHelp` - text change (T-3).
4. `src/shared/i18n/locales/az.json:4081`, `:4084` and `en.json:4081`, `:4084` (`taraValue`, `taraHelp`) - both
   locales.
5. `src/features/finance/types.ts:368-373` (`taraLines` doc «one retro «Qablaşdırma» expense») - reword.
6. `src/features/finance/schemas.ts:950-977` sale preview `tara.lines[].value` «the cost a non-returning line books as
   «Qablaşdırma»» - doc; `value` / `hasPrice` stay only if the value line keeps a figure (Q-BW3-1).
7. `src/mocks/handlers/finance.ts:2244-2276` `saleTara()` value = qty × catalogue price - follows Q-BW3-1.
8. `src/mocks/handlers/finance.ts:2495`, `:2499-2548` `writeSaleTara()` - keep the receipts (:2510-2529), delete the
   expense write (:2530-2547) and the doc lines :2501-2503.
9. `src/mocks/handlers/finance.ts:3576-3582` shipment card doc «Not modelled: unreturned tara (AN-90)» - becomes the
   rule: the load card has no tara line (backend shipment figures exclude tara, `cmp-finance.md:62`).
10. `src/features/finance/schemas.ts:386-391` shipment line kind `TARA` and `src/features/finance/records.ts:164-167`:
    no mock ever produces it (grep `'TARA'` in `src/mocks`: only `handlers/tara.ts:712`, a category `systemKey`).
    Pre-existing dead branch: mention only, not deleted in BW3.

Tara receipt form (B11d2) and its finance hand-off:

11. `src/features/materials/components/TaraReceiptForm.tsx:185-186` `link` for satış, `:266-281` satış → navigate to
    Məsrəf with `taraExpense`, `:493-504` toggle for satış - remove the satış branch; qaldı (`:229-246`) stays.
12. `src/shared/i18n/locales/{az,en}.json:3031` `materials.tara.move.mayaToggle`; `materials.tara.money.expenseOpened`
    (`:3072`) and `expenseNote` (`:3074`), same lines in both locales, - dead after 11, delete in both locales.
13. `src/features/materials/api/taraApi.ts:251-262` `moneyLink.categoryId` («for satış, the farm's «Qablaşdırma»
    expense category») - drop the field; `src/mocks/handlers/tara.ts:527-546` `moneyLink` only for qaldı, no
    `categoryId`.
14. `src/features/finance/schemas.ts:272-285` `taraExpenseStateSchema`; `src/features/finance/types.ts:214-215`
    `TaraExpenseState`, `TaraExpensePrefill`; `src/features/finance/index.ts:18`;
    `src/features/finance/components/FinanceView.tsx:103`, `:124-145` (the `taraExpense` branch);
    `src/features/finance/components/ExpenseDrawer.tsx:49`, `:121`, `:129-130`, `:140-160` (`tara?.…` defaults),
    `:321-325` (tara buyer kept offered) - dead after 11, delete. `taraIncome` stays.

Receipt detail and seed:

15. `src/mocks/handlers/tara.ts:360-374` `moneyRecord` for satış - qaldı only; `src/features/materials/api/taraApi.ts:173`
    `kind` enum keeps `INCOME` only (or stays, see T-13); `src/features/materials/components/TaraJournal.tsx:84-102`
    `moneyExpense` / `moneyNone` branches - dead for satış; `materials.tara.receipt.moneyExpense` (az `:2987`) and
    `moneyNone` (az `:2988`) delete in both locales; `moneyNoneLeft` stays (qaldı).
16. `src/mocks/finance.ts:418-428` seed MS-002 «Qablaşdırma» OWED, note «Export tarası — 10 Plastik yeşik (TA-006)»
    tied to the satış receipt TA-006 (`src/mocks/tara.ts:114-115`) - becomes a hand-written packaging expense with a
    note that names no receipt (T-15).
17. `src/mocks/handlers/finance.ts:4538-4545` void of a record whose note names «(TA-NNN)» → `taraReceiptId`
    («Say balansı köhnə qaldı», `VoidExpenseDialog.tsx:58-71`) - stays (alış Sərmayə `SR-` notes still name their
    receipt, `handlers/tara.ts:731`); after T-15 no Məsrəf row hits it.

Stays as is (checked):

18. `src/mocks/finance.ts:40` category `packaging` «Qablaşdırma» EXPENSE; registry list (`registryCatalogRc7.test.tsx:52`).
19. `src/mocks/handlers/finance.ts:2908-2913` R-07g field cost leaves «Qablaşdırma» and «Logistika» out (P:12121): a
    hand-written packaging expense still stays in this season.
20. Maya type `PACKAGING` «tara amortizasiyası» (`schemas.ts:1122-1131`, `MayaExplain.tsx:41`, az `:4331`): no mock
    produces it today (grep `PACKAGING` in `src/mocks`: 0 hits). See T-6 and Q-BW3-2.

Deposit (Q460 a):

21. `src/features/materials/components/TaraReceiptForm.tsx:116-118` (`depositSent`), `:579-627` (`DepositField`,
    `depositShownFor`), hint `materials.tara.move.depositHint` (az `:3020`, en same key) - hint text and the kassa
    fields (Q-BW3-4).
22. `src/mocks/handlers/tara.ts:671` stores `depozit` on the receipt only; `:519-526`, `:554-558` open deposit and
    over-return - the mock adds the kassa entry (Q-BW3-4); finance kassa journal reader in `src/mocks/handlers/finance.ts`
    (cash operations) shows it.

Tests that change (seen red after the change, then rewritten): `src/test/financeIncomeTaraFc2.test.tsx:198-246`
(B-16 / B-17 assert the expense), `src/test/materialsTaraReceiptMoney.test.tsx:25`, `:231-305`, `:409-420` (I-11, I-12,
I-18 satış toggle), `src/test/materialsTaraJournal.test.tsx:327-352` (G-9 seed link, G-17 void).

## BW3a build (2026-11-19)

Prototype live check (owner data, `scripts/parity/s3-bw/out/bw3a-proto-*.txt`): every P:line cited above confirmed live
(P:5908 / P:15697 «Dəyəri mayaya yazılacaq: 9 ₼ (Qablaşdırma …)», P:5912 help, P:11783 satış toggle 528 × 74, P:11787
alış text, P:11606 «Mayaya yazılıb — MS-055» on the sale-made TA-016, the save writing «MS-120 … Export tarası — 1 Taxta
palet (TA-035) · satış: GS-041»). No table row contradicted. Note: in the owner data TA-006 is a «Qayıtma»; the app seed's
TA-006 is the satış receipt (T-13 reads the app seed). Prototype tara box at 1280: 744 × 170 (on) / 187 (Qayıtmır 3) /
232 (two rows); at 390: 342 × 219 / 249.

| #    | status   | reference                                                                                                                                                                        |
| ---- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T-1  | built    | `src/features/finance/components/IncomeDrawer.tsx` residual line `finance.incomeForm.taraResidual` (az + en); test financeTaraBw3a T-1; live 1280 714 × 13, 390 312 × 26         |
| T-2  | built    | same line only with a count (`taraMilli(line.qty) > 0`); test T-2                                                                                                                |
| T-3  | built    | no-price line kept (`!answer.hasPrice`); test T-3                                                                                                                                |
| T-4  | built    | `finance.incomeForm.taraHelp` rewritten (az + en); test T-4                                                                                                                      |
| T-5  | built    | `src/mocks/handlers/finance.ts` `writeSaleTara` receipts only; schema `tara.lines[].value` dropped; test T-5; live «Export tarası» search empty                                  |
| T-6  | api-need | AN-281 (Q465 a: tara depreciation / residual not modelled in the mock maya); test T-6 (maya explain unchanged by the save)                                                       |
| T-7  | built    | load card: «İstehsal» only (live sale detail at 1280 / 390); test T-7                                                                                                            |
| T-8  | built    | one POST on a double click (live 1); test T-8                                                                                                                                    |
| T-9  | built    | FC2 B-18 re-run green                                                                                                                                                            |
| T-10 | built    | `src/features/materials/components/TaraReceiptForm.tsx` toggle and `link` for qaldı only; test T-10, materialsTaraReceiptMoney I-11; live 640 × 678 (proto 764 − toggle 74 − 12) |
| T-11 | built    | qaldı unchanged; B11d2 I-13 .. I-17 re-run green; live text = P:11783 second branch                                                                                              |
| T-12 | built    | test T-12, materialsTaraReceiptMoney I-18                                                                                                                                        |
| T-13 | built    | `src/mocks/handlers/tara.ts` `moneyRecord` qaldı only, `src/features/materials/api/taraApi.ts` `moneyRecord {docNo}`; test T-13, journal G-9                                     |
| T-14 | built    | journal G-9 (qaldı) and G-17 (voided income, now on TA-014) green                                                                                                                |
| T-15 | built    | seed MS-002 note «Karton qutu və etiketlər — avqust» (`src/mocks/finance.ts`); test T-15; count tests I-17 / I-18 moved to SR-001 tied to TA-001                                 |
| T-16 | built    | category unchanged; test T-16 (sahib@, muhasib@); live muhasib@ category list has «Qablaşdırma»                                                                                  |
| T-17 | built    | `taraExpenseStateSchema`, `TaraExpenseState`, FinanceView branch and ExpenseDrawer `tara` deleted; test T-17                                                                     |
| T-18 | built    | `materials.tara.move.moneyToggle` rewritten (az + en); test T-18, materialsTaraReceiptMoney I-1                                                                                  |

Tests seen red before the code: T-1, T-4, T-5 + T-8, T-6 + T-7, T-10, T-12, T-13, T-15, T-17, T-18 (10 of 14); T-2, T-3,
T-16 × 2 were green before (guards of what stays). Pre-existing, not from BW3a: at 390 the load card table scrolls inside
its `overflow-x-auto` box (520 / 274), the «Hara» input scrolls its own text (172 / 145); the shipment line kind `TARA`
(`schemas.ts`, `records.ts`) has no producer (dead branch, mentioned, not deleted).

## BW3b build (2026-11-20)

Built on the Q467 defaults (a) .. (d), mock only with the BR-50 shape (AN-90 BW3b sentence). Live run
`scripts/parity/s3-bw/bw3b-app.mjs`, out `scripts/parity/s3-bw/out/bw3b-app-{1280,390}.txt` (sahib@, menecer@,
muhasib@). Geometry: the person field sits under the deposit hint at the deposit's x and width (1280: deposit input
376 × 528 × 36, person input 528 × 36, 86 px lower; 390: 42 × 306 × 36 both, 99 px lower), 13.5px both; no page overflow
at either width (at 390 the «Hara» input scrolls its own text 172 / 145, pre-existing, noted in BW3a).

| #     | status | reference                                                                                                                                                                                                                                                                                                                                     |
| ----- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T-19  | built  | `TaraReceiptForm.tsx` `DepositPersonField` («Qəbul edən», R-53 in), hint `materials.tara.move.depositHint` rewritten (az + en); mock `handlers/tara.ts` books `depositKassa`, cashbook row in `handlers/finance.ts`; test T-19; live: kassa 13 440 → 13 460 ₼, row «Tara depoziti — TA-035 · Bakı Marketləri ASC +20 ₼», list [Elşən Quliyev] |
| T-20  | built  | «Ödəyən» (R-53 out); test T-20; live: kassa 13 460 → 13 450 ₼, row «… TA-036 … −10 ₼», open deposit 110 → 100 ₼, list [Elşən Quliyev, Rauf Hüseynov]                                                                                                                                                                                          |
| T-21  | built  | unchanged refusal; B11d1 I-5 and G-17 re-run (now pick the payer); live «Bu tərəfdə açıq depozit cəmi 110 ₼-dır — …»                                                                                                                                                                                                                          |
| T-22  | built  | mock 409 `OVERDRAFT` R-01 `{balance, farmId}`; field error `materials.tara.move.depositKassaShort` under the deposit, save held until the figure changes; test T-22; live: kassa drained to 5 ₼ by a Məxaric, 10 ₼ refused, kassa stays 5 ₼, 5 ₼ enables the save                                                                             |
| T-23  | built  | `depositShownFor(…, canMoney)`; mock 403 for a deposit without finance write; tests T-23 × 3; live menecer@ gonder and qayıt without the field, receipt TA-035 written; muhasib@ has no receipt form (I-24)                                                                                                                                   |
| edges | built  | empty / 0 / cleared deposit: no person, no kassa row, no `depositPersonId` sent; 12.5 → 1 250 qepik; kind change clears the person; double click one POST (live 1); failed save keeps deposit and person                                                                                                                                      |

Tests seen red before the code: 11 of 11 in `src/test/materialsTaraDepositBw3b.test.tsx`; after the code 11 green;
B11d1 I-5 and G-17 went red (no payer picked) and were rewritten. Not done (mention): the finance CSV export lists the
cash operations only, so a tara deposit has no CSV row; a qaldı with a deposit through the Gəlir drawer shows an R-01
refusal in that drawer, not under the tara field.

## Slices

BW3a (T-1 .. T-18) needs no owner answer beyond Q-BW3-1 .. Q-BW3-3 defaults. BW3b (T-19 .. T-23, deposit to the kassa)
needs Q-BW3-4: build BW3a first, BW3b after the answer (or on its default).

## Behaviour table

| #    | input / action                                                                                   | expected result                                                                                                                                                                                    | source                                                                                           | test (planned name)                                |
| ---- | ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | -------------------------------------------------- |
| T-1  | sahib@, Gəlir › Satış, Quba Bağı, tara switch on, «Plastik yeşik» (priced) «Qayıtmır», count 3   | the line under the row names no «Qablaşdırma» and no automatic expense; text per Q-BW3-1 default «Qalıq dəyəri amortizasiya ilə mayaya düşür — ayrıca xərc yazılmır, kassaya toxunmur.», no figure | Q453 b; Z-07 b OQ2:299; 3.07:248; overrides P:5908, P:15697                                      | `financeTaraNoExpenseBw3` T-1                      |
| T-2  | same row, count empty / 0                                                                        | no line (count empty), as Q373 a today                                                                                                                                                             | Q373 a (FC2 draft T-11)                                                                          | T-2                                                |
| T-3  | «Qayıtmır» on a type without a price                                                             | the no-price line stays («Kataloqda qiymət yoxdur — maya sətri yazılmayacaq; növə qiymət verin.»): the type form says depreciation runs from the price (az `:2844`)                                | P:15697 second branch; az.json:2842-2844                                                         | T-3                                                |
| T-4  | help text under the block                                                                        | «Qayıdır» → adi göndərmə …; «Qayıtmır» → tara satışla gedir, qalıq dəyəri mayaya düşür; xərc qeydi yazılmır (new az / en text, no «avto Məsrəf (Qablaşdırma)»)                                     | Q453 b; overrides P:5912                                                                         | T-4 + `npm run i18n:check`                         |
| T-5  | save: Fuji 10 kq × 2 nisyə; «Plastik yeşik» 2 Qayıdır + «Taxta palet» 1 Qayıtmır (priced)        | one sale GS-…, TA `gonder` 2 and TA `satis` 1 «Satış yükü ilə — GS-… · qayıtmır»; no new MS- record (Məsrəf count same, no «Qablaşdırma» row dated today); kassa balance same                      | Q453 b; BR-54; P:15715-15720 (receipts kept); P:15721-15723 dropped                              | T-5 (replaces FC2 B-16)                            |
| T-6  | after T-5: Maliyyə › Maya dəyəri › Xərc-izahat, Fuji                                             | no record from the sale; the season maya is unchanged by the save in the mock (tara depreciation not modelled, Q-BW3-2 default); with a real backend the tara line comes from the API              | Z-07 b; 3.07:248 (monthly depreciation, residual on sale); ShareTaraToMaya (`cmp-finance.md:62`) | T-6                                                |
| T-7  | after T-5: Göndərmələr › that load card                                                          | lines: production (+ any hand-linked expense); no «Qablaşdırma» line; full cost = production + linked expenses                                                                                     | backend shipment figures exclude tara (`cmp-finance.md:62`); P:12499 `taraLinks` n-a by Q453 b   | T-7                                                |
| T-8  | double click on «Yadda saxla» of T-5                                                             | one sale, one set of receipts, no expense                                                                                                                                                          | request-buttons rule; FC2 B-17                                                                   | T-8 (replaces FC2 B-17)                            |
| T-9  | save refused (a line over the farm balance, 422 R-54)                                            | nothing written; drawer stays with its lines; error under the row                                                                                                                                  | FC2 B-18; `handlers/finance.ts:2376-2379`                                                        | existing FC2 B-18 (re-run)                         |
| T-10 | sahib@, Materiallar › Tara › «Tara qəbzi», kind satış, «Plastik yeşik» 1 (value > 0)             | no maya toggle row; save writes TA-035 only; toast «TA-035 yazıldı»; the modal closes; the view stays in Materiallar (no Maliyyə › Məsrəf, no drawer)                                              | Q453 b; overrides P:11663, P:6276-6279, P:11691                                                  | `materialsTaraSatisBw3` T-10 (replaces I-11, I-12) |
| T-11 | same form, kind qaldı with a value                                                               | income toggle as today (default on, label P:11783 second branch); save hands the pending receipt to Gəlir (I-13 .. I-17 unchanged)                                                                 | P:11663 `tmGelirShow`; B11d2 I-13 .. I-17                                                        | existing I-13 .. I-17 (re-run)                     |
| T-12 | kind qaldı (toggle off) → satış → qaldı                                                          | satış shows no toggle; back on qaldı the toggle keeps «off» (the `maya` flag now serves qaldı only)                                                                                                | B11d2 I-18                                                                                       | T-12 (replaces I-18 satış part)                    |
| T-13 | Tara › Qəbz jurnalı › TA-006 (seed satış) as sahib@                                              | detail without a «Pul qeydi» row; «Dəyər (kataloq qiyməti ilə)» stays for a money role                                                                                                             | Q453 b (no record exists for satış); P:11605 kept, P:11606 satış branch dropped                  | T-13 (replaces journal G-9 seed test)              |
| T-14 | a qaldı receipt with its income / without                                                        | «Gəlir yazılıb — {GS}» / «YAZILMAYIB … Gəlir → Xidmət/Digər ilə yazın)» as today                                                                                                                   | P:11606 qaldı branch; journal G-9 (TA-014)                                                       | existing journal G-9 qaldı (re-run)                |
| T-15 | Maliyyə › Məsrəf, MS-002 (seed) → «Ləğv et» with a reason                                        | MS-002 is a hand-written «Qablaşdırma» expense whose note names no receipt; the void closes normally, no «Say balansı köhnə qaldı»                                                                 | Müzakirə `backend-w9.md:427-428`; `handlers/finance.ts:4538-4545`                                | T-15 (replaces journal G-17)                       |
| T-16 | sahib@ / muhasib@, «+ Məsrəf», category «Qablaşdırma», 50 ₼, save                                | category offered and saved as any expense; it enters maya like other field cost and stays out of the R-07g carry (P:12121)                                                                         | Müzakirə `:427-428`; P:12121                                                                     | T-16                                               |
| T-17 | browser Back / an old history entry carrying router state `taraExpense` into `/maliyye?tab=opex` | Məsrəf tab opens with no drawer (the state is no longer read)                                                                                                                                      | code path 14                                                                                     | T-17                                               |
| T-18 | kind alış, money toggle label                                                                    | text per Q-BW3-3 default: «Pul qeydi yazılsın — SƏRMAYƏ. Dəyəri hər ay amortizasiya ilə mayaya düşür; qırılan / əskik taranın qalığı Ziyana.» (az / en)                                            | Z-07 b OQ2:299; 3.07:248; overrides P:11787                                                      | `materialsTaraReceiptMoney` I-1 text (rewritten)   |
| T-19 | BW3b: kind gonder, «Haraya» a customer, deposit 20 ₼, sahib@                                     | receipt with «Depozit 20 ₼»; the backend books 20 ₼ into the farm kassa (incoming) with the person of Q-BW3-4; the hint says the deposit goes to the kassa, no «kassa qeydini ayrıca yazın»        | Q460 a; Müzakirə `:433`; BR-50; overrides P:6242                                                 | `materialsTaraDepositBw3b` T-19                    |
| T-20 | BW3b: kind qayıt from that customer, deposit back 10 ₼ (open 20)                                 | receipt with «Depozit 10 ₼»; kassa outgoing 10 ₼; the party's open deposit 10 ₼                                                                                                                    | Q460 a; P:11778                                                                                  | T-20                                               |
| T-21 | BW3b: deposit back 30 ₼ (open 20) / none open                                                    | refusal as today «Bu tərəfdə açıq depozit cəmi 20 ₼-dır — artıq qaytarma yazıla bilməz» / «… açıq depozit yoxdur …»; nothing written                                                               | P:11653-11655                                                                                    | existing B11d1 deposit tests (re-run)              |
| T-22 | BW3b: deposit back 10 ₼ when the kassa holds 5 ₼                                                 | the backend's R-01 refusal (kassa cannot go negative) shown as the save error; nothing written                                                                                                     | R-01; Q-BW3-4 (c)                                                                                | T-22                                               |
| T-23 | BW3b: menecer@ (tara writer, no finance write), kind gonder                                      | per Q-BW3-4 (b) default: deposit field hidden, receipt alone                                                                                                                                       | Q-BW3-4; B11d2 I-24 (finance writes Sahib and Mühasib)                                           | T-23                                               |
| T-24 | «Bütün bağlar» (teskilat@): Materiallar › Tara and Gəlir                                         | no change from BW3 (no new write path); the open Maliyyə write buttons stay BW7                                                                                                                    | OQ-2 c; `task_plan.md:774-775` BW7                                                               | live only                                          |
| T-25 | 390 px: sale tara block and receipt form                                                         | no sideways scroll; the T-1 line wraps under the row (Q382 a)                                                                                                                                      | Q382 a (FC2)                                                                                     | live only                                          |

### BG5 fix round 1 (gate `docs/inventory/gates/bg5-materials-tara.md` G-27, G-30 / Q612)

| #    | input / action                                                                            | expected result                                                                                                              | source                                              | test                                                                 |
| ---- | ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- | -------------------------------------------------------------------- |
| T-26 | gonder, deposit typed «12,5» (and «12.5»)                                                 | the field keeps «12,5» (a text field, `inputMode="decimal"`); 1250 qəpik sent; kassa +12,50 ₼                                | owner Q612 b (G-30)                                 | `materialsTaraDepositBw3b` «Q612: a decimal comma …», T-19 edge 12.5 |
| T-27 | deposit «abc», «-3», «1,2,3»                                                              | «0-dan böyük rəqəm yazın (məs. 2,2)» under the field, aria-invalid, no person field, save off; cleared → error gone, save on | Q612 b (text that is no number sends nothing)       | «Q612: «abc» …»                                                      |
| T-28 | qayıt with a deposit; the save answers 422 `3.7.5-tara-deposit` `details.openDeposit` 500 | «Bu tərəfdə açıq depozit cəmi 5 ₼-dır — …» under the field, save off; never «Depozit hələ backend-də yoxdur»                 | BR-50 «422 with a rule» (G-27); P:11653-11655 texts | «G-27: 422 3.7.5-tara-deposit …»                                     |
| T-29 | the same rule without `openDeposit`                                                       | «Bu, tərəfdəki açıq depozitdən çoxdur — qaytarma yazıla bilməz.» under the field                                             | G-27                                                | «G-27: the same rule without a figure …»                             |
| T-30 | 409 OVERDRAFT without `details`                                                           | «Kassada bu depoziti qaytarmağa qalıq çatmır — kassa mənfiyə düşə bilməz (R-01).» under the field, no generic toast          | G-27; R-01                                          | «G-27: 409 OVERDRAFT without `details` …»                            |
| T-31 | mock: a return of 200 ₼ against 90 ₼ open                                                 | 422 VALIDATION `rule: 3.7.5-tara-deposit`, `details {field: depositQepik, openDeposit: 9000}`                                | BR-50 (amended 2026-12-02)                          | «G-27: the mock refuses …»                                           |

## Live check plan

- Serve the prototype only to confirm the texts that stay (T-11, T-14, T-21):
  `python -I -m http.server 8090 --bind 127.0.0.1 --directory sources`, stop by its PID. The money rows (T-1, T-4, T-5,
  T-10, T-13, T-18, T-19) are owner overrides of the prototype: compare against this table, not the prototype.
- App (`npx vite`, never `npm run dev`) at 1280 and 390:
  - sahib@shoomla.az: Gəlir › «+ Satış» on Quba Bağı (T-1 .. T-9), then Məsrəf list, Göndərmələr card, Maya Xərc-izahat
    (T-5 .. T-7); Materiallar › Tara › «Tara qəbzi» satış and qaldı (T-10 .. T-12), Qəbz jurnalı TA-006 and a qaldı
    receipt (T-13, T-14); Məsrəf MS-002 void (T-15); «+ Məsrəf» Qablaşdırma (T-16).
  - muhasib@shoomla.az: T-16; menecer@shoomla.az: T-10 (no toggle, as today), T-23.
  - teskilat@shoomla.az («Bütün bağlar»): T-24.
- Scripts: extend `scripts/parity/` with a new BW3 script (do not edit the existing ones while BW2b runs).

## Open questions (filed in MORNING_QUESTIONS.md as Q464 .. Q472)

- **Q-BW3-1 - the «Qayıtmır» line in the sale form.** The prototype shows «Dəyəri mayaya yazılacaq: 9 ₼ (Qablaşdırma …)»
  (P:15697), qty × catalogue price. Under Z-07 b the sale moves the residual value of the batch into maya
  (3.07:248, D9), which only the backend knows (M11: «show the backend's value, no qty × price»,
  `recheck-2026-11-19.md:103`). Choices: a) text without a figure (T-1 default); b) the backend's residual value from the
  sale preview (api-need; until it exists «—», Müzakirə Q455 note `backend-w9.md:430-431`); c) keep qty × price,
  labelled «kataloq qiyməti ilə». Default: a. [Ehtimal] a is the only one that shows no figure the backend does not
  give.
- **Q-BW3-2 - tara depreciation in the mock maya.** The backend writes monthly depreciation and the sale residual into
  the season maya as TARA (`cmp-finance.md:62`); the mock has no value batches, so after BW3 the mock maya has no tara
  at all. Choices: a) not modelled in BW3: an API need names the maya line (type, figures), `PACKAGING` stays the
  formatter; b) model batches and depreciation in the mock now (its own slice; P:7464 `_rawTaraAmort` per
  `PLAN-dizayn-sync.md:137-138`, not read here). Default: a.
- **Q-BW3-3 - the alış money toggle text.** The built text says «SƏRMAYƏ (kapital, mayaya düşmür) … xərcə yalnız itki/əskik
  (ziyan) və satışla gedən tara düşür» (P:11787, az `:3030`); Z-07 b says the purchase value goes to maya by monthly
  depreciation and nothing leaves as an expense with a sale. Choices: a) rewrite (T-18 text); b) keep the prototype
  text. Default: a.
- **Q-BW3-4 - the deposit in the kassa (BW3b).** The prototype only tracks the deposit (P:6242); Q460 a makes it money.
  No source names (a) who takes / pays the cash (the kassa rules need a person: alış uses «Ödəyən» with kassa permission,
  `handlers/tara.ts:579-586`), (b) which roles may write it (tara writers are Sahib and Menecer, finance writers Sahib and
  Mühasib), (c) the R-01 check on a deposit paid back, (d) how the kassa journal names the row. Defaults: (a) one person
  field «Qəbul edən» / «Ödəyən» from the people with that kassa permission, shown when a deposit is typed; (b) the
  deposit field only for a role that writes finance (Menecer writes the receipt without it, as I-24 for the money
  toggles); (c) the backend's R-01 refusal; (d) «Tara depoziti — {TA-id} · {party}» with the receipt number. All of it
  is an API need under BR-50; the mock books it like a kassa operation.

## Conflicts found

- The vault still lists «depozit» as not built and has no deposit field in the spec (3.07:248, «Qurulmayan»); Q460 a
  asks for it as money. BR-50 carries it; nothing in the vault says how the kassa row looks (Q-BW3-4).
- `docs/inventory/drafts/finance-income-tara-fc2.md` T-11, T-14, T-17, B-6, B-16 and the B11d2 inventory
  (`docs/inventory/materials-tara-receipt-money.md` I-11, I-12, I-18, I-1 text) and the journal inventory
  (`docs/inventory/materials-tara-journal.md:38` I-16 satış branch) describe the removed behaviour: mark them
  `deferred (Q453 b)` / reworded in the closeout of BW3.
- Q383 (`MORNING_QUESTIONS.md:1746-1755`) used the automatic tara expense as its example; the question still applies to
  hand-linked load expenses.
