---
type: module
updated: 2026-12-24
tags: [module, field-work, attendance]
---
# Field Work

> **Backend sync (Phase BS, 2026-12-24).** Source: repo `docs/backend/sync-2026-12/b3.md` (journal, plan, completion), `b4.md` (attendance), `bs1-notes.md` part E. Wins over older lines of this page where they differ.
> - Plan preview, `complete-preview`, the journal import and `recommendationId` on a plan line are live, mock and backend alike.
> - «Verildi», «Ödəyən» and capital need `finance:wage-payments` CREATE: Sahib, Menecer, Mühasib by default, a created role
>   only at Finance «Tam». Without the money right no wage key is sent and the wage is saved as a debt.
> - Every spraying without a recommendation needs `agronomyReason`; with «Materialsız» one typed reason serves both keys.
> - A changed plan body gets a new `clientUuid`. There is no `updatedAt` on a work row; `PENDING` guards (409).
> - **Once an orchard has one attendance day, a plan of today or the 3 days before needs that day's record** with enough heads
>   (`3.6.5-N2`). The approval sends the record's `updatedAt`. A person who left must be unticked before a day is rewritten (BI-12).
> - An edit or copy of a saved plan and the void of a finished work do not exist on either side (Q760, default: not added).
> - Known limits: the dose of a job for one sort is judged on the whole kvartal (BI-20); `belowNorm` totals are «—»; the
>   Aqronom sees «—» for the machine (`machineName` requested).

> **S3 group B19 + B20 (2026-11-15): detail authors, norm / dose figures, journal and attendance exports.** Audit FW-05,
> FW-06, FW-14 (export part). Owner answers (repo `docs/questions/fieldwork-b19-b20.md`): Q129 a, Q130 a, Q131 b, Q136
> default a.
> - B19a `40f9a22` (AN-162, seed `6651192`): the detail «KİM» grid reads «Məsul şəxs», «Səhər yazan» (who · `DD.MM.YYYY
>   HH:MM`, every status), «Tamamlayan» (COMPLETED / PARTIAL only; an observation names its completer too, Q130 a),
>   «Tapşırıq verən» (first linked record with `assignedByName`, hidden when none), then one cell per live linked finance
>   record, wage first, then the driver pay: «İş haqqı · {amount} ₼» / «Sürücü haqqı · {amount} ₼», the party, «verildi
>   — ödəyən: {payer, else the record writer}» or «hələ ödənilməyib (borc)», « · MS-n». A cancelled record is left out
>   (Q129 a; the prototype shows it as a debt, P:8205). Operator / Aqronom: «İş haqqı» without amount, the driver amount
>   kept (Q120 a, Q27 b). «—» with an empty sub when unknown (legacy Sİ-008). Mock: the entry read joins the records
>   from the Məsrəf rows (`workEntryFinanceRecords`); plan and completion writes stamp the session user and time.
> - B19b `642185f` (AN-163): «NƏTİCƏ NORMADAN AŞAĞIDIR» shows rows when the read carries figures: «İşləyən işçi sayı»,
>   «Yığmalı idilər / Görməli idilər — norma ilə ({h} nəfər × {norm} {unit})», «Faktiki yığıblar / görüblər», «Normadan
>   az: {n} {unit} — yəni {pct}% az» (suffix only for pct > 0), «Norma haradan» (manual or «son qeydlərin medianı ({n}
>   qeyd)»); heads 0 gives the per-head rows; a legacy `{reason}` flag shows title + footer only. The dose line names
>   each material «— fakt {act} vs norma {norm} {unit} ({±pct}%)», «; » joined, « · səbəb», « · işçi məhlul {L} L» and
>   inside it « · {n} çən». The journal chips «norma altı» / «doza kənarı» carry the same figures in their `title`. Every
>   figure is the backend's; the app formats with the decimal comma and grouped thousands (the prototype prints dots in
>   the chip and dose texts). The complete request sends `tankCount`; `signedPct` moved to `field-work/format.ts`.
> - B20a `f56515d` (AN-144): header «İxrac» (outline, `file-output`, title «Bu tabın hesabatını CSV kimi çıxar») opens
>   the shared `ExportDrawer` on `fw` from «Jurnal», on `tabel` from «Davamiyyət tabeli». The `fw` file
>   `agri-sahe-isleri-{date}.csv` has nine columns «Sənəd;Tarix;Bağ;Kvartal;İş;Plan;Fakt;Status;Briqada», every line of
>   the orchard scope (no journal filter, P:11005), newest created first, no ₼ column; «Briqada» is the one stored crew
>   text («A + B · n nəfər», the «KİM» record party, gate G-10 `fb48d5c`). «İmport» stayed [[ComingSoon]] until group IM
>   (IM4, 2026-11-17, section at the end).
> - B20b `f897dce` (AN-164): `tabel` «Davamiyyət tabeli (seçilmiş ay)» for the month the sheet shows (else this month;
>   an emptied month input is this month again, P:14546), header «Tarix;Bağ;Növ;Ad / kateqoriya;Cins;Say;Status;Yazan;
>   Qeyd», oldest day first, one row per staff name and per day-wage line, «təsdiq gözləyir» / «qüvvədə», an empty
>   record writes no row. The drawer takes a per-type query (`typeQuery`), so only `tabel` gets the month.
> - Readers (Q131 b, `adc3ebd`): a type only for the roles that read its module; `fw`, `tabel`, `cilame` are Sahə
>   işləri (Q136 a), so the Mühasib gets neither from the Maliyyə drawer (mock 403). Details in [[Finance]] (shared
>   drawer).
> - Tests: `fieldWorkDetailAuthors` (16), `fieldWorkNormDose` (14), `fieldWorkExport` (9 + G-10), `fieldWorkTabelExport`
>   (7), `fieldWorkSeedB19`, all seen red first. Inventories `docs/inventory/fieldwork-detail-authors-b19a.md`,
>   `fieldwork-norm-dose-b19b.md`, `fieldwork-export-journal-b20a.md`, `fieldwork-export-tabel-b20b.md`; live scripts
>   `scripts/parity/s3-b19/`. Group gate `docs/inventory/gates/fieldwork-b19-b20.md` + `.closeout.md` (with the land
>   slices B20c, B17r, see [[Orchards and Land]]).
> - Open: the journal BRİQADA column still joins «A 3 nəfər, B 2 nəfər» (prototype `w.crew`, P:11043; repo
>   `findings.md` 2026-11-15); the `fw` header «Kvartal», the column «KVARTAL», the filter «Bütün kvartallar» stay
>   literal for a «Parsel» orchard (Q134 sweep, default a); nits G-4 (seed «Tapşırıq verən» on Şamaxı), G-5 (record
>   doc no falls back to the entry's), G-13 (`tabel` from another module's drawer is always this month).

> **S3 group FW-19 (2026-11-14): more roles read and write.** Owner answer FW-19 (repo
> `docs/OWNER_QUESTIONS_2026-11-03.md:443`) with Q120 a, Q121 a, Q122 a: FW-19a `b3c950e` the Aqronom reads the module
> (journal, detail, eye only, wages masked; AN-184); FW-19b `66804cd` the Operator cancels a pending plan (AN-185);
> FW-19c `efeeeb4` Baxış and Aqronom open «Davamiyyət tabeli» read only (AN-186); FW-19d `92c515f` the Operator reads
> the month sheet with ₼ masked (AN-187). Roles table below. Inventories `docs/inventory/fieldwork-aqronom-view.md`,
> `fieldwork-operator-cancel.md`, `fieldwork-attendance-viewers.md`, `fieldwork-attendance-operator-sheet.md`; tests
> `src/test/fieldWorkRoles.test.tsx` (23); live script `scripts/parity/s3-fw19/roles-app.mjs`. Group gate `docs/inventory/gates/fw19-owner-answers.md`: round 1 fail (19 min 8 s), fix `2b192ee`, round 2 pass (5 min
> 23 s). Owner rule
> OQ-24 / OQ-18: the detail and the staff month modal close on Escape and an outside click (the prototype keeps them).
> «Bütün bağlar» for a view role: aqronom@ / baxis@ have an empty farm scope, so the merged journal and tab are
> reachable (gate G-3).
>
> **A3-rest check order (2026-11-08, `bd16e3b`).** Inventory `docs/inventory/fieldwork-check-order.md` (2 rounds,
> pass): the plan «Saxla» answers lock → implement → R-17 → N2, client and mock. Shared fix from its gate: closing a
> toast by a click no longer closes the drawer / modal under it (`data-toast`, Radix hears the outside pointer at the
> click).
>
> **A3-rest FW-01b (2026-11-08): attendance under «Bütün bağlar».** Inventory
> `docs/inventory/fieldwork-all-farms-attendance.md` (2 rounds, pass, `6885041`, AN-151): today line of the dialog
> orchard («Bu gün: {n} daimi · {g} günəmuzd — {who}», g = heads, also on one orchard), pending badge over every
> orchard, a «Bağ» select in the dialog (note kept), one sheet (staff of every orchard, one row per day, categories by
> name), names and crews sorted; the dialog orchard and day are page state. Nits filed: sort by key, idle / over order.
>
> **A3-rest FW-01a (2026-11-08): one journal under «Bütün bağlar».** Inventory
> `docs/inventory/fieldwork-all-farms-journal.md` (2 rounds + closeout, `4410880`, AN-150): every orchard's lines in one
> card, each row in its orchard's term, kvartal options from the row names (equal names one option), filters kept as page
> state across a farm switch, catalogues in parallel; a kept kvartal name waits for the names (no false empty state), an
> absent one reads nothing. The attendance tab there still shows the pick-an-orchard notice (FW-01b next).
>
> **A3-rest FW-12 (2026-11-08): the plan's attendance gate and day-over box.** Inventory
> `docs/inventory/fieldwork-attendance-gate.md` (2 rounds + closeout, `e5fa16a`): N2 in the prototype's order (over,
> day-over without a 5-letter reason, a missing monthly name, no record in the window), the day-over box from the
> preview (AN-52 `dayOver`), toasts with the prototype's kind; the seed writes today's attendance. Open rows: the
> implement / R-17 checks before the lock, the plan-created toast doc number.
>
> **A3-rest FW-08 (2026-11-08): attendance save rules.** Inventory `docs/inventory/fieldwork-attendance-save.md`
> (gate 2 rounds + closeout, `66853b2`): «Saxla» grey but clickable with the reason toast (lock first, window, «Dəyişiklik
> yoxdur» red), record / correction / pending banners («⚠ … · HH:MM»), «Təsdiqlə» beside the out-of-window banner, the
> record of any day (per-day read), the note kept on a date change, the last day reopened, counts read like the
> prototype `nn` (`headsOf`). Decimal head counts: owner Q59 / OQ-38, AN-146.
>
> **A3-rest FW-04 (2026-11-08): piece pay block.** Inventory `docs/inventory/fieldwork-piece-detail.md` (gate 2 rounds +
> closeout): «İŞƏ GÖRƏ ÖDƏNİŞ» in the detail with the per-worker rows, total and the wage finance line; detail card 880 /
> 85vh; AN-145 (row amounts, completion rows, wage doc no).
>
> **A3-rest FW-02 + FW-03 (2026-11-08): the fact text.** Inventory `docs/inventory/fieldwork-journal-fact.md` (gate 2
> rounds + closeout): one helper `fact.ts` for the journal FAKT cell, its search and the detail «Axşam: fakt»: split,
> note, « · [materialsız: …]», «Ləğv: …»; weights by OQ-15. AN-144 journal export.
>
> **A3-rest FW-07 (2026-11-08, repo `0207ef5`): fertigation fact.** Inventory `docs/inventory/fieldwork-fertigation.md`
> (gate 2 rounds + closeout), from [[Field Work Complete Materials Logic]] §4: the checkbox on irrigation lines, the
> system task «Fertiqasiya» (AN-143) and the legacy one, the plan-keyed default material line, batch categories (AN-79),
> the saved flag (AN-142), the journal suffix rule.

