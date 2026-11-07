---
type: prototype
updated: 2026-11-06
tags: [prototype, field-work, journal, logic-map]
---
# Field work journal - prototype logic map

The exact logic of the «Sahə işləri» module shell and its work journal (`view==='emeliyyatlar'`, tab «Jurnal») in the
canonical prototype `sources/agri FMS.dc.html` (owner export 2026-10-26, repo copy 2026-10-29): page head, tab segment,
filters, table rows, empty state, header import / export, roles, «Bütün bağlar», and every entry point from other
modules. Owner rule [[Working Rules]] «Prototype logic map» (2026-11-05): a slice reads this page, not the prototype
code; the live check stays. Every line names its P:line. Re-check the P:lines after a new owner export.

Covered: markup P:262-287 (page head, read-only banner), P:1199-1204 (shell, tab segment), P:1361-1428 (journal card),
P:5732-5737 (export drawer body); logic P:10992-11059, P:14232-14284 (export rows), P:9422, P:9452-9475, P:9547-9562
(import `fwj`), P:16758, P:16791, P:17066-17071, P:17124-17129, helpers P:7616-7631, P:7847-7850, P:7855-7878,
P:8210-8211, P:8345-8382, P:8580-8592. Only referenced (own pages): [[Field Work Drawer Logic]] (plan / new entry
drawer, opened by «Yeni iş qeydi», P:16653-16655), [[Field Work Complete Logic]] («Tamamla», state seeded at
P:11049), [[Field Work Detail Logic]] (detail modal `detailId`, cancel modal `fwCancelAsk`), [[Field Work Attendance
Logic]] (tab «Davamiyyət tabeli» P:1205-1360, incl. its pending badge P:1213-1215), the global import modal P:4640-4690.

## 1. Shared helpers (the other four field-work pages reference this table)

| name | P:line | exact effect |
|---|---|---|
| `fwList` | P:10994 | `s.fwList` (persisted user key, init `null` P:6973, loaded P:8439) or the seed `this.fieldWork` (P:8105-8113, 8 demo rows) |
| entry shape | P:8105, P:14207, P:14824, P:15240, P:9551-9555 | `{ id, docNo, groupId?, groupN?, wageShare?, date 'DD.MM.YYYY', farm, block (kvartal label text), type (task name), sort? / sorts?, rows? (text), crew (text), pay [[count, rate],…], workers [{who, count, rate, gender?, monthly?}], monthly?, machineId?, aqreqatId?, driver?, plan, planQty, planUnit, obs?, plannedStaff?, agId?, fert?, resp, dayOverReason?, payMode 'piece'? + pieceRate, pieceUnit, pieceQty, pieceSplit[{amount}], pieceTreesRows, actual (text), actualQty, status, diff, mats?, attendees?, sortSplit?, water {lakeId, hours, m3}?, normaAlti {val, avg, heads, unit, reason}?, dozaKen {limit, items[{name, pct}], reason}?, phiKen {msg}?, phiDone {reason}?, imp? }` |
| status values | P:14207, P:14824, P:11012 | `gözləyir` (plan written), `tamamlandı`, `yarımçıq` (observation / scouting result), `ləğv`; seed rows also `yarımçıq` |
| `docNoOf(w)` | P:7849 | `w.docNo`, else numeric id → «Sİ-» + id padded to 3 (`Sİ-007`), else «Sİ-?» |
| `taskGroup(name)` | P:7627-7629 | `baseTaskGroup[name]`; a base task → `adi`; a user task's `grp`; user observation task → `adi`; name matches `/suvarma|fertiqasiya/i` → `su`; `/dərman|gübrə|çilə/i` → `dg`; else `adi`. Labels `taskGrpLbl` P:7626: adi «Adi iş», su «Suvarma», dg «Dərman-gübrə» |
| `_isIrrType(t)` | P:7847 | `taskGroup(t)==='su'` |
| `legacyTasks` | P:7616 | `{ 'Fertiqasiya (suvarma+dərman)':1 }` |
| `fwSortsOf(w)` | P:7618 | `w.sorts` (non-empty array) copy, else `[w.sort]`, else `[]` |
| `waterStrOf(w)` | P:7848 | no `w.water` → ''; else «Su: {lake name, «göl» when the lake id is unknown, «göl yoxdur» without id} · {nn(hours)} saat» + « · {round(m3)} m³» when m3 > 0, else « · həcm yoxdur» |
| `mny(v)` | P:7850 | rounded to qepik; integer → plain digits («315»), else 2 decimals with a comma («0,30»); no thousands separator, no « ₼» |
| `nn(v)` / `_pnum(v)` | P:8382, P:8379 | `_pnum` parses «1 234,5» / «1234.5» text; `nn` = that number when finite and > 0, else 0 (negative → 0) |
| `dmy(iso)` / `isoOfDmy(d)` | P:8210-8211 | `YYYY-MM-DD` → «DD.MM.YYYY» (other text unchanged) / «DD.MM.YYYY…» → `YYYY-MM-DD` (else '') |
| `statusBadge(s)` | P:8345-8362 | base `display:inline-block;padding:3px 10px;border-radius:999px;font-size:11.5px;font-weight:600`; `tamamlandı` #dcfce7 / #15803d, `ləğv` #fee2e2 / #b91c1c, `gözləmə` #ffedd5 / #c2410c (unknown key → `qaralama` #f1f5f9 / #475569) |
| `farmMatch(f)` | P:8364 | `activeFarm==='all'` or `activeFarm===f` |
| `kvOptsSorted(arr)` | P:7765 | keeps the `v:''` option on top, sorts the rest (`_kvOptsSorted0`) |

