---
type: prototype
updated: 2026-11-06
tags: [prototype, finance, ziyan, logic-map]
---
# Finance Ziyan journal - prototype logic map

The exact logic of the Ziyan journal (D-23) of «Maliyyə» (`s.view==='maliyye'`, `s.finTab==='ziyan'`) in the canonical
prototype `sources/agri FMS.dc.html` (owner export 2026-10-26, repo copy 2026-10-29, 17163 lines): the tab, its rows,
filters, stat cards, export and the sources that write rows. The four dialogs (detail, add, value, delete) are in
[[Finance Ziyan Dialogs Logic]]. Owner rule [[Working Rules]] «Prototype logic map» (2026-11-05): a slice reads this
page, not the prototype code; the live check stays. Every line names its P:line. Re-check the P:lines after a new owner
export.

Covered: markup P:1982-2059 (tab), header P:268-282; logic P:13716-13798 (rows, filters, cards, months), P:16913-16921
(bindings), P:16640 / P:16758 (header «Yeni»), P:13759 / P:17129 / P:14231-14283 (export, ziyan part only), sources
P:7311-7325, P:10247-10267, P:10298, P:11688, P:11707, P:12444-12465, P:14848-14868. Only referenced: the season close /
reopen ([[Season Dialogs Logic]] §3-§4), the lot close / reopen dialogs (Finance Lots map), the tree-loss dialog of
Bağlar & Torpaq / Əkmələr, the generic export drawer, the Gəlir «Ziyan — bu il» chip (P:1462-1463, money-side map) and
the dashboard card (P:10976-10980).

Not from the spec: `FINANCE_SPEC.md` §2.8 cites the 16946-line export; current lines: tab P:1982-2059 (spec P:1940-2012),
stat cards P:13783-13786 (spec P:13613-13616), chips P:13748-13751 (spec P:13578), empty text P:13776 (spec P:13606),
modals P:6615-6636, P:6714-6817 (spec P:6528-6551, P:6627-6730).

## 1. Helpers and constants

| name | P:line | exact effect |
|---|---|---|
| `zyCats` | P:13717 | add-dialog categories `['Məhsul','Material','Texnika','İnfrastruktur','Digər']` («Ağac itkisi» and «Sayım fərqi» are not choosable) |
| `_zyChipC` | P:13718 | chip `[background, colour]`: Ağac itkisi `#fee2e2/#dc2626`, Məhsul `#ffedd5/#b45309`, Material `#e0f2fe/#0369a1`, Sayım fərqi `#fef3c7/#b45309`, Texnika `#f3e8ff/#7c3aed`, İnfrastruktur `#ccfbf1/#0f766e`, Digər `#f1f5f9/#475569`; unknown kind → Digər |
| `_zyMn` | P:13719 | month names `['', 'Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'İyun', 'İyul', 'Avqust', 'Sentyabr', 'Oktyabr', 'Noyabr', 'Dekabr']` |
| `_zyCatOrder` | P:13748 | chip order `Ağac itkisi, Məhsul, Material, Sayım fərqi, Texnika, İnfrastruktur, Digər` |
| `nn(v)` | P:8382, `_pnum` P:8379 | number from text: thin / no-break spaces before 3 digits dropped, leading `[-+]?[\d.,]+`; both `,` and `.` → the last one is the decimal; one `,` → decimal, several `,` → thousands; several `.` → thousands. Result kept only when finite and **> 0**, else 0 («-5» → 0, «0» → 0, «abc» → 0, «2,5» → 2.5, «1.234.5» → 12345) |
| `fmt(n)` | P:8338-8344 | money «1 400 ₼», «45,50 ₼» (qepik only when ≠ 0, no-break space thousands, minus «−») |
| `thou(n)` | P:8847 | integer with a plain space every 3 digits |
| `dmy(iso)` | P:8210 | `YYYY-MM-DD…` → «DD.MM.YYYY», else unchanged |
| `kvNameOf(id)` | P:8216 | «{product} bağı · {kvartal label}» or «—» |
| `farmMatch(f)` | P:8364 | `activeFarm === 'all'` or equal |
| `lockBad(d, f)` / `lockToast()` | P:7757-7758 | date ≤ the farm's lock date → toast «Dövr bağlıdır ({bağ}): {dmy(lock)} və əvvəli kilidlidir. Yalnız Sahib Maliyyədəki kilid çipindən aça bilər.» |

## 2. State