«Sahə işləri» (field work): the brigade's morning plan («səhər planı») and evening actual («axşam faktı») per parcel
line, plus the attendance tab («Davamiyyət tabeli»). Fourth module, after [[Plantings and Seasons]]; its harvest facts
feed the maya, the season close checks and the plantings KPIs. Status row in [[Module Status]].

- Iteration 1 (phase 14, 14a-14d) done 2026-10-27, commits `0d92f3f` (contract + mock), `63302bd` (screens).
- Iteration 2 (phase 15) complete 2026-10-29: 15a attendance `5ce6ac7`, 15b materials + dose `54cb2ad`, 15c piece pay
  `0cda1ac` + `03f0bbb`, 15d «tam ölçü» `5a7e176`, 15e machinery / fuel / driver / irrigation, 15f-1..4 gates, 15g docs
  and final review `5518e51`. What was not built and why: repo `FIELD_WORK_SPEC.md` 8.2 «Status».
- Backend names: work entry = `work_entries` (doc series «Sİ-», one per parcel line), plan = `work_plans` (one per
  brigade and day), crew lines = `work_plan_workers`, named monthly staff = `staffIds`, harvest = `work_entry_harvests`.
  Status `PENDING · COMPLETED · PARTIAL · CANCELLED` = «gözləyir · tamamlandı · yarımçıq · ləğv». See [[Glossary]].
- Owner rule (2026-10-27): build the prototype's features; every figure (wage, share, norm, dose, stock, piece pay,
  attendance) comes from the backend. Live figures come from preview endpoints, mocked in MSW and listed as API needs
  (AN-49..AN-61 in [[API Needs]]). See [[Business Rules]].

Sources: repo `docs/design/FIELD_WORK_SPEC.md` (prototype P:1157-1385, P:4412-4884, P:5127-5275, P:6058-6077; backend
`3.06-field-work.md` = S6, `PLAN-field-work.md` = PF), `task_plan.md` phases 14-15, `progress.md`, `findings.md`.

> **2026-11-06 (A3-SZ S1):** `FieldWorkEntryDetail` (exported from `features/field-work`) opens one work entry's detail
> over another screen with the viewer's rights, «Tamamla» opening the complete dialog there; a failed lookups read shows
> the error toast and closes. Used by the season close «İlk qeydi aç» (P:14494).

## Where it lives (file map)

| Path (repo `src/`) | Role |
|---|---|
| `features/field-work/schemas.ts` | Zod contract: catalogues, `workEntrySchema`, previews, batches, attendance, form schemas |
| `features/field-work/types.ts` | request bodies `PlanRequest`, `CreatePlanRequest`, `CompleteRequest`, `CompletePreviewRequest`, `AttendanceRequest`, `JournalFilters` |
| `features/field-work/api/fieldWorkApi.ts` | endpoints, `fieldWorkKeys`, journal query builder |
| `features/field-work/api/useFieldWorkQueries.ts` | journal, total, entry, catalogues, stock batches, plan / complete previews, attendance |
| `features/field-work/api/useFieldWorkMutations.ts` | create plan, complete, cancel, save / approve attendance |
| `features/field-work/hooks/useFieldWorkLookups.ts` | joins task types, categories, staff, parcels, planted varieties by id (no arithmetic) |
| `features/field-work/permissions.ts` | `fieldWorkPermissions(role)` |
| `features/field-work/format.ts` | `monthAgoIso`, `addDaysIso`, `daysBefore`, `formatQuantity`, `formatRate`, `toScaled`, `toRowRanges`, `parseRowList`, `STATUS_TONE`, scales `MILLI`, `QEPIK_PER_MANAT`, `GRAM_PER_KG` |
| `components/FieldWorkView.tsx` | page header, segment Jurnal / Davamiyyət tabeli, dialogs |
| `components/JournalCard.tsx` | journal V1 (filters, counter, table) |
| `components/PlanDrawer.tsx` | F1 plan drawer |
| `components/CompleteDialog.tsx` | F2 complete (fact, harvest, materials, dose, piece pay, wage) |
| `components/CancelDialog.tsx`, `EntryDetailDialog.tsx` | F3 cancel, F4 detail |
| `components/AttendanceView.tsx`, `AttendanceDialog.tsx` | V2 attendance tab, F5 daily record, F6 staff month |
| `shared/hooks/useDebouncedValue.ts` | 300 ms debounce of preview bodies |
| `mocks/fieldWork.ts`, `materials.ts`, `piece.ts`, `attendance.ts`, `handlers/fieldWork.ts` | mock data, backend maths for the mock, MSW handlers |
| `test/fieldWork.test.tsx`, `test/attendance.test.tsx`, `../e2e/fieldWork.spec.ts`, `../e2e/attendance.spec.ts` | tests |

Barrel `features/field-work/index.ts` exports `FieldWorkView`, `fieldWorkPermissions` and the types. The feature
imports `@/features/plantings` (parcels, planted varieties, `formatRowRanges`, `todayIso`, `plantingKeys`) and
`@/features/land`; neither imports field work.

Source: `src/features/field-work/`, `src/shared/hooks/useDebouncedValue.ts`.

## Roles

| Capability (`fieldWorkPermissions`) | Sahib | Menecer | Operator | Mühasib | Baxış | Aqronom |
|---|---|---|---|---|---|---|
| module in nav (`auth/permissions.ts`) | full | full | full | none (Q21) | view | view (FW-19, AN-184) |
| `canPlan`, `canComplete` | yes | yes | yes | - | no | no |
| `canCancel` | yes | yes | yes (FW-19, AN-185) | - | no | no |
| `canSetWage` (wage step, rate override) | yes | yes | no (always PAYABLE, R-21) | - | no | no |
| `seesMoney` (rates, wages, prices) | yes | yes | no (masked, PF F-12) | - | yes | no (masked, Q120 a) |
| attendance tab: day records and month sheet (no flag, every module role) | yes | yes | yes (sheet ₼ masked, Q121 a, AN-187) | - | yes (AN-186) | yes (₼ masked, AN-186) |
| `canWriteAttendance` | yes | yes | yes (briqadir) | - | no | no |
| `canApproveAttendance` | yes | no | no | - | no | no |

- 2026-11-14 group FW-19 (owner answer FW-19, `docs/OWNER_QUESTIONS_2026-11-03.md:443`, replaces the Q21 default for
  the Aqronom; owner answers Q120 a, Q121 a, Q122 a in repo `docs/questions/fw19-owner-answers.md`): the Aqronom reads
  the journal and the detail (eye only, no «Tamamla», no water / PHI writes, wages masked); the Operator cancels a
  pending plan with the same dialog as Sahib; Baxış and Aqronom open «Davamiyyət tabeli» (no «Davamiyyət yaz», no
  «Təsdiqlə»; the empty today line «Bu gün hələ yazılmayıb», Q122 a); the Operator reads the month sheet with ₼ masked.
  The read flags `canReadAttendance` / `canReadAttendanceReport` and the «Tezliklə» segment branch were removed (FW-19d).
  Inventories `docs/inventory/fieldwork-aqronom-view.md`, `fieldwork-operator-cancel.md`,
  `fieldwork-attendance-viewers.md`, `fieldwork-attendance-operator-sheet.md`; tests `src/test/fieldWorkRoles.test.tsx`.
- View-only roles get the callout `common.readOnlyRole`. "Bütün bağlar" shows the merged journal (FW-01a) and no «Yeni
  iş qeydi».
- Operator: plans, completes and cancels any pending line of its farm (D26⑤, FW-19), cannot pick «İşə görə» (hint
  «İşə görə qiyməti Sahib / Menecer yazır», owner answer Q24), lands on Sahə işləri after login (first visible module).
- Mühasib still hidden (prototype P:7867, QS-065).

Detail on all roles: [[Roles and Permissions]]. Source: `src/features/field-work/permissions.ts`,
`src/features/auth/permissions.ts`, `FIELD_WORK_SPEC.md` 1.3, `MORNING_QUESTIONS.md` Q21, Q24.

## Screens and states

Route `/field-work`. Header: title «Sahə işləri», subtitle «İşçi + briqadir plan→fakt; tamamlanan iş aqronomik
jurnala düşür», «İmport» (planners on one orchard, journal import `fwj`, group IM 2026-11-17; was [[ComingSoon]]), «İxrac» opens the export drawer (`fw` / `tabel` by tab,
S3 B20a / B20b, AN-144 / AN-164; was [[ComingSoon]] until 2026-11-15), primary
«Yeni iş qeydi» (planners, one orchard). Segment «Jurnal» / «Davamiyyət tabeli» (local state, not in the URL). The
orchard content is keyed by `farmId`, so switching orchard resets filters and dialogs.

### V1 Journal (`JournalCard.tsx`)
Card «Sahə işləri jurnalı» with note «— briqadir səhər (plan) → axşam (fakt); tamamlanan iş əməliyyat kimi qeyd
olunur».

| Filter | Behaviour | Sent to backend |
|---|---|---|
| search «axtar: sənəd №, iş, kvartal, briqada…» | client filter over the loaded range (backend has no text search, F-20) | no |
| «Tarix:» from / to | default `monthAgoIso(today)` .. today (same month-end overflow as the prototype `_monthAgo`); reversed range shows red chip «Aralıq tərsdir — başlanğıc son tarixdən sonradır» without blocking | `from`, `to` |
| parcel «Bütün kvartallar» | - | `parcelId` |
| status «Bütün statuslar · Gözləyir · Tamamlandı · Yarımçıq · Norma altı · Doza kənarı · Ləğv» | the two flags map to boolean filters | `status`, or `belowNorm=true`, or `doseDeviation=true` |
| work group «Bütün iş qrupları · Adi işlər · Suvarma · Dərman-gübrə» | AN-49 | `group` |
| counter «{shown} / {total} qeyd» | `total` = `meta.total` of a one-row page of the farm | - |

- Table `min-w-[1200px]`, horizontal scroll, sticky right actions column. Columns TARİX / SƏNƏD, İŞ (+ « ·
  fertiqasiya»), KVARTAL (+ «cərgə 1–10 · Golden»), BRİQADA / İŞÇİ, SƏHƏR: PLAN, AXŞAM: FAKT, STATUS (pill + chips
  «norma altı» / «doza kənarı»), ƏMƏLİYYAT («Tamamla», eye «Ətraflı bax», X cancel).
- Row order is the server's (AN-50: pending first, then work date and creation, newest first). Every page is read
  (`allPages`, 100 per page) because the prototype has no pager.
