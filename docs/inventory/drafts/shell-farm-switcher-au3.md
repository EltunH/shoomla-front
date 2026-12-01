# Inventory: shell - farm switcher rows and the «Yeni bağ» form (group AU, slice AU3, audit AR-19, AR-01 form part)

Status: draft
Scope: group AU, slice AU3. Audit AR-19 «Farm rows two-line 49 px vs 34 px with kind on the right; «Təşkilat» vs «Org»»
(`docs/AUDIT_2026-11-03.md:389`) and AR-01 «Farm switcher has no «Yeni bağ yarat» (with «2 / 5 bağ») or «Lisenziya» rows,
nor their modals» (`:169`), the form part only. The licence / farm-limit part (the «n / limit bağ» counter, the
«Lisenziya» row, the licence modal and its key) waits for Super Admin: owner N1 a «the AR-01 licence / farm-limit part
waits for Super Admin (Phase SA)» (`MORNING_QUESTIONS.md:81`), Phase SA last (`task_plan.md:784-786`). Backend: `POST
/v1/farms` for Sahib and Menecer, refused with 422 `VALIDATION` rule `R-51` when the organisation's `farm_limit` is reached
(`sources/uploads/agri/texniki-hesabat/03-modullar/3.03-land.md:39`, `:136`); the farm has `name*` and `location?`
(`:26`); the licence key is after MVP (`:136`; `docs/design/LAND_SPEC.md:509` L-41).
Not here: the land onboarding of an empty orchard (built: «Bu bağda hələ kvartal yoxdur», «Test Bağı» of `yeni@`), the
orchard scope rules after sign-in (built), the archived farm kind «arxiv» (app, from `/auth/me` `status`, no prototype
state: n-a row S-9).
Prototype: P:176-203 (button, menu, rows, «Yeni bağ yarat», «Lisenziya»), P:6819-6837 («Yeni bağ» modal), P:6840-6866
(licence modal), P:8619-8655 (limit, `farmAddStart`, `farmAddSave`, `farmOptions`), P:16964-16972 (`farmAddCan`,
`farmSaveStyle`), P:6981-6984 and P:7392 (farm list and dots).
Map: `wiki/prototype/Shell Logic.md` §2 (`:48-52`), §3 (`:60-101`), Live checks `:270-279`. P:176-203, P:6819-6837, P:8619-8655
and P:16964-16972 confirmed in `sources/agri FMS.dc.html` on 2026-11-19.
Gate: docs/inventory/gates/auth-shell-au.md
API: AN-155 (`docs/API_NEEDS.md:168`, the create; the count / limit read stays with Phase SA by N1 a). To add to AN-155 at
commit: `location` (the form's «Bölgə») and the 422 `R-51` answer. Mock: `POST /v1/farms` adds the farm to every unscoped
user of the organisation (`src/mocks/fixtures.ts:41-131` `farms` per user) and to `FARMS`-reading handlers.
Owner answers used: N1 a, OQ-2 c, OQ-18 / OQ-24 (app modals close on Escape and an outside click), owner rule «request
buttons busy» (2026-11-09), Q6 (code says `farm`, UI «bağ»). Open: Q423, Q424, Q425; source-answered: Q426, Q427.
Live: prototype `scripts/parity/s3-au/out/au3-proto-1280.txt`, `au3-proto-390.txt`; app today `au-app-today-1280.txt`,
`-390.txt` (rows «S …», «R Operator menu»).

Element rows: 22.

| id   | element                                                                                                                                        | prototype                                                      | status   | ref                                                              | now / plan                                                                                                                       |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- | -------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| S-1  | Farm row one line: dot 7 × 7, label 13.5px / 500 `#0f172a` `flex:1`, kind 12px `#64748b` on the right; 34 px high, padding 9px 11px            | P:184-188; live M (34h)                                        | built    | src/features/farm-scope/components/FarmSwitcher.tsx:15-31        | now two lines (label over kind), 49 px (live S menu); plan: one line                                                             |
| S-2  | «Bütün bağlar» kind «Org», dot `#64748b`; farm rows kind «Bağ»                                                                                 | P:8651; live M                                                 | deferred | Q423 (open)                                                      | now «Təşkilat» (`az.json:116`); default a: «Təşkilat» stays                                                                      |
| S-3  | Farm dots: Quba `#16a34a`, Şamaxı `#7c3aed`, user farms `#0ea5e9`, `#f59e0b`, `#db2777`, `#0d9488`, `#c026d3` by index (cycle of 5)            | P:6981-6984, P:7392; live M, S (6th user farm `#0ea5e9` again) | deferred | Q424 (open)                                                      | now every dot `bg-brand-600`, archived `bg-muted`; default b: one colour stays                                                   |
| S-4  | No highlight of the active farm in the menu                                                                                                    | P:184 (no checked style); live M (all rows transparent)        | deferred | Q423 (open)                                                      | now the checked row `bg-brand-50` (live «checked true bg rgb(240, 253, 244)»); default a: the highlight stays                    |
| S-5  | Row hover `#f8fafc`                                                                                                                            | P:30; live M hover                                             | built    | src/features/farm-scope/components/FarmSwitcher.tsx:19           | built (`data-highlighted:bg-canvas`)                                                                                             |
| S-6  | Menu 248 wide, radius 11, shadow, padding 6, z 40, under the button (y 59 at 1280, 56 at 390)                                                  | P:182; live M                                                  | built    | src/features/farm-scope/components/FarmSwitcher.tsx:54-56        | built; app y 52 at 1280 (`sideOffset 6` on a 33 px button at y 13), 56 at 390: a 7 px offset at 1280, measured, not in the audit |
| S-7  | Menu stays open on Escape and an outside click                                                                                                 | P:181-203; live M                                              | n-a      | OQ-18 / OQ-24 (owner)                                            | app closes on Escape and outside click (Radix menu; live «S after Escape open: false»)                                           |
| S-8  | Pick a farm: label changes, the menu closes, the view stays; the same farm again changes nothing                                               | P:8652; live M                                                 | built    | src/features/farm-scope/components/FarmSwitcher.tsx:57           | built                                                                                                                            |
| S-9  | Archived farm row kind «arxiv», muted dot                                                                                                      | none (no archived farm in the prototype)                       | n-a      | app from `/auth/me` `status` (3.01-auth.md:45, owner 2026-10-05) | kept as is; the one-line layout of S-1 applies                                                                                   |
| S-10 | Scoped user (Operator kamran, Baxış qa-baxis): only the scope farms, no «Bütün bağlar», no «Yeni bağ yarat» / «Lisenziya»                      | P:8651, P:16966; live R                                        | built    | src/features/farm-scope/hooks/useSelectedFarm.ts:28              | built for the rows; plan: «Yeni bağ yarat» hidden too (Q426)                                                                     |
| N-1  | Row «Yeni bağ yarat»: border-top `#f1f5f9`, margin-top 4, `plus` 14 `#15803d`, 13px / 700 `#15803d`, 35 px                                     | P:190-195; live M                                              | built    | src/features/farm-scope/components/FarmSwitcher.tsx:57-75        | now absent; plan: a menu item after the farms                                                                                    |
| N-2  | Who sees it: the prototype any unscoped user (Mühasib `test@` too, live R); the backend lets Sahib and Menecer create                          | P:16966; live R; 3.03-land.md:39                               | built    | Q426 (mənbə cavablayır)                                          | plan: Sahib or Menecer with an empty farm scope                                                                                  |
| N-3  | Usage text «{n} / {limit} bağ» on the row, and the «Lisenziya» row with the same text                                                          | P:192-199, P:16967; live M «7 / 8 bağ»                         | deferred | N1 a (owner, `MORNING_QUESTIONS.md:81`); Q427                    | not built until Phase SA                                                                                                         |
| N-4  | Modal «Yeni bağ»: overlay z 70, card 400 (880 at ≥ 960 by the 5-children rule), radius 16; head tile 38 `#f0fdf4` `trees` 18; title 16px / 700 | P:6819-6824, P:56-59; live F 880 × 338 / 350 × 336             | built    | src/shared/ui/Modal.tsx:10-12                                    | plan: `Modal` (the `grows` width rule like the import modal), head icon tile                                                     |
| N-5  | «Bağın adı» placeholder «məs. Xaçmaz Bağı»; «Bölgə» + «(istəyə bağlı)» placeholder «məs. Xaçmaz rayonu»; no `maxLength`                        | P:6826-6829; live F                                            | built    | src/features/farm-scope/components/FarmSwitcher.tsx:57           | plan: two inputs (az + en); `location` on the backend (3.03-land.md:26)                                                          |
| N-6  | Note «Bağ yaradılandan sonra ilk kvartalı torpaq səhifəsindəki bələdçi ilə əlavə edəcəksiniz.» 11.5px `#94a3b8`                                | P:6830; live F                                                 | built    | src/features/farm-scope/components/FarmSwitcher.tsx:57           | plan: the text with the default term (owner Q128: «kvartal» = the base term of the new farm)                                     |
| N-7  | «Bağı yarat» grey `#cbd5e1` not-allowed until the trimmed name has ≥ 2 characters; a click before does nothing                                 | P:8639, P:8641, P:16972; live F                                | built    | src/features/farm-scope/components/FarmSwitcher.tsx:57           | plan: disabled until `trim().length >= 2`                                                                                        |
| N-8  | «İmtina» closes; the next open starts empty                                                                                                    | P:6832, P:8640, P:8623 (`farmForm` reset); live F              | built    | src/features/farm-scope/components/FarmSwitcher.tsx:57           | plan: reset on open                                                                                                              |
| N-9  | Save: name and region trimmed; the new farm becomes the active farm; view Bağlar & Torpaq with its empty state; toast «Yadda saxlanıldı»       | P:8641-8646; live S                                            | api-need | AN-155                                                           | plan: `POST /v1/farms`, then select it (`useFarmScopeStore.select`) and go to `/orchards`; toast as the prototype                |
| N-10 | Double click on «Bağı yarat»: one farm                                                                                                         | live S (7 → 8 farms)                                           | built    | src/features/farm-scope/components/FarmSwitcher.tsx:57           | plan: `useInFlight`, button busy (owner rule 2026-11-09)                                                                         |
| N-11 | A name that exists («quba bağı»): created, no check                                                                                            | P:8641-8646; live D                                            | api-need | AN-155                                                           | plan: no frontend check; a backend 422 on the name shows under the field                                                         |
| N-12 | Full limit: «Yeni bağ yarat» opens the licence modal «Bağ limitiniz dolub» (and a save at full closes the form and opens it)                   | P:8623, P:8641; live L                                         | deferred | Q425 (open)                                                      | the licence modal is Phase SA (N1 a); default a: the save's 422 `R-51` shows the text of Q425 in the form                        |

## Behaviour table

| row  | input / action                                            | prototype result                                                                                                                         | P:line / live                         |
| ---- | --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| B-1  | 1280, open the menu (Sahib, Quba)                         | 248 × 356 at y 59; «Bütün bağlar \| Org», 7 farms «\| Bağ» (34 h), «Yeni bağ yarat \| 7 / 8 bağ» (35 h), «Lisenziya \| 7 / 8 bağ» (31 h) | au3 M                                 |
| B-2  | Escape; outside click                                     | menu stays open                                                                                                                          | au3 M                                 |
| B-3  | pick Şamaxı; Şamaxı again; «Bütün bağlar»                 | label changes, menu closed, view unchanged; same farm: nothing                                                                           | au3 M                                 |
| B-4  | «Yeni bağ yarat» from «Bütün bağlar»                      | modal 880 × 338 (390: 350 × 336)                                                                                                         | au3 F                                 |
| B-5  | name «», «A», « A »                                       | save grey not-allowed; a click at «A» does nothing                                                                                       | P:16972; au3 F                        |
| B-6  | name «AB», « A B »                                        | save green                                                                                                                               | au3 F                                 |
| B-7  | Escape; outside click                                     | modal stays (app closes, OQ-18 / OQ-24)                                                                                                  | au3 F                                 |
| B-8  | «İmtina», reopen                                          | closed; inputs empty again                                                                                                               | au3 F                                 |
| B-9  | « AU Xaçmaz Bağı » + « Xaçmaz rayonu », double click save | one toast «Yadda saxlanıldı»; label «AU Xaçmaz Bağı»; Bağlar & Torpaq «Bu bağda hələ kvartal yoxdur»; menu 8 farms, «8 / 8 bağ»          | P:8641-8646; au3 S                    |
| B-10 | «Yeni bağ yarat» at 8 / 8                                 | licence modal «Bağ limitiniz dolub», «Lisenziyanıza 8 bağ daxildir və hazırda hamısı istifadədədir (8 / 8). …»                           | P:8623; au3 L                         |
| B-11 | «quba bağı» with the limit at 20                          | created, label «quba bağı», menu lists both                                                                                              | au3 D                                 |
| B-12 | Operator kamran, qa-baxis                                 | one farm row, no «Bütün bağlar», no «Yeni bağ yarat»                                                                                     | P:16966; au3 R                        |
| B-13 | Mühasib test@ (scope «Bütün bağlar»)                      | «Yeni bağ yarat» shown (no role check in the prototype)                                                                                  | au3 R                                 |
| B-14 | `cfgFarmLimit` empty                                      | the licence default 5: «7 / 5 bağ» (full)                                                                                                | P:8621; au3 E                         |
| B-15 | failed save (network, 500)                                | n-a (local write); app: error toast, the form stays with its values                                                                      | -                                     |
| B-16 | 390                                                       | button 133 × 40, menu at y 56, modal 350 wide                                                                                            | au3 390                               |
| B-17 | «Quba Bagi» next to «Quba Bağı» (gate BG2 G-1)            | created, no check; app (owner Q451 b, Q435 a): amber «Oxşar ad var: «Quba Bağı». …» under the name, save creates it                      | P:8641-8646; test N-11b; fix-r1-f2 g1 |
| B-18 | «QUBA BAĞI» (same name under the backend key)             | created, no check; app (Q435 a, backend key case and İ/I/ı): no amber note, save refused «Bu adda bağ artıq var.» under the field        | P:8641-8646; test N-11c; fix-r1-f2 g1 |

## Not verified

- The save at full limit from an already open form (P:8641: closes the form, opens the licence modal): code read only.
- The app side of every N row (not built). The app menu at 1280 sits 7 px higher than the prototype (S-6): measured
  once, cause read from the code, not compared at other heights.

## Build (2026-11-19, commit 2ebacf5)

Owner answers built on «Tövsiyəm»: Q423 a, Q424 a, Q425 a, Q426 a, Q427 a. Final status: S-1 `built` (one line); S-2,
S-4 `built` (Q423 a: «Təşkilat» and the checked tint stay); S-3 `built` (Q424 a: one dot colour); S-5, S-6, S-8, S-10
`built`; S-7, S-9 `n-a`; N-1, N-2 (Q426 a), N-4 .. N-8, N-10, N-12 (Q425 a) `built`; N-9 `api-need` AN-155 (built on the
mock); N-11 `api-need` AN-155 (a used name is refused under the field, owner Q435; the prototype creates a second «Quba
Bağı»: that bug is not copied); N-3 `deferred` (N1 a, Q427). Counts: 17 built, 2 api-need, 1 deferred, 2 n-a (22).

Refs: `src/features/farm-scope/components/FarmSwitcher.tsx` (one-line `Option`, «Yeni bağ yarat» `DropdownMenu.Item` for
`canSelectAll` ∧ Sahib / Menecer), `FarmCreateDialog.tsx` (Modal `confirm` + `grows`, trees tile, two inputs, note,
`useInFlight`, R-51 callout, name field error), `src/features/farm-scope/api/farms.ts` (`POST /farms`, then every query
read again: `/auth/me` and the «Bütün bağlar» reads), mock `src/mocks/handlers/land.ts` `POST /farms` (403 for a scoped
or other role, 422 name, 422 `R-51` at `FARM_LIMITS`, the farm added to the organisation's unscoped users: the demo
organisation through `FARMS`, reset first in `resetMockDb`; default settings row).

Tests: `src/test/shellFarmCreateAu3.test.tsx` (10, all seen red first: «expected [ '', 'Quba BağıBağ' ] to deeply equal
[ '', 'Quba Bağı', 'Bağ' ]», no «Yeni bağ yarat» item for the Sahib, no form).

Live `scripts/parity/s3-au/au3-app.mjs`, out `au3-app-1280.txt` / `au3-app-390.txt`: rows 34 h; the form 880 × 354 at 1280
(prototype 880 × 338), 350 × 352 at 390 (prototype 350 × 336); gate grey at «A», « A », green at «AB»; «İmtina» then
reopen: empty; «quba bağı» «Bu adda bağ artıq var.» under the field; from «Bütün bağlar» « AU Xaçmaz Bağı » + « Xaçmaz
rayonu », double click: one POST, «Yadda saxlanıldı», label «AU Xaçmaz Bağı», `/orchards` «Bu bağda hələ kvartal yoxdur»,
menu with the new row. Readers on the new orchard: Əkmələr (0 KPIs), Sahə işləri, Materiallar («0 qeyd»), Maliyyə (Gəlir
tab), Tənzimləmələr (defaults: «Kvartal» / «Seksiya», pay period), Müştərilər («0 qeyd»): no error; «Bütün bağlar» land
KPI «Bağ 2» (counts orchards with an active parcel, `bagIdsL` P:10596, so the empty new orchard is not counted, as the
prototype). The second new orchard: the limit text in the form. Menecer sees the item; Mühasib and Operator do not.
Differences left: the «Yeni bağ yarat» row 34 h (prototype 35 h, its border-top line); the menu at y 52 at 1280
(prototype 59, S-6, pre-existing); the form 16 px taller than the prototype's (cause not measured).
