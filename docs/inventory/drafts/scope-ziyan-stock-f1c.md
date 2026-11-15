# Inventory: Ziyan journal and materials stock reads follow the user's orchards (mock scope, S3 F1c) + G-16

Status: draft
Scope: group F1 follow-ups, slice F1c (`findings.md` 2026-11-15 «mock scope of the Ziyan and stock screens»): the mock
answers of the Ziyan journal and the materials / stock reads cover the orchards the user holds (`user.farms`, as
`orchardsOf` in `src/mocks/handlers/exports.ts:96` and the journal / land reads), not the fixed `FARMS` list (Quba,
Şamaxı). Mock-only: the backend scopes by the user (AN-92 / AN-117); no frontend formula. Plus the cheap nit gate
fieldwork-b19-b20 G-16 (kvartal file «Cərgə» blank for 0 rows).
Prototype: n-a for the scope itself (one owner, one tenant; the owner data has no other user); `orchardsOf` rule =
«Bütün bağlar» reads every orchard the user holds (owner Q47 b, OQ-2 c view only).
Live before (`scripts/parity/s3-f1/scope-app.mjs`, `out/scope-app-before-1280.txt`):

- sahib@ Quba: write-offs 3 rows; «Bütün bağlar» 4 rows / 6 800 (f1 + f2); stock 19 rows over Quba + Şamaxı.
- sezon@ (Owner of Sezon Bağı f4, Böyük Bağ f5), f4: write-offs 0, stock / batches / disposals / field 0 rows, because
  `farmsOf` filters `FARMS`, which has no f4 / f5.
- teskilat@ («Bütün bağlar» over f4 + f5 only): write-offs 4 rows / 6 800 and stock 19 rows of Quba + Şamaxı: another
  organisation's rows (wrong scope).
- sezonbaxis@ (Viewer of f4 / f5): as sezon@.
  Gate: docs/inventory/gates/followups-f1.md
  API: none new (scope rule exists: AN-92, AN-117).

## Elements

| id  | element                                                                                                                                                                                                                                                                                      | expected                                                                             | status |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ------ |
| I-1 | `GET /finance/write-offs` (src/mocks/handlers/finance.ts:4990): orchards = the asked one if held, else 403; none asked = every held orchard                                                                                                                                                  | sezon@ f4 / f5 rows; teskilat@ «Bütün bağlar» only f4 + f5 rows; sahib@ unchanged    | todo   |
| I-2 | write-off preview / create / value / delete (finance.ts:5435, :5500, :5610, :5630) on a held orchard outside `FARMS`                                                                                                                                                                         | same scope as I-1: a write on f4 by sezon@ is accepted (it is denied or empty today) | todo   |
| I-3 | materials `farmsOf` (src/mocks/handlers/materials.ts:114) = the user's orchards: stock :600, field :618, field records :690, machines :825, stock-summary :846, batches :879, disposals :907                                                                                                 | sezon@ f4 / f5 reads; teskilat@ no Quba / Şamaxı rows                                | todo   |
| I-4 | Taralar reads (src/mocks/handlers/tara.ts:15 imports the same `farmsOf`)                                                                                                                                                                                                                     | same scope; tara tests stay green                                                    | todo   |
| I-5 | orchard outside the user's scope asked (`farmId=f1` as sezon@)                                                                                                                                                                                                                               | 403 `FORBIDDEN_SCOPE` (finance) / the materials rule as today                        | todo   |
| I-6 | seed: f4 / f5 have no write-off and no stock rows, so I-1 .. I-3 show nothing new. Seed S-1: one stock batch on Sezon Bağı f4 and one Ziyan row on Böyük Bağ f5 that changes no tree count (a material write-off, not a tree loss), checked against the f4 / f5 KPI and capacity tests first | sezon@ sees them; teskilat@ «Bütün bağlar» sees them; sahib@ does not                | todo   |
| I-7 | the other finance reads still use the `FARMS` list (`farmsOf` finance.ts:76, 35 call sites: maya, cash, expenses …)                                                                                                                                                                          | not in this slice: Q139                                                              | q      |
| I-8 | G-16: kvartal file «Cərgə» for a kvartal with 0 rows, src/mocks/handlers/land.ts:355 `String(parcel.rowCount)`                                                                                                                                                                               | blank, as the prototype `kv.rows \|\| ''` (P:14256)                                  | todo   |
| I-9 | the screens: Ziyan journal empty state / rows and the stock table for sezon@ on f4 and teskilat@ «Bütün bağlar» at 1280 / 390                                                                                                                                                                | rows from I-6, no horizontal scroll, the screens' layout unchanged                   | todo   |

## Behaviour table (tests red first)

| user / orchard                   | expected                                      | source     |
| -------------------------------- | --------------------------------------------- | ---------- |
| sezon@, Böyük Bağ f5, Ziyan      | the seeded f5 write-off row                   | I-1, I-6   |
| sezon@, Sezon Bağı f4, stock     | the seeded f4 batch                           | I-3, I-6   |
| teskilat@, «Bütün bağlar», Ziyan | only f4 / f5 rows (no 6 800 of Quba / Şamaxı) | I-1        |
| teskilat@, «Bütün bağlar», stock | only f4 / f5 rows                             | I-3        |
| sahib@, Quba / «Bütün bağlar»    | unchanged (3 rows; 4 rows / 6 800; stock 19)  | regression |
| sezon@ asks f1                   | 403 / empty per I-5                           | I-5        |
| kvartal file, a 0-row kvartal    | «Cərgə» blank                                 | P:14256    |

## Live check plan (own run, 1280 / 390)

`node scripts/parity/s3-f1/scope-app.mjs 1280` and `390` after the change (`out/scope-app-after-*.txt`) plus the Ziyan
and stock screens' row boxes for sezon@ / teskilat@.
