---
type: prototype
updated: 2026-11-06
tags: [prototype, field-work, complete, logic-map]
---
# Field work complete dialog - prototype logic map

The exact logic of the complete dialog «İşi tamamla — axşam faktı» (`confirmOpen = !!s.confirmId`) of «Sahə işləri» in
the canonical prototype `sources/agri FMS.dc.html` (owner export 2026-10-26, repo copy 2026-10-29). Owner rule
[[Working Rules]] «Prototype logic map» (2026-11-05): a slice reads this page, not the prototype code; the live check
stays. Every line names its P:line. Re-check the P:lines after a new owner export.

This page: shell, header, opening / closing, the fact blocks (harvest split, measured quantity, observation), norm,
harvest-done / window / late-season warnings, note, buttons, the enabled formula and `confirmFinalize`. Split pages:
[[Field Work Complete Materials Logic]] (materials, no-material gate, fertigation, dose check, recommendation, PHI /
re-entry warnings) and [[Field Work Complete Pay Logic]] (piece pay, day wage and payers, irrigation water, machine
hours, driver pay, fuel, monthly staff).

Covered: markup P:4691-4974; logic P:14788-14807, P:14869-15252 (the cancel block P:14809-14827 and the stock count
P:14829-14868 in between are not this dialog); bindings P:16820, P:16831, P:16859-16865, P:17029-17067; opener seed
P:11023-11031, P:11049; person pickers P:15408-15427, P:16164, P:16185-16186. Only referenced: the journal row and its
«Tamamla» button ([[Field Work Journal Logic]]), the detail's «Tamamla» `detailConfirm` P:15378 ([[Field Work Detail
Logic]]), the search picker `mkSel` P:7767-7781 ([[Planting Drawer Logic]] §1; extra `opt` part below), season helpers
([[Season Dialogs Logic]] §1).

Spec drift: `docs/design/FIELD_WORK_SPEC.md` §3.2 cites the complete modal as P:4606-4884 and logic P:14606+ (older
export); the current lines are P:4691-4974 and P:14788-15252.

## 1. Helpers the dialog calls

