---
type: prototype
updated: 2026-11-06
tags: [prototype, finance, tabs, logic-map]
---
# Finance landing and tabs - prototype logic map

The exact logic of the Maliyyə landing in the canonical prototype `sources/agri FMS.dc.html` (owner export
2026-11-03): the sticky sub-tab bar, the page head per sub-tab, roles, the shared finance drawer frame, the shared
helpers every finance page calls, the finance CSV export and the «Kassa icazəsi» modal (source of the kassa permission
used by every person picker). Owner rule [[Working Rules]] «Prototype logic map» (2026-11-05): a slice reads this page,
not the prototype code; the live check stays. Every line names its P:line. Re-check the P:lines after a new owner
export.

Covered: markup P:56-59, P:262-287, P:1430-1440, P:4975-4986, P:5732-5737, P:6131-6137, P:4411-4444; logic P:7253-7257,
P:7572-7600, P:7754-7761, P:7850, P:7864-7890, P:8202-8223, P:8338-8384, P:8572, P:8586-8588, P:8656-8690, P:8945-8960,
P:9585-9616, P:14240-14284, P:16618-16665, P:16755-16791, P:16950-16960, P:17127-17129, P:17156. Only referenced: the
lock chip and modal ([[Finance Period Lock Logic]]), each sub-tab's body (the page per sub-tab, §2), the export drawer's
other types (Field work, Materials, Maya pages).

## 1. Shared helpers (used by every finance page)

| name | P:line | exact effect |
|---|---|---|
| `fmt(n)` | P:8338-8344 | money: rounded to qəpik, thousands with a no-break space, «,qq» only when qəpik ≠ 0, minus «−», « ₼» (no-break): 1143 → «1 143 ₼», 0.2 → «0,20 ₼», −5 → «−5 ₼» |
| `mny(v)` | P:7850 | number text without ₼: integer as is, else 2 decimals with comma: 1.5 → «1,50», 2 → «2» |
| `_pnum(v)` | P:8380-8381 | parses user text: spaces between thousands dropped; «1,5» → 1.5, «1.234,5» → 1234.5, «1,234,5» (two commas) → 12345; leading text → NaN |
| `nn(v)` | P:8382 | `_pnum`, but NaN, 0 and negatives → 0 (every amount field goes through it) |
| `dmy(iso)` / `isoOfDmy(d)` | P:8210-8211 | «YYYY-MM-DD…» → «DD.MM.YYYY» (else unchanged) / back |
| `qtyKgStr(kg)` | P:8212 | ≥ 1000 → tons «1,2 t» (2 decimals, comma); else «15 kq» / «2,5 kq» |
| `finDocNo(kind)` | P:8213 | `{gelir:'GS', xerc:'MS', sermaye:'SR', kassa:'KS'}` else «FN» + «-» + (count of `userFin` rows of that kind incl. void + 1) padded to 3: «MS-120» |
| `ageBucketOf(iso)` | P:8214 | days since iso: ≤ 30 «0-30 gün», ≤ 60 «31-60 gün», ≤ 90 «61-90 gün», else «90+ gün»; no iso → «0-30 gün» |
| `finList()` / `finAct()` | P:8202, P:8209 | `userFin` with renamed party / category / sort applied (`_alRec`, original kept in `_al`); `finAct` drops status «ləğv» |
| `finPays()` / `finPaysAll()` | P:8204-8205 | `userPays` (renames applied); `finPays` drops `cancelled` |
| `alWasStr(r)` | P:8199 | «qeyddə köhnə ad: {old names joined «, »}» for a renamed record, else '' |
| `statusBadge(s)` | P:8345-8362 | pill `inline-block;padding:3px 10px;border-radius:999px;font-size:11.5px;font-weight:600` + colours: təsdiqlənmiş / ödənilib / tamamlandı / aktiv `#dcfce7/#15803d`, ləğv / borc `#fee2e2/#b91c1c`, qismən / gözləmə `#ffedd5/#c2410c`, davam edir `#dbeafe/#1d4ed8`, others `#f1f5f9/#475569` |
| `farmMatch(f)` | P:8364 | «Bütün bağlar» (`activeFarm 'all'`) or the row's farm = the active farm |
| `_pFarm()` | P:7638 | the active farm id, or null in «Bütün bağlar» |
| `_retroStrOf(d)` | P:7760-7761 | past ISO date → «Keçmiş tarixə yazırsınız: {dmy} (dünən \| {n} gün əvvəl)»; today, future, empty or bad → '' (the amber chip under the date of the four finance drawers, P:16148) |
| `mkSel(key, list, cur, pick, opt)` | P:7767-7781 | the search picker of every finance form (same as in [[Planting Drawer Logic]] §1) plus `opt`: `opt.quick` with ≥ 2 typed chars and no exact match → «+ «{q}» — {opt.nick or yeni} kimi əlavə et»; else «{opt.fullLbl or «+ Yeni əlavə et… (tam forma)»}» → `opt.modal()` |
| `kassaCan(n, dir, fid)` | P:7888-7889 | Sahib → true; else `userRegOff['kperm|{dir}|{n}|{fid}']`; without fid any farm's key counts. `dir` = `out` (pays) / `in` (receives) |
| `lockBad` / `lockToast` | P:7757-7758 | [[Finance Period Lock Logic]] §1 |
| `demoFinOn` / `_dz` | P:7256-7257 | demo finance rows are off (`false`): every list shows only user data |

