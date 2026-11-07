---
type: prototype
updated: 2026-11-06
tags: [prototype, materials, tara, logic-map]
---
# Materials Tara tab - prototype logic map

The exact logic of the «Tara» tab of «Materiallar & Anbar» (nav id `materiallar`, P:6991) in the canonical prototype
`sources/agri FMS.dc.html` (owner export 2026-10-26, repo copy 2026-10-29): the returnable-packaging ledger (N1, owner
12.08, per-farm types 24.09). Owner rule [[Working Rules]] «Prototype logic map» (2026-11-05): a slice reads this page,
not the prototype code; the live check stays. Every line names its P:line. Re-check the P:lines after a new owner export.
The eight Tara modals are on [[Materials Tara Modals Logic]].

Covered: markup P:2894-2907, P:3012-3159; logic P:11441-11615, P:11743-11816 (tab values); model P:7413-7462,
P:7687-7690; header P:271-282, P:8686, P:16647, P:16758, P:16791, P:17125-17129; roles P:7576-7581, P:7858,
P:7864-7878, P:8512-8513, P:8585-8588; links P:7465-7485, P:10019, P:12155, P:12602-12603, P:14739-14750,
P:16312-16315. Only referenced (other maps): the «Anbar» segment, header «İmport» / «İxrac» (they open the Anbar
import / export, `impAsk 'anb'`, `exType 'anbar'`), the Gəlir drawer tara lines (P:5883-5915, P:15561-15725), the
shipment card tara row (P:12468-12504, P:16216), the catalogue «similar to a tara type» check (P:16431, P:16898).

## 1. Model (P:7413-7462)

A **location** is a code: `f:<farmId>` (an orchard store) or `p:<party name>` (a customer / supplier holding our tara).
A **receipt** (`userTaraMoves` row) is `{id 'TA-NNN', kind, typeId, typeIdTo?, qty, total?, date ISO, from, to,
depozit|null, note, ret?, ilkin?, who, when}`. Receipts are never edited or deleted (P:3106); a correction is a
reverse receipt. A **type** (`userTaraTypes` row) is `{id, name, unit, price|null, note, life, off?, farm}` and belongs
to ONE farm (P:7685); the same name in another farm is another type.

Balances are derived, never stored (`taraCalc`, P:7420-7458, memoised). Receipts are sorted by date, then id
(numeric), then each kind applies:

| kind | label (`_tkLbl` P:11484) | colour (`_tkCol` P:11485) | effect on `bal[loc][type]` (P:7438-7456) |
|---|---|---|---|
| `alis` | Alış | #0369a1 | `to` + qty (from is null) |
| `gonder` | Göndərmə | #b45309 | `from` − qty, `to` (party) + qty; batch pushed at the party |
| `qayit` | Qayıtma | #15803d | party `from` − qty (oldest batches first), farm `to` + qty |
| `satis` | Satışla çıxış | #b45309 | only `from` − qty: ownership passes to the buyer, the party balance does NOT grow, no «qayıtmır» signal (P:7444-7447) |
| `qaldi` | Onlarda qaldı | #7c3aed | party `from` − qty (`to` null) |
| `itki` | İtki | #dc2626 | `from` − qty |
| `kocur` | Köçürmə (journal «Qaytarma» when `ret`) | #0369a1 | farm `from` − qty on `typeId`, farm `to` + qty on `typeIdTo` (the receiving farm's own type) |
| `sayim` | Sayım | #475569 | `qty` is the SIGNED difference, `total` the counted figure; `from` + qty |

Side ledgers built in the same pass: `own['p:X'][farm][type]` (which farm owns the tara a party holds; a party
location taking tara back consumes the receiving farm's share first, then others; a shortfall goes negative on
`pref` / last farm / first / `f1`, P:7431-7433), `depOwn[X][farm]` and `dep[X]` (open deposit: + on a send to the
party, − on a return from it, P:7453-7455), `lastOut[X]` and `lastOutT[X|type]` (date of the last send),
`batchesF[X|type|farm]` (FIFO batches `{date, qty}` per owner farm; a return / negative count consumes the oldest,
P:7436), `seq` = 1 + highest numeric `TA-` id (P:7457). A count at a party with q > 0 goes to the farm with the
largest share (P:7441).

Party names pass through the party alias map (`_tpA`, P:7422) when one exists. Type rows with a broken `unit`
(object or «[object …]» text) read «ədəd» (P:7421).