| name | P:line | exact effect |
|---|---|---|
| `_pnum(v)` | P:8379-8381 | number from text: drops thousands spaces before 3 digits («1 200» → 1200), comma or dot decimal («12,5» → 12.5); several commas = thousands; leading sign kept («-5» → −5); no leading digit → NaN |
| `nn(v)` | P:8382 | `_pnum` when finite and > 0, else 0 (negative → 0) |
| `mny(v)` | P:7850 | rounded to qepik; integer → «100», else 2 decimals with a comma «52,50» |
| `fmt(n)` | P:8338 | money with « ₼» (see [[Season Dialogs Logic]] §1) |
| `isoOfDmy(d)` / `_isoAny(d)` | P:8211 / P:7301 | «DD.MM.YYYY…» → ISO; `_isoAny` passes ISO through |
| `docNoOf(w)` | P:7849 | `w.docNo` or «Sİ-» + id padded to 3 (see [[Field Work Journal Logic]]) |
| `taskGroup(t)` / `_isIrrType(t)` | P:7847 | irrigation = group `'su'`; `'dg'` = spray / fertiliser group |
| `taskNeedMat(t)` | P:7631-7632 | group `dg` → true; else per-farm override `userTaskCfg[t|farm]` / `userTaskCfg[t]`, else the user task `needMat`, else the base list |
| `legacyTasks` | P:7616 | `{ 'Fertiqasiya (suvarma+dərman)':1 }` |
| `_normMedian(fw, type, farm, unit, exclId)` | P:8368-8378 | over `fwList` in list order, the first 10 entries of the same type and farm, not pending / cancelled / observation, same `planUnit`, `actualQty > 0`, head count > 0 (workers' count, else pay rows): values `actualQty / heads`; fewer than 5 → null; else `{med, n}` (median, even count = mean of the middle two) |
| `pctOf(key, farm)` | P:7756 | per-farm value `s[key+'F'][farm]`, else `s[key]`, else «20» |
| `lockBad(iso, farm)` | P:7757 | the farm's lock date (`lockIso`, P:7754) exists and `iso ≤ lock` |
| `seasonAt` / `openSeasonFor` / `sortWinOut` | P:7265 / P:7264 / P:7295 | see [[Season Dialogs Logic]] §1 |
| `kvAreaOf` / `kvTreesOf` | P:7238 / P:7234 | kvartal area ha, tree count |
| `_fireToast(msg, kind)` | P:7539 | same text again within 1.5 s is dropped; kind from `_toastKind` (P:7538: «tamamlanmadı», «olmaz», «ola bilməz», «yoxdur —», «anlaşılmadı» … → error, 6 s; else success, 4 s); toast stack fixed top 16 right 16, z 130, width `min(360px, 100vw − 32px)` (P:4014) |
| `persistUser(patch, toast)` | P:7572-7596 | the central write; a known non-Sahib role whose current view permission is 1 («Baxır») gets no write, toast «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.» and an audit «rədd edildi» (P:7580-7585) |

Kvartal of the entry (`_cKvId` P:14875, `cKvId` P:14997): the kvartal of the entry's farm whose «{product} bağı ·
{label}» equals `entry.block`; none → null (full-size fill, dose per ha, late season, harvest sorts, wage lines all
fall back, see each block).

## 2. Opening, roles, state

Only an entry with status «gözləyir» can be completed: the journal row shows «Tamamla» only when `pending =
status==='gözləyir' && _cwCur` (P:11049) and `confirmFinalize` refuses any other status (P:15217). `_cwCur =
_canWriteView(view)` (P:8587): Sahib, an unknown role name, or permission 2 on `emeliyyatlar`.

| role | P:line | permission (default) | complete |
|---|---|---|---|
| Sahib | P:7864 | 2 | yes, all blocks |
| Operator (briqadir) | P:7865 | 2 | yes; wage always «veriləcək», no «Verildi / Veriləcək» choice, no payer pickers, no «Bağ salınma» box (P:14984, P:14988, P:14995, P:17056) |
| Aqronom | P:7866 | 1 (QS-022, P:7862 migration) | no «Tamamla» (view only) |
| Mühasib | P:7867 | 0 | module hidden |
| Baxış | P:7868 | 1 | no «Tamamla» |
| other role in `userRoles` | P:7858 | `cfgRolePerms[role].emeliyyatlar` | per value; a role name not in `roleNamesAll` counts as full (P:8586) |

Openers (each sets `confirmId` and a seed; P:11049 is the journal row, P:15378 the detail):

| field | default P:6973 | row «Tamamla» P:11049 | detail «Tamamla» P:15378 | «Bağla» `closeConfirm` P:14807 | after save `_reset` P:15234 |
|---|---|---|---|---|---|
| `confirmId` | null | entry id | entry id | null | null |
| `confirmTried` | — | false | — (kept) | false | false |
| `confirmAttendees` | — | `entry.attendees` (non-empty) or `entry.plannedStaff` or [] | same | [] | [] |
| `confirmActual`, `confirmQty` | '' | '' | '' | '' | '' |
| `confirmObsStatus` | 'tamamlandı' | 'tamamlandı' | 'tamamlandı' | 'tamamlandı' | 'tamamlandı' |
| `confirmMats` | [] | `_seedConfirmMats(entry)` | same | [] | [] |
| `confirmSorts` | — | `[{sort: entry.sort or '', qty:''}]` | same | kept | [] |
| `confirmWagePaid`, `confirmCapex` | — | 'paid', false | 'paid', false | kept | 'paid', false |
| `confirmSolL`, `confirmTankN`, `confirmDozaReason` | — | '' | '' | '' | '' |
| `confirmAgReason`, `confirmPhiReason` | — | '' | kept | '' | '' |
| `confirmPiece{Rate,Mode,Rows,RowsStr,Trees}` | — | null | kept | kept | null |
| `confirmFert`, `confirmNoMatOk / Reason`, `confirmNormReason`, `confirmDoneReason`, `confirmTapsiran`, `confirmOdeyen`, `confirmMachHours`, `confirmFuelL`, `confirmFuelTank` | — | kept | kept | reset (null / false / '') | reset |
| `confirmWLake`, `confirmWHours`, `confirmWM3`, `confirmWMode` | — | kept | kept | kept | reset (null / '') |
| `confirmStaffQ` | — | kept | kept | kept | kept |

Prototype quirk (code-read, not driven live): «Bağla» does not reset the water hours / lake, and the openers do not
either, so hours typed in one irrigation dialog and closed with «Bağla» reappear in the next dialog; the detail opener
also keeps the recommendation / PHI reasons and the piece-pay state. The app should start every dialog empty; ask the
owner before copying this.

`_seedConfirmMats(w)` (P:11026-11031): entry with `mats` (legacy, taken in the morning) → those rows with `used =
String(taken)`; else, when (`taskNeedMat(type)` or (`fert` or a legacy task) on an irrigation type) and not an
observation, one row `{srcId, used:''}` of the first match in the farm's in-stock batches (farm match or farmless):
a batch named in the recommendation's materials (`entry.agId`), else for a `dg` group or `fert` entry the first
«gubre» category batch, else (non-dg) the first batch; none → no row. Else no row.

Overlay: no click handler (a click outside does nothing), the card stops propagation (`stop` P:17157), no Escape
handler anywhere in the prototype (measured: both keep it open).

## 3. Shell, header, plan (markup P:4693-4696)

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| overlay | P:4693 | fixed inset 0, `rgba(15,23,42,.42)`, z 60, flex centre, padding 20 | |
| card | P:4694 | class `agri-modal-card`; white, radius 16, padding 22px 24px, width 100%, `max-width:430px`, `max-height:85vh`, `overflow-y:auto`, `overflow-x:hidden`, shadow `0 24px 70px rgba(15,23,42,.28)` | CSS P:38-40: padding-top / bottom 0, white border-top / bottom 16px; first child (header) sticky top 0, white, z 5, bottom border `#eef2f7`, padding-bottom 10; last child (buttons) sticky bottom 0, top border `#eef2f7`, padding-top 10. ≥ 960 px (P:57-59): padding 0 34px, white borders 26px, width and max-width `min(880px, 92vw)` (the card always has ≥ 5 children) |
| icon | P:4695 | 34×34, radius 9, `#f0fdf4`; lucide `clipboard-check` 18 `#16a34a` | |
| title | P:4695 | 16px / 700 | «İşi tamamla — axşam faktı» |
| meta | P:4695 | 12px `#64748b`, margin-top 2 | `confirmMeta` P:14790: «{docNo} · {type} · {block} · {crew}» |
| plan box | P:4696 | `#f8fafc`, border `#f1f5f9`, radius 10, padding 11px 13px, margin-top 15, flex space-between | label 12px `#64748b` «Səhər planı»; value 13px / 600 `#334155` `entry.plan` or «—» (P:14791) |

## 4. Fact blocks

Kinds (P:14897, P:14999): observation `cIsObs = !!entry.obs`; harvest `cIsHarvest = !obs && planUnit==='kq'`;
else measured. `confirmUnit = entry.planUnit or ''` (P:14874).

### 4.1 Harvest «YIĞIM — SORT BÖLGÜSÜ» (markup P:4697-4716, logic P:15000-15018)

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| box | P:4698 | `#f0fdf4`, border `#dcfce7`, radius 10, padding 12px 13px, margin-top 15 | |
| title | P:4699 | 11px / 700 `#166534`, letter-spacing .03em; star `#dc2626` | «YIĞIM — SORT BÖLGÜSÜ *» |
| hint | P:4700 | 11px `#4d7c0f`, line 1.5 | «Fakt = sortların cəmi. Sort mayası bu bölgüdən hesablanır — sortsuz yığım bağlanmır.» |
| sort picker | P:4703 | `mkSel('cs'+i)`; input radius 8, padding 8px 9px, 12.5px; placeholder «sort axtar…»; list absolute, radius 10, max-height 200, shadow; empty «Tapılmadı.» (11px padding, 12px `#64748b`) | items `cKvSortOpts` P:15004-15009: sorts of the kvartal's plantings (`ekmeler`) then its `rowSorts`, unique, in that order; no kvartal or none → the same over every kvartal of the farm. Measured (Alma 1-ci kvartal): «Fuji», «Rozblov», «Golden» |
| kg | P:4704 | text `inputmode=decimal`, 92px, right aligned; placeholder «kq *» | raw text; `nn` on read (negative / text → 0) |
| remove | P:4705 | «×» 32×32 transparent `#64748b` 15px / 700; only when > 1 row | splice; the last row is replaced by an empty row |
| «+ Sort əlavə et» | P:4709 | dashed `#86efac`, radius 8, padding 7px 12px, 11.5px / 600 `#15803d` | appends `{sort:'', qty:''}` |
| sum | P:4710 | 13px / 700 `#15803d` | «CƏMİ (fakt): {cSortSumN} kq»; `cSortSumN = round2(Σ nn(qty))` printed as a JS number (dot: «12.5 kq», «1200 kq») |
| error | P:4712-4713 | icon `alert-circle` 12 `#dc2626`; 11px / 600 `#dc2626` | «Hər sətirdə sort seçilməli və kq > 0 olmalıdır.» while `!cSortsOk`; shown at once (no save needed) |

`cSortsOk` (P:15018) = not harvest, or (every row has a sort and `nn(qty) > 0`) and sum > 0. Kg «0», «-5», «abc» are
invalid; «12,5» and «1 200» valid.

### 4.2 Measured quantity «Axşam: faktiki kəmiyyət» (markup P:4717-4742)

Shown when not observation and not harvest.

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| label | P:4720 | 12px / 600 `#334155`, margin 16px 0 6px | «Axşam: faktiki kəmiyyət» |
| input group | P:4722-4725 | flex 1 1 180px, min 160, border `#e2e8f0`, radius 9, min-height 44; input 14px padding 11px 12px, placeholder «məs. 250»; unit tag 12.5px / 600 `#64748b` on `#f8fafc` | `onConfirmQty` P:14870 strips every «-» on write («-3» → «3»); unit tag `confirmUnit or 'vahid'` |
| «Plan qədər» | P:4726-4727 | only with `entry.planQty != null`; `agri-ghost`, border `#bbf7d0`, `#f0fdf4`, `#15803d` 12.5px / 700, min-height 44, icon `check-check` 14; title «Faktı plan rəqəmi ilə doldur» | sets the qty to `String(planQty)` |
| full-size | P:4729-4730 | same style, `white-space:nowrap`, icon `maximize`; title «Faktı kvartalın (və ya hədəf cərgələrin) tam ölçüsü ilə doldur» | label «Hədəf cərgələr · {N} {unit}» (entry has a row range) or «Bütün kvartal · {N} {unit}»; sets the qty to N |
| rows error | P:4733 | 11.5px / 600 `#dc2626`, margin-top 5 | `cRowsOverStr` below |
| plan line | P:4734-4735 | `tnum` 11.5px `#94a3b8` | «Plan: {planQty} {unit} — «Plan qədər» hamısı görüləndə faktı bir toxunuşla doldurur» (the «Planda kəmiyyət yoxdur — fərq hesablanmayacaq» variant P:14893 is never shown: the line needs a plan qty) |
| missing | P:4737-4738 | icon 13 `#dc2626`, 11.5px / 600 | «Faktiki kəmiyyət yazılmadan iş tamamlanmaz — heç nə görülməyibsə 0 yazın.»; only after a save attempt (`confirmTried`, P:17032) |

Full size N (`_cFullN` P:14880-14883, entry `rows` must match `^(\d+)(?:[-–](\d+))?$`): no kvartal → none; unit
«cərgə»: a range → `min(b, kv.rows) − a + 1` (null when that is < 1 row), no range (or any other row text such as
«1-5, 8») → `kv.rows`; a range with another unit → none; «ha» → `kvAreaOf` to 2 decimals; «ədəd» → `kvTreesOf`; other
units (kq, metr, …) → none. Shown only when N > 0. Measured: «Bütün kvartal · 84 cərgə» (Alma 1-ci kvartal),
«Bütün kvartal · 40 cərgə» (Şaftalı 1-ci kvartal).

Rows checks, unit «cərgə» only (P:14889-14892, hard block): a fraction (non-empty, finite, not whole within 0.0001) →
«Cərgə tam ədəd olmalıdır (məs. 4 və ya 5) — kəsr cərgə yazılmır.»; with a full size, qty > N + 0.004 → «Kvartalda {N}
cərgə var — fakt {N}-dən çox ola bilməz.» or «Hədəf cərgələr {N} cərgə var — fakt {N}-dən çox ola bilməz.».

Qty valid (`confirmQtyOk` P:15210): non-empty, `_pnum` finite and ≥ 0 («0» is valid: «heç nə görülməyibsə 0»).

### 4.3 Observation «Müşahidənin nəticəsi» (markup P:4743-4754)

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| label | P:4745 | as 4.2 | «Müşahidənin nəticəsi» |
| «Baxıldı» / «Yarımçıq» | P:4747-4748 | flex 1, radius 8, padding 9, 13px / 600; on: «Baxıldı» `#16a34a` white, «Yarımçıq» `#d97706` white; off white `#334155` border `#e2e8f0` (P:17064-17065) | `confirmObsStatus` 'tamamlandı' / 'yarımçıq' |
| missing | P:4750-4751 | as 4.2 | «Müşahidə işi nəticə qeydi olmadan bağlanmaz — aşağıda nə gördüyünüzü yazın.» after a save attempt; valid = trimmed note non-empty |

## 5. Norm check (markup P:4755-4763, logic P:15124-15146)

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| normal line | P:4755-4756 | icon `gauge` 12; 11px `#15803d`, margin-top 8 | «Adam-gün məhsuldarlıq: {val} {unit or 'vahid'}/nəfər · norma {avg} ({src}) — normaldır» |
| below box | P:4758-4762 | `#fffbeb`, border `#fde68a`, radius 9, padding 10px 12px; icon `trending-down` 14 `#b45309`; 11.5px / 600 `#92400e` line 1.5 | «Məhsuldarlıq normadan {pct}%-dən çox aşağıdır: {val} vs {avg} {unit}/nəfər ({src}). Səbəb yazılmalıdır — sahibkar jurnalda «norma altı» işarəsini və səbəbi görəcək.» |
| reason | P:4761 | border `#fde68a`, radius 8, padding 8px 10px, 12px | placeholder «Səbəb * — məs. yağış yağdı, torpaq ağır idi»; ok = trimmed ≥ 3 |

- Heads `cHeadcount` = Σ `nn(count)` of the entry's worker lines, monthly lines included (P:15124).
- Limit `cfgNormPct` per farm (`pctOf`), valid 0 < v < 100, else 20 (P:15128).
- Norm (P:15129-15136): not for observations; the registry hand norm `userTaskNorm[type][farm]` > 0 (src «norma reyestrdə
  əl ilə təyin edilib»), else the first farm with a value > 0 (+ « — digər bağdan miras»), each followed by « · son {n}
  qeydin medianı {med}» or « · median üçün ≥5 qeyd lazımdır»; no hand norm → the median (src «norma = son {n} qeydin
  medianı»); neither → no check.
- Fact `_cFaktN` = harvest sum or `_pnum(qty)`; `cNormVal = fact / heads` when heads > 0 and fact finite ≥ 0
  (P:15138). An empty qty is NaN → no line; a harvest with no kg is 0 → the below box shows at once.
- Below = val < avg × (1 − pct/100) (P:15139). Fact 0 is below: a «0» fact needs the reason. Figures `_nr1` (1 decimal,
  dot).
- Writes `normaAlti {reason, val round2, avg round2, unit, heads, src 'əl'|'median', n}` (P:15242).

## 6. Season, window and harvest-done warnings, note, footer (markup P:4961-4970)

| element | P:line | show condition | text / rule |
|---|---|---|---|
| harvest-done box | P:4961 | harvest sorts marked «yığım bitdi» in the open season's `sortDone` of the kvartal's product (`cDoneBad` P:15002) | `#fffbeb` / `#fde68a`, radius 10, padding 11px 13px; 12.5px / 600 `#92400e`: ««Yığım bitdi» işarəli sort: {sorts «, »} — yenə yığım yazılır. Səbəb yazın (qeydə mane olmur).»; input min-height 44, placeholder «Səbəb * — məs. gec yetişən meyvə toplandı»; ok ≥ 3; writes `doneKen {reason, sorts}` |
| window box | P:4962 | harvest sorts whose window excludes the entry date (`sortWinOut`, P:17034) | icon `calendar-range` 15 `#b45309`; 12.5px `#92400e` line 1.55: «Tarix ({date}) bu sortların yığım pəncərəsindən kənardır: {sorts} — tarix və sort düzgündürmü? (blok yox, yalnız xəbərdarlıq)»; nothing written |
| late-season box | P:4963 | the season at the entry date of the kvartal's product is closed (`cLateSz` P:14877) | icon `calendar-x`: «Bu işin tarixi ({date}) BAĞLI {product} sezonuna düşür ({dmy(start)} – {dmy(end)}) — yığım/sərf arxivin mayasını dəyişəcək. Qeyd sahəsində səbəb yazın (məcburi).»; the note must be ≥ 3 |
| note label | P:4964 | always | 12px / 600 `#334155` «Qeyd » + `#94a3b8` / 500: observation «— məcburi: nə gördünüz?», late season «— məcburi: bağlı sezona düşür», else «— istəyə bağlı» |
| note input | P:4965 | always | border `#e2e8f0`, radius 9, padding 10px 12px, 14px; placeholder observation «məs. 2-ci seksiyada mildiu əlaməti, 5 sınmış parsinka», else «məs. yağış düşdü, yarıda qaldı» |
| footer note | P:4966 | always | icon `info` 13; 11px `#94a3b8`: «Fakt yalnız kəmiyyət xanasından götürülür — qeyd mətnindəki rəqəmlər nəzərə alınmır. Təsdiqlənəndə material sərfi birbaşa anbardan çıxır, iş maya dəyəri / AKEA jurnalına düşür.» (FW-20 confirmed) |
| «Bağla» | P:4968 | always | `agri-ghost`, border `#e2e8f0`, white, radius 9, padding 10px 18px, 14px / 600 `#334155`; title «Pəncərəni bağlayır — iş qeydinə toxunmur»; `closeConfirm` |
| «İşi tamamla» | P:4969 | always | `agri-btn`; ok: `#16a34a` white pointer; else `#cbd5e1` white `not-allowed` (radius 9, padding 10px 18px, 14px / 600). The grey button still runs `confirmFinalize`, which explains by toast. Hover forces `#15803d` even when grey (CSS P:33) |

Order of blocks in the card: header, plan, harvest, quantity / observation, norm line, norm box, legacy materials,
fertigation, fresh materials, dose, recommendation warning, piece pay, wage, water, machine, PHI / re-entry, monthly
staff, harvest-done, window, late season, note, footer note, buttons.

## 7. Enabled formula and save

Button green (`confirmBtnStyle` P:17067) only when all hold: not `cPcPayBad`, not `cPcEachBad`, not `cRowsOver`, no
unexplained harvest-done (reason ≥ 3), no unexplained late season (note ≥ 3), irrigation hours > 0 when irrigation,
`confirmQtyOk`, `confirmMatsOk`, `cSortsOk`, not `cWageOver`, `cMatGateOk`, `cNormOk`, `cDozaOk`, `cAgOk`, `cPhiOk`,
`cWageTapsOk`, `cFuelOk`. The period lock is not in the formula (checked on save only).

`confirmFinalize` (P:15215-15252), in this order:
1. status not «gözləyir» → toast «Bu iş artıq {status} — yenidən tamamlanmır.», `confirmId = null`.
2. 400 ms double-click lock (`_cfLock`, QS-053).
3. irrigation without hours → «Fertiqasiya/suvarma — neçə saat suvarıldığını yazın (məcburi).» (error).
4. type «Fertiqasiya» with the material gate open → «Fertiqasiya — gübrə/dərman sərfi məcburidir. Gübrəsiz suvarma
   «Suvarma & Göllər» bölməsində yazılır.»
5. piece pay with rate ≤ 0 → «İşə görə ödəniş — qiymət (₼/vahid) yazılmalıdır.»
6. «each» rows without a name or qty > 0 → ««Hər işçiyə ayrıca»: hər sətirdə ad və miqdar olmalıdır.»
7. «each» fractional row on a «cərgə» unit → ««Hər işçiyə ayrıca»: cərgə tam ədəd olmalıdır.»
8. `cPcPayBad` → «İş görülüb (fakt {qty}) — işə görə haqq 0 ₼ ola bilməz. Ödəniləcək miqdarı yazın; iş görülməyibsə faktı
   0 yazın.»
9. `confirmTried = true` (from here the «missing» lines show).
10. late season and note < 3 → «İş tamamlanmadı — tarix bağlı sezona düşür, Qeyd sahəsində səbəb yazın.»
11. harvest-done and reason < 3 → «İş tamamlanmadı — «yığım bitdi» işarəli sort üçün səbəb yazın.»
12. the first failing of: qty («nəticə qeydini yazın» / «yığım bölgüsündə hər sətirdə sort seçin və kq yazın» /
    «faktiki kəmiyyəti yazın (heç nə görülməyibsə 0)»), rows over (`cRowsOverStr` without the final dot), materials
    («sərf sətrini düzəldin — miqdar 0-dan böyük olmalı və anbar qalığını keçməməlidir; sərf yoxdursa «Materialsız
    tamamla»nı seçin»), sorts («sort bölgüsünü tamamlayın»), kassa («kassada kifayət qədər pul yoxdur»), gate
    (««Materialsız tamamla» üçün səbəb yazın»), norm («norma kənarlaşması üçün səbəb yazın»), dose («doza kənarlaşması
    üçün səbəb yazın»), recommendation («tövsiyə fərqi / tövsiyəsiz dərmanlama üçün səbəb yazın»), PHI («PHI müddəti
    keçmədən yığım üçün səbəb yazın»), payers («Tapşırıq verən / Ödəyən seçin») → «İş tamamlanmadı — {that}.»
13. `lockBad(entry date, farm)` → «Bu işin tarixi ({date}) bağlı dövrdədir — tamamlamaq üçün Sahib kilidi açmalıdır
    (sərf/yığım o dövrün mayasını dəyişər).» (Sahib included).
14. Write (below); the `_reset` closes the dialog.

`cFuelOk` (fuel over the tank balance) greys the button but is not checked in `confirmFinalize`: a click would save
the fuel issue over the balance (code-read, not driven live). The app must block it (backend 409 R-47).

Note text written (P:15232-15233): trimmed note + « · [materialsız: {reason}]» when the gate was open and «Materialsız
tamamla» was used.

Observation write (P:15235-15236): the entry gets `actual = note`, `status` 'yarımçıq' or 'tamamlandı', `diff '—'`,
`mats` (final rows when any, else kept), `attendees` (selected, else kept), plus the material and wage patches; no
«Sahə işləri» audit row; toast «Müşahidə tamamlandı» or «Müşahidə yarımçıq qeyd edildi» + « · haqq verildi|veriləcək»
when there is a wage.

Measured / harvest write (P:15237-15252): `aq` = harvest sum or `_pnum(qty)`. With a plan qty: `d = round1(aq −
planQty)`, `diff = (d > 0 ? '+' : '') + d + ' ' + unit` («0 cərgə» when equal), `status = aq < planQty ? 'yarımçıq' :
'tamamlandı'`; without: `diff '—'`, status 'tamamlandı'. `actual = «{aq} {unit}»` + harvest « ({sort} {kg}, …)» + « ·
{note}». The entry also gets `actualQty`, `attendees`, `sortSplit [{sort, qty}]` (harvest), `mats`, `machineHours`,
`water`, `fert`, `fuelL`, `normaAlti`, `solL`, `tankN`, `dozaKen`, `agDiff`, `agNoRec`, `phiKen`, `doneKen`, and the
piece fields (each kept from the entry when not set now). Patches: stock (`matDeltas`), fuel issue
(`userFuelMoves`), finance (`userFin` + audits) - see the two split pages. Audit `{module 'Sahə işləri', action
'tamamlandı'}`: «{docNo} {type} ({block}) → fakt: {actual}» + « · sərf: {name qty unit, …}» (rows exist; with rows
but no used qty this is « · sərf: » with nothing) or « · materialsız» (no rows) + water « · su: {lake or 'göl yoxdur'} ·
{h} saat[ · {m³} m³]» + « · fertiqasiya» + « · tövsiyədən fərq|tövsiyəsiz dərmanlama: {reason}» + « · PHI keçmədən
yığım: {reason}» (harvest) or « · gözləmə müddəti pozuldu: {reason}» + « · texnika: {ad} {h} m/saat» + « · yanacaq: {L}
L ({YN-no} — {tank})» + « · NORMA ALTI: {reason} ({val} vs orta {avg})» + « · işçi məhlul {L} L[ · {n} çən]» + « · DOZA
KƏNARI: {name ±pct% (act vs norm u)}, … · səbəb: {reason}» + « · haqq {fmt} verildi — tapşırıq verən: {name or —} ·
ödəyən: {name or current user}» or « · haqq {fmt} veriləcək (işçi borcu)» + « · bağ salınma → Sərmayə». Toast «İş
tamamlandı» + « · norma altı (səbəblə)» + « · doza kənarı (səbəblə)» + « · haqq verildi|veriləcək».

## Live checks
2026-11-06, `SHOOMLA_OWNER_DATA=… node scripts/parity/fw/complete.mjs 1280 finalize`, `… 390`, `… 1280 role
kamran@agroshefa.az`, `… 1280 role qa-aqronom@qa.az`. The owner export has no pending entry (45 tamamlandı, 9 ləğv, 2
yarımçıq), so the script clones six Quba Bağı entries as «gözləyir» dated 05.11.2026 (Sİ-201 harvest from Sİ-035,
Sİ-202 spraying with machine «dwadwwq» and driver Mirzə Hüseynli from Sİ-058, Sİ-203 irrigation from Sİ-068, Sİ-204
piece pay from Sİ-074, Sİ-205 observation from Sİ-036, Sİ-206 pruning Şaftalı 1-ci kvartal with plan qty 10 from
Sİ-038) into a temp copy of the export. Sahib:
- Card 880 × 765 at 1280 (padding 0 34px, max-height 765 = 85vh); 350 × 765 at 390 (padding 0 24px). Escape and a
  click outside keep it open.
- Harvest: meta «Sİ-201 · Məhsul yığımı · Alma bağı · 1-ci kvartal · Həmyəlidən gələnlər 4 nəfər», plan «—», picker
  «Fuji / Rozblov / Golden», «zzz» → «Tapılmadı.»; kg «0» / «-5» → «CƏMİ (fakt): 0 kq» + the red error; «12,5» →
  «12.5 kq», «1 200» → «1200 kq»; the norm box shows at 0 kq at once («0 vs 600 kq/nəfər (norma reyestrdə əl ilə təyin
  edilib — digər bağdan miras · median üçün ≥5 qeyd lazımdır)»), «12,5» → «3.1 vs 600»; Fuji → window box «Tarix
  (05.11.2026) bu sortların yığım pəncərəsindən kənardır: Fuji — …»; a second empty row brings the error back. Empty
  save → toast «İş tamamlanmadı — yığım bölgüsündə hər sətirdə sort seçin və kq yazın.».
- Measured Sİ-206: «Plan qədər», «Bütün kvartal · 40 cərgə», «Plan: 10 cərgə — …»; empty save → toast «İş
  tamamlanmadı — faktiki kəmiyyəti yazın (heç nə görülməyibsə 0).» and the red missing line; «Plan qədər» → 10, full →
  40; «2,5» → «Cərgə tam ədəd olmalıdır …»; «99999» → «Kvartalda 40 cərgə var — fakt 40-dən çox ola bilməz.» and the
  normal line «Adam-gün məhsuldarlıq: 24999.8 cərgə/nəfər · norma 6 (…) — normaldır»; «-3» → field shows «3»; «0» and
  «1» → norm box. Save with 10, norm reason and first-listed payers → toast «İş tamamlandı · norma altı (səbəblə) ·
  haqq verildi», dialog closed, journal row «10 cərgə · tamamlandı · norma altı».
- Observation Sİ-205: «Baxıldı» `#16a34a`, «Yarımçıq» on `#d97706`; note label «— məcburi: nə gördünüz?»; empty save →
  «İş tamamlanmadı — nəticə qeydini yazın.» and the red line.
- Button grey `rgb(203,213,225)` `not-allowed` in every invalid state above.
- Operator (kamran@agroshefa.az, Quba Bağı): six «Tamamla» buttons; the wage block shows «Haqq «veriləcək» kimi
  yazılır — …» with no choice, payers or «Bağ salınma» box. Aqronom (qa-aqronom@qa.az): no «Tamamla» button.
- Not verified live: the harvest save, harvest-done and late-season boxes (no marked sort / closed season on these
  dates), the period lock toast, a non-pending entry, legacy material rows, Baxış and Mühasib (code only), the fuel-over
  save gap, the water-hours carry-over between dialogs.

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything»: the harvest total and the norm check (heads, value, norm, source,
limit) come from the complete preview (AN-57); the full-size figure and the row-range cap from AN-54; harvest-done,
window and late-season gates from AN-71 / AN-76 / AN-77; status «yarımçıq» and `diff` from the complete answer; the
period lock from the save answer (AN-107 family). Pure input checks stay in the form: qty empty / not a number /
negative, a whole number for «cərgə», each sort row filled, reason lengths ≥ 3, observation note non-empty (the
backend repeats them).
