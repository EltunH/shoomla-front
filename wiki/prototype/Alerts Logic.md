---
type: prototype
updated: 2026-12-02
tags: [prototype, alerts, xeberdarliqlar, logic-map]
---
# Alerts (Xəbərdarlıqlar) - prototype logic map

The exact logic of the «Xəbərdarlıqlar» (alerts) screen and of the header bell in the canonical prototype
`sources/agri FMS.dc.html` (owner export 2026-11-03, repo copy): the signal engine `_alAdd`, every alert kind it builds
(text, condition, data, click target, role and money gate), the order, the «Görüldü» (seen) state, the category chips,
the below-norm period chips, the empty states, the list card and the bell. Owner rule [[Working Rules]] «Prototype logic
map»: a slice (group BF, slice BF2) reads this page, not the prototype code; the live check stays. Every line names its
P:line; re-check them after a new owner export. Neighbours: [[Shell Logic]] (bell markup, view guard), [[Materials Stock
Logic]] (the min-stock alert as an Anbar entry point), [[Irrigation Logic]] §7 (the three irrigation alerts).

Covered: markup P:226-229 (bell), P:2312-2359 (screen); logic P:14652-14785 (engine, sort, seen, chips, rows, counts,
bell), P:16874-16879 (bindings); inputs it reads P:7887 (`lockNotice`), P:7906-7920 (`_salPending`), P:9111-9125 (due
maps), P:9255-9265 (today's wage rows), P:10331-10360 (irrigation), P:11070-11106 (machinery), P:11826-11846
(agronomy), P:12160-12161 (maya), P:12389, P:12509-12512 (lots, shipments), P:14350-14353 (below-norm window),
P:14399-14400 (sales over harvest), P:14605, P:14648-14650 (attendance); roles P:7858-7871, P:8590-8594 (view guard),
P:6997 (nav item), P:8669 (page head).

## 1. Where it lives

| element | P:line | value |
|---|---|---|
| nav item | P:6997 | id `xeberdarliqlar`, «Xəbərdarlıqlar» / «Alerts», icon `bell-ring` |
| page head | P:8669 | «Xəbərdarlıqlar», sub «Bütün modullardan aktiv siqnallar — sətrə klik aid səhifəyə aparır»; no header button |
| view flag | P:16874 | `vAlerts = view === 'xeberdarliqlar'` |
| bell | P:226-229 | header button, title «Xəbərdarlıqlar», 36 × 36, border `#e2e8f0`, white, radius 9, `bell` 18 `#475569`; badge (when `bellHas`) absolute top -3 right -3, min-width 16, height 16, radius 999, `#ef4444`, white 10px / 700, border 2px white, padding 0 3px, text `bellCount` |
| `bellGo` | P:14785 | not Operator and not Aqronom → `view 'xeberdarliqlar'`, `mobileNavOpen false`; Operator / Aqronom: nothing happens (live: the page stays) |
| `bellHas` / `bellCount` | P:16879 | `bellHas = !isOperator && !isAgronom && alertsCount > 0`; `bellCount = String(alertsCount)` (no «99+» cap; live 98 under «Bütün bağlar») |

## 2. State and roles

| field | default (P:line) | written by |
|---|---|---|
| `alCat` | '' (P:14773) | category chip; a click on the active chip clears it (P:14775) |
| `alShowSeen` | false (P:14768) | the seen toggle (P:14784) |
| `userAlertSeen` | {} (P:14768) | «Görüldü» / «Geri qaytar» via `persistUser` (P:14771); ONE object in the shared store, not keyed by user: a row seen by one user is seen for everyone on that data |
| `cfgNaPeriod` | '7' (P:14351, P:14764) | the period chips (P:14764) and Reyestr › Tənzimləmələr «Norma-altı siqnal pəncərəsi» (P:10022): the same key |
| `activeFarm` | the header farm | farm switcher; every source filters by `farmMatch` (one farm, or all under «Bütün bağlar») |

| rule | P:line | effect |
|---|---|---|
| nav permission default | P:7864-7869 | Sahib 2; Mühasib 1 (`xeberdarliqlar` in its list, P:7867); Aqronom 1 (P:7866); Baxış 1; Operator 0 (nav only Sahə işləri and Anbar). Owner data `cfgRolePerms`: live the Mühasib test user has no nav item, qa-aqronom has it |
| view guard | P:8590-8594 | a role on a view it may not see (also through the bell) → the first allowed view, toast «Bu modul rolunuza açıq deyil.» (live: Mühasib test bell click leaves «İdarə paneli») |
| money gate | P:14656 | `_alMoney = canSeeMoney()` (P:7871: Sahib / unknown role, else perm on `maliyye` > 0): without it EVERY alert of category «Maliyyə» is dropped (not only its amount) |
| fuel loss amount | P:14731 | the «sayım fərqi» sub adds « · itki dəyəri {fmt}» only with `_alMoney` (a Texnika row) |
| period chip write | P:14764 | `persistUser({cfgNaPeriod})`, toast «Norma-altı dövrü: {label}»; goes through the central write gate ([[Shell Logic]]): a read-only role on this view gets «Rolunuz bu modulda YALNIZ BAXIR …» and nothing is saved (code read, not verified live) |

## 3. The engine `_alAdd` (P:14655-14656)

`_alAdd(cat, sev, icon, title, sub, go)`: drops a «Maliyyə» alert without money read, else pushes
`{cat, sev, icon, title, sub, go, rowKey: icon + '·' + title}`. Every alert is derived on render from live data; a
solved cause drops its row by itself (P:14765 «həll olunan özü itir»). Categories used: «Maliyyə», «Sahə», «Torpaq»,
«Anbar», «Texnika», «Aqronom», «Suvarma». Severity `red` or `amber`.

Formatting helpers: `fmt` money «1 900 ₼» (P:8338-8344, [[Materials Stock Logic]] §1); `dmy` «01.11.2026»; `dateAz` «15 Noyabr 2026»;
`qtyKgStr` kilograms. `_dueDaysLate(d)` (P:9125) = 0 when no date or d ≥ today, else max(1, days between).

### 3.1 Catalogue: every kind, in the push order (before the sort)

Column «code» = the backend `AlertResponseDTO.code` that carries it (`api/openapi.json:53920-53958`); «—» = the contract
has no such code.

| # | cat · sev · icon | title / sub (verbatim) | condition and data | click → | P:line | code |
|---|---|---|---|---|---|---|
| A1 | Maliyyə · amber · `lock` | «{who} dövr kilidini dəyişdi» / «{diff without «dövr kilidi: »} · {when} — Maliyyədəki kilid çipində «Gördüm»» | `lockNotice()` (P:7887): the newest audit row «dövr bağlandı» / «kilid götürüldü» by a non-Sahib role, unless a later «kilid bildirişi görüldü»; shown only to the Sahib | Maliyyə with the lock modal (`lockAsk`, draft = current lock, reason '') | P:14657 | `period_lock_changed` |
| A2 | Maliyyə · red if late else amber · `wallet` | «{Ay YYYY} maaşları hazırdır — təsdiq gözləyir · {n} işçi · {fmt sum}[ · {farm} under «Bütün bağlar»]» / «ödəniş günü {dmy due}[ · gecikib {N} gün \| · BU GÜN] — klik: yoxla və təsdiqlə» or «ödəniş günü yazılmayıb — klik: …» | `_salPending().groups` per farm × month (P:7906-7920: months after the salary start with monthly staff not yet booked; `due` = earliest pay day of the group); `late = _dueDaysLate(due)` | opens the salary dialog for that month (`salaryOpen`, `salaryMonth`, tapşıran / ödəyən = the Sahib's name) over the alerts page (live) | P:14660 | `salary_pending` |
| A3 | Maliyyə · amber · `calendar-x` | «Maaş uçotunun başlanğıc ayı yazılmayıb — maaşlar avtomatik hazırlanmır» / «{farms} — Reyestr → Tənzimləmələr → Əmək & Ödəniş (yalnız Sahib, bir dəfə)» | `_salPending().noStart` (farms without a salary start month) | Reyestr › Tənzimləmələr | P:14661 | `salary_start_missing` |
| A4 | Maliyyə · amber · `calendar-x` | «{n} aylıq işçinin ödəniş günü yazılmayıb — maaş gecikməsi izlənmir» / «{names} — Reyestr → İşçilər → işçini redaktə et» | `_salPending().noPay` | Reyestr › İşçilər | P:14662 | `payday_missing` |
| A5 | Maliyyə · amber · `hand-coins` | «BU GÜN işçi ödəniş günüdür ({first 3 names}[ +n])» / «bu gün ödəniləcək: {fmt} · {n} kateqoriya/briqada — qrafik: Reyestr → Günəmuzd kateqoriyaları (qrafiksiz kateqoriya — Tənzimləmələr)» | `_tdWk` = today's wage out-rows (P:9255, P:9264-9265) | Maliyyə › Kassa & Balanslar, section «Bu gün» (`kbSec today`) | P:14664 | — |
| A6 | Maliyyə · red · `alarm-clock` | «{party} — ödəniş gecikib {N} gün» / «verəcək: {fmt open out} — sətirdən «Ödə» ilə bağla» | per balance row of the farm: earliest open due date of what we owe (`_dueOutMap`, P:9113-9119: unpaid expense / capex with a due date, salary and wage dues, credit purchases) is past | Kassa & Balanslar, Verəcəklər (`kbSec apK`) | P:14665-14666 | `debt_overdue_out` |
| A7 | Maliyyə · red · `hourglass` | «{party} — nisyə gecikib {N} gün» / «alacaq: {fmt nisyə of party × farm} — «Ödəniş al» ilə bağla» | earliest due date of the party's OPEN nisyə rows (`_dueInMap`, P:9123-9124) is past | Kassa & Balanslar, Alacaqlar (`kbSec arK`) | P:14667 | `debt_overdue_in` |
| A8 | Maliyyə · amber · `alarm-clock` | «{party} — BU GÜN ödəniş günüdür (verəcək)» / «verəcək: {fmt} — sətirdən «Ödə» ilə bağla» | that due date is today (D-19) | Verəcəklər | P:14669 | `debt_due_today_out` |
| A9 | Maliyyə · amber · `hourglass` | «{party} — BU GÜN ödəniş günüdür (alacaq — nisyə)» / «alacaq: {fmt}» or «qalıq borc: {fmt} (balans)», then « — müştəriyə xatırlat / «Ödəniş al»» | nisyə due today; the open nisyə amount, else the positive balance | Alacaqlar | P:14670 | `debt_due_today_in` |
| A10 | Maliyyə · amber · `alert-triangle` | «Maya NATAMAMDIR — qiymətsiz sərf var» / `mayaNoPriceStr` cut to 160 chars («Sezonda {n} material sərfinin mənbəyində alış qiyməti yoxdur — maya NATAMAMDIR: {first 3} …. Həll: Materiallar & Anbar → «Toplu qiymət ver» (retro, pul hərəkətsiz).») | season uses from unpriced batches (P:12160-12161) | Maliyyə › Maya | P:14671 | `maya_incomplete` |
| A11 | Sahə · amber · `user-x` | «Davamiyyət: {n} işçi bu gün heç bir işə təyin olunmayıb» / «{names} — gəlib işarələnib, amma bu günün heç bir iş faktında (Tamamlada) adı yoxdur» | today's attendance staff not in any non-void work row of today (P:14648-14650) | Sahə işləri › Davamiyyət | P:14672 | `attendance_unassigned_today` |
| A12 | Sahə · amber · `clipboard-check` | «Təsdiq gözləyən davamiyyət: {n} qeyd (keçmiş günə yazılıb)» / «{dmy} — {who} · … — Davamiyyət tabelində tarixi seçib «Təsdiqlə» (yalnız Sahib)» | attendance rows with `pending` (P:14605) | Davamiyyət on the first row's date and farm | P:14673 | `attendance_pending` |
| A13 | Maliyyə · amber · `scale` | «{farm} · {sort} — satış yığımı üstələyir» / «yığılıb {h} kq · satılıb {s} kq · fərq −{q} kq — yığım faktını və ya satış qeydini yoxla» | per farm × sort: harvested − sold < 0 (P:14399-14400) | Maliyyə › Gəlir | P:14674 | `sales_exceed_harvest` |
| A14 | Sahə · amber · `trending-down` | «{Sİ-n} · {type} — norma altı» / «{block} · {date} · səbəb: {reason \| —}» | work row with `normaAlti`, not void, its date inside the period window (P:14350-14353: `cfgNaPeriod` days back incl. today; 0 = all) | Sahə işləri with that entry's detail | P:14676 | `norma_below` |
| A15 | Sahə · amber · `droplets` | «{Sİ-n} · {type} — doza kənarı» / «{block} · {date} · {material ±pct%, …} · səbəb: {reason \| —}» | `dozaKen`, not void, the season of its day still open (no period window) | the entry detail | P:14677-14678 | `dose_deviation` |
| A16 | Sahə · amber · `clock` | «{Sİ-n} · {type} — plan tarixi keçib, tamamlanmayıb» / «{block} · {date} — Tamamla və ya ləğv et» | status «gözləyir», date < today | the entry detail | P:14679 | `plan_overdue` |
| A17 | Sahə · amber · `shield-alert` | «{block} — PHI pəncərəsi aktivdir» / ««{material}» — təhlükəsiz yığım {dmy}-dən (MRL/ixrac riski)» | per block the latest (work date + catalogue `phi`) still after today, over done / partial rows with used materials | Sahə işləri | P:14680-14686 | `phi_window` |
| A18 | Suvarma · amber · `droplets` | «{kv} — bu gün suvarma günüdür» / `_irRule` («7 gündən bir · 6 saat»); «{kv} — suvarma gecikib» / «{dmy prev} suvarma günü idi · {rule}»; «{kv} — suvarma qrafikinizi {who} sonlandırdı» / «səbəb: {reason \| —}» | running schedule due today / overdue (P:10358-10359, [[Irrigation Logic]] `_irInfo`); a schedule of mine ended by someone else in the last 7 days (P:10360, no farm filter) | «Suvarma & Göllər» › Qrafik | P:14688 | `irrigation_due_today`, `irrigation_overdue`, `irrigation_plan_ended_by_other` |
| A19 | Sahə · amber · `shield-alert` / `droplets` | «{block} — sahəyə çıxış məhduddur (əl işləri \| maşınla işlər)» or «{block} — suvarma gözləməsi (yağış tipli suvarma)» / ««{material}» vurulub — {label} {dmy}-dən təhlükəsizdir» | catalogue `reiH`, `reiM` (days), `wash` (hours → days, none on drip / canal irrigation); latest end per farm × block × kind still after today | Sahə işləri | P:14689-14698 | `rei_hand_window`, `rei_machine_window`, `wash_window` |
| A20 | Aqronom · amber · `leaf` | «{AQ-n} — tövsiyə gecikib {N} gün» / «{farm} · {kv} · {sorts} · {target} · son tarix {dmy}» | open / in-work recommendation past its due date (P:11831, P:11836) | Aqronomluq | P:14699 | — |
| A21 | Aqronom · amber · `clipboard-check` | «{AQ-n} — nəticə qiymətləndirilməyib ({N} gün)» / «{where} · {target} · təsirli oldu, yoxsa təkrar lazımdır?» | executed ≥ 5 days ago, no evaluation (P:11839, P:11846) | Aqronomluq | P:14700 | — |
| A22 | Texnika · amber · `wrench` | «{machine} — BAXIM VAXTIDIR» / «BAXIM VAXTIDIR — hədəf {target} h, cari {hours} h» | counter ≥ next service (P:11106) | Texnika | P:14701 | `machine_service_due` |
| A23 | Anbar · amber · `package-open` | «{material} — anbar qalığı minimumdan aşağı» / «{farm}: qalıq {cur} {unit} < min {minQ} — alış planla» | catalogue `minQ` > 0; per farm sum of the user `anbarda` rows (+ deltas), only farms that have such a row | Materiallar › Anbar, state filter «Anbarda» | P:14702-14712 | `stock_below_min` |
| A24 | Maliyyə · amber · `truck` | ≤ 3: «{GS-n} — {age} gündür açıqdır (hədd {days} gün)» / «{party} · {product} · sonlandırılmayıb»; > 3: «{n} göndərmə xatırlatma həddini keçib» / «ən köhnəsi {N} gün · sonlandırın və ya həddi dəyişin» | open shipments past their reminder days (P:12509-12512) | ≤ 3: Göndərmələr with that card; > 3: Göndərmələr, filter «açıq», page 1 | P:14713-14715 | `shipment_open_long` |
| A25 | Maliyyə · amber · `archive` | «{L-id} — {age} gündür açıqdır (hədd {warnDays} gün)» / «{product} · qalıq {kg} · {location} — sat və ya yekunlaşdır» | open lot older than its own `warnDays` | Saxlama lotları, that lot's detail | P:14716-14719 | — |
| A26 | Maliyyə · amber · `alert-triangle` | «{L-id} — lot mayası NATAMAMDIR» / «lota {fmt} xərc bağlanıb, amma istehsal mayası (yığım faktı / sezon xərci) hələ yoxdur — ₼/kq hesablanmır» | lot costs > 0, production cost missing | the lot detail | P:14720 | — |
| A27 | Maliyyə · amber · `check-circle-2` | «{L-id} — qalıq 0, yekunlaşdırmaq olar» / «{product} tam satılıb, lot isə açıq qalıb — avto-bağlama yoxdur, Sahib «Yekunlaşdır» bassın» | qty > 0 and remaining ≤ 0.004 | the lot detail | P:14721 | — |
| A28 | Texnika · amber · `fuel` | «{tank} — yanacaq minimum həddən aşağıdır» / «qalıq {b} L · hədd {min} L — alış planlaşdırın» | tank balance < its `minL` | Texnika › Yanacaq | P:14725 | `fuel_tank_low` |
| A29 | Texnika · red · `fuel` | «{tank} — 2+ ardıcıl sayım ƏSKİK çıxır» / «itki/oğurluq/kalibr araşdırın — təkrarlanan əskik ciddi siqnaldır» | two or more counts in a row short | Yanacaq | P:14726 | `fuel_count_shortage_streak` |
| A30 | Texnika · amber · `fuel` | «{tank} — sayım fərqi {diff} L ({pct}%)» / «tolerans {tol}%[ · itki dəyəri {fmt}] — {YN-n}» | the tank's last count short by more than `cfgFuelTol` % | Yanacaq | P:14727-14731 | `fuel_count_variance` |
| A31 | Texnika · amber · `fuel` | «{machine} — yanacaq sərfi normadan yuxarı» / «{lph} L/m-saat · norma {norm} L/m-saat (iş qeydinə bağlı verilmələr)» | `_mxFuelInfo[m].warn` (P:11083) | Yanacaq | P:14732 | `fuel_norm_exceeded` |
| A32 | Texnika · red / amber · `tractor` | «{machine} — müayinə/sığorta VAXTI KEÇİB» / «{dmy} — {N} gün əvvəl bitib»; «{machine} — müayinə/sığorta vaxtı yaxınlaşır» / «{dmy} — {N} gün qalıb» | inspection date past (red) or ≤ 14 days ahead (amber) | Texnika › Texnika | P:14733-14738 | `machine_inspection_due` |
| A33 | Anbar · amber · `package` | «{party} — tara {N} gündür kənarda» / «{qty type, …} — qaytarma və ya «onlarda qaldı» qəbzi yazın» | a party holds the farm's tara and its oldest in-scope batch is older than `cfgTaraDays` (default 30) | Materiallar › Tara | P:14739-14750 | — |
| A34 | Torpaq · red · `calendar-clock` | «{product} bağı · {kv} — icarə müqaviləsinin vaxtı keçib» / «bitmə: {dateAz} — yenilənməlidir» | tenure not «Mülkiyyət», lease end < today | Bağlar & Torpaq with that kvartal | P:14751-14756 | `lease_expired` |
| A35 | Torpaq · amber · `calendar-clock` | «{product} bağı · {kv} — icarənin bitməsinə {N} gün qalır» / «bitmə: {dateAz}» | days to lease end < `cfgLeaseDays` (default 180) | that kvartal | P:14757 | `lease_expiring` |
| A36 | Torpaq · amber · `sprout` | «{product} bağı · {kv} — {N} cərgə sortsuz» / «əkməni qeyd edin (boş cərgə aqro-plana düşmür)» | kvartal rows − planted rows > 0 | that kvartal | P:14758-14759 | `rows_unplanted` |

Backend codes with no prototype alert: `phi_sold` (owner 2026-11-07, vault `3.13-alerts.md:127` «PHI müddətində
yığılmış məhsul satılıb», Sahə, amber) and `fuel_recount_due` (owner §37, vault `3.12-machinery.md:364`, Texnika, amber;
the tank «yenidən sayılmalıdır», `OWNER-QERARLAR-2.md:180`).

### 3.2 Order, keys, counts

| rule | P:line | effect |
|---|---|---|
| sort | P:14760-14761 | stable sort red before amber; inside a severity the push order of §3.1 |
| seen key `_alKey` | P:14767 | `{cat}\|{icon}\|{title with every number replaced by #}` (so «gecikib 31 gün» and «gecikib 32 gün» share a key) |
| seen set | P:14771 | `userAlertSeen[key] = today`; un-seeing deletes it; each write also drops keys of alerts no longer live |
| visible | P:14772 | `alShowSeen` → only seen rows; else only unseen rows |
| `alertsCount` | P:14783 | unseen alerts of every category (the bell and the head) |
| chip counts | P:14774 | over the visible set; «Hamısı» = all visible |

## 4. Screen (markup P:2312-2359)

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| period row | P:2315-2322, P:14762-14764, P:16879 | flex gap 8 wrap, margin-bottom 10; label 12px / 600 `#64748b` «Norma-altı siqnalların dövrü » + 500 `#94a3b8` «— yalnız norma-altı siqnallara təsir edir» + «:» | shown only when the farm has a non-void below-norm row AND the chip «Sahə» is active (`naPeriodHas && alCat === 'Sahə'`); chips «Bu gün» (1), «Son 7 gün» (7), «Son 30 gün» (30), «Hamısı» (0): border 1px, radius 8, padding 6px 12px, 12px / 600; active `#16a34a` border, `#f0fdf4`, `#15803d`; else `#e2e8f0`, white, `#64748b` |
| category chips | P:2324-2328, P:14774-14776 | flex gap 8 wrap, margin-bottom 14; `agri-ghost`, padding 7px 14px, radius 999, 12.5px / 600, border 1px | fixed list «Hamısı», «Maliyyə», «Sahə», «Torpaq», «Anbar», «Texnika», «Göllər», «Aqronom», each «{label} · {n}», zero counts shown; active green as above, else `#e2e8f0` white `#475569`. No chip for «Suvarma»: the irrigation rows count only in «Hamısı»; «Göllər» is always 0 (its lake alerts were removed, N5, P:14687) |
| seen toggle | P:2329-2331, P:14784 | row flex end, margin -6px 0 10px; button min-height 36, border `#e2e8f0`, white, radius 8, padding 6px 12px, 12px / 600 `#64748b` | shown when some alert is seen or the seen view is on; ««Görüldü» olanlar: {n} — göstər» / «← Aktiv siqnallara qayıt» |
| empty | P:2332-2337, P:16878 | flex gap 10, `#f0fdf4`, border `#bbf7d0`, radius 12, padding 16px 18px; `shield-check` 18 `#16a34a`; text 13.5px / 600 `#15803d` | no row in the current view: «Aktiv xəbərdarlıq yoxdur — hər şey qaydasındadır» when `alertsCount` = 0, else «Bu kateqoriyada aktiv siqnal yoxdur» (also the seen view with a filter) |
| list card | P:2338-2344 | white, border `#e2e8f0`, radius 14, overflow hidden; head flex gap 8, padding 13px 16px, `#f8fafc`: `bell-ring` 15 `#b45309`, 12.5px / 700 `#334155` count, 12px `#64748b` «— sətrə klik aid səhifəyə aparır · həll olunan özü itir» | count «{alertsCount} aktiv siqnal» or, in the seen view, «{n} «görüldü» siqnal» (P:16879); the head count ignores the category filter |
| row | P:2345-2355, P:14777-14782 | `agri-row` (hover tint), flex centre gap 13, padding 13px 16px, border-top `#f1f5f9`, pointer, min-height 48, seen rows `opacity .55` | icon box 34 × 34 radius 9 (`#fef2f2` red / `#fffbeb` amber), icon 17 (`#dc2626` / `#b45309`); title 13.5px / 600 `#0f172a`; sub 12px `#64748b` line-height 1.45 margin-top 2; category chip 10.5px / 700 uppercase letter-spacing .04em `#94a3b8` on `#f8fafc` border `#e2e8f0` radius 6 padding 3px 8px; «Görüldü» / «Geri qaytar» min-height 36, border `#e2e8f0`, radius 8, padding 6px 11px, 12px / 600 `#475569` (stops the row click); `chevron-right` 15 `#cbd5e1` |
| row click | P:2346 | the alert's `go` (§3.1) |
| paging | — | none: every row in one list (live 98 rows under «Bütün bağlar») |

## 5. Edge behaviour

- A second click on the active chip clears the filter (P:14775; live «Hamısı» green again).
- A period pick re-renders at once; the chips «Sahə · n» and «Hamısı · n» follow (live «Bu gün» → «Sahə · 0»,
  «Hamısı · 23»); the period row stays while «Sahə» is active even at 0 rows.
- «Görüldü» on a row: the row leaves the list, «{n} aktiv siqnal» and the bell drop by one, the toggle counts it; in the
  seen view «Geri qaytar» brings it back (live: 23 → 22 → 23).
- A seen alert whose number changes stays seen (key without numbers); a seen alert that resolves and comes back later
  after a «Görüldü» write in between is unseen again (P:14771 drops dead keys on each write).
- «Bütün bağlar»: every farm's alerts (live 98), salary rows name the farm (P:14660).
- No Escape, keyboard or failed-read paths: the data is local.

## Live checks

2026-12-02, owner export `agri-data-2026-11-03.json`, prototype served from `sources/`:
`scripts/parity/bf/bf0-alerts-proto.mjs` (out `scripts/parity/bf/out/bf0-alerts-proto-1280.txt`),
`bf0b-alerts-proto.mjs` (`bf0b-alerts-proto-1280.txt`, `bf0b-alerts-proto-390.txt`), `bf0c-alerts-farms.mjs`
(`bf0c-alerts-farms.txt`).
- Sahib, Quba Bağı: bell 36 × 36 badge «26»; head «26 aktiv siqnal», chips «Hamısı · 26», «Maliyyə · 11», «Sahə · 3»,
  «Torpaq · 4», «Anbar · 4», «Texnika · 3», «Göllər · 0», «Aqronom · 1»; toggle ««Görüldü» olanlar: 1 — göstər» (the
  owner data has one seen key). First rows (red first): «Oktyabr 2026 maaşları hazırdır — təsdiq gözləyir · 3 işçi · 1 900
  ₼» / «ödəniş günü 01.11.2026 · gecikib 31 gün — klik: yoxla və təsdiqlə», «Bəxtiyar Vahabzadə — ödəniş gecikib 92 gün» /
  «verəcək: 1 200 ₼ — sətirdən «Ödə» ilə bağla», «Əsas çən — 2+ ardıcıl sayım ƏSKİK çıxır», «Alma bağı · 3-cü kvartal —
  icarə müqaviləsinin vaxtı keçib» / «bitmə: 15 Noyabr 2026 — yenilənməlidir»; amber «salam — anbar qalığı minimumdan
  aşağı» / «Quba Bağı: qalıq 2 litr < min 50 — alış planla», «15 göndərmə xatırlatma həddini keçib», «Bakı Marketləri
  ASC — tara 111 gündür kənarda» / «20 Plastik yeşik — …», «Şaftalı bağı · 2-ci kvartal — 14 cərgə sortsuz». Icon box
  red `rgb(254, 242, 242)`, amber `rgb(255, 251, 235)`; category chip text upper case («MALIYYƏ»).
- Chips: «Göllər» → empty «Bu kateqoriyada aktiv siqnal yoxdur»; «Sahə» → the period row (owner data `cfgNaPeriod`
  '0': «Hamısı» active); «Bu gün» → «Sahə · 0», «Hamısı · 23».
- «Görüldü» on the salary row → head «22 aktiv siqnal», bell «22», toggle «… 2 — göstər»; seen view head «2 «görüldü»
  siqnal», toggle «← Aktiv siqnallara qayıt», chips count the seen rows; «Geri qaytar» → «1 «görüldü» siqnal», bell 23.
- Row clicks: salary → the salary dialog «Oktyabr 2026 maaşları» over the alerts page; debt → Maliyyə Kassa; fuel →
  Texnika › Yanacaq; lease / rows → Bağlar & Torpaq; sales over harvest → Gəlir; agronomy → «Aqronom tövsiyələri»; min
  stock and tara → Materiallar & Anbar; shipments → Göndərmələr; norma altı → Sahə işləri with the detail «Sİ-055 ·
  27.08.2026 · Parsinka basdırma»; doza kənarı → Sahə işləri.
- «Bütün bağlar»: bell «98», «Maliyyə · 40», «Torpaq · 37». Per farm: Şamaxı 2, Test 3, QA-Bağ 18, QA-SEZON 65,
  QA-SEZON-2 0 → the green empty card «Aktiv xəbərdarlıq yoxdur — hər şey qaydasındadır» and no badge.
- Roles: Operator kamran — bell shown, no badge, click does nothing, no nav item; qa-aqronom — bell without badge and
  inert, nav item shown, 46 rows, «Maliyyə · 0», an irrigation row «Gilas bağı · 2-ci kvartal — bu gün suvarma günüdür» /
  «7 gündən bir · 6 saat» with category «SUVARMA», counted in «Hamısı · 46» but in no chip; Mühasib test — badge «26»,
  no nav item, bell click stays on «İdarə paneli» (view guard); qa-baxis — 65 with «Maliyyə · 19»; qa-muhasib — badge 65,
  no nav item.
- 390: no horizontal overflow; chips wrap in three rows; a row 360 wide, 196-228 high (title and sub wrap beside the
  category chip and «Görüldü»).
- Not verified live: the lock alert (no delegate lock change in the data), A5 «BU GÜN işçi ödəniş günüdür», A11 / A12
  attendance, the PHI / REI rows, the lot rows, the machine service and inspection rows, the «ended by other» irrigation
  row, a read-only role's period pick.

## What the app gets from the backend (not frontend formulas)

Owner rule «the backend calculates everything»: every condition, count, threshold, date difference and amount of §3 is
the backend's. Contract `GET /v1/alerts?farmId=<uuid|all>&belowNormDays=&category=&page=&limit=` and `GET
/v1/alerts/summary` (`api/openapi.json:31659-31830`, `:31831`): «Derived on read …; RED first, then the catalogue order,
the farm, the day, the target. No text or link: the client builds them from code and the ids»; OWNER, ACCOUNTANT,
MANAGER, VIEWER read, AGRONOMIST and OPERATOR 403. Row `AlertResponseDTO` (`:53917-54479`): `code`, `category`
(FINANCE, FIELD, LAND, STOCK, MACHINERY, IRRIGATION), `severity` (RED, AMBER), `farmId` and typed ids / figures
(`partyId`, `workEntryId`, `saleId`, `docNo`, `businessDate`, `dueDate`, `salaryMonth`, `overdueDays`, `amountOpen`,
`parcelId`, `safeOn`, `employeeIds`, `leaseEnd`, `remainingDays`, `rowsUnplanted`, `materialId`, `inStockMilli`,
`minMilli`, `machineId`, …, `planId`). Summary `{total, byCategory{finance, field, land, stock, machinery, irrigation},
bySeverity{red, amber}}` (`:54481-54553`). The app joins names (party, parcel, material, machine, employee, user) from
its own reads and words the title and sub from §3.1.

Contract gaps against this map (planned as AN / BR rows in the BF2 inventories `docs/inventory/drafts/bf2a-alerts-screen.md`
.. `bf2d-alerts-stock-machinery.md`): A5 (today's wage pay day), A20 / A21 (agronomy, and no AGRONOMY category),
A25-A27 (storage lots), A33 (tara out long), the «Görüldü» state (backend: no seen state, vault `3.13-alerts.md`
3.13.10.6 №18; owner OQ2 §49 Z-12 «Görüldü sonra»), the money gate on whole «Maliyyə» rows (P:14656; the route masks
nothing today, `docs/backend/FINAL-2026-12.md` «Finance screens»), the names the sub lines need (A4 names from
`employeeIds`, A11 the same, A12 has no employee list on the row), AGRONOMIST read (BR-14).