## 2. Helpers

| name | P:line | exact effect |
|---|---|---|
| `taraLocLbl(loc)` | P:7416 | empty → «—»; `f:` → farm label (or the raw id); `p:` → the party name |
| `_tnum(v)` | P:7418 | `_pnum` that keeps the sign (a count difference is signed); NaN → 0 |
| `nn(v)` | P:8382 | `_pnum`, but ≤ 0 or NaN → 0 (so «-3» reads 0) |
| `_pnum(v)` | P:8379-8381 | number as is; text: drops thousands spaces, takes the leading `[-+]?[\d.,]+`, last `,`/`.` is the decimal mark; «1,5» → 1.5 |
| `taraBalOf(loc, type)` | P:7419 | the PHYSICAL balance of a location (all owner farms) |
| `_tBalS(loc, type)` | P:11453 | farm location: `taraBalOf`; party: the sum of `own` shares of the farms in scope (`farmMatch`), rounded to 0.01 |
| `_tDepS(name)` | P:11454 | open deposit of a party, own shares of in-scope farms |
| `_tSrc(loc, type?)` | P:11455 | only in «Bütün bağlar» and for a party: «{farm labels joined «, »}-dan» of the farms owning > 0 there |
| `_taraBatchesOf(TC, name, type)` | P:7460-7462 | batches of the in-scope owner farms with qty > 0, oldest first |
| `taraTypesFor(fid)` | P:7687-7689 | fid set → types of that farm (and farm-less legacy types); no fid → types of in-scope farms, and in «Bütün bağlar» each gets `_fl` = farm label |
| `taraTypeOfName(fid, name)` | P:7690 | the type of farm fid with the same trimmed, lower-case name |
| `_ttOf(id)` | P:11446-11447 | the type in the active farm's list, else any type with that id |
| `_locFarm(...locs)` | P:11448 | the farm of the first `f:` location given, else the active farm (`_tF`) |
| `_ttNeedF()` | P:11449 | no active farm («Bütün bağlar») → toast «Əvvəl bağ seçin — tara növləri bağa məxsusdur («Bütün bağlar» yalnız baxışdır).» and true |
| `_tAud(action, diff)` | P:11456 | audit row `{who, module 'Materiallar & Anbar', action, diff, when}` prepended |
| `_taraParties` | P:11457-11461 | migrated data (`userPartyMig`, owner data = 1): registry «Müştəri» + «Təchizatçı» of the active farm; else base customers + suppliers (not deleted / off) + `userRegParties`; unique, sorted `localeCompare('az')` |
| `_cfgTaraDaysN` | P:11462 | `cfgTaraDays` (default «30», P:6963), a positive number else 30 |
| `_actFarmLoc` | P:11463 | `f:` + active farm, or the first farm in «Bütün bağlar» |
| `fmt(n)` / `dmy(iso)` | P:8338 / P:8210 | money «1 143 ₼» (no-break space, decimal comma only with qepik), date «DD.MM.YYYY» |
| quantities | everywhere | plain JS numbers: no grouping, decimal POINT («1000 ədəd», «-533.5») |

## 3. State (init P:6954, P:6963, P:6971)

| field | default | written by |
|---|---|---|
| `matTab` | 'anbar' (anything but 'tara' reads 'anbar', P:11442) | segment, alert, amortisation row, `tcwGo` |
| `activeFarm` | 'f1' | farm switcher (P:176-189); 'all' = «Bütün bağlar» |
| `userTaraTypes`, `userTaraMoves` | [] (persisted) | type / receipt / count saves |
| `cfgTaraDays` | '30' (persisted, P:8447) | Tənzimləmələr «Kənar tara xəbərdarlığı (gün)» (P:10019) |
| `taraMatQ`, `taraMatT` | undefined → '' | balance search / type filter |
| `taraQ`, `taraFK`, `taraFT`, `taraD1`, `taraD2` | undefined → '' | journal filters |
| `taraLim` | undefined → 30 (`nn(...)||30`, P:11584) | «Daha çox göstər» (+30), «Filtri təmizlə» (30) |
| `taraTypeWhere`, `taraLocDet`, `taraDet` | undefined | row clicks (modals) |
| `taraTypeAsk`/`taraTypeForm`, `taraMoveAsk`/`tmForm`, `taraCountAsk`/`tcForm`, `taraDelAsk`, `taraCancelWarn`, `pendingTaraMove` | null | modals (see [[Materials Tara Modals Logic]]) |

