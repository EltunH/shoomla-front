---
title: "SoftFarm Online Service"
type: entity
entity_type: org/product
status: active
created: 2026-06-17
updated: 2026-06-17
sources:
  - "[[sources/2026-06-17-softfarm-add-field]]"
tags: [competitor, reference-app, fms, softfarm]
---

# SoftFarm Online Service

> Mövcud veb-əsaslı **Farm Management System** (rəqib/nümunə app). agri üçün referans nümunədir — nəyin necə qurulduğuna dair fikir vermək məqsədilə saxlanılır. **Tələb mənbəyi deyil.**

> ⚠ Bizim bildiyimiz hər şey istifadəçinin verdiyi təlim videolarındandır. Məhsulun tam imkanları **naməlumdur**; aşağıda yalnız müşahidə olunan faktlar var.

## Command-center overview + AI
- Platform synthesis (4 sectors: territorial control / orbital recon+yield forecast / fleet+VRA / economic core). NEW: **AI natural-language query** over land bank/documents ("find overdue 2024 contracts" → instant, no filters); named providers — **Sentinel, NASA** (satellite), **METOS, Davis Instruments** (weather), **Wialon, John Deere Operations Center** (GPS/machinery), **AgroTrek** (OTA map→console); **yield prediction** (moisture+temp+orbital indices); **master map** (machinery+soil+weather); real-time planned-vs-actual finance. Detail: [[sources/2026-06-17-softfarm-command-center-overview]].

## Vision — "Agro-Constructor"
- Pozisiya: bütün agro-datanı (GPS, seeding sensors, weather stations, dronlar, torpaq laboratoriyaları) müxtəlif vendor-lardan **tək sistemə** birləşdirmək, hər cihazda; üstündə **iqtisadi analiz** layı (planlı xərc→gəlir; precision-ag-ın 15–30% qənaətini yoxla). Partnyor: Overseer. Detal: [[sources/2026-06-17-softfarm-agro-constructor-conference]].
- Yeni faktlar: **ortofoto/dron sahə auditi (<1% xəta)**; **refill/gon planlama** (tank həcmi+en→neçə keçid/doldurma); **seeding-rate control** (səpici sensorları→sowing map, norm xaricində alert, NDVI overlay); **1C-yə API export** (обліковий лист + write-off aktları сільгоспоблік formasında); penetrometer (torpaq sıxlığı cihazı); VRA monitorları Trimble/John Deere/Topcon/Raven; **adoption caveat** — personalı öyrətmək lazımdır.

## Profil (registration videosundan)
- **Free** online SaaS, ünvan `soft.farm`; promo sayt + app ayrı.
- Bəyan edilən domain: **crop husbandry + cattle breeding (livestock)** — agri-nin orchard/vineyard fokusundan genişdir.
- Məqsəd: planning, accounting, analysis.
- Auth: self-service signup (full name, email, phone, captcha) + email confirmation; login (username/password, remember-me, reset password). Detal: [[sources/2026-06-17-softfarm-registration]].

## Müşahidə olunan modullar (üst menyu)

- Crop Rotation
- Implementation Sheets
- Document
- References (torpaq qeydiyyatı burada)
- Settings
- Help

Sol "site bar" alt-bölmələri (müşahidə):
- **Розміщення культур** (kulturaların yerləşdirilməsi) → **Посіви** (sowings) modulu burada.

## Observed setup & structure
- Post-registration setup: User Profile (+ change password), **Settings → Organization Profile** (required for printed docs + payments), **Settings → Units of measurement** (user-configurable). App shell: top menu = modules + current balance + user; left sidebar = module features; lower-left = tech support + client ID.
- **Branches (відділення)**: top-level business divisions via References → Branches (name = location/village + description = area). **Branch ≈ agri Farm**; effective hierarchy Branch → Field → Land Plot. Detail: [[sources/2026-06-17-softfarm-initial-settings-branches]].

## Müşahidə olunan torpaq modeli

