---
type: prototype
updated: 2026-11-07
tags: [prototype, field-work, attendance, logic-map]
---
# Field work daily attendance dialog - prototype logic map

The exact logic of the «Günlük davamiyyət» dialog (`s.attOpen`), opened by «Davamiyyət yaz» on the «Davamiyyət tabeli»
tab of «Sahə işləri», in the canonical prototype `sources/agri FMS.dc.html` (owner export 2026-10-26, repo copy
2026-10-29): date and farm, the window, the three-state banner with «Təsdiqlə», the staff picker, the günəmuzd rows,
the note, the summary, the save and the approval. Owner rule [[Working Rules]] «Prototype logic map» (2026-11-05): a
slice reads this page, not the prototype code; the live check stays. Every line names its P:line. Re-check the P:lines
after a new owner export.

Covered: markup P:1218-1284; logic P:14548-14615, bindings P:16883-16892; helpers P:7757-7758 (period lock), P:8482-8484
(date input sync), P:7572-7584 (`persistUser`), CSS P:36-40, P:56-59. Only referenced: the tab, the today card, the
pending badge, the month sheets, the staff month modal, the alerts and the roles table ([[Field Work Attendance
Logic]]); the plan drawer's attendance gate that reads these records (P:7523, P:14174-14185, [[Field Work Drawer
Logic]]); the monthly staff chip in Tamamla ([[Field Work Complete Pay Logic]] §5); the shared helpers `nn`, `dmy`,
`farmMatch` ([[Field Work Journal Logic]] §1).

## 1. State and base values

| name | P:line | default / exact rule |
|---|---|---|
| `attOpen` | P:14613-14614, P:16888 | not in the state init; «Davamiyyət yaz» (P:1216) sets true |
| `attToday` | P:14550 | `_todayIso()`, local `YYYY-MM-DD` |
| `_attMin` | P:14551 | today at local noon minus 3 days, as ISO: the window is today−3 … today (4 days) |
| `attFarms` | P:14553 | farms that `farmMatch` the header farm: one farm, or every farm with «Bütün bağlar» |
| `attFarm` | P:14554 | `s.attFarm` when it is one of `attFarms`, else the first of `attFarms`, else 'f1' |
| `attDate` | P:14555 | `s.attDate` or today (an empty value falls back to today) |
| `attRec` | P:14556 | the record of `userAttendance` with `date === attDate` and `farm === attFarm`, else null (one record per day and farm) |
| `attStaffSel` | P:14557 | the draft `s.attStaff` when set (not undefined / null), else the record's `staff`, else `[]` |
| `attGm` | P:14558 | the draft `s.attGm` when set, else a copy of the record's `gm`, else `[]` |
| `attNote` | P:16885 | `s.attNote` or ''. Not prefilled from the record: a reopened record shows an empty note |
| `attStaffQ`, `attDdOpen` | P:14560, P:16884 | search text (trimmed, `toLowerCase`, no Azerbaijani folding) and the dropdown flag |
| `_attStaffAll` | P:14561 | `userStaff` with `(farm or 'f1') === attFarm`, not switched off in Reyestr as `workers` or `staff` (`regOff`) |
| `attCatOpts` | P:14570 | every `regWorkers` name not switched off: day-wage categories AND the farm's staff names (measured: the list ends with «Bəxtiyar Vahabzadə», «Elnur Məmmədov», «Mirzə Hüseynli») |
| `attGmTotal` | P:14576 | Σ `nn(count)` over the draft rows (empty, 0, negative, no leading number → 0 (`nn` = `_pnum`, P:8379-8382: «+3» → 3, «3abc» → 3, «1 000» → 1000, «2.5.1» → 251); «2,5» → 2.5) |
| `attDateBad` | P:14577 | `attDate > today` or `attDate < _attMin` (string compare) |
| `attDirty` | P:14580 | the user touched the staff (`s.attStaff` set) or the günəmuzd rows (`s.attGm` set) or typed a non-blank note. No comparison with the record: ticking the same set again, «Təmizlə» on an empty list or deleting the last row all count as a change |
| `attOk` | P:14581 | `!attDateBad && attDirty` |
| `attPend` / `attApproveCan` | P:14598-14599 | the record has `pending`; approval only when the current role is Sahib |

