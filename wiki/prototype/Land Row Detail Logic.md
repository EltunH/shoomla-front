---
type: prototype
updated: 2026-11-06
tags: [prototype, land, rows, logic-map]
---
# Land: row detail («Cərgə N») - prototype logic map

The exact logic of the row card opened by a click on a row of «Cərgələr → sort» (`selRowL`, `landDetail.rowDetail`)
in the canonical prototype `sources/agri FMS.dc.html` (owner export 2026-10-26, repo copy 2026-10-29): tree count,
length, section chips with «boş — əkmə qeyd et», sort split, loss history, row share of materials. Owner rule
[[Working Rules]] «Prototype logic map». Re-check the P:lines after a new owner export.

Covered: markup P:661-755, logic P:10748-10828, helpers P:7226-7237, P:7400-7411, P:7533-7535, P:8847. Referenced
only: the loss history line, «Yenidən əkin» and the loss void (trash) buttons are mapped in
[[Plantings Loss Replant Logic]] §1-§3 (P:716-726, P:10753-10761); material «Anbara qaytar» / «Yararsız» dialogs in
[[Materials Stock Dialogs Logic]]; the row list, `ro` / `roAuto` / `tprMap` / `lossRowInfo` maps in
[[Land Kvartal Detail Logic]] §4.1; geometry helpers in [[Planting Drawer Logic]] §1.

## 1. Opening, place, closing

- Opened by a row click: `landSel = {kvartal, row:n}`; the row gets #f0fdf4 in the list and the breadcrumb ends «›
  Cərgə {n}» (no-op click). A breadcrumb label click (`{kvartal}`), orchard / fruit click, another orchard or
  archiving closes it. No close button.
- Desktop: grid column 1, row 2 (under the attribute card, beside the stretched rows card); phone: after the rows
  card. Card white, border #e2e8f0, radius 14, padding 18. Live 1280: 483 wide at x 266.
- With no row selected the fallback object (P:10828) renders nothing (`landShowRow` false).

## 2. Values (P:10749-10752, P:10783-10791)

