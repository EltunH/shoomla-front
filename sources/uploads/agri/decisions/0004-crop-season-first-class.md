---
title: "ADR-0004 — Crop Season first-class entity"
type: decision
status: active
created: 2026-05-19
updated: 2026-10-20
decided: 2026-05-18
sources:
  - "[[sources/2026-05-18-session-prd-review]]"
  - "[[sources/2026-05-18-fm-architecture-research]]"
tags: [domain-model, crop-season, accounting]
---

# ADR-0004 — Crop Season first-class entity

> Tək cümlə: **Crop Season ayrıca cədvəl olur (PRD-dəki `harvest_date` + `year_established`-dən fərqli olaraq).**

## Kontekst

- **PRD**: `harvest_date` (datetime) + `year_established` (int) — Crop Season ayrıca yoxdur.
- **FM araşdırması**: Crop Season **first-class entity** olmalıdır.

Səbəb (FM araşdırmasından): torpaq fiziki obyektdir, **crop season əməliyyat dövrüdür**. Eyni kvartalda hər il fərqli data olacaq (xərc, dərmanlama, məhsul, gəlir, zərər). Ayırmasan, illik hesabatlar qarışar.

## Qərar

**Crop Season ayrı cədvəl**:

```
crop_seasons
  id
  block_id (FK → blocks/kvartal)
  crop_id (FK → crops, optional — multi-crop dəstəyi)
  variety_id (FK)
  season_year
  planting_date
  expected_harvest_window
  status (planning / active / harvested / closed)
  expected_yield
  actual_yield_aggregate (cache)
  ...
```

~~Açar `block_id` (kvartal) + `season_year`; status `planning / active / harvested / closed`~~ → bax Düzəliş 2026-09-23

Bütün əməliyyatlar (harvests, treatments, costs) `crop_season_id`-yə bağlı:

```
2026 Alma Sezonu (Kvartal A1) ← bütün 2026 data
2027 Alma Sezonu (Kvartal A1) ← bütün 2027 data
```

~~Sezon kvartal üzrədir (Kvartal A1)~~ → bax Düzəliş 2026-09-23

## Niyə

- Hesabatlar mövsüm üzrə filter edilə bilər (səhv olmadan).
- Profit per season hesablanır → əsas KPI.
- Çox-mövsümlü əkinlər (məs. tərəvəz, iki məhsul / il) dəstəklənir.

## Nəticələr

- `harvests`, `treatments`, `costs` cədvəllərində `crop_season_id` FK lazımdır.
- UI: "Aktiv mövsüm" filtri əsas dashboard-larda.
- Finance modulu — profit per season əsas hesabat ([[concepts/accounting-vs-operational-finance]]).

## Mənbə

- [[sources/2026-05-18-session-prd-review]] (§F bölmə 1.1)
- [[sources/2026-05-18-fm-architecture-research]] (bölmə 4 "Crop Season")

## Düzəliş 2026-09-23

> ADR tarixi qeyddir — orijinal mətn saxlanılır; köhnəlmiş sətirlər yuxarıda ~~üstündən xətt~~ ilə işarələnib.

- **Sezonun açarı `(bağ, məhsul)`-dur**, kvartal + il deyil: sətir {start, end|null, status open/closed}; bağlama **əl ilə** (yığımın bitməsi yalnız amber təklifdir); yenidən açma = Sahib + səbəb + audit; hər qeyd tarixinə görə öz sezonuna düşür, bağlı sezona düşən gec qeyd məcburi səbəb tələb edir (server səbəbsizi 422 ilə rədd edir); sort səviyyəsində sezon tarixi yoxdur (yalnız yığım pəncərəsi — siqnal); snapshot yoxdur. Mənbə: prototip 2026-09-21…23, Handoff R-07a…R-07f → [[texniki-hesabat/_konvensiya]] «⚡SRS-v3» bölməsi, [[syntheses/lint-2026-09-23-design-view]] §4.
- ~~**Açıq (Z7):**~~ **✅ Z7 bağlandı — owner [[code-sessions/OWNER-QERARLAR]] §12 Q1 (2026-09-25):** əkmə-il «Mövsüm»ü yazılmır, yeganə sezon `(bağ, məhsul)`-dur və kvartalla açılır (kod `seasons`, migration `CreateSeasons`; LINT 2026-10-20). Köhnə sual: əkmənin «Mövsüm» görünüşü (əkmə, il; planlaşdırılıb / davam edir / tamamlandı — [[texniki-hesabat/03-modullar/3.05-plantings]]) bu sezonla əvəz olunur, yoxsa paralel görünüşdür — mənbə demir ([[syntheses/lint-2026-09-23-design-view]] §3 Z7).
- «Crop Season ayrıca first-class entity» prinsipi qüvvədədir. Maya/snapshot tərəfi → [[decisions/0009-finance-cost-model]] «Düzəliş 2026-09-23».
