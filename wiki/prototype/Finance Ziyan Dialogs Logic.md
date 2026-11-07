---
type: prototype
updated: 2026-11-06
tags: [prototype, finance, ziyan, logic-map]
---
# Finance Ziyan dialogs - prototype logic map

The exact logic of the four Ziyan journal dialogs in the canonical prototype `sources/agri FMS.dc.html` (owner export
2026-10-26, repo copy 2026-10-29): record detail (`zyDet`), «Ziyan qeydi» add (`zyAsk`), «İtkinin ₼ dəyəri» value
(`zyValAsk`) and «Silinsin?» delete (`zyDelId`). The tab, rows and sources are in [[Finance Ziyan Logic]]. Owner rule
[[Working Rules]] «Prototype logic map» (2026-11-05): a slice reads this page, not the prototype code; the live check
stays. Every line names its P:line. Re-check the P:lines after a new owner export.

Covered: markup P:6614-6636, P:6713-6817; logic P:13791-13798, P:13803-13889, pickers P:16194, P:16199, `mkSel`
P:7767-7781, bindings P:16913-16921, modal CSS P:36-40, P:56-59.

## 0. Shared modal frame

- Overlay `position:fixed;inset:0;background:rgba(15,23,42,.44)`, centred, padding 20; z-index 71 (detail, value,
  delete) or 70 (add). The overlay has no click handler and there is no Escape handler: a click outside or Escape keeps
  every dialog open (live). The card stops click propagation (`stop`).
- Card `.agri-modal-card` white, radius 16, `width:100%`, inline padding 22, `animation:agriFade .18s`. Global CSS
  (P:36-40): top / bottom padding 0 with 16px white borders, first child sticky on top and last child sticky at the bottom
  (header and buttons stay while the middle scrolls). From 960px (P:56-59): padding `0 34px`, borders 26px, and a card
  with five or more direct children grows to `min(880px,92vw)`. So at 1280 the add dialog is 880 wide and the delete
  dialog is 380 without its warning but 880 with it (live); below 960 every card is `100%` of the viewport minus 40.
- Buttons: secondary «İmtina» `border:1px solid #e2e8f0;background:#fff;border-radius:9px;padding:10px 18px;
  font-size:14px;font-weight:600;color:#334155`; primary the same size, `#16a34a` white (delete: `#dc2626`).

## 1. Detail «Ziyan qeydi — detal» (markup P:6614-6636, logic P:13768, P:13791-13798)

Opened by a click on any row (`openDet`, P:13768) with a snapshot `zyDet = {lossId, dateStr, timeStr, kind, obj, descStr,
qtyStr, valHas, valStr, reason, who, isTree, sayim, matMoved, matSrcStr, kvId, rowA}`.

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| card | P:6617 | `max-width:440px` | 440 × 475 at 1280 |
| icon | P:6619 | 38×38 radius 10 `#f1f5f9`, `file-search` 18px `#475569` | |
| title | P:6620 | 16px / 700; sub 11.5px `#94a3b8` | «Ziyan qeydi — detal»; sub = `kind` |
| rows | P:6623-6628 | flex gap 12, padding `7px 0`, border-bottom `#f8fafc`; key width 96, 11px / 700 `#94a3b8`, uppercase, letter-spacing .02em; value 13px / 500 `#0f172a` line 1.5 | list below |
| «Kvartal/cərgə detalına keç» | P:6631 | only when `kvId`; `border:1px solid #bbf7d0;background:#f0fdf4;border-radius:9px;padding:10px 16px;font-size:13px;font-weight:600;color:#15803d`, icon `map-pin` 14px | `zyDetGo` P:13794: `view:'fermalar'`, `landSel:{kvartal:kvId, row:rowA (tree rows) or undefined}`, closes |
| «Bağla» | P:6632 | primary green | `zyDet:null` |

