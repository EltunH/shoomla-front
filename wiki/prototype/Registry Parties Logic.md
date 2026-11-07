---
type: prototype
updated: 2026-11-06
tags: [prototype, registry, parties, logic-map]
---
# Registry parties - prototype logic map

The three party lists of «Reyestr» - «Müştərilər» (`customers`), «Təchizatçılar» (`suppliers`) and the pseudo-tab
«Torpaq sahibləri» (`suppliers` + `regSupLand`) - in the canonical prototype `sources/agri FMS.dc.html` (owner export
2026-11-03): rows, columns, balance cell, phone cards, the detail modal content, the add / edit form kinds `customer`,
`supplier`, `landowner`, duplicate and clash rules, deactivate and delete effects. Owner rule [[Working Rules]]
«Prototype logic map» (2026-11-05): a slice reads this page, not the prototype code; the live check stays. Re-check the
P:lines after a new owner export.

Covered: logic P:9397-9399, P:9627-9630, P:9644-9661, P:9680-9689, P:9708-9716, P:9736, P:9783-9806, P:9829-9854,
P:9921-9926, P:10049, P:10067-10068, P:16337-16339, P:16443-16472, P:16521-16531; helpers P:7638-7639, P:7671-7684,
P:7704-7724, P:7747, P:8462; base rows P:7076-7089. The shared frame (table, search, sort, switch, delete dialog,
modal frames) is [[Registry Logic]]; import / export is [[Registry Import Logic]]. Only referenced: the ledger that
gives the balance (`_led.balanceRows`, finance maps) and the opening debts that feed it (`userOpenBal`, P:8296-8327,
finance «İlkin qalıq», audit F-1 / AR-32).

## 1. Data and scope

| name | P:line | exact effect |
|---|---|---|
| base rows | P:7076-7089 | demo `registry.customers` (5: Bakı Marketləri ASC, Aaf Meyvə MMC, Şərab Zavodu №2, Gənclik Şərab MMC, Fermer Kooperativi; cols Ad, Növ, Telefon, Ünvan, VÖEN, Qeyd, Balans) and `registry.suppliers` (5: AgroKimya MMC, Yara Azerbaijan, Damla Suvarma MMC, Box Pak MMC, Azərişıq ASC; cols with «Kateqoriya»). Their 4th seed value (a balance) is never shown |
| `userRegParties` | state | `{name, tip 'Müştəri'|'Təchizatçı'|'Torpaq sahibi', farm, nov?, phone?, addr?, voen?, note?, fromBase?}` in creation order |
| party migration | P:7704-7724, P:8462 | 30 ms after load, when `userPartyMig` is not set: every base row becomes a user party on each farm that used the name (else on every farm), user parties without a farm are copied to those farms, the off keys move to «tab|name|farm»; audit «tərəflər bağ-bağ: …». The owner data has `userPartyMig:1`, so base rows never render; every branch for base rows below is legacy (pre-migration only) |
| `_pMig()` | P:7639 | migration done |
| `_rf` / `_pfOK(p)` | P:9627 | active farm (null = «Bütün bağlar»); a party belongs to the view when it has no farm, or no farm is active, or its farm is the active one |
| `_pRowOK(p)` | P:9803 | row filter: no farm, or (farm active ? equal : `farmMatch`) |
| `_supTip`, `_isLoTab` | P:9397 | «Torpaq sahibi» on the pseudo-tab, else «Təchizatçı» |
| `regPartiesOf(tip, farm)` | P:7675-7684 | the name pool for pickers and duplicate checks: base names (pre-migration), user parties of the type on that farm (or the farm filter) that are not switched off, plus for customers the party of every income row and for suppliers the party of non-automatic, non-wage expense / capex rows and of purchases; switched-off names removed. Landowners: user landowners only, sorted «az» |
| `_partyNameClash(nm, farm, tip)` | P:7671 | the first of the other two types whose pool has the same `_nrmNm` name → `{tip, name}` |

Columns (P:7076, P:7083, P:9398): customers «Ad, Növ, Telefon, Ünvan, VÖEN, Qeyd, Balans»; suppliers «Ad, Kateqoriya,
Telefon, Ünvan, VÖEN, Qeyd, Balans»; landowners «Ad, Telefon, Ünvan, VÖEN, Qeyd, Balans». With write rights and a farm
+ «Status» and an empty action column ([[Registry Logic]] §4); in «Bütün bağlar» or for a read-only role the base
columns only.

