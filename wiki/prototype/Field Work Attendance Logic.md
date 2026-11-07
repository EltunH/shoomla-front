---
type: prototype
updated: 2026-11-06
tags: [prototype, field-work, attendance, logic-map]
---
# Field work attendance tab - prototype logic map

The exact logic of the «Davamiyyət tabeli» tab of «Sahə işləri» (`s.view==='emeliyyatlar'`, `fwTab==='davamiyyet'`) in
the canonical prototype `sources/agri FMS.dc.html` (owner export 2026-10-26, repo copy 2026-10-29): the today card, the
month picker, the three month sheets, the staff month modal, the tabel export, the alerts and the dashboard signal
that read attendance, and the roles. The daily attendance dialog («Davamiyyət yaz») is on [[Field Work Attendance
Dialog Logic]]. Owner rule [[Working Rules]] «Prototype logic map» (2026-11-05): a slice reads this page, not the
prototype code; the live check stays. Every line names its P:line. Re-check the P:lines after a new owner export.

Covered: markup P:1205-1217, P:1285-1360; logic P:14519-14547, P:14615-14647, P:14648-14651, P:14672-14673,
P:14356-14377, P:14258-14263, P:16880-16893 (bindings), P:8492 (scroll lock), CSS P:36-40, P:57-59. Only referenced:
the «Jurnal» / «Davamiyyət tabeli» segment P:1201-1204 and the header «İxrac» / «İmport» buttons P:271-275,
P:17125-17129 ([[Field Work Journal Logic]]); the plan drawer's attendance gate P:7523, P:14174-14185 ([[Field Work
Drawer Logic]]); the monthly staff chip «İştirak edən aylıq işçilər» and its attendance read P:14795 in Tamamla
([[Field Work Complete Logic]]); the entry detail opened from the staff modal ([[Field Work Detail Logic]]); the
export drawer itself (`exOpts`, `exDownload` P:14232-14283, export module map).

## 1. Model and helpers

| name | P:line | exact effect |
|---|---|---|
| attendance record | P:14549 | `userAttendance[]`: `{id, date (ISO), farm, staff:[full names], gm:[{cat, gender 'Kişi'/'Qadın', count}], note, who, when «DD.MM.YYYY HH:MM», pending?:1, approvedBy?, approvedWhen?}`; one record per day + orchard; saving again = a correction (whole record replaced) |
| work entry fields read | P:14523-14533 | `status`, `farm`, `date` «DD.MM.YYYY», `attendees` (monthly staff names ticked in Tamamla), `driver` (machine driver name), `workers[{who, count, rate, gender, monthly}]`, `groupId` |
| `_davEnts` | P:14523 | work entries with status «tamamlandı» or «yarımçıq», `farmMatch(w.farm)`, whose ISO date month equals `davAy`. «gözləyir» and «ləğv» never count |
| `farmMatch(f)` | P:8364 | header farm «Bütün bağlar» (`activeFarm==='all'`) → every farm; else equal ids |
| `isoOfDmy(d)` | P:8211 | «DD.MM.YYYY…» → `YYYY-MM-DD`, else '' |
| `dmy(iso)` | P:8210 | `YYYY-MM-DD` → «DD.MM.YYYY» |
| `nn(v)` | P:8382, `_pnum` P:8379-8381 | number > 0, else 0 (negative, text, empty → 0); a comma is a decimal: «2,5» → 2.5 |
| `fmt(n)` | P:8338-8344 | money «1 143 ₼», «0 ₼» |
| `docNoOf(w)` | P:7849 | `w.docNo` or «Sİ-» + id padded to 3 |
| staff full name | P:14538 | `(name + ' ' + surname).trim()`; names are the join key everywhere (attendees, drivers, attendance `staff`) |
| state | P:14521-14522, P:14544 | `fwTab` default 'jurnal'; `davAy` default the current month `YYYY-MM` (`_todayIso0.slice(0,7)`); `davStaffAsk` default null. None of them is in the state init (P:6940-6990) or persisted: a reload resets them |

## 2. Tab layout (markup P:1205-1217, P:1285-1289)

