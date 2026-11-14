# Inventory: land - kvartal detail cells, field materials and the merged timeline (S3 B15)

> Split 2026-11-14 into four slice inventories, which replace this file for building and for the group gate
> `docs/inventory/gates/land-b14d-b15.md`: `land-detail-cells-b15a.md` (grid cells, lease basis; 11 elements, 18
> rows), `land-detail-cells-b15b.md` (field-material list and return; 8 elements, 14 rows), `land-detail-cells-b15c.md`
> («Yararsız» with Ziyan or Maya; 6 elements, 8 rows), `land-detail-cells-b15d.md` (merged «Tarixçə»; 15 elements, 17
> rows). Every line of the live sections below was re-run on 2026-11-14 (outputs `scripts/parity/s3-b15/out/confirm-*.txt`)
> and confirmed, except these corrections, made in the four files and NOT here: (1) B-20 / S-6: the mock's records fm-1
> «Məftil» and fm-2 «Tros» cover the whole kvartal, so their rows read «bütün kvartal», not «cərgə 1–84»
> (`GET /v1/materials/field` places, `out/confirm-mock-probe.txt`); (2) a head double click on «Tarixçə» is
> timing-dependent in the prototype (1280 closed stayed closed, 390 open became closed), not «leaves it as it was»;
> (3) «Not verified live» items now verified: the cells and the field list under «Bütün bağlar» (the header search
> switches the scope, so the earlier M15 run was not under «Bütün bağlar»; from the list row it is, and the Sahib's
> return writes there), qa-aqronom@qa.az on the detail (banner, every cell, the list with buttons, refused on confirm,
> the whole timeline), the cross-kvartal timeline and list state at 390 without a reload, the empty-filter text at 390;
> (4) every Aqronom row («sent to the list») is rewritten: B14d gives Aqronom the detail as a view role (LND-27);
> (5) I-2 / I-8: the app formats numbers az-AZ («~5 682», «1 200 ₼/ha/il», wiki/overview/Code Conventions.md:249)
> where the prototype prints raw numbers; (6) f1k4 is a Şaftalı kvartal; f1k1 «Bu sezon su» has no cell (its completed
> irrigation has no water fact, guess); (7) AN-182 is a new per-record read, the AN-87 `field-materials` read stays
> (one row per name for the finance picker). AN-179 .. AN-183 are in `docs/API_NEEDS.md`.

> Builder note 2026-11-13 (when this draft was filed): written by a parallel agent during the B14b gate; its scripts
> and outputs were moved to `scripts/parity/s3-b15/` (paths inside the draft that name the agent's scratch folder mean
> that directory). Its API need numbers were shifted by one (AN-179 .. AN-183), because AN-178 was taken the same day
> by the Aqronom land reads (owner answer LND-27). Rows about Aqronom («sent to the list») describe the app before
> slice B14d (task_plan.md Phase S), which gives Aqronom the detail: B14d is built before B15 and those rows are
> rewritten then. Q115 and Q116 are filed in `MORNING_QUESTIONS.md` with their defaults.

