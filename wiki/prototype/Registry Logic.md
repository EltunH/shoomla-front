---
type: prototype
updated: 2026-11-06
tags: [prototype, registry, logic-map]
---
# Registry frame - prototype logic map

The shared frame of «Reyestr» (`s.view==='reyestr'`) in the canonical prototype `sources/agri FMS.dc.html` (owner export
2026-11-03, repo copy 2026-11-03): tab model, titles, info banners, «Bütün bağlar» rule, search, column sort, the generic
table and phone cards, deactivate / restore, system rows, the delete dialog, the shared detail modal frame and the shared
add / edit modal («Reyestrə əlavə», `catAdd`). Owner rule [[Working Rules]] «Prototype logic map» (2026-11-05): a slice
reads this page, not the prototype code; the live check stays. Re-check the P:lines after a new owner export.

Covered: markup P:2675-2843, P:4106-4143, P:4181-4224, P:4226-4264; logic P:9397-9406, P:9577-9587, P:9592, P:9623-9760,
P:9826-9828, P:9921-9926, P:10025-10068, P:16321-16323, P:16358-16360, P:16399-16435, P:16621-16636, P:17100-17115,
P:17137-17138; helpers P:7634-7645, P:7747, P:7572-7596, P:8519, P:8587. Split pages: [[Registry Parties Logic]]
(Müştərilər, Təchizatçılar, Torpaq sahibləri: rows, form kinds, detail rows, delete effects), [[Registry Import Logic]]
(header İmport / İxrac, import modal, CSV export). Only referenced here: the sidebar sub-nav that is the desktop tab
switch (P:8605-8614, [[Shell Logic]]), page title / subtitle / primary button frame and the read-only banner (P:262-287,
[[Shell Logic]]), toasts (`_fireToast` P:7539, [[Shell Logic]]); each catalogue / staff / users / settings tab's own
columns, form kind and detail rows (the other Registry pages of M6).

## 1. Model and helpers

| name | P:line | exact effect |
|---|---|---|
| `registryTabs` | P:7136-7139 | 13 tabs in this order: customers «Müştərilər», suppliers «Təchizatçılar», staff «İşçilər», products «Məhsullar», varieties «Sortlar», tasks «Əməliyyatlar», units «Vahidlər», losses «İtki səbəbləri», materials «Materiallar», workers «Günəmuzd kateqoriyaları», categories «Maliyyə kateqoriyaları», users «Sistem girişi & Rollar», config «Tənzimləmələr» |
| «Torpaq sahibləri» | P:9397, P:9586, P:8614 | not a tab id: `registryTab:'suppliers'` + `regSupLand:true`; `_supTip` = «Torpaq sahibi», `_isLoTab` true |
| groups `_rgH` | P:9585, P:8613 | «Tərəflər»: customers, suppliers, landowners · «İşçilər»: staff, workers · «Kataloq»: products, varieties, tasks, materials, units, losses, categories · «Sistem»: users, config (group order differs from `registryTabs`) |
| `registry` base rows | P:7075-7135 | demo seed per tab `{cols, rows}`; `goller` and `config` exist here but are not tabs (Göllər is its own module) |
| state defaults | P:6957 | `registryTab:'customers'`; `regSupLand`, `regQ`, `regSort`, `regDetail`, `regDelAsk`, `catAdd`, `regNavOpen` undefined |
| `_pFarm()` | P:7638 | active farm id, or null for «Bütün bağlar» |
| `_catTab(tab)` | P:7645 | products, materials, varieties, tasks, workers, categories, losses = per-farm catalogues |
| `regOff(tab, name)` | P:7634-7636 | `userRegOff[tab|name]`, or for a catalogue tab with a farm `userRegOff[tab|name|farm]`; tasks of `sysTasks` are never off; workers: a staff member whose `leftOn` < today counts as off |
| `_canWriteView(v)` | P:8587 | Sahib, an unknown role, or `_permOf(role, v) ≥ 2` |
| `_canWriteReg` | P:9746 | `_canWriteView('reyestr')` and not (customers / suppliers tab with no active farm) |
| `_regSwitchTabs` | P:9623 | tabs with a status switch: customers, suppliers, materials, workers, categories, units, losses, tasks, goller, products |
| `_regActionable` | P:9753 | (switch tab or staff) ∧ `_canWriteReg`: adds the «Status» and the empty action column |
| `_cellName(c)` | P:9625 | the text of a cell (object cells give `.v`) |
| `_regKeyOf(r)` | P:9626 | the name; categories «name|tip» |
| `_regPK(r)` | P:9736 | key for the switch: parties with a farm and migrated data → «name|farm»; catalogue tab with a farm → «name|farm»; else the plain key |
| `_regOffOf(r)` | P:9740 | `userRegOff[tab|_regPK]` |
| `_regLockOf(r)` | P:9742-9745 | system rows: categories «Əmək», «Bağ salınma işçiliyi — podratçı»; tasks «Məhsul yığımı» |
| `_regUserOf(r)` | P:9628-9641 | the row is a user addition of this tab (per tab array; staff always true) |
| `_nrmNm(n)` | P:7747 | lower case, accents stripped, ə→e, ı→i, everything but a-z0-9 removed: «Bakı  Marketləri-ASC» = «baki marketleri asc» |
| `M` (phone layout) | P:8519 | `deviceOverride` or viewport width < 820 |
| write gate | P:7580-7585 | `persistUser` refuses every write while the role has «baxır» (1) on the current view: toast «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.» + audit «rədd edildi» |
| default toast | P:7596 | a write without its own text toasts «Yadda saxlanıldı» |

