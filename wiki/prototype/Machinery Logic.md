---
type: prototype
updated: 2026-12-04
tags: [prototype, machinery, texnika, logic-map]
---
# Texnika - prototype logic map

The exact logic of the «Texnika» screen (view `texnika`, app route today a placeholder in `src/app/router.tsx`) in the
canonical prototype `sources/agri FMS.dc.html` (owner export 2026-11-03, repo copy): the tab chips «Özügedən · N» /
«Aqreqat · N» / «Yanacaq», the machine list, the opened machine card (KPIs, tabs «İş tarixçəsi» / «Xərclər» / «Baxım» /
«Dəyər», «Baxım yaz», «Redaktə», «Xərc yaz», «Texnikanı sil»), the add / edit modal, the service modal, the delete
confirm, what each write stores and which screens read it, each role and orchard, 1280 vs phone, and what the real
backend gives. The «Yanacaq» tab (tanks, FIFO, journal, its seven dialogs) is on [[Machinery Fuel Logic]]. Owner rule
[[Working Rules]] «Prototype logic map»: the TX slices read these two pages, not the prototype code; the live check
stays. Every line names its P:line (prototype), a backend file:line (repo `C:\Users\user\Desktop\Shoomla Backend`) or a
measured value (`scripts/parity/tx/out/`); re-check the P:lines after a new owner export.

Covered here: markup P:2519-2599 (`vTexnika`, machine tabs), modals P:3709-3778; logic P:11060-11112 (block «A7
TEXNİKA»), P:11134-11200 (add / edit / service / delete), P:11202-11270 (tabs, card detail, work history); bindings
P:16833-16855; role cells P:7864-7869, write gates P:7576-7586 and P:8587-8588; nav P:6995; modal CSS P:36-59.

Neighbours (not repeated here): [[Machinery Fuel Logic]] (the «Yanacaq» tab), [[Shell Logic]] (page head frame: Texnika
has no `titleMap` entry, so empty title and subtitle; nav; view guard; read-only banner), [[Field Work Drawer Logic]] §5
(machine / aqreqat / driver block of the plan), [[Field Work Complete Pay Logic]] (motor hours and fuel at completion),
[[Field Work Detail Logic]] (machine box of a work entry), [[Finance Expense Drawer Logic]] («Texnika» select, «+ Yeni
texnika əlavə et…» opens this screen's add modal with `mxFromXc`), [[Materials Stock Logic]] §6 (Texnika / Aqreqat
mirror), [[Dashboard Logic]] S4, [[Alerts Logic]] A22, A28-A32, [[Finance Maya Explain Logic]] (fuel use rows),
[[Audit Logic]] (module «Texnika» / «Yanacaq» actions).

## 1. Where it lives, roles

| element | P:line | value |
|---|---|---|
| nav item | P:6995 | id `texnika`, «Texnika» / «Machinery», icon `tractor` |
| view flag | P:16833 | `vTexnika = view === 'texnika'` |
| shell title | P:8656-8670 | no `titleMap` / `actionMap` entry: empty title and subtitle, no page button ([[Shell Logic]]) |
| write flag `_cwCur` | P:8587-8588 | Sahib ∨ unknown role ∨ cell(`texnika`) ≥ 2 |
| `mxAddTopHas` | P:16837 | tab ≠ yanacaq ∧ list not empty ∧ `_cwCur` (top «Özügedən / Aqreqat əlavə et») |
| `mxCanAdd` | P:16837 | `_cwCur` (the «+ …» button of the empty box) |
| other buttons | P:2559-2561, P:2592, P:2612-2615 | «Baxım yaz», «Redaktə», «Xərc yaz», «Texnikanı sil» and every fuel button carry NO role flag: shown to every role that sees the page |
| central write gate | P:7576-7586 | `persistUser` refuses any write of a role whose cell of the CURRENT view is 1: toast «!» «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.», an audit row `{module 'Texnika', action 'rədd edildi', diff 'YALNIZ BAXIR rejimində yazı cəhdi — bloklandı'}`; the modal still closes (its save calls `set({…Ask:null})` after) |

Role cells (`_rolePermDefault` P:7864-7869, overridden by `cfgRolePerms` in the owner data):

| role | P:line | `texnika` cell | what the screen shows (live 1280, `tx0-roles-1280.txt`) |
|---|---|---|---|
| Sahib | P:7864 | 2 | everything |
| Operator (briqadir) | P:7865 | 0 | no nav item (kamran, qa, qa-operator) |
| Aqronom | P:7866 | 0 | no nav item (qa-aqronom) |
| Mühasib | P:7867 | 1 (owner data also 1) | nav item; no add buttons; every card and fuel button shown; «Baxım yaz» → modal opens, save → the «YALNIZ BAXIR» toast, modal closes, audit «Texnika · rədd edildi … · Mühasib» |
| Baxış | P:7868 | 1; owner data «QA-S Baxış» = 1 | same as Mühasib (qa-baxis, scope QA-SEZON: 4 + 2 machines) |
| Menecer | P:7858 | no such role in the prototype (`roleNamesAll` = Sahib, Operator (briqadir), Aqronom, Baxış + custom roles) | backend MANAGER writes (§13) |
| unknown role | P:8586 | sees and writes everything | old demo accounts |

Orchards: the machine list is `userMachines` filtered by `farmMatch(m.farm || 'f1')` (P:11064): one orchard → its
machines; «Bütün bağlar» → every orchard's (live: «Özügedən · 7», «Aqreqat · 4», the top add button shown, a new machine
goes to `f1` there, P:11173). Empty orchard (Şamaxı Bağı, Test): «Özügedən · 0», «Aqreqat · 0», the empty box (§3). A
user with a farm scope (qa-* users, QA-SEZON) sees only that orchard.