Status: draft
Scope: `docs/inventory/drafts/A4-group-b-status.md` item 16 «B15 - Kvartal detail cells and timeline»: audit
`docs/AUDIT_2026-11-03.md` LND-05 (annual fee basis, contract-area mismatch warning), LND-16 («Sıxlıq · bar ili»,
«Bu sezon su», «Yaradan», water source from the lakes that list the kvartal), LND-06 («Sahədəki materiallar · N qeyd»
with «Anbara qaytar» / «Yararsız»), LND-17 (one «Tarixçə» timeline with chips, sub-lines, paging). Carried in from:
land-all-detail I-11, gate land-lease-term (cell order, LND-05), gate land-material-note:88 (LND-06).
Not in range: empty-section chips and the rows card (LND-15, LND-14: B16), the sort-finder ring (B14c), «Ölçü»
planted trees (LND-11, AN-13), header «İxrac» (B18), «Mülkiyyət» owner text of an owned kvartal, «Sortlar» order (Q101).
Prototype: field grid P:545-564 (P:550, P:553-563), lease value and warning P:553-555 with P:10687-10694, P:10689,
P:10690; density / bearing year P:10683, P:7241, P:7284-7286; water P:10695-10701; creator P:10705; field materials
P:584-600, P:10707-10713; return / loss dialogs P:3923-3957, logic P:10239-10280, view P:16984-16996; timeline P:611-634,
logic P:10721-10740, P:10746.
Maps: `wiki/prototype/Land Kvartal Detail Logic.md` §2.1, §2.2, §2.3, §3; `wiki/prototype/Land Tenure Archive Logic.md`
§2; `wiki/prototype/Materials Stock Dialogs Logic.md` §4 (the kvartal opener `src 'kv'`). `Land Row Detail Logic.md`
is only referenced (the row card's own materials list is B16).
Gate: docs/inventory/gates/land-detail-cells.md (planned)
API: AN-127 (density on the parcel card), AN-44 (bearing year, here on the parcel read), AN-132 (creator), AN-130
(contract area), AN-87 (field state), AN-133 (history note), AN-22 («Bütün bağlar» parcel read); new (proposed, see
«API needs»): AN-179 lease annual basis and mismatch flag, AN-180 water sources of a parcel, AN-181 this-season water of
a parcel, AN-182 kvartal field-material records with return / «Yararsız» (Ziyan or Maya), AN-183 merged kvartal
timeline. Every figure (density, bearing year, hours, counts, annual amount and its basis, mismatch, quantities, loss
value, event counts) comes from the backend; the app only formats.

## Live runs (2026-11-13)

Scripts and outputs outside the repo (scratchpad `b15-draft/`; copy to `scripts/parity/s3-b15/` when the slice
starts):

- Prototype, owner data `agri-data-2026-11-03.json`, Sahib (throwaway contexts, writes only in that context's
  storage): `SHOOMLA_OWNER_DATA=… node cells-proto.mjs 1280 cells|tl|mats|roles` and `… 390 cells|tl|mats`
  (outputs `out-proto-cells-1280.txt`, `out-proto-tl-1280.txt`, `out-proto-mats-1280.txt`, `out-proto-roles-1280.txt`,
  `out-proto-cells-390.txt`, `out-proto-tl-390.txt`, `out-proto-mats-390.txt`). Kvartals: Quba «Alma bağı · 1-ci …
  4-cü kvartal», «Şaftalı bağı · 1-ci / 2-ci kvartal», «Nar bağı · 1-ci kvartal»; QA-SEZON «Alma bağı · 2-ci / 3-cü
  kvartal», «Albalı bağı · 4-cü kvartal», «Qoz-fındıq bağı · 1-ci kvartal»; Şamaxı «Üzüm bağı · 1-ci / 2-ci kvartal»;
  roles qa-baxis@qa.az, qa-muhasib@qa.az (qa-aqronom@qa.az: the header search did not list the QA-SEZON kvartal).
- Owner data read for reachable states: `python -I data-probe.py <export>` (`data-probe.txt`): field records on five
  kvartals (9, 7, 6, 6, 5), every user kvartal has a «yaradıldı» history row and `createdBy`, lakes «QA-Göl» lists f1k1,
  «Testtttt» lists f1k2 and f1k3, two irrigation moves on f1k1 in the user data, `userKvMature` {QA-SEZON Alma 3: 2021}.
- App before the slice (MSW, read-only): `node cells-app.mjs 1280` / `390` (`out-app-1280.txt`, `out-app-390.txt`):
  sahib@ f1k1 .. f1k4, Şamaxı f2k1 .. f2k3, «Bütün bağlar» f1k1; baxis@ f1k3; teskilat@ f4k1.

### Prototype, measured

| what                                          | 1280                                                                                                                                                                                                                    | 390                                                |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| field grid                                    | 445 wide at 285,281, columns 214.5 / 214.5, gap 12 / 16                                                                                                                                                                 | 324 wide at 33,318, columns 154 / 154, gap 12 / 16 |
| cell label / value                            | 11px / 400 #94a3b8; 13px / 600 #0f172a, margin-top 2 (every cell)                                                                                                                                                       | the same                                           |
| cell order                                    | Sortlar, Ölçü, Seksiya, Aralıq, Sıxlıq · bar ili, Mülkiyyət, Başlanğıc nöqtəsi, [İcarə şərtləri], [Su mənbəyi], [Bu sezon su], Suvarma, Yaradan                                                                         | the same                                           |
| «Bu sezon su»                                 | text button, title «Göllər bölməsinə keç», transparent, no border, padding 0, pointer, left aligned, 188×31; hours 13px / 600 #0369a1; sub 11px / 400 #64748b, margin-top 1                                             | button 154×45 (sub wraps to two lines, 154×28)     |
| contract-area warning                         | under the lease value, margin-top 6, 12px / 400 #92400e, line 18px, #fffbeb, border #fde68a, radius 8, padding 7px 10px; 215×124                                                                                        | 154×178                                            |
| «Sahədəki materiallar» block                  | margin-top 13, padding-top 12, border-top 1px #f1f5f9; head button 445×40, min-height 40, transparent, gap 8; head 13px / 700 #334155; `package` 15 #16a34a; caret rotates 180° (.15s) when open                        | head 324×40                                        |
| hint (open)                                   | 11px / 400 #94a3b8, line 16.5px, margin 4px 0 6px                                                                                                                                                                       | the same                                           |
| record row                                    | 445×55, padding 9px 0, gap 10, wrap; name 13px / 600 #0f172a; sub 11.5px / 400 #64748b                                                                                                                                  | 324×95 (buttons wrap under the name)               |
| «Anbara qaytar» / «Yararsız»                  | 109×36 / 73×36, radius 8, padding 6px 12px, 12px / 600, min-height 36; #f0fdf4 / #15803d / #bbf7d0 and #fffbeb / #92400e / #fde68a                                                                                      | the same sizes                                     |
| return dialog                                 | 430×377, overlay z 61                                                                                                                                                                                                   | 350×379                                            |
| loss dialog («Yararsız — ziyan, yoxsa maya?») | 880×430 (global ≥ 5 children rule); choice buttons min-height 48, off white / #334155 / #e2e8f0, on #fffbeb / #92400e / border #b45309; confirm «Seçin» #cbd5e1 not-allowed, «Ziyan yaz» / «Mayaya yaz» #b45309 pointer | 350×519                                            |
| «Tarixçə» head                                | block margin-top 13, padding-top 12, border-top 1px #f1f5f9; row 445×15, gap 6, pointer; «Tarixçə» 12px / 600 #475569; count 11px / 400 #94a3b8; caret 13 #94a3b8, rotate 90° open (.2s)                                | row 324×15                                         |
| chips                                         | min-height 36, radius 999, padding 0 12px, 11.5px / 600; on #0f172a / white / #0f172a; off white / #475569 / #e2e8f0; «Hamısı · 22» 88×36                                                                               | the same, 88×36                                    |
| event row                                     | 445×46 (two lines), gap 9, padding 6px 0, border-top #f8fafc; title 12.5px / 600 #0f172a; sub 11.5px / 400 #64748b line 16.675px; date 11px #94a3b8 nowrap                                                              | 324×62                                             |
| «Daha çox göstər (7 qalıb)»                   | 445×44, 1px dashed #cbd5e1, radius 9, 12.5px / 600 #475569, margin-top 8                                                                                                                                                | 324×44                                             |
| empty filter text                             | «Bu süzgəcdə hadisə yoxdur.» 12px #94a3b8, padding 6px 0                                                                                                                                                                | not measured                                       |
| scroll width                                  | 1280 / 1280                                                                                                                                                                                                             | 390 / 390                                          |

### Prototype, observed

- Cells (live values): «Alma bağı · 1-ci kvartal» «Sıxlıq · bar ili ~1515 ağac/ha · bar ili: 2020», «Su mənbəyi
  QA-Göl» (the lake that lists it), «Bu sezon su 7 saat | 3 suvarma · sezon 08.07.2026-dən», «Yaradan —». «Alma bağı ·
  4-cü kvartal» «~5682 ağac/ha · bar ili: 2028» (no thousands space), «Yaradan Elçin Şəfa · 06.07.2026 15:05», no «Su
  mənbəyi» although its `waterSrc` is the demo lake «g1» (only user lakes count, P:10696). «Nar bağı · 1-ci kvartal»
  and QA-SEZON «Albalı bağı · 4-cü kvartal» «~877 ağac/ha · bar ili: əkmə yoxdur». QA-SEZON «Alma bağı · 3-cü kvartal»
  «bar ili: 2021» (owner override). «Alma bağı · 2-ci / 3-cü kvartal» «Su mənbəyi Testtttt»; 3-cü «Bu sezon su 1 saat |
  1 suvarma · sezon 08.07.2026-dən»; QA-SEZON 2-ci «6 saat | 1 suvarma · sezon 01.01.2026-dən».
- Lease (LND-05): «120 ₼/ha/il · illik ≈ 475 ₼ (sistem 3,96 ha) · İllik · müqavilə: — → 1 Mart 2031»; «110 ₼/ha/il ·
  illik ≈ 202 ₼ (sistem 1,84 ha) · …»; QA-SEZON «120,5 ₼/ha/il · illik ≈ 590 ₼ (müqavilə 4,9 ha) · Rüblük · …» with
  «Müqavilədəki sahə (4,9 ha) sistemin hesabladığından (4,70 ha) fərqlidir — icarə müqavilə ilə hesablanır;
  cərgə/uzunluq məlumatını və ya müqaviləni yoxlayın.»; «Qoz-fındıq bağı · 1-ci kvartal» «(müqavilə 10,8 ha)», no
  warning (equal to the system area).
- «Bu sezon su» click opens «Suvarma & Göllər» with the «Jurnal» tab active (ink colour), header orchard unchanged.
- Field materials: «Alma bağı · 4-cü kvartal» «Sahədəki materiallar · 9 qeyd», closed on first view. Open: the hint, one
  row per stored record («Parsinka (stolba) | 15 ədəd · cərgə 1–1», «Məftil | 1 078 metr · cərgə 1–4», … «Klyonka | 20
  ədəd · cərgə 1–4»); a record without its own rows reads «bütün kvartal» («Şaftalı bağı · 2-ci kvartal»: «Anker | 100
  ədəd · bütün kvartal»); two equal records stay two rows («Parsinka (stolba) | 100 000 ədəd · cərgə 1–50» twice). The
  open flag is one for the session: the next kvartal opens with its list open (1280); a page reload closes it (390 run,
  which reloads per kvartal). A head double click leaves it as it was. Kvartals without records have no block (f1k1,
  f1k2, f1k3, QA-SEZON 2-ci).
- Return: «Anbara qaytarılsın?», «15 ədəd «Parsinka (stolba)» — «Alma · 4-cü kvartal · cərgə 1–1» yerindən Quba Bağı
  anbarına köçürüləcək. …», qty prefilled 15. Typed «» and «0» no red line; «-5» becomes «5»; «99999» and «15.01» →
  «Maksimumdan çoxdur — 15 ədəd-dən artıq qaytarıla bilməz.»; «15.004» no line; «2.5» kept; text cannot be typed (number
  field). Escape and an outside click keep it open; «İmtina» closes; reopened → 15 again. Confirm 5 → toast «Anbara
  qaytarıldı — 5 ədəd yenidən istifadəyə hazırdır», row «10 ədəd · cərgə 1–1», count still 9. Over max + confirm → stays
  open, no toast. Double click on the confirm (qty 1) → one write (toast once, 10 → 9).
- Loss: «Yararsız — ziyan, yoxsa maya?», text «9 ədəd «Parsinka (stolba)» — «Alma · 4-cü kvartal · cərgə 1–1» yerindən
  «Yararsız» qrupuna köçürüləcək. Qiymət qeydlərdə yoxdur — ziyan dəyərsiz (yalnız say) yazılacaq.», «Dəyər hara
  yazılsın? *» with «Ziyan / gözlənilməz itki — Ziyan jurnalı» and «Maya / normal köhnəlmə — kvartalın mayası»,
  «Ziyan yazılan miqdar (maks 9 ədəd)», the hint, the note «Pul hərəkəti yoxdur — …». Confirm «Seçin» (grey) click →
  toast «Seçin: ziyan, yoxsa maya.», stays open. Pick Ziyan → «Ziyan yaz»; the same pick again keeps it; Maya →
  «Mayaya yaz»; over max → «Maksimumdan çoxdur — 9 ədəd-dən artıq yazıla bilməz.». «İmtina» then reopen → no choice,
  «Seçin». Maya with an empty qty → toasts «Yadda saxlanıldı», «Yararsız yazıldı — dəyər Alma bağı · 4-cü kvartal
  mayasına düşdü.», the record leaves («8 qeyd»). Ziyan 2 of 27 → «Yadda saxlanıldı», «Ziyan yazıldı — 2 ədəd «Yararsız»
  qrupuna köçdü.», row «25 ədəd · cərgə 2–2», still 8. None of these moves adds a timeline event («3 hadisə» before and
  after).
- Roles: qa-baxis (QA-S Baxış) and qa-muhasib see the read-only banner, every cell, the field list and both buttons;
  a return confirm → toast «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.», the dialog closes, the record is
  unchanged.
- Timeline «Alma bağı · 1-ci kvartal»: closed by default, «Tarixçə | 22 hadisə · struktur, əkmə, itki, sahə işləri,
  yığım». Open: chips «Hamısı · 22» (on), «Sahə işləri · 16», «Əkmə & itki · 5», «Struktur · 1»; 15 rows, newest first
  («Sİ-074 · Budama · tamamlandı | 15 cərgə · Ugurlu oldu · Həmyəlidən gələnlər 4 nəfər | 19.10.2026» #7c3aed; «Sİ-071 ·
  Ot biçini · ləğv | plan: Ot bicilecek · …» #cbd5e1; «İtki · −280 Fuji | cərgə 60–64 · Quruma · yeri doldurulub
  04.08.2026 | Elçin Şəfa | 22.07.2026» #dc2626; «Sİ-041 · Məhsul yığımı · ləğv» #cbd5e1). «Daha çox göstər (7 qalıb)»
  → 22 rows, button gone. «Sahə işləri» → 15 of 16 and «(1 qalıb)»; the same chip again: unchanged; double click
  «Struktur» → on, «Kvartal redaktə edildi | kiçik düzəliş | Elçin Şəfa | 04.07.2026» #0ea5e9. «Əkmə & itki»: «İtki ·
  −280 Fuji …», «Əkmə · Golden | cərgə 60–63 · 280 ağac | Elçin Şəfa | 15.03.2026», «Əkmə · Fuji | cərgə 60–75 | 2019»
  (no who, year only), «Əkmə · Golden | cərgə 1–9, 11–19, … · 675 ağac | Elçin Şəfa | 15.03.2018», «Əkmə · Rozblov |
  cərgə 10, 20, 30, 40 | 2018».
- The open flag and the filter are one for the session: «Alma bağı · 4-cü kvartal» opened next shows the timeline open
  with «Əkmə & itki · 1» on. A head double click leaves it as it was. QA-SEZON «Albalı bağı · 4-cü kvartal» (only its
  creation): «1 hadisə»; «Sahə işləri · 0» → «Bu süzgəcdə hadisə yoxdur.». Creation sub «4 cərgə · 0.12 ha ·
  seksiyasız» (dot decimal from the wizard note). QA-SEZON «Alma bağı · 2-ci kvartal»: five «Kvartal redaktə edildi |
  kiçik düzəliş» and «Kvartal yaradıldı | 80 cərgə · 4,70 ha · seksiyasız», all 21.10.2026, above the field work of the
  same day.

### App before the slice, measured

| what            | 1280                                                                                                                                                   | 390                                                    |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------ |
| field grid      | `dl` 445 wide at 285,281, columns 214.5 / 214.5, gap 12 / 16; label 11px / 400 #94a3b8, value 13px / 600 #0f172a mt 2 (same as the prototype)          | 324 wide at 33,318, columns 154 / 154 (same)           |
| cells           | Sortlar, Ölçü, Seksiya, Aralıq, Mülkiyyət, Başlanğıc nöqtəsi, [İcarə şərtləri], Suvarma, [Su mənbəyi]; no «Sıxlıq · bar ili», «Bu sezon su», «Yaradan» | the same                                               |
| lease value     | «120 ₼/ha/il · illik 475,20 ₼ · İllik · müqavilə: 1 Mart 2021 → 1 Mart 2031» (f1k2), «110 ₼/ha/il · illik 202,31 ₼ · …» (f1k3); no basis, no warning   | the same text                                          |
| water source    | «Göl №1» from `parcel.lakeId` only (f1k1, f1k2)                                                                                                        | the same                                               |
| field materials | none (the block does not exist)                                                                                                                        | none                                                   |
| «Tarixçə»       | `details`, block mt −1 (13 with the card gap), pt 12, border-top 1px #f1f5f9; summary «Tarixçə                                                         | 1 hadisə» 12px / 600 #475569; open: one row «Yaradıldı | Elçin Şəfa | 24.09.2026», 34 high, padding 9px 0, gap 12; no chips, no sub-line except the AN-133 note | the same |
| scroll width    | 1280 / 1280 (every page)                                                                                                                               | 390 / 390                                              |

Every seed parcel shows «1 hadisə» (the land audit row only). Viewer (baxis@) and «Bütün bağlar» show the same grid
without the write buttons.

## Elements

| id   | element                                                                                                                                                                                                                       | prototype                                                | status                   | where / why                                                                                                                                                                          |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| I-1  | cell order of the field grid: … Aralıq, Sıxlıq · bar ili, Mülkiyyət, Başlanğıc nöqtəsi, [İcarə şərtləri], [Su mənbəyi], [Bu sezon su], Suvarma, Yaradan                                                                       | P:545-564                                                | to build                 | src/features/land/components/ParcelAttributes.tsx:131 has Suvarma before Su mənbəyi and no density / water / creator cells (gate land-lease-term:57)                                 |
| I-2  | cell «Sıxlıq · bar ili»: «~{density} ağac/ha · bar ili: {year}»; «—» without a density; «əkmə yoxdur» without a planting; density digits without a thousands space                                                            | P:550, P:10683, P:7241, P:7284-7286                      | api-need                 | AN-127 `densityPerHa` and AN-44 `matureFrom` on the parcel read (both mocked elsewhere today: wizard preview, plantings parcel-summary); never computed in the app                   |
| I-3  | bearing year: the Sahib's override when set, else the earliest planting year + 2                                                                                                                                              | P:7284-7286                                              | api-need                 | AN-44 (mock `maturityOf`, src/mocks/plantings.ts:962)                                                                                                                                |
| I-4  | cell «Yaradan»: «{who} · DD.MM.YYYY HH:MM», «—» for records without a creator                                                                                                                                                 | P:563, P:10705                                           | api-need                 | AN-132 `createdBy` (src/features/land/schemas.ts:68, already read; shown only in the wizard, src/features/land/components/wizard/StepPlace.tsx:239)                                  |
| I-5  | cell «Su mənbəyi»: the parcel's own lake plus every lake that lists the parcel, archived lakes left out, no duplicates, joined «, »; hidden when none                                                                         | P:556-558, P:10695-10697, P:10700                        | api-need                 | AN-180 (new); today one name from `parcel.lakeId`, src/features/land/components/ParcelAttributes.tsx:125 and :169                                                                    |
| I-6  | cell «Bu sezon su»: «{hours, 1 decimal comma} saat» 13px / 600 #0369a1 and «{n} suvarma · sezon {DD.MM.YYYY}-dən» 11px #64748b; hidden without irrigation this season                                                         | P:559-561, P:10698-10701                                 | api-need                 | AN-181 (new): hours, count and season start from the backend                                                                                                                         |
| I-7  | «Bu sezon su» is a button (title «Göllər bölməsinə keç») to the irrigation journal                                                                                                                                            | P:560, P:10701                                           | to build                 | Q115 (new, default a: link to the irrigation module route `MODULE_PATHS.irrigation`, today a placeholder page, as the lakes card link src/features/land/components/LakesCard.tsx:27) |
| I-8  | lease fee part «{fee} ₼/ha/il» with the fee's own decimals («120,5»), not two fixed decimals                                                                                                                                  | P:10689                                                  | to build                 | src/features/land/components/ParcelAttributes.tsx:74 uses `formatMoney` («120,50 ₼» for 12 050 qəpik; not reachable in the seed today)                                               |
| I-9  | annual part «illik ≈ {whole manat} ({müqavilə                                                                                                                                                                                 | sistem} {ha, 2 decimals, comma} ha)»                     | P:10689                  | api-need                                                                                                                                                                             | AN-179 (new): basis and basis area from the backend; whole manat is display (`formatManat`, src/shared/lib/format.ts:91); today «illik 475,20 ₼», src/features/land/components/ParcelAttributes.tsx:75 |
| I-10 | contract-area warning under the lease value when the contract area differs from the system area by more than 2 % (exactly 2 % none), not blocking                                                                             | P:554, P:10690                                           | api-need                 | AN-179 (new): `areaMismatch` flag and both areas from the backend                                                                                                                    |
| I-11 | «Sahədəki materiallar · {n} qeyd» block after the material note, before the row groups; only when the kvartal has field records                                                                                               | P:584-586, P:10708, P:10713                              | api-need                 | AN-182 (new; extends AN-87): one item per stored record of the kvartal, the count from the backend                                                                                   |
| I-12 | head button toggles the list; caret rotates 180°; closed by default; the open flag is one for the session                                                                                                                     | P:586, P:10709, P:10713                                  | to build                 | Q116 default a (session state, as Q100 a)                                                                                                                                            |
| I-13 | hint «Salamat material → «Anbara qaytar». Qırılıb/korlanıb → «Yararsız» (ziyan, yoxsa maya — hər dəfə soruşulur). Miqdarı qismən yazmaq olar.»                                                                                | P:588                                                    | to build                 | static text, az + en                                                                                                                                                                 |
| I-14 | record row: name; «{qty} {unit} · {cərgə a–b                                                                                                                                                                                  | bütün kvartal}»; buttons «Anbara qaytar», «Yararsız»     | P:589-597, P:10710-10712 | api-need                                                                                                                                                                             | AN-182 (rows of the record or none; quantity and unit)                                                                                                                                                 |
| I-15 | return dialog from the kvartal (qty prefilled, max, red line, hint, «İmtina», «Anbara qaytar»), on any record (not only orphans)                                                                                              | P:3923-3934, P:10269-10280, P:16984-16986, P:16995-16996 | api-need                 | AN-182; reuse src/features/materials/components/FieldOrphanDialog.tsx:26 (built for orphans, B9b); the mock refuses a non-orphan today (409, src/mocks/handlers/materials.ts:558)    |
| I-16 | return confirm: the moved qty leaves the record into the orchard's stock «{farm} anbarı»; audit «… (kvartal detalından)»; toast «Anbara qaytarıldı — {qty} {unit} yenidən istifadəyə hazırdır»                                | P:10269-10280                                            | api-need                 | AN-182 (audit written by the backend, «kvartaldan qaytarılıb — əvvəl: {loc}»)                                                                                                        |
| I-17 | loss dialog from the kvartal: title «Yararsız — ziyan, yoxsa maya?», «Dəyər hara yazılsın? *» with «Ziyan» / «Maya», confirm «Seçin» (grey, not-allowed) until a choice, «Ziyan yaz» / «Mayaya yaz»                           | P:3936-3956, P:16989-16991                               | to build                 | FieldOrphanDialog gains the kvartal variant; the choice is UI state, reset on each open                                                                                              |
| I-18 | loss value text: priced «Tam miqdarın dəyəri (FIFO): {fmt} — qismən yazsan dəyər mütənasib hesablanır.», unpriced «Qiymət qeydlərdə yoxdur — ziyan dəyərsiz (yalnız say) yazılacaq.»                                          | P:3940, P:10712, P:16992                                 | api-need                 | AN-182 `lossValue` (full qty × stored price, null without a price or money), as AN-87 `places[].lossValue`                                                                           |
| I-19 | loss confirm Ziyan: record into «Yararsız», ONE Ziyan row «Kvartaldan yararsız — {name} («{loc}»)», reason «yararsız», kvartal set, value qty × price or none; toast «Ziyan yazıldı — {qty} {unit} «Yararsız» qrupuna köçdü.» | P:10247-10268                                            | api-need                 | AN-182                                                                                                                                                                               |
| I-20 | loss confirm Maya: record into «Yararsız», its value goes to this kvartal's maya; toast «Yararsız yazıldı — dəyər {product} bağı · {label} mayasına düşdü.»                                                                   | P:10257, P:10260-10262, Maya map P:12155                 | api-need                 | AN-182 (the Maya figure is the backend's, finance)                                                                                                                                   |
| I-21 | the loss from the kvartal is refused in a locked period (lock toast)                                                                                                                                                          | P:10252                                                  | api-need                 | AN-182 (409 / 422 with the lock message, as R-52 elsewhere)                                                                                                                          |
| I-22 | first toast «Yadda saxlanıldı» before the loss toasts                                                                                                                                                                         | P:10261, P:10264                                         | n-a                      | not copied, as B9b (docs/inventory/materials-field-orphans.md gate G-11, nit): one success toast per write                                                                           |
| I-23 | view roles see «Anbara qaytar» / «Yararsız» and are refused on confirm                                                                                                                                                        | P:593-594, P:285-287                                     | deferred                 | OQ-25 a (a view role gets no write button) and Q102 default a; the list stays readable                                                                                               |
| I-24 | «Bütün bağlar»: the block without write buttons                                                                                                                                                                               | P:10598                                                  | deferred                 | OQ-2 c (view only), as the other detail buttons (docs/inventory/land-all-detail.md I-8)                                                                                              |
| I-25 | «Tarixçə» block shown only when the kvartal has an event; title «Tarixçə», «{n} hadisə · struktur, əkmə, itki, sahə işləri, yığım»                                                                                            | P:611-616, P:10738, P:10740, P:10746                     | to build                 | src/features/land/components/ParcelHistory.tsx:32 always renders, count without the suffix (:39-43); the total from AN-183                                                           |
| I-26 | head toggles the timeline; closed by default; one open flag and one filter for the session                                                                                                                                    | P:613-614, P:10735, P:10746                              | to build                 | Q116 default a; the app's `details` (src/features/land/components/ParcelHistory.tsx:32) resets per kvartal                                                                           |
| I-27 | filter chips «Hamısı · N», «Sahə işləri · N», «Əkmə & itki · N», «Struktur · N» (counts over all events); active / off styles; a pick sets the filter and the first 15                                                        | P:618, P:10735-10738                                     | api-need                 | AN-183 counts per group; the app never counts loaded rows                                                                                                                            |
| I-28 | event row: dot 9 by kind, title, sub (only when not empty), who (only when not empty), date right nowrap                                                                                                                      | P:620-630, P:10739                                       | to build                 | src/features/land/components/ParcelHistory.tsx:79-104 has an 8px brand dot, one line, who in its own column                                                                          |
| I-29 | structure events: «Kvartal yaradıldı» / «Kvartal redaktə edildi» with the change note, who, date                                                                                                                              | P:10724                                                  | api-need                 | AN-183 (structure items carry the AN-133 note; src/features/land/components/ParcelHistory.tsx:94 shows the note today)                                                               |
| I-30 | planting events «Əkmə · {sort}», «cərgə {ranges}[ · {trees} ağac]», creator, date or the plant year                                                                                                                           | P:10725-10727                                            | api-need                 | AN-183 (ranges and the typed-tree total from the backend)                                                                                                                            |
| I-31 | loss events «İtki · −{qty} {sort}», «cərgə {a–b} · {reason} · yeri doldurulub {date}», who, date                                                                                                                              | P:10728-10729                                            | api-need                 | AN-183                                                                                                                                                                               |
| I-32 | field-work events «{docNo} · {type} · {status}»; sub actual (completed) or «plan: …», crew, used materials «{name} {qty} {unit}»; colour #7c3aed, harvest #d97706, cancelled #cbd5e1; no who                                  | P:10730-10732                                            | api-need                 | AN-183 (type and status labels from the field-work i18n)                                                                                                                             |
| I-33 | archive event «Arxivə göndərildi», «səbəb: …»                                                                                                                                                                                 | P:10733                                                  | n-a                      | an archived kvartal cannot be opened (P:10600; app redirect src/features/land/components/ParcelDetailView.tsx:210); map §3 «dead in practice»                                        |
| I-34 | order: newest first; on one day the time-stamped structure rows above date-only rows                                                                                                                                          | P:10734                                                  | api-need                 | AN-183 (backend order)                                                                                                                                                               |
| I-35 | first 15 rows; «Daha çox göstər ({rest} qalıb)» full width dashed → next 15; gone at the end                                                                                                                                  | P:631, P:10735, P:10740                                  | to build                 | the app pages already (src/features/land/components/ParcelHistory.tsx:57-67 «Daha çox» secondary button); the rest count needs AN-183 totals per filter                              |
| I-36 | empty filter «Bu süzgəcdə hadisə yoxdur.»                                                                                                                                                                                     | P:619, P:10740                                           | to build                 | src/features/land/components/ParcelHistory.tsx:80 has «Hələ hadisə yoxdur.» for an empty feed only                                                                                   |
| I-37 | field-material moves add no timeline event                                                                                                                                                                                    | P:10721-10733                                            | n-a                      | nothing to build; recorded so the app does not add one (live: «3 hadisə» before and after)                                                                                           |
| I-38 | `histRows` (the old history list)                                                                                                                                                                                             | P:10741                                                  | n-a                      | computed, never rendered (map §3)                                                                                                                                                    |
| I-39 | read-only banner, cells and timeline for view roles; Aqronom is sent to the list; Operator has no module                                                                                                                      | P:285-287, P:7864-7869                                   | built                    | src/features/land/components/ParcelDetailView.tsx:216 and :249 (docs/inventory/land-all-detail.md I-21, I-22)                                                                        |

## Behaviour table

Logins: sahib@ (Quba Bağı f1k1 .. f1k4, Şamaxı Bağı f2k1 .. f2k4), baxis@ (Viewer), muhasib@, teskilat@ (Sezon Bağı,
Böyük Bağ), aqronom@. App values marked «seed» are hand-worked guesses from `src/mocks/fixtures.ts:356-506`,
`src/mocks/db.ts:146-196`, `src/mocks/plantings.ts:141-175`, `src/mocks/fieldWork.ts:436-500`; the mock's answer decides.

| id   | input / action                                                          | prototype result (live unless «code»)                                                                                                      | P:line                                                               | app expected                                                                                                                                           |
| ---- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| B-1  | open an owned kvartal with plantings                                    | cells in the I-1 order; «~1515 ağac/ha · bar ili: 2020»; «Yaradan —»                                                                       | P:545-564, P:10683                                                   | f1k1: the same order; seed «~1515 ağac/ha · bar ili: 2020» (2,2 m × 3 m; earliest planting 2018); «Yaradan —»                                          |
| B-2  | a kvartal with no planting                                              | «~877 ağac/ha · bar ili: əkmə yoxdur»                                                                                                      | P:10683, P:7285                                                      | f2k4 (seed: no planting): «~1250 ağac/ha · bar ili: əkmə yoxdur» (4 m × 2 m)                                                                           |
| B-3  | a bearing year set by the Sahib                                         | QA-SEZON Alma 3: «bar ili: 2021»                                                                                                           | P:7286                                                               | the override from the backend (a `PUT /v1/parcels/{id}/maturity` in the test, src/mocks/handlers/plantings.ts:864)                                     |
| B-4  | density unknown (a spacing 0 or missing)                                | code: «— · bar ili: …»                                                                                                                     | P:7241, P:10683                                                      | `densityPerHa` null → «— · bar ili: …» (test-only; the wizard requires spacings > 0)                                                                   |
| B-5  | a kvartal created in the app, and a seed kvartal                        | «Elçin Şəfa · 06.07.2026 15:05»; base «—»                                                                                                  | P:10705                                                              | create one through the wizard → «{user name} · DD.MM.YYYY HH:MM»; f1k1 «—»                                                                             |
| B-6  | water source: own lake plus lakes that list it                          | «QA-Göl» (lists f1k1); «Testtttt» (lists f1k2, f1k3); demo lake key alone → no cell                                                        | P:10695-10697, P:10700                                               | seed: f1k1 «Göl №1, Göl №2», f1k3 «Göl №2», f2k1 no cell (S-3); an archived lake is left out (test-only)                                               |
| B-7  | irrigation this season                                                  | «7 saat                                                                                                                                    | 3 suvarma · sezon 08.07.2026-dən»; hours rounded to 0.1 with a comma | P:10698-10701                                                                                                                                          | seed f1k2: «4 saat              | 1 suvarma · sezon {start}-dən» (S-4); a 2,5 h fact reads «2,5 saat» (test)  |
| B-8  | no irrigation this season; a cancelled one; one before the season start | no cell (f1k2 in the owner data); code: cancelled and earlier moves left out                                                               | P:559, P:10698                                                       | no cell; the backend leaves them out (test-only answers)                                                                                               |
| B-9  | click «Bu sezon su»                                                     | «Suvarma & Göllər», tab «Jurnal»                                                                                                           | P:10701                                                              | Q115 a: the irrigation module route (placeholder page today); Enter on the focused button does the same                                                |
| B-10 | lease on the system area                                                | «120 ₼/ha/il · illik ≈ 475 ₼ (sistem 3,96 ha) · İllik · müqavilə: …»                                                                       | P:10689                                                              | f1k2: «120 ₼/ha/il · illik ≈ 475 ₼ (sistem 3,96 ha) · İllik · müqavilə: 1 Mart 2021 → 1 Mart 2031» (seed; today «illik 475,20 ₼»)                      |
| B-11 | lease on a contract area that differs by more than 2 %                  | «… (müqavilə 4,9 ha) …» + the warning box                                                                                                  | P:10689-10690, P:554                                                 | seed f2k1 contract area set (S-5): «(müqavilə {ha} ha)» and the box with both areas; 12px #92400e on #fffbeb / #fde68a                                 |
| B-12 | contract area equal to the system area, and exactly 2 % off             | «Qoz-fındıq 1-ci» «(müqavilə 10,8 ha)», no box; code: 2 % → no box                                                                         | P:10690                                                              | `areaMismatch` false → no box (test-only for exactly 2 %)                                                                                              |
| B-13 | a fee with decimals                                                     | «120,5 ₼/ha/il»                                                                                                                            | P:10689                                                              | 12 050 qəpik → «120,5 ₼/ha/il»; 12 025 → «120,25 ₼/ha/il»                                                                                              |
| B-14 | no fee                                                                  | «— haqq qeyd olunmayıb · …» and no annual part                                                                                             | P:10689                                                              | f2k2: unchanged «— haqq qeyd olunmayıb · — · müqavilə: …»                                                                                              |
| B-15 | lease-schedule read fails or is slow                                    | n-a (local data)                                                                                                                           | -                                                                    | the annual part and the warning are left out until it answers; the rest of the value shows (as today)                                                  |
| B-16 | an owned kvartal                                                        | no lease cell, no warning                                                                                                                  | P:553                                                                | f1k1: none                                                                                                                                             |
| B-17 | 390                                                                     | grid 324 at x 33, 154 / 154; «Bu sezon su» 154×45; warning 154×178; scroll 390                                                             | P:545                                                                | the same boxes, no page scroll                                                                                                                         |
| B-18 | Viewer, Mühasib, «Bütün bağlar»                                         | every cell (banner for view roles)                                                                                                         | P:285-287, P:10598                                                   | baxis@ / muhasib@: every cell; «Bütün bağlar» f1k1: the cells of Quba's parcel                                                                         |
| B-19 | a kvartal with field records                                            | head «Sahədəki materiallar · 9 qeyd», closed                                                                                               | P:584-586                                                            | f1k1 (seed S-6): «Sahədəki materiallar · 4 qeyd», closed, 13px / 700 #334155, 40 high                                                                  |
| B-20 | head click                                                              | hint, one row per record with both buttons; caret 180°                                                                                     | P:586-597                                                            | the hint and four rows: «Məftil                                                                                                                        | 8 400 metr · cərgə 1–84», «Tros | 1 200 metr · cərgə 1–84», «Gripler                                          | 2 400 ədəd · cərgə 1–85», «Anker | 120 ədəd · cərgə 1–90» (seed) |
| B-21 | head again; double click                                                | closes; a double click leaves it as it was                                                                                                 | P:10713                                                              | the same (`aria-expanded`)                                                                                                                             |
| B-22 | another kvartal while open                                              | opens with its list open; a reload closes it                                                                                               | P:10709                                                              | Q116 a: open for the session, closed after a reload or sign-out                                                                                        |
| B-23 | a kvartal without records                                               | no block                                                                                                                                   | P:584                                                                | f1k2: no block                                                                                                                                         |
| B-24 | «Anbara qaytar»                                                         | «Anbara qaytarılsın?», full qty prefilled, «… yerindən Quba Bağı anbarına köçürüləcək …»                                                   | P:3923-3928, P:10712                                                 | the same texts with the backend's place and the orchard's name; qty prefilled                                                                          |
| B-25 | qty «», «0», «-5», «99999», «15.004», «15.01», «2.5», text              | «»/«0»: full qty; «-5» → «5»; over by > 0.004: red line, confirm does nothing; «15.004» passes; «2.5» kept; text cannot be typed           | P:3928, P:10244-10245, P:10270-10271                                 | as FieldOrphanDialog (docs/inventory/materials-field-orphans.md I-5): the same lines; nothing sent on over / text                                      |
| B-26 | Escape, outside click, «İmtina», reopen                                 | stays; stays; closes; full qty again                                                                                                       | P:3924, P:10240                                                      | the same                                                                                                                                               |
| B-27 | confirm 5 of 15; then the whole record                                  | toast «Anbara qaytarıldı — 5 ədəd yenidən istifadəyə hazırdır», row 10, count 9; whole → row gone                                          | P:10269-10280                                                        | the same toast; the list and the count from the next read (seed fm-1 Məftil: 8 400 → 8 395, «4 qeyd»; whole → «3 qeyd»)                                |
| B-28 | double click on the confirm                                             | one write                                                                                                                                  | P:10269                                                              | one request (busy button, in-flight guard)                                                                                                             |
| B-29 | return or loss write fails (503, network, 422 over, 409 stale)          | n-a                                                                                                                                        | -                                                                    | error toast with the backend message, dialog stays, button enabled again                                                                               |
| B-30 | field-record read fails or loads                                        | n-a                                                                                                                                        | -                                                                    | the block's own ErrorState with «Yenidən cəhd et»; skeleton while loading; the rest of the card stays                                                  |
| B-31 | Viewer, Mühasib, «Bütün bağlar»                                         | buttons shown; confirm → «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.», nothing changes                                        | P:593-594                                                            | the list without buttons (OQ-25 a, Q102 a, OQ-2 c)                                                                                                     |
| B-32 | 390                                                                     | rows 324×95, buttons under the name; dialogs 350 wide                                                                                      | P:590                                                                | the same wrap; dialogs 350 wide; no page scroll                                                                                                        |
| B-33 | «Yararsız»                                                              | «Yararsız — ziyan, yoxsa maya?», no choice, confirm «Seçin» #cbd5e1 not-allowed                                                            | P:3939-3953, P:16989-16991                                           | the same; the confirm disabled with «Seçin»                                                                                                            |
| B-34 | confirm without a choice                                                | toast «Seçin: ziyan, yoxsa maya.», stays                                                                                                   | P:10251                                                              | the grey «Seçin» stays clickable (`aria-disabled`, not `disabled`): a click shows «Seçin: ziyan, yoxsa maya.» and sends nothing                        |
| B-35 | Ziyan, Ziyan again, Maya; over max; «İmtina» and reopen                 | «Ziyan yaz»; unchanged; «Mayaya yaz»; red line; choice reset                                                                               | P:16989-16991, P:16994                                               | the same                                                                                                                                               |
| B-36 | priced and unpriced record                                              | «Tam miqdarın dəyəri (FIFO): …» / «Qiymət qeydlərdə yoxdur — …»                                                                            | P:16992                                                              | seed fm-2 Tros (`unitPrice` 200 read as qəpik per metre, guess): «Tam miqdarın dəyəri (FIFO): 2 400 ₼ — …»; fm-1 Məftil: «Qiymət qeydlərdə yoxdur — …» |
| B-37 | Ziyan 2 of 27                                                           | toasts; row 25; Ziyan row «Kvartaldan yararsız — …», reason «yararsız»                                                                     | P:10263-10267                                                        | toast «Ziyan yazıldı — 2 ədəd «Yararsız» qrupuna köçdü.»; the Ziyan journal lists the row (Maliyyə › Ziyan)                                            |
| B-38 | Maya with an empty qty                                                  | toasts; the record leaves; count −1                                                                                                        | P:10257, P:10260-10262                                               | toast «Yararsız yazıldı — dəyər Alma bağı · 1-ci kvartal mayasına düşdü.»; «3 qeyd»                                                                    |
| B-39 | a locked period on the loss                                             | code: lock toast, nothing written                                                                                                          | P:10252                                                              | the backend's lock answer as an error toast; dialog stays                                                                                              |
| B-40 | timeline head, closed                                                   | «Tarixçə                                                                                                                                   | 22 hadisə · struktur, əkmə, itki, sahə işləri, yığım»                | P:613-616                                                                                                                                              | «Tarixçə                        | {n} hadisə · struktur, əkmə, itki, sahə işləri, yığım» (n from the backend) |
| B-41 | open                                                                    | chips with counts, «Hamısı» on; 15 rows newest first; dots by kind                                                                         | P:617-630, P:10734-10739                                             | the same; seed f1k1 (S-7)                                                                                                                              |
| B-42 | each kind of event                                                      | rows as observed (structure with note, planting with ranges and trees or year, loss with reason and refill, field work with status colour) | P:10724-10732                                                        | one row per kind from AN-183 fields; dot #0ea5e9 / #16a34a / #dc2626 / #7c3aed / #d97706 / #cbd5e1                                                     |
| B-43 | «Daha çox göstər (7 qalıb)»                                             | next 15; gone at the end                                                                                                                   | P:631, P:10740                                                       | the next page; «({rest} qalıb)» from the total                                                                                                         |
| B-44 | chip «Sahə işləri»                                                      | 15 of 16, «(1 qalıb)»; chip on                                                                                                             | P:10737                                                              | the filtered first page with the filtered rest                                                                                                         |
| B-45 | the same chip again; double click a chip                                | unchanged; on                                                                                                                              | P:10737                                                              | unchanged, no second read                                                                                                                              |
| B-46 | a filter with no events                                                 | «Bu süzgəcdə hadisə yoxdur.»                                                                                                               | P:619                                                                | f2k3 «Sahə işləri · 0» (seed: no field work on f2k3)                                                                                                   |
| B-47 | head click again; double click                                          | closes; unchanged                                                                                                                          | P:10746                                                              | the same                                                                                                                                               |
| B-48 | another kvartal with the timeline open and «Əkmə & itki» on             | open, filter kept                                                                                                                          | P:10735, P:10746                                                     | Q116 a: open and filter kept for the session; the new kvartal starts at its first 15                                                                   |
| B-49 | a kvartal with no event                                                 | code: no «Tarixçə» block                                                                                                                   | P:611                                                                | no block when the total is 0 (test-only; every create writes an event)                                                                                 |
| B-50 | timeline read fails; next page fails; slow                              | n-a                                                                                                                                        | -                                                                    | ErrorState with retry inside the block; a failed next page keeps the rows and offers the button again; skeleton while loading                          |
| B-51 | many pages (31 events)                                                  | owner data 22 → two pages                                                                                                                  | P:10735                                                              | three pages of 15 / 15 / 1 (test-only answer); counts from the backend, not from the loaded rows                                                       |
| B-52 | a planting, loss, field-work or kvartal write elsewhere, then back      | n-a (computed on render)                                                                                                                   | -                                                                    | the timeline and its counts read again (cache invalidation)                                                                                            |
| B-53 | Viewer, Mühasib, «Bütün bağlar»                                         | the timeline (view only)                                                                                                                   | P:611                                                                | the same for baxis@, muhasib@ and under «Bütün bağlar»                                                                                                 |
| B-54 | 390                                                                     | chips 36 high wrap; rows 324 wide; date nowrap; «Daha çox» 324×44                                                                          | P:618-631                                                            | the same, no page scroll                                                                                                                               |
| B-55 | events of one day (structure with time, field work by date)             | QA-SEZON Alma 2: five «redaktə» and «yaradıldı» above the field work of 21.10.2026                                                         | P:10734                                                              | backend order (AN-183); test with a same-day pair                                                                                                      |

## Seed needs (MSW)

All numbers are hand-worked guesses; the mock's answer decides and the tests take the mock's value.

- S-1 (B-1 .. B-4): `GET /v1/parcels/:id` (and the list item, for the «Bütün bağlar» read) gains `densityPerHa`
  (round(10 000 / (row × tree spacing m)): f1k1 1515, f2k4 1250, guess) and `matureFrom` (from `maturityOf` with
  `db.maturityOverrides`, src/mocks/plantings.ts:962; f1k1 2020, guess).
- S-2 (B-5): reachable already: a wizard create sets `createdBy` (src/mocks/handlers/land.ts:384). Optional: a
  `createdBy` on f2k3 so a value shows without a create (check the wizard tests that read f2k3 first).
- S-3 (B-6): lakes gain the parcels they serve: «Göl №2» (lake-f1-2) serves f1k1 and f1k3 (guess) → f1k1 «Göl №1, Göl
  №2», f1k3 «Göl №2»; the parcel read answers `waterSources [{lakeId, name}]`. An archived lake only in a test.
- S-4 (B-7, B-8): `seasonWater {hoursMilli, count, seasonStart} | null` from the completed IRRIGATION work entries'
  water facts (AN-68) of the parcel since the open season start of its orchard and fruit: f1k2 has 4 h on 2026-10-18
  (src/mocks/fieldWork.ts:454-462) → «4 saat | 1 suvarma» if that date is inside the open Alma season of f1 (season
  start not checked: guess). f1k1's completed irrigation without water counts as no hours (guess; the backend decides).
- S-5 (B-11, B-13): f2k1 tenure gains `leaseAreaM2` about 5 % off its system area (guess: 56 000 m² against ~53 300) and
  a lease-schedule answer `{annualAmount, basis 'CONTRACT', basisAreaM2, systemAreaM2, areaMismatch true}`; a decimal
  fee (12 050) only in a test, so the f1k2 e2e text stays.
- S-6 (B-19 .. B-38): f1k1 already holds four field records (src/mocks/db.ts:146-196: Məftil 8 400 m rows 1–84, Tros
  1 200 m priced 2 ₼, Gripler 2 400 ədəd rows 1–85, Anker 120 ədəd priced 3 ₼ rows 1–90). The mock needs the
  per-parcel record read and the kvartal return / loss with `mode ZIYAN | MAYA` on any record (today 409 for a
  non-orphan, src/mocks/handlers/materials.ts:558). Catalogue materials named Məftil, Tros, Gripler in f1 are needed for
  a move (Q84 a; only «Anker» is proven by the B9b tests, the others not checked). A record without rows («bütün
  kvartal») only in a test: new seed records change the counts other tests read (src/test/land.test.tsx:326,
  src/test/materialsFieldGroup.test.tsx:38).
- S-7 (B-40 .. B-55): `GET /v1/parcels/:id/timeline` built from `db.parcelHistory`, `db.plantings`, `db.losses` and the
  field-work entries of the parcel. f1k1 then has about 1 + 3 + its losses + 7 field-work entries (guess, under 15):
  paging (B-43, B-51) needs either a test-only answer or more seed events on one parcel; f2k3 (no field work) reaches the
  empty filter (B-46).

## API needs (proposed, to add to `docs/API_NEEDS.md`; all names inferred)

- AN-179 Lease annual basis (LND-05): `GET /v1/parcels/{id}/lease-schedule` adds `basis CONTRACT | SYSTEM`,
  `basisAreaM2` (the area the annual amount used), `systemAreaM2`, `areaMismatch` (|contract − system| / system > 2 %;
  exactly 2 % false). Prototype P:10689-10690.
- AN-180 Water sources of a parcel (LND-16): `waterSources [{lakeId, name}]` on the parcel read: the parcel's own lake
  plus every non-archived lake that lists it (the lake's served parcels, prototype `kvIds`), no duplicates, in that
  order. Prototype P:10695-10697. Ties to L-52 (lake data model).
- AN-181 This-season water of a parcel (LND-16): `seasonWater {hoursMilli, count, seasonStart} | null` on the parcel
  read: non-cancelled irrigation water of the parcel dated on or after the open season start of (orchard, fruit); null
  when none. Prototype P:10698-10701. Source of the hours: the irrigation journal / AN-68 water facts.
- AN-182 Kvartal field-material records (LND-06, extends AN-87): `GET /v1/parcels/{id}/field-records` →
  `[{recordId, materialId, name, unit, quantityMilli, fromRow | null, toRow | null, lossValue | null}]`, one item per
  stored «sahədə» record of the parcel (tree rows excluded), `lossValue` null without a price or a money role; `POST
/v1/materials/field/{id}/return {quantityMilli | null, source: 'PARCEL'}` on any record (not only orphans), audit
  «… (kvartal detalından)»; `POST …/write-off {quantityMilli | null, source: 'PARCEL', mode: 'ZIYAN' | 'MAYA'}`: ZIYAN
  writes one Ziyan row «Kvartaldan yararsız — {name} («{place}»)», reason «yararsız», with the parcel; MAYA adds the
  value to that parcel's maya (prototype `woMaya`, P:10257, Maya P:12155); both refused in a locked period (P:10252);
  within 0.004 of the whole moves the whole record; 422 over the record.
- AN-183 Merged kvartal timeline (LND-17, LAND_SPEC L-26): `GET /v1/parcels/{id}/timeline?group=ALL | FIELD_WORK |
PLANTING | STRUCTURE&page` → `{counts {all, fieldWork, planting, structure}, items [{id, kind STRUCTURE_CREATED |
STRUCTURE_UPDATED | PLANTING | LOSS | FIELD_WORK | ARCHIVED, date, time?, who?, …kind fields: note; varietyName, rows
[{fromRow, toRow}], typedTrees; quantity, rows, reason, refilledOn; docNo, workType, status, isHarvest, actualText,
planText, crewText, materials [{name, quantityMilli, unit}]}], meta {total}}`, newest first (time-stamped before
  date-only on one day), 15 per page. Prototype P:10721-10740. The app maps kind and status to the dot colour.
- Existing, extended: AN-127 `densityPerHa` and AN-44 `matureFrom` on the parcel read (not only on the wizard preview
  and the plantings summary), so every role with the detail gets the cell; AN-132 `createdBy` (seed parcels have none).

## Open owner questions (mapped first; new numbers continue from Q115)

Mapped to existing answers (no new question):

- View roles and the field-material buttons: OQ-25 a (a view role gets no write button) and Q102 (open, default a).
- «Bütün bağlar»: OQ-2 c (view only): no field-material buttons there.
- One stored record per row («Parsinka» twice): Q40 a (one line per stored record).
- A field record needs a catalogue material for a move: Q84 a.
- Only one success toast (no «Yadda saxlanıldı» first): the B9b gate decision (materials-field-orphans G-11).

New:

- Q115 - S3 B15: where «Bu sezon su» leads while the app has no Göllər module. The prototype opens «Suvarma & Göllər» on
  its «Jurnal» tab (P:10701, live). The app's irrigation route is a placeholder page; the lakes card under the detail
  already links there («Göllər bölməsi →»). Default a) the cell is a link to the irrigation module route (the journal
  tab comes with that module). Alternative: b) plain text until the Göllər module exists.
