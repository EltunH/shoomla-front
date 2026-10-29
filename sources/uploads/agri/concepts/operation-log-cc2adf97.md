---
title: "Operation Log (iş/əməliyyat qeydi)"
type: concept
status: stale
created: 2026-05-19
updated: 2026-09-23
sources:
  - "[[sources/2026-05-18-fm-architecture-research]]"
  - "[[sources/2026-05-18-fms-prd-techspec]]"
tags: [domain-model, operations, work-order]
---

# Operation Log

> ⚠ **LINT 2026-09-23:** agri-də əməliyyat qeydi = **Sahə işləri** — iki-fazalı qeyd (səhər plan *gözləyir* → axşam «Tamamla» faktı; bir qeyd = əməliyyat + əmək; material sərfi Tamamlada birbaşa anbardan ⚡SRS-v2 #5; yığım per-sort kq) → [[texniki-hesabat/03-modullar/3.06-field-work]]. Aşağıdakı ayrı `harvests / treatments / irrigations / work_orders …` cədvəl siyahısı erkən modeldir; `sorting_runs` / `storage_movements` MVP-dən kənardır (soyuducu/çeşidləmə çıxarılıb — [[claude_design_logic_view/wiki/Decisions]]). SoftFarm dəlilləri referans kimi qalır.

> Hər iş — dərmanlama, sulanma, budama, yığım, daşıma, saxlama, satış, təmir — bir log/event-dir. FM araşdırmasının bu modeli farmOS-a yaxındır, lakin agri-də **generic Log yox, konkret cədvəllər**.

## Niyə əhəmiyyətli

FM araşdırması: *"Bu çox düzgün modeldir: hər iş 'log/event' olmalıdır."* farmOS-da Log növləri: activity, observation, input, harvest, seeding, transplanting, lab test, maintenance.

agri-də [[decisions/0003-domain-model]] gərarına görə bunlar **ayrı cədvəllərdir** (generic Log table yox).

## Konkret cədvəllər (PRD modulundan və FM araşdırmasından çıxan)

| Cədvəl | Nə qeyd edir |
|---|---|
| `harvests` | məhsul yığımı (gross weight, net weight, crate count, quality, worker/team, destination) |
| `treatments` | pesticide application, fertilizer application |
| `irrigations` | suvarma rejimi və faktı |
| `observations` / `scouting` | xəstəlik, zərərverici, hava zərəri, soil moisture, plant health, foto (🆕 rəqib **SoftFarm Eye** mobil app məhz bunu toplayır: geo-tagged foto + qeyd, offline sync → [[sources/2026-06-17-softfarm-eye-mobile]]) |
| `inputs_usage` | seed, fertilizer, pesticide, fuel, packaging material istifadəsi (🆕 rəqib SoftFarm bunu **write-off act** kimi sənədləşdirir: gübrə/CPP списання aktı = faktiki data → primary document → anbardan çıxış. [[sources/2026-06-17-softfarm-balance-topup-acts]]) |
| `sorting_runs` | post-harvest çeşidləmə |
| `storage_movements` | soyuducuya giriş/çıxış (entry date, exit date, lot, temperature, humidity) |
| `work_orders` | təyin edilmiş iş (assigned worker, equipment, start/end date, status, cost) — 🆕 rəqib SoftFarm bunu **обліковий лист тракториста-машиніста** (labour-payment primary document) kimi sənədləşdirir: operator/brigade/maşın+inventar#, norma viробítку × розцінка × area → avtomatik əmək haqqı. [[sources/2026-06-17-softfarm-tractor-operator-record-sheet]] |
| `maintenance_logs` | texnika təmiri |

## Ortaq sahələr (hər cədvəldə)

- `id`, `crop_season_id` (FK), `block_id` və ya daha xırda level FK
- `date`, `worker_id` / `team_id`, `equipment_id`
- `notes`, `photo_urls[]`
- `created_at`, `created_by`

## Niyə generic yox

İstifadəçi qərarı: konkret cədvəllər — daha sadə forms, daha aydın hesabatlar, MVP üçün daha az abstraction. Bax: [[decisions/0003-domain-model]].

## SoftFarm "tech map / operations" dəlili (2026-06-17)

Rəqib SoftFarm əməliyyatları **technological map (технологічна карта)** altında qruplaşdırır və hər əməliyyat üçün **əmək haqqı + yanacaq xərcini avtomatik hesablayır** ([[sources/2026-06-17-softfarm-tech-map-operations]]):
- Tech map = sezon + kultura + tarla (sahə/məsafə/yield posів-dən avtomatik gəlir).
- Operation sahələri: əməliyyat növü, iş həcmi, **energy machine** (traktor) + **agri machine** (alət/səpici), maşın sayı, **механізатор vs adi işçi** sayı, output-norm + rate hər biri üçün, norm-shifts (avtomatik), **wage avtomatik**; yanacaq sərfi/ha + qiymət → **fuel cost avtomatik**; xidmətlər; başlama/bitmə tarixi.
- Costing düsturları: `wage = f(volume, output-norm, rate, #workers)`; `fuel_cost = consumption/ha × area × price`.
- **Immutability**: tech map draft → approve → kilidlənir (redaktə yox) → dəyişmək üçün reject. Bax: [[concepts/financial-record-model]].
- → agri-də bu, `work_orders` + `inputs_usage` cədvəllərinə uyğundur; costing düsturları namizəddir. MVP scope açıq (Q16).
- 🆕 Yenilənmiş tech-map ([[sources/2026-06-17-softfarm-tech-maps-crop-growing]]): tech map səpinlərlə **avtomatik bağlanır** (area+orta yield avtomatik); analitika bloku planlı + **xərc/gəlir + rentabellik + gözlənilən mənfəət** göstərir (planlaşdırma anında iqtisadi analiz); tech map **kopya/export** (hər il yenidən yazmaq yox).

SoftFarm həmçinin **input requirement planning** (Implementation Sheets → Seeds & CPP) göstərir ([[sources/2026-06-17-softfarm-seeds-cpp]]): tarla üzrə tələbat = rate × area, qty + cost avtomatik. Seed (variety, reproduction class, seeding rate) və CPP (type, substance, application rate, ay) = agri `inputs_usage`-in planlaşdırma tərəfi. Yeni reference: Crop Varieties, Type of CPP. Ortaq **Production period** enum (main/intermediate/unfinished).

## Bağlantılar

- [[concepts/land-hierarchy]]
- [[concepts/crop-season]]
- [[concepts/financial-record-model]]
- [[concepts/farm-management-reference-models]] (farmOS Log modeli)
- [[sources/2026-06-17-softfarm-tech-map-operations]]
