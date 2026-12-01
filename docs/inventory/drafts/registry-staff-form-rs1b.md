# Inventory: registry «İşçilər» worker form, staff variant (create, edit, leave date, duplicates) and the entries from other modules: salary card and salary dialog (audit F-15), person pickers (audit D-9) (group RS, slice RS1b, audit AR-02 part 2)

Status: draft (2026-11-19: built on the «Tövsiyəm» lines in f478ced, answers pending, group gate pending; kept in
drafts/ like the RC inventories, `npm run guards` reads only finished inventories)
Scope: group RS (registry part 2), slice RS1b: the worker form `catAdd {kind:'worker'}` in its named-staff variant
(«Aylıq maaşlı», «Sürücü» with three pay modes), create and edit with every field rule, the save checks, the
duplicate rule, the leave date, and the cascade rows that open this form from other modules and are «Tezliklə» in the
app today: audit F-15 (`docs/AUDIT_2026-11-03.md:337`: Maliyyə › Məsrəf salary card «İşçi əlavə et» and the salary
dialog «+ İşçi əlavə et (aylıq maaşlı)», app `ExpenseCards.tsx`, `SalaryDialog.tsx`) and audit D-9 (`:456`: «+ Yeni
işçi əlavə et… (tam forma)» in the person pickers). The list, detail, switch and delete are slice RS1a
(`docs/inventory/drafts/registry-staff-list-rs1a.md`). The «Günəmuzd» branch of the same form (category: rates, pay
schedule) and the plan drawer «+ Yeni işçi/kateqoriya…» row are slice RS2b
(`docs/inventory/drafts/registry-workers-form-rs2b.md`, rows WF-3, WF-25). The modal frame (title, ×, labels, inputs,
save colours, notes, «Sil» placement) is group RC slice RC1: rows say «frame: RC1».
Prototype: P:4226-4264 (modal frame), P:16360 (title), P:16364-16384 (worker kind fields), P:16399-16403 (`_pdClean`,
`_pdErr`), P:16420-16435 (filters, save gate, buttons), P:16452 (edit duplicate pool), P:16466 (off key move),
P:16484-16489 (edit save), P:16523 (farm stamp stop), P:16540-16550 (create save, hand-over), P:16628 (`openCreate`
staff), P:16899 (farm note), P:9719 (edit prefill); cascade P:1756-1761 (salary card), P:4086-4088 (salary dialog
row), P:8408 (`__newW` guard), P:11342, P:15416 (native person options «+ Yeni işçi əlavə et…»), P:12051-12078 (salary
card state and texts), P:16151, P:16160-16190 (searchable person pickers with `_wOpt`). Every P:line above was re-read in
the 2026-11-03 file on 2026-11-18.
Map: `wiki/prototype/Registry Staff Logic.md` §4 (`:101-161`), «Live checks» (`:190-194`), backend (`:206-213`); frame
`wiki/prototype/Registry Logic.md` §7; `wiki/prototype/Finance Salary Logic.md` for the salary dialog (not re-mapped
here).
Gate: docs/inventory/gates/registry-staff-settings-rs.md (one group gate for RS)
API: AN-63, AN-91, AN-109, AN-116, AN-126, AN-149, AN-206, AN-207, AN-209; backend
`sources/uploads/agri/texniki-hesabat/03-modullar/3.10-registry.md:50` (`POST / PATCH / DELETE /v1/employees`);
proposed AN-new-RS1-1 .. AN-new-RS1-9 (below; shared by RS1a and RS1b; not filed in `docs/API_NEEDS.md` yet).

Draft convention (as the RC drafts at step 1, `a6fdfad`): `built` only where the app already has the piece with a real
`path:line`; every other row is `api-need` with the proposed AN it needs, and the column `plan` says what the slice does
(build / reuse / extend). The guard reads the first five columns only; refs are re-read after the build.

## Live runs (2026-11-18)

Same runs as RS1a (`scripts/parity/s3-rs/rs1-proto.mjs`): parts add, edit, delete, allfarms, handover, drawer, phone;
outputs `scripts/parity/s3-rs/out/rs1-proto-1280-{add,edit,allfarms,handover,drawer}.txt`, `rs1-proto-390-{phone,allfarms}.txt`;
app `out/rs-app-today-{1280,390}.txt`.

### Prototype, observed (live)

- F-L1 Create form from «Yeni işçi» (`rs1-proto-1280-add.txt`): card 880×825 at 200,38 (350×863 at 390), z 80, radius
  16, padding 0 34px (0 24px at 390). Title «Yeni işçi kateqoriyası» 17px / 700; farm note «Bu qeyd Quba Bağı bağına
  yazılacaq — işçilər bağ-bağ saxlanır.» 11px / 500 `#64748b`. Fields: «Növ *» select (Günəmuzd / Aylıq maaşlı /
  Sürücü, value Aylıq maaşlı) 812×42; «Ad *» «məs. Elnur» maxLength 120; «Soyad (istəyə bağlı)» «məs. Məmmədov»;
  «Cinsiyyət *» select Kişi / Qadın (Kişi); «Vəzifə (istəyə bağlı)» «məs. Suvarma operatoru»; «Aylıq maaş (₼) *» «məs.
  800» inputMode decimal; «Ödəniş günləri (ayın günü və ya ≤7 günlük aralıq) _» «məs. 1-8 və ya 5»; «İşə giriş tarixi —
  boş = maaş uçotunun başlanğıc ayından sayılır (istəyə bağlı)» `type=date`; inputs 812×44, 13.5px, border `#e2e8f0`.
  Labels 12.5px / 600 `#334155`, «_» `#dc2626`, «(istəyə bağlı)» 12.5px / 500 `#94a3b8`. Note «Qeyd birbaşa Reyestrə
  yazılır və formada avtomatik seçili olur.»; «Əlavə et» 91×39 `#cbd5e1` not-allowed, «Ləğv et» 88×39.
- F-L2 Focus stays on the page («BODY»); Tab goes to the page button «Yeni işçi» behind the modal. Escape and a click
  outside keep the modal open.
- F-L3 «Növ» Sürücü: card 880×664; no «Vəzifə», no hire date; «Ödəniş rejimi *» (Günəmuzd (₼/gün) / Saatlıq (motor-saat)
  / Aylıq maaş, value Günəmuzd) and «Günəmuzd (₼/gün) — işlədiyi hər gün bir dəfə borc yazılır *» «məs. 40». Saatlıq →
  «Saatlıq tarif (₼/motor-saat) *» «məs. 8»; Aylıq maaş → «Aylıq maaş (₼) *», «Ödəniş günləri *», «İşə giriş tarixi».
  «Günəmuzd» → the category form (title unchanged «Yeni işçi kateqoriyası», «Kateqoriya adı *», the two rates, «Ödəniş
  qrafiki *»; RS2b); back to «Aylıq maaşlı» restores the staff fields (empty).