İki səviyyə: **Field → Land Plot** (1:N). Atributlar (soil type, area, stoniness, slope, water condition) plot səviyyəsində. Detal: [[sources/2026-06-17-softfarm-add-field]].

## Müşahidə olunan səpin/əkin modeli (Посіви)

- Cədvəl **il + iqlim sezonu** üzrə. Hər posів: səpin tarixi, kultura, yığım tarixi, sahə, əsas məhsul, planlanan/faktiki məhsuldarlıq (t/ha), avtomatik gross harvest.
- İki yaratma üsulu: kultura üzrə / **сівозміна (crop rotation) sxemi üzrə**.
- 🆕 Həm **birillik səpin** həm **çoxillik əkmə (багаторічні насадження)** — bir əkmə → çox il yığım (məs. 8 il); orchard/vineyard modelinə uyğun. Detal: [[sources/2026-06-17-softfarm-sowing-planning-annual-perennial]].
- **Successor tövsiyə mühərriki**: bioloji xüsusiyyətlərə görə ən yaxşı növbəti kulturanı təklif edir. Detal: [[sources/2026-06-17-softfarm-sowings]].

## Müşahidə olunan UX

- Cədvəl/grid-əsaslı daxiletmə, inline hover-to-delete, açıq Save düyməsi.
- Modul-əsaslı IA: üst menyu = modul, sol sidebar = modulun funksiyaları.

## Observed production-program / revenue model
- Module **Production program** (Crop Allocation). Table: Crop, Crop Output, Price/ton, Area, Productivity, Harvest Volume, **Revenue (auto = price × volume)**. Operational-finance style revenue projection. Detail: [[sources/2026-06-17-softfarm-production-program]].

## Observed field-map / GIS model
- Module **Field Map** (filters: Branch, Year, Fields). Draw polygon manually or **upload GPS track**; **area auto-computed from polygon**; **distance field↔main farm** measured (metric); edit/delete/save. Detail: [[sources/2026-06-17-softfarm-field-map]].

## Observed soil-probe model
- Module **Soil Probe** (Land Holding): dated **agrochemical passport** per field, per **soil layer**: composition, density, humus, N/P/K, pH, micronutrients (B, Mo, Mn, Co, Cu, Zn). Multiple analyses/field; add/edit/remove. Detail: [[sources/2026-06-17-softfarm-soil-probe]].

## Observed technological-map / operations model
- Module **Технологічні карти** (+ **Операції** subpage). Per crop/season map (area/distance/yield auto from sowings); **draft→approve(lock)→reject** workflow. Each operation auto-computes **wages** (mechanic vs worker output-norms & rates, norm-shifts) and **fuel cost** (L/ha × area × price). Machines from **References** (energy machines vs agri machines). Detail: [[sources/2026-06-17-softfarm-tech-map-operations]].

## Observed input-requirement model (Implementation Sheets)
- Module **Implementation Sheets** → sub-sections **Seeds** & **CPP**. Per land plot, plan requirement = rate × area, auto qty + auto cost. Seeds: variety, reproduction class (Elite), seeding rate. CPP: type (insecticide…), substance, application rate, application month. Lookups in References (Crop Varieties, Type of CPP). Shared **Production period** enum (main/intermediate/unfinished). Detail: [[sources/2026-06-17-softfarm-seeds-cpp]].

## Observed production-cost analysis (self-cost)
- Module **Implementation Sheets → Production Self-Cost**. Auto-computed on tech-map approval, per crop, **planned vs actual**: rolls up direct costs (payroll, fuel, seeds, CPP, fertilizers, services) vs revenue → **profit (rev−cost)** + **profitability (rev/expense ratio)**, with per-ton & per-ha breakdowns. **No ledger** — pure operational finance. Detail: [[sources/2026-06-17-softfarm-production-cost-analysis]].

