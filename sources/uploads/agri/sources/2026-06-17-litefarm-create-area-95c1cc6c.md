---
title: "LiteFarm — Creating an area (map drawing)"
type: source
status: stale
product: LiteFarm
source_kind: video transcript (noisy)
date: 2026-06-17
raw: "[[raw/transcripts/2026-06-17-litefarm-create-area]]"
entity: "[[entities/orgs/litefarm]]"
tags: [litefarm, field-map, area, drawing, gis, reference]
quality: noisy
---

# LiteFarm — Creating an area

> ⛔ **SUPERSEDED** by clean source [[sources/2026-06-17-litefarm-create-location]] (same video, clean transcript + line `width` attribute). Kept for provenance only.
> ⚠ **LiteFarm** məhsuludur, **SoftFarm deyil** — qarışdırma. Transkript PT-ASR ilə çox korlanıb; faktlar konteksdən bərpa olunub, ehtiyatla istifadə et.
> Mənbə: [[raw/transcripts/2026-06-17-litefarm-create-area]] · Varlıq: [[entities/orgs/litefarm]]

## Nə haqqındadır

LiteFarm-da xəritəyə **area** (sahə/poliqon obyekti) əlavə etmə təlimatı — torpaq xəritəsində area çəkmə UX axışı.

## Çıxarılan faktlar (area əlavə etmə axışı)

1. **Giriş nöqtəsi**: farm xəritəsi səhifəsindən başla. Yuxarı sağ küncdəki ikon → **"map of the farm / mapa de la finca"** seçilir.
2. Xəritə açılır; bir menyu/option seçilir → **əlavə oluna bilən area/point növlərinin siyahısı** görünür (siyahıdan area tipi seçilir).
3. **Poliqon çəkmə**: areanı aydın göstərmək üçün lazım olan qədər **nöqtə (point)** qoyulur.
4. **Bitirmə**: başlanğıc nöqtəyə **double-click** ilə poliqon bağlanır. Nöqtələri **sürükləyərək** (drag) area tənzimlənə bilər.
5. Çəkmədən sonra **confirm** (təsdiq) seçimi gəlir.
6. Təsdiqdən sonra area atributları doldurulur:
   - **Ad (name)**
   - **Üzvi status**: organic / non-organic / **in transition** (orqanik / qeyri-orqanik / keçid mərhələsində)
   - **Qeyd (notes)** — birbaşa bu area ilə bağlı
7. **Saxlama**: səhifənin aşağısında **"guardar / save"** → xəritəyə geri qaytarır; yeni area xəritədə görünür.
8. **Lines (xətt obyektləri)**: area kimi asan yaradılır — nöqtələr qoyulur, saxlanılır; xətlərin də **öz atributları** var (məs. tip/kateqoriya).

## agri üçün əlaqə / takeaway

- LiteFarm xəritə modelində **area** və **line** ayrı annotasiya obyektləridir (sahə/parsel-dən fərqli, ümumi GIS overlay-ləri).
- **Organic / non-organic / in-transition** statusu area səviyyəsində birinci-dərəcəli atributdur — agri-də sertifikasiya/üzvilik izləməsi üçün nümunə (bax [[concepts/land-hierarchy]]).
- Çəkmə UX: nöqtə qoy → double-click ilə bağla → drag ilə düzəlt → confirm → atribut → save. SoftFarm-ın polygon/KML axışı ilə müqayisə edilə bilər ([[sources/2026-06-17-softfarm-field-map-web-detailed]]), amma bunlar **fərqli məhsullardır**.