- Q116 - S3 B15: the open state of «Sahədəki materiallar» and «Tarixçə» and the timeline filter across kvartals. The
  prototype keeps one open flag per block and one filter for the whole session (live: the next kvartal opens with the
  list and the timeline open and «Əkmə & itki» still on; a reload closes them) and also keeps the «Daha çox» page count.
  Default a) as the prototype for the open flags and the filter (session state, as Q100 a), but each kvartal starts at
  its first 15 events (the app pages from the server). Alternative: b) also keep the page count; c) every kvartal
  opens closed with «Hamısı».

## Proposed slices

55 behaviour rows, in build order (each slice its own inventory section, tests red first):

- B15a - field grid cells and the lease basis (B-1 .. B-18; I-1 .. I-10): cell order, «Sıxlıq · bar ili», «Yaradan»,
  «Su mənbəyi» from lakes, «Bu sezon su» with its link, fee decimals, annual basis, contract-area warning, roles, 390.
  18 rows. Needs AN-179, AN-180, AN-181 mocks and Q115.
- B15b - «Sahədəki materiallar» list and return (B-19 .. B-32; I-11 .. I-16, I-23, I-24): block, toggle, rows, return
  dialog from the kvartal, failures, roles, 390. 14 rows. Needs AN-182 read and return, Q116.
