---
type: module
updated: 2026-10-11
tags: [module, agronomy]
---
# Aqronomluq (Agronomy)

**2026-07-07-də əlavə olundu** ([[Backlog]] A8). Aqronom = **3-cü rol** (login: `aqronom@agroshefa.az` →
Zaur Əliyev). Nav: «Aqronomluq» — sahib/müdür VƏ aqronom görür; Operator görmür.

> **11.10 qeyd (lint):** aşağıdakı «Axın» 07.07 vəziyyətidir (sərbəst mətn + prioritet). **06.10-dan v1 A1–A8 kodda:** strukturlu tövsiyə (hədəf · preparat + doza · üsul · son tarix), AQ-№, iş qeydinə ID ilə bağlantı + avto «icra olunub», gecikmə, plan↔fakt, nəticə/təkrar, tövsiyəsiz dərmanlama + PHI səbəbi; 08.10-dan tövsiyədə sort(lar). Ətraflı: [[log]] 06.10, 08.10 · [[Decisions]]. ★ Tamamlanma şərti: «tam forma» qəbul meyarı sahib/aqronom təsdiqini gözləyir ([[Backlog]]).

## Rol modeli
- **Aqronom nav-ı**: Aqronomluq · Sahə işləri · Bağlar & Torpaq · Əkmələr · Materiallar (baxış) — maliyyə
  modulları GİZLİ (R-21 ailəsi; client yalnız görünüşdür, əsl enforcement backend-də).
- Girişdə ilk ekran: Aqronomluq.

## Axın
- **Tövsiyə** (`userAgroTasks[]`): tarix, bağ, kvartal?, mətn* (≥5 hərf), prioritet (adi/vacib/təcili),
  status (açıq/görülüb), createdBy — «+ Tövsiyə yaz» modalı; audit «tövsiyə» sətri.
- **İcra bağ rəhbərindədir** (aqronomda icra düymələri gizli):
  - «İş qeydinə çevir» — iş drawer-i prefill (bağ, kvartal, plan mətni = tövsiyə); tövsiyə açıq qalır,
    iş bitəndən sonra «Görülüb» ilə bağlanır.
  - «Görülüb» — bağlayan profildən + istəyə bağlı qeyd; audit «görülüb».
- **Müşahidə lenti**: tamamlanmış skautinq (müşahidə) işlərinin son 8 nəticəsi — aqronomun səhər baxdığı lent.

## Qərarlar
- Aqronom İŞ QEYDİ YAZMIR — tövsiyə verir; işi briqadir/müdür yazır (rol ayrılığı sahibin C-4 cavabı ilə uyğun).
- Tövsiyənin pulu/materialı yoxdur — bunlar iş qeydi/məsrəf axınlarından keçir (tək qapı prinsipləri).
- Login statı 14 modul.