Records: `userFin` rows `{id, kind:'gelir'|'xerc'|'sermaye'|'kassa'|'anbar', docNo, farm, kassa, date ISO, amount, …,
status ('ləğv' when void), who, when}`; payments `userPays` `{id, docNo 'ÖD-…', dir 'in'|'out', party, recId?, recNo?,
amount, kassa, date, tapsiran, odeyen, note, cancelled?}`. Kind-specific fields are on each page.

## 2. Sub-tab bar (markup P:1430-1440, logic P:16950-16960)

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| bar | P:1433 | `agri-view`, `padding-bottom:0;position:sticky;top:60px;z-index:25;background:#f8fafc;box-shadow:0 8px 8px -8px rgba(15,23,42,.08)` | only on `view==='maliyye'` |
| row | P:1434 | `display:flex;gap:9px;overflow-x:auto;padding:6px 0 8px` | tabs, then the lock chip (`margin-left:auto`) |
| tab | P:16953 | `padding:8px 15px;border-radius:9px;font-size:13px;font-weight:600;cursor:pointer;white-space:nowrap;flex:none;min-height:36px;inline-flex`; active `#16a34a` / `#fff`; idle `#fff` / `#475569` + `1px solid #e2e8f0` | click → `{view:'maliyye', finTab:id, finMoreOpen:false}` |
| main tabs | P:16952 | | Gəlir `gelir` · Məsrəf `xerc` · Kassa `odenisler` · Maya `maya` (always) |
| more tabs | P:16952 | | Sərmayə `sermaye` · Göndərmələr `gonderme` · Saxlama lotları `lotlar` · Ziyan `ziyan`: all when `finMoreOpen`; else only the active one, after Maya |
| toggle | P:16956 | idle style + `border-style:dashed` | «Daha çox ▾» / «Daha az ▴»; toggles `finMoreOpen` |

`finTab` default `gelir` (P:8677). The state is not in the URL. Sub-tab bodies: Gəlir [[Finance Income Logic]], Məsrəf
[[Finance Expenses Logic]], Kassa [[Finance Kassa Logic]] + [[Finance Cashbook Logic]], Sərmayə [[Finance Investment
Logic]]; Maya, Göndərmələr, Saxlama lotları, Ziyan: the cost-side pages ([[Finance Maya Logic]], [[Finance Shipments Logic]],
[[Finance Lots Logic]], [[Finance Ziyan Logic]]).

## 3. Page head per sub-tab (markup P:262-287, logic P:8656-8690, P:16618-16621, P:16755-16791, P:17127-17129)

Title 22px / 700 «Maliyyə»; subtitle 13.5px `#64748b` = `titleMap[finTab][1]` (P:8678). `titleMap.maya / gonderme /
lotlar` are set after `titleMap.maliyye` is built, and `ziyan` has no entry, so those four subtitles are empty.

| finTab | subtitle | primary (`actionMap.maliyye`, P:8684) | primary click (`openCreate`, P:16621-16645) |
|---|---|---|---|
| gelir | «Yerli / İxrac satış və məhsul gəliri» | «Yeni gəlir» | income drawer ([[Finance Income Drawer Logic]]) |
| xerc | «İllik təkrarlanan işlətmə xərci + maya dəyəri» | «Yeni məsrəf» | expense drawer ([[Finance Expense Drawer Logic]]) |
| odenisler | «Kassa, alacaq/verəcək, nisyə və sahibkar çıxışı» | «Kassa əməliyyatı» | kassa drawer ([[Finance Kassa Drawer Logic]]) |
| sermaye | «Bağa qoyulan birdəfəlik investisiya (capex)» | «Sərmayə əlavə et» | capex drawer ([[Finance Investment Logic]]) |
| maya | '' | none (`isCreateView` false for Maya, P:16791) | - |
| gonderme | '' | «Yeni satış (göndərmə)» | the income drawer (`gonderme` maps to `gelir`, P:16640) |
| lotlar | '' | «Yeni lot» | `lotOpenAdd` |
| ziyan | '' | «Yeni» (no actionMap entry → «Yeni») | `zyOpenAdd` |

