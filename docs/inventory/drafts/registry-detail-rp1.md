# Inventory: registry party detail - «Mənbə», landowner «Kateqoriya», «Əlaqəli qeydlər — canlı» (S3 RP1)

Status: draft (built 2026-11-15 session 32; owner Q141 b, Q142 a, Q143 a)
Scope: group RP (registry parties), slice RP1, audit AR-09 (`docs/inventory/drafts/A4-group-b-open-2026-11-15.md:27`).
The party detail modal gets the rows the prototype has after «Qeyd» and the live related-records block. The figures come
from the backend (AN-3 related-records summary per party and farm); the mock computes them from its finance ledger. Not
here: the detail frame, title, × and the balance row (gated in `docs/inventory/registry-party-r1.md`), the «Bütün bağlar»
detail (RP3), the delete dialog (RP2).
Logic source: `wiki/prototype/Registry Parties Logic.md` §3, `wiki/prototype/Registry Logic.md` §6; prototype code
P:9829-9854 (rows and relations), markup P:4189-4212.
Live (`scripts/parity/registry-parties-g/proto-run.mjs`, owner data, Sahib, Quba Bağı, `out/proto-1280.txt`,
`out/proto-390.txt`): every customer, supplier and landowner of Quba opened. Bakı Marketləri ASC «Satışlar 1 qeyd · 1 ₼ /
Açıq nisyə yoxdur / Alınan ödənişlər 1 qeyd · 52 400 ₼»; Şərab Zavodu №2 «4 qeyd · 149,50 ₼ / yoxdur / 1 qeyd · 1 ₼»;
Fermer dostu «1 qeyd · 3 000 ₼ / yoxdur / qeyd yoxdur»; AgroKimya MMC «Anbar alışları 1 qeyd · 250 ₼ / Məsrəf / Sərmayə 3
qeyd · 390 ₼ / Verilən ödənişlər 4 qeyd · 6 490 ₼»; Box Pak MMC «qeyd yoxdur / 2 qeyd · 101 ₼ / 1 qeyd · 10 ₼»; Test (no
records) three «qeyd yoxdur»; landowner dsfersefewdfw (first live run of a landowner detail): «Tip Torpaq sahibi», «Bağ»,
«Kateqoriya —», «Mənbə istifadəçi əlavəsi», the supplier relation lines, all «qeyd yoxdur». Every party shows «Mənbə
istifadəçi əlavəsi» (owner data is migrated, `userPartyMig:1`). Card 880 wide at 1280. The owner data has no open credit
(«Açıq nisyə yoxdur» on all six customers): the «{fmt}» branch is code read (P:9847), reached in the app with a mock
credit sale.
App today (code read, `src/features/registry/components/PartyDetailDialog.tsx:72-97`): rows end at «Qeyd» + «Balans —
canlı»; no «Mənbə», no landowner «Kateqoriya», no related records (comment cites AN-3).
Gate: docs/inventory/gates/registry-parties-rp.md
API: AN-3 (related-records summary: shape to be written into `docs/API_NEEDS.md` with this slice).

## Elements

The element cell holds the element and what the app will show. Draft: a `built` row names the file the slice changes
(its current line); the ref is re-read after the build.