None of the filters is reset when the farm changes or when the tab is left.

## 4. Roles and farm scope

| rule | P:line | effect |
|---|---|---|
| permission | P:7864-7869, P:7878 | default per role for `materiallar`: Sahib 2 (full); «Operator (briqadir)» 2; Mühasib 1 (view); Baxış 1; Aqronom 0 (no nav); others 0. `cfgRolePerms` overrides (owner data: Operator 1, Mühasib 0) |
| known roles | P:7858 | Sahib, Operator (briqadir), Aqronom, Baxış + `userRoles` names (owner data: Mühasib, QA-Rol, QA-S Baxış). A role not in the list (e.g. «Menecer», P:7060) is treated as full access (`!_roleKnown`, P:8587) |
| `_cwCur` = `matCanWrite` | P:8588, P:17022 | write permission on the current view (Sahib, unknown role, or perm ≥ 2) |
| write gate | P:7576-7581 | every save goes through `persistUser`: a known non-Sahib role with perm 1 gets toast «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.» and nothing is written |
| money | — | the Tara tab shows prices, values and deposits to every role that sees it; `canSeeMoney` (P:7871) gates only the header «İmport» |
| farm scope | P:8364 | `farmMatch(f)`: «Bütün bağlar» → all, else equal to the active farm. Type create / edit / toggle / delete need a farm (`_ttNeedF`) |

## 5. Segment and header (markup P:2897-2906, P:271-282)

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| row | P:2897 | flex, centre, gap 10, wrap, margin-bottom 14 | segment, spacer, Tara actions |
| segment box | P:2898 | inline-flex, border 1 #e2e8f0, radius 10, overflow hidden, #fff | |
| «Anbar» / «Tara» | P:2899-2900, P:11443 | `_mtSeg`: no border, padding 8px 16px, 12.5px / 700; on #16a34a / #fff, off #fff / #64748b | `set({matTab})` (P:11746) |
| «Sayım» | P:2904 | only on Tara ∧ `matCanWrite`; inline-flex gap 6, border 1 #e2e8f0, #fff, radius 9, padding 9px 14px, 12.5px / 600 #15803d, icon `clipboard-check` 14 | `taraOpenCount` (P:11614) |
| «Tara növü» | P:2905 | same, #334155, icon `plus` 14 | `taraOpenType` (P:11611) |
| header primary | P:281, P:8686, P:16758 | `pagePrimaryBtn` (P:8579): #16a34a, 13px / 600, padding 8px 14px (390: 10px 14px, flex 2) | label «Yeni tara qəbzi» on Tara; shown when `isCreateView` (P:16791): write permission ∧ not Operator; click → `taraOpenMove` (P:16647) |
| «İmport» / «İxrac» | P:271-276, P:17125-17129 | outline buttons | still shown on Tara; open the Anbar import / export (other map) |

Openers: `taraOpenMove` and `taraOpenCount` with no ACTIVE type of the current list → toast «Əvvəl tara növü əlavə
edin — «+ Tara növü».» and nothing opens (P:11612, P:11614). `taraOpenType` in «Bütün bağlar» → the `_ttNeedF`
toast. In «Bütün bağlar» the active list holds every in-scope farm's types, so the receipt / count can open there.

## 6. Intro and empty state (P:3014-3020)

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| intro | P:3014 | 11.5px #94a3b8, margin-bottom 12 | «Hərəkət yalnız qəbzlə («Yeni tara qəbzi» — yuxarı sağda) — düzəliş əks qəbzdir; sayımda cəmi yazırsınız, fərqi sistem tapır.» |
| empty card | P:3015-3019 | `taraLocEmpty` = no balance block; #fff, border 1 DASHED #cbd5e1, radius 14, padding 26, centre, margin-bottom 16 | title 13.5px / 600 #334155 «Hələ tara balansı yoxdur»; text 12px #64748b line 1.5, margin-top 5 «Əvvəl «+ Tara növü» ilə növləri reyestrdən əlavə edin (bim, yeşik, palet…), sonra «Yeni qəbz» → Alış ilə başlanğıc sayı yazın.» |

## 7. «Bağlararası köçürmə» (markup P:3021-3047, logic P:11469-11479)

