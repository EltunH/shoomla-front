---
type: prototype
updated: 2026-11-06
tags: [prototype, registry, catalog, logic-map]
---
# Registry catalogue (products, varieties, tasks, units, losses) - prototype logic map

The tab-specific logic of five «Kataloq» tabs of «Reyestr» in the canonical prototype `sources/agri FMS.dc.html` (owner
export 2026-11-03, repo copy 2026-11-03): Məhsullar (`products`, with the product-category chips), Sortlar
(`varieties`), Əməliyyatlar (`tasks`), Vahidlər (`units`), İtki səbəbləri (`losses`). Owner rule [[Working Rules]]
«Prototype logic map» (2026-11-05): a slice reads this page, not the prototype code; the live check stays. Re-check the
P:lines after a new owner export.

Covered: markup P:2688-2693, P:2738-2749 (and the cell kinds of P:2836 these tabs use); logic P:7090-7116, P:7136-7138,
P:7602-7616, P:7626-7655, P:7953-7973, P:8172, P:8368-8378, P:9579-9590, P:9623-9745 (tab branches), P:9779-9780,
P:9807-9821, P:9873-9908, P:9927-9958, P:10026-10053, P:16329-16334, P:16342-16356, P:16404-16408, P:16466-16519
(edit branches), P:16536-16607 (create branches), P:16621-16631. Only referenced: the shared frame (tab switch, search,
sort, generic cells, switch, delete dialog, detail and add / edit modal frames, phone cards) in [[Registry Logic]];
materials, day-labour categories and finance categories in [[Registry Catalog 2 Logic]]; the sort colour helper
`sortColorOf` (P:7952) in [[Planting Drawer Logic]] §1.

## 1. Shared catalogue rules (used by every tab below)

| name | P:line | exact effect |
|---|---|---|
| `_catTab(tab)` | P:7645 | true for `products, materials, varieties, tasks, workers, categories, losses`: the tab is per orchard. `units` is NOT: units are shared by every orchard |
| `_pFarm()` | P:7638 | the active orchard id, `null` in «Bütün bağlar» |
| `_catRows(key, farm)` | P:7642 | user rows of `key` with no `farm` or `farm` = the active orchard; in «Bütün bağlar» every user row, de-duplicated by name (finance categories by name+tip) |
| `_catMine(r)` | P:7644 | a user row belongs to the active orchard (or has no farm, or no orchard is active); edits and deletes touch only these |
| farm stamp | P:7574, P:16523 | while `userCatMig` is set (it is in the owner data), every new user row of `userRegMats, userRegSorts, userTasks, userRegWorkers, userFinCats, userProducts` gets `farm` = the orchard of the add (`_catStampF`) or the active orchard |
| create needs an orchard | P:16523, P:16626 | header «+» on a `_catTab` tab in «Bütün bağlar» → toast ««Bütün bağlar» — yalnız baxış. Kataloqa əlavə etmək üçün yuxarıdan bağ seçin (hər bağın öz kataloqu var).», no modal; the save repeats it as «Əvvəl bağ seçin — kataloqlar bağa məxsusdur («Bütün bağlar» yalnız baxışdır).». Units open in «Bütün bağlar» |
| deactivate key | P:9736-9740 | `userRegOff['{tab}|{name}|{farm}']` on a `_catTab` tab with an orchard, else `'{tab}|{name}'` (units always; «Bütün bağlar» writes the global key) |
| `regOff(tab, name)` | P:7634-7637 | the global key, or the orchard key of the active orchard on a `_catTab` tab; `tasks` + a `sysTasks` name («Fertiqasiya») is never off |
| `_nrmNm(n)` | P:7747 | lower case, accents stripped, ə→e, ı→i, every non `[a-z0-9]` removed: «Golden Delicious» = «golden-delicious» = «GOLDENDELICIOUS» |
| write role | P:8587, P:9746 | `_canWriteReg` = Sahib, or a role with `reyestr` = 2, or a role not in `roleNamesAll` (P:7858); catalogue tabs are NOT blocked in «Bütün bağlar» (only parties are) |
| `_regActionable` | P:9753 | write role ∧ tab in `_regSwitchTabs` (P:9623: all five tabs here): adds the «Status» and action columns (P:9756) |
| toasts | P:7596 | a save with no own text toasts «Yadda saxlanıldı»; create `A()` (P:16442) has no text; edit `AE()` (P:16450) «{new name} yeniləndi»; delete «{name} silindi» (P:9649-9673); switch «{name} — deaktiv edildi» / «— aktivləşdirildi» (P:9739) |
| audit | P:16442, P:16450, P:9649 | module «Reyestr»; create action «yaradıldı» diff «— → {kind}: …», edit «redaktə edildi» diff «{what}: {old}[ → {new}]», delete «silindi» diff «{what}: {name}[ · surət — {snapshot}]»; a « · {orchard}» suffix on per-orchard kinds (`_audK` P:16441: material, sort, task, worker, xcat, srcat, chan, fincat, cat, product, customer, supplier, lossrsn; not unit, not prodcat) |

