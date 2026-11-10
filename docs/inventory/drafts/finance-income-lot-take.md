# Inventory: finance - «Yeni gəlir» sale lot block «Lotdan götür» (S3 B8a, audit D-1, plan 17r-4)

Status: draft
Gate: not yet
Prototype: P:5790-5840 (lot block markup), P:15567-15626 (lot logic, gate `giLotOk`), P:15674-15675 (clears), P:15704
(save `lotTake`). Map: `wiki/prototype/Finance Income Drawer Logic.md` §5, `Finance Lots Logic.md` §6.1. Live:
`scripts/parity/s3-b8/proto.mjs` (owner data `agri-data-2026-11-03.json`, Quba Bağı, 1280, 2026-11-11). API: AN-111
(`lotTake`), AN-122 (sale preview with lots).

Live owner data, «Yeni gəlir», Quba Bağı:

- Fuji (grown, own open lot LT-001 800 kq): amber hint «Bu sortdan 1 AÇIQ saxlama lotu var (LT-001). Məhsul lotdadırsa
  «Lotdan götür»ü açın — maya lotdan gəlsin, qalıq lotdan düşsün. Açmasanız satış lota TOXUNMUR (bağdan birbaşa
  satış).» + switch «Lotdan götür (saxlama lotu) — maya lotdan gəlir, qalıq lotdan düşür (R-43)». On with no quantity:
  one line, select «— lot seç» / «LT-001 · 13.08.2026 · Quba Soyuducu MMC — kənar · Fuji qalıq 800 kq» on LT-001, kq
  empty, «qalıq: 800 kq», «Lot sətri», help text. Quantity 50, on: lot kq empty; lot kq 20 → blue «Bölgü: lotdan 20 kq +
  anbardan (bağdan birbaşa) 30 kq — …»; 60 → «Lotlardan götürülən cəm 60 kq satış miqdarından (50 kq) ÇOXDUR — lot
  hissəsi miqdara sığmalıdır (R-43).»; 999999 → also «Bu lotda bu sortdan bu qədər qalıq yoxdur (R-43 — mənfi qalıq
  yaranmır).»; «2.5» → «Bölgü: lotdan 2.5 kq + anbardan … 47.5 kq». With lots on, the stock line amber reads «Anbar
  (lotsuz) hissəsi {rest} kq bu sezonun qalığından {n} kq ÇOXDUR …» or «Lot daxil bu satışla sezonda satılan cəmi
  yığımdan {n} kq ÇOXDUR (yığım qalığı {r} kq) …».
- Golden (grown, open purchase lot LT-008): «Bu sort bağda əkilir, amma açıq ALIŞ lotu da var (LT-008). Satılan məhsul
  haradandır? Seçim məcburidir: maya və qalıq buna görə hesablanır.» + segment «Öz yığımı» / «Lotdan»; no switch.
- QA-Aport (not grown, purchase lot LT-007 50 kq): «»QA-Aport» bu bağda əkilmir — satış yalnız alış lotundan götürülür.
  Maya = alış qiyməti + lot xərcləri.», the lot rows shown at once (no switch), no stock line; quantity 50 prefills the
  lot kq 50; lot 20 → «Bu sort bağda əkilmir — bütün miqdar lotdan götürülməlidir: lotlarda 20 kq, satış 50 kq. …».

## Behaviour table and status