- BRİQADA cell (`WageLines`): day wage or this line's share when the plan covers N parcels (sub «4×25 + 1×30 ₼ ·
  cəmi X ÷ N kvartal»); monthly-only crews «Aylıq maaşlı» + «N nəfər aylıq»; piece lines «İşə görə» + «0,20 ₼/ağac»
  until completed, then the paid amount. Masked roles see no money.
- Empty: «Seçilmiş aralıqda qeyd yoxdur» + «Filtri təmizlə». Footer note «Axşam faktiki yazılanda işlədilən material
  avtomatik anbarda "sahədə işlək" vəziyyətinə keçir; tamamlanan iş maya dəyəri / AKEA jurnalına düşür.»
- Journal query uses `keepPreviousData`, so a filter change does not blank the table.

### V2 Attendance tab (15a, `AttendanceView.tsx`)
- Today card «Günlük davamiyyət — «bu gün gələnlər»»: empty «Bu gün hələ yazılmayıb — «Davamiyyət yaz» ilə başla»,
  filled «Bu gün: {staff} daimi · günəmuzd: {crews} — {who}», badge «{count} təsdiq gözləyir», button «Davamiyyət
  yaz» (writers) opens F5.
- Month picker «Ay:» (only a whole YYYY-MM is sent) and 3 cards from the report (sheet readers only):
  «Daimi işçilər — adbaad iştirak» (per staff: «N gün işdə · N iş», «N gün gəlib», «N gün təyinatsız»; row opens F6),
  «Günəmuzd — kateqoriya-cins üzrə (bu ay)» («N adam-gün» + earned), «Günlük tabel» (per day: came, worked staff and
  crews, «gəlib, iş faktında yoxdur», idle «gəlib X, işə yazılıb Y — Z nəfər işsiz», over «Artıq yazılıb — ...»).
- Day records query: window today − 3 .. today plus every PENDING day without a range (a pending day stays approvable
  after it leaves the window). Loading / error states per query.
- F6 staff month ([[Modal]] `large`): calendar cells «gəlib · işdə» / «gəlib — işə təyin olunmayıb» / «işdə
  (davamiyyət yazılmayıb)» / «qeyd yox» with legend, and the lines the person took part in (click opens F4).
- Staff rows wrap on a phone (the prototype row pushes the page wider).

Source: `src/features/field-work/components/FieldWorkView.tsx`, `JournalCard.tsx`, `AttendanceView.tsx`,
`az.json` `fieldWork.*`, `FIELD_WORK_SPEC.md` 2.2-2.3.

## Forms

### F1 Plan drawer (`PlanDrawer.tsx`)
[[Drawer]] width `xl` = `min(80vw, 1150px)`. Title «Yeni əməliyyat», subtitle «Briqadir səhər planı → axşam faktı;
işçilər ayrı-ayrı qiymətlə». Defaults: today, «Məsul şəxs» = signed-in user, one worker line of the first category ×
4 men (prototype default), one empty parcel line.

| Block / field | Client validation (`planFormSchema`) | Sent (`PlanRequest`) |
|---|---|---|
| «Bağ» | required | `farmId` |
| «Tarix» + retro chip «Keçmiş tarixə yazırsınız: {date} ({ago})» | required; future allowed | `businessDate` (inferred name) |
| «Məsul şəxs» (hint «işin üstündə duran (briqadir)»): user first, then the farm's staff | required | `responsibleId` (AN-51) |
| «Ödəniş:» «Günəmuzd» / «İşə görə» | piece disabled without `seesMoney` | `payMode` DAILY or PIECE |
| piece rates per task of the lines: «{task} — qiymət» (₼) and «{task} — ödəniş vahidi» (task unit or «ağac» for a task in rows); prefilled from the task type's remembered `pieceRate` / `pieceUnit` | every task needs a rate; observation cannot be piece-paid | `pieceRates[{taskTypeId, rate (qepik), unit WORK or TREE}]` |
| «İşçilər» lines, kind «Günəmuzd» or «Aylıq maaşlı» | DAILY: category required, headcount whole ≥ 1; MONTHLY: ≥ 1 named staff | DAILY -> `workers[{categoryId, headcount, gender, rate?}]`; MONTHLY -> `staffIds[]` |
| gender «Kişi» / «Qadın», rate «Gündəlik qiymət, ₼» (money roles, day wage only) | rate '' or decimal | `rate` in qepik only when typed (empty = catalogue rate) |
| «Kvartal(lar)» lines: parcel, task, «Sort:» multi-select of planted varieties, rows «cərgə — məs. 1-10 (boş = bütün kvartal)», fertigation checkbox (tasks of group IRRIGATION), plan text / observation note | parcel + task required; rows '' or «5» / «1-10»; min 1 line | `entries[{parcelId, taskTypeId, varietyIds (AN-56), rowRanges or null, planText, fertigation}]` |

- Live figures from `POST /v1/work-entries/preview` (AN-52, AN-58): head count, day wage total, per worker line totals
  (`lineTotals`), per-parcel shares («hər kvartala ≈ X» in «Eyni briqada N kvartalda — ...»). The body is debounced
  (300 ms on the serialised JSON); a figure is shown only when the answer belongs to the current input
  (`isFresh`), otherwise «—». Preview starts as soon as the brigade is complete.
- Piece mode: worker lines read «işə görə ödənilir», footer «İş haqqı (fakt × qiymət) · N nəfər» + «Tamamlamada»,
  note «Qiymət iş növü üçün yadda qalır. Haqq Tamamlamada: görülən iş × qiymət.»; «Aylıq maaşlı» is off and a monthly
  line blocks the save (owner 2026-10-28: piece pay is for day workers only).
- `clientUuid` once per drawer (idempotent POST). Success toast «İş qeydi yaradıldı — {Sİ-n}» for one line, «{N} iş qeydi yaradıldı» for more (P:14212).
- Server answers: 422 `R-17` or field `date` -> on the date («Yığım bu kvartalın ilk əkinindən əvvəlki tarixə yazıla
  bilməz.»); field `entries.N.rows` / `entries.N.varietyIds` -> on that line; rules `3.6.4-rate`, `N2`, `3.10.5-fk`,
  `piece-rate`, `piece-observation`, `piece-monthly` and field `workers` (empty brigade) -> form banner with their
  `fieldWork.plan.errors.*` text; else toast.

### F2 Complete «İşi tamamla — axşam faktı» (`CompleteDialog.tsx`)
[[Modal]] `wide` (880px from 960px; was 430px before 15b). Shows the «Səhər planı» box, then the blocks by task type:

- **Measured fact** «Axşam: faktiki kəmiyyət» (0 allowed; «Faktiki kəmiyyət yazılmadan iş tamamlanmaz — heç nə
  görülməyibsə 0 yazın.»). «tam ölçü» button «Bütün kvartal · N cərgə» / «Hədəf cərgələr · N» fills the fact from
  the entry's `fullSize` (AN-54). Rows facts must be whole and within the parcel / target rows: preview `rows.issue`
  WHOLE -> «Cərgə tam ədəd olmalıdır ...», OVER -> «Kvartalda N cərgə var — fakt N-dən çox ola bilməz.»; submit 422
  rule `rows-over` -> «Cərgə faktı tam ədəd olmalı və ...» (QS-071).
- **Observation** (task unit null): «Müşahidənin nəticəsi» «Baxıldı» / «Yarımçıq» + required note.
- **Harvest** (`systemKey HARVEST`): «YIĞIM — SORT BÖLGÜSÜ», variety + «kq *» rows, «+ Sort əlavə et», total «CƏMİ
  (fakt): {total}» from the preview `harvestGram`; only varieties planted on the parcel.
- **Norm** (R-27): preview `norm{belowNorm, medianMilli, actualPerHeadMilli}` -> «Adam-gün məhsuldarlıq ... —
  normaldır» or below-norm text + required reason.
- **Materials** (15b; tasks with `needsMaterial` or fertigation): «MATERİAL SƏRFİ — BİRBAŞA ANBARDAN», batch lines
  from `GET /v1/materials/batches` (saplings left out; first line seeded with the first batch = FIFO), price
  «{price}/{unit}» or «qiymətsiz», «Sərf əlavə et». Gate while every line is empty: «{task} — material tələb edən
  işdir, sərf isə yazılmayıb ...» with «Materialsız tamamla» + reason ≥ 3. Over-stock per line or per batch sum from
  preview `stockShort[]` -> «Tamamlama bloklanıb — sətirlərin cəmi anbardakından çoxdur:». No stock: «Bu bağın
  anbarında material yoxdur — ...». Submit 409 `STOCK_INSUFFICIENT` keeps the modal open, toast «Anbarda kifayət qədər
  material yoxdur — qalıqlar yeniləndi, sərfi yoxlayın.» and refetches stock.
- **Dose** «DOZA YOXLAMASI» (R-36): tank fill-order hint, «İşçi məhlul — su, cəm L», «Çən sayı» (no tank for
  fertigation), one row per material line by the backend `check` (OK, DEVIATION, OVER_SOLUTION, NO_NORM,
  NEEDS_SOLUTION, UNIT_MISMATCH, NO_AREA), threshold «hədd ±{pct}%», deviation box with reason ≥ 3 (jurnal flag
  «doza kənarı»).
- **Piece pay** (15c, `payMode PIECE`): «İŞƏ GÖRƏ ÖDƏNİŞ» - rate «{rate} ₼ / {unit}»; tree-paid line in rows: rows
  text «1-2 4-6» (`parseRowList`) -> trees exact / estimate from preview `piece.trees`, hand count + «Hesablanana
  qaytar»; split «Briqadaya ümumi» (fact × rate, per head) or «Hər işçiyə ayrıca» (name + quantity rows, sum,
  mismatch warning); 0 ₼ block «İş görülüb, amma haqq 0 ₼ — ...»; wage section «İŞ HAQQI (İŞƏ GÖRƏ)». 422
  `piece-zero` -> toast.
- **Wage step** (money roles, line has a wage): «GÜNƏMUZD HAQQI», «Verildi — kassadan çıxdı» / «Veriləcək — işçi
  borcu», «Tapşırıq verən», «Ödəyən» (PAID only), capex toggle «Bağ salınma işidir → Sərmayə.». Operator sees «Haqq
  «veriləcək» kimi yazılır — ...». 409 `OVERDRAFT` -> on «Ödəyən»: «Kassada kifayət qədər vəsait yoxdur — ...».
- **Attendees** «İştirak edən aylıq işçilər» chips, **Note** «Qeyd» (required for observations).

Preview: `POST /v1/work-entries/{id}/complete-preview` with the debounced body (300 ms). Submit gates (stock block,
zero pay, dose / norm reason) trust a preview only when it answers the current input (`isCurrent`); a stale answer
never blocks. Server 422 by `details.field` -> field message when the field is on screen, else toast (map
`SERVER_FIELDS`: actual, note, harvest, noMaterialReason, doseReason, belowNormReason, wage, piece). 409
`STALE_UPDATE` (no longer pending) -> toast, close, journal refreshed.