- F-L4 Gate (salary 800, payday 5): name «», «Q», « Q » grey, «QA» green. Salary (payday 5): «abc» → '' grey; «0» grey;
  «-5» → «5» green; «12.5», «1,5», «800» green. Payday (`_pdClean` and errors, 12px `#b91c1c`): «» no text, grey; «0»,
  «32» «Gün 1 ilə 31 arasında olmalıdır.»; «9-3» «Aralığın sonu əvvəlindən kiçik ola bilməz.»; «1-12», «1-9» «Aralıq ən
  çox 1 həftə ola bilər (məs. 1-8).»; «1-8», «5», «05» ok; «a1–5x» → «1-5» ok; «156-965» → «15-96» «Gün 1 …»; «1-», «-5»
  «Format: gün (5) və ya aralıq (1-8).»; every error keeps the save grey.
- F-L5 Valid create «QA-RS» / «Birinci» / 800 / 1-5 / hire 2026-09-01, double click on «Əlavə et»: one record, toast
  «Yadda saxlanıldı», audit «Reyestr · yaradıldı · — → işçi: QA-RS Birinci · 800 ₼/ay · 1-5 · Quba Bağı · Quba Bağı»
  (orchard twice), row «QA-RS Birinci ¦ — · Kişi · Quba Bağı ¦ 800 ₼/ay ¦ 1-5»; stored `{cins:'Kişi', position:'',
salary:800, payday:'1-5', hiredOn:'2026-09-01', farm:'f1', isDriver:false, payMode:'monthly'}`.
- F-L6 Duplicates: «QA-RS Birinci» again and «qa-rs BIRINCI», «Elnur Memmedov» → modal closes, nothing written, no new
  toast; the day-labour category name «Dəvəçidən gələnlər» and the system user name «Kamran Vəliyev» are saved as new
  staff (not checked).
- F-L7 Daily driver: save grey without the day rate, green at «40»; audit «— → işçi: QA-RS Sürücü · sürücü · 40 ₼/gün
  (günəmuzd) · Quba Bağı · Quba Bağı»; row «Sürücü · Kişi · Quba Bağı ¦ 40 ₼/gün ¦ günəmuzd (iş qeydindən)».
- F-L8 Edit (`rs1-proto-1280-edit.txt`): «Redaktə — işçi kateqoriyası» 880×868 (350×973 at 390), the farm note, no
  «Növ», fields prefilled, «İşdən çıxma tarixi — boş = işləyir (çıxdığı ay maaş siyahısında qalır; ertəsi gündən
  seçimlərdə görünmür) (istəyə bağlı)» added, the amber note «Köhnə qeydlər dəyişdirilmir …», buttons «Yadda saxla»
  117×39, «Sil» 45×39 (pencil entry only), «Ləğv et». A driver's edit (Mirzə): «Ödəniş rejimi» Saatlıq, «Saatlıq tarif»
  2, leave date, no hire date.
- F-L9 Edit saves: unchanged → toast «Elnur Məmmədov yeniləndi», one audit «Reyestr · redaktə edildi · işçi: Elnur
  Məmmədov · Quba Bağı». Bəxtiyar (no gender stored) leave 31.12.2026 → «Bəxtiyar Vahabzadə yeniləndi», audit «… · işçi ·
  işdən çıxma: 31.12.2026: Bəxtiyar Vahabzadə · Quba Bağı», row «Fəhlə · Kişi · Quba Bağı» (the untouched gender select
  wrote «Kişi») and «İşdən çıxır · 31.12.2026», not dimmed. Hire 10.10.2026 + leave 01.10.2026 → error toast «İşdən
  çıxma tarixi işə girişdən əvvəl ola bilməz.», modal stays. Leave 01.11.2026 → «İşdən çıxıb · 01.11.2026», row .5.
  Rename Mirzə Hüseynli → «Elnur Məmmədov» → saved («Elnur Məmmədov yeniləndi»), two «Elnur Məmmədov» rows.
- F-L10 «Bütün bağlar» (`rs1-proto-1280-allfarms.txt`): the form opens with «Bu qeyd Quba Bağı bağına yazılacaq …»;
  «Əlavə et» → error toast «Əvvəl bağ seçin — kataloqlar bağa məxsusdur («Bütün bağlar» yalnız baxışdır).», stays open.
- F-L11 Salary card (`rs1-proto-1280-handover.txt`, Maliyyə › Məsrəf, QA-SEZON-2 without staff): «Aylıq maaşlar»,
  «Aylıq maaşlı işçi hələ yoxdur — «İşçi əlavə et» ilə yaradın; qeydlər Reyestr → İşçilər tabında saxlanır.», button
  «İşçi əlavə et» 103×35, white, border `#e2e8f0`, radius 9, padding 9px 15px, 12.5px / 600 `#334155` → the create form
  with «Bu qeyd QA-SEZON-2 bağına yazılacaq …», «Aylıq maaşlı»; after saving the card reads «1 aylıq işçi · 2026-11: 0
  hesablanıb, 1 qalır» + «Maaş hesabla»; audit «… · QA-SEZON-2 · QA-SEZON-2».
- F-L12 Salary dialog (Quba Bağı «Maaş hesabla»): the dashed «+ İşçi əlavə et (aylıq maaşlı)» 812×37, white, border
  `#cbd5e1` dashed, 12.5px / 600 `#475569` → the create form over the dialog (both z 80); «Ləğv et» returns to the
  open salary dialog.
- F-L13 Məsrəf drawer («Yeni məsrəf», `rs1-proto-1280-drawer.txt`): two «işçi axtar…» pickers (Tapşıran, Ödəyən); an
  open picker ends with «+ Yeni işçi əlavə et… (tam forma)» `#15803d` / 700 → the create form (Quba Bağı); after
  «Əlavə et» the toast «Yadda saxlanıldı» and the picker stays EMPTY (the new person is not put in).
- F-L14 390 (`rs1-proto-390-phone.txt`): add 350×863, edit 350×973 (scrolls), inputs 302 wide.

### App today

Live (`out/rs-app-today-1280.txt`, `-390.txt`) and code read 2026-11-18:

- Salary card, orchard without monthly staff (`yeni@`, «Test Bağı»): text verbatim as the prototype, button «İşçi
  əlavə et» disabled with «Tezliklə» (`src/features/finance/components/ExpenseCards.tsx:103-113`, comment «The employee
  form comes with the employee registry.»).
- Salary dialog (Quba Bağı): «+ İşçi əlavə et (aylıq maaşlı)» disabled, title «Tezliklə»
  (`src/features/finance/components/SalaryDialog.tsx:308-318`).