| id   | element                                                                                                                                                                                                                                                    | prototype                                           | status   | ref                                                                                                                        |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------- |
| I-1  | Landowner row «Kateqoriya» after «Bağ», value «—» (the landowner form has no category field, so it is always «—»); customers keep «Növ», suppliers «Kateqoriya»                                                                                            | P:9837 `isCust?'Növ':'Kateqoriya'`, `u0.nov` or «—» | deferred | Q141                                                                                                                       |
| I-2  | Row «Mənbə» after «Qeyd»: «istifadəçi əlavəsi» for every party (base rows are pre-migration only, n-a in the app)                                                                                                                                          | P:9840                                              | deferred | Q142                                                                                                                       |
| I-3  | Block after the balance row: top border #f1f5f9, margin-top 12, padding-top 10; caption «Əlaqəli qeydlər — canlı» 10.5px / 700 #94a3b8 upper case, letter-spacing .06em, margin-bottom 4                                                                   | P:4202-4204                                         | built    | src/features/registry/components/PartyDetailDialog.tsx:61                                                                  |
| I-4  | Relation rows: flex gap 14, padding 6px 0, no divider; key 130px 12px / 600 #64748b; value 13px #334155 line 1.5                                                                                                                                           | P:4205-4210                                         | built    | src/features/registry/components/PartyDetailDialog.tsx:70                                                                  |
| I-5  | Customer «Satışlar»: «{n} qeyd · {fmt sum}» of the party's sale rows (paid and on credit), else «qeyd yoxdur»                                                                                                                                              | P:9843, P:9846                                      | built    | src/features/registry/components/PartyDetailDialog.tsx:57 (labels :31-35)                                                  |
| I-6  | Customer «Açıq nisyə»: `fmt` of the open credit when > 0.004, else «yoxdur»                                                                                                                                                                                | P:9844, P:9847                                      | built    | src/features/registry/components/PartyDetailDialog.tsx:50 (open credit > 0 → `formatMoney`, else «yoxdur»)                 |
| I-7  | Customer «Alınan ödənişlər»: «{n} qeyd · {fmt sum}» of incoming payments, else «qeyd yoxdur»                                                                                                                                                               | P:9845, P:9848                                      | built    | src/features/registry/components/PartyDetailDialog.tsx:57                                                                  |
| I-8  | Supplier and landowner «Anbar alışları»: «{n} qeyd · {fmt sum of the purchase amounts}» of live purchases, else «qeyd yoxdur»                                                                                                                              | P:9849, P:9852                                      | built    | src/features/registry/components/PartyDetailDialog.tsx:33 (supplier and landowner lines), :57                              |
| I-9  | Supplier and landowner «Məsrəf / Sərmayə»: expense and capex rows with the party, same format                                                                                                                                                              | P:9850, P:9853                                      | built    | src/features/registry/components/PartyDetailDialog.tsx:57                                                                  |
| I-10 | Supplier and landowner «Verilən ödənişlər»: outgoing payments, same format                                                                                                                                                                                 | P:9851, P:9854                                      | built    | src/features/registry/components/PartyDetailDialog.tsx:57                                                                  |
| I-11 | Amount format: `fmt` («149,50 ₼», «1 350 ₼», «120 091 ₼»), the app's `formatMoney` from qepik                                                                                                                                                              | P:9846 (`this.fmt`)                                 | built    | src/features/registry/components/PartyDetailDialog.tsx:57 (`formatMoney` of qepik)                                         |
| I-12 | Which records count: the party itself (its id, its own farm). The prototype filters by name with the active farm filter and reads «Açıq nisyə» by name over every farm (P:9844 `nisyeByParty[nm0]`, no farm)                                               | P:9843-9845, P:9849-9851                            | built    | src/mocks/handlers/parties.ts:87 (owner Q143 a: party id + its own farm; the backend rule is AN-3)                         |
| I-13 | Figures from the backend: one read per opened detail `GET /v1/parties/{id}/summary?farmId=` (AN-3); schema in `src/features/registry/schemas.ts`, the frontend only formats                                                                                | P:9843-9854 (computed live in the prototype)        | built    | src/features/registry/api/partiesApi.ts:42 (AN-3 filed with the shape; schema src/features/registry/schemas.ts:41)         |
| I-14 | Mock summary: sale rows = live INCOME events of the party; open credit = the open remainder of its SALE items after payments (`allocate`); payments = live receipts by direction; purchases = live purchases; expenses = live EXPENSE + CAPEX events       | P:9843-9854                                         | built    | src/mocks/handlers/parties.ts:87                                                                                           |
| I-15 | While the summary loads: the caption and three rows with a skeleton value (the modal height does not jump); an error: the block shows the shared inline error with «Yenidən cəhd et» (app-only states; the prototype computes synchronously)               | P:4202                                              | built    | src/features/registry/components/PartyDetailDialog.tsx:49 (skeleton), :66 (inline error + retry)                           |
| I-16 | Fresh on open: the detail reads the summary each time it opens (a finance write since the last open shows)                                                                                                                                                 | P:9829 (computed at each render)                    | built    | src/features/registry/components/PartyDetailDialog.tsx:46 (`staleTime: 0`, the block mounts with each open)                |
| I-17 | Read-only role (baxis@ Viewer) and Mühasib: the same rows and block; buttons as today                                                                                                                                                                      | P:4213, P:9921-9923                                 | built    | src/features/registry/components/PartyDetailDialog.tsx:101                                                                 |
| I-18 | 390: the block wraps inside the 350 card, no horizontal scroll                                                                                                                                                                                             | P:4184                                              | built    | src/features/registry/components/PartyDetailDialog.tsx:70                                                                  |
| I-19 | Texts in `az.json` and `en.json` (caption, six labels, «qeyd yoxdur», «yoxdur», «{n} qeyd · {sum}», «Mənbə», «istifadəçi əlavəsi»); `npm run i18n:check`                                                                                                   | P:4204, P:9840-9854                                 | built    | src/shared/i18n/locales/az.json:250                                                                                        |
| I-20 | Seed reach: a customer with an open credit sale (Bakı Marketləri ASC on Quba: OWED income exists, `src/mocks/finance.ts:429`) shows «Açıq nisyə {fmt}»; a supplier with a purchase, expense and payment; a party with no records shows three «qeyd yoxdur» | P:9847                                              | built    | src/mocks/finance.ts:450 (GS-002, the owed sale of Aaf Meyvə MMC; the dev seed pays 200 ₼ of it, open credit 1 300 ₼ live) |
| I-21 | Detail «Sil» text #dc2626 on white with border #fecaca (the shared outline variant's #b91c1c is overridden here only)                                                                                                                                      | P:4214                                              | built    | src/features/registry/components/PartyDetailDialog.tsx:108                                                                 |

