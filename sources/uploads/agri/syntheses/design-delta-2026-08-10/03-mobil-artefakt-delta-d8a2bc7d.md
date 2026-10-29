---
title: "agri FMS — Mobil artefakt deltası (2026-08-10)"
type: synthesis
status: draft
created: 2026-08-10
updated: 2026-09-23
tags: [design-delta, mobil, artefakt, persist, prototip, texniki-hesabat, rbac]
sources:
  - claude_design_logic_view/mobil/agri-mobil.html
  - claude_design_logic_view/mobil/agri-mobil-iphone.html
  - claude_design_logic_view/mobil/agri-mobil-safari-src.html
  - claude_design_logic_view/mobil/src.html
  - claude_design_logic_view/mobil/support.js
  - "claude_design_logic_view/uploads/Master prompta əsasən prototip/agri FMS.dc.html"
  - "claude_design_logic_view/uploads/Master prompta əsasən prototip/agri-mobil-test.html"
  - "claude_design_logic_view/uploads/Master prompta əsasən prototip/support.js"
  - "claude_design_logic_view/uploads/Master prompta əsasən prototip/support.js.bak-20260716"
---

# Mobil artefakt deltası — 2026-08-10

> **Sətir-nömrəsi konvensiyası:** bu sənəddə `agri-mobil.logic.js:N` = məntiq blokunun daxili sətri. HTML fayldakı real sətrə çevirmək üçün: **`agri-mobil.html` = N + 18** · **`agri FMS.dc.html` = N + 3894** · **`src.html` = N + 4160** (məntiq bloku `<script type="text/x-dc" data-dc-script>` teqindən sonra başlayır: müvafiq olaraq HTML sətir 19 / 3895 / 4161). Yoxlama: `agri-mobil.logic.js:442` → `agri-mobil.html:460` = `_permOf(role,navId){…}`.

> **Bir cümləlik nəticə:** «mobil buildlər» ayrıca mobil məhsul DEYİL — eyni responsiv tətbiqin **daha YENİ versiyasıdır**. `mobil/agri-mobil.html` (2026-08-05 vəziyyəti) masaüstü `agri FMS.dc.html`-in (2026-07-21 vəziyyəti) **ciddi supersetidir**: 52 vs 39 persist açarı, 95 vs 88 metod, +2 modal. [[texniki-hesabat/00-uz-mundericat|Texniki hesabat]] (2026-07-16/17) köhnə snapshot-dan yazılıb və avqust işini örtmür.

---

## 1. Artefakt inventarı və kimlik

Metod: `<script id="__tpl-raw">window.__tplRaw="…"` (şablon) və `<script type="text/x-dc" data-dc-script>` (məntiq) blokları ayrıca çıxarılıb, JSON/base64/gzip qatları açılıb, md5 ilə müqayisə edilib.

Ölçülər: fayl = bayt; tpl/logic = **simvol** (UTF-8 bayt deyil).

| Fayl | Fayl ölçüsü | Şablon (tpl) | Məntiq (logic) | md5 (tpl / logic) |
|---|---:|---:|---:|---|
| `mobil/agri-mobil.html` | 1 319 013 | 546 694 | 711 663 | `c86d2e43…` / `ceb52b83…` |
| `mobil/agri-mobil-safari-src.html` | 1 319 013 | eyni | eyni | **fayl bayt-bayt eyni** (`8c0466cf…`) |
| `mobil/agri-mobil-iphone.html` | 1 472 724 | eyni | eyni | **eyni** (`c86d2e43…` / `ceb52b83…`) |
| `mobil/src.html` | 1 186 269 | 514 973 | 639 041 | `84a753e9…` / `c0cfa9ec…` |
| `uploads/…/agri FMS.dc.html` | 1 119 368 | 483 389 | 605 314 | `667e6c12…` / `09158cde…` |
| `uploads/…/agri-mobil-test.html` | 1 278 410 | 373 551 | 402 494 | — / `cfa4a7e0…` |

