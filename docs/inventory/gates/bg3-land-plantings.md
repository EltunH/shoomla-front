# Gate: bg3-land-plantings (group gate BG3, round 1)

Date: 2026-12-01
Checked: prototype `sources/agri FMS.dc.html` live at 127.0.0.1:8090 with owner data `agri-data-2026-11-03.json`
(Sahib, Quba Bağı; qa-baxis@qa.az for the view role), 1280 and 390, P:ranges per section; app http://localhost:5173
(MSW mock) `/orchards` (list, TERMİNOLOGİYA toggle, KPIs, ledger, kvartal / parcel detail `/orchards/:id`, cells, field
materials, timeline, kvartal wizard, tenure, archive / restore / delete, lakes), `/plantings` (list, card, «Tarixçə»,
row map, loss / move / replant / fill / void, drawer, Sezonlar, close / reopen) and the readers `/registry/config`,
`/registry/losses`, `/field-work`, `/irrigation`, `/finance?tab=cost-price`; widths 1280 / 390; roles sahib, menecer,
muhasib, baxis, aqronom, operator, yeni, sezon, teskilat, bos, and «Bütün bağlar» as sahib and teskilat. Contract
`api/openapi.json` (`cdf4568`, `api/SOURCE.md`), drift `src/mocks/contractDrift.ts`, BR files
`docs/backend/REQUESTS-2026-12.md`, `docs/backend/w9/BACKEND_REQUESTS.md`, `docs/API_NEEDS.md`.
Scripts: `scripts/parity/gates/bg3/` - `lock.mjs` (one headless browser at a time across the checkers, BG1b ran in
parallel; self-check `lock-check.mjs`), checker A `A/` (LF1, LF2, cells), B `B/` (BW8e, BW5 + OA1), C `C/` (BW8f,
drawer index), D `D/` (BW2); outputs in each `out/` (file names carry the checker letter). The checkers' own drafts
(`A/section-A.md` .. `D/section-D.md`) use local ids; this report renumbers them G-1 .. G-30.
Wall time: 21:34 - 22:23 (about 49 min; the four checkers ran in parallel 21:36 - 22:19, about half of it queued on
the browser lock).
Result: fail
Overall: fail (2 bug, 9 risk, 18 nit, 1 q)

Every prototype measurement below comes from a live run unless it says «code». «not verified» marks what no checker
ran. The gate agent re-read the code behind both bugs and two risks (G-25 `CloseSeasonDialog.tsx:287-290`, G-12
`useFarmLookups.ts:33-35`, `:45-46` and `irrigation/schemas.ts:9-25`, G-27 grep of both BR files, G-14 grep of
`oa-small-slices.md` and `docs/inventory`).

## 1. land-term-toggle-lf1.md

Checked: P:34 (`.agri-ghost:hover`), P:486-495, P:7572-7585, P:8823-8843, P:10830; app `/orchards`, `/orchards/f1k1`,
`/plantings`, `/field-work`, `/registry/config`; 1280 and 390; roles sahib, menecer, muhasib, aqronom, baxis, operator,
yeni (empty orchard), «Bütün bağlar»; prototype Sahib, qa-baxis@qa.az, «Test», «Bütün bağlar». Out `A-lf1-app-1280.txt`,
`A-lf1-app-390.txt`, `A-lf1-proto-1280.txt`, `A-lf1-proto-390.txt`, `A-extra-app-1280.txt`. Code `TermToggle.tsx`,
`LandView.tsx:45`, `registry/permissions.ts:29`, `src/test/landTermToggleLf1.test.tsx`.
Result: fail

Holds (measured): row equal at 1280 (984x26 at x 266, justify end, gap 8, mb 10) and 390 (362x26 at x 14); label
10.5px / 700 rgb(148,163,184), letter-spacing 0.315px; buttons 78x26 «Kvartal» / 82x26 «Seksiya», 11.5px / 700
rgb(51,65,85), padding 5px 10px, white, border rgb(226,232,240), radius 8, icon 11 px, title «Bölgənizdə fərqli
deyilirsə — dəyişin» (T-1 .. T-5, T-19); the empty orchard shows the row on both sides. B-1 «Kvartal» → «Parsel», one
PATCH, «Yadda saxlanıldı», every land text renames; B-2 back; B-3 double click = one PATCH, both buttons disabled +
`aria-busy` + spinner; B-4 «Seksiya» → «Blok»; B-5 custom «Sahə» from Tənzimləmələr shows on the button and every text;
B-6 a click on «Sahə» → «Kvartal»; B-7 blank → base name; B-8 no toggle on the detail; readers (Əkmələr «4 parsel»,
Sahə işləri «Parsel: hamısı», Tənzimləmələr chips) follow; B-10 «Bütün bağlar» text «Bağ seçin — hər bağın öz dəyəri»
(Q392 a); B-11 Baxış / Mühasib / Aqronom read text; B-12 Operator has no land module; no page scroll. Prototype click →
«Parsel» + toast; qa-baxis → «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.». B-9 (per orchard) accepted on
code + test only: Şamaxı is seeded «Parsel / Blok» (`fixtures.ts:268-269`), so the live run is not conclusive
(not verified live).