- Məsrəf drawer person picker: the add row «+ Yeni işçi | Tezliklə» disabled (`SearchSelect` `add` without `onFull`,
  `src/shared/ui/SearchSelect.tsx:12-17`, `:86-89`; label `finance.payment.addPerson` «+ Yeni işçi»
  `src/shared/i18n/locales/az.json:3139`). The same disabled row in `ExpenseDrawer.tsx:361`, `CapexDrawer.tsx:247`,
  `CashOperationDrawer.tsx:162`, `IncomeDrawer.tsx:1038`, `PaymentDialog.tsx:191-192`, `materials/components/
PurchaseDrawer.tsx:269-270` («+ Yeni işçi əlavə et… (tam forma)», az.json:2200), `TaraMoneyBlock.tsx:87-88` (az.json:2515),
  `TransferDialog.tsx:81-82`, field-work `CompleteDialog.tsx:895` (az.json:1613).
- No worker form exists in the app; `POST /v1/employees` is not mocked (`src/mocks/handlers/fieldWork.ts:1022` is GET
  only).

## Elements

| id   | element                                                                                                                                                                                                                                                                                                                                                                  | prototype                               | status   | ref                                                                                                                 | plan                                                                                                                                                                               |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E-1  | Modal title: create «Yeni işçi kateqoriyası» (the kind's title also for a person), edit «Redaktə — işçi kateqoriyası» (F-L1, F-L8)                                                                                                                                                                                                                                       | P:16360                                 | api-need | AN-new-RS1-5                                                                                                        | build `StaffFormDialog` on `CatalogFormModal.tsx`; title per RSQ-RS1-8                                                                                                             |
| E-2  | Farm note 11px / 500 `#64748b` «Bu qeyd {orchard} bağına yazılacaq — işçilər bağ-bağ saxlanır.» («Bütün bağlar» → Quba Bağı)                                                                                                                                                                                                                                             | P:16899                                 | api-need | AN-new-RS1-5                                                                                                        | build; the orchard term per Q128 / Q138 a; «Bütün bağlar» per RSQ-RS1-2                                                                                                            |
| E-3  | «Növ *» (create only): Günəmuzd / Aylıq maaşlı / Sürücü; staff entries start on «Aylıq maaşlı»; «Günəmuzd» switches to the category form (RS2b WF-3)                                                                                                                                                                                                                     | P:16367                                 | api-need | AN-new-RS1-5                                                                                                        | build; shared with RS2b (RSQ-RS2-9; Q307 source: no «Günəmuzd» kind for the Mühasib, 3.10-registry.md:52)                                                                          |
| E-4  | «Ad *» «məs. Elnur», maxLength 120, trimmed ≥ 2                                                                                                                                                                                                                                                                                                                          | P:16373, P:16430                        | api-need | AN-new-RS1-5                                                                                                        | reuse the frame text field + gate                                                                                                                                                  |
| E-5  | «Soyad» (optional) «məs. Məmmədov»; full name = «{ad} {soyad}» trimmed                                                                                                                                                                                                                                                                                                   | P:16373, P:9776                         | api-need | AN-new-RS1-5                                                                                                        | build                                                                                                                                                                              |
| E-6  | «Cinsiyyət *» Kişi / Qadın, default Kişi (an edit of a record without gender writes «Kişi», F-L9)                                                                                                                                                                                                                                                                        | P:16373, P:16489                        | api-need | AN-new-RS1-5                                                                                                        | build; per RSQ-RS1-10 (Q309, source answer: a record without gender cannot exist in the backend, `gender` NOT NULL, 3.10-registry.md:27, :152; the form always needs a gender)     |
| E-7  | «Vəzifə» (optional) «məs. Suvarma operatoru»; not shown for a driver (a driver saves '')                                                                                                                                                                                                                                                                                 | P:16376, P:16546                        | api-need | AN-new-RS1-5                                                                                                        | build                                                                                                                                                                              |
| E-8  | «Ödəniş rejimi *» (driver): Günəmuzd (₼/gün) default / Saatlıq (motor-saat) / Aylıq maaş                                                                                                                                                                                                                                                                                 | P:16378-16379                           | api-need | AN-63                                                                                                               | build; AN-63 pay modes DAILY · HOURLY · MONTHLY                                                                                                                                    |
| E-9  | «Saatlıq tarif (₼/motor-saat) *» «məs. 8» > 0 (driver + Saatlıq)                                                                                                                                                                                                                                                                                                         | P:16380                                 | api-need | AN-63                                                                                                               | build                                                                                                                                                                              |
| E-10 | «Günəmuzd (₼/gün) — işlədiyi hər gün bir dəfə borc yazılır *» «məs. 40» > 0 (driver + Günəmuzd)                                                                                                                                                                                                                                                                          | P:16381                                 | api-need | AN-63                                                                                                               | build                                                                                                                                                                              |
| E-11 | «Aylıq maaş (₼) *» «məs. 800» (monthly, or driver + Aylıq maaş): keeps digits «.» «,»; > 0 (F-L4)                                                                                                                                                                                                                                                                        | P:16382, P:16423                        | api-need | AN-new-RS1-5                                                                                                        | build with the app decimal field (`isDecimal`, field-work); «-5» → «5» per the frame filter                                                                                        |
| E-12 | «Ödəniş günləri (ayın günü və ya ≤7 günlük aralıq) *» «məs. 1-8 və ya 5»: `_pdClean` (en / em dash → «-», digits and the first «-», 2 digits per part) and the four errors under the field, 12px `#b91c1c` (F-L4)                                                                                                                                                        | P:16382, P:16399-16403                  | api-need | AN-new-RS1-5                                                                                                        | build; pure input check stays in the form, the backend re-checks (AN-new-RS1-5)                                                                                                    |
| E-13 | «İşə giriş tarixi — boş = maaş uçotunun başlanğıc ayından sayılır» (optional date; not for an hourly / daily driver)                                                                                                                                                                                                                                                     | P:16383                                 | api-need | AN-109                                                                                                              | build with the app date field                                                                                                                                                      |
| E-14 | «İşdən çıxma tarixi — boş = işləyir (çıxdığı ay maaş siyahısında qalır; ertəsi gündən seçimlərdə görünmür)» (edit only, optional date)                                                                                                                                                                                                                                   | P:16384                                 | api-need | AN-new-RS1-6                                                                                                        | build; per RSQ-RS1-7 (Q306, source answer: the leave date goes with the switch-off, no future date, 3.10-registry.md:158)                                                          |
| E-15 | Save gate: every shown field passes (name ≥ 2, number > 0, payday ≥ 1 and no error, selects pass); grey `#cbd5e1` not-allowed / green `#16a34a`; «Əlavə et» / «Yadda saxla»; «Ləğv et»; create note / edit amber note (frame)                                                                                                                                            | P:16424-16435, P:4255-4260              | api-need | AN-new-RS1-5                                                                                                        | frame: RC1 (`CatalogFormModal.tsx`), request busy (owner 2026-11-09)                                                                                                               |
| E-16 | Create: stamped with the active orchard; toast «Yadda saxlanıldı»; audit «— → işçi: {full}[ · sürücü] · {pay part} · {orchard} · {orchard}» (orchard twice); the row appears (F-L5, F-L7)                                                                                                                                                                                | P:16540-16550                           | api-need | AN-new-RS1-5                                                                                                        | POST; audit AN-new-RS1-7 (orchard once, RSQ-RS1-5 note)                                                                                                                            |
| E-17 | Create duplicate: a normalised full name equal to a person of the list (`_nrmNm` over all `userStaff`) → nothing written, no toast, modal closes; a category or system-user name is not a duplicate (F-L6)                                                                                                                                                               | P:16545, P:7747                         | api-need | AN-new-RS1-5                                                                                                        | per RSQ-RS1-5 (Q304, source answer for persons: 422 `3.10.5-unique` on the full name, 3.10-registry.md:93)                                                                         |
| E-18 | Double click on «Əlavə et»: one record                                                                                                                                                                                                                                                                                                                                   | P:16435                                 | api-need | AN-new-RS1-5                                                                                                        | in-flight guard (owner rule)                                                                                                                                                       |
| E-19 | Edit prefill: fields of the record, «Növ» hidden (Sürücü / Aylıq maaşlı kept), pay mode label from the stored mode                                                                                                                                                                                                                                                       | P:9719                                  | api-need | AN-new-RS1-6                                                                                                        | build                                                                                                                                                                              |
| E-20 | Edit checks: leave / hire not ISO → error toasts «İşdən çıxma tarixini seçin.» / «İşə giriş tarixini seçin.» (a date picker never sends them); leave < hire → «İşdən çıxma tarixi işə girişdən əvvəl ola bilməz.», modal stays (F-L9)                                                                                                                                    | P:16486-16487                           | api-need | AN-new-RS1-6                                                                                                        | the date order as a field error; the ISO toasts n-a with a date picker                                                                                                             |
| E-21 | Edit save: toast «{full} yeniləndi»; audit «redaktə edildi · işçi[ · işdən çıxma: {dmy}]: {old}[ → {new}] · {orchard}», also on an unchanged save; the orchard stays; the off key moves on a rename (F-L9)                                                                                                                                                               | P:16489, P:16466                        | api-need | AN-new-RS1-6                                                                                                        | PATCH; audit per AN-new-RS1-7                                                                                                                                                      |
| E-22 | Edit rename: no duplicate check (Mirzə → «Elnur Məmmədov» saved, two equal rows, F-L9)                                                                                                                                                                                                                                                                                   | P:16452                                 | api-need | AN-new-RS1-6                                                                                                        | per RSQ-RS1-5 (Q304, source answer: the key also holds on edit, 3.10-registry.md:93)                                                                                               |
| E-23 | Escape / outside click keep the modal open; focus stays on the page, Tab reaches the page behind (F-L2)                                                                                                                                                                                                                                                                  | P:4228                                  | api-need | AN-new-RS1-5                                                                                                        | frame: RC1 (dialog focus trap; RC1 I-29)                                                                                                                                           |
| E-24 | «Bütün bağlar»: the form opens, promises Quba Bağı, refuses at save (F-L10)                                                                                                                                                                                                                                                                                              | P:16523, P:16899                        | api-need | AN-new-RS1-5                                                                                                        | per RSQ-RS1-2 (Q302, source answer OQ-2 c: no «Yeni işçi» in «Bütün bağlar»)                                                                                                       |
| E-25 | Cascade F-15: Maliyyə › Məsrəf salary card with no monthly staff: text + «İşçi əlavə et» (style F-L11) → this form «Aylıq maaşlı» for the active orchard; after the save the card counts the person (F-L11)                                                                                                                                                              | P:1756-1761, P:12054, P:12076-12078     | built    | src/features/finance/components/ExpenseCards.tsx:103                                                                | extend: replace the disabled «Tezliklə» button with the form; invalidate the salary query (AN-126)                                                                                 |
| E-26 | Cascade F-15: salary dialog dashed «+ İşçi əlavə et (aylıq maaşlı)» (F-L12) → this form over the dialog; «Ləğv et» back to the dialog; a saved person joins the month's list                                                                                                                                                                                             | P:4086-4088, P:12054                    | built    | src/features/finance/components/SalaryDialog.tsx:308                                                                | extend: remove the `ComingSoon`, open the form, refetch the month                                                                                                                  |
| E-27 | Cascade D-9: every searchable person picker (Məsrəf / Sərmayə Tapşıran, Ödəyən; alış lotu; material purchase; Gəlir Qəbul edən; kassa əməliyyatı; ödəniş; maaş; təsdiq; köçürmə; material tələbi; yanacaq; texnika sürücüsü) ends with «+ Yeni işçi əlavə et… (tam forma)» `#15803d` / 700 → this form «Aylıq maaşlı»; the new person is NOT put into the picker (F-L13) | P:16160-16190, P:16151                  | built    | src/shared/ui/SearchSelect.tsx:86                                                                                   | extend: pass `onFull` in the 9 app pickers (App today list); hand-over and label per RSQ-RS1-11 / RSQ-RS1-12 (Q310: add row for write roles only, source 3.10-registry.md:114-115) |
| E-28 | Native person selects (`__newW`) «+ Yeni işçi əlavə et…» (no «(tam forma)») open the same form; from the Məsrəf Tapşıran / Ödəyən (`tgt` xcTaps / xcOdeyen) and a work line (`wi`) the saved name goes into that field                                                                                                                                                   | P:8408, P:11342, P:15416, P:16547-16549 | n-a      | the app has no native person select: every person picker is `SearchSelect` (E-27); the hand-over rule is RSQ-RS1-11 | none                                                                                                                                                                               |

## Behaviour table

| row  | input / action                                                 | prototype result                                                                                                                                                                 | P:line           |
| ---- | -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| B-1  | «Yeni işçi»                                                    | live: form «Aylıq maaşlı», save grey                                                                                                                                             | P:16628, P:16367 |
| B-2  | name «» / «Q» / « Q » / «QA» (salary 800, payday 5)            | live: grey, grey, grey, green                                                                                                                                                    | P:16430          |
| B-3  | name 130 characters                                            | code: cut at 120 (maxLength, RC1 live for units)                                                                                                                                 | P:4241           |
| B-4  | salary «abc» / «0» / «-5» / «12.5» / «1,5»                     | live: '' grey / grey / «5» green / green / green                                                                                                                                 | P:16423, P:16430 |
| B-5  | payday empty                                                   | live: no error text, save grey                                                                                                                                                   | P:16401          |
| B-6  | payday «0», «32», «156-965»                                    | live: «Gün 1 ilə 31 arasında olmalıdır.» («156-965» → «15-96»)                                                                                                                   | P:16400-16403    |
| B-7  | payday «9-3»                                                   | live: «Aralığın sonu əvvəlindən kiçik ola bilməz.»                                                                                                                               | P:16402          |
| B-8  | payday «1-9», «1-12» / «1-8»                                   | live: «Aralıq ən çox 1 həftə ola bilər (məs. 1-8).» / ok                                                                                                                         | P:16403          |
| B-9  | payday «1-», «-5»                                              | live: «Format: gün (5) və ya aralıq (1-8).»                                                                                                                                      | P:16401          |
| B-10 | payday «a1–5x», «05»                                           | live: «1-5» ok, «05» ok                                                                                                                                                          | P:16400          |
| B-11 | Növ Sürücü, then each pay mode                                 | live: fields per mode (F-L3)                                                                                                                                                     | P:16378-16383    |
| B-12 | daily driver without a day rate / with «40»                    | live: grey / green, saved «40 ₼/gün»                                                                                                                                             | P:16381, P:16543 |
| B-13 | Növ Günəmuzd, then back to Aylıq maaşlı                        | live: category form, then the staff fields empty                                                                                                                                 | P:16367-16372    |
| B-14 | focus on open + Tab without typing                             | live: focus on the page, Tab to «Yeni işçi» behind                                                                                                                               | P:4228           |
| B-15 | Escape / click outside                                         | live: stays open                                                                                                                                                                 | P:4228           |
| B-16 | valid create, double click «Əlavə et»                          | live: one record, toast, audit with the orchard twice                                                                                                                            | P:16540-16550    |
| B-17 | create the same full name again / other case / without accents | live: closes silently, nothing written                                                                                                                                           | P:16545          |
| B-18 | create a name equal to a day-labour category / a system user   | live: saved                                                                                                                                                                      | P:16545          |
| B-19 | create in «Bütün bağlar»                                       | live: error toast «Əvvəl bağ seçin — …», stays open                                                                                                                              | P:16523          |
| B-20 | edit, save unchanged                                           | live: «{full} yeniləndi», one audit                                                                                                                                              | P:16489          |
| B-21 | edit a record without gender, save                             | live: gender «Kişi» written                                                                                                                                                      | P:16489          |
| B-22 | edit leave date in the future / past                           | live: «İşdən çıxır · 31.12.2026» not dimmed / «İşdən çıxıb · 01.11.2026» dimmed                                                                                                  | P:16489, P:10048 |
| B-23 | edit leave before hire                                         | live: error toast, stays open                                                                                                                                                    | P:16487          |
| B-24 | edit rename onto another person                                | live: saved, two equal rows                                                                                                                                                      | P:16452, P:16489 |
| B-25 | edit a driver: change pay mode Saatlıq → Günəmuzd              | code: hourRate dropped, dayRate required                                                                                                                                         | P:16488-16489    |
| B-26 | salary card «İşçi əlavə et» (orchard without staff)            | live: form for that orchard; the card counts the new person                                                                                                                      | P:12054, P:1760  |
| B-27 | salary dialog dashed row, then «Ləğv et»                       | live: form over the dialog, back to the dialog                                                                                                                                   | P:4088           |
| B-28 | Məsrəf picker «+ Yeni işçi əlavə et… (tam forma)» → save       | live: form, toast, picker stays empty                                                                                                                                            | P:16164-16166    |
| B-29 | failed save (network / 422 / 409)                              | n-a in the prototype; app: error toast or field error, modal and values stay, button re-enabled                                                                                  | —                |
| B-30 | read role opens a picker add row                               | code: the row is offered to every user of the drawer (P:16164 has no role check); the save hits the write gate «Rolunuz bu modulda YALNIZ BAXIR …» for a read role (P:7580-7585) | P:16164, P:7580  |
| B-31 | 390 create / edit                                              | live: 350×863 / 350×973, inputs 302 wide, the card scrolls                                                                                                                       | P:4229           |

## Build (2026-11-19, commits b1128dd, f478ced; gate pending)

Built on the «Tövsiyəm» line of owner Q304, Q306, Q307, Q309, Q310, Q311 (answers pending) and the vault where it
answers (Q304 persons :93; Q306 :158; Q307 :77, :52; Q309 :27, :152; Q310 :114-115). Re-read of the rows marked n-a by
the source check: E-6 «a record without gender» n-a (Q309: `gender` NOT NULL; the form always needs one, default
Kişi on a create as the prototype); E-14 the future leave day n-a (Q306 b: no day after today); E-20 the ISO toasts
n-a (a date picker never sends them). New owner question Q349 (a new person from a kassa picker). Status per row:

| row  | status                        | ref                                                                                                                                                                                                                                                                                                      |
| ---- | ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E-1  | built (Q307 a)                | «Yeni işçi» / «Redaktə — işçi» (`registry.catalog.newTitle.staff`, `editTitle.staff`)                                                                                                                                                                                                                    |
| E-2  | built (Q302 a)                | `StaffFormDialog.tsx:233` the form's orchard; never «Bütün bağlar» (no create there)                                                                                                                                                                                                                     |
| E-3  | built (Q307 a)                | «Növ» on a create only: Aylıq maaşlı / Sürücü (`StaffFormDialog.tsx:122`); «Günəmuzd» joins with RS2b (WF-3)                                                                                                                                                                                             |
| E-4  | built                         | name ≥ 2 trimmed, maxLength 120                                                                                                                                                                                                                                                                          |
| E-5  | built                         | surname optional; full name «{ad} {soyad}» (AN-245)                                                                                                                                                                                                                                                      |
| E-6  | built (Q309, source answer)   | required select, default Kişi; old record without gender n-a                                                                                                                                                                                                                                             |
| E-7  | built                         | no «Vəzifə» for a driver (saved null)                                                                                                                                                                                                                                                                    |
| E-8  | built                         | «Ödəniş rejimi» Günəmuzd (default) / Saatlıq / Aylıq maaş, AN-63                                                                                                                                                                                                                                         |
| E-9  | built                         | hourly rate > 0                                                                                                                                                                                                                                                                                          |
| E-10 | built                         | day rate > 0                                                                                                                                                                                                                                                                                             |
| E-11 | built                         | digits «.» «,» filter, > 0                                                                                                                                                                                                                                                                               |
| E-12 | built                         | `StaffFormDialog.tsx:38` `cleanPayday`, `:49` `paydayError`, the four texts under the field; AN-246                                                                                                                                                                                                      |
| E-13 | built                         | optional hire day (monthly), AN-109 / AN-252                                                                                                                                                                                                                                                             |
| E-14 | built (Q306 b, source answer) | `StaffFormDialog.tsx:125`: a switched-off person only (sent with `active: false`); the future day n-a                                                                                                                                                                                                    |
| E-15 | built (frame)                 | `CatalogFormModal.tsx` gate colours, notes, one request at a time                                                                                                                                                                                                                                        |
| E-16 | built                         | toast «Yadda saxlanıldı»; audit AN-251 (not mocked)                                                                                                                                                                                                                                                      |
| E-17 | built (Q304 a)                | `StaffFormDialog.tsx:152` field error naming the existing one; persons + day-labour categories (AN-247)                                                                                                                                                                                                  |
| E-18 | built (frame)                 | `useInFlight` in `CatalogFormModal.tsx`                                                                                                                                                                                                                                                                  |
| E-19 | built                         | prefill from the row, «Növ» hidden, pay mode from the record                                                                                                                                                                                                                                             |
| E-20 | built                         | leave before hire: field error, save grey (`StaffFormDialog.tsx:127`); server 422 `3.10.5-left` on the field                                                                                                                                                                                             |
| E-21 | built                         | toast «{full} yeniləndi» also unchanged; audit AN-251                                                                                                                                                                                                                                                    |
| E-22 | built (Q304 a, source answer) | a rename onto another person: the same field error (AN-247, AN-248)                                                                                                                                                                                                                                      |
| E-23 | built (frame RC1 I-29)        | the app closes on Escape / outside (owner OQ-18 / OQ-24)                                                                                                                                                                                                                                                 |
| E-24 | built (Q302 a, source answer) | no «Yeni işçi» in «Bütün bağlar»; the picker add row needs an orchard (`useNewStaff.tsx`)                                                                                                                                                                                                                |
| E-25 | built                         | `src/features/finance/components/ExpenseCards.tsx:109`; the card counts the person (AN-252)                                                                                                                                                                                                              |
| E-26 | built                         | `src/features/finance/components/SalaryDialog.tsx:315`; the form over the dialog, «Ləğv et» back                                                                                                                                                                                                         |
| E-27 | built (Q310 a, Q311 a)        | `src/features/registry/hooks/useNewStaff.tsx` in 10 pickers (ExpenseDrawer, CapexDrawer, CashOperationDrawer, IncomeDrawer, PaymentDialog, PurchaseDrawer, TaraMoneyBlock, TransferDialog, CompleteDialog); staff writers only; the new person goes in, except the kassa payer / receiver pickers (Q349) |
| E-28 | n-a                           | the app has no native person select                                                                                                                                                                                                                                                                      |

Behaviour rows: B-3 built (maxLength); B-13 the «Günəmuzd» kind is RS2b; B-14 / B-15 frame (focus inside the modal,
Escape closes, RC1 I-29); B-17 built (field error, Q304 a); B-18 a category name is refused (Q304 a), a system user's
name is not checked (vault :93 is per catalogue); B-19 n-a (no create in «Bütün bağlar»); B-21 n-a (Q309); B-22 past
day built, future n-a (Q306 b); B-24 refused (Q304 a); B-25 built (the hourly rate goes, the day rate is required);
B-29 frame error toast / field error; B-30 no add row for a role that may not write staff (Q310 a).

Tests (seen red first, then green): `src/test/registryStaffRs1b.test.tsx` 12, all red before the code (7 at «Unable
to find role="dialog" and name "Yeni işçi"», 3 at «"Redaktə — işçi"», 1 at the picker add row button, 1 at the salary
dialog lookup; the salary dialog test then needed its title regex fixed, a test bug, and the salary card test a mock
fix: the salary month read only f1 / f2, so «Test Bağı» never counted a person). `materialsTaraReceiptMoney.test.tsx`
I-4 updated (the add row is live now). Full unit suite 2002/2002.

Own live run `scripts/parity/s3-rs/rs1b-app.mjs` at 1280 / 390 (`out/rs1b-app-{1280,390}.txt`, no RELOAD) vs
`out/rs1-proto-1280-{add,edit,handover,drawer}.txt`, `-390-phone.txt`. Equal: the farm note text and style (11px / 500
#64748b), «Növ» select 812×42 (Aylıq maaşlı first), placeholders, inputs 812×44 13.5px (302 at 390), «Əlavə et» 91×39
grey not-allowed → green, «Ləğv et» 88×39, the number filter («-5» → «5», «abc» → ''), the name gate, every pay-day case
(text and grey / green), the driver fields per mode and «məs. 40» / «məs. 8», toast «Yadda saxlanıldı», edit «Yadda
saxla» 117×39 and «Sil» 45×39, «{name} yeniləndi» on an unchanged save, the salary card text and button 103×35
(white, #e2e8f0, r9, 9px 15px, 12.5px / 600 #334155), the card after the save «1 aylıq işçi · 2026-11: 0 hesablanıb, 1
qalır» + «Maaş hesabla», the salary dialog dashed row (12.5px / 600 #475569, dashed #cbd5e1), the picker row «+ Yeni
işçi əlavə et… (tam forma)» #15803d / 700. Different, with reasons: title «Yeni işçi» not «Yeni işçi kateqoriyası»
(Q307 a); no «Günəmuzd» kind yet (RS2b); card 880×836 vs 880×825 and the edit card heights (frame modal); surname
maxLength 120 (frame NAME_MAX); a duplicate is a field error, the modal stays (Q304 a; the prototype closes silently);
the edit of an active person has no leave day (Q306 b); the saved person goes into «Tapşırıq verən» (Q310 a; the
prototype's picker stays empty); the salary dialog row 572 wide (the app's salary dialog is the «list» width, not this
slice); Escape closes the form (frame).

## Readers

The readers of a saved person are the RS1a list (RS1a «Readers»): field-work pickers and attendance, finance person
pickers and the salary month (the salary, payday, hire and leave dates of this form feed `GET /v1/finance/salaries`,
AN-126 / AN-109), materials pickers, the machinery driver. The cascade entry points re-read their lists after a save:
`ExpenseCards.tsx` (salary card count), `SalaryDialog.tsx` (month rows), every picker in E-27 (`fieldWorkKeys.catalogue(farmId,
'employees')`).

## Proposed API needs (shared by RS1a and RS1b)

- AN-new-RS1-1 Staff list for the registry: `GET /v1/employees?farmId=` (no `farmId` = every orchard the user holds,
  each row with `farmName`, per RSQ-RS1-2) → rows `{id, farmId, farmName, name, surname, gender MALE|FEMALE|null,
position, isDriver, payMode MONTHLY|HOURLY|DAILY, salary, payday, hourRate, dayRate (qepik; masked per Q27 b), hiredOn,
leftOn, left (leftOn before today, server date), active, cashFlags (AN-91 / AN-116), updatedAt}`; the option lists of
  the other modules keep `GET /v1/employees` with only active and not left persons (backend `3.10-registry.md:49`, `²`).
- AN-new-RS1-2 Staff usage for the detail: `GET /v1/employees/{id}/usage?farmId=` → `{workEntries, balance}` (live work
  entries with the person in the crew; signed balance in qepik over the orchards the user sees) (AN-205 shape + AN-4
  balance).
- AN-new-RS1-3 Staff delete impact and delete: `GET /v1/employees/{id}/delete-impact` → `{balance, linkedCount,
blocked}`; `DELETE /v1/employees/{id}?farmId=` 422 while the balance is not 0 (P:9680-9688; backend 422
  `3.10.5-balance`, 3.10-registry.md:158); linked work entries only warn (Q305, source answer: owner B3,
  OWNER-QERARLAR.md:482); audit snapshot (AN-204 + AN-4).
- AN-new-RS1-4 Active switch and leave state: `PATCH /v1/employees/{id} {farmId, active, leftOn?}`; the backend derives
  `left` from `leftOn` and the server date and filters the option lists (P:7634-7636); RSQ-RS1-7 (Q306, source answer:
  `active: false` writes the given day or the orchard's today, a future day is 422 `3.10.5-left`, re-activation clears
  it, `leftOn` only on an inactive row, 3.10-registry.md:158).
- AN-new-RS1-5 Create: `POST /v1/employees {farmId, name, surname?, gender, position?, isDriver, payMode, salary?,
payday?, hourRate?, dayRate?, hiredOn?}`: required fields per pay mode, rates and salary > 0, payday `d` or `d-d` with
  1 ≤ d ≤ 31, start ≤ end, span ≤ 7 days (P:16401-16403); 409 `DUPLICATE` `details {field:'name', existing}` per
  RSQ-RS1-5 (AN-206 shape; the backend answers 422 `3.10.5-unique` on the full name, 3.10-registry.md:93, Q304).
- AN-new-RS1-6 Edit: `PATCH /v1/employees/{id}` (the same fields + `leftOn`), 422 when `leftOn` is before `hiredOn`;
  409 on a rename clash per RSQ-RS1-5 (backend 422 `3.10.5-unique`, Q304); `updatedAt` token; `leftOn` per Q306
  (only with the switch-off, 3.10-registry.md:158).
- AN-new-RS1-7 Audit by the backend (AN-209 pattern): create «— → işçi: {full}[ · sürücü] · {pay part} · {orchard}»,
  edit «işçi[ · işdən çıxma: {dmy}]: {old}[ → {new}] · {orchard}» only when a field changed, switch «İşçilər: {n}»,
  delete with the snapshot.
- AN-new-RS1-8 Permission `registry:employees` with the effective permissions (AN-12): per RSQ-RS1-1 (Q301, source
  answer: backend `3.10-registry.md:50`: Sahib Y D S, Mühasib Y D S, Menecer Y D, others none).
- AN-new-RS1-9 Reader invalidation after a staff write: the employee option lists, the salary month
  (`GET /v1/finance/salaries`), «Bu gün» salary groups (AN-109), the payables (AN-104).

## Mock seed needs (MSW)

- S-1 `EMPLOYEES` (`src/mocks/fieldWork.ts:135`) with the new fields: one person without gender (Bəxtiyar-like), one
  past leaver, one future leaver, one hourly and one daily driver, one person with a balance, one free person, one
  person in a work-entry crew without a balance (the warn level the owner data cannot show), an orchard without monthly
  staff («Test Bağı» already), «Bütün bağlar» users (`teskilat@`, `bos@`).
- S-2 `POST / PATCH / DELETE /v1/employees` handlers with the rules above; the salary month reads `salary`, `payday`,
  `hiredOn`, `leftOn` from the record instead of `CARD_SALARY` (`src/mocks/handlers/finance.ts:2409`).
- S-3 Usage and delete impact from the mock ledger and work entries.

## Open questions (for the group question file `docs/questions/registry-staff-settings-rs.md`)

- RSQ-RS1-1 Who writes İşçilər. Prototype: any role with Reyestr «Tam» (P:9746). Backend: `POST / PATCH / DELETE
/v1/employees` Sahib Y D S, Mühasib Y D S, Menecer Y D (no delete), Aqronom / Operator / Baxış none
  (`sources/uploads/agri/texniki-hesabat/03-modullar/3.10-registry.md:50`, footnote ³ owner D26① 2026-09-23). App
  catalogue rule Q201 a (planned, answer pending): Sahib and Menecer write, Mühasib reads. Choices: a) the backend rule:
  Sahib and Mühasib create / edit / switch / delete, Menecer create / edit / switch without delete, Baxış reads; b) the
  catalogue rule Q201 a (Sahib and Menecer, Mühasib reads); c) Sahib only. Default a. Recommendation a: it is the
  owner's own D26① decision already in the backend; the Mühasib keeps the salary list and needs to add a person. Note
  for Q201: D26① also gives the Mühasib «Maliyyə kateqoriyaları» (RC7).
  Source check 2026-11-18 (Q301): source answer a, no conflict: 3.10-registry.md:50, :69; 04-rollar-rbac.md:142;
  OWNER-QERARLAR.md:670 (Menecer no delete).
- RSQ-RS1-2 «Bütün bağlar» on İşçilər. Prototype: staff is not a catalogue tab there, so «Bütün bağlar» lists every
  orchard's staff with live switches, kassa buttons and pencils, and «Yeni işçi» opens a form that promises Quba Bağı
  and then refuses (live L-10 / F-L10). Choices: a) view only like every other tab (OQ-2 c, Q200): the merged list with
  the orchard in Vəzifə, status as text, no «Yeni işçi», no pencil, the kassa summary as text; b) as the prototype.
  Default a. Recommendation a: same rule as Q200 (pending); the prototype's own form contradicts itself here.
  Source check 2026-11-18 (Q302): source answer a (owner OQ-2 c, `docs/OWNER_QUESTIONS_2026-11-03.md:11`).
