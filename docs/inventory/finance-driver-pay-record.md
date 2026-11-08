# Inventory: finance - the driver-pay record and the crew party in the Məsrəf list

Status: complete
Prototype: P:15184 (`_cDrvCalc`), P:15196-15200 (the driver record), P:14185 and P:15190 (the crew party), P:8216-8222
(list row), P:16045-16078 (record detail)
Gate: docs/inventory/gates/finance-driver-pay-record.md

Scope (A3-rest rows from the wage detail gate G-6 and the Maya wage gate R2-3): a completed line with a paid driver books
its own Məsrəf record (party the driver); it is listed, opens its record detail, and the Maya row links to it. A crew
wage row names its crew like the prototype. All texts are the backend's (AN-152). Not here: the driver as a payable
party in the balances, the void of an auto wage record (both `task_plan.md`).

Logic source: `wiki/prototype/Finance Expenses Logic.md`, `wiki/prototype/Finance Record Detail Logic.md`,
`wiki/prototype/Field Work Complete Pay Logic.md`.

| id  | element                                                                                                                                                  | prototype                  | status   | ref                                  | gap                                                                                                     |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- | -------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| I-1 | The driver-pay record is a Məsrəf row: doc, date, «Əmək», party the driver, «{kvartal}: {fmt} · qeyd: Avto — sürücü haqqı: {calc} · {Sİ} ({task})», owed | P:15196-15200, P:8216-8222 | built    | src/mocks/handlers/finance.ts:1489   | wage detail gate G-6: not in the lists                                                                  |
| I-2 | The note's calc: hourly «{h} motor-saat × {rate} ₼/saat» (raw hours), daily «günəmuzd {rate} ₼/gün ({dmy})»                                              | P:15184                    | built    | src/mocks/handlers/finance.ts:1263   |                                                                                                         |
| I-3 | Its record detail: the note, the author, the date block, the line's crew in the labour box                                                               | P:16054-16090              | built    | src/mocks/handlers/finance.ts:3046   |                                                                                                         |
| I-4 | The Maya Xərc-izahat row of the driver record opens that detail («Tam qeydə bax»)                                                                        | P:12557, P:3252            | built    | src/mocks/handlers/finance.ts:2127   | Maya wage gate R2-2: no link                                                                            |
| I-5 | A crew wage row's party is the crew text «{A} {n} nəfər» / «{A} + {B} · {n} nəfər» (the list, the row «Ödə» title)                                       | P:14185, P:15190           | built    | src/mocks/handlers/finance.ts:1463   | Maya wage gate R2-3: the first category only                                                            |
| I-6 | The driver record is owed («veriləcək», QALIQ its amount) until a payment names it                                                                       | P:15199                    | built    | src/mocks/handlers/finance.ts:1328   | gate G-1: it showed settled                                                                             |
| I-7 | Its own MS number after the crew record's; its author who completed the line; «Tapşırıq verən» the assigner picked at completion (also on the crew row)  | P:15189, P:15196-15198     | built    | src/mocks/handlers/fieldWork.ts:1198 | gate G-2 (same number), G-5 (no author), G-3 (the responsible person; finance.ts:1489)                  |
| I-8 | Its row «Ödə» («Borcu ödə»), its place in «Ödəniləsilər» and the driver as a party in the «Veriləcəklər» strip                                           | P:1860, P:15199            | api-need | AN-152                               | gate G-6: needs the driver as a balance party; the app keeps the row in «Bütün məsrəflər» without «Ödə» |
| I-9 | «Ləğv et» on an automatic wage / driver record                                                                                                           | P:16267-16319              | deferred | Q68                                  | gate G-6: the app refuses to void automatic rows (an earlier choice), the prototype voids them directly |

## Behaviour table

| row          | input / action                                                          | prototype result                                                                                                                           | P:line                    | test                                     |
| ------------ | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------- | ---------------------------------------- |
| for I-1, I-2 | Məsrəf list, the hourly driver of Sİ-007 (prototype MS-072, MS-083)     | «MS-060 · Elnur Məmmədov · Alma bağı · 1-ci kvartal: 52 ₼ · qeyd: Avto — sürücü haqqı: 6.5 motor-saat × 8 ₼/saat · Sİ-007 (Məhsul yığımı)» | P:15184, P:15198          | Məsrəf: the driver-pay record is a row … |
| for I-3      | its «ətraflı bax»                                                       | note, «TARİXİ DÜZƏLT», the crew lines                                                                                                      | P:16061, P:16078, P:16090 | same                                     |
| for I-4      | Maya › Xərc-izahat › that row › «Tam qeydə bax»                         | the record detail                                                                                                                          | P:12557                   | same (eventId)                           |
| for I-5      | a crew of two categories (Sİ-009)                                       | «Həmyəlidən gələnlər + Göylərdən · 5 nəfər»                                                                                                | P:14185                   | same                                     |
| for I-6      | the seed driver record MS-060                                           | state «veriləcək», remaining 52 ₼                                                                                                          | P:15199                   | driver-pay record round 1: …             |
| for I-7      | Sİ-011 completed by the Menecer with an assigner, a driver and rows 1-5 | two numbers, the driver row «cərgə 1-5», author «Tural Quliyev», «Tapşırıq verən» the assigner                                             | P:15189, P:15196-15198    | same                                     |

Tests: `src/test/finance.test.tsx` «Məsrəf: the driver-pay record is a row …», red before the code 2026-11-08; the list
totals and paging tests carry the new row (year total 4 381,50 ₼; MS-005 on the second page; «Həmyəlidən gələnlər 2 nəfər»). Round 1: «driver-pay record round 1» (red before). Owner Q67 (naming the monthly group in the party). Nit G-8: no «Borcu ödə» hover title on any Məsrəf row «Ödə» (before this slice). Round 2 closeout: a system user picked as «Tapşırıq verən» / «Ödəyən» keeps the name (gate G-9). Later fix 2026-11-08 (gate G-8, nit): a Məsrəf row «Ödə» has the hover title «Borcu ödə» (`PayButton` look «row», test in «Məsrəf roles: …», red before).
