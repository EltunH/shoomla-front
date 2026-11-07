---
type: prototype
updated: 2026-11-06
tags: [prototype, land, kvartal, logic-map]
---
# Land: kvartal detail - prototype logic map

The exact logic of the kvartal detail of «Bağlar & Torpaq» (`selKvL`) in the canonical prototype
`sources/agri FMS.dc.html` (owner export 2026-10-26, repo copy 2026-10-29): breadcrumb, layout, attribute card (lease,
water, density, warnings, empty-section chips, material note, field materials, row groups), the «Tarixçə» timeline,
the «Cərgələr → sort» row list, and the entries into the planting drawer, the wizard and the delete dialog. Owner rule
[[Working Rules]] «Prototype logic map». Re-check the P:lines after a new owner export.

Covered: markup P:524-660, logic P:8560-8566, P:10589-10609, P:10628-10747, P:10829-10830, P:7226-7241, P:7284-7286,
P:7400-7411, P:7929, P:7974. The row card (P:661-755, P:10748-10828): [[Land Row Detail Logic]]. Lease, tenure,
delete / archive: [[Land Tenure Archive Logic]]. Only referenced: the wizard opened by «Redaktə»
(`docs/inventory/land-parcel-wizard.md`, edit entry P:10604-10609), the planting drawer ([[Planting Drawer Logic]]),
material return / write-off dialogs ([[Materials Stock Dialogs Logic]]), list and finder ([[Land Orchards Logic]]).

## 1. Selection and layout

| name | P:line | exact effect |
|---|---|---|
| `selKvL` | P:10599-10600 | `landSel.kvartal` when the kvartal exists, is not archived and belongs to a scoped orchard (`activeFarm` or «Bütün bağlar»); else null → list. Switching to another orchard closes the detail |
| `selRowL` | P:10601 | `landSel.row` only while a kvartal is selected |
| views | P:10830 | `landShowKv = !!selKvL` (breadcrumb + cards), `landShowRow = !!selRowL`, `landShowCards = !selKvL` (list, KPIs, archive) |
| entries | P:10878, P:10843, P:14330, P:13188, P:14756-14759, P:16710, P:13794 | ledger row / card, finder hit, global search, wizard save (`landSel {kvartal:id}`), Torpaq alerts, Əkmələr «Bağlar & Torpaq›», Ziyan detail (with row) |

Breadcrumb (P:524-531, P:10628-10633): line 13px #64748b, margin-bottom 14, flex gap 8 wrap. Items «{orchard}» ›
«{product} bağı» › «{label}» [› «Cərgə {n}»]; separator «›» #cbd5e1; item style pointer, weight 500 #64748b, the last
item 600 #15803d. Clicks: orchard and fruit → `landSel {}` (list, same orchard); label → `{kvartal}` (closes the row
card); «Cərgə n» does nothing. Live: «Quba Bağı › Alma bağı › 1-ci kvartal › Cərgə 64».

Grid `R.farmInnerGrid` (P:8560-8566): margin-top 18, `1fr 1fr` (phone `1fr`), gap 18, align start. Desktop: attribute
card col 1 row 1; rows card col 2 rows 1-2 stretched (`padding:0; position:relative`, inner `position:absolute;
inset:18px`, list `flex:1; min-height:0; overflow-y:auto`, so its height follows the left column); row card col 1 row
2. Phone: one column in source order (attribute, rows, row card), rows card padding 18, list `max-height:330px`.
Live 1280: two cards 483 wide; rows list 445×351 (scroll height 2770); 390: 362 wide, list 324×330.

## 2. Attribute card (P:535-635)

Card white, border #e2e8f0, radius 14, padding 18. Head (flex gap 8 wrap, margin-bottom 14): `sprout` 17 #16a34a;
«{label} · {product}» 15px / 700; buttons right (gap 8): 

| button | P:line | style | effect |
|---|---|---|---|
| «Əkmə qeyd et» | P:540, P:10747 | `agri-ghost`, border #bbf7d0, bg #f0fdf4, radius 8, padding 8px 13px, 12px / 600 #15803d, `sprout` 13 | planting drawer create: `editEkmeId null`, `plantForm {…previous, mode 'retro', farm, kvartal, seksiya '', product, sort = first sort of the product or '__custom', sortCustom '', ranges [{from:'',to:''}]}` |
| «Redaktə» | P:541, P:10604-10609 | border #e2e8f0, white, #334155, `pencil` 13 | wizard in edit mode, step 1, form filled from the kvartal (groups, sections, lease, water source) |
| «Sil» | P:542, P:10742 | no hover class; border #fecaca, white, #dc2626, `trash-2` 13 | `kvDeleteAsk = id` → delete / archive dialog ([[Land Tenure Archive Logic]] §4) |

