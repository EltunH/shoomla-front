---
type: prototype
updated: 2026-12-03
tags: [prototype, audit, audit-jurnali, logic-map]
---
# Audit jurnalı - prototype logic map

The exact logic of the «Audit jurnalı» screen (view `audit`) in the canonical prototype `sources/agri FMS.dc.html` (owner
export 2026-11-03, repo copy): page head and «İxrac», the filter bar (text search, date range, reversed-range badge,
count, «× Təmizlə»), the empty state, the table (head, sort, rows, action badge, «Bax»), paging («Daha … göstər»), the
detail modal «Audit qeydinin təfsilatı» (fields and the diff parts), every place that writes a journal row, each role,
orchards, 1280 vs phone, and what the real backend gives. Owner rule [[Working Rules]] «Prototype logic map»: the LG
slices read this page, not the prototype code; the live check stays. Every line names its P:line (prototype), a backend
file:line (repo `C:\Users\user\Desktop\Shoomla Backend`, head `cdf45683`) or a measured value; re-check the P:lines
after a new owner export.

Covered: markup P:2845-2891 (`vAudit`), P:446-484 (detail modal); logic P:10122-10182, bindings P:17143-17152, view
flag P:16960; seed `baseAudit` P:7066-7073, getter `audit` P:7924, `nowStr` P:7923, `currentUserName` P:7853-7856,
`currentUserRole` P:7890; writes: `persistUser` P:7578-7593 (refusal, auto row, support routing, role stamp),
P:7557-7563 (support sessions), sign-in / sign-out P:16719-16735, support sign-in P:8386-8390, and the module writes in
§9; roles P:7858-7871, view guard P:8584-8593, nav P:6998, page head P:8668, P:8674, P:16620, P:16791;
export P:14229-14287; scroll lock P:8492; sort helpers P:9025-9031.

Neighbours (not repeated here): [[Shell Logic]] (page head frame, nav, view guard, `M`), [[Field Work Journal Logic]] §7
(the export drawer and every export type), [[Dashboard Logic]] §1 (the same «İxrac» page button on an export view),
[[Registry Users Logic]] (users, roles and the role matrix, whose changes are journal rows).

## 1. Where it lives, roles, page head

| element | P:line | value |
|---|---|---|
| nav item | P:6998 | id `audit`, «Audit jurnalı» / «Audit Log», icon `history`, last of the module list |
| view flag | P:16960 | `vAudit = view === 'audit'` |
| title / sub | P:8668 | «Audit jurnalı» / «Dəyişməz əməliyyat izi» (same frame and styles as every page head, [[Shell Logic]]) |
| header button | P:16620, P:8674 | `isExportView = ['dashboard','audit'].includes(view)` → one green «İxrac» (live `rgb(22,163,74)` / white); click opens the export drawer (§8); `actionMap.audit = 'İxrac'` |
| read-only banner | P:16791 | never here: `roBannerHas = !_cwCur && !isExportView && view !== 'dashboard'` (live qa-baxis: no banner line) |
| scroll lock | P:8492 | an open detail modal (`audDetail`) locks the page scroll like every modal |
| farm | P:10122-10182 | no farm filter anywhere: the journal is the whole organisation for every orchard (live: «Bütün bağlar», Şamaxı Bağı, QA-Bağ all «1882 / 1882 …») |