### F3 Cancel (`CancelDialog.tsx`)
[[Modal]] `narrow` (430px), pending lines, Sahib / Menecer. «Səhər planını ləğv et?», «Ləğv səbəbi» ≥ 3
(placeholder «məs. yağış düşdü, iş təxirə salındı»), note «Qeyd silinmir — «ləğv» statusu ilə jurnalda qalır, səbəb
Audit jurnalına düşür. Tamamlanmış qeyd ləğv oluna bilməz.». 422 `3.6.5-fuel` -> «Bu sətrə yanacaq çıxışı bağlıdır —
əvvəl yanacaq qeydini geri qaytarın.»; 409 -> close.

### F4 Detail (`EntryDetailDialog.tsx`)
[[Modal]] `detail` (460px), read only: place «{parcel} · cərgə {rows} · yalnız {varieties}», «Səhər: plan» / «Axşam:
fakt», «KİM — tapşırıq · məsuliyyət · icra · ödəniş» (Məsul şəxs, Səhər yazan, Tamamlayan, Tapşırıq verən, one cell
per linked finance record with «verildi — ödəyən: X» or «hələ ödənilməyib (borc)» and « · MS-n»: S3 B19a, AN-162),
«İcra edənlər» with backend line totals, «Bu iş həmin gün N kvartala bölünüb — bu
kvartalın əmək payı: X», «MATERİAL SƏRFİ», below-norm block with its figure rows and the dose line with its items
(S3 B19b, AN-163), no-material / cancel reasons, note. Pending lines offer
«Tamamla». No «Davam et» (see decisions).

### F5 Daily attendance (`AttendanceDialog.tsx`, 15a)
[[Modal]] `wide`. «Günlük davamiyyət», subtitle «qol çəkmənin rəqəmsalı — briqadir hər səhər yazır». «Gün» within
today − 3 .. today (input bound; the backend owns the window), staff picker «Daimi işçilər — gələnlər» (search, «Hamısını
seç», Enter picks the first match), day-worker lines «Günəmuzd — kateqoriya üzrə say» (category, gender, count whole
≥ 0; empty lines are not sent), «qeyd (istəyə bağlı)», summary «{count} daimi işçi · {crews} günəmuzd sətri» (counts
lines, not typed heads - owner rule). A past day saved by anyone but the Sahib becomes PENDING («Keçmiş günə yazıldı —
Sahib təsdiqi gözləyir»); the Sahib sees «Təsdiqlə» in the dialog. The lock version is the one loaded; 409 closes
the dialog. 422 `N2-window` -> «Bu tarix yazı pəncərəsindən kənardır ...».

Source: `src/features/field-work/schemas.ts`, `types.ts`, `components/*.tsx`, `FIELD_WORK_SPEC.md` 3.1-3.4,
`progress.md` 15a-15d, `findings.md` (15b decision).

## Endpoints and shapes

| Method | Path | Request | Response |
|---|---|---|---|
| GET | `/work-entries?farmId&from&to&parcelId&status&belowNorm&doseDeviation&group&page&limit` | - | page of `workEntrySchema` |
| GET | `/work-entries/{id}?farmId` | - | `workEntrySchema` |
| POST | `/work-entries/preview` | `PlanRequest` (AN-52) | `planPreviewSchema` |
| POST | `/work-entries` | `CreatePlanRequest` = `PlanRequest` + `clientUuid` | `workEntrySchema[]` (one per parcel line) |
| POST | `/work-entries/{id}/complete-preview` | `CompletePreviewRequest` (AN-57, AN-61) | `completePreviewSchema` |
| POST | `/work-entries/{id}/complete` | `CompleteRequest` | `workEntrySchema` |
| POST | `/work-entries/{id}/cancel` | `{farmId, reason}` | `workEntrySchema` |
| GET | `/work-entries/attendance?farmId&month` | - | `attendanceReportSchema` |
| GET | `/attendance-days?farmId&from&to&status` | - | page of `attendanceDaySchema` |
| PUT | `/attendance-days/{day}` | `AttendanceRequest` `{farmId, staffIds, crews[{categoryId, gender, count}], note, updatedAt?}` | `attendanceDaySchema` |
| POST | `/attendance-days/{day}/approve` | `{farmId}` | `attendanceDaySchema` |
| GET | `/exports/preview?type=fw&farmId?`, `?type=tabel&farmId?&month=YYYY-MM` (S3 B20a / B20b, AN-144 / AN-164) | - | `{rowCount}` |
| GET | `/exports?type=fw…`, `/exports?type=tabel…` | - | `{fileName, content, rowCount}` (CSV built by the backend) |
| GET | `/task-types`, `/worker-categories`, `/employees` `?farmId` | - | catalogues |
| GET | `/materials/batches?farmId&state=IN_STOCK` | - | page of `stockBatchSchema` (`state` is an inferred name) |

Key shapes (`schemas.ts`; names are inferred until `openapi.json`, AN-0 / AN-55):
- `taskTypeSchema`: `id, farmId, name, unit (null = observation), needsMaterial, systemKey (HARVEST), group (GENERAL,
  IRRIGATION, SPRAY_FERT - AN-49), pieceRate, pieceUnit (WORK or TREE), active`.
- `workerCategorySchema`: `id, farmId, name, kind DAILY or MONTHLY, rate, rateFemale (qepik, null when masked), active`.
  `employeeSchema`: `id, farmId, name, position, active`.
- `workEntrySchema`: `id, planId, docNo, businessDate, farmId, parcelId, parcelNo (position snapshot), taskTypeId,
  varietyIds[], rowRanges, planText, fertigation, responsibleId, responsibleName, status, payMode, pieceRate,
  pieceUnit, piece{mode CREW or EACH, payQuantityMilli, rows[{name, quantityMilli}]}, crew[{categoryId, headcount,
  gender, rate, total}], staffIds, planLineCount, wageTotal, wageShare, actualMilli, fullSize{quantityMilli, scope
  ROWS or PARCEL}, harvest[{varietyId, quantityGram}], materials[{materialId, batchId, materialName, unit,
  quantityMilli}], solutionMilli, note, noMaterialReason, belowNorm (AN-163: `{reason, heads, unit, isHarvest,
  normPerHeadMilli, actualPerHeadMilli, normTotalMilli, actualTotalMilli, shortfallMilli, shortfallPct, source MANUAL
  or MEDIAN, sampleCount}` or legacy `{reason}`), doseDeviation (`{reason, limitPct, tankCount, items[{materialName,
  doseUnit, actualMilli, normMilli, deviationPct}]}`), createdBy / completedBy `{name, at}` and financeRecords
  `[{docNo, kind WAGE or DRIVER, amount, party, paid, paidByName, assignedByName}]` (AN-162), attendeeIds,
  wageStatus PAID or PAYABLE, isCapex, assignedById, paidById, cancelReason, createdAt`.
- `planPreviewSchema`: `headcount, wageTotal, shares[] (per parcel line, largest remainder), lineTotals[] (per daily
  worker line)`; money null when masked.
- `completePreviewSchema`: `harvestGram, norm{belowNorm, medianMilli, actualPerHeadMilli}, stockShort[{batchId,
  requestedMilli, availableMilli}], piece{unit, rate, payQuantityMilli, factQuantityMilli, amount, headcount, perHead,
  trees{count, exact, rowCount, factRows, avgPerRowMilli, parcelRows, rowsOutside}, rowAmounts[], mismatch, zeroPay},
  rows{issue WHOLE or OVER, full}, dose{thresholdPct, deviation, rows[doseRowSchema]}`.
- `doseRowSchema`: `materialId, batchId, check, doseUnit (ML_PER_100L, G_PER_100L, L_PER_HA, KG_PER_HA), normMilli,
  actualMilli, deviationPct, areaHaMilli, areaScope, neededMilli, usedMilli, perTankMilli`.
- `stockBatchSchema`: `id, materialId, materialName, unit, receivedOn, inStockMilli, effectivePrice, unpriced,
  isSeedling`.
- `CompleteRequest`: `farmId, actualMilli?, outcome?, harvest?, materials?[{materialId, batchId?, quantityMilli}],
  noMaterialReason?, piece?{mode, rows?, rowRanges?, treesOverride?}, solutionMilli?, tankCount? (B19b), doseReason?,
  belowNormReason?,
  attendeeIds, wageStatus?, isCapex?, assignedById?, paidById?, note?`. The modal always names the batch (specific
  identification); FIFO is only the default pick (`findings.md`).
- `attendanceDaySchema`: `id, farmId, day, staffIds, crews, note, status CONFIRMED or PENDING, updatedByName,
  updatedAt, approvedByName, approvedAt`. `attendanceReportSchema`: `month, staff[{staffId, name, position, workDays,
  workCount, cameDays, unassignedDays, days[{day, came, worked}], entries[]}], crews[{categoryId, gender, personDays,
  earned}], days[{day, came, workedStaffIds, workedCrews, unassignedStaffIds, idle[], over[]}]` (joins = AN-60).

Units: money qepik; quantities unit × 1000 (`...Milli`); harvest gram; typed decimals («2,5») converted by `toScaled`.

Source: `src/features/field-work/api/fieldWorkApi.ts`, `schemas.ts`, `types.ts`, `FIELD_WORK_SPEC.md` 4.

## Query keys and refresh

`fieldWorkKeys`: `['field-work', farmId]` then `journal/{filters}`, `total`, `entry/{id}`, `catalogue/{name}`,
`stock-batches`, `attendance-days/{from}/{to}`, `attendance-report/{month}`; previews add `plan-preview` /
`complete-preview` keys with `staleTime: Infinity` and kept previous data. Plan (on success), complete and cancel
(on success and after a 409) invalidate the farm's field-work keys and `plantingKeys.farm` (harvest feeds the maya).
Attendance writes invalidate only `attendance-days` and `attendance-report` (also after a 409).

Source: `src/features/field-work/api/fieldWorkApi.ts`, `useFieldWorkQueries.ts`, `useFieldWorkMutations.ts`.

## Backend rules and error codes

| Code / rule | When | UI reaction |
|---|---|---|
| 422 `VALIDATION` field `workers` | empty brigade | F1 banner «Briqada boşdur — ...» |
| 422 `R-17` | harvest plan before the parcel's first planting | F1 date field |
| 422 rows / varieties field `entries.N.*` | rows outside the parcel, variety not planted (S6:74) | F1 line field |
| 422 `3.6.4-rate` | Operator sends a rate or piece pay | F1 banner «Tarifi yalnız Sahib və ya Menecer dəyişə bilər.» |
| 422 `N2` | attendance gate (backend hard rule, F-27) | F1 banner (mapped; the mock does not emit it) |
| 422 `piece-rate`, `piece-observation`, `piece-monthly` | piece plan rules (AN-53) | F1 banner |
| 422 `3.10.5-fk` | inactive / foreign catalogue, parcel, batch | F1 banner / toast |
| 422 `R-09` field `harvest` | harvest split missing or not a planted variety | F2 harvest |
| 422 field `actual` / `note` / `noMaterialReason` | fact, observation note, no-material reason missing | F2 field |
| 422 `R-36` field `doseReason` | dose off the label norm, no reason | F2 dose reason |
| 422 `R-27` field `belowNormReason` | below the median norm, no reason | F2 norm reason |
| 422 `R-26` field `wage` | wage status / persons missing | F2 «Tapşırıq verən» |
| 422 `rows-over` | rows fact fractional or over `fullSize` | F2 fact |
| 422 `piece-zero` | work done but pay 0 | toast |
| 409 `STOCK_INSUFFICIENT` `details.batchId` | batch stock changed | toast, modal stays, stock refetched |
| 409 `OVERDRAFT` | PAID over the cash balance | F2 «Ödəyən» |
| 409 `STALE_UPDATE` | complete / cancel a non-pending line; attendance day changed | toast, close, refresh |
| 422 `3.6.5-fuel` | cancel of a line with a fuel issue (machinery branch) | F3 field |
| 422 `N2-window` | attendance day outside today − 3 .. today | F5 field |
| 423 `LOCKED` `R-52` | period lock (backend branch) | not mapped yet (15e) |