## 2. Rows (P:9789-9806)

Row order: base rows not deleted (`userRegBaseDel`, pre-migration only) first, then user parties of the type passing
`_pRowOK`, in array order. «Bütün bağlar» merges every farm's parties: the same name appears once per farm.

| cell | P:line | markup / style | value / rule |
|---|---|---|---|
| Ad | P:9792-9793, P:9799 | `_pdCell` name: `cursor:pointer;max-width:200px;overflow-wrap:break-word;min-width:130px;color:#0f172a;font-weight:600` | «{name}», in «Bütün bağlar» «{name} · {farm label}» |
| Növ / Kateqoriya | P:9799 | `_pdCell`: `cursor:pointer;max-width:200px;overflow-wrap:break-word` | `nov` or «—»; landowners have no such column |
| Telefon | P:9795-9796 | `isTel` link #0369a1 13px nowrap, title «Zəng et», `href="tel:{only + and digits}"` | empty or «—» → a plain «—» text cell |
| Ünvan, VÖEN, Qeyd | P:9799 | `_pdCell` | value or «—»; longer than 45 characters → first 45 trimmed + «…» (live: «uysadgnd test uygy iugy guyi ig8yui 7g87 yg u…») |
| Balans | P:9783-9788 | right-aligned, nowrap | see below |
| Status | P:9747-9751 | switch ([[Registry Logic]] §4) | key «customers|{name}|{farm}» / «suppliers|{name}|{farm}» after migration |
| action | P:10049 | `isEd` pencil «Redaktə et» | opens the edit modal with `delFn` (its «Sil» opens the delete dialog). Base rows (pre-migration) also get only the pencil |

Every text cell click (and the phone link's cell around it) opens the detail modal with `{name, type, farm: p.farm or
active farm}` (P:9800).

Balance cell `_regBalCell(party, type, farmOnly)` (P:9783-9788): sums the ledger `balanceRows` of that party and type
(`b.type` - landowner rows are typed «Torpaq sahibi» by the ledger), on `farmOnly` (the row's farm in «Bütün bağlar»)
or the farm filter; rounded to qepik.
- no ledger row → text «— hərəkət yoxdur» `text-align:right;color:#94a3b8;white-space:nowrap`;
- |v| < 0.005 → «0 ₼» right, nowrap, default #475569;
- else a button `fmt(v)` («−52 399 ₼»): no border / background, 13px / 700, underline offset 3, `cursor:pointer`,
  colour #dc2626 when negative, #0369a1 when positive; title «Kassa & Balanslara keç — Alacaq» (v > 0) / «… — Verəcək»
  (v < 0); click → Maliyyə, `finTab:'odenisler'`, `kbSec:'arK'` (v > 0) or `'apK'` (v < 0). The sign decides, not the
  party type (a customer with −52 399 ₼ links to Verəcək, live).
- Opening debts (`userOpenBal`) are part of `balanceRows` (P:8296-8327), so they change this cell and the delete block.

Phone cards ([[Registry Logic]] §4, P:10067-10068): name line = the Ad cell; sub = Növ · Telefon · Ünvan · VÖEN · Qeyd
(each already ≤ 45 + «…», «—» skipped); right = the balance text (cell index 6), red when it starts with «−», else
#0f172a (also a positive balance: ink, not the table's blue). Landowners: index 6 is the status cell, so the card shows
no balance at all (live «dsfersefewdfw · Aktiv · Redaktə»); a landowner balance «0 ₼» would land in the sub line (code
read, no such row in the data). A card click opens the detail; «Redaktə» opens the edit modal.

## 3. Detail modal content (P:9829-9854, P:9921-9926; frame in [[Registry Logic]] §6)

Title = the plain name. Field rows (values in full, not cut):

| key | value |
|---|---|
| Tip | «Müştəri» / «Təchizatçı» / «Torpaq sahibi» |
| Bağ | only for a party with a farm: «{farm label} — bu bağın tərəfi (digər bağda eyni ad AYRI tərəfdir)» |
| Növ (customers) / Kateqoriya (suppliers, landowners) | `nov` or «—» (base: the override or the seed value) |
| Telefon, Ünvan, «VÖEN / rekvizit», Qeyd | value or «—» |
| Mənbə | «istifadəçi əlavəsi»; base: «baza qeydi (demo)» + « · redaktə edilib» when it has overrides |