Roles (P:7864-7869, P:7878): Sahib 2; Mühasib 1 (owner data `cfgRolePerms` also 1); «Baxış» 1; Operator (briqadir) and
Aqronom 0 (the Reyestr nav item is hidden); a user role 0 unless set in the matrix. «Menecer» is not in `roleNamesAll`
(P:7858, only the old list P:7060), so a «Menecer» user would be an unknown role = full rights. A level-1 role sees
values as text: switches → «aktiv» / «deaktiv», no pencil, no palette, the task toggle and norm as text; the Status and
action columns disappear on products and units (`reg.cols` only, P:9756) but stay on varieties and tasks (fixed column
lists). Any write by a level-1 role is refused centrally ([[Registry Logic]] §7, P:7579-7584).

Header «+» label per tab (P:16758): products «Yeni məhsul», varieties «Yeni sort», tasks «Yeni əməliyyat», units «Yeni
vahid», losses «Yeni səbəb»; it opens `catAdd {kind, f:{}}` with kind `product, sort, task, unit, lossrsn` (P:16630).

## 2. Məhsullar (`products`)

### 2.1 Rows and columns (P:7090-7094, P:9807-9821)
Columns «Məhsul · Kateqoriya · Vahid · Sortlar» + «Status · ''» for a write role. Rows: the base rows Alma (Meyvə, «kq /
ton»), Üzüm (Meyvə, «kq / ton»), Nar (Meyvə, «kq»), then this orchard's `userProducts` `[name, cat or «—», unit or
«—»]`. «Sortlar» is live for every row: `_sortsOf(name)` joined «, », «—» when none (the seed's fourth column is
ignored). `_sortsOf(pr)` (P:7973) = the base `sortsByProduct[pr]` minus deactivated + this orchard's user sorts of `pr`
minus deactivated.

Note: Armud and Şaftalı are products (keys of `sortsByProduct`, P:7953, so in `productNames` P:7957-7959 and in every
product picker) but have no row here: they cannot be viewed, edited or deactivated in this tab.

Cells: a base row ends with the switch and an empty action cell; a user row with the switch and «Redaktə et» (pencil;
«Sil» lives inside the edit modal, [[Registry Logic]] §4). Every text cell opens the detail modal (`_detailTabs`
P:10026). Delete exists only for user rows.

### 2.2 Category chips (markup P:2738-2749, logic P:9811-9820)
Strip `display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:12px`; caption «Kateqoriyalar» 10.5px / 700,
letter-spacing .06em, upper case, `#94a3b8`, margin-right 4.

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| chip | P:2743, P:9819 | `border-radius:999px;padding:6px 13px;font-size:12px;font-weight:700`; on `border:1px solid #16a34a;background:#f0fdf4;color:#15803d`, off `border:1px solid #e2e8f0;background:#fff;color:#64748b` | first «Hamısı · {all rows}» (on when no filter); then each category in first-seen order of the rows, then every `userProdCats` name not seen yet: «{cat} · {rows of cat}» (a user category with no product shows «· 0») |
| chip click | P:9814-9816 | | sets `prodCatFilter` to the category; the same chip again clears it; «Hamısı» clears. The table shows only rows of that category (0 rows → empty table) |
| pencil | P:2744, P:9817 | only a `userProdCats` chip and a write role; borderless, padding 2, icon 11px `#94a3b8`, title «Adı dəyiş — bütün məhsullara yayılır» | opens `catAdd {kind:'prodcat', editKey:cat}` |
| × | P:2744, P:9818 | same rule; icon `x` 12px `#dc2626`, title «Sil» | opens the delete dialog with tab `prodcat`, tab label «Məhsul kateqoriyaları» (P:9704) |
| «Yeni kateqoriya» | P:2747, P:9820 | write role only; `border:1px dashed #cbd5e1;background:#fff;border-radius:999px;padding:6px 13px;font-size:12px;font-weight:700;color:#475569`, icon `plus` 12px, gap 5 | `catAdd {kind:'prodcat', f:{}}`; shown in «Bütün bağlar» too (product categories are global, no orchard check) |

