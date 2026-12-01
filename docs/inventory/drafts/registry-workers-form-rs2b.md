# Inventory: registry «Günəmuzd kateqoriyaları» (`workers`) - form: create, edit, base edit, pay schedule, duplicates, «Növ», plan drawer full form (group RS, slice RS2b, audit AR-02 part 2)

Status: draft
Scope: group RS (registry part 2), slice RS2b: the worker-category form `catAdd kind:'worker'` with «Növ» Günəmuzd for
audit AR-02 (`docs/AUDIT_2026-11-03.md:170`): create «Yeni işçi kateqoriyası», user edit, base edit (rates and schedule
only), the pay schedule fields and their save checks, duplicates and rename clashes, the «Növ» switch to the named-staff
form, and the cascade of the field-work plan drawer «+ Yeni işçi/kateqoriya əlavə et… (tam forma)» (today disabled
«Tezliklə»). The list, detail, switch, delete, roles and «Bütün bağlar» rows are slice RS2a
(`docs/inventory/drafts/registry-workers-list-rs2a.md`). The named-staff variant of the same form («Aylıq maaşlı»,
«Sürücü») is slice RS1b (`docs/inventory/drafts/registry-staff-form-rs1b.md`, the lead's). The add / edit modal frame
(overlay, card, labels, input box, save gate colours, «Ləğv et», edit note) is group RC slice RC1.
Prototype: P:4226-4264 (modal frame), P:7808-7824 (`_payCatLbl`, `_psPrefill`, `_psPatch`), P:8161-8164 (`_wkRates`),
P:8211 (`isoOfDmy`), P:9718 (edit entry, base and user), P:16352 (kind), P:16364-16372 (fields), P:16420-16432 (filters,
save gate), P:16452 (rename clash), P:16490-16494 (edit save), P:16522-16523 (orchard stamp, «Bütün bağlar» toast),
P:16551-16558 (create save, duplicate, hand-over into the work line), P:16899 (farm note); cascade P:13996-14001,
P:14026 (crew picker full form); staff branch P:16373-16384, P:16540-16550 (RS1b).
Every P:line above was re-read in the 2026-11-03 file on 2026-11-18.
Map: `wiki/prototype/Registry Catalog 2 Logic.md` §2.2 (`:98-128`), «Live checks» (`:188-206`); frame
`wiki/prototype/Registry Logic.md` §7.
Gate: docs/inventory/gates/registry-staff-settings-rs.md
API: AN-206 (duplicate rule), AN-209 (audit), AN-103 (wage due dates from the schedule), AN-58 (crew line total),
AN-207 (catalogue write permission), AN-224 (the RC5 plan-drawer full-form pattern); proposed AN-new-RS2-1 ..
AN-new-RS2-7 (below).

Draft convention: as RS2a (`built` only with a real `path:line` of a reused piece; else `api-need` with its AN;
`plan` = reuse / extend / build).

## Live runs (2026-11-18)

Same script and outputs as RS2a: `scripts/parity/s3-rs/rs2-proto.mjs` parts add, edit, phone;
`scripts/parity/s3-rs/out/rs2-proto-1280-{add,edit}.txt`, `rs2-proto-390-phone.txt`.

### Prototype, observed (live)

- F-1 Create (`rs2-proto-1280-add.txt`): card 880×587 at 200,157 (390: 350×595), z 80, radius 16, padding 0 34px (390:
  0 24px). Title «Yeni işçi kateqoriyası» 17px / 700; farm note «Bu qeyd Quba Bağı bağına yazılacaq — işçilər bağ-bağ
  saxlanır.» 11px / 500 `#64748b`. Fields: «Növ *» select Günəmuzd / Aylıq maaşlı / Sürücü (812×42, value Günəmuzd);
  «Kateqoriya adı *» placeholder «məs. Dəvəçidən gələnlər», maxLength 120; «Günəmuzd qiyməti — kişi (₼/gün) *» «məs. 25»
  inputMode decimal; «Günəmuzd qiyməti — qadın (₼/gün) (istəyə bağlı)» «boşsa kişi qiyməti işlədilir»; «Ödəniş qrafiki
  _» select «Ümumi qrafik (Tənzimləmələr)» / «Hər N gündən bir» / «Həftə günləri». Inputs 812×44, 13.5px, border
  `#e2e8f0`; labels 12.5px / 600 `#334155`, «_» `#dc2626`, «(istəyə bağlı)» 500 `#94a3b8`. Note «Qeyd birbaşa Reyestrə
  yazılır və formada avtomatik seçili olur.» 11.5px `#94a3b8`. «Əlavə et» 91×39 `#cbd5e1` `not-allowed`, «Ləğv et» 88×39.
  Focus stays on the page button «Yeni kateqoriya»; Tab goes to the page search behind the modal.
- F-2 Gate: name «» / «K» / « K » grey; «Ka» + rate «» / «0» / «abc» (filtered to «») grey; «-5» (filtered to «5»),
  «1,5», «12.5», «25» green. rateF «abc» → «».
- F-3 «Hər N gündən bir» adds «Neçə gündən bir *» («məs. 10», decimal) and «İlk ödəniş günü (gg.aa.iiii) (istəyə
  bağlı)» («boşsa bu gün», text); save grey until N > 0: «» / «0» / «abc» grey; «61» green → toast «‹Neçə gündən bir›
  1–60 arası olmalıdır.» with the success glyph ✓, modal stays; «1,5» green → saved as «hər 1 gündən bir ·
  18.11.2026-dən» (`parseInt`). Start «1.12.2026» and «2026-12-01» → toast «İlk ödəniş gününü gg.aa.iiii formatında
  yazın (məs. 18.11.2026).» (✓ glyph), modal stays; «32.13.2026» is accepted and stored as `2026-13-32`, row «hər 10
  gündən bir · 32.13.2026-dən» (`isoOfDmy` checks the shape only, P:8211). Empty start = today.
- F-4 «Həftə günləri» adds «Hansı günlər (istəyə bağlı)» with 7 chips Bazar ertəsi … Bazar (white, `#64748b`, border
  `#e2e8f0`, radius 8, padding 7px 11px, 12px / 600); save green with none, click → toast «Ən azı bir həftə günü
  seçin.» (✓ glyph), modal stays; Bazar ertəsi + Cümə + Bazar → saved, row «həftə: B., B.e, C.», audit «… · ödəniş
  qrafiki: ümumi → həftə: Bazar, B.e., Cümə · Quba Bağı» (two label sets: table short, audit long).
- F-5 Valid create: toast «Yadda saxlanıldı», audit «Reyestr · yaradıldı · — → işçi kateqoriyası: {name} (Günəmuzd ·
  kişi {r} ₼/gün[ · qadın {f} ₼/gün])[ · ödəniş qrafiki: ümumi → …] · Quba Bağı»; the row appended last.
- F-6 Duplicates: exact «Göylərdən», exact «QA-RS2 Həftə», and the staff name «Elnur Məmmədov» → modal closes, nothing
  written, no toast; «göylərdən», «GOYLERDEN» → toast ««Göylərdən» artıq var — mövcud kateqoriya seçildi.» (✓), closes,
  nothing written; «Dəvəçidən-gələnlər» → ««Dəvəçidən gələnlər» artıq var — …».
- F-7 Escape and a click outside keep the add modal open. Double click on «Əlavə et» → one row («QA-RS2 Cüt», 22 / 18),
  and the second click opened the detail of «Budama ustası» under the closed modal.
- F-8 «Növ» «Aylıq maaşlı» switches the fields to Ad (məs. Elnur) / Soyad / Cinsiyyət / Vəzifə / Aylıq maaş / Ödəniş
  günləri / İşə giriş tarixi (date); «Sürücü» to Ad / Soyad / Cinsiyyət / Ödəniş rejimi «Günəmuzd (₼/gün)» / «məs. 40»;
  the title stays «Yeni işçi kateqoriyası».
- F-9 User edit (`rs2-proto-1280-edit.txt`): «Redaktə — işçi kateqoriyası» 880×551, no «Növ», prefilled name / 25 / 20 /
  schedule, the edit note, «Yadda saxla», «Sil», «Ləğv et». Unchanged save → toast «Dəvəçidən gələnlər yeniləndi»,
  audit «Reyestr · redaktə edildi · işçi kateqoriyası: Dəvəçidən gələnlər · Quba Bağı». Rename to «Sefeviler»,
  «sefeviler», «Göylərdən» (base), «Elnur Məmmədov» (staff) → error toast «!» ««{hit}» adlı qeyd artıq var — ad
  dəyişdirilmədi (i/ı, ə/e, boşluq fərqi eyni ad sayılır).», modal stays. Sefeviler prefill «Hər N gündən bir», N «5»,
  start «02.10.2026»; → «Həftə günləri» + Cümə → «Sefeviler yeniləndi», row «həftə: C.», audit «… işçi kateqoriyası ·
  ödəniş qrafiki: hər 5 gündən bir · 02.10.2026-dən → həftə: Cümə: Sefeviler · Quba Bağı».
- F-10 Base edit Göylərdən: 880×542 (390 Həmyəlidən 350×641), title «Redaktə — işçi kateqoriyası», no name field, lock
  box «Göylərdən — baza qeydidir: AD dəyişmir (tarixçə və balans ada bağlıdır) — qalan sahələr redaktə olunur,
  dəyişikliklər bu qeydin üstünə yazılır. Boş buraxılan sahədə baza dəyəri qalır.» (12px `#475569`, name 700), fields
  30 / 25 / schedule, buttons «Yadda saxla», «Ləğv et» (no «Sil»). Kişi emptied → «Yadda saxla» grey (the required
  rate blocks «boş buraxılan sahədə baza dəyəri qalır»). 32 / 28 → toast «Qiymət yeniləndi», audit «Reyestr · redaktə ·
  Göylərdən · kişi 30 → 32 · qadın 25 → 28 ₼/gün» (action «redaktə», no orchard), row 32 / 28; the override is global
  (`userRegWorkerEdits`), the detail still says «30 ₼/gün» / «kişi qiyməti işlədilir».

### App today

- No registry form for worker categories; the categories are read only (`src/mocks/handlers/fieldWork.ts:1012-1020`,
  `src/features/field-work/schemas.ts:48-56`), with no schedule field anywhere in the app.
- The plan drawer crew picker `src/features/field-work/components/PlanDrawer.tsx:836-845` passes `add={{ fullLabel:
t('fieldWork.plan.addCategory') }}` without `onFull`, so `src/shared/ui/SearchSelect.tsx:89` renders the row
  disabled «Tezliklə» (text `src/shared/i18n/locales/az.json:1801` «+ Yeni işçi/kateqoriya əlavə et… (tam forma)»).
- Reusable: `CatalogFormModal.tsx:26` (frame, «Sil» `:58-63`), the RC5 pattern of a registry form opened from a
  field-work drawer (`PlanDrawer.tsx` + `src/features/registry/components/TaskTypeFormDialog.tsx`, Q251 a), the RC4
  base-edit pattern (`baseEdit`, `src/features/registry/types.ts:139`, `VarietyFormDialog.tsx`).

## Elements

| id    | element                                                                                                                                                                                         | prototype                   | status   | ref                                                      | plan                                                                                                                                                                                                        |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | -------- | -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| WF-1  | Primary «Yeni kateqoriya» → «Yeni işçi kateqoriyası» with «Növ» Günəmuzd                                                                                                                        | P:16758, P:16352, P:16364   | api-need | AN-new-RS2-3                                             | build: `WorkerCategoryFormDialog` as the tab `Form` (types.ts:188) inside CatalogFormModal.tsx:26                                                                                                           |
| WF-2  | Farm note «Bu qeyd {orchard} bağına yazılacaq — işçilər bağ-bağ saxlanır.» (11px / 500 `#64748b`)                                                                                               | P:16899                     | api-need | AN-new-RS2-3                                             | build: one shared note with RS1b (the active orchard; «Bütün bağlar» has no «+», Q200)                                                                                                                      |
| WF-3  | «Növ *» Günəmuzd / Aylıq maaşlı / Sürücü, create only; the other two switch to the named-staff form (F-8)                                                                                       | P:16367, P:16373-16384      | api-need | AN-new-RS2-3                                             | build per RSQ-RS2-9 (with RS1b; Q307 source: kind fixed on edit, 3.10-registry.md:77; no category kind for the Mühasib, :52)                                                                                |
| WF-4  | «Kateqoriya adı *» «məs. Dəvəçidən gələnlər», maxLength 120, ≥ 2 trimmed; not on a base edit                                                                                                    | P:16368, P:16430            | api-need | AN-new-RS2-3                                             | build                                                                                                                                                                                                       |
| WF-5  | «Günəmuzd qiyməti — kişi (₼/gün) *» «məs. 25», number > 0; input keeps digits . ,                                                                                                               | P:16368, P:16423, P:16429   | api-need | AN-new-RS2-3                                             | build: money input (qepik), «1,5» and «12.5» accepted, «-5» not (the prototype strips the «-»)                                                                                                              |
| WF-6  | «Günəmuzd qiyməti — qadın (₼/gün) (istəyə bağlı)» «boşsa kişi qiyməti işlədilir»                                                                                                                | P:16368                     | api-need | AN-new-RS2-3                                             | build                                                                                                                                                                                                       |
| WF-7  | «Ödəniş qrafiki *» Ümumi qrafik (Tənzimləmələr) / Hər N gündən bir / Həftə günləri                                                                                                              | P:16370                     | api-need | AN-new-RS2-2                                             | build                                                                                                                                                                                                       |
| WF-8  | «Neçə gündən bir *» «məs. 10», 1..60 at save, else «‹Neçə gündən bir› 1–60 arası olmalıdır.»                                                                                                    | P:16371, P:7816             | api-need | AN-new-RS2-2                                             | build: whole number 1..60 as a field error (RSQ-RS2-5, Q215)                                                                                                                                                |
| WF-9  | «İlk ödəniş günü (gg.aa.iiii) (istəyə bağlı)» «boşsa bu gün»; a non-`DD.MM.YYYY` value → «İlk ödəniş gününü gg.aa.iiii formatında yazın (məs. {today}).»                                        | P:16371, P:7816, P:8211     | api-need | AN-new-RS2-2                                             | build: a real date (RSQ-RS2-4)                                                                                                                                                                              |
| WF-10 | «Hansı günlər (istəyə bağlı)»: 7 chips Bazar ertəsi … Bazar (multi, on `#16a34a` / `#f0fdf4` / `#15803d`); none → «Ən azı bir həftə günü seçin.»                                                | P:16372, P:7817, P:4244     | api-need | AN-new-RS2-2                                             | build: required with a «*» (RSQ-RS2-6)                                                                                                                                                                      |
| WF-11 | Save gate: name ≥ 2, rate > 0, N > 0 when shown; selects and days pass; grey `#cbd5e1` `not-allowed` / green                                                                                    | P:16424-16432               | built    | src/features/registry/components/CatalogFormModal.tsx:26 | reuse the frame's save button; the gate in the form                                                                                                                                                         |
| WF-12 | Schedule save-time checks are success-style toasts, modal stays                                                                                                                                 | P:16552, P:7816-7817        | api-need | AN-new-RS2-2                                             | field errors under the field (Q215 / Q248, pending)                                                                                                                                                         |
| WF-13 | Create: row `{name, rate, rateF when > 0, monthly:false}` + schedule `{m:'n', n, start}` / `{m:'w', days}` for this orchard; toast «Yadda saxlanıldı»; audit F-5                                | P:16553, P:7814-7824        | api-need | AN-new-RS2-3                                             | build: POST; toast «Yadda saxlanıldı» (Q203 a); audit by the backend (AN-new-RS2-6)                                                                                                                         |
| WF-14 | Duplicate (`_nrmNm`) against active categories AND the orchard's named staff: exact spelling → silent close; other spelling → «‹{x}› artıq var — mövcud kateqoriya seçildi.», closes            | P:16553-16554, P:8170       | api-need | AN-new-RS2-3                                             | 409 field error, modal open (Q207 / Q246, pending); staff names in the rule per RSQ-RS2-7 (Q318: the backend key is per catalogue, 422 `3.10.5-unique`, 3.10-registry.md:93; the staff part is an API need) |
| WF-15 | Create in «Bütün bağlar»: stopped by «Əvvəl bağ seçin — kataloqlar bağa məxsusdur …» (the tab's «+» toasts first)                                                                               | P:16522-16523, P:16626      | built    | src/features/registry/components/CatalogView.tsx:66      | reuse: no «+» in «Bütün bağlar» (Q200, pending)                                                                                                                                                             |
| WF-16 | Edit (user): «Redaktə — işçi kateqoriyası», no «Növ», prefill name / rates / schedule (`_psPrefill`), edit note, «Sil» from the pencil                                                          | P:9718, P:7811-7813, P:4255 | api-need | AN-new-RS2-4                                             | build: PATCH; frame edit note and «Sil» (CatalogFormModal.tsx:58)                                                                                                                                           |
| WF-17 | Edit save: rename clash (exact or `_nrmNm`, categories and staff) → error toast ««{hit}» adlı qeyd artıq var — ad dəyişdirilmədi (…)», modal stays                                              | P:16452                     | api-need | AN-new-RS2-4                                             | 409 field error (Q215 a)                                                                                                                                                                                    |
| WF-18 | Edit save ok: rename, rates, schedule moved / replaced; toast «{name} yeniləndi»; audit «işçi kateqoriyası[ · ödəniş qrafiki: {old} → {new}]: {old}[ → {new}] · {orchard}»                      | P:16494, P:7819-7824        | api-need | AN-new-RS2-4                                             | build                                                                                                                                                                                                       |
| WF-19 | Edit unchanged → saves anyway, toast «{name} yeniləndi», audit row                                                                                                                              | P:16494                     | api-need | AN-new-RS2-4                                             | send nothing when unchanged, close (frame rule of RC1 edits)                                                                                                                                                |
| WF-20 | Base edit: no name, lock box «{name} — baza qeydidir: AD dəyişmir … Boş buraxılan sahədə baza dəyəri qalır.», rates + schedule, no «Sil»                                                        | P:9718, P:4234, P:17137     | api-need | AN-new-RS2-4                                             | reuse the RC4 base-edit pattern (types.ts:139); lock box text verbatim (Q313 / Q314 source: no base day-labour rows in the backend, OWNER-QERARLAR.md:500; no backend case)                                 |
| WF-21 | Base edit save: global override `userRegWorkerEdits[name]`, schedule per orchard; toast «Qiymət yeniləndi»; audit action «redaktə» «{name}[ · qrafik] · kişi {o} → {n} · qadın {o} → {n} ₼/gün» | P:16492-16493               | api-need | AN-new-RS2-4                                             | per RSQ-RS2-2 (this orchard's row; Q313, source answer: per-orchard rows only)                                                                                                                              |
| WF-22 | Base edit with the rate emptied: save grey (the lock text says a blank field keeps the base value)                                                                                              | P:16429, P:4234             | api-need | AN-new-RS2-4                                             | per RSQ-RS2-2 (rate required; the text stays verbatim; Q313: no base rows in the backend)                                                                                                                   |
| WF-23 | Escape / outside click keep the modal open                                                                                                                                                      | P:4228                      | built    | src/features/registry/components/CatalogFormModal.tsx:26 | frame: RC1 (close on Escape: RC1 I-29 residual)                                                                                                                                                             |
| WF-24 | Double click on «Əlavə et» / «Yadda saxla»: one write, the second click falls through                                                                                                           | P:16435                     | built    | src/features/registry/components/CatalogFormModal.tsx:26 | reuse the busy + in-flight guard (request-buttons rule)                                                                                                                                                     |
| WF-25 | Plan drawer crew picker «+ Yeni işçi/kateqoriya əlavə et… (tam forma)» opens this form (`wi`); the saved (or the duplicate's existing) name goes into the line with its rate                    | P:14001, P:14026, P:16555   | api-need | AN-new-RS2-3                                             | wire `onFull` in PlanDrawer.tsx:844 to WF-1 (RSQ-RS2-8; roles Q277); remove the «Tezliklə» state                                                                                                            |

## Behaviour table

| row   | input / action                                                            | prototype result                                                                                | P:line               |
| ----- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | -------------------- |
| BF-1  | open «Yeni kateqoriya»                                                    | live: «Növ» Günəmuzd, 4 fields + schedule «Ümumi», save grey                                    | P:16364-16370        |
| BF-2  | focus after open, Tab                                                     | live: focus stays on the page button; Tab goes to the page search behind                        | P:4228               |
| BF-3  | name «» / «K» / « K » / «Ka»                                              | live: grey / grey / grey / green with a rate                                                    | P:16430              |
| BF-4  | rate «» / «0» / «abc»                                                     | live: grey («abc» filtered to «»)                                                               | P:16423, P:16429     |
| BF-5  | rate «-5» / «1,5» / «12.5»                                                | live: «5» green / green / green                                                                 | P:16423              |
| BF-6  | rateF «abc» / empty                                                       | live: «» / optional, «kişi qiyməti» in the table                                                | P:16423, P:9775      |
| BF-7  | schedule «Hər N…», N «» / «0» / «abc»                                     | live: save grey                                                                                 | P:16429              |
| BF-8  | N «61»                                                                    | live: green; save → toast «‹Neçə gündən bir› 1–60 arası olmalıdır.» (✓), stays                  | P:7816               |
| BF-9  | N «1,5»                                                                   | live: saved as N 1                                                                              | P:7816               |
| BF-10 | start «1.12.2026» / «2026-12-01»                                          | live: toast «İlk ödəniş gününü gg.aa.iiii formatında yazın (məs. 18.11.2026).», stays           | P:7816, P:8211       |
| BF-11 | start «32.13.2026»                                                        | live: saved, row «… · 32.13.2026-dən», stored `2026-13-32`                                      | P:8211               |
| BF-12 | start empty                                                               | live: today («18.11.2026-dən»)                                                                  | P:7816               |
| BF-13 | «Həftə günləri», no day, save                                             | live: green; toast «Ən azı bir həftə günü seçin.», stays                                        | P:7817               |
| BF-14 | days B.e + Cümə + Bazar                                                   | live: row «həftə: B., B.e, C.» (sorted 0..6); audit long labels                                 | P:7809, P:7817-7819  |
| BF-15 | schedule back to «Ümumi» on edit                                          | code: the stored schedule is removed, audit «→ ümumi»                                           | P:7818-7821          |
| BF-16 | create «Göylərdən» (exact, base)                                          | live: silent close, nothing written                                                             | P:16553-16554        |
| BF-17 | create «göylərdən» / «GOYLERDEN» / «Dəvəçidən-gələnlər»                   | live: «‹existing› artıq var — mövcud kateqoriya seçildi.» (✓), closes, nothing written          | P:16554, P:7747      |
| BF-18 | create «Elnur Məmmədov» (a staff name of the orchard)                     | live: silent close, nothing written                                                             | P:16553, P:8170      |
| BF-19 | create a name of a switched-off category                                  | code: `regWorkers` leaves off rows out, so a second row with the same name is written           | P:8165, P:16553      |
| BF-20 | Escape / outside click on the add modal                                   | live: stays open                                                                                | P:4228               |
| BF-21 | double click «Əlavə et»                                                   | live: one row; the second click opens the detail under it                                       | P:16435              |
| BF-22 | «Növ» → «Aylıq maaşlı» / «Sürücü» / back                                  | live: the staff fields (RS1b) / driver fields / the category fields; title unchanged            | P:16364-16384        |
| BF-23 | edit unchanged, save                                                      | live: «{n} yeniləndi», audit row                                                                | P:16494              |
| BF-24 | edit rename to «Sefeviler» / «sefeviler» / «Göylərdən» / «Elnur Məmmədov» | live: error toast «… adlı qeyd artıq var — ad dəyişdirilmədi …», stays                          | P:16452              |
| BF-25 | edit schedule N → weekdays (Cümə)                                         | live: «həftə: C.», audit diff                                                                   | P:16491, P:7819-7824 |
| BF-26 | base edit, kişi emptied                                                   | live: save grey                                                                                 | P:16429              |
| BF-27 | base edit 32 / 28                                                         | live: «Qiymət yeniləndi», audit «redaktə», row 32 / 28, override global                         | P:16492-16493        |
| BF-28 | base edit, then another orchard that shows the base row                   | code: the same override (global `userRegWorkerEdits`), the schedule stays per orchard           | P:8162-8163, P:16492 |
| BF-29 | edit in «Bütün bağlar»                                                    | live: opens, farm note Quba Bağı, save writes («Sefeviler yeniləndi»)                           | P:9718, P:16494      |
| BF-30 | plan drawer «+ Yeni işçi/kateqoriya…» → save a new category               | code: new row + the line's `who` and rate set; a duplicate puts the existing name into the line | P:16555              |
| BF-31 | plan drawer full form → «Növ» Aylıq maaşlı → save a person                | code: the person is written and the line becomes `who: full name, monthly:true`                 | P:16547              |
| BF-32 | failed request on save                                                    | n-a in the prototype; app: modal open, error toast, button re-enabled                           | —                    |
| BF-33 | 390                                                                       | live: add 350×595 (weekdays 350×735), base edit 350×641                                         | P:4229               |

## Readers

Same list as RS2a «Readers». In addition, a new category must appear at once in the plan drawer crew picker
(`PlanDrawer.tsx:554`) and the attendance day-wage select (`AttendanceDialog.tsx:502`) of that orchard, and a rate change
must change the plan preview's day wage (AN-52 / AN-58: `preview` reads the category rate) while completed lines keep
their stored wage. A schedule change moves the wage debt due dates (AN-103; mock today `finance.ts:442` fixed 7 days).

## Proposed API needs (shared by RS2a and RS2b; to file in `docs/API_NEEDS.md` with the build)

- AN-new-RS2-1 Worker-category registry list (AN-202 shape, extends `workerCategorySchema`): `GET
/v1/worker-categories?farmId` (no farmId = the «Bütün bağlar» merge) rows `{id, farmId, name, kind DAILY|MONTHLY,
payType` (the «Ödəniş tipi» text source: «Günəmuzd», «Ayrı qiymət», «Aylıq maaşlı», RSQ-RS2-10; Q320 b: no «Ayrı
  qiymət» in the backend, 3.10-registry.md:28)`, rate, rateFemale
(qepik, masked for roles without money read), systemKey|null, active, updatedAt, schedule}`; which base rows an orchard
  gets is the backend's (RSQ-RS2-1).
- AN-new-RS2-2 Pay schedule per category and orchard: `schedule {mode GENERAL|EVERY_N|WEEKDAYS, everyDays 1..60,
startDate ISO, weekdays [0..6]}`; 422 per field; feeds the wage due dates of AN-103 and the cycle chip of Kassa &
  Balanslar.
- AN-new-RS2-3 Create `POST /v1/worker-categories {farmId, name, rate, rateFemale?, schedule}`; 409 `DUPLICATE` (AN-206
  shape) with the existing name, against the orchard's categories (active and inactive) and its named staff
  (RSQ-RS2-7); the plan drawer uses the same call.
- AN-new-RS2-4 Edit `PATCH /v1/worker-categories/{id} {updatedAt, name? (user rows only), rate?, rateFemale?, schedule?}`
  (409 STALE_UPDATE, 409 DUPLICATE on a rename); a base row's rates per orchard (RSQ-RS2-2).
- AN-new-RS2-5 Usage and delete (AN-204 / AN-205 shape + the AN-4 balance): `GET
/v1/worker-categories/{id}/delete-impact` → `{linkedCount (non-cancelled work lines with the category in a crew),
balance (signed qepik wage balance of the category, all orchards), blocked}`; the detail `usage {entryCount, balance}`;
  `DELETE` user rows only (422 for base rows and a non-zero balance).
- AN-new-RS2-6 Audit by the backend (AN-209 style): create «— → işçi kateqoriyası: {name} (Günəmuzd · kişi {r} ₼/gün[ ·
  qadın {f} ₼/gün])[ · ödəniş qrafiki: ümumi → {new}] · {orchard}», edit «işçi kateqoriyası[ · ödəniş qrafiki: {o} →
  {n}]: {old}[ → {new}] · {orchard}», base «redaktə» «{name} · kişi {o} → {n} · qadın {o} → {n} ₼/gün», switch, delete
  with the snapshot.
- AN-new-RS2-7 Readers: a write invalidates `fieldWorkKeys.catalogue(farmId,'worker-categories')`; the lookups keep
  inactive rows by id for old lines (`useFieldWorkLookups.ts:47`) and list active DAILY rows in pickers (`:56`).

## Mock seed needs (MSW)

- S-1 Base rows with `systemKey` (Həmyəlidən gələnlər, Qonaqkənddən, Göylərdən, Alətli işçi «Ayrı qiymət») per RSQ-RS2-1.
  Source check (Q312): the backend seeds no day-labour category (`OWNER-QERARLAR.md:500`); a mock true to the backend
  gives user rows only.
- S-2 User rows on f1: one with `EVERY_N` (Sefeviler-like), one with `WEEKDAYS`, one without rateFemale, one used by
  work lines (warn delete), one with a wage balance (blocked delete), one inactive; f2 user rows only.
- S-3 A named staff member on f1 whose name is tried as a category (duplicate rule).
- S-4 Roles: `muhasib@`, `baxis@` read; `operator@` plans (crew picker full form, Q277); «Bütün bağlar» `teskilat@`.

## Open questions (for the group question file `docs/questions/registry-staff-settings-rs.md`)

- RSQ-RS2-1 Base categories per orchard. Prototype: the 4 base rows show only on Quba Bağı (the seed owner) and on an
  orchard whose lines used them (P:8166-8168; live W-4: Şamaxı Bağı 0 rows, QA-SEZON only its 7 user rows); the app
  mock gives the 4 base rows to every orchard (`src/mocks/fieldWork.ts:117`). Choices: a) the tab shows exactly what
  `GET /v1/worker-categories?farmId` returns; `systemKey` rows are «baza qeydi»; which orchards get base rows is the
  backend's start data; b) the frontend repeats the prototype rule (f1 or used). Default a. Recommendation a: same as
  Q217 (pending): data comes from the backend; a frontend rule on top of it would clash with the backend's own seed.
  Source check 2026-11-18 (Q312): source answer a: day-labour categories are customer data, the backend seeds none
  (`OWNER-QERARLAR.md:500`, 3.10-registry.md:39); the app mock's 4 base rows per orchard do not match the backend.
- RSQ-RS2-2 Base category rates: scope and the detail. Prototype: the base edit writes one global override for every
  orchard (`userRegWorkerEdits`, P:16492), the schedule per orchard; the detail keeps the seed values («30 ₼/gün»,
  «kişi qiyməti işlədilir») after the override while the table shows 32 / 28 (live F-10, `rs2-proto-1280-edit.txt`).
  Choices: a) each orchard's base row has its own rates (the edit changes this orchard only; catalogues are per orchard,
  P:7645), the detail shows the row's current rates; b) one rate for all orchards, the detail fixed to show it; c) as
  the prototype. Default a. Recommendation a: every other catalogue is per orchard (AN-202 rows carry `farmId`); a
  global write from one orchard changes another orchard's day wage unseen; a detail that disagrees with its own table
  row is a bug either way.
  Source check 2026-11-18 (Q313): source answer a: every backend row is the orchard's own (no base day-labour rows,
  `OWNER-QERARLAR.md:500`; per-orchard catalogues, 3.10-registry.md:24, `sources/wiki/Decisions.md:89`).
