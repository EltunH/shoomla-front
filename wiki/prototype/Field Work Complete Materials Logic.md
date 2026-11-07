---
type: prototype
updated: 2026-11-06
tags: [prototype, field-work, complete, materials, logic-map]
---
# Field work complete dialog - materials, dose and warnings - prototype logic map

Part of the complete dialog «İşi tamamla — axşam faktı» of «Sahə işləri» in `sources/agri FMS.dc.html` (owner export
2026-10-26, repo copy 2026-10-29): material lines (legacy and direct-from-stock), the no-material gate, the fertigation
checkbox, the dose check, the recommendation warning and the PHI / re-entry / wash warnings. Shell, opening, save
order and the main write: [[Field Work Complete Logic]]. Pay, water, machine, staff: [[Field Work Complete Pay
Logic]]. Owner rule [[Working Rules]] «Prototype logic map»; every line names its P:line.

Covered: markup P:4764-4862, P:4944-4947; logic P:14895-14954, P:15019-15118; bindings P:16861, P:17029, P:17036-17043.
The opening seed `_seedConfirmMats` P:11026-11031 is in [[Field Work Complete Logic]] §2.

## 1. Inputs and derived base values

| name | P:line | exact effect |
|---|---|---|
| `cLegacyMats` | P:14898 | the entry already has `mats` (taken in the morning, before the A3 flow) |
| `cMats` | P:14899 | `s.confirmMats` rows: fresh `{srcId, used}`, legacy `{…entry mat, used}` |
| `cFarmStock` | P:14901 | material batches with state «anbarda», qty > 0, category not «ting» (saplings never), farm = entry farm or farmless; for type «Fertiqasiya» only category «gubre» |
| `cHasStock` | P:14903 | `cFarmStock` non-empty |
| `cIrr0` | P:14932 | not observation and irrigation group (`_isIrrType`) |
| `cFertSys` | P:14933 | type is exactly «Fertiqasiya» |
| `cFert` | P:14934 | `cIrr0` and (`cFertSys` or `s.confirmFert` when set, else `entry.fert` or a legacy task) |
| `cNeedMat` | P:14936 | not observation and (`taskNeedMat(type)` or `cFert`) |
| `cMatGateOpen` | P:14938 | `cNeedMat`, not legacy, and no row or every row's used text empty |
| `cMatGateOk` | P:14940 | gate closed, or (not «Fertiqasiya» and «Materialsız tamamla» on and reason trimmed ≥ 3) |

Blocks shown: legacy block `cLegacyMats && rows` (P:17037); fresh block `!cLegacyMats && cNeedMat`; fertigation
checkbox `cIrr0 && !cFertSys` (P:17029). A non-irrigation task that does not need material shows no material block,
even with stock.

## 2. Legacy block «MATERİAL SƏRFİ — FAKTİKİ İŞLƏNƏN» (markup P:4764-4781, logic P:14905-14909)

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| box | P:4765 | `#f8fafc`, border `#f1f5f9`, radius 10, padding 11px 13px, margin-top 14 | |
| title | P:4766 | 11px / 700 `#94a3b8`, letter-spacing .03em | «MATERİAL SƏRFİ — FAKTİKİ İŞLƏNƏN» |
| name | P:4770 | 12.5px / 600 `#334155`, ellipsis | `m.name` |
| used | P:4771 | text decimal 84px right, radius 7, padding 7px 9px | seeded `String(taken)` |
| unit | P:4772 | 11.5px / 600 `#64748b`, 38px | |
| sub | P:4774 | 10.5px `#94a3b8` | «götürülüb {taken} {unit} — qalıq anbara qayıdır (köhnə axının qeydi)» |
| error | P:4775-4776 | icon 12 + 11px / 600 `#dc2626` | «0 ilə {taken} arası olmalıdır — götürüləndən çox sərf yazılmaz» while not (used non-empty, finite, 0 ≤ used ≤ taken) |

Valid (P:14921): every row as above. Save (P:14945-14948): for each row `back = round2(taken − used)`; back > 0 goes
back to stock (`matDeltas[srcId] += back`); `extraMatRows` rows linked by `exId` get qty 0 and are dropped. Entry
`mats` = rows with numeric `used`.

