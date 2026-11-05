---
type: prototype
updated: 2026-11-05
tags: [prototype, plantings, drawer, logic-map]
---
# Planting drawer - prototype logic map

The exact logic of the planting drawer («Yeni əkmə» / «Əkməni redaktə et», `s.drawer==='ekmeler'`) in the canonical
prototype `sources/agri FMS.dc.html` (owner export 2026-10-26, repo copy 2026-10-29), from «Cərgələr» to the save.
Owner rule [[Working Rules]] «Prototype logic map» (2026-11-05): a slice reads this page, not the prototype code; the
live prototype check stays. Every line names its P:line. Re-check the P:lines after a new owner export.

Covered: markup P:5019-5128, logic P:13288-13551, helpers P:7226-7237, P:7767-7781, P:7952, P:7977, P:8847,
P:8902-8907, P:16662, P:16924-16926, P:14787. Already built and inventoried, so only referenced: mode cards, place
fields, «Canlı hesablama» box (`docs/inventory/plantings-drawer-place.md`, `plantings-drawer-calc.md`).

Prototype indices: section index `pf.seksiya` is 0-based text (`''` = whole row); the app uses 1-based numbers. Row
numbers are 1-based in both.

## 1. Helpers the drawer calls

| name | P:line | exact effect |
|---|---|---|
| `thou(n)` | P:8847 | `String(Math.round(n))` with a plain space every 3 digits: 5880 → «5 880» |
| `rangeStr(arr)` | P:8902-8907 | `[]` → «—»; sorts a copy ascending, joins consecutive runs: [3,1,2,7] → «1–3, 7» (en dash, «, » separator). Duplicates break a run: [1,1,2] → «1, 1–2» |
| `rowGroupOf(kv,n)` | P:7229 | no `rowGroups` → null; else the group whose running `count` total first reaches n; past the end → last group |
| `rowLenOfN(kv,n)` | P:7230 | the group's `len`, else `rowLenOf(kv)` |
| `rowLenOf(kv)` | P:7226 | with groups the longest group `len`; else the section lengths summed; else `kv.rowLen` |
| `clipSegs(kv,L)` | P:7231 | no sections → one piece of L; else walks the sections in order taking `min(rest, section len)` until rest ≤ 0.01: a short row covers only the first sections, the last one partly |
| `rowTreesOfN(kv,n)` | P:7232 | the group's `tpr` when set (≥ 0); else no sections `round(L/treeGap)`; with sections the sum of `round(piece/treeGap)` over `clipSegs` |
| `seksiyaBreakdownOfRow(kv,n)` | P:7233 | no sections → `[]`; else per piece `{label, len: round to 0.1, trees: round(piece/treeGap)}`. Index i missing = row n does not reach section i («clip») |
| `kvGapOf(kv)` / `landLenOf(kv,L)` | P:7236-7237 | section gap `seksGap` (> 0, only with sections); land length = L + (pieces − 1) × gap |
| `sortColorOf(sort)` | P:7952 | `''`, «—», «boş» → `#cbd5e1`; user colour (`userSortColors`), then the built-in `sortColors`; else hash: `h = (h*31 + charCode) >>> 0` over the name, palette `['#0d9488','#c026d3','#65a30d','#dc2626','#2563eb','#d97706','#4f46e5','#0891b2'][h % 8]` |
| `_todayIso()` | P:7977 | local date `YYYY-MM-DD` |
| `mkSel(key,list,cur,pickFn)` | P:7767-7781 | search picker. List items with an empty value `v` are **dropped** (filter `x && x.v`). Open when `s.selDd === key`; typed text matches label or value after folding İ→i, I→ı, lower case, ə→e, ı→i; at most 50 items; the item equal to `cur` is green bold (`background:#f0fdf4;color:#15803d;font-weight:700`), others `color:#0f172a`, each `padding:9px 12px;font-size:13px;border-top:1px solid #f8fafc`. Shown text: while open the typed text, else the label of `cur`, else `cur` itself, else ''. Focus opens it with an empty query; pick calls `pickFn(v)` and closes; no items → «Tapılmadı.» |

## 2. Form state `pf` (= `s.plantForm`) used by this part