Shown when the in-list or the out-list has a row. Card #fff, border 1 #e2e8f0, radius 14, overflow hidden, margin-bottom
16; head padding 13px 18px, border-bottom 1 #f1f5f9, icon `arrow-left-right` 16 #0369a1, title 14px / 700 #0f172a
«Bağlararası köçürmə», sub 11px #94a3b8 «netto: geri köçürmə avtomatik qaytarma sayılır».

Net per pair (P:11471-11474): every `kocur` with both ends `f:` and different farms adds +qty in the direction
lower-farm-id → higher-farm-id (string compare) and −qty the other way, keyed on (farm, type, farm, type). |net| ≤
0.004 drops; net > 0 → the lower farm owns tara held by the higher one; < 0 the reverse. A transfer back is therefore
an automatic return.

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| in heading | P:3028 | padding 10px 18px 4px, 10.5px / 700, letter-spacing .06em, #64748b | «BAŞQA BAĞDAN KÖÇÜRÜLÜB — BİZDƏDİR»; rows where holder = active farm (all farms: holder in scope) |
| in row | P:3030-3033 | flex wrap gap 10, padding 10px 18px, border-top #f8fafc; name 13px / 600; sub 11.5px #64748b; qty `tnum` 13px / 700 #0369a1 | name of the holder's type; «{owner label}-dan köçürülüb»; «{net} {unit of holder type}» |
| «Qaytar» | P:3033 | min-height 44, border 1 #bae6fd, #f0f9ff, #0369a1, radius 9, padding 8px 14px, 12.5px / 700 | only with an active farm and `qR = max(0, min(net, holder's physical balance of that type)) > 0.004`; opens the receipt as `kocur` prefilled `{typeId: holder type, typeIdTo: owner type, ret:1, qty: String(qR), date today, from holder, to owner, note «Qaytarma — {owner}-dan köçürülmüş tara»}` (P:11478) |
| out heading | P:3038 | as in heading | «BİZİM TARA BAŞQA BAĞDADIR»; rows where owner = active farm; none in «Bütün bağlar» |
| out row | P:3040-3042 | no wrap; qty #b45309 | name of the owner's type; «{holder label}-a köçürülüb»; «{net} {unit}» |

The suffixes are literal: «Quba Bağı-a köçürülüb», «Test-dan köçürülüb» (no vowel harmony).

## 8. «Balans — kimdə nə var» (markup P:3048-3072, logic P:11513-11574)

Shown when `_matTypesL` is not empty (`taraMatHas`); otherwise the empty card of §6 shows instead.

- `_locsWithStock` (P:11513): balance locations with a non-zero figure (party: own share of in-scope farms for any
  listed type; farm: any type). `_matLocs` (P:11527): in-scope farm locations by label, then parties by label.
- `_matTypesL` (P:11531): types of the current list with a non-zero figure at any of those locations.
- `_locTot(l)` (P:11533): sum over `_matTypesL` of `_tBalS`, 0.01.
- Row order (P:11536-11538): farm rows by label (`localeCompare 'az'`), then party rows by `_locTot` descending.

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| head | P:3050-3052 | flex wrap gap 10; icon `warehouse` 16 #15803d; title 14px / 700 nowrap; sub 11px #94a3b8; text block `flex:1 1 190px; min-width:190px` | «Balans — kimdə nə var» / «yer sətrinə klik → ətraflı + qaytarma» |
| sum pill | P:3053, P:11572-11574 | `tnum` 11px / 700 #15803d on #f0fdf4, border #bbf7d0, radius 999, padding 4px 11px | «Bizdə {farm rows total} · Kənarda {party rows total}[ — {n} tərəfdə]»; NOT narrowed by the search or the type filter |
| type filter | P:3054-3056, P:11571 | select, border #e2e8f0, radius 8, padding 7px 9px, 12px #334155, max-width 170 | «Növ — hamısı» + `_matTypesL` names; `taraMatT` |
| place search | P:3057 | input width 140, radius 8, padding 7px 10px, 12px, placeholder «yer axtar…» | `taraMatQ`, applied on change: label lower-case contains the trimmed lower-case text (P:11534, P:11538) |
| no match | P:3059-3061 | padding 20, centre, 12.5px #64748b | «Axtarışa/filtrə uyğun yer tapılmadı.» |
| row | P:3063, P:11567 | flex centre gap 10, padding 11px 18px, border-top #f1f5f9, pointer, `title` «Klik — ətraflı»; warn → background #fffdf5 | click → `taraLocDet = loc` (location modal) |
| name | P:3064 | 13px / 700 #0f172a, ellipsis | `taraLocLbl` |
| tag | P:3065, P:11564 | radius 999, padding 1px 8px, 9.5px / 700; bağ #dcfce7 / #15803d, tərəf #fef3c7 / #b45309 | «bağ» / «tərəf» |
| sub | P:3066, P:11546-11549, P:11565 | 10px / 700, warn #b45309 else #94a3b8 | party only: «[{farms}-dan · ]{N gündür kənarda | bu gün gedib}[ (ən köhnəsi)][ · açıq depozit {fmt}]» |
| right | P:3068, P:11562 | `tnum` 13px / 700 #0f172a | type filter set: «{qty} {unit}»; else «{_locTot} ədəd · {n} növ» (the word «ədəd» is literal for every unit) |