Rows `zyDetRows` (P:13795-13797), in order; values are strings, `null` → «—»:
1. «Tarix» `{dmy}[ · saat {HH:MM}]` («13.08.2026 · saat 13:24»; no date «—»).
2. «Kateqoriya» = kind. 3. «Nə itib / zədələnib» = obj.
4. «Təsvir (əl ilə yazılan)» only with `descStr`.
5. «Miqdar» `qtyStr` (+ « — çıxarılıb» on tree rows: «280 ağac — çıxarılıb»), else «—».
6. «Dəyər» `fmt(value)` or «— yazılmayıb». 7. «Səbəb» reason or «— yazılmayıb». 8. «Yazan» who or «—».
9. «Mənbə»: tree «Ağac itkisi qeydi (D-11) — cərgə detalında tarixçə + replant»; `sayim` «Sayım fərqindən avto (stok sayımla
   düzəlib)»; `matMoved` «{matSrcStr} yararsıza köçürmə — stok azalıb»; else «Əl qeydi — stok toxunulmayıb» (also for lot,
   season, tara and field-disposal auto rows).

The keys render uppercase by CSS without a `lang`, so «Tarix» shows «TARIX» (dotless, audit Y-13).

## 2. Add «Ziyan qeydi» (markup P:6713-6779, logic P:13802-13874)

Opened by the header «Yeni» on the Ziyan tab (P:16640) and by the materials orphan shortcut (P:10298, prefilled). Closed by
«İmtina» (`zyAsk:null`, the form object stays) and after a save; logout clears `zyAsk` (P:16735).

Form `zyForm` on open (P:13803): `{date: today, farm: activeFarm (f1 in «Bütün bağlar»), kvId:'', cat:'Məhsul', desc:'',
qty:'', unit:'', value:'', reason:'', matName:'', machId:''}`. Every handler writes raw text (`_zyUpd`, P:13805).

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| card | P:6716 | `max-width:460px`, `max-height:90vh`, scroll | ≥ 5 children → 880 × 590 at 1280; 350 × 639 at 390 |
| head | P:6717-6720 | icon tile 38×38 `#ffedd5`, `alert-triangle` 18px `#b45309`; title 16px / 700 | «Ziyan qeydi» |
| grid 1 | P:6721 | `1fr 1fr`, gap 12, mb 12 | date + category |
| «Tarix *» | P:6722 | label 12px / 600 `#334155` mb 6, star `#dc2626`; `type=date` `agri-dinp`, radius 9, padding `9px 12px`, 14px | no `min` / `max`: any past or future date (2099 accepted, live); `onZyDate` |
| «Kateqoriya» | P:6723 | native select, padding `10px 12px` | Məhsul · Material · Texnika · İnfrastruktur · Digər; `onZyCat` (P:13812) clears `matName` and `machId`, keeps desc and kvartal |
| grid 2 | P:6725 | same | farm + kvartal |
| «Bağ» | P:6726 | native select | `formFarms()` (user scope, P:7898) labels; `onZyFarm` (P:13811) clears `kvId`, `matName`, `machId` |
| «Kvartal (istəyə bağlı)» | P:6727, P:16199 | search picker (`mkSel` key `zyK`), placeholder «kvartal axtar… (boş = bütün bağ)», × «Təmizlə» 22×22 when set, list max-height 200, «Tapılmadı.» | items = kvartals of the form farm (`zyKvOpts` P:13815), archived ones dropped unless current, sorted by label (`az`, numeric, P:7765-7766); the «— bütün bağ / aid deyil» option has `v:''` and is dropped by `mkSel`. Pick writes **only** `kvId` (not `matName`: the clearing `onZyKv` P:13811 is unused); × → `kvId:''` |
| recent works | P:6729-6732, P:13807-13809 | only with a kvartal and rows; box border `#e2e8f0` radius 10; head 11px / 700 `#475569` uppercase on `#f8fafc` «Bu kvartalda son 14 gündə görülən işlər»; row min-height 44, task 12.5px / 600, «{date} · {docNo} · {crew}» 11px `#64748b`, right «Məsul» 10.5px / 600 + name 12.5px / 700 | entries of `fwList` not «ləğv», same farm, `block === kvNameOf(kvId)`, dated in [form date − 14 days, form date], newest first, at most 12; `resp` or «— (məsul yazılmayıb)»; docNo `docNoOf` (P:7849) |
| none line | P:6733 | 11.5px `#64748b` mb 12 | «Bu kvartalda son 14 gündə iş qeydi yoxdur.» (kvartal set, no rows) |
| Material block | P:6734-6741 | only `cat === 'Material'` | §2.1 |
| Texnika block | P:6742-6751 | only `cat === 'Texnika'` | §2.2 |
| İnfrastruktur note | P:6752-6754 | blue box 11.5px `#0369a1` on `#f0f9ff`, border `#bae6fd`, radius 8, padding `8px 11px` | «İnfrastruktur — reyestrsiz obyektlərdir (hasar, su xətti, anbar damı, yol…): sərbəst təsvir yazın. QEYD: kvartal quruluş materialları (şpaler, tros, boru, parsinka) üçün «Material» kateqoriyası + kvartal seçimi daha düzgündür — stok real azalsın.» |
| journal-only note | P:6755-6757 | 11.5px `#94a3b8` | only Məhsul and Digər (`zyNotMat`, P:16918): «Bu kateqoriyada qeyd yalnız jurnala düşür — anbar/reyestr sayına toxunmur (məhsul stok modeli backend mərhələsinin işidir).» |
| «Nə zərər gördü? *» | P:6758-6759 | text input, placeholder «məs. Parsinka (stolba) — sel apardı; 300 kq alma zay», mb 12 | `onZyDesc` |
| grid 3 | P:6760 | `1fr 1fr 1fr`, gap 12 | |
| «Miqdar» | P:6761 | `type=text inputmode=decimal` `tnum`, placeholder «məs. 300» | raw text |
| «Vahid» | P:6762 | placeholder «kq / ədəd» | raw text |
| «Dəyər ₼» | P:6763 | `type=text inputmode=decimal`, placeholder «opsional» | raw text |
| FIFO hint | P:6765-6767 | `tnum` 11.5px / 600 `#7c3aed` | Material only, §2.1 |
| over line | P:6768-6770 | 11.5px / 600 `#dc2626` | Material only, §2.1 |
| «Səbəb (istəyə bağlı)» | P:6771-6772 | placeholder «məs. Sel / dolu / oğurluq / yanğın» | `onZyReason` |
| note | P:6773 | 11.5px `#94a3b8` line 1.5 mb 16 | «Bu qeyd MALİYYƏYƏ TOXUNMUR — kassadan pul çıxmır, maya dəyərinə girmir. Yalnız ziyan jurnalında və auditdə görünür.» |
| «İmtina» / «Qeyd et» | P:6774-6777, P:13874 | «Qeyd et» ok `#16a34a` white; not ok `#cbd5e1` white, `cursor:not-allowed` (then overridden by the later `cursor:pointer` in the same style string: live cursor is pointer) | click does nothing until ok |

