# Gate: materials-machine-mirror

Date: 2026-11-11
Round: 2
Checked: round 1 findings G-1 .. G-9 and the added rows I-16 .. I-22 (`docs/inventory/drafts/materials-machine-mirror.md`);
every Anbar control that reads the moved view state (category cards, machine cards, state cards, groups and their «N
qeyd», search and «× Təmizlə», unpriced banner and «Toplu qiymət ver», row «Transfer» / «Sayım», orphan chips and pills,
export drawer) across a farm switch (Quba Bağı, Şamaxı Bağı, «Bütün bağlar»), a module round trip (with a farm switch
outside the module), back / forward, a reload, and a sign-out + sign-in as another user. Prototype P:2909-2938,
P:6970, P:8652, P:10226, P:10305, P:11113-11133, P:16719-16735 (map `wiki/prototype/Materials Stock Logic.md` §2, §5,
§6); app `/materials` at 1280 / 390; roles prototype Sahib, Baxış (qa-baxis@, after Sahib's sign-out), app sahib@,
menecer@, muhasib@, operator@ (390), baxis@ (390), yeni@; owner data `agri-data-2026-11-03.json`; code at commit
1f21c96 (working tree differs from it by line endings only: `git diff --ignore-cr-at-eol --stat` is empty)
Result: pass

Scripts (round 2): `scripts/parity/s3-b10/gate-mirror-r2-app.mjs [width] [farm|trip|signout|export|expand]`,
`gate-mirror-r2-proto.mjs [farm|trip|signout]` (needs `SHOOMLA_OWNER_DATA`). Round 1 scripts rerun:
`gate-mirror-app.mjs 1280|390 sahib@shoomla.az f1 flows`, `gate-mirror-app.mjs 1280 yeni@shoomla.az - roles`,
`gate-mirror-app.mjs 390 operator@shoomla.az|baxis@shoomla.az - roles`, `gate-mirror-app-extra.mjs <dir>`.
`npx vitest run src/test/materialsMachineMirror.test.tsx src/test/materials`: 6 files, 99 tests passed (seen green
only; red-before not re-checked). `npm run guards`: inventory ok, coming-soon ok, rtl ok.

## Round 1 findings re-checked

| id  | round 1 | now   | evidence                                                                                                                                                                                                                                                                                                                                                                                                               |
| --- | ------- | ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-1 | bug     | fixed | `gate-mirror-app.mjs 1280 / 390 … flows` F5: Texnika on Quba, switch to Şamaxı → Texnika `aria-pressed` true, mirror «Texnika» with «Belarus MTZ-892»; F6 «Bütün bağlar» → Aqreqat still pressed, rows of both farms. Prototype F5 / F6 (round 1) the same. Code: `StockView.tsx:172` reads `useStockViewStore` (`store/useStockViewStore.ts:25`), so the `key` remount (`MaterialsView.tsx:77-78`) no longer drops it |
| G-2 | bug     | fixed | F8 (1280 / 390): Aqreqat on, «Sahə işləri», «Materiallar» → Aqreqat pressed, mirror «Aqreqat». `gate-mirror-r2-app.mjs … trip` T1: Gübrə-dərman + Anbarda + «b», leave, switch to Şamaxı outside the module, come back → all three kept (prototype `gate-mirror-r2-proto.mjs trip` T1: the same)                                                                                                                       |
| G-3 | risk    | fixed | rows I-16 .. I-22 present (draft :40-46); each checked below                                                                                                                                                                                                                                                                                                                                                           |
| G-4 | risk    | fixed | `gate-mirror-app-extra.mjs` E1: focused row (keyboard) outline «solid 2px rgb(22, 163, 74) offset -2px», row [267, 1249, 480, 541] in section [266, 1250, 421, 542] `overflow: hidden`; the screenshot shows the ring on all four sides inside the card. `MachineMirror.tsx:59` `focus-visible:-outline-offset-2`                                                                                                      |
| G-5 | risk    | fixed | `docs/API_NEEDS.md:189` AN-176 now 6 cells (split on the pipe, no pipe inside its code spans): Need, Why «Materials & Stock module (S3 B10b)», ref «P:2921-2938, P:11125-11133», mocked «S3 B10b (`GET /v1/machines`)», Status «open» (same shape as AN-89 :103)                                                                                                                                                       |
| G-6 | nit     | fixed | draft :5 «P:11113-11133»; I-6 P:2930-2935 (P:2930 `sc-for machMirror`), I-8 P:11129, I-9 P:2934, I-12 P:11064 / P:11129, I-14 P:2933, I-13 `StockView.tsx:406` (the value line, `{total === null …}`)                                                                                                                                                                                                                  |
| G-7 | nit     | fixed | I-14 now «the row grows when the name and badge line wraps»; F6a at 390: rows 360 × 81                                                                                                                                                                                                                                                                                                                                 |
| G-8 | nit     | fixed | the «Not verified: Baxış» note is gone; draft :52-53 cites the gate's QA-SEZON check                                                                                                                                                                                                                                                                                                                                   |
| G-9 | nit     | fixed | `MachineMirror.tsx:84` `size-[14px]` only; E2 RTL `scale` «-1 1» from `src/app/styles.css` (one flip), LTR «none»                                                                                                                                                                                                                                                                                                      |

## Added rows I-16 .. I-22

- I-16 (figures): `gate-mirror-app.mjs 1280 yeni@ - roles` R0 «Texnika | 0 maşın · Özügedən — reyestrə keçid | 0 ₼»,
  «Aqreqat | 0 maşın · … | 0 ₼»; F6 «Bütün bağlar» «2 maşın … 90 000 ₼» / «1 maşın … 6 500 ₼»; Operator 390 no value.
  Ref `StockView.tsx:399` (the count of `machinesOf`). True.
- I-17 (farm switch keeps): see G-1, and the stock side below. True.
- I-18 (round trip keeps, sign-out clears): see G-2 and «Sign-out» below. True.
- I-19 (Tara round trip `n-a`): Q49 a exists (`MORNING_QUESTIONS.md:516`, «tezliklə» until iteration 3,
  `docs/OWNER_QUESTIONS_2026-11-03.md:453`), AN-90 open (`docs/API_NEEDS.md:104`); the app's Tara button is disabled
  (`MaterialsView.tsx:65-69`). True.
- I-20 (hover), I-22 (double click, Escape): F9 dblclick → `aria-pressed` false, no mirror; F10 Escape → mirror kept
  (1280 / 390), as round 1 measured on the prototype. True.
- I-21 (keyboard, focus ring inside): see G-4. True.

## Every control that reads the moved state (app vs prototype)

`gate-mirror-r2-app.mjs 1280 / 390 farm` against `gate-mirror-r2-proto.mjs farm` (counts differ by data, compared by
shape):

- İnventar + Yararsız + «a» on Quba, then Şamaxı, «Bütün bağlar», Quba: both keep İnventar and Yararsız active and «a» in
  the input, «× Təmizlə» shown, only the Yararsız group (with a query no «N qeyd» count in the app; known, earlier
  phases). P:8652 writes only `activeFarm`; P:11121 is the only writer of `matCat` / `matFilter`.
- Unpriced banner / «Toplu qiymət ver»: follow the farm, not the filters (app Quba «4 …» + button, Şamaxı none,
  «Bütün bağlar» banner without the button, owner Q47 b view only); prototype Quba «5 …», Şamaxı none.
- Row «Transfer» / «Sayım» (Anbarda): Quba 1 / 1 with İnventar + Anbarda; «Bütün bağlar» 0 / 0; back to Quba 1 / 1.
- Orphan chips and pills (Sahədə işlək): Quba 2 chips, 2 «anbara qaytar» + 2 «ziyan yaz»; «Bütün bağlar» 2 chips, 0 pills
  (writers with one farm, P:2996, P:10146); Şamaxı 0.
- Groups and «N qeyd»: Sahədə işlək Quba 13, «Bütün bağlar» 17, Şamaxı 4; Ting on Şamaxı → Anbarda / Yararsız «0 qeyd»
  (no Sahədə işlək for Ting).
- «× Təmizlə» after a switch clears the search and brings the counts back (A5).
- Export drawer (`… export`): with İnventar + Yararsız + «a» set, the requests are `/exports/preview?type=anbar&farmId=f1`
  and `/exports?type=anbar&farmId=f1` (Quba), `?type=anbar` («Bütün bağlar»), `&farmId=f2` (Şamaxı); the file
  `agri-anbar-2026-11-11.csv`; no category, state or search in the query (`MaterialsView.tsx:88`); the filters are
  still set after the drawer closes.
- Back / forward (T3): Aqreqat kept. Reload (T2): defaults (farm Şamaxı kept by the farm scope); prototype reload →
  login, then defaults. Equal.
- Sign-out (`… signout`, 1280 / 390): sahib@ Texnika on → «Çıxış» → menecer@ sees the defaults; menecer@ İnventar + «x» →
  sign-out → muhasib@ sees the defaults. Prototype (`… signout`): Baxış after Sahib's sign-out still sees İnventar,
  Yararsız and «a» (P:16719-16735 leave the page state). The app's clear is the owner's Q66 b reason (privacy of the
  filters and search between users of one device, `MORNING_QUESTIONS.md:677-686`), applied here as on the journal
  (`useStockViewStore.ts:30-34`, same subscription as `useJournalViewStore.ts`).

## Findings (new in round 2)

| id   | severity (bug / risk / nit / q) | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | prototype                                                       | app                                                                                                                                 |
| ---- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| G-10 | nit                             | An opened material row collapses on a farm switch and on a module round trip in the app; the prototype keeps it (`expandedMat` is page state keyed by state and name). Prototype: «Parsinka (stolba)» opened on Quba → «Bütün bağlar» 1 open → Quba 1 open → Sahə işləri and back 1 open. App: a Yararsız row opened on Quba → «Bütün bağlar» 0 → Quba 0; reopened → module round trip 0. Not a B10b element (stock rows of `materials-field-group` / `materials-stock-figures`, no inventory row has it), and no data is lost; the cause is the `key` remount that the G-1 fix left in place plus the group's own state | P:6970, P:10289, P:10305; `gate-mirror-r2-proto.mjs farm` P6-P9 | `MaterialsView.tsx:77-78` (`key={farmId ?? 'all'}`), `StockGroup.tsx:84` (`open` local); `gate-mirror-r2-app.mjs 1280 expand` X0-X3 |
| G-11 | nit                             | The comment on the `key` now says the opposite of the behaviour: «another farm (or «Bütün bağlar») starts with fresh filters», while the filters live in the store and are kept (G-1)                                                                                                                                                                                                                                                                                                                                                                                                                                    | P:8652                                                          | `src/features/materials/components/MaterialsView.tsx:76`                                                                            |
| G-12 | nit                             | The sign-out clear of the Anbar view (part of the G-2 fix, I-18) has no test: no test under `src/test` signs out on materials (a search of `src/test` for `useStockViewStore` or `logout` finds only `setup.ts` and other modules' tests). The G-4 test asserts a class name (`toHaveClass('focus-visible:-outline-offset-2')`), not the ring; the live E1 measurement covers it                                                                                                                                                                                                                                         | n-a                                                             | `src/features/materials/store/useStockViewStore.ts:30-34`; `src/test/materialsMachineMirror.test.tsx:175-180`                       |
| G-13 | nit                             | The store is read whole, not with a selector (CONTRIBUTING.md:42 «read with selectors»); every field is used, so no extra renders, and the journal / registry stores do the same                                                                                                                                                                                                                                                                                                                                                                                                                                         | n-a                                                             | `src/features/materials/components/StockView.tsx:172`                                                                               |
| G-14 | nit                             | AN-174 and AN-175 (earlier phases, named in round 1 G-5) are still 3-cell rows in a 6-column table: no ref, mock or Status                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | n-a                                                             | `docs/API_NEEDS.md:187`, `:188` (cells counted by splitting on the pipe)                                                            |

## Not verified

- The tests of the round 1 fixes seen red before the fix (the builder's claim; only green seen here).
- Prototype at 390 for the round 2 flows (1280 only; the app ran at 1280 and 390).
- Menecer on the prototype (no such login in the owner data, round 1).