- Primary button (P:281): `agri-btn`, `R.pagePrimaryBtn`, plus icon. Shown when `isCreateView` (P:16791): write
  permission on the view (`_canWriteView`) and not Maya.
- «İxrac» ghost button (P:274-276): always on Maliyyə (`exHdrOn`, P:17127), title «Bu tabın hesabatını CSV kimi çıxar»,
  `border:1px solid #e2e8f0;border-radius:9px;padding:8px 14px;font-size:13px;font-weight:600;color:#334155`, icon
  `file-output`. Click opens the export drawer with type `ziyan` on Ziyan, `maya` on Maya, else `fin` (P:17129).
- View-only banner (P:285-287, `roBannerHas` P:16791): when the role has perm 1 on Maliyyə: `margin:-6px 0 14px;padding:9px
  12px;border:1px solid #e2e8f0;background:#f8fafc;border-radius:10px;font-size:12.5px;color:#475569`, icon `eye`, text
  «Bu modulda rolunuz yalnız baxışdır — yazı düymələri gizlədilib. Dəyişiklik lazımdırsa Sahibə müraciət edin.»
- `openCreate` without write permission (not reachable from the hidden button): toast «Rolunuz bu modulda yalnız baxa
  bilər — əlavə/dəyişiklik bağlıdır.» (P:16621). In «Bütün bağlar» the drawers open with the farm `f1` (P:16623).

### Finance CSV (`fin`, P:14265-14284)
Export drawer «Hesabat ixracı» / «Sistem mövcud datadan hesabatı özü çıxarır», width `min(80vw,560px)`; select «Hesabat
tipi» preselected; hint «{type label} — {farm label} (yuxarıda seçilmiş bağ) | bütün bağlar · {n} sətir. «İxrac et»
faylı yükləyir.»; note «Fayl CSV UTF-8 (BOM) formatındadır — Excel birbaşa açır. Native .xlsx generasiyası backend
mərhələsindədir.» `fin` rows, newest first, active farm only: every `userFin` row (incl. void), every purchase
(«Anbar alışı · {type}»), every payment incl. void. Columns «Sənəd;Növ;Tarix;Bağ;Kateqoriya/Məhsul;Tərəf;Məbləğ
(₼);Ödəniş;Status;Qeyd», separator «;», amounts `mny` with comma; Ödəniş for expense / capex = «köhnə qeyd», «ödənildi»,
«qismən (qalıq X)» or «veriləcək» from the FIFO allocation ([[Finance Kassa Logic]]). File `agri-maliyye-{today}.csv`;
audit «Hesabat · ixrac · — → {file} ({n} sətir)»; toast «CSV yükləndi — Excel-də açılır». A view-only role still gets
the file, then the audit write is refused (toast «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.»).

## 4. Roles (P:7864-7878, P:8586-8588, P:7580-7587)

`_permOf(role, 'maliyye')`: Sahib 2; Mühasib default 2 (QS-065); Baxış default 1; Operator 0 (also forced to 0 by
`_opMoneyMig`, P:7876); Aqronom 0; custom roles per `cfgRolePerms` (owner data: «QA-S Baxış» 1). No Menecer role exists.
- Perm 0: no Maliyyə nav (P:8586).
- Perm 1: page head without the primary; the banner; `_cwCur` false (P:8588) hides «Ödə» / «Ödəniş al» (P:9150, P:9218,
  P:10935), «Maaş hesabla» (P:17026), «əvvəlki aylardan qalıq» pay (P:12012), «+ İlkin qalıq» (P:15891); kassa count
  needs perm 2 (P:12711). The row × (void) is not hidden: it opens the void modal, and the save is refused.
- Central write gate `persistUser` (P:7572-7600): a non-Sahib known role with perm 1 on the current view → nothing is
  written, toast «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.», audit «rədd edildi» «YALNIZ BAXIR rejimində
  yazı cəhdi — bloklandı». `_force` writes (lock save, migrations) pass. Every write without an audit gets an automatic
  one «dəyişiklik» / «avto-qeyd: {data names}»; every audit entry gets `rol`; a write without its own toast shows
  «Yadda saxlanıldı»; a storage failure shows «Yadda saxlanılMADI — brauzer yaddaşı doludur. …».