No role hides them; a «Baxır» role's writes are refused by `persistUser`.

### 2.1 Field grid (P:545-564)
Grid `1fr 1fr`, gap 12px 16px. Each cell: label 11px #94a3b8; value 13px / 600 #0f172a, margin-top 2 (`tnum` where
marked).

| label | P:line | value (P:line) and rule |
|---|---|---|
| «Sortlar» | P:546, P:10702 | `kvSortsL` (live sorts, planting order) joined «, », else «— hələ əkmə yoxdur» |
| «Ölçü» `tnum` | P:547, P:10680 | «{area 1 dec, comma} ha · {thou(planted live)} ağac[ · tutum ≈{thou(cap)}] · {rows} cərgə»; the capacity part only when planted < `round(cap × 0.98)`. Live «3,9 ha · 5 925 ağac · 84 cərgə», «0,1 ha · 580 ağac · tutum ≈665 · 4 cərgə» |
| «Seksiya» | P:548, P:10671-10674 | no sections: «Seksiyasız · {rowLenOf} m» + « (ən uzun)» when > 1 row group; sections, one group: «{k} seksiya · {len + len …} m»; sections and > 1 group: «Kəsiklər {lens joined « + »} m · qruplar üzrə {per-group clipped counts joined « / »} seksiya»; + « · ara boşluq {seksGap} m» when sections and gap > 0. Live «2 seksiya · 105 + 105 m», «Kəsiklər 100 + 100 + 100 + 100 + 100 + 100 m · qruplar üzrə 4 / 5 / 6 seksiya · ara boşluq 6 m» |
| «Aralıq» | P:549, P:10684 | «Cərgə {rowSpace} m · ağac {treeGap} m» (raw numbers, dot decimal: «2.2») |
| «Sıxlıq · bar ili» `tnum` | P:550, P:10683, P:7241, P:7284-7286 | «~{round(10000 / (rowSpace × treeGap))} ağac/ha» (either ≤ 0 → «—») + « · bar ili: » + `userKvMature[id]` when > 1900, else earliest planting year + 2, else «əkmə yoxdur». Live «~1515 ağac/ha · bar ili: 2020» |
| «Mülkiyyət» | P:551 | «{tenure or —} — {owner or —}» |
| «Başlanğıc nöqtəsi» | P:552, P:7929 | `kv.startPoint` trimmed, else «Kənd tərəfi» |
| «İcarə şərtləri» `tnum` | P:553-555 | only when the tenure contains «İcarə»: [[Land Tenure Archive Logic]] §2 |
| «Su mənbəyi» | P:556-558, P:10696-10700 | only when names exist: the user lake whose key = `kv.waterSrc` (non-archived) plus every non-archived lake whose `kvIds` lists the kvartal, no duplicates, joined «, » |
| «Bu sezon su» | P:559-561, P:10698-10701 | only when irrigation lake moves exist for this kvartal (`kind 'irr'`, not cancelled, date ≥ open season start of (orchard, product)): text button (no border, `title` «Göllər bölməsinə keç»): «{Σ hours rounded 0.1, comma} saat» 13px / 600 #0369a1 and «{n} suvarma · sezon {dmy(start) or —}-dən» 11px #64748b; click → `view 'goller', irTab 'jurnal'`. Live «7 saat» / «3 suvarma · sezon 08.07.2026-dən» |
| «Suvarma» | P:562 | `meta.irrigation` or «—» |
| «Yaradan» | P:563, P:10705 | «{createdBy.who} · {createdBy.when}» or «—» (base kvartals) |

