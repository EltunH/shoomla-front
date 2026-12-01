# Gate: bg1a-registry-catalogues (group gate BG1a, round 1)

Date: 2026-12-01
Checked: prototype `sources/agri FMS.dc.html` live at 127.0.0.1:8090 with owner data `agri-data-2026-11-03.json`
(Sahib, Quba Bağı; Mühasib for the read-only banner), 1280 and 390, P:ranges per section; app http://localhost:5173
`/registry/{units,losses,products,varieties,tasks,materials,categories,workers}` plus readers (`/plantings` loss dialog
and drawer, `/orchards` kvartal wizard, `/field-work` plan drawer, `/materials` purchase drawer and tara type form,
`/finance` expense / income / investment drawers and «Ziyan» write-off), widths 1280 / 390, roles sahib, menecer,
muhasib, baxis, sezonbaxis, aqronom, operator, teskilat, yeni, sezon, and «Bütün bağlar» as sahib and teskilat.
Contract `api/openapi.json` (`cdf4568`). Scripts `scripts/parity/gates/bg1a/` (prefix A units / frame / BW1, B losses /
varieties / OA10, C products / tasks / OA8, D materials / fin categories, E BW8b cross-cutting), outputs in `out/`.
Result: fail
Overall: fail (round 2, 2026-12-01: 0 bug, 2 risk, 5 nit, 0 q; see «Round 2» at the end)

Round 1 ran as five parallel checkers under one gate agent. Counts: 4 bug, 12 risk, 22 nit, 0 q. Two candidate
findings were withdrawn after checking the owner answers (end of file).

Every prototype measurement below comes from a live run unless it says «code». «not verified» marks what no checker
ran.

## 1. registry-catalog-frame-units-rc1.md

Checked: P:16533-16537, P:16568-16571, P:8172, P:13005-13012 (code); prototype live units rows, base detail, creates
«Kiloqram» / «kq» / «Ədəd.» / «TEST» (`out/A-units-proto-1280.txt`); app list, search, sort, detail, create, edit,
switch, delete, roles, «Bütün bağlar», phone select, en, wire (`out/A-units-*.txt`).
Result: fail

Holds (measured): 9 system rows then user rows, «Reyestr · 15 qeyd», off row opacity .5 / .6; search counts (kilo 1,
çəki 2, spaces 15, «zzzz» empty text); sort asc / desc / off kept across tabs (Q202 a); base detail 880×299 / 350×279
«Bağla» only; create 880×345 / 350×339, name max 120, duplicates «Kilogram», «KILOGRAM», «dəst», «DƏST», «test»,
«Bağlama» refused with the field error, double click one row; edit 880×386 / 350×417, rename clash text; switch
confirm, Escape keeps it on; delete 880×261 / 350×278, double click one DELETE; Menecer no «Sil»; Mühasib / Baxış /
sezonbaxis three columns and banner; Operator / Aqronom no Reyestr (P:7864-7869); «Bütün bağlar» no write control.

| id  | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | prototype                                                                                             | app                                                                                                                                                                                                                                                                                                                            |
| --- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| G-1 | bug      | A user unit with a system unit's shown name is saved as a twin: «Kiloqram» / «kq2» and «kq» / «kq» give «Yadda saxlanıldı», two «Kiloqram» rows then show in Vahidlər and every unit picker; the inline «+ Yeni vahid» of «Yeni material» does the same («Vahid əlavə olundu: Kiloqram (k2)»). Q498 a names exactly this case («kq» next to «Kilogram») and is built on the other six forms; Q207 a (narrow key) refuses a name equal to any unit. bw8b-registry-catalogues.md:468 records it as «Not built».                              | live: «Kiloqram» create refused, rows stay 9; «Ədəd.» refused (`out/A-units-proto-1280.txt`); P:16569 | `UnitFormDialog.tsx:35-60` has no `systemLabelClash` (used in LossReason / Product / Variety / TaskType / Material / FinCategory forms); `mocks/handlers/units.ts:47-48` compares stored English names; `out/A-units-app-1280.txt:32,46`, `-390.txt`, `out/A-units-inline-add-1280.txt`; Q498 `MORNING_QUESTIONS.md:2266-2275` |
| G-2 | risk     | The «Ziyan» write-off drawer reads units under its own query key, which unit writes do not invalidate: opened right after a change it still offers the switched-off «QA-Qutu» and lacks the new «Qutu9» (stale up to the 30 s staleTime). The RC1 readers table also misses this reader and the product form's unit select.                                                                                                                                                                                                                | P:8172 (an off unit leaves every picker)                                                              | `WriteOffRecordDialog.tsx:87-90` (`financeKeys.units()`); `unitsApi.ts:502` invalidates products, tasks, fieldWork only; `queryClient.ts:6`; `ProductFormDialog.tsx:47,63`; `out/A-units-writeoff-1280.txt`. The refresh after 31 s is not verified                                                                            |
| G-3 | risk     | An Owner whose scope is not every farm (yeni@ «Test Bağı», sezon@ f4 / f5) sees «Yeni vahid», switches, pencils and «Sil» on Vahidlər; every unit write then fails 403 with «Bu əməliyyat üçün icazəniz yoxdur.» and the dialog stays open. The same user's task form hides «+ Yeni vahid» under Q495 a («vahid yaza bilməyənə düymə görünmür»), so the units tab should hide its write controls for the same caller. Not verified: what the real `/me` returns for an Owner of the org's only farm (the mock counts it as partial scope). | n-a (no farm scope on units in the prototype)                                                         | `CatalogView.tsx:50-58`, `permissions.ts:69-75` (role only), `features/auth/schemas.ts:64-65`, `mocks/handlers/auth.ts:124`, `mocks/handlers/units.ts:60-63`; `out/A-units-allfarms-1280.txt`, `out/A-units-roles-1280.txt`, `out/E-unitscope-1280.txt`                                                                        |
| G-4 | nit      | yeni@ (org-test) sees org-main's user units (15 rows): the mock units table has no organisation.                                                                                                                                                                                                                                                                                                                                                                                                                                           | n-a                                                                                                   | `mocks/handlers/units.ts:71-78`; `out/A-units-roles-1280.txt` «== yeni»                                                                                                                                                                                                                                                        |
| G-5 | nit      | Superseded row texts (app follows the newer decisions): I-3 «deferred Q198 (open)» though Q198 is resolved stale (`OPEN-2026-11-19.md:1625`) and the part 2 tabs are live; I-44 / I-45 / I-46 describe 5 base rows, a «litr · L» user row and «11 qeyd» (now 9 system rows incl. LITRE and «dəst», 15 rows); I-25 still cites G-25, which the inventory's own lines 82-83 call a wrong citation (Q271).                                                                                                                                    | —                                                                                                     | inventory lines 206, 228, 252-254                                                                                                                                                                                                                                                                                              |
| G-6 | nit      | Modals sit about 10 px lower than the prototype on the shared frame: Məhsullar add 200,249 (proto 200,239), category 430,328 (430,317), 390 add 20,252 (20,242); İş növləri add 200,173 (200,162). RC3's «Equal: add modal 880×422 at 200,239» no longer holds. Cause not traced.                                                                                                                                                                                                                                                          | `out/C-proto-1280.txt`, `-390.txt`                                                                    | `out/C-products-app-1280.txt`, `-390.txt`, `out/C-tasks-app-1280.txt`                                                                                                                                                                                                                                                          |
| G-7 | nit      | Escape / outside click close the add modal and the detail; the prototype keeps them open. Accepted frame residual (RC1 I-29, OQ-18 / OQ-24), listed only.                                                                                                                                                                                                                                                                                                                                                                                  | P:4228                                                                                                | live, `out/B-losses-app-1280.txt` «after Escape open: false»                                                                                                                                                                                                                                                                   |

## 2. registry-catalog-losses-rc2.md

