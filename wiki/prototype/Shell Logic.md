---
type: prototype
updated: 2026-11-06
tags: [prototype, shell, logic-map]
---
# Shell - prototype logic map

The exact logic of the app frame around every module in the canonical prototype `sources/agri FMS.dc.html` (owner
export 2026-11-03): breakpoints and the phone preview, the header (sidebar toggle, logo, farm switcher with «Yeni bağ»
and «Lisenziya», global search, device toggle, language, bell, user), the sidebar (role visibility, view and farm
guards, active style, collapse, Reyestr sub-nav, phone drawer), the page head (title, subtitle, header buttons,
read-only banner), and the global infrastructure every map relies on: the drawer frame, the modal CSS rule, overlays,
the toast stack, the `persistUser` write gate with its default toast and auto-audit, and the global input guards.
Owner rule [[Working Rules]] «Prototype logic map»: a slice reads this page, not the prototype code; the live check
stays. Re-check the P:lines after a new owner export.

Covered: markup P:24-74 (CSS), P:163-287, P:4013-4014, P:4975-4986, P:6131-6137, P:6818-6866; logic P:7049,
P:7392, P:7536-7548, P:7572-7600, P:8393-8414, P:8466-8471, P:8505-8687, P:8831-8839, P:14323-14344, P:14785-14786,
P:16620-16662, P:16742-16761, P:16791, P:16879, P:16900, P:16966-16972, P:17125-17127, P:17154-17157. Only referenced:
sign-in, roles and scope ([[Auth Logic]]); Reyestr content and its sub-nav targets ([[Registry Logic]]); İmport /
İxrac per module ([[Registry Import Logic]] and the module maps); the alerts page; the dashboard; the export drawer.

## 1. Breakpoints and frame

| name | P:line | exact effect |
|---|---|---|
| `M` (phone layout) | P:8519 | `deviceOverride` set → `=== 'mobile'`; else `vw < 820`. The whole shell switches at 820 px |
| `vw` | P:6961, P:8463-8471 | `window.innerWidth`; resize writes it; crossing 820 also closes the phone nav (≥ 820) and clears `deviceOverride` |
| `previewPhone` | P:8520 | `deviceOverride === 'mobile'` on a ≥ 820 window: the app renders in a phone frame |
| `R.appShell` | P:8573 | `min-height:100vh`, background `#f8fafc` (preview: `#cbd5e1`, padding 22px 0) |
| `R.phoneFrame` | P:8574-8576 | preview: `width:412px; max-width:100%; margin:0 auto; height:calc(100vh - 44px); overflow-y:auto; border-radius:30px; box-shadow 0 0 0 1px #94a3b8, 0 30px 70px rgba(15,23,42,.30)`, `transform:translateZ(0)` (fixed children stay inside); else `display:contents` |
| `R.main` | P:8547 | `flex:1; min-width:0`; padding 26px 30px 60px (phone 16px 14px 88px, width 100%) |
| tables | P:63 | ≤ 820 px: every `main table` is a horizontal scroller (`display:block; overflow-x:auto; white-space:nowrap`) |
| touch | P:64-72 | `pointer:coarse`: `.agri-icbtn` 44 × 44 (else 32 × 32), inputs / selects / textareas 16px and min-height 44, every button min-height 44 |
| hover classes | P:30-34 | `.agri-row:hover` `#f8fafc`; `.agri-nav:hover` `#f0fdf4` / `#15803d`; `.agri-btn:hover` `#15803d`; `.agri-ghost:hover` `brightness(0.955)` |

## 2. Header (markup P:167-237)