Product categories (`userProdCats`) are global (no farm). The base list `_prodCatBase` (P:16329): Meyvə, Tumlu meyvə,
Çəyirdəkli meyvə, Giləmeyvə, Qərzəkli, Sitrus, Üzüm, Tərəvəz, Dənli, Digər. `_prodCatOpts` (P:16330) = base + user
names, minus those switched off under `categories|{name}|Məhsul` (no UI writes that key any more: the chips have no
switch).

### 2.3 Forms
«Yeni məhsul» (P:16342): Ad * (placeholder «məs. Fındıq»), Kateqoriya * (select `_prodCatOpts` + «+ Yeni kateqoriya əlavə
et»; default the first option «Meyvə»), Vahid (istəyə bağlı) (free text, placeholder «məs. kq / ton»). Picking «+ Yeni
kateqoriya…» adds a green input under it (P:4245): placeholder «yeni kateqoriya adı — məs. Sitrus», `border:1px solid
#86efac;background:#f0fdf4;border-radius:10px;padding:11px 13px;font-size:13px;margin-top:8px`; ok needs ≥ 2 characters
(P:16426). Save ok: name trimmed ≥ 2 (P:16430).

Create (P:16578-16584): name equal by `_nrmNm` to a product name (non-deactivated) or a `sortsByProduct` key → toast
««{typed}» adlı məhsul artıq var.», the modal stays open. A new category name equal (case-insensitive) to an existing
option is replaced by it; else it is written to `userProdCats` with its own toast «Kateqoriya əlavə olundu: {name}». Row
`{name, cat, unit trimmed}`; audit «— → məhsul: {name} ({cat}[ · {unit}])»; toast «Yadda saxlanıldı»; modal closes.

Edit (from the pencil, user rows only, P:9725, P:16474-16477): same fields, prefilled (cat default «Meyvə»). Rename has no
duplicate check (the pool of P:16452 has no product branch). Writes this orchard's row, moves the off key
`products|old` → `products|new` (P:16466); audit «redaktə edildi» «məhsul: {old} → {new}».

«Məhsul kateqoriyası» (`prodcat`, P:16345): one field Ad * (placeholder «məs. Sitrus»); title «Məhsul kateqoriyası» (no
«Yeni»), edit title «Redaktə — Məhsul kateqoriyası». Card 420 wide (fewer than 5 children).
- Create (P:16576-16577): equal by `_nrmNm` to any option → toast ««{existing}» kateqoriyası artıq var.» and the modal
  closes; else `userProdCats += {name}`, audit «— → məhsul kateqoriyası: {name}» (no orchard suffix).
- Edit (P:16473): renames the category and every `userProducts` row of it in every orchard; moves the off key; no
  duplicate check. Audit «məhsul kateqoriyası: {old} → {new}».
- Delete (P:9664-9665, impact P:9700): count = this orchard's user products of that category, «{n} məhsul»; never
  blocks; removes the category only (products keep the old name); audit snapshot «{n} məhsulda istifadə — ad qeydlərdə
  qalır» when n > 0.

### 2.4 Detail, delete
Detail (P:9904-9908): Kateqoriya, Vahid, Mənbə («istifadəçi əlavəsi» / «baza qeydi»); «Əlaqəli qeydlər — canlı»: Sortlar
«{n} sort: {names}» or «sort yoxdur — Sortlar tabından əlavə edin»; Kvartallar «{n} kvartal bu məhsuldadır» or
«istifadə yoxdur» (counted over all orchards). Base rows: no buttons, hint «Baza qeydidir — bu tabda baza redaktəsi
«təmiz başlanğıc» işinə bağlıdır; deaktiv üçün cədvəldəki status açarı.»
Delete impact (P:9699): kvartals of the product (all orchards) + its live sorts, «kvartal/sort»; never blocks. Delete
(P:9672) removes this orchard's row; snapshot «vahid {unit or —}».

## 3. Sortlar (`varieties`)

### 3.1 Rows (P:7095-7110, P:9927-9938)
Columns «Sort · Məhsul · Yetişmə · Saxlama (ay) · Rəng · Status · ''» (fixed, every role, P:9756). Rows in order:
1. the 12 base rows (Golden Delicious, Fuji, Gala, Mədrəsə, Bayanşirə, Rozblov, Cresthaven, Redhaven, Elegant Lady,
   Konfrans, Williams, Gülöyşə) with the ripen / keep override of this orchard (`_sortEditsV` P:7652: global keys plus
   `{name}|{farm}` keys of the active orchard);
2. this orchard's `userRegSorts` `[name, product or —, ripen or —, keep or —]`;
3. «extra»: every planting sort of this orchard (all orchards in «Bütün bağlar») that is not a user sort and that no base
   row equals or starts with: `[sort, product, —, —]` (no edit, no delete; switch and palette yes).