| id  | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | prototype                                           | app                                                                                                                                           |
| --- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| G-1 | risk     | Stale rows contradict the app: T-15 / T-16 say the toggle follows `landPermissions` (writers Sahib and Menecer) and «Not verified» says «closed in the build: `lf1-app-1280.txt` B-11 menecer (two live buttons)». The toggle reads `canWriteSettings` (Sahib only, Q340 b, BW4 `e750c820`): menecer@ sees the two names as plain text at 1280 and 390. Behaviour = owner answer and test «Menecer reads the names as text by default (Q340 b, BW4)»; only the inventory is wrong, and its header line 21 already says `canWriteSettings`, so the file contradicts itself. | P:7579-7585 (only a view role is refused there)     | `TermToggle.tsx:60`, `registry/permissions.ts:29`; `A-lf1-app-1280.txt` / `-390.txt` «B-11 menecer@shoomla.az» `SPAN Kvartal`, `SPAN Seksiya` |
| G-2 | nit      | No hover on the toggle buttons: prototype `agri-ghost` gives `filter: brightness(0.955)` on hover (measured), the app `filter: none`; T-3 has no hover line.                                                                                                                                                                                                                                                                                                                                                                                                               | P:34, P:492-493; `A-lf1-proto-*.txt` «P-0 hover l2» | `TermToggle.tsx:76` (the app uses `hover:brightness-[0.955]` elsewhere, `SidebarNav.tsx:153`); `A-lf1-app-1280.txt` «B-0 hover l2»            |
| G-3 | nit      | Owner answers recorded as open: header «Open: Q392, Q393», build «(owner answers pending)», T-14 / T-15 «(open)». Answered Q392 a (`docs/questions/open-2026-11-23.md:94`), Q393 a (`docs/questions/OPEN-2026-11-19.md:1746`), equal to the build.                                                                                                                                                                                                                                                                                                                         | -                                                   | inventory lines 23, 91; T-14, T-15                                                                                                            |
| G-4 | nit      | Stale line refs: T-1 `LandView.tsx:43` (now :45), T-2 `TermToggle.tsx:12` (now :89-92), T-3 / T-4 `:18-25` (now :68-85), T-6 `:9` (now :27), T-12 `SettingsView.tsx:197-223` (now ~:216-240), T-9 / T-17 `SettingControls.tsx:298` / `:285` (now :299 / :286).                                                                                                                                                                                                                                                                                                             | -                                                   | files as cited                                                                                                                                |

## 2. land-live-trees-lf2.md

Checked: P:759-851, P:10680, P:10854-10900 (Quba Bağı live); app `/orchards` (Quba, Şamaxı, «Bütün bağlar»),
`/orchards/f1k1` .. `f1k4`, `f2k3`, `f2k4`; a loss voided on f1k1 (B-10); 1280 and 390; roles sahib, aqronom, baxis,
muhasib, yeni, sezon, teskilat. Out `A-lf2-app-{1280,390}.txt`, `A-lf2-proto-{1280,390}.txt`. `npm run i18n:check`
«en: ok (4553 keys)».
Result: pass

Holds (measured): KPI label «Ümumi ağac» 11.5px / 500 rgb(100,116,139) both sides (L-1); value = live trees (mock
15 446; prototype 18 262 on the owner data). Ledger header «AĞAC» 10.5px / 700 rgb(148,163,184) right-aligned, no title
(L-3, L-4); cell 13px / 700 rgb(21,128,61) right on both sides (L-5); «tutum ≈5 880» 10.5px / 600 under the number only
when below capacity (f1k1 5 710 / 5 880; Şamaxı 1 350 / 1 800, 0 / 800), row 53 = prototype 982x53 (Q394 b, Q402 a).
Summaries carry the live figure (L-6, L-7). Phone cards 362x107 both sides, chip 11.5px / 700 rgb(21,128,61) (L-8).
Detail «Ölçü» full / partial / unplanted texts (L-9 .. L-11). B-10 void of the 150 Fuji loss → detail «5 860 ağac»,
KPI and summary 15 596, «tutum» gone. B-7 yeni@ KPI «0»; B-8 «Bütün bağlar» per orchard, KPI 42 018; B-12 view roles
same figures; sezon@ / teskilat@ «0 ağac» groups read «0». No page scroll.

| id  | severity | finding                                                                                                                                                                                                                                                | prototype | app                       |
| --- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------- | ------------------------- |
| G-5 | nit      | Owner answers recorded as open: header «Open: Q394», build «Q394 b (owner answer pending)», L-3 / L-15 «(open)». Answered Q394 b (`docs/questions/open-2026-11-23.md:116`), Q402 a, Q403 a (`MORNING_QUESTIONS.md:1786`, `:1795`), equal to the build. | -         | inventory lines 6, 21, 77 |
| G-6 | nit      | Stale «now» refs: L-1 `LandKpis.tsx:52` (now :65), L-5 `ParcelTable.tsx:111` (now :116-122), L-8 `ParcelCardList.tsx:42` (now :44-50), L-9 `ParcelAttributes.tsx:205` (now :228-235).                                                                  | -         | files as cited            |

Not verified: KPI value font (L-2, 20px / 700) on either side; L-13 (archived kvartals left out) by its test only; B-10
on the prototype side.

## 3. land-detail-cells.md

The file says it was split on 2026-11-14 into `land-detail-cells-b15a.md` .. `-b15d.md` (gated in
`land-b14d-b15.md`, closed in `land-b14d-b15.closeout.md`). `ParcelAttributes.tsx` changed since in LF2 (`ccdb5755`),
BW8e1 (`b21ca7fe`), BW8e2 (`fd07e009`), FX2 (`ab3ae823`) and IR1 (`da9f65e5`), so every row was re-run today.

Checked: P:545-564, P:584-600, P:611-634, P:10680-10746 (prototype live: Quba 1-ci / 2-ci / 4-cü kvartal, QA-SEZON
2-ci, timeline of Quba 1-ci, qa-baxis@qa.az); app `/orchards/f1k1` .. `f1k4`, `f2k1`, `f2k3`, `f2k4`, «Bütün bağlar»
f1k1, the «Bu sezon su» link; 1280 and 390; roles sahib, menecer, baxis, muhasib, aqronom. Out
`A-cells-app-{1280,390}.txt`, `A-cells-proto-1280.txt`, `A-extra-app-1280.txt`.
Result: pass

