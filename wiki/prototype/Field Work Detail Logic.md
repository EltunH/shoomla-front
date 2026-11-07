---
type: prototype
updated: 2026-11-06
tags: [prototype, field-work, detail, cancel, logic-map]
---
# Field work detail and cancel - prototype logic map

The exact logic of the work entry detail modal («İŞ DETALLARI», `s.detailId`) and the cancel modal of a pending entry
(«Səhər planını ləğv et?», `s.fwCancelAsk`) of «Sahə işləri» in the canonical prototype `sources/agri FMS.dc.html`
(owner export 2026-10-26, repo copy 2026-10-29). Owner rule [[Working Rules]] «Prototype logic map» (2026-11-05): a
slice reads this page, not the prototype code; the live check stays. Every line names its P:line. Re-check the P:lines
after a new owner export.

Covered: detail markup P:4498-4639, detail logic P:15254-15392, template exports P:17072-17073, cancel markup
P:6142-6164, cancel logic P:14808-14828, journal row entries P:1398, P:1408-1410, P:11047-11050, modal CSS P:36-40,
P:57-59, scroll lock P:8492-8493, helpers P:7618, P:7757, P:7847-7850, P:7923, P:8211, P:8345-8362, P:8379-8382,
P:8587-8588. Only referenced: the journal and its shared helpers `docNoOf` (P:7849), `taskGroup`, role nav permissions
([[Field Work Journal Logic]]), the complete dialog the detail opens ([[Field Work Complete Logic]]), the plan drawer
([[Field Work Drawer Logic]]), the attendance staff list ([[Field Work Attendance Logic]]).

## 1. Helpers and roles

| name | P:line | exact effect |
|---|---|---|
| `fwList` | P:10994 | `s.fwList` (user data) or the seed `this.fieldWork` (P:8105); all orchards, not farm-scoped: the detail finds the entry by id in every orchard |
| `docNoOf(w)` | P:7849 | `w.docNo`, else «Sİ-» + id padded to 3, else «Sİ-?» |
| `fwSortsOf(w)` | P:7618 | `w.sorts` (non-empty array) or `[w.sort]` or `[]` |
| `_isIrrType(t)` | P:7847 | `taskGroup(t) === 'su'` |
| `waterStrOf(w)` | P:7848 | no `w.water` → ''; else «Su: {lake name, or «göl» when the lake id is unknown, or «göl yoxdur» when lakeId null} · {nn(hours)} saat» + « · {round(m3)} m³» when m3 > 0, else « · həcm yoxdur». Hours print as a JS number: 2.5 → «2.5 saat» (dot) |
| `mny(v)` | P:7850 | rounded to qepik; integer → «315», else 2 decimals with a comma «0,30»; no thousands separator («3600 ₼») |
| `fmt(n)` | P:8338 | money with no-break thousands and « ₼» (see [[Season Dialogs Logic]] §1) |
| `nn(v)` | P:8382 | `_pnum(v)` when finite and > 0, else 0 (negatives become 0) |
| `_pnum(v)` | P:8379-8381 | number parse: spaces between thousands removed, comma or dot decimal («2,5» → 2.5), sign kept («-3» → -3), no digits → NaN |
| `isoOfDmy(d)` | P:8211 | «DD.MM.YYYY» → «YYYY-MM-DD», else '' |
| `lockBad(d, f)` | P:7757 | the orchard's lock date (`cfgLockByFarm[f]`, else `cfgLockDate`) is set and `d ≤ lock` |
| `nowStr()` | P:7923 | «DD.MM.YYYY HH:MM» |
| `statusBadge(s)` | P:8345-8362 | `display:inline-block;padding:3px 10px;border-radius:999px;font-size:11.5px;font-weight:600` + colours: «tamamlandı» `#dcfce7/#15803d`, «ləğv» `#fee2e2/#b91c1c`, «gözləmə» `#ffedd5/#c2410c`; unknown → «qaralama» `#f1f5f9/#475569` |
| `_cwCur` | P:8587-8588 | write permission on the **current view** `s.view`: Sahib, or a role unknown to the matrix, or `_permOf(role, view) ≥ 2` |
| `persistUser(patch, toast)` | P:7572-7596 | the single write gate: a known non-Sahib role with view permission 1 is refused (toast «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.», audit «rədd edildi»); otherwise writes and toasts `toast` or «Yadda saxlanıldı» |

Role defaults for `emeliyyatlar` (`_rolePermDefault` P:7864-7869, override `cfgRolePerms`): Sahib 2, «Operator
(briqadir)» 2, Aqronom 1 (QS-022), Baxış 1, Mühasib 0 (no nav), other user roles 0. Base prototype logins (P:7051-7058):
Sahib «Elçin Şəfa», Operator «Rəşad Hüseynov» (`resad@agroshefa.az`), Aqronom «Zaur Əliyev»
(`aqronom@agroshefa.az`). No base login is «Menecer»: `roleNames` (P:7060) lists it, but the permission matrix roles `roleNamesAll` (P:7858) do not. The detail itself has **no money
mask**: Operator and Aqronom see every amount (measured, §8).