| field | P:line | default | written by |
|---|---|---|---|
| `userZiyan` | P:6966, persist P:7593, load P:8422 / P:8458 | `[]` | add, value, delete, every auto source (§7) |
| `userLossMeta` | P:6966, load P:8458 | `{}` | value modal on a tree row (`{[lossId]: {value}}`); old `cat` («təbii» / «iqtisadi») is still stored but never read (P:13720-13721) |
| `userLosses` | load P:8458 | `[]` | tree-loss dialog (not this module); read here |
| `zyCatF` | P:13746 | undefined → `''` | chip click |
| `zyJq` | P:13743 | undefined → `''` | search input (raw text; the filter uses it trimmed and lower-cased) |
| `zyJFrom`, `zyJTo` | P:13744 | undefined → `''` | date inputs (ISO text) |
| `zyAsk`, `zyForm` | P:6966 | null | add dialog ([[Finance Ziyan Dialogs Logic]] §2) |
| `zyValAsk` | P:6966 | null | value dialog |
| `zyDelId` | P:6966 | null | delete dialog |
| `zyDet` | P:13791 | undefined | detail dialog |
| `drawer`, `exType` | P:13759 | | CSV → `{drawer:'export', exType:'ziyan'}` |

The filters are not persisted and not reset on tab change: leaving and coming back keeps them.

## 3. Rows (P:13722-13739)

Two sources, merged and sorted.

Tree rows `_zyTreeRows` (P:13722-13727), from `userLosses`:
- dropped: `L.moved` set; the planting `L.ekmeId` not found in `this.ekmeler`; its kvartal unknown or not `farmMatch`.
- `a = L.rowA ?? L.row`, `b = L.rowB ?? a`; `kind 'Ağac itkisi'`, `isTree`, `qtyN = +L.qty || 0`, `kvId` = planting kvartal,
  `rowA = a`.
- `obj` «{sort} — {product} bağı · {kv label}[ · cərgə {a}[–{b} when b > a]]» (en dash): «Fuji — Alma bağı · 1-ci kvartal ·
  cərgə 60–64».
- `qtyStr` «{thou(qty)} ağac», `valN = nn(userLossMeta[L.id].value)`, `reason = L.reason or «—»`, `who = L.who or ''`.
- `timeStr` = the last «HH:MM» of `L.when` when it ends with one, else ''. `tsN` = the digits of `L.id` as a number.

Manual rows `_zyManRows` (P:13731-13738), from `userZiyan` with `farmMatch(z.farm || 'f1')`:
- `_nm` = trimmed `matName`, else trimmed `machName`, else ''; `_d` = trimmed `desc`; `_yer` = `kvNameOf(kvId)` when the
  kvartal exists, else ''.
- `kind` = «Sayım fərqi» when `z.sayim`, else `z.cat` or «Digər» (a stocktake row is stored as `cat 'Material'`).
- `obj` = `(_nm || _d || '—') + (_yer ? ' — ' + _yer : '')`; `descStr` = `_d` only when `_nm` and `_d` exist and differ.
- `qtyStr` = `String(nn(qty) + ' ' + (unit || '')).trim()` when `nn(qty) > 0`, else '' (JS number text: «2.5 kq»,
  «34.16 litr», «1» for a Texnika row without unit). `qtyN = 0` (only tree rows count trees).
- `valN = nn(z.value)`, `reason = z.reason or «—»`, `matMoved`, `matSrcStr` (default «anbardan»), `sayim`, `timeStr` / `tsN`
  as above, `zid = z.id`.

Order `_zyAll` (P:13739): ISO date descending (string compare); same date → `tsN` descending (newest written first).
Rows without a date sort last.

## 4. Filters (P:13743-13759; markup P:2006-2018)