- B15c - «Yararsız» with Ziyan or Maya (B-33 .. B-39; I-17 .. I-22): kvartal variant of the loss dialog, value text,
  both confirms, lock. 7 rows. Needs AN-182 write-off with `mode`. Small: may run with B15b if B15b stays under ~20.
- B15d - merged «Tarixçə» timeline (B-40 .. B-55; I-25 .. I-38): head, chips with counts, rows by kind, paging, empty
  filter, state across kvartals, failures, invalidation, roles, 390. 16 rows. Needs AN-183 mock and Q116.

## Observed, out of range (for other slices, not changed here)

- «Ölçü» planted trees and «tutum ≈» (prototype «3,9 ha · 5 925 ağac · 84 cərgə», app «3,9 ha · tutum 5 880 ağac · 84
  cərgə»): LND-11 / AN-13.
- «Aralıq» decimal: prototype «Cərgə 2.2 m» (raw dot), app «Cərgə 2,2 m»; no owner decision found (not checked further).
- «Mülkiyyət» of an owned kvartal: prototype «Mülkiyyət — AgroŞəfa MMC», app «Mülkiyyət» (gate land-lease-term:107).
- «Sortlar» order: prototype «Fuji, Rozblov, Golden», app «Golden, Fuji, Rozblov» (Q101).
- The app's lease value carries «№ {contract no}» when set; the prototype has no such part (no seed parcel has one).

