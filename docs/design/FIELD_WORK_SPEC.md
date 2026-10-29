# Field work (Sahə işləri) - frontend spec

Status: derived from the prototype and backend docs on 2026-10-27. Read-only analysis; no app code. Sister spec of
`PLANTINGS_SPEC.md` (same conventions: **not specified**, **(inferred)**, citation keys).

## 0. Sources and citation keys

| Key         | File                                                                                               |
| ----------- | -------------------------------------------------------------------------------------------------- |
| `P:<line>`  | `C:\Users\user\Desktop\Layihə analizi və hesabat\agri FMS.dc.html` (prototype)                     |
| `S6:<line>` | `...\uploads\agri\texniki-hesabat\03-modullar\3.06-field-work.md` (backend spec, LINT 2026-09-26)  |
| `PF:<line>` | `...\uploads\agri\code-sessions\PLAN-field-work.md` (as built F-1..F-20, on `main` `fcc260b`)      |
| `PS §n`     | `docs/design/PLANTINGS_SPEC.md`; `AN-n` = `docs/API_NEEDS.md` (new needs proposed here from AN-49) |
| `src/...`   | repo files                                                                                         |

Framing:

- **Backend state.** Plan, list, detail, cancel, complete (fact, harvest per variety, material use, norm, dose,
  attendees, wage), norm helper, attendance report and N2 attendance days are on `main` (PF:5, S6:195). Machinery,
  fuel and R-52 sat on branches with review pending (S6:185, S6:192-193); both are on `main` since 2026-10-10 / 10-12 (MATERIALS_SPEC framing). Finance auto "Əmək" entry and cash-out are
  built (S6:197). Not built: CSV export, PHI/REI, `cfgNormPct`, void of a completed entry (S6:197).
- **The prototype has moved past the backend.** After 2026-09-26 it added «Məsul şəxs», «İşə görə» (piece-rate) pay,
  multi-variety targets, fertigation, irrigation lake/hours, an agronomy-recommendation gate and a work-group filter
  (P:5134-5260, P:4777-4840, P:10853). None of these are in 3.06 or PLAN-field-work - see section 5.
- **Names.** Backend: work entry = `work_entries` (doc series `Sİ-`), plan = `work_plans`, crew lines =
  `work_plan_workers`, named monthly staff = `work_plan_staff` / `staffIds`, harvest = `work_entry_harvests` (PF:22).
  Status enum `PENDING · COMPLETED · PARTIAL · CANCELLED` (PF:28 F-h, F-n); prototype `gözləyir · tamamlandı ·
yarımçıq · ləğv` (P:10857).
- Units: money qəpik, actual quantity `actualMilli` (unit × 1000), harvest `quantityGram`, material `quantityMilli`,
  solution `solutionMilli` (PF:28-31). The frontend never computes wages, shares, norms or doses.

## 1. Screens, navigation, roles

### 1.1 Entry

- Nav `{ id:'emeliyyatlar', az:'Sahə işləri', en:'Field work', icon:'clipboard-list' }` (P:6904). Repo module
  `fieldWork`, path `/field-work` (`src/shared/config/routes.ts:24`), icon `ClipboardList` (`navItems.ts:23`).
- Page subtitle «İşçi + briqadir plan→fakt; tamamlanan iş aqronomik jurnala düşür» (P:8538). Header primary
  «Yeni iş qeydi» (P:8550) opens the plan drawer. Header also has «İmport» / «İxrac» for this view (P:16908-16912).

### 1.2 Views and overlays

| #   | View / overlay                             | Shown when            | Prototype ref                    |
| --- | ------------------------------------------ | --------------------- | -------------------------------- |
| V0  | Segment «Jurnal» / «Davamiyyət tabeli»     | always                | P:1160-1163                      |
| V1  | Journal card (filters + table)             | tab Jurnal (default)  | P:1321-1385, logic P:10843-10905 |
| V2  | Attendance tab (today card + 3 cards)      | tab Davamiyyət tabeli | P:1164-1295                      |
| F1  | Plan drawer «Yeni iş qeydi»                | header button         | P:5127-5275, logic P:13788+      |
| F2  | Complete modal «İşi tamamla — axşam faktı» | row «Tamamla»         | P:4606-4884, logic P:14606+      |
| F3  | Cancel modal «Səhər planını ləğv et?»      | row X (pending only)  | P:6058-6077                      |
| F4  | Detail modal «İş detalları»                | row click / eye       | P:4412+                          |
| F5  | Daily attendance modal                     | «Davamiyyət yaz» (V2) | P:1177-1243                      |
| F6  | Staff month detail modal                   | staff row in V2       | P:1296-1316                      |

### 1.3 Roles

| Role     | Prototype `emeliyyatlar` (P:7750-7757, repo matrix col 4) | Backend `NavModule.FIELD_WORK` (PF:11, S6:50-62)                                                                                             |
| -------- | --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Sahib    | full                                                      | read, plan, complete, cancel; wage step; attendance approve                                                                                  |
| Menecer  | (repo: = Sahib, Q3)                                       | read, plan, complete, cancel; wage step                                                                                                      |
| Mühasib  | none (repo `N`)                                           | read + export (READ_EXPORT); attendance report read                                                                                          |
| Aqronom  | view (QS-022, 25.10, P:7750-7757)                         | **none** (D26⑥, S6:52)                                                                                                                       |
| Operator | full (briqadir)                                           | read, plan, complete (any pending of own farm, D26⑤); no cancel; wage fields ignored → PAYABLE (R-21); money fields masked (PF:28 F-o, F-12) |
| Baxış    | view                                                      | read + export; attendance report ⏳                                                                                                          |

Conflicts: Aqronom (prototype view vs backend none) and Mühasib (prototype none vs backend read) - F-30, F-31.

## 2. Per view

### 2.1 V0 segment (P:1160-1163)

`display:inline-flex;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;margin-bottom:14px;background:#fff`;
buttons «Jurnal», «Davamiyyət tabeli» (styles `fwSegJurnalStyle` / `fwSegDavStyle`, not read - verify in the render).

### 2.2 V1 Journal (P:1321-1385)

Card `background:#fff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden`. Header `padding:15px 20px;
border-bottom:1px solid #f1f5f9;gap:9px;flex-wrap:wrap`: `clipboard-check` 18px green, «Sahə işləri jurnalı» 15px/600,
note 12px `#64748b` «— briqadir səhər (plan) → axşam (fakt); tamamlanan iş əməliyyat kimi qeyd olunur».

Filters (right, `margin-left:auto;gap:8px`; inputs `border:1px solid #e2e8f0;border-radius:8-9px;font-size:12-12.5px`):

| Filter        | Prototype                                                                                                                   | Backend (`GET /v1/work-entries`, S6:52, S6:195)                        |
| ------------- | --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| search        | placeholder «axtar: sənəd №, iş, kvartal, briqada…», client text match (P:10855)                                            | no text search - client filter on loaded page (F-20)                   |
| date range    | «Tarix:» from — to; default last month (`_monthAgo`..today), pending ones always shown in the default range (P:10843-10849) | `from`, `to`; server has no default, the UI sends it (PF:120 F-4 note) |
| reverse range | red chip «Aralıq tərsdir — başlanğıc son tarixdən sonradır» (P:1336), no block                                              | reversed range = empty list (PF:120)                                   |
| parcel        | «Bütün kvartallar» + parcel labels                                                                                          | `parcelId` (S6:191)                                                    |
| status        | «Bütün statuslar · Gözləyir · Tamamlandı · Yarımçıq · Norma altı · Doza kənarı · PHI pozulmuş · Ləğv» (P:10857)             | `status`, `belowNorm`, `doseDeviation` (S6:195); PHI not built         |
| work group    | «Bütün iş qrupları · Adi işlər · Suvarma · Dərman-gübrə» (P:10853)                                                          | **not in backend** (F-21)                                              |
| counter       | green chip «N / M qeyd» + «Təmizlə» when any filter (P:1338-1341)                                                           | M = total - meta `total` (paged)                                       |

Order: pending first, then by work date desc, then newest created (P:10876-10880). Backend order: not specified
(F-22).

Table `table-layout:fixed;min-width:1200px`, horizontal scroll; header row `#f8fafc`, th 10.5px/700 uppercase
`letter-spacing:.06em;#94a3b8` (P:1344-1353):

| Column (width)                | Cell (P:1356-1370)                                                                                                                                                                               | Backend source                                                     |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| TARİX / SƏNƏD (112)           | date 12.5px `#64748b`; doc no 10.5px/700 `#94a3b8`                                                                                                                                               | plan `businessDate`, `docNo` (`Sİ-…`) (inferred names)             |
| İŞ (140)                      | task name 12.5px/600 ellipsis (+ « · fertiqasiya»)                                                                                                                                               | `taskTypeId` → task type name                                      |
| KVARTAL (170)                 | label 12.5px/700; sub 10.5px/600 `#7c3aed` «cərgə 1–10 · Golden»                                                                                                                                 | `parcelId`/`parcelNo` snapshot, `varietyId?`, `rowRanges?`         |
| BRİQADA / İŞÇİ (190)          | crew text 12px; wage 13.5px/700 green (or «Aylıq maaşlı» grey); sub 11px «4×25 + 1×30 ₼ · cəmi 125 ₼ ÷ 2 kvartal»                                                                                | crew lines + `wageShare` / `wageTotal` (money masked for Operator) |
| SƏHƏR: PLAN                   | plan text 12px `#475569`                                                                                                                                                                         | `planText`                                                         |
| AXŞAM: FAKT                   | fact text 12px (+ water line for irrigation)                                                                                                                                                     | `actualMilli` + task unit; irrigation water not in backend         |
| STATUS (128, centre)          | pill (statusBadge P:8229: tamamlandı `#dcfce7/#15803d`, gözləmə `#ffedd5/#c2410c`, ləğv `#fee2e2/#b91c1c`, 11.5px/600, radius 999) + chips «norma altı» / «doza kənarı» / PHI (amber 10.5px/700) | `status`, `belowNorm`, `doseDeviation`                             |
| ƏMƏLİYYAT (184, sticky right) | pending: green «Tamamla» (check 13px); eye 32px `#eff6ff/#bfdbfe`; pending: X 32px `#fecaca` (cancel)                                                                                            | complete / detail / cancel endpoints                               |

Row: `border-top:1px solid #f1f5f9`, pending background `#fefce8`, cancelled `opacity:.55`; click → F4.
Empty with filters: `calendar-x` 32px, «Seçilmiş aralıqda qeyd yoxdur», «Filtri təmizlə» (P:1374-1380). Footer note
`info` «Axşam faktiki yazılanda işlədilən material avtomatik anbarda "sahədə işlək" vəziyyətinə keçir; tamamlanan iş
maya dəyəri / AKEA jurnalına düşür.» (P:1381). Phone ≤480px: card list, tap targets ≥44px (S6:145) - prototype
markup for it not found (F-23).

### 2.3 V2 Attendance (P:1164-1295) - later iteration

Today card «Günlük davamiyyət — «bu gün gələnlər»» + «Davamiyyət yaz» (F5); month picker «Ay:»; cards «Daimi işçilər —
adbaad iştirak», «Günəmuzd — kateqoriya-cins üzrə (bu ay)», day-by-day tabel. Backend: `GET
/v1/work-entries/attendance?farmId&month`, `PUT/GET /v1/attendance-days`, `POST …/approve` (S6:58-61). All figures are
server-derived (S6:121).

## 3. Forms

### 3.1 F1 Plan drawer «Yeni iş qeydi» (P:5127-5275)

Drawer (PT §10). Body `flex-direction:column;gap:14px`; labels 12px/600 `#334155`; controls `border:1px solid
#e2e8f0;border-radius:9px;padding:9px 11px;font-size:13.5px`.