## 3. Fresh block «MATERİAL SƏRFİ — BİRBAŞA ANBARDAN» (markup P:4788-4827, logic P:14910-14929)

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| box, title | P:4789-4790 | as §2 | «MATERİAL SƏRFİ — BİRBAŞA ANBARDAN» |
| gate box | P:4791-4799 | `cMatGateOpen`; `#fff7ed`, border `#fed7aa`, radius 9, padding 10px 12px; icon `alert-triangle` 14 `#ea580c`; 11.5px `#9a3412` line 1.5 | «{type} — material tələb edən işdir, sərf isə yazılmayıb: anbardan çıxış olmayacaq, maya dəyərinə düşməyəcək. Ya sərf əlavə edin, ya səbəblə tamamlayın.»; type «Fertiqasiya»: «Fertiqasiya — suya qatılan gübrə/dərman yazılmalıdır (məcburi). Siyahıda yalnız gübrə və dərmanlar var.» (P:17040) |
| «Materialsız tamamla» | P:4794 | not for «Fertiqasiya» (`cNoMatAllowed`); checkbox accent `#ea580c`; 12px / 600 `#9a3412` | toggles `confirmNoMatOk` |
| no-material reason | P:4795-4796 | while on; border `#fed7aa`, radius 8, padding 8px 10px, 12px | placeholder «Səbəb — məs. dərman sifarişlə birbaşa sahəyə gəlib»; ok trimmed ≥ 3 |
| no-stock line | P:4800-4801 | `!cHasStock`; 11.5px `#9a3412` | «Bu bağın anbarında material yoxdur — sərf yazıla bilməz; «Materialsız tamamla» yolunu istifadə edin.»; «Fertiqasiya»: «Bu bağın anbarında gübrə/dərman yoxdur — fertiqasiya yazıla bilməz. Əvvəl anbara gübrə daxil edin; gübrəsiz suvarma «Suvarma & Göllər»də yazılır.» (P:17039) |
| batch picker | P:4806 | `mkSel('cm'+i)`, placeholder «material axtar…», as the sort picker | items «{name} — {qty, comma} {unit}[ · {loc}] · {mny(price)} ₼/{unit}» or « · qiymətsiz» (P:14913). Measured «Test derman — 34,16 litr · Quba Bağı anbarı · 5 ₼/litr» |
| used | P:4807 | 74px right, placeholder «sərf» | raw text |
| unit | P:4808 | 34px | the batch unit |
| remove | P:4809 | `agri-ghost agri-icbtn` 32×32 (44 on touch), icon `x` 15 `#94a3b8` | splices the row (even the last) |
| row error | P:4811-4812 | as §2 | «0-dan böyük və anbar qalığından ({avail} {unit}) çox olmayan sərf yazın» while not (used non-empty, finite, 0 < u ≤ batch qty); `avail` is a raw JS number (measured «34.16 litr», dot); shown at once, also for an empty row |
| sum box | P:4816-4820 | per-batch sum over qty + 0.004; `#fef2f2`, border `#fecaca`, radius 9, padding 9px 12px; head 11.5px / 700 `#b91c1c` | «Tamamlama bloklanıb — sətirlərin cəmi anbardakından çoxdur:» + per batch «{name} — sətirlərin CƏMİ {round2 sum} {unit}, anbarda isə {qty, comma} {unit} var. Cəmi anbar qalığına endirin.» |
| «Sərf əlavə et» | P:4822-4823 | `cHasStock`; dashed `#cbd5e1`, radius 9, padding 9, 12px / 600 `#15803d`, full width, icon `plus` 13 | appends `{srcId: first stock batch, used:''}` (the first batch of `cFarmStock`, any category) |
| hint | P:4825 | 10.5px `#94a3b8` | «Sərf seçilmiş partiyadan (qiyməti görünür, default ən köhnə — FIFO) birbaşa anbardan çıxır və kvartalın mayasına düşür.» |

`confirmMatsOk` fresh (P:14922-14924): «Materialsız tamamla» on and every row empty → ok; else every row's batch
exists, `0 < u ≤ batch qty`, and the running sum per batch ≤ batch qty. No rows at all → ok (then only the gate
decides). Save (P:14950): `matDeltas[srcId] −= u` per row with u > 0; entry `mats` = `{srcId, name, unit, taken:u,
used:u}` for u > 0 (P:14953). Batches with several rows of the same batch are summed.

## 4. Fertigation checkbox (markup P:4782-4787, logic P:14934-14935)

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| label box | P:4783 | margin-top 14, min-height 44, border `#bae6fd`, `#f8fdff`, radius 10, padding 8px 13px, pointer | |
| checkbox | P:4784 | 18×18, accent `#0369a1` | `cFert` |
| title | P:4785 | 13px / 700 `#0369a1` | «Suya gübrə / dərman qatılıb (fertiqasiya)» |
| sub | P:4785 | 11.5px `#475569` line 1.45 | «İşarələnsə material sərfi məcburidir — anbardan çıxır və kvartalın mayasına düşür.» |