### 2.1 Material (P:13821-13858, markup P:6734-6741, P:6765-6770)

- Source: no kvartal → the farm's stock: material batches not cancelled, id not `tree-…`, qty > 0, state `anbarda`,
  `matFarmOf === form farm`; label «anbardan». Kvartal set → field material of that kvartal: state `sahede` and
  `_matInKv(batch, kvId)`; label «sahədən — {kvNameOf}» (P:13824-13830).
- Label «Material ({source label}) *» (P:6735). Picker `mkSel` key `zyM` (P:16194), placeholder «material axtar…»: one
  item per material name, «{name} — {anbarda|sahədə} {Σ qty rounded to 0.01} {unit}» (live «Parsinka (stolba) — anbarda 2000
  ədəd», «Test derman — anbarda 34.16 litr»); the «— material seçin (…)» option has `v:''` and is dropped. Pick → `matName`,
  `unit` = the material's unit, `desc` = the name (P:16194; overwrites a typed desc). × → `matName:''`, unit and desc kept.
- Empty source (P:6737-6739, P:13834-13836): amber box 11.5px `#92400e` on `#fffbeb`, border `#fde68a`: kvartal «Bu
  kvartalda qeydli sahə materialı yoxdur. Anbar materialı üçün Kvartal xanasını «— bütün bağ» edin; sahə materialı kvartala
  iş qeydi sərfi və ya kvartal quruluşu ilə düşür.»; stock «Bu bağın anbarında qalıqlı material yoxdur.»