Holds (measured): grid 445 wide at 285,281, columns 214.5 / 214.5, gap 12 / 16 (390: 324 at 33,318) both sides; label
11px / 400 rgb(148,163,184), value 13px / 600 rgb(15,23,42). Cell order equal (I-1). Density / bearing year, lakes,
«Bu sezon su» (link 188x31, 390 154x45, 13px / 600 rgb(3,105,161), title «Göllər bölməsinə keç»; opens
`/irrigation?tab=journal`; Mühasib text only, Q115 b). Lease cell f1k2 «120 ₼/ha/il · illik ≈ 475 ₼ (sistem 3,96 ha) ·
İllik · müqavilə: 1 Mart 2021 → 1 Mart 2031»; f2k1 area warning 215x124 (390 154x178) 12px rgb(146,64,14) on
rgb(255,251,235) = prototype QA-SEZON 2-ci. Field materials «Sahədəki materiallar · 4 qeyd» 445x40, closed first, rows
445x55 with «Anbara qaytar» 109x36 / «Yararsız» 73x36; return dialog 430x371 (390 350x372), «»/«0» no error, «-5» →
«5», «99999» → max text, Escape / outside click keep it, double click writes once (8 400 → 8 395). Loss dialog
«Yararsız — ziyan, yoxsa maya?», FIFO line, «Seçin» rgb(203,213,225) not-allowed and its text, «Ziyan yaz»
rgb(180,83,9). Timeline «16 hadisə», chips 36 high, 15 rows newest first with the four dot colours, «Daha çox göstər (1
qalıb)» 445x44 → 16, filter kept on the next kvartal (Q116 a), empty filter text. View roles and «Bütün bağlar»: every
cell, list without buttons, timeline. No page scroll.

| id  | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | prototype       | app                                                                                                       |
| --- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- | --------------------------------------------------------------------------------------------------------- |
| G-7 | nit      | Rows false today and not among the header's seven corrections (the split files carry the right text): I-7 / B-9 «Q115 default a … placeholder page today» (answered Q115 b, `MORNING_QUESTIONS.md:1181`; link to the real `/irrigation?tab=journal`); I-15 «the mock refuses a non-orphan today (409)» (a non-orphan return works live, Məftil 8 400 → 8 395); «Open owner questions» Q115 / Q116 «New» (answered b / a) and «Q102 (open)» (answered a, `:1042`); «Observed, out of range» «Ölçü … tutum 5 880 ağac» (since LF2 «3,9 ha · 5 710 ağac · tutum ≈5 880 · 84 cərgə»). A «superseded, see b15a..d» pointer on these rows would stop a misread. | P:10701         | `ParcelAttributes.tsx:153-158`; `A-extra-app-1280.txt`; `A-cells-app-1280.txt` «M after return», «C f1k1» |
| G-8 | nit      | Rows corrected only by the header note, still wrong in the table: I-2 «no thousands space» (app «~1 515»; header (5)); I-39 and every «Aqronom is sent to the list» (Aqronom stays on `/orchards/f1k1` and reads all; header (4), LND-27); B-20 «cərgə 1–84» (live «bütün kvartal»; header (1)). No action beyond G-7's pointer.                                                                                                                                                                                                                                                                                                                          | P:10683 «~1515» | `A-cells-app-1280.txt` «C f1k1», «R aqronom@shoomla.az url: /orchards/f1k1», «M open»                     |

Not verified: the 2 % warning edge, a decimal fee «120,5», density «—», a locked-period loss and 31-event paging
(test-only rows, as the split files say); the Jurnal tab's active colour after the link.

## 4. bw2-names.md

Checked: `/orchards`, `/orchards/:id`, `/plantings` (list, `?parcel=` panel, row map, Sezonlar, «Yeni əkmə» sort
picker), `/field-work` (journal Sİ-007 / Sİ-008 / Sİ-009 / Sİ-024, entry details, «Davamiyyət tabeli» 2026-10); 1280 and
390; Owner only. Setup inside the page through the app's own API (same MSW handlers as the Registry dialogs): user
product + sort + planting then deleted; user product / sort renamed; staff emp-f1-1, emp-f1-2 and category
«Göylərdən» deleted; Golden and driver emp-f1-3 switched off. Out `D-names-live.txt`, `D-land-list.txt`,
`D-vitest-bw2.txt` (19/19), `D-vitest-registry.txt` (46/46).
Result: fail

Holds (measured): no request carries `includeDeleted` (91 requests per width; the five catalogue reads send only
`farmId` / paging; grep of `src/features` empty); the mock answers 422 to `includeDeleted` on all five lists
(`db.ts:359-364`). A deleted product and sort keep their names on the Əkmələr heading, panel, rows, land detail «D
Silinən bağı», land row and 390 card; no «— bağı». A renamed product shows its current name on kvartal readers (Q463 b)
while the planting keeps the written sort. Switched-off Golden keeps its name on list, panel, Sezonlar and the Sİ-007
fact and leaves the «Yeni əkmə» picker. Deleted category and staff are named on journal lines, details and the October
sheet; the switched-off driver stays on Sİ-007. AN-280 (`API_NEEDS.md:293`) and BR-22 (`w9/BACKEND_REQUESTS.md:296`,
`REQUESTS-2026-12.md:393`) exist. P:9696 / P:9671 confirm the prototype keeps names as text on records. No overflow.