- RSQ-RS2-3 «Redaktə et» in a base row's detail. Prototype: the row has a pencil, the detail of the same base row has no
  buttons and says base editing is tied to «təmiz başlanğıc» (P:9921-9924, live W-5). Choices: a) the detail has
  «Redaktə et» like the RC4 varieties (frame `baseEdit`, `src/features/registry/types.ts:136-139`), the hint keeps
  only the true part; b) as the prototype. Default a. Recommendation a: one pattern across tabs (Sortlar already does
  this); a hint that contradicts the pencil next to it misleads.
  Source check 2026-11-18 (Q314): source answer a: no base day-labour rows in the backend, so every detail has
  «Redaktə et» and the «təmiz başlanğıc» hint never shows.
- RSQ-RS2-4 Start date of «Hər N gündən bir». Prototype: free text «gg.aa.iiii»; «1.12.2026» and «2026-12-01» refused,
  «32.13.2026» accepted and stored `2026-13-32` (P:8211; live F-3). Choices: a) a date picker (the app's date field),
  empty = today, an impossible date cannot be entered; b) the text field with a real calendar check; c) as the
  prototype. Default a. Recommendation a: the app already uses date fields everywhere (no typed format to learn), and a
  stored impossible date breaks the wage due dates (AN-103).
- RSQ-RS2-5 «Neçə gündən bir» decimals. Prototype: «1,5» is saved as every 1 day (`parseInt`, live F-3). Choices: a)
  whole number 1..60, «1,5» is a field error; b) as the prototype. Default a. Recommendation a: a silently changed
  number changes the pay cycle; the backend should refuse it anyway (AN-new-RS2-2).