## 2. Data

`userMachines` record (create P:11173-11175, edit P:11166, service P:11193):

| field | value |
|---|---|
| `id` | `'mx' + Date.now()` |
| `kind` | `'ozugeden'` (self-propelled) or `'aqreqat'` (implement); a missing kind reads as özügedən (P:11093, seed «Belarus MTZ-82» has none) |
| `ad` | name, trimmed |
| `nov` | type: `mxF.nov ∨ (özügedən ? 'Traktor' : 'Kotan')` — but the open handler always sets `nov 'Traktor'` (P:11162), so an aqreqat saved without touching «Növ» stores `'Traktor'` while the select shows «Kotan» (live W2: «TX0 Kotan / Traktor · Quba Bağı») |
| `model` | trimmed, may be '' |
| `farm` | active orchard; «Bütün bağlar» → `'f1'` |
| `buyYear` | `parseInt(buyYear) ∨ this year` |
| `buyPrice` | `nn(buyPrice)` (> 0 required) |
| `life` | `nn(life) ∨ 10` (0 or empty → 10; live W2) |
| `baseHours`, `nextServiceH`, `driver`, `normLh` | özügedən only (`nn`), aqreqat → 0 / '' |
| `inspDate` | ISO date or null (both kinds, but the field is only in the özügedən form) |
| `tankL` | `nn(tankL)` (both kinds) |
| `who`, `when` | current user name, `nowStr()` |

`userMachineService` record (P:11192): `{id 'msv'+Date.now(), mid, date (ISO), atH, nextH (nn or null), note (trimmed),
who, when}`, newest first. `userMachNov` (P:11139-11149): `{ozugeden:[names], aqreqat:[names]}` - user-added types.

Owner data (`tx0-read-1280.txt` V0): 11 machines - Quba Bağı (f1) «Belarus MTZ-82» (no kind, Traktor, 45 000 ₼, base
3 200, next 3 250), «Test aqreqati» (aqreqat, Qoşqu, 14 000 ₼), «dwadwwq» (Traktor, 12 500 ₼, tank 2 000); QA-Bağ
«QA-Traktor» (driver QA-Samir Sürücülü, base 100, next 105 → due), «QA-Kotan»; QA-SEZON four özügedən (MTZ-1 with insp
2026-11-01, MTZ-2, Yük maşını GAZ base 80 000, Kombayn) and two aqreqat. Six service rows (four on Belarus, two on
MTZ-1). Four Məsrəf rows with `machineId` (MS-018 Yanacaq 150, MS-019 Təmir 250, MS-047 Təmir 150 on Belarus; MS-065
«Texnika təmiri» 90 on QA-Traktor). Drivers (`userStaff.isDriver`): Mirzə Hüseynli (f1, hourly), QA-Samir Sürücülü,
QA-S Kamran Sürücüyev (daily), QA-S Fərid Saatçı.

## 3. Per-machine figures (P:11066-11112, P:11204-11246)

| figure | P:line | formula |
|---|---|---|
| used hours `use` | P:11066 | Σ `machineHours` of work entries with `machineId = m.id`, status not «ləğv» and not «gözləyir», hours > 0; rounded to 0.1 |
| counter `totH` | P:11071 | `nn(baseHours) + use`, 0.1 |
| life | P:11072 | `max(1, nn(life) ∨ 10)` |
| yearly amortization | P:11072 | `round2(buyPrice ÷ life)` |
| age | P:11073 | `max(0, this year − (parseInt(buyYear) ∨ this year))` - whole calendar years |
| accumulated | P:11074 | `min(buyPrice, round2(yearly × age))`; residual = buyPrice − accumulated |
| expense split | P:11067-11069 | `finAct()` rows `kind 'xerc'`, `machineId = m.id`: category text (lower case) containing «yanacaq» → fuel; «təmir» / «baxım» / «ehtiyat» → repair; else other |
| fuel from issues | P:11077-11079 | fuel moves `kind 'verilme'` with this `machineId`: Σ litres, Σ FIFO cost (`fuelCalc.useCost`) |
| fuel cost used | P:11086 | issues litres > 0 ? the FIFO sum : the expense «yanacaq» sum (the expense fuel is then NOT added) |
| L per hour `_lph` | P:11078-11081 | only issues with `siId`: Σ their litres over the work entries found with hours > 0 ÷ Σ those entries' `machineHours` (each entry once); null when either is 0; 2 decimals |
| norm warning | P:11082 | `normLh > 0 ∧ _lph > normLh` (feeds alert A31) |
| running cost | P:11087 | fuel + repair + other |
| cost per hour | P:11088 | `use > 0 ? round2(running ÷ use) : null` (base hours not counted) |
| last service at | P:11089-11091 | newest service row's `atH`, else `baseHours` |
| due | P:11090 | `nextServiceH > 0 ∧ totH ≥ nextServiceH` (feeds A22, Dashboard S4) |
| inspection days | P:11085 | days from today to `inspDate` (noon to noon) |

Live check of the formulas, Belarus MTZ-82 (V2): base 3 200 + 8,5 h (Sİ-069 2 h, Sİ-055 6,5 h) = «3 208,5 saat»; fuel
issues YN-003 680 + YN-006 52 + YN-011 13 + YN-012 19,50 + YN-013 19,50 = 784 ₼ / 680 L; repair MS-019 250 + MS-047 150
= 400 ₼ (MS-018 Yanacaq 150 ignored because issues exist); cost / h 1 184 ÷ 8,5 = «139,29 ₼/saat»; L / h 30 L ÷ 8,5 h =
«3,53 L/saat» (YN-003 / YN-011 link to an entry without hours, dropped).