Source: `FIELD_WORK_SPEC.md` 4.3, `src/mocks/handlers/fieldWork.ts`, `components/PlanDrawer.tsx` (`RULE_ERRORS`),
`components/CompleteDialog.tsx` (`SERVER_FIELDS`). More in [[Business Rules]].

## Mock behaviour (MSW)

`src/mocks/handlers/fieldWork.ts` (3.06 / PLAN-field-work plus the prototype features the backend lacks):
- Roles: readers S Mü M O B; planners S M O; cancel S M; catalogues also Aqronom; sheet S Mü M; day records read
  S Mü M O, written S M O, approve S. Money is masked (`served`) for roles without finance read.
- Journal: keeps every PENDING line regardless of the date range (prototype P:10849), filters, sorts pending first.
  `GET /work-entries/attendance` is registered before `/work-entries/:id`.
- Plan: `planViolation` (rules above); `wageOf` = line totals headcount × rate (override, else female / male catalogue
  rate) and `splitEvenly` largest-remainder shares; piece rates remembered per task (`db.taskPieceRates`); one entry
  per parcel line, doc numbers from `db.docSequence`.
- Complete: `factOf` (harvest = Σ split, else the fact); `normCheck` = median per head of the last 10 completed lines
  of the task, < 5 samples = no check, below norm when actual < 80 % of the median; `materialFigures` via
  `src/mocks/materials.ts` (`allocate` FIFO or named batch, `stockShort` per batch sum; `doseCheck` R-36 with ±20 %);
  `piecePay` in `src/mocks/piece.ts` (trees from the parcel average per row - the backend counts each row);
  `fullSizeOf` / `rowsCheck` for «tam ölçü» (unit cərgə: distinct rows of the line clamped to the parcel, else parcel
  rows; ha: parcel area; ədəd: parcel trees; null otherwise). Operator wage is always PAYABLE.
- Attendance: `src/mocks/attendance.ts` derives the sheet (person-days once per plan, completed lines only) and the
  came / idle / over joins; PUT enforces the 4-day window (`N2-window`), the lock (`updatedAt` -> 409) and PENDING for
  a past day by a non-Sahib.

Seeds (f1 unless noted, October 2026):

| Doc № | What | Used for |
|---|---|---|
| Sİ-001..005 | completed Budama on f1k4 (2 workers, 10 rows) | norm median samples (R-27 needs ≥ 5) |
| Sİ-006 | cancelled Suvarma f1k2, reason «Yağış yağdı, iş təxirə salındı» | status filter test |
| Sİ-007 | completed harvest f1k1, Golden 3 000 kq + Fuji 1 000 kq, wage PAID | harvest display, attendance «over» on 20.10 |
| Sİ-008 | completed İplə bağlama f1k1 by two monthly staff | «Aylıq maaşlı» cell, staff month dialog |
| Sİ-009, Sİ-010 | one plan (wp-4) on f1k1 + f1k3, completed Budama, crew 3 Həmyəlidən + 2 Göylərdən | wage split ÷ 2 kvartal |
| Sİ-011 | pending Budama f1k4 | cancel test, Operator test, «tam ölçü» test |
| Sİ-012 | pending harvest f1k2, 4 women, Golden | complete harvest test |
| Sİ-013 | pending Budama f2k1 (farm f2) | the second orchard's journal |
| Sİ-014 | pending Dərmanlama f1k3, 2 Alətli işçi | materials, stock block, dose test (15b) |
| Sİ-015 | pending Budama f1k1, piece 0,20 ₼ per tree | piece pay test (15c) |

Catalogues: task types Dərmanlama, Suvarma, «Fertiqasiya (suvarma+dərman)», Budama, Gübrələmə, Ot biçini (cərgə),
İplə bağlama (metr), Məhsul yığımı (kq, HARVEST), Scouting (no unit = observation). Categories Həmyəlidən gələnlər
25 ₼ (women 20 ₼), Qonaqkənddən 25 ₼, Göylərdən 30 ₼, Alətli işçi 35 ₼. Staff Elşən Quliyev (Briqadir), Rauf Hüseynov
(f1), Vasif Məmmədov (f2). Batches (FIFO): f1 Alma tingi (M9) saplings (hidden from field work), Bordo qarışığı 25 kq
(norm 3 kq/ha), Topaz 100 EC 2,5 L and 5 L (norm 40 ml/100L), Karbamid 50 kq unpriced (no norm); f2 Topaz 1 L.
Attendance days: 20.10 (6 Həmyəlidən came, 8 worked = over), 22.10 (two staff), 25.10 (Elşən came, not assigned;
crews matching wp-4), 26.10 PENDING by «Rəşad Hüseynov» (crew idle).

Source: `src/mocks/fieldWork.ts`, `materials.ts`, `piece.ts`, `attendance.ts`, `src/mocks/handlers/fieldWork.ts`.

## Decisions and scope cuts

| Decision | Reason | Source |
|---|---|---|
| Live wage / shares / harvest total / norm / stock / dose / piece / rows checks from preview endpoints | owner rule 2026-10-27, Q22 answered | `MORNING_QUESTIONS.md` Q22, AN-52, AN-57, AN-61 |
| Previews debounced on the serialised body; only a current answer gates submit | object bodies restarted the timer forever; stale answers must not block | `progress.md` 14d, 15b |
| «Məsul şəxs», work group, multi-variety, fertigation flag built against the mock | prototype features missing in 3.06 | AN-49, AN-51, AN-56; spec F-37 |
| Piece pay only for day workers; Operator cannot pick it | owner answer Q24 (2026-10-28) | Q24, mock `piece-monthly`, `3.6.4-rate` |
| Batch always named in the complete body; FIFO = default pick | specific identification (backend M-k) | `findings.md` |
| Saplings never offered in field work | spent only by a NEW planting (M-o) | `CompleteDialog.tsx` |
| «Plan qədər» skipped | prototype shows it only for legacy lines with a plan quantity (A3); contract has none | `progress.md` 15d |
| «Davam et» not built | prototype has the logic (P:15204-15210) but renders no button; owner 2026-10-28: like the prototype | `progress.md` 15d, commit `0ce48eb` |
| Attendance summary counts lines, not typed heads | owner rule: no frontend sums | VISUAL_DIFF |
| Operator may read the plantings list in the mock | field-work pickers need it; Q23 open, AN-59 | Q23 |
| Kept after 14d review: `monthAgoIso` month-end overflow | identical default range to the prototype | `progress.md` 14d |
| Kept after 15d review: generic message for 422 `rows-over` | the 422 carries no count | `progress.md` 15d |

All decisions: [[Decision Log]]. Source: per row, plus `task_plan.md` phases 14-15, `progress.md`.

## Deviations from the prototype

| Prototype | App | Why |
|---|---|---|
| search-as-you-type pickers with «+ Yeni …» rows (drawer, batch picker) | native selects, no inline catalogue add | registry writes from the drawer out of scope |
| rate prefilled 25, save greyed until valid | catalogue rate as placeholder, errors after submit | untouched rate = no override (PF F-d); repo forms validate on submit |
| machinery / driver / day-over rows, agronomy and PHI banners | not shown | 15e / 15f; N2 is a hard 422 (F-27) |
| complete «Plan qədər», irrigation hours, motor-hours, fuel, agronomy / PHI gates | not shown | 15d decision, 15e, 15f |
| numbers «0,2 ₼», «2,5 L», «2100 ağac» | «0,20 ₼», «2,50 L», «2 100 ağac» | shared `formatNumber` |
| «İşə görə» open to every planner | disabled with a hint for roles without money read | Q24 |
| default material line from the recommendation, then category, then FIFO | first backend batch (FIFO) | recommendations are 15f; no category on the batch read |
| drum × tank «Yaz» suggestion; per-tank below 1 L in ml | not shown; per-tank in the material unit | sprayer tank from machinery (15e); no unit conversion |
| dose text «bu sahəyə tövsiyə ilə ...» | «... norma ilə ...» | without a recommendation the figure is the label norm |
| no «Materialsız tamamla» for the system Fertiqasiya task | allowed with a reason | irrigation is 15e; backend has no such rule |
| attendance «0 daimi işçi · günəmuzd 0 nəfər» | «N daimi işçi · M günəmuzd sətri» | no frontend sums |
| attendance staff note mentions drivers | not mentioned | machinery is 15e |
| journal status option «PHI pozulmuş» | not offered | PHI not built in the backend |
| journal phone card list (S6:145) | same table with horizontal scroll | prototype markup for a card list not found (F-23) |
| water fact from the detail: S M O (P:8588, P:15315) | Sahib and Menecer | owner Q30 b (2026-11-08) |
| PHI lot resolve / undo: Sahib (P:15306) | Sahib and Menecer | owner Q37 b |
| a spray with no material on a recommendation line asks two reasons (P:4794, P:15094-15103) | the no-material reason only, stored as the diff reason | owner Q38 b |
| driver pay box and detail with the rate for every role (P:4920) | the amount without the rate for roles without money read | owner Q27 b |
| the view (dates, filters, tab, month) survives a sign-out (P:16719-16735) | cleared when the session ends | owner Q66 b |

Note: `docs/design/VISUAL_DIFF.md` «tezliklə» table still lists the «Davamiyyət tabeli» tab and the «İşə görə» pay
mode as waiting; both are stale (built in 15a / 15c; the tab is «tezliklə» only for roles without attendance read).
Method: [[Visual Parity]]. Source: `docs/design/VISUAL_DIFF.md`.

## Next sub-phases (what the spec says)

Plan and resume point: repo `task_plan.md` phase 15, `progress.md` «RESUME HERE» («NEXT 15e»). Each sub-phase: one
commit with green `npm run verify`, `/code-review` high on multi-file changes, prototype check at 1280 / 390.

**15e-1 done (repo 78b5927)** - built: `components/MachineFields.tsx` (drawer Texnika / Aqreqat, busy banner from the
plan preview `machineBusy` - the preview goes out with a picked unit even when the brigade is incomplete - and the
no-tractor banner, focused on a refused save), `components/CompleteMachineBlock.tsx` (motor-hours, fuel litres + tank
select, balance line, over-balance box from preview `fuel.short`, no-tank note, ErrorState when tank options fail),
detail «TEXNİKA» rows (Texnika, Yanacaq with FIFO value unless masked), 423 R-52 toasts on plan and complete, cancel
text `fuelLinked` / `fuelLinkedNoDocs` (P:14638). Contract: `machineOptionSchema`, `fuelTankOptionSchema`, entry
`machineId/Name, implementId/Name, machineHoursMilli, fuel[]`, plan preview `machineBusy[]`, complete preview `fuel`.
Mock `src/mocks/machinery.ts`: f1 «Belarus MTZ-82» + «Çiləyici», tanks «Əsas çən» 500 L and «Ehtiyat çən»; f2 tractor,
no tank. Seeds: Sİ-014 (MTZ-82 + Çiləyici), Sİ-011 (MTZ-82, second busy line), Sİ-007 (6,5 h, YN-001 20 L), Sİ-013
(f2, no tank). Deviations in repo VISUAL_DIFF «Field work 15e-1». Next: 15e-2 driver, 15e-3 irrigation.

