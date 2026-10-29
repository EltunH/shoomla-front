---
title: "ADR-0010 — Spatial foundation: PostGIS (map UI deferred, substructure now)"
type: decision
status: active
created: 2026-07-03
updated: 2026-07-03
decided: 2026-07-03
sources:
  - "geo/ORM research 2026-07-03 → [[decisions/2026-07-03-backend-qa]]"
  - "[[sources/2026-06-17-softfarm-field-map-web-detailed]]"
  - "[[sources/2026-06-17-litefarm-create-location]]"
tags: [spatial, postgis, gis, map, geometry, decision]
---

# ADR-0010 — Spatial foundation (PostGIS)

## Status
**Accepted (2026-07-03).** Xəritə/geolokasiya tələbi (istifadəçi, 2026-07-03) ORM qərarını da təyin etdi → [[decisions/0007-backend-stack]].

## Context
agri bağ/kvartalı **xəritədə** göstərməli, sahibi sərhədini çəkməlidir (SoftFarm/LiteFarm kimi). **Xəritə UI özü sonrakı feature-dir**, amma iki səbəbdən indi qərar verdirir: (1) ORM-u təyin edir (Prisma PostGIS-i bacarmır → eliminasiya), (2) spatial substruktur indidən qoyulmalıdır ki, sonra retrofit olmasın. Deploy tək droplet-dir.

## Decision
- **PostGIS** on PostgreSQL 16 — `postgis/postgis:16-3.5` docker image (sıfır əlavə infra). Extension `CREATE EXTENSION IF NOT EXISTS postgis` migration-la.
- Saxlama: **`geometry(...,4326)`** (WGS84 lon/lat). Boundary = **MULTIPOLYGON** (exclusion-zone deşikləri üçün); POINT (quyu/sensor/ağac); LINESTRING (suvarma). Metrik hesab üçün **`::geography`**-ə cast.
- ⚠️ **`area_ha` / `perimeter_m` = generated/trigger sütunlar** (`ST_Area(geom::geography)/10000`). **Heç vaxt** 4326-da xam `ST_Area` — o, **kvadrat dərəcə** qaytarır, hektarı korlayır → maya dəyərini korlayır. AZ metrik CRS: UTM 38N (EPSG:32638) / 39N (32639).
- API sərhədi = **GeoJSON** (`ST_AsGeoJSON` read; `ST_GeomFromGeoJSON` + `ST_SetSRID` write). Axis sırasını (lon,lat vs lat,lng) API kənarında normallaşdır.
- **GiST** index hər geometry sütunda; validate `ST_IsValid`/`ST_MakeValid` (qapalı ring, sağ-əl qaydası) sahə maya dəyərinə axmadan əvvəl.
- **Tək dəyişkən polygon sütunu bişirmə** → `parcel_contours` (effective_from/to, archived) üçün yer saxla (MVP-də qurma, amma bloklama). `documented_area` vs `measured_area` + `polygon_source` enum ayrı saxlanılır (cross-check → maya dəyəri korrektliyi).
- `org_id` spatial sətirlərdə də (→ [[decisions/0008-multi-tenancy-org-scoping]]).
- Frontend: **MapLibre GL JS** Leaflet-dən üstün (frontend dev-in qərarı).

## MVP xəritə scope-u (gələndə)
Poliqon çək → avtomatik sahə · tap/mərkəzlə · redaktə/sil · standart↔peyk toggle · exclusion zone · documented vs measured cross-check.

## Deferred (post-MVP epic-lər)
KML/Shapefile/PLT import-export · GPS-walk / mobil ölçmə · kontur versiyalama · **NDVI/peyk monitorinq (ayrıca raster epic — tile toggle DEYİL, qarışdırma)** · distance-to-farm · typed non-crop line/point kataloqu · WYSIWYG PNG export.

## Consequences
**Müsbət:** industry-default, tək droplet-ə sığır; TypeORM native PostGIS-i (Polygon/MultiPolygon, GeoJSON, `spatial:true` GiST) yaxşı dəstəkləyir.
**Xərc:** ST_Area tələsi, axis-order tələsi, geometry validation intizamı — hamısı sənədləşdi.

## Revisit when
- NDVI/precision-ag real tələb olar → Sentinel-2 raster ingestion epic (böyük).
- Lease dispute-lar → `parcel_contours` versiyalamanı implement et.