- Flow note (P:6740, P:13831-13833), blue box: stock «Yadda saxlayanda yazdığınız miqdar anbardan ÇIXIR və «Yararsız»
  vəziyyətinə köçür — anbar qalığı real azalır (FIFO partiyalardan). Pul hərəkəti yaranmır: alış xərci onsuz da yazılıb.»;
  kvartal «Yadda saxlayanda yazdığınız miqdar SEÇİLƏN KVARTALDAKI sahə materialından çıxır və «Yararsız» sətrinə köçür —
  sahə qalığı real azalır. Pul hərəkəti yaranmır: alış xərci onsuz da yazılıb.»
- `zyMatQtyN = nn(qty)`. Over (P:13855): picked, qty > available + 0.004 → «Qalıqdan çox yazmayın — {available} {unit} var
  ({source label}).» (live «… 2000 ədəd var (anbardan).»).
- FIFO value (P:13856-13857): batches of that name in source order, take `min(batch qty, rest)` each (rounded 0.01);
  value = Σ take × batch price (priced batches only) for `min(qty, available)`, rounded 0.01. Hint (P:13858), shown when
  picked and qty > 0 (also while over): «Dəyər partiya qiymətindən (FIFO): ≈ {fmt} — «Dəyər» xanası boş qalsa bu
  yazılacaq.», or with value 0 «Partiya qiymətsizdir — dəyəri əl ilə yazın (istəyə bağlı).» Live: «2,5» → «≈ 17,50 ₼»,
  «999999» → «≈ 14 000 ₼» + over line.
- Gate: `matName` set ∧ qty > 0 ∧ not over. «» / «0» / «-3» → grey (live).
- Edge: a material picked from the stock, then a kvartal picked: `matName` stays, the new source has no such name, so
  `zyMatSel` is null, over is false and the hint is hidden, and the save turns green (live, qty 999999). The save then
  takes nothing from stock (empty FIFO) but still writes the «yararsız» row and `matMoved` (from code, not saved live).

### 2.2 Texnika (P:13840-13851, markup P:6742-6751)

- Label «Texnika (reyestrdən) *»; native select (P:6744): «— maşın seçin (reyestrdən)» + the form farm's `userMachines`
  «{ad}[ — {nov}][ {model}][ · alış {fmt(buyPrice)} when > 0]» (live «Belarus MTZ-82 — Traktor Trl-45 · alış 45 000 ₼»).
- Pick (`onZyTex`, P:13845-13846): `machId`, `desc` = «{ad}[ — {nov}][ {model}]» (overwrites the typed desc; back to the
  empty option keeps the old desc).
- No machine for the farm (P:6745-6747, P:13850): amber «Bu bağın reyestrində texnika yoxdur — əvvəl Texnika səhifəsindən
  əlavə edin, ya da «Digər» kateqoriyasını işlədin.»
- Picked (P:6748-6750, P:13848), blue: ««Dəyər» = zərərin/təmirin məbləği — maşının tam qiyməti DEYİL (tam sıradan çıxıbsa
  tam qiyməti yazın). Bu maşının alış qiyməti: {fmt(buyPrice)}. Reyestr toxunulmur — qeyd jurnala düşür.»
- Gate: a machine picked.

### 2.3 Gate and save (P:13860-13873)

`zyOk` = dialog open ∧ trimmed desc ≥ 3 characters ∧ date set ∧ (not Material ∨ material gate) ∧ (not Texnika ∨ machine
picked). Live: desc «», «ab», «  ab  » grey; «abc» green; empty date grey; 2099 green.

`zySave`: not ok → nothing. Period lock on (date, farm) → lock toast, dialog stays open. Then:
- record `{id 'zy'+now, date, farm (or f1), kvId or null, cat (or Digər), desc trimmed, qty: nn(qty) or null, unit trimmed or
  null, value: nn(value) or null, reason trimmed or null, who, when}`: «-5», «0», «abc» → null; «2,5» → 2.5 (row shows «2.5
  kq», live).
- Material: `matDeltas` minus each FIFO take; a new `extraMatRows` row `{id 'zyx'+now, name, unit, qty, state 'yararsiz',
  farm, loc «Ziyan — {reason or desc} · {dmy(date)}{ · sahə: {kvName} | · anbar}», price '—', zyId}`; value = FIFO value
  when none typed; `matMoved`, `matName`, unit from the material, `matSrcStr` «anbardan» or «sahədən ({kvName})».