What is NOT reset on close (P:14614) or after a save (P:14595): `attDate` and `attFarm`, so the next open shows the last
date and farm. Reset: `attStaff`, `attGm` (undefined = back to the record), `attNote`, and on close also `attStaffQ`,
`attDdOpen`.

## 2. Shell (markup P:1218-1226, P:1276-1284)

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| overlay | P:1219 | fixed inset 0, `rgba(15,23,42,.44)`, z 70, flex centre, padding 20 | no click handler: a click outside does nothing; Escape does nothing (measured) |
| card | P:1220 | `agri-modal-card`, white, radius 16, `max-width:640px`, width 100%, padding 22, `max-height:86vh`, scroll; click stops propagation | CSS P:36-40: first child (title row) and last child (footer) sticky with a 1px #eef2f7 line; below 960px padding-top/bottom 0 and 16px white top/bottom borders. At ≥ 960px (P:56-59) padding `0 34px`, 26px white borders, and with ≥ 5 direct children (it has 8) width `min(880px,92vw)`: measured 880 × 364 at 1280, 350 × 517 at 390 |
| title | P:1222 | 16px / 700 #0f172a | «Günlük davamiyyət» |
| close × | P:1223 | 28 × 28, transparent, radius 7, #64748b, 16px | `attH.close` |
| sub line | P:1225 | 11.5px #94a3b8, margin 2px 0 6px | «qol çəkmənin rəqəmsalı — briqadir hər səhər yazır» |
| footer | P:1276-1281 | flex, gap 12, wrap, margin-top 14 | note input, summary, «Ləğv et», «Saxla» (§6) |

## 3. Date, farm, window, banner (markup P:1226-1242, logic P:14577, P:14596-14604, P:14606)

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| row | P:1226 | flex, gap 10, wrap, margin 8px 0 4px | |
| date | P:1227 | `type=date`, class `agri-dinp tnum`, border #e2e8f0, radius 9, padding 8px 10px, 12.5px | value from `data-dval = attDate`, synced into the DOM only when the value changes (P:8482-8484). No min / max. `onDate` (P:14606): `attDate = value`, clears the staff and günəmuzd drafts (the note stays). Emptied → state '' → today, and the input shows today again (measured) |
| farm select | P:1228-1232 | only when `attFarmOpts.length > 1` (`attFarmMulti`, P:16883), i.e. «Bütün bağlar»; same style | options `{v: id, label}` of `attFarms` (P:14615); default the first farm (measured «Quba Bağı» of 7). `onFarm`: `attFarm = value`, clears the staff and günəmuzd drafts |
| window line | P:1232, P:16887 | 11px #94a3b8 | «yazıla bilən pəncərə: {dmy(_attMin)} — {dmy(today)} · keçmiş günə yazı Sahib təsdiqi ilə — hər düzəliş auditə düşür» |
| banner | P:1235-1242 | `attBannerStyle`, text span flex 1 | first match of the four states below; none → no banner |
| «Təsdiqlə» | P:1238-1240 | inside the banner whatever its state; #16a34a, white, radius 8, padding 7px 14px, 12px / 700, flex none | shown when `attApproveCan` (pending record ∧ Sahib), so also beside the red out-of-window banner for a pending record older than the window (code; not verified live) |

Banner states (P:14602-14604), in priority order:
1. `attDateBad`: «Bu tarix yazı pəncərəsindən kənardır ({dmy(_attMin)} — {dmy(today)}) — yalnız baxmaq olar,
   saxlanmır.»; 11.5px / 600 #b91c1c on #fef2f2, border #fecaca, radius 8, padding 7px 10px, margin 6px 0 2px.
2. `attPend`: «⚠ SAHİB TƏSDİQİ GÖZLƏYİR — keçmiş günə yazılıb: {rec.who} · {rec.when}» + « (təsdiqi yalnız Sahib
   verir)» when not Sahib; 11.5px / 600 #b45309 on #fffbeb, border #f59e0b, radius 8, padding 7px 10px, flex, align
   centre, gap 10, wrap. Shown even while the user edits (it hides the correction banner).
