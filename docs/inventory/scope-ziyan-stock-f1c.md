# Inventory: Ziyan journal and materials stock reads follow the user's orchards (mock scope, S3 F1c) + G-16

Status: complete
Scope: group F1 follow-ups, slice F1c (`findings.md` 2026-11-15 «mock scope of the Ziyan and stock screens»): the mock
answers of the Ziyan journal and the materials / stock reads cover the orchards the user holds (`user.farms`, as the
export files' former `orchardsOf` and the journal / land reads; the one rule is now `heldFarmsOf`,
`src/mocks/session.ts:51`), not the fixed `FARMS` list (Quba, Şamaxı). Mock-only: the backend scopes by the user (AN-92 / AN-117); no frontend formula. Plus the cheap nit gate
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

Gate: docs/inventory/gates/followups-f1.md (one group gate)
API: none new (scope rule exists: AN-92, AN-117).

## Elements

The element cell holds the element and what the app shows (the former «expected» column). Prototype: one tenant, one
owner, so the scope rule is `farmMatch` (P:8364: «Bütün bağlar» or the selected orchard); the app's «every orchard the
user holds» is the owner's Q47 b.

| id  | element                                                                                                                                                                                                                                                                                                                                                                                                                                                | prototype                                                | status   | ref                                                                                                                                                                                      |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I-1 | `GET /finance/write-offs`: orchards = the asked one if held, else 403; none asked = every held orchard. sezon@ sees the f4 / f5 rows; teskilat@ «Bütün bağlar» only f4 + f5 rows; sahib@ unchanged                                                                                                                                                                                                                                                     | P:13739 (Ziyan rows), P:8364 (scope)                     | built    | src/mocks/handlers/finance.ts:4974 (`heldFarmsOf` in the list handler :4971); the rule src/mocks/session.ts:51                                                                           |
| I-2 | write-off preview / create / value / delete on a held orchard outside `FARMS`: the same scope as I-1, a write on f4 by sezon@ is accepted (it was denied or empty before)                                                                                                                                                                                                                                                                              | P:6782 (Ziyan value modal), P:8364                       | built    | src/mocks/handlers/finance.ts:5422 (preview, handler :5416), :5489 (create, :5481), :5594 (value, :5591), :5614 (delete, :5611)                                                          |
| I-3 | materials `farmsOf` = the user's orchards: stock, field, field records, machines, stock-summary, batches, disposals. sezon@ reads f4 / f5; teskilat@ no Quba / Şamaxı rows                                                                                                                                                                                                                                                                             | P:7521 (`matVisible` by `farmMatch`), P:11064 (machines) | built    | src/mocks/handlers/materials.ts:115 (`farmsOf`, `heldFarmsOf` :116); callers stock :598, field :615, field records :689, machines :824, stock-summary :845, batches :878, disposals :906 |
| I-4 | Taralar reads (import the same `farmsOf`): the same scope; tara tests stay green                                                                                                                                                                                                                                                                                                                                                                       | P:8364                                                   | built    | src/mocks/handlers/tara.ts:15                                                                                                                                                            |
| I-5 | orchard outside the user's scope asked (`farmId=f1` as sezon@): 403 `FORBIDDEN_SCOPE` on Ziyan, an empty list on materials                                                                                                                                                                                                                                                                                                                             | P:8364 (one tenant: no orchard outside the scope)        | built    | src/mocks/handlers/finance.ts:83 (`outOfScope`); materials src/mocks/handlers/materials.ts:116 (null scope gives an empty list)                                                          |
| I-6 | seed S-1 (stock only): the material «Karbamid» `mat-f4-urea` and an unpriced stocktake batch `bt-f4-1` (50 kq) on Sezon Bağı f4, no purchase, so no `MA-` number or finance record moves. No Ziyan seed: there is no f5 write-off; Sezon Bağı already holds the tree loss `ls-s2-1` (120 Fuji trees, 10.06.2026), which the Ziyan journal lists. Live: sezon@ and teskilat@ «Bütün bağlar» see the f4 batch and the tree-loss row; sahib@ sees neither | P:13739 (Ziyan rows), P:8048 («Anbarda» state)           | built    | src/mocks/materials.ts:331 (batch `bt-f4-1`; material :103); tree loss src/mocks/plantings.ts:215; live `scripts/parity/gate-followups-f1/out/roles-1280.txt`                            |
| I-7 | the other finance reads still use the `FARMS` list (`farmsOf` finance.ts:76, 35 call sites: maya, cash, expenses …): not in this slice                                                                                                                                                                                                                                                                                                                 | P:8364                                                   | deferred | Q139 (owner answered a: a later slice); src/mocks/handlers/finance.ts:76                                                                                                                 |
| I-8 | G-16: kvartal file «Cərgə» for a kvartal with 0 rows: blank, as the prototype `kv.rows` or an empty text                                                                                                                                                                                                                                                                                                                                               | P:14256                                                  | built    | src/mocks/handlers/land.ts:356 (:355 is its comment)                                                                                                                                     |
| I-9 | the screens: Ziyan journal empty state / rows and the stock table for sezon@ on f4 / f5 and teskilat@ «Bütün bağlar» at 1280 / 390: rows from I-6, no horizontal scroll, the screens' layout unchanged                                                                                                                                                                                                                                                 | P:13776 (Ziyan empty text), P:8048                       | built    | src/features/finance/components/WriteOffsView.tsx:246 (empty state); live `scripts/parity/gate-followups-f1/out/roles-1280.txt`, `out/roles-390.txt`                                     |

