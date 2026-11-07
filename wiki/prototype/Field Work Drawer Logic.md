---
type: prototype
updated: 2026-11-06
tags: [prototype, field-work, drawer, logic-map]
---
# Field work plan drawer - prototype logic map

The exact logic of the plan drawer of «Sahə işləri» (`s.drawer==='emeliyyatlar'`, form `s.opForm`, header button «Yeni
iş qeydi») in the canonical prototype `sources/agri FMS.dc.html` (owner export 2026-10-26, repo copy 2026-10-29): shell,
open paths, Bağ / Tarix, machine block, «Məsul şəxs», day-over box, «Kvartal(lar)» lines, re-entry warning, the save
and every gate. The «İşçilər» block (worker lines, pay mode, piece rates, rate helpers) is in [[Field Work Drawer Crew
Logic]]. Owner rule [[Working Rules]] «Prototype logic map» (2026-11-05): a slice reads this page, not the prototype
code; the live check stays. Every line names its P:line. Re-check the P:lines after a new owner export.

Covered: markup P:4976-4986, P:5213-5243, P:5317-5360, P:6131-6137; logic P:13959-13968, P:13982-13988,
P:14048-14214, P:16619-16664, P:14786-14787, P:17154-17157; helpers P:7523-7529, P:7602-7630, P:7750-7767, P:7847,
P:7893-7899, P:7929, P:8180-8183, P:8216, P:8379-8382, P:8393, P:8410-8413, P:8492-8493, P:8572, P:7858-7878.
Only referenced: the journal and the shared helpers `docNoOf` P:7849 / `taskGroup` P:7627 ([[Field Work Journal
Logic]]), the complete dialog ([[Field Work Complete Logic]]), the detail and its «Davam etdir» button ([[Field Work
Detail Logic]]), the attendance sheet ([[Field Work Attendance Logic]]), the registry «catAdd» modal (worker / task
create, P:16364-16566), the lakes and agronomy screens that prefill the form.

## 1. Who opens it

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| header button | P:281, label P:8672 | `R.pagePrimaryBtn` P:8579: #16a34a white, radius 9, padding 8px 14px (mobile 10px 14px, `flex:2`), 13px / 600, plus icon 15px | «Yeni iş qeydi»; shown when `isCreateView` (P:16791) = `_canWriteView('emeliyyatlar')` |
| `_canWriteView(v)` | P:8587 | | Sahib, or an unknown role, or `_permOf(role, v) ≥ 2` |
| `_permOf` / defaults | P:7878, P:7864-7870 | | `cfgRolePerms[role][nav]` else default: Sahib 2; «Operator…» 2 (emeliyyatlar, materiallar, goller); Aqronom 1 (view, QS-022 25.10); Mühasib 0 (no nav); Baxış 1; other 0. `roleNamesAll` (P:7858) = Sahib, Operator (briqadir), Aqronom, Baxış + user roles; «Menecer» exists only in the old `roleNames` (P:7060) and is not a built-in role |
| read-only banner | P:285-287 | 12.5px #475569 on #f8fafc, border #e2e8f0, radius 10, padding 9px 12px, eye icon | «Bu modulda rolunuz yalnız baxışdır — yazı düymələri gizlədilib. Dəyişiklik lazımdırsa Sahibə müraciət edin.» when `!_cwCur` |
| `openCreate` guard | P:16621 | | role without write → toast «Rolunuz bu modulda yalnız baxa bilər — əlavə/dəyişiklik bağlıdır.» (the button is hidden then, so only reachable by code) |
| last gate | P:7580-7584 | | `persistUser` refuses any write while the user's permission on the current view is 1: toast «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.» (so a prefilled open by a view-only role cannot save) |
| farm scope | P:7893-7899 | | `scopeFarmIds`: non-Sahib with `scope` ≠ «Bütün bağlar» → only those farms; `formFarms()` filters the «Bağ» options, `farmInScope` checks the save |

## 2. Open paths (what `opForm` becomes)

State default (P:6972) and the fallback (P:13959): `{ farm:'f1', date: today, kvartals:[{kvartal:'f1k1', task:'',
plan:''}], workers:[{who:'Həmyəlidən gələnlər', count:4, rate:25, gender:'Kişi'}] }` (+ `mats:[]` in the state init).
`opForm` is not persisted (lost on reload).