### 3.2 Colour cell (P:9588-9589, P:10030-10038, markup P:2836)
Palette `#16a34a #65a30d #0d9488 #0ea5e9 #2563eb #7c3aed #c026d3 #db2777 #ef4444 #f97316 #f59e0b #475569`; box
`display:flex;gap:5px;flex-wrap:wrap;max-width:170px`; swatch `20×20`, radius 6, pointer, title = hex; the current colour
gets `box-shadow:0 0 0 2px #fff,0 0 0 4px {hex}`. The colour key is the short chip name: the first planting / built-in
sort name equal to the row name, else one the row name starts with («Golden Delicious» → «Golden»), else the row name;
current = `sortColorOf(chipName)`. Click → `userSortColors[chipName] = hex` (global, not per orchard), toast «Yadda
saxlanıldı», auto-audit «avto-qeyd: sort rəngləri». Read-only role: empty cell.

### 3.3 Status and actions (P:10040-10046)
Every row has the switch (base, user, extra). Last cell: user sort → «Redaktə et» (delete inside the modal); base sort →
«Redaktə et» edit only (no delete anywhere); extra → empty. Deactivation hides the sort from new planting pickers through
`_varOff` (P:7967-7968): a sort is off when `regOff('varieties', n)` or any `varieties|…` key whose name equals n or starts
with «{n} ». Edge: the prefix test ignores the orchard suffix, so switching off «Golden Delicious» in one orchard (key
`varieties|Golden Delicious|f1`) hides «Golden» in every orchard (code reading, not driven live).

### 3.4 Forms
«Yeni sort» (P:16356): Sort adı * («məs. Qırmızı Aport»), Məhsul * (select `productNames`, default the first «Alma»),
Yetişmə («məs. Payız»), Saxlama (ay) («məs. 4-6»); ripen / keep free text. Ok: name ≥ 2.
Create (P:16599-16607, QS-005): duplicate only within the same product — `_nrmNm` equal to a user sort of that product,
a `sortsByProduct[product]` name or a base row of that product → toast ««{name}» adlı sort bu məhsulda artıq var —
dublikat yaradılmadı.», modal closes. If the name exists under another product it is saved as «{name} ({product lower
case, az})» with toast ««{name}» adı başqa məhsulda var — sort «{name} ({product})» kimi yazıldı (hesablar qarışmasın).»;
if that suffixed name exists too → the duplicate toast with it. Audit «— → sort: {final} ({product})».
Base edit (`editBase`, P:9730-9731, P:16511-16518): only Yetişmə and Saxlama; lock box «{name} · {product} — baza sortudur:
ad və məhsul dəyişmir (rəng, çip və tarixçə ada bağlıdır). Yalnız yetişmə/saxlama redaktə olunur.» (P:17138). Saves to
`userRegSortEdits['{name}|{farm}']` (or `{name}` in «Bütün bağlar») only the values that differ from the seed and are
non-empty; nothing left → key removed (back to the seed). Audit «sort (baza) — yetişmə {v or —} · saxlama {v or —}:
{name}». Toast «{name} yeniləndi».
User edit (P:9732, P:16519): all four fields; no rename duplicate check; rename records `userRenames {k:'sort'}`
(P:16450) and moves the off key.

### 3.5 Detail, delete
Detail (P:9873-9881): Məhsul, Yetişmə, Saxlama (ay) (override first), Mənbə («istifadəçi əlavəsi» / «baza qeydi[ ·
yetişmə/saxlama override edilib]»); Əlaqəli: «Əkmə qeydləri» «{n} qeyd · {k} kvartal» or «əkmə yoxdur» (this orchard,
name equal or starting with the planting sort). Base: «Redaktə et» and the hint «Baza qeydidir — ad kilidlidir, qalan
sahələr redaktə olunur. Silinsə surəti auditdə qalır; açıq borc varsa silinmə bloklanır.» (P:9924; the delete sentence
does not apply to sorts: base sorts have no delete). Extra rows: no detail edit.
Delete impact (P:9695): plantings (all orchards) whose sort equals the name or is its prefix, «əkmə qeydi»; never blocks.
Delete (P:9670) removes this orchard's user row; snapshot «{product} · yetişmə {r} · saxlama {k}».

## 4. Əməliyyatlar (`tasks`)