Days (P:11542-11548): per type with q > 0.004 the age of the oldest in-scope batch, else of `lastOutT[name|type]`,
else `lastOut[name]`; age = whole days between that date and today (local midnight), negative → none. The row shows
the largest; « (ən köhnəsi)» when more than one type has an age. Warn = largest age > `_cfgTaraDaysN` (strictly
greater: 30 days is no warning, 31 is).

A dead block computes the older location cards (`taraLocCards`, P:11511-11525, with a «backGo»); it is not rendered.

## 9. «Tara növləri» table (markup P:3073-3102, logic P:11486-11493)

Always shown. Head as §8, icon `box` 16 #0369a1; title «Tara növləri » + span #0369a1 `taraFarmLbl` (P:11810) «· {farm
label}» or «· bütün bağlar»; sub «Hər bağın öz növü və qiyməti — qiymət itki/maya hesabına gedir».

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| empty | P:3078-3080 | padding 20, centre, 12.5px #64748b | «Növ yoxdur — «+ Tara növü» ilə əlavə edin (məs. bim, yeşik, palet).» (above the column header, which stays) |
| column header | P:3081-3087 | padding 8px 18px, #f8fafc, 10px / 700 #94a3b8, letter-spacing .04em | «AD» flex 1; «SAYI» 120 right; «QİYMƏT» 100 right; spacers 20 and 148 |
| row | P:3089, P:11488 | flex centre gap 12, padding 12px 18px, border-top #f1f5f9, pointer, `title` «Harada nə qədər — klik»; off type opacity .55 | click → `taraTypeWhere = id` («harada nə qədər» modal) |
| name | P:3090 | 13.5px / 600, min-width 140, ellipsis | name; «Bütün bağlar»: «{name} · {farm label}» |
| SAYI | P:3091 | 120 wide column right; `tnum` 13px / 700; sub 10.5px / 600 #64748b nowrap | «{in + out} {unit}» / «bağda {in} · kənarda {out}»: in = farm balances of in-scope farms (P:11481), out = own shares at parties (P:11482) |
| QİYMƏT | P:3092 | `tnum` 12.5px / 600 #475569, 100 right | `fmt(price)` or «—» |
| active toggle | P:3095, P:11489 | write roles; radius 999, padding 4px 11px, 11px / 700; on: border #bbf7d0 #15803d (background resolves #fff: the later `background:#fff` wins), off: border #e2e8f0 #94a3b8 | «Aktiv» / «Deaktiv»; stops the row click; `_ttNeedF`; flips `off`, audit «aktivləşdirildi | deaktiv edildi» «tara növü: {name}», toast «{name} aktivləşdi» / «{name} deaktiv edildi» (P:11491) |
| edit | P:3096 | border #e2e8f0, radius 8, padding 5px 8px, icon `pencil` 13 #475569, `title` «Redaktə» | stops the row click; `_ttNeedF`; opens the type form in edit (P:11492) |
| delete | P:3097 | border #fecaca, icon `trash-2` 13 #dc2626, `title` «Sil (yalnız qəbzsiz növ)» | stops the row click; `_ttNeedF`; a type used by any receipt (`typeId` or `typeIdTo`) → toast «Bu növdə qəbzlər var — silinmir; deaktiv edin.»; else the delete modal (P:11493) |
| read-only label | P:3099 | roles without write: 11.5px / 600 #64748b, padding 4px 11px | «Aktiv» / «Deaktiv» as text |