| name | rule |
|---|---|
| `rTrees` | `tprMap[n]` (typed count of a whole-row range) else `rowTreesOfN(kv, n)` (group tpr, else geometry) |
| `rLen` | `rowLenOfN(kv, n)` (the row group's length, else the kvartal row length) |
| `rBd` | `seksiyaBreakdownOfRow(kv, n)`: sections the row reaches, each `{label, len (0.1), trees}`; a short row clips the last ones |
| `explicit` | `kv.rowSorts[n]` (derived section cells) or null |
| `roF` | `explicit ? roAuto[n] : ro[n]`, or «—» |
| loss | `lossRowInfo[n] = {t, bySort}` (P:7400-7411) |

Tree total `rTreesFinal` (P:10786-10790), first matching rule:
1. sections ∧ no `explicit` ∧ typed count ∧ `roF` → `rTrees`, exact (matches the list «× 75»).
2. sections → Σ over sections: a cell → Σ its trees (exact); else `roF` set → the section's geometric trees
   (approximate).
3. no sections ∧ `explicit` → Σ all cells (exact).
4. no sections ∧ `roF` → `rTrees`, approximate when no typed count.
5. else 0, not planted.
Then minus the row's loss total, floor 0. «planted» = any of 1-4 applied.

## 3. Markup (P:662-755)

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| title | P:663 | flex gap 8, 14px / 600, margin-bottom 4; `package` 16 #16a34a | «Cərgə {n}» |
| subtitle | P:664 | 11.5px #94a3b8, margin-bottom 12 | «Sort hər seksiya üzrə · material bütöv cərgəyə» |
| stats row | P:665-669 | flex gap 22 wrap, margin-bottom 13, padding-bottom 13, bottom border #f1f5f9; labels 11px #94a3b8; values `tnum` 16px / 700 | «Ağac sayı» #15803d «{«≈ » when approximate}{rTreesFinal}»; under it, only when not planted, `tnum` 10.5px #94a3b8 «tutum ≈{rTrees} ağac» (no thousands space: «tutum ≈43750 ağac»); «Cərgə uzunluğu» #0f172a «{rLen} m»; «Seksiya sayı» «Yox» or the reached section count |
| section caption | P:670 | 10.5px / 700 #94a3b8 letter-spacing .03em, margin-bottom 7; tail #cbd5e1 / 500 | «SEKSİYA BÖLGÜSÜ — hər seksiyanın sortları və ağac sayı» (always shown) |
| no sections | P:671-676 | #fff7ed, border #fed7aa, radius 9, padding 9px 12px, margin-bottom 14; `move-horizontal` 15 #ea580c; 12px #9a3412 | «Seksiyasız — cərgə tam {rLen} m boyunca, texnika dönüşü üçün boşluq yoxdur» |
| section grid | P:677-700, P:10782 | `grid-template-columns`: phone `1fr`; ≥ 3 sections `repeat(auto-fit,minmax(200px,1fr))`; else `repeat(k,1fr)`; gap 8, margin-bottom 14 | one tile per reached section |
| section tile | P:680-697 | #f0fdf4, border #dcfce7, radius 10, padding 9px 12px; head baseline space-between gap 8, margin-bottom 7: label 12px / 700 #15803d, info `tnum` 10.5px / 600 #94a3b8 | info: planted «{len} m · {«≈» when derived from a whole-row planting}{segT} ağac», else «{len} m · tutum ≈{trees} ağac» |
| sort chip | P:687-691 | white, border #dcfce7, radius 7, padding 3px 9px, nowrap; dot 10×10 radius 3 `sortColorOf`; name 11.5px / 600 #0f172a; `tnum` 11px / 700 #16a34a | «Golden × 35» |
| «boş — əkmə qeyd et» | P:693-695, P:10775 | tile with no live sort; no border, inset 1px #fcd34d, white, radius 7, padding 4px 9px, 10.5px / 700 #b45309, `sprout` 11 | planting drawer create for this section: `seksiya String(i)`, ranges `[{from:'1', to:String(rows)}]` (the WHOLE kvartal, not this row), first sort of the product |
| no sort | P:701-703 | `sortList` empty; 12px #64748b, margin-bottom 15 | «Sort qeyd olunmayıb — yuxarıdakı **«Əkmə qeyd et»** ilə daxil edilir.» (bold #b45309 / 600) |
| sort caption + chips | P:704-715 | only when `sortList` not empty; caption as above «SORT BÖLGÜSÜ — cərgə üzrə cəmi»; chips flex gap 8 wrap, margin-bottom 15: #f8fafc, border #f1f5f9, radius 9, padding 7px 12px, dot 10×10, name 12.5px / 600, `tnum` 12px / 700 #16a34a | «Golden × 46», «Fuji × 24» |
| loss history | P:716-727 | only when a loss of this kvartal's plantings covers the row (`row` or `rowA..rowB`); caption «İTKİ TARİXÇƏSİ — bu cərgəyə düşən qeydlər», list gap 4, margin-bottom 15 | lines and buttons: [[Plantings Loss Replant Logic]] §1 (line 11.5px #b91c1c; «Yenidən əkin» and the trash only while not refilled) |
| materials caption | P:728 | as above, margin-bottom 5 | «MATERİALLAR — cərgənin payı, kvartal qeydlərindən» (always) |
| no materials | P:729-731 | 12px #64748b line 1.6, padding 6px 0 2px; bold #64748b / 600 | «Bu kvartal üçün material qeydi yoxdur. Qeydlər **Materiallar & Anbar**-da yaranır — yeni kvartal yaradılanda trellis materialları avtomatik düşür, iş qeydində götürülən material da kvartala bağlanır.» |
| material line | P:732-750 | padding 9px 0, bottom #f8fafc; `dot` 14 #16a34a; name 13px / 500 #334155 flex 1; qty `tnum` 13px / 600 #0f172a; note 11.5px #94a3b8 width 132 right; memo (when `m.note`) indent 26, `sticky-note` 11 #d97706, 11px #92400e line 1.4; actions (user records only) indent 26, gap 8: «Anbara qaytar» / «Yararsız» as on the kvartal card | §5 |
| info line | P:751-753 | only with materials; 11px #94a3b8 line 1.5, `info` 13, margin-top 8 | «Pay təxminidir (≈): kvartal qeydi cərgələrə uzunluğa görə bölünür, Anker/Gripler cərgə sayına. Cərgə-cərgə ayrıca material qeydi aparılmır — gübrə/dərman sərfinin tarixi » + link «Sahə işləri jurnalındadır» (11px / 700 #0369a1 underline → `view 'emeliyyatlar'`) + «.» |

## 4. Section chips and sort split (P:10762-10781)

Sections: for each reached section i, `comp0` = `explicit[i]` when that cell exists, else `[{sort: roF, trees:
section geometric trees}]`. The row's loss per sort is taken off the cells in section order (section 1 first) until
used up. Same sort in one cell is merged (old + replant). Chips: sorts ≠ «—» with trees > 0 (×0 chips are not shown).
`segT` = Σ trees of the cell (sort ≠ «—»), «≈» when the cell came from the whole-row sort.

Sort split: flat list = per section the cell or `{roF, section trees}`; no sections: `explicit.flat()` or `[{roF,
rTrees}]`. Totals per sort in first-seen order, minus the row's loss per sort (floor 0); shown when > 0 and sort ≠ «—».

Consequence to keep: a typed count on a sectioned kvartal shows exact «Ağac sayı 75» and «× 75» in the split, while
the section tiles show the geometric «≈35» + «≈35» (live «Cərgə 1» of «Alma bağı · 1-ci kvartal»).

## 5. Row share of materials (P:10792-10826, P:7533-7535)

Records: every material of the module data (`this.materials`, demo included) with state «sahede», id not `tree-`,
and in this kvartal (`kvId` equal, or no `kvId` and `loc` = «{product} · {label}» / «{product} bağı · {label}» or
starting with one of them + « · », on the kvartal's orchard). Per-row constant: Anker, Gripler.

- Range records (`rowRange [a,b]`): listed only on rows a..b. Share: Anker / Gripler `qty / count of rows a..b`; else
  `qty × rLen / Σ lengths of rows a..min(b, rows)`. «≈ » only when those rows differ in length and the name is not
  Anker / Gripler. Note «cərgə {a}–{b}: {thou(qty)} {unit}».
- Kvartal records: rows covered by a same-name range record are left out of the base and do not list the record,
  unless every row is covered (then the record is listed on all rows over the whole kvartal). Share: Anker / Gripler
  `qty / base row count`; else `qty × rLen / Σ base lengths`. Always «≈ ». Note «kvartalda {thou(qty)} {unit}».
- Number: unit «ədəd» → rounded; else ≥ 100 → rounded, else 1 decimal (DOT: «≈ 14.3 metr»); ≥ 1000 → `thou`.
- Actions only for records stored in `userMaterials` (`_uMatIds`): «Anbara qaytar» opens `matRetAsk` with the WHOLE
  record quantity (not the row share), «Yararsız» `matZyAsk` with value `qty × price`.

Live: «Alma bağı · 1-ci kvartal» row 1: «Məftil ≈ 100 metr · kvartalda 8 400 metr», «Tros ≈ 14.3 metr», «Gripler ≈
29 ədəd · kvartalda 2 400 ədəd», «Anker ≈ 1 ədəd · kvartalda 120 ədəd», «Ana xətt turba (160-lıq) ≈ 1.5 metr» (demo,
no buttons). «Alma bağı · 4-cü kvartal» row 1: «Parsinka (stolba) 15 ədəd · cərgə 1–1: 15 ədəd» + memo «#metr
derinliye», «Parsinka (stolba) ≈ 7 ədəd · cərgə 1–4: 30 ədəd», «Anker 2 ədəd · cərgə 1–4: 8 ədəd» (no ≈), buttons.
«Şaftalı 2-ci kvartal» row 1: «Parsinka (stolba) 2 000 ədəd · cərgə 1–50: 100 000 ədəd». QA-SEZON «Armud 1-ci
kvartal» row 5: the no-materials text.

## Live checks
2026-11-06, owner export `agri-data-2026-11-03.json`, Sahib, `SHOOMLA_OWNER_DATA=… node scripts/parity/land/row.mjs
proto 1280`:
- «Alma bağı · 1-ci kvartal»: row 1 «Ağac sayı 75» (16px / 700 #15803d), «210 m», «2», tiles «105 m · ≈35 ağac»
  Golden × 35 twice, split Golden × 75; row 10 «≈ 70», Rozblov; row 50 «70», tiles «105 m · 35 ağac» Golden × 35 /
  «105 m · 35 ağac» Golden × 11 + Fuji × 24, split Golden × 46, Fuji × 24; row 60 «70», Golden × 35 / × 35, history
  «−280 Fuji — cərgə 60–64 üzrə bölünüb · Quruma · 22 İyul 2026 · Elçin Şəfa → yeri doldurulub (4 Avqust 2026)», no
  buttons; row 64 «≈ 70» Fuji with the same history line. Section grid «218.5px 218.5px», tile #f0fdf4 / #dcfce7,
  padding 9px 12px; chip white / #dcfce7 radius 7 padding 3px 9px; split chip #f8fafc / #f1f5f9 radius 9.
- «Alma bağı · 2-ci kvartal» row 3: «101», «Seksiya sayı Yox», banner «Seksiyasız — cərgə tam 300 m boyunca, …» 12px
  #9a3412, split Golden × 100, Fuji × 1, history «−1 Fuji · Mexaniki zədə · 22 İyul 2026 · Elçin Şəfa» with «Yenidən
  əkin» (#15803d on #f0fdf4, border #bbf7d0, padding 3px 10px) and the trash (border #fecaca, padding 3px 8px); row
  10 «≈ 100».
- «Şaftalı bağı · 2-ci kvartal»: row 1 «4», tiles «100 m · 4 ağac» Cresthaven × 4, «100 m · tutum ≈125 ağac» + «boş
  — əkmə qeyd et» (10.5px / 700 #b45309, inset #fcd34d), «4-cü seksiya 5 m · tutum ≈6 ağac»; row 51 «120», Cresthaven
  × 20, Redhaven × 15, Elegant Lady × 85; row 55 «0» + «tutum ≈625 ağac» (10.5px #94a3b8) and the no-sort text; row 62
  «tutum ≈43750 ağac».
- QA-SEZON «Armud bağı · 1-ci kvartal» row 5: «≈ 90», «156 m», Konfrans × 90, «−40 Konfrans · Quruma · 2 May 2026 ·
  Elçin Şəfa» + «Yenidən əkin».
- The «Sahə işləri jurnalındadır» link opens «Sahə işləri».
- Not verified live: the phone placement (the 390 probe stopped before rows), a click on «boş — əkmə qeyd et» (the
  kvartal-level chip was clicked: same handler shape), a row with three or more sections at 390.

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything». Per row from the API (AN-19 per-row overlay, AN-87 field state):
live tree total and whether it is approximate, capacity, length, reached sections with per-section live sorts and
counts and the approximate flag, the sort split after losses, the loss lines with refill state (see
[[Plantings Loss Replant Logic]], AN-47), and the row share of each structure material with its approximate flag
and the source record quantity (new need: per-row material share; the prototype splits by length on the client).
Nothing here is a pure input check; the app only formats.
