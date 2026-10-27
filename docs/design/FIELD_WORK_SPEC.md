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
  fuel and R-52 sit on branches with review pending (S6:185, S6:192-193). Finance auto "Əmək" entry and cash-out are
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