«Balans — canlı»: the balance cell of §2 for this party (farm of the party in «Bütün bağlar»); a link closes the modal
and goes to Maliyyə › Ödənişlər.

«Əlaqəli qeydlər — canlı» (filtered by the active farm filter, not by the party's own farm; in «Bütün bağlar» a
farm-specific row shows every farm's records with that name, live):
- customers: «Satışlar» income rows of the party → «{n} qeyd · {fmt sum}» or «qeyd yoxdur»; «Açıq nisyə» ledger open
  credit by name (no farm filter) → `fmt` when > 0.004, else «yoxdur»; «Alınan ödənişlər» incoming payments → «{n} qeyd ·
  {fmt sum}» or «qeyd yoxdur».
- suppliers and landowners: «Anbar alışları» (purchases with this party, sum of `buy.amount`), «Məsrəf / Sərmayə»
  (expense / capex rows), «Verilən ödənişlər» (outgoing payments), same formats.

Buttons: «Sil» + «Redaktə et» with write rights and a farm (`_canWriteReg`); none in «Bütün bağlar» or for a read-only
role (live: only × and the balance link). Base hint only for base rows (pre-migration).

## 4. Add / edit form kinds (P:16337-16339; frame in [[Registry Logic]] §7)

All fields but the name are optional (owner R1: «birinin ünvanı, birinin VÖEN-i olmaya bilər»).

| kind | title | fields (label, placeholder) |
|---|---|---|
| `customer` | «Yeni müştəri» / «Redaktə — müştəri» | «Ad» * «məs. Rəşad Fermer»; «Növ» select «—», «Fiziki», «Hüquqi» (default «—»); «Telefon» «məs. +994 50 123 45 67»; «Ünvan» «şəhər / rayon, küçə, bina…»; «VÖEN / rekvizit» «rəsmi qeydiyyat varsa»; «Qeyd» textarea «sərbəst qeyd» |
| `supplier` | «Yeni təchizatçı» / «Redaktə — təchizatçı» | «Ad» * «məs. AqroTing MMC»; «Kateqoriya» free text «məs. Gübrə, Ting, Nəqliyyat…»; «Telefon» «məs. +994 12 555 00 11»; «Ünvan» «şəhər / rayon, küçə, bina…»; «VÖEN / rekvizit» «rəsmi qeydiyyat varsa»; «Qeyd» «sərbəst qeyd» |
| `landowner` | «Yeni torpaq sahibi» / «Redaktə — torpaq sahibi» | «Ad» * «məs. Rəşid Məmmədov və ya Quba Bələdiyyəsi»; «Telefon» «məs. +994 50 123 45 67»; «Ünvan» «şəhər / rayon, kənd…»; «VÖEN / rekvizit» «rəsmi qeydiyyat varsa»; «Qeyd» «sərbəst qeyd — müqavilə şərtləri, əlaqə vaxtı…» |

Input rules: name `maxLength` 120, phone `type=tel` `inputMode=tel` `maxLength` 20 and only digits, «+», space, «(», «)»,
«-» kept while typing; other texts unlimited. Save gate: trimmed name ≥ 2 characters; no phone format or digit count
check (the import requires ≥ 5 digits). Edit (pre-migration base rows only) hides the name and shows the base-edit
note.

Create (P:16521-16531), in order:
1. farm = the caller's farm (from Registry: the active farm); none → toast «Əvvəl bağ seçin — tərəf bağa məxsusdur
   («Bütün bağlar» yalnız baxışdır).», nothing saved (unreachable from Registry: the create button is hidden there).
2. cross-type clash in that farm (`_nrmNm` equal name among the other two types) → error toast ««{existing}» bu bağda
   artıq {type lower case} kimi var — eyni ad iki tərəfdə balansı qarışdırar. Fərqli ad yazın (məs. «{typed} (torpaq)»).»,
   the modal stays.
3. duplicate in the same type's pool (`_nrmNm` equal) → the existing one is «selected», toast ««{existing}» artıq var —
   mövcud müştəri seçildi.» / «… mövcud təchizatçı seçildi.» / «… mövcud torpaq sahibi seçildi.» (success-type `✓`),
   nothing written, the modal closes. A switched-off name is not in the pool, so typing it creates a second record (code
   read).
4. else append `{name, tip, farm, phone (may be ''), nov? ('—' → none), addr?, voen?, note?}` (empty texts not stored);
   audit `{module:'Reyestr', action:'yaradıldı', diff:'— → müştəri: {name}[ · {nov}][ · {phone}] · {farm}'}` (supplier
   «— → təchizatçı: …», landowner «— → torpaq sahibi: {name}[ · {phone}]» with no farm suffix); toast «Yadda saxlanıldı»;
   the modal closes; the new row appears last.
Side effect: the saved name is written into the caller form (customer → the income form `giForm.party`; supplier → the
form named by `tgt`, else the expense form `xcForm.party`; landowner → the parcel form when `tgt==='kv'`), also from
Registry.

Edit (`_regEditOf` P:9708-9716; save P:16447-16472):
- opens with the stored values (`nov` '—' when empty for customers), `editKey` = old name, `farm` = the party's farm.
- rename onto another name of the same type's pool in the farm (`_nrmNm`) → error toast ««{hit}» adlı qeyd artıq var — ad
  dəyişdirilmədi (i/ı, ə/e, boşluq fərqi eyni ad sayılır).»; onto another type's name → ««{hit}» bu bağda artıq {type
  lower case} kimi var — ad dəyişdirilmədi.»; the modal stays.