Initial value P:6964: `{ mode:'retro', farm:'f1', kvartal:'f1k1', seksiya:'', product:'Alma', sort:'Golden',
sortCustom:'', ranges:[{from:'1',to:'5'}], plantDate:'2026-03-15', treeAge:1 }`. Entries (P:16652, P:16678,
P:10747, P:10719, P:10775, P:13549) are in `plantings-drawer-place.md`; every create entry sets
`ranges:[{from:'',to:''}]` except the land «Bu seksiyaya əkin» / «boşdur» ones (`ranges:[{from:'1',to:String(kv.rows)}]`).

A range object: `{ from, to, tpr?, diff?, sort?, sortCustom?, date?, age? }`; every value is the raw input text
(`e.target.value`), never parsed on write. `tpr` absent = ''. `pf.treeAge` is a number (handler P:13459), `pf.lifespan`
text, `pf.plantDate` ISO text.

Derived base values (P:13275-13286): `pfKv` = the kvartal (or the orchard's first kvartal when `pf.kvartal` is
unknown, or null); `pfRows = pfKv ? pfKv.rows : 0` (P:13288); `pfSeksIdx` = `+pf.seksiya` when the kvartal has
sections and `pf.seksiya !== ''`, else null (P:13280); `pfCrop` = `pf.product` or the kvartal product or «Alma`;
`plantSortOpts` = the product's sorts + `{v:'__custom', label:'Digər sort…'}` (P:13283); `plantSortFinal` =
`pf.sortCustom.trim()` when `pf.sort==='__custom'`, else `pf.sort` (P:13285).

## 3. «Cərgələr» block (markup P:5019-5055)

### 3.1 Label (P:5020-5022)
Row `display:flex;align-items:center;justify-content:space-between;margin-bottom:6px`; label 12px / 600 `#334155`
«Cərgələr » + span `#94a3b8` / 500 «(kvartalda {pfRows} cərgə var)». No kvartal → «(kvartalda 0 cərgə var)».

### 3.2 Range list (P:5023-5051)
Column, gap 8. Per range a column with gap 4: the input line, the reverse warning, the diff line.

Input line (P:5026): `display:flex;align-items:center;gap:8px`.

| element | P:line | markup / style | value | handler |
|---|---|---|---|---|
| from | P:5027 | `type=number min=1` placeholder «başlanğıc»; `flex:1;min-width:0;border:1px solid #e2e8f0;border-radius:9px;padding:9px 11px;font-size:13.5px;background:#fff;color:#0f172a` | `r.from` | `onFrom` P:13300: writes `ranges[i].from = text` |
| dash | P:5028 | «—» `color:#64748b;font-size:13px;flex:none` | | |
| to | P:5029 | `type=number`, `min = toMin` (P:13293: `String(parseInt(from))` when that is > 0, else «1»; only the spinner arrows obey it); placeholder «son»; style `toStyle` P:13295 | `r.to` | `onTo` P:13301 |
| dot | P:5030 | «·» `color:#cbd5e1;font-size:13px;flex:none` | | |
| trees per row | P:5031 | `type=number min=1`, placeholder `tprPh`, title «Hər cərgədə ağac sayı — boş qalsa avtomatik hesablanır; dolu cərgəyə ikinci sort üçün MÜTLƏQ yazılmalıdır», style `tprStyle` | `r.tpr` or '' | `onTpr` P:13302 |
| remove | P:5032-5034 | only when `ranges.length > 1` (P:13304); 32×32, `flex:none;border:1px solid #e2e8f0;background:#fff;border-radius:8px`, icon `trash-2` 14px `#94a3b8`, class `agri-ghost` (hover) | | `remove` P:13303: splice index i (guarded `length > 1`) |

`toStyle` (P:13295): reversed (`!isNaN(a) && !isNaN(b) && b < a`, a/b = `parseInt` of from/to) →
`border:1px solid #fca5a5; background:#fef2f2`; else `#e2e8f0` / `#fff`; rest as «from».

Reverse warning (P:5036-5038, `revBad` P:13294, same test as `toStyle`): `display:flex;align-items:center;gap:6px;
padding-left:2px`, icon `alert-circle` 12px `#dc2626`, text 11px / 600 `#dc2626` «Son cərgə başlanğıcdan kiçik ola
bilməz». Shown at once while typing, no save needed.