Checked: P:7747, P:16430, P:16566-16567 (code and live, `out/B-proto-1280.txt`, `-390.txt`); app `/registry/losses`
1280 / 390, roles sahib, muhasib, baxis, aqronom, menecer, operator, teskilat, yeni; reader: `/plantings` tree-loss
dialog «Səbəb» (`out/B-losses-app-*.txt`, `out/B-warn-app-1280.txt`).
Result: pass

Holds (measured): title «Reyestr · 5 qeyd», five base rows in prototype order; switch 40×22 #16a34a; cells 13 px / 400 /
rgb(71,85,105), row 52; add modal 430,317 420×266 (390 20,320 350×260); edit 420×341 (350×338); phone card 340×90
(Q271 a); switch confirm and toast «Quruma — deaktiv edildi»; the loss dialog drops Quruma and moves the default, and
lists new user reasons before «+ Başqa səbəb…»; warn delete «Bu qeydlə bağlı 1 itki qeydi var — …»; double click one
row; case-only rename saves (Q212 a); rename onto another reason is a field error (Q211 a); «Quruma» refused before any
request (Q498 a); «Bütün bağlar» view only; Mühasib / Baxış «SƏBƏB · MƏNBƏ» only.

| id  | severity | finding                                                                                                                                              | prototype          | app                                                           |
| --- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | ------------------------------------------------------------- |
| G-8 | nit      | I-12 still says «trimmed name ≥ 2 … «Do», «12», «1,5» green»; Q497 a (BW8b2 B2-3) made it 3 characters. Superseded row text; the app follows Q497 a. | P:16430 «Qu» saved | `LossReasonFormDialog.tsx:15`; live «Do» / «Qu» save disabled |

Open on this inventory through shared findings: none (G-7 is an accepted residual; G-28 and G-31 are filed under BW1 /
BW8b).

## 3. registry-catalog-products-rc3.md

Checked: P:2688-2693, P:9883-9887, P:16576, P:16581 (code); prototype live 4 rows, add modal 880×422, category modal
420×266, 390 cards (`out/C-proto-*.txt`); app `/registry/products` 1280 / 390; readers kvartal wizard, planting drawer,
sort form (`out/C-products-app*.txt`, `out/C-product-delete-app-*.txt`, `out/C-allfarms-app-1280.txt`).
Result: fail

Holds: P-1, P-2, P-6..P-13, P-16..P-18, P-22, P-25; P-32 (switched-off Nar / Heyva leave the wizard, drawer and sort
form); P-33 «Bütün bağlar» view only; P-34 Mühasib / Baxış; P-35 phone cards; P-36 one POST on a double click; name
gate «» / «A» / « A » grey, «Al» / «12» green; duplicates «alma», «ALMA», «Nar », switched-off «Heyva» refused with
«söndürülübsə açarla yandırın».

| id   | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                        | prototype                                                                            | app                                                                                                                                                                                                                           |
| ---- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-9  | bug      | Typing a base category that has no products («Üzüm», any of the 10 unused base categories) in «Yeni kateqoriya» toasts «Üzüm artıq var — o seçildi» and filters the table on a chip that is never drawn: «Reyestr · 0 qeyd», 0 rows, no chip pressed (not even «Hamısı»), until «Hamısı» is clicked. No inventory row covers this state (BW8b2 B2-10 assumes the chip exists).                                                                 | RC3 B-28 / P-26, P:16576: toast «… kateqoriyası artıq var.», modal closes, no filter | `ProductCategoryChips.tsx:176` `onPicked={(category) => onSelect(categoryChipKey(category))}` while the chips list only used and user categories; `out/C-products-app2-1280.txt` «after «Üzüm»», `out/C-products-app-390.txt` |
| G-10 | nit      | «meyve» from the product form or «Yeni kateqoriya» creates a second chip «meyve · 1» next to «Meyvə · 7» with no note. RC3 P-21 (map onto «Meyvə», Q218 a) is superseded by Q451 b (ə ≠ e). Product categories are not in the Z-18 list of catalogues that carry «oxşar ad var» (BW1 header, vault `3.10-registry.md:95`) and openapi has no `similarTo` on `/v1/product-categories`, so this is allowed; listed so the owner sees the effect. | P:16581, P:16576                                                                     | `ProductFormDialog.tsx:89-100`; `out/C-products-app-1280.txt` «chips after»                                                                                                                                                   |

Superseded rows, not findings: B-9 / P-19 «saftali» (Q451 b, now created with the amber note), P-16 free-text unit
(Q224 b, unit select with «—»), detail label «Kvartal» (Q128).

## 4. registry-catalog-varieties-rc4.md

Checked: P:7095-7110, P:7642, P:9873-9881, P:16599-16607 (code and live, `out/B-proto-1280.txt`, `-390.txt`, incl. the
Golden Delicious marker before / after a base «Yetişmə» edit and the Mühasib banner); app `/registry/varieties`
1280 / 390, roles sahib, muhasib, baxis, menecer; readers planting drawer, Məhsullar Alma «Sortlar»
(`out/B-varieties-app-*.txt`, `out/B-warn-app-1280.txt`).
Result: fail

Holds: «Yeni sort» 1145,100 105×32 (390 14,135 362×36); seven heads; palette cell 170×45 flex gap 5 px wrap, swatches
20×20 radius 6; double click on a swatch one PUT; base-edit lock box text equals the prototype; storage field errors;
rename onto «Fuji» / «golden» refused; warn delete (Q230 b soft delete, the planting keeps «Aport test»); Gala off
leaves the drawer picker and Alma «Sortlar»; Mühasib / Baxış banner text equals the prototype.

| id   | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                           | prototype                                                | app                                                                                                                               |
| ---- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| G-11 | risk     | «Bütün bağlar» merges sorts by name only, so a same-named sort of another product disappears: after «Fuji» is added under Armud (allowed, Q232 b), the merged list shows only «Fuji · Alma · Payız · 5-9». The prototype also merges by name (P:7642) but its QS-005 suffix kept names unique, so nothing was lost there; BR-05 says rows carry `farmId`. The real backend's `farmId=all` result is not verified. | P:7642, P:16602-16605                                    | `mocks/handlers/varieties.ts:116-124` (`merged` keyed by `varietyApiName`); `out/B-varieties-app-1280.txt`, `-390.txt` «all rows» |
| G-12 | nit      | Williams, a base sort in every prototype orchard (12 rows live), is in no mock orchard (Quba 9 rows, «Bütün bağlar» 11 base rows), so its states cannot be reached. Whether the backend seeds 12 per farm is not verified (RC4 V-4 api-need AN-218).                                                                                                                                                              | P:7095-7110; `out/B-proto-1280.txt` «varieties rows: 12» | `mocks/plantings.ts:148` defines WILLIAMS, `seedVarieties` gives it to no farm                                                    |
| G-13 | nit      | Two rows named «Fuji» (Alma and Armud) get identical accessible names «Rəng: Fuji» / «Redaktə et: Fuji»; a screen reader cannot tell them apart.                                                                                                                                                                                                                                                                  | —                                                        | live palette step (strict-mode locator hit 3 matches)                                                                             |
| G-14 | nit      | Stale wording: V-2 «deferred (Q233 b, answer pending)» though the empty «Cavab:» rule makes Q233 b accepted (`open-2026-11-23.md:10`); V-10, V-18, V-21, V-24 (free text, «(armud)» suffix) are superseded by Q493 a / Q232 b / Q234 b; detail heading «ƏLAQƏLİ» vs prototype «ƏLAQƏLI» (known RC1 residual).                                                                                                     | P:9415, P:17125-17127                                    | inventory rows                                                                                                                    |

## 5. registry-catalog-tasks-rc5.md

Checked: P:9883-9887, P:9904-9908, P:9950-9954 (code); prototype live 11 rows with inherited placeholders «digər
bağdan: 25 cərgə / 6 cərgə / 150 ədəd / 15 cərgə / 600 kq», «İmport», add modal 200,162 880×576 (`out/C-proto-*.txt`);
app `/registry/tasks`, `/registry/workers`, `/field-work` plan drawer task picker and full form, 1280 / 390
(`out/C-tasks-app*.txt`, `out/C-allfarms-app-1280.txt`, `out/C-workers-app-*.txt`).
Result: fail