`R.header` (P:8533): `position:sticky; top:0; z-index:30; height:60px`, white, border-bottom `#e2e8f0`, flex centre;
gap 16, padding 0 30px (phone gap 6, padding 0 12px). Order: logo block, farm switcher, search, spacer, device toggle,
language, bell, user.

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| logo block | P:168, P:8538 | flex gap 10, `flex:none`, width 212 (phone auto) | |
| sidebar toggle | P:169 | 34 × 34, transparent, radius 8, icon `panel-left` 19 `#475569` | `toggleSidebar` P:16743: phone → `mobileNavOpen` flips; desktop → `sidebarCollapsed` flips |
| logo | P:170-172, P:8534 | square 30 radius 8 `#16a34a`, `sprout` 19 white; word «agri» 18px / 700 `#15803d` (hidden on the phone) | |
| farm button | P:176-180, P:8535-8536 | border `#e2e8f0`, white, radius 9, padding 7px 13px (phone 7px 9px, min-height 40), gap 9 (phone 6); `warehouse` 16 `#16a34a`; label 14px / 600 ellipsis `max-width:140px` (phone 84); `chevron-down` 15 `#94a3b8` | label = active farm label, «Bütün bağlar» when `activeFarm` is `'all'` (P:16752); click flips `farmMenuOpen` |
| farm menu | P:181-203 | absolute top 46 left 0, width 248, white, border `#e2e8f0`, radius 11, shadow `0 12px 28px rgba(15,23,42,.12)`, padding 6, z 40, `agriFade .15s` | rows below; no outside-click close, no Escape: it stays open until a row, the button or a nav item is clicked |
| farm row | P:184-188 | `.agri-row`, flex gap 10, padding 9px 11px, radius 8; dot 7 × 7 `f.dot`; label 13.5px / 500 `#0f172a`; kind 12px `#64748b` | «Bütün bağlar · Org» (dot `#64748b`) first, then every farm «{label} · Bağ»; click → `activeFarm`, menu closes; the view does not change |
| «Yeni bağ yarat» | P:190-195 | only `farmAddCan` (no farm scope, P:16966); border-top `#f1f5f9`, margin-top 4; `plus` 14 `#15803d`; 13px / 700 `#15803d`; right «{n} / {limit} bağ» 11px / 600 `#94a3b8` | `farmAddStart` §3 |
| «Lisenziya» | P:196-200 | padding 8px 11px; `key-round` 13 `#64748b`; 12px / 600 `#64748b`; same usage text | `farmLimitInfoOpen` → licence modal |
| search box | P:205-219, P:8539 | hidden on the phone; `flex:1; max-width:340px`, `#f8fafc`, border `#e2e8f0`, radius 9, padding 8px 12px; `search` 16 `#94a3b8`; input 13.5px, placeholder «Axtarış: müştəri, kvartal, sənəd №…» | §4 |
| device toggle | P:221-224, P:8577, P:8523 | only `vw ≥ 820`; box border `#e2e8f0`, radius 9, padding 3, gap 2; buttons 32 × 28 radius 7, on `#16a34a` white, off transparent `#94a3b8`; `monitor` «Masaüstü görünüş», `smartphone` «Mobil görünüş» (hidden while the phone layout is on) | `setDesktop` / `setMobile` P:16749-16750: `deviceOverride` and close the phone nav. Owner question AR-27 (prototype tooling) |
| language | P:225 | border `#e2e8f0`, white, radius 8, padding 6px 11px, 12.5px / 700 `#334155` | «EN» / «AZ»; flips `lang` (not persisted). In the app only the nav labels change (`n.en`, P:8605); «Çıxış», page titles and everything else stay Azerbaijani |
| bell | P:226-229 | 36 × 36, border `#e2e8f0`, white, radius 9; `bell` 18 `#475569`; title «Xəbərdarlıqlar» | badge only `bellHas` = not Operator ∧ not Aqronom ∧ active alerts > 0 (P:16879): absolute top -3 right -3, min-width 16, height 16, radius 999, `#ef4444` white 10px / 700, border 2px white, text = active alert count of the active farm scope; click `bellGo` (P:14785): Operator / Aqronom nothing, else view `xeberdarliqlar` and the phone nav closes; the alerts screen and the count are on [[Alerts Logic]] |
| avatar | P:231 | 36 circle, `linear-gradient(135deg,#16a34a,#15803d)` white 13px / 700; title «{name} · {role}» | initials ([[Auth Logic]] §1) |
| name / role | P:232-235, P:8541 | hidden on the phone and when `window.innerWidth < 1200` (read at render, not reactive); name 13px / 600, role 11.5px / 600 `#16a34a` | role «İstifadəçi» when empty |

## 3. Farms, «Yeni bağ», «Lisenziya» (logic P:8619-8655, markup P:6818-6866)

- Farms (P:7392, P:6981-6984): base `Quba Bağı` (dot `#16a34a`), `Şamaxı Bağı` (`#7c3aed`) + `userFarms` (dots
  `['#0ea5e9','#f59e0b','#db2777','#0d9488','#c026d3']` by index), all kind «Bağ». Default `activeFarm:'f1'` (P:6954).
- Scope (P:8596-8601, P:8651): a scoped user sees only the scope farms, no «Bütün bağlar», no «Yeni bağ yarat» /
  «Lisenziya»; «Bütün bağlar» or an out-of-scope active farm is replaced by the first scope farm with toast «Bağ
  əhatəniz «{farm}» ilə məhdudlaşır.».
- Limit (P:8621-8622): `_farmLimN` = `cfgFarmLimit` when a positive integer, else `license.farmLimit` = 5 (P:7049);
  full = farms ≥ limit. Usage text «{farms} / {limit} bağ» (empty with no limit).
- `farmAddStart` (P:8623): full → licence modal (`farmLimitAsk`), else `farmAddOpen`, form `{name:'', region:''}`.