`tprPh` / `tprStyle` (P:13404-13408): `need` = the range touches a «needCnt» row (§5.3). The range's rows for this test:
both sides empty → none; else `a2 = max(1, from or to)`, `b2 = min(pfRows, to or from)` (clamped, not refused).
- need: placeholder «ağac sayını yazın!», style `border:1.5px solid #f59e0b;background:#fffbeb`.
- else: placeholder «avto » + `autoTpr`, style `border:1px solid #bbf7d0;background:#f0fdf4` (the «green cell» of the
  help text). Both: `flex:1;min-width:0;border-radius:9px;padding:9px 11px;font-size:13.5px;color:#0f172a`.

`autoTpr` (P:13296-13299), the geometric trees of one row in this range:
- no kvartal → «—»; both sides empty (`parseInt` NaN) → «—»;
- `a2 = max(1, isNaN(a) ? b : a)`, `b2 = min(pfRows, isNaN(b) ? a : b)`; not `1 ≤ a2 ≤ b2` → «—» (so reversed → «—»,
  0–0 → «—», but 0–5 → rows 1-5 and 90–99 on an 84-row kvartal → «—»);
- per row n in a2..b2: section chosen → `seksiyaBreakdownOfRow[pfSeksIdx].trees` or 0 when the row does not reach it;
  whole row → `rowTreesOfN`; result «min» when min = max, else «min–max» (en dash): «70», «0–70».
- So the placeholder reads «avto 70», «avto 64–70», «avto —».

### 3.3 «sort/tarix fərqləndir» line (P:5039-5048, logic P:13305-13313)
Line `display:flex;align-items:center;gap:7px;flex-wrap:wrap;padding-left:2px`.

| element | P:line | markup / style | rule |
|---|---|---|---|
| toggle | P:5040 | text button `border:none;background:transparent;padding:0;font-size:10.5px;font-weight:700;color:#0369a1`, `agri-ghost` | label «sort/tarix fərqləndir» when off, «fərqləndirməni ləğv et» when on (P:13306) |
| toggle click | P:13307 | | off → on: `{...r, diff:true, sort:'', sortCustom:'', date:'', age:''}` (old overrides cleared); on → off: `{from, to, tpr}` only (overrides dropped «so nothing stays hidden») |
| sort picker | P:5042, P:13309 | only when on; `mkSel('rg'+i, [{v:'',label:'Əsas sort'}] + plantSortOpts, r.sort, pick → ranges[i].sort = v)`; box `position:relative;z-index:60;max-width:170px;display:inline-block`; input `border-radius:7px;padding:5px 7px;font-size:11.5px`, placeholder «sort axtar…»; dropdown as `mkSel` (§1) | «Əsas sort» has `v:''`, so `mkSel` drops it: the list is the product's sorts + «Digər sort…» only; with nothing picked the input is empty (placeholder). Going back to the base sort = toggle off and on |
| custom name | P:5043-5045 | only when `r.sort==='__custom'`; input `width:100px;border-radius:7px;padding:5px 7px;font-size:11.5px`, placeholder «sort adı» | `onSortCustom` writes `sortCustom` |
| date | P:5046 | `type=date` (`agri-dinp`), `border-radius:7px;padding:4px 7px;font-size:11.5px`, title «Bu intervalın əkim tarixi — boş = əsas tarix» | `onDate` writes `date`; no future / 1990 check here |
| age | P:5047 | `type=number min=0`, placeholder «yaş», title «Ağac yaşı — boş = əsas», `width:52px;border-radius:7px;padding:4px 7px;font-size:11.5px` | `onAge` writes `age` raw |

Effective values of a range (P:13316-13318), used for the record key, the strip colour and the banners:
- sort: off, or no `r.sort` → `plantSortFinal`; `'__custom'` → `r.sortCustom.trim()` (may be ''); else `r.sort`.
- date: on and `r.date` → `r.date`; else `pf.plantDate`.
- age: on and `parseInt(r.age)` is a number ≥ 0 → it («1.5» → 1); else `pf.treeAge` («-1», «abc», '' → base).

### 3.4 Add range and help (P:5053-5054)
- «İnterval əlavə et» (P:5053, P:13314): appends `{from:'',to:''}`; full width, `border:1px dashed #cbd5e1;
  background:#fff;border-radius:10px;padding:9px;font-size:12px;font-weight:600;color:#15803d;margin-top:8px`, icon
  `plus` 13px, gap 7. No limit on the count.