### 4.1 Banner and rows (P:2688-2693, P:7602-7631, P:9939-9958)
Banner (grey info, [[Registry Logic]] §3): «Yeni iş növü üçün yuxarıdakı «+ Yeni qeyd» düyməsindən istifadə edin —
material tələbi isə hər sətirdəki açarla dəyişir.» line break, bold `#334155` «Norma necə hesablanır:» «adambaşı/gün =
işin həcmi ÷ işləyən nəfər sayı. Xana boşdursa, bu bağda bu iş növünün son 10 qeydinin medianı (ortanc dəyəri) işləyir.
Kişi və qadın üçün norma eynidir — fərq yalnız gündəlik haqdadır.»

Rows: `taskDefs` keys minus `legacyTasks` («Fertiqasiya (suvarma+dərman)»): base Dərmanlama, Suvarma, Fertiqasiya, Budama,
Gübrələmə (cərgə), Parsinka basdırma (ədəd), İplə bağlama (metr), Ot biçini (cərgə), Məhsul yığımı (kq), Scouting
(müşahidə), then this orchard's user tasks. Columns fixed for every role: «Əməliyyat · Qrup · Vahid · Material tələbi ·
Norma — adambaşı/gün · Status · ''». The task tab is a table at 390 too (no phone cards, P:10066).

| cell | P:line | value / rule |
|---|---|---|
| Əməliyyat | P:9941 | name, `#0f172a` 600, pointer; opens the detail |
| Qrup | P:7626-7629 | «Adi iş» / «Suvarma» / «Dərman-gübrə»: base map (Fertiqasiya, Suvarma → su; Dərmanlama, Gübrələmə → dg), other base → adi; user `grp`, obs → adi; else by name /suvarma|fertiqasiya/ → su, /dərman|gübrə|çilə/ → dg |
| Vahid | P:9941 | unit, or «müşahidə (kəmiyyətsiz)» when null |
| Material tələbi | P:9942-9944 | group dg or read-only role → text «həmişə (dərman-gübrə)» / «tələb olunur» / «tələb olunmur»; else toggle button, icon `package` 12px, label «Tələb olunur» / «Tələb olunmur», `border-radius:8px;padding:5px 11px;font-size:11.5px;font-weight:700`; on `#16a34a` border, `#f0fdf4`, `#15803d`; off `#e2e8f0`, `#fff`, `#94a3b8` |
| toggle click | P:9944 | `userTaskCfg['{name}|{farm}']` (or `{name}` in «Bütün bağlar») = 0 when it was on, 1 when off; toast «Yadda saxlanıldı», auto-audit «avto-qeyd: əməliyyat tənzimi». `taskNeedMat` (P:7631): dg → true; orchard key, then global key; then the user task's `needMat`; then the base list (Dərmanlama, Gübrələmə, Parsinka basdırma, İplə bağlama) |
| Norma | P:9945-9956 | see 4.2 |
| Status | P:9957, P:9741-9751 | switch; «Məhsul yığımı» → text «sistem qeydi — söndürülmür». «Fertiqasiya» has a working switch (row dims, toast) but `regOff` ignores it (P:7634), so it never leaves the pickers |
| action | P:9958 | user task + write role → «Redaktə et»; base → empty |

Row dim `opacity:.5` when switched off. Deactivated tasks leave the field-work task picker (`opTaskOpts` P:13968).

### 4.2 Norm cell (P:9947-9956)
`_tnAll = userTaskNorm[name]` = `{farmId: text}`.
- unit null → text «— müşahidə işi (kəmiyyətsiz)».
- read-only role → the active orchard's own value + « {unit}», else «—» (never inherited).
- «Bütün bağlar» → text «{orchard label}: {v} {unit}» for each orchard with v > 0 joined « · », or «— (bağ seçin —
  redaktə bağ-bağdır)».
- else an input (class `tnum`, type text; `width:100%;max-width:240px;border:1px solid #e2e8f0;border-radius:8px;padding:8px
  10px;font-size:12.5px`), value = own text; placeholder «digər bağdan: {v} {unit}» (the first other orchard with v > 0,
  only while own is not > 0), else «yoxdur — median işləyir».
- `onInp` on every change: every «-» removed; trimmed empty → the orchard key deleted (and the task key when empty);
  else the text is stored as typed (no number check: «1,5», «0», «abc» stay). Each keystroke persists: toast «Yadda
  saxlanıldı», auto-audit «avto-qeyd: əl norması». No ✓ button (no dirty state on this cell).
- «0» is stored but counts as no norm for inheritance (`nn` > 0 tests), so the placeholder still shows the other orchard.

Median (`_normMedian`, P:8368-8378, shown in the detail): walk `fwList` in order, take at most 10 entries of this type
and orchard, skipping «gözləyir», «ləğv», observation entries, entries whose `planUnit` differs from the task unit, no
`actualQty` > 0, or headcount 0 (sum of `workers[].count`, else `pay[][0]`); value = actualQty ÷ headcount; fewer than 5
→ null; median of the values (even count: mean of the two middle ones).

