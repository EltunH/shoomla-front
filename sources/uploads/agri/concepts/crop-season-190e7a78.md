---
title: "Crop Season (mövsüm / harvest cycle)"
type: concept
status: stale
created: 2026-05-19
updated: 2026-09-23
sources:
  - "[[sources/2026-05-18-fm-architecture-research]]"
  - "[[sources/2026-06-17-softfarm-sowings]]"
  - "[[sources/2026-06-17-softfarm-sowing-planning-annual-perennial]]"
tags: [domain-model, crop-season, accounting, crop-rotation, perennial]
---

# Crop Season

> ⚠ **LINT 2026-09-23:** «Crop Season ayrı entity» prinsipi qüvvədədir ([[decisions/0004-crop-season-first-class]]), amma aşağıdakı `crop_seasons` (kvartal × il) modeli köhnəlib. Kanon: sezon açarı **`(bağ, məhsul)`**, sətir {start, end|null, open/closed}; **əl ilə bağlama** (yalnız Sahib; yenidən açma = Sahib + səbəb + audit); hər qeyd **tarixinə görə** öz sezonuna düşür; **snapshot YOX**; ortaq xərc **hektar** payı ilə — prototip 2026-09-22/23, [[claude_design_logic_view/wiki/Backend Handoff|Handoff]] R-07a…R-07f, [[texniki-hesabat/_konvensiya]] «⚡SRS-v3 — sezon modeli». Perennial əkmə → [[texniki-hesabat/03-modullar/3.05-plantings]]. SoftFarm dəlilləri referans kimi qalır.

> **Torpaq fiziki obyektdir; Crop Season əməliyyat dövrüdür.** Eyni kvartalda hər il fərqli data olur — ona görə Crop Season ayrı first-class entity-dir.

## Niyə ayrı entity

Eyni Kvartal A1 üçün:
| İl | Xərc | Dərmanlama | Məhsul | Gəlir |
|---|---|---|---|---|
| 2026 | ... | ... | ... | ... |
| 2027 | ... | ... | ... | ... |

Ayırmasan, illik hesabatlar **qarışır**. ~~Bütün əməliyyatlar `crop_season_id`-yə bağlı olmalıdır.~~ → **LINT 2026-09-23:** qeyd öz sezonuna **tarixinə görə** düşür, açar `(bağ, məhsul)` (Handoff R-07a, 23.09).

## Misal

```
Kvartal A1 (fiziki torpaq)
  └── 2026 Alma Sezonu (crop season)
       └── harvests, treatments, costs, ...
  └── 2027 Alma Sezonu
       └── harvests, treatments, costs, ...
```

## Oracle JDE referansı

JDE-də **harvest** = "block-un müəyyən growing cycle period üçün istifadəsi". Həmin harvest record üzərində izlənir: əməliyyatlar, materiallar, expected yield, accumulated costs, quality, deliveries, spray activities, grower payment schedule.

Bizim **`crop_season`** ≈ JDE **harvest** (terminologiya fərqi var).

## Data model (təxmini)

```sql
crop_seasons
  id
  block_id          FK → blocks
  crop_id           FK → crops          (multi-crop dəstəyi üçün optional)
  variety_id        FK → varieties
  season_year       int                 (məs: 2026)
  season_name       text                (məs: "2026 Spring", "Autumn")
  planting_date     date
  expected_harvest_window  daterange
  status            enum(planning, active, harvested, closed)
  expected_yield_grams      bigint
  actual_yield_grams_cache  bigint
  notes
```

## Birillik vs çoxillik (perennial) — SoftFarm dəlili (2026-06-17)

Rəqib SoftFarm həm **birillik səpin (однорічні)** həm də **çoxillik əkmə (багаторічні насадження)** dəstəkləyir ([[sources/2026-06-17-softfarm-sowing-planning-annual-perennial]]):
- Birillik: bir səpin = bir mövsüm (səpin tarixi + yığım tarixi, planlanan/faktiki yield).
- **Çoxillik**: bir əkmə (planting date) → **çox illik yığım mövsümləri** ("+" ilə hər il əlavə, məs. **8 il**).

