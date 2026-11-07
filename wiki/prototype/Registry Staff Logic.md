---
type: prototype
updated: 2026-11-06
tags: [prototype, registry, staff, logic-map]
---
# Registry «İşçilər» (staff) - prototype logic map

The exact logic of the Registry tab «İşçilər» (`registryTab==='staff'`, named staff: monthly salaried people and drivers)
in the canonical prototype `sources/agri FMS.dc.html` (owner export 2026-11-03, repo copy 2026-11-03): rows, status
switch, «Kassa icazəsi» cell, detail modal rows, the staff variant of the worker form (`catAdd kind:'worker'`), save,
edit, delete impact. Owner rule [[Working Rules]] «Prototype logic map» (2026-11-05): a slice reads this page, not the
prototype code; the live check stays. Every line names its P:line. Re-check the P:lines after a new owner export.

Covered: markup P:2694-2699 (banner), P:2827-2839 (generic list, cells used here), P:4411-4443 (kassa modal); logic
P:7124, P:7634-7636, P:7811-7813, P:9594-9622, P:9640, P:9674, P:9680-9690, P:9719, P:9746-9753, P:9756, P:9776-9778,
P:9855-9862, P:9921-9926, P:10026-10053, P:10066-10068, P:16323, P:16360-16384, P:16399-16435, P:16484-16489,
P:16540-16550, P:16628, P:16899. Only referenced (mapped in [[Registry Logic]]): the tab switch, search, column sort,
generic cell kinds, phone card frame, the delete dialog «Silinsin?», the detail and add / edit modal frames, the
read-only rule `_canWriteReg`. The «Günəmuzd» branch of the same worker form (rate, female rate, pay schedule) belongs to
the «Günəmuzd kateqoriyaları» tab (Registry catalogue map). The kassa permission modal is shared with
[[Registry Users Logic]] §4 and described there in full.

## 1. Model and helpers

| name | P:line | exact effect |
|---|---|---|
| `userStaff[]` | P:16546, P:16489 | record `{name, surname, cins, position, salary, payday, hiredOn?, leftOn?, farm, isDriver, payMode:'monthly'\|'hourly'\|'daily', hourRate?, dayRate?}`; old records may lack `farm` (= f1), `cins`, `payMode` (= monthly) |
| full name | P:9776 | `name + (surname ? ' ' + surname : '')`, trimmed; it is the key of the row, the off key, the detail, the kassa keys and the worker pickers |
| base rows | P:7124 | `registry.staff = {cols:['Ad Soyad','Vəzifə','Ödəniş','Ödəniş qrafiki'], rows:[]}`: no demo staff, every row is user data |
| `_regUserOf` | P:9640 | staff → always true (every row editable and deletable) |
| `_staffLeftOf(n)` | P:9778 | the `leftOn` ISO of the person with that full name, else '' |
| `regOff('workers', n)` | P:7634-7636 | true when `userRegOff['workers|'+n]` is set, or the person's `leftOn` is before today (`leftOn < today`); also true for a per-farm key `workers|n|{farm}` (catalogue tab rule) |
| `_staffSwOf(n)` | P:9617-9622 | the status switch; writes the OLD key `workers|{full name}` (shared with Günəmuzd categories, comment P:9615-9616) |
| `_paySwOf(n)` / `_kpSumOf` | P:9596-9602 | «Kassa icazəsi» summary button, [[Registry Users Logic]] §4 |
| `_psPrefill` | P:7811-7813 | pay-schedule prefill of a Günəmuzd category (not used by the staff variant) |

Off key readers (a switched-off or left person drops out of these lists; history, balance and old records stay):
salary list per month P:7913-7914 and P:11971-11973 (a leaver stays in the month of `leftOn` and earlier), machinery
driver list P:11159, payer / receiver options P:11339-11340 and P:15403-15411, field-work staff picker P:13996, field-work
driver list P:14141, attendance P:14561 (also reads `staff|n`), complete dialog staff P:14798.

## 2. List (P:9756, P:9776, P:10027-10053)

Info banner P:2694-2699 ([[Registry Logic]] §3), verbatim: «**Adlı heyət** — aylıq maaşlılar və sürücülər: maaş,
ödəniş günləri, adbaad davamiyyət. Günəmuzd gələnlər ada görə izlənmir → **Günəmuzd kateqoriyaları** tabı. Status açarı
işçini seçim siyahılarından çıxarır — tarixçə və balans qalır.»