Order = `userTaraTypes` order. An off type stays in the table, the journal type filter and the balances, and leaves
every type picker of the receipt / count forms (`taraTypesOn`).

## 10. «Qəbz jurnalı» (markup P:3103-3158, logic P:11575-11589)

Head as §8, icon `receipt` 16 #16a34a; «Qəbz jurnalı» / «Silinmir — düzəliş əks qəbzlə (kağız-dəftər prinsipi)»;
right `tnum` 11px / 700 #94a3b8 «{rows shown} / {ALL receipts of every farm} qəbz» (P:11757).

Rows (P:11577-11582): `TC.moves` reversed (newest date first; same date → higher id first), then:
1. active farm (not «Bütün bağlar»): a receipt with a farm location must have the active farm on one side; a receipt
   with no farm location (a count at a party) shows in every farm;
2. kind `taraFK` = `m.kind` (the «Qaytarma» rows are kind `kocur`);
3. type `taraFT` = `typeId` or `typeIdTo`;
4. `taraD1` ≤ date ≤ `taraD2` (ISO text compare, inclusive; a reversed range gives no rows);
5. search: the trimmed lower-case `taraQ` inside «{id} {type name} {kind label} {note} {from label} {to label}»
   lower-cased (the kind label, never «Qaytarma»).