## Observed fertilizer-requirement model (decision support)
- Module **Implementation Sheets → Fertilizers** → **Calculate Balance** (calculation & balance method). Couples crop nutrient removal for target yield + **soil-probe data** → recommended N/P/K application rate; matches a chosen fertilizer's N-P-K %% vs need (satisfied/unsatisfied per element); auto qty/cost; details popup (gross weight, standard vs planned rates). Fertilizers catalog in References. Detail: [[sources/2026-06-17-softfarm-fertilizer-requirement]].

## Observed mobile app — SoftFarm Eye
- Separate **mobile** scouting app: geo-tagged + dated crop-condition **photos** + text notes, **offline-first** with sync to manager's web dashboard; field inspection report (number, auto date, branch, plot, crop, images). = agri `observations`/scouting front-end. ⚠ Conflicts with agri "no mobile app" decision. Detail: [[sources/2026-06-17-softfarm-eye-mobile]].
- Mobile **field works (полеві роботи)**: plan + record actually-performed operations **offline** (field/plot, executor, machine, operation, planned vs actual date/volume, optional photo) → sync → Work Execution + dashboard. = `work_orders` mobile front-end. Detail: [[sources/2026-06-17-softfarm-mobile-field-works]].
- Mobile **field measurement (вимірювання полів)**: walk/drive perimeter with GPS → area + perimeter → export KML → upload to Field Map. Motivation: cadastre area ≠ actual → wrong per-ha input costs. Detail: [[sources/2026-06-17-softfarm-mobile-field-measurement]]. Also: GPS or **corner-point coordinates**; import KML/Shape/**PLT**; **GNSS antenna → 2.5 cm**; saved-area/notes/color → [[sources/2026-06-17-softfarm-mobile-field-measurement-detailed]].

## Monetization & acts (SoftFarm Work Execution)
- **SaaS billing** (not agri-relevant): "current balance" = prepaid service wallet; **Work Execution** generates **acts** at **1 UAH each**; top up via act-invoice (pay at bank) or promo code; Transactions ledger (year/month/season filter, opening/closing balance).
- **Agri-relevant concept**: acts = **actual-data primary documents** that **write off inventory** — field inspection act, fertilizer write-off act, CPP write-off act. = agri `inputs_usage` + stock-out + source document. Detail: [[sources/2026-06-17-softfarm-balance-topup-acts]].
- **CPP write-off act (detailed flow)**: header (act#, dates, tech map, method, qty) + line items (field/plot, active-substance %, rate t/ha, price, area → auto physical weight + sum); status not-approved → **approve → lock + download**; feeds accounting of production inventory. Detail: [[sources/2026-06-17-softfarm-cpp-writeoff-act]].
- **Tractor-operator record sheet** (обліковий лист тракториста-машиніста): labour-payment primary document for mechanized work (operator, brigade, machine+inventory#, tech map); auto operator pay from output norm × rate × area + fuel. Labour counterpart of the write-off act. ⚠ noisy transcript. Detail: [[sources/2026-06-17-softfarm-tractor-operator-record-sheet]].

## Observed: Cadastre / land-lease management
- Module **Cadastre** (main menu): subsections Land plots + Documents; references Counterparty (landlords) + Time ranges. Register landlords (паї), bulk-import cadastral numbers via Excel, draw boundaries on a map **colored by lease term**, attach **lease contracts (start/end) + scanned docs**; report plots without contracts / expiring leases / leased-in vs out. Full land-tenure subsystem. Detail: [[sources/2026-06-17-softfarm-cadastre-land-accounting]] (clean; supersedes corrupted [[sources/2026-06-17-softfarm-land-cadastre]]).

## Observed livestock module (OUT OF agri scope)
- Full **animal husbandry** module (e.g. rabbits): animal passport (Farm → Herd), **journals** (mating/slaughter…) by animal stage moving animals between technical groups, **event-driven reminders** (mating→palpation 14d, kindling), herd **reports** (general herd, non-productive females, expected meat output plan-vs-deviation). Dedicated mobile app **SoftFarm Ranch** (daily plan + push + in-workshop recording). ⚠ Not agri scope (crop-only). Transferable: event-driven scheduling pattern. Detail: [[sources/2026-06-17-softfarm-livestock-rabbits]].
- **Apps so far**: web + **SoftFarm Eye** (scouting) + **SoftFarm Ranch** (livestock).

## Observed satellite NDVI monitoring (advanced / paid)
- **NDVI** remote-sensing: fields colored by avg NDVI per date (time slider) in dashboard; paid products — **NDVI report** (1 UAH/ha) + **NDVI history** (100 UAH/plot/year); results emailed + stored in Work Execution → NDVI reports. Requires map boundaries. Likely post-MVP for agri. Detail: [[sources/2026-06-17-softfarm-ndvi-satellite]].
- **Indices detail**: multiple indices **NDVI/EVI/GNDVI/CVI/TrueColor**; snapshot metadata (cloudiness/humidity/date); **multi-year retrospective** (biomass dynamics, productive/unproductive zones); vegetation graph → VRA task maps; KML/PDF export; **yield-forecasting model**. Detail: [[sources/2026-06-17-softfarm-ndvi-indices-detailed]].

## Observed external integrations (GPS + weather, advanced)
- **Settings → Services**: connect third-party **GPS/telematics** (Wialon — ASR "WLAN", auth token + preset API URL) and **weather stations** (MeteoTrack, credentials); pluggable partner model. Dashboard → Field works tracks equipment movement (green markers) + weather stations (blue markers, temp/weather). Likely post-MVP for agri. Detail: [[sources/2026-06-17-softfarm-gps-meteo-integration]].
- **GPS monitoring detailed**: partner **Overseer**, **Wialon Local/Pro**; import tracker-equipped energy machines (References → Import); per-period **telematics subscription**; completed works auto-load (machine mileage + fuel) into Field History; **waybills (шляхові листи)** from GPS tracks with **auto processed-area + fuel** (anti-fraud), Excel export. Detail: [[sources/2026-06-17-softfarm-gps-monitoring-detailed]].
- **GPS setup**: Settings→Services→GPS (token "="→"&"), default-but-per-field-adjustable params; **Field works → "Automatic creation"** classifies tracks into **works / transfers / stops**. Detail: [[sources/2026-06-17-softfarm-gps-monitoring-setup]].
- **GPS field-works management**: automated record-keeper workstation — **auto field works + record sheet at each shift end**; boom width × track → **hectares** (first/last-pass, overlap, **100% closure**); **gaps orange**, overlaps visualized; material write-off in field work; **telemetry-backed record sheet** (proof). Detail: [[sources/2026-06-17-softfarm-gps-fieldworks-management]].
- **Processed-hectares & field closing**: lifecycle **Close field → Cancel closing → Calculate**; grey=prev-shift area; **manual correction** of processed area; confirm record into **agro-plan**; report in GPS→Reports. Detail: [[sources/2026-06-17-softfarm-gps-processed-hectares-close-field]].

## Cadastre — extra facts (lease overview)
- **Exchange schemes (обміни)** + **legal-vs-actual cultivation** distinction (you farm neighbor's plot / vice versa; map shows фактично vs юридично); filter by lease-term range (e.g. 3–10 yr); export Excel/KML or **API to accounting**. Detail: [[sources/2026-06-17-softfarm-cadastre-lease-contracts]].

## Cadastre — Security (anti-raider monitoring, Ukraine-specific)
- Daily monitoring of land-bank changes in **ДРРП** by company code (ЄДРПОУ); detects day-over-day discrepancies in registered cadastral plot counts → **email/SMS alert** + change graph. Early warning vs raidership. Likely out of AZ scope. Detail: [[sources/2026-06-17-softfarm-cadastre-security]].

## Cadastre — deep-dive (rent accounting + geo-analysis)
- **Rent accounting to landowners**: accruals/payments/debt turnover-balance per owner with **ownership share %**; debt report (start/accrual/payment/end). AP-style. 
- **Geo-analysis**: % of cadastral plot inside vs outside cultivated field = **technical losses** (paying for unused area) + **overlap** detection (ha/%).
- Plus: normative monetary valuation, **auto-prolongation**, planned-actions (exchange/lease-out/re-register/buy/sell/terminate), mobile "Cadastre" app + **RTK Bluetooth**, geozone import KML/KMZ/Shapefile, filters by village council/landlord/tenant, field rating + land balance. Detail: [[sources/2026-06-17-softfarm-land-bank-management-deepdive]].

## Cadastre — automation (State Registry)
- 3-step audit (field contours → cadastral numbers → docs+vectorization), fully automatable: **State Register of Rights (Держреєстр) API** pulls cadastral area, permitted use, tenant/landlord, ownership reg #/date, lease start; **auto-vectorized contours ~20 cm** for tens of thousands of plots (manual 2.5k ha ≈ 2 wk → auto ≈ 1 day). Checkerboard view, field rating, area balance, per-field PDF. Detail: [[sources/2026-06-17-softfarm-cadastre-audit-state-registry]].

## Observed Field History (per-field aggregation)
- Paid **Field History** view: per-field 360° timeline aggregating weather + NDVI + soil, scouting photos (Eye) + drone videos on map, planned/actual field works (GPS auto-load via Wialon/Overseer), material resources consumed this season (fertilizer/CPP/fuel), harvest (products, qty, total revenue). The read/dashboard layer over all modules. Detail: [[sources/2026-06-17-softfarm-field-history]].

## Observed precision-ag: variable-rate task maps (post-MVP)
- **Technology → Task map**: variable-rate application maps; field split into low/medium/high zones (green/yellow/red) auto-derived from **NDVI** (manual override), export **Shapefile** → USB → **VRA machinery** (Raven/Trimble/John Deere) applies rate per GPS location. Future: also from chem-analysis cartograms/soil density/relief. Detail: [[sources/2026-06-17-softfarm-variable-rate-task-maps]].

## Observed precision-ag: cartograms (post-MVP)
- **Technology → Cartograms**: colored maps of soil agrophysical/agrochemical indicators (e.g. soil density) via **kriging** interpolation from georeferenced point samples (manual or template import; partner **DataField**). Feeds variable-rate task maps. Detail: [[sources/2026-06-17-softfarm-cartograms]].
- **Machinery-data cartograms (Precision Planting 20|20)**: import planter-monitor **20|20** files via USB (File storage), build a cartogram **layer per parameter** (seeding speed/rate/quality per seeder section) → **seeding QC** (unseeded area, skipped rows, turn-area gaps), seeded-area counts. Standards: **ISOXML, Shapefile**. Detail: [[sources/2026-06-17-softfarm-precision-planting-2020-portal]].
- **VRA + gon calc + history**: ~5 sat images/month; **3-yr history → buy/lease decision** + trigger lab sampling; cartogram types incl. **sowing & yield**; task map (cartogram/NDVI) → Shapefile → John Deere etc.; **refill/gon calc** (boom width, rate/ha, tank vol, direction → refill count + exact last-fill L, anti-waste). Detail: [[sources/2026-06-17-softfarm-precision-ag-vra-gons]].

## agri üçün dəyər

- **Müsbət nümunə**: torpaq atributları (stoniness/slope/water condition) — agronomik baxımdan real sahələr.
- **Fərq**: SoftFarm sadə 2-səviyyəli model; agri ~~konfiqurasiyalı~~ **sabit** dərin iyerarxiya Bağ→Meyvə→Kvartal→Seksiya→Cərgə→Ağac (LINT 2026-09-24; [[concepts/land-hierarchy]]).
- Gələcəkdə daha çox material gələrsə bu səhifə genişlənəcək.

## Bağlantılar

- [[concepts/land-hierarchy]]
- [[concepts/farm-management-reference-models]]
- [[sources/2026-06-17-softfarm-add-field]]