- Help (P:5054) 11px `#94a3b8`, line 1.5, `margin-top:6px`, verbatim: «Yaşıl xana — **hər cərgədə ağac sayı**: boş
  qalsa həndəsi hesab (uzunluq ÷ ağac arası), real say fərqlidirsə özünüz yazın. Dağınıq yerləşmə üçün bir neçə
  interval: 10–10, 20–20, 30–30. **«sort/tarix fərqləndir»** ilə bir girişdə bir neçə sort yazılır (1–15 Golden, 16–20
  Rozblov…) — hər sort ayrıca qeyd kimi saxlanır.» First bold `color:#15803d`, second bold `color:#0369a1`.

## 4. Parsing the ranges (P:13319-13340)

For each range, `a = parseInt(from)`, `b = parseInt(to)`:
1. both NaN → skipped (an empty range is ignored, not an error).
2. one side NaN → the other side for both (one row).
3. `a2 < 1 || b2 < 1 || a2 > pfRows || b2 > pfRows || a2 > b2` → `plantRangeBad = true`, range skipped. No kvartal
   (`pfRows = 0`) makes every typed range bad.
4. `tprN = parseInt(tpr)`; counts only when > 0 («0», «-3», '' → automatic, not an error; «2.5» → 2).
5. pushed to `plantNormRanges` `[a2, b2, tprN?]` and `plantParsed` `{a, b, tpr, sort, dateIso, age, key}` with
   `key = sort|date|age` (effective values §3.3).
6. Mix conflict: each row n of the range claims `key|tpr-or-'avto'`; a row already claimed with a different claim goes
   to `plantMixConflict` (once). Same key and same tpr overlapping = no conflict (rows counted once).

Then: `plantRowSortMap[n]` = effective sort of the last range covering n (P:13336); `plantRowTpr[n]` = tpr of the
last range with a tpr covering n (P:13338); `plantSelRows` = union of parsed rows, ascending (P:13339-13340).
`plantSortsOk = plantParsed.length > 0 && every effective sort non-empty` (P:13426).

## 5. Occupancy and banners (P:13341-13417; markup P:5062-5119)

### 5.1 Occupancy map (P:13342-13346)
Every planting on this kvartal except the one being edited: per row, `whole[]` = sorts of whole-row plantings,
`wholeId` = last whole-row planting id, `seks[i][]` = sorts of section-i plantings.

### 5.2 Row classes (P:13348-13364), for each selected row n
- section chosen and row n does not reach it → skipped here (it is a «clip» row, §5.8);
- row free → nothing;
- `eff = plantRowSortMap[n] || plantSortFinal`;
- whole row chosen: `inRow` = whole + every section sort; empty → nothing; `eff` in `inRow` → **same**; row has a
  typed tpr → **add**; else → **needCnt**;
- section chosen: the section's cell has sorts → `eff` there → **same**, tpr → **add**, else **needCnt**; cell empty
  but a whole-row planting → **carve**.
- `plantConflictRows = same + needCnt`; `plantHasConflict = same or needCnt present` (P:13411).

### 5.3 Capacity, losses, existing trees (P:13366-13392)
- `_capOfRow(n)`: section → the section piece trees (0 when clipped); whole → `max(1, round(rowLenOfN / (treeGap||3)))`.
- `plantLossRow[n]`: losses of this kvartal's plantings spread over their rows (single row → all on it; a range →
  each row takes up to its planted trees in order, the rest on the last row), total and per sort.
