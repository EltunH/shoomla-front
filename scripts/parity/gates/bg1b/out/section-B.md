## registry-workers-list-rs2a.md

Checked: prototype P:2700-2705, P:7808-7809, P:8161-8171, P:9663, P:9681-9690, P:9737-9740, P:9756, P:9775,
P:9891-9899, P:9921-9924, P:10048-10049, P:10066-10068, P:16626 (code); prototype live at 1280 with
`agri-data-2026-11-03.json` (Quba list, «Kişi» header sort, edit modal Escape / outside click: `out/B-proto-1280.txt`),
the builder's prototype runs `scripts/parity/s3-rs/out/rs2-proto-*` for the rest (read, not re-run). App
`/registry/workers` at 1280 and 390 (`out/B-list-app-1280.txt`, `out/B-list-app-390.txt`, `out/B-phone-app-390.txt`),
roles muhasib, baxis, menecer, aqronom, operator, teskilat, bos, yeni, sezon, sezonbaxis at 1280
(`out/B-roles-app-1280-a.txt`, `-b.txt`), «Bütün bağlar» for teskilat and sahib and the delete flows
(`out/B-allfarms-app-1280.txt`, `-blocked.txt`), the plan drawer crew picker after a switch-off for sahib, menecer,
operator (`out/B-drawer-app-1280-*.txt`). Code: `catalogTabs.ts:351-380`, `workerText.ts`, `WorkerDetail.tsx`,
`WorkerBanner.tsx`, `workersApi.ts`, `permissions.ts:41-46`, `mocks/handlers/workerCategories.ts`, `mocks/fieldWork.ts:336-400`.
Scripts `scripts/parity/gates/bg1b/B-*.mjs`.
Result: fail

Holds (measured): WL-1 sidebar head «İşçilər» with «İşçilər», «Günəmuzd kateqoriyaları» for every registry role; 390
«Bölmə» value `workers` between «Materiallar» and «Maliyyə kateqoriyaları». WL-2 title, «Reyestr · 5 qeyd». WL-3 banner
verbatim, 984×58, `#f8fafc`, border `#eef2f6`, radius 10, padding 10px 13px, mb 12 (390: 362×94), every role (Q321 a).
WL-4 no «İmport» / «İxrac» (Q250, accepted by the empty-answer rule). WL-5 columns, th 11.5px / 600 `#94a3b8`, .46px,
padding 12px 20px; td 13px 600 `#0f172a` / 400 `#475569`, padding 13px 20px, rows 59 high = prototype W-2; readers see the
five. WL-6 rows in creation order, a new row last; Test Bağı / Sezon Bağı «0 qeyd» (Q312 a). WL-7 «Günəmuzd» (Q320 b).
WL-8 «{n} ₼/gün», «kişi qiyməti», «—». WL-9 «hər 5 gündən bir · 02.10.2026-dən», «həftə: B.e, C.», «ümumi»; a new
weekday row «həftə: B., B.e, C.» sorted 0..6 = P:7809. WL-10 switch 40×22 radius 11 `#16a34a`, title «Aktivdir» /
«Deaktivdir — seçimlərdə görünmür», off row opacity .5 (card .6), confirm «Deaktiv et» (owner rule), Escape on the ask
sends nothing, PATCH `{farmId, active, updatedAt}`, toasts «— deaktiv edildi» / «— aktivləşdirildi»; a double click on the
off switch sends one PATCH (390); the off category leaves the plan drawer crew picker (sahib, menecer). WL-11 one pencil
per row, «Sil» in the user edit. WL-12 / WL-13 detail rows, «2 qeyd», «0 ₼», «−465 ₼ — veriləcək»; any text cell (the
«Kişi» cell) opens it (= BL-4). WL-14 «Sil» 70×36 white / `#dc2626` / `#fecaca`, «Redaktə et» 120×36 `#16a34a`; detail
«Redaktə et» opens the edit without «Sil» (= BL-8). WL-15 / WL-16 free «Heç bir qeyddə istifadə olunmayıb — sərbəst
silinir.», double click on «Sil» one `DELETE …?farmId=f1`, toast «Yığım fəhləsi silindi»; used «Bu qeydlə bağlı 2 iş qeydi
var — …» with «Sil» on (Q276 b); balance «Açıq balans var: −465 ₼ …» with «Sil» disabled (B3); Escape keeps the ask open
(= BL-15). WL-17 Owner writes and deletes; Manager writes, no «Sil» in the detail; Mühasib / Baxış five columns, no
primary, read-only banner, detail × only; Aqronom lands on `/orchards`, Operator on `/field-work`, no Reyestr item.
WL-18 «Bütün bağlar»: all-farms banner, status as text «aktiv» / «deaktiv», no switch, pencil or primary, detail × only,
`GET ?farmId=all` (Q200 a); teskilat over Sezon / Böyük «0 qeyd». WL-19 cards «{name} | {tip} · {kişi} · {qadın} ·
{qrafik} | Aktiv | Redaktə» 340×112 (127 with the long schedule) with the card switch (Q271 a); card click → detail 350×399
at 20,251 (prototype 350×397 at 20,252). Search: «kişi qiyməti» → 3 rows, «hər 5» → Göylərdən, «xyz» → none (BL-27).
No sideways scroll at 390, no /v1 error, no console error.