«Yeni bağ» modal (P:6819-6837): overlay `rgba(15,23,42,.44)` z 70, padding 20; card `.agri-modal-card` white radius 16
`max-width:400px` padding 22 (§10 widens it at ≥ 960). Head: square 38 radius 10 `#f0fdf4` with `trees` 18 `#16a34a`,
title «Yeni bağ» 16px / 700. «Bağın adı» (label 12px / 600 `#334155`) placeholder «məs. Xaçmaz Bağı»; «Bölgə» + span
«(istəyə bağlı)» `#94a3b8` / 500, placeholder «məs. Xaçmaz rayonu»; inputs radius 9 padding 10px 12px 14px. Note 11.5px
`#94a3b8` «Bağ yaradılandan sonra ilk kvartalı torpaq səhifəsindəki bələdçi ilə əlavə edəcəksiniz.». «İmtina» (outline)
closes. «Bağı yarat»: `farmFormOk` = trimmed name ≥ 2 → `#16a34a` pointer, else `#cbd5e1` not-allowed and the click
does nothing (P:16972). Save `farmAddSave` (P:8641-8646): no-op for a scoped user; full limit → closes and opens the
licence modal; else `userFarms += {id 'uf'+time, label trimmed, region trimmed}`, audit «Bağlar & Torpaq» · «yaradıldı» ·
«— → {name} (yeni bağ)», default toast «Yadda saxlanıldı», then `activeFarm` = the new farm, view `fermalar`,
`landSel:{}`. No duplicate-name check.

«Lisenziya» modal (P:6840-6866): overlay and card as above, `max-width:440px`; head square `#dcfce7` with `sprout`
`#15803d`; title «Bağ limitiniz dolub» when full, else «Lisenziyanız»; body 13px `#475569` line 1.6: full «Lisenziyanıza
{N} bağ daxildir və hazırda hamısı istifadədədir ({n} / {N}). Hər yeni bağ ayrıca biznes kimi lisenziyaya əlavə olunur —
əlavə bağ açmaq üçün bizimlə əlaqə saxlayın.», else «Lisenziyanıza {N} bağ daxildir — istifadə: {n} / {N}. Yeni bağ
hüququ satışdan alınır; açar əlinizdədirsə, aşağıda daxil edin.»; contact box `#f8fafc` «+994 12 555 00 00» (`phone`),
«satis@agroshefa.az» (`mail`); «Lisenziya açarı» input placeholder «AGRI-XXXX-8» (upper-case display, letter-spacing
.04em) + «Aktivləşdir» (`#0f172a` white 13px / 700); error 11.5px `#b91c1c`; hint 10.5px `#94a3b8` «Açar satışdan alınır
— son rəqəm yeni bağ sayıdır (sınaq üçün: AGRI-K7M2-8). Aktivləşəndə auditə düşür.»; «Aydındır» (`#16a34a`) closes and
clears key and error. Typing clears the error.

`lkActivate` (P:8627-8636), key = trimmed, upper-cased; checks in order:
1. not `^AGRI-[A-Z0-9]{4}-\d{1,2}$` → «Açar formatı düz deyil — nümunə: AGRI-K7M2-8»;
2. in `userUsedKeys` → «Bu açar artıq istifadə olunub — hər açar yalnız BİR dəfə işləyir. Yeni açar üçün satışla əlaqə
   saxlayın.»;
3. N equals the limit → «Artıq {N} bağ limitindəsiniz — bu açar dəyişiklik etmir.»;
4. N < farms → «Bu açar {N} bağ üçündür, amma hazırda {n} aktiv bağınız var — limit mövcud bağlardan az ola bilməz.»;
5. else `cfgFarmLimit = N`, key added to `userUsedKeys`, audit «Sistem» · «lisenziya yeniləndi» · «bağ limiti: {old} →
   {N} (açar: {key})», the modal closes, toasts «Yadda saxlanıldı» (default of `persistUser`) and «Lisenziya yeniləndi —
   indi {N} bağ hüququnuz var.» (two toasts). A key below the limit but ≥ farms lowers the limit. No role check (any
   unscoped user).

## 4. Global search (markup P:205-219, logic P:14323-14344)