- Money visibility outside Maliyyə: `canSeeMoney()` (P:7871) = Sahib, unknown role, or perm > 0 on Maliyyə.

## 5. Finance drawer frame (markup P:4975-4986, P:6131-6137, logic P:8572, P:14786, P:16618-16665, P:17156)

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| overlay | P:4977 | fixed, `rgba(15,23,42,.38)`, z 50, flex end | no handler: outside click and Escape do nothing |
| panel | P:8572 | `height:100%;background:#fff;box-shadow:-12px 0 40px rgba(15,23,42,.18)`, animation `agriDrawer .24s`; phone (`M`) `width:100%`; else `min(80vw, {840px gelir / xerc / sermaye, 700px odenisler, 560px export})` | |
| head | P:4979-4985 | padding 20px 24px, border-bottom `#f1f5f9`; title 17px / 700; subtitle 12.5px `#64748b`; close × 34×34, icon 19px `#64748b` | titles (P:16619): «Yeni gəlir», «Yeni məsrəf», «Yeni sərmayə», «Kassa əməliyyatı»; subtitles (P:16664): «Nağd satış kassaya düşür; nisyə satış müştəri borcunu yaradır», «Kvartal bölgüsü maya dəyərinə gedir; «veriləcək» təchizatçı borcu yaradır», «Birdəfəlik qoyuluş (capex) — maya dəyərinə girmir», «Köçürmə, mədaxil-məxaric və sahibkar çıxışı kassa balansını dəyişir» |
| body | P:4986 | `flex:1;overflow-y:auto;padding:22px 24px` | |
| footer | P:6131-6137 | padding 18px 24px, border-top `#f1f5f9`, gap 10, right | «Ləğv et» ghost 14px / 600 `#334155` padding 10px 18px → `closeDrawer` (`drawer:null`, form kept, P:17156); save label (P:16660) «Gəliri qeyd et» / «Məsrəfi qeyd et» / «Sərmayəni qeyd et» / «Əməliyyatı qeyd et» |
| save style | P:16662 | 14px / 600, radius 9, padding 10px 18px; ok `#16a34a` white pointer; not ok (`!giOk`, `!xcOk`, `!srOk`, `!ksOk`) `#cbd5e1` white not-allowed | the click still calls `drawerSave`; each save returns at once when not ok |
| input lock | P:14786 | | a second click within 400 ms does nothing (`_svLock`) |

The four drawers open with a fresh form each time (P:16641-16644, fields on each page).

## 6. «Kassa icazəsi» modal (markup P:4411-4444, logic P:9593-9616)

Entry: the «Kassa icazəsi» cell of Reyestr users / staff (`_paySwOf`, P:9600-9602; cell text `_kpSumOf`: «Sahib — hər
yerdə», «İcazə yoxdur», or per farm «{farm without « Bağı»}: verir, qəbul edir | verir | qəbul edir» joined « · » + «dövr
kilidi»; colour `#94a3b8` when none, else `#15803d`, underlined). Click: Sahib row → toast «Sahib həmişə icazəlidir —
dəyişdirilmir.»; non-Sahib user → toast «Kassa icazəsini yalnız Sahib dəyişə bilər.»; else opens.

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| overlay / card | P:4413-4414 | `rgba(15,23,42,.42)`, z 65; card radius 16, padding 22, `max-width:440px;max-height:90vh;overflow:auto` (≥ 960 px the global CSS widens it to 880) | no outside click, no Escape |
| head | P:4415-4418 | tile 38×38 `#f0fdf4`, icon `wallet` `#15803d`; title «Kassa icazəsi» 16px / 700; name 12px `#64748b` | |
| text | P:4419 | 12.5px `#475569` | «İcazəsi olan şəxs pul verən və ya qəbul edən kimi seçilə bilər. İcazəsi olmayan həmin siyahılarda görünmür. Köhnə qeydlərə təsir etmir.» |
| farm card | P:4421-4428 | border `#e2e8f0`, radius 12, padding 12px 14px; farm 13px / 700; grid `repeat(auto-fit,minmax(150px,1fr))` gap 8 | farms: a system user's scope farm (all farms for «Bütün bağlar» or an unknown scope); staff: their farm |
| switches | P:4424-4425 | buttons min-height 44, «Pul verir» / «Pul qəbul edir»; switch 40×22 radius 11, on `#16a34a` off `#cbd5e1`, knob 18 white | toggles `userRegOff['kperm|out|in|{name}|{farm}']`; audit «İstifadəçilər · kassa icazəsi verildi|alındı · {name} · {farm} · pul verir|pul qəbul edir»; toast «{name} — {farm}: pul vermə|pul qəbulu icazəsi verildi|alındı» |
| note | P:4431, P:9614 | 11.5px `#64748b` | system user: «Bağlararası köçürmədə pul göndərən kimi yalnız sistem istifadəçiləri seçilir — bu şəxs «Pul verir» icazəsi olan bağdan göndərə bilər.»; staff: «Bu şəxs işçidir (sistem istifadəçisi deyil) — bağlararası köçürmədə pul göndərən kimi seçilmir.» |
| delegate | P:4432-4437 | system users only; amber box; switch «Dövr kilidini idarə edir»; note «Yalnız irəli çəkə bilər (yeni dövrü bağlamaq). Bağlı dövrü açmaq yalnız Sahibdədir. Hər dəyişiklik sizə xəbərdarlıq kimi gəlir.» | [[Finance Period Lock Logic]] §5 |
| «Bağla» | P:4440 | `#0f172a` white, radius 9, padding 10px 18px, min-height 44, 14px / 600 | `kpAsk = null` |