## 2. Ways into the detail (`set({ detailId })`)

All set `s.detailId = w.id`; the modal renders over whatever view is open. Fork-1 page [[Field Work Journal Logic]]
lists each source in full.

| source | P:line | note |
|---|---|---|
| journal row click (`w.open`) | P:1398, P:11049 | |
| eye button «Ətraflı bax» (`w.eyeOpen`) | P:1409, P:11049 | stops the row click |
| PHI chip in the journal (`w.phiGo`) | P:11047 | |
| header global search hit «Sİ-… · {type}» | P:14339 | switches `view` to `emeliyyatlar`; search covers every orchard; Aqronom gets no hits at all (P:14329); hidden below 960 px (P:8539) |
| alerts «norma altı», «doza kənarı», «plan tarixi keçib» | P:14676, P:14678, P:14679 | switch view to `emeliyyatlar` |
| season close «İlk qeydi aç» | P:14494 | closes `szClose`, view stays «Əkmələr»; see [[Season Dialogs Logic]] §3 |
| attendance staff month list | P:14545 | closes `davStaffAsk` |
| Maliyyə › Maya material rows | P:12588 | view stays Maliyyə |

Because `_cwCur` reads the current view, a detail opened from another module shows «Tamamla» / the water button by the
write permission of **that** module (e.g. Sahib from «Əkmələr»: shown).

## 3. Detail modal (markup P:4498-4639, logic P:15254-15392)

State: `detailId` (init `null`, P:6973); `dwOpen`, `dwLake`, `dwHours`, `dwM3`, `dwReason`, `dPhiAsk`, `dPhiReason`
(not in the init object, undefined = off / empty). `dEntry` = the `fwList` entry with that id (string compare), else
null: then every value is empty and the modal shows an empty shell (P:15255).

### 3.1 Shell (P:4500-4505, P:4634-4639, CSS P:36-40, P:57-59)

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| overlay | P:4500 | fixed inset 0, `rgba(15,23,42,.42)`, z 60, flex centred, padding 20 | no onClick: outside click does nothing; no Escape handler anywhere for this modal (measured) |
| card | P:4501 | class `agri-modal-card`, white, radius 16, padding 22px 24px, `width:100%;max-width:460px;max-height:85vh;overflow-y:auto`, shadow `0 24px 70px rgba(15,23,42,.28)`; onClick `stop` | CSS: padding-top/bottom 0 and white border 16px top/bottom; first child (header) sticky top with bottom border `#eef2f7`, last child (footer) sticky bottom with top border `#eef2f7`. ≥ 960 px: padding `0 34px`, border 26px, and (≥ 5 direct children, always true here) width `min(880px,92vw)` |
| title | P:4503 | 17px / 700 | `detailMeta` «{docNo} · {date DD.MM.YYYY} · {type}» |
| sub | P:4503 | 12.5px `#64748b`, margin-top 2 | `detailBlock` «{block}» + « · cərgə {rows}» when `rows` + « · yalnız {sorts joined «, »}» when `fwSortsOf` non-empty |
| badge | P:4504 | `statusBadge` | text = raw status; colour: «tamamlandı» green, «ləğv» red, every other status («gözləyir», «yarımçıq») `gözləmə` orange (P:15371) |
| «Bağla» | P:4635 | `agri-ghost`, border `#e2e8f0`, white, radius 9, padding 10px 18px, 14px / 600 `#334155` | `closeDetail` P:15377: `detailId null` + resets `dwOpen/dwLake/dwHours/dwM3/dwReason`. Does **not** reset `dPhiAsk` / `dPhiReason` |
| «Tamamla» | P:4636 | only `detailPending` = status «gözləyir» ∧ `_cwCur`; `agri-btn` `#16a34a` white, icon `check` 15px, gap 6, same size | `detailConfirm` P:15378: closes the detail and opens the complete dialog with `confirmId`, attendees (entry `attendees`, else `plannedStaff`), seeded materials `_seedConfirmMats` and the other confirm fields reset ([[Field Work Complete Logic]]) |

### 3.2 «İŞƏ GÖRƏ ÖDƏNİŞ» piece block (markup P:4506-4540, logic P:15273-15295)

Shown when `dEntry.payMode === 'piece'`. Header 11px / 700 `#94a3b8`, letter-spacing .04em, margin `18px 0 8px`. Box
border `#dcfce7`, radius 12; cells grid `repeat(auto-fit,minmax(170px,1fr))`, gap 1; cell padding 11px 14px, ring
`#f1f5f9`, `k` 11.5px `#64748b`, `v` 15px / 700 `#0f172a` tnum, `sub` 11.5px `#94a3b8`.