- else the matching party (type, old name, farm) gets name, phone, nov (customers: «—» → none; landowners keep none),
  addr / voen / note (empty → removed); the off key moves to the new name (with «|farm»); customers and suppliers add
  a `userRenames` entry `{k:'party', farm, o, n}` (landowners do not); audit `action:'redaktə edildi'`, diff
  «müştəri: {old}[ → {new}] · {farm}» («təchizatçı …»; «torpaq sahibi …» without the farm); toast «{new} yeniləndi».
- pre-migration base rows: only the differing / filled fields go to `userRegPartyEdits['customers|name']`, audit
  «müştəri (baza)» / «təchizatçı (baza)».

## 5. Deactivate and delete

Deactivate: [[Registry Logic]] §4; audit diff «Müştərilər: {name} · {farm}» (landowners «Təchizatçılar: …»).

Delete impact (P:9680-9689): blocked when the ledger balance of that name on the active farm (all types summed) is not 0
(|bal| > 0.004) → «Açıq balans var: {fmt} …»; else count: customers «satış/ödəniş qeydi» = income rows + payments with
the party on the farm; suppliers and landowners «alış/məsrəf/ödəniş qeydi» = purchases + expense / capex rows + payments;
0 → free. The dialog names the list «Müştərilər» or «Təchizatçılar» (also for a landowner, live).

Delete (P:9654-9661): removes the user party of that type, name and active farm; audit `{action:'silindi', diff:
'müştəri: {name} · {farm} · surət — tel {phone or —}'}` («təchizatçı», «torpaq sahibi»); toast «{name} silindi».
Pre-migration base rows are tomb-stoned in `userRegBaseDel['customers|name']` with the snapshot «növ {…} · tel {…}» /
«kateqoriya {…} · tel {…}» and their override removed. After migration the off key «tab|name|farm» is not cleaned
(`_offClean` only cleans «tab|name») - an orphan key stays (code read).

Read-only role and «Bütün bağlar»: no switch, pencil, «Sil» or create; header «İmport» / «İxrac» stay ([[Registry Import
Logic]]).

## Live checks
2026-11-06, `SHOOMLA_OWNER_DATA=…agri-data-2026-11-03.json node scripts/parity/shell/registry-parties.mjs proto 1280`
and `… proto 390`, plus `registry-frame.mjs` (Sahib, Quba Bağı unless named):
- Müştərilər 6 rows: «Bakı Marketləri ASC | Hüquqi | +994 12 555 10 20 | — | — | — | −52 399 ₼ | switch | pencil»;
  name #0f172a / 600, phone `<a>` #0369a1 114 × 16, balance button #dc2626 / 700 underline, title «Kassa & Balanslara keç
  — Verəcək». Təchizatçılar: AgroKimya MMC «6 030 ₼» (positive). Torpaq sahibləri: 1 row «dsfersefewdfw», «— hərəkət
  yoxdur». Fermer dostu's note cut at 45 + «…».
- Form «Yeni müştəri» (880 wide at 1280, 350 at 390): labels «Ad *», «Növ (istəyə bağlı)» … «Qeyd (istəyə bağlı)»,
  placeholders verbatim, maxLength name 120 / phone 20, phone `inputMode=tel`; create note «Qeyd birbaşa Reyestrə yazılır
  və formada avtomatik seçili olur.»; save «Əlavə et» grey for '', «a», «  a  », green #16a34a for «ab»; phone
  «+994 (50) abc-12 x34» → «+994 (50) -12 34»; 24 digits → first 20; Escape and outside click keep it open.