| #   | Field / block                 | Prototype                                                                                                                                                                                                                      | Backend (`POST /v1/work-entries`, PF:22-26, S6:96-99)                                                                                                         |
| --- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Bağ                           | select (P:5130)                                                                                                                                                                                                                | `farmId`                                                                                                                                                      |
| 2   | Tarix *                       | date; amber retro chip when in the past (P:5131); future allowed                                                                                                                                                               | `businessDate` (inferred) - future plan allowed, HARVEST before earliest planting → 422 R-17                                                                  |
| 3   | Texnika / Aqreqat / Sürücü    | shown when machines exist (P:5133-5152)                                                                                                                                                                                        | `entries[].machineId?/implementId?` on branch `w5a-machinery` (S6:193) - later                                                                                |
| 4   | Məsul şəxs *                  | briqadir select (P:5153)                                                                                                                                                                                                       | **not in backend** (F-24)                                                                                                                                     |
| 5   | Workers block «İşçilər»       | rows: category search (or «Aylıq maaşlı» names picker), count, [Günəmuzd                                                                                                                                                       | Aylıq maaşlı], [Kişi                                                                                                                                          | Qadın], rate × (editable for money roles, read-only otherwise), line total; «İşçi sətri əlavə et»; footer «N nəfər» + total 17px/700 green (P:5156-5213) | `workers[{categoryId, headcount, gender?, rate?}]` (rate override only S/M; Operator rate → 422 `3.6.4-rate`, S6:75) + `staffIds[]` monthly by name; Σ heads > 0; **total is computed by the server** - the drawer must not show a frontend sum (F-25) |
| 6   | «Ödəniş: Günəmuzd / İşə görə» | piece-rate pay with per-task price (P:5160-5165)                                                                                                                                                                               | **not in backend** (F-26)                                                                                                                                     |
| 7   | Parcel lines «Kvartal(lar)»   | per line: parcel search, task search, start-point hint, «Sort:» multi-select, rows «cərgə — məs. 1-10 (boş = bütün kvartal)», plan text, fertigation checkbox (irrigation), observation note (P:5216-5262); «Kvartal əlavə et» | `entries[{parcelId, taskTypeId, varietyId?, rowRanges?[{fromRow,toRow}], planText, machineId?}]`; one variety only; sort × rows mismatch → 422 (S6:74, S6:98) |
| 8   | Multi-parcel note             | «Eyni briqada N kvartalda — günəmuzd haqqı kvartallara bərabər bölünür (hər kvartala ≈ X)» (P:5266)                                                                                                                            | split is server-side largest remainder (S6:73); the «≈ X» figure would be a frontend formula (F-25)                                                           |
| 9   | Day-over attendance banner    | «Günün adam-günü davamiyyətdən çoxdur — səbəb yazın *» (P:5154)                                                                                                                                                                | backend N2 gate is **hard** 422 (PF:135 F-v), no reason path (F-27)                                                                                           |
| 10  | Info                          | green note «Axşam faktı … “Tamamla” düyməsi ilə daxil edilir» (P:5271)                                                                                                                                                         | -                                                                                                                                                             |

Idempotency `clientUuid` (PF:28 F-g). Response: the created entries (shape not specified, F-28).

### 3.2 F2 Complete modal (P:4606-4884)

Card `max-width:430px;padding:22px 24px;max-height:85vh`; header tile 34px `#f0fdf4` + `clipboard-check`; title
«İşi tamamla — axşam faktı» 16px/700, meta 12px. «Səhər planı» box `#f8fafc`.

| Block                                 | Prototype                                                                                                                                                         | Backend (`POST /v1/work-entries/{id}/complete`, PF:28-32)                                                                                                                                                           |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Harvest split                         | «YIĞIM — SORT BÖLGÜSÜ *», rows sort + «kq *», «+ Sort əlavə et», «CƏMİ (fakt): …»; error «Hər sətirdə sort seçilməli və kq > 0 olmalıdır.» (P:4611-4629)          | `harvest[{varietyId, quantityGram > 0}]` required for HARVEST task; sort must be planted live on the parcel; fact = Σ server-side. The «CƏMİ» line is a display sum of typed inputs (allowed as input echo? - F-29) |
| Actual quantity                       | «Axşam: faktiki kəmiyyət» + unit; fill buttons «plan» / «tam ölçü» (P:4634-4646)                                                                                  | `actualMilli` (0 allowed, owner §16 Q5 = b, S6:104); «tam ölçü» needs geometry figure (F-32)                                                                                                                        |
| Observation                           | «Müşahidənin nəticəsi»: «Baxıldı» / «Yarımçıq» + required note (P:4657-4662)                                                                                      | `outcome COMPLETED · PARTIAL`, `note` required                                                                                                                                                                      |
| Norm gate                             | amber «norma altı» + reason (P:4669-4676)                                                                                                                         | server R-27; `belowNormReason` ≥ 3; UI can read `GET /v1/work-entries/norma`                                                                                                                                        |
| Materials                             | auto-seeded line, batch pick with price, «sərf», «+ material»; «Materialsız tamamla» + reason (P:4702-4740)                                                       | `materials[{materialId, batchId?, quantityMilli}]`, 409 `STOCK_INSUFFICIENT`; `noMaterialReason` ≥ 3                                                                                                                |
| Dose check                            | «DOZA YOXLAMASI», solution L, tank count, suggestion, deviation + reason (P:4742-4769)                                                                            | `solutionMilli?`, `doseReason` ≥ 3 (R-36, server)                                                                                                                                                                   |
| Agronomy / PHI / window / late-season | amber gates with reason (P:4771-4775, P:4858-4877)                                                                                                                | PHI not built; R-07f late-season reason on `finance` side (S6:111); window check not in backend (F-33)                                                                                                              |
| Piece pay                             | crew / each worker split (P:4777-4793)                                                                                                                            | not in backend (F-26)                                                                                                                                                                                               |
| Wage                                  | «Verildi — kassadan çıxdı» / «Veriləcək — işçi borcu», «Tapşırıq verən *», «Ödəyən *», capex toggle; Operator note «Haqq «veriləcək» kimi yazılır…» (P:4795-4818) | `wageStatus PAID · PAYABLE`, `isCapex`, `assignedById`, `paidById` (R-26); Operator → PAYABLE; 409 `OVERDRAFT`                                                                                                      |
| Irrigation                            | «Göl», «Neçə saat *» (P:4822-4830)                                                                                                                                | not in 3.06 (irrigation module) (F-34)                                                                                                                                                                              |
| Machine hours / fuel                  | «Motor-saat», «Yanacaq» (P:4831-4856)                                                                                                                             | branches `w5a/w5b` - later                                                                                                                                                                                          |
| Attendees                             | «İştirak edən aylıq işçilər» chips (P:4862-4871)                                                                                                                  | `attendeeIds[]`                                                                                                                                                                                                     |
| Note                                  | «Qeyd» (P:4878-4879)                                                                                                                                              | `note?`                                                                                                                                                                                                             |
| Buttons                               | «Bağla» / «İşi tamamla» (P:4882-4883)                                                                                                                             | errors: 409 `STALE_UPDATE`, 422 `3.0.9-3` (future-dated line, S6:104 says now allowed - F-35)                                                                                                                       |

### 3.3 F3 Cancel modal (P:6058-6077)

`max-width:430px`; tile `#fee2e2` `x-circle`; «Səhər planını ləğv et?»; meta 12.5px; «Ləğv səbəbi *» placeholder «məs.
yağış düşdü, iş təxirə salındı»; note «Qeyd silinmir — «ləğv» statusu ilə jurnalda qalır, səbəb Audit jurnalına
düşür. Tamamlanmış qeyd ləğv oluna bilməz.»; «İmtina» / «Ləğv et». The green «materials returned» note (P:6064) is
stale (no morning take, S6:77). Backend `POST /{id}/cancel {reason ≥ 3}`, only PENDING; S M only; 422 `3.6.5-fuel`
when a fuel issue is linked (S6:192).

### 3.4 F4 Detail modal (P:4412+)

Crew with gender suffix, machine, material list, norm / dose blocks, wage parties, target sub-line; pending → Tamamla +
Ləğv; completed → «Davam et» (prefilled new plan, no endpoint, S6:66). Backend `GET /v1/work-entries/{id}` (S6:53).
Markup not measured yet - read before building.

### 3.5 Computed live in the prototype - frontend must NOT compute

| #   | Figure                                            | Prototype              | Backend                                               |
| --- | ------------------------------------------------- | ---------------------- | ----------------------------------------------------- |
| C1  | Crew line total, day wage total, per-parcel share | P:5205, P:5211, P:5266 | server `wage_total`, `wage_share` (largest remainder) |
| C2  | Norm median and below-norm decision               | P:12653-12684          | server R-27; `GET /norma` helper                      |
| C3  | Dose deviation %, solution suggestion             | P:12597-12636          | server R-36                                           |
| C4  | Harvest total = Σ split                           | P:4625                 | server                                                |
| C5  | Stock left per batch, batch price                 | P:4702-4740            | materials module                                      |
| C6  | Attendance figures, day-over check                | P:1164-1295, P:5154    | server report / N2 gate                               |
| C7  | «tam ölçü» fill (parcel / rows size)              | P:4644                 | not specified                                         |

## 4. Backend contract

### 4.1 Endpoints (S6:50-62, PF:28-32, S6:191-195)

| Method  | Path                                                    | Notes                                                                                      | Roles                      |
| ------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------ | -------------------------- |
| GET     | `/v1/work-entries`                                      | filters `farmId, from, to, parcelId, taskTypeId?, status, belowNorm, doseDeviation`; paged | S Mü M O B                 |
| GET     | `/v1/work-entries/{id}`                                 | crew, staff, attendees, harvest, materials by batch, money masked for non-finance roles    | S Mü M O B                 |
| POST    | `/v1/work-entries`                                      | plan: one brigade × N parcel lines, `Sİ-` per line, wage split server-side, `clientUuid`   | S M O                      |
| POST    | `/v1/work-entries/{id}/complete`                        | one transaction (fact, harvest, materials, norm, dose, attendees, wage)                    | S M O                      |
| POST    | `/v1/work-entries/{id}/cancel`                          | `{reason ≥ 3}`, PENDING only                                                               | S M                        |
| GET     | `/v1/work-entries/norma`                                | `taskTypeId, farmId` → median + sample count                                               | S M O                      |
| GET     | `/v1/work-entries/attendance`                           | `farmId, month` → 3 cards                                                                  | S Mü M                     |
| PUT/GET | `/v1/attendance-days/{day}`, `/v1/attendance-days`      | N2 day record (today − 3 … today)                                                          | write S M O, read S Mü M O |
| POST    | `/v1/attendance-days/{day}/approve`                     | PENDING → CONFIRMED                                                                        | S                          |
| GET     | registry `task-types`, `worker-categories`, `employees` | catalogues; Operator reads without `rate/rateFemale/salary` (PF:28 F-12)                   | per 3.10                   |
| POST    | `/v1/work-entries/export`                               | **not built** (S6:197)                                                                     | -                          |

Query parameter names other than `parcelId`, `belowNorm`, `doseDeviation` are **(inferred)** (AN-0).

### 4.2 Fields (request names from PF; response names inferred unless quoted)

- Plan request: `farmId`, date (name not specified), `clientUuid`, `workers[{categoryId, headcount, gender?, rate?}]`,
  `staffIds[]`, `entries[{parcelId, taskTypeId, varietyId?, rowRanges?, planText}]` (PF:22-26, F-a..F-g; key names
  `workers`/`entries`/`headcount` partly inferred from S6:26 and S6:193 `entries[].machineId`).
- Complete request: `actualMilli?`, `outcome?`, `note?`, `harvest[{varietyId, quantityGram}]`,
  `materials[{materialId, batchId?, quantityMilli}]`, `noMaterialReason?`, `belowNormReason?`, `doseReason?`,
  `solutionMilli?`, `attendeeIds[]`, `wageStatus`, `isCapex`, `assignedById?`, `paidById?` (PF:28-32).
- Entry response: `id`, `docNo`, `planId`, `lineNo`, `parcelId`, `parcelNo`, `taskTypeId`, `varietyId`, `rowRanges`,
  `planText`, `wageShare`, `status`, `actualMilli`, `note`, `belowNorm`, `doseDeviation`, `wageStatus`, `isCapex`,
  completed / cancelled stamps (columns S6:27 → camelCase, **(inferred)**).

### 4.3 Rules and errors

| HTTP | code / rule          | When                                                                    | Source              |
| ---- | -------------------- | ----------------------------------------------------------------------- | ------------------- |
| 422  | `VALIDATION`         | Σ heads 0, rows outside parcel, sort not on rows, deactivated catalogue | S6:96-98, PF:28 F-e |
| 422  | `R-17`               | HARVEST plan before earliest planting                                   | S6:97               |
| 422  | `3.6.4-rate`         | Operator sends a rate                                                   | S6:75               |
| 422  | `N2`                 | attendance gate (no day record / heads over / staff missing)            | PF:135 F-v          |
| 409  | `STALE_UPDATE`       | complete / cancel on a non-pending line                                 | S6:100              |
| 409  | `STOCK_INSUFFICIENT` | material over batch stock                                               | S6:103              |
| 409  | `OVERDRAFT`          | PAID over cash balance                                                  | S6:105              |
| 422  | `VALIDATION` reasons | missing below-norm / dose / no-material reason, harvest split missing   | S6:102-104          |
| 422  | `3.6.5-fuel`         | cancel of a line with a fuel issue                                      | S6:192              |
| 423  | `LOCKED` `R-52`      | period lock (branch)                                                    | S6:185              |

## 5. Diff: prototype vs backend