| path | P:line | exact effect |
|---|---|---|
| «Yeni iş qeydi» (`openCreate`) | P:16623, P:16653-16655 | `fFarm` = active farm, «Bütün bağlar» → `f1`; `_koF` = the farm's non-archived kvartal ids in object order. Kept lines = current lines whose kvartal is in `_koF`. **Fresh** when `of0.farm !== fFarm` or no kept line: `{...of0, farm:fFarm, date: today, machineId:'', aqreqatId:'', driver:'', agId: undefined, kvartals:[{kvartal:_koF[0] or '', task:'', plan:''}], workers:[first `regWorkers` row whose type ≠ «Aylıq maaşlı», count 4 (0 when none), rate `_wkRates(name, farm).rate` or 25, gender «Kişi»]}`; `...of0` keeps `resp`, `payMode`, `pieceRates`, `pieceUnits`, `dayOverReason` of the previous draft. **Kept**: `{...of0, agId: undefined, kvartals: kept lines, date: today}` (workers, machine, pay mode stay) |
| «Ləğv et» / X (`closeDrawer`) | P:17156 | closes and resets `opForm` to `{farm: current farm or f1, date: today, kvartals:[{kvartal:'f1k1', task:'', plan:''}], workers:[Həmyəlidən gələnlər 4 × 25 Kişi]}` (owner 20.10: «Ləğv et» drops the draft). On Quba the next open is therefore a «kept» open with `f1k1` and 4 × 25 |
| after save | P:14213 | the same reset as «Ləğv et» (farm kept, date `isoOf(new Date())`) |
| lakes «Suvarma» (`cd.goIrr`) | P:10531-10533 | `view` + drawer, `opForm = {farm: lake farm, date: _lmToday, kvartals:[{kvartal: first lake kvartal or first farm kvartal (archived included), task:'Suvarma', plan:'Göldən suvarma — {lake name}'}], workers:[{who:'Həmyəlidən gələnlər', count:1, rate:25, gender:'Kişi'}]}`; toast «Suvarma Sahə işləri ilə yazılır — işi tamamlayanda göl, saat və həcm soruşulacaq.» («Suvarma» is not in the task picker, §6) |
| agronomy «İşə çevir» (`toWork`) | P:11860-11864 | `opForm = {farm: x.farm or f1, date: today, agId: x.id, kvartals:[{kvartal: x.kvId or first farm kvartal, task: structured ? (fertigation ? 'Suvarma' : 'Dərmanlama') : '', plan: 'Aqronom tövsiyəsi {AQ-№}: {target}[ · mats][ · method][ · text]' or 'Aqronom tövsiyəsi: {text}', sorts, sort (when one), fert (fertigation)}], workers: as the fresh open}` |
| detail «Davam etdir» (`detailContinue`) | P:15388-15392 | only completed / partial, non-observation entries and a writing role (P:15386); `opForm = {farm, date: today, machineId, kvartals:[{kvartal: id found by block label, task: type, sort, sorts, rows, plan:'Davam — {docNo} №-li qeydin davamı ({date})[ · qalıq {n} {unit}]'}], workers: copies of the entry's workers or [{who:'Həmyəlidən gələnlər', count:4, rate:25}] (no gender)}` |

## 3. Shell (markup P:4976-4986, P:6131-6137)

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| overlay | P:4977 | fixed inset 0, `rgba(15,23,42,.38)`, z 50, flex end | no click handler and no Escape handler: outside click and Escape keep it open (measured); body scroll locked while open (P:8492-8493) |
| panel | P:4978, P:8572 | white, full height, `box-shadow:-12px 0 40px rgba(15,23,42,.18)`, `agriDrawer .24s` slide-in, column; width `min(80vw,1150px)`, mobile (`vw < 820`, P:8519) 100% | measured 1024 × 900 at 1280, 390 × 900 at 390 |
| head | P:4979-4985 | padding 20px 24px (≥ 960: 20px 48px, P:52), border-bottom #f1f5f9 | title 17px / 700 «Yeni əməliyyat» (`drawerTitleMap`, P:16619, P:17154: the drawer title is not «Yeni iş qeydi»); subtitle 12.5px #64748b, 3px down «Briqadir səhər planı → axşam faktı; işçilər ayrı-ayrı qiymətlə» (P:16664); X button 34 × 34, icon 19px #64748b → `closeDrawer` |
| body | P:4986 | flex 1, scroll, padding 22px 24px (≥ 960: 30px 48px, children max-width 1060 centred, P:51-55) | |
| form column | P:5214 | column gap 14 | |
| footer | P:6131-6137 | padding 18px 24px (≥ 960: sides 48px), border-top #f1f5f9, gap 10, end | «Ləğv et»: border #e2e8f0, white, radius 9, padding 10px 18px, 14px / 600 #334155 → `closeDrawer`. «Yadda saxla» (P:16661): grey `#cbd5e1` white `not-allowed` when `!opPlanOk || !opCrewOk`, else #16a34a white pointer (P:16662); same padding, 14px / 600. The grey button still runs the save and its toasts (P:14787). Double-click guard: a second save within 400 ms is dropped (P:14786) |

