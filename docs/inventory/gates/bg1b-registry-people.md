# Gate: bg1b-registry-people (group gate BG1b, round 1)

Date: 2026-12-01
Checked: prototype `sources/agri FMS.dc.html` live at 127.0.0.1:8090 with owner data `agri-data-2026-11-03.json`
(Sahib `sahib@agroshefa.az` on Quba / Şamaxı, Mühasib `test@agroshefa.az`, Operator `kamran@agroshefa.az`), 1280 and
390, P:ranges per section; app http://localhost:5173 (MSW mock) `/registry/{staff,workers,users,config,customers,
suppliers,landowners}` plus readers (Maliyyə › Məsrəf salary card, salary dialog and drawer pickers, «Saxlama lotları»
pickers, `/field-work` plan drawer, `/finance` cash operation / income / export / «Dövr kilidi» / «İlkin qalıq»,
`/materials` «Alış» and tara, `/orchards` kvartal form and tenure wizard, `/plantings`, party import, `/login` of a
deactivated account), widths 1280 / 390, roles sahib, muhasib, menecer, baxis, aqronom, operator, sezonbaxis, teskilat,
bos, yeni, sezon, and «Bütün bağlar» as sahib and teskilat. Contract `api/openapi.json`, drift `src/mocks/contractDrift.ts`.
Scripts `scripts/parity/gates/bg1b/` (prefix A staff, B workers, C users, D roles / role editor, E settings, F parties /
OA2 / OA3 / OA13, G BW8c; browser lock `lock.mjs`), outputs in `out/`.
Wall time: 20:53 - 22:40 (about 1 h 47 min; seven checkers in parallel under one browser lock, most of their time spent
waiting for the lock).
Result: fail
Overall: fail (10 bug, 12 risk, 35 nit, 0 q)

Round 1 ran as seven checkers under one gate agent, one headless browser at a time (lock `scripts/parity/gates/bg1b/
lock.mjs`). Every prototype measurement below comes from a live run unless it says «code» or cites an earlier slice run.
«not verified» marks what no checker ran. Checker ids were renumbered G-1 .. G-57 across the report; checker C-1 and D-6
were the same finding (users footer) and are one row, G-18.

| Inventory                     | Result      | Open bug / risk        |
| ----------------------------- | ----------- | ---------------------- |
| registry-staff-list-rs1a.md   | fail        | G-1, G-2               |
| registry-staff-form-rs1b.md   | fail        | G-7                    |
| registry-workers-list-rs2a.md | fail        | G-12                   |
| registry-workers-form-rs2b.md | fail        | G-14                   |
| registry-users-rs3a.md        | fail        | G-18, G-19, G-20, G-21 |
| registry-roles-rs3b.md        | pass (nits) | -                      |
| registry-role-editor-re.md    | fail        | G-28, G-29, G-30, G-31 |
| registry-settings-rs4a.md     | fail        | G-36, G-37             |
| registry-settings-pay-rs4b.md | fail        | G-41                   |
| registry-party-open-au1.md    | pass        | -                      |
| registry-party-form-au2.md    | pass (nit)  | -                      |
| oa2-picker-quick-add.md       | fail        | G-45                   |
| oa3-current-product-name.md   | fail        | G-48                   |
| oa-small-slices.md (OA13)     | fail        | G-49, G-50             |
| bw8c-parties-employees.md     | fail        | G-52, G-53             |

## 1. registry-staff-list-rs1a.md

Checked: P:2694-2699, P:7136-7139, P:7634-7636, P:9594-9602, P:9617-9622, P:9674-9690, P:9746-9778, P:9855-9862,
P:10048-10068, P:16755-16758 (code); prototype facts from the inventory's live runs `scripts/parity/s3-rs/out/rs1-proto-*`
(prototype file unchanged since `4111b596`; this gate's fresh prototype list run timed out on the browser lock and was
not repeated); app `/registry/staff` 1280 / 390, Sahib on Quba Bağı, Şamaxı Bağı, «Bütün bağlar»; roles muhasib,
menecer, baxis, aqronom, operator, sezonbaxis, teskilat, bos, yeni, sezon; readers Məsrəf drawer «Tapşırıq verən» and the
salary dialog after a switch-off. Scripts `A-app-list.mjs`, `A-app-roles.mjs`, `A-app-picker-off.mjs`; outputs
`out/A-app-list-1280-{a,b,c,d}.txt`, `out/A-app-list-390.txt`, `out/A-app-roles-1280.txt`, `out/A-app-picker-off-1280.txt`.
Result: fail

Holds (measured): sub-nav heads «TƏRƏFLƏR · İŞÇİLƏR (İşçilər, Günəmuzd kateqoriyaları) · KATALOQ · SİSTEM»; the phone
«Bölmə» select order (P:7137-7138); header «İşçilər» / «Reyestr · 4 qeyd», primary 102×32 #16a34a 13px / 600 (390:
362×36); banner verbatim, #f8fafc / #eef2f6 / 10px 13px / mb 12 / 12px #64748b; search 950×33 (390: 328×33); heads
11.5px / 600 #94a3b8 12px 20px; cells name 13px / 600 #0f172a, text 13px / 400 #475569, padding 13px 20px; switch 40×22
r11 #16a34a with both prototype titles; kassa summary 12.5px / 600 #15803d / #94a3b8, underline, min-height 32, title
verbatim; pencil 32×32; sort «Ödəniş» asc / desc / off; search «sürücü» → the two drivers, «zzz» → empty text, query kept
across an orchard switch; leaver «İşdən çıxıb · 17.10.2026» #b45309 / 700 beside the off switch, row opacity .5 (Q348
a); detail 880×456 at 200,222 (350×436 at 390), pay texts (Q308 a), leaver line, relations, «Sil» 70×36 + «Redaktə et»
120×36; switch: double click opens one confirm and sends nothing, Escape cancels, a future day keeps the field error,
date `max` = today, toasts (Q303 a); delete warn «Bu qeydlə bağlı {n} iş qeydi var …», free text, Escape / outside click
keep the delete dialog (P:4183), double click «Sil» = one DELETE; roles: Mühasib writes and deletes, Menecer writes
without «Sil», Baxış / sezonbaxis four columns + read-only banner, Aqronom / Operator no Reyestr; «Bütün bağlar» 7 rows,
status as text, no switch / pencil / primary, all-farms banner (Q302 a); phone cards 340 wide, card switch (Q271 a),
leaver card opacity .6, no sideways scroll; a switched-off person leaves the Məsrəf «Tapşırıq verən» and the salary
picker and stays in the December salary list (S-28 / B-28).

| id  | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | prototype                              | app                                                                                                                                             |
| --- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| G-1 | risk     | The delete warning counts work lines only, while Q350 is accepted as b (one count of every record kind): its «Cavab:» is blank and `docs/questions/open-2026-11-23.md:10` reads a blank answer as «Tövsiyəm» accepted (Q350 at `:2482`, Tövsiyəm b, «Built: yoxlanmayıb»). The mock's `isUsed` already sees attendance, finance events, payments, kassa operations and machines and soft-deletes such a person, but `delete-impact` sends `linkedCount: workEntriesOf(...)`, so a person with salary, attendance or payments and no work line reads «Heç bir qeyddə istifadə olunmayıb — sərbəst silinir.», against owner B3 (`OWNER-QERARLAR.md:482`). Code only: no seeded person is in that state (emp-f2-3 Nərmin has no record at all). | P:9690 (counts work lines)             | `src/mocks/handlers/employees.ts:149-154`, `:159-170`, `:384`, `:431`; `CatalogDeleteDialog.tsx:53`; `az.json:666`; `out/A-app-list-1280-d.txt` |
| G-2 | risk     | The B3 «open balance» block (S-22, B-16) is not reachable as seeded: every staff person shows «Balans 0 ₼» and Elşən / Rauf / Kamran / Vasif / Nərmin open the warn or free dialog; in the owner data all three Quba staff are blocked («Açıq balans var: −1 600 ₼ …», «Sil» grey). DoD point 5 («States reachable») asks the seed to reach it; the code path (`CatalogDeleteDialog.tsx:98-105`) has no live run.                                                                                                                                                                                                                                                                                                                            | live `rs1-proto-1280-delete.txt` (L-9) | `out/A-app-list-1280-d.txt` (detail «Balans 0 ₼» for every person); `src/mocks/handlers/finance.ts:3465`                                        |
| G-3 | nit      | Row height 59 against the prototype's 69, head row 39 against 53 (prototype labels wrap). Frame residual already listed in the build section.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | L-2, L-4                               | `out/A-app-list-1280-b.txt` «L Rauf cells», «L heads»                                                                                           |
| G-4 | nit      | Phone: the leaver card puts «İşdən çıxıb · 17.10.2026» after the «Deaktiv» pill; the prototype and the app's own «Bütün bağlar» card put it in the sub line. The «Bütün bağlar» leaver card is not dimmed (opacity 1 against .6; listed in the build section).                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | L-12, P:10066-10068                    | `out/A-app-list-390.txt` «P Şamaxı cards», «P all-farms cards»                                                                                  |
| G-5 | nit      | Escape and an outside click close the detail; the prototype keeps it open. Accepted frame residual (RC1 I-29, OQ-18 / OQ-24, BG1a G-7), listed only.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | P:4183                                 | `out/A-app-list-1280-a.txt` «after Escape dialogs: 0»                                                                                           |
| G-6 | nit      | Stale row text: the Elements table keeps step-1 `api-need` with `AN-new-RS1-n` refs (now AN-245 .. AN-252, mapped in the build table); code comments and S-5 / S-21 / S-25 cite Q301 a while `open-2026-11-23.md:2007-2035` has Tövsiyəm c (blank = accepted). Behaviour at the default levels is the same.                                                                                                                                                                                                                                                                                                                                                                                                                                  | -                                      | inventory lines 136-165, 217-243; `src/features/registry/permissions.ts:7`, `:39`; `catalogTabs.ts:302`                                         |

Owner questions: none new. G-1 maps onto Q350 (accepted b), G-6 onto Q301 (accepted c), the leaver display onto Q348 a,
the card switch onto Q271 a.

Not verified: the prototype list re-run in this gate (lock timeout; facts from the inventory's 2026-11-18 runs of the
unchanged file); the blocked delete (G-2); a failed list read / delete (MSW answers inside the page); the switch's
busy spinner (one request per double click was measured); teskilat@ / bos@ inside «Bütün bağlar» (checked as Sahib);
the 390 switch confirm.

## 2. registry-staff-form-rs1b.md

Checked: P:4086-4093, P:4226-4264, P:4312-4313, P:7767-7777, P:16151-16194, P:16360-16435, P:16484-16550, P:16628,
P:16899 (code); prototype salary dialog pickers live (`A-proto-pickers.mjs`, `out/A-proto-pickers-1280.txt`) plus the
inventory's 2026-11-18 runs; app `/registry/staff` form (create, edit, driver, leaver, Menecer, Mühasib) at 1280, edit at
390; Məsrəf salary card (yeni@, «Test Bağı»), salary dialog, Məsrəf drawer pickers, «Saxlama lotları» › «Yeni lot»
pickers; add rows per role. Scripts `A-app-form.mjs`, `A-app-cascade.mjs`; outputs `out/A-app-form-1280.txt`,
`-1280-dups.txt`, `out/A-app-cascade-1280.txt`, `-1280-b.txt`.
Result: fail

Holds (measured): create card 880×836 at 200,32, title «Yeni işçi» (Q307 a), «Günəmuzd» → «Yeni işçi kateqoriyası»;
farm note verbatim; «Növ» three kinds for Sahib / Menecer, two for the Mühasib; fields 812×44, labels 12.5px / 600
#334155; name maxLength 120, gate «» / «Q» / « Q » grey, «QA» green; number filter «-5» → «5», «abc» → ''; pay-day
cases and texts; driver modes; double click «Əlavə et» = one POST, toast, row text; duplicates («qa-g BIRINCI», «ELŞƏN
QULIYEV», «Elşən Quliyev », the category «Yığım fəhləsi») field errors with the modal open (Q304 a); «Elnur Memmedov»
shows «Oxşar ad var …» and saves (Q451 b); the same name in another orchard saves; edit prefill, «Növ» hidden,
unchanged double click = one PATCH; rename clash field error; driver Saatlıq → Günəmuzd needs the day rate; leaver rules
and texts; Menecer edit: salary and pay day disabled with the note, no «Sil»; 390 edit 350×684. Cascade: salary card
text and button verbatim → form for «Test Bağı» → card «1 aylıq işçi …»; salary dialog dashed row → form over the
dialog, «Ləğv et» back, the saved person joins the month list; Məsrəf drawer «Tapşırıq verən» / «Ödəyən» end with
«+ Yeni işçi əlavə et… (tam forma)» #15803d / 700 and the saved person goes into the field (Q310 a); add row for Sahib,
Mühasib, teskilat; none for Baxış and Operator.

| id   | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | prototype                                                                                           | app                                                                                                                                                          |
| ---- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| G-7  | bug      | Two prototype person pickers lack the «+ Yeni işçi əlavə et… (tam forma)» row, a silent cut of E-27: the salary dialog «Tapşırıq verən» lists only the five people, and the storage lot «Alış» «Tapşıran» / «Ödəyən» only the four people. In the prototype both salary dialog pickers end with the row (seen live today) and the lot's `selLfT` / `selLfO` carry `_wOpt` (code). E-27 itself names «maaş» and «alış lotu», but its build ref lists 9 hosts without these two. | live `out/A-proto-pickers-1280.txt`; P:4092-4093, P:16183-16184; P:4312-4313, P:16172-16173; P:7775 | `src/features/finance/components/SalaryDialog.tsx:408-433` (no `add`); `StorageLotForm.tsx:718-742` (no `add`); `out/A-app-cascade-1280-b.txt` «addRows: []» |
| G-8  | nit      | Superseded row text: E-17 / B-17 / F-L6 say a name without accents («Elnur Memmedov») is a duplicate (Q304 a); Q451 b makes ə / e different letters with the amber note, and the app follows Q451 b. E-3 «Günəmuzd joins with RS2b» is built. Refs moved: `ExpenseCards.tsx:109` → `:119-124`, `SalaryDialog.tsx:315` → `:396`.                                                                                                                                                | -                                                                                                   | inventory lines 136, 169, 197, 219-220; `out/A-app-form-1280-dups.txt`                                                                                       |
| G-9  | nit      | The edit form's «İşdən çıxma tarixi» has no `max` (the switch confirm has `max` = today): a future day is refused only after the request (422 field error).                                                                                                                                                                                                                                                                                                                    | P:16384                                                                                             | `StaffFormDialog.tsx:437-451`; `out/A-app-form-1280.txt` «E leave field attrs»                                                                               |
| G-10 | nit      | The form opened from a cascade entry (salary card, pickers) has no «Günəmuzd» in «Növ» (`useNewStaff` passes no `onDaily`); the prototype keeps all three. A category could not go into a person picker anyway; listed for the record.                                                                                                                                                                                                                                         | P:16164, P:16367                                                                                    | `src/features/registry/hooks/useNewStaff.tsx:30-37`; `out/A-app-cascade-1280.txt` «C kind»                                                                   |
| G-11 | nit      | Escape and an outside click close the create form with typed data; focus opens on «Bağla». Accepted frame residual (RC1 I-29), listed only.                                                                                                                                                                                                                                                                                                                                    | P:4228, F-L2                                                                                        | `out/A-app-form-1280.txt` «A focus on open», «A outside click (typed)»                                                                                       |

Owner questions: none new. G-7 is settled by the prototype, E-27 and Q310 / Q311 (one text everywhere, add row for staff
writers); G-8 maps onto Q451 b; the kassa picker hand-over onto Q349 a.

Not verified: a failed save (MSW); the create form at 390; the Menecer's add row in a picker; the prototype storage lot
pickers live (code only); the other `_wOpt` pickers of P:16185-16193 (təsdiq, köçürmə, material request, fuel,
machinery driver) against their app hosts; the busy spinner on «Əlavə et» / «Yadda saxla»; the hire day's effect on the
salary month (AN-109).

## 3. registry-workers-list-rs2a.md

Checked: P:2700-2705, P:7808-7809, P:8161-8171, P:9663, P:9681-9690, P:9737-9740, P:9756, P:9775, P:9891-9899,
P:9921-9924, P:10048-10049, P:10066-10068, P:16626 (code); prototype live at 1280 (Quba list, «Kişi» header sort, edit
modal Escape / outside click: `out/B-proto-1280.txt`), the builder's `scripts/parity/s3-rs/out/rs2-proto-*` for the rest;
app `/registry/workers` 1280 / 390 (`out/B-list-app-1280.txt`, `-390.txt`, `out/B-phone-app-390.txt`), roles muhasib,
baxis, menecer, aqronom, operator, teskilat, bos, yeni, sezon, sezonbaxis at 1280 (`out/B-roles-app-1280-{a,b}.txt`),
«Bütün bağlar» and the delete flows (`out/B-allfarms-app-1280.txt`, `-blocked.txt`), the plan drawer crew picker after a
switch-off for sahib, menecer, operator (`out/B-drawer-app-1280-*.txt`).
Result: fail

Holds (measured): WL-1 sub-nav and 390 «Bölmə» position; WL-2 title / «Reyestr · 5 qeyd»; WL-3 banner verbatim 984×58
(390: 362×94) for every role (Q321 a); WL-4 no import / export (Q250); WL-5 columns, th and td styles, rows 59 = W-2;
WL-6 creation order, Test Bağı / Sezon Bağı «0 qeyd» (Q312 a); WL-7 «Günəmuzd» (Q320 b); WL-8 rate texts; WL-9 schedule
texts, weekdays sorted 0..6 = P:7809; WL-10 switch 40×22, titles, off row .5 (card .6), confirm, Escape sends nothing,
PATCH `{farmId, active, updatedAt}`, toasts, one PATCH on a double click, the off category leaves the plan drawer
picker; WL-11 .. WL-16 pencil, detail rows and links, «Sil» / «Redaktə et» sizes, free / used (Q276 b) / balance-blocked
(B3) delete texts, one DELETE on a double click, Escape keeps the ask; WL-17 roles; WL-18 «Bütün bağlar» view only,
`GET ?farmId=all` (Q200 a); WL-19 cards 340×112 / 127 with the card switch (Q271 a), card click → detail 350×399 at
20,251 (prototype 350×397 at 20,252); search texts; no sideways scroll, no /v1 or console error.

| id   | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | prototype                                                  | app                                                                                                                                             |
| ---- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| G-12 | risk     | «Bütün bağlar» lists each orchard's rows with no orchard on the row, card or detail, so same-named categories cannot be told apart: Sahib sees 9 rows with «Həmyəlidən gələnlər», «Qonaqkənddən», «Göylərdən», «Alətli işçi» twice; the two «Həmyəlidən gələnlər» details read «16 qeyd · −465 ₼ — veriləcək» and «qeyd yoxdur · 0 ₼». The prototype shows a base category once (W-9). Q313 a (per-orchard rows) and Q200 a (view only) make the duplicates expected but do not answer how a reader tells them apart; the staff tab shows the farm text (`types.ts:210`). | P:9775, P:8161-8171; builder `rs2-proto-1280-allfarms.txt` | `catalogTabs.ts:351-380` (no orchard column); `WorkerDetail.tsx:102-148`; `out/B-allfarms-app-1280.txt` «view», «detail row 0» / «detail row 5» |
| G-13 | nit      | Known frame residuals: detail and add / edit modals close on Escape / outside click (RC1 I-29, BG1a G-7); upper-case heads with a dotted İ («KATEQORİYA»); primary 147×32 (prototype 34).                                                                                                                                                                                                                                                                                                                                                                                 | P:4183, P:4228; `out/B-proto-1280.txt`                     | `out/B-list-app-1280.txt`                                                                                                                       |

Owner questions: none. G-12 maps onto Q313 a and Q200 a; neither covers the marker, so the fix (an orchard name on the
merged row / detail) is the builder's.

Not verified: BL-3 (n-a by Q312 a); a failed list / switch / delete (MSW); header sort in the app; the attendance
day-wage picker after a switch-off (P:14561, code only); confirming a used-row delete; the 1280 switch double click
(390 only); roles at 390.

## 4. registry-workers-form-rs2b.md

Checked: P:7808-7824, P:8211, P:8379-8382, P:16364-16372, P:16420-16432, P:16452, P:16490-16494, P:16551-16558, P:16899
(code); prototype live at 1280: add modal and the Sefeviler edit with Escape / outside click (`out/B-proto-1280.txt`),
the builder's `rs2-proto-1280-{add,edit}.txt` and `rs2-proto-390-phone.txt`; app add / edit / duplicates / «Növ» at 1280
(`out/B-form-app-1280-{add,dup,edit}.txt`), 390 (`out/B-phone-app-390.txt`), plan drawer full form for sahib, menecer,
operator (`out/B-drawer-app-1280-*.txt`). Owner answers Q307, Q315 (corrected), Q316 .. Q319, Q351, Q277, Q248, Q215,
Q246, Q451 b.
Result: fail

Holds (measured): WF-1 «Yeni işçi kateqoriyası» 880×598 at 200,151 (prototype 880×587 at 200,157); WF-2 farm note;
WF-3 «Növ» switch to «Yeni işçi» and back (Q307 a), no «Növ» on an edit; WF-4 name gate and max 120; WF-5 / WF-6 rate
filters; WF-7 three modes; WF-8 N «0» / «61» / «1,5» field error with save grey (Q316 a), «60» green; WF-9 first day
prefilled and required (Q315 a corrected); WF-10 weekday chips and «Hansı günlər *» (Q317 a); WF-11 save colours; WF-13
POST body and toast; WF-14 / WF-17 duplicates and rename clashes as field errors (Q215 a, Q246 a, Q318 a), «GOYLERDEN» /
«Göylərdən.» new names (Q451 b); WF-16 edit prefill; WF-18 schedule back to «Ümumi» → `paySchedule: null`; WF-19 PATCH;
WF-24 one POST on a double click; WF-25 drawer row for Owner / Manager, none for Operator (Q277 b), saved category goes
into the line, a duplicate picks the existing one with the toast (Q319 a, Q248 a), a staff name stays a field error (Q351
a); BF-33 390 sizes; no console error.

| id   | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                  | prototype                                 | app                                                                                                                                                                                 |
| ---- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-14 | bug      | Rates the prototype accepts leave «Əlavə et» / «Yadda saxla» grey with no message: women's rate «0» (the prototype saves the category with no women's rate: the gate checks only the required fields, the write keeps `rtF>0`), and «12.» or «,5» in either rate (prototype `nn` reads 12 and 0,5). A dead grey button with no reason, while every other refused input of this form shows a field error. | P:16424-16430, P:16551-16553, P:8379-8382 | `WorkerCategoryFormDialog.tsx:26-27` (`isAmount` `^\d+([.,]\d+)?$` and > 0), `:110`; `out/B-form-app-1280-add.txt` «rateF «0»», «rate «12.»», «rate «,5»»: `dis=true`, `alerts: []` |
| G-15 | nit      | Superseded row text: WF-9 build row «hint «boşsa bu gün», empty = today» and «Q315 a»; the app follows Q315 a corrected (required, prefilled, no hint).                                                                                                                                                                                                                                                  | -                                         | `registry-workers-form-rs2b.md:310`; `out/B-form-app-1280-add.txt`                                                                                                                  |
| G-16 | nit      | `docs/API_NEEDS.md:267` (AN-254) still describes `{mode: EVERY_N, everyDays, startDate …}`; openapi and the app use `paySchedule {everyDays, startOn} \| {weekdays} \| null`.                                                                                                                                                                                                                            | -                                         | `docs/API_NEEDS.md:267`; `WorkerCategoryFormDialog.tsx:114-124`                                                                                                                     |
| G-17 | nit      | The 422 first-day text has a literal «N» («… ən gec isə N gün sonra ola bilər.»): the typed value is not put in. Not reached live.                                                                                                                                                                                                                                                                       | -                                         | `az.json:1239` `startDateRange`                                                                                                                                                     |

Owner questions: none (G-14: Q316 / Q317 a cover N and weekdays only; the prototype rule P:16553 is the reference).

Not verified: the 403 `3.10.5-pay-schedule` and 422 `paySchedule.startOn`; a failed save (MSW); the drawer full form at
390 and from a Şamaxı drawer; a person saved through «Növ» into a drawer line; the similar-name note on this form (BG1a
BW1 rows; this run clicked before the 300 ms debounce, no evidence either way).

## 5. registry-users-rs3a.md

Checked: P:2706-2720, P:4411-4443, P:9594-9614, P:10070-10089, P:16331-16332, P:16343, P:16424-16432, P:16478-16480,
P:16585-16590, P:16629, P:16719-16734; prototype live 1280 / 390 (Sahib, Mühasib reader; `out/C-proto-{1280,390}-*.txt`
through `C-run.mjs` = slice script `scripts/parity/s3-rs/rs3-proto.mjs` under the lock; the 390 scroll part timed out on
the lock, `scripts/parity/s3-rs/out/rs3-proto-390-scroll.txt` of 2026-11-18 cited); app `/registry/users`,
`/registry/staff` kassa cell, `/login` (deactivated account), `/finance` «Dövr kilidi» (delegate effect), 1280 / 390,
roles sahib, muhasib, menecer, aqronom, operator, baxis, sezonbaxis (URL), teskilat, bos, yeni, sezon, sahib «Bütün
bağlar» (`out/C-users-app-{1280,390}.txt`, `out/C-kassa-app-{1280,390}.txt`, `out/C-edges-app-{1280,390}-*.txt`,
`out/C-delegate-app-1280.txt`). Decisions Q322 .. Q335, `docs/questions/open-2026-11-23.md` (rule at :10), RE4 / BW8c4 /
BW8d4 / OA11 rows.
Result: fail

Holds (measured): «Sistem» head and items, phone «Bölmə» order; non-Sahib roles on `/registry/users` land on
`/registry/customers`, aqronom on `/orchards`, operator on `/field-work` (Q322 a); header / banner (Q329 a invite
sentence); card head, th, rows 55, avatar, note cut at 45 + «…», role pill, own badge, switch titles (P:10080-10084),
kassa button, «qeydə bax» → `/registry/staff?open=emp-f1-1`, pencil on every row but the signed-in user (Q324 a). Form:
roles Sahib last (Q331 a, Q335 a), save gate, e-mail and name errors (Q332 a, AN-263), one POST on a double click (1280
and 390), invite toast and «dəvət gözləyir» (Q323 b), note max 500 (OA11), edit actions and toasts. Switch-off asks,
toasts, one toast on a double click. Deactivated sign-in: red box «Bu hesab deaktiv edilib — giriş bağlıdır. …» (OQ-7 a,
Q429 a). Kassa: Sahib row toast, user modal 880 (350) with a box per scope orchard, lock box, grant toast, take-away
confirm (Q328 b), one PUT on a double click, deactivated person «Deaktiv şəxsə kassa icazəsi verilmir.»; staff cell for
the Sahib, text for muhasib / menecer (Q327 a); the delegate sees «Sizə həvalə edilib …» in «Dövr kilidi», baxis@ the
read-only notice. «Bütün bağlar» same rows. 390 table scrolls inside the card (360 / 826) as the prototype. Other
organisations' owners see their own rows.

| id   | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | prototype                                                     | app                                                                                                                                                                                                          |
| ---- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| G-18 | bug      | The users-card footer still says «Rollar sabitdir (altı rol); giriş nəzarətini backend icra edir. …» (en «The roles are fixed (six roles)») on the page that shows «Yeni rol» and the per-farm role editor (RE, Q458 b). Q352's revised Tövsiyəm a (`open-2026-11-23.md:2526-2545`, unanswered = accepted by `:10`) and Q329 a replace it with «Rol icazələri hər bağda ayrıca seçilir; giriş nəzarətini backend icra edir.»; the question file calls the built sentence «artıq səhvdir». (Found by checkers C and D.) | P:2719 (demo sentence)                                        | `src/shared/i18n/locales/az.json:433`, en.json same key; `UsersView.tsx:224-226`; `out/C-edges-app-1280-frame.txt`, `out/C-users-app-390.txt`, `out/D-app-who-1280.txt` W2                                   |
| G-19 | bug      | «Yeni istifadəçi» opens with «Bütün bağlar» ticked, so a role picked at the top silently covers every farm. Q354 Tövsiyəm b (`open-2026-11-23.md:2569-2589`, «Cavab:» blank = accepted): nothing ticked, save only with at least one farm + role; «Built: yoxlanmayıb». The `MORNING_QUESTIONS.md:1645-1652` copy still shows «Default: a»; the open file is the newer collection and its rule decides.                                                                                                                | P:16332 (starts at «Bütün bağlar»)                            | `UserFormDialog.tsx:53` `useState(row?.allFarms ?? true)`; `out/C-edges-app-1280-form.txt`, `-390-form.txt` «ticked on open: true»                                                                           |
| G-20 | bug      | No «Son giriş» column on the desktop users table: Q355 Tövsiyəm b (`open-2026-11-23.md:2591-2610`, blank = accepted) adds it from `lastLoginAt` (3.02-users.md:39, :120), which the row already parses and drops. Missing inventory row. Same two-file note as G-19 (`MORNING_QUESTIONS.md:1654-1660` Default a).                                                                                                                                                                                                      | P:2712-2717 (no column)                                       | `UsersView.tsx:115-126` (seven columns); `usersApi.ts:40`, `:57`; `out/C-edges-app-1280-frame.txt` «N columns»                                                                                               |
| G-21 | bug      | «Dövr kilidini idarə edir» for a deactivated user (Səbuhi Nəsirov) shows the generic «Xəta baş verdi. Yenidən cəhd edin.»: the mock refuses 422 `3.2.5-inactive`, which the kassa switches of the same dialog turn into «Deaktiv şəxsə kassa icazəsi verilmir.», but the lock box does not; «yenidən cəhd edin» invites a retry that cannot pass.                                                                                                                                                                      | P:9612-9613 (no refusal in the prototype)                     | `UserKassaCell.tsx:35` `toast.error(t(errorMessageKey(error)))` vs `KassaPermissionDialog.tsx:78-85`; `src/mocks/handlers/users.ts` period-lock-delegate; `out/C-edges-app-1280-kassa.txt`, `-390-kassa.txt` |
| G-22 | nit      | Superseded row texts: I-13 «generic 401» (now 403 `3.1-deactivated` with its own text, OQ-7 a / Q429 a); I-7 «backend order» and B-3 «no paging» (BW8d4 D4-1); I-9 / I-27 «six roles», one role select (RE3-10, RE4-9 a, RE4-12); I-30 / I-31 omit the OA11 note (Q519 b); «Not verified live» items 1-2 are now verified.                                                                                                                                                                                             | -                                                             | inventory lines 152-188, 406, 452-455; `out/C-users-app-1280.txt`, `out/C-edges-app-1280-signin.txt`, `out/C-delegate-app-1280.txt`                                                                          |
| G-23 | nit      | Accepted frame residuals, listed only: Escape / outside click close the user form, edit and kassa modal; focus opens on «Bağla»; kassa overlay z 60 and no card shadow (prototype z 65, shadow); double clicks write once and the deactivation asks first (owner rules). RC1 I-29 / OQ-18 / OQ-24.                                                                                                                                                                                                                     | P:4228, P:4413; `out/C-proto-1280-userform.txt`, `-kassa.txt` | `out/C-edges-app-1280-form.txt`, `-kassa.txt`; `out/C-kassa-app-1280.txt`                                                                                                                                    |
| G-24 | nit      | The edit's read-only e-mail field looks editable (white background, same border); only typing shows it is locked (Q332 a).                                                                                                                                                                                                                                                                                                                                                                                             | P:16478                                                       | `UserFormDialog.tsx:189`; `out/C-edges-app-1280-form.txt` «F edit e-mail readonly»                                                                                                                           |

Owner questions: none new. G-18 maps onto Q352 / Q329 (Tövsiyəm a), G-19 onto Q354 (Tövsiyəm b), G-20 onto Q355
(Tövsiyəm b), each accepted by the blank-answer rule of `open-2026-11-23.md:10`.

Not verified: the kassa modal read-failure state; the request-button spinner while in flight (one request per double
click measured); the «Bütün bağlar» «qeydə bax» farm switch (script timeout); the staff cell texts for baxis@ /
teskilat@; a kassa change reaching a finance payer picker (API test only; see section 15 for the cash-operation list);
the prototype 390 table-scroll re-run (lock timeout).

## 6. registry-roles-rs3b.md

Checked: P:2721-2731, P:4145-4179, P:7858-7878, P:10090-10120, P:16331, P:16344, P:16591-16593 (code) and live at 1280 /
390 (Sahib, Mühasib, Operator `kamran@agroshefa.az`; `out/D-proto-{1280,390}.txt`); app `/registry/users` as sahib@ on
Quba / Şamaxı / «Bütün bağlar» (`out/D-app-matrix-{1280,390}.txt`), non-owners and other owners
(`out/D-app-who-1280.txt`), effects as operator@ (`out/D-app-effects-1280.txt`, `-effects2-1280.txt`).
Result: pass (nits G-25 .. G-27 listed; the level-effect findings are filed under RE, section 7)

Holds (measured): card 984×644 at 1280 on both sides, radius 14, border; head, legend (click clause dropped, Q334 a),
«Yeni rol» 90×31 equal; th, header row 41, body rows 45, row label and cell styles, ✓ / ◐ / · colours; tooltips
«{role} · {module}: tam | baxır (yalnız oxu) | görmür»; the 12 modules in prototype order; pencils 16×16 with the title,
none on the Sahib column (P:10096); a cell click opens and sends nothing (P:10094-10095); 390 table scrolls inside a 360
card, no page overflow. Columns are the six app roles (Q335 a). Non-owners never reach the card (Q322 a). J-20 module-less
sign-in refusal and J-21 nav / landing / banner effects hold (section 7).

| id   | severity | finding                                                                                                                                                                                                                                                                           | prototype                | app                                                         |
| ---- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | ----------------------------------------------------------- |
| G-25 | nit      | Superseded row text: J-9 / J-16 `coming-soon` (AN-268, Q333 a) and J-10 .. J-19 `deferred` (Dəq 5 a) are built by RE (Q458 b); B-20 «Bütün bağlar: the same matrix» is now the note (Q481 a); the counts line is stale; `docs/API_NEEDS.md:281` AN-268 still reads «after MVP-1». | P:2728, P:4145-4179      | `out/D-app-matrix-1280.txt` A1, A7; inventory lines 220-234 |
| G-26 | nit      | At 390 the «Modul» column is 128 wide (prototype 177), so «Bağlar & Torpaq» wraps and row 2 is 55 high (prototype 45): six wider role columns with pencils (table 621 vs 520).                                                                                                    | `out/D-proto-390.txt` P1 | `out/D-app-matrix-390.txt` A1                               |
| G-27 | nit      | Upper-case labels «SAHİB», «MÜHASİB» (az locale) vs prototype «SAHIB», «MÜHASIB»; listed in the RS3b build «Differences left».                                                                                                                                                    | P1 th                    | A1 th                                                       |

Owner questions: none. The prototype accepts a role named «Menecer» (P:7858, live P4); the app refuses it as a duplicate
of its system role, consistent with Q335 a.

Not verified: the prototype's sign-in refusal toast; the 390 run of the Şamaxı / «Bütün bağlar» part (farm switch
timeout at 390; checked at 1280).

## 7. registry-role-editor-re.md

Checked: prototype modal / delete / form runs (`out/D-proto-*.txt`) and the builder's
`scripts/parity/s3-re/out/re-proto-1280-effect.txt` E2-E5; app RE1 / RE2 (`out/D-app-matrix-{1280,390}.txt`), RE3
(`out/D-app-newrole-{1280,390}.txt`), RE4 (`out/D-app-copy-1280.txt`), RE5 (`out/D-app-effects-1280.txt`,
`out/D-app-effects2-1280.txt`, `out/D-app-export-1280.txt`, `out/D-app-who-1280.txt`); answers Q458 b, Q481 .. Q492, Q575 ..
Q580, Q352, Q588, Q589; AN-12, AN-267, AN-268, AN-271, AN-308 .. AN-314 exist in `docs/API_NEEDS.md`.
Result: fail

Holds (measured): RE1 modal 880 (350 at 390), overlay, title and farm line, note; Operator levels equal to the
prototype; segment sizes and colours equal at both widths; same level → no request; one PUT per pick with `{farmId,
level, updatedAt}`, one PUT on a double click and on two rows in one tick; at 390 every segment disabled with a spinner
while a write runs; Escape / outside click keep the modal (prototype the same), × closes; Şamaxı keeps its own matrix
(RE4-1); «Bütün bağlar» note and disabled buttons (Q481 a). RE2 toggle rows, Operator defaults, Sahə işləri → Baxır
locks its three switches and back (Q484 a); Reyestr salary / delete not locked (Q575 c). RE3 form 420×238 / 350×218, max
120, gate, duplicates of system and created roles refused under the field (422 `3.10.5-unique`), one POST, new column,
user-form option; «Rolu sil» styles, ConfirmDialog, used note, one DELETE, column and option gone; system roles no delete
(Q485 c). RE4 copy dialog and one `POST /v1/roles/copy`; user form per-farm role pickers (RE4-10). RE5 operator@: landing,
nav, Sahə işləri banner (E2 / E3), redirects (RE5-4), money toggle shows Materiallar amounts (RE5-8), all modules Görmür
→ sign-in refused with the RE4-14 text.

| id   | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | prototype                                       | app                                                                                                                                                                              |
| ---- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-28 | bug      | A level the Sahib grants does not open the module: after Operator · Maliyyə → «Baxır» on Quba, operator@ opens Maliyyə and gets «Bu əməliyyat üçün icazəniz yoxdur.» with «Yenidən cəhd et»; `GET /v1/seasons`, `/v1/fin-categories`, `/v1/parties` answer 403. The prototype opens it with the read-only banner and «İxrac» (E4); RE5-2 / RE5-3 and Q579 a. The builder's RE5 run had no 4xx (`scripts/parity/s3-bw/out/re5-app-1280.txt:86`), so a later slice brought it: the mock guards take a role list with no `module` option.                                               | P:8586, P:7871; `re-proto-1280-effect.txt:6` E4 | `out/D-app-effects2-1280.txt` F1; `out/D-app-effects-1280.txt` E1; `src/mocks/handlers/plantings.ts:1215`, `src/mocks/handlers/finCategories.ts:165` (`guard(request, READERS)`) |
| G-29 | bug      | «Pul məbləğlərini görür» off does not keep the money files away: the finance «İxrac» drawer offers «Maliyyə qeydləri», «Maya dəyəri cədvəli», «Maya izahatı», «Audit jurnalı» to the Operator with Maliyyə «Baxır» and money off; «İxrac et» then fails «Fayl hazırlanmadı — yenidən cəhd edin.» (403 `/v1/exports/preview`, `/v1/exports`). `FinanceView` passes `seesMoney` as a constant true. Against RE5-7, Müzakirə 1f (R-63) and Q488 a «Built». The finance page itself also shows amounts to that role (19 «₼» lines); Q488 a does not say which screens follow the toggle. | P:14231 (`_exM`)                                | `src/features/finance/components/FinanceView.tsx:281`; `out/D-app-export-1280.txt` X1; `out/D-app-effects-1280.txt` E1                                                           |
| G-30 | risk     | Owners whose scope is not every farm (yeni@, sezon@) see «Yeni rol», «Başqa bağdan köçür» and pencils enabled; a level pick saves, but «Yeni rol» is refused 403 «Rolları yalnız bütün bağları əhatə edən Sahib dəyişə bilər.» with the form open. The control is shown to a caller who can never use it (same pattern as BG1a G-3), and the refusal contradicts the level pick that just saved. Copy / delete for them not run.                                                                                                                                                     | n-a                                             | `out/D-app-who-1280.txt` W2; `RoleMatrixCard.tsx:142-167`                                                                                                                        |
| G-31 | risk     | The four «Silə bilər» toggles under Bağlar & Torpaq, Əkmələr, Materiallar and Maliyyə are shown and writable but change nothing (RE5-D3); Q580 default a («hər modulun silmələrinə bağlansın», «düymə görünür, Sahib onun işlədiyini gözləyir») is «Built: hələ yox» with no slice named.                                                                                                                                                                                                                                                                                            | n-a (P:4153-4159 no toggles)                    | `out/D-app-matrix-1280.txt` A2; `MORNING_QUESTIONS.md` Q580                                                                                                                      |
| G-32 | nit      | Stale text after FX3a (`bb4cf8e`): RE3 built says `GET /v1/custom-roles` and 409 `DUPLICATE` (now `GET /v1/roles` and 422 `3.10.5-unique`); the create body carries `baseRole: VIEWER` (Q588 a); `docs/API_NEEDS.md:318` AN-310 keeps the old shape; «Not verified live: Everything on the app side» (line 759) is stale.                                                                                                                                                                                                                                                            | -                                               | `out/D-app-newrole-1280.txt` N4 / N6                                                                                                                                             |
| G-33 | nit      | After × the focus goes to `BODY`, not back to the column pencil that opened the role modal.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | focus stays on the page                         | `out/D-app-matrix-1280.txt` A5                                                                                                                                                   |
| G-34 | nit      | operator@ on Materiallar & Anbar (default Baxır) gets a silent 403 on `GET /v1/materials/catalog?farmId=f1` at every visit, also before any role change (console error, screen fine).                                                                                                                                                                                                                                                                                                                                                                                                | -                                               | `out/D-app-effects2-1280.txt` F0 / F1                                                                                                                                            |
| G-35 | nit      | Role modal overlay z 60 vs prototype 80 (shared frame); modal 774 high vs 673 (RE2-D2 accepted).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | P2 z 80, 880×673                                | A2 z 60, 880×774                                                                                                                                                                 |

The users-card footer (G-18, section 5) is also an RE effect: RE made that sentence false.

Owner questions: none new. The 60-character name limit and system-name check are Q589 (open, «Built: hələ yox»); the
four non-Reyestr delete toggles are Q580 (G-31); which screens hide money with the toggle off falls under Q488 a (G-29
second sentence): the builder states it rather than asking again.

Not verified: RE1-9 (409 stale from another session); the failure paths RE1-8 / RE2-8 / RE3-8 / RE4-7; RE4-8 (a new
farm's seeded matrix); RE4-12 / RE4-15 (builder's run only); RE5-10 .. RE5-15 toggle effects (day rate, cancel, PHI,
salary, lock, Reyestr delete); RE5-17 re-read on window focus; copy / delete as yeni@ / sezon@; RE4 / RE5 at 390.

## 8. registry-settings-rs4a.md

Checked: P:2750-2826, P:7593, P:7756, P:7925, P:8440-8450, P:9959-10024, P:10055-10064, P:10678, P:11275, P:12312,
P:14739-14755 (code) and live (Sahib Quba / Şamaxı, Mühasib; `out/E-proto-1280.txt`, `-390.txt`); app `/registry/config`
1280 / 390 (Sahib f1 / f2, muhasib, menecer, baxis, sezonbaxis, aqronom, operator, teskilat, sahib «Bütün bağlar», bos,
yeni, sezon; `out/E-app-layout-{1280,390}.txt`), edge set on every typed row (`out/E-app-edges-{1280,390}.txt`), readers
`/orchards`, `/orchards/f2k2`, new kvartal form, `/field-work`, `/plantings`, `/materials` tara, lot options
(`out/E-app-readers-1280.txt`).
Result: fail

Holds (measured): title / subtitle, no header button / search / table; four cards (no «Brauzer yaddaşı», Q344 a), card,
head, row, label, description, control column and input / segment styles equal to the prototype, hints; 390 cards x 14
w 362, controls under the text, rows 118-171 (prototype 123-175), phone select, no sideways scroll. Edge set: '' /
spaces «Bu sahə məcburidir»; range errors for lease (1-366), tara / lot, dose, norm, row spacing; each error sends
nothing; valid values save; the same value again, focus + Tab ×2: no request; Escape keeps the typed value (prototype
the same); Enter saves; ✓ double click one PATCH, ✓ disabled with a spinner while a PATCH runs; chips disabled while
saving, the current chip sends nothing; fuel and window disabled under «Tezliklə» (Q339 b); an invalid draft is gone
after an orchard switch. Per orchard values kept. Readers live: level names rename settings labels, `/orchards`,
`/field-work`, `/plantings`; start point and row spacing prefill the new kvartal form; lease 40 / 41 days hides / shows
the f2k2 banner (`<` rule P:10678); tara days drive `isWarn` and the tara screen; lot days drive `defaultWarnDays`. Roles:
non-Sahib readers callout, no controls, values as text, window «Son 7 gün» (Q341 a); Aqronom / Operator no Reyestr;
«Bütün bağlar» «Bağ seçin — hər bağın öz dəyəri» (Q336 a); yeni@ / sezon@ write their own orchard.

| id   | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                            | prototype                                      | app                                                                                                                                                    |
| ---- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| G-36 | risk     | Two rows saved one right after the other: the second PATCH carries the token read before the first save and is refused 409, so the field shows «Qeyd başqa istifadəçi tərəfindən dəyişdirilib — …» though nobody else wrote. The mutation only invalidates after a save (no cache write of the answer's `updatedAt`), so any row saved before the refetch lands fails. Measured with lease «100» then tara typed and left at once. | every blur persists, no conflict (P:9972-9978) | `out/E-app-edges-1280.txt` «two quick saves» (both bodies `updatedAt 2026-09-24T08:00:00.000Z`); `farmSettings.ts:226-245`; `SettingsView.tsx:160-163` |
| G-37 | risk     | The read-only callout tells every non-Sahib reader «Tənzimləmələri Sahib yazır; Sahib bu bağda sizə aça bilər.», but no control opens the settings to anyone: Q578 a (later than Q468 a) «Tənzimləmələr yalnız Sahibdə; açmaq üçün sonra ayrıca qərar», Built a; `permissions.ts:24-29` «No toggle opens it yet». The text promises a path that does not exist.                                                                    | P:285-287 banner                               | `az.json` `registry.settings.readOnly`; `out/E-app-layout-1280.txt` roles; `MORNING_QUESTIONS.md:1949-1956` (Q468), `:3211-3220` (Q578)                |
| G-38 | nit      | Empty rule differs between settings the backend does not store: start point '' sends null and shows the default; row spacing, tara and lot '' give «Bu sahə məcburidir»; the comment `SettingControls.tsx:81-84` and the Q516 Built line say empty = default.                                                                                                                                                                      | P:7593, P:8440-8450                            | `out/E-app-edges-1280.txt`; `SettingsView.tsx:297-322`, `:364`, `:373`                                                                                 |
| G-39 | nit      | Superseded row texts: S-11 «empty = null = default» (Q516 a); S-24 «≥ 1» (now 1-366); the header's «AN-new-RS4-1 .. 6»; S-14 «Sahib and Menecer write» (Q340 b, Q578 a); «Differences left» without Q516 a.                                                                                                                                                                                                                        | -                                              | inventory lines 30, 138, 361, 374, 394-396                                                                                                             |
| G-40 | nit      | Accepted residual heights: number rows 65 (67), segment rows 64 (65), dose row 83 (100, Q358 a); row spacing «2,2» (Q359 a). Listed in the inventory.                                                                                                                                                                                                                                                                              | `out/E-proto-1280.txt`                         | `out/E-app-layout-1280.txt`                                                                                                                            |

Owner questions: none. G-37 maps onto Q578 a (the text follows it, or the owner re-opens Q468).

Not verified: the dose and norm limits in the complete dialog on screen (unit tests only,
`registrySettingsRs4a.test.tsx:356-370`); the Xəbərdarlıqlar window chips (module not built, Q339 b); a real backend
409 / 422 text per field; the 390 edge set beyond keys / busy / Escape.

## 9. registry-settings-pay-rs4b.md

Checked: P:2798-2803, P:4042-4047, P:7799-7828, P:9993-9995, P:10007-10016, P:16875-16877 (code) and live (Şamaxı month
row and confirm 1280 / 390, Mühasib; `out/E-proto-{1280,390}.txt`); app «Əmək & Ödəniş» 1280 / 390
(`out/E-app-pay-1280.txt`, `-pay-seg-1280.txt`, `-pay-390.txt`), Kassa «Bu gün» salary groups; roles muhasib, menecer,
baxis, teskilat / sahib «Bütün bağlar», yeni, sezon; the 409 of another tab.
Result: fail

Holds (measured): period «2 həftəlik» → one PATCH `wagePayPeriod BIWEEKLY` + toast; day «B.» → `wagePayWeekday 0` +
toast (P:10015 label); Şamaxı keeps its own; row heights 83 / 100 / 64 (prototype 83 / 100 / 65), descriptions verbatim;
segment widths; current option sends nothing; set month text + «dəyişdirilmir»; Şamaxı month input 170×44 `max` 2026-12;
«Təsdiqlə…» disabled while empty, 2027-01 disabled with «Cari aydan sonrakı ay seçilə bilməz.» (Q342 a); 2019-01 → one
PUT, 422 text under the field; «Geri» keeps the month; orchard switch empties it (Q343 a); confirm busy, one PUT; toast
and row text after save; Kassa «Bu gün» then lists the months; another tab's month first → toast and the row reads it
(P-16). Readers: non-Sahib see the values and «yazılmayıb — yalnız Sahib yazır» (P:10012); «Bütün bağlar» texts (Q336 a);
no storage card (Q344 a).

| id   | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | prototype                          | app                                                                                                                                                                           |
| ---- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-41 | risk     | Archived orchard (owner decision 6a, 2026-11-30, newer than the inventory): `canWriteSettings` turns the page read-only for the Sahib there, so he gets the callout about himself, while the salary start row still offers the month input and «Təsdiqlə…» because it keys on `role === 'OWNER'`; salary start is not among the archived farm's writes. No row covers the archived state and the mock seeds no archived farm (code only). Same defect as BG2 round 1 G-7 (one fix closes both). | n-a                                | `registry/permissions.ts:24-29`; `auth/permissions.ts:266-284`; `SettingsView.tsx:108`, `:117`, `:130`; `SalaryStartRow.tsx:90-118`; `mocks/handlers/farmSettings.ts:271-281` |
| G-42 | nit      | The month input has `max` but no lower bound: 2019-01 opens the «DƏYİŞDİRİLMİR» confirm and only after «Təsdiq edirəm» the backend's 36-month window refuses it. Within Q342 a; UX residual.                                                                                                                                                                                                                                                                                                    | P:10013                            | `out/E-app-pay-1280.txt` «2019-01 confirm»; `SalaryStartRow.tsx:95-106`                                                                                                       |
| G-43 | nit      | Confirm frame residuals (shared ConfirmDialog, listed in the inventory): 440×242 (prototype 440×187), 390 350×222 (187), title 16 (15), text 13.5 (13), buttons 39 high (44), overlay z 60 (90); Escape / outside click close it.                                                                                                                                                                                                                                                               | `out/E-proto-1280.txt`, `-390.txt` | `out/E-app-pay-1280.txt`, `-390.txt`                                                                                                                                          |

Owner questions: none.

Not verified: the Kassa crew schedule chip after a period pick (not found on the Kassa view read; the due-date rule
matches P:7799-7807 in `mocks/handlers/finance.ts:484-501`); the staff form hire-date label and salary months against the
start month; the alert P:14661 (Xəbərdarlıqlar not built); the archived-farm state (G-41).

## 10. registry-party-open-au1.md

Checked: P:2833, P:2836, P:9783-9806, P:10049, P:10066-10068 (code); prototype live 1280 / 390 Müştərilər, Torpaq
sahibləri, Mühasib (`out/F-au1-proto-{1280,390}.txt`); app `/registry/customers`, `/suppliers`, `/landowners` 1280 / 390
as sahib, sahib «Bütün bağlar», baxis, muhasib, teskilat, sezon, yeni (`out/F-au1-app-{1280,390}.txt`).
Result: pass

Holds (measured): 1280 every text cell (Ad, Növ / Kateqoriya, Telefon off the link, Ünvan, VÖEN, Qeyd) is pointer and
opens the detail; Balans, Status and action cells open nothing, as the prototype row (cells 0-5 open, 6-8 not); row hover
#f8fafc both sides; a double click gives one detail; Enter / Space on the name button open it; phone link `tel:` «Zəng
et». Torpaq sahibləri the same; landowner detail without «Kateqoriya» (Q141 b). «Bütün bağlar» and the Viewer: same
targets. 390: the card opens the detail from name, sub line, balance, status pill and empty bottom (prototype the same);
«Redaktə» opens only the edit; the switch only its confirm; double click one detail.

No findings.

Not verified: a click on the `tel:` link itself (it dials).

## 11. registry-party-form-au2.md

Checked: P:16337-16339, P:16423, P:16430, P:16435, P:16447-16472, P:16521-16531 (code); prototype live 1280 / 390
(`out/F-au2-proto-{1280,390}.txt`); app Registry form 1280 / 390 (`out/F-au2-app-1280.txt`, `-390-p1.txt`, `-p2.txt`), the
full-form readers Gəlir / Məsrəf / Sərmayə / Alış / Tara alış / land wizard, double click and «Bütün bağlar» at 1280 / 390
(`out/F-au2-readers-{1280,390}-{1,2}.txt`); AN-278, OQ-18 / OQ-24, Q422, Q451 b, Q505, Q509.
Result: pass (nit G-44 listed)

Holds (measured): save gate grey at «», «a», « a », green at «ab», « a b », «12», identical to the prototype; Enter on
empty sends nothing; 130 → 120 both sides; phone filter values equal to the prototype, max 20; placeholders per type
equal, az and en; address / note 201 → «Ən çox 200 simvol yazın», no request (Q509 a); same-type duplicate → «… artıq
var — mövcud {növ} seçildi.», modal closed; switched-off → «söndürülüb» text, form stays (Q505 a); cross-type clash text
(Q422 a); renames; one POST on a double click; readers put the existing or new party into the caller's field at both
widths; «Bütün bağlar» no create button.

| id   | severity | finding                                                                                                                                                                                                                                                                                                                                                             | prototype                  | app                                            |
| ---- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- | ---------------------------------------------- |
| G-44 | nit      | Superseded row text (app follows the newer decisions): B-10 «bakı marketləri asc», B-11 «Aaf Meyve MMC» and the land wizard «quba belediyyesi» are no longer duplicates under Z-18 / Q451 b (amber note, new party saved); F-16 / B-17 text «(i/ı, ə/e, boşluq …)» is now «(hərf ölçüsü və i/ı fərqi eyni ad sayılır)»; F-11 «no length limit» is now 200 (Q509 a). | `out/F-au2-proto-1280.txt` | `out/F-au2-app-1280.txt`; `schemas.ts:124-136` |

Not verified: B-17 .. B-19 renames at 390 on the prototype (card locator timeout). A renderer crash («Page crashed») hit
one app page twice at the double-click step; three isolated probes (`out/F-au2-crash-*.txt`) and the readers run's double
click (one POST) did not reproduce it; cause not traced (machine load from parallel gates likely, not proven).

## 12. oa2-picker-quick-add.md

Checked: Q462 b, Q436 a, Z-18 (vault `3.10-registry.md:95`), P:7660, P:15489-15494 (code); app Gəlir «Müştəri», Məsrəf
«Kateqoriya», Alış «Təchizatçı» 1280 / 390 (`out/F-oa2-app-{1280,390}.txt`).
Result: fail

Holds (measured): O-1, O-2, O-3, O-7 no add row, no note; O-9 empty / «A» the full-form row; O-10 «meyve» lists «Aaf
Meyvə MMC» and offers the add; O-4 note «Oxşar ad var: «Aaf Meyvə MMC». …» rgb(146,64,14) with the quick add; O-5 / O-8 /
O-15 double click one POST with the trimmed name, picked; O-14 Escape closes the list, no POST; O-16 clearing drops the
note; O-11 / P-1 another type's name → clash toast; switched-off → «söndürülüb» toast (Q505 a); P-5 / P-6 suppliers.

| id   | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | prototype                                      | app                                                                                                                                                                  |
| ---- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-45 | bug      | The picker's amber «Oxşar ad var» note uses the prototype search fold (case, İ/I/ı, ə/e), not the backend similar key Z-18 / Q462 b name (`catalogue_similar_key`: also ö/o, ü/u, ç/c, ş/s, ğ/g, spaces and punctuation dropped). «aaf meyvə mmc» (two spaces) in the Gəlir picker shows no note, only «+ «aaf meyvə mmc» — yeni müştəri kimi əlavə et», while the registry full form shows the note for the same kind of input. «Samaxi …» next to «Şamaxı …» or «X MMC.» next to «X MMC» fail the same way (code, not run). | n-a (Q462 b replaces P:7660 for the quick add) | `src/shared/ui/SearchSelect.tsx:46-47` `fold`, `:97-98`; `src/mocks/names.ts:12-18` `similarKey`; `out/F-oa2-app-1280.txt`, `-390.txt` «X «aaf meyvə mmc»» note null |
| G-46 | nit      | O-12 text «… mövcud müştəri seçildi.»; the app, its test and the prototype show «… mövcud tərəf seçildi.».                                                                                                                                                                                                                                                                                                                                                                                                                    | P:15493                                        | `useQuickParty.ts:42`; `auFixReaders.test.tsx:192`                                                                                                                   |
| G-47 | nit      | Superseded row text: O-6 «click → one POST, picked» for «Temir»; since BG1a G-23 the category quick add on a look-alike asks «Mövcudu seç» / «Yenisini yaz» first.                                                                                                                                                                                                                                                                                                                                                            | -                                              | `out/F-oa2-app-1280.txt` «O-6 after click»                                                                                                                           |

Owner questions: none (G-45 is decided by Q462 b and Z-18).

Not verified: O-13 (POST 500) live (MSW in the page; covered by `oa2PickerQuickAdd.test.tsx`, read, not run); P-5 busy
state live (the mock answered within 150 ms).

## 13. oa3-current-product-name.md

Checked: Q463 b, Q450 a, Q449 a; app 1280 / 390 with a user product «F3 Meyvə» → «F3 Yeni» (UI rename), sort «F3 Sort» →
«F3 Sort Yeni», a season and a work line (`out/F-oa3-app-{1280,390}.txt`), product deleted in Reyestr › Məhsullar
(`out/F-oa3-delete-1280.txt`); code `useProductName.ts`, `PlantingsView.tsx:315-345`, `ParcelTable.tsx:96-104`,
`mocks/plantings.ts:979-1000`.
Result: fail

Holds (measured): the land header, row and detail, Əkmələr season strip and panel, Sezonlar, journal, kvartal picker and
«Bütün bağlar» all show the product's current «F3 Yeni»; switched off still «F3 Yeni»; deleted through the UI (confirm,
toast) → land and Əkmələr back to the stored «F3D Meyvə». No /v1 ≥ 400, no console error, no overflow. Finance readers of
a season name are current or backend preview texts.

| id   | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | prototype                        | app                                                                                                                                   |
| ---- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| G-48 | risk     | After a sort rename the land row and the kvartal detail show the sort's NEW name («F3 Yeni · F3 Sort Yeni»; the detail lists both «F3 Sort» and «F3 Sort Yeni»), while Əkmələr and the journal keep the written «F3 Sort» (Q463 b: plantings keep their names). The land row reads the backend's `liveVarieties` (AN-41), which the mock builds from the catalogue's current name; no inventory row covers this reader and AN-41 / BR-22 do not say which name it carries, so one kvartal reads two sort names on two screens. | n-a (no rename in the prototype) | `ParcelTable.tsx:101-102`; `src/mocks/plantings.ts:987-992`; `out/F-oa3-app-1280.txt` «C-1/2 land F3 lines», «C-3 detail», `-390.txt` |

Owner questions: none (Q463 b decides; the gap is the AN / BR wording of which name the field carries).

Not verified: C-13 (products read 500) and C-16 (en, system product label) live (tests only).

## 14. oa-small-slices.md (OA13)

Checked: P:9485-9497 (code) and the prototype import preview live, Müştərilər / Təchizatçılar / Torpaq sahibləri
(`out/F-oa13-proto-1280.txt`); app import preview 1280 / 390, az and en, roles baxis / menecer / muhasib
(`out/F-oa13-app-{1280,390}.txt`, `out/F-oa13-extra-1280.txt`); code `importConfig.ts:55-92`, `PartyImportDialog.tsx:29-112`;
Q542, Q511, Q160, Q161, Q165, Q168; BR-76.
Result: fail

Holds (measured): S13-1 .. S13-9 row texts (short name, 120 / 121 / 201 characters, empty name, bad phones, another type's
name XƏTA «bu ad başqa tərəfdə var»); S13-10 own-type existing name DƏYİŞİKSİZ in a file with no backend error; S13-11 /
S13-12; S13-13 «Yaz — 0 qeyd» disabled with any XƏTA; S13-16 en texts; S13-17 baxis no İmport, menecer / muhasib have
it; S13-18 no overflow at 390. One dry-run POST and one parties read per dialog. Decided differences: name limit 90 vs
120 (Q168 a), all-or-nothing write (Q160 b), phone cap 20, another type's name (Z-17 b).

| id   | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | prototype                                                                              | app                                                                                                                                              |
| ---- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| G-49 | bug      | When the backend refuses any line (422 `IM-rows`: an empty name or a text over 200), every row without an error is listed YENİ and counted new: an own-type existing name («BAKI MARKETLƏRİ ASC», «Fermer Kooperativi») and an in-file repeat («F13 Yeni Alıcı» twice) read YENİ, counts «8 yeni · 0 dəyişiksiz (ötürülür) · 9 xəta» (true: 5 new, 3 unchanged). S13-10 holds only in a file the backend accepts. The prototype marks a same-type user party unchanged (suppliers row 3 «Yara Azerbaijan») and the repeat XƏTA whatever the other rows hold. | P:9487, P:9494-9496; `out/F-oa13-proto-1280.txt` customers rows 14-16, suppliers row 3 | `PartyImportDialog.tsx:88-111` (`skipped` only from a 200 answer; on a refusal `count('NEW')`); `out/F-oa13-app-1280.txt`, `-390.txt` rows 15-18 |
| G-50 | risk     | OA13 says the preview keeps the prototype's row rules but has no row for two of P:9485-9497: the in-file repeat (prototype XƏTA «faylda təkrar ad»; app DƏYİŞİKSİZ «faylda təkrar», «Yaz — 1 qeyd» enabled, Q511 a built on «Tövsiyəm») and the customer «Növ» only Fiziki / Hüquqi (prototype «… ola bilər: Şirkət»; app XƏTA with the backend's English reason ««Növ»: Növ must be Fiziki or Hüquqi», AN-289). Missing rows; under the 2026-11-30 «frontend logic first» rule the repeat is the same kind of rule OA13 restored.                           | P:9487, P:9491; `out/F-oa13-proto-1280.txt` rows 16-17, suppliers row 5                | `out/F-oa13-extra-1280.txt`; `PartyImportDialog.tsx:92`; `importConfig.ts:74-92`                                                                 |
| G-51 | nit      | «owner Q542 re-decided b»: Q542's «Cavab:» is empty (`MORNING_QUESTIONS.md:2750-2762`, `open-2026-11-23.md:3171-3182`) and option b's own text is «backend-in qaydası qalır»; what is built is the updated «Tövsiyəm (yenilənib 2026-11-30)» under the «frontend logic first» rule. The letter does not match the option text.                                                                                                                                                                                                                               | -                                                                                      | `MORNING_QUESTIONS.md:2759-2761`; `docs/backend/w9/BACKEND_REQUESTS.md:842`                                                                      |

Owner questions: none asked. G-50 maps onto Q511 a (repeat as a skip, built on «Tövsiyəm») and the 2026-11-30 rule; the
builder adds the rows (the repeat rule follows the prototype under that rule unless Q511 a is read as deciding it).

Not verified: S13-15 (parties read 500) live (MSW in the page).

## 15. bw8c-parties-employees.md

Checked: `api/openapi.json` for every BW8c operation (parties, employees, cash permissions, cash persons, opening balances

- cancel, party import, balances; `out/G-contract.txt`, `out/G-contract2.txt`); `src/mocks/contractDrift.ts` (0 `slice:
'BW8c'`; pending entries `:219-242` with BR-25 / BR-09 / BR-30); code and MSW at the cited lines; i18n of the new keys
  (`out/G-i18n.txt`); owner answers Q507 .. Q514, Q542. Live wire checker (`G-h.mjs` `wire`: every request matched to its
  openapi operation) on `/registry/customers|suppliers|landowners`, `/registry/staff`, `/registry/users` kassa,
  `/finance?tab=cash` (payer / receiver, «İlkin qalıq»), `/finance?tab=income` pickers, `/materials` «Alış»; roles sahib,
  muhasib, menecer, baxis, teskilat (Sezon Bağı and «Bütün bağlar»); 1280 / 390 (`out/G-parties-*.txt`, `out/G-staff-*.txt`,
  `out/G-flows-1280.txt`, `out/G-opening-1280.txt`, `out/G-roles-*.txt`, `out/G-teskilat-1280.txt`). Prototype P:7888-7889,
  P:15408-15416, P:17104 read in source (the inventory has no prototype rows).
  Result: fail

Holds (measured): openapi matches the §2 table; on the wire no undeclared or missing key, no `q` under 2 letters, no
`limit` over 100; the only unknown routes are the four drift entries tagged `pending`, each with a BR. Parties: list by
name, one letter sends no `q`, create body exact with one `clientUuid`, one POST on a double click, 201-character address
field error, clash toast, PATCH / switch-off with `farmId` + `updatedAt`, delete free or balance-blocked, export. Import
body and the Q542 b rules; opening balances routes, RECEIVABLE body, amount 0 and a second live row blocked, cancel
`{farmId, reason}` once. Staff create without nulls, PATCH and DELETE with `farmId`. Kassa: one PUT on a double click,
take-away confirm, a switched-off person loses the grants, a deactivated person 422 + toast, a user grant reaches the
cash-operation receiver list. Roles: no kassa buttons for muhasib / menecer / baxis, no «Sil» for menecer, «Bütün bağlar»
view only; no page overflow.

| id   | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | prototype      | app                                                                                                                                                                                                                     |
| ---- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-52 | risk     | AN-288 (opening row `partyName`) and AN-289 (a stable code per import row error) are cited by the code as the backend's fix but filed nowhere: `docs/API_NEEDS.md` has 0 hits for AN-286 .. AN-289, and BR-80 (`BACKEND_REQUESTS.md:867-876`, `REQUESTS-2026-12.md:600-601`) files only AN-284, AN-286, AN-287. The backend never hears these two requests (owner rule 2026-11-30). Same class as BG1a G-29. G-50's English «Növ» reason waits on AN-289.                                                               | n-a (contract) | `OpeningBalanceDialog.tsx:90`; `finance/schemas.ts:866`; `usePartyPickerQuery.ts:18`; `PartyImportDialog.tsx:19`; `registry/schemas.ts:85`; `materials/components/StockImportDialog.tsx:18`; `materials/schemas.ts:524` |
| G-53 | risk     | Party search columns: openapi `GET /v1/parties` searches names only («q to names holding a piece»); the prototype filters every cell (P:17104); the mock matches seven fields (name, phone, taxId, note, category, address, farm label), so `q=012 345` finds «Araz Market ASC» by phone in the app and would find nothing on the real backend. The mock does not follow the contract here (Q441 a / Q442 b), no row covers it, AN-8 («which columns `q` searches») is still open and no BR asks for the other columns. | P:17104        | `src/mocks/handlers/parties.ts:64-77`; `PartiesView.tsx:25-35`; `out/G-parties-1280.txt`, `-390.txt`                                                                                                                    |
| G-54 | nit      | Superseded row text: the BW8c2 note says the prototype import rules «are gone from the preview»; Q542 / OA13 brought them back (BR-76) and the app shows them.                                                                                                                                                                                                                                                                                                                                                          | -              | `PartyImportDialog.tsx:31-37`; `out/G-flows-1280.txt`                                                                                                                                                                   |
| G-55 | nit      | Superseded row text: BW8c3 / BW8c4 say the mock has no `cashDirection` filter and nothing serves or reads `/v1/users/cash-persons`; BW8j1 serves both and the cash operation / payment dialog read it. The income / expense / purchase pickers still list employees only (Q512 a).                                                                                                                                                                                                                                      | P:15408-15416  | `src/mocks/handlers/employees.ts:227-231`; `users.ts:281`; `CashOperationDrawer.tsx:159-160`; `PaymentDialog.tsx:65`; `out/G-flows-1280.txt`                                                                            |
| G-56 | nit      | Stale citations: §5 cites `contractDrift.ts:133-198` and `:313`; the pending entries sit at `:219-242`.                                                                                                                                                                                                                                                                                                                                                                                                                 | -              | `src/mocks/contractDrift.ts:219-242`                                                                                                                                                                                    |
| G-57 | nit      | openapi also refuses a csv over 102400 characters with 422 VALIDATION; the import dialog maps only the 400 BAD_REQUEST body limit to `registry.importTooLarge`. Whether the body limit always fires first is not verified.                                                                                                                                                                                                                                                                                              | -              | `PartyImportDialog.tsx:126-131`; `out/G-contract2.txt`                                                                                                                                                                  |

Owner questions: none new. One-letter search is Q508 a; payer / receiver pickers without system users are Q512 a; G-53
maps onto AN-8 and the 2026-11-30 rule (a BR from the builder, not an owner question).

Not verified: Agronomist / Operator rows (C3-2, C3-3; code only); fuel and driver refusals (test-stubbed); the
similar-name hint live (30 s `useSimilarNames` cache; the file is modified in the working tree); a second page of 130
landowners; `.xlsx`, `IM-format` and landowner import live; R-53 403 field error live; whether the backend refuses
`hourRate: null, dayRate: null` on a MONTHLY PATCH (`StaffFormDialog.tsx:174-175`).

## Owner questions

None. Every would-be question maps onto an existing answer: G-1 Q350 (Tövsiyəm b accepted), G-6 Q301 (c), G-8 / G-44
Q451 b, G-12 Q313 a + Q200 a (the marker is the builder's call), G-14 the prototype rule P:16553 (Q316 / Q317 cover only
N and weekdays), G-18 Q352 / Q329 a, G-19 Q354 b, G-20 Q355 b (all three accepted by the blank-answer rule of
`docs/questions/open-2026-11-23.md:10`, which is newer than the `MORNING_QUESTIONS.md` copies showing «Default: a»),
G-29 Q488 a, G-31 Q580 a, G-37 Q578 a, G-45 Q462 b + Z-18, G-48 Q463 b, G-50 Q511 a + the 2026-11-30 rule, G-53 AN-8 +
the 2026-11-30 rule; the role-name limit is Q589 (open, not asked again).

## Process notes

- Browser lock: twice a checker's script looped on an Escape against a delete ask that correctly stays open (A at
  `A-app-list.mjs`, B at `B-allfarms-app.mjs`) and held its browser past the 8-minute stale limit of `lock.mjs`, so for
  some minutes two BG1b browsers ran at once (the «one browser» rule was not kept then). Both loops are now bounded. One
  F run died on a lock race in `lock.mjs` (`owner.txt` ENOENT after another checker broke the lock) and was rerun. For
  round 2: run the scripts one at a time, or harden `lock.mjs` (owner file write inside the try, PID check before a
  stale break).
- Checker F edited its own scratch script `F-au2-crash.mjs` once with `sed -i` (against the brief; no repo file touched).
- No repo file other than this report and `scripts/parity/gates/bg1b/` was written by the gate (`progress.md` shows a
  change from the builder's session, not from this gate).

## Round 2

Date: 2026-12-02. Wall time: 00:22 - 00:54 (about 32 min to the report commit, one agent, scripts one at a time).
Scope: only the round 1 fixes (5c70c145, 3d9f3411, b1812b26, ab332dc0, 2239f166, 429c982a, 5bddf3bc, e55ed71a, 6406f4d0,
7dd433bb, efe0e09e, 6ff01ae7, eb7ce3cb, 736386ee) and the controls that read the data or helpers they changed. App
http://localhost:5173 (MSW mock) at 1280 and 390; prototype facts from the round 1 live runs (`out/A-proto-pickers-1280.txt`,
`out/F-oa13-proto-1280.txt`, `s3-rs/out/rs1-proto-1280-delete.txt`) and code (P:lines), no new prototype run.
Scripts `scripts/parity/gates/bg1b/r2/` (new checkers `finance-r2*.mjs`, `landmat-r2.mjs`, `registry-r2a.mjs`,
`registry-r2b.mjs`; reruns of the builder's `fix-r1/*.mjs` and of round 1 `F-oa2-app`, `F-oa3-app`, `F-oa13-app`,
`F-oa13-extra`), every run through `r2/both.mjs` (holds the bg3 lock and the bg1b lock, so no browser ran beside BG2 /
BG3), outputs in `r2/out/` (written outside the repo while running, copied after; no run printed «RELOAD»).
A rerun of a builder script is compared with its committed output by `diff`: «same» below means no difference except
times, uuids and line endings.

| Fix id | Verdict          | Evidence (script → measurement)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------ | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-1    | fixed            | `fix-r1/staff-delete-fix.mjs` 1280 same: Elşən «Bu qeydlə bağlı 44 qeyd var», Rauf 10, Elnur 4, Nərmin (no record) «sərbəst silinir»; one count of every record kind (Q350 b), `employees.ts` `recordsOf`.                                                                                                                                                                                                                                                                                                                                                    |
| G-2    | fixed            | same run: Kamran «Açıq balans var: −1 600 ₼ …», «Sil» disabled at 1280 (390 builder output). Readers: `registry-r2b` 1280 / 390 Kassa «Verəcək — kənar» «Kamran Əliyev · İşçi · son ödəniş — · 1 600 ₼», one line, card total «6 390 ₼»; `finance-r2b` 1280 staff detail «Balans −1 600 ₼ — veriləcək»; status switch present and enabled at 1280 (deactivate stays open, B3). No duplicate Kamran row.                                                                                                                                                       |
| G-7    | fixed            | `fix-r1/pickers-fix.mjs` 1280 and 390 same as the builder: salary «Tapşırıq verən» / «Ödəyən» and lot «Tapşıran» / «Ödəyən» end with «+ Yeni işçi əlavə et… (tam forma)» (prototype text `out/A-proto-pickers-1280.txt` :6, :8), the row opens «Yeni işçi» over the host with the farm note, «Ləğv et» goes back to the host.                                                                                                                                                                                                                                 |
| G-12   | fixed            | `registry-r2b` 1280: Sahib «Bütün bağlar» headers KATEQORİYA, BAĞ, ÖDƏNİŞ TİPİ …, nine rows each with «Quba Bağı» / «Şamaxı Bağı»; one orchard keeps the seven columns; 390 card line «Quba Bağı · Günəmuzd · …». Other tabs under «Bütün bağlar» keep their columns (staff, customers, suppliers). teskilat@'s orchards hold no category («Bu siyahıda hələ qeyd yoxdur.»).                                                                                                                                                                                  |
| G-14   | fixed (nit G-59) | `registry-r2b` 1280 / 390: «12.» + women «0» → POST `rate 1200, rateFemale null`, row «12 ₼/gün · kişi qiyməti»; «,5» / «,5» → `rate 50, rateFemale 50`, row «0,50 ₼/gün»; edit reads back «12» / «» (1280), women 15 → PATCH 1500, back to «0» → PATCH `rateFemale null`. Matches the prototype `nn` (P:8382) and `rtF>0` (P:16553).                                                                                                                                                                                                                         |
| G-18   | fixed            | `fix-r1/settings-fix.mjs` 1280 same (390 builder output): footer «Rol icazələri hər bağda ayrıca seçilir; …» (Q352 a).                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| G-19   | fixed            | `fix-r1/users-fix.mjs` 1280 same: new form opens with nothing ticked, no role select, «Əlavə et» grey until a farm + role, POST `scope {allFarms:false, farmIds:["f1"]}`. Reader: `registry-r2a` 1280 / 390 edit keeps a saved scope: Leyla «Bütün bağlar» ticked, Səbuhi «Quba Bağı», «Şamaxı Bağı» ticked, «Yadda saxla» enabled.                                                                                                                                                                                                                           |
| G-20   | fixed            | same run: 1280 header «SON GİRİŞ», Leyla «28.11.2026 20:05», Aysel «—», own row the sign-in time; at 390 the column is hidden (Q355 b names the desktop table).                                                                                                                                                                                                                                                                                                                                                                                               |
| G-21   | fixed            | same run: Səbuhi (deactivated) «Deaktiv şəxsə dövr kilidi həvaləsi verilmir.», switch stays off. Reader: `registry-r2a` 1280 / 390 an active user (Leyla) still gets the delegation: PUT 200, toast «… dövr kilidi həvaləsi verildi», switch on. (The script's switch-back step met the revoke confirm and timed out; the revoke path is not part of the fix, `UserKassaCell.tsx` diff changes only `onError`.)                                                                                                                                               |
| G-28   | fixed            | `finance-r2` 1280 / 390: Operator raised to Maliyyə «Baxır» on Quba opens Gəlir, Məsrəf, Sərmayə, Kassa, Ziyan, Saxlama lotları, Göndərmələr, Maya with no refusal; the one 4xx is `403 GET /v1/materials/catalog` on Ziyan, swallowed by design (`materials/api/materialsApi.ts:84-89` `.catch(emptyOn403)`), no visible message.                                                                                                                                                                                                                            |
| G-29   | partly fixed     | Export fixed: `finance-r2` 1280 / 390 money off → Məsrəf «İxrac» offers only Ziyan jurnalı, Sahə işləri, Anbar balansı, Çiləmə, Davamiyyət; after the Sahib turns «Maliyyə: Pul məbləğlərini görür» on, Məsrəf and Ziyan offer the four money files again (so not a constant false); `finance-r2c` 1280 the two files left export («CSV yükləndi»), no 4xx. Page amounts not fixed: new G-58.                                                                                                                                                                 |
| G-30   | fixed            | `fix-r1/roles-scope-fix.mjs` 1280 same: sezon@ / yeni@ have no «Yeni rol», yeni@ (one orchard) no «Başqa bağdan köçür». Readers: `registry-r2a` 1280 / 390 sezon@ «Başqa bağdan köçür» from «Böyük Bağ» → POST `/v1/roles/copy` 200, «Yadda saxlanıldı», no 4xx (a per-farm write); teskilat@ «Yeni rol» → POST `/v1/custom-roles` 201.                                                                                                                                                                                                                       |
| G-31   | fixed            | `finance-r2` 1280 / 390 Mühasib before → after «Maliyyə: Silə bilər» off: Gəlir 5 → 0 «ləğv et», Məsrəf 5 → 0, Sərmayə 1 → 0, Kassa 7 → 0; the write buttons stay (1, 2, 1, 7); `finance-r2b` 1280 row drawers hold no delete in either state. `landmat-r2` 1280 / 390 Menecer kvartal f1k4 «Sil» → none, planting panel «Sil» → none, «Redaktə» / add controls kept; `fix-r1/delete-toggles-fix.mjs` 390 tara types 4 → 0. Not reached live: a loss void and a purchase void (no such row in the seed for these views); covered only by the builder's tests. |
| G-36   | fixed            | `fix-r1/settings-fix.mjs` 1280 same; `registry-r2a` 1280 / 390 three saves in a row: three PATCH 200, each with the token of the save before, no alert. Reader: a real stale token (the mock's settings changed under the page) still answers 409 and shows «Qeyd başqa istifadəçi tərəfindən dəyişdirilib — …»; the next save after the refetch is 200.                                                                                                                                                                                                      |
| G-37   | fixed            | settings-fix muhasib and `registry-r2a` menecer / baxis: «Tənzimləmələri yalnız Sahib yazır. Dəyişiklik lazımdırsa Sahibə müraciət edin.» (no promise of a toggle).                                                                                                                                                                                                                                                                                                                                                                                           |
| G-41   | fixed            | settings-fix 1280 same: archived Şamaxı shows only the archive notice, no role callout, salary start «yazılmayıb — arxivdəki bağa yazılmır», no month input, no textbox.                                                                                                                                                                                                                                                                                                                                                                                      |
| G-45   | fixed            | round 1 `F-oa2-app.mjs` rerun 1280 / 390, diff against round 1: the only change is «aaf meyvə mmc» (two spaces) now shows «Oxşar ad var: «Aaf Meyvə MMC». …». Readers unchanged (no other line differs: O-4 «Aaf Meyve MMC», O-6 «Temir» notes; O-11 «agrokimya mmc» no note). `systemLabels.looksLike` = `looksAlike`: the old local fold (`git show 7dd433bb^:src/features/registry/systemLabels.ts:175`) equals the shared `nameKey` with trim, so the registry forms' note and the quick category behave as before.                                       |
| G-48   | fixed            | round 1 `F-oa3-app.mjs` rerun 1280 / 390, diff: land row «F3 Yeni · F3 Sort» (was «F3 Sort Yeni»), kvartal detail lists «F3 Sort» only (was both), the same after the product is switched off and deleted; Əkmələr, panel, journal and «Bütün bağlar» lines unchanged («F3 Sort»). No /v1 4xx, no console error.                                                                                                                                                                                                                                              |
| G-49   | fixed            | round 1 `F-oa13-app.mjs` rerun 1280 / 390: refused file counts «5 yeni · 2 dəyişiksiz (ötürülür) · 10 xəta» = the rows (BAKI MARKETLƏRİ ASC and Fermer Kooperativi DƏYİŞİKSİZ, the repeat XƏTA); accepted file unchanged; 1280 and 390 rows equal.                                                                                                                                                                                                                                                                                                            |
| G-50   | fixed            | round 1 `F-oa13-extra.mjs` rerun 1280 / 390: repeat «F13 Bir» → first YENİ, then XƏTA «faylda təkrar ad» (also «f13 bir»), «Yaz — 0 qeyd» (Q610 a, Q160 b); «Növ» «Şirkət» → XƏTA ««Növ» yalnız Fiziki və ya Hüquqi ola bilər: Şirkət» = the prototype words (`out/F-oa13-proto-1280.txt` :18). Other backend reasons stay English («At most 200 characters», «A party has a name») until AN-289.                                                                                                                                                             |
| G-52   | fixed            | `docs/API_NEEDS.md:298-299` AN-288, AN-289; `BACKEND_REQUESTS.md:877-879`; `REQUESTS-2026-12.md:627-628`.                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| G-53   | fixed            | `REQUESTS-2026-12.md:437-442` BR-85 asks for the other search columns (AN-8); the mock still searches seven fields, now filed as a backend request (rule 2026-11-30).                                                                                                                                                                                                                                                                                                                                                                                         |

### Round 2 new findings

| #    | Severity | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Prototype                                                                                                                                                                                            | App evidence                                                                         |
| ---- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| G-58 | risk     | The rest of G-29: with «Maliyyə: Pul məbləğlərini görür» off, the Operator raised to Maliyyə «Baxır» still sees every amount on the Maliyyə tabs (Gəlir 18, Məsrəf 27, Kassa 30, Maya 34 «₼» lines, e.g. «3 120 ₼», «20 100 ₼», «4 381,50 ₼»), and the mock sends them (`/v1/finance/events` `amount`, `/v1/finance/summary` `total`). The Q488 «Built» note says the app hides them: «Prototipdən fərq: prototipdə Maliyyə «Baxır» olan Operator pulu görür (P:7871), app-də düymə açılmayınca görmür» (`MORNING_QUESTIONS.md:2148-2150`); the fix commit and RE-G29 leave the page out («Q488 a names no screen list»). A toggle named «sees money amounts» that is off while the page shows all of them is the G-31 class (a control that does not do what it says), or the Built line is wrong: either hide (backend R-63) or correct the note with the owner. | P:7871 (money = Maliyyə ≥ Baxır; no separate toggle)                                                                                                                                                 | `r2/out/finance-r2c-1280.txt`; `r2/out/finance-r2-1280.txt`, `-390.txt` «moneyLines» |
| G-59 | nit      | Worker category: a women's rate of «.» (an optional field) leaves «Əlavə et» grey with no message (`isNumber` `^(\d+[.,]?\d*                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | [.,]\d+)$`, `WorkerCategoryFormDialog.tsx:27`, :113); the prototype `nn` reads it as 0 (P:8382) and saves no women's rate (P:16553). Whether the prototype save is enabled for «.» was not run live. | P:8382, P:16553                                                                      | `r2/out/registry-r2b-1280.txt`, `-390.txt` «G-14 «20» / «.»» `disabled: true` |

Not verified in round 2: a loss void and a purchase void under G-31 (no row of that kind reachable in the seeded views);
the CSV content of the Operator's money-free «Ziyan jurnalı» / «Anbar balansı» (the prototype drops the «₼» columns,
P:14236; the download was not opened); `finance-r2b` (row drawers, Kamran detail) ran at 1280 only; the G-14 edit
read-back at 390 (the card's «Redaktə» click timed out in the script; the 1280 run passed).

Result: fail (0 bug, 1 risk G-58, 1 nit G-59)

Overall: fail