**Tapıntı 1 — 4 mobil fayl ≠ 4 build.** `agri-mobil.html` və `agri-mobil-safari-src.html` **bayt-bayt eynidir** (`md5 8c0466cf7a3c9a3ac3e7d9fc009237a3`). `agri-mobil-iphone.html` fərqli qablaşdırmadır (React + ReactDOM + `support.js` base64+gzip inline), lakin çıxarılan tpl və logic **md5-ə görə eynidir**. Yəni **3 fayl = 1 tətbiq**, `src.html` = ayrıca (köhnə) versiya.

Prototipin öz jurnalı bu rəqəmləri təsdiqləyir — `uploads/Master prompta əsasən prototip/wiki/log.md:27`:
> «MOBİL ×4 REBUILD (gecə): tpl **546 694** / logic **711 666** → 1 284 164 bayt ×2 (round-trip PASS) + iphone bundle 1.4 MB; load-test ERR 0. src.html köhnə artefakt.»

Mənim ölçdüyüm tpl = 546 694 simvol — **dəqiq uyğunluq**.

### 1.1 Xronologiya (kod-daxili tarix markerlərindən)

| Artefakt | Ən son daxili tarix | Persist açarı | Metod |
|---|---|---:|---:|
| `uploads/…/agri-mobil-test.html` | — (ən köhnə) | 29 | 78 |
| `uploads/…/agri FMS.dc.html` (masaüstü) | 2026-07-21 | 39 | 88 |
| `mobil/src.html` | 2026-08-03 | 42 | 88 |
| `mobil/agri-mobil.html` | 2026-08-04 (+`05.08` şərhləri) | **52** | **95** |

**Tapıntı 2 — `uploads/` içindəki masaüstü DC köhnəlmiş snapshot-dur.** `wiki/log.md:133` mobil buildlərin **root DC-dən round-trip assert ilə** (`tpl===DC · logic===DC PASS`) yığıldığını yazır — yəni mobil build kod baxımından root DC ilə **eyni olmalıdır**. Amma `uploads/`-dakı `agri FMS.dc.html` logic-i 605 314 simvol, mobildəki isə 711 663 simvoldur (+17,6 %). Deməli 05.08 root DC bu qovluqda **YOXDUR** — avqust işinin yeganə daşıyıcısı `mobil/agri-mobil.html`-dir.

---

## 2. `support.js` — nədir və backend üçün nə demir

`support.js` **məhsul kodu deyil**, generasiya olunmuş runtime-dır. İlk sətri özü deyir (`mobil/support.js:1`):
> `// GENERATED from dc-runtime/src/*.ts — do not edit. Rebuild with 'cd dc-runtime && bun run build'.`

Vəzifəsi: `<x-dc>` şablonunu + `class Component extends DCLogic` skriptini parse edib React ilə render etmək (`src/parse.ts`, `src/compile.ts`, `src/logic.ts`, `src/component.ts`, `src/runtime.ts`).

### 2.1 Üç versiya, iki fərq

| Versiya | Ölçü | Sətir | Modul dəsti |
|---|---:|---:|---|
| `uploads/…/support.js.bak-20260716` | 61 088 B | 1 687 | baza + `src/stream` |
| `uploads/…/support.js` | 60 151 B | 1 658 | baza (**`src/stream` YOXDUR**) |
| `mobil/support.js` | 69 150 B | 1 911 | baza + `src/stream` + **`src/bundled.ts`** + **`src/cdn.ts`** |

- `.bak-20260716` → `uploads/support.js`: yeganə struktur fərqi **`src/stream` modulunun çıxarılmasıdır**.
- `uploads/support.js` → `mobil/support.js`: **`src/bundled.ts` + `src/cdn.ts`** əlavə olunub; yeni funksiyalar: `bundledBlob`, `cdnScriptFor`, `createStreamTracker`, `encodeCamelAttrs`, `importantify`, `isDeckMountTag`, `renderDeckKids`, `scanUnquotedUrl`, `stripComments`, `walkDeckChildren`. Silinən funksiya **yoxdur**.
- `mobil/support.js` = `agri-mobil-iphone.html` içindəki inline asset ilə **bayt-bayt eyni** (`md5 951ae391…`).
- `uploads/…/support.js.bak-20260716` = `agri-mobil-test.html` içindəki inline asset ilə eyni (`md5 be3bca35…`).