Roles on Reyestr (P:7864-7869, P:7878; owner data `cfgRolePerms`): Sahib tam (2); Mühasib baxır (1, default and owner
data); «Baxış» / «QA-S Baxış» baxır; Operator and Aqronom görmür (0, no nav row). With baxır every write control is
hidden (`_canWriteReg` false) and the shell shows the read-only banner.

## 2. Layout and tab switch (P:2675-2681, P:17101)

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| wrapper | P:2678, P:8540 | `R.regLayout` = `display:block` | the in-page side nav is never rendered: `regNavSide:false` (P:17101); desktop switches tabs only through the sidebar sub-nav under «Reyestr» (P:8605-8614) |
| in-page nav (dead) | P:2679, P:9586 | sticky top 76, white, border #e2e8f0, radius 14, padding 10px 8px; heads 10.5px / 700 #94a3b8 upper case; item 13px, active `#f0fdf4` / #15803d / 700 + `inset 3px 0 0 #16a34a` | not shown (kept for reference) |
| phone «Bölmə» select | P:2680 | `regNavSelect = M`; label flex, gap 10, margin-bottom 14, 12.5px / 600 #64748b «Bölmə»; select flex 1, min-height 44, border #e2e8f0, radius 10, padding 0 12px, 14px / 600 #0f172a | options = the 13 `registryTabs` labels in `registryTabs` order (no «Torpaq sahibləri»); value `registryTab`; change → `set({registryTab})` only |
| `regGroups`, `registryTabs` chips | P:9581-9584 | computed, not in the markup | dead code |

Select edge (P:17101): it never resets `regSupLand`. After «Torpaq sahibləri» (reached from the phone drawer), picking
«Təchizatçılar», or any tab and then «Təchizatçılar», shows «Torpaq sahibləri» again (live 390).

Header frame for Registry (P:16755-16758, P:16791, frame in [[Shell Logic]]):
- title: «Torpaq sahibləri» on the pseudo-tab, else the tab label.
- subtitle: users or config → «Reyestr · Sistem»; else «Reyestr · {N} qeyd», N = rows after sort, before the search
  filter (typing a query does not change it).
- primary button label: customers «Yeni müştəri», suppliers «Yeni təchizatçı» / «Yeni torpaq sahibi», staff «Yeni
  işçi», products «Yeni məhsul», varieties «Yeni sort», tasks «Yeni əməliyyat», units «Yeni vahid», losses «Yeni
  səbəb», materials «Yeni material», workers «Yeni kateqoriya», categories «Yeni kateqoriya», users «Yeni istifadəçi».
- shown (`isCreateView`, P:16791) when the role writes Reyestr, not on config, and not on customers / suppliers with
  «Bütün bağlar». On catalogue tabs it stays visible in «Bütün bağlar» and the click toasts (below).
- İmport / İxrac header buttons: [[Registry Import Logic]].

`openCreate` on Registry (P:16621-16636):
1. role cannot write → toast «Rolunuz bu modulda yalnız baxa bilər — əlavə/dəyişiklik bağlıdır.»;
2. catalogue tab and «Bütün bağlar» → toast ««Bütün bağlar» — yalnız baxış. Kataloqa əlavə etmək üçün yuxarıdan bağ
   seçin (hər bağın öz kataloqu var).»;
3. customers / suppliers and «Bütün bağlar» → toast ««Bütün bağlar» — yalnız baxış. Tərəf əlavə etmək üçün yuxarıdan bağ
   seçin (hər bağın tərəfləri ayrıdır).» (unreachable: the button is hidden there);
4. staff → `catAdd {kind:'worker', f:{ptype:'Aylıq maaşlı'}}`; users → non-Sahib toast «İstifadəçi idarəetməsi yalnız
   Sahibə açıqdır.», else `catAdd {kind:'sysuser'}`;
5. else `catAdd {kind}` by tab: customer, supplier (landowner on the pseudo-tab), material, worker, fincat, task, unit,
   lossrsn, sort, product.

## 3. Info banners (P:2682-2711)

All: `display:flex;align-items:flex-start;gap:8px;background:#f8fafc;border:1px solid #eef2f6;border-radius:10px;
padding:10px 13px;margin-bottom:12px`, icon 14px #94a3b8 `margin-top:1px`, text 12px #64748b line 1.5, `<b>` default ink.