### 2.2 Blocks under the grid (P:565-610), in this order
| block | P:line | show / style | text and rule |
|---|---|---|---|
| lease warning | P:565-570 | `hasLeaseWarn`; margin-top 12, #fff7ed, border #fed7aa, radius 9, padding 9px 12px, `calendar-clock` 14 #ea580c; text 12px / 600 #9a3412 line 1.5 | [[Land Tenure Archive Logic]] §2.3 |
| empty-section chips | P:571-577, P:10717-10720 | `hasEmptySeks`; flex gap 7 wrap, margin-top 12; button no border, `box-shadow: inset 0 0 0 1px #fcd34d`, #fffbeb, radius 8, padding 6px 11px, 11.5px / 700 #b45309, `sprout` 12 | one chip per section with no planting on any row: «{section label} boşdur — əkmə qeyd et». A section counts as planted when any row has a whole-row planting (`ro[n]`, so ONE whole-row planting anywhere hides every chip) or the section cell of any row in `rowSorts` is not empty. Click: planting drawer with `seksiya String(i)`, ranges `[{from:'1', to:String(rows)}]`, first sort |
| material note | P:578-583 | `kv.matNote` not empty; margin-top 12, #fffbeb, border #fef3c7, radius 9, padding 9px 12px, `sticky-note` 14 #b45309, 12px #78350f line 1.5 | the wizard «Qeyd» text verbatim |
| field materials | P:584-600, P:10707-10713 | when records exist; top border #f1f5f9, margin-top 13, padding-top 12 | §2.3 |
| row groups | P:601-610, P:10703-10704 | only when > 1 row group; caption 11px #94a3b8 «Cərgə qrupları — hər qrupun öz uzunluğu və seksiya sayı»; chips `tnum` #f0fdf4, border #dcfce7, radius 8, padding 5px 11px, 12px / 600 #166534 | «{count} cərgə × {len} m[ · {clipped section count} seksiya]». Live «2 cərgə × 118 m», «50 cərgə × 305 m · 4 seksiya» |
| history | P:611-634 | when any event exists | §3 |