## Live checks
2026-11-07, `node scripts/parity/fin-a/tabs-lock.mjs 1280 all` and `… 390 tabs` (owner data `agri-data-2026-11-03.json`):
- Bar (Sahib, Gəlir): sticky top 60px, z 25, `#f8fafc`; tabs Gəlir 59×36 `#16a34a` / white, Məsrəf 77×36, Kassa 70×36,
  Maya 66×36 `#fff` / `#475569` border `#e2e8f0`, «Daha çox ▾» 105×36 dashed; chip 104×36. Open: Gəlir · Məsrəf · Kassa ·
  Maya · Sərmayə · Göndərmələr · Saxlama lotları · Ziyan · «Daha az ▴». Picking Sərmayə closes the list and keeps
  «Sərmayə» after Maya (same for the other three).
- Head: Gəlir / Məsrəf / Kassa / Sərmayə subtitles and buttons «İxrac» + primary as in §3; Maya «İxrac» only and empty
  subtitle; Göndərmələr «Yeni satış (göndərmə)», Saxlama lotları «Yeni lot», Ziyan «Yeni», all three with empty
  subtitles. «İxrac» opens «Hesabat ixracı» with type `fin` (Gəlir), `maya` (Maya), `ziyan` (Ziyan).
- Drawers: overlay `rgba(15,23,42,.38)` z 50; Gəlir / Məsrəf / Sərmayə 840 wide, Kassa 700; footer «Ləğv et» + grey
  save (`#cbd5e1`, not-allowed) on open; Escape and a click outside keep them open. In «Bütün bağlar» «Yeni məsrəf»
  opens with farm `f1`.
- Roles: Sahib and both Mühasib logins: «Yeni gəlir», 15 «Ödə» and 20 × on Məsrəf, «Maaş hesabla», «Kassanı say»;
  Operator and Aqronom have no Maliyyə nav; custom Baxış: only «İxrac», the view-only banner, 0 «Ödə», 10 × (shown), no
  «Maaş hesabla», no «Kassanı say»; its × opens «Maliyyə qeydini ləğv et?» and the save gives toast «Rolunuz bu modulda
  YALNIZ BAXIR — dəyişiklik yazılmadı.» and closes the modal.
- «Kassa icazəsi»: Sahib cell → toast «Sahib həmişə icazəlidir — dəyişdirilmir.»; «Rəşad Hüseynov» → modal 880 × 448
  (z 65) with «Quba Bağı», the system-user note and the delegate block; «Pul verir» → toast «Rəşad Hüseynov — Quba Bağı:
  pul vermə icazəsi verildi». Mühasib → toast «Kassa icazəsini yalnız Sahib dəyişə bilər.»
- 390 px: same tabs and sizes; the row scrolls sideways (scroll width 527 in a 362 px row); heads and buttons as at 1280.
- Not verified live: the CSV file content (no download captured); the storage-full toast.

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything»: permissions per role and module (AN-12 effective permissions), the
kassa permission per person × farm × direction for every person picker (AN-116, extends AN-91), doc numbers (per-org
sequence, never reused; the prototype counts rows, D-22), the finance CSV (AN-115), the payment state column of the CSV
(AN-93). Pure display stays in the frontend: money / date / kg formatting, the tab bar and «Daha çox», subtitles,
hiding write controls for a read-only role (the backend still answers 403).