Number format `_nf` (P:11206): `toLocaleString('ru-RU')` with spaces as thousands separator, comma decimal, at most 1
decimal (2 for litres / L per hour). Money `fmt` («1 184 ₼», «19,50 ₼»), `mny` («139,29»).

## 4. Page head and tabs (markup P:2521-2527, logic P:11203-11204, P:11268-11270)

| element | P:line | value |
|---|---|---|
| head row | P:2522 | flex, space-between, gap 10, wrap, margin-bottom 14 |
| tab group | P:2523 | inline-flex, border 1 #e2e8f0, radius 10, overflow hidden, white |
| tab chip | P:11269-11270 | «Özügedən · {n}», «Aqreqat · {n}», «Yanacaq»; padding 8px 18px, 12.5px / 700; active #16a34a / white, else white / #64748b; measured 117×31, 100×31, 89×31 (1280 and 390) |
| counts | P:11204 | özügedən = rows with `kind ≠ 'aqreqat'` of the orchard scope; aqreqat = the rest |
| tab state | P:11203 | `s.mxTab`: 'yanacaq' / 'aqr' / anything else → 'texnika' (Özügedən). Default Özügedən. A click sets `{mxTab, mxOpen:null}` (closes the open card). Links from alerts set `mxTab` (§12) |
| add button | P:2526, P:11268 | `mxAddTopHas`; #16a34a, white, radius 9, padding 0 16px, min-height 40, 13px / 600, `plus` 15px; «Özügedən əlavə et» (170×40) on Özügedən, «Aqreqat əlavə et» (156×40) on Aqreqat; opens §7 with the tab's kind |

## 5. Machine list (markup P:2528-2599)