| element | P:line | markup / style | rule |
|---|---|---|---|
| filter card | P:2006 | white, border `#e2e8f0`, radius 12, padding `11px 14px`, column gap 9 | two lines |
| chip line | P:2007-2009 | flex, gap 7, wrap | `zyCatChips` |
| chip | P:13749-13751 | `border:none;border-radius:999px;padding:6px 12px;font-size:11.5px;font-weight:600`, `agri-ghost`; active `#16a34a/#fff`, idle `#f1f5f9/#475569` | «Hamısı · {all}» then each kind of `_zyCatOrder` with count > 0 (or the active one): «{kind} · {n}», «{kind}» when n = 0. Counts are over `_zyAll` (all rows of the farm, not the filtered ones). Click: the active chip again → `zyCatF:''`, else that kind; «Hamısı» is active when `zyCatF` is '' |
| search | P:2011 | `flex:1;min-width:180px`, border `#e2e8f0`, radius 9, padding `8px 12px`, 12.5px, placeholder «axtar: obyekt, səbəb, kim…» | substring of `obj + ' ' + reason + ' ' + who` lower-cased (`toLowerCase`, no ə/e or İ/i folding: «ELÇİN» does not find «Elçin»); typed text trimmed |
| from / to | P:2012-2014 | `type=date` `agri-dinp`, titles «Başlanğıc tarix» / «Son tarix», radius 9, padding `7px 10px`, 12px; separator «—» 11px `#94a3b8` | inclusive: `iso ≥ from`, `iso ≤ to`; a row without a date is dropped when a bound is set |
| «Aralıq tərsdir» | P:2015, P:13745 | chip 11px / 700 `#b91c1c` on `#fee2e2`, radius 6, padding `3px 10px` | both dates set and from > to; then the date filter is **ignored** (all dates shown) while `zyFiltOn` stays true |
| «Təmizlə» | P:2016, P:13757 | outline `#e2e8f0`, radius 9, padding `7px 13px`, 12px / 600 `#334155` | only when `zyFiltOn` (chip, search, from or to set); clears all four |
| «CSV» | P:2017, P:13759 | same style + icon `download` 13px, gap 6, title «Ziyan jurnalını CSV kimi yüklə — filtrə tabedir» | opens the export drawer with type `ziyan` (§8) |

`ziyanRowsF` (P:13752-13755) = `_zyAll` after chip, search and (not reversed) dates. Everything below reads it.

## 5. Stat cards and note (markup P:1984-2005, logic P:13777-13786)

Grid `repeat(auto-fit,minmax(185px,1fr))`, gap 12 (P:1984). Card white, border `#e2e8f0`, radius 14, padding `16px 18px`
(P:1986); label 10.5px / 700 `#94a3b8`, letter-spacing .03em; value `tnum` 20px / 700, margin-top 4, colour `vc`; sub 11px
`#94a3b8` line 1.45. The `hasLines` branch (P:1991-2000, clickable category lines «Bu kateqoriyaya süz») is dead: every
card has `hasLines:false` (P:13782 «kateqoriya bölgüsü kartı silinib»).

Label suffix « — SEÇİM» on all three while `zyFiltOn`.

| card | P:line | value | sub |
|---|---|---|---|
| «ÜMUMİ ZİYAN DƏYƏRİ» | P:13784 | `fmt(round2(Σ valN))`, `#0f172a`; «0 ₼» when none | «dəyəri yazılmış {rows with valN > 0}/{rows} qeyd — maya/mənfəətə GİRMİR» |
| «AĞAC İTKİSİ» | P:13785 | «{thou(Σ qtyN of tree rows)} ağac» or «—», `#dc2626` | «{n tree rows} qeyd — xəritədə cərgə detalından düşür, replant oradan» or «ağac itkisi qeydi yoxdur» |
| «QEYDLƏR» | P:13786 | row count, `#0f172a` | «{rows − auto} əl · {auto} avto (ağac itkisi + sayım fərqi)», auto = tree rows + `sayim` rows only (lot remainder, season, tara, field-disposal rows count as «əl») |

Note (P:2005): blue `#f0f9ff`, border `#bae6fd`, radius 10, padding `10px 13px`, 12px `#0369a1` line 1.55, icon `info`
14px: «Ziyan MƏSRƏF DEYİL — maya dəyərinə və mənfəət hesabına girmir, ayrıca uçotdur (pul onsuz da alışda çıxıb —
ikinci dəfə xərc yazılsa, ikiqat sayılar). Ağac itkiləri və sayım əskikləri buraya avtomatik düşür; ağac itkisi
sətirlərində «iqtisadi ziyan / təbii itki» işarəsini seçə, hər sətirdə ₼ dəyər yaza bilərsiniz.» (the «iqtisadi / təbii»
mark it names was removed on 04.08, P:13720: stale text, shown as is).

«Yararsız» hint (P:2020-2022, P:13799-13801): `zyYararsizShow` = material rows in state `yararsiz` exist and the chip is
'' or «Material» (P:16920), but the `sc-if` body is **empty**: nothing renders. Its text `zyYararsizStr` («Anbarda {n}
«yararsız» material sətri var — dəyər itkisidirsə «+ Yeni qeyd» ilə ziyan kimi yazın (kateqoriya: Material).») is unused.