| #    | Item                                | Prototype                            | Backend                                                  | Status                                                                  |
| ---- | ----------------------------------- | ------------------------------------ | -------------------------------------------------------- | ----------------------------------------------------------------------- |
| F-1  | Two-phase day (plan → complete)     | yes                                  | yes                                                      | ok                                                                      |
| F-2  | Status «yarımçıq» for measured work | seed rows still have it (P:7997)     | only observation outcome (S6:71)                         | ok - follow backend                                                     |
| F-3  | Crew per fan-out line               | copied per line                      | `work_plans` once (PF:22 F-a)                            | ok - map at the boundary                                                |
| F-4  | Wage split                          | `round2(total/N)`, last = rest       | largest remainder (PF:24 F-c)                            | conflict - show server `wageShare`                                      |
| F-5  | Harvest recognised by               | unit `kq`                            | `HARVEST` task key (PF:28 F-h)                           | conflict - follow backend                                               |
| F-6  | No-material reason                  | appended to note                     | `noMaterialReason` field (PF:29 F-i)                     | ok                                                                      |
| F-7  | Norm head count                     | all heads                            | all heads incl. monthly (PF:30 F-j)                      | ok                                                                      |
| F-20 | Text search                         | client filter                        | none                                                     | frontend-only on loaded page                                            |
| F-21 | Work-group filter                   | adi / suvarma / dərman-gübrə         | none                                                     | API_NEED (AN-49) or drop                                                |
| F-22 | Journal order (pending first)       | P:10876-10880                        | not specified                                            | API_NEED (AN-50)                                                        |
| F-23 | Phone card list                     | required by S6:145, markup not found | -                                                        | verify in render                                                        |
| F-24 | «Məsul şəxs *»                      | required (P:5153)                    | not in schema                                            | API_NEED (AN-51)                                                        |
| F-25 | Live wage totals / «≈ share»        | drawer sums (P:5205-5266)            | server only                                              | conflict with the frontend rule - API_NEED preview (AN-52) or omit      |
| F-26 | «İşə görə» piece pay                | P:5160-5165, P:4777-4793             | not built                                                | API_NEED (AN-53) - later                                                |
| F-27 | Day-over attendance with reason     | soft (P:5154)                        | hard 422 N2 (PF:135)                                     | conflict - follow backend                                               |
| F-28 | Plan response shape                 | -                                    | not specified                                            | AN-0                                                                    |
| F-29 | Harvest «CƏMİ» while typing         | P:4625                               | server sums                                              | frontend-only echo of inputs? owner rule says no math - omit or ask (Q) |
| F-30 | Aqronom access                      | view (QS-022, 25.10)                 | none (D26⑥)                                              | conflict - owner                                                        |
| F-31 | Mühasib access                      | none                                 | read + export                                            | conflict - follow prototype (as Q19)?                                   |
| F-32 | «tam ölçü» fill                     | parcel / rows geometry               | no read                                                  | API_NEED (AN-54) or omit                                                |
| F-33 | Harvest window / agronomy gates     | amber + reason                       | not built                                                | later                                                                   |
| F-34 | Irrigation lake / hours             | in complete                          | not in 3.06                                              | later (irrigation module)                                               |
| F-35 | Future-dated completion             | -                                    | PF F-h 422 vs S6:104 owner Q6 = b allowed                | conflict in backend docs - AN-0                                         |
| F-36 | Multi-variety target                | «Sort:» multi (P:5225)               | one `varietyId?`                                         | conflict - single variety                                               |
| F-37 | Fertigation flag                    | checkbox (P:5247)                    | system task type «Fertiqasiya (suvarma+dərman)» (S6:181) | ok - use the task type                                                  |
| F-38 | CSV import / export                 | header buttons                       | not built / not MVP-1 (S6:186, S6:197)                   | «tezliklə» (Q17)                                                        |

## 6. What this module feeds

- **Harvest → maya and seasons:** `work_entry_harvests` per variety is the only source of per-variety maya and season
  actual (S6:79). Real harvest replaces the `SEASON_MAYA` mock figures in `src/mocks/plantings.ts` once both run on the
  real API.
- **Season close checks:** NO_HARVEST and OPEN_WORK (pending entries in the window) come from this module (S6:183).
- **Plantings KPI «Bu sezon yığım»** still needs a rollup (AN-30).

## 7. Mock data (MSW, backend shape)

Catalogues (prototype seeds P:7493, P:7036; registry ids **(inferred)**):

- Task types: `tt-spray` Dərmanlama (cərgə, needsMaterial), `tt-irrigate` Suvarma (cərgə), `tt-prune` Budama
  (cərgə), `tt-fertilize` Gübrələmə (cərgə, needsMaterial), `tt-mow` Ot biçini (cərgə), `tt-tie` İplə bağlama (metr),
  `tt-harvest` Məhsul yığımı (kq, systemKey HARVEST), `tt-scout` Scouting (no unit = observation).
- Worker categories (DAILY): Həmyəlidən gələnlər 25 ₼ (2500 q), Qonaqkənddən 25 ₼, Göylərdən 30 ₼, Alətli işçi 35 ₼;
  `rateFemale` null.
- Employees (MONTHLY): two named staff for f1 (names from P:8001-8002 «E. Quliyev», «R. Hüseynov»).
- Entries (f1, from P:7997-8004, dates moved to 2026-10): one PENDING Dərmanlama on f1k2, one COMPLETED Budama on f1k1
  (2 parcels, shared plan, wage 125 ₼ split 62,50 + 62,50), one COMPLETED Məhsul yığımı on f1k1 with harvest Golden
  3 000 kq + Fuji 1 000 kq, one CANCELLED with reason.

## 8. Iteration split

### 8.1 Iteration 1

Owner rule (2026-10-27): the prototype is the reference for features; every figure is computed by the backend - the
frontend sends input and renders the answer. A prototype feature missing from the backend is built against a mocked
endpoint and listed as an API need; a live figure comes from a backend preview, never a frontend formula.

1. V0 segment («Davamiyyət tabeli» shown «tezliklə» until iteration 2). V1 journal: search, date range (default last
   month), parcel, status (incl. Norma altı / Doza kənarı flags), work group (AN-49); counter «N / M qeyd»; table per
   2.2 in the server order (AN-50).
2. F1 plan drawer: farm, date (retro chip), Məsul şəxs (AN-51), workers (DAILY category, count, Kişi/Qadın, rate
   editable for money roles, «Aylıq maaşlı» names), parcel lines (parcel, task, variety multi-select (AN-56), row
   range, plan text, fertigation flag, observation note). Day wage total, headcount and per-parcel share come from
   `POST /v1/work-entries/preview` (AN-52, mocked). Server errors mapped (R-17, N2, rows / sort 422, 3.6.4-rate).
3. F2 complete: measured fact, observation outcome + note, harvest split, «Materialsız tamamla» reason, attendees,
   wage step (PAID / PAYABLE, persons, capex; Operator note), note. Harvest total and the norm check come from
   `POST /v1/work-entries/{id}/complete-preview` (AN-57, mocked; backend has `GET /norma`), shown before submit like
   the prototype.
4. F3 cancel. F4 detail read-only.
5. Roles: writes per backend; nav per Q21 default.

### 8.2 Iteration 2

Material lines + dose check in complete, piece pay «İşə görə» (AN-53), «tam ölçü» (AN-54), attendance tab and N2 days,
machinery / motor hours / fuel, irrigation lake / hours, «Davam et», harvest window / agronomy / PHI gates, export.

Status (2026-10-29, phase 15 closed): built - attendance tab (15a), material lines + dose (15b), piece pay (15c),
«tam ölçü» (15d), machinery / fuel / driver / irrigation (15e, section 11), season / PHI / re-entry / agronomy gates
(15f, section 12). Not built: «Davam et» (owner 2026-10-28, the prototype renders no button), «Plan qədər» (legacy
plan quantity, no contract field), day-over attendance with a reason (backend N2 is a hard 422, F-27), CSV export
(shown «tezliklə», Q17), NO_RECOMMENDATION gate (Q34), the cuts listed in 11.7 and 12.7.

## 9. Proposed API needs (from AN-49; do not edit `API_NEEDS.md` from here)

| ID    | Need                                                                         | Ref        |
| ----- | ---------------------------------------------------------------------------- | ---------- |
| AN-49 | Work-group filter (adi / suvarma / dərman-gübrə) or task group on task types | F-21       |
| AN-50 | Journal order (pending first, then date desc) or `sort` param                | F-22       |
| AN-51 | «Məsul şəxs» (responsible person) on the plan                                | F-24       |
| AN-52 | Plan preview: wage total and per-parcel share before submit                  | F-25       |
| AN-53 | Piece-rate pay model                                                         | F-26       |
| AN-54 | Parcel / row-range size read for «tam ölçü»                                  | F-32       |
| AN-55 | Plan and entry response shapes (`businessDate` name, crew in list rows)      | F-28, AN-0 |

## 10. Not found / not verified

- Detail modal markup (P:4412+) and the V0 segment styles were not read in full.
- Phone layout of the journal (S6:145 says card list ≤480px) - not found in the prototype markup.
- Exact list / detail response field names (AN-0); `GET /v1/work-entries` page size.
- Whether future-dated completion is allowed (PF F-h vs S6:104).

## 11. Iteration 2 - 15e machinery, fuel, irrigation

Status: derived 2026-10-28, read-only analysis. Numbered 11 because 9 and 10 above are taken. Extra citation keys:

| Key       | File                                                                                                   |
| --------- | ------------------------------------------------------------------------------------------------------ |
| `S12:<n>` | `...\uploads\agri\texniki-hesabat\03-modullar\3.12-machinery.md` (W5 spec 3.12.10, updated 2026-10-07) |
| `S3:<n>`  | `...\texniki-hesabat\03-modullar\3.03-land.md` (lakes)                                                 |
| `PL:<n>`  | `...\uploads\agri\code-sessions\PLAN-land.md` (lakes as built on `main`)                               |
| `PM:<n>`  | `...\code-sessions\PLAN-mvp2.md` (W5 plan, owner answers, golden data)                                 |
| `OQ2:<n>` | `...\code-sessions\OWNER-QERARLAR-2.md`                                                                |
| `BH:<n>`  | `C:\Users\user\Desktop\Layihə analizi və hesabat\wiki\Backend Handoff.md`                              |
| `WM:<n>`  | `...\wiki\concepts\Water Management.md` (Göllər v1, 02.10)                                             |

Backend state in one line: machinery (W5a) and fuel (W5b) are coded on branches `w5a-machinery` / `w5b-fuel`, review
pending, not on `main` (S6:192-193, S12:414, S12:419); R-52 on `r52-period-lock` (S6:185); driver pay R-39 is a
separate, unplanned wave (OQ2:169, PM:475-479, S12:391); lakes are on `main` (S3:142) but the water fact of a work
entry is not in any backend spec (F-34). Everything below marked **missing** goes to the AN list in 11.5.

### 11.1 UI per block (measured from markup)

**Plan drawer «Texnika / Aqreqat / Sürücü» (P:5133-5152).** Placed after the Bağ / Tarix grid and before «Məsul
şəxs» (P:5153). Whole block only when the farm has at least one self-propelled machine (`opMachHas`, P:13968).

| Element           | Markup (P:)                                                                                                                                                                                         | States                                                                                                       |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Row               | `.agri-2col` grid: 1 column `gap:14px`, ≥960px 2 columns `gap:16px 20px` (P:49, P:56); `align-items:stretch` (5134)                                                                                 | -                                                                                                            |
| Texnika select    | label 12px/600 `#334155` mb 6px «Texnika (özügedən)» + hint `#94a3b8`/500 «— motor-saat Tamamlamada»; select `border:1px solid #e2e8f0;border-radius:9px;padding:10px 12px;font-size:13.5px` (5135) | options «— texnika istifadə olunmur» + «{ad} ({növ})» per self-propelled machine of the farm (13966)         |
| Aqreqat select    | same style; «Aqreqat» + «— traktora qoşulan alət» (5137)                                                                                                                                            | only when the farm has an implement (`opAqrHas`, 13969); options «— aqreqat yoxdur» + «{ad} ({növ})» (13967) |
| Busy banner       | `background:#fffbeb;border:1px solid #fde68a;border-radius:9px;padding:9px 12px`, `alert-triangle` 14px `#b45309`, text 11.5px/600 `#92400e` line-height 1.5 (5140-5142)                            | when the picked machine or implement is on a pending entry (13978-13981)                                     |
| No-tractor banner | same amber, `align-items:center`; «Aqreqat seçilib — onu çəkən traktoru (özügedən) da seçin.» (5143-5145)                                                                                           | implement picked, machine empty (13976)                                                                      |
| Sürücü select     | wrapper `margin-top:11px`; «Sürücü» + «— texnikanı idarə edən; təhkim olunan avto-gəlir, dəyişilə bilər»; same select style (5146-5148)                                                             | only when a machine is picked (`opDriverShow`, 13974); options in 11.2                                       |