`onCFert` (P:14935): on → `confirmFert = true` and, when there are no rows and there is stock, one row of the first
stock batch (any category: measured «Parsinka (stolba)» on a «Suvarma» line); off → rows cleared, «Materialsız
tamamla» off, reason cleared. The default comes from the plan (`entry.fert`). Saved as `fert: cFert or undefined` on
irrigation lines (P:15242). FW-07 P:lines (P:4782-4787, P:17029, P:14934-14935) are correct.

## 5. Dose check «DOZA YOXLAMASI» (markup P:4828-4856, logic P:15048-15118)

Shown (`cDozaHasAny` P:17043) when there is a dose row, or (not observation, not legacy and (type matches
`/dərman|çilə/i` or `cFert`)).

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| box | P:4829 | `#f8fafc` / `#f1f5f9`, radius 10, padding 12px 13px, margin-top 14 | |
| title | P:4831 | 11px / 700 `#94a3b8` | «DOZA YOXLAMASI» |
| limit | P:4832 | 11px / 600 `#94a3b8` | «hədd ±{cfgDozaPct}%» (per farm `pctOf`, valid > 0, else 20, P:15054); a static prototype value (FW-21 P:4832 correct) |
| tank-order hint | P:4835 | not fertigation (`cDozaTankShow = !cFert`); white, border `#f1f5f9`, radius 8, padding 7px 10px; icon `list-ordered` 12; 11px `#64748b` | «Çənin doldurma sırası (preparat etiketi başqa cür demirsə): yarım çən su → **toz** (WP/WG) → qarışdır → **maye** (SC) → **yağ-əsaslı** (EC) → yapışdırıcı/surfaktant.» |
| inputs grid | P:4836-4839 | not fertigation; `1fr 1fr`, gap 9; label 11.5px / 600 + `#94a3b8` «(istəyə bağlı)»; input radius 8, padding 9px 10px, 12.5px | «İşçi məhlul — su, cəm L» placeholder «məs. 1000»; «Çən sayı» placeholder «məs. 4»; both strip «-» on write (P:15116-15117) |
| suggestion | P:4840-4842 | drum L > 0, tanks > 0 and no solution yet; `#f0fdf4`, border `#bbf7d0`, radius 8; 11.5px / 600 `#166534`; button «Yaz» border `#86efac` 11.5px / 700 `#15803d` | «Baraban {drum} L × {tanks} çən = {round2} L — işçi məhlula yazılsın?»; «Yaz» writes the solution. Drum = implement `tankL` > 0, else the machine `tankL` (P:15110-15112) |
| fertigation note | P:4844 | `cFert`; 11.5px `#0369a1` on `#f0f9ff`, border `#bae6fd`, radius 8 | «Fertiqasiya — çən yoxdur, preparat suvarma suyuna qatılır. Doza hektara görə yoxlanır (sərf ÷ kvartalın sahəsi = L/ha).» |
| rows | P:4845-4847 | icon `droplets` 13; 12px / 600, colour per row | lines below |
| deviation box | P:4848-4853 | `#fffbeb` / `#fde68a`, radius 9, padding 10px 12px; 11.5px / 600 `#92400e`; reason placeholder «Səbəb * — məs. güclü sirayət, aqronom göstərişi» | text below; ok trimmed ≥ 3 |
| footnote | P:4854 | 10.5px `#94a3b8` | «Norma kataloqdakı etiket dəyəridir. ml/100L · q/100L normalar işçi məhlul yazılanda yoxlanır; l/ha · kq/ha normalar kvartalın sahəsi ilə — qeyddə cərgə intervalı varsa yalnız o cərgələrin sahəsi götürülür. Kənarlaşma qeydə mane olmur — səbəb jurnalda görünür.» |

Rows (`cDozaRows` P:15059-15090), none for observation or legacy; per fresh row with u > 0 and an existing batch, in
this order (first match wins):
1. Sanity: solution > 0 and the use in litres (litr / l as is, ml ÷ 1000, kq as is, q / qram ÷ 1000; other units
   skip) > solution + 0.004 → `#b45309` «{name} — sərf ({u} {unit}) işçi məhluldan ({sol} L) BÖYÜKDÜR — fiziki mümkün
   deyil, rəqəmləri yoxlayın», `pct 9999` (counts as a deviation: measured «Test derman +9999%»).
2. No norm: the recommendation's dose for that name (`entry.agId` → `userAgroTasks.mats`, dose > 0 and a unit, label
   «tövsiyə»), else the catalogue `userRegMats` `dozaN / dozaU` (label «norma»); none → `#94a3b8` «{name} — kataloqda
   etiket norması yoxdur, doza yoxlanmır (Reyestr → Materiallar → qeydə norma yazın)» (measured).