`globalQ` (not persisted). Shown when trimmed length ≥ 2 (`gqHas`); case-insensitive `includes` on the lower-cased text
(no İ/ı or ə folding). At most 8 hits, in this source order: kvartals («{product} bağı · {kv} {farm}» → label «{product}
bağı · {kv}», sub «{farm} · kvartal», icon `map-pin`, goes to Bağlar & Torpaq with that farm and kvartal), plantings
(sort + product, `sprout`, sub «{farm} · {kv} · əkmə», goes to Əkmələr with `plantSearch` = sort), materials grouped by
name + state (`package`, sub «{state} · {qty} {unit}[ · {first two places}[ +n]]», goes to Materiallar filtered and the
row opened), work entries (doc № + type + block, `clipboard-list`, opens the detail), finance rows (doc № + party +
category or product, `receipt`, sub «{Gəlir|Məsrəf|Sərmayə|Kassa} · {fmt amount}», goes to the Maliyyə tab), customers and
suppliers (`users`, «Müştəri · Reyestr» / «Təchizatçı · Reyestr»). Materials follow the active farm (`matVisible`, P:7521); every other source ignores it. A hit click runs
its go and clears the query. Aqronom gets no hits; Operator only Sahə işləri and Materiallar hits. Dropdown: absolute
under the box (top calc(100% + 6px), left / right 0), white, border `#e2e8f0`, radius 12, shadow `0 14px 40px
rgba(15,23,42,.14)`, z 60, `max-height:340px` scroll; row padding 10px 13px, border-top `#f8fafc`, icon 14 `#16a34a`,
label 12.5px / 600 ellipsis, sub 11px `#94a3b8` ellipsis. No hit → «Nəticə tapılmadı» (12px `#64748b`). No outside
click, Escape or keyboard navigation: it closes only when the query is under 2 characters or a hit is clicked.

## 5. Sidebar (markup P:239-258, logic P:8585-8616)

`R.aside` (P:8542-8546): desktop `width:236px` (collapsed 64), `flex:none`, white, border-right `#e2e8f0`, `position:sticky;
top:60px; height:calc(100vh - 60px); overflow-y:auto; padding:14px 12px; transition:width .18s ease`. Phone: hidden;
open → `position:fixed; top:60px; left:0; bottom:0; width:264px; z-index:46`, shadow `10px 0 34px rgba(15,23,42,.20)`,
`agriSlideIn .22s`; backdrop (P:240-242, `navBackdrop` = phone ∧ open) `fixed; inset:60px 0 0 0;
background:rgba(15,23,42,.42); z 45`, click closes.

Items (`nav`, P:6986-6999), in order: İdarə paneli `layout-dashboard`, Bağlar & Torpaq `trees`, Əkmələr & Mövsümlər
`sprout`, Sahə işləri `clipboard-list`, Materiallar & Anbar `package`, Maliyyə `wallet`, Aqronomluq `leaf`, Suvarma &
Göllər `waves`, Texnika `tractor`, Reyestr `database`, Xəbərdarlıqlar `bell-ring`, Audit jurnalı `history` (English:
Dashboard, Orchards & Land, Plantings & Seasons, Field work, Materials & Stock, Finance, Agronomy, Irrigation & Ponds,
Machinery, Registry, Alerts, Audit Log).

| element | P:line | markup / style | value / rule |
|---|---|---|---|
| visibility | P:8586, P:8602 | | Sahib / unknown role: all 12; else items with `_permOf > 0` ([[Auth Logic]] §1) |
| view guard | P:8590-8594 | | a signed-in role on a view it may not see (any path: card, bell, search, link) → next tick view = first allowed (or dashboard), drawer closed, toast «Bu modul rolunuza açıq deyil.» |
| row | P:246, P:8606 | `.agri-nav`, flex gap 12, padding 10px 12px (phone 12px), radius 9, 13.5px, margin-bottom 2; active `#f0fdf4` `#15803d` / 600, else `#475569` / 500; icon 19; title = label | |
| label | P:248, P:8607 | `white-space:nowrap; overflow:hidden`; collapsed desktop `width:0; opacity:0` | |
| click | P:8605 | | Reyestr: already active → toggles `regNavOpen` (sub-nav folds); else view `reyestr`, `regNavOpen:true`, farm menu closed, the phone nav stays open (to pick a section). Others: view, farm menu and phone nav closed |
| Reyestr caret | P:249, P:8612 | 24 × 24 radius 7 `#f1f5f9` `#64748b`, chevron 16, `margin-left:auto`; only on Reyestr and not collapsed; rotated 180° while the sub-nav is open; transition .32s | |
| sub-nav | P:251, P:8609-8615 | only Reyestr, not collapsed; wrapper `display:grid` with `grid-template-rows` 1fr / 0fr + opacity (.32s / .25s) open while Reyestr is active ∧ `regNavOpen ≠ false`; list margin 2px 0 8px 22px, padding-left 10, border-left `#e2e8f0`, gap 1 | groups «Tərəflər» (Müştərilər, Təchizatçılar, Torpaq sahibləri), «İşçilər» (İşçilər, Günəmuzd kateqoriyaları), «Kataloq» (Məhsullar, Sortlar, Əməliyyatlar, Materiallar, Vahidlər, İtki səbəbləri, Maliyyə kateqoriyaları), «Sistem» (Sistem girişi & Rollar, Tənzimləmələr) |
| group head | P:251 | 10px / 700, letter-spacing .06em, upper-case, `#94a3b8`, padding 8px 8px 2px | |
| sub item | P:8614 | padding 7px 10px (phone 11px 10px), radius 8, 12.5px, ellipsis; on `#f0fdf4` `#15803d` / 700, else `#475569` / 500 | click: view `reyestr`, `registryTab` (Torpaq sahibləri = `suppliers` + `regSupLand:true`; Təchizatçılar `regSupLand:false`), phone nav closed |
| divider | P:253 | margin 14px 8px, 1px `#f1f5f9` | |
| «Çıxış» | P:254-257 | `.agri-nav`, padding 10px 12px (also on the phone), `#64748b` 13.5px / 500, `log-out` 19 | `logout` ([[Auth Logic]] §4); no confirm |