Column, gap 14 (P:1206). Order: today card, month row, «Daimi işçilər» card, «Günəmuzd» card, «Günlük tabel» card.

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| today card | P:1207 | white, border #e2e8f0, radius 14, padding 14px 18px, flex, align center, gap 12, wrap | |
| icon | P:1208 | `clipboard-signature` 18px #16a34a | |
| title | P:1210 | 14px / 700 #0f172a | «Günlük davamiyyət — «bu gün gələnlər»» |
| today line `attTodayStr` | P:1211, P:16889-16890 | 11.5px #94a3b8, 2px under the title | the record of (today, `attFarm`): none → «Bu gün hələ yazılmayıb — «Davamiyyət yaz» ilə başla»; else «Bu gün: » + («heç kim gəlməyib (boş gün)» when no staff and günəmuzd sum 0, else «{n} daimi · {g} günəmuzd») + « — {who}». `attFarm` is the dialog's farm ([[Field Work Attendance Dialog Logic]] §1): with «Bütün bağlar» it is the farm last picked in the dialog (first farm by default), not all farms |
| pending badge | P:1213-1215 | 11px / 700 #b45309 on #fffbeb, border #fde68a, radius 999, padding 4px 10px | shown when `_attPendAll` (P:14605: records with `pending` on farms that `farmMatch`, any date) is non-empty: «{n} təsdiq gözləyir» |
| «Davamiyyət yaz» | P:1216 | #16a34a, white, radius 9, padding 10px 16px, 13px / 700 | `attOpen = true`. Rendered for every role that sees the tab (no write check here; the write is refused later, §6) |
| «Ay:» | P:1286 | label 12.5px / 600 #334155 | |
| month input | P:1287 | `type=month`, border #e2e8f0, radius 9, padding 8px 10px, 12.5px | value `davAy`; `onAy` writes `davAy = value`; an emptied input → '' → the current month again |
| month note | P:1288 | 11.5px #94a3b8 | «Fakt tamamlanmış iş qeydlərindən — aylıqlar adbaad (Tamamlada işarələnir), günəmuzd kateqoriya-cins cəmi ilə» |

Card shell (P:1290, P:1306, P:1318): white, border #e2e8f0, radius 14, padding 16px 18px; title 14px / 700 #0f172a,
margin-bottom 2 (10 on «Günlük tabel», which has no sub line); sub line 11.5px #94a3b8, margin-bottom 10.

## 3. «Daimi işçilər — adbaad iştirak» (markup P:1290-1305, logic P:14533-14540, P:14617-14623)

Sub line (P:1292): «İşdə-günlər: aylıqlar Tamamladakı iştirak çipindən, sürücülər texnika qeydindəki «sürücü»
sahəsindən; «gəlib» günlər davamiyyət qeydindən».