- RSQ-RS2-6 «Hansı günlər (istəyə bağlı)» is labelled optional but the save refuses no day (toast «Ən azı bir həftə
  günü seçin.», live F-4). Choices: a) label with «*», save grey until a day is picked; b) as the prototype. Default a.
  Recommendation a: the label must tell the truth; a grey save matches every other required field.
- RSQ-RS2-7 Category names vs named staff. Prototype: the duplicate and rename checks include the orchard's named staff
  («Elnur Məmmədov» refused, live F-6, F-9), because the crew picker lists both in one list (live W-7, P:8170).
  Choices: a) keep it: one name space per orchard for categories and staff (409 with the existing name); b) categories
  only. Default a. Recommendation a: two crew options with the same name in one picker cannot be told apart; the
  backend needs the rule because the name is what the picker shows.
  Source check 2026-11-18 (Q318): the backend key is per catalogue (3.10-registry.md:93, 422 `3.10.5-unique`); the
  check against staff names is not a backend rule today (API need if the owner picks a; b is the backend rule).
  Recommendation a kept (prototype rule P:8170).
- RSQ-RS2-8 The plan drawer «+ Yeni işçi/kateqoriya əlavə et… (tam forma)» (P:14001, today «Tezliklə»,
  `PlanDrawer.tsx:844`). Choices: a) wired in RS2b to this form; a saved (or the duplicate's existing) category goes into
  the line with its rate, a named person (via «Növ») goes in as a monthly line; b) later. Default a. Recommendation a:
  same as Q251 (RC5 task form): the form exists then, no new «tezliklə». Who may use it from the drawer (Operator
  plans but has no Registry): same answer as Q277 (pending).
  Source check 2026-11-18 (Q319): the add row opening the form in context is in the source (3.10-registry.md:115); the
  timing is an open choice.