## 6. Page head (markup P:261-287)

`R.pageHead` (P:8548-8549): desktop row, `align-items:flex-end; justify-content:space-between; margin-bottom:22px`;
phone column, stretch, gap 13, margin-bottom 18. Title 22px / 700 letter-spacing -.02em; subtitle margin-top 4, 13.5px
`#64748b`.

- Title / subtitle (P:16755-16756, `titleMap` P:8656-8681, run through `tt` for the user's kvartal / seksiya words,
  P:8831-8834): İdarə paneli «Təşkilat üzrə ümumi göstəricilər»; Bağlar & Torpaq «Bağlar, kvartallar və onların
  sahəsi»; Əkmələr & Mövsümlər «Çoxillik əkmələr və illik məhsul mövsümləri»; Sahə işləri «İşçi + briqadir plan→fakt;
  tamamlanan iş aqronomik jurnala düşür»; Materiallar & Anbar «3 vəziyyətli material inventarı: sahədə / anbarda /
  yararsız»; Maliyyə + the sub-line of its tab (Gəlir «Yerli / İxrac satış və məhsul gəliri», Məsrəf «İllik təkrarlanan
  işlətmə xərci + maya dəyəri», Sərmayə «Bağa qoyulan birdəfəlik investisiya (capex)», Kassa «Kassa, alacaq/verəcək, nisyə
  və sahibkar çıxışı», Maya «Sezon xərcləri ÷ yığım çəkisi — qeyd-qeyd izahatla», Göndərmələr «Hər satış = bir göndərmə —
  yükün tam mayası, açıq / sonlandırılmış», Lotlar «Satışsız saxlanılan məhsul partiyaları — xərc lota yığılır, satış
  lotdan götürür»; a tab without an entry, e.g. Ziyan, gives an empty sub-line); Xəbərdarlıqlar «Bütün modullardan aktiv
  siqnallar — sətrə klik aid səhifəyə aparır»; Audit jurnalı «Dəyişməz əməliyyat izi». Aqronomluq, Suvarma & Göllər and
  Texnika have no entry: empty title and subtitle (live). Reyestr: the tab label (or «Torpaq sahibləri») and «Reyestr ·
  {rows} qeyd» / «Reyestr · Sistem» ([[Registry Logic]]).
- Buttons (`R.pageActions` P:8550, gap 10, phone full width): Bağlar & Torpaq filter button (`showLandFilt`, module map);
  «İmport» / «İxrac» outline buttons (P:271-276, `impHdrImpOn` / `exHdrOn` P:17125-17127: İmport on Sahə işləri,
  Materiallar when money is visible, Reyestr import tabs; İxrac on Sahə işləri, Materiallar, Bağlar & Torpaq, Maliyyə,
  Reyestr import tabs except the journal); not hidden for a «baxır» role (live: Mühasib on Reyestr); primary
  `R.pagePrimaryBtn` (P:8579) `#16a34a` white radius 9 padding 8px 14px (phone 10px 14px, `flex:2`) 13px / 600 with
  `plus` (or a download icon «İxrac» on İdarə paneli and Audit jurnalı, `isExportView` P:16620, opening the export
  drawer).
- Primary label (`actionMap` P:8671-8686, Reyestr per tab P:16758): İdarə paneli / Audit «İxrac», Bağlar & Torpaq
  «Kvartal əlavə et», Əkmələr «Yeni əkmə», Sahə işləri «Yeni iş qeydi», Materiallar «Alış» (Tara tab «Yeni tara
  qəbzi»), Maliyyə per tab «Yeni gəlir», «Yeni məsrəf», «Sərmayə əlavə et», «Kassa əməliyyatı», «Yeni satış (göndərmə)»,
  «Yeni lot» (Ziyan tab: the fallback «Yeni»).
- Shown (`isCreateView` P:16791) only when the role writes the view (`_canWriteView`) and the view is not Suvarma &
  Göllər, Maya, an export view, Materiallar for an Operator, Texnika, Aqronomluq, Xəbərdarlıqlar, Reyestr › Tənzimləmələr,
  or Reyestr parties in «Bütün bağlar». `openCreate` (P:16621-16656) repeats the role check with toast «Rolunuz bu
  modulda yalnız baxa bilər — əlavə/dəyişiklik bağlıdır.» and opens the module's drawer or modal (module maps).