**15e-2 done (repo 4836187, 90d4017)** - «Sürücü» select in `MachineFields` (only with a machine; default = the
machine card's `driverId`; labels « · saatlıq {r} ₼/m-saat», « · günəmuzd {r} ₼/gün», « · aylıq maaşlı», rate dropped
when masked). The driver stays in the form's monthly names but is left out of the line names, head count, picker and
request `staffIds` while driving (no double counting, S6:179), so they return when the driver changes. Complete:
blue «Sürücü haqqı» box and grey day-done note from preview `driverPay` (gated on `isCurrent`; a driver-only preview
goes out for DAILY drivers; hours above 24 h price nothing). Detail «Sürücü» row (hourly: « · {h} m-saat × {r} = {X}
(işçi borcu)»). Attendee chips drop hourly / daily staff (P:14616); plan and attendance staff lists keep all staff
(P:13826, P:14379). 422 `details.field staffIds` -> banner `fieldWork.plan.errors.driverInStaff`. Contract: employees
`isDriver, payMode, hourRate, dayRate`; plan `entries[].driverId?`; entry `driverId, driverName, driverPay`; preview
`driverPay{mode, rate, hoursMilli, amount, dayAlreadyCharged}`. Mock drivers: f1 Elnur Məmmədov (hourly 8 ₼, MTZ-82
card), Kamran Əliyev (daily 40 ₼, mock name), f2 Tural Həsənov (monthly, mock name); doc «MS-00n». Roles without money
read see no rate and no amount (Q27 revised). Next: 15e-3 irrigation.

**15e-3 done (repo c303813)** - irrigation water fact (AN-68, AN-69). `water.ts`: `needsWaterFact(entry, taskType)`
(group IRRIGATION, not observation, not cancelled; also imported by the mock) and `waterLine` («Su: {göl} · {h} saat»
/ «Su: göl yoxdur · {h} saat»). `CompleteWaterBlock` (lake select with « — bu kvartalı suvarır», «Göl yoxdur (su çəni /
kanal)», «Neçə saat *», amber «məcburidir» after a try; submit waits for `GET /v1/lakes/options`), `EntryWaterBlock`
(blue / amber state, «Su faktını yaz / düzəlt», correction needs a reason, hours prefilled raw via `fromScaled`, a lake
no longer offered stays as «{ad} (artıq seçilə bilmir)»), `useLakeChoice` (default = parcel `lakeId`, else first, else
none - a join). Journal: water line under the fact, amber «Su yazılmayıb» for done irrigation without water. Errors:
complete / PUT 422 rule `water-hours` -> hours field; other water rules (`water-irrigation`, `3.10.5-fk`) ->
`water.rejected`; PUT `reason` -> reason field. `canWriteWater` S M O (Q30). Mock lakes f1 «Göl №1» (serves f1k1,
f1k2) and «Göl №2» (mock name), f2 none; `/v1/lakes` now returns them too (land LakesCard shows them). Seeds Sİ-016
pending Suvarma f1k1, Sİ-017 completed with 4 saat, Sİ-018 completed without water; journal total 17. Hours only (Q26).

**15e - machinery, fuel, driver, irrigation** - full spec in repo `docs/design/FIELD_WORK_SPEC.md` section 11
(2026-10-28): UI values per block, prototype logic, backend contract B-1..B-16 (machinery `w5a` and fuel `w5b` on
branches; driver pay R-39 and the water fact missing), figures C8..C15 from previews, API needs AN-62..AN-70
([[API Needs]]), mock data, owner questions Q25-Q31 with defaults ([[Open Questions]]). Split:
- 15e-1: drawer Texnika / Aqreqat + busy (plan preview `machineBusy`) and no-tractor banners; complete motor-hours
  (cap 24 h, 422 `3.12.5-hours`) and fuel (tank options with balance, preview `fuel.short` blocks submit, 409 R-47,
  no-tank note); detail «TEXNİKA» rows; 423 R-52 mapping; cancel text for 422 `3.6.5-fuel` fixed to P:14638.
- 15e-2: driver select (default from the machine card, removed from monthly staff) and driver pay boxes (AN-63, AN-64).
- 15e-3: irrigation water fact: complete block «Su — bu suvarmada nə qədər verildi» (lake default from the parcel's
  `lakeId`, hours required), journal water line, detail «Su faktını yaz / düzəlt» with reason (AN-68, AN-69).
- Cut: m³ volume (Q26), no-parcel fuel text, «BAXIM VAXTIDIR» amber, tank management (Texnika module), drivers in the
  attendance tab.

**15f - PHI / harvest window / agronomy / late-season gates** - full spec in repo `docs/design/FIELD_WORK_SPEC.md`
section 12 (2026-10-29): six gates G1..G6 measured from P:4771-4877, logic in plain words, backend contract B-17..B-28
(only R-07f is coded, on branch `w4b-maya`; PHI / REI spec only; recommendations text only; windows and «yığım bitdi»
missing), figures C16..C24, API needs AN-71..AN-77 ([[API Needs]]), owner questions Q32-Q37 ([[Open Questions]]).
All gates are warnings that need a reason (3+), never a hard block, except the window (no reason). Prototype bug kept
out: re-entry warnings saved as PHI (Q33). Split:
- 15f-1 (done, repo d5775c8): season gates from the complete preview (AN-71). `components/CompleteSeasonGates.tsx`
  after the attendees: «yığım bitdi» box with its reason `harvestDoneReason` (AN-76), window warning (no input), late
  season box whose reason is the «Qeyd» text (hint «məcburi: bağlı sezona düşür»), sent as `lateReason` (Q35); 422
  `R-07f` -> error on «Qeyd»; 422 `details.field = harvestDoneReason` -> its field. A fresh preview answer wins over
  an earlier 422 for «yığım bitdi» (the split may have changed). The preview now goes out as soon as the modal opens
  (`useCompletePreviewQuery` takes a non-null body). Mock `src/mocks/seasonGates.ts`: Fuji «yığım bitdi» in
  `sz-f1-alma`, windows Golden 09-01..10-31 and Fuji 10-25..11-30; seeds Sİ-024 (Fuji harvest f1k1 2026-10-24: G4 +
  G5) and Sİ-025 (Budama f1k1 2025-12-20 in the closed 2025 season: G6); journal total 19. Sİ-012 is the control.
- 15f-2 (done, repo 6038ccf): PHI (R-30, AN-72, AN-73). `components/CompletePhiGate.tsx` after the machine block:
  preview `phi{materialName, sprayedOn, phiDays, safeFrom, mode}` -> amber «PHI XƏBƏRDARLIĞI …» and the reason
  `phiReason` ≥ 3 under the box; a 422 `details.field = phiReason` keeps the gate open (the answer does not depend on
  the input); `mode: BLOCK` shows «PHI BLOKU …» (proposed text) with no input and stops submit; 423 `R-30` -> toast.
  Entry `phi{reason, materialName, sprayedOn, safeFrom, resolved{reason, byName, at}}`. Journal: `PhiChip` (amber
  «PHI», grey «PHI · həll edildi», title with the reason, click opens the detail) and status filter «PHI pozulmuş» ->
  `phi=true`. Detail: `components/EntryPhiBlock.tsx` before the water block; Sahib only (`canResolvePhi`, Q37)
  «Partiya həll edildi» (reason ≥ 5, «İmtina» / «Təsdiq et») and «Geri al» (no confirm, as P:15130); `PUT` / `DELETE
  /v1/work-entries/{id}/phi-resolution` via `usePhiResolutionMutation` (journal + entry invalidated through the shared
  `useInvalidateLine`); the block keeps the last server answer because the journal detail is a snapshot. Mock
  `src/mocks/phi.ts`: sprays on or before the harvest (F-53), latest safe day wins; Topaz 14 days; seeds Sİ-019 (Topaz
  spray f1k3 21.10), Sİ-026 (pending Golden harvest f1k3 26.10 -> gate), Sİ-027 (completed, stored PHI); journal
  total 22.
- 15f-3 (done, repo 1a5a34f): re-entry / wash (AN-74, Q33, Q36). `components/CompleteSprayGate.tsx` is the one
  amber gate for PHI and re-entry (the 15f-2 `CompletePhiGate` was folded into it). Preview `reEntry{kind HAND /
  MACHINE / WASH, materialName, sprayedOn, days, hours, safeFrom}` -> «SAHƏYƏ ÇIXIŞ XƏBƏRDARLIĞI …» (hand / machine,
  machine when the line has a tractor) or «SUVARMA XƏBƏRDARLIĞI …» (irrigation on a TANK parcel; never drip / canal,
  never fertigation; no text with an invented figure when hours are missing); reason `reEntryReason` ≥ 3, kept open
  after a 422. Entry `reEntry{kind, reason}`: its own flag, a detail line, no journal chip, no resolve (Q33). Plan
  drawer: amber banner before the green info note from plan preview `reEntry[]{lineIndex, kind, materialName,
  sprayedOn, days, safeFrom}`; the plan preview now goes out as soon as a line has parcel + task, and its body leaves
  the plan text out (typing it neither refetches nor hides warnings). Mock `reEntryOf` in `src/mocks/phi.ts` (shared
  `latestWait` with PHI); Topaz hand 7 d / machine 3 d / wash 6 h; seeds Sİ-028 (Budama f1k3 24.10, hand), Sİ-029
  (Suvarma f1k3 21.10, wash), Sİ-030 (f2 Topaz spray 25.10 -> Sİ-013 machine); journal total 24.
- 15f-4 (done, repo 28865ee): agronomy A3 / A7 (AN-75). Preview `agronomy{kind DIFF / NO_RECOMMENDATION,
  recommendationNo, missing[], extra[]}` -> `components/CompleteAgronomyGate.tsx` after the dose check: «Tövsiyə
  {AQ-№} ilə fərq: tövsiyədə var, sərfdə yoxdur — … · tövsiyədə olmayan preparat — …», `leaf` icon, reason
  `agronomyReason` ≥ 3 inside the box. The box may show the last answer while typing; submit asks only on a current
  answer; a 422 holds for the material lines it was given for. Entry `agronomy{…, reason}` -> detail line. Mock
  `src/mocks/agronomy.ts`: recommendation AQ-001 (Topaz) linked to Sİ-031 (pending spray f1k2 26.10), never for an
  observation; journal total 25. «Tövsiyəsiz dərmanlama» waits for the agronomy module (Q34); a no-material spray on a
  linked line asks two reasons like the prototype (Q38).
- Cut: sales PHI, alerts signal, recommendation card «fərq səbəbi», seasons-page out-of-window counter.