## 4. Bağ and Tarix (P:5215-5218)

Grid `1fr 1fr` gap 12 at every width (not `agri-2col`). Labels 12px / 600 #334155, margin-bottom 6. Controls: border
#e2e8f0, radius 9, padding 9px 11px, 13.5px, white, #0f172a.

| element | P:line | value / rule |
|---|---|---|
| «Bağ» select | P:5216 | options `formFarms()` (P:13961) as `{v:id, label}`; enabled. Change (P:14122): `farm` = value, `machineId` = '' (aqreqat and driver are NOT cleared), `kvartals` = one line on the first kvartal of the farm in object order (archived included), task and plan empty; workers unchanged |
| «Tarix *» | P:5217 | `type=date`, `data-dval={of.date}`; change writes the raw value (P:14123). No required check, no future block |
| retro chip | P:5217, P:16149, P:7760-7761 | only when the date is a full ISO date before today: #fffbeb, border #fde68a, radius 7, padding 5px 9px, triangle-alert 12px #b45309, text 11px / 600 #b45309 «Keçmiş tarixə yazırsınız: {DD.MM.YYYY} (dünən)» or «… ({n} gün əvvəl)». Today and future: none |

## 5. Machine block (P:5219-5235, logic P:14131-14151)

Shown when the farm has at least one tractor (`opMachHas`: `userMachines` of the farm with `kind ≠ 'aqreqat'`). `agri-2col`
grid (P:49, P:56: one column < 960, `1fr 1fr` gap 16px 20px ≥ 960). Selects: padding 10px 12px, 13.5px, radius 9.

| element | P:line | value / rule |
|---|---|---|
| «Texnika (özügedən)» + grey «— motor-saat Tamamlamada» | P:5221 | options «— texnika istifadə olunmur» + tractors «{ad} ({nov})». Change (P:14125): `machineId`, `driver` = the machine's assigned driver or ''; that driver is removed from every monthly line's names (count follows) |
| «Aqreqat» + «— traktora qoşulan alət» | P:5223 | only when the farm has an aqreqat; «— aqreqat yoxdur» + aqreqats «{ad} ({nov})» |
| busy warning | P:5226-5228, P:14148-14151 | amber #fffbeb / #fde68a, radius 9, padding 9px 12px, alert-triangle 14px #b45309, 11.5px / 600 #92400e line 1.5: «{machine names}» bitməmiş işdədir: {first 3 «{docNo} · {type} · {date}» joined «; »}[ və daha {n}]. Saxlamaq olar — motor-saat hər işin Tamamlamasında ayrıca yazılır.» when any pending entry of `s.fwList` (any farm) uses the picked machine or aqreqat. Not blocking |
| no tractor | P:5229-5231 | same amber box «Aqreqat seçilib — onu çəkən traktoru (özügedən) da seçin.» when aqreqat set and machine empty (measured) |
| «Sürücü» + «— texnikanı idarə edən; təhkim olunan avto-gəlir, dəyişilə bilər» | P:5232-5234, P:14141-14144 | only when a machine is picked; margin-top 11; options «— sürücü seçilməyib» + staff of the farm with `isDriver`, not switched off: «{full name} · saatlıq {hourRate} ₼/m-saat» / « · günəmuzd {dayRate} ₼/gün» / « · aylıq maaşlı». Change (P:14128) removes the driver from monthly names like the machine change |