- RSQ-RS1-3 Switch toast and confirm. Prototype: toast «{n} deaktiv edildi» (no « — »; the catalogue tabs say «{n} —
  deaktiv edildi»), no confirm (L-7). Owner rule «Confirm destructive actions»: deactivate confirmed, restore one click
  (applied, not asked). Choices: a) the catalogue frame text «{n} — deaktiv edildi» / «{n} — aktivləşdirildi» (one
  pattern); b) the staff text verbatim. Default a. Recommendation a: one toast pattern across the Registry; the
  difference carries no meaning.
- RSQ-RS1-5 Duplicate names. Prototype: create refuses a normalised equal full name silently (modal closes, no toast);
  edit checks nothing (two «Elnur Məmmədov», F-L9); a day-labour category or system-user name is not checked (F-L6).
  Choices: a) one rule on create AND edit: a normalised full name equal to another person or a day-labour category of
  the same orchard is a field error under «Ad», modal open (as RSQ-RS2-7 a and the Q207 / Q215 pattern); b) persons only;
  c) as the prototype. Default a. Recommendation a: the crew and person pickers show names only; two equal names cannot be
  told apart, and a silent close looks like a lost save.
  Source check 2026-11-18 (Q304): the person part is a source answer (3.10-registry.md:93: unique full name per orchard
  among live rows, create and edit, 422 `3.10.5-unique`); the shared name space with day-labour categories is not a
  backend rule (an API need if the owner picks a). Recommendation a kept.