- «bakı  marketləri asc» → toast «✓ «Bakı Marketləri ASC» artıq var — mövcud müştəri seçildi.», modal closed, still 6
  rows. «AgroKimya MMC» as customer → «! «AgroKimya MMC» bu bağda artıq təchizatçı kimi var — eyni ad iki tərəfdə
  balansı qarışdırar. Fərqli ad yazın (məs. «AgroKimya MMC (torpaq)»).», modal open. «Yoxlama Alıcı» (Fiziki, «+994 50
  1») → «✓ Yadda saxlanıldı», row 7.
- Edit «Redaktə — müştəri» with the edit note and «Sil»; rename to «AAF meyve mmc» → «! «Aaf Meyvə MMC» adlı qeyd artıq
  var — ad dəyişdirilmədi (i/ı, ə/e, boşluq fərqi eyni ad sayılır).»; to «Yoxlama Alıcı 2» → «✓ Yoxlama Alıcı 2
  yeniləndi».
- Detail «Yoxlama Alıcı 2»: Tip Müştəri, Bağ «Quba Bağı — bu bağın tərəfi (digər bağda eyni ad AYRI tərəfdir)», Növ
  Fiziki, Telefon, Ünvan / VÖEN / Qeyd «—», Mənbə «istifadəçi əlavəsi», «Balans — canlı» «— hərəkət yoxdur», «ƏLAQƏLI
  QEYDLƏR — CANLI» Satışlar «qeyd yoxdur», Açıq nisyə «yoxdur», Alınan ödənişlər «qeyd yoxdur»; «Sil», «Redaktə et»;
  Escape / outside click keep it open; «Redaktə et» → the edit modal without «Sil». Bakı Marketləri ASC: «−52 399 ₼»
  link, Satışlar «1 qeyd · 1 ₼», Alınan ödənişlər «1 qeyd · 52 400 ₼»; the link → Maliyyə «Kassa, alacaq/verəcək, nisyə
  və sahibkar çıxışı», modal closed.
- Suppliers form: «Kateqoriya (istəyə bağlı)» text «məs. Gübrə, Ting, Nəqliyyat…»; landowner form: no Növ, placeholders
  «məs. Rəşid Məmmədov və ya Quba Bələdiyyəsi», «şəhər / rayon, kənd…», «sərbəst qeyd — müqavilə şərtləri, əlaqə vaxtı…».
- «Bütün bağlar»: 16 customer rows «Bakı Marketləri ASC · Test» («— hərəkət yoxdur»), «Bakı Marketləri ASC · Quba Bağı»
  («−52 399 ₼») …; detail of the «Test» row: Bağ «Test — …», balance «— hərəkət yoxdur» but Satışlar «2 qeyd · 11 ₼»,
  Alınan ödənişlər «1 qeyd · 52 400 ₼» (relations are not limited to the party's farm); no buttons but ×.
- 390 cards: «Bakı Marketləri ASC / Hüquqi · +994 12 555 10 20 / −52 399 ₼ / Aktiv / Redaktə» 340 × 112; landowner card
  «dsfersefewdfw / Aktiv / Redaktə» (no balance).
- Mühasib (`test@agroshefa.az`): Müştərilər without STATUS / action columns, read-only banner, «İmport» / «İxrac», no
  «Yeni müştəri»; detail only × and the balance link.
- Not verified live: the landowner detail modal, a positive balance's blue colour in the table (AgroKimya measured as
  text only), pre-migration base rows and their edit / tomb-stone, the orphan off key after a delete, a switched-off
  name re-created as a duplicate, a real delete (dialogs opened and cancelled only), the clash on rename to another
  type's name.

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything»: the party list per farm and the «Bütün bağlar» merge with the farm
label (AN-5), the balance per party and farm with a «has movements» flag (AN-2; it includes opening debts, F-1 /
AR-32), the related-records summary of the detail (AN-3), the delete impact (blocked by balance, linked count; AN-4),
name uniqueness per farm across the three party types with diacritics folded and the «existing one selected» answer
(AN-11), the active / inactive status per farm, text limits (AN-10), sorting when paged (AN-7) and search columns (AN-8).
Pure input checks may stay in the form: trimmed name ≥ 2, phone character filter and length 20, name length 120, the
link target chosen from the balance sign.