## 6. «Məsul şəxs *» and the day-over box (P:5236-5237, logic P:13982-13987)

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| «Məsul şəxs *» + grey «— işin üstündə duran (briqadir)» | P:5236 | select min-height 44, padding 0 12px, 14px | options (deduplicated): current user «{name} (siz)», every system user, the farm's staff «{name surname}»; value `of.resp` or the current user. Never empty, no check |
| day-over box | P:5237 | #fffbeb, border #fcd34d, radius 9, padding 10px 12px, column gap 6 | title 12px / 700 #92400e «Günün adam-günü davamiyyətdən çoxdur — səbəb yazın *»; text 11.5px #92400e line 1.45 ««{cat}»: bu gün artıq {used} adam-gün yazılıb + bu iş {need} = {sum}, davamiyyətdə isə {av} nəfər gəlib. Gündəlik haqq artıq yazıla bilər. Məs. eyni adamlar günorta başqa işə keçib. Səbəb iş qeydində qalır.»; textarea rows 2, placeholder «səbəb (ən azı 5 hərf)», border #fcd34d, radius 8, padding 9px 11px, 13px, min-height 44 → `dayOverReason` |

`_dayOverOf(of)` (P:7523-7529): null without date / farm or without an attendance record `{date, farm}` in
`userAttendance`. `av` = sum of `gm[].count` per category; `need` = this form's day-wage lines with count > 0 per
category (`who` or «İşçi»); `used` = the same sum over non-cancelled entries of that farm and date, one row per
`groupId`. The first category with `need ≤ av` and `need + used > av` (+0.004) is returned `{k, need, used, av}`.
A category with `need > av` is not a day-over case: the save blocks it outright (§8 gate 8a).

## 7. «Kvartal(lar)» block (P:5317-5356, logic P:14048-14100)