| banner | P:line | show | text verbatim |
|---|---|---|---|
| all farms | P:2682-2687, P:9403 | `activeFarm==='all'` ∧ (catalogue tab ∨ customers ∨ suppliers) | icon `eye`; «**Bütün bağlar — yalnız baxış.** Bu siyahı hər bağın öz qeydlərindən birləşib. Əlavə etmək, redaktə və ya import üçün yuxarıdan bağ seçin.» |
| tasks | P:2688-2693 | tasks tab | icon `info`; «Yeni iş növü üçün yuxarıdakı «+ Yeni qeyd» düyməsindən istifadə edin — material tələbi isə hər sətirdəki açarla dəyişir.» `<br>` «**Norma necə hesablanır:** adambaşı/gün = işin həcmi ÷ işləyən nəfər sayı. Xana boşdursa, bu bağda bu iş növünün son 10 qeydinin medianı (ortanc dəyəri) işləyir. Kişi və qadın üçün norma eynidir — fərq yalnız gündəlik haqdadır.» (bold #334155) |
| staff | P:2694-2699 | staff tab | «**Adlı heyət** — aylıq maaşlılar və sürücülər: maaş, ödəniş günləri, adbaad davamiyyət. Günəmuzd gələnlər ada görə izlənmir → **Günəmuzd kateqoriyaları** tabı. Status açarı işçini seçim siyahılarından çıxarır — tarixçə və balans qalır.» |
| workers | P:2700-2705 | workers tab | «**Günəmuzd briqada mənbələri** — ad yazılmır: kateqoriya + say + cins kifayətdir; kişi/qadın günlük qiyməti iş qeydinə avto düşür. Adlı (aylıq maaşlı) işçilər burada deyil → **İşçilər** tabı.» |
| users | P:2706-2711 | users tab | «**Proqrama girənlər və görə bildikləri** — işçi əməyi bura aid deyil (ona **İşçilər** / **Günəmuzd kateqoriyaları** baxır). İşdən çıxan istifadəçinin hesabı silinmir — deaktiv edilir (dünya praktikası). Yeni istifadəçi «+ Yeni qeyd» ilə yaradılır və e-poçtu ilə girir — MVP-də parolsuz demo, real parol backend-də (R-21). «İşçi qeydi» sütunu körpüdür: login sahibi eyni zamanda İşçilər tabında qeyddirsə «qeydə bax» keçidi çıxır, deyilsə «—».» |

The all-farms banner and the tasks / staff / workers banner can stack (all-farms first).

## 4. List card, search, table, phone cards (P:2827-2839)

The list card renders on every tab but users and config (`regNotUsers ∧ ¬isCfgTab`, P:17101): white, border #e2e8f0,
radius 14, overflow hidden.

Search bar (P:2829-2832): `padding:11px 16px;border-bottom:1px solid #f1f5f9;flex;gap 8;wrap`; input flex 1, min-width
180, border #e2e8f0, radius 9, padding 8px 10px, 12.5px, #334155, placeholder «bu siyahıda axtar…»; «Təmizlə» (only
when the trimmed query is non-empty) border #e2e8f0, radius 9, padding 7px 12px, 12px / 600 #475569 → `regQ:''`.

Search rule (P:17104): rows whose joined cell texts (`v` + `sub` of every cell, joined by space) lower-cased contain the
trimmed lower-cased query. No İ/I/ı folding: «bakı» finds «Bakı Marketləri ASC», «BAKI» finds nothing (lower case
«baki» ≠ «bakı»). Whitespace only = no filter, no «Təmizlə». `regQ` is one global value: it stays when the tab changes.
No empty-state text: a search with no hit leaves the table header with no rows (cards: no cards).

Columns (`registryCols`, P:9756): tasks and config have their own; varieties = base cols + «Rəng», «Status», ''; any
other actionable tab = base cols + «Status» (staff: «Status», «Kassa icazəsi») + ''; not actionable (read-only role,
or parties in «Bütün bağlar») = base cols only.

Header cell (P:2835, P:9757-9759): `text-align:left;font-size:11.5px;text-transform:uppercase;letter-spacing:.04em;
color:#94a3b8;font-weight:600;padding:12px 20px`, row background #f8fafc; a non-empty label is sortable
(`cursor:pointer;user-select:none`, config never); a label starting «Balans» is right-aligned.

Sort (`regSort {tab, ci, dir}`, P:9755-9760, P:10054-10059): click an unsorted column → asc; the same column again →
desc; again → off (original order). Label gets « ↑» (asc) / « ↓» (desc). One sort for the whole Registry: another tab
shows unsorted; coming back restores it unless another tab was sorted meanwhile. Comparison on the cell `v` text: when
both values parse as numbers after removing whitespace, the first «₼» and turning «−» into «-» (`^-?\d+(\.\d+)?$`)
→ numeric; else `localeCompare(…, 'az')`. A decimal-comma amount («1 143,50 ₼») does not parse, so it sorts as text;
«— hərəkət yoxdur» sorts as text before the numbers in asc. Cells without `v` (switch, buttons) compare as ''. The sort
runs before the search filter.