**15g done (repo 5518e51)** - spec 8.2 status, stale VISUAL_DIFF rows. Cross-cut review of the whole phase: reason
gates raised by a 422 hold only for the input they were raised for (dose: material lines + water; norm: the fact;
agronomy: material lines); a 422 `harvestDoneReason` refetches the complete preview and keeps the box until an answer
fetched after it; a piece line asks for the wage persons until the preview is current; the detail labels piece pay
«İşə görə» with no split note; switching a plan to piece pay clears a bad hidden day rate. Kept: the OVER_SOLUTION
text may name the previous water for one fetch. Still outside phase 15: CSV import / export (not built in the backend).

Source: `FIELD_WORK_SPEC.md` 3.1, 3.2, 4.3, 5 (F-33, F-34), 8.2; `docs/design/VISUAL_DIFF.md`; `task_plan.md` 15.

## Open items

- API needs AN-49..AN-61 ([[API Needs]]): AN-49 group, AN-50 order, AN-51 responsible, AN-52 plan preview, AN-53
  piece pay, AN-54 «tam ölçü», AN-55 response shapes, AN-56 multi-variety, AN-57 complete preview, AN-58 line totals,
  AN-59 Operator reference read, AN-60 attendance joins, AN-61 materials in complete. All built against the mock.
- Owner questions: Q21 open (Aqronom / Mühasib hidden by default), Q23 open (Operator lookups), Q22 and Q24 answered.
  See [[Open Questions]].
- Spec 10 not verified: future-dated completion (PF F-h 422 vs S6:104 allowed, F-35), `GET /v1/work-entries` page
  size, list / detail field names.
- Pre-existing warning (15b): `Field` passes `controlSize` to the native fact `<input>` in `CompleteDialog`
  (React warning), recorded as pre-existing in `progress.md` 15b; whether it still fires was not re-checked.

- After group B19 + B20 (2026-11-15): journal BRİQADA column text (one crew text as the file and the «KİM» cell),
  Q134 sweep of the literal «kvartal» texts here (`fw` header, column, filter, search), Q137 («Bütün bağlar» term,
  default a); nits G-4, G-5, G-13 of gate `docs/inventory/gates/fieldwork-b19-b20.md`; the drawer sends the preview
  request twice on open (noted by the builder, not investigated); the journal «İmport» (`fwj`) was built in group IM (2026-11-17, section at the end).

Source: `docs/API_NEEDS.md`, `MORNING_QUESTIONS.md` Q21-Q24, Q134, Q137, `FIELD_WORK_SPEC.md` 10, `progress.md` 15b,
`findings.md` 2026-11-15.

## Group F1 follow-ups (2026-11-15)

- Journal head, orchard filter, search placeholder, split notes, grouped detail line and the `fw` file header carry
  the orchard term (F1a3 `b55c6e0`, AN-144 term rule). BRİQADA, search, complete / cancel meta and the kvartal timeline
  show the stored crew text «A + B · n nəfər» (F1b `8fe2390`, AN-190); a line with no crew shows nothing (P:10732,
  no «Sahə işi» fallback).
- Ziyan and stock mock reads follow the user's orchards (`heldFarmsOf`, F1c `ef17b3a`); other finance reads later
  (Q139 a). Still open: G-13 (tabel month from another module), the double preview request (StrictMode dev only).
- Inventories `docs/inventory/fieldwork-term-texts-f1a3.md`, `fieldwork-crew-text-f1b.md`, `scope-ziyan-stock-f1c.md`.

## Tests

- `src/test/fieldWork.test.tsx` (9): journal pending first with backend wage figures; status filter goes to the
  backend; plan drawer shows the previewed day wage and creates a pending line; harvest completion shows the backend
  total; spray from a batch (stock sum and dose deviation from the backend); piece pay (trees × rate); cancel with a
  reason; Operator plans and completes but sees no money and cannot cancel; «tam ölçü» fills the fact, rows stay
  whole and within the parcel.
- `src/test/attendance.test.tsx` (4, clock-independent): October sheet joins; brigade records today; a past day by
  the Operator waits for the Sahib; the Sahib approves a pending day.
- E2E `e2e/fieldWork.spec.ts`: plan a mowing line and complete it; spray with a batch line and dose reason
  (Sİ-014); piece-paid pruning (Sİ-015). `e2e/attendance.spec.ts`: owner records today's attendance.
- S3 B19 + B20 (2026-11-15): `src/test/fieldWorkDetailAuthors.test.tsx` (16), `fieldWorkNormDose.test.tsx` (14),
  `fieldWorkExport.test.tsx` (G-10 test at :218), `fieldWorkTabelExport.test.tsx` (7), `fieldWorkSeedB19.test.ts`,
  `exportsScope`, `financeZiyanExport.test.tsx:139` (G-9: only `ziyan` takes the screen filters).
- Test setup: RTL `asyncUtilTimeout` 3 s (lazy routes under parallel load). Gate recorded at 14d: typecheck, lint,
  i18n 718 keys, 74 tests, build ok; e2e 8 passed. `progress.md` records no test counts for 15a-15d.

Source: `src/test/fieldWork.test.tsx`, `src/test/attendance.test.tsx`, `e2e/fieldWork.spec.ts`,
`e2e/attendance.spec.ts`, `progress.md`.

Back to [[index]].

## Group F2 term texts (2026-11-16)

- The plan drawer «Yeni iş qeydi» (F2c `1b86a3b`) and the complete dialog with its machine, water, dose, PHI, re-entry
  and piece blocks (F2d `8cfecbc`) name the record orchard's own term with no case ending (Q128, Q152 b «bu T sahəsinə»).
- Gate G-4 fix `e066c18`: the «Bütün T · n cərgə» full-size button wraps, so a long free-text term stays inside the
  dialog at 390.
- Inventories (complete) in repo `docs/inventory/`: `fieldwork-term-plan-f2c.md`, `fieldwork-term-complete-f2d.md`. Gate `docs/inventory/gates/term-f2.md` (one group gate, see [[log]]).

## Group IM journal import `fwj` (2026-11-17)

Audit FW-14. Owner answers `docs/questions/import-im.md` Q160 .. Q164, Q173 .. Q179 and `MORNING_QUESTIONS.md`
Q191 .. Q196 (Q191 .. Q195 a, Q196 b widened).

- IM4 `fd7eb29` (bundle total budget 820 → 826 KB gzip in its own commit `9636eed`): the header «İmport» replaces the
  «tezliklə» button on both tabs, for the field-work planners on one orchard (Owner, Manager, Operator; Q161 b, Q162 a),
  and opens the shared [[ImportModal]] as «İmport — Sahə işləri jurnalı — «köhnə qeyd» kimi»
  (`src/features/field-work/components/JournalImportDialog.tsx`, fields `src/features/field-work/importConfig.ts`):
  Tarix *, İş növü *, the kvartal field named in the orchard's own term (Q179 a), Briqada/kateqoriya, İşçi sayı, Fakt
  (kəmiyyət), Qeyd; the owner's template keeps «Kvartal» and Quba samples (Q164 a, Q195 a).
- The backend does every rule (AN-201, mock `POST /v1/imports/work-entries`, `planJournalImport` in
  `src/mocks/handlers/fieldWork.ts`): date formats and a real calendar day (Q178 a), the closed period, whole-cell
  numbers and a whole head count (Q163 b, Q192 a), the catalogue task with the folded match (text «… əvvəl Əməliyyat
  növləri reyestr-importunu edin» kept, Q193 a), observation tasks without a quantity (Q175 a), an empty kvartal
  allowed, an unknown or ambiguous one XƏTA (Q173 a, Q174 a), duplicates in the file, lines stored before skipped with
  cancelled ones aside (Q177 a); all or nothing (Q160 b). Kvartal match (owner Q196 b, widened, `a0652e8`): the word in
  the term position of the cell is not checked (own term, «kvartal», «parsel» or any one word); the place is its product
  and number and is shown in the orchard's own term.
- A write adds one completed line per new row: next Sİ number, `imported: true`, `parcelId` nullable (no kvartal, «—»),
  the file's crew text, no wage, stock, attendance or finance record, the fact in the task's own unit (Q176 a; the
  journal's two-decimal format, Q194 a), «köhnə qeyd (import)» without a quantity or note.
- Gate fixes `a0652e8`: G-1 / G-2 the `fw` export writes «—» for an imported line's missing kvartal, its plan and a
  missing crew (P:9552-9554); G-3 the detail «İcra edənlər» lists an imported crew and head count (`importedCrew`, 1
  when the file has none) without money (P:15259, Q191 a).
- Security note (2026-11-17): the imported `who` / `note` free text reaches the `fw` export, so AN-195 (formula cells)
  applies to it (AN-201 note); the mock `fw` file still only quotes.
- Pre-existing, not new (gate round 2): the term is lower-cased inside place names (`parcelLabelOf`,
  `src/features/land/hooks/useParcelLabel.ts`), as the prototype `_w2l` P:8829-8832.
- Tests `src/test/fieldWorkImportIm4.test.tsx` (seen red first). Inventory (complete) in repo `docs/inventory/`:
  `fieldwork-import-fwj-im4.md`. Gate `docs/inventory/gates/registry-import-im.md` (one group gate, see [[log]]).

## Names on the record (BW2a, 2026-11-19)

Owner Q450 a, AN-280: a work line carries `taskUnit` and `names` (id -> name of its crew categories and monthly staff),
an attendance day and the monthly sheet carry `names`. The app no longer asks for deleted catalogue rows
(`includeDeleted`); `useFieldWorkLookups` reads the record's name first, then the live list (switched-off rows stay
listed, the pickers filter `active`). Tests `src/test/fieldWorkNamesBw2a.test.tsx`.