Holds: I-1..I-14, I-16 (live norm input: «0», «-3», «abc», «12abc», «.», «,», «1.2.3», «1e3» inline error, no PUT;
blank / Tab / same value send nothing; Escape restores; «2,5»+Enter one PUT 2500; clear sends null), I-18, I-19, I-21,
I-22 (Q244 b), I-23, I-25, I-28, I-29..I-35, I-36, I-44, I-49, I-50, I-51, I-52, I-55; Ot biçini off leaves the plan
picker; Operator lands on Sahə işləri. Superseded: I-20 and B4-2 (Fertiqasiya locked «həmişə (fertiqasiya)», owner
decision 3a, `MORNING_QUESTIONS.md:3361`), I-27 (Q494 a), I-42 (B4-9), I-53 deferral stands (Q250 accepted by the
empty-answer rule, `open-2026-11-23.md:7`, `:1882-1897`).

| id   | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | prototype                                                                                                                                       | app                                                                                                                          |
| ---- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| G-15 | bug      | Silent cut against the 2026-11-30 «frontend logic first» rule and DoD 2: the inherited placeholder «digər bağdan: {v} {unit}» (I-17) and the «Bütün bağlar» per-orchard list «{orchard}: {v} {unit}» / «— (bağ seçin — redaktə bağ-bağdır)» (I-15) are gone; every row shows «yoxdur — median işləyir», «Bütün bağlar» shows «—». OA8 deviation (3) dropped them because «BR-29 asks no such value», but AN-225 (`docs/API_NEEDS.md:238`) defines `inheritedNorm` and `normByFarm`, BR-29 (`docs/backend/REQUESTS-2026-12.md:400-403`) does not request them, and no owner answer allows the cut. I-15 / I-17 still say built. Per the rule the feature stays (reading the backend value, «—» until it comes) and the values are requested in a BR. | P:9950-9951; live Dərmanlama «digər bağdan: 25 cərgə», Budama 6, Parsinka 150 ədəd, Ot biçini 15, Məhsul yığımı 600 kq (`out/C-proto-1280.txt`) | `TaskNormCell.tsx:30`, `:108`; `out/C-tasks-app-1280.txt`, `out/C-allfarms-app-1280.txt`; `oa-small-slices.md:260-262`       |
| G-16 | bug      | Detail norm texts regressed: an orchard with no hand norm shows «—» instead of «yazılmayıb — son 10 qeydin medianı işləyir»; «Bütün bağlar» shows «—» instead of «bağ seçin — norma bağ-bağdır». Both are frontend texts from `normMilli: null` / the merged view and need no backend figure (BR-29 confirms the backend uses the median today). RC5 I-26 says built; OA8 S8-21 set «—» with no owner answer.                                                                                                                                                                                                                                                                                                                                       | P:9885; RC5 L-9                                                                                                                                 | `TaskTypeDetail.tsx:36-43`; `out/C-tasks-app2-1280.txt` «detail Budama», `out/C-allfarms-app-1280.txt` «tasks detail Budama» |
| G-17 | nit      | No upper bound on the hand norm: «99999999999» sends PUT `normMilli 99999999999000` and «Yadda saxlanıldı».                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | prototype stores any text                                                                                                                       | `taskText.ts:17-23`; `out/C-tasks-app-1280.txt` «huge»                                                                       |

Aqronom on `/registry/tasks` lands on «Bağlar & Torpaq» with no registry rows or write controls
(`out/C-tasks-app-1280-aqronom.txt`, read by the gate agent). Not verified: CompleteDialog
below-norm with a hand norm; prototype edit / delete / switch states were taken from the builder's RC5 outputs.

## 6. registry-catalog-materials-rc6.md

Checked: P:9414, P:9503-9505, P:9535-9537, P:9772, P:16333, P:16532-16535, P:16573 (code); prototype live 11 rows, add
modal 880×499 with units «ədəd, metr, kq, litr, dəst», categories İnventar / Gübrə-dərman / Ting
(`scripts/parity/gates/bg1a/D-proto.mjs`, console output); app `/registry/materials` 1280 (all parts) and 390 (table,
detail, add); roles sahib, muhasib, menecer, baxis, aqronom, operator, teskilat, yeni, «Bütün bağlar»; reader purchase
drawer live, land wizard / field-work names / fertigation by code.
Result: fail

Holds (measured): 13 rows, «Səviyyə» texts equal; name cell 13 px / 600 / rgb(15,23,42); switch confirm, opacity .5,
toast «Anker — deaktiv edildi»; add 880×499, Gübrə-dərman 880×860; Ting crops are the orchard's products (Q279 a); PHI
«-» / «-3» QS-031 error, «1,5» whole-number error (Q253 a), dose «1.2.3» error; PHI 0 / dose 0,5 / min 2,5 saved and
shown; double click one POST; «anker», «ANKER», «məftil» pick the existing row with no POST (Q255 a, Q498 a); tara
warning without reason, save works (Q252 a); «Topaz 100ec» «Oxşar ad var»; category change asks a confirm naming the
values, cancel sends nothing; Karbamid delete blocked «50 kq qalıq»; purchase picker drops Anker, lists the new
material, «ank» leaves the enabled «+ Yeni material əlavə et…» (Q260 a); Mühasib / Baxış three columns; Menecer no
«Sil»; «Bütün bağlar» view only; 390 cards 340 wide, detail 350.

| id   | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | prototype                                        | app                                                                                                                                                                          |
| ---- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-18 | risk     | The mock seeds the 7 system materials and the system finance categories only for f1 / f2. «Test Bağı» (f3), «Sezon Bağı» (f4) and «Böyük Bağ» (f5) show no base materials («Reyestr · 0 qeyd» for yeni@, Karbamid only on Sezon Bağı, also under «Bütün bağlar») and 0 finance categories (chips 0 / 0 / 0 / 0, no «Əməliyyat» default in the Məsrəf drawer); f4 / f5 also have only 2 varieties. The backend seeds these per farm (bw8b §2, `registry-seed.constant.ts:127-169`, not re-opened at `cdf4568`). RC6 B-38 («empty orchard → the 7 base rows») and RC7 B-4 (16 base rows) cannot be reached and are wrong in the app (DoD 5). | P:9772, P:7130-7134 (base rows in every orchard) | `mocks/materials.ts:155-165`, `mocks/finance.ts:74` (`FARMS.flatMap`, FARMS = f1 / f2, `mocks/fixtures.ts:10-13, 44-47`); `out/E-roles-1280.txt`, `out/E-roles-all-1280.txt` |
| G-19 | risk     | I-40 (registry «İmport» / «İxrac» of Materiallar) is `deferred` to «RC qrupunun sonrakı slice-ı» (Q250 a), but no such slice exists in `task_plan.md` while the RC group is at its gate; the deferral has no home. The prototype has the import config. Either the slice is planned or the row needs its home named.                                                                                                                                                                                                                                                                                                                       | P:9414, P:9503-9505, P:9535-9537                 | no İmport / İxrac on `/registry/materials` (live); `docs/questions/registry-catalog-rc.md:925-937`                                                                           |
| G-20 | nit      | Missing role rows in I-37: Menecer (writes, no «Sil») and Aqronom / Operator (no registry route). Behaviour is consistent with Q201 a and `permissions.ts:18-24`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | P:9746-9756                                      | live menecer@ «Yeni material» and «Redaktə et» only; aqronom@ → /orchards; operator@ → /field-work                                                                           |
| G-21 | nit      | I-9 / L-3 list the units «ədəd, metr, kq, litr, dəst»; the app offers the unit catalogue's active rows as shorts (Q204 a, Q346 b). Superseded row text.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | P:16333                                          | live add-modal select                                                                                                                                                        |
| G-22 | nit      | The list column «Vahid» shows shorts («əd», «L»); the prototype shows «ədəd», «litr». Q346 b covers the units tab (long) and pickers (shorts), not other list columns; noted for the owner's Q346 answer, not a new question.                                                                                                                                                                                                                                                                                                                                                                                                              | P:9772 «Parsinka (stolba) ¦ ədəd»                | live «Parsinka (stolba) ¦ əd», «Topaz 100 EC ¦ L» (`catalogTabs.ts` materials unit column)                                                                                   |