### 4.3 Forms
«Yeni əməliyyat növü» (P:16353): Ad * («məs. Kölgələmə toru çəkilməsi»), Vahid * (select `cərgə, ədəd, metr, kq, ha,
müşahidə` + active user units + «+ Yeni vahid əlavə et»; default «cərgə»), «Qrup — formada nə soruşulur» (istəyə bağlı)
(Adi iş / Suvarma / Dərman-gübrə), «Material tələbi» * (Tələb olunmur / Tələb olunur), «Norma — adambaşı/gün (bu bağ
üçün, istəyə bağlı)» (istəyə bağlı) — the label shows «(istəyə bağlı)» twice — free text, placeholder «məs. 400 — boşdursa
son işlərin medianı işləyir». «+ Yeni vahid…» shows two green inputs (P:4246): «yeni vahid adı — məs. bağlama» (flex 2)
and «qısaltma * — məs. bğl» (flex 1); ok needs both ≥ 1 (P:16425). Ok: name ≥ 2.
Create (P:16559-16565): unit «müşahidə» → observation (`unit:null, obs:true`, group adi); a new unit is written to
`userRegUnits {name, short or name}` with toast «Vahid əlavə olundu: {name}[ ({short})]». Duplicate: `_taskDupOf` (P:7750,
another task with the same `_nrmNm`) → toast ««{existing}» adlı əməliyyat növü artıq var — yenisi yaradılmadı.», closes;
the exact same name as an existing task → nothing saved, no toast, the modal closes (live). Norm saved only when > 0 and
not observation, to the active orchard (`f1` in «Bütün bağlar»). Group map Suvarma → su, Dərman-gübrə → dg, else adi.
Audit «— → əməliyyat növü: {name} ({unit}[ · material tələb edir][ · norma {v} {unit}/nəfər])».
Edit (user tasks, P:9733-9735, P:16501-16510): prefilled unit («müşahidə» for obs), group label, needMat, the active
orchard's norm. Unit lock (P:16404-16408): when the task has completed («tamamlandı» / «yarımçıq») entries, the unit
field is an amber read-only box (`border:1px solid #fde68a;background:#fffbeb;border-radius:10px;padding:11px 13px;font-size:12.5px;color:#92400e`, lock icon) «{unit} — dəyişmir: bu növdə {n} tamamlanmış iş var (köhnə faktlar,
norma və haqq bu vahiddədir). Başqa vahid lazımdırsa, yeni iş növü yaradın.»; the save repeats it as toast ««{old}» üzrə
{n} tamamlanmış iş var — vahid dəyişmir ({u0} → {u1}): köhnə faktlar, norma və haqq köhnə vahiddədir. Yeni vahid
lazımdırsa, yeni iş növü yaradın.» (error). Rename onto another task → toast «Bu adda əməliyyat növü artıq var — ad
dəyişilmədi.». The save drops the `userTaskCfg[old]`/`[new]` global override (the table toggle and the form must not
fight), moves the norm map to the new name and writes the form norm (empty deletes) for the active orchard, moves the
off key.

### 4.4 Detail, delete
Detail (P:9882-9890): Qrup, Vahid («müşahidə (kəmiyyətsiz)»), Material tələbi, «Norma — adambaşı/gün» («{v} {unit} — əl
ilə (reyestr)» / «yazılmayıb — son 10 qeydin medianı işləyir» / «bağ seçin — norma bağ-bağdır»), with an orchard «Son 10
qeydin medianı» («{median rounded to 0.1} {unit} · {n} qeyd» / «hesablanmır — ≥5 tamamlanmış qeyd lazımdır»), «Necə
hesablanır» «adambaşı/gün = işin həcmi ÷ işləyən nəfər sayı; median — bu bağda bu iş növünün son 10 qeydinin ortanc
dəyəri. Kişi və qadın AYRILMIR — gündəlik haqq cinsə görə fərqlidir, norma eynidir.», Mənbə; Əlaqəli «İş qeydləri» «{n}
qeyd» / «qeyd yoxdur» (non-cancelled, this orchard). Base tasks: no buttons + the «təmiz başlanğıc» hint.
Delete impact (P:9696): non-cancelled entries of the type in every orchard, «iş qeydi»; never blocks. Delete (P:9671):
snapshot «vahid {müşahidə|unit} · material tələb olunur|tələb olunmur».