### 2.2 Backend üçün nə DEMİR

- **API qatı yoxdur.** Heç bir artefaktda `fetch(`, `XMLHttpRequest`, endpoint sətri yoxdur.
- **`client_uuid` / idempotentlik yoxdur.** Hər 8 artefaktda `client_uuid`, `clientUuid`, `idempot` sayı = **0**. [[texniki-hesabat/06-inteqrasiyalar]] §6.4-dəki «offline seam» **tamamilə spesifikasiya tərəfidir**, prototipdə sübutu yoxdur (hesabat da bunu ADR-a istinadla yazır — ziddiyyət deyil, sadəcə prototip dəstəyi sıfırdır).
- `src/bundled.ts` + `src/cdn.ts` **qablaşdırma** imkanıdır (React-i blob kimi inline etmək), tətbiqin offline işləməsi deyil.

---

## 3. Persist açarlarının tam siyahısı — **52 açar**

**Mexanizm:** tək `localStorage` açarı **`agriUserData.v1`** — `agri-mobil.logic.js:843` (`agri-mobil.html:861`), içində düz JSON obyekt. Bütün yazılar **tək qapıdan** — `persistUser(patch, toastMsg)`, `logic:368` (`agri-mobil.html:386`). Oxu tərəfində açar-açar **tip validatoru** var (`_AO` massiv-obyekt / `_A` massiv / `_O` obyekt), zədəli açar ATILIR — `logic:844-846`; `Config` açarları ayrıca string/number yoxlamasından keçir (`logic:855-862`).

Yazı çağırışı `persistUser`-in içindədir — `logic:375` (`agri-mobil.html:393`):
> `try{ localStorage.setItem('agriUserData.v1', JSON.stringify(data)) …`

`localStorage` bütün buildlərdə cəmi **4 yerdə** keçir: 1 `setItem` + 1 `getItem` + 2 şərh. `sessionStorage` = 0, `indexedDB` = 0, `document.cookie` = 0 — yəni **bütün persistensiya tək açardadır**.

| Açar | agri-mobil (08-05) | src (08-03) | masaüstü DC (07-21) | mobil-test (köhnə) |
|---|:--:|:--:|:--:|:--:|
| `cfgDozaPct` | ✅ | ✅ | ✅ | — |
| `cfgIntens1` | ✅ | ✅ | ✅ | — |
| `cfgIntens2` | ✅ | ✅ | ✅ | — |
| `cfgLeaseDays` | ✅ | ✅ | ✅ | — |
| `cfgNaPeriod` | ✅ | ✅ | ✅ | — |
| `cfgNormPct` | ✅ | — | — | — |
| `cfgRolePerms` | ✅ | — | — | — |
| `cfgRowSpace` | ✅ | ✅ | ✅ | — |
| `cfgStartPoint` | ✅ | ✅ | ✅ | — |
| `deletedEkmeler` | ✅ | ✅ | ✅ | ✅ |
| `deletedKvartals` | ✅ | ✅ | ✅ | ✅ |
| `extraMatRows` | ✅ | ✅ | ✅ | ✅ |
| `fwList` | ✅ | ✅ | ✅ | ✅ |
| `matDeltas` | ✅ | ✅ | ✅ | ✅ |
| `priceOverrides` | ✅ | ✅ | ✅ | ✅ |
| `terminology` | ✅ | ✅ | ✅ | ✅ |
| `userAgroTasks` | ✅ | ✅ | ✅ | ✅ |
| `userAudit` | ✅ | ✅ | ✅ | ✅ |
| `userEkmeler` | ✅ | ✅ | ✅ | ✅ |
| `userFarms` | ✅ | ✅ | ✅ | ✅ |
| `userFin` | ✅ | ✅ | ✅ | ✅ |
| `userFinCats` | ✅ | ✅ | ✅ | ✅ |
| `userForecast` | ✅ | ✅ | — | — |
| `userGoller` | ✅ | — | — | — |
| `userKvartals` | ✅ | ✅ | ✅ | ✅ |
| `userLossMeta` | ✅ | ✅ | — | — |
| `userLossReasons` | ✅ | ✅ | ✅ | — |
| `userLosses` | ✅ | ✅ | ✅ | ✅ |
| `userMachineService` | ✅ | ✅ | ✅ | ✅ |
| `userMachines` | ✅ | ✅ | ✅ | ✅ |
| `userMaterials` | ✅ | ✅ | ✅ | ✅ |
| `userPays` | ✅ | ✅ | ✅ | ✅ |
| `userProdCats` | ✅ | — | — | — |
| `userProducts` | ✅ | — | — | — |
| `userRegBaseDel` | ✅ | — | — | — |
| `userRegMats` | ✅ | ✅ | ✅ | ✅ |
| `userRegOff` | ✅ | ✅ | ✅ | ✅ |
| `userRegParties` | ✅ | ✅ | ✅ | ✅ |
| `userRegPartyEdits` | ✅ | — | — | — |
| `userRegSortEdits` | ✅ | ✅ | ✅ | — |
| `userRegSorts` | ✅ | ✅ | ✅ | — |
| `userRegUnits` | ✅ | ✅ | ✅ | ✅ |
| `userRegWorkers` | ✅ | ✅ | ✅ | ✅ |
| `userRoles` | ✅ | — | — | — |
| `userSeasonStart` | ✅ | ✅ | ✅ | ✅ |
| `userSortColors` | ✅ | ✅ | ✅ | ✅ |
| `userStaff` | ✅ | ✅ | ✅ | ✅ |
| `userSysUsers` | ✅ | — | — | — |
| `userTaskCfg` | ✅ | ✅ | ✅ | ✅ |
| `userTaskNorm` | ✅ | — | — | — |
| `userTasks` | ✅ | ✅ | ✅ | ✅ |
| `userZiyan` | ✅ | ✅ | — | — |

