## registry-staff-list-rs1a.md

Checked: prototype `sources/agri FMS.dc.html` (unchanged since `4111b596`, 2026-11-03) P:2694-2699, P:7136-7139,
P:7634-7636, P:9594-9602, P:9617-9622, P:9674-9690, P:9746-9778, P:9855-9862, P:10048-10068, P:16755-16758 (code), live
prototype runs of the inventory (`scripts/parity/s3-rs/out/rs1-proto-*`, owner data `agri-data-2026-11-03.json`; a fresh
prototype list run of this gate timed out on the browser lock and was not repeated); app `/registry/staff` 1280 / 390,
Sahib on Quba Bağı, Şamaxı Bağı, «Bütün bağlar»; roles muhasib, menecer, baxis, aqronom, operator, sezonbaxis, teskilat,
bos, yeni, sezon; readers: Maliyyə › Məsrəf drawer «Tapşırıq verən» and the salary dialog after a switch-off.
Scripts `scripts/parity/gates/bg1b/A-app-list.mjs`, `A-app-roles.mjs`, `A-app-picker-off.mjs`; outputs
`out/A-app-list-1280-{a,b,c,d}.txt`, `out/A-app-list-390.txt`, `out/A-app-roles-1280.txt`, `out/A-app-picker-off-1280.txt`
(no RELOAD line in any of them).
Result: fail

Holds (measured): sub-nav heads «TƏRƏFLƏR · İŞÇİLƏR (İşçilər, Günəmuzd kateqoriyaları) · KATALOQ · SİSTEM»; the phone
«Bölmə» select puts «İşçilər» after the parties and «Günəmuzd kateqoriyaları» after «Materiallar» (P:7137-7138); header
«İşçilər» / «Reyestr · 4 qeyd», primary 102×32 #16a34a 13px / 600 (390: 362×36); banner verbatim with the two bold
terms, #f8fafc / #eef2f6 / 10px 13px / mb 12 / 12px #64748b; list search 950×33 (390: 328×33); heads 11.5px / 600
#94a3b8 12px 20px pointer; cells name 13px / 600 #0f172a, text 13px / 400 #475569 pointer, padding 13px 20px; switch
40×22 r11 #16a34a, knob 18×18, both prototype titles; kassa summary 12.5px / 600, #15803d / #94a3b8, underline, min-height
32, title «Kassa icazəsi — kim pul verə / qəbul edə bilər»; pencil 32×32 #e2e8f0 r7; sort «Ödəniş» asc / desc / off as
text compare; search «sürücü» → the two drivers, «zzz» → «Axtarışa uyğun qeyd yoxdur.», blank query → all rows, the
query kept across an orchard switch; leaver «İşdən çıxıb · 17.10.2026» #b45309 / 700 / nowrap beside the off switch, row
opacity .5 (Q348 a, default); detail 880×456 at 200,222 (350×436 at 390) with the row's pay texts (Q308 a), leaver line
«17.10.2026 · seçimlərdə görünmür», relations «2 qeyd» / «qeyd yoxdur» / «0 ₼», «Sil» 70×36 + «Redaktə et» 120×36;
switch: double click on an active switch opens one confirm and sends nothing, Escape cancels it, a future day and the
field error stay in the dialog («İşdən çıxma tarixi bu gündən sonra və ya işə girişdən əvvəl ola bilməz.»), date `max`
= today, toast «Rauf Hüseynov — deaktiv edildi» (Q303 a), double click on an off switch = one PATCH and «… —
aktivləşdirildi»; delete: warn «Bu qeydlə bağlı {n} iş qeydi var …» (Elşən 1, Rauf 1, Kamran 1, Vasif 2), free «Heç bir
qeyddə istifadə olunmayıb — sərbəst silinir.» (Nərmin, a new person), Escape and an outside click keep the delete dialog
open (P:4183 behaviour), double click on «Sil» = one DELETE, toast «QA-G Silinən silindi»; roles: Mühasib writes and
deletes (Q301, Q575 c), Menecer writes without «Sil» in the detail, Baxış / sezonbaxis four columns + read-only banner +
detail × only, Aqronom and Operator have no Reyestr link and land elsewhere; «Bütün bağlar» (Sahib): 7 rows from both
orchards, status as text «aktiv» / leaver text, kassa as text, no switch, no pencil, no primary, the all-farms banner
(Q302 a); phone cards 340 wide (112 / 127 high), name 14px / 700, sub 12px #64748b, kassa summary, pill, switch on the
card (Q271 a), «Redaktə» 81×44, leaver card opacity .6, no sideways scroll; S-28 / B-28 live: Rauf switched off leaves the
Məsrəf drawer «Tapşırıq verən» and the salary dialog picker, and stays in the December salary list.