Inputs: `u = pieceUnit || 'vahid'`, `r = nn(pieceRate)`, `q = nn(pieceQty)`, `done = status === 'tamamlandı'` (a
«yarımçıq» piece entry counts as not done). `n2(x)` = round 2, comma; `th(x)` = rounded, thousands with a plain space.
`rowsTxt = pieceTreesRows || rows` trimmed; `rowsN` = count of distinct row numbers in it (dashes normalised, split
on space / comma / semicolon, «a-b» expanded, reversed ranges swapped, junk parts skipped).

| row | P:line | shown when | k / v / sub |
|---|---|---|---|
| rate | P:15284 | always | «Ağac başı qiymət» (u «ağac») or «Qiymət — 1 {u}» / «{r.toFixed(2) comma} ₼» / «hər {u} üçün» |
| fact | P:15285 | done | «Görülən iş (fakt)» / «{n2(actualQty)} {planUnit}» trimmed, or `actual`, or «—» / «axşam yazılan» |
| rows | P:15286 | `rowsTxt` | «Budanan / işlənən cərgələr» (done) or «Plan cərgələr» / «{rowsN} cərgə» (or the raw text when 0) / «cərgə {rowsTxt, spaces → «, »}» |
| paid trees | P:15287-15288 | done ∧ u «ağac» | «Ödənilən ağac» / «{th(q)} ağac» / manual (`pieceTreesManual` ≠ `pieceTreesCalc`, both set) «əl ilə dəyişdirilib — hesablanan {th(calc)}», else with calc «cərgələrin ağac sayından (dəqiq)», else '' |
| paid qty | P:15289 | done ∧ q > 0 ∧ u ≠ «ağac» | «Ödənilən miqdar» / «{n2(q)} {u}» / '' |

Per-worker split (P:4518-4529, `pieceSplit` non-empty): border-top `#f1f5f9`, padding `10px 14px 4px`; label «Hər
işçiyə ayrıca» 11.5px / 600 `#64748b`; rows flex wrap gap 10, padding 7px 0, border-top `#f8fafc`: name 13px / 600
(`name` or «—»), qty 12.5px `#64748b` «{th(qty)} {u}», amount 13px / 700 `#15803d` min-width 72 right «{mny} ₼».

Total bar (P:4530-4536): `#f0fdf4`, border-top `#dcfce7`, padding 12px 14px; «Ümumi iş haqqı» 12.5px / 600 `#166534`;
formula 11.5px `#15803d`; total 18px / 800 `#15803d`.
- done: total `mny(paid)` + « ₼», paid = Σ split amounts, or q × r; formula «{n} işçi üzrə cəm» with a split, else
  «{th(q)} {u} × {r comma} ₼».
- not done: total «Tamamlamada hesablanır», formula «{r comma} ₼ × görülən {u}».

Finance line (P:4538, done only, the first `finList()` row with `srcFw === id`): icon `receipt` 13px, 12px, margin-top
8; «{docNo or «Məsrəf»} · verildi — kassadan çıxdı» `#15803d` when paid, else «… · veriləcək — işçi borcu» `#92400e`.

### 3.3 Plan / fact (P:4541-4544)
Grid `1fr 1fr`, gap 10, margin-top 16; each box `#f8fafc`, border `#f1f5f9`, radius 10, padding 11px 13px; label 11px
`#94a3b8` «Səhər: plan» / «Axşam: fakt»; value 13px / 600 `#334155` = `plan` / `actual`, «—» when empty. A cancelled
entry's fact is «Ləğv: {reason}» (written by the cancel, §5). Not split into parts: the harvest split and note are
inside `actual` itself (e.g. «4000 kq (Golden 4000)»).

### 3.4 «KİM — tapşırıq · məsuliyyət · icra · ödəniş» (markup P:4545-4569, logic P:15256-15271, P:15297-15298, P:15373-15375)

Header 11px / 700 `#94a3b8`, .04em, margin `18px 0 8px`. Grid `repeat(auto-fit,minmax(170px,1fr))`, gap 1, border
`#f1f5f9`, radius 12. Cell padding 10px 14px: `k` 11.5px `#64748b`, `v` 13.5px / 700 `#0f172a` (wraps anywhere),
`sub` 11.5px `#94a3b8`.

`detailPeople` (P:15262-15271), in order:
1. «Məsul şəxs» / `resp` or «— yazılmayıb» / «işin üstündə duran».
2. «Səhər yazan» / who of the newest audit row with module «Sahə işləri», action «yaradıldı» and `diff` containing
   «{docNo} » (docNo + space), else «—» / its `when` or ''.
3. «Tamamlayan» (only status «tamamlandı» or «yarımçıq») / same lookup with action «tamamlandı» / when. A «yarımçıq»
   entry measured «—».
4. «Tapşırıq verən» (when a linked finance row has `tapsiran`) / that name / «haqqı təsdiqləyən».
5. One cell per finance row with `srcFw === id`: k «İş haqqı · {mny} ₼» or «Sürücü haqqı · {mny} ₼» (id starts
   «dv$» or note matches «sürücü haqqı»); v `party` or «—»; sub «verildi — ödəyən: {odeyen or who or «—»}» when paid,
   else «hələ ödənilməyib (borc)», then « · {docNo}».