**Birləşmiş, dublikatsız cəm: 52.** Bölgü: agri-mobil **52** · src **42** · masaüstü DC **39** · mobil-test **29**.

**Yalnız masaüstündə olan açar: 0.** Yəni mobil build masaüstünün **tam supersetidir** — hesabatın cədvəl xəritəsi üçün baza siyahı **52 açarlıq mobil siyahıdır**, 39-luq masaüstü siyahısı deyil.

### 3.1 Masaüstü DC-də olmayan 13 açar (backend cədvəl xəritəsində örtülməyən sahələr)

`cfgNormPct` · `cfgRolePerms` · `userForecast` · `userGoller` · `userLossMeta` · `userProdCats` · `userProducts` · `userRegBaseDel` · `userRegPartyEdits` · `userRoles` · `userSysUsers` · `userTaskNorm` · `userZiyan`

---

## 4. Mobil vs masaüstü — struktur müqayisəsi

### 4.1 EYNİ qalanlar

- **Naviqasiya: 11 modul, eyni id və etiketlərlə** — `agri-mobil.logic.js:34` (`agri-mobil.html:52`) vs `desktop-dc.logic.js:32` (`agri FMS.dc.html:3926`): `dashboard · fermalar · ekmeler · emeliyyatlar · materiallar · maliyye · aqronom · texnika · reyestr · xeberdarliqlar · audit`. [[texniki-hesabat/04-rollar-rbac]] §4.3-ün «11 nav modulu» iddiası **qüvvədədir**.
- **Qlobal CSS bayt-bayt eynidir** — hər üç buildin `<helmet><style>` bloku **2 215 simvol**, fərq sıfır.
- **Reyestr tab sayı: 13** (hər üç buildə).
- Persist mexanizmi, tək `agriUserData.v1` açarı, `persistUser` qapısı.

### 4.2 «Mobil» buildlərdə mobil-spesifik heç nə YOXDUR