## Behaviour table (tests red first)

| user / orchard                   | expected                                                                                            | source                                                                   |
| -------------------------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| sezon@, Böyük Bağ f5, Ziyan      | the empty state «Hələ ziyan qeydi yoxdur. …» (f5 has no write-off and no tree loss)                 | I-1, I-6, P:13776, `scripts/parity/gate-followups-f1/out/roles-1280.txt` |
| sezon@, Sezon Bağı f4, Ziyan     | 1 row, the existing tree loss «Fuji — Alma bağı · 1-ci kvartal · cərgə 13–16», 120 ağac, 10.06.2026 | I-1, I-6, `out/roles-1280.txt`                                           |
| sezon@, Sezon Bağı f4, stock     | the seeded f4 batch («Karbamid 1 yer 50 kq», 1 unpriced batch)                                      | I-3, I-6, `out/roles-1280.txt`                                           |
| teskilat@, «Bütün bağlar», Ziyan | only f4 / f5 rows (no 6 800 of Quba / Şamaxı)                                                       | I-1                                                                      |
| teskilat@, «Bütün bağlar», stock | only f4 / f5 rows                                                                                   | I-3                                                                      |
| sahib@, Quba / «Bütün bağlar»    | unchanged (3 rows; 4 rows / 6 800; stock 19)                                                        | regression                                                               |
| sezon@ asks f1                   | 403 / empty per I-5                                                                                 | I-5                                                                      |
| kvartal file, a 0-row kvartal    | «Cərgə» blank                                                                                       | P:14256                                                                  |

## Live check plan (own run, 1280 / 390)

`node scripts/parity/s3-f1/scope-app.mjs 1280` and `390` after the change (`out/scope-app-after-*.txt`) plus the Ziyan
and stock screens' row boxes for sezon@ / teskilat@.

## Result (session 30, 2026-11-15)

Built I-1 .. I-6, I-8, I-9; I-7 stays Q139 (later slice). One rule `heldFarmsOf` / `holdsFarm` in `src/mocks/session.ts`
(the asked orchard when the user holds it, else null; none asked = `user.farms`), read by the export files (replaces
`orchardsOf`), the five Ziyan handlers (list, preview, create, value, delete) and the materials `farmsOf` (so stock,
field, field records, machines, stock-summary, batches, disposals and the Taralar reads that import it). An orchard the
user does not hold: 403 `FORBIDDEN_SCOPE` on Ziyan, an empty list on materials. Seed S-1: material `mat-f4-urea`
«Karbamid» and an unpriced stocktake batch `bt-f4-1` (50 kq) on Sezon Bağı, no purchase so no `MA-` number or finance
record moves; Ziyan needed no seed: Sezon Bağı already holds the tree loss ls-s2-1 (120 Fuji trees). G-16: the kvartal
file «Cərgə» is blank for a 0-row kvartal. Tests: `src/test/scopeZiyanStock.test.ts` 9 (6 seen red first; the two
sahib@ / 403 regressions green before and after), `landKvartalExport` «F1c I-8» red then green; `finance.test.tsx` F9
now counts the unpriced batches of the two closed farms only (its own count had read every farm). Full unit run 88
files 1459 passed.
Live: `scripts/parity/s3-f1/scope-app.mjs` after (`out/scope-app-after-{1280,390}.txt` against before): sezon@ f4
write-offs 0 -> 1 row, stock / batches / field 0 -> 1; teskilat@ «Bütün bağlar» write-offs 4 rows / 6 800 -> 1 row / 0,
stock 19 rows of Quba + Şamaxı -> 1 row of Sezon Bağı, disposals 2 -> 0; sahib@ lines unchanged. Screens (screenshots
in the session scratchpad, `out/scope-screens-{1280,390}.txt` overflow): the Ziyan journal shows «İyun 2026 · Fuji —
Alma bağı · 1-ci kvartal · cərgə 13–16 · 120 ağac» with KPI 1 record / 120 trees; the stock screen shows «Anbarda 1»
(Karbamid) and the unpriced banner «1 material qeydinin alış qiyməti yoxdur»; no horizontal overflow at 1280 / 390.
Not fixed, left to Q139: other FARMS-based mock reads (finance `farmsOf` 35 call sites, Taralar `farmName` / farm lists
`src/mocks/handlers/tara.ts:20, :275, :434, :765`, materials transfer target `materials.ts` «toFarmId» check).

Double preview request on drawer open (findings 2026-11-15): dev server 2 requests `type=fw&farmId=f1` on open, 1 on a
type change; the same app built with React production (`vite build --mode development`, MSW on, served by `vite
preview`) sends 1 on open. Cause: React StrictMode's development double mount (`src/main.tsx:29`); production sends one.
No code change.