| id  | severity | finding | prototype | app |
| --- | -------- | ------- | --------- | --- |
| A-1 | risk | The delete warning counts work lines only, while the accepted answer to Q350 is b (one count of every record kind). Q350 «Cavab:» is blank, and a blank line means «Tövsiyəm» accepted (`docs/questions/open-2026-11-23.md:10`, Q350 at `:2482`, Tövsiyəm b, «Built: yoxlanmayıb»). The mock already knows the other records: `isUsed` covers attendance, finance events, payments, kassa operations and machines, and it soft-deletes such a person. The impact still sends `linkedCount: workEntriesOf(...)`, so a person who has salary, attendance or payments but no work line reads «Heç bir qeyddə istifadə olunmayıb — sərbəst silinir.», which goes against owner B3 (`OWNER-QERARLAR.md:482`). No seeded person shows this state live: emp-f2-3 Nərmin has no record at all (`grep` count 1). | P:9690 (counts work lines) | `src/mocks/handlers/employees.ts:149-154`, `:159-170`, `:384`, `:431`; `CatalogDeleteDialog.tsx:53`; az.json:666; `out/A-app-list-1280-d.txt` (Nərmin «sərbəst silinir») |
| A-2 | risk | The B3 «open balance» block (S-22, B-16) is not reachable in the app as seeded: every staff person shows «Balans 0 ₼», and Elşən / Rauf / Kamran / Vasif / Nərmin all open the warn or free dialog. In the prototype's owner data, all three Quba staff are blocked («Açıq balans var: −1 600 ₼ …», «Sil» grey). DoD point 5 («States reachable», repo `CLAUDE.md`) requires the seed to reach it. The code path exists (`CatalogDeleteDialog.tsx:98-105`) but no live run shows it. | live `rs1-proto-1280-delete.txt` (L-9) | `out/A-app-list-1280-d.txt` (detail «Balans 0 ₼» for every person); `src/mocks/handlers/finance.ts:3465` (0 until a salary record) |
| A-3 | nit | Row height is 59 against the prototype's 69, and the head row 39 against 53 (prototype labels wrap). This is a frame residual the build section already lists. | L-2, L-4 | `out/A-app-list-1280-b.txt` «L Rauf cells» 59 high, «L heads» h39 |
| A-4 | nit | On the phone, the leaver card puts «İşdən çıxıb · 17.10.2026» after the «Deaktiv» pill. The prototype and the app's own «Bütün bağlar» card put it in the sub line («… · 5 · İşdən çıxıb · 17.10.2026»). The «Bütün bağlar» leaver card is not dimmed (opacity 1 against .6). The build section lists the second point. | L-12, P:10066-10068 | `out/A-app-list-390.txt` «P Şamaxı cards», «P all-farms cards» |
| A-5 | nit | Escape and an outside click close the detail. The prototype keeps it open. Accepted frame residual (RC1 I-29, OQ-18 / OQ-24), listed only. | P:4183, B-5 | `out/A-app-list-1280-a.txt` «after Escape dialogs: 0», «outside click dialogs: 0» |
| A-6 | nit | Superseded / stale row text. The Elements table still carries the step-1 status `api-need` with `AN-new-RS1-n` refs, which are now AN-245 .. AN-252 (the build table maps them). The code comments and S-5 / S-21 / S-25 cite Q301 a, but open-2026-11-23.md:2007-2035 has Tövsiyəm c (blank = accepted). Behaviour at the default levels is the same (Mühasib writes and deletes staff), and the c toggle «İşçiləri və maliyyə tablarını yazır» belongs to the role editor (not verified here). | — | inventory lines 136-165, 217-243; `src/features/registry/permissions.ts:7`, `:39`, `catalogTabs.ts:302` |

Owner questions: none new. A-1 maps onto Q350 (accepted b), A-6 onto Q301 (accepted c), the leaver display onto Q348 (a,
built), the card switch onto Q271 (a, built).