| Marker | masaüstü DC | src | agri-mobil |
|---|:--:|:--:|:--:|
| `vw >= 820` / `vw < 820` həddi | 3 / 3 | 3 / 3 | 3 / 3 |
| `mobileNavOpen` | 14 | 14 | 14 |
| `deviceOverride` | 6 | 6 | 6 |
| `bottom-sheet` | 0 | 0 | 0 |
| `touchstart` / `swipe` | 0 | 0 | 0 |
| `safe-area` / `env(` | 0 | 0 | 0 |
| `@media` (məntiqdə) | 0 | 0 | 0 |
| `@media` (şablonda) | 2 | 2 | 2 |
| `serviceWorker` / `manifest` / `theme-color` | 0 | 0 | 0 |

**Viewport meta da fərq yaratmır.** `maximum-scale=1` (iOS-da input fokusunda avto-zoom-u söndürür) həm `agri-mobil.html:5`, `agri-mobil-safari-src.html:5`, iphone build-də, **həm də masaüstü `agri FMS.dc.html:5`-də var**. Onu daşımayanlar `src.html:5` və `agri-mobil-test.html`-dir — yəni bu, mobil-vs-masaüstü fərqi deyil, **köhnə-vs-yeni** fərqidir.

Nəticə: **cari mobil build ilə masaüstü DC arasında bir dənə də mobil-spesifik fərq yoxdur.** Responsiv davranış hər üç buildə eynidir və **artıq masaüstü DC-də mövcuddur**: `const M = forced ? (forced === 'mobile') : (s.vw < 820)` (`agri-mobil.logic.js:898` → `agri-mobil.html:916`), off-canvas nav (`toggleSidebar`, logic 5850), 🖥/📱 önizləmə düyməsi (`setDesktop`/`setMobile`, logic 5856-5857), 412px telefon çərçivəsi (logic 949).

### 4.3 Modal / overlay deltası

Body-scroll kilid siyahısından (`agri-mobil.logic.js:875` vs `desktop-dc.logic.js`): masaüstü **27**, mobil **29**. Əlavə: **`regDetail`** (reyestr detal modalı, Reyestr 2.0) və **`rolePermAsk`** (rol icazə modalı). Silinən modal yoxdur.

### 4.4 Metod deltası — mobildə 7 YENİ, masaüstüdə eksklüziv 0

`allSysUsers` · `roleNamesAll` · `_rolePermDefault` · `_permOf` · `_regBaseDel` · `productNames` · `lossRowAllocOf`

### 4.5 Reyestr tab adlarının dəyişməsi

| id | masaüstü DC / src | agri-mobil (08-05) |
|---|---|---|
| `workers` | İşçi kateqoriyaları | **Günəmuzd kateqoriyaları** |
| `categories` | Kateqoriyalar | **Maliyyə kateqoriyaları** |
| `users` | İstifadəçilər & Rollar | **Sistem girişi & Rollar** |

[[texniki-hesabat/03-modullar/3.10-registry]]:108 **köhnə adları** sadalayır.

### 4.6 Xarici asılılıqlar — heç bir build tam self-contained deyil

Inline asset-lər base64+gzip manifestindən dekod edilib yoxlanılıb.

| Build | lucide ikonlar | Inter şrift | React / ReactDOM | `support.js` |
|---|:--:|:--:|:--:|:--:|
| `agri-mobil.html` | unpkg (xarici) | Google Fonts (xarici) | xarici | xarici (`./support.js`) |
| `agri-mobil-safari-src.html` | unpkg | Google Fonts | xarici | xarici |
| `agri-mobil-iphone.html` | **unpkg (xarici)** | **Google Fonts (xarici)** | ✅ inline (10 751 + 131 835 B) | ✅ inline (69 150 B) |
| `src.html` | unpkg | Google Fonts | xarici | xarici |
| `agri FMS.dc.html` | unpkg | Google Fonts | xarici | xarici |
| `agri-mobil-test.html` | ✅ inline (410 952 B) | ✅ inline (7 × woff2) | **YOXDUR** (nə inline, nə CDN) | ✅ inline (61 088 B) |

**Heç bir build offline açılmır.**