Body row (P:2836): `class agri-row` (hover #f8fafc), `border-top:1px solid #f1f5f9`, `rowStyle` `opacity:.5` when off
(P:10053: actionable or varieties tab and `_regOffOf`; staff: `workers|name` off or left before today). Cell
`padding:13px 20px;font-size:13px;color:#475569` + `tdStyle`; a plain first cell on a detail tab is #0f172a / 600.

Cell types (P:2836):

| type | style / behaviour |
|---|---|
| `isTxt` | plain text; with `open` the cell is `cursor:pointer` and opens the detail modal |
| `isBtn` | text button: party balance (see [[Registry Parties Logic]]) or users' «Kassa icazəsi»; style from the cell |
| `isTwo` | two lines: 13px / 600 #0f172a + 11.5px #94a3b8 line 1.45 `margin-top:2px` (built by `_twoCell` P:9798; no tab uses it now) |
| `isTel` | `<a href="tel:{digits and +}">` #0369a1, no underline, 13px, title «Zəng et»; its click stops propagation, the cell still opens the detail around it |
| `isInp` | inline input (tasks norm): `tnum`, max-width 240, border #e2e8f0, radius 8, padding 8px 10px, 12.5px; green 30×30 «✓» save (`Yadda saxla`) while dirty |
| `isSeg` | segmented buttons in a bordered box (radius 9) + optional input 150px |
| `isSw2` | status switch: button 40×22, radius 11, background #16a34a on / #cbd5e1 off, knob 18×18 white at left 20 / 2, shadow `0 1px 2px rgba(0,0,0,.25)`; title per tab |
| `isSw` | colour palette (varieties): 20×20 squares radius 6, gap 5, max-width 170; the current one ringed `0 0 0 2px #fff, 0 0 0 4px {hex}` |
| `isTog` | tasks material toggle (icon `package`) |
| `isAct` | pencil + trash icon buttons; every `isAct` is rewritten to `isEd` (P:10052) |
| `isEd` | one icon button 32×32 (44×44 on touch), border #e2e8f0, radius 7, icon `pencil` 13px #475569, title «Redaktə et»; opens the edit modal; the row's delete moves into that modal as «Sil» (`delFn`, P:10049, P:10052) |

Status cell `_swCell` (P:9747-9751): read-only → text «aktiv» / «deaktiv»; a system row → text «sistem qeydi —
söndürülmür»; else the switch, title «Aktivdir» / «Deaktivdir — seçimlərdə görünmür».

Deactivate / restore `_regToggleOf` (P:9737-9739): toggles `userRegOff[tab|_regPK]` (1 = off, deleted = on); audit
`{module:'Reyestr', action:'deaktiv edildi'|'aktivləşdirildi', diff:'{tab label}: {name}[ · {farm label}]'}` (farm part
on catalogue and party tabs with a farm); toast «{name} — deaktiv edildi» / «{name} — aktivləşdirildi» (success). No
confirm dialog. The row dims at once (opacity .5); an off record leaves the pickers of other modules (`regOff`), its
history stays. The landowner pseudo-tab writes the `suppliers|…` key and the audit label «Təchizatçılar».

Phone cards (P:2833, P:10066-10068): shown when `M` and the tab is not tasks, config or users (tasks shows nothing on a
phone, live 390); the table is hidden then. List `flex column gap 8 padding 10`; card `background:#fff;border:1px solid
#e2e8f0;border-radius:12px;padding:12px 14px;flex column gap 8;cursor:pointer` (+ `opacity:.6` when the row is dimmed);
340 px wide at 390.
- line 1: name 14px / 700 #0f172a `overflow-wrap:break-word` + sub 12px #64748b `margin-top:2px`; right: balance `tnum`
  14px / 700 nowrap, #dc2626 when it starts with «−», else #0f172a.
- sub = the texts of cells 2..n that are `isTxt` / `isTel` / `isTwo` (party tabs: not cell 7, the balance), without «—»,
  empty and «— hərəkət…» values, joined « · ».
- balance = party tabs: cell index 6; other tabs: the first `isBtn` cell (users' «Kassa icazəsi» on staff).
- line 2: status pill «Aktiv» (#f0fdf4 / #15803d) or «Deaktiv» (#f1f5f9 / #94a3b8), 11.5px / 700, radius 999, padding
  3px 10px — from the dimmed row, also in read-only lists; «Redaktə» button (min-height 44, border #e2e8f0, radius 9,
  padding 0 14px, 13px / 600 #334155) when the row has an edit action; its click stops propagation.
- a card click = the first cell's `open` (detail), else nothing. The card has no status switch: deactivating is not
  possible on a phone (only through the edit modal's delete or on desktop).

## 5. Delete dialog «Silinsin?» (markup P:4106-4143, logic P:9675-9704, P:17107-17111)

`_regAskDel(r, tab)` (P:9703-9704) computes the impact now and stores `regDelAsk {r, tab, isMat, label, tabLabel,
blocked, balStr, cnt, what}`; the tab is sealed at open. `tabLabel` = the label of the current `registryTab`
(«Məhsul kateqoriyaları» for a product category), so the landowner pseudo-tab says «Təchizatçılar».

`_regDelImpact(tab, name)` (P:9680-9702), three levels (owner R3):
1. blocked: customers / suppliers / staff / workers with a non-zero ledger balance (|bal| > 0.004; parties with migrated
   data only on the active farm) → `balStr = fmt(bal)`; materials with stock in «anbarda» / «sahədə» > 0.004 → `isMat`,
   `balStr` «{qty with comma} {unit} qalıq (anbarda/sahədə)».
2. warn: `cnt > 0` linked records, `what` per tab (parties: [[Registry Parties Logic]]; staff / workers «iş qeydi»;
   materials «anbar sətri»; varieties «əkmə qeydi»; tasks «iş qeydi»; units «anbar sətri»; losses «itki qeydi»;
   products «kvartal/sort»; product category «məhsul»; categories «maliyyə/məhsul qeydi»).
3. free: nothing.

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| overlay | P:4108 | fixed, `rgba(15,23,42,.5)`, z 85, centred, padding 20 | no click handler: outside click and Escape keep it open (live) |
| card | P:4109 | `agri-modal-card`, white, radius 16, `max-width:400px`, padding 24, `agriFade .18s` | ≥ 960 px the global rule P:59 makes it `min(880px,92vw)` wide (5+ children): 880 at 1280 (live) |
| head | P:4110-4113 | icon box 34×34 radius 10 #fef2f2, `trash-2` 16px #dc2626; title 16px / 700 «Silinsin?» | |
| lead | P:4114 | 13.5px #334155 line 1.55 | «**{label}** — {tabLabel} siyahısından silinəcək.» |
| blocked | P:4115-4120 | #fef2f2, border #fecaca, radius 10, padding 10px 13px; icon `octagon-alert` 14px #dc2626; text 12.5px #b91c1c line 1.55 | «Açıq balans var: **{balStr}** — borc bağlanmamış qeyd silinmir. Əvvəl Kassa & Balanslarda hesabı bağlayın, sonra silin. Hələlik yalnız status açarı ilə deaktiv edə bilərsiniz.» |
| blocked material | P:4121-4126 | same | «Material silinmir — **{balStr}**. Əvvəl qalığı sıfırlayın (sərf, ziyan və ya sayım ilə). Hələlik status açarı ilə deaktiv edə bilərsiniz — seçimlərdə görünməz, qalıq və tarixçə qalır.» |
| warn | P:4127-4132 | #fffbeb, border #fde68a; `triangle-alert` #d97706; 12.5px #92400e | «Bu qeydlə bağlı {cnt} {what} var — silinsə tarixçə köhnə adla qalır (kağız-dəftər prinsipi).» |
| free | P:4133-4135 | 12px #64748b line 1.55 | «Heç bir qeyddə istifadə olunmayıb — sərbəst silinir.» |
| note | P:4136 | 12px #64748b, margin-bottom 18 | «Silinən qeydin surəti Audit jurnalına yazılır. Qeydi saxlayıb seçimlərdən çıxarmaq üçün silmək əvəzinə status açarı ilə deaktiv edin.» |
| «Ləğv et» | P:4138 | border #e2e8f0, white, radius 9, padding 10px 18px, 14px / 600 #334155 | `regDelAsk = null` |
| «Sil» | P:4139, P:17111 | radius 9, padding 10px 18px, 14px / 600 white; blocked #cbd5e1 `not-allowed`, else #dc2626 pointer | blocked → nothing (P:9677); else `_regDelOf(r, tab)` and close |

`_regDelOf` (P:9644-9674): removes the record (per tab), clears its `userRegOff` key (`tab|name`, and for catalogue tabs
`tab|name|farm`), writes audit `{module:'Reyestr', action:'silindi', diff:'{what}: {name}[ · {farm}][ · surət — {field
snapshot}]'}` and toasts «{name} silindi». Party details in [[Registry Parties Logic]].

## 6. Detail modal frame (markup P:4181-4224, logic P:9826-9926, P:17112-17114)

Opened by a click on a text cell (`open`) of a detail tab (parties, staff, materials, varieties, workers, units,
categories, products; tasks through its first cell) or a phone card: `regDetail {name, type|tab, farm?, tip2?}`.

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| overlay | P:4183 | fixed `rgba(15,23,42,.5)`, z 80, padding 20 | no outside click, no Escape (live) |
| card | P:4184 | `agri-modal-card`, `onClick=stop`, white, radius 16, `max-width:460px`, padding 24 | 880 wide at 1280, 350 at 390 (live) |
| title | P:4186 | 17px / 700 #0f172a | the record name |
| × | P:4187 | 28×28, transparent, radius 7, `x` 17px #94a3b8 | `regDetail = null` |
| field rows | P:4189-4194 | flex gap 14, padding 8px 0, border-bottom #f8fafc; key 130px 12px / 600 #64748b; value 13px #334155 line 1.5 `overflow-wrap:anywhere` | per tab |
| «Balans — canlı» | P:4195-4201 | parties only; key as rows; value: balance link button (style of the table cell) or text 13px #334155 | link closes the modal and goes to Maliyyə › Ödənişlər (`arK` / `apK`) |
| «Əlaqəli qeydlər — canlı» | P:4202-4212 | margin-top 12, padding-top 10, border-top #f1f5f9; caption 10.5px / 700 #94a3b8 upper case letter-spacing .06em; rows padding 6px 0 | only when the tab gives relations |
| buttons | P:4213-4218 | right, gap 10, margin-top 16; «Sil» border #fecaca white radius 9 padding 9px 16px 13px / 600 #dc2626 icon `trash-2` 14; «Redaktə et» #16a34a white, icon `pencil` | shown when `regDetailCanEdit ∧ _canWriteReg`; «Sil» when `regDetailCanDel ∧ _canWriteReg` |
| base hint | P:4219-4221 | 11.5px #94a3b8 line 1.5, margin-top 14 | only for a base (non-user) record (texts P:9924) |

`regDetailCanEdit` = user record ∨ customers / suppliers / varieties (base editable); `regDetailCanDel` = user record ∨
customers / suppliers (P:9921-9923). «Redaktə et» closes the detail and calls `_regEditOf` without `delFn`, so that edit
modal has no «Sil» (live); «Sil» closes and opens the delete dialog. Base hints (P:9924): editable base «Baza qeydidir —
ad kilidlidir, qalan sahələr redaktə olunur. Silinsə surəti auditdə qalır; açıq borc varsa silinmə bloklanır.»; other
base «Baza qeydidir — bu tabda baza redaktəsi «təmiz başlanğıc» işinə bağlıdır; deaktiv üçün cədvəldəki status
açarı.»

## 7. Add / edit modal frame «Reyestrə əlavə» (markup P:4226-4264, logic P:16321-16435, P:17115, P:17137-17138)

State `catAdd {kind, f, editKey?, editBase?, farm?, tgt?, delFn?, editTip?}`; `setCAF(p)` merges into `f` (P:16323).
The same modal opens from other modules (`tgt` gi / mat / sr / tm / lf / xc / kv: the saved name goes back into that
form). Kinds and their fields: `caDefs` P:16335-16357 (per-kind fields on the tab pages).

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| overlay | P:4228 | fixed `rgba(15,23,42,.5)`, z 80, padding 20 | no outside click, no Escape (live) |
| card | P:4229 | `agri-modal-card` (sticky head and footer, P:38-40), `onClick=stop`, white, radius 16, `max-width:420px`, padding 24 | 880 at 1280, 350 at 390 (live) |
| title | P:4231, P:16360 | 17px / 700 | create: the kind title («Yeni müştəri» …); edit: «Redaktə — » + title without «Yeni » («Redaktə — müştəri») |
| farm note | P:4231, P:16899 | 11px #64748b / 500, margin-top 3 | only when the kind title contains «işçi» (case-insensitive): «Bu qeyd {farm label; «Bütün bağlar» → f1} bağına yazılacaq — işçilər bağ-bağ saxlanır.» |
| × | P:4232 | as the detail × | `catAdd = null` |
| base-edit note | P:4234, P:17137-17138 | #f8fafc, border #e2e8f0, radius 9, padding 9px 12px, `lock` 13px #64748b, 12px #475569 | «**{name}** — baza qeydidir: AD dəyişmir (tarixçə və balans ada bağlıdır) — qalan sahələr redaktə olunur, dəyişikliklər bu qeydin üstünə yazılır. Boş buraxılan sahədə baza dəyəri qalır.»; sort: «**{name · product}** — baza sortudur: ad və məhsul dəyişmir (rəng, çip və tarixçə ada bağlıdır). Yalnız yetişmə/saxlama redaktə olunur.» |
| field block | P:4236 | margin-bottom 14 | |
| label | P:4237 | 12.5px / 600 #334155, margin-bottom 6; «*» #dc2626 when required; «(istəyə bağlı)» #94a3b8 / 500 when optional and not a checkbox | |
| text input | P:4241 | `type` tel for phone else text; `inputMode` tel / decimal (num) / text; `maxLength` phone 20, name 120, else 100000; border #e2e8f0, radius 10, padding 11px 13px, min-height 44, 13.5px | `note` without options is a textarea rows 3, resize vertical, line 1.5 |
| select | P:4243 | same box | options; default value = the first option; `addable` adds «+ Yeni vahid əlavə et», `addcat` «+ Yeni kateqoriya əlavə et» (`__new`) |
| new-option inputs | P:4245-4246 | border #86efac, background #f0fdf4, radius 10, 13px, margin-top 8 | `addcat`: «yeni kateqoriya adı — məs. Sitrus»; `addable`: «yeni vahid adı — məs. bağlama» (flex 2) + «qısaltma * — məs. bğl» (flex 1) |
| checkbox | P:4238 | #f8fafc box radius 10 padding 11px 13px, accent #16a34a 16×16, label 13px / 600, hint 11.5px #94a3b8 | |
| read-only | P:4239 | #fffbeb, border #fde68a, `lock`, 12.5px #92400e | task unit lock |
| date | P:4240 | `agri-dinp` type date, as text input | |
| multi | P:4244 | chips radius 8 padding 7px 11px 12px / 600; on #16a34a / #f0fdf4 / #15803d | empty list: «bu bağda kvartal yoxdur» |
| field error | P:4242 | 12px #b91c1c, margin-top 6 | payday only |
| similar-name box | P:4249-4254, P:16431 | #fffbeb, border #fde68a, radius 9; text 11.5px #92400e; input min-height 44, border #fcd34d, placeholder «səbəb (məs. satış üçün yeni partiya)» | materials only (tara name clash) |
| edit note | P:4255 | #fffbeb box, `info` 13px #b45309, 11.5px #92400e | «Köhnə qeydlər dəyişdirilmir (kağız-dəftər prinsipi) — onlarda əvvəlki ad yazılı qalır. Amma ad dəyişsə də hesabat, balans və qalıqda köhnə və yeni ad BİR sətirdə toplanır (tərəf, maliyyə kateqoriyası, material, sort).» |
| create note | P:4256 | 11.5px #94a3b8, margin-bottom 16 | «Qeyd birbaşa Reyestrə yazılır və formada avtomatik seçili olur.» |
| save | P:4258, P:16435, P:17115 | radius 9, padding 10px 18px, 14px / 600 white; ok #16a34a pointer, else #cbd5e1 `not-allowed` | «Əlavə et» (create) / «Yadda saxla» (edit); click does nothing until ok |
| «Sil» | P:4259, P:16434 | `order:3;margin-left:auto`, border #fecaca, white, radius 9, padding 10px 14px, 13px / 600 #dc2626 | only when `delFn` (edit opened from the table pencil) ∧ `_canWriteReg`; closes the modal and opens «Silinsin?» |
| «Ləğv et» | P:4260 | border #e2e8f0 white, radius 9, padding 10px 18px, 14px / 600 #334155 | `catAdd = null` |

Field input filter (P:16423): phone keeps only digits, «+», spaces, «(», «)», «-» («+994 (50) abc-12 x34» → «+994 (50)
-12 34», live); `phi` keeps digits . , - and a «-» toasts «PHI mənfi ola bilməz — 0 və ya müsbət gün yazın (QS-031).»
(error); `num` keeps digits . ,; `payday` normalised by `_pdClean` (P:16400).

Save gate `caOk` (P:16424-16432): every field passes: `addable` + `__new` → new name and short ≥ 1; `addcat` + `__new` →
new name ≥ 2; payday ≥ 1 and no error; optional fields and selects pass; `short` ≥ 1; `num` required → > 0; any other
required text → trimmed length ≥ 2. Plus no «-» in `phi`, and with a similar-name hit a reason ≥ 3. Live: name '' / «a»
/ «  a  » grey #cbd5e1, «ab» green #16a34a.

Save (P:16436-…): numbers that do not parse or are negative in material / göl number fields → toast ««{label}» sahəsində
rəqəm anlaşılmadı və ya mənfidir: «{raw}». Düzəldin və ya boş buraxın.», nothing saved. Create audit `{module:'Reyestr',
action:'yaradıldı', diff:'{diff}[ · {farm}]'}` (farm on catalogue and party kinds), default toast «Yadda saxlanıldı».
Edit (`editKey`): a rename onto another existing name of the same pool (`_nrmNm` equal) → error toast ««{hit}» adlı qeyd
artıq var — ad dəyişdirilmədi (i/ı, ə/e, boşluq fərqi eyni ad sayılır).» (parties, materials, day-wage workers); audit
`action:'redaktə edildi', diff:'{what}: {old}[ → {new}][ · {farm}]'`, toast «{name} yeniləndi»; a rename moves the
`userRegOff` key and appends `userRenames {k, farm, o, n, when, who}` for party / category / material / sort kinds.
Create with «Bütün bağlar» and no farm from the caller → toast «Əvvəl bağ seçin — kataloqlar bağa məxsusdur («Bütün
bağlar» yalnız baxışdır).» (catalogue kinds) or «Əvvəl bağ seçin — tərəf bağa məxsusdur («Bütün bağlar» yalnız
baxışdır).» (parties). Per-kind rules on the tab pages.

## Live checks
2026-11-06, `SHOOMLA_OWNER_DATA=…agri-data-2026-11-03.json node scripts/parity/shell/registry-frame.mjs proto 1280` and
`… proto 390` (Sahib, Quba Bağı):
- Titles / subtitles: Müştərilər «Reyestr · 6 qeyd», Təchizatçılar 6, Torpaq sahibləri 1, İşçilər 4, Günəmuzd
  kateqoriyaları 9, Məhsullar 4, Sortlar 12, Əməliyyatlar 11, Materiallar 11, Vahidlər 9, İtki səbəbləri 5, Maliyyə
  kateqoriyaları 19, users and config «Reyestr · Sistem». Header buttons «İmport», «İxrac» + primary on customers,
  suppliers, landowners, workers, varieties, tasks, materials; only the primary on staff, products, units, losses,
  categories, users; none on config.
- Sidebar sub-nav at 1280: heads «TƏRƏFLƏR», «İŞÇILƏR», «KATALOQ», «SISTEM» and the 14 items in `_rgH` order. 390: select
  «Bölmə» 44 px high with the 13 labels in `registryTabs` order; after «Torpaq sahibləri» from the drawer, select
  «Müştərilər» then «Təchizatçılar» → title «Torpaq sahibləri» (regSupLand not reset).
- Banners (staff, workers, tasks, users, all-farms) verbatim as §3.
- Search on Müştərilər: «bakı» 1 row, «BAKI» 0, «Hüquqi» 6, «zzzz» 0 rows and no message, «  » 6 and no «Təmizlə»;
  subtitle stays «6 qeyd»; the query stays after switching to Təchizatçılar.
- Sort «AD»: «AD ↑» Aaf, Bakı, Fermer dostu, Fermer Kooperativi, Gənclik, Şərab; «AD ↓» reversed; third click «AD» and the
  original order. «BALANS ↑»: «— hərəkət yoxdur», −52 399, −35 197, −600, 0, 0; «↓» the reverse. Header 11.5px / 600
  #94a3b8, «BALANS» right-aligned, the empty action header `cursor:auto`.
- Deactivate «Bakı Marketləri ASC»: toast «✓ Bakı Marketləri ASC — deaktiv edildi», row opacity .5; again →
  «aktivləşdirildi», not dimmed.
- Delete (through the edit modal «Sil»): blocked «Açıq balans var: −52 399 ₼ …», «Sil» #cbd5e1 not-allowed; warn
  «Şərab Zavodu №2 … Bu qeydlə bağlı 5 satış/ödəniş qeydi var …», «Sil» #dc2626; free on the landowner «dsfersefewdfw —
  Təchizatçılar siyahısından silinəcək.» + «Heç bir qeyddə istifadə olunmayıb — sərbəst silinir.»; overlay z 85, card
  880 × 255..297 at 1280; Escape and outside click keep it open.
- «Bütün bağlar» on Müştərilər: 16 rows «{name} · {farm}», columns without STATUS / action, banner shown, buttons
  «İmport», «İxrac» only; on Məhsullar «Yeni məhsul» stays and its click toasts ««Bütün bağlar» — yalnız baxış.
  Kataloqa əlavə etmək …». Phone cards: 340 × 112 (with «Redaktə»), 340 × 88 without; tasks, users, config: no cards.
- Read-only Mühasib (`test@agroshefa.az`, `registry-parties.mjs`): columns without STATUS / action, no primary button,
  «İmport» / «İxrac» shown, read-only banner; detail modal only × and the balance link.
- Not verified live: the in-page side nav (never rendered), `isTwo` cells (no tab uses them), a system-row status
  cell on a party tab (none exists), the `phi` negative toast and the similar-name box (materials page), the
  write-gate toast «Rolunuz bu modulda YALNIZ BAXIR …» (no write control is reachable for a read-only role; the import
  save path was not driven as Mühasib).

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything»: the row lists per tab with the per-farm scope and the «Bütün bağlar»
merge (AN-5), the status (active / inactive) per farm, the system-row flag (new need: «Əmək», «Bağ salınma işçiliyi —
podratçı», «Məhsul yığımı» cannot be switched off), the delete impact (blocked by balance / stock, linked count and its
noun; AN-4, stock part new need), the effective permissions that decide read-only (AN-12), duplicate and rename clash
checks (AN-11), and sorting when lists are paged (AN-7; sorting loaded rows in the client is pure UI). Pure UI stays in
the client: search over the loaded rows (AN-8 if the server searches), the asc / desc / off cycle, the input filters
(phone characters, numbers), the save gate (required, length ≥ 2), which modal is open.