«İcra edənlər» cell (P:4555-4568, full width, gap 6): label 11.5px `#64748b`. Worker lines (P:15256, P:15259): source
`workers`, or legacy `pay` pairs `[count, rate]` as `{who: crew (first) / «İşçi», count, rate}`. Line flex wrap, gap
`6px 12px`: who 13.5px / 700 (monthly line with `names` → names joined «, », else `who`); info 12.5px `#475569`
«{count} nəfər» · gender (non-monthly only, when set) · «aylıq maaşlı» | «işə görə» (piece) | «{rate} ₼/gün»; total
13px / 700 `#15803d` min-width 56 right: «{count × rate} ₼» as a raw JS product (no rounding), '' for monthly or piece.
- «Aylıq maaşlı — günəmuzd haqqı hesablanmır.» 11.5px `#94a3b8` when the entry is `monthly` or every line is monthly.
- «Günəmuzd haqqı» row (P:4563-4565) when not piece and any line is non-monthly: border-top `#f1f5f9`, label 12.5px
  `#64748b`, value 16px / 700 `#15803d` = Σ non-monthly count × rate + « ₼» (raw sum).
- Group note (P:4567) when `groupN > 1`, regardless of monthly / piece: `#f0fdf4`, border `#dcfce7`, radius 9, padding
  9px 11px, icon `split` 13px `#16a34a`, 11.5px `#166534`: «Bu iş həmin gün **{groupN} kvartala** bölünüb — bu
  kvartalın əmək payı: **{mny(wageShare or 0)} ₼**».

### 3.5 PHI block (markup P:4570-4581, logic P:15305-15313)

Shown when `phiKen`. Box `#fffbeb`, border `#fde68a`, radius 10, padding 10px 12px, margin-top 12; icon `shield-alert`
15px `#b45309`; text 12.5px `#92400e` line 1.5: «PHI pozulmuş yığım — {phiKen.msg, whitespace collapsed, first 160
chars}» + « · HƏLL EDİLDİ: {reason} ({who}, {when})» when `phiDone`, else « · satışda xəbərdarlıq verilir».

| element | P:line | rule |
|---|---|---|
| button | P:4573 | only `dPhiCan` = `phiKen` ∧ `currentUserRole() === 'Sahib'` (role, not view permission); `agri-ghost`, min-height 44, border `#fde68a`, white, radius 9, padding 0 12, 12px / 700 `#b45309`; label «Geri al» when done, else «Partiya həll edildi»; opens the ask (`dPhiAsk true`, reason '') |
| ask | P:4574-4579 | shown while `dPhiAsk ∧ dPhiCan`; input placeholder «Səbəb — məs. partiya ayrıca satıldı / atıldı / analiz №…», border `#fde68a`, radius 9, padding 10px 12px, min-height 44, 13px; «İmtina» (outline, 12.5px / 600 `#475569`) → `dPhiAsk false` (reason kept); «Təsdiq et» (`#b45309`, white, 12.5px / 700) → `dPhiSave` |

`dPhiSave` (P:15310-15313): Sahib only. Done → removes `phiDone` (the input is shown but ignored), audit «PHI həll
geri alındı» «{docNo} · satış xəbərdarlığı yenidən aktivdir», toast «PHI xəbərdarlığı yenidən aktivdir». Not done →
trimmed reason < 5 → error toast «Səbəb yazın (ən azı 5 simvol) — məs. «partiya ayrıca satıldı», «atıldı», «analiz
№…».», nothing written; else `phiDone {reason, who, when}`, audit «PHI partiyası həll edildi» «{docNo} · {reason}»,
toast «PHI partiyası həll edildi — satışda xəbərdarlıq verilməyəcək», ask closed. Because `closeDetail` keeps
`dPhiAsk`, an ask left open re-appears on the next PHI entry's detail.

### 3.6 Water block (markup P:4582-4597, logic P:15303-15304, P:15314-15328, P:17072)

`dIsIrr` = irrigation type ∧ status «tamamlandı» or «yarımçıq». `detailWaterStr` = `waterStrOf(entry)`, else for
`dIsIrr` «Su yazılmayıb — göl qalığı və kvartalın su miqdarı bu işi saymır», else '' (block hidden). Missing water
(`dIsIrr ∧ !water`): text and icon `#92400e` on `#fffbeb`; else `#0369a1` on `#f0f9ff`. Box radius 10, padding 10px
12px, gap 10; icon `waves` 15px; text 13px / 600 tnum. A cancelled or pending entry with stored water still shows the
line, without button.

Button `dwCan` = `dIsIrr ∧ _cwCur ∧ !lockBad(entry ISO date, entry farm)`: `agri-ghost`, min-height 40, border
`#bae6fd`, white, radius 9, 12px / 700 `#0369a1`; label «İmtina» while open, «Su faktını yaz» when missing, else «Su
faktını düzəlt»; `dwToggle` flips `dwOpen` and resets lake / hours / m3 / reason.