| id  | severity | finding | prototype | app |
| --- | -------- | ------- | --------- | --- |
| B-1 | risk | «Bütün bağlar» lists each orchard's rows with no orchard on the row, card or detail, so same-named categories of two orchards cannot be told apart: Sahib sees 9 rows with «Həmyəlidən gələnlər», «Qonaqkənddən», «Göylərdən», «Alətli işçi» twice; the two «Həmyəlidən gələnlər» details read «16 qeyd · −465 ₼ — veriləcək» and «qeyd yoxdur · 0 ₼», the two «Qonaqkənddən» rows «həftə: B.e, C.» and «ümumi», with nothing saying which is Quba Bağı. The prototype shows a base category once (W-9, 17 rows, no duplicate name). Q313 a (per-orchard rows) and Q200 a (view only) make the duplicates expected but neither answers how a reader tells them apart; the tasks tab under «Bütün bağlar» shows one row per name (BG1a `C-allfarms-app-1280.txt`). | P:9775, P:8161-8171; builder `rs2-proto-1280-allfarms.txt` | `catalogTabs.ts:351-380` (no orchard column), `WorkerDetail.tsx:102-148` (no orchard row); `out/B-allfarms-app-1280.txt` «view», «detail row 0» / «detail row 5» |
| B-2 | nit | Known frame residuals seen here and not repeated as findings: the detail and the add / edit modals close on Escape and an outside click (prototype keeps them, RC1 I-29, BG1a G-7); upper-case heads «KATEQORİYA» with a dotted İ (prototype «KATEQORIYA»); primary 147×32 (prototype 34). | P:4183, P:4228; `out/B-proto-1280.txt` «edit after Escape» | `out/B-list-app-1280.txt` «detail after Escape: null», «th» |

Owner questions: none. B-1 is mapped onto Q313 a (per-orchard rows) and Q200 a (view only); neither covers the marker,
so the fix is the builder's (an orchard name on the merged row / detail, as the staff tab's farm text does,
`types.ts:210`), not a new question.

Not verified: BL-3 (no base rows in the backend, n-a by Q312 a); a failed list / switch / delete request (BL-26: MSW
service-worker answers cannot be stubbed by `page.route`); sort by a header in the app (the prototype sorts «Kişi ↓» on a
header click, `out/B-proto-1280.txt`; frame RC1 row, not re-run); the attendance day-wage picker after a switch-off
(P:14561, code only); confirming a used-row delete (soft delete) and the double click on the 1280 switch (390 only);
roles at 390.