- Read-only banner (P:285-287, `roBannerHas` P:16791 = no write on the view ∧ not İdarə paneli / Audit): margin -6px 0
  14px, padding 9px 12px, border `#e2e8f0`, `#f8fafc`, radius 10, 12.5px `#475569`, `eye` 15 `#64748b`: «Bu modulda rolunuz
  yalnız baxışdır — yazı düymələri gizlədilib. Dəyişiklik lazımdırsa Sahibə müraciət edin.»

## 7. Drawer frame (markup P:4975-4986, P:6131-6137; logic P:8572, P:13267, P:14786, P:16658-16662, P:17154-17156)

Open while `drawer` is set. Overlay `fixed; inset:0; background:rgba(15,23,42,.38); z-index:50`, panel on the right
(`R.drawerPanel`): height 100%, white, shadow `-12px 0 40px rgba(15,23,42,.18)`, `agriDrawer .24s` slide-in, column;
width `min(80vw, W)` with W kvartal / emeliyyatlar 1150, ekmeler 950, gelir / xerc / sermaye / materiallar 840,
odenisler 700, export 560, other 840; phone 100%. The overlay has no click handler: an outside click and Escape do
nothing. Head (`agri-drawer-head`) padding 20px 24px (≥ 960: 20px 48px), border-bottom `#f1f5f9`, title 17px / 700,
subtitle 12.5px `#64748b`, close × 34 × 34 (`x` 19 `#64748b`) = `closeDrawer`. Body (`agri-drawer-body`) `flex:1;
overflow-y:auto; padding:22px 24px` (≥ 960: 30px 48px, children `max-width:1060px` centred). Footer padding 18px 24px,
border-top `#f1f5f9`, right-aligned gap 10: optional «Geri» (kvartal wizard), «Ləğv et» (outline) = `closeDrawer`, save
(`drawerSaveLabel` / `drawerSaveStyle`: green `#16a34a` pointer, or `#cbd5e1` not-allowed while the drawer's own check
fails). `drawerSave` (P:14786): a second click within 400 ms is ignored (one lock for all drawers), then the drawer's
save. `closeDrawer` (P:17156): `drawer:null, editEkmeId:null`, and for the work-entry drawer resets its form.

## 8. Toasts (markup P:4013-4014, logic P:7536-7548, P:16900)

Container `fixed; top:16px; right:16px; z-index:130; column gap 10; width:min(360px, calc(100vw - 32px));
pointer-events:none` (each toast `pointer-events:auto`). It sits inside the app shell: no toast shows on the login
screen ([[Auth Logic]] §3).

- `_fireToast(msg, kind)` (P:7539-7541): the same text again within 1.5 s is dropped; kind = given or `_toastKind`;
  life 6 s for error, else 4 s; keeps the last 3 + the new one (max 4 on screen, newest at the bottom); removed when the
  life ends.
- `_toastKind` (P:7538): «error» when the text matches (case-insensitive) `tamamlanmadı|yazılmadı|olmaz|bloklan|BLOK|
  bağlıdır|ola bilməz|düzgün deyil|anlaşılmadı|yoxdur —|çatmır|səlahiyyəti|YALNIZ BAXIR|Yadda saxlanılMADI` or
  (case-sensitive) `deyil|yalnız baxış|yoxdur;|olunmur|silinmir|olmur|dəyişmir|yalnız Sahib|yalnız bu gün|yalnız öz|Sahibə
  açıqdır|^Əvvəl |^Seçin:`; else «warning» on `xəbərdarl|diqqət|gecik|amber`; else «success». So the kind follows the
  words, not the event: «Bu e-poçtla hesab tapılmadı …» and «Bağ əhatəniz … məhdudlaşır.» are green.
- Toast (P:7543-7548): `role` alert (error) / status; white, radius 10, shadow `0 10px 28px rgba(15,23,42,.18)`,
  border-left 4px colour, padding 12px 34px 14px 12px, flex gap 10, `agriToastIn .28s` from the right; icon circle 22
  colour, white 13px / 800 «✓» (success) or «!»; text 13px / 600 line 1.45 `#0f172a`; «×» top 8 right 10 16px `#94a3b8`
  (aria-label «Bağla»); a 3px bar at the bottom in the colour, opacity .7, shrinking over the life. Colours success
  `#16a34a`, error `#dc2626`, warning `#d97706`. A click anywhere on the toast closes it.
- The stack overlaps the 60 px header (top 16): while a toast lives, it covers the header controls under it (bell,
  language, avatar at 1280; most of the header at 390).

## 9. Write gate `persistUser(patch, toastMsg)` (P:7572-7600)

Every save goes through it.
1. Catalogue stamp (P:7573-7575): after the catalogue migration, new rows of `userRegMats`, `userRegSorts`, `userTasks`,
   `userRegWorkers`, `userFinCats`, `userProducts` without a farm get the form's farm or the active farm.