- RSQ-RS1-6 A person used in work entries. Prototype: the delete warns «{n} iş qeydi» and deletes (P:9690); the balance
  blocks. The app links work lines, attendance and salary records by the person's id. Choices: a) a person with work
  entries, attendance or salary records is not deleted (dialog says so, «Sil» off; deactivate or set a leave date
  instead); a person with nothing linked is deleted freely; b) as the prototype (deleted; the backend keeps the name for
  old records). Default a. Recommendation a: same reasoning as Q276 (pending, task types); the backend says «deaktiv =
  işdən ayrılma» (`3.10-registry.md:50`), so the switch and the leave date already cover a leaver.
  Source check 2026-11-18 (Q305): CHANGED to b, default b. Owner B3 (`OWNER-QERARLAR.md:482`): open balance blocks,
  history only warns, unused deletes freely; employees: balance ≠ 0 → 422 `3.10.5-balance` (3.10-registry.md:158);
  journal lines keep the name of the time (3.10-registry.md:73). The prototype warn level (S-22 of RS1a) stays.
- RSQ-RS1-7 Leave date and switch. Prototype: two separate tools: the leave date (the person stays in the salary list
  up to that month and leaves the pickers the day after) and the switch (out of the pickers at once, no date) (P:16384,
  P:9617). Backend: «deaktiv = işdən ayrılma semantikası» (`3.10-registry.md:50`). Choices: a) keep both as the
  prototype; the backend stores `leftOn` and `active` separately and computes «left»; b) only the leave date (the switch
  sets today's date); c) only the switch. Default a. Recommendation a: they answer different cases (a planned leave with
  a last salary vs. a mistake or a pause); the prototype was built so after the owner's 18.10 screenshot (P:9777).
  Source check 2026-11-18 (Q306): CHANGED to b in the backend form, default b. Owner §34 Q8 (`OWNER-QERARLAR-2.md:147`:
  `employees.left_on`, the leave month stays in the salary list); 3.10-registry.md:158: `active: false` writes the
  given day or the orchard's today, a future day is 422 `3.10.5-left`, re-activation clears it, `CHK_employees_left_on`
  allows it only on an inactive row; the prototype took the leave date from the backend (`sources/wiki/Decisions.md:27`).
  a cannot be stored; the future leaver state («İşdən çıxır · {future}») has no backend case.