Form (`dwOpen ∧ dwCan`), column gap 9; every control min-height 44, border `#e2e8f0`, radius 9, padding 0 12, 13.5px:

| element | P:line | value / rule |
|---|---|---|
| lake select | P:4589 | options: the orchard's non-archived lakes (`userGoller`, `farm` default «f1») by name + «Göl yoxdur (su çəni / kanal)» (`__none`). Value: typed, else the stored `water.lakeId` (null → `__none`), else the lake linked to the entry's kvartal (`kvIds`), else the first lake, else `__none`. The kvartal is found by «{product} bağı · {label}» = `block` in the entry's orchard |
| hours | P:4590 | text, `inputmode=decimal`, placeholder «neçə saat», suffix «saat» 13px `#475569`; value typed or stored `water.hours`; parsed `_pnum(...) or 0`: '' and «0» → 0, «-3» → -3, «2,5» → 2.5 |
| pump line | P:4590 | lake `pump` > 0: 13px / 600 `#15803d` on `#f0fdf4`, radius 8, padding 9px 12px: hours > 0 → «{hours} saat × {pump} m³/saat = {round(m3)} m³» (hours as JS number «2.5»), else «nasos sərfi {pump} m³/saat — saatı yazın» |
| m³ | P:4591 | only without pump: placeholder «sayğacdan, m³», suffix «m³»; typed or stored `water.m3` |
| edit note + reason | P:4592 | only when the entry already has `water`: 12px `#92400e` «Yazılmış su faktını dəyişirsiniz — gölün qalığı və itki hesabı geriyə doğru dəyişəcək. Səbəb məcburidir, audit jurnalına düşür.»; input placeholder «səbəb, məs. saat səhv yazılıb» |
| «Yadda saxla» | P:4593 | min-height 44, radius 9, padding 0 16, 13px / 700; ok `#0369a1` white pointer, else `#cbd5e1` not-allowed; click does nothing until ok |

m³ = pump > 0 → `round(hours × pump × 100) / 100` (negative hours give a negative m³), else the typed m³. Ok =
(hours > 0 ∨ m³ > 0) ∧ (no stored water ∨ trimmed reason ≥ 3).
`dwSave` (P:15324-15328): writes `water {lakeId (null for __none), kvId, hours, m3, m3Mode 'calc' | 'meter', pump}`;
audit action «su faktı», diff «{docNo} {type} ({block}): {old waterStr or —} → {new waterStr}[ · səbəb: {reason}]»;
toast «Su faktı yazıldı»; the form closes, the detail stays open.

### 3.7 «TEXNİKA» (markup P:4598-4608, logic P:15362-15369)
Shown when `machineId`. Box `#f8fafc`, border `#f1f5f9`, radius 10, padding 10px 12px; icon `tractor` 14px `#16a34a`,
label 11px / 700 `#94a3b8` .03em. Rows flex space-between, padding 4px 0: k 11.5px / 600 `#64748b`, v 12.5px / 600
`#0f172a` right.
- «Texnika» — «{machine ad or «Texnika»} — bu işdə {machineHours} m/saat», or « — saat yazılmayıb».
- «Yanacaq» — litres = `fuelL`, else the fuel issue move (`kind 'verilme'`, `siId` = entry id): «{L} L» + « · {move id}»
  + « · FIFO {fmt(cost)}» when the FIFO cost exists; no litres → «yazılmayıb».