3. Per-tank tail `_tk` when tanks > 0: « · hər çənə ~{x}» with x = u / tanks; litres < 1 → «{ml} ml», kq < 1 → «{q} q»,
   else round2 + unit.
4. Norm `ml/100L` or `q/100L`: amount in ml / q (litr, kq × 1000; ml, q, qram as is; other units → `#94a3b8` «{name} —
   vahid («{unit}») {norm unit} norması ilə müqayisə olunmur»); no solution → `#94a3b8` «{name} — norma {n} {u}: işçi
   məhlul yazılsa fakt qatılıq yoxlanacaq{tail}»; else `act = amount / sol × 100`, `pct = (act − n) / n × 100` →
   «{name} — fakt {round2 act} vs {tövsiyə|norma} {n} {u} ({+}{round pct}%){tail}», colour `#b45309` when |pct| >
   limit else `#15803d`.
5. Per-ha norm: area = the entry's row range area (`^(\d+)(?:[-–](\d+))?$`, rows clamped to the kvartal, Σ land length
   × row space ÷ 10000) when > 0, else `kvAreaOf`, round2; no kvartal / area 0 → `#94a3b8` «{name} — kvartal sahəsi
   hesablanmır, {u} norması yoxlanmadı»; else amount in L / kq (ml, q, qram ÷ 1000), `act = amount / area`, «{name} —
   fakt {act} vs {lbl} {n} {u} · {area} ha — {cərgə {rows}|bütün kvartal} ({+}{pct}%) · lazım {round2(n × area)}
   {u-head}, yazılıb {amount} {u-head}{tail}».

Deviation (P:15091, P:15107): rows with a pct and |pct| > limit → «Doza tövsiyədən ({AQ-no}) ±{limit}%-dən çox
kənardadır: …» or «Doza etiket normasından ±{limit}%-dən çox kənardadır: {name +pct%[ (bu sahəyə tövsiyə ilə {need} {u}
lazımdır, yazılıb {have} {u})]}, …. Səbəb yazılmalıdır — qeydə mane olmur, jurnalda «doza kənarı» işarəsi
görünəcək.» Writes `solL` (> 0), `tankN` (> 0), `dozaKen {reason, limit, src 'tövsiyə'|'norma', items [{name, act, norm,
u, pct rounded}]}`; journal chip «doza kənarı».

## 6. Recommendation warning (markup P:4857-4862, logic P:15094-15103)

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| box | P:4858 | `#fffbeb` / `#fde68a`, radius 10, padding 10px 12px, margin-top 13; icon `leaf` 14 `#b45309`; 12px / 600 `#92400e` | text below |
| reason | P:4860 | min-height 44, border `#fde68a`, radius 8, padding 0 10px, 13px | placeholder «Səbəb * (ən azı 3 hərf)»; ok trimmed ≥ 3 |

- With a recommendation (`entry.agId`): used names (rows with used > 0) vs the recommendation's names; any missing or
  extra → «Tövsiyə {AQ-no} ilə fərq: tövsiyədə var, sərfdə yoxdur — {names} · tövsiyədə olmayan preparat — {names}.
  Səbəb yazın — qeydə mane olmur, tövsiyə kartında görünür.» Writes `agDiff {reason, missing, extra}`.
- Without one, a type matching `/dərmanlama|çiləmə/i`, not observation → «Bu dərmanlama aqronom tövsiyəsi olmadan
  aparılır. Səbəb yazın (məs. təcili sirayət, aqronom şifahi dedi) — qeydə mane olmur.» (measured on Sİ-202). Writes
  `agNoRec {reason}`.

## 7. PHI, re-entry and wash warnings (markup P:4944-4947, logic P:15019-15047)

One amber box (`#fffbeb` / `#fde68a`, radius 10, padding 10px 12px, margin-top 13, icon `shield-alert` 15 `#b45309`,
12px / 600 `#92400e`) + a reason input (min-height 44, border `#fde68a`, 13px); placeholder for a harvest «PHI keçmədən
yığım səbəbi * — məs. yalnız şirəyə gedir, MRL analizi edilib», else «Səbəb * — məs. qoruyucu geyimlə işlənib, aqronom
icazə verib» (P:17040); ok trimmed ≥ 3. Source entries: same farm and block, not pending / cancelled, with material rows
used > 0; the value comes from the catalogue row (`userRegMats`) of the material name; the worst = the latest deadline.