2. Read-only gate (P:7579-7586): not `_force`, signed in, role ≠ Sahib, a known role and `_permOf(role, view) === 1` →
   toast «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.» (error), an audit row `{module: the view's nav label or
   «Sistem», action:'rədd edildi', diff:'YALNIZ BAXIR rejimində yazı cəhdi — bloklandı'}` written with `_force`, returns
   false; nothing else is written. The gate reads the current view, not the module the data belongs to.
3. Auto-audit (P:7588-7591): a patch without `userAudit` gets `{action:'dəyişiklik', diff:'avto-qeyd: {up to 4 names}'}`,
   names from a key map (e.g. `userSeasons` «sezonlar», `userSysUsers` «istifadəçilər», `cfgRolePerms` «rol icazələri»;
   other `cfg*` «tənzimləmə»; else the key).
4. Support routing and `rol` stamp on new audit rows (P:7593, [[Auth Logic]] §5).
5. Write `localStorage['agriUserData.v1']`; a failure (storage full) → toast «Yadda saxlanılMADI — brauzer yaddaşı
   doludur. Bu dəyişiklik səhifə yenilənəndə itəcək. Köhnə test nüsxələrini silmək lazımdır.», stop.
6. Toast `toastMsg` or «Yadda saxlanıldı», unless `_silent` (system rows: sign-in, sign-out, migrations). A handler that
   also calls `_fireToast` itself after `persistUser` without a `toastMsg` gives two toasts (live: licence key).

## 10. Modals and overlays (CSS P:38-40, P:56-59)

- Every modal card with class `agri-modal-card`: below 960 px padding-top / -bottom 0 and 16px white top / bottom
  borders; the first child (the head) and the last child (the button row) are `position:sticky` (top / bottom 0, white,
  z 5) with a 1px `#eef2f7` line and 10px padding, so only the middle scrolls (P:38-40).
- From 960 px: padding `0 34px` and 26px white top / bottom borders (P:57); a card with 5 or more direct children is
  widened to `width / max-width: min(880px, 92vw)` whatever its inline `max-width` (P:59). Live: «Yeni bağ» (inline 400)
  and «Lisenziya» (440) render 880 wide at 1280; at 390 the cards are 350 (inline width 100% inside the 20px overlay
  padding) with 16px borders.
- Overlays: `fixed; inset:0`, dim `rgba(15,23,42,.44)` (most modals, z 70; some dialogs `.45` z 80), centred, padding 20 /
  16. No overlay closes on an outside click and no modal closes on Escape (the only Escape handler in the file is the
  capital edit field, P:10970). The card's `onClick: stop` only stops propagation.
- Z ladder: header 30, farm menu 40, phone backdrop 45 / nav 46, drawer 50, search dropdown and open pickers 60-61
  (`[data-selbox]` focused 70, closed auto, P:43-44), modals 70-80, toasts 130, support frame 9998 / pill 9999.

## 11. Global input guards (componentDidMount P:8393-8414)

| guard | P:line | exact effect |
|---|---|---|
| `_numGuard` | P:8393-8394 | keydown on any `type=number` input: «-», «+», «e», «E» are blocked (no negative or exponent typing; paste is not covered) |
| `_zeroSel` | P:8396-8397 | focus on a number input whose value is «0» selects it, so typing replaces the 0 |
| `_numPad` | P:8400-8401 | pointerdown on a number input sets `inputmode="decimal"` (iOS numeric keyboard) |
| `_yr4` | P:8403-8405 | input / change on a date input: a 5-6 digit year is cut to 4 digits |
| `_newWGuard` | P:8408-8409 | any select changed to `__newW` opens the worker modal (`catAdd kind:'worker', ptype:'Aylıq maaşlı'`); the select is set to '' and the change does not reach the form |
| `_selOut` | P:8412-8414 | pointerdown outside a `[data-selbox]` closes the open search picker (`selDd`) and the expense party list; the click still reaches its target |

## Live checks
2026-11-06, `node scripts/parity/shell/shell.mjs 1280` and `… 390`, owner export `agri-data-2026-11-03.json`, Sahib:
- Header 60 high, padding 0 30 / gap 16 (390: 0 12 / 6). 1280 controls: toggle 34 × 34 at x 30, farm button «Quba Bağı»
  147 × 33 at x 258, search 204 wide, device buttons 32 × 28, «EN» 41 × 29, bell 36 × 36 with badge «25» (`#ef4444`,
  10px, 16 high), «EŞ», «Elçin Şəfa», «Sahib». 390: toggle, farm button 133 × 40, «EN», bell, «EŞ»; no logo word, search,
  device toggle or name.