- «Sürücü» (when `driver` or the machine's driver) — name, and for an hourly staff driver with rate and hours
  « · {h} m-saat × {mny(rate)} ₼ = {fmt(h × rate)} (işçi borcu)».

### 3.8 «MATERİAL SƏRFİ» (P:4609-4616, P:15370)
When `mats` non-empty; box as §3.7, label 11px / 700 `#94a3b8`; one line per material 12.5px / 600 `#334155` tnum:
«{name} — {used, else taken} {unit}» (raw number «1.84», «0.5»).

### 3.9 «NƏTİCƏ NORMADAN AŞAĞIDIR» (markup P:4617-4629, logic P:15332-15357)
When `normaAlti`. Box `#fffbeb`, border `#fde68a`, radius 10, padding 10px 12px; icon `trending-down` 14px `#b45309`;
title 11px / 800 `#92400e` .04em. Rows (only when `val` and `avg` both set): flex space-between, 12.5px line 1.45,
label `#92400e`, value `#78350f` / 700 nowrap. `_r1` = round 1 decimal, comma. heads = `normaAlti.heads` > 0, else Σ
worker counts. Harvest = type matches /yığ/i. pct = `round(max(0, avg − val) / avg × 100)` (0 when avg 0).
- heads > 0: «İşləyən işçi sayı:» «{heads} nəfər»; «Yığmalı idilər|Görməli idilər — norma ilə ({heads} nəfər ×
  {avg} {unit}):» «{avg × heads} {unit}»; «Faktiki yığıblar:|Faktiki görüblər:» «{val × heads} {unit}»; «Normadan
  az:» «{max(0,(avg − val) × heads)} {unit}» + « — yəni {pct}% az» when pct > 0; source row.
- heads 0: «Norma — adambaşı (son işlərin ortalaması):» «{avg} {unit}»; «Faktiki yığılıb — adambaşı:|Faktiki —
  adambaşı:» «{val} {unit}»; «Normadan az:» as above per head; source row.
- source row «Norma haradan:» «reyestrdə əl ilə təyin edilib» (`src 'əl'`), else «son qeydlərin medianı» + « ({n}
  qeyd)» when n > 0.
Footer (dashed top border `#fde68a`, padding-top 7, 12.5px): «Səbəb (tamamlayanda yazılıb):» 700 `#92400e` + reason
`#78350f` or «— səbəb yazılmayıb».

### 3.10 Doza (P:4630-4632, P:15358-15359)
When `dozaKen`: box as §3.9 with icon `droplets` 14px, text 12px `#92400e` tnum: «Doza kənarı (±{limit or 20}% hədd):
{items «{name} — fakt {act} vs norma {norm} {u} ({+}{pct}%)» joined «; »} · səbəb: {reason or —}» + « · işçi məhlul
{solL} L» (solL > 0) + « · {tankN} çən» (tankN > 0).

### 3.11 What each status shows
| status | badge | blocks | buttons |
|---|---|---|---|
| gözləyir | orange | plan, fact «—», KİM without «Tamamlayan», crew, morning materials, machine | «Bağla», «Tamamla» (write role) |
| tamamlandı | green | all that the entry has; piece total and finance line; water button for irrigation | «Bağla», water / PHI buttons by role |
| yarımçıq | orange | as completed; «Tamamlayan» row; piece block counts as not done | «Bağla», water button for irrigation |
| ləğv | red | fact «Ləğv: {reason}», no «Tamamlayan»; stored water line without button | «Bağla» |

Built but not rendered: «Davam et» (`detailContinue`, `detailCanContinue`, `detailContinueStr`, `detailHasRemain`,
P:15379-15392) is exported to the template (P:17073) but no markup uses it; the button does not exist in the prototype.
Its handler would close the detail and open the plan drawer with `opForm {farm, date today, machineId, kvartals:[{kvartal,
task, sort, sorts, rows, plan «Davam — {docNo} №-li qeydin davamı ({date})[ · qalıq …]»}], workers copy}`. Also unused:
`detailPcNote` (P:15295). No «Təkrarla» button exists.

## 4. Journal entry to cancel (P:1410, P:11049-11050)
X button 32 × 32, border `#fecaca`, white, radius 7, icon `x` 13px `#dc2626`, title «Səhər planını ləğv et (səbəblə,
audit izi ilə)»; only `pending` = status «gözləyir» ∧ `_cwCur` (Sahib, Operator; not Aqronom / Baxış). `askCancel`
stops the row click and sets `fwCancelAsk = id`, `fwCancelReason = ''`. There is no cancel button in the detail.

## 5. «Səhər planını ləğv et?» (markup P:6142-6164, logic P:14808-14828)

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| overlay | P:6144 | fixed, `rgba(15,23,42,.44)`, z 70, centred, padding 20 | no outside click, no Escape (measured) |
| card | P:6145 | `agri-modal-card`, white, radius 16, `max-width:430px`, padding 22, `agriFade .18s` | same CSS as §3.1: ≥ 960 px width `min(880px,92vw)` (measured 880), padding 0 34px |
| icon tile | P:6147 | 38 × 38, radius 10, `#fee2e2`, icon `x-circle` 18px `#dc2626` | |
| title | P:6148 | 16px / 700 | «Səhər planını ləğv et?» |
| meta | P:6150 | 12.5px `#64748b`, margin-bottom 12 | «{docNo} · {type} · {block} · {crew}» |
| materials note | P:6151-6153 | only when the entry has `mats`; `#f0fdf4`, border `#dcfce7`, radius 9, padding 9px 12px, 12px `#166534` | «Səhər götürülən materialların hamısı anbara geri qaytarılacaq.» |
| label | P:6154 | 12px / 600 `#334155` | «Ləğv səbəbi *» (star `#dc2626`) |
| input | P:6155 | border `#e2e8f0`, radius 9, padding 10px 12px, 13.5px | placeholder «məs. yağış düşdü, iş təxirə salındı» |
| note | P:6156 | 11.5px `#94a3b8` line 1.5 | «Qeyd silinmir — «ləğv» statusu ilə jurnalda qalır, səbəb Audit jurnalına düşür. Tamamlanmış qeyd ləğv oluna bilməz.» |
| «İmtina» | P:6158 | outline as «Bağla» §3.1 | `fwCancelAsk null` (the reason is reset on the next open) |
| «Ləğv et» | P:6159, P:14828 | padding 10px 18px, 14px / 600, radius 9; ok `#dc2626` white pointer, else `#cbd5e1` not-allowed | ok = trimmed reason ≥ 3; click does nothing until ok |

`fwcConfirm` (P:14817-14827), in order:
1. `(status ≠ «gözləyir» ∨ has mats) ∧ lockBad(date, farm)` (JS precedence: the `?:` takes the whole `||`) → toast
   «Bu işin tarixi ({date}) bağlı dövrdədir — ləğv üçün Sahib kilidi açmalıdır.»; nothing written, the modal stays.
   A pending entry without materials is never stopped by the lock.
2. Pending with a live fuel issue (`userFuelMoves` kind «verilme», not cancelled, `siId` = id or docNo) → error toast
   «Bu işə yanacaq verilib ({move id} · {L} L, …) — ləğv olunmur. İşi tamamlayın (görülməyibsə fakt 0 yazılır),
   yanacaq sərfi qeyddə qalır.»; nothing written.
3. Write: entry `status 'ləğv'`, `actual «Ləğv: {reason trimmed}»`, `diff '—'`; each material's `taken` added back to
   `matDeltas[srcId]` and its `extraMatRows` row (`exId`) removed; audit action «ləğv edildi», diff «{docNo} {type}
   ({block}) → ləğv: {reason}». No finance is touched (wages are written only at completion); attendance and planned
   staff are untouched. Toast: the default «Yadda saxlanıldı». The modal closes; the journal row turns `opacity .55`
   with fact «Ləğv: {reason}» (measured).
Role: no role check in the handler; the X is shown only to write roles (§4); a view-only role is refused by
`persistUser`.

## 6. Scroll lock (P:8492-8493)
While `detailId`, `confirmId` or `fwCancelAsk` (among other overlays) is set, `body.style.overflow = 'hidden'`.

## 7. Audit / spec P:lines
FW-04 cites P:4505-4537 / P:15276-15296: the block is P:4506-4540, logic P:15273-15295. FW-06 cites P:4595-4605 for the
norm block: that range is the water / machine blocks; norm is P:4617-4629, doza P:4630-4632. FW-03 cites P:14822 (the
fuel block); the «Ləğv: {reason}» write is P:14825. FW-19 cites P:11047 for Operator cancel: the X condition is
P:11049, `askCancel` P:11050. `FIELD_WORK_SPEC.md` F3 «P:6058-6077», F4 «P:4412+», §11 «P:4496-4522» and «P:15121-15146»
are older-export lines: now P:6142-6164, P:4498-4639, water P:4582-4597 / P:15314-15328.

## Live checks
2026-11-06, `SHOOMLA_OWNER_DATA=… node scripts/parity/fw/detail.mjs proto 1280 [sahib|operator|aqronom]` and `… proto
390`. The owner data has no pending entry (45 tamamlandı, 9 ləğv, 2 yarımçıq), so the script adds Sİ-990 (a copy of an
f1 entry with its materials, «gözləyir», 05.11.2026) to the page's own localStorage. No lock dates in the data.
- Shell: overlay `rgba(15,23,42,.42)` z 60; card 880 wide at 1280 (padding 0 34px), height capped 765 (85vh of 900),
  350 wide at 390 (padding 0 24px). Escape and a click outside keep both modals open.
- Sİ-990 pending: «gözləyir», fact «—», «Səhər yazan» «—», «Bəxtiyar Vahabzadə» «1 nəfər · aylıq maaşlı», monthly
  note, «Test derman — 1.84 litr»; buttons «Bağla», «Tamamla» (#16a34a).
- Sİ-074 piece done: «Ağac başı qiymət 0,30 ₼», «Görülən iş (fakt) 15 cərgə», «Budanan / işlənən cərgələr 15 cərgə /
  cərgə 1-4, 9-15, 17-20», «Ödənilən ağac 1 050 ağac / cərgələrin ağac sayından (dəqiq)», «1 050 ağac × 0,30 ₼» «315 ₼»,
  «MS-079 · verildi — kassadan çıxdı»; KİM «Tapşırıq verən Rəşad Hüseynov», «İş haqqı · 315 ₼ / Həmyəlidən gələnlər 4
  nəfər / verildi — ödəyən: Elçin Şəfa · MS-079»; crew «4 nəfər · Kişi · işə görə», no «Günəmuzd haqqı».
- Sİ-079 piece with split: «Hər işçiyə ayrıca» «QA-S Budamaçı Akif 5 000 ağac 1500 ₼», «… Bəhruz 7 000 ağac 2100 ₼»,
  «2 işçi üzrə cəm» «3600 ₼», «MS-082 · veriləcək — işçi borcu», «hələ ödənilməyib (borc) · MS-082».
- Sİ-076 machine: «Sürücü haqqı · 40 ₼», names «QA-S Əli Həsənov, QA-S Vəli Quliyev», group note «… 2 kvartala … 0 ₼»
  with monthly crew, «QA-S Traktor MTZ-1 — bu işdə 3 m/saat», «120 L · YN-017 · FIFO 216 ₼». Sİ-058: «dwadwwq — saat
  yazılmayıb», «Yanacaq yazılmayıb», driver «Mirzə Hüseynli».
- Sİ-087: «Su: QA-S Göl Şimal · 6 saat · 120 m³» (no pump → m³ input 120), «Doza kənarı (±20% hədd): QA-S Gübrə NPK
  15-15-15 — fakt 10.64 vs norma 300 kq/ha (-96%) · səbəb: …». Sİ-083 «… 6 saat · həcm yoxdur».
- Water form Sİ-073 (pump 60): hours '' / «0» / «-3» → «nasos sərfi 60 m³/saat — saatı yazın», save `#cbd5e1`;
  «2,5» → «2.5 saat × 60 m³/saat = 150 m³»; reason «ab» grey, «abc» `#0369a1`; save → toast «Su faktı yazıldı», line
  «Su: Testtttt · 2.5 saat · 150 m³», form closed, detail open.
- Sİ-093: PHI text «PHI pozulmuş yığım — PHI XƏBƏRDARLIĞI: «QA-S İnsektisid Koraqen» … · satışda xəbərdarlıq verilir»,
  «Partiya həll edildi» (`#b45309` text); reason «abcd» → toast «Səbəb yazın (ən azı 5 simvol) — …». Norm rows «10
  nəfər», «Yığmalı idilər — norma ilə (10 nəfər × 600 kq): 6000 kq», «Faktiki yığıblar: 4000 kq», «Normadan az: 2000 kq
  — yəni 33% az», «reyestrdə əl ilə təyin edilib».
- Sİ-064 yarımçıq: badge «yarımçıq», «Tamamlayan» «—». Sİ-071 ləğv: «Ləğv: 12edqwd», no «Tamamlayan», «Günəmuzd
  haqqı 100 ₼», group note «… 2 kvartala … 50 ₼». Sİ-085 ləğv: «3 nəfər · 25 ₼/gün» «75 ₼», no group note.
- Cancel Sİ-990: overlay `.44` z 70, card 880 × 334 (1280) / 350 × 382 (390); meta «Sİ-990 · Suvarma · Alma bağı · 3-cü
  kvartal · Daimi briqada 1 nəfər», materials note shown; reason '' / «  ab » grey not-allowed, «abc» `#dc2626`;
  «  yağış düşdü  » → modal closed, toast «Yadda saxlanıldı», journal row opacity 0.55 with «Ləğv: yağış düşdü», detail
  badge «ləğv».
- Operator (Rəşad): pending row shows «Tamamla», eye, X; detail «Tamamla» shown; no PHI button; amounts visible
  («315 ₼»); cancel works the same. Aqronom (Zaur): row shows the eye only; no «Tamamla», no water button; amounts
  visible; header search gives no hits.
- Not verified live: the lock toast (no lock in the data), the fuel-issue block, «Geri al» of a resolved PHI and the
  PHI save, the audit rows written (cancel, water, PHI) and the stock return in Anbar, the paid / manual-trees piece
  sub-lines, the hourly driver pay line, the detail opened from season close / alerts / Maya / attendance, Baxış and
  Mühasib roles, the empty shell when `detailId` points to a missing entry.

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything». The entry detail must arrive complete from the entry read:
- crew line totals, day wage total, per-parcel share and group count: AN-58, AN-55 (`wageShare`, `groupN`).
- piece block (rate, fact, row count, paid trees, manual vs calculated, per-worker split, total, finance link): AN-53.
- «Məsul şəxs» name: AN-51; «Səhər yazan» / «Tamamlayan» (who + when) and one row per linked finance record (kind,
  amount, party, paid, payer, docNo, «Tapşırıq verən»): new need (FW-05; no AN found by grep).
- water line (lake name, hours, m³, missing flag) and the edit: AN-68 (`PUT …/water`, reason ≥ 3 when replacing); m³ =
  hours × pump is a backend figure; lake options for Operator AN-69.
- fuel litres, issue number and FIFO value: AN-67; driver and hourly driver pay: AN-63, AN-64.
- PHI text, resolution and its reversal: AN-72, AN-73.
- below-norm figures (heads, norm, fact, shortfall, %, source, sample size) and dose items (fact, norm, %, limit,
  solution, tanks): new need (FW-06; AN-57 / AN-70 cover only the complete preview).
- materials used / taken per line: entry read (AN-61 for names and units).
- cancel: `POST /v1/work-entries/{id}/cancel {reason}` (spec §4), the server returns the materials to stock and refuses
  a locked date (423) and a fuel issue (422 `3.6.5-fuel`); the «materials returned» note needs a flag that the entry has
  morning-taken materials (spec calls the note stale: owner question if the backend has no morning take).
Pure input checks may stay in the forms: cancel reason trimmed ≥ 3, PHI reason trimmed ≥ 5, water hours > 0 (or m³ >
0 without pump), water reason ≥ 3 when replacing; the backend repeats them.