- Harvest PHI (P:15038-15047): deadline = spray date + `phi` days; harvest date (entry date, else today) < deadline →
  «PHI XƏBƏRDARLIĞI: «{name}» {dmy(spray)}-də bu kvartala vurulub, gözləmə {phi} gündür — təhlükəsiz yığım
  {dmy(deadline)}-dən başlayır. Səbəb yazın — qeydə mane olmur; satış/ixrac üçün qalıq (MRL) riskidir.»
- Other work, not observation, group not `dg` (P:15024-15037): only spray entries dated ≤ the work date, the entry
  itself excluded. Irrigation group → key `wash` (skipped when the kvartal irrigation text matches
  `/damla|damcı|kanal|arx/i`), deadline + `max(1, ceil(h/24))` days: «SUVARMA XƏBƏRDARLIĞI: «{name}» {dmy}-də vurulub,
  yarpağa hopma {h} saatdır — yağış tipli suvarma dərmanı yuya bilər ({dmy(deadline)}-dən təhlükəsiz). Səbəb yazın —
  qeydə mane olmur.» Else key `reiM` (entry has a machine) or `reiH`, deadline + `ceil(h)` days: «SAHƏYƏ ÇIXIŞ
  XƏBƏRDARLIĞI: «{name}» {dmy}-də bu kvartala vurulub, {maşınla|əl} işləri üçün çıxış müddəti {h} gündür — iş
  {dmy(deadline)}-dən təhlükəsizdir. Səbəb yazın (məs. qoruyucu geyimlə) — qeydə mane olmur.»
- Writes `phiKen {reason, msg}`; audit « · PHI keçmədən yığım: {reason}» or « · gözləmə müddəti pozuldu: {reason}».

## Live checks
2026-11-06, `SHOOMLA_OWNER_DATA=… node scripts/parity/fw/complete.mjs 1280` (pending clones, see [[Field Work Complete
Logic]] «Live checks»), Sahib, Sİ-202 «Dərmanlama» (Quba Bağı, Alma 1-ci kvartal):
- Seeded row «Test derman — 34,16 litr · Quba Bağı anbarı · 5 ₼/litr», used empty → gate box «Dərmanlama — material
  tələb edən işdir, …», «Materialsız tamamla», row error «0-dan böyük və anbar qalığından (34.16 litr) çox olmayan sərf
  yazın»; «0» → gate gone, row error stays; «0,5» → ok and dose row «Test derman — kataloqda etiket norması yoxdur, doza
  yoxlanmır (…)»; «999999» → row error + «Tamamlama bloklanıb — …: Test derman — sətirlərin CƏMİ 999999 litr, anbarda
  isə 34,16 litr var. …». «Materialsız tamamla» on → reason input; «Sərf əlavə et» → second row «Parsinka (stolba) — 463
  ədəd · Quba anbarı · 7 ₼/ədəd».
- Dose: «hədd ±20%», tank-order hint; tanks «4» → «Baraban 2000 L × 4 çən = 8000 L — işçi məhlula yazılsın?»; solution
  «0,5» with 1 litr used → «Test derman — sərf (1 litr) işçi məhluldan (0.5 L) BÖYÜKDÜR — …» and «Doza etiket normasından
  ±20%-dən çox kənardadır: Test derman +9999%. …»; «1000» → back to the no-norm line.
- Recommendation box «Bu dərmanlama aqronom tövsiyəsi olmadan aparılır. …» on a spraying line without `agId`.
- Sİ-203 «Suvarma»: checkbox «Suya gübrə / dərman qatılıb (fertiqasiya)» unchecked; on → fresh block with a «Parsinka
  (stolba)» row, gate «Suvarma — material tələb edən işdir, …», dose block with the fertigation note and no tank inputs.
- Not verified live: legacy rows, type «Fertiqasiya», a no-stock farm, a ml/100L or l/ha norm comparison, a recommendation
  diff, PHI / re-entry / wash warnings (no catalogue `phi` / `reiH` / `reiM` / `wash` values on these dates).

## What the app gets from the backend (not frontend formulas)
The batch list (in-stock qty, price, saplings excluded, fertigation category filter) and the per-batch sum check come
from AN-61; dose rows, deviation and the drum × tank suggestion from the complete preview (AN-57, AN-61, AN-70); the
recommendation diff from AN-75; PHI from AN-72; re-entry and wash from AN-74; whether a task needs material and the
fertigation default from the task catalogue (AN-49). Stock movement on save is the backend's. Pure input checks stay
in the form: used empty / not a number / ≤ 0, solution and tank count not negative, reason lengths ≥ 3.