3. record ∧ dirty: «Dəyişiklik var — saxlasan {dmy(attDate)} qeydinə DÜZƏLİŞ kimi yazılacaq (auditə düşür).»; 11.5px
   #b45309 on #fffbeb, border #fde68a, radius 8, padding 6px 10px.
4. record, untouched: «Bu tarixin qeydi göstərilir — {rec.who} · {rec.when}» + « · təsdiq: {approvedBy}» when approved +
   «. Dəyişməsən heç nə yazılmır.»; 11.5px #64748b on #f8fafc, border #e2e8f0, radius 8, padding 6px 10px.
No record and dirty → no banner.

## 4. «Daimi işçilər — gələnlər» (markup P:1243-1260, logic P:14557, P:14560-14569, P:14608-14612)

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| label | P:1244 | 12px / 600 #334155 + span #94a3b8 / 500 | «Daimi işçilər — gələnlər ({n} / {total} seçilib)» (P:16886: selected count / `_attStaffAll` count; a selected name no longer in the list still counts in n) |
| «Hamısını seç» | P:1245 | outline #e2e8f0, white, radius 8, padding 6px 11px, 11.5px / 600 #15803d | `attStaff` = every `_attStaffAll` name |
| «Təmizlə» | P:1246 | same, #64748b | `attStaff = []` (counts as a change: «Saxla» turns green, measured) |
| empty text | P:1248 | 12px #64748b | when `_attStaffAll` is empty: «Bu bağda adbaad işçi yoxdur — Reyestr → İşçilər tabından əlavə olunur.» (the search input still renders) |
| search | P:1250 | width 100%, border #e2e8f0, radius 9, padding 9px 11px, 12.5px #334155; placeholder «işçi axtar və seç… (bir neçə seçim olar)» | `onQ`: query + opens the list; `onFocus`: opens the list |
| list | P:1251-1259 | border #e2e8f0, radius 10, margin-top 6, `max-height:200px`, scroll, shadow `0 10px 24px -12px rgba(15,23,42,.25)` | in the flow (not floating): it pushes the content down |
| no match | P:1253 | padding 10px 12px, 12px #64748b | «Uyğun işçi tapılmadı.» when the filtered list is empty |
| item | P:1254-1256, P:14567-14569 | class `agri-row` (hover #f8fafc !important, P:30), flex, gap 9, padding 9px 12px, 12.5px, pointer, border-top #f8fafc; selected #f0fdf4 / #15803d / 700, else white / #334155; tick «✓» 800 | name contains the query (lower case); order: selected first, then `localeCompare(…, 'az')`. Click toggles the name; the list stays open |
| «Bağla» | P:1257 | sticky bottom bar, border-top #f1f5f9, padding 6px 8px, button outline radius 8, padding 6px 12px, 11.5px / 600 #334155 | `ddClose`: closes the list and clears the query. A click elsewhere does not close it |

## 5. «Günəmuzd — kateqoriya üzrə say» (markup P:1261-1275, logic P:14570-14575, P:14607)

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| label | P:1261 | 12px / 600 #334155, margin 14px 0 7px + span #94a3b8 / 500 | «Günəmuzd — kateqoriya üzrə say » + «(adsız — say + cins)» |
| rows | P:1262-1272 | column gap 8; row flex, gap 8, wrap | one per draft row; none at first for a day without a record |
| category | P:1265-1267 | select, border #e2e8f0, radius 9, padding 8px 10px, 12.5px, `min-width:180px` | `attCatOpts`; `onCat` writes `cat`. A stored category no longer in the list has no option (the select shows the first option, the row keeps its value) |
| «Kişi» / «Qadın» | P:1268-1269, P:14571 | radius 8, padding 6px 10px, 11.5px / 700; on: border #16a34a, #f0fdf4, #15803d; off: border #e2e8f0, white, #94a3b8 | «Kişi» is on unless `gender === 'Qadın'` |
| count | P:1270 | `inputmode=numeric`, placeholder «say», width 74, border #e2e8f0, radius 9, padding 8px 10px, 12.5px | raw text kept; read with `nn` |
| delete × | P:1271 | 30 × 30, transparent, radius 7, #64748b, 15px, title «Sətri sil» | removes the row |
| «+ Kateqoriya əlavə et» | P:1274, P:14607 | dashed #cbd5e1, white, radius 9, padding 8px 13px, 12px / 600 #475569, align start | adds `{cat: first option or '', gender 'Kişi', count ''}` |

## 6. Note, summary, buttons (markup P:1276-1281, P:16891-16892)

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| note | P:1277 | flex 1, `min-width:180px`, border #e2e8f0, radius 9, padding 9px 11px, 12.5px #334155; placeholder «qeyd (istəyə bağlı)» | `onNote`; a non-blank note alone makes the form dirty |
| summary | P:1278 | `tnum` 12px #64748b, flex none | «{selected} daimi işçi · günəmuzd {attGmTotal} nəfər»: counts typed heads, decimals kept («2,5» → «2.5», «-3» / «abc» / '' / «0» → 0; «+3», «3abc» → 3, «1 000» → 1000 by `nn` (gate R2-1); measured) |
| «Ləğv et» | P:1279 | outline #e2e8f0, white, radius 9, padding 10px 15px, 13px / 600 #334155 | `attH.close` |
| «Saxla» | P:1280, P:16892 | no border, radius 9, padding 10px 18px, 13.5px / 700, white; `attOk` → #16a34a, else #cbd5e1; cursor pointer in both | always clickable: a grey click runs the save and gets a toast (§7) |

## 7. Save `attSave` (P:14582-14595)

Checks in order, each stops the save:
1. Period lock `lockBad(attDate, attFarm)` (P:7757: lock date of the farm set and `attDate ≤ lock`) → toast «Dövr
   bağlıdır ({farm label}): {dmy(lock)} və əvvəli kilidlidir. Yalnız Sahib Maliyyədəki kilid çipindən aça bilər.»
   (P:7758). Runs before the dirty check.
2. `attDateBad` → «Davamiyyət yalnız bu gün + 3 gün geriyə yazılır ({dmy(_attMin)} — {dmy(today)}).»
3. not dirty → «Dəyişiklik yoxdur — saxlamağa ehtiyac qalmadı.»

Then (P:14584-14594):
- `gm` = draft rows with a category and `nn(count) > 0`, as `{cat, gender ('Qadın' or 'Kişi'), count: nn(count)}`
  (decimals stored, empty / 0 / negative rows dropped silently).
- empty day = no staff selected and günəmuzd sum 0. Allowed (holiday, rain).
- `_isRetro = attDate < today`; `pending = 1` when retro and the role is not Sahib; Sahib retro → `approvedBy` /
  `approvedWhen` = who / now.
- record `{id: existing id or 'att' + Date.now(), date, farm, staff: selected names sorted (plain JS sort), gm, note:
  trimmed note, who, when «DD.MM.YYYY HH:MM», pending, approvedBy, approvedWhen}`; an existing record is replaced
  whole (a correction without retyping the note stores '' as note; a non-Sahib correction of an approved past day
  makes it pending again; a Sahib correction of a pending day approves it), a new one goes first in the list.
- audit (module «Sahə işləri»): action «davamiyyət yazıldı» or «davamiyyət düzəlişi», + « — TƏSDİQ GÖZLƏYİR» when
  pending; diff «{dmy(date)} · {farm label} → » + («HEÇ KİM GƏLMƏYİB (boş gün)» or «adbaad {n} nəfər ({names joined «, »
  or —})» + « · günəmuzd {sum} nəfər» when sum > 0) + « · keçmiş günə yazı — Sahib təsdiqi lazımdır» when pending.
- toast: pending → «Keçmiş günə yazıldı — SAHİB təsdiqi gözləyir ({dmy(date)})»; empty → «Boş gün yazıldı —
  {dmy(date)} heç kim gəlməyib»; else «Davamiyyət yadda saxlandı — {dmy(date)}».
- closes the dialog, drafts cleared (§1).
A view-only role (Aqronom, Baxış: module permission 1) is stopped inside `persistUser` (P:7580-7584): toast «Rolunuz bu
modulda YALNIZ BAXIR — dəyişiklik yazılmadı.», a «rədd edildi» audit row, nothing written; `attSave` still runs its
`set` afterwards, so the dialog closes (code; the closing not measured).

## 8. Approve `attApprove` (P:14600-14601)

Only when `attApproveCan`. Writes the record with `pending` removed, `approvedBy` / `approvedWhen` = who / now; audit
action «davamiyyət təsdiqləndi», diff «{dmy(date)} · {farm label} — yazan: {who} ({when})»; toast «Davamiyyət
təsdiqləndi.». No lock or window check. The dialog stays open and the banner turns to state 4 «… · təsdiq: {Sahib}».

## 9. Edge cases

| input | result | source |
|---|---|---|
| untouched dialog, «Saxla» | grey; toast «Dəyişiklik yoxdur …» | P:14583 |
| tomorrow / today−4 | red banner, grey save, toast on click | P:14577, P:14582 |
| today−3 | in window | P:14551 |
| empty date | today | P:14555 |
| tick, untick the same name | still dirty, save green, a correction is written | P:14580 |
| count «2,5» | summary 2.5, stored 2.5 | P:14576, P:14584 |
| count 0 / «-3» / «abc» / '' (and «+3» / «3abc» → 3) | summary 0, row dropped on save (the leading number counts) | P:14584, P:8379-8382 |
| row without category (no `regWorkers`) | dropped on save | P:14584 |
| date or farm change with edits | staff and günəmuzd edits lost, note kept | P:14606 |
| reopen a saved day | note field empty; saving a correction clears the stored note | P:16885, P:14591 |
| search «İ…» upper case | `toLowerCase` only, no folding: «elnur» finds «Elnur», «İ» lower-cases to «i̇» | P:14560 |
| non-Sahib, past day | pending record, badge «{n} təsdiq gözləyir», alert P:14673 | P:14590 |

## Live checks
2026-11-07, `SHOOMLA_OWNER_DATA=… node scripts/parity/fw/attendance.mjs 1280 sahib`, `… 390 sahib`, `… 1280 roles
qa-operator@qa.az`, owner export `agri-data-2026-11-03.json`, header farm Quba Bağı (today 07.11.2026):
- Card 880 × 364 at 1280 (padding 34px, 26px borders, 8 children, z 70); 350 × 517 at 390 (padding 22px, 16px
  borders). Escape and a click outside keep it open.
- Texts: «Günlük davamiyyət», «qol çəkmənin rəqəmsalı — briqadir hər səhər yazır», «yazıla bilən pəncərə: 04.11.2026 —
  07.11.2026 · keçmiş günə yazı Sahib təsdiqi ilə — hər düzəliş auditə düşür», «Daimi işçilər — gələnlər (0 / 3
  seçilib)», «Günəmuzd — kateqoriya üzrə say (adsız — say + cins)», «0 daimi işçi · günəmuzd 0 nəfər»; date
  2026-11-07; «Saxla» `rgb(203,213,225)` pointer; click → «Dəyişiklik yoxdur — saxlamağa ehtiyac qalmadı.».
- Picker: «Bəxtiyar Vahabzadə», «Elnur Məmmədov», «Mirzə Hüseynli»; «zzz» → «Uyğun işçi tapılmadı.»; tick → «✓», label
  «(1 / 3 seçilib)», summary «1 daimi işçi …», save #16a34a (the ticked row read #f8fafc under the mouse: the
  `agri-row` hover rule wins); «Bağla» closes the list and empties the query; «Hamısını seç» 3 / 3; «Təmizlə» 0 / 3
  with save still green.