| id   | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | prototype                                      | app                                                                                                                                                   |
| ---- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-9  | risk     | The inventory still states the BW2 product-name order that OA3 (owner Q463 b) reversed: «`(productId, stored?) => stored ?? list name ?? '—'`» (:35-36), N-17 «the land list, the plantings list and the panel keep «Alma»» (:51), the call-site table «stored» / «stored, then the list» (:61-66). The app reads the list first, the stored name only after a delete; live «D Köhnə» renamed «D Yeni» reads «D Yeni» on the heading, panel and land row.                                                                      | n-a (Q463 b, `MORNING_QUESTIONS.md:1890-1907`) | `src/features/land/hooks/useProductName.ts:8-11`; `PlantingsView.tsx:325-326`; `D-names-live.txt` «panel B»; `D-land-list.txt`                        |
| G-10 | risk     | Test N-17 «a product and a variety renamed … keep the old names» cannot fail on its product half and asserts the overturned rule: it renames the system product «Alma» (`systemKey` APPLE), whose label comes from i18n by key, so the heading stays «Alma» whatever `useProductName` does (the mock even refuses a system rename, 422 3.10.5-system). Only `oa3CurrentProductName.test.tsx` (clears `systemKey`, :24-25) covers a real rename.                                                                                | n-a                                            | `src/test/plantingsLandNamesBw2b.test.tsx:190-198`; `mocks/fixtures.ts:481`; `registry/systemLabels.ts:166-168`; `mocks/handlers/products.ts:237-239` |
| G-11 | nit      | N-3, N-4, N-11 .. N-16, N-20 describe deleting seed system rows («Alma», «Fuji», «İplə bağlama», «Həmyəlidən gələnlər» with an open balance) that the app refuses (R-33, open balance); tests reach them only by `softDelete` on fixtures. The live run reproduced each reader with user rows (all hold). A record with a deleted task type is not reachable live in f1 (no line uses a user task type): N-4's task half verified in code only (`useFieldWorkLookups.ts:43-44`). DoD 5 asks for a seed that reaches the state. | n-a                                            | `varieties.ts:300`, `products.ts:270`, `workerCategories.ts:315-321`; `D-names-live.txt` «setup»                                                      |

Not verified live: roles other than Owner and «Bütün bağlar» (same hooks for every role, code only).

## 5. bw2-readers.md

Checked: grep of `src/features` for every name lookup (`taskType(...)?.name`, `categoryName(`, `personName(`,
`varietyName(`, `productName(`, the five catalogue queries); live `/irrigation` «Jurnal» at 1280 and 390 before and
after deleting emp-f1-1; Owner. Out `D-irrigation-names.txt`.
Result: fail

Holds (measured): every request site sends no `includeDeleted`; the three tests the map lists now assert 422
(`registryCatalogRcvDelete.test.tsx:63,86,106`, `registryStaffRs1a.test.tsx:330`, `registryWorkersRs2a.test.tsx:237`,
passing); every «none» row now has a record field (AN-280); the pickers filter `active`, including the two the map
flagged (`ExpenseDrawer.tsx:336-342`, `PaymentDialog.tsx:241-242`); plan-time readers (`PlanDrawer.tsx`) read live
rows by design.