- RSQ-RS2-9 «Növ» in the category form. Prototype: «Yeni kateqoriya» and the plan drawer full form start on Günəmuzd
  and can switch to «Aylıq maaşlı» / «Sürücü», saving a named person instead of a category, under the title «Yeni işçi
  kateqoriyası» (live F-8). Choices: a) keep «Növ» in both entries, the title follows the kind («Yeni işçi kateqoriyası»
  / «Yeni işçi»); b) keep «Növ», title verbatim; c) no «Növ» on this tab (people only from «İşçilər»), keep it in the
  plan drawer. Default a. Recommendation a: the crew picker lists categories and people together, so its full form
  must make both; a title that says «kateqoriya» over a person form misleads (the staff form is RS1b).
  Source check 2026-11-18 (Q307): a kept; the kind is fixed on edit (3.10-registry.md:77) and the Mühasib writes
  persons, not categories (3.10-registry.md:50, :52).
- RSQ-RS2-10 «Ödəniş tipi» «Ayrı qiymət». Prototype: the base «Alətli işçi» shows «Ayrı qiymət» (seed text P:7122);
  every other row «Günəmuzd»; the app's category `kind` has only DAILY / MONTHLY (`schemas.ts:52`). Choices: a) the
  backend returns the pay type text source (a third value for «Ayrı qiymət»); b) every day-wage row says «Günəmuzd».
  Default a. Recommendation a: prototype text verbatim; the backend owns the seed (AN-new-RS2-1).
  Source check 2026-11-18 (Q320): CHANGED to b, default b: «Ayrı qiymət» is a display artefact, not in the schema
  (3.10-registry.md:28, :137), and the backend seeds no «Alətli işçi» row (`OWNER-QERARLAR.md:500`).
