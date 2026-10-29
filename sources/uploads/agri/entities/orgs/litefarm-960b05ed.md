---
title: "LiteFarm"
type: entity
entity_kind: org / product (reference FMS)
status: active
created: 2026-06-17
updated: 2026-06-17
tags: [litefarm, fms, reference, competitor, open-source]
---

# LiteFarm

> **LiteFarm** — kənd təsərrüfatı idarəetmə proqramı (FMS), agri üçün **referans/nümunə məhsul**.
> ⚠ **SoftFarm ilə qarışdırma** — bunlar fərqli məhsullardır. SoftFarm üçün: [[entities/orgs/softfarm]].

## Kimlik

| Sahə | Dəyər |
|---|---|
| Ad | LiteFarm (ASR transkriptlərdə "lightfarm" kimi korlanır) |
| Domen / dəstək | litefarm.com (app) · litefarm.org · help.litefarm.org |
| Növ | **Açıq mənbə** FMS; Wolfe's Neck Center layihəsi; **OpenTEAM** üzvü |
| Komanda | Kevin Cussin (PM) · Hannah Wittman (UBC, tədqiqatçı, həmtəsisçi) |
| agri üçün rol | Referans / müqayisə məhsulu (diversified/sustainable + organik sertifikat fokuslu) |
| Miqyas | 2021-12: 75+ ölkə, 1200 farm, 1500 user → **2024-04: 150+ ölkə, 4500 farm, 6000 user**; məqsəd 10k diversified fermer |
| Model | **100% pulsuz (həmişə), grant-funded**; web-only (Google Chrome), **native mobil app YOX**; UBC 2016 → PoC 2019 → açıq mənbə 2020 |
| İnteqrasiyalar | iNaturalist (biodiversity), ESCI sensor (real-time), Google Maps, **OpenWeather API** (hava), SurveyStack, bir neçə organic certifier |
| Dil / menyu | **8 dil**; menyu: Map/Tasks/Crops/Finances/Insights/Documents/Farm settings/People/Certifications |
| Diqqət çəkən cəhət | Organic sertifikasiya export-u; crop-type attribut kitabxanası; agroforestry |

## Bilinən modullar / xüsusiyyətlər

| Mövzu | Mənbə |
|---|---|
| Farm map location (area/line/point geometriyaları, organic status, line width) | [[sources/2026-06-17-litefarm-create-location]] (köhnə noisy: [[sources/2026-06-17-litefarm-create-area]]) |
| Farm map export (WYSIWYG → PNG, download və ya e-mail) | [[sources/2026-06-17-litefarm-export-farm-map]] |
| Location retire (soft-delete + referential guard; crop-enabled vs non-crop) | [[sources/2026-06-17-litefarm-retire-location]] |
| User invite & rollar (owner/manager/worker/extension officer; email=login, worker emailsiz; hourly wage, invited status) | [[sources/2026-06-17-litefarm-invite-user]] |
| Farm boundary (3rd-party inteqrasiya enabler: biodiversity; multiple/non-adjacent; rented/borrowed land) | [[sources/2026-06-17-litefarm-farm-boundary]] |
| **Tam demo workshop** (2024): 15 area tipi, crop-plan Q→A + crop specs, repeat/succession, task tipləri (irrigation/pest/soil), labor-cost auto, certification export, product tracker (inventory yox), limitlər (shape edit yox) | [[sources/2026-06-17-litefarm-farmizen-workshop-2024]] |
| Məhsul icmal turu: choose-your-farm switcher, OpenWeather, 8 dil, menyu, **certification export = 4 Excel sənəd**, owner-creates-first | [[sources/2026-06-17-litefarm-tutorial-overview]] |
| Onboarding: account⇄farm coupling, user fields, location (pin/coords/address), data sovereignty, certification org at setup | [[sources/2026-06-17-litefarm-create-account-and-farm]] |
| Map page naviqasiya: standard/satellite basemap toggle; element taksonomiyası (areas / lines / points) | [[sources/2026-06-17-litefarm-navigating-map-page]] |
| İkinci farm əlavə + farm switch (in-app switcher, "what's my location" auto-detect, per-farm role) | [[sources/2026-06-17-litefarm-add-second-farm-switch]] |
| Farm settings: name, contact phone (optional), **units metric/imperial (anytime, full recalc)**, farm image | [[sources/2026-06-17-litefarm-farm-settings]] |
| Help/feedback widget: typed request (info/bug/feature/other), email/WhatsApp kontakt, 2 iş-günü SLA | [[sources/2026-06-17-litefarm-help-request]] |
| Crop-a yeni variety əlavə: common name + varietal/cultivar; **(common name, varietal) unikal olmalı** | [[sources/2026-06-17-litefarm-add-new-variety]] |
| Animals/livestock inventory (**beta**): tip+custom, individual vs batch, attributes (name/ID/breed/sex/location), animal-a task — ⚠ agri scope-dan kənar | [[sources/2026-06-17-litefarm-animals-feature]] |
| Variety məlumatını redaktə: crop detail → Details tab → Edit → common name/image/varietal/cultivar/supplier → Update | [[sources/2026-06-17-litefarm-edit-crop-variety]] |
| Crop Catalog: crop əlavə etmə (variety, supplier, perennial/annual, cover-crop, certification/organic sourcing) | [[sources/2026-06-17-litefarm-add-crop]] |
| Management Plan icmal: variety→plan→task, 4 state (planned/active/completed/abandoned), succession planting | [[sources/2026-06-17-litefarm-management-plan-overview]] |
| Management Plan yaratma wizard: planting/in-ground/wild, transplant, cover crop, crop calendar, planting method (rows/beds/individual/broadcast), auto-task | [[sources/2026-06-17-litefarm-create-management-plan]] |
| **Arxitektura/strategiya icmal** (OpenTEAM 2021): crop data model (375 type, attribut irsi/audit), certification/documents/finance/sustainability modulları, agroforestry, data governance, multi-farm | [[sources/2026-06-17-litefarm-openteam-presentation-2021]] |

## Qeyd

LiteFarm güclü **certification/organic** fokusludur (supplier/organic sualları sertifikasiya + coğrafiya kontekstindən asılıdır; season-sonu reporting-period export).
Entity zənciri: **Crop type → varietal → Management plan → Tasks**. Crop type-də onlarla attribut (annual/perennial, cover-crop, days seeding→emergence/harvest); user-created tip qrup ortalaması ilə doldurulur, plan yaratmada override olunur.
Finance = **operational/cost** (crop-by-crop + whole-farm profitability), double-entry deyil.
Açıq mənbə + tədqiqat yönümlü → potensial referans kod/data-model (SoftFarm-dan fərqli, kommersiya deyil).
Rollar: farm owner / manager / worker / extension officer (RBAC).
LiteFarm mənbələri: 20 (biri superseded). Faktlar SoftFarm mənbələrindən **ayrı** saxlanılır.