Card: #f8fafc, border #e2e8f0, radius 12, padding 14, column; title row 12.5px / 600 «Kvartal(lar)» + map-pin 15px
#16a34a + grey 500 «— hər kvartal: əməliyyat + plan». Lines column gap 8; each line white, border #e2e8f0, radius 10,
padding 9. Line state `{kvartal, task, plan, sort?, sorts?, rows?, fert?}`.

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| kvartal picker | P:5325, P:14083 | `mkSel('opk'+i)` input placeholder «kvartal axtar…», padding 8px 9px, 12.5px, radius 8; list absolute, radius 10, max-height 200, shadow | items: kvartals of `of.farm` as «{product} bağı · {label}» (P:8216), archived ones dropped except the current (P:7766), sorted az numeric by label. Pick → `{kvartal, sort:''}` (`sorts` is NOT cleared). Shown text = label of the current id |
| task picker | P:5326, P:14084-14085 | placeholder «iş növü axtar…» | items = `taskDefs` keys without legacy «Fertiqasiya (suvarma+dərman)» and without «Suvarma», unless it is the current task (owner N5 19.10: irrigation is written from «Suvarma & Göllər»); measured owner list «Dərmanlama, Fertiqasiya, Budama, Gübrələmə, Parsinka basdırma, İplə bağlama, Ot biçini, Məhsul yığımı, Scouting, QA-Baxış işi». Sticky last row «+ Yeni əməliyyat növü… (tam forma)» (12px / 700 #15803d on #f0fdf4) opens the registry task modal (`catAdd {kind:'task', qi:i}`), which writes the new or duplicate name back into the line (P:16562-16564) |
| remove X | P:5327 | 32 × 32, icon 15px #94a3b8 | splices the line when more than one; with one line nothing happens |
| start hint | P:5329, P:14082 | map-pin 11px, 11px #94a3b8, margin-top 6 | «Başlanğıc nöqtəsi: {kv.startPoint or «Kənd tərəfi»} — cərgə 1 oradan sayılır» when the kvartal exists (P:7929) |
| «Sort: …» button | P:5330, P:14074-14078 | only when the kvartal has sorts (plantings' sorts + `rowSorts`, P:14052-14055); min-height 40, padding 8px 10px, 12.5px, radius 8, colour #0f172a when chosen else #64748b | «Sort: {chosen joined «, »}» or «Sort: Bütün sortlar»; toggles `opSortDdI` (one open at a time) |
| sort list | P:5331, P:14078 | radius 10, shadow, max-height 220 scroll; rows min-height 44, padding 0 11px, 13px, chosen #f0fdf4 #15803d / 700 with «✓» | first row «Bütün sortlar (bütün kvartal)» (ticked when none chosen) clears; others toggle. One chosen → `sort` = it; two or more → `rows` cleared. Footer «Bağla» (11.5px / 600, outline) |
| rows input | P:5333 | only when fewer than 2 sorts; placeholder «cərgə — məs. 1-10 (boş = bütün kvartal)», padding 8px 9px, 12.5px | raw text → `rows` |
| multi-sort note | P:5334 | 11.5px #64748b line 1.45 | «Bir neçə sort seçilib — iş bu sortların bütün cərgələrinə aiddir; əmək və material ağac sayına görə bölünür.» |
| rows error | P:5336, P:14056-14057 | 11.5px #dc2626 / 600, margin-top 4 | «Cərgə intervalı xətalıdır — burada TƏK aralıq yazılır («5» və ya «1-10», kvartalın cərgə sayı daxilində). Bir neçə aralıq («1-2, 4-6») işə görə ödənişdə Tamamlamada yazılır.» See rule below |
| sort-rows error | P:5337, P:14058-14062 | same style | ««{sort}» bu cərgələrdə yoxdur: {first 8 missing rows joined «, »}[…] — cərgə xanasını boşaldın və ya intervalı düzəldin.» |
| new task inline | P:5338-5341, P:14090-14095 | green inputs (border #86efac, #f0fdf4) | shown only when `task === '__new'`, which no picker in this markup sets (dead path); its unit select reads `taskUnitOpts`, which no code defines (empty) |
| fertigation checkbox | P:5342-5344 | label min-height 44, border #bae6fd, #f8fdff, radius 8; box 18px accent #0369a1; text 12.5px / 600 #0369a1 | «Suya gübrə / dərman qatılacaq (fertiqasiya)» + #475569 / 500 «— axşam material sərfi soruşulacaq»; only for the `su` group (`taskGroup`, P:7847: Fertiqasiya, Suvarma, user tasks with grp su or a name matching suvarma / fertiqasiya); toggles `fert` |
| observation note | P:5345-5347 | #eff6ff, border #bfdbfe, radius 8, padding 8px 10px, eye 13px #2563eb, 11.5px #1e40af | «Müşahidə işi — kəmiyyət tələb olunmur; axşam nəticə qeydi ilə bağlanır.» when the task unit is null (Scouting, user observation tasks) |
| plan input | P:5348 | full width, margin-top 7, padding 8px 9px, 12.5px | placeholder «Səhər planı — nə görüləcək (təsvir)» or, observation, «Müşahidə tapşırığı — nə yoxlanılacaq»; free text, optional |
| «Kvartal əlavə et» | P:5352, P:14100 | dashed #cbd5e1, white, radius 10, padding 10, 12.5px / 600 #15803d, plus 14px, margin-top 8 | adds `{kvartal: first non-archived farm kvartal sorted by product then label number, task:'', plan:''}` |
| multi-kvartal note | P:5354, P:14099-14101 | border-top #e2e8f0, split icon 14px #16a34a, 11.5px #166534 | «Eyni briqada **{N} kvartalda** — günəmuzd haqqı kvartallara bərabər bölünür (hər kvartala ≈ **{mny(Σ day wage / N)} ₼**). Hər kvartal jurnalda ayrıca sətir olur.» when N > 1; shown in piece mode too (measured «≈ 12,50 ₼» while «İşə görə» was on) |

Rows rule `_opRowsBadOf` (P:14056-14057): whitespace removed; empty → ok (whole kvartal); must match `^\d+([-–]\d+)?$`
(hyphen or en dash); `a ≥ 1`, `b ≥ a`, `b ≤ kvartal rows` (no kvartal → 99999). Measured: «10-5», «9999», «1-2, 4-6»,
«0» → error and grey save; «5», «1–3», empty → ok. The sort-rows rule needs one sort and a valid range, and lists the
rows of the range not planted with that sort (`rowsOfSort`, P:8180-8183: `rowSorts` cells and the sort's planting
ranges, clipped to the kvartal rows).

Re-entry warning (`_opRei`, P:14107-14119; markup P:5357): amber #fffbeb / #fde68a, radius 9, padding 9px 11px,
margin-bottom 10, shield-alert 14px #b45309, 11.5px #92400e line 1.5: «SAHƏYƏ ÇIXIŞ XƏBƏRDARLIĞI — {items joined « · »}.
Plan yazıla bilər; işçilər qoruyucu geyimsiz girməməlidir. Tamamlamada səbəb soruşulacaq.» Per line with kvartal and
task, group not `dg` / `su`: over non-cancelled entries of the same farm and kvartal dated on or before the plan date,
the materials (pending entry with `agId` → the recommendation's material names; completed / partial → `mats` with
used > 0); a catalogue row (`userRegMats`) with `reiH` (no machine) or `reiM` (machine picked) > 0 gives deadline =
entry date + ceil(h) days; when plan date < deadline the latest deadline wins. Item «{kvartal name} · {task}:
«{material}» {DD.MM.YYYY}[-də vurulması planlaşdırılıb ({docNo}[ · {AQ-№}])|-də vurulub], {maşınla|əl} işləri üçün çıxış
{h} gün — {DD.MM.YYYY}-dən təhlükəsizdir». Needs a full ISO plan date. Not blocking.

Info line (P:5358): #f0fdf4, border #dcfce7, radius 9, padding 9px 11px, info 14px #16a34a, 11.5px #166534: «Axşam faktı
— **nə qədər iş görüldü** və **hansı materialdan nə qədər işləndi** — iş bitəndə jurnaldakı **“Tamamla”** düyməsi ilə
daxil edilir; sərf birbaşa anbardan çıxır.»

## 8. Validity and the save `opSave` (P:14104, P:14120, P:14153-14214)

`opPlanOk` (P:14120) = every line has a task ≠ `__new`, no rows error, no sort-rows error. `opCrewOk` (P:14104, see
[[Field Work Drawer Crew Logic]]) = Σ `nn(count)` over all worker lines > 0 and no line `who === '__new'`. The save
button is grey while either is false. Piece-rate errors do NOT grey it (measured green with empty prices).

Gates in order; each stops the save with a toast (error toasts stay 6 s, others 4 s; the same text within 1.5 s is
shown once, P:7539):
1. a line without task → «İş növü seçilməyib — hər kvartal sətrində iş növünü seçin.» (error)
2. `!opPlanOk || !opCrewOk` → the first sort-rows message, else «Cərgə intervalı xətalıdır — düzəldin və ya boş
   buraxın.», else (crew) «İşçi sətrini tamamlayın — ad/kateqoriya və say.», else «Səhər planını tamamlayın — qırmızı
   işarəli xanalara baxın.» (error)
3. piece pay bad → with an observation task «Müşahidə işi işə görə ödənilə bilməz — kəmiyyəti yoxdur. Günəmuzd
   seçin.», else «İşə görə ödənişdə hər iş növü üçün qiymət (₼/vahid) yazılmalıdır.» (error)
4. period lock (`lockBad`, P:7754-7758: date ≤ the farm's lock date) → «Dövr bağlıdır[ ({farm})]: {DD.MM.YYYY} və
   əvvəli kilidlidir. Yalnız Sahib Maliyyədəki kilid çipindən aça bilər.»
5. aqreqat without machine → «Aqreqat seçilib — onu çəkən traktoru da seçin (özügedən texnika).»
6. «Məhsul yığımı» on a kvartal dated before its earliest planting (`plantDateIso` or `{plantYear}-01-01`) → «Yığım
   tarixi bu kvartalın əkmə tarixindən əvvəldir — tarixi yoxlayın.»
7. farm out of the user's scope → «Bu bağ sizin əhatənizdə deyil — iş qeydi yalnız öz bağınıza yazılır.»
8. attendance (N2, owner 11.08; P:14174-14184). `ws` = worker lines with count > 0 (monthly: names or count).
   With a record `{date, farm}`: (a) per category (day-wage lines only) need > came → ««{cat}» — bu işdə {need} nəfər
   yazılıb, amma {DD.MM.YYYY} davamiyyətində {came} nəfər gəlib. Gəlməyən işə təyin olunmur — əvvəl davamiyyəti düzəlt
   (Davamiyyət tabeli).»; (b) day-over (§6) with trimmed reason < 5 → ««{cat}» — {DD.MM.YYYY} günü cəmi {used+need}
   adam-gün olur, davamiyyətdə {av} nəfər gəlib. Eyni adam iki işdə idisə — formada səbəb yazın.»; (c) a monthly name
   not in the record's `staff` → «{name} — {DD.MM.YYYY} davamiyyətində yoxdur; gəlməyən işə təyin olunmur. Əvvəl
   davamiyyət qeydini düzəlt.» Without a record, date in [today − 3, today] and any attendance in the system →
   «{DD.MM.YYYY} üçün davamiyyət yazılmayıb — əvvəl Sahə işləri → Davamiyyət tabelində «bu gün gələnlər»i yaz (iş qeydi
   gələnlərə bağlıdır).» Older or future dates without a record pass. The category cap counts categories, not gender.

Not checked anywhere: empty date (saves `date: ''`), future date, the same category or name on two lines, an empty
category (`who ''` saves as «İşçi»), negative / text count or rate (read as 0 by `nn`, P:8382).

Write (P:14185-14212): one entry per line with a kvartal (none → one entry without kvartal), `N` lines, `gid =
Date.now()`:
- `crew`: one category → «{who or İşçi} {Σ count} nəfər»; several → «{a} + {b} · {Σ} nəfər» (measured «Daimi briqada +
  Həmyəlidən gələnlər · 3 nəfər»).
- `pay` `[[count, rate]]` (rate 0 for monthly and piece); `workers` `{who or İşçi, count (monthly: names length or
  count), rate, monthly, gender, names}`; `plannedStaff` = monthly names (deduplicated).
- wage split: `base = round2(Σ count × rate / N)`; lines 1..N−1 get `base`, the last gets the rest (measured 65 ₼ ÷ 2
  → 32,50 ₼ each, journal «2×20 + 1×25 ₼ · cəmi 65 ₼ ÷ 2 sətir»).
- docNo «Sİ-» + (max of every entry's trailing docNo number or numeric id) + 1 + i, padded to 3 (measured Sİ-096,
  Sİ-097).
- entry `{id:'{gid}-{i}', docNo, groupId, groupN:N, wageShare, date: DD.MM.YYYY (raw when not ISO), farm, block:
  «{product} bağı · {label}» or «—», type: task or «İş», sort (one) / sorts (several), rows (whitespace removed, only
  without multi-sort), crew, pay, workers, machineId, aqreqatId, driver (only with machine), plan: text or «—»
  (observation: text or «Müşahidə — nəticə qeydi ilə bağlanır»), planQty null, planUnit (task unit or '' for
  observation), obs, plannedStaff, agId, fert (only `su` tasks), resp: chosen or current user, dayOverReason (when a
  day-over exists and the reason is not empty), piece: payMode 'piece', pieceRate, pieceUnit; actual '', status
  'gözləyir', diff '—'}`, prepended to `fwList`. No stock movement (A3: materials only at completion).
- piece mode also stores `userTaskPiece[task] = price` and `userTaskPieceU[task] = unit` (remembered per task).
- audit per entry: module «Sahə işləri», action «yaradıldı», «— → {docNo} {type} ({block})[ · qrup {N}-dən][ · tövsiyə
  {AQ-№}][ · tarif kateqoriyadan fərqli — {who}: {catalogue rate} → {rate} ₼/gün, …]» (rate differs from the
  catalogue man / woman rate by more than 0.004, P:14187).
- toast «İş qeydi yaradıldı — {docNo}» or «{N} iş qeydi yaradıldı» (measured «2 iş qeydi yaradıldı», green ✓);
  drawer closes and the form resets (§2).

## Live checks
2026-11-06, `SHOOMLA_OWNER_DATA=…agri-data-2026-11-03.json node scripts/parity/fw/drawer.mjs proto 1280 sahib [save]`,
also `proto 390 sahib`, `proto 1280 operator`, `proto 1280 aqronom`:
- Sahib 1280: panel 1024 × 900; title «Yeni əməliyyat», subtitle as §3; «Bağ» 7 farms, Quba; date today; machine block
  (2 tractors, 1 aqreqat); «Məsul şəxs» 14 names, «Elçin Şəfa (siz)»; worker line «Həmyəlidən gələnlər» 4 × 25, «100 ₼»,
  footer «Günəmuzd haqqı · 4 nəfər» «100 ₼»; kvartal «Alma bağı · 1-ci kvartal», hint «Başlanğıc nöqtəsi: Kənd tərəfi —
  cərgə 1 oradan sayılır», «Sort: Bütün sortlar»; save #cbd5e1 not-allowed (no task). Escape and an outside click keep
  it open. Two `agri-2col` columns 454 px each.
- Save with no task → «İş növü seçilməyib — …»; task «Budama» → save #16a34a. Rows cases as §7; save with «10-5» →
  «Cərgə intervalı xətalıdır — düzəldin və ya boş buraxın.» Heads 0 → «0 ₼», «· 0 nəfər», save not-allowed; save →
  «İşçi sətrini tamamlayın — ad/kateqoriya və say.»
- Second line, second kvartal, monthly line, piece pay, gender: see [[Field Work Drawer Crew Logic]]. Two kvartals
  with the second task empty → save grey; note «Eyni briqada 2 kvartalda … ≈ 12,50 ₼ …».
- Aqreqat alone → «Aqreqat seçilib — onu çəkən traktoru (özügedən) da seçin.»; tractor picked → «Sürücü» select with
  «— sürücü seçilməyib / Mirzə Hüseynli · saatlıq 2 ₼/m-saat»; no busy warning (no pending entry on it).
- Date 05.11.2026 → «Keçmiş tarixə yazırsınız: 05.11.2026 (dünən)»; 27.10.2026 → «… (10 gün əvvəl)»; 11.11.2026 → no
  chip. Save with 99 heads on 06.11 and 05.11 (no attendance record) → «{date} üçün davamiyyət yazılmayıb — …»; drawer
  stays open.
- `save`: 27.10.2026 (outside the window) → «2 iş qeydi yaradıldı», drawer closed, journal top Sİ-097, Sİ-096 «gözləyir».
- «Ləğv et» closes; reopen → Həmyəlidən 4 × 25, «Alma bağı · 1-ci kvartal», task empty (the kept open of §2).
- 390: panel 390 × 900 (full width), columns stacked 342 px each; Bağ / Tarix still two columns.
- Operator (resad@): nav «Sahə işləri, Materiallar & Anbar, Suvarma & Göllər»; button shown; «Bağ» only «Quba Bağı»;
  «Rəşad Hüseynov (siz)»; rate input editable; gates identical.
- Aqronom: no «Yeni iş qeydi» button; banner «Bu modulda rolunuz yalnız baxışdır — …».
- Not verified live: the period-lock toast, the harvest-before-planting toast, the scope toast, attendance gates 8a-8c
  and the day-over box (the owner data has no attendance record on the probed dates), the busy warning, the
  re-entry warning, the sort-rows error (no single-sort pick driven), the lakes / agronomy / «Davam etdir» prefills, an
  empty date, Baxış.

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything»:
- Head count, day-wage total, per-line totals and the per-kvartal share «≈ X» → plan preview (AN-52, AN-58).
- Day-over and the attendance gate (N2: category cap, missing record in the 3-day window, absent monthly staff) →
  backend 422 / preview (FIELD_WORK_SPEC F-27, audit FW-11 / FW-12; prototype day-over is a soft reason ≥ 5, the
  backend a hard 422: owner question open). The day-over figures `{k, used, need, av}`: new need (preview field).
- Busy machine warning → plan preview `machineBusy[]` (AN-65). Driver default and list → AN-63.
- Re-entry warning → plan preview `reEntry[]` (AN-74).
- Sort-rows coverage («{sort} bu cərgələrdə yoxdur») and the kvartal's sorts → parcel plantings read (AN-56, AN-59);
  the coverage check itself: new need.
- Harvest before planting (422 R-17), period lock (423 R-52), farm scope (403) → backend errors.
- docNo, wage split, audit text, remembered piece prices → backend (AN-53 piece rate, AN-51 «Məsul şəxs»).
- Pure input checks that may stay in the form: task chosen, rows pattern `^\d+([-–]\d+)?$` with `a ≥ 1`, `b ≥ a`,
  `b ≤ kvartal rows` (rows from the parcel read), head count > 0, aqreqat needs a tractor, day-over reason ≥ 5 (when
  the backend keeps it), the retro chip (date < today).