| id   | element (input → prototype result)                                                                                                                                                                                    | prototype                                 | status | reference | note                                                     |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- | ------ | --------- | -------------------------------------------------------- |
| I-1  | sale + sort with an open lot of the sort (not forced): amber hint naming the lots, while the block is off                                                                                                             | P:5790-5838, P:15566-15625, live Fuji B0  | todo   | -         |                                                          |
| I-2  | switch «Lotdan götür (saxlama lotu) — …(R-43)» 34 × 20, #16a34a on / #cbd5e1 off                                                                                                                                      | P:5790-5838                               | todo   | -         |                                                          |
| I-3  | switch on: one lot line on the first open lot, kq = min(sale qty, remainder) (empty when the qty is empty)                                                                                                            | P:5790-5838, P:15566-15625, live B1 / B2  | todo   | -         |                                                          |
| I-4  | lot select «— lot seç» + «{LT} · {dd.mm.yyyy} · {place} · {sort} qalıq {rem} kq»; place «{farm} — öz» / «{party} — kənar»                                                                                             | P:5790-5838, P:15566-15625, live          | todo   | -         | lots of this farm, product and sort, open, remainder > 0 |
| I-5  | picking a lot with an empty kq fills min(rest of the sale, remainder)                                                                                                                                                 | P:15566-15625                             | todo   | -         |                                                          |
| I-6  | «qalıq: {rem} kq» per line; × removes the line                                                                                                                                                                        | P:5790-5838                               | todo   | -         |                                                          |
| I-7  | «Lot sətri» adds an empty line                                                                                                                                                                                        | P:5790-5838                               | todo   | -         |                                                          |
| I-8  | line kq over its remainder: «Bu lotda bu sortdan bu qədər qalıq yoxdur (R-43 — mənfi qalıq yaranmır).»                                                                                                                | P:5790-5838, P:15566-15625, live 999999   | todo   | -         |                                                          |
| I-9  | Σ lot kq > sale qty: «Lotlardan götürülən cəm {sum} kq satış miqdarından ({qty} kq) ÇOXDUR — …»                                                                                                                       | P:5790-5838, P:15566-15625, live 60       | todo   | -         |                                                          |
| I-10 | optional case, Σ < qty: blue «Bölgü: lotdan {sum} kq + anbardan (bağdan birbaşa) {rest} kq — …»                                                                                                                       | P:5790-5838, P:15566-15625, live 20 / 2.5 | todo   | -         |                                                          |
| I-11 | help text 10.5px #94a3b8 under the lines                                                                                                                                                                              | P:5790-5838                               | todo   | -         |                                                          |
| I-12 | forced choice (grown sort and an open purchase lot): text + «Öz yığımı» / «Lotdan» (min-height 44); none picked blocks the save; «Öz yığımı» clears the lots; «Lotdan» turns the lines on with the first purchase lot | P:5790-5838, P:15566-15625, live Golden   | todo   | -         |                                                          |
| I-13 | forced lot (sort not grown, open purchase lot): violet text, lines at once, no switch, no stock line                                                                                                                  | P:5790-5838, P:15566-15625, live QA-Aport | todo   | -         |                                                          |
| I-14 | forced lot, Σ < qty: «Bu sort bağda əkilmir — bütün miqdar lotdan götürülməlidir: lotlarda {sum} kq, satış {qty} kq. …»                                                                                               | P:5790-5838, P:15566-15625, live 20       | todo   | -         |                                                          |
| I-15 | save gate: on → lines > 0, no lot twice, every line a lot and 0 < kq ≤ remainder, Σ ≤ qty, forced Σ ≥ qty                                                                                                             | P:15566-15625, P:15654                    | todo   | -         |                                                          |
| I-16 | save sends `lotTake: [{lotId, varietyId, quantityGram}]`                                                                                                                                                              | P:15704                                   | todo   | -         | AN-111                                                   |
| I-17 | stock line amber with lots: «Anbar (lotsuz) hissəsi …» / «Lot daxil bu satışla …»                                                                                                                                     | P:5781-5789, P:15526-15535, live          | todo   | -         | AN-122 (backend figures)                                 |
| I-18 | changing the orchard or the sort clears the block                                                                                                                                                                     | P:15674-15675                             | todo   | -         |                                                          |
| I-19 | the lot remainder drops by the sale (lot card, list, next sale)                                                                                                                                                       | P:12285-12287                             | todo   | -         | AN-111 mock                                              |
| I-20 | backend refuses a take over the remainder / a closed lot / another farm (R-43)                                                                                                                                        | P:15566-15625 (R-43)                      | todo   | -         | mock 422                                                 |

## Status

Draft (2026-11-11): rows from the maps (§6.1 gives ranges, not per-element lines) and the live run.