- Günəmuzd: options «Həmyəlidən gələnlər, Qonaqkənddən, Göylərdən, Alətli işçi, Dəvəçidən gələnlər, T44 Dəstə, Budama
  ustası, Yığım fəhləsi, Sefeviler, Bəxtiyar Vahabzadə, Elnur Məmmədov, Mirzə Hüseynli»; «Kişi» on #f0fdf4 / #15803d /
  border #16a34a, «Qadın» white / #94a3b8; count '' / «0» / «-3» / «abc» → 0, «2,5» → «günəmuzd 2.5 nəfər», «3» → 3.
- Dates: 2026-11-08 and 2026-11-03 → red banner «Bu tarix yazı pəncərəsindən kənardır (04.11.2026 — 07.11.2026) —
  yalnız baxmaq olar, saxlanmır.» (#b91c1c / #fef2f2 / #fecaca / 600), grey save; 2026-11-04 → no banner; emptied →
  input back to 2026-11-07. Save on 2026-11-08 → «Davamiyyət yalnız bu gün + 3 gün geriyə yazılır (04.11.2026 —
  07.11.2026).».
- Empty today: «Təmizlə», add and delete a row, save → dialog closed, toast «Boş gün yazıldı — 07.11.2026 heç kim
  gəlməyib», today card «Bu gün: heç kim gəlməyib (boş gün) — Elçin Şəfa». Reopen → grey banner «Bu tarixin qeydi
  göstərilir — Elçin Şəfa · 07.11.2026 13:53. Dəyişməsən heç nə yazılmır.», grey save; note «test» → amber «Dəyişiklik
  var — saxlasan 07.11.2026 qeydinə DÜZƏLİŞ kimi yazılacaq (auditə düşür).» (#b45309 / #fffbeb / #fde68a), green save;
  note cleared → back to grey.
- Sahib past day 05.11.2026 → «Davamiyyət yadda saxlandı — 05.11.2026»; reopened: «… · təsdiq: Elçin Şəfa. …».
- «Bütün bağlar»: farm select value f1, options «Quba Bağı, Şamaxı Bağı, Test, QA-Bağ, qa-bağ, QA-SEZON, QA-SEZON-2»;
  QA-SEZON → «(0 / 11 seçilib)».
- Operator (qa-operator@qa.az) 06.11.2026 «Hamısını seç» → «Keçmiş günə yazıldı — SAHİB təsdiqi gözləyir
  (06.11.2026)», badge «1 təsdiq gözləyir»; reopened: «⚠ SAHİB TƏSDİQİ GÖZLƏYİR — keçmiş günə yazılıb: QA-S Operator
  Vüsal · 07.11.2026 13:54 (təsdiqi yalnız Sahib verir)» (#b45309 / #fffbeb / border #f59e0b / 600), no «Təsdiqlə».
  Sahib on Quba Bağı: no badge; on QA-SEZON: badge, banner with «Təsdiqlə»; click → «Davamiyyət təsdiqləndi.», dialog
  open, banner «Bu tarixin qeydi göstərilir — QA-S Operator Vüsal · 07.11.2026 13:54 · təsdiq: Elçin Şəfa. …».
- Aqronom / Baxış save toast «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.»: see [[Field Work Attendance
  Logic]] «Live checks» (2026-11-06).
- Not verified live: the period lock toast (no lock in the owner data), «Təsdiqlə» beside the red banner for a pending
  day out of the window, the dialog closing after a view-only refusal, the empty staff text, a stored category no
  longer in the list, the audit rows (not read), a Sahib correction of a pending day.

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything»: the window (today−3 … today) and the period lock are backend rules,
repeated by the save answer; the staff list of the farm and the categories (Reyestr lookups); the
day's record with who / when / pending / approvedBy (`PUT/GET /v1/attendance-days/{day}`, FIELD_WORK_SPEC.md:206;
names AN-60 `updatedByName` / `approvedByName`); pending vs approved on save by role and the correction (replace the
day's record) on that PUT; the approval `POST /v1/attendance-days/{day}/approve` (FIELD_WORK_SPEC.md:207, Sahib); the
pending list without a range (AN-60 `status=PENDING`); the audit rows. Pure input checks stay in the form: the date inside the window as
a first check, dirty state, count not negative, a row needs a category and a count > 0, and the summary of the user's
own typed heads (FW-10: a sum of input, not a backend figure).