## 2. Roles and permission (P:7860-7878, P:8580-8592, P:16791)

`_permOf(role, 'emeliyyatlar')` (P:7878): Sahib 2; else `cfgRolePerms[role].emeliyyatlar` when set, else the default
`_rolePermDefault` (P:7864-7869). 0 = nav item hidden and the view guard sends the user to the first allowed module
(P:8586-8592); 1 = view only; 2 = full. A role not in `roleNamesAll` (P:7858: Sahib, «Operator (briqadir)», Aqronom,
Baxış + `userRoles`) gets full access (`_roleKnown` false). `_cwCur = _canWriteView(view)` (P:8587-8588): Sahib,
unknown role or perm ≥ 2.

| role | default (P:line) | owner data `cfgRolePerms` | on the journal |
|---|---|---|---|
| Sahib | 2 (P:7864) | - | everything |
| Operator (briqadir) | 2 (P:7865) | no override → 2 | writes: «Yeni iş qeydi», «Tamamla», cancel ✕; `canSeeMoney()` false (maliyye 0, P:7871): export list without fin / maya / mayaiz / audit and ₼ columns dropped (P:14231-14236); the journal wage column is NOT masked (P:11051, measured); global search only hits Sahə işləri / Materiallar (P:14329) |
| Aqronom | 1 (P:7866, QS-022 migration P:7862) | 1 | view only: read-only banner, no «Yeni iş qeydi», no «Tamamla» / ✕; eye and row click open the detail; global search returns nothing for Aqronom (P:14329) |
| Baxış | 1 (P:7868) | custom «QA-S Baxış» 1 | as Aqronom |
| Mühasib (user role) | 0 (P:7867, QS-065) | 0 | nav item hidden, view not reachable |
| Menecer | not a prototype role | - | n-a (the app's Menecer has no prototype source) |

Read-only banner (P:285-287, `roBannerHas` P:16791 = `!_cwCur` and not export view, not dashboard): `display:flex;
align-items:center;gap:8px;margin:-6px 0 14px;padding:9px 12px;border:1px solid #e2e8f0;background:#f8fafc;
border-radius:10px;font-size:12.5px;color:#475569`, icon `eye` 15px #64748b, «Bu modulda rolunuz yalnız baxışdır — yazı
düymələri gizlədilib. Dəyişiklik lazımdırsa Sahibə müraciət edin.»

## 3. Page head and tab segment

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| title | P:264, P:8660 | 22px / 700, letter-spacing -.02em | «Sahə işləri» |
| subtitle | P:265, P:8660 | 13.5px #64748b, margin-top 4 | «İşçi + briqadir plan→fakt; tamamlanan iş aqronomik jurnala düşür» |
| «İmport» | P:271-273, P:17125-17126 | outline: border #e2e8f0, #fff, radius 9, padding 8px 14px, 13px / 600 #334155, icon `file-input` 15px, gap 7; title «CSV faylından və ya Excel-dən yapışdırmaqla gətir» | shown on this view for every role (no role check, measured for Aqronom / Baxış); click `{impAsk:'fwj', impRaw:'', impMap:null, impHdr:true}` (§7) |
| «İxrac» | P:274-276, P:17127-17129 | same, icon `file-output`; title «Bu tabın hesabatını CSV kimi çıxar» | every role; click `{drawer:'export', exType: fwTab==='davamiyyet' ? 'tabel' : 'fw'}` (§7) |
| «Yeni iş qeydi» | P:280-282, P:8672, P:16758, P:16791 | primary `R.pagePrimaryBtn`, plus icon | only when `isCreateView` (`_canWriteView('emeliyyatlar')`); opens the drawer (P:16653-16655, [[Field Work Drawer Logic]]) |
| tab segment | P:1201-1204 | `display:inline-flex;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;margin-bottom:14px;background:#fff` | two `agri-ghost` buttons |
| tab style `_fwSeg(on)` | P:14651 | `border:none;padding:8px 16px;font-size:12.5px;font-weight:700;cursor:pointer`; on #16a34a / #fff, off #fff / #64748b | «Jurnal» (`davH.jurnal` → `fwTab:'jurnal'`), «Davamiyyət tabeli» (`davH.dav` → `fwTab:'davamiyyet'`), P:14546 |
| tab state | P:14521, P:16880 | `fwTab = s.fwTab or 'jurnal'` (not persisted) | `fwTabJurnal`, `fwTabDav` |

No KPI cards above the journal: removed (comment P:10993 «3 işçi-tipi info kartı yığışdırıldı»).

## 4. Filter state and derived values (P:10995-11022, bindings P:17066-17071)

| name | P:line | default | exact effect |
|---|---|---|---|
| `s.fwFrom` / `s.fwTo` | P:6973 | `null` | `null` = untouched → default range; '' = no limit on that side; ISO text = limit |
| `fwFromV` / `fwToV` | P:10999-11000 | today − 1 month (`setMonth(m-1)`, JS overflow: 31.03 → 03.03) / today, local `YYYY-MM-DD` | the shown input values (`data-dval`, written into the DOM by P:8484) |
| `fwIsDefault0` | P:10998 | true | both `fwFrom` and `fwTo` are `null`; touching either date makes it false |
| `fwInRange(w)` | P:11004 | | entry date not parseable → always in; default range ∧ `gözləyir` → always in (old pending stay visible); else `from ≤ date ≤ to` by `YYYYMMDD` keys, an empty side is no limit |
| `fwAllScoped` | P:11005 | | `fwList` filtered by `farmMatch(w.farm)` (all statuses, all dates) |
| `fwKvFilter` | P:11007, P:17071 | '' | `w.block === value` (exact text) |
| `fwStatusFilter` | P:11007 | '' | `__norm` → `!!w.normaAlti`; `__doza` → `!!w.dozaKen`; `__phi` → `!!w.phiKen` (also resolved ones); else `w.status === value` |
| `fwGrpFilter` | P:11007 | '' | `taskGroup(w.type) === value` |
| `fwQ` | P:11008, P:17071 | '' | trimmed, `toLowerCase()`; matches the lower-cased text «{docNo} {type} {block} {crew} {plan} {actual}». JS lower case keeps the dot of «İ» («Sİ» → «si̇»): «Sİ-08» and «sİ-08» hit, «si-08» / «SI-08» do not (measured). Filters on every keystroke |
| `fwScoped` | P:11013 | | `fwAllScoped` ∩ range ∩ kvartal ∩ group ∩ status ∩ search |
| `fwHasFilter` | P:11014 | true | any of `fwFromV`, `fwToV`, kvartal, status, group, search non-empty: true by default (the default range counts) |
| `fwFilterCountStr` | P:11016 | | «{fwScoped.length} / {fwAllScoped.length} qeyd» |
| `fwEmpty` | P:11017 | | `fwHasFilter ∧ fwScoped.length === 0`; with every filter cleared and no rows nothing is shown (empty table + footer) |
| `fwRangeBad` | P:11018 | | both set and `fwFromV > fwToV` (ISO compare); a warning only, the filter still runs (0 rows) |
| `onFwFrom` / `onFwTo` | P:11019-11020 | | write the input value (an emptied input writes '') |
| `fwClear` | P:11021 | | `{fwFrom:'', fwTo:'', fwKvFilter:'', fwStatusFilter:'', fwGrpFilter:'', fwQ:''}`: dates become empty (no range), not the default |
| `fwReset`, `fwNotDefault`, `notPending` | P:11022, P:17068, P:11049 | | bound but used by no markup (dead) |

Options:
- kvartal `fwKvOpts` (P:11009): «Bütün kvartallar» + the distinct `w.block` texts of `fwAllScoped` (every date and
  status, so names of archived parcels and old rows stay), sorted by `kvOptsSorted`.
- status `fwStOpts` (P:11012): «Bütün statuslar», «Gözləyir», «Tamamlandı», «Yarımçıq», «Norma altı», «Doza
  kənarı», «PHI pozulmuş», «Ləğv» (values '', gözləyir, tamamlandı, yarımçıq, __norm, __doza, __phi, ləğv).
- group `fwGrpOpts` (P:11008): «Bütün iş qrupları», «Adi işlər» (adi), «Suvarma» (su), «Dərman-gübrə» (dg).

Order `fwOrdered` (P:11034-11036): `gözləyir` first; then work date (`isoOfDmy`) newest first, unparseable dates last;
equal date → `String(b.id).localeCompare(String(a.id), {numeric:true})` (higher / newer id first).

## 5. Journal card (markup P:1362-1425)

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| card | P:1362 | #fff, border #e2e8f0, radius 14, overflow hidden | |
| header row | P:1363 | padding 15px 20px, border-bottom #f1f5f9, flex, gap 9, wrap | |
| icon / title / note | P:1364-1366 | `clipboard-check` 18px #16a34a; 15px / 600; 12px #64748b | «Sahə işləri jurnalı»; «— briqadir səhər (plan) → axşam (fakt); tamamlanan iş əməliyyat kimi qeyd olunur» |
| filter group | P:1367 | `margin-left:auto`, flex, gap 8, wrap | |
| search | P:1368 | border #e2e8f0, radius 9, padding 8px 10px, 12.5px #334155, `min-width:190px` | placeholder «axtar: sənəd №, iş, kvartal, briqada…» |
| «Tarix:» | P:1369 | 11.5px / 600 #94a3b8 | |
| from / to | P:1370-1371 | `agri-dinp tnum`, `type=date`, border #e2e8f0, radius 8, padding 7px 10px, 12.5px #0f172a; «—» 12px #64748b between | `fwFromV` / `fwToV` |
| kvartal select | P:1372 | radius 8, padding 7px 8px, 12px #0f172a, `max-width:190px` | `fwKvOpts` |
| status / group selects | P:1373-1374 | same, no max-width | |
| reverse warning | P:1376-1378 | only `fwRangeBad`; inline-flex gap 5, 11.5px / 700 #b91c1c on #fef2f2, border #fecaca, radius 7, padding 5px 10px; icon `alert-triangle` 12px | «Aralıq tərsdir — başlanğıc son tarixdən sonradır» |
| count chip | P:1379-1380 | only `fwHasFilter`; `tnum` 11.5px / 700 #15803d on #f0fdf4, border #dcfce7, radius 7, padding 5px 10px | «9 / 32 qeyd» |
| «Təmizlə» | P:1381 | only `fwHasFilter`; flex gap 5, border #e2e8f0, #fff, radius 7, padding 6px 10px, 11.5px / 600 #475569, icon `x` 12px | `fwClear` |
| scroller | P:1385 | `overflow-x:auto;transform:scaleY(-1)`; the table again `scaleY(-1)`: the horizontal scrollbar sits on top | |
| table | P:1385 | `width:100%;border-collapse:collapse;table-layout:fixed;min-width:1200px` | |
| header cells | P:1386-1395 | #f8fafc row; th padding 9px 8px, 10.5px / 700, letter-spacing .06em, uppercase, #94a3b8, nowrap | «Tarix / Sənəd» (112, padding-left 20), «İş» (140), «Kvartal» (170), «Briqada / işçi» (190), «Səhər: plan», «Axşam: fakt», «Status» (128, centre), «Əməliyyat» (184, right, `position:sticky;right:0;background:#f8fafc`, padding-right 16) |
| empty state | P:1417-1423 | only `fwEmpty`; column, centre, gap 9, padding 34px 20px; `calendar-x` 32px #cbd5e1; 13px / 600 #64748b; button border #e2e8f0, radius 8, padding 7px 14px, 12.5px / 600 #475569 | «Seçilmiş aralıqda qeyd yoxdur» (same text when the cause is search / status / kvartal), «Filtri təmizlə» → `fwClear` |
| footer | P:1424 | padding 13px 20px, border-top #f1f5f9, 12px #64748b, flex gap 8; `info` 14px | «Axşam faktiki yazılanda işlədilən material avtomatik anbarda "sahədə işlək" vəziyyətinə keçir; tamamlanan iş maya dəyəri / AKEA jurnalına düşür.» (straight quotes) |

Phone (P:63): `@media (max-width:820px){ main table{display:block;overflow-x:auto;white-space:nowrap} }`: the table
becomes its own scroll box, so the sticky «Əməliyyat» column sticks to the 1200 px table, not the screen, and scrolls
away (measured at 390). On a coarse pointer `.agri-icbtn` is 44×44 (P:65) and inputs / selects 16px, min-height 44
(P:67, P:70).

## 6. Row `fieldWorkRows` (P:11037-11059, markup P:1397-1415)

| field | P:line | rule | markup (P:line) |
|---|---|---|---|
| row | P:11058 | `rowStyle`: `border-top:1px solid #f1f5f9;cursor:pointer;` + `ləğv` `opacity:.55` / `gözləyir` `background:#fefce8` (by status, for every role); class `agri-row`; click `open` → `{detailId:w.id}` | P:1398 |
| date / docNo | P:11043 | `w.date` text; `docNoOf(w)` | P:1399: td padding 10px 8px 10px 20px; date `tnum` 12.5px #64748b nowrap; docNo `tnum` 10.5px / 700 #94a3b8, margin-top 2 |
| type | P:11043 | `w.type` + « · fertiqasiya» when `w.fert ∧ _isIrrType(type) ∧` not a legacy task | P:1400: 12.5px / 600 #0f172a, ellipsis, nowrap, `title` = text |
| block / sub | P:11044, P:11057 | sub = «cərgə {w.rows}» and / or the sorts joined «, » (separator « · »); shown when rows or sorts; a completed piece entry with `pieceTreesRows` → «cərgə {pieceTreesRows}» | P:1401: block 12.5px / 700 ellipsis + title; sub `tnum` 10.5px / 600 #7c3aed, margin-top 2, ellipsis |
| crew | P:11043 | `w.crew` text | P:1402: td 12px #475569 |
| `wageMain` | P:11051 | all monthly (`w.monthly`, or workers present and none daily) → «Aylıq maaşlı» #94a3b8; else with `w.pay`: `mny(groupN > 1 ? wageShare : Σ count×rate)` + « ₼» #15803d; no pay → '' | P:1402: `tnum` 13.5px / 700, margin-top 3 |
| `wageSub` | P:11041, P:11052 | all monthly → «{n} nəfər aylıq» (or ''); else `_paySub` + (groupN > 1: « · cəmi {Σ, raw number} ₼ ÷ {groupN} sətir»). `_paySub`: with workers the daily lines «{count}×{rate}» joined « + », « ₼» when any daily, then «{n} nəfər aylıq» (« · » before it when daily lines exist); without workers the `pay` pairs joined « + » + « ₼»; else '' | P:1402: `tnum` 11px #94a3b8, margin-top 1 |
| piece pay | P:11054-11057 | `payMode==='piece'`: paid = Σ `pieceSplit.amount` or qty × rate; `wageMain` done → `mny(paid)` « ₼», else «İşə görə» (#15803d either way); `wageSub` «{rate with comma} ₼/{unit or «vahid»}» + done ∧ qty > 0 « · {qty} {unit}» + split « · {n} işçiyə ayrıca» | measured «315 ₼» / «0,3 ₼/ağac · 1050 ağac»; pending «İşə görə» / «0,3 ₼/ağac» |
| plan | P:11043 | `w.plan` text | P:1403: 12px #475569 |
| actual | P:11043 | `w.actual` or «—». Written by complete as «{qty} {unit} ({sort} {qty}, …) · {note}» or the note or «—» (P:15240), by cancel «Ləğv: {reason}» (P:14824), by import (P:9555) | P:1404: 12px #0f172a | The completion appends « · [materialsız: {reason}]» after the note when it took the no-material path (P:15232-15233).
| water line | P:11042 | `waterStrOf(w)` #0369a1; none on an irrigation entry `tamamlandı` / `yarımçıq` → «Su yazılmayıb» #b45309 | P:1404: `tnum` 11px / 600, margin-top 2 |
| status pill | P:11058 | text `w.status`; style `statusBadge`: tamamlandı green, ləğv red, any other (gözləyir, yarımçıq) the orange «gözləmə» style | P:1405: cell centred, column gap 4 |
| «norma altı» chip | P:11045-11046 | `!!w.normaAlti`; title: with `val`: heads `h` = `normaAlti.heads` (> 0) or Σ worker counts; `h > 0` → «{h} nəfər norma ilə {r(avg×h)} {unit} etməli idi, edib {r(val×h)} — {r(max(0, avg−val)×h)} az. », else «Norma (adambaşı): {avg} {unit} · fakt: {val} — {r(max(0, avg−val))} az. »; without `val` «Norma altı. »; then «Səbəb: {reason or —}». `r` = round to 0.1 | P:1405: amber #fffbeb / #b45309, border #fde68a, radius 6, padding 2px 8px, 10.5px / 700, icon `trending-down` 11px |
| «doza kənarı» chip | P:11048 | `!!w.dozaKen`; title «Doza kənarı (±{limit or 20}%): {name} {+pct}%, … · səbəb: {reason or —}» | same style, icon `droplets` |
| «PHI» button | P:11047 | `phiKen ∧ !phiDone`; title = `phiKen.msg` whitespace collapsed, first 200 chars + « · detal üçün klik edin»; click (stops the row click) → `{detailId}` | amber, 10.5px / 700, icon `triangle-alert`, pointer |
| «PHI · həll edildi» | P:11047 | `phiKen ∧ phiDone`; title … + « · HƏLL EDİLDİ: {reason}»; same click | #f8fafc / #64748b, border #e2e8f0, 600, icon `check` |
| action cell | P:11058 | `actBg` #fefce8 for `gözləyir`, else #fff | P:1406: sticky right 0, border-left #f1f5f9, padding 8px 16px 8px 8px; flex end gap 6; slots 96 / 26 / 26 px |
| «Tamamla» | P:11049 | only `gözləyir ∧ _cwCur`; click (stops the row click) sets `confirmId` and the complete seed (`confirmTried:false`, `confirmAttendees` from `attendees` or `plannedStaff`, empty reasons, `confirmObsStatus:'tamamlandı'`, `confirmMats:_seedConfirmMats(w)` P:11025-11031, `confirmSorts:[{sort:w.sort or '', qty:''}]`, `confirmWagePaid:'paid'`, piece fields null) | P:1408: `agri-btn` #16a34a white, radius 7, padding 6px 11px, 12px / 600, icon `check` 13px |
| eye | P:11049 | every role; `{detailId}` | P:1409: `agri-icbtn` 32×32, border #bfdbfe, #eff6ff, radius 7, icon `eye` 13px #2563eb, title «Ətraflı bax» |
| cancel ✕ | P:11050 | only `gözləyir ∧ _cwCur`; `{fwCancelAsk:w.id, fwCancelReason:''}` ([[Field Work Detail Logic]]) | P:1410: 32×32, border #fecaca, #fff, icon `x` 13px #dc2626, title «Səhər planını ləğv et (səbəblə, audit izi ilə)» |

## 7. Export and import from this view

Export drawer (`drawer:'export'`, title «Hesabat ixracı» P:16619, width `min(80vw,560px)` P:8572; body P:5732-5737):
«Hesabat tipi» select (border #e2e8f0, radius 9, padding 9px 11px, 13.5px) preselected `fw` on Jurnal, `tabel` on
Davamiyyət tabeli; hint box (#f8fafc, border #e2e8f0, radius 10, padding 10px 13px, 12px #475569) `exHint` (P:14279)
«{type label} — {«bütün bağlar» | «{orchard} (yuxarıda seçilmiş bağ)»} · {rows} sətir. «İxrac et» faylı yükləyir.»;
note 11.5px #94a3b8 «Fayl CSV UTF-8 (BOM) formatındadır — Excel birbaşa açır. Native .xlsx generasiyası backend
mərhələsindədir.» Escape does not close it (measured).

| type | P:line | label | rows |
|---|---|---|---|
| `fw` | P:14236 | «Sahə işləri jurnalı» | header Sənəd; Tarix; Bağ; Kvartal; İş; Plan; Fakt; Status; Briqada, one row per `fwAllScoped` entry (orchard scope only: the journal's date / kvartal / status / group / search filters are NOT applied) |
| `tabel` | P:14259-14262 | «Davamiyyət tabeli (seçilmiş ay)» | month `davAy` or this month; Tarix; Bağ; Növ; Ad / kateqoriya; Cins; Say; Status («təsdiq gözləyir» / «qüvvədə»); Yazan; Qeyd, one row per staff name («Aylıq işçi», count 1) and per day-wage line («Günəmuzd») |
| `cilame` | P:14239-14245 | «Çiləmə jurnalı (dərman/gübrə işləri — sertifikasiya)» | completed `dg` entries with used preparations (20 columns, PHI / REI dates) |

`exOpts` (P:14232) lists ziyan, fin, fw, maya, mayaiz, audit, anbar, cilame, kvartal, tabel; without
`canSeeMoney()` fin / maya / mayaiz / audit are dropped and ₼ columns removed (P:14231-14232, P:14236). An unknown `exType`
falls back to `fin`, else the first option (P:14233). Download (P:14280-14284): `;`-separated, BOM, file
`agri-sahe-isleri-{today}.csv` / `agri-davamiyyet-tabeli-{today}.csv`; audit module «Hesabat», action «ixrac», «— →
{file} ({n} sətir)»; toast «CSV yükləndi — Excel-də açılır».

Import `fwj` (config P:9422): «Sahə işləri jurnalı — «köhnə qeyd» kimi», fields «Tarix *», «İş növü *», «Kvartal»,
«Briqada/kateqoriya», «İşçi sayı» (num), «Fakt (kəmiyyət)» (num), «Qeyd». Row checks (P:9452-9475): date
`D.M.YYYY` / `D/M/YYYY` / ISO else «tarix formatı: GG.AA.İİİİ və ya İİİİ-AA-GG»; year 2000-2100 else «tarix ağlabatan
deyil: {raw}»; closed period «bağlı dövrdədir — kilidi açıb import edin»; num fields ««{label}» rəqəm deyil»; task
shorter than 2 «iş növü boşdur»; unknown task «iş növü tanınmadı: «{raw}» — əvvəl Əməliyyat növləri reyestr-importunu
edin»; repeated row «faylda təkrar sətir»; same date + task + kvartal + qty as an existing entry → «eyni» (skipped).
Write (P:9547-9557): orchard = active one or `f1` under «Bütün bağlar»; docNo continues the highest «Sİ-n»; entry
`status 'tamamlandı'`, `imp:1`, `plan '—'`, `pay [[count, 0]]`, actual «{qty} {unit} · {note}» or «köhnə qeyd
(import)»; audit module «Sahə işləri», action «import» (P:9562). Modal markup and paste / map steps: global, P:4640-4690.

## 8. «Bütün bağlar» (`activeFarm==='all'`)

`farmMatch` is true for every row (P:8364, P:11005): one merged journal of all orchards (measured 56 entries; FW-01
«9 / 56 qeyd» default). The table has no orchard column; kvartal options merge equal names across orchards (13
measured), so one option filters every orchard's «Alma bağı · 1-ci kvartal». Export hint says «bütün bağlar». «Yeni
iş qeydi» opens the drawer for a concrete orchard ([[Field Work Drawer Logic]]). An Operator scoped to «Quba Bağı» has no
«Bütün bağlar» option (measured; switcher code not mapped here).

## 9. Entry points from other modules

| from | P:line | trigger | state set |
|---|---|---|---|
| header search | P:14326-14339 | ≥ 2 characters; match on «{docNo} {type} {block}» lower case; at most 8 hits; none for Aqronom, Operator only Sahə işləri / Materiallar | hit «{docNo} · {type}», sub «{block} · {date} · {status}», icon `clipboard-list` → `{view:'emeliyyatlar', detailId}`, then `globalQ:''` |
| dashboard «Norma altı işlər» | P:14375 | card | `{view:'emeliyyatlar', fwStatusFilter:'__norm'}` (dates untouched: the default range still applies) |
| dashboard «Davamiyyət — cari ay» | P:14377 | card | `{view:'emeliyyatlar', fwTab:'davamiyyet', davAy}` |
| alerts «Davamiyyət: N işçi bu gün …» | P:14672 | alert row | `{view:'emeliyyatlar', fwTab:'davamiyyet'}` |
| alerts «Təsdiq gözləyən davamiyyət» | P:14673 | alert row | `{view, fwTab:'davamiyyet', attDate, attFarm` of the first pending`, attStaff:undefined, attGm:undefined}` |
| alerts norma altı / doza kənarı / «plan tarixi keçib, tamamlanmayıb» | P:14676, P:14678, P:14679 | alert row | `{view:'emeliyyatlar', detailId}` |
| alerts PHI / REI windows | P:14686, P:14698 | alert row | `{view:'emeliyyatlar'}` |
| season close «İlk qeydi aç» | P:14494 | link in the open-work check | `{szClose:null, detailId: first open entry}`: the detail modal opens over Əkmələr (view unchanged) |
| Maya izahat material line | P:12588 | line click | `{detailId}` over Maliyyə |
| attendance staff month list | P:14545 | entry line | `{davStaffAsk:null, detailId}` ([[Field Work Attendance Logic]]) |
| land detail «Sahə işləri jurnalındadır» | P:752, P:10715 | text button | `{view:'emeliyyatlar'}` |
| agronomy «İş qeydinə çevir» | P:2289, P:11857-11865 | recommendation in state `open` | `{view, drawer:'emeliyyatlar', opForm}` prefilled from the recommendation ([[Field Work Drawer Logic]]) |
| lakes `goIrr` | P:10531-10533 | defined, bound by no markup | unreachable |
| detail «repeat» | P:15390 | [[Field Work Detail Logic]] | `{detailId:null, drawer:'emeliyyatlar', opForm}` |

## Live checks
2026-11-06, `SHOOMLA_OWNER_DATA=…agri-data-2026-11-03.json node scripts/parity/fw/journal.mjs proto 1280 [email]
[pending]` (`pending` adds three in-memory «gözləyir» probes cloned from Sİ-074: today Sİ-997 with groupN 2, old
01.01.2026 Sİ-998, piece Sİ-999; the owner data has no pending entry), and at 390. Sahib, Quba Bağı:
- Head «Sahə işləri» / «İşçi + briqadir plan→fakt; tamamlanan iş aqronomik jurnala düşür»; buttons İmport, İxrac,
  «Yeni iş qeydi»; tabs «Jurnal» #16a34a / white, «Davamiyyət tabeli» white / #64748b, 12.5px / 700, padding 8px 16px.
- Default: dates 2026-10-06 / 2026-11-06, chip «6 / 29 qeyd» + «Təmizlə» (with probes «9 / 32 qeyd»; the
  01.01.2026 pending is shown). Order: Sİ-999, Sİ-997, Sİ-998 (pending), then 19.10 Sİ-074 … Pending rows #fefce8 with
  «Tamamla», eye, ✕; pill «gözləyir» #ffedd5 / #c2410c; done #dcfce7 / #15803d; ləğv #fee2e2 / #b91c1c, opacity .55,
  fact «Ləğv: dwdqwd». Wage «50 ₼» / «4×25 ₼ · cəmi 100 ₼ ÷ 2 sətir»; monthly «Aylıq maaşlı» / «1 nəfər aylıq»; piece
  «315 ₼» / «0,3 ₼/ağac · 1050 ağac», sub «cərgə 1-4 9-15 17-20»; irrigation «Suvarma · fertiqasiya» with «Su: Testtttt
  · 1 saat · 60 m³».
- Status filter (default range): tamamlandı 3, ləğv 3, yarımçıq / norma altı / doza / PHI 0 → empty state «Seçilmiş
  aralıqda qeyd yoxdur» + «Filtri təmizlə». Group: adi 4, su 2, dg 0. Kvartal «Alma bağı · 1-ci kvartal» 2. Search
  «ZZZQQQ» → 0 + empty state. Reversed 2026-12-01 → 2026-01-01: warning chip, «0 / 29 qeyd», empty state. «Filtri
  təmizlə» / «Təmizlə» → dates empty, no chip, 29 rows.
- «Bütün bağlar» (filters cleared): 56 rows, 13 kvartal options; norma altı 11, doza 3, PHI 5, yarımçıq 2 (Scouting).
  Search «Sİ-08» / «sİ-08» 10 hits, «si-08» / «SI-08» 0, «budama» 9. Tooltips: «2 nəfər norma ilə 12 cərgə etməli idi,
  edib 2 — 10 az. Səbəb: QA-S qısa iş»; «Doza kənarı (±20%): QA-S Gübrə NPK 15-15-15 -96% · səbəb: QA-S ilk dövr, az
  doza»; PHI «SAHƏYƏ ÇIXIŞ XƏBƏRDARLIĞI: … · detal üçün klik edin».
- Table 1280: scroller 982, table 1200, «Əməliyyat» th sticky at x 1065 before and after scrolling 400 px (pinned).
  390: scroller 360, table 1200, the th moves 1031 → 631 with the scroll (not pinned, P:63); no page-level horizontal
  scroll (document 390).
- Export drawer: `fw` preselected, hint «Sahə işləri jurnalı — Quba Bağı (yuxarıda seçilmiş bağ) · 29 sətir. «İxrac et»
  faylı yükləyir.» (filters not applied: 29 while the journal showed 6); Escape keeps it open.
- Aqronom (`aqronom@agroshefa.az`): banner shown, buttons İmport + İxrac only, pending rows keep #fefce8 but only the
  eye; export without fin / maya / mayaiz / audit. «QA-S Baxış» (`qa-baxis@qa.az`): same banner and buttons. Operator
  (`resad@agroshefa.az`): «Yeni iş qeydi», «Tamamla», ✕ shown, wages shown, export without money types, no «Bütün
  bağlar» in the switcher.
- Not verified live: the CSV download and its audit / toast (not clicked), the import modal steps, Mühasib (nav hidden
  per code), the dashboard / alert / search entry clicks, the phone card layout at 390 beyond the table, a coarse-pointer
  (touch) device, an orchard with no entries at all (empty table without empty state, from code).

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything»:
- The list itself with the filters as query params: range (`from`, `to`, the default last month incl. old pending:
  backend or the UI sends it), kvartal, status incl. below-norm / dose / PHI flags, group (AN-49), text search (no
  server search yet, spec F-20; AN-25 is the global search), order (AN-50), the total for «N / M qeyd» (meta total).
- Per row (AN-55): doc number, crew text, wage figure and its sub (daily lines, monthly heads, group share and «÷ N
  sətir» total, AN-52 / AN-58), piece pay paid amount and qty (AN-53), fact text incl. the harvest split and note
  (FW-02), the cancel reason (FW-03), the water line (machinery / irrigation, spec §11), norm / dose / PHI flags with the
  tooltip figures (FW-06: new need for the figures), «PHI · həll edildi».
- «Bütün bağlar» merged list with orchard labels: new need (FW-01, cf. AN-5 / AN-22 for parties / parcels).
- CSV exports `fw`, `tabel`, `cilame` and the `fwj` import with dry run: new need (FW-14; AN-9 is registry only).
- Role flags (write / view per module, money visibility) from `/auth/me` or the permission matrix.
- May stay in the UI: the reversed-range warning (input check), clearing filters, the empty state, opening the detail /
  complete / cancel overlays.