## Behaviour table (tests red first)

| input / state                                               | expected                                                                                   | source                        |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ----------------------------- |
| customer with 2 sales (one owed) + 1 incoming payment       | «Satışlar 2 qeyd · {sum}», «Açıq nisyə {remaining}», «Alınan ödənişlər 1 qeyd · {sum}»     | P:9846-9848                   |
| customer with no records                                    | «qeyd yoxdur», «yoxdur», «qeyd yoxdur»                                                     | P:9846-9848                   |
| owed sale fully paid                                        | «Açıq nisyə yoxdur»                                                                        | P:9847 (> 0.004)              |
| voided sale / voided payment                                | not counted                                                                                | P:9831 `finAct` (active rows) |
| supplier with purchase + expense + capex + outgoing payment | «Anbar alışları 1 qeyd · …», «Məsrəf / Sərmayə 2 qeyd · …», «Verilən ödənişlər 1 qeyd · …» | P:9852-9854                   |
| landowner                                                   | supplier lines; «Kateqoriya —» (Q141)                                                      | P:9837, P:9849                |
| summary loading                                             | caption + skeleton rows                                                                    | app                           |
| summary 500                                                 | inline error + retry; rows above stay                                                      | app                           |
| open, record a payment in Maliyyə, open again               | the new count                                                                              | P:9829                        |
| Viewer                                                      | block shown, no buttons                                                                    | P:4213                        |

## Own live run (2026-11-15, `scripts/parity/registry-parties-g/app-run.mjs 1280|390 sahib@shoomla.az D`)

`out/app-rp1-1280.txt`, `out/app-rp1-390.txt`: every party of Quba in the three lists. Card 880 (1280) / 350 (390), no
horizontal scroll. Caption `10.5px/700/rgb(148,163,184)/0.63px/uppercase`, block `rgb(241,245,249)/12px/10px` (=
prototype). Bakı Marketləri ASC «2 qeyd · 1 140 ₼ / yoxdur / 1 qeyd · 300 ₼» (dev seed receipt ÖD-002), Aaf Meyvə MMC
«1 qeyd · 1 500 ₼ / 1 300 ₼ / 1 qeyd · 200 ₼», AgroKimya MMC «1 qeyd · 260 ₼ / qeyd yoxdur / 1 qeyd · 10 ₼» (the void
receipt not counted), Box Pak MMC «qeyd yoxdur / 1 qeyd · 1 200 ₼ / qeyd yoxdur», Quba Bələdiyyəsi three «qeyd yoxdur»,
no «Kateqoriya». Known: the caption reads «ƏLAQƏLİ» (the app's `lang="az"` upper-cases i to İ, the correct Azerbaijani
letter); the prototype prints «ƏLAQƏLI» (no `lang`). Yara Azerbaijan shows «— hərəkət yoxdur» next to «Məsrəf / Sərmayə 1
qeyd · 600 ₼» (an owed expense): the static fixture balance, fixed by RP2 I-13.

## Live check plan (own run, 1280 / 390)

App script `scripts/parity/registry-parties-g/app-run.mjs` (to write with the build): the same dump as the prototype
script for sahib@ on Quba (every party of the three lists), card box, block style; then 390.