- `_existOfRow(n)` → `{t: live, planted, lost, sorts}` from the kvartal `rowSorts` (derived per-row map, built from
  every planting including the edited one, P:7353-7390, so on edit «mövcud» includes the record's own trees) or,
  without it (no derived row cells: P:7377 builds them only when two or more plantings share the row and one has a
  recorded count, a same-sort replant included), the occupancy and the geometric trees (P:13384, not the recorded count); `lost` capped at `planted`; section chosen → only that section and only
  losses of its sorts.
- `_rowsGrp(rows, fmt)`: consecutive rows with equal text merge: label «Cərgə 3» / «Cərgə 3–5».

### 5.4 needCnt banner (P:5062-5072, P:13393-13396)
Amber `background:#fffbeb;border:1px solid #fde68a;border-radius:9px;padding:9px 12px`, icon `info` 15px `#d97706`;
lines 12px `#92400e` line 1.5: «**Cərgə 3–5:** {sorts joined «, » or «əkili»} — {thou(t)} ağac[ ({planted} əkilib,
−{lost} çıxarılıb)] · tutum ~{cap} · boş yer ~{max(0, cap − t)}»; tail bold «Seçdiyiniz sortu ({plantSortFinal or —})
bu cərgələrə ƏLAVƏ etmək üçün intervalın YAŞIL xanasına ağac sayını yazın — mövcud sortun üstünə yazılmır, yanına qeyd
olunur (tozlayıcı / sınaq ağacları).» Blocks the save.

### 5.5 same banner (P:5073-5078, P:13397-13399)
Red `background:#fef2f2;border:1px solid #fecaca`, icon `octagon-alert` 15px `#dc2626`, text 12px `#991b1b`: «Cərgə
{rangeStr}: {plantSortFinal or «bu sort»} onsuz da {whole: «bu cərgə(lər)dədir» / section: «seçilmiş seksiyadadır»} —
üst-üstə yazılmır. Sayı dəyişmək üçün köhnə qeydi redaktə edin (Əkmələr siyahısında qələm ikonu).» + when any same row
has losses and 0 live: « Qeyd: bu sortun canlı sayı 0-dır (çıxarılıb) — yenidən əkin üçün Bağlar & Torpaq → kvartal →
cərgə detalındakı İTKİ TARİXÇƏSİNDƏ «Yenidən əkin» düyməsini işlədin.» Blocks the save. Note: the text names the base
sort even when a range override made the row «same».

### 5.6 rangeBad banner (P:5079-5084) and mix banner (P:5085-5090, P:13334-13335)
Both red like 5.5. rangeBad (P:16926): «Cərgə intervalı xətalıdır — rəqəmlər 1–{pfRows} aralığında olmalı, son ≥
başlanğıc.» (no kvartal: «1–0»); one banner for any number of bad ranges, shown together with the per-range reverse
warning when the bad range is reversed. Mix: «Cərgə {rangeStr(mix)} bir neçə intervalda fərqli sort/tarix və ya fərqli ağac sayı ilə yazılıb — ziddiyyətli
giriş; intervallar üst-üstə düşməməlidir.» Both block the save.

### 5.7 add (P:5091-5096, P:13409-13410) and overCap (P:5097-5107, P:13400-13403) banners
- add, green `background:#f0fdf4;border:1px solid #bbf7d0`, icon `layers` `#16a34a`, text `#166534`: «Cərgə {rangeStr}:
  {whole: «cərgədə» / section: «seçilmiş seksiyada»} artıq başqa sort var — {plantSortFinal or «yeni sort»} qeyd etdiyiniz
  sayla YANAŞI yazılacaq; mövcud sortun sayına toxunulmur.» + whole row on a sectioned kvartal: « Xəritədə bütöv-cərgə
  əlavəsi 1-ci seksiyanın xanasında görünür (real yerləşmə: bütün cərgə boyu).» Not blocking.
- overCap, amber, icon `scale`: add rows with `live + tpr > cap`, consecutive rows of equal text grouped by `_rowsGrp` (P:13402): «**Cərgə 6–9:** mövcud {t} + yeni {tpr} = {sum} —
  nominal tutum ~{cap}-dən artıqdır»; tail (not bold) «Bloklanmır — tozlayıcı/sınaq ağacları mövcud ağacların ARASINA
  əkilir. Səhvdirsə sayı düzəldin; çıxarılmış ağac varsa əvvəl itki qeyd edin.» Not blocking.

### 5.8 carve (P:5108-5113, P:13412-13413) and clip (P:5114-5119, P:13414-13417)
- carve, blue `background:#eff6ff;border:1px solid #bfdbfe`, icon `split` `#2563eb`, text `#1e40af`: «Cərgə {rangeStr}
  hazırda bütöv-cərgə qeydindədir. Yadda saxlayanda avtomatik bölünəcək: seçdiyiniz seksiya yeni sorta keçir, qalan
  seksiyalar köhnə sortda qalır (tarixçəyə düşür).» Not blocking.
- clip (section chosen, selected rows that do not reach it), red: «Cərgə {rangeStr} seçilmiş seksiyaya çatmır (qısa
  cərgə) — fiziki mövcud olmayan seksiyaya əkmə yazıla bilməz. Bu cərgələri intervaldan çıxarın.» Blocks the save.

Banner order in the drawer: needCnt, same, rangeBad, mix, add, overCap, carve, clip, all between the strip and «Əkim
tarixi»; each `display:flex;align-items:flex-start;gap:8px`, icon `flex:none;margin-top:1px`.

## 6. Row strip (markup P:5056-5061, logic P:13428-13436)

- Bar `display:flex;height:14px;border-radius:5px;overflow:hidden;border:1px solid #eef2f6`; axis below
  `display:flex;justify-content:space-between;margin-top:4px;font-size:10px;color:#cbd5e1` «cərgə 1» … «cərgə {pfRows}».
- No kvartal → no segments (empty bar), axis «cərgə 1» / «cərgə 0».
- Colour of row n (1..pfRows):
  1. selected (in `plantSelRows`): **`#dc2626`** when n is a same / needCnt / mix row; else `sortColorOf(plantRowSortMap[n]
     || plantSortFinal || 'yeni')`;
  2. not selected, a whole-row planting → colour of its first sort;
  3. not selected, a section planting → colour of the first sort of the first section key;
  4. else `#e2e8f0` (free).
- Consecutive rows with the same colour form one segment: `flex:{count} 1 0; background:{colour}`, title «cərgə 4» or
  «cərgə 4–9». Two neighbouring ranges of one sort merge into one segment.
- Not coloured: rangeBad ranges (not selected); clip rows are coloured as selected; add / carve rows take the new
  sort's colour.

## 7. Date, age, lifespan, geometry (P:5120-5128)

- Grid `1fr 1fr`, gap 12 (three cells, so «Məhsuldar ömür» wraps to its own half-width row).
- «Əkim tarixi *» (asterisk `#dc2626`), `type=date`, `pf.plantDate`, handler P:13458 writes the text. Warning under it
  when `pf.plantDate < '1990-01-01'` (P:16925): 11px / 600 `#b45309`, `margin-top:3px`, «Tarix 1990-dan əvvəldir — çox
  güman yazı xətasıdır; qeyd bloklanmır, ili yoxlayın.» Not blocking. Empty date → save grey (`!!pf.plantDate`).
- «Ağac yaşı (alınarkən)», `type=number min=0`, placeholder «məs. 1 (0 = qələmə/toxmacar)»; handler P:13459
  `Math.max(0, parseInt(v) || 0)`: '' → 0, «-3» → 0, «2.7» → 2 (the field shows the number back).
- «Məhsuldar ömür (il) — istəyə görə» (suffix `#94a3b8` / 500), `type=number min=1`, placeholder P:16924 «boşsa
  standart: {ekmeLifeDef[pfCrop] or 25} il — {pfCrop}»; `ekmeLifeDef = {Alma 25, Üzüm 30, Şaftalı 18, Armud 25, Nar 20}`
  (P:7954); handler writes the text.
- Geometry box `background:#f8fafc;border:1px solid #f1f5f9;border-radius:9px;padding:8px 11px`: caption 10.5px / 500
  `#94a3b8` «Kvartal qeydindən — həndəsə buradan gəlir, burada dəyişilmir»; line `tnum` 12.5px / 600 `#475569`
  `margin-top:2px` «Cərgə uz. {rowLenOf} m · cərgə arası {rowSpace} m · ağac arası {treeGap} m» (no kvartal: 0 m).

## 8. Save gate and save (P:13427, P:13462-13545, P:16662, P:14787)

`plantOk` (P:13427) = kvartal ∧ selected rows > 0 ∧ trees > 0 ∧ ¬rangeBad ∧ ¬(same ∨ needCnt) ∧ ¬clip ∧ ¬mix ∧
`plantSortsOk` ∧ `plantSortFinal` non-empty ∧ (`mode≠new` ∨ stock ≥ trees) ∧ date set. Not ok → the footer save is grey
`background:#cbd5e1;color:#fff` (P:16662) and the click does nothing (P:14787 → `plantSave` returns).

Note: `!!plantSortFinal` is required even when every range overrides its sort.

`plantSave` (P:13462-13545):
1. date > today → toast «Əkmə tarixi gələcəkdə ola bilməz — tarixi yoxlayın.», nothing saved (P:13464). Only the base
   date is checked; a range date in the future is saved.
2. Groups `plantParsed` by `key` (sort|date|age) in first-seen order; each group = **one planting record** (1 planting
   = 1 sort). Rows of a group are a set (overlap counted once); its ranges are rebuilt from consecutive rows with equal
   tpr: `[a, b]` or `[a, b, tpr]` (P:13474-13477).
3. Record fields (P:13479-13483): id (edit: the first group keeps the edited id; others new), kvartal, sort, product
   `pfCrop`, `seksIdx`, rowRanges, plant year / date / ISO date of the group, `treeAge` of the group, lifespan
   `round(pf.lifespan)` when > 0 (custom flag), else on edit the first group keeps the old one, else the product default
   or 25; seasons and creator kept on the first group of an edit.
4. Audit per record: create «— → {sort} · cərgə {a–b, …} ({Alma bağı · K1[ · section]}) · {N} ağac», edit «{sort}
   əkməsi ({loc}): cərgə … · N ağac»; NEW create adds « · anbardan {trees} ting» to the first line.
5. Carve-out (section chosen and carve rows): each whole-row planting there loses the carved rows (kept rows stay, a
   demo base record with none left is tomb-stoned); for every other section reached by the carved rows and not already
   taken there, a new section record of the old sort with automatic counts is created; audit «{old sort} bütöv qeydi
   bölündü — cərgə {rangeStr} seksiya səviyyəsinə keçdi ({new sort} üçün yer açıldı)».
6. Losses filled: an unfilled loss on this kvartal whose allocated rows all get new trees and whose new trees ≥ the lost
   count is stamped filled by the first new record, dated its plant date; audit «yeri dolduruldu (avto)».
7. NEW create only: stock out oldest batch first (P:13538-13540; built in D2).
8. Close the drawer, toast «Yadda saxlanıldı», mark the record expanded (`expandedPlantings`, read by the panel cards
   P:1129) and the kvartal in `expandedKvartals` (read by no list row: rows open the panel through `ekKvSel`, P:16677),
   so no panel opens; the record shows open when its kvartal's panel is the one shown (gate D5 G-1, live single click).
   Keep the form with `ranges:[{from:'',to:''}]` and `sortCustom:''` (P:13543-13545).
9. A second click within 400 ms does nothing (drawer input lock, P:14786).

## 9. Edit entry (P:13547-13551)
`mode:'retro'`, the planting's orchard, kvartal, section, product, lifespan only when custom, sort (unknown name →
«Digər sort…» + typed name), ranges `{from, to, tpr}` as text (no `diff`: an edit never shows overrides), date (ISO, or
`{year}-03-15`, or 2026-03-15), age (or 1).