- RSQ-RS1-8 Form title for a person. Prototype: «Yeni işçi kateqoriyası» / «Redaktə — işçi kateqoriyası» also for a
  named person (F-L1, F-L8). Choices: a) the title follows the «Növ»: «Yeni işçi» / «Redaktə — işçi» for a person,
  «Yeni işçi kateqoriyası» / «Redaktə — işçi kateqoriyası» for a category; b) verbatim. Default a. Recommendation a: the
  same question as RSQ-RS2-9 (one answer for both); a title that says «kateqoriya» over a person's salary form misleads.
  Source check 2026-11-18 (Q307): a kept with two source conditions: the kind is fixed on edit (3.10-registry.md:77)
  and the Mühasib may write persons but not day-labour categories (3.10-registry.md:50, :52), so the Mühasib's «Növ»
  has no «Günəmuzd».
- RSQ-RS1-9 Money format and the daily driver's detail. Prototype: raw numbers «780.5 ₼/ay», «2.5 ₼/motor-saat» (L-3);
  the detail of a daily driver says «0 ₼/ay» and «Ödəniş günləri —» while the row says «40 ₼/gün» (L-6). Choices: a) the
  app money format in every cell («780,50 ₼/ay»), and the detail repeats the row («40 ₼/gün», «günəmuzd — iş
  qeydindən»); b) verbatim. Default a. Recommendation a: the backend sends qepik and every app money cell uses one
  format; a detail that disagrees with its own row is a bug.