Then the first `taraLim` rows.

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| filter bar | P:3109 | flex wrap gap 8, padding 10px 18px, border-bottom #f1f5f9, #fafbfc | |
| search | P:3110 | flex 1, min 170, max 320, radius 8, padding 8px 11px, 12.5px; placeholder «axtar: №, növ, tərəf, qeyd…» | `taraQ` on change |
| kind | P:3111-3113, P:11760 | select radius 8, padding 8px 10px, 12px #334155 | «Növ — hamısı», Alış, Satışla çıxış, Göndərmə, Qayıtma, Onlarda qaldı, İtki, Köçürmə, Sayım |
| type | P:3114-3116, P:11762 | same | «Tara — hamısı» + every type of the current list (off included; «Bütün bağlar» lists same names once per farm, without the farm suffix) |
| dates | P:3117-3119 | `type=date` `agri-dinp`, padding 7px 9px, 12px; separator «—» 11px #94a3b8 | `taraD1`, `taraD2`; no min / max |
| «Filtri təmizlə» | P:3120-3122, P:11765 | only when any of the five is set; border #fde68a, #fffbeb, #b45309, radius 8, padding 7px 11px, 11.5px / 700, icon `x` 12 | clears the five and `taraLim` = 30 |
| empty | P:3124-3126, P:11756 | padding 20, centre, 12.5px #64748b, ABOVE the table (the header row stays) | no receipts at all «Qəbz yoxdur.»; else «Filtrə uyğun qəbz tapılmadı.» |
| table | P:3127 | wrapper `overflow-x:auto`; `table-layout:fixed; min-width:880px` | 390: 880 inside a 360 wrapper, horizontal scroll |
| th | P:3129-3136 | #f8fafc, 10.5px / 700 #94a3b8, letter-spacing .04em, padding 9px 8px (first 9px 8px 9px 18px, last 9px 18px 9px 8px) | SƏNƏD 76 · TARİX 88 · QƏBZ NÖVÜ 118 · TARA 100 · SAY 120 right · HARADAN → HARA auto · DEPOZİT 74 right · QEYD 150 |
| row | P:3140 | `agri-row` (hover #f8fafc), border-top #f8fafc, pointer, `title` «Klik — ətraflı» | click → `taraDet = id` (receipt detail) |
| SƏNƏD | P:3141 | `tnum` 11.5px / 700 #64748b nowrap | id |
| TARİX | P:3142 | `tnum` 11.5px #94a3b8 | `dmy(date)` |
| QƏBZ NÖVÜ | P:3143, P:11586 | chip radius 999, padding 3px 10px, 10.5px / 700, #f8fafc, border #e2e8f0, colour `_tkCol[kind]` | «Qaytarma» when `ret`, else the kind label |
| TARA | P:3144 | 12.5px / 600 #0f172a, ellipsis | `_ttOf(typeId).name` or «—» |
| SAY | P:3145, P:11587 | `tnum` 12.5px / 700 right nowrap | count: «{total} ({+delta | delta})» e.g. «480 (-20)», «5 (+5)»; else «{qty} {unit}» |
| HARADAN → HARA | P:3146 | 11.5px #64748b, ellipsis | «{from label or —} → {to label or —}» |
| DEPOZİT | P:3147 | `tnum` 11.5px / 700 #7c3aed right | `fmt(depozit)` when > 0.004, else «—» |
| QEYD | P:3148 | 11px #94a3b8, ellipsis, `title` = note | note |
| more | P:3153-3157, P:11766 | when filtered rows > limit; centre, border-top #f1f5f9; button border #e2e8f0, radius 9, padding 9px 18px, 12.5px / 700 #15803d | «Daha çox göstər ({rest} qalır)»; +30 |

## 11. Links from other screens

| where | P:line | exact effect |
|---|---|---|
| alert «qayıtmır» | P:14739-14750 | per party: in-scope own total > 0.004 and the oldest age over all its types (batches, else `lastOutT`, `lastOut`) > `cfgTaraDays` → alert group «Anbar», amber, icon `package`, «{party} — tara {days} gündür kənarda», detail «{q name, …} — qaytarma və ya «onlarda qaldı» qəbzi yazın»; click → `view materiallar, matTab tara` |
| setting | P:10019 | «Kənar tara xəbərdarlığı (gün)» — «Tərəfə göndərilən tara bu qədər gündən çox qayıtmayanda Xəbərdarlıqlarda siqnal yanır.» default 30 |
| amortisation | P:7465-7485 | batches from `alis` and positive counts (start = date) at the type's price; `itki`, `satis`, `qaldi` and negative counts take FIFO; `kocur` moves the batch (start kept) to the receiving farm's type; for every past month up to `life` (default 5, min 1) years: qty held on the 15th × price ÷ (life × 12); only types with price > 0 |
| Maya | P:12155, P:12602-12603 | the amortisation is a farm-level pool cost; Maya row «Tara amortizasiyası — {name} · {YYYY-MM}», id `TAM-YYYY-MM`, explain «{qty} {unit} × {price} ₼ ÷ ({life} il × 12 ay) = {fmt} / ay»; «Tam qeydə bax» → Tara tab |
| finance cancel | P:16312-16315 | cancelling a money record whose note holds «TA-NNN» opens «Say balansı köhnə qaldı» (modals page §8) |
| Gəlir drawer | P:15561-15725 | sale with returnable tara writes `gonder` / `satis` receipts «Satış yükü ilə — {GS} [· qayıtmır]» and an auto «Qablaşdırma» cost; saves a pending «qaldı» receipt (finance map) |
| legacy migration | P:7704-7745 | farm-less types split per farm on load; n-a for the app (the backend starts empty) |

## Live checks
2026-11-06, `SHOOMLA_OWNER_DATA=… node scripts/parity/mat/tara-tab.mjs proto 1280` and `… proto 390`, owner export
`agri-data-2026-11-03.json` (15 types, 32 receipts TA-001..TA-033), Sahib, today 06.11.2026:
- Quba Bağı: segment Anbar #fff / #64748b, Tara #16a34a / #fff, 12.5px / 700, padding 8px 16px; «Sayım» #15803d and
  «Tara növü» #334155 12.5px / 600 padding 9px 14px; header «İmport», «İxrac», «Yeni tara qəbzi» (#16a34a, 143 × 34).
- Inter-farm: in «Bim · Test-dan köçürülüb · 55 ədəd · Qaytar», out «Plastik yeşik · Test-a köçürülüb · 10 ədəd».
- Balance: «Bizdə 556 · Kənarda 54 — 3 tərəfdə»; rows «Quba Bağı · bağ · 556 ədəd · 3 növ», «Fermer dostu · tərəf · 85
  gündür kənarda (ən köhnəsi) · açıq depozit 40 ₼ · 29 ədəd · 2 növ» (background rgb(255,253,245)), «Bakı Marketləri
  ASC … 20 ədəd · 1 növ», «Yara Azerbaijan … 5 ədəd · 1 növ». Search «bakı» → one row; «zzz» → «Axtarışa/filtrə uyğun
  yer tapılmadı.»; type filter Plastik yeşik → «20 ədəd», «25 ədəd», «20 ədəd», sum unchanged.
- Types: «Plastik yeşik 65 ədəd · bağda 20 · kənarda 45 · 3 ₼», «Taxta palet 10 · 1 · 9 · 15 ₼», «Bim 535 · 535 · 0 · 1
  ₼», «dwadsaw 0 · 0 · 0 · 350 ₼», each «Aktiv» + edit + delete.
- Journal: «23 / 32 qəbz», first «TA-028 · 24.09.2026 · Köçürmə · Bim · 5 ədəd · Test → Quba Bağı · —»; «TA-011 … Sayım
  … 480 (-20) · Quba Bağı → —»; chips Köçürmə / Qaytarma / Alış rgb(3,105,161), Satışla çıxış / Göndərmə rgb(180,83,9),
  Sayım rgb(71,85,105), İtki rgb(220,38,38), Qayıtma rgb(21,128,61); deposit cell «100 ₼» / «60 ₼» rgb(124,58,237).
  Search «TA-01» → 7 rows «7 / 32 qəbz»; «fermer» → TA-014, 013, 008, 007; «zzz» → «0 / 32 qəbz» + «Filtrə uyğun qəbz
  tapılmadı.»; kind Sayım → TA-011 only; from 2026-09-01 → the 8 rows of 24.09; reversed range 09-01..08-01 → none;
  «Filtri təmizlə» clears the search.
- Test: in «Plastik yeşik · Quba Bağı-dan köçürülüb · 10 ədəd · Qaytar», out «Bim · Quba Bağı-a köçürülüb · 55 ədəd»;
  «Bizdə 45 · Kənarda 0»; journal «10 / 32 qəbz».
- Şamaxı Bağı (one type, no receipts): empty card «Hələ tara balansı yoxdur …» (dashed rgb(203,213,225)), types «dwadsaw
  0 ədəd», journal «0 / 32 qəbz» + «Filtrə uyğun qəbz tapılmadı.» (not «Qəbz yoxdur.»).
- qa-bağ (no types): empty card, «Növ yoxdur — …», «Sayım» and «Yeni tara qəbzi» → toast «Əvvəl tara növü əlavə edin —
  «+ Tara növü».» (error icon «!»), nothing opens.
- Bütün bağlar: inter-farm in-list only, no «Qaytar»; «Bizdə 1856 · Kənarda 169 — 5 tərəfdə», party subs «Quba Bağı-dan
  · 85 gündür kənarda …», «QA-Bağ-dan · 114 gündür kənarda»; types «Plastik yeşik · Quba Bağı», «Plastik yeşik · Test»
  …; journal «30 / 32 qəbz» + «Daha çox göstər (2 qalır)» → «32 / 32 qəbz», button gone; «Tara növü» and the row
  «Aktiv» → toast «Əvvəl bağ seçin — tara növləri bağa məxsusdur («Bütün bağlar» yalnız baxışdır).», no modal.
- 390: view 362 wide; header buttons wrap (primary 166 × 36, padding 10px 14px); journal table 880 in a 360 scroll
  wrapper; type rows 360 wide with scrollWidth 584 (the fixed 120 + 100 + 20 + buttons columns are clipped by the card's
  `overflow:hidden`: the toggle and icons sit outside the visible card).
- Roles, 2026-11-07, `scripts/parity/mat/tara-roles.mjs proto 1280` (QA logins, farm QA-SEZON): Operator (perm 1 in
  the owner data) and Baxış see the read-only banner «Bu modulda rolunuz yalnız baxışdır — …», no «Sayım», no «Tara
  növü», no «Yeni tara qəbzi», no type row buttons; the balance list and the types table with its «QİYMƏT» column show for both
  (Operator has no money right; the price cells were not read); Baxış also gets «İmport» (money right), Operator only «İxrac».
- Not verified live: the view-only toast (P:7581, the write buttons are hidden); the alert in Xəbərdarlıqlar; the
  amortisation rows in Maya; a party count shown in every farm's journal; negative own shares.

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything» (AN-90 tara, `docs/API_NEEDS.md`): balances per location × type (physical
and per owner farm), the inter-farm net list with the returnable quantity, the balance list rows with totals, the
«Bizdə / Kənarda» sums, batch ages, the «qayıtmır» flag against `cfgTaraDays`, open deposits, type totals «bağda /
kənarda», the receipt journal (farm filter, kind / type / date / text filters, paging and the «x / y qəbz» counter),
the receipt numbers `TA-NNN`, the «has receipts» flag that blocks a type delete, and the amortisation (Maya). The
alert list is AN-90 too (new need inside it: the alert rows). Pure UI state may stay in the app: the segment, the
search texts and selected filters, the open row / modal.
