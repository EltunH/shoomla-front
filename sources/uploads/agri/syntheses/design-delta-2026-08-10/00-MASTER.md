---
title: "Dizayn deltası 2026-07-16 → 2026-08-05 — MASTER sintez"
type: synthesis
status: active
created: 2026-08-10
updated: 2026-09-23
tags: [delta, arbitraj, backend-spec, blocker, moc]
---

# Dizayn deltası — MASTER (2026-08-10)

> ⚠ **LINT 2026-09-23:** bu registrdən sonra dizayn 2026-09-23-ə qədər davam edib və owner 2026-09-23-də cavab vərəqini doldurub — cari status **§8**-dədir (hansı bloker bağlandı/dəyişdi, ⚡#35 yenidən açıldı → 2026-09-24 Dəq 5 = a ilə bağlandı). Tam hesabat: [[syntheses/lint-2026-09-23-design-view]].

> **Bir cümlə:** [[texniki-hesabat/00-uz-mundericat|Texniki hesabat]] 2026-07-16-da dondurulub, amma prototip/dizayn işi **2026-08-05-ə qədər davam edib** — hesabat üçüncü dəfə hərəkət edən hədəfin arxasında qalıb.

Mənbə: `claude_design_logic_view/` (43 MB — 22 hesabat · prototip wiki · 4 mobil build · 288 skrinşot).
Alt-fayllar: [[01-hesabat-delta]] · [[02-wiki-handoff-delta]] · [[03-mobil-artefakt-delta]]

## 0. Vəziyyət mənzərəsi

| | Tarix | Vəziyyət |
|---|---|---|
| Texniki hesabat draft v2 | 2026-07-16 | Dondurulub — backend bunun üzərinə yazılacaq |
| Prototip son icra | 2026-08-05 (gecə) | Reyestr 2.0 R1–R4 icra olundu |
| **Təsdiq gözləyən planlar** | 2026-08-05 | **5 sənəd, kod yazılmayıb** |
| Başlanmamış iş | — | S6 İdxal |
| Bu gün | 2026-08-10 | Kod hələ yoxdur |

**Dizayn DONMAYIB.** 05.08 tarixli 5 plan («Reyestr 2.0» qalıqları · Sistem girişi U1–U4 · Tənzimləmələr 2.0 T1–T5 · Kateqoriyalar K1–K3 · İşçi qatları D1–D4) hamısı *«kod dəyişməyib — plan təsdiq gözləyir»* vəziyyətindədir.

## 1. ✅ Owner arbitrajı — 2026-08-10 (rol modeli) — BAĞLANDI

**Qərar (2026-08-10):** «6 rol qalır, icazə matrisi kod səviyyəsində sabit» — [[texniki-hesabat/04-rollar-rbac]] kanonu dəyişmir.

**⚠️ DÜZƏLİŞ (mobil artefakt analizindən sonra):** bu qərar **səhv fakt üzərində** verilib. Mən U2-ni «təsdiq gözləyən plan» kimi təqdim etdim — 05.08 plan sənədi doğrudan da *«kod dəyişməyib»* yazır. **Amma kod artıq yazılıb və daha da irəli gedib.**

Sübut — `mobil/agri-mobil.html` (masaüstü `agri FMS.dc.html`-də bu simvolların **hamısı 0**-dır):

| Sübut | Sətir | Nə göstərir |
|---|---|---|
| `// — U1/U2 (05.08): … rollar = baza 3 + userRoles; icazələr cfgRolePerms (0 görmür · 1 baxır · 2 tam) —` | `:453` | U1/U2 **icra olunub** |
| `get roleNamesAll(){ return ['Sahib','Operator (briqadir)','Aqronom', ...userRoles.map(r=>r.name)] }` | `:455` | **Baza rol = 3**, üstünə limitsiz custom rol |
| `A({ userRoles:[...s.userRoles, {name:nm}] }, '— → rol: '+nm)` | `:5790` | **Custom rol YARADILIR** |
| `persistUser({ userRoles: …filter(r=>r.name!==rn) … 'rolu silindi')` | `:2225` | Custom rol **silinir** |
| `_permOf(role,navId){ … state.cfgRolePerms[role][navId] … }` | `:460` | Matris **persist olunur** |
| `_navAllowed = nav.filter(n=>this._permOf(curRole,n.id)>0)` | `:978` | **Nav real gating** |
| `_canWriteView = (vid)=> … this._permOf(curRole,vid)>=2` | `:979` | **Yazma gating** |

**Yəni prototip kanondan üç yerdə ayrılıb:**
1. **Rol sayı:** 6 → **3 baza** (Mühasib · Menecer · Baxış prototipdə ümumiyyətlə yoxdur).
2. **Rol dəsti sabit deyil:** custom rol yaradılır/silinir → `roles` cədvəli tələb olunur.
3. **Dənəlik:** hesabatın `O Y D L İ` aksiya matrisi əvəzinə **3 səviyyə** (`0 görmür · 1 baxır · 2 tam`) modul üzrə.

### ✅ YEKUN ARBİTRAJ (owner 2026-08-10) — variant (a), kanon qalır → **⚡#35** ([[texniki-hesabat/_konvensiya]])

**Owner təsdiqi: 6 rolun hamısı realdır** (Mühasib/Menecer/Baxış yaxın gələcəkdə də daxil) → hesabat modeli qalır:
- **6 statik rol enum + kod-sabit `O Y D L İ` aksiya matrisi**; `roles`/`role_permissions` cədvəlləri **yaradılmır**.
- **Prototipdə geri qaytarılır:** `userRoles` (custom rol) + `cfgRolePerms` redaktəsi.
- **Prototipdə SAXLANILIR:** U1 (istifadəçi CRUD, `userSysUsers`) + U3 (bağ əhatəsinin real tətbiqi) — ziddiyyət yoxdur, `3.02-users` genişlənməsidir.
- MVP-də yalnız 3 rol login alır; enum 6-nı əhatə edir → yeni rol = kod dəyişikliyi, konfiq deyil.

**Əsaslandırma (texniki):** prototipin modul-səviyyə `0/1/2` dərəcəsi owner-in 2026-07-04 **aksiya-səviyyə** qərarlarını ifadə edə bilmir — «Menecer maliyyə=oxu, tək istisna əmək verildi təsdiqi» ([[texniki-hesabat/04-rollar-rbac|04-rollar-rbac.md:51]]), kassa sayımı, bağlararası köçürmə, ləğv səlahiyyəti. Custom rol prototipin öz 05.08 planına da zidddir (məsləhətçi tövsiyəsi «yox» idi, owner cavab verməmişdi).

**→ C9, C10 BAĞLANDI. Həftə 1 auth işi AÇIQDIR.**

## 2. Delta miqyası

| Mənbə | Nəticə |
|---|---|
| Hesabat qovluğu (22 sənəd) | 69 owner qərarı: **26 BLOKER · 29 VACİB · 14 UI-ONLY** |
| Prototip wiki + Backend Handoff | 11 yeni/dəyişmiş R + **22 spec boşluğu** |
| Dublikatsız birləşmiş BLOKER | **24** (rol qərarı 2-sini bağladı) |

## 3. BLOKER registri (dublikatsız, dedup edilmiş)

### 3A. Hesabatda SİFİR qarşılığı olan yeni backend səthləri

| # | Mövzu | Sübut | Hədəf |
|---|---|---|---|
| B1 | **Ziyan jurnalı** (03.08) — ayrıca ledger, mayaya girmir, Maliyyə 6-cı alt-tab | `grep "Ziyan"` → hesabatda 0; ⚡#1 hələ «5 alt-tab» deyir | 3.08, 3.09, _konvensiya |
| B2 | **Material ziyanı = real FIFO stok hərəkəti** (`matDeltas` + yararsız sətri) | S5/03.08 v2 | 3.07 |
| B3 | **Mənfi sayım fərqi → avto-Ziyan** körpüsü | 03.08 v6 | 3.07→3.08 |
| B4 | **Replant axını** (`replantOf`/`filledBy`, boş-yer limiti, avto-möhür) | 03–04.08 | 3.05 |
| B5 | **Əkmə-id-aware `rowSorts` törəməsi** — eyni sort fərqli əkmələrdən | 03.08 | 3.05, 3.03 |
| B6 | **Mərkəzi `lossRowAllocOf`** — xronoloji itki bölgüsü, canlıya cap | 04.08 bug #2 | 3.05 |
| B7 | **İtki qeydinin cərgə hədəfi** — `planting_losses`-də cərgə sahəsi yox | 3.05 sxem | 3.05 |
| B8 | **Proqnoz maya** — kvartala əl «gözlənilən ton» → sezon xərci ÷ ton | 03.08 | 3.08 |
| B9 | **İntensivlik** — ağac/ha avto-etiket + `cfgIntens1/2` + əl override | S4/D-14 | 3.03, 3.16 |
| B10 | **Bağ-bağ əl norması** (`userTaskNorm`) + `cfgNormPct` hədd | 04.08 №16 | 3.06, 3.16 |
| B11 | **İDXAL səthi** — `grep "idxal"` → hesabatda **0**; §06-da yalnız İxrac var | 06-inteqrasiyalar §6.1 | **06 (yeni §6.x)** |
| B12 | **Sürücü haqqı** — saatlıq / motor-saat tarifi | D-19 | 3.10, 3.06 |
| B13 | **İşçi ödəniş qrafiki** — törəmə `due`; hesabatda `payday` sərbəst mətn | 3.10:27 | 3.10, 3.09 |
| B14 | **Texnika sinfi** — özügedən/aqreqat + traktor+aqreqat cütü | D-06 | 3.12 |
| B15 | **6 yeni `org_settings` parametri** — norma %, intensivlik ×2, ödəniş dövrü/günü, icarə günü, norma pəncərəsi | T1 planı | 3.16 |
| B16 | **Party sahələri: Növ (Hüquqi/Fiziki) · Ünvan · VÖEN · Qeyd** — `grep "VÖEN"` → **0** | 3.10 sxem | 3.10 |
| B17 | **Reyestr detal read-modeli** — «əlaqəli canlı qeydlər» (müştəri→satışlar, işçi→maaş…) | R2, icra 05.08 | 3.10 |
| B18 | **Məhsul reyestri CRUD** + məhsul kateqoriyaları öz domenində | K2 | 3.10 |
| B19 | **«Kassadan ödəyə bilər» bayrağı** — Employee/User sxemində yox | D-10/D-11 | 3.02, 3.10 |
| B20 | **Gəlir növü `giKind`** (Xidmət / Digər gəlir) | Handoff | 3.08 |

### 3B. Kanon ziddiyyətləri (hesabat X, prototip Y)

| # | Hesabat deyir | Prototip edir | Sübut |
|---|---|---|---|
| C1 | «ÖD qəbz reyestri kassa kitabından **AYRI**» (R-35 f) | **Tək jurnal + növ filtri** (D-22) | 3.09:133 ✅yoxlanıb |
| C2 | ⚡#30(b) «base/system kataloq **silinmir**, yalnız deaktiv» | **Base override-edit + tombstone silmə** (R3, icra 05.08) | _konvensiya:68 ✅yoxlanıb |
| C3 | №26 ağac itkisi «**geri alınmır**» | **İtki qeydi silinir** (audit izi ilə) | _konvensiya:70 + 3.05:141 ⏳ açıq idi ✅ |
| C4 | ⚡#21 pre-harvest maya **göstərilmir** (proqnoz-kod silinib) | Ayrıca, ƏL girişli PROQNOZ bloku (fakt cədvəlləri toxunulmur) | 3.08:74 ✅ — *ziddiyyət deyil, genişlənmədir* |
| C5 | R-15 tutum aşımı = **BLOK** | **Amber xəbərdarlıq** | 3.05:65 |
| C6 | Bütöv-cərgə overlap = **BLOK** | İstənilən kvartalda icazəli | D-27 |
| C7 | BEH = `row_type=avans` offset modeli | **Tam borc + avto hədəfli ÖD** | 3.08:80 |
| C8 | Ödənişi olan qeydin ləğvi = **423 LOCKED** | Amber + avans (ümumi-FIFO örtülü qeyd) | 05:131 |
| C9 | 6 rol | 3 baza rol | ~~**✅ BAĞLANDI ⚡#35 — kanon (6) qalır**~~ → ~~**⚠ YENİDƏN AÇIQ (2026-09-23)**~~ → **✅ 2026-09-24 Dəq 5 = a — MVP-1-də 6 rol + kod-sabit default-lar, Sahib redaktəsi MVP-1-dən sonra ([[code-sessions/OWNER-QERARLAR]] §8)** — §8 |
| C10 | matris kod-sabit | canlı `cfgRolePerms` + custom rol | ~~**✅ BAĞLANDI ⚡#35 — prototip geri qaytarılır**~~ → ~~**⚠ YENİDƏN AÇIQ (2026-09-23)**~~ → **✅ 2026-09-24 Dəq 5 = a — MVP-1-də 6 rol + kod-sabit default-lar, Sahib redaktəsi MVP-1-dən sonra ([[code-sessions/OWNER-QERARLAR]] §8)**; tarixçə: prototip geri qaytarılmayıb, owner 11.08 klik-turla təsdiqləyib, owner 09-23 konfiqurasiyanı istəyir — §8 |

### 3C. Hesabatın öz daxilindəki ziddiyyətlər (delta-dan asılı deyil)

- Handoff §2-də R-27 hələ `median × 0.8`, §5a isə `cfgNormPct` deyir → owner arbitrajı.
- §1a/R-24 «ödəniş tarixi ≥ borc tarixi» ilə F-S1 qərarı (party-səviyyə əvvəlki tarix bilərəkdəndir) uzlaşdırılmayıb.

## 4. Mənbə boşluqları (dürüstlük qeydi)

- **S1 və S3 sessiya hesabatları qovluqda YOXDUR.** D-18 («verəcək borcda tarix OPSİONAL») icra olunubsa, ⚡#13 («nisyədə `due_date` MƏCBURİ, keçmiş tarix 422 BLOK») ilə **27-ci bloker** yaranır — sübut yoxdur, owner-dən soruşulmalıdır.
- «S2d maaş qrafiki 28.07 narazılıq» istinad edilir, **28.07 sənədi yoxdur** → D-18/B13 statusu naməlum.
- `storeCat` (D-13 anbar bölgüsü) prototip wiki-nin heç bir faylında tapılmadı → icra olunub-olunmadığı təsdiqlənmir.

## 4A. Mobil artefaktlar — «mobil build» əslində DAHA YENİ buildir

- **Tək `localStorage` açarı `agriUserData.v1`, içində 52 alt-açar.** Bölgü: `agri-mobil.html` **52** · `src.html` 42 · masaüstü `agri FMS.dc.html` **39**. **Yalnız masaüstündə olan açar: 0** → mobil tam supersetdir. **Backend cədvəl xəritəsi 39-luq deyil, 52-lik siyahıdan çıxarılmalıdır.**
- `agri-mobil.html` (05.08) masaüstü DC-nin (21.07) supersetidir — 95 vs 88 metod, 29 vs 27 modal, 0 silinmiş element. **Hesabat köhnə artefaktı sitat gətirir.**
- **Mobil-spesifik kod praktiki olaraq yoxdur:** eyni 820px həddi, eyni CSS (bayt-bayt), `bottom-sheet`/`touchstart`/`safe-area`/`serviceWorker`/`manifest` = **0**. Yəni «mobil versiya» ayrıca məhsul deyil, eyni tətbiqin təzə buildidir.
- **4 fayl = 2 tətbiq:** `agri-mobil.html` ≡ `agri-mobil-safari-src.html` (md5 eyni); `-iphone` variantı runtime inline; `src.html` köhnə (03.08) xətt.
- `support.js` = generasiya olunmuş `dc-runtime` (məhsul kodu deyil); heç bir artefaktda `fetch(`/endpoint/`client_uuid` yoxdur.
- **Z-2 (xırda):** hesabatın 11 modul faylında «Mobil ≤480px» yazılıb, prototipdə isə yeganə hədd **820px** (480 yalnız 1 dəfə keçir) → hədd rəqəmi mənbəyə söykənmir.
- **Offline/PWA-da ziddiyyət YOXDUR** — hesabatın «offline seam» maddəsi ADR-a söykənir, prototipdən iddia etmir.

## 5. Həftə 1-ə təsir

Həftə 1 məzmunu ([[texniki-hesabat/07-layihe-teqvimi]] §7.2): repo · docker-compose · Nest skeleton · TenantContext · cavab zərfi · auth · CI · OpenAPI scaffold.

- **Bloklanmır:** infra, tenant, zərf, CI, OpenAPI scaffold — bu deltaların heç biri onlara toxunmur.
- **✅ AÇILDI:** auth/rol enum — ⚡#35 arbitrajı ilə həll olundu (6 rol enum + kod-sabit matris). `TenantContext` + auth guard yazıla bilər.
- **Həftə 2+ (domen modulları) delta keçidi olmadan başlamamalıdır** — B1–B20 birbaşa `plantings`, `materials`, `finance`, `registry`, `org_settings` sxemlərinə dəyir.

## 6. Cavabsız owner sualları

05.08 planlarında **23 sual** (7-si kod-bloker) + əvvəlki dövrdən **15 sual** = **38**. Tam siyahı: [[01-hesabat-delta]] §E.

Kod-bloker olanlar qısaca: Göllər taleyi · demo seed kontragentlərin qalması · silmə istinadlı qeyddə blok/xəbərdarlıq · S6 idxal hədəf reyestri · «hər reyestr bağ-bağ» prinsipi · parol/auth MVP səviyyəsi · bağ əhatəsinin real tətbiqi.

## 7. Növbəti addım

⏸ **Owner: «necə başlayaq» qərarı gözlənilir** (2026-08-10 — «hələ deyəcəm necə başlayaq, indi analiz et»).

Hazırlıq bitəndə: bu registr → hesabat fayllarına ⚡SRS-v3 işarəsi ilə işlənir.

## 8. Status 2026-09-23 (LINT — [[syntheses/lint-2026-09-23-design-view]])

Mənbələr: [[code-sessions/OWNER-QERARLAR]] (owner cavabları 2026-09-23) · prototip `claude_design_logic_view/wiki/log.md`, `wiki/Decisions.md`, `wiki/Backend Handoff.md`, `wiki/Backlog.md` (08-05 → 09-23).

### 8.1 Bu registrin bəndləri — nə dəyişdi

| # | 08-10 statusu | 2026-09-23 statusu | Mənbə |
|---|---|---|---|
| §1 / C9 / C10 rol modeli | ✅ bağlandı (⚡#35: 6 statik rol, kod-sabit matris, prototip U2 geri qaytarılır) | **✅ 2026-09-24 Dəq 5 = a — MVP-1-də 6 rol + kod-sabit default-lar, Sahib redaktəsi MVP-1-dən sonra ([[code-sessions/OWNER-QERARLAR]] §8).** Tarixçə — ⚠ yenidən açılmışdı: prototip U2-ni geri qaytarmayıb (kanonik `agri FMS.dc.html:6242, 6694-6699, 8680-8710`); owner 11.08 klik-turla U1–U3-ü təsdiqləyib (`wiki/log.md:693`); 05.08 owner «yeni rol + əməliyyat səviyyəsi OLSUN» demişdi (`wiki/log.md:812` — «owner cavab verməmişdi» iddiası səhvdir); owner 09-23 D26②–⑥: default-lar indi, sonra Sahib rolları Reyestrdən dəyişə bilməlidir | [[texniki-hesabat/_konvensiya]] ⚡#35 status |
| §3C R-27 `median × 0.8` vs `cfgNormPct` | açıq | ✅ default 20%, Tənzimləmələrdə dəyişir (owner 09-23 B9) | OWNER-QERARLAR B9 |
| §3C R-24 «ödəniş ≥ borc» vs F-S1 | açıq | ✅ qadağa yalnız hədəfli «Ödə»-də; ümumi ödəniş = avans; `allocation_date = max(...)` (owner 09-23 B10) | OWNER-QERARLAR B10 |
| §4 D-18 (verəcəkdə tarix opsional?) | sübut yox | ✅ alışda istəyə bağlı, satışda məcburi (owner 09-23 B8; prototip QA 16.08 #81 də icranı göstərir) | OWNER-QERARLAR B8 |
| B11 İDXAL səthi | hesabatda 0 | prototipdə icra (29.08: 6 reyestr + jurnal, «köhnə qeyd»); **MVP-1 = yalnız kontragent + açılış borcları + işçilər** (owner 09-23 B4); BullMQ ([[decisions/0013-redis-cache-queue]]) | `wiki/log.md` 29.08 · OWNER-QERARLAR B4 |
| B16 Party VÖEN/Ünvan/Növ | hesabatda 0 | prototip idxal şablonlarında da var (`import-sablonlar/1-techizatcilar.csv`, `2-musteriler.csv`) — hesabata hələ yazılmayıb | — |
| B18 Məhsul reyestri CRUD | K2 planı | prototipdə «Məhsullar» tabı var (`agri FMS.dc.html:6241`); MVP-1 scope-u ⏳ | — |
| §6 «Göllər taleyi» | açıq | owner 09-23 B1: sahələr o task-a çatanda soruşulacaq | OWNER-QERARLAR B1 |
| §6 «demo seed kontragentlər» | açıq | owner 09-23 B2 «müştəri/təchizatçı olacaq» — → ✅ Dəq 2 = a (2026-09-24): demo seed yoxdur; N3: yeni org-a yalnız sistem-qorunan sətirlər | OWNER-QERARLAR B2/N3 |
| §6 «silmə istinadlı qeyddə» | açıq | ✅ 05.08: açıq balans → blok; balans 0 + tarixçə → xəbərdarlıq; istifadəsiz → sərbəst (OWNER-QERARLAR §7 B3) | OWNER-QERARLAR §7 |
| §6 «hər reyestr bağ-bağ» | açıq | ✅ owner 09-23 B5: yeni bağ yalnız sistemin statik datası ilə, köçürmə yox; tərəflər də bağ-bağ (prototip Backlog 23.09, kod hələ yazılmayıb) | OWNER-QERARLAR B5 |
| §6 «parol/auth səviyyəsi» | açıq | ✅ backend-də real parol/kilid/linklər qurulub; dəyərlər owner 09-23 C1a/C1b | OWNER-QERARLAR §7 B6, C1 |
| §6 «bağ əhatəsi» | açıq | ✅ guard işləyir; D27/D30 architect | OWNER-QERARLAR §7 B7 |
| Z-2 (03-mobil) «480 heç bir artefaktda yoxdur» | — | ⚠ dizaynın kök `CLAUDE.md`-si (21.09) «≤480px, JS isMobile» yazır | `claude_design_logic_view/CLAUDE.md` |
| B1, B2–B10, B12–B15, B17, B19, B20, C1–C8 | hesabata işlənməyib | **hələ də işlənməyib** (modul fayllarında yalnız ⚡SRS-v3 göstəriciləri var) | — |

### 8.2 08-10-dan SONRA yaranan yeni səthlər (registrdə yoxdur)

Davamiyyət N2 (11.08) · avto-audit «hər şey auditə» (11.08) · tara N1 (12.08) · partiya mayası N5 (13.08) · saxlama lotu N8 + ixrac təyinatı N9 (14.08, R-40…R-45) · bağ sayı = lisenziya (17.08/28.08, R-50/R-51) · yanacaq N3 (18–27.08, R-46…R-49) · dövr kilidi (28.08, R-52) · S6 idxal + Reyestr ixracı (29–31.08) · sezon modeli (21–23.09, R-07a…R-07f) · reyestr bağ-bağ (23.09). Detal: [[texniki-hesabat/_konvensiya]] «⚡SRS-v3» bölməsi.

### 8.3 Owner qaydası (21.09)
«Spec-dondurma tarixi YOX — yeni məlumatlar «v1-ə girir / v2-yə qalır» etiketi ilə qərara bağlanır» (`claude_design_logic_view/wiki/log.md:152`). Yəni dizayn hələ də hərəkətdədir; backend kanonu hər LINT-də yenilənməlidir.