Not verified: prototype detail / delete / cascade / roles / 390 re-run (builder's `s3-rc/out/rc6-proto-*` used); land
wizard material datalist and fertigation material list live; `anb` stock import refusal of an off material; Q278 b
(records without stock: no such row in f1); app detail / delete at 390.

## 7. registry-catalog-fincats-rc7.md

Checked: P:7130-7134, P:7539, P:9701, P:12382-12383, P:15484-15487, P:16532-16535, P:16573 (code); prototype live 19
rows, add modal 880×343 with Xərc / Gəlir / Sərmayə; app `/registry/categories` 1280 / 390, `/finance` Məsrəf, Sərmayə,
Gəlir drawers 1280; roles sahib, muhasib, menecer, baxis, yeni, teskilat, «Bütün bağlar» (`D-fin-app.mjs`, console).
Result: fail

Holds: 21 rows, chips «Hamısı · 21 / Gəlir · 3 / Xərc · 12 / Sərmayə · 6» filter, second click clears; locked Əmək,
«Bağ salınma işçiliyi — podratçı», «Aylıq maaş» (Q262 a, Q281 b); no CHANNEL row (Q263 a); add 880×343 / 350×337, gate
«» / «S» grey, «Sı» green; cross-type duplicates refused (Q264 a, Q498 a); double click one row; Gəlir rename saves
(Q261 a); detail usage «4 qeyd · 3 120 ₼»; Kommunal off leaves the Məsrəf picker, «Aylıq maaş» never in it (Q281 b);
Məsrəf quick add writes, selects, keeps the drawer; Gəlir form has no Tip (Q267 a); Mühasib writes and deletes (Q268 a);
Menecer no «Sil»; «Bütün bağlar» 22 merged rows, view only. G-18 (no system categories in f3 / f4 / f5) applies here.

| id   | severity          | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                       | prototype                                                                | app                                                                                                       |
| ---- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| G-23 | risk              | Q265 a (recommendation changed 2026-11-19, accepted by the empty-answer rule): a name equal by key picks the existing row with a toast; a name only similar («Kommunal.») shows «oxşar ad var: Kommunal» with «Mövcudu seç» / «Yenisini yaz». The app writes «Kommunal.» silently («Yadda saxlanıldı», POST, no note, no choice). RC7 D-5 says «built (Q265 a)» against the older text; the Q265 entry itself says «Built: a ehtimalən … ayrıca yoxlanmayıb». | P:15485-15487 (prototype writes nothing); `open-2026-11-23.md:1920-1940` | `hooks/useQuickFinCategory.ts:27-70` (no similar check); live `POST /fin-categories {"name":"Kommunal."}` |
| G-24 | nit (missing row) | The tab shows «Alınmış məhsul (ticarət malı)» (Xərc, base, switchable). It is not one of the prototype's 16 base rows and has no row in RC7 T-3 or BW8b3 B3-14. Whether the backend seeds PURCHASED_GOODS is not verified. A missing row blocks pass.                                                                                                                                                                                                         | P:7130-7134 (not a base row); P:12382-12383 (only a record category)     | live tab row 19; `systemLabels.ts:245`                                                                    |
| G-25 | nit               | BW8b §5 says the backend seeds a TARA Sərmayə category (label «Tara», Q506 a); the mock tab never lists it (Sərmayə · 6), so that system row cannot be reached.                                                                                                                                                                                                                                                                                               | —                                                                        | live chips; `az.json:383`; BW8b3 note «TARA rows left out (D-1)»                                          |
| G-26 | nit               | X-4 (a used user row warns «Bu qeydlə bağlı {n} …» and is soft-deleted, Q282 b) cannot be reached live: no Quba user row (QA-Sığorta, dwawd) has records; seed need 4 of the inventory is unmet. Covered by tests only.                                                                                                                                                                                                                                       | P:9701 (live Yanacaq 6)                                                  | live QA-Sığorta «qeyd yoxdur», «sərbəst silinir»                                                          |

Not verified: prototype detail / delete / drawers / roles / 390 re-run (builder's `rc7-proto-*` outputs used); app
detail, delete and drawers at 390; Sərmayə drawer duplicate path beyond the above.

## 8. registry-names-bw1.md

Checked: the 9 forms live at 1280 / 390 (`out/A-bw1-app-1280.txt`, `-390.txt`); B-1, B-2, B-3, B-7, B-10, B-16;
note style; owner answers Z-18 / Q451 b (`docs/questions/backend-w9.md:197-212`), Q207 / Q211 / Q255 rows of
`OPEN-2026-11-19.md:1630-1660` («dar müqayisə»: only İ/I/ı and case; ə/e, space, punctuation = warning, no block).
Result: fail

Holds: no request under 2 characters; «dest» note «dəst» and saved; «Kilo gram» note «Kiloqram» and saved; capitals no
note, save gives the 422; own name no note; cleared input clears the note; rename error text; note 6 px under the
input, rgb(146,64,14), no dialog overflow.

| id   | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | prototype                                                                                                        | app                                                                                                                                                                                                                                                       |
| ---- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-27 | risk     | «Oxşar ad var» never fires for a system row's shown name, so a look-alike of a base row is created silently: units «Ədəd.», varieties «Gülöyşə.», «GOLDEN-DELICIOUS», «Fuji.» (these then show in the planting drawer picker and Alma «Sortlar»), tasks «Dərmanlama.», «Ot-biçini», «ot bicini», materials «Parsinka (stolba).», fin categories «Məhsul satışı.»; no note at 1280 or 390, save stays on. User rows on the same forms show the note. Z-18 / Q451 b want the warning for any look-alike live row; the mock `similarTo` compares the stored English names of system rows (the real backend stores English too, so the backend half needs the AN-285 request of G-29). | P:7747 `_nrmNm`; prototype refuses «GOLDEN-DELICIOUS» / «Fuji.» (`out/B-proto-1280.txt`), «Ot-biçini» (RC5 L-15) | `mocks/db.ts:365-366`, `mocks/names.ts:21`, `mocks/handlers/taskTypes.ts:206-209`; `useSimilarNames.ts:43-47` only relabels returned rows; `out/A-bw1-app-*.txt`, `out/B-varieties-app-1280.txt`, `out/C-tasks-app-1280.txt`, `out/C-tasks-app2-1280.txt` |
| G-28 | nit      | `wiki/modules/Registry.md:359` says the drawer pickers' quick add «keeps the prototype search fold: Q462 open»; Q462 is answered b and built in OA2 (`MORNING_QUESTIONS.md:1887-1888`). BW1 E-7 «deferred (Q436, Q462)» is superseded the same way. Pickers not re-checked live (other group).                                                                                                                                                                                                                                                                                                                                                                                     | —                                                                                                                | `wiki/modules/Registry.md:359`; inventory E-7                                                                                                                                                                                                             |

Not verified: B-8 (`similarTo` failure; Playwright `page.route` cannot stub MSW service-worker answers, code read
only), E-9 party import dry run.

## 9. bw8b-registry-catalogues.md

Checked: §1-§16 against `api/openapi.json` (34 catalogue operations, DTOs, query keys, DELETE 200 with the row), the
code (`types.ts:52-165` `ApiBody`, `schemas.ts:148-466`), `contractDrift.ts`, `docs/API_NEEDS.md`,
`docs/backend/REQUESTS-2026-12.md`; Q449 a label map (107 keys in az and en; `npm run i18n:check` 4542 keys parity;
`npm run api:check` pass); 9 test files (BW8b1-5, oa8, oa9, oa10, `apiContractBw8a`) 192 passed; §10 readers live at
1280 / 390 (`out/E-readers-*.txt`); roles on all 7 tabs (`out/E-roles-*.txt`); §12 rows B1-_, B2-_, B3-_, B4-_, B5-*
on the wire by checkers A-D.
Result: fail

Holds: no drift entry `slice: 'BW8b'` left; 17 route entries `pending` with a BR (`contractDrift.ts:80-216`); readers
drop switched-off rows (Mexaniki zədə, Nar, Gala, Ot biçini, Anker, Kommunal, cüt, Bağlama), «dəst» listed once; EN
labels «Dried out», «Kilogram», «Set», «Spraying»; `GET /v1/units` without `farmId`, other lists `farmId=f1&page&limit=100`;
PATCH `{farmId, active, updatedAt}` (units without `farmId`); no 4xx, no console error; roles: baxis no write control,
muhasib writes only fin categories (Q268 a), aqronom / operator redirected, teskilat and sahib on «Bütün bağlar» zero
write controls on 7 tabs (OQ-2 c). §14 answers followed: Q493 a + decision 3a (12 task rows, 10 switches), Q494
re-decided (OA8), Q495 a, Q496 a (OA9, BR-74), Q497 a, Q498 a (except units, G-1), Q499 b (OA10, BR-75), Q586 a.
Row results: G-1 sits against B1 line 468; G-9 breaks B2-10 when the category has no chip; B2-16, B2-18 not verified
(blocked by G-9); BW8b4 B4-1, B4-3, B4-4, B4-5, B4-8, B4-10, B4-11, B4-13, B4-15, B4-16, B4-20 hold; B4-6, B4-9 422
path, B4-12, B4-14, B4-18, B4-19 not verified.

| id   | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | prototype                                                     | app                                                                                                                                                                                                                                       |
| ---- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-29 | risk     | AN-285 (backend matches the label table in the unique key and `similarTo`; Q498 a «AN-285 now, app check meanwhile») is cited by the code but filed nowhere: `docs/API_NEEDS.md` jumps from AN-282 to AN-290 (grep 0 hits for AN-283 .. AN-289) and no BR asks for it. AN-284 exists only inside the BR-80 text (`REQUESTS-2026-12.md:572`), not as an AN row. The backend half of Q498 a never reaches the backend.                                                                                                         | `MORNING_QUESTIONS.md:2266-2275`; inventory §9 line 377       | `systemLabels.ts:178`; `LossReasonFormDialog.tsx:28`; `ProductFormDialog.tsx:39`; `VarietyFormDialog.tsx:40`; `TaskTypeFormDialog.tsx:41,142`; `MaterialFormDialog.tsx:218`; `FinCategoryFormDialog.tsx:56,114`; `PlantingDrawer.tsx:564` |
| G-30 | risk     | BR-25 (`REQUESTS-2026-12.md:395-397`) lists the delete impact only for task types, worker categories, varieties, materials, units, parties and employees; the app calls it, and the drift notes cite BR-25, for loss reasons, products, product categories and fin categories too. The request document says earlier documents are not needed to read it, so these four are not requested.                                                                                                                                   | `w9/BACKEND_REQUESTS.md` BR-25 «every catalogue row»          | `contractDrift.ts:147-180`                                                                                                                                                                                                                |
| G-31 | risk     | Drift notes call `GET /v1/units/{id}/usage` (AN-205), `/products/{id}/usage` (AN-215), `/fin-categories/{id}/usage` (AN-243) a «BR-30 extension», but BR-30 names only `/varieties/{id}/usage` (AN-221) and the extension proposed in §9 was never filed.                                                                                                                                                                                                                                                                    | `REQUESTS-2026-12.md:404-405`; inventory §9                   | `contractDrift.ts:138,168,186`                                                                                                                                                                                                            |
| G-32 | risk     | AN-283 (a `systemKey` next to each catalogue name snapshot) was never filed. At `cdf4568` `FinEventResponseDTO`, `LeaseRegisterRowResponseDTO`, `LeaseContractParcelDTO`, `CreateSaleRequestDTO` carry `productName` with no key (only `DamageJournalRowResponseDTO` has `lossReasonSystemKey`), so on the real backend a system product shows its stored English name («Apple») in the az UI. Readers belong to BW8e / BW8j and were not checked live.                                                                      | inventory §9; Q449 a                                          | openapi `components.schemas`                                                                                                                                                                                                              |
| G-33 | risk     | Wiki ingest of OA8 / OA9 / OA10 is missing and the module page contradicts the app: `wiki/modules/Registry.md:371-375` still says Q496 b, «no override marker (Q499 a)», «FERTIGATION a real switch, Q493 a», norm «—»; `:266-268` lists locked keys as LABOUR, ORCHARD_PLANTING_LABOUR, HARVEST (MONTHLY_SALARY and FERTIGATION are locked now); `:295-298` says Materiallar, Maliyyə kateqoriyaları, Sortlar, İtki səbəbləri «Not started». `grep Q499 wiki/` finds only `Registry.md:373`, `log.md:1573`, `index.md:104`. | commits `6574d222` (OA9), `275a8baa` (OA8), `6ade7425` (OA10) | the wiki page; live «dəst» system unit, `overridesBase` marker, FERTIGATION lock, live hand norm                                                                                                                                          |
| G-34 | nit      | Inventory text superseded: header and §2 cite `82533ed` (contract `cdf4568`, DTOs re-checked equal); §2 «Locked: HARVEST» only; §5 «set has no backend row»; §7 Q-BW8b-4 (c); §14 Q-BW8b-1..7 still written as open with no answer recorded (should name Q493 a + 3a, Q494 re-decided, Q495 a, Q496 a, Q497 a, Q498 a, Q499 b).                                                                                                                                                                                              | `MORNING_QUESTIONS.md:2202-2285, 3355-3367`                   | inventory §2, §5, §7, §14                                                                                                                                                                                                                 |
| G-35 | nit      | `docs/API_NEEDS.md` rows that §9 marks «to close» are still open and ask for withdrawn behaviour: AN-219 (`reuseExisting` and the suffix, against Q493 a / Q275 a), AN-232 (numbers as text and rule `material-number`, against Q253 a; `API_NEEDS.md:245`), AN-216 (categories org-wide, against Q586 a / BR-33), AN-79, AN-208.                                                                                                                                                                                            | inventory §9; Q586 a `MORNING_QUESTIONS.md:3342-3352`         | `docs/API_NEEDS.md`                                                                                                                                                                                                                       |
| G-36 | nit      | A PATCH sends the header's farm (`useSelectedFarm`) while a DELETE sends the row's own `farmId`. Harmless today (no write control under «Bütün bağlar», checked live).                                                                                                                                                                                                                                                                                                                                                       | —                                                             | `catalogApi.ts:136-139` vs `:150`                                                                                                                                                                                                         |
| G-37 | nit      | BW8b4 B4-17: the worker-category PATCH also sends `name`, `rate`, `rateFemale`; the row expects only `farmId, updatedAt, paySchedule`.                                                                                                                                                                                                                                                                                                                                                                                       | —                                                             | `out/C-workers-app-1280.txt`                                                                                                                                                                                                              |

Not verified: backend code lines (`registry-seed`, `rbac-matrix`; no backend clone on this machine, openapi and docs
only); roles at 390 (only Sahib readers ran at 390); `GET /v1/products?farmId=f1&limit=100` is sent without `page`
(a farm with more than 100 products would read only the first page), the sending reader not traced.

## 10. oa-small-slices.md (catalogue rows OA8, OA9, OA10)

Checked: OA8 S8-1..S8-7, S8-11..S8-17, S8-21, S8-23 live (`out/C-tasks-app*.txt`); OA9 S9-1..S9-5, S9-8, S9-9, S9-11,
S9-12 live, S9-6 / S9-7 by code (`mocks/units.ts:19`, `handlers/units.ts:117,145`); OA10 S10-1, -2, -3, -6, -7, -8 live
at 1280 / 390 against the live prototype marker P:9878, S10-9 en key (`en.json:975`), S10-11 mock `overridesBase`
(`varieties.ts:81,105`).
Result: fail

- OA8: fail through G-15 (deviation (3), `oa-small-slices.md:260-262`) and G-16 (S8-21 «—»). S8-8..S8-10 and
  S8-18..S8-20 not verified live (MSW service worker answers cannot be stubbed by `page.route`, `out/C-norm-refusal-app-1280.txt`).
- OA9: no bug or risk; nit G-38.
- OA10: rows hold; fails through G-33 (no wiki ingest, module page says the opposite). S10-10 (reader marker after a
  Sahib edit) not verified live.

| id   | severity | finding                                                                                                                                      | prototype   | app                          |
| ---- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ----------- | ---------------------------- |
| G-38 | nit      | S9-11 names operator@ as a reader of the units tab, but the operator has no Reyestr nav (lands on /field-work); that half of the row is n-a. | P:7864-7869 | live operator@ → /field-work |

## Withdrawn candidate findings (checked against the owner answers)

- Loss reasons «Quruma.», «Şaxta/dolu», «saxta dolu», «Mexaniki-zədə» saved as new reasons (proposed bug): Q211 a is
  «dar müqayisə, Q207 kimi» (`OPEN-2026-11-19.md:1634`; only İ/I/ı and case; ə/e, space, punctuation are a warning, not
  a block, Z-18 / Q451 b `backend-w9.md:197-212`), and BW1 E-5 records loss reasons as outside the «oxşar ad var» list.
  The prototype's `_nrmNm` block (P:7747) is the replaced behaviour. Not a finding.
- Varieties «GOLDEN-DELICIOUS» / «Fuji.» saved (proposed bug): allowed by the same narrow key; the missing note is G-27.
- Product category «meyve» (proposed risk): kept as nit G-10 (product categories are not in the Z-18 note list).

## Owner questions

None. Each would-be question maps onto an existing answer: G-1 onto Q498 a and Q207 a; G-3 onto Q495 a; G-23 onto
Q265 a; G-27 onto Z-18 / Q451 b; G-15 / G-16 onto the 2026-11-30 «frontend logic first» rule with AN-225; G-22 onto
Q346; G-19 onto Q250 a (a plan decision, not a question).

# Round 2 (2026-12-01)

Scope (PARITY_GATE «Round limit» 2): the round 1 fixes `73d8ead` (G-1, G-2, G-3), `7a15b53` (G-9), `09647a5` (G-11),
`8fa29a4` (G-15, G-16), `b995e8f` + `0b11707` (G-18), `d49761f` + `0b11707` (G-23), `f841998` (G-27), docs `023bfc8`
and `be8052f` (G-19, G-29 .. G-33), and the controls that read the changed data, helper, query key or mock seed. The
working tree had no content change against `de5d9830` (`git diff --stat` empty; only line-ending warnings), so the
dev server served the committed fixes.

Readers traced from the diffs (grep in `src/`): `unitLabelClash` (Vahidlər form, «+ Yeni vahid» of the material and
task type forms; the tara type form's inline unit does not call it, `TaraTypeForm.tsx:106-125`); the units key
`catalogKeys.list('units', null)` (Vahidlər, Ziyan picker `WriteOffRecordDialog.tsx:87-90`, Ziyan journal
`damageRows.ts:45-49`; `readUnits` joins in `materialsApi.ts:83`, `taraApi.ts:629`, `fieldWorkApi.ts:166` keep their
own keys and are unchanged); `coversTab` (`CatalogView.tsx:58`, every catalogue tab, only units are not per farm);
`ProductCategoryFormDialog` `onPicked` (only `ProductCategoryChips.tsx:172-193`); the varieties merge (Sortlar under
«Bütün bağlar», Məhsullar detail «Sortlar»); `inheritedNorm` / `normByFarm` (`TaskNormCell.tsx`, `TaskTypeDetail.tsx`,
the field-work task read `fieldWorkApi.ts:160-175`); `SEEDED_FARM_IDS` (materials, finance categories, stock, Ziyan
stock, purchase drawer, Məsrəf drawer default); `useQuickFinCategory` + `QuickSimilarChoice` (Məsrəf and Sərmayə
drawers only); `looksLike` in `useSimilarNames` (units, varieties, task types, materials, fin categories forms; other
callers pass no `systemRows`).

Checked: app http://localhost:5173 (MSW) at 1280 and 390, roles sahib, menecer, muhasib, baxis, yeni, sezon,
sezonbaxis, teskilat, bos (units); sahib, menecer, muhasib, baxis (tasks); sahib, muhasib (finance drawers); yeni,
sezon, teskilat, bos (seed). Prototype `sources/agri FMS.dc.html` at 127.0.0.1:8090 with `agri-data-2026-11-03.json`,
Sahib and the Mühasib login, 1280 and 390. Scripts `scripts/parity/gates/bg1a/r2/` (`R2-units.mjs`,
`R2-catalogs.mjs`, `R2-proto.mjs`, `R2-seed-purchase.mjs`, `R2-probe.mjs`), outputs in `r2/out/`. The builder's
`scripts/parity/gates/fix-r1/recheck.mjs` re-run by this agent: `r2/out/builder-recheck-1280.txt` all BG1a steps as
claimed, `-390.txt` the same (its BG4 G-4 step fails at 390 on a hidden nav link; not this gate). Vitest on the 28
test files the fixes touch or that read the seeded orchards: 28 files, 500 tests passed (`r2/out/vitest-targeted.txt`).
Not run: `npm run e2e` (the builder's pre-push hook), the full `npm run test`.

Wall time of round 2: 19:37 .. 20:21 (44 min), one agent, one headless browser at a time.

## R2-1. registry-catalog-frame-units-rc1.md

Result: pass

### Round 2 findings

| id   | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                      | prototype                                                                                                                  | app                                                                                                                                              |
| ---- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| G-42 | nit      | Row U-G1 says the prototype refuses «kq» as a new unit's name («prototype: refused, no row»). The prototype saves it: «kq» / «kq» gives «Yadda saxlanıldı» (round 2 live, and round 1 `out/A-units-proto-1280.txt:5`, rows 10). The app's refusal is right (Q498 a names exactly «kq»); only the row's prototype half is wrong.                                                                                              | P:16569 (`regUnitNames.includes(nm)` and the name key only); `r2/out/R2-proto-1280.txt`, `-390.txt` «U create «kq» / «kq»» | `docs/inventory/drafts/registry-catalog-frame-units-rc1.md:341`                                                                                  |
| G-45 | nit      | The tara type form's «+ Yeni vahid» (a units reader, untouched by the G-1 fix) matches the typed text only against active units, so a switched-off user unit's name («Bağlama») sends `POST /v1/units`, gets the 422 and shows the generic toast «Xəta baş verdi. Yenidən cəhd edin.» instead of naming the off unit. Active system units typed by name or short («Kiloqram», «kq») pick the existing unit (Q95 a), no twin. | not verified (prototype tara form not run in round 2)                                                                      | `TaraTypeForm.tsx:79`, `:106-125` (`listed` = active units, `errorMessageKey`); `r2/out/R2-units-off-1280.txt` «O tara «+ Yeni vahid» «Bağlama»» |

### Checked again and equal (round 2)

- G-1 fixed: Vahidlər create «Kiloqram» / «kq2», «kq» / «kq», «KİLOQRAM», «kiloqram », «dəst», «Hektar», «ha», «Litr»
  each the field error naming the system unit, no POST, at 1280 (880×366 at 200,267) and 390 (350×360 at 20,270);
  «Kilogram» (stored English name) goes to the mock and comes back as the same field error; «L», «K», empty: «Əlavə et»
  disabled; double click on a refused «Ədəd» sends nothing; «Ədəd.» / «əd.» saves with the «Oxşar ad var: «Ədəd»» note;
  retyping clears the error; Escape closes; rename «test» → «Litr» / «kq» is the rename error naming «litr» /
  «Kiloqram», → «Kiloqram.» saves with the note (`R2-units-create-*.txt`, `R2-units-rename-1280.txt`). Inline «+ Yeni
  vahid»: «Yeni material» «Ton» / «Kiloqram» and «Yeni əməliyyat növü» «kq» / «Ton» are the «Vahid» error, no unit POST
  (`R2-units-off-1280.txt`). Prototype: «Kiloqram» and «Hektar» refused, «Kilo» / «kq» saved in both (the short is not
  checked on either side) (`R2-proto-*.txt`). System units carry no switch on either side (app probe: rows 1-9 have no
  `[role=switch]`), so the «switched-off system unit» state is n-a.
- G-2 fixed: Ziyan picker before «… QA-Qutu …»; QA-Qutu switched off and «Qutu9» added in Vahidlər; the picker opened
  at once lists «Qutu9» and no «QA-Qutu»; switched on again, QA-Qutu is back at once (`R2-units-ziyan-1280.txt`). The
  Ziyan journal (same key) still reads «35 əd».
- G-3 fixed: yeni@ (Test Bağı) and sezon@ (Sezon Bağı): 0 «Yeni vahid», 0 switches, 0 pencils, the detail of «test» has
  no button, status as text «aktiv», the material form's unit select has no «+ Yeni vahid»; sahib@, teskilat@ (Sezon
  Bağı), bos@ (Test Bağı): «Yeni vahid», 6 switches, 6 pencils, detail «Sil» + «Redaktə et»; menecer@: the same without
  «Sil»; muhasib@, baxis@, sezonbaxis@: none, detail 460 wide with no button; no write request, no console error, no
  overflow, at 1280 and 390 (`R2-units-roles-*.txt`). G-4 (yeni@ / bos@ see org-main's units) stays a nit.

## R2-2. registry-catalog-losses-rc2.md

Result: pass

No round 1 fix touches this tab. Round 2 only confirmed that «Quruma.» shows no «oxşar ad var» note (loss reasons are
outside the Z-18 note list, BW1 E-5, round 1 «Withdrawn») at 1280 and 390 (`R2-similar-*.txt`).

## R2-3. registry-catalog-products-rc3.md

Result: pass

### Round 2 findings

None.

### Checked again and equal (round 2)

- G-9 fixed: «Yeni kateqoriya» «Üzüm», «üzüm», «ÜZÜM», « Üzüm »: toast ««Üzüm» kateqoriyası artıq var.», the modal
  closes, no request, the list stays as it was (6 rows, «Hamısı · 6» pressed; with «Meyvə · 6» pressed before, «Meyvə»
  stays pressed); the prototype gives the same toast text for «Üzüm» and «ÜZÜM» (`R2-proto-1280.txt`). «Meyvə» /
  «MEYVƏ» still pick the chip «Meyvə artıq var — o seçildi» (Q345 b; the prototype toasts ««Meyvə» kateqoriyası artıq
  var.», the known Q345 b difference). A user category with no product («Sitrus R2» then «sitrus r2») picks its
  «Sitrus R2 · 0» chip (0 rows, a real chip). «Uzum» is a new category (Q451 b; G-10 nit stands). Empty and «Ü»:
  «Əlavə et» disabled. Escape closes with no toast. 1280 and 390, no overflow (`R2-prodcat-*.txt`).
- Reader: the product form's category select lists the base categories («Üzüm» included) and the user ones.

## R2-4. registry-catalog-varieties-rc4.md

Result: pass

### Round 2 findings

None.

### Checked again and equal (round 2)

- G-11 fixed: after «Fuji» under Armud on Quba, «Bütün bağlar» lists «Fuji · Alma · Payız · 7-9» and «Fuji · Armud · —»
  (12 rows, «Reyestr · 12 qeyd»); Golden Delicious of Quba and Şamaxı stays one row. Gala switched off on Quba (its only
  orchard) shows «deaktiv» in the merge. Reader: Məhsullar detail under «Bütün bağlar» «Alma: 3 sort: Golden, Fuji,
  Rozblov», «Armud: 2 sort: Konfrans, Fuji». teskilat@ «Bütün bağlar» (f4 / f5): 2 rows. No overflow
  (`R2-varieties-1280.txt`). The prototype merges by name and its names are unique (`R2-proto-1280.txt` «V Bütün
  bağlar rows», 23 rows), so the per-product case has no prototype counterpart; the real backend's merge stays not
  verified (as V-G11 says).

## R2-5. registry-catalog-tasks-rc5.md

Result: pass

### Round 2 findings

None.

### Checked again and equal (round 2)

- G-15 fixed, live on both sides with each side's data. Quba placeholders: app «digər bağdan: 25 cərgə» (Dərmanlama),
  «digər bağdan: 150 əd» (Parsinka), others «yoxdur — median işləyir»; prototype the same texts for its own values
  («25 cərgə», «6 cərgə», «150 ədəd», «15 cərgə», «600 kq»). The unit text «əd» against «ədəd» is the G-22 / Q346
  unit-short difference the T-G15a row already records. Budama 7 + Enter on Quba: one PUT 7000, «Yadda saxlanıldı»;
  Şamaxı then shows «digər bağdan: 7 cərgə»; Şamaxı 2,5 → «Bütün bağlar» «Quba Bağı: 7 cərgə · Şamaxı Bağı: 2,5 cərgə»;
  rows with no norm «— (bağ seçin — redaktə bağ-bağdır)», observation rows «— müşahidə işi (kəmiyyətsiz)» (prototype:
  «QA-SEZON: 25 cərgə», the same «— (…)» text). Clearing Quba's Budama sends `normMilli: null` and the placeholder
  becomes «digər bağdan: 2,5 cərgə». menecer@ (writer) the same; muhasib@ / baxis@ (readers): «—» on Quba and under
  «Bütün bağlar», as the prototype's Mühasib (P:9949). 1280 and 390, no overflow, no 4xx (`R2-tasks-*.txt`,
  `R2-proto-*.txt`).
- G-16 fixed: detail «Norma — adambaşı/gün» Quba without a hand norm «yazılmayıb — son 10 qeydin medianı işləyir», with
  7 «7 cərgə — əl ilə (reyestr)», «Bütün bağlar» «bağ seçin — norma bağ-bağdır», for Sahib, Menecer, Mühasib, Baxış;
  the prototype gives the same texts for Sahib and Mühasib (P:9885).
- Reader: the field-work «Yeni əməliyyat» drawer opens with the task list after the norm writes (no console error).

## R2-6. registry-catalog-materials-rc6.md

Result: pass

### Round 2 findings

None.

### Checked again and equal (round 2)

- G-18 fixed: Materiallar «Reyestr · 7 qeyd» with the 7 base rows on Test Bağı (yeni@) and Böyük Bağ (sezon@, term
  «Parsel» in the «Səviyyə» text), 8 on Sezon Bağı (+ Karbamid); «Bütün bağlar» teskilat@ 8, bos@ 7, status as text.
  Maliyyə kateqoriyaları «Reyestr · 19 qeyd», chips «Hamısı · 19 / Gəlir · 2 / Xərc · 11 / Sərmayə · 6» on f3, f4, f5
  and both «Bütün bağlar» (Quba's 21 are these 19 plus its two user rows). Readers: the Məsrəf drawer opens on
  «Əməliyyat» with the base list on f3 / f4 / f5; the purchase drawer's material picker on Test Bağı lists the 7 base
  materials; Anbar stays empty on f3 / f5 («0 qeyd» per category, «0 qiymətli partiya»), base materials add no stock
  line (`R2-seed-1280.txt`, `R2-seed-purchase-1280.txt`).
- G-19 doc fixed: `task_plan.md` Phase BG «BG1a-follow: materials catalogue import (Q250 a) … Status: pending»; the wiki
  page names it as not built.

## R2-7. registry-catalog-fincats-rc7.md

Result: fail

### Round 2 findings

| id   | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | prototype                                                          | app                                                                                                                                                                                                                                  |
| ---- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| G-39 | risk     | The G-23 note goes stale: after the quick add of «Temir» shows «Oxşar ad var: «Təmir»», the user picks «Yanacaq» by hand in the same picker; the note and its buttons stay, and «Yenisini yaz» then writes «Temir» (`POST /fin-categories {"name":"Temir"}`) and replaces the hand-picked «Yanacaq» with «Temir» («Mövcudu seç» would replace it with «Təmir» the same way). A hand pick or new typing does not clear the choice. Measured as sahib@ and muhasib@ in the Məsrəf drawer. | n-a (P:15485-15487 writes nothing; the choice is Q265 a, app-only) | `hooks/useQuickFinCategory.ts:35`, `:79-100` (`similar` cleared only by `add`, `pickSimilar`, `writeSimilar`); `ExpenseDrawer.tsx` category `onChange` (`setCategoryId`, `touch`) leaves it; `r2/out/R2-quick-1280.txt` «stale note» |
| G-40 | nit      | The note is not under the picker as row F-G23 and the component doc say: `QuickSimilarChoice` is a child of the drawer's `grid grid-cols-2`, so it takes the second column beside «Kateqoriya» and pushes the next field down a row while it shows (Məsrəf: note 866,195 366×53 next to the picker 488,189; «Tərəf» moves to 488,260; Sərmayə: «Obyekt» to 488,363); at 390 the note is squeezed to 165 px beside the picker (201,198 165×101). No overflow.                            | n-a (no such note in the prototype)                                | `ExpenseDrawer.tsx:604`, `:634`; `CapexDrawer.tsx:381`, `:411`; `QuickSimilarChoice.tsx:7`; `docs/inventory/drafts/registry-catalog-fincats-rc7.md:243`; `r2/out/R2-quick-1280.txt`, `-390.txt` «note layout»                        |

### Checked again and equal (round 2)

- G-23 fixed (the base path): Məsrəf «Kommunal.» → no request, the note «Oxşar ad var: «Kommunal»» with «Mövcudu seç» and
  «Yenisini yaz»; «Mövcudu seç» picks «Kommunal», no request, the note closes; «Yenisini yaz» (double click) one POST
  «Kommunal.», picked, «Yadda saxlanıldı»; «kommunal» lists «Kommunal» / «Kommunal.» and offers no quick add; «Komunal»
  (not similar by the key) and «Su xərci R2» write at once; a reopened drawer has no note. Sərmayə «Quyu / su
  infrastrukturu.» the same note and both buttons work. Mühasib (Q268 a) the same. 1280 and 390, no overflow, no 4xx
  (`R2-quick-*.txt`).
- G-18 on this tab: see R2-6.

## R2-8. registry-names-bw1.md

Result: pass

### Round 2 findings

None.

### Checked again and equal (round 2)

- G-27 fixed: «Oxşar ad var: «{label}». Eyni şeydirsə, mövcudu istifadə edin.» for units «Ədəd.», «Kiloqram.», «Hektar-»;
  varieties «Gülöyşə.», «GOLDEN-DELICIOUS» («Golden Delicious»), «Fuji.»; tasks «Dərmanlama.», «Ot-biçini», «ot bicini»
  («Ot biçini»); materials «Parsinka (stolba).», «Anker.», «Karbamid.»; fin categories «Məhsul satışı.», «Kommunal.»,
  «Emek» («Əmək»); products «Alma.»; no note for a key-equal name («fuji», «Budama», «Litr»: the save's error) or for
  loss reasons; the save stays on; editing base «Fuji» shows no note for its own row; 1280 and 390, no request, no
  overflow (`R2-similar-*.txt`).

## R2-9. bw8b-registry-catalogues.md

Result: fail

### Round 2 findings

| id   | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | prototype           | app                                                                                                    |
| ---- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------- | ------------------------------------------------------------------------------------------------------ |
| G-41 | risk     | The G-33 wiki fix (`023bfc8`, written before the G-15 / G-16 code `8fa29a4`) now contradicts the app: `wiki/modules/Registry.md:388` «readers and «Bütün bağlar» show it as text («400 metr» or «—»)» and `:390-393` «the inherited placeholder … and the «Bütün bağlar» per-orchard list … were cut …; the detail texts «yazılmayıb …» / «bağ seçin …» show «—»; the code fix comes later». Live the app shows «digər bağdan: 25 cərgə», «Quba Bağı: 7 cərgə · Şamaxı Bağı: 2,5 cərgə», «— (bağ seçin — redaktə bağ-bağdır)» and both detail texts. BR-29 says the same stale thing («the app shows «—» until they come»; it shows «yoxdur — median işləyir» / «— (bağ seçin — redaktə bağ-bağdır)»). | P:9885, P:9950-9952 | `wiki/modules/Registry.md:386-393`; `docs/backend/REQUESTS-2026-12.md:418`; `r2/out/R2-tasks-1280.txt` |
| G-43 | nit      | Rest of G-29: AN-284 (the inline unit write of Q495 a) is still filed only inside the BR-80 text (`REQUESTS-2026-12.md:600`); `docs/API_NEEDS.md` has AN-283 and AN-285 now but no AN-284 row, while `TaskTypeFormDialog.tsx:47` cites it. The request reaches the backend through BR-80.                                                                                                                                                                                                                                                                                                                                                                                                              | —                   | `docs/API_NEEDS.md:296-297`; `REQUESTS-2026-12.md:600`; `TaskTypeFormDialog.tsx:47`                    |
| G-44 | nit      | Rest of G-31: the drift notes still call the usage routes a «BR-30 extension» though BR-30 now names them (`REQUESTS-2026-12.md` BR-30: `/units/{id}/usage`, `/products/{id}/usage`, `/fin-categories/{id}/usage`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | —                   | `src/mocks/contractDrift.ts:138`, `:168`, `:186`, `:198`                                               |

### Checked again and equal (round 2)

- G-29: `docs/API_NEEDS.md:296` AN-283 and `:297` AN-285 filed; BR-23a asks AN-285 with a «Done when»
  (`REQUESTS-2026-12.md`, after BR-22) and is in the priority table.
- G-30: BR-25 now names loss reasons, products, product categories and fin categories with their delete-impact routes.
- G-31: BR-30 names the unit, product and fin-category usage routes with AN-205, AN-215, AN-243 (all three exist,
  `API_NEEDS.md:218`, `:228`, `:256`) and AN-227 (`:240`); wording rest is G-44.
- G-32: BR-22 asks AN-283 for `FinEventResponseDTO`, `LeaseRegisterRowResponseDTO`, `LeaseContractParcelDTO`,
  `CreateSaleRequestDTO`.
- G-33: the wiki's locked keys (`finCategories.ts:50` LABOUR, ORCHARD_PLANTING_LABOUR, MONTHLY_SALARY;
  `fieldWork.ts:218` HARVEST, FERTIGATION), the built-tabs sentence, Q496 a / OA9 «dəst», Q499 b / OA10 marker and the
  FERTIGATION lock now match the app and the code; the OA8 paragraph is G-41.

## R2-10. oa-small-slices.md (catalogue rows OA8, OA9, OA10)

Result: fail

- OA8: S8-14 and S8-21 (the G-15 / G-16 rows) now hold live (R2-5); fails through G-41 (its wiki ingest paragraph and
  BR-29 sentence describe the cut that `8fa29a4` undid).
- OA9, OA10: no change in round 2 (G-33's OA9 / OA10 wiki parts checked under R2-9).

## Round 2 owner questions

None. G-39 and G-40 follow Q265 a (the choice is app-only); G-41 .. G-44 are doc fixes; G-45 maps onto Q95 a / Q495 a.