### 2.3 «Sahədəki materiallar · N qeyd» (P:584-600, P:10707-10713)
Records: `userMaterials` with `state 'sahede'`, not cancelled, id not starting `tree-`, `kvId` = this kvartal (wizard
structure lines and work-entry materials; demo materials without `kvId` are not listed here). Toggle button (full
width, min-height 40, transparent): `package` 15 #16a34a, head 13px / 700 #334155 «Sahədəki materiallar · {n} qeyd»,
caret `chevron-down` 15 #94a3b8 rotated 180° when open (`.15s`). `kvMatOpen` is ONE global flag: open stays open on
the next kvartal. Open: hint 11px #94a3b8 line 1.5 «Salamat material → «Anbara qaytar». Qırılıb/korlanıb → «Yararsız»
(ziyan, yoxsa maya — hər dəfə soruşulur). Miqdarı qismən yazmaq olar.»; per record a row (flex gap 10 wrap, padding
9px 0, bottom #f8fafc): name 13px / 600; `tnum` 11.5px #64748b «{thou(qty)} {unit} · {«cərgə a–b» | «bütün
kvartal»}»; buttons (min-height 36, radius 8, padding 6px 12px, 12px / 600) «Anbara qaytar» (#bbf7d0 / #f0fdf4 /
#15803d) → `matRetAsk` with the full qty; «Yararsız» (#fde68a / #fffbeb / #92400e) → `matZyAsk` with value
`qty × price` and mode '' (the dialogs: [[Materials Stock Dialogs Logic]]). Live «Alma bağı · 4-cü kvartal»: «Sahədəki
materiallar · 9 qeyd», «Parsinka (stolba) · 15 ədəd · cərgə 1–1»; return dialog «Anbara qaytarılsın?».

## 3. «Tarixçə» timeline (P:611-634, P:10721-10746)

Head (clickable row, gap 6): svg chevron 13 #94a3b8 rotated 90° when open (`.2s`); «Tarixçə» 12px / 600 #475569;
`tnum` 11px #94a3b8 «{n} hadisə · struktur, əkmə, itki, sahə işləri, yığım». `landHistOpen` is one global flag
(default false).

Events (each `{k sort key, g group, c dot colour, t, sub, who, d}`):

| source | P:line | group / colour | title / sub / date |
|---|---|---|---|
| `kv.history` (wizard) | P:10724 | `str` #0ea5e9 | «Kvartal yaradıldı» / «Kvartal redaktə edildi» / the raw action; sub = note (create: «{rows} cərgə · {area} · {k seksiya[ · ara g m] | seksiyasız}», edit: the change list, renumber «nömrələmə: «x» → «y» (araya salma)»); who; d = `when` first 10 chars; key = `when` as ISO |
| each planting of the kvartal | P:10725-10727 | `ekme` #16a34a | «Əkmə · {sort}»; sub «cərgə {ranges «1–9, 11–19»}[ · {thou(Σ tpr × rows)} ağac]» (only ranges with a typed count add); who = creator; d = `dmy(plantDateIso)` or plant year; key = ISO date or «{year}-01-01» |
| each loss of those plantings | P:10728-10729 | `ekme` #dc2626 | «İtki · −{thou(qty)} {sort}»; sub parts joined « · »: «cərgə {a or a–b}», reason, «yeri doldurulub {dmy(filledDate)}»; who; d = `dmy(date)` |
| field work of the orchard whose block = «{product} bağı · {label}» | P:10730-10732 | `is`; #cbd5e1 when «ləğv», #d97706 for «Məhsul yığımı», else #7c3aed | «{docNo} · {type} · {status}»; sub parts: completed → `actual`, else «plan: {plan}» (not when «—»), crew, used materials «{name} {used, comma} {unit}» joined «, »; no who; d = entry date «DD.MM.YYYY» |
| archive entry | P:10733 | `str` #64748b | «Arxivə göndərildi», «səbəb: {reason}»: dead in practice, an archived kvartal cannot be opened |

Sort: key descending as text (same day: the order of insertion is not kept; time-stamped history keys sort above
date-only keys of the same day). Filter `kvTlF` ('all' default): chips «Hamısı · {all}», «Sahə işləri · {is}», «Əkmə &
itki · {ekme}», «Struktur · {str}» (counts over all events); chip button min-height 36, radius 999, padding 0 12px,
11.5px / 600; active #0f172a bg white text border #0f172a; else white #475569 border #e2e8f0; row margin `10px 0 6px`,
gap 6. A chip click sets the filter and `kvTlN = 15`. Shown `N = max(15, kvTlN)` first events; «Daha çox göstər
({rest} qalıb)» (margin-top 8, min-height 44, full width, 1px dashed #cbd5e1, radius 9, 12.5px / 600 #475569) → N + 15.
Filter empty: «Bu süzgəcdə hadisə yoxdur.» 12px #94a3b8.

Row (P:620-630): flex gap 9, padding 6px 0, top border #f8fafc; dot 9×9 round, margin-top 5; title 12.5px / 600
#0f172a; sub 11.5px #64748b line 1.45 (only when not empty); who 11px #94a3b8 (only when not empty); date `tnum` 11px
#94a3b8 right, nowrap. `histRows` (P:10741) is computed but not rendered.

Live «Alma bağı · 1-ci kvartal»: «22 hadisə · …»; chips «Hamısı · 22», «Sahə işləri · 16», «Əkmə & itki · 5»
(«Struktur · 1»); first rows «Sİ-074 · Budama · tamamlandı | 15 cərgə · Ugurlu oldu · Həmyəlidən gələnlər 4 nəfər |
19.10.2026» (#7c3aed), «Sİ-071 · Ot biçini · ləğv | plan: Ot bicilecek · …» (#cbd5e1); «Daha çox göstər (7 qalıb)»
445×44 dashed #cbd5e1; Struktur → «Kvartal redaktə edildi»; Əkmə & itki → «İtki · −280 Fuji», «Əkmə · Golden», …

## 4. «Cərgələr → sort» rows card (P:636-660, P:10636-10670, P:10743-10745)

Head (14px / 600, gap 8, margin-bottom 4): `rows-3` 16 #16a34a, «Cərgələr → sort», right `tnum` 11px / 600 #94a3b8
«Cərgə 1 · başlanğıc: {startPoint}». Empty-row banner (`kvEmptyRowsN > 0`; flex gap 8, #fffbeb, border #fef3c7,
radius 8, padding 5px 6px 5px 11px, margin-bottom 10): text 11.5px #a16207 one line ellipsis «{n} cərgə sortsuz —
əkməni qeyd edin» + button «Əkmə qeyd et» (no border, inset 1px #fcd34d, white, radius 7, padding 5px 9px, 11px / 700
#b45309, `sprout` 12) = the head «Əkmə qeyd et». `kvEmptyRowsN` = rows that no planting (any sort, section or whole,
dead included) touches. Caption `tnum` 11.5px #94a3b8, margin-bottom 12: «Cərgəyə klikləyin — sort bölgüsü və
materiallar açılır.» List: column gap 2.

### 4.1 Per-row values, for n = 1..rows
Maps over the kvartal's plantings in planting order: `ro[n]` = sort of the last whole-row planting covering n;
`roAuto[n]` = the same for ranges without a typed count; `tprMap[n]` = last typed count of a whole-row range;
`split = kv.rowSorts[n]` = derived section cells (P:7353-7390: written when section plantings exist, or when ≥ 2
whole-row plantings share the row and one has a typed count).

1. Sort: `srt = split ? roAuto[n] : ro[n]` (or «—»). With `split`, the label is every distinct sort in the cells (+
   `srt` when missing) joined «, », dot = first. No sort → «sortsuz», colour #cbd5e1, dot #cbd5e1.
2. Trees: `split` with sections: per section, a cell → Σ its trees, else `roAuto[n]` → the section's geometric trees;
   planted = any. `split` without sections: Σ all cells. No split, `ro[n]` → `tprMap[n]` or `rowTreesOfN`. Else 0,
   not planted. Per-sort totals kept for step 4. Capacity `capN = rowTreesOfN` (group tpr when set, else geometry).
3. Losses: `lossRowAllocOf(kv).rows[n] = {t, bySort}` (P:7400-7411: each loss, oldest first, spread over its rows,
   each row taking up to the planting's remaining trees, the rest on the last row). `live = max(0, trees − t)`.
4. Loss on a planted row with `live ≤ 0` → label «boş · əvvəl {first two names}[ +{k}]», colour #94a3b8 italic, dot
   #f1f5f9 with inset 1px #cbd5e1. Else a loss on a planted row → only sorts whose own trees minus own loss > 0 stay in
   the label (when some, but not all, survive), dot = first survivor.
5. Meta `tnum` 12px / 600 #64748b: planted «{len} m · × {live} ağac», else «{len} m · tutum ≈{capN} ağac»; plus « ·
   −{t} itki» when a loss entry exists (also when the row was refilled).

Row style (P:10657): flex gap 9, padding 8px 10px, radius 8, pointer; selected #f0fdf4; finder active: match
(`label` contains the sort) inset 1.5px #16a34a, else opacity .4. Dot 9×9 radius 2; «Cərgə {n}» `tnum` 12.5px / 600
#0f172a; sort 12.5px #475569 one line ellipsis. Click → `landSel {kvartal, row:n}` (row card,
[[Land Row Detail Logic]]).

Live «Alma bağı · 1-ci kvartal»: «Cərgə 1 | Golden | 210 m · × 75 ağac» (dot #16a34a), «Cərgə 10 | Rozblov | 210 m ·
× 70 ağac» (#ef4444), «Cərgə 50 | Golden, Fuji | 210 m · × 70 ağac», «Cərgə 60 | Golden | 210 m · × 70 ağac · −70
itki» (Fuji lost, Golden replanted), «Cərgə 64 | Fuji | 210 m · × 70 ağac». «Şaftalı bağı · 2-ci kvartal»: «14 cərgə
sortsuz — əkməni qeyd edin» (11.5px #a16207 nowrap). «Albalı bağı · 4-cü kvartal» (no planting): «65 cərgə sortsuz».

## Live checks
2026-11-06, owner export `agri-data-2026-11-03.json`, Sahib: `SHOOMLA_OWNER_DATA=… node
scripts/parity/land/detail.mjs proto 1280 delete` and `… proto 390` (the 390 run covers D1-D4; it stops at the next
kvartal because the phone list is hidden while a detail is open).
- Breadcrumb weights 500 #64748b / last 600 #15803d, «›» #cbd5e1. Buttons «Əkmə qeyd et» 127×33 #15803d on
  #f0fdf4, «Redaktə» 94×33. Labels 11px #94a3b8.
- «1-ci kvartal»: fields as quoted in §2.1 plus «Su mənbəyi QA-Göl», «Yaradan —». «Alma 4-cü kvartal»: «Seksiyasız
  · 153 m (ən uzun)», «~5682 ağac/ha · bar ili: 2028», lease warning box #fff7ed / #fed7aa 12px / 600 #9a3412, group
  chips 12px / 600 #166534. «Şaftalı 2-ci kvartal»: chips «2-ci seksiya boşdur» … «6-cı seksiya boşdur», note «test
  test test» 12px #78350f; a chip opens «Yeni əkmə» with rows 1-65. «Albalı 4-cü kvartal» (QA-SEZON): «— hələ əkmə
  yoxdur», «2,2 ha · 0 ağac · tutum ≈1 950 · 65 cərgə», «bar ili: əkmə yoxdur», start point «QA-S Albalı yolu».
- History, rows: as quoted in §3 and §4. Phone: one column, rows list 324×330 scrolling.
- Not verified live: the breadcrumb label click closing the row card (the probe clicked another element), the
  «Bu sezon su» click, an «İcarə» kvartal whose fee is an empty string (code read: « ₼/ha/il · illik ≈ 0 ₼»), the
  finder ring on a substring match.

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything». From the API: planted live trees, capacity and area of the kvartal
(AN-13), live sort list (AN-41), section text figures and per-group clipped section counts (new need, wizard geometry
read), density and maturity year (AN-44), this-season water hours and count (new need on the lakes read, see AN-68),
water source names, empty sections and empty-row count (AN-19), field materials list with quantities and location
text (AN-87), the merged timeline with groups, colours keys and counts, paged (new need; the app today shows land
audit rows only, LND-17), and the whole per-row list: label, live trees, capacity, loss total, «boş · əvvəl» state
(AN-19). Pure UI state may stay in the app: which panel is open, timeline filter and page size, breadcrumb.