- `agri-mobil-iphone.html` React + ReactDOM + runtime-ı inline edir, amma **ikon və şrift üçün hələ də şəbəkə tələb edir** — yəni `file://`-dan tam işləmir, sadəcə Safari-nin fetch məhdudiyyətini yumşaldır (`wiki/log.md:815-818`: sandbox linki «məhdud-fetch olduğu üçün işləmədi» → bu build həlli).
- `agri-mobil-test.html` şrift və ikonu inline edir, lakin manifestində **React/ReactDOM ümumiyyətlə yoxdur** və `ext_resources` bloku boşdur (`agri-mobil-test.html:174` = `[]`). `support.js` isə `window.React` tələb edir (`support.js:9-12`, `throw new Error("dc-runtime: window.React is not available yet")`) — bu build **yarımçıqdır**, qiymətləndirmə üçün istinad artefaktı sayılmamalıdır.

---

## 5. Hesabatla ziddiyyətlər — ⚠️ KOD-BLOKER

### ⚠️ Z-1 — Rol modeli: «6 statik rol, custom rol YOX» ARTIQ DOĞRU DEYİL

> **LINT 2026-09-23:** bu tapıntı 2026-09-23-də də doğrudur — kanonik kök `claude_design_logic_view/agri FMS.dc.html` (09-23) da eyni kodu daşıyır (`:6242` «Sistem girişi & Rollar» tabı, `:6694-6699` baza 3 rol + `userRoles` + `cfgRolePerms`, `:8680-8710` rol modalı); 08-10 arbitrajının «prototipdə geri qaytarılır» bəndi icra olunmayıb; owner 09-23 rolların konfiqurasiyasını istəyir → [[syntheses/lint-2026-09-23-design-view]] §5.