## 5. Vahidlər (`units`)
Rows (P:7114-7115, P:9780): base Kiloqram (Çəki, kq), Ton (Çəki, t), Ədəd (Say, əd), Hektar (Sahə, ha), Manat (Pul, ₼),
then every `userRegUnits` row `[name, «İstifadəçi əlavəsi», short or —]` (shared, no orchard). Columns «Vahid · Tip ·
Qısaltma · Status · ''». Base rows: empty status and action cells (no switch, P:10048). User rows: switch + «Redaktə et».
Detail (P:9900-9903): Qısaltma, Mənbə; Əlaqəli «Anbar sətirlərində» «{n} sətir» / «istifadə yoxdur» (stock rows of this
orchard with that unit name or short).
«Yeni vahid» (P:16355): Vahid adı * («məs. Litr», ≥ 2), Qısaltma * («məs. l», ≥ 1, P:16429). Create (P:16568-16571): the
name is already an active user unit (exact) or a base unit (`_nrmNm`) → nothing saved, no toast, modal closes (live:
«Kiloqram»); a switched-off user unit with the same name is not caught (a second row is written). Row `{name, short or
name}`; audit «— → vahid: {name} ({short})» (no orchard suffix). Edit (P:9723, P:16499-16500): both fields, no duplicate
check, moves the off key. Delete impact (P:9697): stock rows with that unit (all orchards), «anbar sətri»; delete removes
every `userRegUnits` row of that name; snapshot «qısaltma {short}». Off units leave `regUnitNames` (P:8172), the unit
selects of the material and task forms.

## 6. İtki səbəbləri (`losses`)
Rows (P:7111-7112, P:9779, P:7647-7648): base Quruma, «Məhsuldar deyil — çıxarıldı», «Zərərverici / xəstəlik», «Mexaniki
zədə», «Şaxta / dolu» (Mənbə «baza»), then user reasons not equal to a base name: Mənbə «istifadəçi əlavəsi» (with an
orchard) or «köhnə qeyd (bütün bağlar)» (old string rows, shown in every orchard). Columns «Səbəb · Mənbə · Status ·
''». Every row has the switch; user rows «Redaktə et». No detail modal (not in `_detailTabs`); row clicks do nothing.
The edit toast «Baza səbəbin adı dəyişmir — lazım deyilsə açarla söndürün.» (P:9724) has no trigger: base rows have no
pencil.
«Yeni itki səbəbi» (P:16354): Səbəb * («məs. Dolu», ≥ 2); card 420 wide. Create (P:16566-16567): needs an orchard;
`_nrmNm` equal to an active reason of the orchard or a base reason → toast ««{typed}» səbəbi artıq var (söndürülübsə
açarla yandırın).», the modal stays open; else `userLossReasons += {name, farm}`, audit «— → itki səbəbi: {name}». Edit
(P:16497-16498): rename onto an existing reason → toast ««{name}» səbəbi artıq var.». Delete impact (P:9698): loss
records with that reason, «itki qeydi»; delete (P:9669) removes this orchard's (and old global) rows. Off reasons leave
`lossReasonsOf` (P:7649-7651), the tree-loss modal list.

## Live checks
2026-11-06, `SHOOMLA_OWNER_DATA=… node scripts/parity/shell/registry-catalog.mjs proto 1280 [tabs|detail|add|edit|norm|allfarms|ro]`
and `proto 390 tabs`, owner export `agri-data-2026-11-03.json`, Sahib, Quba Bağı:
- Products: «Reyestr · 4 qeyd»; chips «Hamısı · 4» (on), «Meyvə · 4», «Sirf test ucun · 0», «Yeni kateqoriya»; rows Alma
  «Golden, Fuji, Gala, Rozblov», Üzüm, Nar, QA-Fındıq «—» (only the user row has «Redaktə et»); switch 40×22 #16a34a.
  Chip «Sirf test ucun» → 0 rows. Add: grey #cbd5e1 at «» and «A», green at «Al»; category list = the 10 base + «Sirf
  test ucun» + «+ Yeni kateqoriya əlavə et»; dup «alma» → toast ««alma» adlı məhsul artıq var.», modal open. Prodcat
  add «meyve» → toast ««Meyvə» kateqoriyası artıq var.», closed; prodcat × → «Silinsin? Sirf test ucun — Məhsul
  kateqoriyaları siyahısından silinəcək. Heç bir qeyddə istifadə olunmayıb — sərbəst silinir.» Detail Alma: «4 sort:
  Golden, Fuji, Gala, Rozblov», «15 kvartal bu məhsuldadır», base hint, no buttons. «Bütün bağlar»: 7 rows, chips
  Meyvə 4, Çəyirdəkli meyvə 2, Qərzəkli 1, Sirf test ucun 0, «Yeni kateqoriya» still shown.