## Live checks (2026-11-05, owner export `agri-data-2026-11-03.json`)
`scripts/parity/a3-pd/ranges.mjs proto` and `ranges-save.mjs proto` confirmed: «Alma bağı · 1-ci kvartal» strip
Golden #16a34a 1-9 / 11-19 / 21-29 / 31-39 / 41-59 / 76-84, Rozblov #ef4444 on 10 20 30 40, Fuji #f59e0b 60-75;
selected Golden 1-5 → #dc2626 (same); «avto 70» for 1-5, 0-5, 80-99 and 5-«»; «avto —» for empty and 9-3; reversed 9-3
→ to field #fca5a5 on #fef2f2, warning 11px / 600 #dc2626, rows dropped from the strip; the range picker lists
Golden, Fuji, Gala, Rozblov, Digər sort… (no «Əsas sort»); toggle off and on clears the picked sort; a Gala override
on Golden rows 6-9 turns that range's placeholder to «ağac sayını yazın!» (amber). «Şaftalı bağı · 2-ci kvartal» rows
52-65 free: 52-56 + 55-59 same key → one segment, no red; 55-59 with 3 a row → 55-56 #dc2626 (mix) and the save grey;
save of 52-56 (age 3) + 57-59 Redhaven → two records Cresthaven [[52,56]] age 3 and Redhaven [[57,59]] age 1.
Kvartals with free rows in the owner data: Nar 1-ci (1 row), Şaftalı 2-ci (52-65).

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything»: geometry trees (`autoTpr`), occupancy classes (same / needCnt / add /
carve / clip / mix), capacity and live counts, strip colours of other plantings' rows, rangeBad (row count) come from
`POST /v1/plantings/preview` (AN-26). Pure input checks stay in the form: reversed range (`revBad`), empty range
skipped, decimal refused (owner OQ-33 b).