## registry-workers-form-rs2b.md

Checked: prototype P:7808-7824, P:8211, P:8382 (`nn`), P:16364-16372, P:16420-16432, P:16452, P:16490-16494,
P:16551-16558, P:16899 (code); prototype live at 1280: add modal and the Sefeviler edit with Escape / outside click
(`out/B-proto-1280.txt`), the builder's `rs2-proto-1280-{add,edit}.txt` and `rs2-proto-390-phone.txt` for the rest. App
add / edit / duplicates / «Növ» at 1280 (`out/B-form-app-1280-{add,dup,edit}.txt`), delete (`out/B-allfarms-app-1280*.txt`),
390 add / weekdays / edit (`out/B-phone-app-390.txt`), plan drawer full form for sahib, menecer, operator
(`out/B-drawer-app-1280-{sahib,menecer,operator}.txt`). Code `WorkerCategoryFormDialog.tsx`, `WorkerForms.tsx`,
`PlanDrawer.tsx:274-276`, `:1030-1040`, `:1492-1502`, `mocks/handlers/workerCategories.ts:207-341`. Owner answers
Q307, Q315 (corrected, `bw8b-registry-catalogues.md:33`), Q316, Q317, Q318, Q319, Q351, Q277, Q248, Q215, Q246, Q451 b.
Result: fail

