---
title: "WareTrack — «strategiya oyunu kimi» anbar idarəetmə UI demosu (Dilum Sanjaya, X)"
type: source
status: active
created: 2026-10-10
updated: 2026-10-10
sources:
  - "https://x.com/DilumSanjaya/status/2106426962738880879"
tags: [ui, ux, 3d, react-three-fiber, game-ui, dashboard, competitor-inspiration]
---

# WareTrack — «strategiya oyunu kimi» anbar idarəetmə UI demosu

> Tək cümlə: Dilum Sanjaya 72 saniyəlik demoda anbar/logistika panelini izometrik 3D «strategiya oyunu» xəritəsi kimi göstərir; React + React Three Fiber ilə, Opus 5.5 ilə qurulub, data **simulyasiyadır** (real deyil).

**Mənbə:** X postu, 2026-10-03 16:51 UTC, [link](https://x.com/DilumSanjaya/status/2106426962738880879). Mətn: «Industrial software doesn't have to feel like industrial software / Manage warehouses like you're playing a strategy game / Built with Opus 5.5». Statistika (2026-10-10, fxtwitter): ~2.2 mln baxış, 24.4k like, 20k bookmark.
**Yoxlama yolu (2026-10-10):** x.com birbaşa açılmır (HTTP 402); post və cavablar `api.fxtwitter.com` ilə alındı; video yükləndi (`~/Videos/waretrack-demo-DilumSanjaya.mp4`, 1250×720, 72 s, səssiz) və 73 kadr (1 fps) + 21 sürətli saniyə 4 fps ilə tam baxıldı. Scene-detection kəsik tapmadı → **tək davamlı ekran yazısıdır**.

## Müəllifin özünün təsdiqlədiyi faktlar

| Fakt | Mənbə (müəllifin cavabı) |
|---|---|
| Stack: **React + React Three Fiber (three.js)** 3D üçün | [reply](https://x.com/DilumSanjaya/status/2106573531018674489), [reply](https://x.com/DilumSanjaya/status/2106542866592137641) |
| Vanilla JS-i tövsiyə etmir: AI-nin yazdığı vanilla JS çətin saxlanılır, model «təkəri yenidən icad edir»; Next.js tövsiyə edir; R3F səhnəsində SSR hazır işləmir | [reply](https://x.com/DilumSanjaya/status/2106573531018674489) |
| Dizayn aləti: «just Opus», üstündən çox xırda düzəliş | [reply](https://x.com/DilumSanjaya/status/2106543374555906296) |
| Gözəl görüntü üçün: əvvəlcə estetika seç, bəyəndiyin oyunlara istinad et; ümumi prompt «Roblox-vari» nəticə verir | [reply](https://x.com/DilumSanjaya/status/2106642035285672119) |
| **Data simulyasiyadır**, real deyil (GPS ilə real data verilə bilər) | [reply](https://x.com/DilumSanjaya/status/2106545444658790498) |
| DB strukturu «adi cədvəl əsaslı React app-dan fərqli deyil» | [reply](https://x.com/DilumSanjaya/status/2106731354767687932) |

**İş üsulu** (əvvəlki oyun layihəsindən, [thread](https://x.com/DilumSanjaya/status/2089033116002500867), [estetika](https://x.com/DilumSanjaya/status/2089179586911482146)): qısa ilk prompt → hər dövrdə modeldən «çətinliyə görə sıralanmış 10 təkmilləşmə» istə + özün 1–2 dəq. oyna və siyahı yaz → hər promptda 5–6 tapşırıq (~20–30 dəq.) → uzun avtonom dövrlərdən qaç. Asset-lər koddan primitivlərlə; çoxluq üçün instanced mesh; animasiyalar kiçik, yavaş, təsadüfi; ilk estetika səhvdirsə yamaq yox, yenidən başla; UI-ni ilk promptda istə, sonra artıqları kəs.

**Bilinməyənlər:** WareTrack üçün sərf olunan vaxt, promptlar, Claude Code yoxsa chat istifadə olunub; Next.js-in bu layihədə işlədilib-işlədilmədiyi; public repo və canlı demo **yoxdur** (116 GitHub repo-sunda tapılmadı).

## Ekranda nə var (kadr analizi)

- **Dünya:** 5 sahə (WH-01…WH-05: depot, DC, soyuq anbar, cross-dock, robotlaşmış DC) **bir davamlı 3D dünyada**, yollarla bağlı; yük maşınları və forkliftlər daim hərəkətdədir. Saat «Live 09:40 → 09:54» — 72 s-də 14 dəq., ~12× sürətli simulyasiya.
- **UI qatları:** yuxarı panel (axtarış `/`, sahə seçici + «Network overview», Live saat, bildiriş, istifadəçi) · 3 KPI kartı (stok, sahədəki maşın, vaxtında çatdırılma %) · sağda **seçilmiş obyektin kartı** (sahə / forklift / palet / maşın / dok / şarj cihazı) · aşağı-solda göndəriş mərhələləri (Order Confirmed → Picked → Loading 2/6 → In Transit → Delivered) · aşağı-sağda tab-lı siyahı (Docks / Forklifts / Trucks) · xəritə alətləri (+ − ↺ ↻ ⌂).
- **«Oyun» hissini yaradan naxışlar:** 3D-də künc-mötərizə seçim çərçivəsi + yerdə parıltı · hover-də ağ, seçimdə mavi etiket obyektin üstündə · siyahı sətrinə klik → kamera obyektə uçur (~1 s) · **follow kamera** · marşrut (keçilmiş lent + qalan nöqtələr + pin) · «>>>» hərəkət oxları · status rəngləri · canlı sayğaclar (batareya 88→91%, «24 m → 21 m qalıb») · sahədən-sahəyə keçid («next base») · 360° fırlatma. **Minimap yoxdur**, çərçivə ilə çoxlu seçim yoxdur.
- **Dizayn:** açıq mavi-ağ palitra (əsas mavi ≈ #3C72E9), yaşıl/kəhrəba/boz status nişanları; low-poly 3D, yumşaq kölgə, yaxında tilt-shift bulanıqlığı; **perspektiv kamera, dar FOV** (izometrik görünür, amma deyil); 3D etiketlər DOM-dadır, panellərin altında qalır.
- **Mobil:** videoda heç bir responsive iz yoxdur — **yalnız masaüstü**.

## Tənqid (cavablardan)

«İşdə praktik olarmı?» — menecerlər animasiya yox, dashboard istəyir; vizual xətalar və öyrətmə xərci; logistikada əsl problem 5–12 bir-birindən ayrı alətdir, UI deyil (müəllif cavab verməyib). → [[syntheses/game-like-orchard-map-plan]] riskləri.

## Əlaqəli

- Shoomla üçün nəticə və plan: [[syntheses/game-like-orchard-map-plan]]
- Xəritə qərarı: [[decisions/0010-spatial-postgis]] · frontend stack: [[decisions/0002-tech-stack]]