- Texnika: `machId`, `machName` «{ad}[ {model}]» (the machine registry is not touched).
- Prepended to `userZiyan`; audit module «Ziyan», action «yaradıldı», «— → {cat} · {desc}[ · {fmt value}][ · {qty}
  {unit}] · {dmy date}[ · STOK: {matName} — {qty} {unit} {matSrcStr} → yararsız (FIFO)][ · TEXNİKA: {machName} (reyestr
  toxunulmur)]»; toast «Ziyan yazıldı — anbar qalığı azaldı (yararsız)» (material) or «Ziyan qeydi yazıldı»; closes.
- No role check here: a view-only role is stopped by `persistUser` (toast «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik
  yazılmadı.»), and the dialog closes anyway. No double-click guard beyond the closing render.

## 3. Value «İtkinin ₼ dəyəri» (markup P:6782-6796, logic P:13875-13881)

Opened by «₼ dəyər» on a row without a value: `zyValAsk = {lossId (tree), zid (manual), val: ''}`.

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| card | P:6785 | `max-width:360px` | 360 × 244 at 1280, 350 × 224 at 390 |
| title | P:6786 | 15px / 700 mb 8 | «İtkinin ₼ dəyəri» (also for manual rows) |
| text | P:6787 | 12px `#64748b` line 1.55 | «Ting/bərpa və ya itirilmiş dəyər — «Bilinən ziyan dəyəri» cəminə girir. Boş saxlasanız dəyər silinir.» (the card it names is «ÜMUMİ ZİYAN DƏYƏRİ») |
| input | P:6788 | `type=text inputmode=decimal` `tnum`, placeholder «məs. 45.50» | `onZyVal` raw text |
| «İmtina» / «Saxla» | P:6790-6791 | «Saxla» always green | |

Save: `v = nn(val)`; tree → `userLossMeta[lossId].value = v > 0 ? v : undefined`; manual → the row's `value = v > 0 ? v :
null`; toast «Dəyər yazıldı» (v > 0) or «Dəyər silindi»; closes. Empty, «0», «-5», «abc» → «Dəyər silindi» (nothing was
set). «45,50» → 45.5 → row «45,50 ₼» (live). No lock check, no own audit (the generic «avto-qeyd: ziyan meta | ziyan
jurnalı» line of `persistUser`, P:7588-7590). Since the button exists only without a value, the remove path is unreachable
from the list.

## 4. Delete «Silinsin?» (markup P:6797-6817, logic P:13882-13889)

Opened by × on a manual row: `zyDelId = row id`; the dialog shows while that id is in `userZiyan`.

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| card | P:6800 | `max-width:380px` | 380 × 264 at 1280; with the warning five children → 880 × 288; 350 wide at 390 |
| head | P:6801-6804 | tile 34×34 radius 10 `#fef2f2`, `trash-2` 16px `#dc2626`; title 16px / 700 `#0f172a` | «Silinsin?» |
| text | P:6805 | 13.5px `#334155` line 1.55 | «**{cat} · {desc}** — ziyan jurnalından silinəcək.» (stored `cat`: a stocktake row reads «Material · …») |
| warning | P:6806-6808 | only `matMoved`; amber 12px `#92400e` on `#fffbeb`, border `#fde68a`, radius 8, padding `8px 11px` | «Bu qeyd stoku REAL azaldıb ({qty} {unit} {matName} {matSrcStr} → yararsız). Silmək stoku GERİ QAYTARMIR — qalığı düzəltmək lazımdırsa Anbar → Sayım işlədin.» (live: «(50 ədəd Parsinka (stolba) anbardan → yararsız)») |
| note | P:6809 | 12px `#64748b` | «Sahə-sahə surəti audit jurnalında qalır — lazım olsa bərpa etmək mümkündür.» |
| «İmtina» / «Sil» | P:6811-6812 | «Sil» `#dc2626` white | |