Holds (measured): WF-1 «Yeni işçi kateqoriyası» 880×598 at 200,151 (prototype 880×587 at 200,157), padding 0 34
horizontal, radius 16. WF-2 farm note 11px / 500 `#64748b`. WF-3 «Növ *» Günəmuzd / Aylıq maaşlı / Sürücü; «Aylıq
maaşlı» and «Sürücü» switch to the staff fields with title «Yeni işçi» (Q307 a), back to «Yeni işçi kateqoriyası»; no
«Növ» on an edit. WF-4 placeholder, maxLength 120, «»/«K»/« K » grey, «Ka» green. WF-5 «» / «0» / «abc» grey, «-5» → «5»,
«1,5», «12.5» green. WF-6 optional, «abc» → «». WF-7 three modes. WF-8 «0», «61», «1,5» field error «‹Neçə gündən bir›
1–60 arası tam ədəd olmalıdır.» with save grey (Q316 a), «60» green. WF-9 date field prefilled 2026-12-01, emptied →
«İlk ödəniş gününü seçin.» and save grey (Q315 a corrected). WF-10 seven chips white / `#64748b` / `#e2e8f0` / radius 8 /
7px 11px / 12px 600, on `#f0fdf4` / `#15803d` / `#16a34a`, label «Hansı günlər *», save grey until a day (Q317 a). WF-11
grey `#cbd5e1` `not-allowed` / green pointer. WF-13 POST `{farmId, payType: DAILY, name, rate, rateFemale, paySchedule,
clientUuid}`, toast «Yadda saxlanıldı», row appended last. WF-14 exact «Göylərdən», «göylərdən», «Elnur Məmmədov», «elnur
məmmədov», the off «Yığım fəhləsi» → 422 → field error ««…» adı bu bağda artıq var (işçi və ya günəmuzd
kateqoriyası).», modal open (Q215 a, Q246 a, Q318 a); «GOYLERDEN» and «Göylərdən.» are new names (Q451 b: ə / ö /
punctuation warn, the note itself is BG1a's checked BW1 row). WF-16 edit prefill name / 30 / schedule «Hər N» 5 /
2026-10-02, weekdays prefill on Qonaqkənddən, edit note, «Sil». WF-17 rename to «Qonaqkənddən», «qonaqkənddən», «Elnur
Məmmədov», «Yığım fəhləsi» → field error, modal open. WF-18 / BF-15 schedule back to «Ümumi» → `paySchedule: null`, row
«ümumi». WF-19 unchanged save → PATCH, «Göylərdən yeniləndi». WF-24 double click «Əlavə et» → one POST (= prototype F-7).
WF-25 drawer row for Owner and Manager, none for Operator (Q277 b); saved «Gate B Drawer» goes into the line (preview
`categoryId` of the new row, 4×27 = 108 ₼); «göylərdən» puts the existing «Göylərdən» into the line with the error-style
toast «! «Göylərdən» artıq var — mövcud kateqoriya seçildi.» (Q319 a, Q248 a); a staff name stays a field error (Q351 a);
«Növ» → «Aylıq maaşlı» opens «Yeni işçi». BF-33 390: add 350×606 at 20,147 (prototype 350×595), weekdays 350×746
(prototype 735), edit 350×765, no sideways scroll. No console error; the only /v1 4xx are the provoked 422s.

| id  | severity | finding | prototype | app |
| --- | -------- | ------- | --------- | --- |
| B-3 | bug | A rate the prototype accepts leaves «Əlavə et» / «Yadda saxla» grey with no message: women's rate «0» (prototype saves the category with no women's rate: the gate checks only required number fields and the write keeps `rtF>0`), men's or women's «12.» and «,5» (prototype `nn` reads 12 and 0,5). The user gets a dead grey button and no reason; every other refused input of this form (N, first day) shows a field error. | P:16424-16430, P:16551-16553, P:8379-8382; builder F-2 | `WorkerCategoryFormDialog.tsx:26-27` (`isAmount` regex `^\d+([.,]\d+)?$`, > 0), `:110`; `out/B-form-app-1280-add.txt` «rateF «0»», «rate «12.»», «rate «,5»»: `dis=true`, `alerts: []` |
| B-4 | nit | Superseded row text: WF-9 build row «date input, hint «boşsa bu gün», empty = today (backend)» and RS2a/RS2b «Q315 a»; the app follows Q315 a corrected (first day required, prefilled with today, label «İlk ödəniş günü *», no hint). | — | inventory WF-9 (`registry-workers-form-rs2b.md:310`); `out/B-form-app-1280-add.txt` «every N» |
| B-5 | nit | `docs/API_NEEDS.md` AN-254 still asks for `{mode: EVERY_N, everyDays, startDate … (null on write = the business day)}` / `{mode: WEEKDAYS …}`; openapi and the app use `paySchedule {everyDays, startOn} \| {weekdays} \| null` with `startOn` required (BW8b4 B4-15 .. B4-17). | — | `docs/API_NEEDS.md:267`; `WorkerCategoryFormDialog.tsx:114-124` (`fields`) |
| B-6 | nit | The 422 first-day text shows a literal letter: «İlk ödəniş günü bu gündən ən çox 366 gün əvvəl, ən gec isə N gün sonra ola bilər.» (the typed «Neçə gündən bir» value is not put in). Not reached live (the date field gives no way past the mock window here). | — | `az.json:1239` `startDateRange` |

Owner questions: none (B-3 maps onto no answer: Q316 / Q317 a cover N and weekdays only; the prototype rule P:16553 is
the reference).

Not verified: the 403 `3.10.5-pay-schedule` for a Manager who changes a schedule and the 422 `paySchedule.startOn`
(B4-18, B4-19: no UI path to provoke them here); a failed save (BF-32, MSW not stubbable); the drawer full form at 390
and from a drawer whose «Bağ» select is Şamaxı Bağı; a person saved through «Növ» into the drawer line (form opened, not
saved, BF-31); WF-20 .. WF-22 are n-a by Q312 .. Q314 a (no base rows in the backend), not re-checked; the similar-name
note on this form (BG1a BW1 rows, not repeated; my dup run clicked before the 300 ms debounce, so it is no evidence
either way).

Process note: my first `B-allfarms-app.mjs` run looped on a delete ask that (correctly) stays open on Escape and kept
its browser past the lock's 8-minute stale limit; it was stopped by PID (no orphan browser) and re-run with a bounded
loop (`out/B-allfarms-app-1280-blocked.txt`).