- RSQ-RS2-11 The banner names «**İşçilər** tabı» in bold text (P:2703). Choices: a) verbatim bold text; b) a link to the
  İşçilər tab. Default a. Recommendation a: prototype text verbatim; the sidebar item is one click away.

Mapped onto pending group RC questions (not asked again): «Bütün bağlar» writes = Q200; duplicate shown as a field
error with the modal open = Q207 / Q246 / Q215; refusal toasts with the success glyph = Q248; a used category delete =
Q276; registry import / export of this tab = Q250 / Q233; new-row toast text = Q203; who writes the catalogue = Q201;
drawer add by a role without Registry = Q277; phone card switch = Q271.

## Not verified live

- The plan drawer full form itself (BF-30, BF-31): the crew picker list was seen with the row, the form opened from it
  and its hand-over into the line were not driven (code P:14001, P:16547, P:16555).
- Creating the name of a switched-off category (BF-19): code only.
- Changing a schedule back to «Ümumi» (BF-15) and the rename of a category that has a schedule (key move, P:7819):
  code only.
- The base-edit override on another orchard that shows the base row (BF-28): code only.
- Escape / outside click on the edit and base-edit modals (the add modal was seen; same markup P:4228).
- A user row with `monthly:true` (the form never writes one, P:16553).