Busy text (13981): «{texnika adları} bitməmiş işdədir: {Sİ-№} · {iş} · {tarix}; … və daha {N}. Saxlamaq olar —
motor-saat hər işin Tamamlamasında ayrıca yazılır.» (first 3 entries, then «və daha N»).

**Complete modal - irrigation (P:4822-4830).** Box `margin-top:13px;border:1px solid #bae6fd;background:#f8fdff;
border-radius:11px;padding:12px 13px;flex-direction:column;gap:11px`. Title 13px/700 `#0369a1`, `waves` 15px, «Su — bu
suvarmada nə qədər verildi». «Göl» select and «Neçə saat *» input (text, `inputmode=decimal`, placeholder «məs. 4»,
suffix «saat» 13px `#475569`): both `min-height:44px;padding:0 12px;border-radius:9px;font-size:13.5px`. Warning 12px
`#92400e`, `background:#fffbeb;border-radius:8px;padding:8px 10px`: «Neçə saat suvarıldığını yazın — məcburidir.»
(P:4828, text P:14978). Markup comment P:4827: «N5 (19.10): Həcm (m³) bölməsi ÇIXDI — ölçü vahidi saatdır».

**Complete modal - machine block (P:4831-4856)**, only when the entry has a machine (`confirmMachOn`, P:16647):

| Element         | Markup (P:)                                                                                                                                                                                                                                                                                                                 | Shown when                                                          |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Motor-saat      | `margin-top:13px`; label «Motor-saat — {texnika}» + hint «bu işdə neçə saat işlədi (istəyə bağlı)»; input `padding:10px 12px;13.5px`, placeholder «məs. 6.5»; note 10.5px `#94a3b8` mt 3px «Texnika kartındakı sayğac bu saatla artır.» (4832)                                                                              | always in the block                                                 |
| Driver pay      | `margin-top:9px;background:#eff6ff;border:1px solid #bfdbfe;border-radius:9px;padding:9px 12px`, `truck` 14px `#2563eb`, 11.5px `#1e40af` lh 1.5: «**Sürücü haqqı: {X ₼}** — {sürücü} · {tarif}. İşçiyə borc (veriləcək) yazılır, dövr sonu ödəniş qrafiki ilə verilir.» (4833-4835)                                        | driver pay > 0 (P:15001)                                            |
| Driver day done | `margin-top:9px;11.5px;#475569;background:#f8fafc;border:1px solid #e2e8f0;border-radius:9px;padding:9px 12px`: «{sürücü} — bu günün günəmuzdu başqa işdə artıq yazılıb; ikinci dəfə yazılmır.» (4836-4838)                                                                                                                 | daily driver already charged that day (P:15000)                     |
| Yanacaq         | `margin-top:11px`; label «Yanacaq — bu işdə neçə litr işlənib» + «(istəyə bağlı)»; row `display:flex;gap:8px`: litre input (placeholder «məs. 20», flex 1) + tank select `padding:10px 11px` (4839-4847)                                                                                                                    | farm has ≥1 tank (P:16649); tank select only with >1 tank (P:16650) |
| Balance line    | 11px `#64748b` mt 4px, tabular: «{çən} · qalıq {N} L — {kvartal mətni}» (4848, P:16651-16652)                                                                                                                                                                                                                               | with the fuel field                                                 |
| Over-balance    | `background:#fef2f2;border:1px solid #fecaca;border-radius:9px;padding:8px 11px;margin-top:6px`, `alert-circle` 13px `#dc2626`, 11.5px/600 `#b91c1c`: «Çəndə bu qədər yanacaq yoxdur — mənfi qalıq yazılmır. Litri azaldın və ya əvvəl alış qeyd edin.» (4849-4851)                                                         | litres > tank balance (P:14989)                                     |
| No tank         | `margin-top:11px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:9px;padding:9px 12px`, `fuel` 14px `#64748b`, 11.5px `#475569`: «Yanacaq (L) sahəsi yoxdur, çünki bu bağda yanacaq çəni qeydə alınmayıb. Texnika → Yanacaq → «+ Çən yarat» — sonra hər texnikalı işdə litr yazılır və mayaya düşür.» (4854-4856) | farm has no tank (P:16649)                                          |

