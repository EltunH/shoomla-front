---
title: "Plan — Shoomla üçün «strategiya oyunu kimi» bağ xəritəsi (WareTrack-dan nə götürürük)"
type: synthesis
status: draft
created: 2026-10-10
updated: 2026-10-10
sources:
  - "[[sources/2026-10-10-waretrack-strategy-game-ui]]"
  - "[[decisions/0010-spatial-postgis]]"
  - "[[decisions/0002-tech-stack]]"
  - "[[code-sessions/OWNER-QERARLAR-2]]"
  - "[[claude_design_logic_view/wiki/research/Görüş - Səlahəddin bəy 2026-08-11]]"
tags: [plan, ui, ux, 3d, map, dashboard, frontend, landing]
---

# Plan — «strategiya oyunu kimi» bağ xəritəsi

> Tək cümlə: WareTrack-ın naxışlarını (seç → kart, siyahıdan kameraya uçuş, canlı status, sahədən-sahəyə keçid) Shoomla-nın bağ iyerarxiyasına (bağ → kvartal → cərgə → ağac) köçürmək olar; fərq budur ki, bizdə data **real** olacaq, amma GPS olmadığı üçün «canlı hərəkət» yox, **iş qeydlərinin vəziyyəti** göstərilir.

Status: **draft — owner qərarı gözləyir** (aşağıda «Owner sualları»). Bu səhifə plan və araşdırmadır, kanon deyil.

## 1. WareTrack-dan nə öyrəndik (qısa)

Ətraflı: [[sources/2026-10-10-waretrack-strategy-game-ui]].
- Stack **React + React Three Fiber (three.js)**, dizayn «just Opus» + çoxlu xırda düzəliş; data simulyasiyadır.
- Dəyəri UI elementlərində deyil (KPI, kart, siyahı — adi dashboard), **3D dünyanın ortaq kontekst olmasında**dır: hər siyahı sətri, hər kart dünyada bir obyektə bağlıdır və kamera ora uçur.
- Zəif yerləri: yalnız masaüstü, tənqidçilər «praktikdirmi?» soruşur, əsl problem çox vaxt UI deyil, dağınıq alətlərdir.

## 2. Shoomla-ya köçürmə (domen xəritəsi)

| WareTrack | Shoomla qarşılığı | Data mənbəyi (mövcud) |
|---|---|---|
| Sahə (WH-01…05), «Network overview» | **Bağ** (Quba, Şamaxı…), «Bütün bağlar» | `farms`; `/v1/auth/me` bağ siyahısı ([[code-sessions/OWNER-QERARLAR-2]] §33) |
| Anbar binası, dok zonaları | **Kvartal** (poliqon), seksiya | `parcels` + PostGIS kontur ([[decisions/0010-spatial-postgis]]); sahə yalnız SQL `parcel_figures` |
| Palet, rəf | **Cərgə** + **ağac**, sort rəngi, itki (boş yer) | `plantings.row_ranges`, `planting_tree_count`, `planting_row_losses` |
| Forklift/maşın hərəkəti | **Briqada işi** cərgə aralığında (budama 14–22), irəliləmə | `work_plans` → `work_entries` (`Sİ-`), norma % |
| Seçilmiş obyekt kartı | Kvartal kartı: sort, ağac sayı, itki, son çiləmə, maya/kq | plantings, agronomy, maya (sezon) |
| Göndəriş mərhələləri | Sezon mərhələləri: budama → çiləmə → … → yığım; və ya işin vəziyyəti (plan → davam edir → tamamlandı) | work_plans statusları |
| Aşağı siyahı (Docks/Forklifts/Trucks) | Tab-lar: **İşlər / Briqadalar / Texnika** | field-work, machinery |
| Status rəngi, «At gate», «Low stock» | **Xəbərdarlıqlar** xəritədə pin kimi: norma-altı iş, PHI pəncərəsi (çiləmədən sonra yığım qadağası), icarə müddəti, anbarda az dərman | W6 alerts (növbəti iş, NOW) |
| Live saat, 12× simulyasiya | **Sezonu geri oynatma** (time-lapse): hansı kvartalda nə vaxt nə edilib | work_entries tarixçəsi |

**Bilərəkdən götürmədiklərimiz:** canlı maşın/insan izləmə — müştəri GPS-i rədd edib (N4, «hələki ehtiyac duymuruq», [[claude_design_logic_view/wiki/research/Görüş - Səlahəddin bəy 2026-08-11]]); şəhər miqyaslı dekor; follow-kamera (hərəkət edən obyekt yoxdur).

**Bizim üstünlüyümüz:** WareTrack-ın datası uydurmadır; bizimki backend-də artıq var (kvartal, cərgə, ağac, iş qeydi, maya). Xəritə «gözəl demo» yox, mövcud datanın yeni girişi olur.

## 3. Mərhələli plan