- Varieties: 12 rows; palette rings Golden Delicious #16a34a (user colour), Fuji #f59e0b; swatch 20×20 radius 6; pick
  #7c3aed on Fuji → ring moves, toast «Yadda saxlanıldı». Base rows have «Redaktə et»; base edit modal «Redaktə — sort»,
  lock text, fields Payız / 6-8 only. Add grey at «Q», green at «Qırmızı»; product list Alma, Üzüm, Armud, Şaftalı,
  Nar, QA-Fındıq; dup «golden delicious» on Alma → toast «… adlı sort bu məhsulda artıq var — dublikat yaradılmadı.»,
  closed; «Fuji» on Armud → toast ««Fuji» adı başqa məhsulda var — sort «Fuji (armud)» kimi yazıldı …» + «Yadda
  saxlanıldı», row «Fuji (armud) · Armud · — · —».
- Tasks: 11 rows; Dərmanlama «həmişə (dərman-gübrə)», norm placeholder «digər bağdan: 25 cərgə»; Budama placeholder
  «digər bağdan: 6 cərgə»; toggle «Tələb olunmur» #94a3b8 on #fff (112×40 at 1280 where the label wraps, 123×26 at
  390). Norm on Budama: «0» stored, placeholder unchanged; «1,5» kept as text, placeholder «yoxdur — median işləyir»;
  «-3» → «3»; each change toasts «Yadda saxlanıldı». Toggle → «Tələb olunur» + toast. «Məhsul yığımı» status «sistem
  qeydi — söndürülmür»; «Fertiqasiya» switch → dims, toast «Fertiqasiya — deaktiv edildi», back «— aktivləşdirildi».
  Add: duplicate «Budama» → modal closes, no toast, still 11 rows. «+ Yeni vahid…» → inputs «yeni vahid adı — məs.
  bağlama» / «qısaltma * — məs. bğl», save grey. Detail Budama: «hesablanmır — ≥5 tamamlanmış qeyd lazımdır», «4 qeyd».
  «Bütün bağlar»: norm text «QA-SEZON: 25 cərgə» / «— (bağ seçin — redaktə bağ-bağdır)»; «+» → toast ««Bütün bağlar»
  — yalnız baxış. Kataloqa əlavə etmək …», no modal; switches and toggles still active.
- Units: 9 rows, base rows without switch / pencil; add grey until «Litr» + «l»; dup «Kiloqram» → silent close; «Litr»
  valid → row «Litr · İstifadəçi əlavəsi · l», toast «Yadda saxlanıldı». «test» edit «Redaktə — vahid»; delete dialog
  «… sərbəst silinir.»; switch off → opacity .5, toast «test — deaktiv edildi». «Bütün bağlar» «+» opens «Yeni vahid».
- Losses: 5 base rows with switches, no detail on click; add card 420×266; dup «quruma» → toast ««quruma» səbəbi artıq
  var (söndürülübsə açarla yandırın).», modal open; Quruma off/on toasts.
- Every detail modal: Escape and a click outside keep it open (add / edit modals: no handler in the markup P:4228, not
  driven).
- 390: cards (no switch on a card, status pill «Aktiv» `#f0fdf4` / `#15803d` 11.5px; base product and unit cards have
  no «Redaktə»; base sort cards have «Redaktə», 44 high); tasks stay a table.
- Mühasib (test@agroshefa.az, `reyestr` = 1): products columns «Məhsul · Kateqoriya · Vahid · Sortlar» only; varieties
  colour cell empty, status «aktiv»; tasks material «tələb olunmur» text, norm «—», status «aktiv»; no «+» button.
- Not verified live: the `_varOff` cross-orchard prefix leak (§3.3), the task unit lock (no user task with completed
  entries in the owner data), the median with ≥ 5 entries, prodcat rename spreading to other orchards, base-sort override
  save, phone add modals.

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything»: per row `systemKey`, `active` and the locked keys (AN-136, covers the
«Məhsul yığımı» lock; «Fertiqasiya» must be decided: locked in the comment P:7613, switchable in the UI); the products'
live variety list and the «Sortlar» column; usage counts of the detail and the delete dialog (sorts, parcels, work
entries, stock rows, loss records: new need, one `usage` object per catalogue row); duplicate and same-name-other-product
rules (409 per AN-11 style, AN-33 for varieties); loss reasons per orchard (AN-37); variety colour (AN-40); task group
(AN-49); per-orchard norm and the median of the last 10 entries (new need: `normByFarm`, `median{value, count}`); the
unit lock count (completed entries per task type, new need); `needsMaterial` per orchard (new need). Pure input checks
stay in the form: name ≥ 2, short ≥ 1, required selects, the norm field's minus stripping (owner to confirm number-only).