| Mənbə | İddia |
|---|---|
| [[texniki-hesabat/03-modullar/3.02-users]]:72 | «**6 statik rol, custom rol YOX (⚡SRS-v2 #2).** Rol dəsti enum-dur» |
| [[texniki-hesabat/03-modullar/3.02-users]]:49 | «Rol-icazə matrisi **entity DEYİL** — 6 rol statik enum olduğundan matris kod-səviyyəli sabitdir» |
| [[texniki-hesabat/04-rollar-rbac]]:28 | «**Per-user custom icazə MVP-də yoxdur** — matris redaktə olunmur; yalnız read-only arayış» |
| [[texniki-hesabat/04-rollar-rbac]]:30 | «Prototipdə matris göstərilirdi, amma **tətbiq olunmurdu**» |

Prototipin 05.08 vəziyyəti bunun **əksidir**:

- **Baza rol sayı 6-dan 3-ə endirilib** + dinamik rollar: `get roleNamesAll(){ return ['Sahib','Operator (briqadir)','Aqronom', ...userRoles.map(r=>r.name)]; }` — `agri-mobil.logic.js:437` (`agri-mobil.html:455`). Demo hesab siyahısı **7 sətir / 6 roldan 3 real login hesabına** endirilib: `agri-mobil.logic.js:94` (`agri-mobil.html:112`) = Elçin Şəfa/Sahib · Rəşad Hüseynov/Operator (briqadir) · Zaur Əliyev/Aqronom; müqayisə üçün `desktop-dc.logic.js:92` (`agri FMS.dc.html:3986`) = 7 hesab / 6 rol (Sahib · Aqronom · Mühasib · Menecer · Operator ×2 · Baxış).
- **İcazələr redaktə olunur və persist olunur:** `_permOf(role,navId)` `cfgRolePerms`-dən oxuyur — `logic:442` (`agri-mobil.html:460`); rol modalında hər modul üçün Görmür(0)/Baxır(1)/Tam(2) seçilir və `persistUser({cfgRolePerms:cur, userAudit:[…]})` yazır — `logic:2199-2202` (`agri-mobil.html:2217-2220`).
- **Tətbiq olunur (fake deyil):** `persistUser` mərkəzi yazı-qapısıdır — icazə `1` (baxır) olanda **heç bir yazı keçmir**, `logic:373` (`agri-mobil.html:391`); nav görünürlüyü də matrisdən gəlir (`logic:960-961`), login sonrası yönləndirmə də (`logic:5839`).
- Sahib sütunu kilidlidir (lockout qorunması), custom rol istifadədə deyilsə silinə bilər (`logic:2196-2198`).
- `cfgRolePerms` bütün 4 artefaktda **yalnız `agri-mobil`-dədir**: `grep -c cfgRolePerms` → agri-mobil **11**, src **0**, masaüstü DC **0**.

Nəticə: `userRoles` + `cfgRolePerms` + `userSysUsers` **backend-də real entity/cədvəl tələb edir**. `GET /v1/roles`-un «statik read-only arayış» kimi təyini ([[texniki-hesabat/03-modullar/3.02-users]]:66) yenidən yazılmalıdır.

### ⚠️ Z-2 — Mobil kəsim həddi: hesabat **≤480px**, prototip **820px**

> **LINT 2026-09-23:** dizaynın kök `claude_design_logic_view/CLAUDE.md` (sahib qaydası, 21.09) «hər ekran əvvəl telefonda (≤480px, JS `isMobile`)» yazır — «480 heç bir artefaktda yoxdur» iddiası artıq doğru deyil; CSS kəsim həddi 820px qalır.

Hesabatda 11 sətirdə «Mobil (≤480px)» yazılıb ([[texniki-hesabat/03-modullar/3.14-dashboard]]:117, [[texniki-hesabat/03-modullar/3.15-audit]]:101, [[texniki-hesabat/03-modullar/3.07-materials]]:209, [[texniki-hesabat/03-modullar/3.05-plantings]]:127, [[texniki-hesabat/03-modullar/3.03-land]]:110, [[texniki-hesabat/03-modullar/3.12-machinery]]:106 və s.). Prototipin yeganə həddi **820px**-dir (`agri-mobil.logic.js:864, 898`; şablonda `@media (max-width:820px)`). 480 rəqəmi heç bir artefaktda yoxdur.

Bundan başqa hesabatın mobil UI tələbləri (bottom-sheet ×6 sətir, tap ≥44px ×9 sətir, chip-scroll) prototipdə **icra olunmayıb** — bunlar SRS tərəfi tələbləridir, prototip müşahidəsi deyil. Hesabatın mətni bu ayrımı açıq göstərmir.

### ⚠️ Z-3 — Hesabat mobil buildlərdən xəbərsizdir

`texniki-hesabat/` altında `agri-mobil`, `safari-src`, `mobil/` sətirlərinə **0 istinad**. Bütün prototip sitatları `agri FMS.dc.html`-ə gedir (məs. [[texniki-hesabat/03-modullar/3.01-auth]]:12 → `agri FMS.dc.html:58–118, 4019–4020, 8199–8209`) — yəni **07-21 və ya daha köhnə snapshot-a**.

### ℹ️ Z-4 — Doğru çıxan iddialar (ziddiyyət YOX)

- `localStorage['agriUserData.v1']` açarı [[texniki-hesabat/01-layihe-ozeti]]:18-də **düzgün** adlandırılıb.
- «Persistence tam server-side, localStorage KÖÇMÜR» ([[texniki-hesabat/02-texniki-memarliq]]:18) — prototipdə API qatının olmadığı təsdiqləndi.
- «11 nav modulu» — təsdiqləndi.
- «Offline sync MVP deyil, yalnız seam» ([[texniki-hesabat/06-inteqrasiyalar]] §6.4) — prototipdə offline/PWA/idempotentlik markeri sıfır; hesabat bunu prototipə istinadla iddia etmir, ADR-a istinad edir. Uyğundur.

---

## 6. Hesabatda ÖRTÜLMƏYƏN avqust funksionallığı

`grep` ilə [[texniki-hesabat/00-uz-mundericat|hesabatın 27 md faylında]] axtarıldı — aşağıdakıların **heç biri tapılmadı**:

| Funksiya | Prototip yeri | Persist açarı | Hesabat |
|---|---|---|---|
| **D-23 Ziyan jurnalı** (material/ağac ziyanı; maya hovuzuna GİRMİR) | `agri-mobil.logic.js:4101` | `userZiyan`, `userLossMeta` | ❌ 0 istinad |
| **D-12 Proqnoz maya** (əl ilə «gözlənilən məhsul» inputu) | `agri-mobil.logic.js:3074` | `userForecast` | ❌ 0 istinad |
| **S5 Replant** (köhnə + replant eyni sortda birləşir) | `src.logic.js` diff, 08-03 | `userEkmeler` genişlənməsi | ❌ 0 istinad |
| **№16 Əl norması** (bağ-bağ norma + konfiq hədd) | `agri-mobil.logic.js:2063` | `userTaskNorm`, `cfgNormPct` | ❌ 0 istinad |
| **Məhsullar reyestri + FAO kateqoriya** | `productNames` metodu | `userProducts`, `userProdCats` | ❌ (hesabat `products` üçün «MVP sabit — CRUD yox» yazır, [[texniki-hesabat/03-modullar/3.17-er-hub]]:33) |
| **Gəlir növü: Xidmət/Digər gəlir** | `wiki/log.md` 08-05·17 | `userFin` genişlənməsi | ❌ 0 istinad |
| **Sistem istifadəçiləri CRUD** | `allSysUsers` (`:436`) | `userSysUsers` | ❌ (hesabat matrisi read-only sayır) |
| **Baza qeyd override + tombstone silmə** | `_regBaseDel` | `userRegBaseDel`, `userRegPartyEdits` | ❌ 0 istinad |
| **Göllər reyestri** | tab `goller` | `userGoller` | ◐ qismən — [[texniki-hesabat/03-modullar/3.03-land]] `lakes` cədvəlini tanıyır, user-CRUD-u yox |

> ⚠️ Xüsusi diqqət: `userProducts` — hesabat `products` üçün «**MVP sabit — CRUD yox**» yazır ([[texniki-hesabat/03-modullar/3.17-er-hub]]:33), prototip isə 2026-08-05-də məhsulları **tam reyestrə** çevirib (`wiki/log.md` 08-05·15: «MƏHSULLAR REAL REYESTR OLDU — sahib təsdiqi»). Bu, birbaşa data-modeli ziddiyyətidir.

---

## 7. Tövsiyələr

1. **Baza siyahını dəyişdir.** Backend cədvəl xəritəsi 39 açarlıq masaüstü siyahısından deyil, **52 açarlıq `agri-mobil.html` siyahısından** çıxarılmalıdır (§3).
2. **Z-1-i owner-ə çıxar (kod-bloker).** «6 statik rol / matris redaktə olunmur» qərarı prototipdə ləğv olunub. Sual: MVP-də dinamik rol + redaktə olunan icazə matrisi **var, yoxsa yox?** Cavab data modelini dəyişir (`roles`, `role_permissions`, `users` cədvəlləri).
3. **Z-2-ni düzəlt.** Hesabatdakı 11 «≤480px» sətri ya prototipin **820px** həddinə uyğunlaşdırılmalı, ya da «SRS tələbidir, prototipdə yoxdur» kimi açıq işarələnməlidir.
4. **Mobil artefaktlar rəsmi mənbəyə çevrilməlidir.** [[texniki-hesabat/_konvensiya]] mənbə iyerarxiyasında `agri FMS.dc.html` yerinə `mobil/agri-mobil.html` (2026-08-05) göstərilməlidir; `src.html` və `uploads/` DC **arxiv** kimi qeyd olunsun.
5. **§6 avqust funksiyaları üçün delta-audit.** 8 örtülməyən funksiya ya hesabata əlavə edilməli, ya da açıq şəkildə **post-MVP** kimi qeydə alınmalıdır.
6. **`support.js`-i backend qapsamından çıxar** — generasiya olunmuş render runtime-ıdır, məhsul kodu deyil.

---

## Əlaqəli

[[texniki-hesabat/00-uz-mundericat]] · [[texniki-hesabat/02-texniki-memarliq]] · [[texniki-hesabat/04-rollar-rbac]] · [[texniki-hesabat/03-modullar/3.02-users]] · [[texniki-hesabat/03-modullar/3.10-registry]] · [[texniki-hesabat/03-modullar/3.17-er-hub]] · [[texniki-hesabat/06-inteqrasiyalar]] · [[syntheses/demo-vs-srs-2026-07-16]] · [[syntheses/open-questions]] · [[syntheses/data-model-core]]