## 6. Month cards and rows (markup P:2023-2048, logic P:13760-13776)

Empty (P:2023-2025): `ziyanRowsF` empty → box `padding:16px;background:#f8fafc;border-radius:12px;font-size:12.5px;
color:#64748b;line-height:1.6`: with a filter «Filtrə uyğun qeyd yoxdur — «Təmizlə» ilə sıfırlayın.», without «Hələ ziyan
qeydi yoxdur. Ağac itkiləri («İtki qeyd et» yolu) burada avtomatik görünəcək; material/məhsul/texnika ziyanı üçün «+ Yeni
qeyd».» (the header button is labelled «Yeni», not «+ Yeni qeyd»).

Months (P:13772-13775): key `iso.slice(0,7)` or «—», in the order first met in the sorted rows (newest first). Label
«{month name} {YYYY}» («Avqust 2026»), key «—» → «Tarixsiz». Sum «{n} qeyd[ · {thou(trees)} ağac itki][ · {fmt(round2(Σ
value))} when > 0.004]»: «10 qeyd · 2 286 ₼», «2 qeyd · 281 ağac itki · 281 ₼».

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| month card | P:2027 | white, border `#e2e8f0`, radius 14, padding `14px 18px` | |
| head | P:2028-2031 | flex between, gap 10, wrap, mb 4; label 13.5px / 700 `#0f172a`; sum `tnum` 11.5px / 600 `#64748b` | |
| row | P:2033 | `agri-row`, flex start, gap 10, padding `10px 4px`, margin `0 -4px`, border-bottom `#f8fafc`, wrap, radius 8, pointer, title «Ətraflı bax — mənbə, dəyər, səbəb» | click → detail dialog (`openDet`, P:13768) |
| date | P:2034 | width 74 flex none; `tnum` 12px / 600 `#64748b`; time under it 10.5px `#b6c2d1` only when `timeStr` | «13.08.2026», «13:24»; no date → «—» |
| kind chip | P:2035, P:13761 | `padding:2px 9px;border-radius:6px;font-size:10.5px;font-weight:700;white-space:nowrap`, colours `_zyChipC` | `kind` |
| object | P:2036-2039 | `flex:1;min-width:200px`; obj 13px / 600 `#0f172a` line 1.4; second line 11.5px: `reasonMain` `#334155` / 600 + `subRest` `#94a3b8` | see below |
| quantity | P:2040 | `tnum` flex none, 12.5px / 700 `#dc2626`, min-width 64, right | `qtyStr` («280 ağac», «20 ədəd», '') |
| value | P:2041 | span (not a button) `tnum` min-width 84, right, 13px / 700 `#0f172a` | only when `valN > 0`: `fmt(valN)` |
| «₼ dəyər» | P:2042, P:13769 | `border:1px dashed #cbd5e1;background:#fff;border-radius:7px;padding:3px 10px;font-size:11px;font-weight:600;color:#64748b`, title «Ziyan dəyərini yazın (opsional)» | only when `valN` is 0, on tree and manual rows; opens the value dialog (stops the row click) |
| dash | P:2043 | «—» `#cbd5e1` | dead: `valDash:false` (P:13760) |
| × | P:2045-2047 | 24×24, border `#fecaca`, radius 7, icon `x` 12px `#dc2626`, title «Qeydi sil (surəti auditdə qalır)» | manual rows only (`canDel = !isTree`), every manual row including the auto ones of §7; opens the delete dialog (stops the row click) |

Second line (P:13763-13767): `reasonMain` = `reason` when not «—», else `descStr`. `subRest` parts: `descStr` (when not
already `reasonMain`), `who`, «{matSrcStr} yararsıza köçürülüb» (`matMoved`), «sayım fərqindən avto (stok sayımla
düzəlib)» (`sayim`), joined « · », with a leading « · » only when `reasonMain` is set. Live: «Mismar girdi · Tekeri
partladi · Elçin Şəfa» (Texnika, obj «Belarus MTZ-82 Trl-45»).

A value once written cannot be changed or removed from the list: the button shows only while there is no value.

## 7. Sources that write Ziyan rows