Kvartal text (P:16652): «Verilmə iş qeydinə ({Sİ-№}) və kvartala avto-bağlanır — maya bu kvartala düşür.»; the
no-parcel variant «Verilmə iş qeydinə avto-bağlanır; kvartal tapılmadı — maya ümumi bağ xərci kimi bölünəcək.» cannot
occur on the backend (one `Sİ-` line per parcel, S6:195; the issue takes the line's parcel, S12:280) - cut. Driver rate text (P:16653): «{r} ₼/motor-saat» or «{r}
₼/gün (günəmuzd)». Order inside the modal: wage step → irrigation → machine block → PHI gate (P:4815-4858).

**Detail modal (P:4496-4522).**

- Water block (P:4496-4511): `margin-top:12px;border-radius:10px;padding:10px 12px;flex-direction:column;gap:10px`,
  background `#f0f9ff` (water present) or `#fffbeb` (missing); `waves` 15px and text 13px/600 in `#0369a1` / `#92400e`
  (P:16860). Text = journal water string (below) or «Su yazılmayıb — göl qalığı və kvartalın su miqdarı bu işi
  saymır» (P:15122). Button `min-height:40px;border:1px solid #bae6fd;background:#fff;border-radius:9px;padding:0 12px;
12px/700 #0369a1`: «Su faktını yaz» (missing) / «Su faktını düzəlt» (present) / «İmtina» (open) (P:16860). Open form:
  lake select (no «suvarır» suffix, P:15140), hours input placeholder «neçə saat» + «saat», then (lake with pump) green
  calc line 13px/600 `#15803d` on `#f0fdf4` or (no pump) m³ input placeholder «sayğacdan, m³» (P:4502-4505); when
  correcting, 12px `#92400e` «Yazılmış su faktını dəyişirsiniz — gölün qalığı və itki hesabı geriyə doğru dəyişəcək.
  Səbəb məcburidir, audit jurnalına düşür.» + input placeholder «səbəb, məs. saat səhv yazılıb» (P:4506); «Yadda
  saxla» `min-height:44px;border-radius:9px;padding:0 16px;13px/700`, `#0369a1` or disabled `#cbd5e1` (P:15142).
  Toast «Su faktı yazıldı» (P:15144+).
- Machine block (P:4512-4522): `margin-top:12px;background:#f8fafc;border:1px solid #f1f5f9;border-radius:10px;
padding:10px 12px`; header `tractor` 14px `#16a34a` + «TEXNİKA» 11px/700 `#94a3b8` `letter-spacing:.03em` mb 6px;
  key/value rows `padding:4px 0;justify-content:space-between`, key 11.5px/600 `#64748b`, value 12.5px/600 `#0f172a`
  right-aligned. Rows (P:15180-15188): «Texnika» = «{ad} — bu işdə {h} m/saat» or «{ad} — saat yazılmayıb»;
  «Yanacaq» = «{L} L · {YN-№} · FIFO {₼}» or «yazılmayıb»; «Sürücü» = «{ad}» + for an hourly driver with hours « · {h}
  m-saat × {r} ₼ = {X} (işçi borcu)». The implement is not shown in the detail.

**Journal fact column (P:1363, P:10887-10888).** Under the fact text: 11px/600 tabular, `margin-top:2px`, colour
`#0369a1` with water, `#b45309` «Su yazılmayıb» for a completed / partial irrigation without water. String (P:7739):
«Su: {göl adı | göl yoxdur} · {h} saat · {N m³ | həcm yoxdur}». The journal shows no machine.

### 11.2 Prototype logic in plain words

Plan drawer (P:13951-13990, P:14037):

1. Machine options = the farm's machines with kind ≠ `aqreqat`; implement options = kind `aqreqat` (P:13962-13967).
2. Picking a machine sets the driver to the machine card's driver (empty if none) and removes that person from the
   monthly-staff names of the worker lines, lowering their count (P:13955-13956; «ikiqat sayılma qadağası», S6:179).
   Picking a driver by hand does the same (P:13958-13959).
3. Driver options: farm staff with `isDriver`, not deactivated; label adds « · saatlıq {hourRate} ₼/m-saat», « ·
   günəmuzd {dayRate} ₼/gün» or « · aylıq maaşlı» (P:13971-13972). Empty option «— sürücü seçilməyib».
4. Busy (R-58, warning, never a block - BH:185): any `gözləyir` entry, in any farm and on any date, whose machine or
   implement is one of the picked ones (P:13978-13979).
5. Farm change clears only `machineId` (P:13952) - the implement and driver stay stale; build: clear all three.
6. Save: implement without machine → toast «Aqreqat seçilib — onu çəkən traktoru da seçin (özügedən texnika).»
   (P:13990); locked period → «Dövr bağlıdır ({bağ}): {tarix} və əvvəli kilidlidir. Yalnız Sahib Maliyyədəki kilid
   çipindən aça bilər.» (P:7649). One machine / implement / driver per plan, written on every parcel line; driver kept
   only when a machine is set (P:14037).

Complete modal (P:14966-15065):

1. Irrigation block when the task group is `su` (Suvarma, fertigation) and the entry is not an observation (P:14750,
   P:7738). Lakes = non-archived lakes of the entry's farm; default = a lake that serves the parcel, else the first
   lake, else «Göl yoxdur (su çəni / kanal)» (`__none`); a serving lake's label gets « — bu kvartalı suvarır»
   (P:14969-14973). Hours are **required**: grey submit (P:16855) and toast «Fertiqasiya/suvarma — neçə saat
   suvarıldığını yazın (məcburi).» (P:15037). Written as `water {lakeId | null, kvId, hours, m3, m3Mode, pump}`
   (P:14979, P:15060); with a pump the prototype still stores m³ = hours × pump silently although the m³ UI is gone.
2. Motor-hours optional, decimal; stored only when > 0 (P:14981, P:15060). No upper limit in the prototype.
3. Driver pay: hourly driver with rate > 0 and hours > 0 → hours × hourRate; daily driver with rate > 0 → dayRate once
   per driver per day (a second entry the same day shows «day done» and charges 0); monthly → nothing (P:14994-15001).
   Written as a separate unpaid «Əmək» expense (party = driver, own MS-№, parcel lines split by varieties) even when
   the crew has no wage (P:15014-15022).
4. Fuel optional; only when the entry has a machine and the farm has tanks; default tank = first; minus signs are
   stripped (P:14984-14991). Over balance greys the button (P:16855 `cFuelOk`) but `confirmFinalize` does not check it
   and would write a negative issue (P:15047-15060) - prototype bug; build a real block. The issue is written on the
   plan day, linked to the entry and parcel, driver = **the machine card's** driver, not the entry's (P:15059-15060;
   same as backend S12:280).
5. Audit text adds « · su: …», « · texnika: {ad} {h} m/saat», « · yanacaq: {L} L ({YN-№} — {çən})» (P:15064-15065).
6. Locked period → toast «Bu işin tarixi ({tarix}) bağlı dövrdədir — tamamlamaq üçün Sahib kilidi açmalıdır
   (sərf/yığım o dövrün mayasını dəyişər).» (P:15049).

Detail water edit (P:15121-15146): only for a completed / partial irrigation entry, a role with write access and an open
period (`dwCan`, P:15133). Save needs hours > 0 (or m³ > 0) and, when replacing an existing fact, a reason ≥ 3
(P:15142). Cancel of a pending entry with linked fuel is refused: «Bu işə yanacaq verilib ({YN-№} · {L} L) — ləğv
olunmur. İşi tamamlayın (görülməyibsə fakt 0 yazılır), yanacaq sərfi qeyddə qalır.» (P:14638).

### 11.3 Backend contract per item

| #    | Item                              | State                    | Contract (names from the spec; response names **(inferred)** until openapi)                                                                                                                                                                                                                               | Ref                                   |
| ---- | --------------------------------- | ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| B-1  | Machine / implement options       | branch `w5a`             | `GET /v1/machines/options?farmId` → id · name · class `SELF_PROPELLED · IMPLEMENT` · type · `driverId`, live only, no money; Operator allowed (`MACHINE_LIST`)                                                                                                                                            | S12:228, S12:233, S12:419             |
| B-2  | Machine types                     | branch `w5a`             | `GET /v1/machine-types?farmId&class?`; 13 system keys `TRACTOR … OTHER_IMPLEMENT`                                                                                                                                                                                                                         | S12:168, S12:240                      |
| B-3  | Plan machine / implement          | branch `w5a`             | `entries[].machineId?`, `implementId?`; 422 `3.12.5-implement` (implement alone), 422 `3.10.5-fk` (other farm, deleted, wrong class)                                                                                                                                                                      | S6:193, S12:263, S12:304              |
| B-4  | Driver on the entry               | **missing**              | `work_entries` gets only `machine_id`, `implement_id`, `machine_hours_milli`; driver lives on the card (`driver_id`)                                                                                                                                                                                      | S12:185, S12:196                      |
| B-5  | Driver list with pay mode / rates | **missing**              | R-39 fields `isDriver`, `payMode`, `hourRate` (+ `dayRate`, Task 8) not in 3.10 employees; separate wave                                                                                                                                                                                                  | BH:139, BH:181, OQ2:169               |
| B-6  | Busy warning (R-58)               | **missing**              | -                                                                                                                                                                                                                                                                                                         | BH:185                                |
| B-7  | Motor-hours                       | branch `w5a`             | complete `machineHoursMilli?` 0…24 000 (≤ 24 h per line), only on a line with a machine, else 422 `3.12.5-hours`; response `machineHoursMilli`                                                                                                                                                            | S12:264, S12:305                      |
| B-8  | Fuel at completion                | branch `w5b`             | complete `fuel? {tankId, litresMilli}` → auto `ISSUE/MACHINE` YN- (plan day, parcel, card driver); 409 `STOCK_INSUFFICIENT` `rule R-47` `details.requestedMilli, availableMilli`; 422 `3.12.5-hours` `field: fuel` (no machine); 422 `3.0.9-3` `field: fuel` (plan day in the future); `fuel: null` → 422 | S6:192, S12:278, S12:280, S12:310-315 |
| B-9  | Tank options with balance         | branch `w5b`             | `GET /v1/fuel-tanks/options?farmId` → id · name · balance L; Operator allowed (`FUEL_TANK_LIST`)                                                                                                                                                                                                          | S12:228, S12:243                      |
| B-10 | Fuel on the entry                 | branch `w5b`             | response and `GET /v1/work-entries/{id}` `fuel[]`: YN-№, tank, day, litres, `viaWorkEntry` - **no value**                                                                                                                                                                                                 | S6:192, S12:252                       |
| B-11 | Driver pay at completion          | **missing**              | R-39 auto unpaid labour debt; not in W5                                                                                                                                                                                                                                                                   | BH:307, OQ2:169                       |
| B-12 | Cancel with linked fuel           | branch `w5b`             | 422 `3.6.5-fuel` `details.fuelDocNos`; mapped in `CancelDialog.tsx:40`, but the repo text (`az.json:739`) says «geri qaytarın», which the backend forbids (issues are not voided; complete the line, S12:279) - fix to P:14638                                                                            | S6:192, S12:279                       |
| B-13 | Period lock                       | branch `r52-period-lock` | 423 `LOCKED` `rule: R-52` on plan, complete (incl. fuel) - nothing written, line stays `PENDING`; cancel of `PENDING` exempt                                                                                                                                                                              | S6:185, S12:288                       |
| B-14 | Lakes                             | `main`                   | `GET /v1/lakes` (name, capacity, source, status `PLANNED · UNDER_CONSTRUCTION · ACTIVE`, active); readers S Mh M B - **Operator and Aqronom none**; parcel `lakeId` = the serving lake                                                                                                                    | S3:49, PL:34, PL:40, PL:42            |
| B-15 | Water fact of irrigation          | **missing**              | not in 3.06 / 3.03; prototype data `fwList[].water` (WM:13)                                                                                                                                                                                                                                               | F-34, WM:13                           |
| B-16 | Irrigation task group             | mocked (AN-49)           | repo `taskGroupSchema` `IRRIGATION` (`src/features/field-work/schemas.ts:16`)                                                                                                                                                                                                                             | AN-49                                 |

Diff rows (continuing section 5):

| #    | Item                               | Prototype                                                   | Backend                                 | Status                                                |
| ---- | ---------------------------------- | ----------------------------------------------------------- | --------------------------------------- | ----------------------------------------------------- |
| F-39 | Machine per plan vs per line       | one per plan, copied to lines (P:14037)                     | `entries[].machineId` per line (S6:193) | ok - UI per plan, send on every line                  |
| F-40 | Driver on the entry                | `driver` per entry (P:14037)                                | card `driver_id` only (S12:196)         | API_NEED (AN-63)                                      |
| F-41 | Fuel issue driver                  | card driver (P:15060)                                       | card driver (S12:280)                   | ok                                                    |
| F-42 | Motor-hours limit                  | none                                                        | ≤ 24 000 milli (S12:264)                | follow backend - map 422 to the field                 |
| F-43 | Fuel over balance                  | grey button, still submits (P:15047-15060)                  | 409 R-47, nothing written (S12:278)     | follow backend; block submit from the preview (AN-66) |
| F-44 | Water volume m³                    | UI removed (P:4827), still stored / shown (P:14975, P:7739) | no water model                          | cut - Q2                                              |
| F-45 | «BAXIM VAXTIDIR» amber in complete | not in the complete markup (only P:10951, P:14519)          | spec text S12:104                       | not built - do not add                                |
| F-46 | Operator reads lakes               | Operator writes irrigation (WM:25)                          | `/v1/lakes` no Operator (PL:42)         | API_NEED (AN-69)                                      |

### 11.4 Figures the prototype computes - must come from the backend

| #   | Figure                                                                                      | Prototype                  | Proposed source                                                                                                                   |
| --- | ------------------------------------------------------------------------------------------- | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| C8  | Machine busy list (pending entries using the picked units)                                  | P:13978-13981              | plan preview (AN-52) `machineBusy[{unitId, entries[{id, docNo, taskTypeName, businessDate}], more}]` - AN-65                      |
| C9  | Driver pay amount (hours × hourRate, or dayRate once a day)                                 | P:14994-15001              | complete preview `driverPay{mode: HOURLY · DAILY · MONTHLY, rate, amount, dayAlreadyCharged}` (money null when masked) - AN-64    |
| C10 | Tank balance                                                                                | P:14988                    | `GET /v1/fuel-tanks/options` balance (B-9); echoed in the preview `fuel{tankId, balanceMilli}` - AN-66                            |
| C11 | Fuel over balance decision                                                                  | P:14989                    | complete preview `fuel.short` (same idea as `stockShort`, AN-61); 409 stays the final guard - AN-66                               |
| C12 | Fuel FIFO cost in the detail                                                                | P:15182-15184              | entry `fuel[].value` (qəpik, null for Operator) - AN-67                                                                           |
| C13 | Driver pay in the detail                                                                    | P:15186-15188              | entry `driverPay{mode, rate, hoursMilli, amount, financeDocNo}` - AN-64                                                           |
| C14 | Drum × tanks solution suggestion «Baraban {L} L × {n} çən = {X} L — işçi məhlula yazılsın?» | P:14926-14933, P:4754-4756 | complete preview `dose.solutionSuggestionMilli` (drum from the implement, else the machine, `sprayer_tank_milli` S12:187) - AN-70 |
| C15 | Water m³ = hours × pump                                                                     | P:14975                    | not built (cut, Q2)                                                                                                               |

Not a figure (frontend may do it): default lake = the lake whose id is the parcel's `lakeId` (join, PL:34); default
tank = first option; «Neçə saat» required check (input rule, P:14978); removing the driver from `staffIds`.

### 11.5 Proposed API needs (do not edit `API_NEEDS.md` from here)

| ID    | Need                                                                                                                                                                                                                                                                                                                                 | Why                                                                                        | Prototype ref                                   |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ | ----------------------------------------------- |
| AN-62 | Merge W5a / W5b to `main` and publish names: `/v1/machines/options`, `/v1/fuel-tanks/options` item fields; plan `entries[].machineId/implementId`; complete `machineHoursMilli`, `fuel{tankId, litresMilli}`; entry `machineId, machineName, implementId, implementName, machineHoursMilli, fuel[]`                                  | built only on branches with review pending; the frontend works against the mock until then | P:5133-5148, P:4831-4853                        |
| AN-63 | Driver on the work entry: plan `driverId?` (default the card's `driverId`, overridable, must not be in `staffIds`), entry `driverId, driverName`; driver list = employees `isDriver` with `payMode` `DAILY · HOURLY · MONTHLY`, `hourRate`, `dayRate` (masked per Q3)                                                                | prototype picks and overrides the driver per entry; W5 stores the driver only on the card  | P:5146-5148, P:13955-13972, P:14037             |
| AN-64 | Driver pay (R-39 + daily Task 8) at completion: auto unpaid «Əmək» debt to the driver (hourly hours × rate; daily once per driver per day), own doc №; complete preview `driverPay` (C9); entry `driverPay` (C13)                                                                                                                    | prototype shows and writes it; owner moved R-39 to a separate wave                         | P:4833-4838, P:14994-15022, P:15186-15188       |
| AN-65 | Busy warning (R-58) in the plan preview: `machineBusy[]` for the picked machine / implement (pending entries, same farm)                                                                                                                                                                                                             | amber before save; the frontend may not scan the journal                                   | P:5140-5142, P:13978-13981                      |
| AN-66 | Fuel in the complete preview: request `fuel{tankId, litresMilli}`, answer `fuel{tankId, balanceMilli, short}`                                                                                                                                                                                                                        | live over-balance block before submit                                                      | P:4848-4851, P:14984-14990                      |
| AN-67 | Fuel value on the entry detail: `fuel[].value` (FIFO qəpik), null for Operator                                                                                                                                                                                                                                                       | detail shows «FIFO {₼}»; W5b answers without value                                         | P:15182-15184                                   |
| AN-68 | Water fact of irrigation work: complete `water{lakeId \| null, hoursMilli > 0}` required for the IRRIGATION group (incl. fertigation); entry and journal row `water{lakeId, lakeName, hoursMilli}`; `PUT /v1/work-entries/{id}/water {lakeId, hoursMilli, reason?}` for COMPLETED / PARTIAL (reason ≥ 3 when replacing, audit, R-52) | complete, journal line and detail «Su faktını yaz / düzəlt»; no backend model at all       | P:4822-4830, P:1363, P:4496-4511, P:15133-15146 |
| AN-69 | Lake options readable by Operator for the field-work forms (live, non-archived, farm-scoped; `PARCEL_LIST`-style subject)                                                                                                                                                                                                            | Operator completes irrigation; `/v1/lakes` excludes Operator                               | P:14969-14973; WM:25; PL:42                     |
| AN-70 | Complete preview `dose.solutionSuggestionMilli` from the sprayer drum × tank count                                                                                                                                                                                                                                                   | the «Yaz» suggestion is a product of two numbers                                           | P:4754-4756, P:14926-14933                      |

### 11.6 Mock data (MSW, backend shape)

The prototype has **no seed** for any of these: machines, staff, tanks and lakes are user records read from storage
(P:8336) and written by forms (P:11021, P:11176, P:16338, P:16388); demo lakes were removed on 02.10 (WM:8). Values
below are the prototype's form placeholders and the backend golden data; names marked _(mock)_ are not from any source.

- Machine types (B-2): the 13 system keys with prototype labels (P:10985) - Traktor, Kombayn, Yük maşını, Su nasosu,
  Digər / Kotan, Diskli mala, Kultivator, Çiləyici, Səpici, Frez, Qoşqu, Digər.
- Machines f1: «Belarus MTZ-82» Traktor (P:3637), price 45 000 ₼ (P:3642), base 3 200 h (P:3646), next service 3 450 h
  (P:3647), driver = Elnur Məmmədov; implement «Çiləyici» _(mock name)_ type Çiləyici, drum 2 000 L (P:3650). f2: one
  tractor _(mock name)_ from golden M1 - base 1 250 h, price 5 000 000 q, life 10, year 2024, norm 15 L/h (PM:374),
  monthly driver. The busy case needs a second pending f1 entry on the MTZ-82.
- Drivers (registry form P:16165-16174): f1 «Elnur Məmmədov» (P:16165) HOURLY 8 ₼/motor-saat (P:16172); f1 second
  driver _(mock)_ DAILY 40 ₼/gün (P:16173; default mode for a driver, P:16170); f2 driver _(mock)_ MONTHLY 800 ₼
  (P:16174).
- Tanks: f1 «Əsas çən» (default name P:11161, P:3699), capacity 2 000 L (P:3701), one purchase 500 L × 1,10 ₼
  (P:3719-3720) → balance 500 L; f1 second tank _(mock)_ for the multi-tank select; f2 none (no-tank state). For FIFO
  values use golden P1 1 000 L × 115 q and P2 800 L × 118 q (PM:380-381).
- Lakes: f1 «Göl №1» (form placeholder «məs. Göl №1», P:3533), set as `lakeId` of f1k1 and f1k2 (today `null`,
  `src/mocks/fixtures.ts:190`); f1 second lake _(mock)_ serving nothing; f2 none (only «Göl yoxdur»). The lake mock
  returns `[]` today (`src/mocks/handlers/land.ts:226-230`).
- Entries (f1): PENDING Dərmanlama with MTZ-82 + Çiləyici + Elnur (complete: hours, fuel, driver pay, drum hint);
  PENDING Suvarma on f1k1 (irrigation block); COMPLETED Suvarma with water «Göl №1 · 4 saat» (P:4826 placeholder);
  COMPLETED Suvarma without water («Su yazılmayıb»); COMPLETED with machine 6,5 h (P:4832) and fuel 20 L (P:4843) as
  YN-001 (detail rows); one PENDING with a linked fuel issue (cancel 422 `3.6.5-fuel`).
- Mock maths (backend rules, mock only): balance = purchases − issues; issue > balance → 409 R-47; hours > 24 000 →
  422 `3.12.5-hours`; driver pay per AN-64; busy per AN-65.

### 11.7 Recommended build split

| Sub-phase | Scope                                                                                                                                                                                                                                      | Verify                                                                                                                                                                 |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 15e-1     | Machinery (backend exists on branches): drawer Texnika / Aqreqat + both banners, motor-hours, fuel (balance line, over block from AN-66, no-tank note), detail «TEXNİKA» rows without driver pay, 423 R-52 mapping, cancel text fix (B-12) | tests: options per farm, implement-alone banner + 422, busy banner from preview, 409 / 422 fuel mapped to the field, submit blocked on `short`; e2e complete with fuel |
| 15e-2     | Driver + driver pay (all missing in the backend: AN-63, AN-64): driver select with default and override, staff removal, pay box / day-done box, detail driver row                                                                          | tests: default driver from card, removal from `staffIds`, hourly / daily / day-done answers rendered as returned                                                       |
| 15e-3     | Irrigation (AN-68, AN-69): complete water block with default lake and required hours, journal water line, detail «Su faktını yaz / düzəlt» with reason; lake mock seed                                                                     | tests: hours required, lake default from `lakeId`, «Su yazılmayıb» row, correction needs reason                                                                        |

Reason for three, not two: driver pay writes money and depends on a backend wave that is not even planned (OQ2:169);
keeping it out of 15e-1 lets the machinery work, which matches branch code, ship first. Cut: the m³ volume (F-44, Q2),
the no-parcel fuel text (11.1), the «BAXIM VAXTIDIR» amber (F-45), tank management itself (Texnika module, not field
work), drivers in the attendance tab (P:1251 - attendance work, AN-60).

### 11.8 Open questions for the owner (recommended default first)

| #      | Question                                                                                                                                                | Recommended default                                                                                                      |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| 15e-Q1 | Build driver pay now against the mock although the backend moved R-39 to a later wave (OQ2:169)?                                                        | Yes, behind AN-63 / AN-64 (owner rule 2026-10-27: prototype features against a mocked endpoint)                          |
| 15e-Q2 | Water volume: the complete modal dropped m³ (P:4827) but the journal still shows « · {N} m³ / · həcm yoxdur» and the detail edit still asks m³ (P:4505) | Hours only everywhere: line «Su: {göl} · {h} saat», no m³ input (follows the owner's N5 note)                            |
| 15e-Q3 | Operator: show driver rates in the select label and the pay box?                                                                                        | Show pay mode and the amount, hide the rate (OQ2:66: Operator sees `wageTotal`, not employee `salary` / category `rate`) |
| 15e-Q4 | Busy check scope: prototype checks pending entries of every farm and every date (P:13979)                                                               | Same farm (machines are farm-bound, S12:174), any date                                                                   |
| 15e-Q5 | Fuel over balance: prototype greys the button but still saves (P:15047-15060)                                                                           | Block submit; the backend refuses anyway (409 R-47)                                                                      |
| 15e-Q6 | Who may write / correct the water fact from the detail?                                                                                                 | Field-work writers S M O (prototype `_canWriteView`, P:15133); correction needs a reason ≥ 3                             |
| 15e-Q7 | Motor-hours above 24 h on one line (backend cap, prototype none)                                                                                        | Keep the backend cap; show its 422 under the field                                                                       |

## 12. Iteration 2 - 15f PHI, harvest window, agronomy, late-season gates

Status: derived 2026-10-29, read-only analysis. Keys of section 11 (`PM`, `BH`, ...) still apply. Extra citation keys:

| Key       | File                                                                                   |
| --------- | -------------------------------------------------------------------------------------- |
| `S7:<n>`  | `...\uploads\agri\texniki-hesabat\03-modullar\3.07-materials.md` (catalogue PHI / REI) |
| `S8:<n>`  | `...\texniki-hesabat\03-modullar\3.08-finance.md` (seasons, R-07f on `w4b-maya`)       |
| `S11:<n>` | `...\texniki-hesabat\03-modullar\3.11-agronomy.md` (recommendations, W3a)              |
| `S13:<n>` | `...\texniki-hesabat\03-modullar\3.13-alerts.md` (`phi_window` signal)                 |
| `S16:<n>` | `...\texniki-hesabat\03-modullar\3.16-cross-cutting.md` (`phi_mode` farm setting)      |
| `PMt:<n>` | `...\uploads\agri\code-sessions\PLAN-materials.md` (catalogue columns as built)        |
| `PPl:<n>` | `...\uploads\agri\code-sessions\PLAN-plantings.md`                                     |

Backend state in one line: only the late-season gate R-07f is coded (branch `w4b-maya`, `lateReason` ≥ 3 else 422
`R-07f`, not on `main` - S8:206, S8:210, PM:243, PM:263, PM:272); PHI / REI are spec only (S6:81, S6:107) and listed as
not built (S6:197, PF:22); the catalogue carries `phi_days` and one `rei_hours` (PMt:33); recommendations are text-only
with no materials, number or link to a work entry (S11:34, S11:104, S11:119); per-variety harvest windows and the
«yığım bitdi» mark do not exist (PM:289, PPl:24, AN-43). Everything below marked **missing** goes to the AN list in
12.5.

### 12.1 UI per block (measured from markup)

Order inside F2 (P:4606-4884): ... dose check → **agronomy** (P:4771-4776) → piece pay (P:4777) → wage → irrigation
(P:4822) → machine (P:4831-4856) → **PHI / re-entry** (P:4858-4861) → attendees (P:4862-4874) → **«yığım bitdi»**
(P:4875) → **harvest window** (P:4876) → **late season** (P:4877) → «Qeyd» (P:4878-4879) → info line (P:4880) →
«Bağla» / «İşi tamamla» (P:4882-4883). All gate boxes share the amber family `background:#fffbeb;border:1px solid
#fde68a`, text `#92400e`, icon `#b45309`; reason inputs `width:100%;min-height:44px;border:1px solid #fde68a;
border-radius:8px;font-size:13px;background:#fff;color:#0f172a`.

**Complete modal gates.**

| Block                | Markup (P:)                                                                                                                                                                                                     | Shown when (P:)                                                                                                                         |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| G1 Agronomy          | box `margin-top:13px;border-radius:10px;padding:10px 12px`; row `gap:7px`, `leaf` 14px, text 12px/600 lh 1.5; input inside, `margin-top:8px;padding:0 10px`, placeholder «Səbəb * (ən azı 3 hərf)» (4771-4775)  | linked recommendation and used materials differ, or a spray without a recommendation; never for an observation (14916-14918)            |
| G2 PHI / G3 re-entry | box `display:flex;gap:8px;border-radius:10px;padding:10px 12px;margin-top:13px`, `shield-alert` 15px, text 12px/600 lh 1.5 (4859); input is a **sibling under the box** `margin-top:8px;padding:0 10px` (4860)  | harvest: PHI hit (14856-14865); any other non-observation task outside the spray / fertiliser group: re-entry or wash hit (14842-14855) |
| G4 «Yığım bitdi»     | box without icon `border-radius:10px;padding:11px 13px;margin-top:10px`; text 12.5px/600 lh 1.5; input inside `margin-top:8px;padding:9px 11px`, placeholder «Səbəb * — məs. gec yetişən meyvə toplandı» (4875) | harvest split names a variety marked «yığım bitdi» in the open season (14820-14821, 16821)                                              |
| G5 Harvest window    | box `display:flex;gap:9px;align-items:flex-start;border-radius:10px;padding:11px 13px;margin-top:13px`, `calendar-range` 15px `margin-top:2px`, text 12.5px **normal weight** lh 1.55; no input (4876)          | harvest and a split variety's window (MM-DD) does not contain the work date (16822-16823, 7208-7209)                                    |
| G6 Late season       | same box as G5 with `calendar-x` 15px; no input of its own - the reason goes into «Qeyd» (4877)                                                                                                                 | the work date falls into a **closed** season of the parcel's product, any task type (14693-14696, 16820)                                |

Texts (P:14854-14855, P:14865, P:14919, P:16821-16823, P:14696):

- G1 diff: «Tövsiyə {AQ-№} ilə fərq: tövsiyədə var, sərfdə yoxdur — {adlar} · tövsiyədə olmayan preparat — {adlar}.
  Səbəb yazın — qeydə mane olmur, tövsiyə kartında görünür.» (either half may be absent).
- G1 no recommendation: «Bu dərmanlama aqronom tövsiyəsi olmadan aparılır. Səbəb yazın (məs. təcili sirayət, aqronom
  şifahi dedi) — qeydə mane olmur.»
- G2: «PHI XƏBƏRDARLIĞI: «{preparat}» {tarix}-də bu kvartala vurulub, gözləmə {N} gündür — təhlükəsiz yığım
  {tarix}-dən başlayır. Səbəb yazın — qeydə mane olmur; satış/ixrac üçün qalıq (MRL) riskidir.» Placeholder «PHI
  keçmədən yığım səbəbi * — məs. yalnız şirəyə gedir, MRL analizi edilib» (P:16828).
- G3 hand / machine: «SAHƏYƏ ÇIXIŞ XƏBƏRDARLIĞI: «{preparat}» {tarix}-də bu kvartala vurulub, {maşınla | əl} işləri
  üçün çıxış müddəti {N} gündür — iş {tarix}-dən təhlükəsizdir. Səbəb yazın (məs. qoruyucu geyimlə) — qeydə mane
  olmur.» G3 wash (irrigation): «SUVARMA XƏBƏRDARLIĞI: «{preparat}» {tarix}-də vurulub, yarpağa hopma {N} saatdır —
  yağış tipli suvarma dərmanı yuya bilər ({tarix}-dən təhlükəsiz). Səbəb yazın — qeydə mane olmur.»
  Placeholder «Səbəb \* — məs. qoruyucu geyimlə işlənib, aqronom icazə verib» (P:16828).
- G4: ««Yığım bitdi» işarəli sort: {sortlar} — yenə yığım yazılır. Səbəb yazın (qeydə mane olmur).»
- G5: «Tarix ({tarix}) bu sortların yığım pəncərəsindən kənardır: {sortlar} — tarix və sort düzgündürmü? (blok yox,
  yalnız xəbərdarlıq)»
- G6: «Bu işin tarixi ({tarix}) BAĞLI {məhsul} sezonuna düşür ({başlanğıc} – {son}) — yığım/sərf arxivin mayasını
  dəyişəcək. Qeyd sahəsində səbəb yazın (məcburi).»
- Toasts on «İşi tamamla» (P:15044, P:15046, P:15047-15048): «İş tamamlanmadı — tarix bağlı sezona düşür, Qeyd sahəsində
  səbəb yazın.» · «İş tamamlanmadı — «yığım bitdi» işarəli sort üçün səbəb yazın.» · «İş tamamlanmadı — tövsiyə fərqi
  / tövsiyəsiz dərmanlama üçün səbəb yazın.» · «İş tamamlanmadı — PHI müddəti keçmədən yığım üçün səbəb yazın.» (the
  last one also for G3).

**Plan drawer re-entry banner (P:5271).** After the parcel lines card, before the green info note (P:5272):
`display:flex;gap:7px;border-radius:9px;padding:9px 11px;margin-bottom:10px`, amber family, `shield-alert` 14px, text
11.5px lh 1.5: «SAHƏYƏ ÇIXIŞ XƏBƏRDARLIĞI — {kvartal} · {iş}: «{preparat}» {tarix}-də vurulub | {tarix}-də vurulması
planlaşdırılıb ({Sİ-№} · {AQ-№}), {maşınla | əl} işləri üçün çıxış {N} gün — {tarix}-dən təhlükəsizdir · … . Plan
yazıla bilər; işçilər qoruyucu geyimsiz girməməlidir. Tamamlamada səbəb soruşulacaq.» (P:13947-13949). No input.

**Detail modal PHI block (P:4484-4495)**, after the crew / wage card (P:4482-4483), before the water block (P:4496):

| Element     | Markup (P:)                                                                                                                                                                                                                                                            | Shown when                     |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| Box         | `margin-top:12px;border-radius:10px;padding:10px 12px;flex-direction:column;gap:9px`, amber family (4485)                                                                                                                                                              | entry has the PHI flag (15124) |
| Text        | `shield-alert` 15px; 12.5px lh 1.5 `flex:1;min-width:180px` (4486): «PHI pozulmuş yığım — {xəbərdarlıq, ≤ 160 simvol}» + « · satışda xəbərdarlıq verilir» or « · HƏLL EDİLDİ: {səbəb} ({kim}, {vaxt})» (15125)                                                         | always in the box              |
| Button      | `min-height:44px;border:1px solid #fde68a;background:#fff;border-radius:9px;padding:0 12px;12px/700 #b45309`: «Partiya həll edildi» / «Geri al» (4487, 15128)                                                                                                          | Sahib only (15124)             |
| Reason form | input `border-radius:9px;padding:10px 12px;min-height:44px;13px`, placeholder «Səbəb — məs. partiya ayrıca satıldı / atıldı / analiz №…» (4490); «İmtina» (`#e2e8f0`, 12.5px/600 `#475569`) and «Təsdiq et» (`background:#b45309`, white 12.5px/700), both 44px (4491) | after the button (15126-15127) |

Toasts: «Səbəb yazın (ən azı 5 simvol) — məs. «partiya ayrıca satıldı», «atıldı», «analiz №…».» · «PHI partiyası həll
edildi — satışda xəbərdarlıq verilməyəcək» · «PHI xəbərdarlığı yenidən aktivdir» (P:15130-15132).

**Journal (P:1364, P:10857, P:10892).** Status filter adds «PHI pozulmuş» between «Doza kənarı» and «Ləğv» (P:10857).
Status cell, after «norma altı» / «doza kənarı»: open PHI = `<button>` `triangle-alert` 11px, «PHI»,
`background:#fffbeb;color:#b45309;border:1px solid #fde68a;border-radius:6px;padding:2px 8px;10.5px/700`; resolved =
`check` 11px, «PHI · həll edildi», `#f8fafc / #64748b / #e2e8f0`, weight 600. Title: warning text ≤ 200 + « · detal
üçün klik edin» or « · HƏLL EDİLDİ: {səbəb}»; click opens the detail without selecting the row (P:10892). G1, G4, G6
reasons have no journal chip.

### 12.2 Prototype logic in plain words

All six gates are **warnings that need a reason, never a hard block** (owner: «blokdansa xəbərdarlıq», P:15457
comment; R-30 comment P:14837-14839), except G5, which needs nothing. Each unmet reason greys «İşi tamamla»
(P:16855) and the click shows the toast; reason minimum is 3 characters after trim everywhere (P:14920, P:14922,
P:15044, P:15046), 5 for the PHI resolve (P:15131).

1. **G2 PHI (R-30)**, harvest only. Sources: COMPLETED / PARTIAL entries of the same farm and parcel with a material
   line used > 0 whose catalogue record has `phi` days; deadline = spray date + PHI days; the latest deadline after the
   work date wins (P:14856-14865). The prototype does **not** bound the spray date by the work date (P:14860-14861,
   unlike G3 at P:14850) - a spray after a retro harvest still fires; build: only sprays on or before the work date.
   Saved as `phiKen {reason, msg}` (P:15060); audit « · PHI keçmədən yığım: {səbəb}» (P:15063).
2. **G3 re-entry / wash** (prototype Task 20, BH:193), not harvest, not observation, not the spray / fertiliser group
   (P:14842). Irrigation group checks `wash` hours and is skipped when the parcel irrigation text matches
   damla / damcı / kanal / arx (P:14845); other tasks check `reiM` days when the entry has a machine, else `reiH` days
   (P:14844). Sources as G2 plus `spray date ≤ work date` and not the entry itself (P:14849-14850); deadline = spray
   date + days (wash: max(1, ceil(hours / 24)), P:14852). Same box, input and reason state as G2 and saved into the
   **same `phiKen`** (P:14856, P:15060) - so a pruning line shows the journal «PHI» chip, matches «PHI pozulmuş» and
   gets «Partiya həll edildi» in the detail (P:10858, P:15124). Prototype bug: build a separate flag (Q33).
3. **Plan-time re-entry** (P:13937-13949): same hand / machine rule for each drawer line with parcel and task, outside
   the spray / fertiliser and irrigation groups; also counts PENDING sprays whose materials come from a linked
   recommendation (P:13943-13946); amber only, no reason, save allowed.
4. **G1 agronomy (A3 / A7, «Aqronom v1 Hissə 2» 06.10)**: the entry links a recommendation via `agId` (set only when
   the agronomy card opens the plan drawer, P:11708). Diff = recommendation material names not used / used names not
   in the recommendation (P:14913-14916). A non-linked entry whose task name matches /dərmanlama|çiləmə/i also fires
   (P:14917). Saved as `agDiff {reason, missing, extra}` or `agNoRec {reason}` (P:15060); the recommendation card shows
   « · fərq səbəbi: {səbəb}» (P:11687). A linked recommendation also replaces the label norm in the dose check
   («tövsiyə», P:14874, P:14925) and seeds the first material line (P:10872-10874).
5. **G4 «yığım bitdi»**: split varieties present in the **open** season's `sortDone` (P:14820, `openSeasonFor`) - not
   the season of the work date. Saved as `doneKen {reason, sorts}` (P:15060). Marks are set on the seasons page
   (plantings, AN-43).
6. **G5 harvest window (R-07f, BH:249)**: per (farm, variety) `{from, to}` as MM-DD, repeats yearly, wraps over New
   Year when `from > to` (P:7208-7209); compared with the work date's MM-DD (P:16822). Not saved; the seasons page
   counts out-of-window harvests separately (P:14248-14250).
7. **G6 late season (R-07f)**: the parcel's product season that contains the work date (P:7179-7180) has status
   `closed` (P:14695). Reason = the «Qeyd» text ≥ 3 (P:15044, P:16855); no own field; saved only inside the note.
8. **PHI resolve** (P:15123-15132): Sahib only, on an entry with the flag; reason ≥ 5; writes
   `phiDone {reason, who, when}` + audit «PHI partiyası həll edildi»; «Geri al» removes it (no reason) + audit «PHI
   həll geri alındı». A resolved harvest no longer triggers the sales warning (P:15459, P:15467).
9. Submit order (P:15037-15049): irrigation hours → fertigation material → piece checks → G6 → G4 → missing-field chain
   (… norm, dose, G1, G2/G3, wage persons) → period lock R-52.

Out of scope, fed by this data: sales PHI warning with FIFO ranges per variety and open season (P:15457-15467, saved
on the sale P:15524) and the alerts «{kvartal} — PHI pəncərəsi aktivdir» / ««{preparat}» — təhlükəsiz yığım
{tarix}-dən (MRL/ixrac riski)» (P:14498-14504; S13:62). Both need, per harvest entry: varieties, quantities, date, the
PHI flag and its resolution.

### 12.3 Backend contract per item

| #    | Item                                | State             | Contract (names from the spec; response names **(inferred)** until openapi)                                                                                                                                                                                   | Ref                                       |
| ---- | ----------------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| B-17 | PHI source data                     | spec / plan       | catalogue `phi_days`, `rei_hours` only with `is_preparation` (422 otherwise); prototype also has `reiM` and `wash`                                                                                                                                            | PMt:33, S7:48, S7:52                      |
| B-18 | PHI warning at completion (R-30)    | **missing**       | spec: amber when the harvest date is before max(spray + PHI); no reason in the spec                                                                                                                                                                           | S6:81, S6:197, PF:22                      |
| B-19 | PHI block mode                      | **missing**       | farm `phi_mode` `warn · block`; block → 423 `LOCKED` `rule: R-30`, no override                                                                                                                                                                                | S6:107, S6:167, S16:72, S16:118           |
| B-20 | PHI flag on the entry, filter, chip | **missing**       | spec says signals are read-time and nothing is stored (S6:125); journal filter has only norm / dose flags (S6:52)                                                                                                                                             | S6:52, S6:125                             |
| B-21 | PHI resolve / undo                  | **missing**       | -                                                                                                                                                                                                                                                             | BH:207, BH:213                            |
| B-22 | Re-entry (REI) / wash               | **missing**       | spec: plan of a new work on the parcel within `rei_saat` after a completed spray → amber, no block; nothing at completion                                                                                                                                     | S6:81, BH:212                             |
| B-23 | Agronomy recommendation link        | **missing**       | W3a `agro_tasks` = text ≥ 5, parcel?, priority, `OPEN · DONE`; no materials, no doc number, no FK to the entry; `to-work-entry` not built (frontend prefill)                                                                                                  | S11:29, S11:34, S11:104, S11:109, S11:119 |
| B-24 | Late season R-07f                   | branch `w4b-maya` | completion that moves maya (labour, material, harvest) on a closed season needs `lateReason` ≥ 3, else 422 `R-07f` `details.seasonIds`; reason in audit                                                                                                       | S8:210, PM:243, PM:272                    |
| B-25 | «Yığım bitdi» mark                  | **missing**       | close check derives «unfinished variety» instead of a mark                                                                                                                                                                                                    | PM:239, PM:289, AN-43                     |
| B-26 | Harvest window                      | **missing**       | -                                                                                                                                                                                                                                                             | PPl:24, S6:183, AN-43                     |
| B-27 | Complete preview                    | mocked (AN-57)    | repo `completePreviewSchema` has `harvestGram, norm, stockShort, piece, rows, dose, fuel, driverPay` (`src/features/field-work/schemas.ts:307-384`); the request already carries `harvest` and `materials` (`types.ts:138-148`) - enough input for every gate | AN-57                                     |
| B-28 | Complete request reasons            | repo              | `noMaterialReason, doseReason, belowNormReason` only (`types.ts:94-124`); server field map `CompleteDialog.tsx:79-91`; mock reason check ≥ 3 (`src/mocks/handlers/fieldWork.ts:859-899`)                                                                      | -                                         |

Proposed additions (names are proposals, not backend facts):

- Complete preview response, each nullable (null = no gate):
  - `phi {materialName, sprayedOn, phiDays, safeFrom, mode: WARN · BLOCK}` (harvest only);
  - `reEntry {kind: HAND · MACHINE · WASH, materialName, sprayedOn, days, hours, safeFrom}`;
  - `agronomy {kind: DIFF · NO_RECOMMENDATION, recommendationNo, missing[], extra[]}`;
  - `harvestDone {varietyIds[]}`, `harvestWindow {varietyIds[]}`;
  - `lateSeason {seasonId, productName, startOn, endOn}`.
- Complete request: `phiReason?`, `reEntryReason?`, `agronomyReason?`, `harvestDoneReason?`, `lateReason?` (the last
  name is the backend's, PM:243). Errors: 422 `VALIDATION` `details.field` = the reason name (rule `R-30` for PHI;
  the REI rule id is **not specified** - BH:193 calls it R-62, but BH:201 uses R-62 for landowner credit); 422 `R-07f`
  `details.seasonIds` → «Qeyd»; 423 `LOCKED` `rule: R-30` → banner «PHI rejimi blokdur» **(proposed text)**.
- Entry response, each nullable:
  - `phi {reason, materialName, sprayedOn, safeFrom, resolved}`, `resolved {reason, byName, at}` nullable;
  - `reEntry {kind, reason}`;
  - `agronomy {kind, reason, recommendationNo, missing[], extra[]}`;
  - `harvestDone {reason, varietyIds[]}`, `lateReason`;
  - list filter `phi=true` (journal «PHI pozulmuş»).
- `PUT /v1/work-entries/{id}/phi-resolution {farmId, reason ≥ 5}` and `DELETE /v1/work-entries/{id}/phi-resolution`,
  Sahib only, audit; 409 `STALE_UPDATE` when already in that state.
- Plan preview (AN-52): `reEntry[]` items
  `{lineIndex, kind, materialName, sprayedOn, plannedDocNo, recommendationNo, days, safeFrom}` (`sprayedOn` null for a
  planned spray, `plannedDocNo` / `recommendationNo` null for a done one).

Diff rows (continuing section 11.3):

| #    | Item                            | Prototype                                         | Backend                                      | Status                                        |
| ---- | ------------------------------- | ------------------------------------------------- | -------------------------------------------- | --------------------------------------------- |
| F-47 | PHI reason                      | required ≥ 3 (P:14922)                            | amber only (S6:81)                           | API_NEED (AN-72), Q32                         |
| F-48 | PHI block mode                  | none (owner 18.10, P:15457)                       | 423 `R-30` by farm setting (S6:107, S16:118) | render the 423; default warn                  |
| F-49 | PHI stored on the entry         | `phiKen`, `phiDone` (P:15060, P:15132)            | read-time only (S6:125)                      | API_NEED (AN-72, AN-73)                       |
| F-50 | Re-entry saved as PHI           | same `phiKen` (P:14856, P:15060)                  | -                                            | separate flag (Q33)                           |
| F-51 | Re-entry units                  | hand / machine days, wash hours (P:16184-16186)   | one `rei_hours` (PMt:33)                     | API_NEED (AN-74), Q36                         |
| F-52 | Re-entry at completion + reason | yes (P:14842-14855)                               | plan-time amber only (S6:81)                 | API_NEED (AN-74)                              |
| F-53 | PHI spray date bound            | none (P:14860-14861)                              | not specified                                | build: sprays on or before the work date      |
| F-54 | Recommendation materials / link | `mats[]`, AQ-№, `agId` (P:11668, P:14873, BH:178) | text only, no FK (S11:34, S11:119)           | API_NEED (AN-75)                              |
| F-55 | «Spray» detection               | task name regex (P:14917)                         | -                                            | task group `SPRAY_FERT` (AN-49) or system key |
| F-56 | Late-season reason              | inside «Qeyd» (P:4877, P:15044)                   | separate `lateReason` (PM:243)               | Q35                                           |
| F-57 | «Yığım bitdi» and windows       | `sortDone`, `userSortWin` (P:14820, P:7208)       | not built (PM:289)                           | AN-43 + AN-76                                 |
| F-58 | «Yığım bitdi» season            | open season (P:14820)                             | -                                            | the season of the work date (backend decides) |

### 12.4 Figures the prototype computes - must come from the backend

| #   | Figure                                                       | Prototype            | Proposed source                               |
| --- | ------------------------------------------------------------ | -------------------- | --------------------------------------------- |
| C16 | Safe-harvest date and the worst preparation (PHI)            | P:14856-14865        | complete preview `phi` - AN-71, AN-72         |
| C17 | Re-entry / wash deadline and kind                            | P:14842-14855        | complete preview `reEntry` - AN-71, AN-74     |
| C18 | Plan-time re-entry list per line                             | P:13937-13949        | plan preview `reEntry[]` - AN-74              |
| C19 | Recommendation diff (missing / extra names), spray detection | P:14913-14917        | complete preview `agronomy` - AN-71, AN-75    |
| C20 | Varieties marked «yığım bitdi»                               | P:14820-14821        | complete preview `harvestDone` - AN-71, AN-76 |
| C21 | Varieties out of their window (MM-DD, wrap-around)           | P:7208-7209, P:16822 | complete preview `harvestWindow` - AN-71      |
| C22 | Closed season covering the work date                         | P:14693-14696        | complete preview `lateSeason` - AN-71, AN-77  |
| C23 | Sales FIFO range hitting a PHI harvest                       | P:15459-15467        | sales module (out of scope)                   |
| C24 | Active PHI window per parcel                                 | P:14498-14504        | alerts `phi_window` (S13:62, out of scope)    |

Not a figure (frontend may do it): reason length checks (input rule, as 15e), choosing the harvest or the non-harvest
placeholder, greying the button while a returned gate has no reason, the chip choice from `phi.resolved`, hiding
«Partiya həll edildi» for non-Sahib (the backend still checks).

### 12.5 Proposed API needs (do not edit `API_NEEDS.md` from here)

| ID    | Need                                                                                                                                                                                                                                     | Why                                                                                             | Prototype ref                               |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------- |
| AN-71 | Complete preview gates: `phi`, `reEntry`, `agronomy`, `harvestDone`, `harvestWindow`, `lateSeason` (12.3) from the existing preview inputs                                                                                               | amber boxes before submit; the frontend may not scan the journal, catalogue or seasons          | P:4771-4877, P:16820-16828                  |
| AN-72 | PHI at completion: warn + required `phiReason` ≥ 3 (422 `R-30` without), entry `phi{…}`, list filter `phi=true`, publish the 423 `R-30` block mode answer                                                                                | the spec has amber only and stores nothing; the prototype stores the reason and shows a chip    | P:4858-4860, P:14922, P:10857, P:1364       |
| AN-73 | PHI resolution: `PUT` / `DELETE /v1/work-entries/{id}/phi-resolution` (Sahib, reason ≥ 5, audit), entry `phi.resolved{reason, byName, at}`; resolved harvests skip the sales check                                                       | detail «Partiya həll edildi» / «Geri al»                                                        | P:4484-4491, P:15123-15132                  |
| AN-74 | Re-entry: catalogue hand days, machine days, wash hours (or confirm one `rei_hours` and convert); completion gate + `reEntryReason` ≥ 3 with its own entry flag; plan preview `reEntry[]` incl. pending sprays of linked recommendations | the backend has plan-time amber with one hours field; the prototype asks a reason at completion | P:14842-14855, P:13937-13949, P:16184-16186 |
| AN-75 | Recommendation as data: materials (name, dose, unit), number `AQ-№`, plan line `recommendationId`; completion diff + `agronomyReason` ≥ 3, entry `agronomy{…}`; recommendation dose replaces the label norm in R-36                      | W3a stores text only; the gate and the dose source need the link                                | P:4771-4775, P:14873-14925, P:11708         |
| AN-76 | «Yığım bitdi» gate: `harvestDoneReason` ≥ 3 when a split variety is marked done, entry `harvestDone{reason, varietyIds}` (marks and windows themselves are AN-43)                                                                        | prototype blocks without the reason                                                             | P:4875, P:15046, P:14820                    |
| AN-77 | Merge R-07f (`w4b-maya`) to `main`; say whether it fires for a completion with no maya movement (observation, no wage); preview `lateSeason`; entry `lateReason`                                                                         | built only on a branch; the modal needs the season before submit                                | P:4877, P:15044, P:14693-14696              |

### 12.6 Mock data (MSW, backend shape)

The prototype has **no seed** for PHI / REI values, recommendations, windows or «yığım bitdi» marks (user records).
Catalogue values below are the registry form placeholders, **not label data**; names marked _(mock)_ are from no source.

- Catalogue (`src/mocks/materials.ts:15-46`): Topaz 100 EC (f1, f2) PHI 14 days, hand 7 days, machine 3 days, wash
  6 hours (placeholders P:16183-16186). Bordo and Karbamid without values (no gate - control).
- Sprays (new COMPLETED Dərmanlama lines with a Topaz use; pick days without attendance records, as in 11.6):
  `we-14` Sİ-019 f1k2 2026-10-20 (PHI to 2026-11-03, hand to 2026-10-27); `we-16` Sİ-021 f1k4 2026-10-24 (machine to
  2026-10-27); `we-17` Sİ-022 f1k3 2026-10-27 (wash to 2026-10-28; f1k3 is `TANK`, `src/mocks/fixtures.ts:234`, the
  others `DRIP`, which skips wash).
- G2: `we-7` (PENDING harvest f1k2 2026-10-27 Golden) → PHI from `we-14`. Journal chip: new `we-21` Sİ-026 COMPLETED
  harvest f1k2 2026-10-22 Gala 500 kq _(mock)_ with `phi.reason` «Yalnız şirəyə gedir, MRL analizi edilib» (P:16828
  placeholder), open; the resolve test turns it into «PHI · həll edildi».
- G3: new `we-15` Sİ-020 PENDING Budama f1k2 2026-10-24 → HAND; `we-6` (PENDING Budama f1k4 2026-10-26 with MTZ-82) →
  MACHINE from `we-16`; new `we-18` Sİ-023 PENDING Suvarma f1k3 2026-10-27 → WASH from `we-17`. Drawer banner: plan
  Budama on f1k2 dated 2026-10-21 … 2026-10-26.
- G1: recommendation `ag-1` «AQ-001» _(mock)_ on f1k3, Topaz 40 ml/100L, linked to `we-9` (PENDING spray f1k3):
  completing with Bordo → DIFF (missing Topaz, extra Bordo); with Topaz → no gate. NO_RECOMMENDATION per Q34.
- G4 / G5: `sz-f1-alma` (`src/mocks/plantings.ts:161`) marks Golden «yığım bitdi» 2026-10-25 _(mock)_; Golden window
  09-01 … 10-15 _(mock)_ → `we-7` shows G2 + G4 + G5 together (order check). Control: new `we-19` Sİ-024 PENDING harvest
  f1k1 2026-10-28 Fuji → no gate.
- G6: new `we-20` Sİ-025 PENDING Budama f1k1 2025-12-20 → closed `sz-f1-alma-2025` (`src/mocks/plantings.ts:160`).
  Whether the mock period lock covers 2025 (then 423 R-52 wins) is **not verified**.
- Block mode: a test-only handler override answering 423 `LOCKED` `rule: R-30`.
- As built in 15f-1 (2026-10-29): G4 / G5 moved off `we-7` so the existing Golden harvest tests stay unchanged - Fuji
  is marked done in `sz-f1-alma` and has the window 10-25 … 11-30, Golden 09-01 … 10-31; seeds `we-19` Sİ-024 (Fuji
  harvest f1k1 2026-10-24, G4 + G5) and `we-20` Sİ-025 (Budama f1k1 2025-12-20, G6). `we-7` is the control.
- Mock maths (backend rules, mock only): PHI / re-entry per 12.2 with the date bound fixed; window MM-DD with wrap
  (P:7209); late = the product season containing the date is `CLOSED`.

### 12.7 Recommended build split

| Sub-phase | Scope                                                                                                                                                                                                                                 | Verify                                                                                                                                                                                                   |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 15f-1     | Preview `gates` plumbing (AN-71) + season gates: G6 late (reason from «Qeyd», sent as `lateReason`, 422 `R-07f` mapped), G4 «yığım bitdi» with reason (AN-76), G5 window info; seeds `we-7`, `we-19`, `we-20`, season marks / windows | tests: each box renders only when the preview returns it, in the 12.1 order; button grey until reason ≥ 3; 422 `R-07f` lands under «Qeyd»; window box has no input; az / en parity                       |
| 15f-2     | PHI: G2 + `phiReason` (AN-72), 423 `R-30` banner, journal chip / «PHI · həll edildi» + «PHI pozulmuş» filter (`phi=true`), detail block with Sahib resolve / undo (AN-73)                                                             | tests: harvest on `we-7` asks a reason, 422 maps to the field; chip and filter from `phi`; resolve needs ≥ 5, hidden for Menecer / Operator, undo restores the chip; e2e: complete PHI harvest → resolve |
| 15f-3     | Re-entry: G3 hand / machine / wash with `reEntryReason`, own flag (Q33), plan drawer banner from plan preview `reEntry[]` (AN-74)                                                                                                     | tests: `we-15` HAND, `we-6` MACHINE, `we-18` WASH, a DRIP parcel shows none; no PHI chip on these lines; banner text per line, save still allowed                                                        |
| 15f-4     | Agronomy G1 DIFF with `agronomyReason` (AN-75); NO_RECOMMENDATION only after Q34                                                                                                                                                      | tests: `we-9` with Bordo → DIFF names, reason required; with Topaz → no box                                                                                                                              |

Reason for this order: 15f-1 is the only part with backend code (R-07f on a branch) and builds the preview plumbing the
rest reuses; PHI is the gate with money / export risk and the most surfaces; re-entry and agronomy depend on catalogue
and recommendation models that do not exist yet. Cut from 15f: sales PHI (P:15457+, finance), the alerts signal
(P:14498-14504; no `src/features/alerts` in the repo), the recommendation card «fərq səbəbi» (no
`src/features/agronomy`), the seasons-page out-of-window counter (P:14248-14262, plantings AN-43), the recommendation
dose replacing the label norm in R-36 (with AN-75).

### 12.8 Open questions for the owner (recommended default first)

| #   | Question                                                                                                                                                                    | Recommended default                                                                                      |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Q32 | PHI at harvest: prototype = amber + required reason (P:14922); backend spec = amber only, or 423 with no override in block mode (S6:81, S6:107)                             | Amber + required reason (owner 18.10 «blokdansa xəbərdarlıq»); show the 423 when a farm runs block mode  |
| Q33 | The prototype saves re-entry / wash warnings as PHI, so a pruning line gets the «PHI» chip, the «PHI pozulmuş» filter and «Partiya həll edildi» (P:14856, P:15060, P:15124) | Separate «Sahəyə çıxış» flag, no chip; PHI chip, filter and resolve only for harvest                     |
| Q34 | «Tövsiyəsiz dərmanlama»: with no agronomy module in the frontend nothing can link a recommendation, so every spray would demand a reason (P:14917)                          | Build only the DIFF variant now; turn on NO_RECOMMENDATION with the agronomy module («İş qeydinə çevir») |
| Q35 | Late-season reason: prototype takes it from «Qeyd» (P:4877, P:15044); backend has a separate `lateReason` (PM:243)                                                          | Keep the prototype UI and text; send the note text also as `lateReason`                                  |
| Q36 | Re-entry units: prototype hand / machine in days, wash in hours (P:16184-16186, owner 08.10 P:14843); backend one `rei_hours` (PMt:33)                                      | Follow the prototype (three fields) and ask the backend for them (AN-74)                                 |
| Q37 | PHI resolve: Sahib only, reason ≥ 5 (P:15124, P:15131), undo without a reason (P:15130)                                                                                     | Keep as the prototype; undo also writes an audit line                                                    |
