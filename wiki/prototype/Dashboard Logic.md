---
type: prototype
updated: 2026-12-03
tags: [prototype, dashboard, idare-paneli, logic-map]
---
# Dashboard (İdarə paneli) - prototype logic map

The exact logic of the «İdarə paneli» (dashboard) screen in the canonical prototype `sources/agri FMS.dc.html` (owner
export 2026-11-03, repo copy): page head and «İxrac», hero cards, signal strip, «Borclar», «Gəlir–xərc · Sərmayə ·
Ziyan», the «Gəlir və xərc» chart (30.10 in the repo copy, replaced by the owner's 05.11 change, §6), «Bu mövsüm yığım —
fakt», «Son əməliyyatlar», every click target, each role, «Bütün bağlar» and the empty orchard. Owner rule [[Working
Rules]] «Prototype logic map»: the DS slices read this page, not the prototype code; the live check stays. Every line
names its P:line (prototype) or C:line (`docs/design/changes/2026-11-05-dashboard-income-expense-chart.md`); re-check them
after a new owner export.

Covered: markup P:262-283 (page head), P:290-444 (`vDashboard`); logic P:8508 (`NOW_YEAR`), P:8519 (`M`), P:8553-8557
(grids), P:8656-8675 (title, actions), P:8689-8813 (dashboard computed), P:10961-10980 (capex and Ziyan cards),
P:14345-14387 (signal strip), P:16620, P:16657, P:16758, P:16791 (export view), P:16873, P:16950, P:16962 (bindings);
inputs P:8223-8232 (`incomeL`, `expensesL`), P:8338-8360 (`fmt`, `statusBadge`), P:9111-9125 (due maps), P:9246-9265
(«Bu gün» wage rows); roles P:7858-7871, P:8584-8593 (view guard), nav P:6987, default view P:6954.

Neighbours (not repeated here): [[Finance Kassa Logic]] §1 (ledger: kassa per farm, balance rows, `nisyeRows`,
`interNet`), §3 («Bu gün» rows), [[Finance Investment Logic]] (Sərmayə and «İlkin sərmayə»), [[Finance Ziyan Logic]]
(Ziyan rows), [[Finance Income Logic]] / [[Finance Expenses Logic]] (records), [[Alerts Logic]] (the same due maps,
`_dueDaysLate`, the below-norm window), [[Field Work Attendance Logic]] §8 (the attendance chip), [[Field Work Journal
Logic]] §7 (the export drawer and its types), [[Shell Logic]] (page head, farm switcher, view guard, `M`).

## 1. Where it lives, roles, page head

| element | P:line | value |
|---|---|---|
| nav item | P:6987 | id `dashboard`, «İdarə paneli» / «Dashboard», icon `layout-dashboard`, first in the list |
| default view | P:6954, P:8389 | `view: 'dashboard'` at start and sign-in; a role without it is moved by the view guard |
| view flag | P:16950 | `vDashboard = view === 'dashboard'` |
| title / sub | P:8657, P:264-265 | «İdarə paneli» 22px / 700 letter-spacing -.02em; «Təşkilat üzrə ümumi göstəricilər» 13.5px `#64748b` margin-top 4 |
| header button | P:277-279, P:16620, P:16657 | `isExportView = ['dashboard','audit'].includes(view)` → one green button «İxrac» with a download svg 15, style `R.pagePrimaryBtn` (`#16a34a`, white, radius 9, padding 8px 14px (phone 10px 14px, flex 2), 13px / 600, P:8579); click `{drawer:'export'}` (no `exType`) |
| «Hesabat» | P:8672, P:16758, P:16791 | `actionMap.dashboard = 'Hesabat'` is dead: `primaryAction` is «İxrac» on export views and `isCreateView` is false there; live only «İxrac» (1280 and 390) |
| read-only banner | P:16791 | never on the dashboard (`roBannerHas` excludes `view === 'dashboard'`) |
| export drawer | P:5732-5737, P:14232-14233, P:14279, P:16619, P:16664 | «Hesabat ixracı» / «Sistem mövcud datadan hesabatı özü çıxarır»; select «Hesabat tipi» starts at `fin` (no `exType` set; unknown type → `fin`, else the first option); hint «{type label} — {«bütün bağlar» \| «{farm} (yuxarıda seçilmiş bağ)»} · {n} sətir. «İxrac et» faylı yükləyir.»; options and rows in [[Field Work Journal Logic]] §7. Without `canSeeMoney()` `fin`, `maya`, `mayaiz`, `audit` drop out |

| role | P:line | dashboard |
|---|---|---|
| Sahib | P:7864 | 2 (sees it) |
| Mühasib | P:7867 | 1 (sees it, every figure) |
| Baxış | P:7868 | 1 (sees it, every figure: `canSeeMoney` = Maliyyə > 0, P:7871) |
| Aqronom | P:7866 | 0: no nav item; the view guard (P:8591-8593) moves the user to the first allowed view, toast «Bu modul rolunuza açıq deyil.» |
| Operator | P:7865 | 0: same |
| money | P:8689-8813 | no money gate anywhere on the dashboard (no `canSeeMoney` call in its logic); the export drawer is the only money-gated part |

Farm scope: every figure filters by `farmMatch` (one farm, or all under «Bütün bağlar»); a farm-scoped user sees only
its farms (toast «Bağ əhatəniz «QA-SEZON» ilə məhdudlaşır.», live). Mobile flag `M = deviceOverride ? forced ===
'mobile' : vw < 820` (P:8519).

## 2. Hero cards (markup P:293-301, logic P:8707-8708, P:8724-8731)

Grid `R.moneyRow` (P:8553): `repeat(3,1fr)` gap 14 margin-bottom 20; phone `1fr` gap 12 margin-bottom 16.

| card | P:line | label / sub (verbatim) | value (formula, inputs) | click |
|---|---|---|---|---|
| H1 | P:8726 | «Əldə olan pul» / «indi kassada real» | `_cash`: one farm = `finLedger.kassa[farm]`; «Bütün bağlar» = Σ every farm's kassa (P:8707) — backend | `{view:'maliyye', finTab:'odenisler'}` (no section) |
| H2 | P:8727 | «Olacaq pul» / «əldə + alacaq − verəcək · hamısı yığılandan sonra» | `_olacaq = _cash + _alacaq + _nisyeS − _verecek` (P:8708), `_alacaq = _custRecv + _iA`, `_verecek = _supp + _iV` (§4) — backend | same as H1 |
| H3 | P:8728 | «Mənfəət — {NOW_YEAR}» / «gəlir − xərc · təsdiqlənmiş» | `profit = totalIncome − totalExpense` (P:8695-8698, §5) — backend | `{view:'maliyye', finTab:'gelir'}` |

| style | P:line | value |
|---|---|---|
| card | P:8730 | pointer, radius 14, padding 16px 18px (phone 14px 16px); H1 / H2 `green` when value ≥ 0: `#f0fdf4`, border 1.5px `#4ade80` (renders 1px at DPR 1, live); else white, border 1px `#e2e8f0`. H3 is never green (`green:false`) |
| label | P:296 | 12px / 600 `#64748b` |
| value | P:8731 | 30px (phone 26px) / 700, letter-spacing -0.6px, margin-top 6, `tnum`; colour `#dc2626` when < 0 (`neg`), else `#15803d` (H3 too when ≥ 0) |
| sub | P:298 | 11.5px `#94a3b8` margin-top 4 |

## 3. Signal strip (markup P:302-316, logic P:14345-14387)

Row: flex gap 10 wrap, align stretch, padding-bottom 16, border-bottom 1px `#e2e8f0`, margin 4px 0 20px (P:302). The
cards with `on` come first as amber cards (`sigAlarms`), then every other one as a grey chip (`sigChips`), each in the
list order below (P:14382-14383). Texts pass `T()` (terminology, P:16873).

| # | P:line | icon · label | value | `on` | click |
|---|---|---|---|---|---|
| S0 | P:14372 | `hand-coins` · «BU GÜN işçi ödəniş günüdür — {first 3 parties}[ +n]» | «{fmt sum} · {n} kateqoriya/briqada — «Bu gün» bölməsində «Ödə»» | exists only when `_tdWk` (today's open wage out-rows, P:9264-9265, [[Finance Kassa Logic]] §3) is non-empty; then always `on` | `{view:'maliyye', finTab:'odenisler', kbSec:'today'}` |
| S1 | P:14368, P:14373 | `users` · «İşçilərə borc» | «{fmt sum} · {n} nəfər/briqada» or «yoxdur»: Σ −balance over balance rows of type «İşçi / briqada» with balance < −0.004 (farmMatch); n = such rows (party × farm) | n > 0 | `{…, kbSec:'apK', apType:'İşçi / briqada'}` |
| S2 | P:14349, P:14374 | `alarm-clock` · «Gecikmiş alacaq — nisyə» | «{fmt sum} · {n} tərəf» or «yoxdur»: over `nisyeRows` (farmMatch) whose party's earliest open nisyə due (`_dueInMap[party]`, P:9123-9124, keyed by party only) is past: n = distinct parties, sum = Σ `remaining` of all those parties' rows | n > 0 | `{…, kbSec:'today'}` |
| S3 | P:14351-14354, P:14375 | `trending-down` · «Norma altı işlər» + « — bu gün» (period 1) / « — son {N} gün» (N > 1) / nothing (0) | «{n} qeyd» or «yoxdur»: work rows with `normaAlti`, not «ləğv», farmMatch, inside `cfgNaPeriod` (default '7'; the same key as the alerts' period chips, [[Alerts Logic]] §2) | n > 0 | `{view:'emeliyyatlar', fwStatusFilter:'__norm'}` |
| S4 | P:14355, P:14376 | `wrench` · «Baxım vaxtı çatan texnika» | «{n} maşın» or «yoxdur»: machines with `due` (counter ≥ next service, P:11071) | n > 0 | `{view:'texnika'}` |
| S5 | P:14359-14366, P:14377 | `users` · «Davamiyyət — cari ay» | «{tot} işçi-gün · günəmuzd {gm} · aylıq {stN}» or «bu ay hələ qeyd yoxdur» ([[Field Work Attendance Logic]] §8) | never; `info: tot > 0` | `{view:'emeliyyatlar', fwTab:'davamiyyet', davAy: this month}` |

| style | P:line | value |
|---|---|---|
| amber card | P:14378-14379, P:305-306 | flex 1, min-width 200, flex centre gap 11, radius 12, padding 13px 16px, pointer, border 1px `#fde68a`, `#fffbeb`; icon 17 `#b45309`; label 11px / 600 `#94a3b8`; value 13.5px / 700 `#92400e` `tnum` (live 234 × 58 at 1280, 362 wide at 390) |
| grey chip | P:14384-14387, P:310-313 | inline-flex centre gap 7, align-self centre, border 1px `#e2e8f0`, `#f8fafc`, radius 999, padding 8px 13px, pointer; icon 14 `#94a3b8` (`info`: `#16a34a`); label 12px / 600 `#64748b` nowrap; value 12px / 700 `#94a3b8` (`info`: `#0f172a`) (live height 33) |

## 4. «Borclar» (markup P:318-340, logic P:8701-8708, P:8732-8745)

Head «Borclar» 11px / 700, letter-spacing .08em, uppercase, `#94a3b8`, margin-bottom 10 (P:319). Block grid `R.blocksRow`
(P:8554): `minmax(0,2fr) minmax(0,3fr)` gap 22, stretch; phone one column gap 16. Cards grid `R.borcGrid` (P:8555): two
columns gap 14; phone one column gap 12.

Inputs (P:8702-8706): `_custRecv` = Σ balance of balance rows with balance > 0 (any party type: customer debt, supplier
over-payment); `_supp` = Σ |balance| of rows with balance < 0 (suppliers, workers / crews, customer advances); `_nisyeS`
= Σ `remaining` of `nisyeRows`; `_iA` = Σ `interNet` amount where the farm is creditor; `_iV` = where it is debtor
([[Finance Kassa Logic]] §1). All farmMatch. `debitor` (P:8701) is computed but used only by the dead `kpis` (§9).

| card | P:line | label | value | colour | line 1 (dot colour = c1) | line 2 (dot `#cbd5e1`) | click |
|---|---|---|---|---|---|---|---|
| B1 | P:8736-8738 | «Alacaq» | `_alacaq + _nisyeS` (= `_custRecv + _iA + _nisyeS`) | `#0369a1`, c1 `#0284c7` | «kənar tərəflər · o cüml. nisyə {fmt _nisyeS}» · `_knrA = _custRecv + _nisyeS` `#0369a1` | «bağlararası — öz bizneslərin» · `_iA` `#64748b` | `{view:'maliyye', finTab:'odenisler', kbSec:'arK'}` |
| B2 | P:8739-8741 | «Verəcək» | `_verecek` (= `_supp + _iV`) | `#dc2626`, c1 `#ef4444` | «kənar tərəflər — təchizatçı, işçi/briqada, müştəri avansı» · `_supp` `#dc2626` | «bağlararası — öz bizneslərin» · `_iV` `#64748b` | `{…, kbSec:'apK'}` |

| style | P:line | value |
|---|---|---|
| card | P:8709, P:8742 | `fnC(false)`: white, border 1px `#e2e8f0`, radius 14, padding 16px 18px, pointer (live 185 × 216 at 1280, 362 × 141 at 390) |
| label / value | P:323-324 | 12px / 500 `#64748b`; 21px / 700 margin-top 5 `tnum` in the card colour |
| bar | P:325-328, P:8743-8744 | flex, height 6, radius 4, overflow hidden, margin-top 11, `#f1f5f9`; seg1 width `round(p1 / (p1+p2 or 1) × 100)%` c1, seg2 `round(p2 / …)%` `#cbd5e1` (p1 = kənar, p2 = bağlararası; both 0 → 0 % and 0 %) |
| lines | P:329-336, P:8745 | column gap 5 margin-top 10; row space-between gap 8; key 11.5px `#94a3b8` ellipsis with dot 8 × 8 radius 3; value 12.5px / 700 `tnum` |

## 5. «Gəlir–xərc · Sərmayə · Ziyan» (markup P:341-352, logic P:8693-8697, P:8746-8749, P:10961-10980)

Head «Gəlir–xərc · Sərmayə · Ziyan» (same style as «Borclar», P:342). Grid `R.ilGrid` (P:8556): `repeat(2,1fr)` gap 14
(phone gap 12, still two columns: live 175 + 175 at 390), 2 × 2.

Inputs: `incF` / `expF` = `incomeL` / `expensesL` with farmMatch (P:8693-8694). `incomeL` = user Gəlir records without
«Digər gəlir» (`giKind 'other'` out), `status 'ləğv'` or 'təsdiqlənmiş', `m` = month of the date (fallback 6) — the YEAR
IS NOT CHECKED (P:8223-8226), plus demo income only when demo finance is on (`_dz`, P:7257). `expensesL` = user Məsrəf
records + material purchases typed «Məsrəf» + demo (P:8227-8232), same month rule. `totalIncome` = Σ confirmed income
(P:8695); `totalExpense` = Σ confirmed expense without `lotBuy` + `_lotCogs` (resale lot goods at their lot price as
they are sold, P:8696-8697).

| card | P:line | label | value | sub | colour | click |
|---|---|---|---|---|---|---|
| I1 | P:8747 | «Gəlir» | `fmt(totalIncome)` | «təsdiqlənmiş · {NOW_YEAR}» | `#0f172a` | `{view:'maliyye', finTab:'gelir'}` |
| I2 | P:8748 | «Xərc — illik məsrəf» | `fmt(totalExpense)` | «təsdiqlənmiş · {NOW_YEAR} · maya dəyərinə girir» | `#0f172a` | `{…, finTab:'xerc'}` |
| I3 | P:10961-10962, P:10973 | «Sərmayə (capex)» | `fmt(sermayeTotalN + capInitN)`: Σ non-void Sərmayə records (P:10915, all years) + «İlkin sərmayə» (`userFarmCapital[farm]`, under «Bütün bağlar» Σ of the farms) | «ilkin {fmt capInit} + qeydlər {fmt sermayeTotal}» when capInit > 0, else «birdəfəlik investisiya · bütün illər» | `#0369a1` | `{…, finTab:'sermaye'}` |
| I4 | P:10977-10980 | «Ziyan — {current year}» | n > 0: `fmt(round2(v))`, else «—» | n > 0: «{n} qeyd[ · {thou(t)} ağac itki] · mənfəətə/mayaya girmir», else «bu il qeyd yoxdur — ayrıca uçot» | `#b45309` | `{view:'maliyye', finTab:'ziyan'}` |

I4 inputs: `userLosses` not `moved`, whose planting's kvartal is farmMatch and dated this year (n += 1, t += qty, v +=
`userLossMeta[id].value`) + `userZiyan` farmMatch (missing farm = f1) dated this year (n += 1, v += value)
([[Finance Ziyan Logic]] §3, §7). Card style `fnC(false)` (§4); label 12px / 500 `#64748b`; value 20px / 700 margin-top
5 `tnum`; sub 11px `#94a3b8` margin-top 2 (P:346-348). Cards of one row stretch to the taller one (live 94 / 108 high).

## 6. «Gəlir və xərc · {il}» chart

The repo prototype holds the 30.10 card (markup P:355-396, logic P:8763-8790). The owner's 05.11 change
(`docs/design/changes/2026-11-05-dashboard-income-expense-chart.md`, received 2026-11-06) REPLACES its lower panel: the
app builds the 05.11 card. Rows marked 30.10 are only the repo copy's state (live values below are from it).

### 6.1 Shared (30.10 and 05.11)

| element | P:line / C:line | value |
|---|---|---|
| card | P:355 / C:80 | white, border 1px `#e2e8f0`, radius 14, padding 20; grid `R.dashRow` (P:8557): margin-top 18, `1.55fr 1fr` gap 18 with the yield card; phone `1fr` |
| head | P:356-368 / C:81-93 | row space-between gap 12 margin-bottom 14 wrap; title «Gəlir və xərc · {chartYear}» 15px / 600; sub «təsdiqlənmiş · ilin əvvəlindən cəm · ₼» 12px `#64748b`; right column (end, gap 6): «İlin xalisi: » 13px `#64748b` `tnum` + `chartNet` (700, `#15803d` > 0, `#dc2626` < 0, `#334155` = 0); legend gap 14 12px `#64748b`: 14 × 3 radius 2 swatch `#16a34a` «Gəlir» **`chartGT`** (`#15803d`), swatch `#fb923c` «Xərc» **`chartXT`** (`#c2410c`) |
| month sums | P:8766 / C:139-148 | for m 1..12: g = Σ confirmed `incF` with `r.m === m`, x = Σ confirmed `expF` with `r.m === m` (no `lotBuy` / `_lotCogs` rule here, unlike I2: live Quba «İlin xalisi: −8 562,50 ₼» vs H3 «−8 469,50 ₼») |
| cumulative | P:8767 / C:149-159 | only months ≤ current month (`_curM` = today's month, P:8764): `_CG`, `_CX` running sums; `_cg`, `_cx` the year-to-date totals |
| y axis | P:8768-8771 / C:160-183 | `_niceS(max(_cg,_cx), 3)`: raw = max(1, mx) / 3, p = 10^floor(log10 raw), step = first of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10] ≥ raw / p, × p; axis = 3 steps; 4 ticks 0..3: label «0» or `_ck(t)`, absolute left -40 width 34 right-aligned at bottom t/axis %, 10.5px `#94a3b8`; grid line 1px `#e2e8f0` (0) / `#f1f5f9` |
| lines | P:377-380, P:8772-8773, P:8787 / C:102-105, C:184-187, C:229-230 | plot 150 high; svg viewBox 0 0 1200 150 preserveAspectRatio none; polylines expense `#fb923c` then income `#16a34a`, width 2.5 non-scaling, round joins; point i = (((i + .5) / 12) × 1200, 150 − v / axis × 150) |
| cross mark | P:373-376, P:8774, P:8788-8790 / C:188, C:232-244 | `_ci` = first i > 0 with `_CX[i] > 0`, `_CG[i] ≥ _CX[i]` and `_CG[i−1] < _CX[i−1]`; line absolute top 0 bottom 0 at ((i + .5) / 12 × 100)%, border-left 1.5px dashed `#15803d`; label bottom 4 same left, i ≥ 6 → translateX(−100%) margin-left −6 else margin-left 6, padding 1px 5px, white, radius 4, 11px / 600 `#15803d` nowrap: «{Ay}: gəlir xərci keçdi» |
| net and totals | P:8775-8776, P:8786 / C:189-192, C:225-227 | `chartNet = fmt(round2(_cg − _cx))`; `chartGT = _ck(_cg)`, `chartXT = _ck(_cx)`; `chartYear = NOW_YEAR` |
| `_ck` | P:8765 / C:133-138 | abs ≥ 1000 → round(a / 100) / 10 with «,» + «k» («7,2k», «3k»); else round(a); negative «−» |
| month labels | P:8140, P:8784 / C:199, C:216-222 | Yan, Fev, Mar, Apr, May, İyn, İyl, Avq, Sen, Okt, Noy, Dek; 11px (phone 10px); future `#cbd5e1`, current `#0f172a` / 700, else `#475569` / 400; centred |
| tooltip | P:8781 / C:200 | `title` «{Ay}: xərc {fmt x} · gəlir {fmt g}» on each month column (also future months) |
| gap | P:8786 / C:228 | months gap 4px (phone 2px) |

### 6.2 Lower panel: 30.10 (repo copy) vs 05.11 (to build)

| element | 30.10 P:line | 05.11 C:line |
|---|---|---|
| side label | P:382 «aylıq xərc» 10.5px `#94a3b8` line-height 1.3 padding-top 20 | C:107 «aylıq», padding-top 8 |
| panel | P:383 height 84, border-top 1px dashed `#e2e8f0`, flex end | C:108 height 100, padding-top 6, same border |
| column | P:385 flex 1 min-width 0 column centre gap 3 | C:110 flex 1 min-width 0 height 100% column centre |
| figures | P:386 one row `xK` 9.5px / 600 `#c2410c` | C:111-112 two fixed rows 9px, line-height 11, height 11, 700: `gK` `#15803d` above, `xK` `#c2410c` below |
| bars | P:387, P:8783: one bar width 70% max 26 radius 3 3 0 0, `#fb923c`; height max(2, round(x / max(1, max x) × 62)); future 2px `#f1f5f9` | C:113-116, C:193-195, C:204-215: two bars side by side gap 2 margin-top 3, each width 44% max 14 radius 3 3 0 0; common scale `_bmx = max(max g, max x, 1)`; income height 0 when g ≤ 0.004 else max(2, round(g / _bmx × 58)) `#16a34a`; expense max(2, round(x / _bmx × 58)) `#fb923c`; future both 2px `#f1f5f9` |
| figure rule | P:8782: `xK` '' when future, x ≤ 0 or (M and x < max x) | C:202-203: `xK` '' when future, x ≤ 0.004 or (M and x < max x); `gK` same with g |
| label row | P:393 label div itself flex 1 | C:122 each label in a flex 1 centre wrapper |

05.11 checks (C:247-254): title «Gəlir və xərc · 2026», two polylines with one point per month up to the current one,
4 tick labels; 12 month columns with 2 bars each, a month without income has a 0 px green bar; on the phone only the
largest figures; no horizontal overflow in a 365 px card; DOM ≤ 1 500. Known trade-off (C:64-65): with a common scale,
small expense months look low in an income-heavy year, hence the figures above the bars. The «Bu mövsüm yığım» card is
not changed by the package (C:258).

## 7. «Bu mövsüm yığım — fakt» (markup P:397-417, logic P:8792-8809)

| element | P:line | value |
|---|---|---|
| card | P:397 | white, border `#e2e8f0`, radius 14, padding 20 (live 379 × 353 at 1280) |
| head | P:398-400 | row space-between baseline gap 10 margin-bottom 3; «Bu mövsüm yığım — fakt» 15px / 600; total (only with rows) 13px / 600 `#334155` nowrap `tnum` = `qtyKgStr(Σ all sorts)` («120 kq», ≥ 1000 kq → «19,61 t», P:8212) |
| sub | P:402 | «Tamamlanmış yığım qeydlərindən (sort üzrə, sezon başlanğıcından)» 11.5px `#94a3b8` margin-bottom 14 |
| source | P:8796-8800 | `fwList` rows, farmMatch, task unit `kq`, status «tamamlandı» or «yarımçıq», date ≥ the season start of (farm, product of the row's kvartal) (`seasonStartFor`, R-07a); per sort `sortSplit[].qty` > 0, else `actualQty` > 0 under «Sort qeyd olunmayıb» |
| rows | P:8801-8808, P:406-416 | sorted by kg desc, first 7; row margin-bottom 15; name 13px / 500 `#334155`; text «{round1 kg} kq» (no thousands space: «8035 kq») 600 `#334155` + « · {round(q / total × 100)}%» 400 `#94a3b8` (small share «0%»); bar track height 9 radius 6 `#f1f5f9`, fill `#16a34a` radius 6 width max(2, round(q / max × 100))% |
| empty | P:403-405 | no rows: «Bu mövsüm hələ yığım faktı yoxdur.» + line break + «Yığım «Sahə işləri»ndə tamamlananda burada sort üzrə görünəcək.» padding 20px 0, centre, 12.5px `#64748b` line-height 1.6; no total |
| click | — | none (live cursor auto) |

## 8. «Son əməliyyatlar» (markup P:420-442, logic P:8811-8813)

| element | P:line | value |
|---|---|---|
| card | P:420-422 | margin-top 18; white, border `#e2e8f0`, radius 14, overflow hidden; head «Son əməliyyatlar» padding 16px 20px 15px / 600, border-bottom `#f1f5f9` |
| table | P:423-429 | width 100%; head row `#f8fafc`; th 11.5px uppercase letter-spacing .04em `#94a3b8` 600: «Tarix» (padding 10px 20px), «Tip», «Kvartal» (10px 12px), «Status» (10px 20px) |
| rows | P:8811-8813, P:431-438 | the first 5 `fwList` rows with farmMatch, in the list's stored order (not re-sorted: live «Bütün bağlar» 28.08, 20.06, 25.08, 15.06, 20.04), cancelled ones too; `agri-row` border-top `#f1f5f9`; date 13px `#64748b` `tnum` padding 11px 20px; type 13px / 500 `#0f172a`; block («{product} bağı · {label}») 13px `#475569`; status badge `statusBadge` (P:8345-8360): 11.5px / 600 radius 999 padding 3px 10px — «tamamlandı» `#dcfce7` / `#15803d`, «ləğv» `#fee2e2` / `#b91c1c`, «gözləyir» `#f1f5f9` / `#475569`, «davam edir» `#dbeafe` / `#1d4ed8`, anything else (also «yarımçıq») the «qaralama» grey |
| empty | — | no rows: the head row only, no text (live Şamaxı, Test, qa-bağ, QA-SEZON-2) |
| phone | — | the same table squeezed into the card (live 360 in a 362 card at 390), no card list |
| click | — | none (live cursor auto, no navigation) |
| terminology | P:16962 | `recentOps` and the static «Kvartal» header are not passed through `T()` (not verified live) |

## 9. Dead or unbound code

`kpis` (P:8755-8761: «Ümumi gəlir», «Ümumi xərc», «Mənfəət», «Debitor borc», «Bağ sahəsi»), `areaInfo` (P:8750-8753),
`productSummary` (P:8815-8821, static demo), `goSermayeTab` / `goXercTab` (P:16962), `capexSermaye` / `capexMesref`
(P:17087) and `actionMap.dashboard 'Hesabat'` are computed or bound but no dashboard markup reads them (grep of the
markup, 2026-12-03). The vault agrees: «Bağ sahəsi» KPI not built, «Məhsul xülasəsi» removed (`3.14-dashboard.md:72`,
`:203`).

## 10. Edge behaviour

- Empty orchard (live qa-bağ, QA-SEZON-2): every money «0 ₼» (H2 «−120 ₼» on QA-SEZON-2 from a bağlararası debt),
  chips all grey «yoxdur», I3 «0 ₼» / «birdəfəlik investisiya · bütün illər», I4 «—» / «bu il qeyd yoxdur — ayrıca
  uçot», chart net «0 ₼», legend «0» / «0», ticks «0», «0», «1», «1» (`_niceS(0)` → step 0.4, `_ck` rounds), flat lines
  at the base, every bar 2px; yield empty text; the recent table head only.
- Negative: H1 / H2 lose the green card and turn the value red; H3 red; net red.
- «Bütün bağlar»: every figure sums the farms; bağlararası appears on both cards (live B1 line 2 «6 605 ₼», B2 line 2
  «6 605 ₼»), so H2 nets them; the cash card sums every farm's kassa; I3 sums every farm's «İlkin sərmayə».
- Year: the income / expense / profit and chart months take the month of every record regardless of year (P:8223,
  P:8227); the label says {NOW_YEAR}. Not a rule to copy (backend year-bounds them, §12).
- Below-norm period: S3 follows `cfgNaPeriod` shared with the alerts page chips.
- The chart's net (no lot rule) and H3 (with lot rule) can differ (live Quba −8 562,50 vs −8 469,50).

## Live checks

2026-12-03, owner export `agri-data-2026-11-03.json`, prototype served from `sources/` on 8090:
`scripts/parity/ds/ds0-dashboard-proto.mjs` (outputs in `scripts/parity/ds/out/`: `ds0-dashboard-proto-1280.txt` Sahib
read + every click + export drawer, `-1280-farms.txt` each orchard, `-1280-roles.txt` roles, `-390.txt` phone).

- Sahib, Quba Bağı, 1280: head «İdarə paneli» / «Təşkilat üzrə ümumi göstəricilər», one button «İxrac» `rgb(22,163,74)`.
  Grids: hero 3 × 319, blocks 385 + 577, Borclar 2 × 185, il 2 × 282, chart 587 + yield 379; no overflow; DOM 657.
  H1 «5 185 ₼» green card, value `rgb(21,128,61)` 30px; H2 «−76 859 ₼» white card red; H3 «Mənfəət — 2026» «−8 469,50 ₼»
  red. Strip: amber «İşçilərə borc» «4 856 ₼ · 6 nəfər/briqada», «Norma altı işlər» «3 qeyd» (no suffix: owner data
  period '0'); chips «Gecikmiş alacaq — nisyə» «yoxdur», «Baxım vaxtı çatan texnika» «yoxdur», «Davamiyyət — cari ay»
  «bu ay hələ qeyd yoxdur». B1 «12 515 ₼» «kənar tərəflər · o cüml. nisyə 0 ₼» «6 030 ₼», «bağlararası» «6 485 ₼», bar
  48 % / 52 %; B2 «94 559 ₼», kənar «94 559 ₼», bağlararası «0 ₼», bar 100 % / 0 %. I1 «7 288,50 ₼», I2 «15 758 ₼», I3
  «1 370 676 ₼» «ilkin 1 250 000 ₼ + qeydlər 120 676 ₼», I4 «Ziyan — 2026» «2 567 ₼» «12 qeyd · 281 ağac itki ·
  mənfəətə/mayaya girmir». Chart (30.10): net «−8 562,50 ₼», legend «7,3k» / «15,9k», ticks 0 / 6k / 12k / 18k, 12
  points per line (December current), no cross; figures İyl «7,2k», Avq «3k», Sen «260», Okt «5,4k»; bars 62 / 26 / 2 /
  47 px; current month «Dek» `#0f172a` 700. Yield «120 kq»: Cresthaven «55 kq · 46%» 100 %, Elegant Lady «50 kq · 42%»
  91 %, Golden / Fuji / Rozblov «5 kq · 4%» 9 %. Recent: 19.10.2026 Budama «Alma bağı · 1-ci kvartal» «tamamlandı»
  (badge `rgb(220,252,231)` / `rgb(21,128,61)`, 85 × 20), … 08.10.2026 Suvarma «ləğv».
- Clicks: H1, H2, B1, B2, S1, S2 → «Maliyyə» / «Kassa, alacaq/verəcək, nisyə və sahibkar çıxışı» (Kassa tab); H3, I1 →
  Gəlir; I2 → Məsrəf; I3 → Sərmayə; I4 → Ziyan; S3 → Sahə işləri with the «Norma altı» filter; S4 → Texnika; S5 →
  Sahə işləri › Davamiyyət tabeli; every card cursor pointer; a recent row, a yield row and the chart: cursor auto, no
  effect. «İxrac» → «Hesabat ixracı», type `fin`, hint «Maliyyə qeydləri (Gəlir/Məsrəf/Sərmayə/Kassa) — Quba Bağı
  (yuxarıda seçilmiş bağ) · 168 sətir. «İxrac et» faylı yükləyir.», 10 options.
- Farms: «Bütün bağlar» H1 «69 472 ₼», H2 «−44 082 ₼», H3 «−20 023 ₼»; all four signals amber («11 396 ₼ · 18
  nəfər/briqada», «6 600 ₼ · 3 tərəf», «11 qeyd», «1 maşın»); B1 «19 235 ₼» (kənar «12 630 ₼», nisyə «6 600 ₼»,
  bağlararası «6 605 ₼», bar 66 / 34), B2 «132 789 ₼» (bağlararası «6 605 ₼»); I3 «1 674 476 ₼» «ilkin 1 500 000 ₼ +
  qeydlər 174 476 ₼»; I4 «3 818,50 ₼» «18 qeyd · 331 ağac itki»; chart ticks 0 / 20k / 40k / 60k, legend «32,8k» / «53k»;
  yield «19,61 t», 7 rows from «Golden 8035 kq · 41%» to «Elegant Lady 50 kq · 0%» (bar 2 %). QA-SEZON: the cross mark
  «Sen: gəlir xərci keçdi», figures on 8 months. Şamaxı: H1 «39 900 ₼», H2 «38 500 ₼» (B2 «1 400 ₼» all bağlararası),
  every chip grey, recent table empty. Test: H3 «10 ₼», chart income line only (Avq 10 ₼). qa-bağ: the empty state of
  §10.
- Roles: Mühasib test and qa-muhasib, qa-baxis land on the dashboard and see the same figures as the Sahib on the same
  farm (no mask), «İxrac» with all 10 types; Operator kamran, qa-operator land on «Sahə işləri» (nav Sahə işləri,
  Materiallar & Anbar, Suvarma & Göllər), qa-aqronom on «Bağlar & Torpaq»: no dashboard nav item.
- 390: one column everywhere except the il grid (175 + 175); hero 362 × 100, value 26px, padding 14px 16px; amber cards
  362 wide; chips keep their width; chart figure only on the largest month («İyl 7,2k»), bars 15 wide, labels 10px; no
  horizontal overflow (390 / 390).
- Not verified live: S0 «BU GÜN işçi ödəniş günüdür» (no wage due on the run day), S5 with data (no December work rows),
  S2 / S4 click on a farm where they are on (same handlers), the 05.11 lower panel (not in the repo copy; read from the
  change file), terminology on the dashboard texts.

## What the app gets from the backend (not frontend formulas)

Owner rule «the backend calculates everything»: every sum, difference, count, share and comparison above is the
backend's; the app formats (money «1 234,50 ₼», `_ck` k-format, kq / t), lays out bars and ticks from the figures, and
words the texts. Backend repo `C:\Users\user\Desktop\Shoomla Backend` (branch main, head `cdf45683`): module
`src/modules/dashboard/` — controller `controllers/dashboard.controller.ts:28-103`, service
`services/dashboard.service.ts:74-195`; every route `@Requires(NavModule.DASHBOARD, Action.READ)` (controller :35, :49,
:63, :77, :91) and `farmId=<uuid>|all` (`FarmOrAllQueryDTO`); roles `rbac-matrix.ts` OWNER :119, ACCOUNTANT :172,
MANAGER :219, VIEWER :360 `READ_EXPORT`, AGRONOMIST :263 and OPERATOR :316 `NONE` (403). Contract `openapi.json:31960`
(summary), `:32073` (monthly-chart), `:32186` (season-yield), `:32299` (signals), `:32428` (recent-operations). Money in
qəpik integers.

| figure | backend route · field | note |
|---|---|---|
| H1 Əldə olan pul | summary `cash` (+ `cashByFarm[]`) | service :88-89 |
| H2 Olacaq pul | summary `expected` = cash + receivable.total − payable.total | service :99 |
| H3 Mənfəət, I1, I2 | summary `year`, `income`, `expense`, `profit` | `FinEventRepo.yearFigures` (`src/modules/finance/repos/fin-event.repo.ts:109-118`): `farm_month_totals` bounded to the year; the lot rule is in the expense (DTO `dashboard-summary-response.dto.ts:77`) |
| B1 Alacaq / kənar line / nisyə | summary `receivable.total`, `.parties`, `.ofWhichNisye`, `.employeeAdvances` | nisyə is inside `parties`, not added again (backend) while the prototype adds it on top (P:8708, P:8736); vault `3.14-dashboard.md:216` |
| B2 Verəcək / kənar line | summary `payable.total`, `.parties`, `.employees`, `.wages` | |
| B1 / B2 bağlararası lines and the bar split | none | api-need (to file): `receivable.interFarm`, `payable.interFarm` and the kənar totals (vault decision №7: no inter-farm debt in code, `3.14-dashboard.md:197`) |
| I3 Sərmayə + ilkin | summary `capexAllYears`; ilkin `GET /v1/farm-settings/initial-investment` (`openapi.json:7964`) | the card value is their sum: api-need (to file): `capexAllYears + initialInvestment` total (or `initialInvestment` in the summary) |
| I4 Ziyan — il | none on the dashboard | `GET /v1/finance/damage-journal` (`openapi.json:15170`) has a summary per category / source, uuid `farmId` only; api-need (to file): `lossYear {count, valueTotal, trees}` in the summary, `all` included |
| chart months, lines | monthly-chart `year`, `months[].income`, `.expense`, `.cumulativeIncome`, `.cumulativeExpense` (null after the current month) | `fin-event.repo.ts:125-150`; 12 months Jan-Dec (service :118-125); the route summary still says «the last six months» (controller :52) — stale text |
| chart net, legend totals | summary `profit`, `income`, `expense` (same `farm_month_totals`, so the year net = profit) | no frontend subtraction |
| chart cross month | none | api-need (to file): `crossMonth` (YYYY-MM or null) |
| S0 pay day today | `GET /v1/finance/payroll-today` `wages[].today`, `.open`, `.count` (`openapi.json:20526`, DTO `payroll-today-response.dto.ts:44`) | the card's today-only total and the group names are not a field: api-need (to file); vault №10 left F-B5 out of the strip (`3.14-dashboard.md:200`) |
| S1 İşçilərə borc | signals `employeeDebt {on, amount, employeeCount, wageRowCount}` | the prototype counts «nəfər/briqada» balance rows; the backend counts salaried employees owed and open wage rows (service :150-161): see Q2 |
| S2 Gecikmiş alacaq | signals `overdueReceivables {on, partyCount, amountOpen}` | the alerts' `debt_overdue_in` rows (service :145-158) |
| S3 Norma altı | signals `belowNorm {on, count, days}`, query `belowNormDays` 0 / 1 / 7 / 30, default 7 | the app passes the alerts' period |
| S4 Baxım | signals `serviceDue {on, machineCount}` | |
| S5 Davamiyyət | signals `attendanceMonth {month, workerDays, crewHeadDays, staffDays}` only for a role with `FieldWorkSubject.ATTENDANCE` READ (service :42-44, :163) | VIEWER reads it (`rbac-matrix.ts:370-372`, W10 T-10.4); the route text «left out for the viewer» (controller :82) is stale |
| yield rows | season-yield `items[{farmId, productId, seasonId, varietyId, harvestGram}]` | per farm × product × variety: the merge by variety across farms, the total, the share %, and the «Sort qeyd olunmayıb» bucket are not fields: api-need (to file) |
| recent rows | recent-operations `items[{workEntryId, farmId, docNo, businessDate, taskTypeId, parcelId, status}]`, `limit` 1-20 default 5 | the journal's order (newest day first; prototype keeps the stored order); 403 for a reader without field-work READ (service :172-175); names joined from the app's catalogue and parcel reads |
| money mask | none | owner default OD-X-1 a (Q611, `docs/backend/FINAL-2026-12.md:28-42`, `:383`): Dashboard amounts show «—» without the money toggle; the backend does not mask the dashboard yet |

`docs/API_NEEDS.md` and `docs/backend/w9/BACKEND_REQUESTS.md` have no dashboard row yet (grep 2026-12-03).

## Open questions for the owner (proposed, not filed)

- Q1 Empty-year ticks: prototype «0, 0, 1, 1» (P:8768-8771, live qa-bağ). a) copy; b) only «0» when the year has no
  figure. Default b.
- Q2 «İşçilərə borc» count (P:14368, P:14373 «{n} nəfər/briqada»): a) show the backend's «{employeeCount} işçi ·
  {wageRowCount} iş qeydi»; b) keep the prototype text, BR for a party / crew count. Default b.
- Q3 Empty «Son əməliyyatlar» (live: head row, no text): a) same; b) a line «Hələ sahə işi yoxdur». Default a.
- Q4 Yield row figures «8035 kq» (P:8807, no thousands space) while the head says «19,61 t»: a) copy; b) the app's
  quantity format «8 035 kq». Default b.
- Q5 A recent row click (prototype none; the backend row carries `workEntryId` + `farmId` for the detail, Db2):
  a) none; b) open the entry detail. Default a.