Rows: `userStaff` filtered by `farmMatch(p.farm || 'f1')` (all farms on «Bütün bağlar»), in array order (no default
sort). Columns:
- writer (`_regActionable`: role writes Reyestr, P:9746-9753): «Ad Soyad», «Vəzifə», «Ödəniş», «Ödəniş qrafiki»,
  «Status», «Kassa icazəsi», '' (7);
- read-only role (Reyestr «Baxır»): the first four only, no status, no kassa, no pencil (live R1).

| cell | P:line | value |
|---|---|---|
| Ad Soyad | P:9776, P:10029 | full name; clickable (detail), `cursor:pointer;color:#0f172a;font-weight:600` |
| Vəzifə | P:9776 | «Sürücü» when `isDriver`, else `position` or «—»; + « · {cins}» when set; + « · {farm label}» (or «—») : «Suvarma operatoru · Kişi · Quba Bağı», «Fəhlə · Quba Bağı» |
| Ödəniş | P:9776 | hourly «{hourRate or 0} ₼/motor-saat»; daily «{dayRate or 0} ₼/gün»; else «{salary} ₼/ay», salary 0 / missing → «—». Numbers raw: 780.5 → «780.5 ₼/ay» |
| Ödəniş qrafiki | P:9776 | hourly «saatlıq (iş qeydindən)»; daily «günəmuzd (iş qeydindən)»; else `payday` or «—» |
| Status | P:10048 | `leftOn` set → text «İşdən çıxıb · {dmy}» when `leftOn < today`, else «İşdən çıxır · {dmy}» (today counts as «çıxır»); style `color:#b45309;font-weight:700;white-space:nowrap`. Otherwise the switch below |
| Kassa icazəsi | P:10048, P:9600 | `_paySwOf(full name)`: «İcazə yoxdur» #94a3b8, else the summary #15803d (underlined text button) |
| '' | P:10049, P:10052 | pencil `isEd` 32×32 (border #e2e8f0, icon 13px #475569), title «Redaktə et»; opens the edit form with a «Sil» inside it (`delFn`) |

Switch (P:9617-9622): 40×22, radius 11, no border, on `#16a34a` knob left 20px, off `#cbd5e1` knob left 2px, knob 18×18
white with shadow `0 1px 2px rgba(0,0,0,.25)`. Titles: on «Aktivdir — söndürsən seçimlərdən çıxar, tarixçə və balans
qalar»; off «Deaktivdir — seçim siyahılarında görünmür; klik → aktivləşdir». Click toggles `userRegOff['workers|'+n]`;
audit «Reyestr · deaktiv edildi|aktivləşdirildi · İşçilər: {n}»; toast «{n} deaktiv edildi» / «{n} aktivləşdirildi».
No confirm (owner rule «Confirm destructive actions» applies to the app, not to this map).

Row dim (P:10053): `opacity:.5` when the `workers|n` key is set or `leftOn < today`. A future `leftOn` is not dimmed.

Phone (M, P:10066-10068): cards instead of the table. Name 14/700; sub = the text cells after the name joined « · »
(cells equal to «—» dropped, the Vəzifə text kept whole), including the status text of a leaver; the right-hand
«balance» slot shows the first button cell, which here is the kassa summary («İcazə yoxdur», 14/700 #0f172a); bottom pill
«Aktiv» (#f0fdf4 / #15803d) or «Deaktiv» (#f1f5f9 / #94a3b8) from the dim; «Redaktə» button min-height 44. The switch
and the kassa button are not on the card, so on the phone the off switch and the kassa modal are unreachable (only a
`leftOn` date in the edit form takes a person out of the pickers).

Primary button (P:16758, P:16628): «Yeni işçi» → `catAdd = {kind:'worker', f:{ptype:'Aylıq maaşlı'}}`. Shown when the
role writes Reyestr (any farm, staff is not a farm-locked catalogue tab, P:16626-16627).

## 3. Detail modal (P:9855-9862; frame [[Registry Logic]] §6)

Opened by a click on a text cell (or a phone card). Title = full name. Rows (`k` 130px 12/600 #64748b, `v` 13 #334155):

| k | value |
|---|---|
| Vəzifə | «Sürücü» / position / «—» |
| Cinsiyyət | `cins` or «—» |
| Bağ | farm label or «—» |
| Ödəniş | hourly «{hourRate} ₼/motor-saat», else «{salary or 0} ₼/ay» (a daily driver shows «0 ₼/ay»: the detail does not know `daily`) |
| Ödəniş günləri | hourly «saatlıq — iş qeydindən», else `payday` or «—» |
| İşdən çıxma tarixi | only with `leftOn`: «{dmy} · seçimlərdə görünmür» when past, else «{dmy} · bu günədək işləyir» |

«Əlaqəli qeydlər — canlı»: «İş qeydləri» = count of non-cancelled work entries whose crew has `who === full name`
(«{n} qeyd» / «qeyd yoxdur»); «Balans» = sum of ledger balance rows of the party in the visible farms: «{fmt} — veriləcək»
when negative, «{fmt}» positive, «0 ₼» when |bal| ≤ 0.004. Buttons «Sil» (red outline) and «Redaktə et» (#16a34a) always
(staff rows are user rows, P:9922-9923); no base hint. «Redaktə et» closes the detail and opens the edit form; «Sil»
closes it and opens the delete dialog. No Escape, no outside click (live).

## 4. Worker form, staff variant (`catAdd kind:'worker'`, P:16360-16384; frame [[Registry Logic]] §7)

Title: create «Yeni işçi kateqoriyası» (the kind's title, also for a person), edit «Redaktə — işçi kateqoriyası».
Under the title (P:16899) 11px / 500 #64748b: «Bu qeyd {farm label} bağına yazılacaq — işçilər bağ-bağ saxlanır.»
(«Bütün bağlar» → Quba Bağı's label, f1). Card `max-width:420px`; at ≥960 px with five or more children the global rule
widens it to `min(880px,92vw)` (live 880 at 1280, 350 at 390).

Fields in order (label 12.5/600 #334155, `*` #dc2626 when required, «(istəyə bağlı)» #94a3b8 when optional):

| key | P:line | when | label | control / placeholder | rule |
|---|---|---|---|---|---|
| ptype | P:16367 | create only | «Növ *» | select «Günəmuzd», «Aylıq maaşlı», «Sürücü»; staff create starts on «Aylıq maaşlı» | «Günəmuzd» switches to the category form (other tab's map) |
| name | P:16373 | always | «Ad *» | «məs. Elnur», maxLength 120 | ≥ 2 chars trimmed |
| surname | P:16373 | always | «Soyad» | «məs. Məmmədov» | optional |
| cins | P:16373 | always | «Cinsiyyət *» | select «Kişi», «Qadın» (default first) | |
| position | P:16376 | not a driver | «Vəzifə» | «məs. Suvarma operatoru» | optional; a driver has no position (saved '') |
| payMode | P:16378-16379 | driver | «Ödəniş rejimi *» | select «Günəmuzd (₼/gün)» (default for a driver), «Saatlıq (motor-saat)», «Aylıq maaş» | |
| hourRate | P:16380 | driver + Saatlıq | «Saatlıq tarif (₼/motor-saat) *» | «məs. 8», number | > 0 |
| dayRate | P:16381 | driver + Günəmuzd | «Günəmuzd (₼/gün) — işlədiyi hər gün bir dəfə borc yazılır *» | «məs. 40», number | > 0 |
| salary | P:16382 | monthly, or driver + Aylıq maaş | «Aylıq maaş (₼) *» | «məs. 800», number | > 0 |
| payday | P:16382 | same | «Ödəniş günləri (ayın günü və ya ≤7 günlük aralıq) *» | «məs. 1-8 və ya 5» | required, `_pdErr` empty |
| hiredOn | P:16383 | not a driver, or driver + Aylıq maaş | «İşə giriş tarixi — boş = maaş uçotunun başlanğıc ayından sayılır» | `type=date` (`agri-dinp`), min-height 44 | optional |
| leftOn | P:16384 | edit only | «İşdən çıxma tarixi — boş = işləyir (çıxdığı ay maaş siyahısında qalır; ertəsi gündən seçimlərdə görünmür)» | `type=date` | optional |

Typing filters (P:16423): number fields keep only digits, «.» and «,» («abc» → '', «-5» → «5», «12.5» stays); payday
`_pdClean` (P:16400): en / em dash → «-», only digits and the first «-», each part cut to 2 digits («a1–5x» → «1-5»,
«156-965» → «15-96»).

Payday error under the field (P:16401-16403), 12px #b91c1c, `margin-top:6px`, shown while typing:
- not `d` or `d-d` → «Format: gün (5) və ya aralıq (1-8).»
- a day outside 1..31 → «Gün 1 ilə 31 arasında olmalıdır.»
- end < start → «Aralığın sonu əvvəlindən kiçik ola bilməz.»
- span > 7 days → «Aralıq ən çox 1 həftə ola bilər (məs. 1-8).» («1-8» ok, «1-9» error)
- empty → no text (but the save stays grey).

Save gate `caOk0` (P:16424-16430): every shown field: payday ≥ 1 char and no error; required text ≥ 2 chars; required
number `nn > 0` («0», «abc» → grey); selects always ok. Grey `#cbd5e1` `not-allowed` until ok, then `#16a34a`. Labels
«Əlavə et» / «Yadda saxla»; «Ləğv et» closes. A note under the fields: create «Qeyd birbaşa Reyestrə yazılır və formada
avtomatik seçili olur.» (11.5 #94a3b8), edit the amber «Köhnə qeydlər dəyişdirilmir …» box ([[Registry Logic]] §7).

### Create save (P:16540-16550)
1. «Bütün bağlar»: the staff kind is in the farm-stamped list (P:16523), so the save stops with the toast «Əvvəl bağ
   seçin — kataloqlar bağa məxsusdur («Bütün bağlar» yalnız baxışdır).» although the form note promises Quba Bağı.
2. Sürücü / Aylıq maaşlı are one class (`pt = 'Aylıq maaşlı'` for both); daily driver without a rate → toast «Günəmuzd
   sürücü üçün ₼/gün yazın.» (the gate already blocks it).
3. Duplicate: a person whose normalized full name equals the new one → nothing is written, no toast, the modal closes
   (live ST10).
4. Write `{name, surname, cins (default Kişi), position ('' for a driver), salary (0 for hourly / daily), payday ('' for
   hourly / daily), hiredOn (only a full ISO date), farm = activeFarm, isDriver, payMode, hourRate?, dayRate?}`.
5. Audit «Reyestr · yaradıldı · — → işçi: {full}[ · sürücü] · {hr} ₼/motor-saat (saatlıq) | {dr} ₼/gün (günəmuzd) |
   {sal} ₼/ay · {payday} · {farm label}» and the frame adds « · {farm label}» again (live: «… · Quba Bağı · Quba Bağı»).
   Toast «Yadda saxlanıldı». Opened from a work entry or an expense form (`ca.wi`, `xcTaps`, `xcOdeyen`), the new person
   is also put into that form (P:16547-16549).

### Edit save (P:16484-16489)
Entry `_regEditOf` (P:9719): the record's fields, `ptype` «Sürücü» or «Aylıq maaşlı» (hidden on edit), `payMode` label
from the stored mode. Checks in order: `leftOn` not ISO → toast «İşdən çıxma tarixini seçin.»; `hiredOn` not ISO →
«İşə giriş tarixini seçin.»; `leftOn < hiredOn` → «İşdən çıxma tarixi işə girişdən əvvəl ola bilməz.» (all error kind,
the modal stays). No duplicate-name check for a person (P:16452 pool is null for the staff kind). Writes the same fields
(farm unchanged), moves the off key `workers|old` → `workers|full` (per-farm key first, P:16466). Audit «Reyestr ·
redaktə edildi · işçi[ · işdən çıxma: {dmy}]: {old}[ → {new}] · {farm label}»; toast «{full} yeniləndi»; closes.

## 5. Delete (P:9680-9690, P:9674; dialog [[Registry Logic]] §5)

Reached through «Sil» in the edit form or the detail. Impact: the person's ledger balance in all farms (`|bal| > 0.004`)
→ blocked with the amount; else the count of non-cancelled work entries with the person in the crew («{n} iş qeydi»
warning) or free («Heç bir qeyddə istifadə olunmayıb — sərbəst silinir.», live ST15). Confirm `_regDelOf`: removes the
record, audit «Reyestr · silindi · işçi: {n} · surət — {position or —} · {salary ₼/ay or —}[ · cins]» (no farm
suffix), toast «{n} silindi». It cleans `userRegOff['staff|'+n]` only; the switch key `workers|n` stays orphaned.

## 6. Roles
- Writer = role with «Tam» on Reyestr (`_canWriteView('reyestr')`, any role, not only Sahib): switch, pencil, «Yeni
  işçi», kassa button visible. Changing kassa permission itself is Sahib only (toast «Kassa icazəsini yalnız Sahib dəyişə
  bilər.», live R3).
- Read-only («Baxır»): 4 columns, no primary button, read-only banner (Shell); the detail still opens, its buttons
  follow `regDetailIsUser`; a write would be stopped by the central gate «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik
  yazılmadı.» (P:7580-7585).
- No staff ↔ user link from this side; the bridge is on the users tab («qeydə bax», [[Registry Users Logic]] §2).

## Live checks
2026-11-06, `SHOOMLA_OWNER_DATA=…agri-data-2026-11-03.json node scripts/parity/shell/registry-system.mjs proto 1280 staff`
and `… proto 390 all`, owner data, Sahib, Quba Bağı:
- 1280 table cols «AD SOYAD, VƏZIFƏ, ÖDƏNIŞ, ÖDƏNIŞ QRAFIKI, STATUS, KASSA ICAZƏSI, ''»; 4 rows: «Bəxtiyar Vahabzadə ·
  Fəhlə · Quba Bağı · 600 ₼/ay · 1-5», «Elnur Məmmədov · Suvarma operatoru · Kişi · Quba Bağı · 800 ₼/ay», «Mirzə
  Hüseynli · Sürücü · Kişi · Quba Bağı · 2 ₼/motor-saat · saatlıq (iş qeydindən)», «QA-Nərmin Testova · — · Kişi · Quba
  Bağı · 500 ₼/ay · 5 · İşdən çıxıb · 17.10.2026» at opacity 0.5; kassa «İcazə yoxdur» #94a3b8.
- Detail Elnur 880×454 (350×434 at 390): rows as §3, «Balans −1 600 ₼ — veriləcək»; Mirzə «2 ₼/motor-saat», «saatlıq —
  iş qeydindən», «−17 ₼ — veriləcək»; Nərmin «İşdən çıxma tarixi 17.10.2026 · seçimlərdə görünmür». Escape and a click
  outside keep it open.
- New form 880×825: «Yeni işçi kateqoriyası», farm note, «Növ» = Aylıq maaşlı; Sürücü → «Ödəniş rejimi» default
  «Günəmuzd (₼/gün)» + «məs. 40» field, no Vəzifə, no hire date; Saatlıq → «məs. 8». Name «Q» grey; salary «abc» → '',
  «-5» → «5»; payday «32» error «Gün 1 ilə 31 arasında olmalıdır.», «9-3» «Aralığın sonu …», «1-12» grey, «5» / «1-8»
  green, «a1–5x» → «1-5». Save → toast «Yadda saxlanıldı», audit «— → işçi: QA-Map Yoxlama · 12.5 ₼/ay · 1-5 · Quba
  Bağı · Quba Bağı»; the same name again → modal closed, no new record, no new toast.
- Switch Elnur off: row 0.5, title «Deaktivdir — …», toast «Elnur Məmmədov deaktiv edildi», audit «İşçilər: Elnur
  Məmmədov»; on: «… aktivləşdirildi». Kassa modal for Elnur: one farm «Quba Bağı», note «Bu şəxs işçidir (sistem
  istifadəçisi deyil) — …», no lock section, z 65.
- Edit form of the new row has «Sil»; delete dialog «Silinsin?» «QA-Map Yoxlama — İşçilər siyahısından silinəcək.» «Heç
  bir qeyddə istifadə olunmayıb — sərbəst silinir.» z 85 (not confirmed).
- 390: cards «Elnur Məmmədov | Suvarma operatoru · Kişi · Quba Bağı · 800 ₼/ay · 1-5 | İcazə yoxdur | Aktiv | Redaktə»,
  Nərmin «… · İşdən çıxıb · 17.10.2026 | İcazə yoxdur | Deaktiv | Redaktə»; no switch on the card.
- Read-only (Mühasib `test@agroshefa.az`, Reyestr Baxır): 4 columns, no «Yeni işçi».
- Not verified live: the «Bütün bağlar» save stop, the blocked delete (balance) and confirm, the edit date errors, a
  daily driver row / detail («0 ₼/ay»), a future `leftOn` («İşdən çıxır»), the work-entry / expense form hand-over.

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything»: the staff list with the derived «Vəzifə» / «Ödəniş» / «Ödəniş qrafiki»
texts can be formatted from fields, but these come from the API: active / left state per date (`leftOn` vs today, the
picker filters, salary month membership), the detail «İş qeydləri» count and the live «Balans» (ledger), the delete
impact (balance block, work-entry count: same need as parties, AN-17 pattern; staff: new need), the duplicate-name rule
(normalization, AN-11 scope applies to persons too: new need), the cash-permission flags per farm and direction (AN-91,
AN-116), the farm of a new person when «Bütün bağlar» is active (owner decision, the prototype blocks). Pure input
checks may stay in the form: required fields, number > 0, payday format / range / ≤ 7 days, date order hire ≤ leave.