| id   | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | prototype                                    | app            |
| ---- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- | -------------- |
| G-12 | bug      | Reader missing from the map and from AN-280 / BR-22: the irrigation journal and the log dialog name the responsible employee (and a work row's task type) from the catalogue lists only; `IrrigationJournalRowDTO` has ids, no name. Live after deleting «Elşən Quliyev» (emp-f1-1): «19.10.2026 · Suvarma · Test · məsul: —» and «18.10.2026 · Sİ-017 · Suvarma · məsul: —» at 1280 and 390 (before: «məsul: Elşən Quliyev»), while the field-work journal keeps him on its own lines. The prototype stores and prints the name as text. Q450 a / R-25 cover the rule; AN-299 covers only user names. Needs a stored name on the journal row / log (AN + BR, «frontend logic first») and the mock carrying it. Task-type half same code pattern, not verified live (no water line with a user task type). | P:10385 (log `resp`), P:10388 (`resp:(w.resp |                | '—')`, `type`), P:10397 (`resp:String(irLF.resp).trim()`) | `src/features/irrigation/hooks/useFarmLookups.ts:33-35`, `:45-46`; `JournalRow.tsx:34,39`; `LogDialog.tsx:73,78`; `irrigation/schemas.ts:9-25`; `D-irrigation-names.txt` |
| G-13 | nit      | The map is stale: request-site lines (`fieldWorkApi.ts:98-111` → :165-179, `landApi.ts:149-153` → :156, `plantingsApi.ts:82-83` → :99), mock comments (`employees.ts:172` → :221, `workerCategories.ts:173` → :209), `useProductName.ts:4-8` → :8-11, the «record field today: none» column (fields exist since BW2), the unfiltered `ExpenseDrawer` / `PaymentDialog` note (fixed); status still «draft input … not live-checked».                                                                                                                                                                                                                                                                                                                                                                        | n-a                                          | files as cited |

## 6. bw5-subicare.md (with OA1, owner Q472 b)

Checked: P:5404-5445, P:12903, P:13057-13073, P:553-554, P:10687-10693; prototype step 1 on «İcarə» live at 1280 / 390
(`B-rerun-bw5-proto-1280.txt`, `B-proto-*.txt`); app wizard create / edit at 1280 / 390 as sahib (`B-own-*.txt`,
`B-edge-*.txt`), en locale, readers aqronom / muhasib / baxis on f1k2, teskilat «Bütün bağlar»; owner answers Q471,
Q472 (`MORNING_QUESTIONS.md:1974-1991`, `docs/questions/open-2026-11-23.md:257-268`), OQ-2 c, OQ-18, OQ-19; OA1 commit
`4d68943`; `oa-small-slices.md`. Tests `landSubicareBw5` green (`B-vitest.txt`).
Result: fail

Holds (measured): options «Mülkiyyət, İcarə, İcarə (pai), Subicarə», default Mülkiyyət; select 774,383 458x43 (390
24,638 342x43) = prototype; on «Subicarə» the field «İcarəyə verən *» 928x43, the «İcarə» panel 928x237 at 304,668 (390
342x237, 3 px lower, recorded in the BW5 build); pay «İllik / Rüblük»; required owner text; fee «abc» / «-5» refused,
«0» / «1,5» accepted; start after end text and «Növbəti» off (= prototype P:13057 / P:13060); Escape keeps the wizard.
Create one POST on a double click, nested `tenure: SUBLEASE`, `contractAreaM2: 30000`, `leaseFee: 12000`, QUARTERLY;
detail «Subicarə — Quba Bələdiyyəsi», «120 ₼/ha/il · illik ≈ 360 ₼ (müqavilə 3 ha) · Rüblük · …». Edit opens on
«Subicarə»; to «Mülkiyyət» sends `tenure: OWNED` with every lease key null; f1k2 «İcarə» → «Subicarə» keeps fee, pay,
dates. muhasib@ / baxis@ read the terms, no write. en «Sublease», «Lessor *». No console error, no overflow.

| id   | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | prototype                                             | app                                                                                                                                                             |
| ---- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-14 | risk     | OA1 (owner Q472 b, `4d68943`) has no inventory rows: `oa-small-slices.md` has no OA1 section (gate agent grep: no «OA1» match), `task_plan.md:796` / `:810` and `progress.md:117` name none, and the test cites rows «OA1-1, OA1-2» that exist in no file (grep of `docs/inventory`: none). BW5, its home, still says Q472 a: line 3 «defaults Q471 a, Q472 a», S-2 «Torpaq sahibi *», Q-BW5-2 «Default: a»; the wiki too (`wiki/modules/Orchards and Land.md:655-658`). The app shows «İcarəyə verən *» on «Subicarə» only (measured). | P:5417 «Torpaq sahibi» (no Subicarə in the prototype) | `wizard/TenureFields.tsx:56`; `az.json:1598`, `en.json:1598`; `src/test/landSubicareBw5.test.tsx:64-87`; `B-own-1280.txt` A2, A10, A12                          |
| G-15 | risk     | S-16 says aqronom@ reads the «Subicarə» type and the terms; since FX2 (FX2-19) the Aqronom gets no fee, pay or annual sum: the cell reads only «müqavilə: 1 Mart 2021 → 1 Mart 2031», no `lease-schedule` request. The row and its built line (checked muhasib@ only) do not match the app. Owner side: G-17.                                                                                                                                                                                                                           | P:553-554 (fee shown to every reader)                 | `ParcelAttributes.tsx` LeaseTerms (`readsFinance`); `mocks/handlers/tenure.ts` `cardFor`; `B-own-1280.txt` «B aqronom»                                          |
| G-16 | risk     | S-17 built line «teskilat@ «Bütün bağlar» opens the same wizard with the four kinds» is false: teskilat@ lands on «Sezon Bağı» (the builder's 1 add button came from there); on «Bütün bağlar» there is no «Kvartal əlavə et» (0), the view-only note shows, a kvartal (f4k1) has 0 write buttons, as OQ-2 c requires. Behaviour right, claim unsupported.                                                                                                                                                                              | P:280-282 (OQ-2 c overrides)                          | `LandView.tsx` (`canWrite = roleCanWrite && farmId !== null`); `B-own-{1280,390}.txt` C; `scripts/parity/s3-bw/out/bw5-app-1280.txt` S-17                       |
| G-17 | q        | Should the Aqronom see the lease fee, pay and annual sum on a kvartal? See «Owner questions».                                                                                                                                                                                                                                                                                                                                                                                                                                           | P:553-554, P:10689                                    | `ParcelAttributes.tsx` LeaseTerms; `docs/inventory/drafts/fx2-contract-main.md:31` FX2-19                                                                       |
| G-18 | nit      | Under «İcarəyə verən *» the placeholder still reads «— torpaq sahibini seçin» and the hint «Reyestr → Tərəflər → Torpaq sahibləri …» (en «— choose the landowner»): two names for one person in one field. Q472 b keeps the list; it does not decide this wording.                                                                                                                                                                                                                                                                      | P:5417-5419                                           | `TenureFields.tsx:59`, `:81`; `az.json:1599-1600`; `B-own-1280.txt` A2, D                                                                                       |
| G-19 | nit      | BW5 says the stale P:12733 cite was fixed in `LAND_SPEC.md`; `:251` was, `:478` (L-10) still cites P:12733 (the options are at P:12903).                                                                                                                                                                                                                                                                                                                                                                                                | P:12903                                               | `docs/design/LAND_SPEC.md:478`                                                                                                                                  |
| G-20 | nit      | The builder's `scripts/parity/s3-bw/bw5-app.mjs` no longer runs since OA1: it looks for «Torpaq sahibi» (S-1 .. S-6 time out) and seeds `leaseAreaM2` (now `contractAreaM2`, BW8e2). PARITY_GATE point 6 wants it re-runnable.                                                                                                                                                                                                                                                                                                          | n-a                                                   | `B-rerun-bw5-app-1280.txt`                                                                                                                                      |
| G-21 | nit      | «Prototype facts» miss the detail rule `isLease: (meta.tenure                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |                                                       | '').indexOf('İcarə')>-1` (a «Subicarə» kvartal would show no terms in the prototype). The app shows them (Q471 a), which is right; the fact list is incomplete. | P:10687 | `ParcelAttributes.tsx` (terms for every non-OWNED kind) |

## 7. bw8e-land-tenure.md

Checked: `api/openapi.json` for every DTO the rows name (`B-openapi.txt`); `contractDrift.ts:401-468`; BR cites in both
BR files; all 37 cited AN exist in `API_NEEDS.md`; app `/orchards` (Quba, Şamaxı, «Bütün bağlar»), `/orchards/f1k1`,
`f1k2`, `f1k3`, `f2k1`, `f2k2`, `f2k4`, create / edit wizard, «Sil», archive, restore, lakes, the field-work plan drawer
and completion, the Əkinlər drawer; 1280 (every builder script re-run unchanged through the lock, `B-rerun-bw8e{1..4}-
app-1280.txt`) and 390 (`B-rerun-bw8e3-app-390.txt`, `B-own`, `B-fail`); roles sahib, aqronom, muhasib, baxis, sezon,
teskilat. BW8e is a contract slice with no prototype element of its own; the lease cell P:553-554 / P:10689-10693 read
in code only (not opened live on a leased kvartal: not verified). Tests `contractBW8e1..4`, `landKvartalExport` green.
Result: fail

Holds (measured): list `GET /v1/parcels?farmId,page,limit`, `/farms/f1`, `/parcels/groups`; «Bütün bağlar»
`/farms/rollup` and detail `?farmId`. Create keys `clientUuid, farmId, irrigation, productId, rowGroups, rowSpacingCm,
sectionGapCm, startPoint, tenure, treeSpacingCm` (no null, no `trellis`), nested tenure the eight
`ParcelTenureFieldsDTO` keys, then `POST /parcels/{id}/trellis`; one POST on a double click. Edit PATCH keys inside
`UpdateParcelRequestDTO`, 423 dialogs and `applyImpact: true`. «Sil» f2k4 `links` → DELETE `?farmId` → list; archive
refuses «ab», sends `{archiveReason, farmId, status, updatedAt}`; restore `{farmId, status, updatedAt}`. Tenure PATCH
= `UpdateParcelTenureRequestDTO` (ten keys), first edit `updatedAt: null`, 450 001 ₼ 422 text under the fee, pai f2k2
«— haqq qeyd olunmayıb». Lakes create `?farmId&active=true&page&limit`, a switched-off lake keeps its name. The rows the
builder left «not live» now run with injected failures at both widths (`B-fail-*.txt`): E3-15 links 404 → archive
dialog with «Səbəb (məcburi)»; E3-16 DELETE 422 → toast, kvartal stays; E1-14 / E1-15 404 → two «Məlumat yüklənmədi …
Yenidən cəhd et» blocks; E2-12 422 `3.10.5-fk` → the landowner text in the open form; E3-5 preview 404 → «—», create
still works. No overflow.

| id   | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | prototype      | app                                                                                                                                                                                                             |
| ---- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-22 | risk     | The inventory describes the contract of `82533ed`; the app follows `cdf4568` since FX2 (`ab3ae823`) and BW8f4, and rows contradict it: header «Backend: `82533ed` (= `api/openapi.json`)» (SOURCE.md: `cdf4568`); section 2 tenure GET (`leaseFee` / `leasePay` now optional, absent without the finance read) and lease-schedule (403 for such a role); `LakeResponseDTO` W12 keys; E4-4 «Aqronom … tenure, schedule read as today» and the BW8e4 build line «the Aqronom sees … illik ≈ 475 ₼» (live: only `/tenure`, no `lease-schedule`, cell without fee / sum / pay); E4-5 «`GET /lakes/options` still sent (#1 `pending`, BR-45)» (entry gone, the completion reads `GET /v1/lakes?active=true`; `REQUESTS-2026-12.md:33` lists it done and `:241` BR-45 is now «Water correction rights», so the BR-45 cite in E4-5 and section 9 is stale); E4-8 «`PUT /parcels/{id}/maturity` unchanged» (now `PATCH /seasons/{id}/parcels/{parcelId}`, #19 removed by BW8f4); E1-8 / section 4 `seasonWater` as a parcel extra (now `GET /v1/irrigation/parcels/{id}/season-water`); section 1 «Q463 open (built a)» (Q463 b built, OA3, `MORNING_QUESTIONS.md:1905-1906`). | n-a (contract) | `api/SOURCE.md`; `B-openapi.txt`; `ParcelAttributes.tsx` LeaseTerms; `src/test/contractBW8e4.test.tsx:229`, `:247-248`, `:334`; `B-own-1280.txt` «B aqronom»; `B-rerun-bw8e4-app-1280.txt` «aqronom lease cell» |
| G-23 | nit      | Section 10 names the tests `src/test/landContractBw8e<n>.test.tsx`; the files are `src/test/contractBW8e<n>.test.tsx`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | n-a            | `src/test/contractBW8e1.test.tsx` .. `4`                                                                                                                                                                        |
| G-24 | nit      | The wiki API table still documents the old tenure / schedule shapes (`{annualAmount}` «inferred», no `ownerName`, `contractAreaM2`, `areaBasis`); the BW8e2 build note lists it «Not done» (conflict 9), still open.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | n-a            | `wiki/modules/Orchards and Land.md:501-502`                                                                                                                                                                     |

Not verified: whether the real backend accepts `tenure: OWNED` with every lease key `null` (the mock does,
`B-own-1280.txt` A11); `bw8e1`, `bw8e2`, `bw8e4` builder scripts at 390 (lock queue).

## 8. bw8f-plantings.md

Checked: openapi every `/v1/plantings*` and `/v1/seasons*` operation (`C-openapi.txt`); `contractDrift.ts:467-528`; BR
and AN cites; owner answers Q529 .. Q536 (`MORNING_QUESTIONS.md:2583-2675`, `docs/questions/open-2026-11-23.md:380-490`),
Q19 a, Q58 a, OQ-2 c, OQ-25 a; prototype source P:7285-7292, P:8990-8996, P:13478-13484, P:13610-13662, live Quba 1-ci
loss / move dialog (`C-proto-1280.txt`); app `/plantings` (all parts) and readers `/orchards/f1k1`, `/orchards/f2k4`,
`/registry/losses`, `/finance?tab=cost-price`, `/field-work`; 1280 and 390; roles Sahib, Menecer, Baxış, Mühasib,
Aqronom, Operator, teskilat, bos, «Bütün bağlar». Out `C-bw8f{1..4}-{1280,390}.txt` (builder scripts re-run unchanged),
`C-edge-*`, `C-noroute-*` (every pending route 404, set before login), `C-roles-1280.txt`, `C-all-*`.
Result: fail

Holds (measured): the four builder runs give the same wire and texts as `scripts/parity/s3-bw/out/bw8f*-app-*.txt`
(diff only dates, ids and the maya figures of G-26). Every write body matches its openapi key set (create, block
create, PATCH, loss, move, replant, fill, void with `{reason}` body (Q531 a), harvest marks, bearing year, close,
reopen). Drift: `slice: 'BW8f'` count 0, the ten `pending` entries exist with their BR, removed ones gone; every BR
cited exists in both files and every AN cited exists (AN-293 .. AN-296 at `API_NEEDS.md:301-304`); new i18n keys in az
and en. With pending routes 404: KPIs, cells, panel header and maturity «—» (F1-12, F1-13); «Tarixçə» keeps loss lines
(F1-14); loss dialog saves (F3-8); replant «maksimum — ağac» (F3-15); «Sil» disabled «Tezliklə» (F2-17, Q530 b); drawer
calc «—», create enabled (F2-6, F2-10); Sezonlar «— təyin edin» (F4-4, F4-9). Edge set: loss qty empty / 0 / abc / -3 /
2.5 keep save off with the range text (prototype grey not-allowed); typed reason «Su» → «Ən azı 3 simvol yazın»;
default reason «Quruma» = prototype first item (P:13611); double clicks on loss, void, replant, drawer create and close
send one write each; void «abcd» → P:13660 toast; bearing year focus + Tab, 1900, 2200 send nothing (F4-12). Roles:
Baxış no write; Menecer writes without «Sezonu bağla» / «Yığım bitdi» (F4-18); Mühasib no «Əkmələr» (Q19 a); Aqronom no
nav; Operator reads `GET /v1/plantings?farmId=f1` in field work (Q536 a); «Bütün bağlar» view only (OQ-2 c). Dialogs
fit at 390; no overflow.

| id   | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | prototype                                      | app                                                                                                                                                                 |
| ---- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-25 | bug      | «Sezonu bağla» with the close-checks read missing (404, the real backend's state: route `pending`, BR-08) shows a `role=alert` «Qeyd tapılmadı.» in the warning colour above the date on every close. Every other pending read of the slice treats 404 / 422 as «no route» (`isNoRoute`: `SeasonsPanel.tsx:401`, `ReplantDialog.tsx:42`, `DeletePlantingDialog.tsx:54`, `LossDialog.tsx:120`, `PlantingKpis.tsx:50`); the close dialog does not. Against Q494 a («a 404 … shows «—»») and the BW8f1 rule (only a 500 keeps the error box). F4-14 and the drift note promise only «the reason box and the save», which hold.                | n-a (the prototype computes the checks itself) | `CloseSeasonDialog.tsx:287-290` (`checks.isError` → `errorMessageKey`, no `isNoRoute`; re-read by the gate agent); `C-noroute-1280.txt` «close dialog», same at 390 |
| G-26 | risk     | Two harvest figures for one Quba Alma season on `/plantings`: the Sezonlar sort table (finance maya read, BW8j5) gives Golden «3,5 t (+120 cavan)», Fuji «1 t», «mayaya: 4,5 t», Redhaven «0 kq»; the Kvartallar list / card / close check give Golden 3,5 t + 1,5 t, Fuji 600 + 400 kq, «Yığım faktı var — 6 t», Şaftalı «4 t». The builder's BW8f4 run (2026-11-21) had Golden «5 t», Redhaven «4 t», so F4-19 «as today» no longer holds: the finance mock's maya and the plantings mock's summary read different harvest data. Mock only (D-f2 hands the maya to BW8j), but the owner sees 4,5 t and 6 t for one season on one screen. | not opened in this state                       | `src/mocks/handlers/finance.ts:4106-4186`; `C-bw8f4-1280.txt:3`, `:28` vs `C-bw8f1-1280.txt:3`; `scripts/parity/s3-bw/out/bw8f4-app-1280.txt:4`                     |
| G-27 | risk     | Backend requests missing for what the slice keeps on the mock: AN-293 (moved count, Q532 b), AN-294 (`shortage`), AN-295 (replant maximum), AN-296 (per-range overrides, Q529 c «AN-296 asks the backend»), AN-59 (Operator / Aqronom plantings read, Q536 a «goes to the backend as a BR») are in no BR of `w9/BACKEND_REQUESTS.md` or `REQUESTS-2026-12.md` (gate agent grep: no `AN-29[3-6]`, `AN-59`, `replant-check`, `row-trees`). Drift #5 `GET …/replant-check` and #6 `GET /v1/plantings/{id}/row-trees` cite BR-39, which names neither route. Against «frontend logic first» (owner 2026-11-30).                                | n-a                                            | `src/mocks/contractDrift.ts:500-511`; `docs/API_NEEDS.md:301-304`; inventory §9                                                                                     |
| G-28 | nit      | §9 still calls AN-293 .. AN-296 «Proposed (not filed; temporary ids …)»; they are filed.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | n-a                                            | `bw8f-plantings.md:274-285`                                                                                                                                         |
| G-29 | nit      | §12 shows Q529 .. Q536 with «Tövsiyəm» only; answered 2026-11-30 (Q529 c, Q530 b, Q531 a with the loss-reason note, Q532 b; Q533 .. Q536 empty = recommendation). §3, §5, §6, §13 describe the pre-build state unmarked (e.g. §13 item 10 «409 STALE_UPDATE», fixed in BW8f3).                                                                                                                                                                                                                                                                                                                                                             | n-a                                            | `bw8f-plantings.md:93-112`, `:620-671`, `:677-699`                                                                                                                  |

Not verified: P:13642 (a prototype move into a kvartal without a manual bearing year copies the source kvartal's year,
`userKvMature`): no inventory row names it and the mock move (`mocks/handlers/plantings.ts:1057-1089`) does not do it,
but the prototype move did not save in the run, so the state was not seen (not raised as a finding; worth a row and a
live check). The real backend's 422 shapes and DELETE body (§14). e2e specs not read.

## 9. plantings-drawer-next.md

Checked: the five slice inventories it names (`plantings-drawer-place.md`, `-calc.md`, `-ranges.md`, `-checks.md`,
`-save.md`: all `Status: complete`) and their gate reports (closed / pass, 2026-11-05 / -06); `wiki/prototype/Planting
Drawer Logic.md` §5, §7; AN-26, AN-32, audit PL-05, PL-32 .. PL-37 exist; P:4989, P:5020, P:5062, P:5119, P:13427,
P:14787, P:16662; live drawer 1280 / 390 (`C-drawer-*.txt`, `C-all-*.txt`).
Result: pass

Holds (measured): empty form save `rgb(203,213,225)` not-allowed (P:16662); «Canlı hesablama» 0 / 0 / «0,00 ha» empty,
«9 · 630 · 0,42 ha» for Golden 1-9 with the «same» banner; overlap capacity text; reverse range and out-of-range
banners; free run save `rgb(22,163,74)`; date cleared grey; 1985 warning, not blocking (PL-05); age / lifespan refusals
and accepted values (D5); Escape closes with no write; drawer 0..390 at 390, 330..1280 at 1280; «sort/tarix
fərqləndir», «İnterval əlavə et» (D3).

| id   | severity | finding                                                                                                                                                              | prototype | app                                                        |
| ---- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ---------------------------------------------------------- |
| G-30 | nit      | Stale index: «Status: draft … each slice becomes its own inventory … when it starts», only D4 / D5 marked done; D1 .. D3 are complete too (gates closed 2026-11-05). | n-a       | `docs/inventory/drafts/plantings-drawer-next.md:3`, `:5-6` |

## Withdrawn candidate findings (checked against the owner answers)

- LF1: Menecer reads the term names as text where the prototype lets a Menecer write - Q340 b
  (`docs/questions/registry-staff-settings-rs.md:733`); only the doc is wrong (G-1).
- LF1: «Bütün bağlar» text in place of writable buttons - Q392 a; view roles text, not button + refusal toast - Q393 a,
  OQ-25 a; the term per orchard - N5 a (`MORNING_QUESTIONS.md:85`).
- LF2: «tutum ≈N» in the ledger row and phone card (prototype: detail only) - Q394 b, Q402 a; KPI «Ümumi ağac» in place
  of Q119 a «Ağac (tutum)» - Q403 a.
- Cells: az-AZ number format («~1 515», «2,2 m») - header correction (5), `wiki/overview/Code Conventions.md:249`;
  «Seksiya bölgüsü yoxdur · 300 m» vs «Seksiyasız» - F1 / Q128, out of this inventory; field-material buttons hidden for
  view roles and «Bütün bağlar» - OQ-25 a, OQ-2 c; «Bu sezon su» text for Mühasib - Q115 b; loss dialog 880x453 vs
  880x430 - listed nit G-8 of `land-b14d-b15`; no «Yadda saxlanıldı» toast before the loss toasts (P:10261) - I-22 n-a,
  B9b gate G-11.
- BW5: outside click closes the wizard at 1280 (prototype keeps it) - OQ-18 (`land-parcel-wizard.md:28`); fee «-5»
  refused (prototype accepts) - OQ-19 a; lease panel 3 px lower at 390 - recorded in the BW5 build; the Aqronom's hidden
  lease money as a code bug - the backend sends none (C 2.1); asked as G-17, the stale rows are G-15 / G-22.
- BW8f: Escape / outside click close the loss dialog - OQ-18 / OQ-24 (`plantings-loss-dialog.md:33`); Baxış without
  write buttons - OQ-25 a; the close still asks a reason when the checks read is missing - F4-14 states it, Q531 note.
- BW2: finance record names (join by id, then the stored text, BR-22) - BW8j, not a BW2 reader; `TodaySection.tsx`
  `CrewPay` list-only category name - the «—» state is unreachable (a category with open wages cannot be deleted,
  `workerCategories.ts:315-321`; `CrewName` not verified); the uppercase «D SİLİNƏN BAĞI» and the «—» data column were
  checker selector / empty-column effects, not names.

## Owner questions

- G-17 (q) - Aqronom and the kvartal lease money. Mapped first: Q120 a (Aqronom field-work wages masked,
  `MORNING_QUESTIONS.md:1237`), Q27 b (`:70`, `:349`: the Operator / Aqronom see the driver pay amount, not the rate),
  LND-27 (Aqronom reads Bağlar & Torpaq), FX2-19 (builder decision, `fx2-contract-main.md:31`). None names the lease fee,
  so it is asked. Context: the prototype shows the fee, pay and annual sum to every role that opens the detail
  (P:553-554, P:10689); backend `cdf4568` (C 2.1) omits `leaseFee` / `leasePay` and answers `lease-schedule` 403 for a
  role without the finance read; the app follows it. Choices: a) keep it hidden for the Aqronom (the Q120 a pattern);
  b) show it and file a BR for the Aqronom's tenure money read. Default: a. Blocks only S-16 and E4-4's money part.

No other question: G-9 / G-10 follow Q463 b, G-12 follows Q450 a (needs AN / BR and the fix, no decision), G-25
follows Q494 a, G-27 follows the 2026-11-30 «frontend logic first» rule and Q529 c / Q536 a.
