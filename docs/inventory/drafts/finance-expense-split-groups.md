# Inventory: finance - «Yeni məsrəf» split lines: farm-wide and per-product kvartal groups (S3 B6, audit D-5)

Status: draft (moves to `docs/inventory/` with its gate)
Prototype: P:5954-5975 (split lines markup), P:15488-15499, P:15732-15755, P:15744 (kvartal options, `kvOptsSorted`
P:7765), P:15836-15842 (closed season), P:15844-15851 (save), P:12127-12139 (Maya: group line split by hectare). Map:
`wiki/prototype/Finance Expense Drawer Logic.md` §3, §5, §6; `Finance Maya Logic.md` «expense lines». Live:
`scripts/parity/s3-b6/proto.mjs` (owner data `agri-data-2026-11-03.json`, 1280, 2026-11-10). API: AN-170 (extends AN-120
`objectGroup` to the split lines); mocked here.

Live owner data (Quba Bağı, «Kvartal üzrə bölgü»): options «Alma bağı — bütün kvartallar (4)», «Alma bağı · 1-ci kvartal»
… «4-cü kvartal», «Nar bağı — bütün kvartallar (1)», «Nar bağı · 1-ci kvartal», «Quba Bağı — bütün kvartallar (8)»,
«Şaftalı bağı — bütün kvartallar (3)», «Şaftalı bağı · 1-ci kvartal» … (all sorted together, the farm-wide one among the
fruit ones); Şamaxı «Şamaxı Bağı — bütün kvartallar (2)», «Üzüm bağı — bütün kvartallar (2)», «Üzüm bağı · 1-ci kvartal»,
«2-ci kvartal»; Test (no kvartal) «Tapılmadı.». A group line: the sort picker stays (sorts of the group's kvartals «Fuji,
Rozblov, Golden, Gala»), the rows input becomes «Bütün kvartallara aiddir — sonradan sortlara yığım çəkisi ilə
bölünəcək»; 30 + 20 → CƏMİ «50 ₼», save green; saved row «MS-120 10.11.2026 Əməliyyat Alma bağı — bütün kvartallar: 30 ₼ ·
Quba Bağı — bütün kvartallar: 20 ₼ · tapşırıq verən və ödəyən: Elçin Şəfa ödənilib 50 ₼». Search «bütün» → the 4 group
options.

## Behaviour table and status

| id   | element (input → prototype result)                                                                                                    | prototype              | status | reference                                             | note                                                                                                           |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- | ------ | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| I-1  | split line kvartal list: «{farm} — bütün kvartallar ({n})», «{product} bağı — bütün kvartallar ({n})» per product, then every kvartal | P:15488-15499, P:15744 | built  | src/features/finance/components/ExpenseDrawer.tsx:308 | AN-170; n = the farm's / product's active kvartals (the option list's own count)                               |
| I-2  | all options sorted together (`localeCompare('az', numeric)`): the farm-wide option lands among the fruit ones                         | P:7765                 | built  | src/features/finance/components/ExpenseDrawer.tsx:334 | live order above                                                                                               |
| I-3  | a farm without kvartals: no group options («Tapılmadı.»)                                                                              | P:15744, live O7 Test  | built  | src/features/finance/components/ExpenseDrawer.tsx:308 | the app: `yeni@` «Test Bağı»                                                                                   |
| I-4  | group line: the rows input is replaced by «Bütün kvartallara aiddir — sonradan sortlara yığım çəkisi ilə bölünəcək»                   | P:5970-5972            | built  | src/features/finance/components/ExpenseDrawer.tsx:707 |                                                                                                                |
| I-5  | group line: the sort picker lists the sorts of the group's kvartals; «boş = hamısı»                                                   | P:5966, live O2        | built  | src/features/finance/components/ExpenseDrawer.tsx:336 |                                                                                                                |
| I-6  | picking another kvartal or group clears sort and rows                                                                                 | P:15740                | built  | src/features/finance/components/ExpenseDrawer.tsx:658 | the app already clears on a pick                                                                               |
| I-7  | group line + amount → CƏMİ = Σ lines (backend preview), save gate as a kvartal line (kvartal picked, amount > 0)                      | P:15788, live O3 / O4  | built  | src/features/finance/components/ExpenseDrawer.tsx:747 | AN-170                                                                                                         |
| I-8  | save sends the line as `{objectGroup: ALL or productId, amount, varietyId?}` (no rows)                                                | P:15844-15851          | built  | src/features/finance/components/ExpenseDrawer.tsx:194 | AN-170; the backend refuses rows on a group line (R-05)                                                        |
| I-9  | saved row text «{product} bağı — bütün kvartallar: 30 ₼ · {farm} — bütün kvartallar: 20 ₼»                                            | P:8114, live S1        | built  | src/mocks/handlers/finance.ts:1501                    | AN-170; the list text is the backend's (`linesText`)                                                           |
| I-10 | Maya: a group line goes to its member kvartals by hectare, then by harvest weight (or the picked sort)                                | P:12127-12139          | built  | src/mocks/handlers/finance.ts:1221                    | AN-170; mock `mayaOverview`; members = active kvartals of the group (season on the date not checked: inferred) |
| I-11 | closed season: a group line names its products (farm-wide = every product of the farm)                                                | P:15836-15842          | built  | src/mocks/handlers/finance.ts:1182                    | AN-170; mock `lateSeasons`                                                                                     |
| I-12 | search «bütün» → the group options                                                                                                    | P:15744, live O6       | built  | src/features/finance/components/ExpenseDrawer.tsx:308 | SearchSelect searches labels                                                                                   |
| I-13 | group line with a sort no member kvartal has → refused                                                                                | P:15549-15556          | built  | src/mocks/handlers/finance.ts:1146                    | AN-170; mock `lineError`                                                                                       |

## Status

Built 2026-11-10. Tests src/test/financeExpenseGroups.test.tsx (6: three UI tests red before the drawer change, four seen red with the mock change reverted). Own live run scripts/parity/s3-b6/app.mjs at 1280 and 390: Quba options «Alma bağı — bütün kvartallar (3)», «Alma bağı · 1-ci kvartal» … «Quba Bağı — bütün kvartallar (4)», «Şaftalı bağı — bütün kvartallar (1)» …; group line hint, no rows input, sorts of the group; 30 + 20 → CƏMİ «50 ₼»; saved row «Alma bağı — bütün kvartallar: 30 ₼ · Quba Bağı — bütün kvartallar: 20 ₼ · …»; yeni@ no options; Şamaxı groups. Pre-existing difference kept: the sort list starts with «— bütün sortlar» (the prototype drops it, P:5966), as on every kvartal line before this slice.