| role | P:line | audit |
|---|---|---|
| Sahib | P:7864 | 2 (sees it) |
| Mühasib | P:7867 | default 1 (QS-065); the owner data overrides it to 0 (`cfgRolePerms.Mühasib.audit = 0`, owner export): live test@ and qa-muhasib have no «Audit jurnalı» item |
| Baxış | P:7868 | 1. A custom role starts at 0 (P:7869) until the matrix opens it: live qa-baxis («QA-S Baxış», `audit: 1` in the owner data `cfgRolePerms`) sees the item and the page, «İxrac» with all 10 export types |
| Aqronom | P:7866 | 0: no nav item (live qa-aqronom); the view guard P:8591-8593 moves any route to the first allowed view, toast «Bu modul rolunuza açıq deyil.» |
| Operator (briqadir) | P:7865 | 0: same (live kamran, qa-operator) |
| Menecer | P:7858 | no such role in the prototype (`roleNamesAll` = Sahib, Operator (briqadir), Aqronom, Baxış + the owner's custom roles) |
| unknown role | P:8586 | `_navAllowed = null` → sees every module (old demo accounts) |
| money | P:14231-14232 | the page itself has no money gate; the export drops `fin`, `maya`, `mayaiz`, `audit` for a role without `canSeeMoney()` (P:7871) |

Rows per role: the prototype shows every row to every reader (P:10127 `auditAll = this.audit`, no role or farm
narrowing): live qa-baxis (scope QA-SEZON) sees «Elçin Şəfa · Giriş · giriş etdi · sahib@agroshefa.az». The backend
narrows (§11).

## 2. Data: the journal rows

| element | P:line | value |
|---|---|---|
| row shape | P:7066-7073, P:7593 | `{ who, module, action, diff, when, rol? , saImp? }`; `when` = «DD.MM.YYYY HH:mm» local (`nowStr` P:7923); `diff` one line (no `\n` in the 1 875 owner rows; the parser still splits lines, §7) |
| list | P:7924 | `audit = [...userAudit, ...baseAudit]`: written rows newest first (every write prepends), then the 6 seed rows |
| seed | P:7066-7073 | 6 «kağız-dəftər» rows of May 2026 (Günel Rəhimova «Gəlir · təsdiqləndi · qaralama → təsdiqlənmiş» 14.05.2026 10:24 … Elçin Şəfa «İstifadəçilər · rol dəyişdi · Operator → Menecer» 11.05.2026 08:50), no `rol`; kept on purpose when the demo finance layer was switched off (P:7254) |
| role stamp | P:7593 | every row written without `rol` gets `rol = currentUserRole()` (the role of the signed-in user at write time; P:7890 looks it up by name, so a failed sign-in row of an unknown e-mail gets the role of the user still in state: live «resadd@agroshefa.az · ⛔ giriş cəhdi» shows «Rol: Sahib») |
| immutability | P:2848 | no edit or delete anywhere; «Dəyişməz jurnal — qeydlər silinmir, yalnız əlavə olunur» |
| owner data | owner export | 1 875 rows (1 882 live: + the 6 seed rows + the run's own sign-in row), 143 module · action pairs, months 07..11.2026 (07: 54, 08: 664, 09: 273, 10: 883, 11: 1); roles stamped: Sahib, Aqronom, Operator (briqadir), QA-S Baxış, Mühasib |

## 3. Filter bar (markup P:2848-2861)

| element | P:line | value |
|---|---|---|
| card | P:2847 | `agri-view`, bg `#fff`, border 1px `#e2e8f0`, radius 14, overflow hidden (live) |
| bar | P:2848 | padding 14px 20px, border-bottom 1px `#f1f5f9`, flex, align center, gap 9, 13px `#64748b`, wrap |
| lock line | P:2848 | icon `lock` 15 `#16a34a` + «Dəyişməz jurnal — qeydlər silinmir, yalnız əlavə olunur» |
| right group | P:2849 | margin-left auto, flex, gap 8, wrap |
| search | P:2850, P:17146 | text input, value `audQ`, placeholder «jurnalda axtar — kim / modul / dəyişiklik…», width 210, border 1px `#e2e8f0`, radius 8, padding 6px 10px, 12.5px; each change `{audQ: value, audLimit: 50}` (live: limit 100 → 50) |
| «Tarix:» | P:2851 | 12px `#64748b` 600 |
| from | P:2852, P:17144 | `input.agri-dinp type=date`, value `audFrom`, padding 6px 9px, radius 8, 12.5px; change `{auditFrom}` (limit NOT reset, live 100 rows kept) |
| dash | P:2853 | «—» `#cbd5e1` |
| to | P:2854, P:17144 | same, value `audTo`, change `{auditTo}` |
| reversed badge | P:2855-2857, P:10132 | only when `audFrom && audTo && audFrom > audTo` (string compare of ISO days): `alert-triangle` 12 + «Aralıq tərsdir», 11.5px 700 `#b91c1c` on `#fef2f2`, border `#fecaca`, radius 7, padding 4px 10px (live `rgb(254,242,242)` / `rgb(185,28,28)`) |
| count | P:2858, P:17147 | «{shown} / {all} qeyd» + « (o cümlədən {6} ilkin demo qeydi)» while `baseAudit` is not empty + « · göstərilir {rows on screen}» when more remain; `#dcfce7` / `#15803d`, radius 7, padding 4px 10px, 11.5px 700, tnum. `shown` = rows after range + search; `all` = the whole journal, unfiltered |
| «× Təmizlə» | P:2859, P:17145 | border 1px `#e2e8f0`, bg `#fff`, radius 8, padding 6px 11px, 12px 600 `#475569`; click `{auditFrom: null, auditTo: null, audQ: ''}` → default window back, search empty; the sort and `audLimit` stay |

Defaults (P:10123-10125): `audFrom = auditFrom || today − 1 month` (`setMonth(month − 1)`, P:10124), `audTo = auditTo ||
today` (P:7977). Live 2026-12-03: «2026-11-03» / «2026-12-03», «2 / 1882 qeyd (o cümlədən 6 ilkin demo qeydi)»: the
run's own sign-in row and the owner's 03.11.2026 12:51 sign-in (the window is inclusive by day).

Filter (P:10126, P:10130-10131): a row passes when `audIsoOf(when)` (DD.MM.YYYY → YYYY-MM-DD, P:10126; a `when` that
does not parse gives '' and the row never shows) is within `[audFrom, audTo]` and, when the search is not blank, the
lower-cased «who module action diff when rol» contains the trimmed lower-cased search (P:10129). Any length counts (one
letter filters).

## 4. Empty state (P:2862-2867)

| element | P:line | value |
|---|---|---|
| condition | P:17152 | `auditEmpty = auditRows.length === 0`: any empty result (range, reversed range, search with no hit) |
| block | P:2863-2866 | column, center, gap 9, padding 36px 20px; icon `calendar-x` 32 `#cbd5e1`; «Seçilmiş aralıqda qeyd yoxdur» 13px `#64748b` 600 (the same text for a search with no hit, live «zzz-yoxdur») |
| table head | P:2868-2873 | stays under the empty block (live: head row present, no body rows) |

## 5. Table (markup P:2868-2888, logic P:10171-10182)

| element | P:line | value |
|---|---|---|
| scroller | P:2868 | `overflow-x: auto` with `transform: scaleY(-1)` on the box and again on the table: the horizontal scrollbar sits on top (P:10169-10170 «yuxarı scrollbar») |
| table | P:2868 | width 100 %, collapse, `table-layout: fixed`, min-width 900; live 1280: card 984, table 982, no scroll; 390: card 362, box 360, table 900 (scrolls inside), page 390 (no page overflow) |
| head row | P:2869 | bg `#f8fafc` |
| sortable heads | P:10173-10176 | «Kim», «Nə vaxt», «Modul», «Əməliyyat»: padding 9px 8px, 10.5px 700, letter-spacing .06em, uppercase, `#94a3b8`, nowrap, cursor pointer, user-select none; widths Kim 180 (padding-left 20), Nə vaxt 140, Modul 120, Əməliyyat 132 centred (live 1280 exactly these) |
| «Köhnə → Yeni» | P:2871 | same style, not sortable (cursor auto), takes the rest (live 346 at 1280) |
| «Bax» | P:2872 | right aligned, padding-right 16, sticky right 0, bg `#f8fafc`, width 64 |
| row | P:2876 | `agri-row`, border-top 1px `#f1f5f9`, cursor pointer; click `{audDetail: row}` (P:10180) |
| Kim | P:2877, P:10182 | avatar 32 circle `#f1f5f9`, `#475569` 10px 700, initials = first letter of the first two words of `who` (live «EŞ», «QA», one word → «r» for «resadd@agroshefa.az», «S» for «Sistem»); name 13px 600 `#0f172a`, ellipsis, title = name; cell padding 10px 8px 10px 20px |
| Nə vaxt | P:2878 | `when` as stored, 12px `#64748b`, nowrap, tnum |
| Modul | P:2879 | 12.5px `#475569`, ellipsis, title |
| Əməliyyat | P:2880, P:10181 | badge padding 2px 9px, radius 6, 11.5px 600: `ləğv edildi` / `silindi` `#fee2e2` / `#b91c1c`; `təsdiqləndi` `#dcfce7` / `#15803d`; any other `#f1f5f9` / `#475569` (live «giriş etdi» grey; «rədd edildi» and «⛔ giriş cəhdi» grey too) |
| Köhnə → Yeni | P:2881 | the whole `diff` on one line, 12.5px `#475569`, ellipsis, title = full text, tnum |
| Bax | P:2882-2883 | sticky right, bg `#fff`, border-left 1px `#f1f5f9`, padding 8px 16px 8px 8px; button 32 × 32, border `#bfdbfe`, bg `#eff6ff`, radius 7, icon `eye` 13 `#2563eb`, title «Ətraflı bax»; click stops the row click and opens the same modal (P:10180) |

Sort (P:9025-9031, P:10172): `s.sort` is one object for the whole app `{table, key, dir}` (start `{null, null, asc}`,
P:6958). Without `table === 'aud'` the rows keep the list order (newest written first, seed last). A head click: the same
key while `asc` → `desc`, anything else → `asc` (live Kim: ↑, ↓, ↑ on the third click). Head label gets « ↑» / « ↓».
Values: `when` → «YYYY-MM-DD HH:mm» (P:10171), the others the lower-cased text; plain JS `<` compare (code points, not
locale: live Əməliyyat ↓ starts with «⛔ giriş cəhdi»). Live: Nə vaxt ↑ starts with the seed «11.05.2026 08:50 ·
İstifadəçilər · rol dəyişdi»; Modul ↑ «Anbar · anbara qaytarıldı»; Modul ↓ «Əməliyyatlar». The sort survives filter
changes and «Təmizlə»; a sort click on another table drops it.

## 6. Paging (P:2889, P:10177-10179, P:17148)

| element | P:line | value |
|---|---|---|
| limit | P:10178 | `_audLim = max(50, audLimit or 50)`; rows = first `_audLim` of the sorted list |
| «more» | P:2889, P:17148 | shown while rows remain: wrapper center, padding 14, border-top 1px `#f1f5f9`; button border `#e2e8f0`, radius 9, padding 10px 18px, min-height 44, 13px 600 `#334155`: «Daha {min(50, rest)} göstər ({rest} qalıb)»; click `audLimit = _audLim + 50` |
| live | run | from 2026-01-01: «1882 / 1882 qeyd (o cümlədən 6 ilkin demo qeydi) · göstərilir 50», 50 rows; one click → 100 rows, «Daha 50 göstər (1782 qalıb)», count «· göstərilir 100» |
| reset | P:17146, P:16735 | only a search change resets to 50; sign-out sets `audLimit: 100` (so the next sign-in starts at 100 rows, a quirk not to copy) |

## 7. Detail modal «Audit qeydinin təfsilatı» (markup P:446-484, logic P:10133-10168)

| element | P:line | value |
|---|---|---|
| open | P:10180 | row click or «Bax» → `{audDetail: row}` |
| overlay | P:448 | fixed, inset 0, `rgba(15,23,42,.5)`, z 80, centred, padding 20; no click handler: an outside click does nothing (live: still open) |
| Escape | P:8394 | no Escape handler for this modal (the only keydown listener is the number guard): live still open after Escape |
| close | P:453, P:10136 | × button (icon `x` 18 `#94a3b8`, no border) → `{audDetail: null}`; sign-out also clears it (P:16735) |
| card | P:449 | `agri-modal-card`, bg `#fff`, radius 16, max-width 880, padding 22px 26px, max-height 85vh, overflow-y auto, fade .18s; live 880 wide at 1280, 350 at 390 |
| header | P:450-454 | icon box 36 radius 10 `#f0fdf4` with `history` 17 `#16a34a`; «Audit qeydinin təfsilatı» 16px 700 |
| layout | P:455, P:465, P:17150-17151 | desktop `display: grid; grid-template-columns: 1fr 1.25fr; gap: 0 30px; align-items: start` (live 348 + 434); phone (`M`, vw < 820) no grid, the right column `margin-top: 14px` (live block, 14px) |
| section heads | P:457, P:466 | «Qeyd», «Dəyişiklik — təfərrüat»: 11px uppercase .03em `#94a3b8` 700, padding-bottom 4, border-bottom 1px `#f1f5f9` |
| field rows | P:459-461 | flex gap 12, padding 8px 0, border-bottom 1px `#f8fafc`; key width 92, 11px uppercase .03em `#94a3b8` 700; value 13px `#0f172a` 500 |
| fields | P:10137-10143 | «Kim» `who` · «Rol» `rol` or «— (köhnə qeyd — rol yazılmayıb)» (live seed row Tural Babayev) · «Modul» · «Əməliyyat» · «Nə vaxt»; each «—» when empty |
| part rows | P:469-471 | key width 150, 11px uppercase .02em; value 13px 500 tnum, break-word; the `dp.plain` branch (P:474-478) is dead: every part has `kv: true` (P:10163-10165) |

Diff parts (P:10145-10168): `diff` (or «—») is split into lines; each line trimmed, empty skipped, a leading «— → »
removed; split on « · »; a part «—» or «-» skipped. A part matching `^([^:]{2,30}):\s(.+)$` → key = the text before the
colon with its first letter upper-cased, value = the rest (a value that is a raw farm id `f\d+` shows the farm's name).
The first part without a key → «Sənəd». Later parts without a key get a label: «ödənildi», «ödənilib», «veriləcək»,
«nisyə», «köhnə qeyd…» → «Ödəniş statusu»; «ümumi bağ», «{n} kvartal» → «Xərcin əhatəsi»; «materialsız» → «Material»;
«ləğv…» → «Ləğv»; «fakt…» → «Fakt»; «bağ salınma…» → «Təsnifat»; else «Məlumat». The first part with a key does not use
up «Sənəd» (live QS-022: «QS-022 sahib qərarı 25.10: Mühasib» → key, then «Maliyyə → tam» → «Sənəd»).

Live parts (1280): «Texnika · yaradıldı» «— → Test aqreqati (Qoşqu) · 14 000 ₼ · sayğac 0 h» → Sənəd «Test aqreqati
(Qoşqu)», Məlumat «14 000 ₼», Məlumat «sayğac 0 h»; «ödənildi» ÖD-054 → Sənəd «ÖD-054 Trans Logistik 1 ₼», Məlumat
«ümumi (köhnədən yeniyə)», «Ödənişi tapşıran», «Ödəyən», «Kassa»; «tara qəbzi (avto)» → «TA-032 göndərmə» key (the colon
rule), «Satışa bağlı»; «avto-qeyd: …» → key «Avto-qeyd»; «rədd edildi» → Sənəd «YALNIZ BAXIR rejimində yazı cəhdi —
bloklandı». Box 880 × 308 for a short row.

## 8. Export («İxrac», P:16620, P:14229-14287)

| element | P:line | value |
|---|---|---|
| open | P:16620, P:16657 | the page button opens the shared «Hesabat ixracı» drawer; type starts at `fin` (no `exType` preset for this page; live «Maliyyə qeydləri … — Quba Bağı (yuxarıda seçilmiş bağ) · 168 sətir.») |
| audit type | P:14232 | option «Audit jurnalı» (`audit`); hidden without `canSeeMoney()` |
| rows | P:14252 | header «Kim», «Modul», «Əməliyyat», «Dəyişiklik», «Nə vaxt», then EVERY journal row (`this.audit`): the page's range, search and sort are ignored, and so is the orchard although the hint names it (live «Audit jurnalı — Quba Bağı (yuxarıda seçilmiş bağ) · 1882 sətir. «İxrac et» faylı yükləyir.») |
| file | P:14280-14282 | CSV UTF-8 BOM, `;`, every cell quoted, CRLF; name `agri-audit-{YYYY-MM-DD}.csv` |
| own row | P:14284 | the download writes «Hesabat · ixrac · — → {file} ({n} sətir)», toast «CSV yükləndi — Excel-də açılır» |
| note | P:5736 | the drawer line «Fayl CSV UTF-8 (BOM) formatındadır — Excel birbaşa açır. Native .xlsx generasiyası backend mərhələsindədir.» |

## 9. What writes a journal row (module · action, P:line)

Central (P:7578-7593): a write by a role whose cell on the current view is 1 («baxır») is refused: toast «Rolunuz bu
modulda YALNIZ BAXIR — dəyişiklik yazılmadı.» and a row `{module: nav label of the view or «Sistem», action: «rədd
edildi», diff: «YALNIZ BAXIR rejimində yazı cəhdi — bloklandı»}` (P:7585). A write that brings no row of its own gets
`{module: nav label of the view, action: «dəyişiklik», diff: «avto-qeyd: {up to 4 store names}»}` (P:7588-7591; store
names from the `_kl` map, e.g. «sahə işi jurnalı», «xəbərdarlıq «görüldü»»; owner data: «Xəbərdarlıqlar · dəyişiklik» 99
rows). Support sessions (P:7557-7563): mode A re-stamps new rows `who «Shoomla dəstək ({admin})», rol «Shoomla dəstək»`;
mode B moves them out of the customer journal into the platform journal. Then the role stamp (P:7593).

| module | action(s) | P:line |
|---|---|---|
| Giriş | giriş etdi (diff = e-mail); ⛔ giriş cəhdi (deaktiv hesab / hesab dondurulub / qeydsiz e-poçt / rolda modul yoxdur); çıxış etdi; dəstək girişi | P:16721-16733, P:16735, P:8390 |
| Sistem | lisenziya yeniləndi | P:8635 |
| İstifadəçilər | icazə dəyişdi; rol dəyişdi (seed); silindi (rol); aktivləşdirildi / deaktiv edildi; kassa icazəsi verildi / alındı; dövr kilidi həvalə edildi / həvaləsi alındı | P:7863, P:7877, P:10115, P:7072, P:10120, P:10081, P:9605, P:9613 |
| Reyestr | yaradıldı; redaktə / redaktə edildi; silindi (field-by-field copy «{növ}: {ad} · surət — …», helper `AUD`); aktivləşdirildi / deaktiv edildi; tip dəyişdi; miqrasiya; import; ixrac | P:11148, P:13913, P:14032, P:14094, P:15486, P:15493, P:16442, P:16450, P:16493, P:9649-9674, P:9619, P:9739, P:7875, P:7702, P:7744, P:9562, P:14321 |
| Tənzimləmələr | dəyişdirildi («{label}: {old} → {new}», helper `_cfgAud`); təmizləndi; maaş uçotu başlanğıcı | P:9972-9994, P:7666, P:16877 |
| Bağlar & Torpaq | yaradıldı; düzəliş (and renumber «araya salma»); silindi; arxivə göndərildi; arxivdən qaytarıldı | P:8645, P:13108, P:13124, P:13179, P:13249, P:13242, P:13258 |
| Əkmələr | yaradıldı / düzəliş; silindi; itki; itki ləğv edildi; itki yenidən açıldı; ağac köçürüldü; yenidən əkin (replant); yeri dolduruldu (avto); yeri doldurulub (işarə); sezon bağlandı; sezon yenidən açıldı; sort yığımı; yığım pəncərəsi; məhsuldarlıq ili | P:13489, P:13210-13215, P:13519, P:13895, P:13649, P:13663, P:13900, P:13646, P:13713, P:13535, P:13692, P:7316, P:7325, P:7330, P:7300, P:7291 |
| Sahə işləri | yaradıldı; tamamlandı; ləğv edildi; davamiyyət yazıldı / düzəlişi (+ « — TƏSDİQ GÖZLƏYİR»); davamiyyət təsdiqləndi; su faktı; PHI partiyası həll edildi; PHI həll geri alındı | P:14212, P:15243, P:14826, P:14594, P:14601, P:15328, P:15314, P:15312 |
| Materiallar & Anbar | alış; qiymət verildi; sayım; sayım düzəlişi; transfer; ləğv edildi; yaradıldı (avto); tara qəbzi / tara qəbzi (avto); tara sayımı; tara növü yaradıldı / dəyişdirildi / silindi / aktivləşdirildi / deaktiv edildi (helper `_tAud`) | P:14227, P:11955, P:14854, P:14862, P:15472, P:16310, P:11680, P:15714, P:15720, P:11679, P:11705, P:11736-11740, P:11491 |
| Anbar | anbara qaytarıldı; ziyan yazıldı; yararsız → maya | P:10279, P:10266, P:10261 |
| Gəlir · Məsrəf · Sərmayə · Kassa & Balanslar · Maliyyə | yaradıldı; yaradıldı (avto) / (maaş); ilkin sərmayə; ləğv edildi (module by record kind, P:16317); ödənildi / ödəniş alındı; köçürmə / sahibkar çıxışı / mədaxil / məxaric (`opLabel`); kassa sayımı; ilkin qalıq / ilkin qalıq ləğv; dəyişdirildi; lot yaradıldı (alış); lot yekunlaşdı / yenidən açıldı; göndərmə bağlandı / yenidən açıldı; dövr bağlandı / kilid götürüldü; kilid bildirişi görüldü; tarix dəyişdi; sezon dəyişikliyi; miqrasiya | P:15724, P:15852, P:15887, P:15194, P:15203, P:11686, P:12070, P:10965, P:16307, P:16317, P:12071, P:14227, P:15996-16002, P:15960-15961, P:12729, P:15908, P:15911, P:9242, P:16254, P:12385, P:12450, P:12464, P:16240, P:16242, P:16142, P:16137, P:16103, P:7348, P:7340 |
| Maya | proqnoz | P:12227, P:12237 |
| Ziyan | yaradıldı; silindi; kateqoriya (Reyestr delete helper) | P:13871, P:13888, P:9667 |
| Aqronomluq | tövsiyə; nəticə; hədəf siyahısı; görülüb | P:11926, P:11844, P:11935 |
| Suvarma | qrafik yaradıldı / sonlandırıldı / silindi; suvarma yazıldı / ləğv edildi | P:10368, P:10376, P:10372, P:10398, P:10408 |
| Göllər | yaradıldı / redaktə; silindi; arxivə göndərildi / arxivdən qaytarıldı; doldurma / səviyyə ölçüsü / suvarma (move kind); ləğv edildi | P:10488, P:10470, P:10469, P:10473, P:10569-10570, P:10579 |
| Texnika | yaradıldı; redaktə; silindi; baxım | P:11176, P:11170, P:11199, P:11194 |
| Yanacaq | yaradıldı (tank, purchase, issue, return); redaktə; silindi; sayım (helper `_fuAud`) | P:11274, P:11331, P:11354, P:11381, P:11405, P:11326, P:11410, P:11395 |
| Hesabat | ixrac (every export download) | P:14284 |

Owner data pairs with no writer in today's code (older prototype versions, kept as history): «Reyestr · ödəmə icazəsi
verildi / alındı», «Məsrəf · maaş təsdiqləndi (avto)», «Əkmələr · itki qeydi silindi», «Ziyan · bərpa», «Ziyan · dəyər
(bərpa)», «Texnika · sayım», «Texnika · dəyişiklik» (grep of the repo copy, 2026-12-03).

## 10. Edge behaviour

- Reversed range (live 2026-12-31 … 2026-01-01): badge «Aralıq tərsdir», count «0 / 1882 …», empty block; no request
  concept (client filter).
- Range with no rows (2020-01): «0 / 1882 …», empty block, no badge. One day with no rows (2026-07-01): the same.
- Search: «giriş» and «Giriş» 556; «GİRİŞ» 0 (`toLowerCase` turns «İ» into «i̇», a quirk not to copy); «Sahib» 1 826
  (matches the `rol` stamp too); «17.07.2026» 2 (matches `when`); «  texnika  » 58 (trimmed); «zzz-yoxdur» 0 → empty.
- The search only narrows the date window: a row outside the range never shows, whatever the search.
- «× Təmizlə» after a range and search (live): back to «2026-11-03» / «2026-12-03», search empty, «2 / 1882 …».
- A `when` without «DD.MM.YYYY» at the start never shows (P:10126); none in the owner data.
- Orchards: no effect (live every orchard «1882 / 1882 …» on the wide range).
- Phone 390: the filter bar wraps (inputs keep 210 / 135), the table scrolls inside its 360 box with the scrollbar on
  top, the modal is one column; no page overflow.

## Live checks

2026-12-03, owner export `agri-data-2026-11-03.json`, prototype served from `sources/` on 8090:
`scripts/parity/lg/lg0-audit-proto.mjs` (outputs in `scripts/parity/lg/out/`: `lg0-audit-proto-1280.txt` Sahib head,
default window, wide range and paging, every sort, search, reversed and empty ranges, «Təmizlə», ten modal rows, Escape /
outside click / ×, the export drawer, three orchards; `-1280-roles.txt` six roles; `-390.txt` the same at 390).
Everything in §1-§10 marked «live» is from these files.

Not verified live: a modal row whose diff has several lines (no such row in the owner data); support sessions A / B
(needs a Super Admin session); the money gate of the audit export (no audit-reading role without money in the owner
data); the role guard on a direct jump (the prototype has no URL per view); qa-baxis at 390 (the phone menu click timed
out in the run, 1280 covers the role); column widths at 390 (the measured head widths do not add up to the table width).

## 11. What the app gets from the backend (not frontend formulas)

Backend `src/modules/audit/`: `GET /v1/audit` (controller `controllers/audit.controller.ts:23-34`,
`@Requires(NavModule.AUDIT, Action.READ)`), query `AuditListQueryDTO` (`models/audit-entry/audit-list-query.dto.ts:19-80`
+ `page` / `limit` from `common/models/pagination-query.dto.ts:15-41`), service `services/audit-journal.service.ts:26-37`,
repo `repos/audit.repo.ts:21-134`. Answer: `data` = the row array, `meta {requestId, page, limit, total, totalCapped}`
(live `scripts/parity/lg/out/lg0-backend.txt`). Rows newest first: `ORDER BY occurred_at DESC, id DESC` (repo :76). No
write route; rows are written by `AuditWriterService` in the same transaction as each business write.

| element | backend param · field | note |
|---|---|---|
| date range | `from`, `to`: an instant with its zone (`2026-11-01T00:00:00+04:00` or `…Z`; a bare day or a zoneless time → 422, live) | default window `to − 1 month … now` (repo :39-41, live default = 133 rows = the whole local journal); the app sends the picked days as the start of `from` and the end of `to` in the farm zone |
| reversed range | 422 `VALIDATION`, `rule: '3.15.5-range'`, message «The range is turned round: … is after …» (service :28-33, live); a future `from` with no `to` → the same 422 (live) | the app keeps the prototype badge «Aralıq tərsdir» and the empty list and does not call |
| search | `q`: at least 3 characters with three letters or digits in a row, at most 100 (dto :35-45); `q=ab`, `q=---` → 422 (live) | searches the actor name, the module CODE, the operation CODE, the diff fields / values and the role code (`audit_search_page`, repo :88-121): live `q=giriş` 0 rows, `q=login` 81. The prototype's Azerbaijani words («giriş», «yaradıldı», «Reyestr») are not stored: api-need (to file): search over the display labels, or a label → code list the app expands |
| module filter | `module` (repeatable, ≤ 50) | not in the prototype UI (vault 3.15.8 №3: UI set is the owner's choice); unknown code → empty page (live) |
| who / operation / object / farm / refusals | `actorId` (uuid), `operation` (one code), `entityId` (uuid, an object's history), `farmId` (uuid), `rejected` (`true` only refusals, `false` none; else 422) | none in the prototype UI; `rejected=true` live 14 rows `forbidden_read` (Operator on plantings, `errorCode FORBIDDEN_SCOPE`, `rule '4.3'`) |
| count | `meta.total` (filtered), `meta.totalCapped` (stops at 10 000, `audit.constant.ts:44`) | the prototype's «/ {all}» (the unfiltered journal) and «(o cümlədən 6 ilkin demo qeydi)» have no field: api-need (to file) `totalAll` if the owner keeps it (Q6); «10 000+» when capped |
| paging | `page` (≥ 1), `limit` 1-100, default 20 (`pagination.constant.ts:13-22`); `limit=101` → 422 (live) | «Daha 50 göstər» = next page with `limit=50`; «{rest} qalıb» = `total` − rows shown |
| sort | none (always newest first) | the prototype's four sortable heads: api-need (to file) `sort` = `occurredAt` / `actorName` / `sourceModule` / `operation` + `dir` |
| Kim | `actorKind` USER / SYSTEM / PLATFORM; `actorName` (the account's current name), `actorId` | SYSTEM → «Sistem» (P:7863 wording); PLATFORM → «Shoomla dəstək» (P:7560; the vendor's admin is never named, `audit-entry-response.dto.ts:10-14`); initials formatted by the app |
| Rol | `actorRole` OWNER / ACCOUNTANT / MANAGER / AGRONOMIST / OPERATOR / VIEWER, stamped at write time (dto :31-35) | null for SYSTEM / PLATFORM; the prototype's «— (köhnə qeyd — rol yazılmayıb)» applies to a null role |
| Nə vaxt | `occurredAt` (ISO instant) | the app formats «DD.MM.YYYY HH:mm» |
| Modul | `sourceModule` code: `agronomy`, `auth`, `field-work`, `finance`, `fuel`, `irrigation`, `land`, `machinery`, `materials`, `plantings`, `platform`, `report`, `settings:farm`, `tenure`, `registry:*` (12) (`audit.constant.ts:7-37`); refusal rows carry the route's permission subject (`plantings` live) | the app maps code → label. The prototype splits finance into Gəlir / Məsrəf / Sərmayə / Kassa & Balanslar / Maliyyə / Maya / Ziyan; the backend has one `finance`, and `fin_event_recorded` does not say the kind: api-need (to file) the record kind on finance rows (or a sub-module) |
| Əməliyyat | `operation` code (English, D16); 154 codes in the `*_OPERATION` constants of `agronomy`, `field-work`, `finance`, `imports`, `irrigation`, `land`, `machinery`, `materials`, `plantings`, `platform`, `registry`, `settings`, `tenure`, `users`; auth `login`, `logout`, `password_reset`, `refresh_reuse_detected`; refusals `forbidden_<action>` | the app labels each code (i18n az / en); badge colour by code: a `*_voided` / `*_cancelled` / `*_deleted` → red, `*_approved` → green, else grey (the prototype's three classes) |
| Köhnə → Yeni, parts | `diff [{field, old, new}]` (raw values: uuids, integers in cm / qəpik, enum codes, arrays; live `parcel_created` 12 fields with `productId` uuid), `reason`, `docNo` | the one-line text and the modal parts are formatted by the app per field (label, unit, «— → new» on create). Ids in the diff need names that survive a rename or delete: api-need (to file) display names for referenced ids in the row (or a snapshot label per field). `docNo` → the part «Sənəd»; `reason` → a part «Səbəb» |
| refusal fields | `errorCode`, `rule` (refusal rows only) | the prototype's «rədd edildi» / «⛔ giriş cəhdi» rows; failed sign-in rows in the backend: not verified (the dto says «failed logins», no live failed login was made) |
| export | none: no `/v1/audit/export` (grep of `src/`, vault 3.15.3 «hələ yoxdur»; `docs/backend/FINAL-2026-12.md:6422` lists `audit` as never requested) | api-need (to file): CSV of the current filter (vault 3.15.3: columns Kim · Modul · Əməliyyat · Dəyişiklik · Nə vaxt, `agri-audit-<date>.csv`, the export writes its own `report` row), money gate R-63 (`FINAL-2026-12.md:941`) |

Roles (backend `auth/models/rbac/rbac-matrix.ts`): OWNER :154, ACCOUNTANT :197, MANAGER :247, VIEWER :388 `READ_EXPORT`;
AGRONOMIST :295, OPERATOR :342 `NONE` → 403 `FORBIDDEN_SCOPE` (live). Rows per reader (`utils/audit-reader.helper.ts:18-69`,
repo :28-57): the owner reads every row; any other reader only the modules whose cells it reads, and never `auth`,
`platform`, `registry:users` (users, roles, sign-ins: the owner's) (live Mühasib / Menecer / Baxış `module=auth` → 0,
default 34 rows against the owner's 133); a reader of some farms only those farms' rows and no organisation-level rows
(`farm_id` null). The prototype shows every row to every reader (§1): the backend rule is stricter (Q3).

Prototype features the backend lacks (front-logic-first: the feature stays, the request goes to backend document 2):
label search, column sort, the unfiltered total, the finance kind, names for ids in the diff, the CSV export.

## Open questions for the owner (proposed, not filed)

- Q1 Search (P:10129: any length, Azerbaijani words; backend `q` ≥ 3 and codes only): a) send `q` from 3 characters
  with a hint under fewer, label search through a backend request; b) search only the rows already loaded. Default a.
- Q2 Filters the backend has and the prototype UI lacks (module, who, operation, «Rədd»): a) prototype set only (date +
  search); b) add module, operation and «Rədd» selects. Default a (vault 3.15.9: the UI set is the owner's choice).
- Q3 Rows per reader (prototype: everyone sees every row, sign-ins too, live qa-baxis; backend: modules the reader
  reads, no sign-ins, own farms): a) the backend rule; b) a backend request to widen it. Default a.
- Q4 Header orchard (prototype: the journal ignores it, live): a) same, no `farmId`; b) pass the header orchard
  (`farmId`, none under «Bütün bağlar»). Default a.
- Q5 Modal close (prototype: only ×; Escape and an outside click keep it open, live): a) same; b) Escape and an outside
  click close it too (read-only, nothing is lost). Default a.
- Q6 Count «{n} / {all} qeyd (o cümlədən 6 ilkin demo qeydi)» (P:17147): a) «{total} qeyd» («10 000+» when capped), no
  «/ all», no demo part; b) keep «/ all» through a backend request. Default a.
- Q7 Column sort (P:10172-10176; backend: newest first only): a) keep the four sortable heads, backend request for
  `sort` / `dir`; b) time order only, heads not clickable. Default a.
- Q8 Export scope (P:14252 exports every row whatever the filter and orchard, the hint still names the orchard; vault
  3.15.3: «cari filtr nəticəsi»): a) the current filter; b) the whole journal. Default a.