- RSQ-RS1-10 Gender of an old record. Prototype: an edit of a record without gender writes «Kişi» from the untouched
  select (F-L9). Choices: a) the select is empty («seçin») when the record has none, and the save needs a pick; b) as the
  prototype (Kişi). Default a. Recommendation a: a saved fact nobody entered (the gender also drives the women's day
  rate on the crew side) must not appear from a default.
  Source check 2026-11-18 (Q309): source answer: `gender` is NOT NULL for employees (3.10-registry.md:27, :152), so a
  record without gender never reaches the app (n-a); the form always requires a gender.
- RSQ-RS1-11 Where the new person goes and who may add. Prototype: a picker's «tam forma» opens the form, but the saved
  person is not put into that picker (F-L13); only the Məsrəf Tapşıran / Ödəyən and a work line take it (P:16547-16549).
  Choices: a) the new person is put into the picker that opened the form, in every picker (as Q251 a for task types);
  the add row is offered to roles that may write staff (RSQ-RS1-1), others see no add row; b) as the prototype. Default
  a. Recommendation a: the user opened the form to fill that field; roles follow the backend permission, like Q268 /
  Q277 (pending) for categories and task types.
  Source check 2026-11-18 (Q310): the role part is a source answer (3.10-registry.md:114 «Rol icazəsizdirsə düymə
  göstərilmir», :115 the add row opens the form in context); the hand-over into the picker is not in the source.
