---
title: "SoftFarm Online Service — add field/land plot (tutorial transcript)"
type: source
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[raw/transcripts/2026-06-17-softfarm-add-field-tutorial]]"
tags: [competitor, reference-app, softfarm, land-model, ui-pattern]
---

# SoftFarm Online Service — "add field/land plot" tutorial

> TL;DR: SoftFarm mövcud bir veb FMS-dir. Bu transkript onun **torpaq qeydiyyatı** axınını göstərir: iki-səviyyəli `Field → Land Plot` modeli, cədvəl-əsaslı (grid) data daxiletmə, və torpaq atributları (soil type, area, stoniness, slope, water condition). Yalnız transkriptdə görünən faktlar.

> ⚠ Bütün məlumat tək təlim videosundandır. SoftFarm-ın tam data modeli/funksionalı bundan **çıxarılmamalıdır** — yalnız bu axında görünənlər faktdır.

## Naviqasiya / IA (information architecture)

- Auth: registration / login → "main page".
- "Getting Started" düyməsi işə başlamaq üçün.
- **Üst menyu çubuğu** (top menu bar) modullar:
  - Crop Rotation
  - Implementation Sheets
  - Document
  - References
  - Settings
  - Help
- **Sol sidebar**: seçilmiş modulun alt-funksiyaları (feature-ları).
- Torpaq (`Field`) **"References" modulunun** altındadır.

## Torpaq modeli (görünən struktur)

İki səviyyə: **Field** (tarla) → **Land Plot** (sahə/plot), 1:N (bir Field-ə bir neçə Land Plot).

### Field atributları
| Sahə | Nümunə dəyər | Qeyd |
|---|---|---|
| Field number | — | identifikator |
| Crop rotation scheme | — | başqa ekranda qurulur (ayrı video) |
| Soil type (dropdown) | "Typical chernozem" | forest-steppe zonası |
| Field area | 100 hectares | |

### Land Plot atributları
| Sahə | Nümunə dəyər | Qeyd |
|---|---|---|
| Plot number | 1, 2 | |
| Plot name | "Plot 1", "Plot 2" | |
| Land type (dropdown) | "tillage", "permanent plantations" | |
| Area | 75 ha, 60 ha | |
| Stoniness (%) | 8%, 7% | üst 30 sm torpaq qatındakı daş faizi |
| Land slope (%) | 4%, 5% | |
| Water condition (dropdown) | "periodic leaching" | chernozem üçün xarakterik |
| Note | — | sərbəst mətn |

> ⚠ **Müşahidə (faktdır, şərh deyil)**: nümunədə Field area = 100 ha, amma altındakı plot-lar 75 + 60 = 135 ha. Yəni bu UI-da plot area-lar field area-ya **avtomatik cəmlənmir / yoxlanılmır** (ən azı bu nümunədə). İmplikasiya/qərar çıxarılmır — yalnız müşahidə.

## UI patternləri

- **Cədvəl/grid-əsaslı daxiletmə**: "you'll see a table that should be filled in"; "Add Field" və "Land Plot" düymələri sətir əlavə edir.
- **Inline sətir silmə**: sətrin üzərinə kursor gətir → trash bin ikonu görünür → klik → sətir silinir.
- **Açıq Save**: dəyişikliklər "Save" düyməsi ilə yadda saxlanır (auto-save deyil).

## agri ilə əlaqə (müqayisə — qərar deyil)

- ~~agri **konfiqurasiya edilə bilən çox-səviyyəli** land hierarchy seçib (`Org→Farm→Site→Parcel→Block→...→Plant`).~~ → **LINT 2026-09-24:** agri iyerarxiyası sabitdir: Org → Bağ → Meyvə → Kvartal → Seksiya → Cərgə → Ağac ([[texniki-hesabat/_konvensiya]] §2). SoftFarm isə **iki-səviyyəli** (`Field→Land Plot`) sadə model göstərir. Bax: [[concepts/land-hierarchy]].
- SoftFarm-ın plot-səviyyə atributları (soil type, **stoniness, slope, water condition**) agri-nin Parcel/Block data sahələrində **hələ yoxdur** → potensial əlavə sahələr (qərar deyil, namizəd).
- SoftFarm-da **Crop Rotation** üst-səviyyə modul; agri-də [[concepts/crop-season]] var — fərqli vurğu (rotation vs season).

## Bağlantılar

- [[entities/orgs/softfarm]]
- [[concepts/land-hierarchy]]
- [[concepts/farm-management-reference-models]]
- [[syntheses/open-questions]] (Q6 çox-mövsüm, Q7 "cız", land terminologiyası)