Not verified: the prototype side was not re-run live in this gate (lock timeout); prototype facts come from the
inventory's 2026-11-18 runs of the same unchanged file. Also not verified: the blocked delete (A-2); a non-Sahib
writer clicking the kassa cell (the cell is text for non-Owners, `StaffKassaCell.tsx:24`); the failed list read and the
failed delete (MSW answers inside the service worker, `page.route` cannot fail them); the switch's busy spinner
(only the one-request-per-double-click was measured); row hover in the prototype (app row hover #f8fafc); `teskilat@` and
`bos@` inside «Bütün bağlar» (both land on a single orchard; «Bütün bağlar» checked as Sahib); the 390 switch confirm.

## registry-staff-form-rs1b.md

Checked: prototype P:4086-4093, P:4226-4264, P:4312-4313, P:7767-7777 (`mkSel`, `addShow`), P:16151-16194 (`_wOpt` P:16164 and its
pickers), P:16360-16435, P:16484-16550, P:16628, P:16899 (code). Live: prototype salary dialog pickers
(`A-proto-pickers.mjs`, `out/A-proto-pickers-1280.txt`) plus the inventory's 2026-11-18 runs. App `/registry/staff`
form (create, edit, driver, leaver, Menecer, Mühasib) at 1280, edit at 390; Maliyyə › Məsrəf salary card (`yeni@`,
«Test Bağı»), salary dialog, Məsrəf drawer pickers, «Saxlama lotları» › «Yeni lot» pickers; add rows per role (menecer,
muhasib, baxis, operator, teskilat). Scripts `A-app-form.mjs`, `A-app-cascade.mjs`, `A-proto-pickers.mjs`; outputs
`out/A-app-form-1280.txt`, `-1280-dups.txt`, `out/A-app-cascade-1280.txt`, `-1280-b.txt`, `out/A-app-list-390.txt`
(edit at 390).
Result: fail

Holds (measured): create card 880×836 at 200,32, title «Yeni işçi» (Q307 a), «Günəmuzd» kind → «Yeni işçi
kateqoriyası» (category form); farm note «Bu qeyd Quba Bağı bağına yazılacaq — işçilər bağ-bağ saxlanır.»; «Növ»
Günəmuzd / Aylıq maaşlı / Sürücü for Sahib and Menecer, Aylıq maaşlı / Sürücü for the Mühasib (Q307 source); fields
812×44 (selects 812×42), placeholders and labels 12.5px / 600 #334155; name maxLength 120 (130 typed → 120); name gate
«», «Q», « Q » grey, «QA» green; number filter «-5» → «5», «abc» → ''; every pay-day case (texts, 12px #b91c1c, grey /
green; «a1–5x» → «1-5», «156-965» → «15-96»); driver modes with «məs. 40» / «məs. 8», a monthly driver gets salary, pay
day and hire day; double click «Əlavə et» = one POST, toast «Yadda saxlanıldı», row «QA-G Birinci ¦ — · Kişi · Quba Bağı ¦
800 ₼/ay ¦ 1-5»; duplicates: «qa-g BIRINCI», «Elnur Məmmədov», «ELŞƏN QULIYEV», «Elşən Quliyev », and the day-labour
category «Yığım fəhləsi» are field errors ««…» adı bu bağda artıq var (işçi və ya günəmuzd kateqoriyası).» with the modal
open (Q304 a). «Elnur Memmedov» / «Elsen Quliyev» show «Oxşar ad var: «…». Eyni şeydirsə, mövcudu istifadə edin.» and
save (Q451 b). The same full name in another orchard saves. Edit: prefill, «Növ» hidden, «Sil» 45×39; unchanged double
click = one PATCH and «Rauf Hüseynov yeniləndi»; rename onto «Elşən Quliyev» is a field error; driver Saatlıq → Günəmuzd
needs the day rate and saves «35 ₼/gün»; leaver Nərmin: leave day required, hire after leave → «İşdən çıxma tarixi işə
girişdən əvvəl ola bilməz.» save grey, a future day → field error from the 422; Menecer edit: salary and pay day
disabled with «Maaşı və ödəniş gününü Sahib və ya Mühasib dəyişir.», no «Sil»; 390 edit 350×684, inputs 302. Cascade:
salary card text verbatim, button 103×35 white / #e2e8f0 / r9 / 9px 15px / 12.5px 600 #334155 → form for «Test Bağı»
→ card «1 aylıq işçi · 2026-12: 0 hesablanıb, 1 qalır» + «Maaş hesabla»; salary dialog dashed row (dashed #cbd5e1,
12.5px / 600 #475569) → form over the dialog, «Ləğv et» back, a saved person joins the month list; Məsrəf drawer
«Tapşırıq verən» / «Ödəyən» end with «+ Yeni işçi əlavə et… (tam forma)» #15803d / 700, the saved person goes into
«Tapşırıq verən» (Q310 a); add row for Sahib, Mühasib, teskilat (the drawer's own orchard), none for Baxış (no drawer),
Operator (no Məsrəf).

| id  | severity | finding | prototype | app |
| --- | -------- | ------- | --------- | --- |
| A-7 | bug | Two prototype person pickers lack the «+ Yeni işçi əlavə et… (tam forma)» row, a silent cut of E-27. The salary dialog's «Tapşırıq verən» lists only the five people, with no add row. The storage lot «Alış» «Tapşıran» lists only the four people, with no add row. In the prototype, both the salary dialog's «Tapşırıq verən» and «Ödəyən» end with the row (seen live today), and the lot's `selLfT` / `selLfO` carry `_wOpt` (code). E-27 itself names «alış lotu» and «maaş» among the prototype pickers, but its build ref lists 9 hosts without SalaryDialog's pickers and without StorageLotForm. | live `out/A-proto-pickers-1280.txt` (picker 0 / 1 end «+ Yeni işçi əlavə et… (tam forma)»); P:4092-4093, P:16183-16184; P:4312-4313, P:16172-16173; P:7775 `addShow` | `src/features/finance/components/SalaryDialog.tsx:408-433` (no `add`), `StorageLotForm.tsx:718-742` (no `add`); `out/A-app-cascade-1280-b.txt` «S «Tapşırıq verən» add rows: {addRows: [], options: [5 names], expanded: true}», «L «Tapşıran» add rows: {addRows: [] …}» |
| A-8 | nit | Superseded row text. E-17 / B-17 / F-L6 say a name «without accents» («Elnur Memmedov») is a duplicate (Q304 a). Q451 b (answered, `docs/questions/backend-w9.md:197`) makes «ə» / «e» different letters with an amber «oxşar ad» note, and the app follows Q451 b. E-3's build line «Günəmuzd joins with RS2b» has since been built. Refs moved: `ExpenseCards.tsx:109` is now `:119-124`, `SalaryDialog.tsx:315` is now `:396`. | — | inventory lines 136, 169, 197, 219-220; `out/A-app-form-1280-dups.txt` |
| A-9 | nit | The edit form's «İşdən çıxma tarixi» has no `max` (the switch confirm has `max` = today), so a future day can be picked and is refused only after the request (field error from the 422). | P:16384 | `StaffFormDialog.tsx:437-451`; `out/A-app-form-1280.txt` «E leave field attrs: 2026-10-17|min=|max=» |
| A-10 | nit | The form opened from a cascade entry (salary card, pickers) has no «Günəmuzd» in «Növ» («Aylıq maaşlı / Sürücü» for the Owner `yeni@`), because `useNewStaff` passes no `onDaily`. The prototype's form from these entries (`catAdd {kind:'worker', ptype:'Aylıq maaşlı'}`) keeps all three kinds. A category could not go into a person picker anyway; listed for the record. | P:16164, P:16367 | `src/features/registry/hooks/useNewStaff.tsx:30-37`; `out/A-app-cascade-1280.txt` «C kind: MONTHLY[Aylıq maaşlı/Sürücü]» |
| A-11 | nit | Escape and an outside click close the create form even with typed data (focus goes into the dialog on open, «Bağla»). The prototype keeps it open and focus stays on the page. Accepted frame residual (RC1 I-29), listed only. | P:4228, F-L2 | `out/A-app-form-1280.txt` «A focus on open: BUTTON|Bağla», «A outside click (typed) → dialogs: 0» |

Owner questions: none new. A-7 is a cut that the prototype, the inventory's own E-27 and Q310 / Q311 already settle (one
text everywhere, add row for staff writers). A-8 maps onto Q451 b. The kassa picker hand-over maps onto Q349 (a, built:
«Ödəyən» keeps the row, and the picker stays empty).

Not verified: a failed save (network / 422 / 409 other than the unique and leave rules; MSW runs in the service worker);
the create form at 390 (only the edit at 390 was measured); the Menecer's add row in a picker (Menecer has no «Yeni
məsrəf»; other drawers not opened); the prototype storage lot pickers live (code only, P:4312-4313); the other `_wOpt`
pickers of P:16185-16193 («təsdiq» cwT / cwO, «köçürmə» tmT / tmO, material request mtI / mtV, fuel fuT / fuO, machinery
driver mxD) against their app hosts, if any; the busy spinner on «Əlavə et» / «Yadda saxla» (one request per double click
was measured); the hire day's effect on the salary month (AN-109).

Run note: one run of `A-app-list.mjs` (delete part, PID 36504) looped on Escape against the delete dialog, which stays
open by design. TaskStop ended the shell but not the node child, and killing it by PID was refused by the permission
classifier. The child was gone at 22:08, ended by its `timeout 1500` wrapper, and the browser lock was released and taken
by other checkers. Every loop in the scripts is now bounded (`closeAll`).