## Build (2026-11-19, commit 17273f7; gate pending)

Built on the «Tövsiyəm» line of owner Q307 a (with its source conditions: «Növ» on a create only, 3.10-registry.md:77;
no «Günəmuzd» for the Accountant, :52), Q312 .. Q314 a (source answers: no base rows, so the base edit rows are n-a),
Q315 a, Q316 a, Q317 a, Q318 a (AN-255), Q319 a (with Q277 b for the drawer roles). Duplicates and rename clashes are
the frame's field error with the modal open (Q207 / Q246 / Q215 mapping), except the plan drawer, where an existing live
category goes into the line with «‹x› artıq var — mövcud kateqoriya seçildi.» (P:16555, Q319 a). An edit saves even
unchanged and toasts «{name} yeniləndi» (P:16494, as the staff and task forms), not the draft's «send nothing».
Status per row:

| row   | status                 | ref                                                                                                        |
| ----- | ---------------------- | ---------------------------------------------------------------------------------------------------------- |
| WF-1  | built                  | `src/features/registry/components/WorkerForms.tsx` `WorkersTabForm` → `NewWorkerDialog` (DAILY)            |
| WF-2  | built                  | `WorkerCategoryFormDialog.tsx` farm note                                                                   |
| WF-3  | built (Q307 a)         | `NewWorkerDialog` switches category / staff form; `StaffFormDialog` `onDaily` (staff tab too)              |
| WF-4  | built                  | name ≥ 2, maxLength 120                                                                                    |
| WF-5  | built                  | money input, «-5» → «5», «1,5» / «12.5» accepted                                                           |
| WF-6  | built                  | optional, > 0 when typed                                                                                   |
| WF-7  | built                  | schedule select (AN-254)                                                                                   |
| WF-8  | built (Q316 a)         | whole 1..60, field error «Neçə gündən bir» 1–60 arası tam ədəd olmalıdır., save grey                       |
| WF-9  | built (Q315 a)         | date input, hint «boşsa bu gün», empty = today (backend)                                                   |
| WF-10 | built (Q317 a)         | chips with «*», save grey until one                                                                        |
| WF-11 | built                  | frame save gate                                                                                            |
| WF-12 | built (Q316 a, Q317 a) | no save-time toasts: field error and grey save                                                             |
| WF-13 | built                  | POST, «Yadda saxlanıldı»; audit AN-257                                                                     |
| WF-14 | built (Q318 a)         | 422 `3.10.5-unique` against live categories and persons → field error                                      |
| WF-15 | built (Q200 a)         | no «+» in «Bütün bağlar»                                                                                   |
| WF-16 | built                  | edit prefill, no «Növ», «Sil» from the pencil                                                              |
| WF-17 | built (Q318 a)         | rename clash → field error                                                                                 |
| WF-18 | built                  | PATCH, «{name} yeniləndi»; audit AN-257                                                                    |
| WF-19 | built                  | unchanged save still saves and toasts (P:16494)                                                            |
| WF-20 | n-a (Q312 .. Q314 a)   | no base day-labour row in the backend (OWNER-QERARLAR.md:500)                                              |
| WF-21 | n-a (Q313 a)           | same                                                                                                       |
| WF-22 | n-a (Q313 a)           | same                                                                                                       |
| WF-23 | built (frame)          | Escape / outside click: RC1 residual I-29                                                                  |
| WF-24 | built                  | frame `useInFlight` busy save (one POST on a double click)                                                 |
| WF-25 | built (Q319 a, Q277 b) | `PlanDrawer.tsx` `crewFormLine` → `NewWorkerDialog`; Owner / Manager only; a person via «Növ» → named line |