| source | P:line | row written |
|---|---|---|
| tree loss (Bağlar & Torpaq / Əkmələr loss dialog) | read P:13722 | not copied: `userLosses` is read live; value in `userLossMeta`; a moved loss (`L.moved`) drops out |
| manual add | P:13861-13873 | [[Finance Ziyan Dialogs Logic]] §2 |
| material stocktake shortage | P:14864-14866 | `cat 'Material'`, `sayim:true`, «Sayım əskiyi — {material} ({state label})», qty = shortfall, unit, value = FIFO value of the cut batches (null when unpriced), reason = the count reason, farm = active farm (or f1 in «Bütün bağlar»), date today |
| field / orphan material «ziyan yaz» (materials) | P:10247-10267 | `id 'zyOR…'`, `cat 'Material'`, «Kvartaldan yararsız — {name} («{loc}»)» or «Silinmiş cərgəyə istinad — {name} («{loc}»)», reason «yararsız» / «cərgə azaldılması», kvId only for the kvartal source, value = qty × batch price; no `matMoved` flag, so its detail says «Əl qeydi — stok toxunulmayıb» although the stock moved |
| orphan fix shortcut | P:10298 | opens the add dialog prefilled: `cat 'Material'`, desc «Silinmiş cərgəyə istinad — {name} düzəlişi», `matName`, unit |
| tara loss receipt | P:11688 | `cat 'Digər'`, «Tara itkisi — {qty} {unit} {type}[ ({place})]: {note}», value typed, reason = note |
| tara count shortage | P:11707 | `cat 'Digər'`, «Tara sayım əskiyi — {n} {unit} {type} ({place}): {note}» |
| lot close remainder (R-42) | P:12448-12450 | `id 'zyLT…'`, `auto:1`, `lotId`, `cat 'Məhsul'`, «Lot qalığı — {LT-n} {product} ({remainder})», qty kq, value = remainder × lot maya or null, reason «Lot yekunlaşdı — satılmamış qalıq»; removed again by lot reopen (P:12461-12464). Dialogs in the Finance Lots map |
| season closed without harvest (R-07d) | P:7311-7317 | `id 'zySZ-{seasonId}'`, `auto:1`, `cat 'Məhsul'`; removed by reopen (P:7324-7325); see [[Season Dialogs Logic]] §3-§4 |

Every one of these manual-store rows can be deleted with ×; deleting an `auto` lot / season row leaves the lot or season
untouched (reopen then finds nothing to remove).

## 8. Header, export, links

- Page title «Maliyyə» 22px; subtitle empty (no `titleMap.ziyan`, P:8678, P:16756).
- Header «İxrac» (P:274-276, `exHdrOn` for `maliyye`, P:17127): every role that sees the tab; → export drawer type
  `ziyan` (P:17129). Header «Yeni» (P:280-282): label = `actionMap.maliyye[ziyan]` missing → fallback «Yeni» (P:8684,
  P:16758); shown when `isCreateView` (P:16791: Sahib or Maliyyə permission 2); click → add dialog (P:16640).
- Export rows (P:14248), on `ziyanRowsF` (chip, search and dates apply): columns «Tarix · Kateqoriya · Nə itib · Təsvir ·
  Miqdar · Dəyər (₼) · Səbəb · Yazan · Mənbə»; value is the raw number with a dot («45.5») or ''; reason '' for «—»; Mənbə
  «ağac itkisi (D-11)» / «sayım fərqi» / matSrcStr / «əl qeydi». A role without money (`canSeeMoney`, P:7871) loses the
  «Dəyər (₼)» column (P:14231, P:14236). Drawer hint (P:14279) «Ziyan jurnalı (filtrə tabe) — {Quba Bağı (yuxarıda seçilmiş
  bağ) | bütün bağlar} · {rows} sətir. «İxrac et» faylı yükləyir.»; file `agri-ziyan-{today}.csv`, BOM, `;` (P:14280-14281).
  The drawer itself is generic (not mapped here).
- Gəlir chip «Ziyan — bu il: {fmt(Σ value)} · {n} qeyd · məlumat üçün — mənfəətə/mayaya daxil deyil · Ətraflı bax →»
  (P:1462-1463, P:13789-13790): shown when `_zyAll` has a row dated in the current calendar year (active farm scope); click
  → Ziyan tab. Dashboard card «Ziyan — {year}» (P:10976-10980) counts the same sources separately.

## 9. Roles

Maliyyə permission (P:7864-7878): Sahib 2; Mühasib 2 (default, and owner data `cfgRolePerms`); Baxış 1; Aqronom 0;
Operator 0 (owner data sets 0 too); Menecer is not a built-in role (only when created in `userRoles`, default 0). 0 → no
Maliyyə nav, no tab.