## Not verified live

- «Bütün bağlar» in the prototype for the field-material block and the new cells: after the scope switch the header
  still read «Quba Bağı» (`out-proto-mats-1280.txt` M15), so the run may not have been under «Bütün bağlar». The detail
  under «Bütün bağlar» itself is verified in docs/inventory/land-all-detail.md.
- A priced field record's value text («Tam miqdarın dəyəri (FIFO): …»): every owner-data record has price «—» (code
  P:16992).
- The kvartal loss in a locked period (code P:10252); the 2 % edge of the contract-area warning (code P:10690); density
  «—» (code P:7241); an archived lake and a cancelled or pre-season irrigation (code P:10696-10698); the archive
  timeline event (code P:10733); the same-day order of a time-stamped row against a date-only row beyond the one
  observed day (code P:10734).
- The timeline at 390 after the first chip clicks: the phone run reloads per kvartal, so the cross-kvartal steps T7 ..
  T13 ran at 1280 only; the empty-filter text at 390.
- Aqronom in the prototype (the search did not list the QA-SEZON kvartal for qa-aqronom@qa.az); the app sends Aqronom to
  the list (land-all-detail B-13).
- The app side of every new element (none exists yet); every seed value in «Seed needs» and the app column marked
  «seed».
- Whether the land feature may import the materials dialog directly or needs a page-layer slot as the plantings hooks
  (`ParcelPlantingSlots`, src/features/land/components/ParcelDetailView.tsx:73); the boundaries lint was not checked.