| element | P:line | value |
|---|---|---|
| empty orchard | P:2529-2536 | `mxEmpty` (no machine of any kind): white box, dashed 1 #cbd5e1, radius 14, padding 34, centre; `tractor` 34px #94a3b8; «Bu bağda texnika qeydi yoxdur» 15px / 700 #0f172a; «Traktor, çiləyici və s. — motor-saat, yanacaq/təmir xərcləri və amortizasiya burada izlənir; iş qeydinə bağlananda sayğac özü artır.» 12.5px #64748b; `mxCanAdd` → «+ Özügedən əlavə et» / «+ Aqreqat əlavə et» (padding 10px 18px, 13.5px / 600) |
| empty tab | P:2537, P:16837 | `!mxEmpty ∧ no rows in this tab`: dashed box padding 22, 13px #64748b «Bu bağda özügedən texnika yoxdur.» / «Bu bağda aqreqat yoxdur.» |
| list box | P:2538 | white, border 1 #e2e8f0, radius 14, overflow hidden; rows in `userMachines` order (no sort) |
| row head | P:2541 | click toggles `mxOpen` (one card open at a time); flex gap 12 wrap, padding 12px 16px, min-height 44; measured 982×58 (1280), 360×131 (390, the three figures wrap under the name) |
| tile | P:2542 | 34×34 radius 9 #f0fdf4, `tractor` 18px #16a34a |
| name | P:2543 | 14px / 700 #0f172a; when `due` a chip «baxım vaxtı» (`wrench` 10, #fffbeb / #92400e, border #fde68a, radius 6, 10px / 700) |
| sub | P:11102 | 11.5px #64748b: «{nov ∨ 'Texnika'}[ {model}] · {orchard}[ · {driver}]» (live «Traktor Trl-45 · Quba Bağı», «Traktor · QA-Bağ · QA-Samir Sürücülü») |
| figure 1 | P:2545, P:11105, P:11266 | özügedən «Motor-saat» / «{totH} saat»; aqreqat «Təmir / baxım» / `fmt(repair)` |
| figure 2 | P:2546, P:11266 | «Növbəti baxım» / «{next} saat» (+ « — vaxtıdır» when due, colour #b45309, else #334155) or «təyin olunmayıb» |
| figure 3 | P:2547, P:11105 | özügedən «Xərc / saat» / «{mny} ₼/saat» or «—»; aqreqat «Qalıq dəyər» / `fmt(residual)`; #15803d |
| figure frame | P:2544-2548 | labels 10.5px / 600 #64748b, values `tnum` 13px / 700, min-width 92, then `chevron-down` 16px #94a3b8 (does not rotate) |
| footer | P:2598 | `info` 13px + 11px #94a3b8 line 1.5: «Motor-saat iş qeydlərindən yığılır (Tamamlamada yazılır). Yanacaq alışı/verilməsi «Yanacaq» tabındadır; təmir Məsrəfdə «Texnika» seçilərək bağlanır. Amortizasiya düz xətt üsulu ilə məlumat üçündür — maya dəyərinə girmir.» (also under the empty box) |

Live rows (Quba Bağı, V1): «Belarus MTZ-82 / Traktor Trl-45 · Quba Bağı / 3 208,5 saat / 3 250 saat / 139,29 ₼/saat»;
«dwadwwq / Traktor sdawd · Quba Bağı / 0 saat / təyin olunmayıb / —»; Aqreqat «Test aqreqati / Qoşqu t-722 · Quba Bağı
/ 0 ₼ / təyin olunmayıb / 14 000 ₼». «Bütün bağlar»: «QA-Traktor» shows the chip «baxım vaxtı» and «105 saat — vaxtıdır»
(106 ≥ 105). No horizontal overflow at 390 (docW 390).

## 6. The opened card (markup P:2551-2594, logic P:11208-11267)

Order: due box, KPI grid, tab bar + buttons, tab body, «Texnikanı sil». Panel padding 0 16px 16px; inner column gap 14,
border-top 1 #f1f5f9, padding-top 14.

| element | P:line | value |
|---|---|---|
| due box | P:2552, P:11106 | when due: #fffbeb, border #fde68a, radius 8, padding 8px 12px, `wrench` 14 #b45309, 12.5px / 700 #92400e «BAXIM VAXTIDIR — hədəf {next} h, cari {totH} h» |
| KPI grid | P:2553-2554 | `repeat(auto-fit, minmax(min(100%,190px),1fr))` gap 10; card #f8fafc, border #eef2f6, radius 12, padding 12px 14px; label 11.5px / 600 #64748b; value 20px / 700 (colour per KPI); optional bar 6px radius 3 on #e2e8f0; sub 11.5px #64748b (warning sub #b45309 / 600) |
| KPIs özügedən | P:11213-11223 | «Motor-saat» «{totH} saat» / «+{use} saat iş qeydlərindən» or «iş qeydindən saat gəlməyib». «Növbəti baxım»: with a target `left = next − totH`, span = max(1, next − lastAt), bar % = (totH − lastAt) ÷ span (0..100, 100 when left ≤ 0); colour left ≤ 0 #dc2626, left ≤ 15 % of span #b45309, else #15803d; value «Vaxtı çatıb» or «{left} saat qalıb», sub «hədəf {next} saat[ · {−left} saat keçib]»; no target: «Təyin olunmayıb» #64748b, sub ««Baxım yaz»da hədəf saatı yazın». «Yanacaq sərfi» «{lph} L/saat» or «—», sub «norma {n} L/saat[ — normadan çox]» / «norma yazılmayıb» / «işə bağlı yanacaq verilməyib» (over the norm: value #b45309, warning sub). «Xərc / saat» «{mny} ₼» or «—»; sub «iş saatı qeydi yoxdur» / under 20 h «cəmi {use} saat qeydə alınıb — göstərici hələ dəqiq deyil» (#b45309, warning) / «yanacaq + təmir + digər ÷ iş saatı» (#15803d) |
| KPIs aqreqat | P:11225-11227 | «İş saatı» «{use} saat» / «traktorla görülən işlərdən» (`use` counts `machineId` only, so an aqreqat shows 0 even when it is the `aqreqatId` of a work entry); «Xərclər» `fmt(repair + other)` / «təmir + digər»; «Qalıq dəyər» / «alış {fmt}» |
| tab bar | P:2556-2557, P:11229-11231 | «İş tarixçəsi», «Xərclər», «Baxım», «Dəyər»; min-height 44, padding 0 12px, 13px, active 700 #0f172a + border-bottom 2 #16a34a, else 500 #64748b; state `s.mxDetTab` is GLOBAL (kept when another card opens), default 'is'; click stops propagation |
| buttons | P:2558-2561 | `agri-ghost`, min-height 40, padding 0 14px, 12.5px / 600, radius 8: «Baxım yaz» (`wrench`, §8), «Redaktə» (`pencil`, özügedən only, §7 edit), «Xərc yaz» (`fuel`, #f0fdf4 / #bbf7d0 / #15803d): sets `{view 'maliyye', finTab 'xerc', drawer 'xerc', xcForm {…, farm, kassa = machine's farm, machineId}}` (P:11111; live: drawer «Yeni məsrəf», Bağ «Quba Bağı», Texnika «Belarus MTZ-82 (Quba Bağı)») |
| delete link | P:2591-2592 | right-aligned row, border-top #f1f5f9; transparent, 12px / 600 #b91c1c, `trash-2` 13 «Texnikanı sil» → §9 |

### «İş tarixçəsi» (markup P:2564-2580, logic P:11247-11264)

| element | P:line | value |
|---|---|---|
| source | P:11249 | work entries (`fwList`) not «ləğv» with `machineId = m.id` OR `aqreqatId = m.id`, newest date first |
| period chips | P:11258-11262 | «Son 30 gün» (date ≥ today − 30), «Bu il» (year = this year), «Hamısı» (default); state `s.mxHistPer` global; a click also resets the page size to 20; 12px / 600, min-height 36, padding 0 12px, active #0f172a / white, else white / #334155; group border 1 #e2e8f0 radius 9 |
| sum line | P:11261 | 13px / 600: «{done} iş · {Σ hours} saat[ · {Σ fuelL} L yanacaq][ · {pending} gözləyir]» - `done` = not «gözləyir» |
| empty | P:2569 | dashed box: «Bu dövrdə bu texnika ilə iş qeydi yoxdur. İş qeydində texnika seçiləndə burada görünür.» (sum «0 iş · 0 saat») |
| table 1280 | P:2572-2573 | grid `96px 1.3fr 1.3fr 1fr 86px 72px`, head #f8fafc 11px / 700 upper-case «Tarix, İş, Kvartal, Sürücü, Saat, Yanacaq»; row: date + doc no (11px #94a3b8), type (+ «traktor: {ad}» when this is the aqreqat), block, driver or «—», hours «{h} saat» / «gözləyir» (#b45309) / «—», litres «{L} L» #15803d or «—» |
| phone (`vw < 820`) | P:2575-2576 | one row per entry: type 13px / 600, block 12px, «{date} · {docNo} · {driver}» 11px; right column hours + litres |
| more | P:2578, P:11252, P:11263 | page size `max(20, mxHistLim)`; button full width, min-height 44, «Daha {min(20, rest)} göstər ({rest} qalıb)» adds 20 |

Live (Belarus): «2 iş · 8,5 saat · 30 L yanacaq»; rows «06.10.2026 Sİ-069 Budama, Alma bağı · 2-ci kvartal, Mirzə
Hüseynli, 2 saat, 15 L» and «27.08.2026 Sİ-055 Parsinka basdırma … 6,5 saat, 15 L». «Son 30 gün» → «0 iş · 0 saat» +
the empty text; «Bu il», «Hamısı» → 2 entries. No «Daha …» button with the owner data (max 2 rows).

### «Xərclər», «Dəyər», «Baxım» (P:11232-11246, markup P:2581-2590)

| tab | P:line | rows |
|---|---|---|
| Xərclər | P:11234-11238 | özügedən: «Yanacaq» `fmt(fuel)[ · {L} L]`; both: «Təmir / baxım», «Digər», «Cəmi» (strong, #f8fafc, 14px / 700) = fuel (özügedən) + repair + other; özügedən «Xərc / saat» (#15803d). Note 11.5px #64748b: «Yanacaq «Yanacaq» tabındakı verilmələrdən, təmir və digər xərclər Məsrəfdə bu texnika seçilmiş qeydlərdən gəlir.» |
| Dəyər | P:11239-11240 | «Alış ili», «Alış qiyməti», «Faydalı ömür» «{n} il», «Amortizasiya / il», «Yığılmış amortizasiya», «Qalıq dəyər» (strong). Note «Amortizasiya düz xətt üsulu ilə, məlumat üçündür — maya dəyərinə girmir.» |
| row style | P:11232 | flex space-between, padding 10px 14px, min-height 44, border-top #f1f5f9; key 13px #475569, value 13px / 600 right |
| Baxım | P:11241-11244, P:2585-2590 | head «Tarix, Nə edildi, Baxım anında, Növbəti baxım»; rows newest date first (`date` desc, P:11089): date, note, «{atH} saat», next «{n} saat» (#15803d / 700) or «—»; an old row without `nextH` reads «növbəti {n} h» from its audit row with the same `when` (live: «Test ucun» 3 276, «Saka suka» 3 250, «test» 3 276, «Filtr deyisdi» —). Empty: «Baxım qeydi yoxdur. «Baxım yaz» ilə ilk qeydi yazın.» |

Live (Belarus): Xərclər «784 ₼ · 680 L», «400 ₼», «0 ₼», «1 184 ₼», «139,29 ₼/saat»; Dəyər «2026», «45 000 ₼», «10
il», «4 500 ₼», «0 ₼», «45 000 ₼». Aqreqat «Test aqreqati»: KPIs «0 saat», «0 ₼», «14 000 ₼»; Dəyər yearly «1 400 ₼».
Same texts at 390.

## 7. Add / edit modal (markup P:3710-3747, logic P:11134-11179, P:11267)

Overlay fixed, rgba(15,23,42,.42), z 60, padding 20; card `agri-modal-card` max-width 440, radius 16, max-height 85vh.
At ≥ 960 px a card with ≥ 5 direct children widens to `min(880px, 92vw)` (P:58-59): add 880 wide (589 high özügedən,
516 aqreqat), edit 440 × 440 (measured). Escape and a click on the backdrop do NOT close it (measured D1); only
«İmtina» (`mxAddClose`, the form is kept in state until the next open resets it).

| element | P:line | value |
|---|---|---|
| open (add) | P:11162 | `{mxAddOpen:true, mxAddForm:{kind: tab 'aqr' ? 'aqreqat' : 'ozugeden', nov:'Traktor', life:'10', buyYear: this year}}` |
| open (edit) | P:11267 | özügedən only: `{mxAddOpen, mxFromXc:null, mxAddForm:{editId, kind, ad, buyPrice, driver, nextH, normLh, inspDate, tankL}}` (0 → '') |
| title | P:16837 | `tractor` tile; «Yeni özügedən texnika» / «Yeni aqreqat» / «{ad} — redaktə» |
| edit note | P:3714 | «Ad, sinif, alış qiyməti və başlanğıc sayğac dəyişmir (amortizasiya və motor-saat tarixçəsi qorunur). Dəyişiklik auditə yazılır; keçmiş iş qeydləri öz sürücüsünü saxlayır.» |
| «Sinif» chips | P:3715-3720, P:11150-11152 | add only; «Özügedən» / «öz mühərriki var», «Aqreqat» / «traktora qoşulur»; active border #16a34a, #f0fdf4, ring 3px #16a34a22; a click sets `kind` and `nov` = first type of that kind (other fields kept) |
| «Ad *» | P:3723 | add only; placeholder «məs. Belarus MTZ-82» |
| «Növ» | P:3724, P:11140 | add only; özügedən «Traktor, Kombayn, Yük maşını, Su nasosu, {user types}, Digər»; aqreqat «Kotan, Diskli mala, Kultivator, Çiləyici, Səpici, Frez, Qoşqu, {user types}, Digər» |
| «+ yeni növ əlavə et» + «Əlavə» | P:3725, P:11144-11149 | trimmed text; empty → nothing; an existing name (case / ə-e insensitive `_nrmNm`) → no write, `nov` = the typed text (live «  kotan  »: no toast, the select still shows «Kotan»); new → `userMachNov[kind]` += name, audit `{module 'Reyestr', action 'yaradıldı', diff '— → aqreqat növü: Mala'}` («texnika növü: …» for özügedən), toast «✓ Yadda saxlanıldı», the select picks it (inserted before «Digər») |
| «Model / qeyd» | P:3726 | add only; placeholder «istəyə görə» |
| «Alış ili» | P:3727 | add only; number min 1950; default this year (2026) |
| «Alış qiyməti (₼) *» | P:3728 | add only; number min 0; placeholder «məs. 45000» |
| «Faydalı ömür (il)» | P:3729 | add only; min 1; default 10 |
| «Cari sayğac (m/saat)» | P:3732 | özügedən add only; placeholder «məs. 3200» |
| «Növbəti baxım (saatda)» | P:3733 | özügedən; placeholder «məs. 3450» |
| «Yanacaq norması (L/m-saat)» | P:3734 | özügedən; step 0.1; placeholder «boş = yoxlamasız» |
| «Müayinə/sığorta bitmə tarixi» | P:3735 | özügedən; date |
| «Çiləyici baraban tutumu (L)» | P:3736, P:3739 | both kinds; placeholder «çiləyicidirsə — məs. 2000» |
| «Sürücü» | P:3737, P:11157-11160 | özügedən; grey suffix «— bu texnikanı idarə edən; iş qeydinə avto-doldurulur»; searchable select (`mkSel 'mxD'`, see [[Field Work Drawer Logic]]): staff with `isDriver` of the machine's orchard (add: active orchard, «Bütün bağlar» → f1), not deactivated; label «{name} · {rate} ₼/motor-saat» / «· günəmuzd {rate} ₼/gün» / «· aylıq maaşlı»; placeholder «sürücü axtar… (Reyestr → İşçilər-də «Sürücü» işarəlilər)»; empty list hint «— siyahı boşdur: Reyestr → İşçilər-də «Sürücü» işarəsi qoyun»; footer «+ Yeni işçi əlavə et… (tam forma)». Live Quba: «Mirzə Hüseynli · 2 ₼/motor-saat»; Escape does not close the list |
| save button | P:16852 | «Əlavə et» / «Yadda saxla»; enabled (#16a34a, pointer) when `trim(ad).length ≥ 2 ∧ nn(buyPrice) > 0`, else #cbd5e1 not-allowed (a click does nothing). Live: «A» off; «  AB  » + 100 on; price 0 / −5 off; 0.5 on |

Save (P:11164-11179):
- Add: record §2, audit `{module 'Texnika', action 'yaradıldı', diff '— → {ad} ({nov}) · {fmt price} · sayğac {base} h'}`,
  toast «✓ Texnika əlavə olundu», modal closes, the row is appended at the end of its tab. Opened from Məsrəf
  (`mxFromXc`): also sets the expense form's `machineId` to the new machine. A double click writes ONE row (the first
  click closes the modal; live W1: 11 → 12).
- Edit: changes `driver`, `nextServiceH`, `normLh`, `inspDate`, `tankL` only. No change → modal closes, toast «✓
  Dəyişiklik yoxdur» (live D2). Else audit `{action 'redaktə', diff '{ad} · Sürücü: a → b · Növbəti baxım: 150 h → 200
  h · Norma: 8.5 L/saat → — · Müayinə: … · Tutum: — → 2000 L'}` (only changed parts; 0 / '' → «—»; the norm keeps a
  dot), toast «✓ Texnika yeniləndi» (live W3). Past work entries keep their own driver.

## 8. Service modal «{ad} — baxım qeydi» (markup P:3748-3766, logic P:11180-11195)

| element | P:line | value |
|---|---|---|
| open | P:11110 | `mxSvcAsk {mid, ad}`, form `{date: today, atH: String(totH), note '', nextH: String(next) or ''}`; shown for aqreqat too (counter 0 then) |
| card | P:3750 | max-width 420 (880 at ≥ 960, measured 880 × 404); `wrench` tile #fffbeb / #b45309 |
| «Tarix *» | P:3753 | date, default today |
| «Sayğac (m/saat)» | P:3754 | number, default the current counter (live «3208.5») |
| «Nə edildi *» | P:3756 | placeholder «məs. yağ + filtr dəyişdirildi» |
| «Növbəti baxım (saatda)» | P:3757 | placeholder «məs. cari + 250»; default the machine's target |
| error box | P:3758, P:11184-11188 | only with a date: counter ≤ 0 → «Sayğac (motor-saat) yazılmalıdır.»; next not empty ∧ next ≤ max(counter, machine counter) → «Növbəti baxım {cur} saatdan böyük olmalıdır — texnika artıq {cur} saat işləyib.» (`ru-RU` 1 decimal; live «3 208,5»). Red #fef2f2 / #fecaca, `octagon-alert` 15, 12.5px / 600 #991b1b |
| note | P:3759 | 10.5px #94a3b8: «Baxımın PULU buradan yazılmır — xərci Məsrəfdə «Texnika» seçərək yazın; burada yalnız texniki qeyd saxlanılır. Qeyd Audit jurnalına düşür.» |
| «Baxımı yaz» | P:11189 | enabled when date ∧ `trim(note).length ≥ 3` ∧ no error (live: «ab» off, « abc » on, empty date off, counter 0 off). The counter may be lower than an earlier service (owner 19.10, P:11186) |
| close | P:11190 | «İmtina»; Escape and backdrop do not close (live D3) |

Save (P:11191-11195): service row §2, machine `nextServiceH = nn(nextH) ∨ old target ∨ null` (empty keeps the target,
QS-049; live W4b 350 kept), audit `{module 'Texnika', action 'baxım', diff '{ad} · {dmy} · {atH} h · {note}[ · növbəti
{n} h]'}`, toast «✓ Baxım qeydə alındı». The card's «Növbəti baxım» KPI and the due flag follow the new target. Live W4:
TX0 Traktor 100 h, next 350 → «250 saat qalıb», Baxım tab «04.12.2026 / yağ + filtr / 100 saat / 350 saat».

## 9. Delete confirm «Texnikanı sil?» (markup P:3767-3778, logic P:11196-11200)

Card max-width 380 (measured 380 × 211 at 1280), z 60. Text 12.5px #64748b: «{ad} reyestrdən silinəcək. Ona bağlı iş
qeydləri və xərclər jurnallarda qalır (kağız-dəftər prinsipi) — yalnız kart itir.» Buttons «İmtina», «Sil» (#dc2626).
No reason field. «Sil» removes the record (hard delete in the prototype), audit `{action 'silindi', diff '{ad} → —'}`,
toast «✓ Texnika silindi»; the tab counter drops (live W5). Work entries, expenses and fuel moves keep the dangling
`machineId` (their screens then show «—» / «Texnika», P:8228, P:11305).

## 10. 1280 vs phone

- 1280: view 984 wide, row heads 982 × 58, KPI grid 4 columns, history table grid (P:2572).
- 390: view 362, row heads 360 × 131 (figures wrap), KPI grid 1 column, history rows as stacked lines (P:2575-2576);
  tab chips keep 117 / 100 / 89 px; no horizontal overflow (docW 390). `desk` / `mob` follow `deviceOverride` or
  `vw < 820` (P:11246).
- Modals at 390 are 350 wide (padding 20 of the overlay): add 350 × 765 (scrolls, max-height 85vh), edit 350 × 595,
  service 350 × 415, delete 350 × 191 (`tx0-dialogs-390.txt`).

## 11. Other screens that read or open this one

| screen | P:line | link |
|---|---|---|
| Sahə işləri plan / completion / detail | P:14131-14151, P:4918-4941, P:15242 | machine and aqreqat pick, driver default from the card, motor hours and fuel at completion (writes `machineHours`, `fuelL` on the entry and a `verilme` fuel move with `siId`, `viaSi`); see the Field Work maps |
| Məsrəf (expense) | P:6021-6023, P:15796-15800 | «Texnika» select of all orchards' machines; «+ Yeni texnika əlavə et…» opens §7 (`mxFromXc:1`); the expense line shows «texnika: {ad}» (P:8228) |
| Materiallar & Anbar | P:11113-11133 | category cards «Texnika» / «Aqreqat» count machines and Σ buy price; mirror rows open `view 'texnika'` |
| İdarə paneli S4 | P:14376 | «Baxım vaxtı çatan texnika» «{n} maşın» → Texnika |
| Xəbərdarlıqlar | P:14701, P:14722-14738 | A22 service due, A28-A31 fuel, A32 inspection (14 days amber, past red); service / inspection rows open `{view 'texnika', mxTab 'texnika'}`, fuel rows `{mxTab 'yanacaq'}` ([[Alerts Logic]]) |
| Maya izahı | P:12590-12598 | fuel issues as «yanacaq sərfi» lines, link to the fuel tab |
| Audit | P:11170, P:11176, P:11194, P:11199 | module «Texnika»: yaradıldı, redaktə, baxım, silindi, rədd edildi; «Reyestr · yaradıldı» for a new type |

## Live checks

Script `scripts/parity/tx/tx0-machinery-proto.mjs` (owner data `agri-data-2026-11-03.json`, prototype on :8090, bg5
lock), outputs in `scripts/parity/tx/out/`: `tx0-read-1280.txt`, `tx0-read-390.txt` (lists, cards, tabs, chips, fuel
tab, journal detail, orchards), `tx0-dialogs-1280.txt` (+ `tx0-dialogs-fuel-1280.txt`, `tx0-dialogs-390.txt`),
`tx0-write-1280.txt` + `tx0-write-b-1280.txt` (add özügedən / aqreqat, edit, service, delete), `tx0-fuelwrite-1280.txt`,
`tx0-roles-1280.txt`. Writes stayed in the throw-away browser context. Re-runs: in `tx0-dialogs-1280.txt` D5 («Xərc yaz»,
its result line is valid) left the expense drawer open so D6 failed; D6 was re-run alone (`TX_D6_ONLY=1`, `-fuel` file)
and the D5 step was then removed from the script. In `tx0-write-1280.txt` W1 failed on a comma typed into a number
input (prototype number inputs refuse «45000,5») and W3 / W4 depended on it; they were re-run with W2 / W5 skipped
(`TX_SKIP='^W[25] '`, `-b` file). Findings that a slice must decide (§ Open
questions): the aqreqat `nov 'Traktor'` default, no Escape / backdrop close, the global detail tab, buttons shown to
read-only roles.

Not measured: Menecer (no prototype role), the read-only banner text on Texnika for Mühasib / Baxış (see [[Shell
Logic]]), the «Daha … göstər» button (owner data has at most 2 entries per machine), a machine whose inspection date is
past on Quba (QA-SEZON MTZ-1 only; its alert is on [[Alerts Logic]]).

## 12. What the app gets from the backend (not frontend formulas)

Backend `src/modules/machinery/` (routes `src/common/constant/routes.constant.ts:63-67`, RBAC
`src/modules/auth/models/rbac/rbac-matrix.ts:145-148, 191-193, 242-244, 289-291, 336-339, 383-385`), `api/openapi.json`
(repo). Every route needs `farmId` (missing → 403 FORBIDDEN_SCOPE, measured); paging `page`, `limit` ≤ 100. Live probe
`scripts/parity/tx/tx0-backend-probe.mjs` → `out/tx0-backend.txt` (2026-12-04; writes on the demo orchard
`014d4396-…`: machine «TX0 MTZ-82» `aa4c0631-…`, one service, tank «TX0 çən 2026-12-04», YN-001 .. YN-005).

| element | backend | note |
|---|---|---|
| tab counts, lists | `GET /v1/machines?farmId&machineClass=SELF_PROPELLED\|IMPLEMENT` (machine.controller.ts:36-48) | paged `MachineListItem` = card + `figures`; the app counts with two `limit=1` calls or `meta.total` |
| card fields | `name`, `machineClass`, `typeId`, `model`, `buyYear`, `buyPrice` (qəpik ≥ 1), `lifeYears` (1..100, default 10), `baseHoursMilli`, `nextServiceMilli`, `driverId`, `fuelNormMilli`, `sprayerTankMilli`, `inspectionDueOn` (create-machine-request.dto.ts:15-104) | names of type and driver joined from `/v1/machine-types` and `/v1/employees`; system types have English `name` and a `systemKey` (COMBINE, TRACTOR, TRUCK, WATER_PUMP, OTHER_SELF_PROPELLED; CULTIVATOR, DISC_HARROW, PLOUGH, ROTARY_TILLER, SEEDER, SPRAYER, TRAILER, OTHER_IMPLEMENT): the app shows the Azerbaijani label by `systemKey` |
| figures §3 | `figures` (machine-figures.dto.ts:6-70): `usedMilli`, `counterMilli`, `serviceDue`, `inspectionDays`, `fuelValue` (= `fuelIssueValue` + `fuelExpenseValue`), `fuelMilli`, `fuelPerHourMilli`, `fuelNormExceeded`, `repairValue`, `otherValue`, `costPerHour`, `depreciation{yearly, accumulated, residual}` | the frontend formats only. Differences: backend fuel = issues + FUEL-class expenses (prototype: issues replace expenses); repair / other by the finance category's `machineCostClass` (not by text); amortization half-year convention from July of the buy year (probe: 4 500 000 qəpik / 10 y / 2022 → accumulated 1 987 500) where the prototype counts whole years; `depreciation` null without a buy year |
| «Növbəti baxım» KPI bar | `nextServiceMilli`, `counterMilli`, `lastService.atHoursMilli` (machine detail) | left / % / colour band are display arithmetic on served numbers; api-need (to file) if the owner wants them served |
| add | `POST /v1/machines` (Sahib, Menecer); 422: `buyPrice` 0, `buyYear` future (`3.12.5-card`), `lifeYears` 0, blank name, implement with hours / target / driver / norm (`3.12.5-implement`), type of the other class, driver not a live driver employee | backend name only non-empty (prototype ≥ 2 chars stays in the form) |
| types / «+ yeni növ» | `GET /v1/machine-types?machineClass`, `POST /v1/machine-types` (unique per class and farm, 422 `3.10.5-unique`); no edit / delete | Operator may read types and `/machines/options` |
| edit | `PATCH /v1/machines/{id}` with `updatedAt` (stale → 409 STALE_UPDATE); class change 422 `3.12.5-class` | backend allows every field; the 5-field edit is the prototype's choice |
| delete | `DELETE /v1/machines/{id}?reason` (Sahib only, reason 3..200), soft delete, detail stays readable | prototype has no reason field: front logic stays (owner question TX-Q3) |
| service | `GET/POST /v1/machines/{id}/services` (`serviceOn` ≤ today, `atHoursMilli` ≥ 1, `note` 3..200, `nextServiceMilli` > max(reading, counter) → 422 `3.12.5-next-service` with `floorMilli`; implement → 422 `3.12.5-service`) | prototype allows a service on an aqreqat: the backend refuses it (TX-Q4) |
| «Xərc yaz» | finance expense `machineId` (create-fin-event-request.dto.ts:136-143) | no backend link needed beyond the prefill |
| work history | none: `GET /v1/work-entries` has no `machineId` filter (work-entry-list-query.dto.ts:14-56) | api-need (to file): `machineId` filter (both machine and implement) + period, paged 20, with sum line (count, hours, litres, pending) |
| expense list per machine | none (no `machineId` on finance list queries) | only the totals reach the card; enough for the prototype (it shows totals only) |
| roles | MACHINERY: Owner FULL, Manager READ_WRITE (no delete / void), Accountant and Viewer READ_ONLY, Operator and Agronomist NONE (Operator reads options and types) | Menecer is a writer in the backend; prototype has no Menecer |

## Open questions for the owner (proposed, not filed)

- TX-Q1 Aqreqat type default: the prototype saves `nov 'Traktor'` for an aqreqat when «Növ» is not touched (P:11162,
  live W2). a) the first aqreqat type (Kotan) (default), b) as the prototype.
- TX-Q2 Escape / backdrop: the machinery and fuel modals close only through «İmtina» / «Bağla» (measured). a) also
  close on Escape / backdrop like the other app dialogs (default), b) as the prototype.
- TX-Q3 Delete reason: the backend needs `reason` (3..200), the prototype asks none. a) add a reason field to the
  confirm (default), b) a fixed reason text.
- TX-Q4 Service on an aqreqat: the prototype offers «Baxım yaz» on an aqreqat, the backend refuses (422 `3.12.5-service`).
  a) hide «Baxım yaz» on aqreqat (default), b) keep it and file a backend request.
- TX-Q5 Read-only roles: Mühasib / Baxış see every write button and get a refusal toast after filling a form. a) hide
  the write buttons for a read-only role like other screens (default), b) as the prototype.
- TX-Q6 Amortization: backend half-year convention vs the prototype's whole years. a) show the backend figure (default),
  b) ask the backend for whole years.
- TX-Q7 Fuel cost on the card: backend adds FUEL-class expenses to issue costs; the prototype uses issues OR expenses.
  a) backend figure (default), b) backend request for the prototype rule.