- Farm menu 248 wide at y 59 (390: y 56): «Bütün bağlar | Org», Quba Bağı, Şamaxı Bağı, Test, QA-Bağ, qa-bağ, QA-SEZON,
  QA-SEZON-2 (all «Bağ», 34 high), «Yeni bağ yarat | 7 / 8 bağ» (35), «Lisenziya | 7 / 8 bağ» (31). An outside click
  keeps it open (at 390 that click also hit a dashboard card and opened Maliyyə behind the open menu).
- «Yeni bağ»: card 880 × 338 at 1280 (padding 0 34, border 26), 350 × 336 at 390 (border 16); save grey `#cbd5e1`
  not-allowed for «A» and «  A », green for «AB»; Escape and an outside click keep it open.
- «Lisenziya»: «Lisenziyanız», «Lisenziyanıza 8 bağ daxildir — istifadə: 7 / 8. …»; «abc» → format error;
  «agri-k7m2-8» → used-key error (lower case accepted); «AGRI-ABCD-8» → «Artıq 8 bağ limitindəsiniz …»; «AGRI-ABCD-3» →
  «Bu açar 3 bağ üçündür, amma hazırda 7 aktiv bağınız var …»; « agri-zz99-9 » → closed, toasts «Yadda saxlanıldı» and
  «Lisenziya yeniləndi — indi 9 bağ hüququnuz var.» (test context only).
- «Bütün bağlar» → button label «Bütün bağlar», view unchanged; bell badge 104 there (25 on Quba Bağı).
- Search (1280): «G» and «  » no dropdown; «Go» / «golden» 8 hits (7 «Golden — Alma» plantings across farms + «GS-037 · …
  Gəlir · 5 000 ₼»), dropdown 253 wide; «GS-01» 8 sales; «Bakı» 4 sales + «Bakı Marketləri ASC · Müştəri · Reyestr»;
  «zzzz» «Nəticə tapılmadı»; a planting hit → Əkmələr & Mövsümlər, query cleared. 390: no search box.
- Bell → Xəbərdarlıqlar. «EN» → nav «Dashboard … Audit Log», «Çıxış» and the page title stay Azerbaijani, button «AZ».
- Nav rows 39 high, padding 10px 12px (390: 43, padding 12px; «Çıxış» 39), Reyestr 44 / 48 (caret), active `#f0fdf4` /
  `#15803d` / 600, inactive `#475569` / 500. Aside 236 sticky at y 60; collapsed 64 with label width 0 and no caret; 390
  drawer 264 fixed z 46 with shadow, backdrop at y 60 z 45; Reyestr click keeps the phone drawer open; a sub item closes
  it; a backdrop click closes it.
- Reyestr sub-nav: heads 10px / 700 `#94a3b8` (22 high); items 12.5px, 29 high (390: 37), active «Müştərilər» 700
  `#15803d` on `#f0fdf4`; Reyestr clicked again folds the sub-nav to height 0.
- Phone preview (1280): frame 412 wide at x 434, radius 30; «Mobil görünüş» hidden while on.
- Page head on Reyestr: 1280 row, title 22px, «İmport» 93 × 34, «İxrac» 83 × 34, «Yeni müştəri» 128 × 34 (padding 8px
  14px); 390 column 95 high, «Yeni sort» 166 × 36 (padding 10px 14px). Aqronomluq, Suvarma & Göllər, Texnika: empty
  title and subtitle, no buttons; Audit jurnalı «Audit jurnalı» / «Dəyişməz əməliyyat izi» + «İxrac».
- Toast: 360 wide at x 904, y 16 (390: 358 at x 16), border-left `#16a34a` for success.
- Not verified live: the write-gate toast «Rolunuz bu modulda YALNIZ BAXIR — …» (a «baxır» role sees no write
  buttons, so no write was reachable in the run; code P:7579-7586), the storage-full toast, the view guard toast «Bu
  modul rolunuza açıq deyil.», a full farm limit (the run's farm count 7 < 8), saving a new farm, the 400 ms drawer lock,
  the input guards of §11, toast stacking beyond two.

## What the app gets from the backend (not frontend formulas)
Owner rule «the backend calculates everything»: the visible modules and the write right per module (AN-12; the app must
not copy `_rolePermDefault`), the user's farm scope and the farm list with labels (scope check on the server, not only
the switcher), the alert count for the bell (AN-6), global search hits across parcels, plantings, materials, entries,
finance documents and parties (AN-25), the farm limit, licence key check (format, one-time use, not below the farm
count) and the new-farm create with its audit (new need; the prototype keeps the limit in the browser), the read-only
refusal of a write (the server answers 403; the app shows the banner and hides the buttons from AN-12), and every audit
row the gate writes. Pure UI rules stay in the frontend: breakpoints, the drawer / modal frame, toast colours and life,
search minimum length (2), the farm-name length check (≥ 2) as a first check, the number / year input guards.