- RSQ-RS1-12 Add row text in the finance pickers. Prototype: «+ Yeni işçi əlavə et… (tam forma)» in every person picker
  (P:16164); the app's finance pickers say «+ Yeni işçi» (`finance.payment.addPerson`, az.json:3139), the materials and
  field-work pickers already the prototype text (az.json:2200, :1613). Choices: a) the prototype text everywhere; b)
  the short app text. Default a. Recommendation a: prototype text verbatim, one text for one action.

RSQ-RS1-4 (a confirm before switching a person off) was withdrawn: the owner rule «Confirm destructive actions» answers
it. Mapped onto earlier questions, not asked again: the switch on a phone card = Q271 (pending); Escape / outside click =
RC1 I-29; success-glyph toasts = Q248 (pending); the orchard term in the farm note = Q128 / Q138 a (answered); money
masking = Q27 b (answered; every Registry reader sees money).

## Not verified live

- A pay-mode change on an existing driver (B-25): code only.
- A read role pressing a picker's add row (B-30): code only.
- The native `__newW` selects and their hand-over (E-28): code only; the app has none.
- The salary dialog after a person is added from its dashed row (the form was cancelled in the run, F-L12).
- The hire date's effect on the salary month (AN-109): finance map, not re-run here.

## Gate BG1b round 1 fixes (behaviour rows, 2026-12-01)

| row                  | input / action                                                                                                                                                             | expected (source)                                                                                                                                                                                                                                                                                                                                                                                                                                                               | P:line                                                 |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| E-G7 (gate BG1b G-7) | Sahib: Maliyyə › Məsrəf «Maaş hesabla» → «Tapşırıq verən» / «Ödəyən»; Saxlama lotları «Yeni lot» › «Alış (ticarət malı)» → «Tapşıran» / «Ödəyən»; click the row; «Ləğv et» | each picker lists the people and ends with the enabled «+ Yeni işçi əlavə et… (tam forma)» (E-27, owner Q311 a one text); the row opens «Yeni işçi» over the host with «Bu qeyd Quba Bağı bağına yazılacaq — …»; cancel back to the host; a save puts the person into the picker (`useNewStaff().add`, Q310 a). Test `registryStaffRs1Gaps` hosts «SalaryDialog», «StorageLotForm»; live `fix-r1/out/pickers-fix-*.txt`, gate rerun `fix-r1/out/A-app-cascade-*-dialog-lot.txt` | P:4092-4093, P:16183-16184; P:4312-4313, P:16172-16173 |