Counts: 22 built, 3 n-a. Tests `src/test/registryWorkersRs2b.test.tsx` 18 (seen red: «Unable to find role="dialog" and
name "Yeni işçi kateqoriyası"» / «… "Redaktə — işçi kateqoriyası"», the staff «Növ» list «expected [ 'Aylıq maaşlı',
'Sürücü' ] to deeply equal [ Array(3) ]», the drawer «Unable to find role="button" and name "+ Yeni işçi/kateqoriya əlavə
et… (tam forma)"», the Operator «expected <span class="sr-only"></span> to be null» (the disabled «Tezliklə» row), the
mock «expected [ 500, undefined ] to deeply equal [ 422, 'startDate' ]» (an impossible day threw: fixed); the rights
test was green from RS2a); live `scripts/parity/s3-rs/rs2b-app.mjs` (`out/rs2b-app-{1280,390}.txt`). Differences left:
the start day is a date picker (Q315 a), N errors and the weekday rule are field errors / grey save (Q316 a, Q317 a);
duplicates are field errors, not a toast and close (Q207 / Q246); a person name taken from the plan drawer is a field
error (Q351).

## Gate BG1b round 1 fixes (behaviour rows, 2026-12-01)

| row                    | input / action                                                                         | expected (source)                                                                                                                                                                                                                                                                                                                                                                                          | P:line                                    |
| ---------------------- | -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| W-G14 (gate BG1b G-14) | men's rate «12.», «,5»; women's rate «12.», «,5», «0»; then save men «12.» + women «0» | prototype `nn` reads «12.» as 12 and «,5» as 0,5; the gate checks only the required fields and the write keeps `rtF>0`: «Əlavə et» green for each; the save sends `rate 1200`, `rateFemale null` (no women's rate). Men «0» / «0,0» / empty stay grey (required > 0). Test `registryWorkersRs2b` «BG1b G-14»; live rerun of the gate's `B-form-app.mjs … add` → `fix-r1/out/B-form-app-{1280,390}-add.txt` | P:8379-8382, P:16424-16430, P:16551-16553 |

## Gate BG1b round 2 fix (behaviour row, 2026-12-02)

| row                    | input / action                                                                               | expected (source)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | P:line                                    |
| ---------------------- | -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| W-G59 (gate BG1b G-59) | men 25 + women «.», «,», «..», «12.»; save; edit the «.» row, women «.» again, «Yadda saxla» | the women's rate is optional and never blocks the save (P:16428 `if(!f[2]…) return true`); `nn` reads «.», «,», «..» as 0, so nothing is stored for women (P:16553 `rtF>0`). Prototype live 1280 / 390 (`scripts/parity/gates/closeout/bg1b/out/g59-proto-*.txt`): «Əlavə et» green, «Yadda saxlanıldı», stored `{rate:25}` without `rateF`; «12.» stores `rateF 12`. App: «Əlavə et» enabled, POST `rate 2500, rateFemale null`, row «kişi qiyməti»; «12.» → `rateFemale 1200`; the edit sends PATCH `rateFemale null` (1280). Test `registryWorkersRs2b` «BG1b G-59»; live `g59-app-{1280,390}.txt` | P:8379-8382, P:16424-16430, P:16551-16553 |