`zyDelDo`: removes the row; audit «Ziyan» · «silindi» · «{cat} · {desc}[ · {fmt value}] · {dmy date} — sahə-sahə surət:
{JSON of the row}»; toast «Ziyan qeydi silindi — surəti auditdə»; closes. Stock, `extraMatRows`, the lot or season of an
auto row are not touched; no lock check; no restore action exists in the UI.

## Live checks
2026-11-06, `SHOOMLA_OWNER_DATA="…agri-data-2026-11-03.json" node scripts/parity/fin-b/ziyan.mjs proto 1280 roles` and
`… proto 390`, Sahib, Quba Bağı:
- Detail of «Tara sayım əskiyi — 20 ədəd Bim …»: 440 × 475, padding `0 34px`, z 71; keys «TARIX, KATEQORIYA, NƏ ITIB /
  ZƏDƏLƏNIB, MIQDAR, DƏYƏR, SƏBƏB, YAZAN, MƏNBƏ», «— yazılmayıb», «Əl qeydi — stok toxunulmayıb». Tree row: «280 ağac —
  çıxarılıb», «Ağac itkisi qeydi (D-11) — …», button «Kvartal/cərgə detalına keç» #f0fdf4 / #15803d. Escape and an outside
  click keep it open. 390: 350 × 455, padding `0 22px`.
- Value: 360 × 244; «45,50» → toast «Dəyər yazıldı», row «45,50 ₼».
- Add: 880 × 590 (390: 350 × 639), z 70, defaults today / Məhsul / f1, farm options Quba Bağı … QA-SEZON-2, journal-only note
  for Məhsul and Digər only; Material picker 8 items from «Parsinka (stolba) — anbarda 2000 ədəd» to «salam — anbarda 2 litr»;
  kvartal picker 8 items «Alma bağı · 1-ci kvartal» … «Şaftalı bağı · 3-cü kvartal»; kvartal «Şaftalı bağı · 1-ci kvartal» →
  «Bu kvartalda son 14 gündə iş qeydi yoxdur.», label «Material (sahədən — Şaftalı bağı · 1-ci kvartal) *», empty-field
  warning, matName kept, save green. Texnika options «Belarus MTZ-82 — Traktor Trl-45 · alış 45 000 ₼», «Test aqreqati —
  Qoşqu t-722 · alış 14 000 ₼», «dwadwwq — Traktor sdawd · alış 12 500 ₼»; pick → desc «Belarus MTZ-82 — Traktor Trl-45»,
  hint «… alış qiyməti: 45 000 ₼ …». Escape and an outside click keep it open. Save «QA-FinB zay alma», qty «2,5», unit « kq »,
  value «-5» → toast «Ziyan qeydi yazıldı», row «Məhsul · QA-FinB zay alma — Şaftalı bağı · 1-ci kvartal · 2.5 kq · ₼ dəyər».
- Delete of that row: 380 × 264 «Məhsul · QA-FinB zay alma — ziyan jurnalından silinəcək.»; Escape keeps it; «Sil» → toast
  «Ziyan qeydi silindi — surəti auditdə», row gone. Delete of the Parsinka material row: 880 × 288 with the stock warning.
- Not verified live: a material or Texnika save (stock, `extraMatRows`, audit text), the save after the material / kvartal
  edge, the lock toast, the recent-works list with rows (no work in the last 14 days on the probed kvartal), «Partiya
  qiymətsizdir …», «Bu bağın anbarında qalıqlı material yoxdur.», the Texnika empty warning, the orphan-fix prefill, the
  audit lines (strings from code).

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything»: the detail fields and source label come with the row (AN-110); the add
dialog's material sources with balances (stock or the kvartal's field material, audit F2-02: AN-87 loss-from-field writes),
the FIFO value, the over check, the machine options with purchase price (AN-62 / AN-110), the kvartal's recent works and
the stock move itself come from `POST /v1/finance/write-offs` + `/preview` (AN-110 17p-3); the value write `PUT
…/{id}/value` and the delete with an audit copy (AN-110); the period lock answers 423 R-52 (the form may pre-warn from
`lockDate`). Pure input checks may stay in the form: desc trimmed ≥ 3, date set, category branches, material picked and qty
> 0, machine picked, «Qalıqdan çox» as a first check against the shown balance (the backend repeats it).