> ⚠ **agri üçün vacib** (orchard/vineyard = perennial): agri Crop Season hazırda **illik dövrü** modelləşdirir, amma perennial üçün **valideyn "planting" entity** lazımdır (planting_year + məhsuldar ömür) → onun altında hər il bir crop_season/harvest. Yəni: `plantings` (perennial: block + crop + planting_date + lifespan) → N × yearly `crop_seasons`. Bu, mövcud modelin **namizəd təkmilləşdirməsidir** (qərar deyil). Birillik bitkilər üçün planting≈season. → **LINT 2026-09-23:** qərarlaşıb — perennial `plantings` entity-si kanondur ([[texniki-hesabat/03-modullar/3.05-plantings]]); sezon isə sonradan `(bağ, məhsul)` açarına keçdi (R-07a).

## Bağlı entity-lər

- `harvests` — `crop_season_id` FK
- `treatments` (pesticide, fertilizer) — `crop_season_id` FK
- `costs` / `expense_log` — `crop_season_id` FK
- `sales` — `crop_season_id` FK (məhsul mənşəyi)
- `observations` (scouting) — `crop_season_id` FK

## Çox-mövsümlü əkinlər

Tərəvəz, ot, istixana — il ərzində bir neçə mövsüm. `season_year` + `season_name` kombinasiyası unikallıq verir.

> 🆕 **Dəlil (2026-06-17, SoftFarm)**: rəqib SoftFarm-ın "Посіви" cədvəli açıq şəkildə **il + iqlim sezonu** üzrə qurulub ([[sources/2026-06-17-softfarm-sowings]]) → `season_year` + `season_name` yanaşması ilə **eyni istiqamət**. Amma terminologiya/adlandırma sualı (Q6) hələ açıqdır.

## SoftFarm "посів" modeli ilə müqayisə (2026-06-17)

Rəqib SoftFarm-ın sowing (посів) entity-si agri Crop Season-a çox yaxındır ([[sources/2026-06-17-softfarm-sowings]]):

| SoftFarm sahəsi | agri qarşılığı |
|---|---|
| səpin tarixi | `planting_date` |
| kultura / əsas məhsul | `crop_id` |
| yığım tarixi | `expected_harvest_window` |
| planlanan məhsuldarlıq (t/ha) | `expected_yield_grams` |
| planlanan ümumi yığım | (avtomatik = yield × area) |
| faktiki məhsuldarlıq (t/ha) | (yox — namizəd sahə) |
| faktiki ümumi yığım | `actual_yield_grams_cache` |

→ **Namizəd əlavə**: agri data modelində ayrıca `actual_yield_per_area` saxlamaq (SoftFarm həm per-area, həm gross saxlayır). Qərar deyil.

## Crop rotation (сівозміна) — müşahidə, agri qərarı YOX

SoftFarm-da posів **iki üsulla** yaradılır: (1) kultura üzrə, (2) **crop rotation sxemi üzrə**. Rotation modeli:
- **Rotation tipi** (məs. "польова"/sahə) + **rotation sxemi** (məs. "прифермська"/ferma-yanı).
- Sistem kulturaların **bioloji xüsusiyyətlərinə görə ən yaxşı növbəti kulturanı tövsiyə edir** (məs. yem çuğunduru → payızlıq çovdar).
- Nəticə: tarla üzrə kulturaların xronoloji ardıcıllığı.

> ⚠ Bu, **SoftFarm funksiyasıdır**, agri qərarı deyil. agri vault-da crop rotation əvvəl yox idi. MVP-yə daxil olub-olmayacağı **açıq sual** — qeyd edildi, qərar verilmədi. Mənbə: [[sources/2026-06-17-softfarm-sowings]].

## Per-field aggregation (SoftFarm "Field History" dəlili, 2026-06-17)

Rəqib SoftFarm **Історія поля** tarla üzrə 360° timeline qurur: hava+NDVI+torpaq, scouting foto + dron video, planlanan/faktiki polевые işlər (GPS auto-load), bu sezon sərf olunan material resursları (gübrə/CPP/yanacaq), məhsul yığımı (məhsul, miqdar, ümumi gəlir) ([[sources/2026-06-17-softfarm-field-history]]). Bu, məhz Crop Season + ona bağlı operations/inputs/harvests/sales-in **aqreqasiya/read-model** görünüşüdür. agri data modeli `crop_season_id`/`block_id` ilə mərkəzləşdiyindən belə görünüş mümkündür. Operasion hissə (işlər, materiallar, məhsul+gəlir) MVP-feasible; NDVI/hava/dron hissələri post-MVP (Q14/Q18/Q19).

## Bağlantılar

- [[decisions/0004-crop-season-first-class]]
- [[concepts/land-hierarchy]]
- [[concepts/operation-log]]