| Faza | Nə | Harada | Asılılıq | Uğur meyarı |
|---|---|---|---|---|
| **F0 — landing demo** | Hero-dakı 2D bağ sxemini **interaktiv** etmək: kvartala/cərgəyə hover → etiket, klik → kart (sort, ağac, son iş), briqada işinin cərgələr boyunca irəliləməsi, kiçik saat. Nümunə data, «nümunə» etiketi qalır | `landing/index.html` (canvas/SVG, kitabxanasız) | yoxdur | Telefonda da işləyir; səhifə yükü < +30 KB [ölçülməlidir]; pilot müsahibəsində «bu nədir?» yox, «bu bizim bağdır» reaksiyası |
| **F1 — prototip spike** | R3F ilə bir bağ, seed data: kvartal blokları, instanced ağaclar, seç → kart, siyahı → kameraya uçuş, alert pinləri | ayrıca spike qovluğu (`agri-web` hələ başlamayıb, §33) | dizayn qərarı | 1 bağ / ~60 000 ağac masaüstündə və orta telefonda axıcı [ölçülməlidir, K-19]; owner + 1 pilot fermer baxır |
| **F2 — real data** | API-yə qoşmaq: parcels, plantings, work_entries, alerts; kartlar mövcud modul səhifələrinə aparır | `agri-web` | F1 qərarı, W6 alerts, kontur datası | Xəritə W6 dashboard-un bir görünüşü olur (cədvəl əvəzinə yox, yanında) |
| **F3 — sezon oynatma, çox bağ** | Time-lapse, «Bütün bağlar» icmalı, müqayisə | `agri-web` | F2 | Owner üçün həftəlik yoxlama 1 ekranda |

**Texniki seçim (Claude-un tövsiyəsi):**
- **2.5D/2D ilə başla**, tam 3D yox: F0 canvas, F1-də R3F ortografik/dar-FOV kamera. Səbəb: hədəf telefonda da işləməlidir ([[decisions/0002-tech-stack]] «sadəcə responsive web»), WareTrack isə yalnız masaüstüdür.
- R3F ADR-0002-nin **Vite + React + TS** stack-inə oturur. Müəllif Next.js tövsiyə edir, amma R3F üçün SSR onsuz da işləmir — bizə SPA kifayətdir, ADR dəyişmir.
- Ağaclar üçün `InstancedMesh` məcburidir (bağda on minlərlə ağac). LOD: uzaqdan kvartal rəngli blok, yaxında cərgə, ən yaxında ağac.
- 3D etiket və kartlar DOM-da (drei `<Html>`) — i18n (AZ/EN) və accessibility üçün.
- **Hər 3D görünüşün cədvəl qarşılığı** olmalıdır (klaviatura, ekran oxuyucu, zəif telefon).

**İş üsulu (müəllifdən):** estetikanı əvvəlcə seç (istinad oyunu/şəkil), qısa ilk prompt, 5–6 tapşırıqlıq dövrlər, hər dövrdən sonra özün yoxla; ilk görünüş səhvdirsə yenidən başla.

## 4. Risklər və ziddiyyətlər

- ⚠ **Ziddiyyət — [[decisions/0010-spatial-postgis]]:** «Xəritə UI özü sonrakı feature-dir». F1–F3 xəritə UI-ni MVP-yə yaxınlaşdırır. ADR dəyişmir, amma **sıra** owner qərarıdır. F0 (landing) ADR-ə toxunmur.
- ⚠ **Ziddiyyət — [[code-sessions/OWNER-QERARLAR-2]] §33:** frontend dizayn bitəndən sonra başlayır. F1 spike dizaynın bir hissəsi kimi edilə bilər, amma `agri-web` qərarı ayrıcadır.
- **Kontur datası:** kvartal poliqonları hələ real bağlar üçün çəkilməyib (xəritə UI yoxdur). F2-yə qədər sxematik düzülüş (kvartal → düzbucaqlı, cərgə sayı ilə) lazım ola bilər.
- **«Praktikdirmi?» tənqidi** (WareTrack cavabları): animasiya menecerin işini yavaşlada bilər. Qayda: xəritə **giriş nöqtəsidir**, cədvəl və formalar qalır; hər animasiya < 300 ms və söndürülə bilər (`prefers-reduced-motion`).
- **Performans:** ölçülmədən iddia yoxdur (K-19). F1-in əsas sualı budur.
- **Startup müraciəti:** landing-dəki F0 «real məhsul» kimi təqdim olunmamalıdır — nümunə data etiketi qalır.

## 5. Owner sualları

> **Owner cavabı 2026-10-10:** S1 (F0 indi?) → **«Sonra»** — landing indiki kimi qalır. S3 (xəritə MVP-yə?) → **«Hələ qərar verməmişəm»** — plan draft qalır, ADR-0010 sırası dəyişmir. S2 və S4 açıqdır.

1. F0 (landing-də interaktiv bağ sxemi) indi edilsinmi? — ADR-ə toxunmur, startup müraciəti üçün «wow» verir.
2. F1 spike nə vaxt: W6 alerts + dashboard-dan əvvəl, sonra, yoxsa dizayn işinin içində?
3. Xəritə MVP-yə daxil olsun (ADR-0010 «sonrakı feature» sırasını dəyişmək), yoxsa MVP-dən sonra qalsın?
4. Pilot fermerə (Şamaxı) F0/F1 göstərib reaksiya yoxlanılsınmı? (müsahibə üsulu: [[sources/2026-10-10-waretrack-strategy-game-ui]]-dəki tənqidləri sual kimi istifadə et — «bunu hər gün açardınızmı, nəyə görə?»)