| role | header «Yeni» | «₼ dəyər», ×, row click, CSV | writes |
|---|---|---|---|
| Sahib, Mühasib (2) | shown | shown | pass |
| Baxış / any role with 1 | hidden; grey banner «Bu modulda rolunuz yalnız baxışdır — yazı düymələri gizlədilib. Dəyişiklik lazımdırsa Sahibə müraciət edin.» (P:285-287) | still shown (no role check in the Ziyan markup) | `persistUser` refuses (P:7580-7584): toast «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.», audit «rədd edildi»; the dialog still closes |
| Aqronom, Operator, Menecer (0) | - | - | - |

No Ziyan action is Sahib-only (`_isSahibUser`, P:10092, is not read here). The add save checks the period lock; value
and delete do not.

## Live checks
2026-11-06, `SHOOMLA_OWNER_DATA="…agri-data-2026-11-03.json" node scripts/parity/fin-b/ziyan.mjs proto 1280 roles` and
`… proto 390`, Sahib unless noted:
- Quba Bağı: cards «2 567 ₼ / dəyəri yazılmış 11/12 qeyd …», «281 ağac / 2 qeyd — …», «12 / 7 əl · 5 avto (ağac itkisi +
  sayım fərqi)»; chips «Hamısı · 12, Ağac itkisi · 2, Material · 3, Sayım fərqi · 3, Texnika · 1, İnfrastruktur · 1, Digər ·
  2» (active #16a34a); months «Avqust 2026 / 10 qeyd · 2 286 ₼», «İyul 2026 / 2 qeyd · 281 ağac itki · 281 ₼». «Bütün
  bağlar»: «3 818,50 ₼ / 14/18», «331 ağac / 4 qeyd», «18 / 10 əl · 8 avto», months Oktyabr, Avqust, İyul, May 2026.
- Grid 1280: 320 × 3 (`320px 320px 320px 0px 0px`), card 320 × 111; 390: one column 362, row 332 × 151 (wraps). Kind
  chip 10.5px / 700, radius 6; «₼ dəyər» 64 × 22 dashed #cbd5e1 11px / 600 #64748b; × 24 × 24 border #fecaca.
- Search «Parsinka» → 2 rows, cards « — SEÇİM» «1 750 ₼ / 2/2»; «ELÇİN» → «Filtrə uyğun qeyd yoxdur — «Təmizlə» ilə
  sıfırlayın.»; dates 2026-09-01 → 2026-08-01 → «Aralıq tərsdir», all 12 rows, labels « — SEÇİM»; 04.08 → 04.08 → 5 rows
  «2 220 ₼»; chip «Material» → 3 rows «396 ₼», same chip again → «Hamısı» active.
- Header: title «Maliyyə» 22px, no subtitle; buttons «İxrac», «Yeni». CSV → drawer type «Ziyan jurnalı (filtrə tabe)»,
  hint «Ziyan jurnalı (filtrə tabe) — Quba Bağı (yuxarıda seçilmiş bağ) · 12 sətir. «İxrac et» faylı yükləyir.»
- Roles: `test@agroshefa.az` (Mühasib): «İxrac», «Yeni», value save toast «Dəyər yazıldı». `qa-baxis@qa.az` (role «QA-S
  Baxış», Maliyyə 1): only «İxrac», banner shown, × and «₼ dəyər» shown, value save → toast «Rolunuz bu modulda YALNIZ
  BAXIR — dəyişiklik yazılmadı.», dialog closed, value not written.
- Not verified live: the built-in «Baxış» role (no such user in the owner data; a custom role with 1 was used), Menecer,
  Aqronom / Operator (nav hidden by code), the Gəlir chip and dashboard card, a `Tarixsiz` month, the CSV file content
  (no download), the lock toast (no farm has a lock date in the owner data), the «Kvartal/cərgə detalına keç» navigation.

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything»: the merged rows (tree losses + manual + auto sources) with kind, object
text, quantity text, value, source label, `canDelete`, the month groups with their sums, the three stat cards (value total,
valued / total count, tree total, manual / auto split), the chip counts, the «bu il» line (Gəlir, dashboard): AN-110
(`GET /v1/finance/write-offs` → `{stats, categories, months[]}`) and AN-100 for the Gəlir line; filters chip / q / from /
to go to the API (AN-110). Export: AN-115 (R-63, money column by role). Pure UI checks may stay: the «Aralıq tərsdir»
chip (from > to, then no date filter sent), «Təmizlə» visibility, showing «₼ dəyər» only when the row has no value.