- BW8g1 (2026-11-21): the journal and the work-line reads follow openapi (`WorkEntryResponseDTO` on the list, `WorkEntryDetailResponseDTO` on the detail, which now opens by id with the journal row as placeholder); no `keepPending` / `parcelIds` / `phi` on the wire (owner Q539 a: a second read `status=PENDING` keeps old and future pending lines in the default view, several kvartal ids and the PHI chip filter the rows read), `group` WATER / CHEMICAL, the backend order (newest day, the newer plan, a plan's rows in order); a row without the BR extras shows the task from the task types list, the crew «—» with the row's `wageShare`, the backend below-norm figures (median of `sampleSize` lines, the limit) and the material names from the catalogue; the Operator sees the wage share, total and day rate (§30 Q2 = b, Q540 a). Commit `ea4e42c6`; tests `src/test/contractBW8g1.test.tsx`; draft `docs/inventory/drafts/bw8g-field-work-attendance.md` «BW8g1 built».
- BW8g2 (2026-11-21): the plan follows openapi (`CreateWorkPlanRequestDTO`, 201 `WorkPlanResponseDTO`): `varietyId` for one variety, `varietyIds` for two or more, empty rows / plan text left out, `payMode` always, piece rates as `rateE4` with TASK / TREE (0,035 ₼ = 350, shown and prefilled with its four decimals); no fertigation tick on the line and the legacy fertigation task not offered (owner Q537 a: fertigation is the «Fertiqasiya» task); the refusals by the backend's rule and field (`3.6.5-N2`, `3.6.5-day-over` with its `items` opening the day-over box and the reason's length under it, `3.6.5-piece-rate`, `3.6.5-crew`, `3.6.5-responsible`, `3.6.5-rows` / `3.6.5-variety` on the line, `3.6.5-driver` under «Sürücü», R-17 on the date); the 201's `reiWarnings` as an amber toast after the save (D-g4); the preview still called (`pending`, BR-08), a refused one leaves the heads «—» and the save works; the backend asks the attendance cases before the day-over (Q583 a). Draft `docs/inventory/drafts/bw8g-field-work-attendance.md` «BW8g2 built».
- BW8g3 (2026-11-21): the completion follows openapi (`CompleteWorkEntryRequestDTO`, 200 the detail): «Tamamla» reads the line's detail by id first, so the attendees, the wage step and the piece heads come from its `workers`; the piece pay as `pieceSplit` / `pieceRowRanges` / `pieceTrees`, `reiReason`; no fertigation tick or key (owner Q537 a) and no `water` key (Q538 a: the fact goes by `PUT …/water` after the 200, a refusal leaves the line completed with «Su yazılmayıb»); the refusals by the backend rule and its details (`3.6.5-piece-amount`, R-56 under «Fakt», the piece fields, R-62 / R-30 / R-36 / R-07g gates naming the materials, safe day and varieties, R-26 per field, `3.6.5-crew` on an attendee, 403 R-53 and 409 HARD_CAP_RETRO under «Ödəyən»); PHI never blocks (Z-11 b, the 423 block mode gone); the preview still called (`pending`, BR-08), the agronomy reason a `pending` mock key (Q541 b). Commit `8920ac16`; tests `src/test/contractBW8g3.test.tsx`; draft `docs/inventory/drafts/bw8g-field-work-attendance.md` «BW8g3 built».
- BW8g4 (2026-11-22): the PHI lot is marked by `POST …/phi-resolution {farmId, reason}` and taken back by `POST …/phi-reopen {farmId}` (the PUT / DELETE are gone); a 422 R-30 (no flag) toasts «Bu iş qeydində PHI xəbərdarlığı yoxdur», a 409 toasts and the line is read again; the marker is «me» by `resolvedBy`, else the name extra, else «—»; a harvest flagged by several preparations lists one line each (name, sprayed day, PHI days, safe day), the reason once. The machine options are paged and joined with `GET /v1/machine-types` (a system type's label by `systemKey`, 13 labels from P:11140; also the Ziyan picker), the fuel tanks paged with `leftMilli`. The water write (`PUT …/water`) and the journal import stay called (`pending` BR-45, BR-49); the completer's first water fact stays on the mock (Q538 a / Q30 b). `GET /lakes/options` leaves out an archived lake (the line keeps its name); a failed lake read no longer holds «Tamamla» back: the line completes and the water write is skipped with «Su faktı yazılmadı» (owner Q584 a, was Q582 a). Drift BW8g 5 → 1 (only the attendance `status`, BW8g5). Tests `src/test/contractBW8g4.test.tsx`; draft «BW8g4 built».
- BW8g5 (2026-11-22): the attendance days parse `AttendanceDayResponseDTO` (the writer, the approver's name and the record names are mock extras: «—» without them, the approver «me» by `approvedBy`; AN-298, AN-299); the days waiting for the Sahib are one every-page read of the orchard's days without `status` or dates, kept by the row's status (D-g2, BR-47); the write leaves out an empty note and a missing gender, `updatedAt` only on a rewrite; 422 `3.6.4-14` is the window error on the day, 422 `3.6.4-14-crew` «Bu kateqoriya və cins artıq başqa sətirdədir» on the named line; a crew line without a gender says «cins seçilməyib», one whose category is gone keeps its stored name or «—». The tabel parses `AttendanceResponseDTO` (staff days / lines, head-days, `earned` only with the finance read, the day's staff and crews at work); came, unassigned, idle / over, the staff calendar and the line list are BR-47 extras (`dayMarks`, `lines`): absent, not shown or «—»; a staff row's name / position / «Sürücü» from the employees list. Drift BW8g 1 → 0 (group end state). Tests `src/test/contractBW8g5.test.tsx`; draft «BW8g5 built».

## Gate BG4 (Phase BG, 2026-12-01)

Report `docs/inventory/gates/bg4-field-work-irrigation.md` (with [[Irrigation]]): round 1 4 bug / 4 risk / 26 nit,
round 2 (44 min) 1 bug / 1 risk / 4 nit, closeout `950367a`, `Result: closed`. For this module:

- The detail «TEXNİKA» row and the «Tamamla» motor-hours label name the machine (G-15, `useMachineName`, from
  `/v1/machines/options`; a role without that read or a retired machine still reads «—», nit G-39, AN-62).
- Plan rows refuse a token that is no row («0», «0-5», «abc») with «Cərgə nömrəsi və ya aralıq yazın — məs. 61 və ya
  60-68»; «05» is row 5 (G-16, G-36, `schemas.ts` `ROW_RANGE`, `format.ts` `parseRowList`).
- «Tamamla» piece rows never block: an unreadable token only warns («… anlaşılmadı …» / «bu kvartal üzrə N cərgə var —
  «0»») and the POST goes without `pieceRowRanges`, completed by the estimate as P:14967-14978 (G-36, owner question
  Q607, default a built).
- Cancel and PHI reasons stop at 200 characters; a 422 on `reason` is the field error, not a toast (G-17).
- A list DTO row with `wageShare` 0 and no crew data shows no wage line («Aylıq maaşlı» waits for the crew on the list
  row, AN-55 / AN-58, BR-48) (G-18, G-35).
- Nits left: G-37 (PHI 422 on another field reads the length text), G-39, G-40 (row field errors without
  `aria-describedby`).

## Frontend fixes before the backend handoff (FF, 2026-12-02)

Items FF-X-1, FF-X-3, FF-X-4 and FF-d of `docs/backend/FINAL-2026-12.md` «Frontend fixes before handoff»; table
`docs/inventory/drafts/ff-frontend-fixes.md`; gate `docs/inventory/gates/ff-frontend-fixes.md` (closeout `Result:
closed`).

- FF-X-1 (`db6d584a`): the plan preview masks `wageTotal`, `shares`, `lineTotals` only for the Agronomist (the
  journal's rule); the Operator sees «Günəmuzd haqqı · N nəfər» and the per-kvartal share «(hər kvartal üzrə ≈ … ₼)»
  (Q540 a). The WAGE finance-record `amount` and `wageDocNo` stay masked by the toggle.
- Q620 b (`cbb4971c`, mock): the Agronomist's day-wage figures (`wageShare`, `wageTotal`, the crew day rate) follow his
  «Pul məbləğlərini görür» toggle: hidden («—») while it is off (the default), shown when the Sahib turns it on
  (OD-X-2).
- FF-X-3 (`9a730a13`): one helper `hiddenMoneySchema` (`src/shared/api/envelope.ts`) parses an absent or null amount as
  null («—») in the work line, detail, list, plan and complete previews and the entry.
- FF-X-4 / FF-d-5 (`61932465`): the journal, the complete and the cancel dialog build the crew text with `crewTextOf`
  (`src/features/field-work/format.ts`) from `crew[]`, `staffIds` and `names` in the app language («{ad} N nəfər»,
  «A + B · N nəfər», «İşçi»); the kvartal timeline `crewText` stays as sent (BR-39 has no parts).
- FF-d-1 .. FF-d-4 (`f821fb7e`): the complete preview parses `piece.rateE4` («0,035 ₼» for 350) and `piece.unit`
  `TASK` / `TREE` (TASK = the app's WORK); the plan preview leaves an unset `parcelId` / `taskTypeId` out instead of
  `''`; solution «0» L and tanks «0» are not sent.

## Journal import size refusal (FX5b, group FX5, 2026-12-02)

Inventory `docs/inventory/drafts/fx5b-import-amount-caps.md` (owner Q654 a); gate `docs/inventory/gates/fx5-group.md`
(round 2 pass). Commit `a0d20071`.

- The journal import `fwj` sends JSON rows (AN-201), not a CSV, so nothing is checked before sending; the backend's 400
  body cap (over 100 KB) now reads «Fayl çox böyükdür (100 KB-dan çox) — hissələrə bölüb ayrı-ayrı import edin» through
  the shared `importCapKey` (`src/shared/lib/importCaps.ts`, see [[ImportModal]] «Import caps»). The mock journal route
  holds the 400 body cap (`src/mocks/handlers/fieldWork.ts`). Gate round 2: a 267 734-byte paste is sent and its 400
  reads the too-large text; a small paste 200.

## Journal import toast timing (NT-37, group NT / NTF, 2026-12-04)

Gate `docs/inventory/gates/nt-group.md` G-3 (journal part), inventory `docs/inventory/drafts/nt-gate-nits.md` «NTF build».
NTF `79039938`: the journal import's `onSuccess: invalidate` (`useFieldWorkMutations.ts`) held the toast and the close
until every field-work refresh ended; now the toast and the close follow the write's answer. Live with
`GET /v1/work-entries` held 4 s: toast 126 / 84 ms, closed 465 / 920 ms (1280 / 390). Test `ntfGateNits.test.tsx`
NT-37; `fieldWorkImportIm4.test.tsx` green in the full run. The Sahə işləri view-only banner uses the [[Callout]]
`readOnly` tone (NT-10, `381c46c7`).

## Changes 2026-12-05 (group AV, slice AV1)

AV1 `05c1a191` (budget `9b8cf117`), inventory `docs/inventory/drafts/av1-shell-fieldwork.md`, group gate
`docs/inventory/gates/av-group.md` round 1 pass. Tests `av1ShellFieldWork.test.tsx` (9; 8 seen red, the 9th pins an
existing detail text).

- **FW-18 journal «Əməliyyat» column**: pinned (`md:sticky md:end-0`) only from 820 px; below it the th and the row's
  last td are static and scroll with the table, as the prototype (P:63; `JournalCard.tsx`). Gate nit G-5 kept: at 390 the
  th rests at x 1031 vs the prototype's 950 (both scroll away by the same 400 px; cause not located).
- **FW-21 complete dialog (Q713 a)**: the DOZA box header «hədd ±{pct}%» shows at open, before any quantity (the
  preview's figure, else the farm's `dosePct` from `GET /v1/farm-settings`, `farm-scope/api/farmSettings.ts`). A
  Dərmanlama / çiləmə entry linked to no recommendation shows at open «Bu dərmanlama aqronom tövsiyəsi olmadan
  aparılır. Səbəb yazın (məs. təcili sirayət, aqronom şifahi dedi) — qeydə mane olmur.» and a reason input (P:14917):
  save refused until the trimmed reason has ≥ 3 characters (`CompleteDialog.tsx`), the reason goes as `agronomyReason`
  and the detail names it. The mock `agronomyOf` (`src/mocks/agronomy.ts`) answers `NO_RECOMMENDATION` for such an entry
  (seed Sİ-014; Sİ-031 linked to AQ-001 has no box). «Materialsız tamamla» removes the box (Q38 b). Real backend:
  live since 2026-12-24 (AN-382, BR-153). `fieldWork.test.tsx` and
  `fieldWorkNormDose.test.tsx` and `e2e/fieldWork.spec.ts` now give the reason when they complete Sİ-014.
- Not verified: «hədd ±35%» from a changed farm `dosePct` live (test only, gate «Not verified»); the dose header on the
  real backend (no pending spray there).