Rows `davStaffRows2`: every `userStaff` person with `farmMatch(p.farm || 'f1')` (no leaver / `regOff` filter: a staff
member with a past `leftOn` still has a row; the dialog picker drops them), sorted by worked days descending (ties keep
the `userStaff` order). Empty list → «Bu bağda adbaad işçi yoxdur — Reyestr → İşçilər tabından əlavə olunur.» (P:1293,
12.5px #64748b).

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| row | P:1295 | `.agri-row`, flex, align center, gap 10, padding 10px 4px, border-top 1px #f8fafc, pointer, min-height 44, title «İştirak etdiyi iş qeydləri» | click → `davStaffAsk = name` (§6) |
| name | P:1296 | 13px / 600 #0f172a, flex 1 | full name |
| position | P:1297 | 11.5px #94a3b8 | `isDriver` → «Sürücü»; else `position` or «aylıq maaşlı» |
| came | P:1298 | `tnum` 11.5px #0369a1; only when came days > 0 | «{n} gün gəlib»: distinct dates of the month's attendance records (farms that `farmMatch`) listing the name |
| worked | P:1299 | `tnum` 13px / 700; #15803d when days > 0, else #94a3b8 | «{days} gün işdə»: distinct ISO dates of `_davEnts` where the name is in `attendees` or is the entry's `driver` |
| works | P:1300 | `tnum` 12px #64748b | «· {n} iş»: number of `_davEnts` entries with the name as attendee, plus entries with the name as driver (an entry with both counts twice) |
| unassigned badge | P:1301 | 10.5px / 700 #b45309 on #fffbeb, border #fde68a, radius 999, padding 2px 8px; only when > 0 | «{n} gün təyinatsız»: came dates that are not worked dates (driver days count as worked here) |
| chevron | P:1302 | `chevron-right` 14px #cbd5e1 | |

## 4. «Günəmuzd — kateqoriya-cins üzrə (bu ay)» (markup P:1306-1317, logic P:14541-14543)

Sub line (P:1308): «Günəmuzd işçilər adsızdır (sahib qərarı) — say və qazanc kateqoriya + cins səviyyəsində».
Empty → «Bu ay günəmuzd iş qeydi yoxdur.» (P:1309).

Aggregate over every worker line of every `_davEnts` entry with `monthly` not set, key `{who or «İşçi»}|{gender}` where
gender is «Qadın», «Kişi», else «—»: `n += nn(count)`, `sum += nn(count) × nn(rate)`. Grouped multi-parcel entries are
**not** de-duplicated here (each entry of a group adds its lines). Rows sorted by the key string.

| element | P:line | markup / style | value |
|---|---|---|---|
| row | P:1311 | flex, align center, gap 10, wrap, padding 9px 4px, border-top 1px #f8fafc | |
| category | P:1312 | 13px / 600 #0f172a, flex 1, min-width 140 | `who` |
| gender | P:1313 | 11.5px #64748b | «Kişi», «Qadın» or «cins seçilməyib» |
| count | P:1314 | `tnum` 12.5px #334155 | «{n} adam-gün» (raw number, a decimal shows with a dot) |
| sum | P:1315 | `tnum` 13px / 700 #15803d | `fmt(Math.round(sum))`, e.g. «100 ₼», «0 ₼». No money-permission check: every role that sees the tab sees it |

## 5. «Günlük tabel» (markup P:1318-1334, logic P:14524-14529, P:14617-14641)

Empty (no day at all) → «Bu ay tamamlanmış iş qeydi yoxdur.» (P:1321). Days = the union of `_davEnts` dates and the
month's attendance record dates (`_attMonth` P:14617: records whose date month is `davAy`, `farmMatch`), newest first.
With «Bütün bağlar» the records of several orchards for one day merge into one row.

Per day (`D` = the day's work entries, `A` = the day's attendance records merged):
- `D.att` = attendees of the day's entries; `D.gm[who|gender].n` = Σ `nn(count)` of non-monthly lines, every entry;
  `D.gmCat[who]` = the same per category but each group counted once (key `farm|groupId or id`, P:14527, QS-040).
- `A.names` = staff of the records; `A.gmRows[«{cat or İşçi} — kişi|qadın»]` and `A.gmCat[cat]` = Σ `nn(count)` (a
  missing gender reads «kişi»).

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| row | P:1323 | flex, align start, gap 12, padding 10px 4px, border-top 1px #f8fafc | |
| date | P:1324 | `tnum` 12.5px / 700 #0f172a, width 86 | `dmy(iso)` |
| «Gəldi (davamiyyət):» | P:1326 | only when the day has a record; line 12.5px #334155, margin-bottom 3; label #0369a1 / 600 | names sorted joined «, » (or «—») + « · {cat — gender × n}» joined « · » when günəmuzd were recorded: «— · Həmyəlidən gələnlər — kişi × 4» |
| «İşdə — daimi (fakt):» | P:1327 | 12.5px #334155; label #94a3b8 | attendees sorted joined «, », or «—». Drivers are not listed |
| «İşdə — günəmuzd (fakt):» | P:1328 | same, margin-top 3 | «{who}[ — {gender lower case}] × {n}» joined « · », or «—» (gender «—» → no suffix) |
| unassigned | P:1329 | 11.5px / 600 #b45309, margin-top 3, text «⚠ » + `unStr` | only with a record: «gəlib, iş faktında yoxdur — » + parts joined « · »: «daimi: {came staff not in `D.att`, joined «, »}» (a driver who came and drove is listed here), «günəmuzd — {idle joined « · »}», idle per category `a > w + 0.004`: «{cat}: gəlib {a}, işə yazılıb {w} — {a − w} nəfər işsiz» |
| over | P:1330 | 11.5px / 600 #92400e on #fffbeb, border #fde68a, radius 8, padding 6px 9px, margin-top 5, line 1.5, «⚠ » | only with a record, per category `w > a + 0.004`: «Artıq yazılıb — {«{cat}: gəlib {a}, iş qeydlərində {w} adam-gün (+{w − a})»} joined « · ». Eyni adam iki işə yazılıbsa, günlük haqq təkrar sayılır; iş qeydindəki səbəbə baxın.» |

Edge cases: a day with a record but no completed entry → every recorded category is idle; a day with entries but no
record → no «Gəldi» line and no warnings; differences are raw JS numbers (decimals unrounded, not verified live).

## 6. Staff month modal (markup P:1337-1360, logic P:14544-14546, P:14642-14647)

Opened by a staff row (`davStaffAsk = name`); placed outside the tab's `sc-if`, shown while `davStaffAsk` is set.

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| overlay | P:1338 | fixed, `rgba(15,23,42,.44)`, z 70, centred, padding 20 | no click handler, no Escape: a click outside and Escape keep it open. Body scroll locked (`davStaffAsk` in the lock list P:8492) |
| card | P:1339, CSS P:38-40, P:57-59 | `.agri-modal-card`, white, radius 16, inline `max-width:560px`, padding 22, `max-height:82vh`, scroll. CSS: first and last child sticky; < 960px: padding top/bottom 0, 16px white top/bottom border; ≥ 960px: padding 0 34px, 26px borders and, with ≥ 5 children, `width:min(880px,92vw)` | it has 9 children, so 880 wide on desktop |
| title | P:1340 | 16px / 700 #0f172a | the name |
| sub | P:1341 | 12px #64748b, margin 2px 0 12px | «Bu ay iştirak etdiyi iş qeydləri — sətrə klik qeydi ətraflı açır» |
| calendar | P:1342-1345 | flex, gap 4, wrap, margin-bottom 6; one cell per day of `davAy` (28-31); cell 32×32, radius 8, centred, 11px / 700 | always shown while open. came (attendance) and worked (attendee or driver): #16a34a / white, title «gəlib · işdə»; came only: #fef3c7 / #b45309, border 1px #fcd34d, «gəlib — işə təyin olunmayıb»; worked only: #e0e7ff / #4338ca, «işdə (davamiyyət yazılmayıb)»; neither: #f8fafc / #cbd5e1, «—» |
| legend | P:1345 | 10.5px #94a3b8, margin-bottom 12, line 1.6; squares «■» 700 #16a34a, #f59e0b, #6366f1 | «■ gəlib · işdə   ■ gəlib, işə təyin olunmayıb   ■ işdə (davamiyyət yazılmayıb)   boş — qeyd yox» (the legend squares use #f59e0b / #6366f1, the cells #fef3c7 / #e0e7ff) |
| empty | P:1348 | 12.5px #64748b, padding 8px 0 | no entry: «Bu ay iştirak qeydi yoxdur — Tamamlada «İştirak edən aylıq işçilər» çipi ilə işarələnir.» |
| entry row | P:1349-1356 | `.agri-row`, flex, align center, gap 10, padding 10px 4px, border-top 1px #f1f5f9, pointer; date `tnum` 12.5px #64748b; doc no 12.5px / 600 #0f172a; «{type} — {block}» 12.5px #334155 flex 1; `chevron-right` 14px #cbd5e1 | `_davEnts` with the name as attendee or driver, sorted by the «DD.MM.YYYY» string descending (correct inside one month). Click → `davStaffAsk = null, detailId = id` (the entry detail opens, [[Field Work Detail Logic]]) |
| «Bağla» | P:1357 | outline #e2e8f0, white, radius 9, padding 10px 16px, 13px / 600 #334155, right aligned, margin-top 14 | `davStaffAsk = null` |

## 7. Tabel export (P:14258-14263, P:14232, P:14278-14283, P:17129)

Header «İxrac» on this tab opens the export drawer with `exType = 'tabel'`, option «Davamiyyət tabeli (seçilmiş ay)».
CSV (BOM, «;», every cell quoted), file «agri-davamiyyet-tabeli-{today}.csv». Header row «Tarix; Bağ; Növ; Ad /
kateqoriya; Cins; Say; Status; Yazan; Qeyd». Records of `davAy` (`s.davAy` or the current month) with `farmMatch`,
oldest first; per staff name a row `[dmy, farm label, «Aylıq işçi», name, '', 1, status, who, note]`, per günəmuzd line
`[dmy, farm, «Günəmuzd», cat, gender, nn(count), status, who, note]`; status «təsdiq gözləyir» when pending, else
«qüvvədə». An empty-day record writes no row. The tabel reads only attendance records (not the work-entry facts of
§3-§5). The drawer's audit and the money-column drop (`_exRows` P:14236) belong to the export map; tabel has no ₼ column.

## 8. Signals that read attendance

| name | P:line | exact rule |
|---|---|---|
| «gəlib, təyinatsız» today `_attTodayUn` | P:14648-14650 | today's records (`farmMatch`); a staff name is unassigned when no work entry dated today with status ≠ «ləğv» (any status incl. «gözləyir», any farm) lists it in `attendees` |
| alert «unassigned» | P:14672 | Sahə, amber, `user-x`: «Davamiyyət: {n} işçi bu gün heç bir işə təyin olunmayıb», sub «{names joined «, »} — gəlib işarələnib, amma bu günün heç bir iş faktında (Tamamlada) adı yoxdur»; click → `view 'emeliyyatlar', fwTab 'davamiyyet'` |
| alert «pending» | P:14673 | when `_attPendAll` is non-empty: Sahə, amber, `clipboard-check`: «Təsdiq gözləyən davamiyyət: {n} qeyd (keçmiş günə yazılıb)», sub «{dmy(date)} — {who}» joined « · » + « — Davamiyyət tabelində tarixi seçib «Təsdiqlə» (yalnız Sahib)»; click → the tab with `attDate` / `attFarm` of the first pending record, `attStaff` / `attGm` cleared; the dialog is not opened (`attOpen` untouched) |
| dashboard «Davamiyyət — cari ay» | P:14356-14377 | over `fwList` entries «tamamlandı» / «yarımçıq», `farmMatch`, dated in the current month: `gm` = Σ `nn(count)` of non-monthly lines (groups not de-duplicated), `stN` = Σ over attendee names of their distinct dates (drivers not counted); `tot = round1(gm + stN)`. Value `tot > 0` → «{tot} işçi-gün · günəmuzd {round1(gm)} · aylıq {stN}», else «bu ay hələ qeyd yoxdur»; `on:false`, `info: tot > 0`; click → the tab with `davAy` = the current month. It reads work facts only, not attendance records |

## 9. Roles (P:7864-7868, P:7878, P:7580-7584, P:8583-8590)

Module permission `_permOf(role, 'emeliyyatlar')`: owner `cfgRolePerms` first, else the default (P:7864-7868).

| role | access | attendance |
|---|---|---|
| Sahib | 2 | sees, writes; a past-day write is auto-approved; the only role that sees «Təsdiqlə» |
| Operator (briqadir) | 2 (P:7865) | sees, writes; a past-day write becomes pending |
| Aqronom | 1 (P:7866, QS-022; owner data the same) | sees the tab and «Davamiyyət yaz»; save refused by `persistUser`: toast «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.» (P:7580-7581, the refusal is audited) |
| Baxış (QA «QA-S Baxış») | 1 (P:7868) | as Aqronom |
| Mühasib | 0 (P:7867; owner data 0) | no «Sahə işləri» nav |
| Menecer | not a prototype role (only a staff `position` in the owner data) | n-a |

The tab itself has no role check: «Davamiyyət yaz», the dialog and the staff modal render for every role with access;
`_cwCur` (P:8588) is not used on this tab.

## Live checks
2026-11-06, `scripts/parity/fw/attendance.mjs 1280 sahib`, `… 390 sahib`, `… 1280 roles`, owner export
`agri-data-2026-11-03.json`, header farm Quba Bağı:
- Segment: active «Davamiyyət tabeli» #16a34a / white, «Jurnal» white / #64748b, both 12.5px / 700, padding 8px 16px.
  Header «İxrac» opens the export drawer on «Davamiyyət tabeli (seçilmiş ay)».
- November (default `2026-11`): today line «Bu gün hələ yazılmayıb — «Davamiyyət yaz» ilə başla»; staff rows Bəxtiyar
  Vahabzadə · Fəhlə · «0 gün işdə» · «· 0 iş», Elnur Məmmədov · Suvarma operatoru, Mirzə Hüseynli · Sürücü, QA-Nərmin
  Testova · aylıq maaşlı (left 17.10, still listed); «Bu ay günəmuzd iş qeydi yoxdur.»; «Bu ay tamamlanmış iş qeydi
  yoxdur.». Emptied month input → the same current month.
- 2026-08: Elnur «4 gün gəlib» «2 gün işdə» «· 3 iş» «2 gün təyinatsız» (sorted first); günəmuzd «Daimi briqada · Kişi ·
  4 adam-gün · 100 ₼»; 29.08.2026 «Gəldi (davamiyyət): Bəxtiyar Vahabzadə, Elnur Məmmədov, Mirzə Hüseynli, QA-Nərmin
  Testova · Həmyəlidən gələnlər — kişi × 4», «⚠ gəlib, iş faktında yoxdur — daimi: … · günəmuzd — Həmyəlidən gələnlər:
  gəlib 4, işə yazılıb 0 — 4 nəfər işsiz»; 11.08.2026 over «⚠ Artıq yazılıb — Daimi briqada: gəlib 0, iş qeydlərində 4
  adam-gün (+4). Eyni adam …».
- 2026-10: Mirzə Hüseynli «1 gün işdə · 1 iş» without «gəlib» (driver day); «Həmyəlidən gələnlər · Kişi · 4 adam-gün ·
  0 ₼»; 30.10.2026 «Gəldi (davamiyyət): — · Həmyəlidən gələnlər — kişi × 1».
- Staff row 44 high, pointer, title «İştirak etdiyi iş qeydləri». Modal «Bəxtiyar Vahabzadə»: 880 × 422 at 1280, 350 ×
  566 at 390, z 70; cells 32 wide: 1, 2, 6, 17 #16a34a «gəlib · işdə», 8 #fef3c7 / #b45309 «gəlib — işə təyin
  olunmayıb»; rows «17.10.2026 Sİ-073 Suvarma — Alma bağı · 3-cü kvartal», «06.10.2026 Sİ-069 …», «02.10.2026 Sİ-068 …»,
  «01.10.2026 Sİ-067 Parsinka basdırma — …». Escape and a click outside keep it open. Elnur in October: the empty text.
- After the dialog saved an empty today: «Bu gün: heç kim gəlməyib (boş gün) — Elçin Şəfa».
- Dashboard «Davamiyyət — cari ay»: «bu ay hələ qeyd yoxdur» (no completed November entry).
- Roles: qa-operator sees the tab, past-day save → «Keçmiş günə yazıldı — SAHİB təsdiqi gözləyir (05.11.2026)», badge
  «1 təsdiq gözləyir» (record on the operator's farm QA-SEZON); Sahib on Quba Bağı: no badge, on QA-SEZON: «1 təsdiq
  gözləyir». qa-aqronom and qa-baxis: tab and «Davamiyyət yaz» shown, save → «Rolunuz bu modulda YALNIZ BAXIR —
  dəyişiklik yazılmadı.». qa-muhasib: no «Sahə işləri» nav.
- Not verified live: the two alerts' texts and clicks (P:14672-14673), the tabel CSV content (download not run), a
  staff modal entry click into the detail, a day with decimal günəmuzd differences, «Bütün bağlar» merged day rows.

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything»: every sheet figure is a join of work facts and attendance records and
must come from the API: per staff came days, worked days (attendee + driver), entry count, unassigned days and the
calendar day states; per günəmuzd category-gender adam-gün and earnings; per day came names and günəmuzd rows,
attendees, günəmuzd facts, idle / over per category with the difference (AN-60, `GET /v1/work-entries/attendance`);
the pending count / list (AN-60 `status=PENDING`); the today-unassigned list and the dashboard «cari ay» figures
(new need, unless AN-60's report covers them); the tabel CSV (new need: no tabel export AN, audit FW-14). The frontend
only formats (dates, «⚠» lines) and picks the month.
