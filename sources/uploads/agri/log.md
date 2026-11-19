---
title: log
note: "Append-only. Hər giriş `## [YYYY-MM-DD] <op> | <qisa>` formatındadır ki `grep '^## \\[' log.md` ilə oxunabilsin."
---

# agri vault — log

## [2026-05-18] init | vault skeleton yaradıldı

- Qovluqlar: `raw/{articles,papers,transcripts,assets}`, `sources/`, `entities/`, `concepts/`, `decisions/`, `syntheses/`, `archive/`.
- Fayllar: [[CLAUDE]] (şema), [[index]], [[log]].
- Şema mənbəyi: `~/.claude/skills/llm-wiki/SKILL.md`.

## [2026-05-18] schema | domain təsbit edildi → agriculture

- [[CLAUDE]] §1 dolduruldu: domain = **kənd təsərrüfatı**.
- Mənbə növləri (4-ü də): web məqalələr, PDF papers, transkriptlər, şəkil/sxem.
- Alt-qovluq sxemi təklif edildi (`entities/{crops,regions,inputs,people,orgs}`, `concepts/{practices,diseases,metrics,policy}`) — boş qovluq yaradılmır, lazım olduqca açılır.

## [2026-05-18] ingest | farm-management architecture research → raw/articles/

- Yer: [[raw/articles/2026-05-18-farm-management-architecture-research]].
- İstifadəçinin başqa LLM ilə apardığı araşdırmanın çıxışı (prototip, ehtiyatla).
- Wiki ingest edilməsi 2026-05-19-də tamamlandı.

## [2026-05-18] ingest | FMS PRD + TechSpec v1.0 → raw/articles/

- Yer: [[raw/articles/2026-05-18-fms-prd-techspec-v1.0]] (+ orijinal `.docx`).
- 5 modul, 6 rol, Phase 1-7 ~17 həftə.
- Wiki ingest edilməsi 2026-05-19-də tamamlandı.

## [2026-05-19] ingest | 3 sessiya transkripti → raw/transcripts/

- Mənbə: `~/.claude/projects/-home-patriot-Documents-Projects-agri/*.jsonl` (jsonl-dən təmiz mətnə çevrildi).
- Çıxış: [[raw/transcripts/2026-05-18-session-f5713cfb]], [[raw/transcripts/2026-05-18-session-2eed02f0]], [[raw/transcripts/2026-05-19-session-adc16822]].

## [2026-05-19] ingest | sources/ — 5 özet səhifə yaradıldı

- [[sources/2026-05-18-fm-architecture-research]]
- [[sources/2026-05-18-fms-prd-techspec]]
- [[sources/2026-05-18-session-vault-bootstrap]]
- [[sources/2026-05-18-session-prd-review]]
- [[sources/2026-05-19-session-resume-howto]]

## [2026-05-19] ingest | decisions/ — 7 ADR yaradıldı

- [[decisions/0000-vault-bootstrap]]: llm-wiki + agriculture domain
- [[decisions/0001-scope-docs-only-mvp]]: docs-only, MVP, AZ
- [[decisions/0002-tech-stack]]: Nest.js+Fastify, TypeORM, PG16, Vite+React+TS+TanStack, JWT
- [[decisions/0003-domain-model]]: konfiqurasiya edilə bilən land, konkret cədvəllər
- [[decisions/0004-crop-season-first-class]]: Crop Season ayrı entity
- [[decisions/0005-asset-rental-module]]: generic Asset Rental
- [[decisions/0006-multi-farm-single-tenant]]: bir təşkilat, çox farm

## [2026-05-19] ingest | concepts/ — 6 səhifə yaradıldı

- [[concepts/land-hierarchy]], [[concepts/crop-season]], [[concepts/asset-rental]], [[concepts/operation-log]], [[concepts/accounting-vs-operational-finance]], [[concepts/farm-management-reference-models]].

## [2026-05-19] ingest | syntheses/ — 5 səhifə yaradıldı

- [[syntheses/project-overview]] — layihənin ümumi mənzərəsi (start nöqtəsi)
- [[syntheses/data-model-core]] — 5-li nüvə + cədvəl xəritəsi
- [[syntheses/mvp-roadmap]] — MVP 1-5 sıralaması
- [[syntheses/open-questions]] — cavabsız suallar (ƏDV, mühasibat, ...)
- [[syntheses/prd-vs-research-contradictions]] — ziddiyyət/həll cədvəli

## [2026-05-19] schema | index.md tam yenidən yazıldı

- "Hardan başlayım?" naviqasiya cədvəli əlavə edildi → QUERY-də ilk addım.
- Statistika güncəlləndi (5 sources, 6 concepts, 7 decisions, 5 syntheses).

## [2026-05-20] ingest | Maliyyə KPI dashboard (10 əmsal) → 6 səhifə

- Mənbə: söhbətdə təqdim olunan screenshot + tərif mətni → [[sources/2026-05-20-financial-kpi-dashboard]].
- Yeni concept: [[concepts/financial-ratios]] (4 qrup: gəlirlilik, borc yükü, likvidlik, dövriyyə + data model implikasiyaları).
- ⚠ Çəlişki/dəlil: əmsallar **balans hesabatı** tələb edir → operational-finance MVP scope-undan kənar. [[concepts/accounting-vs-operational-finance]] + [[syntheses/open-questions]] Q2/Q3 güncəlləndi.
- ⚠ Formul uyğunsuzluğu işarələndi: "debtor/payable days" yazılmış formul əslində turnover verir, gün deyil.
- index.md: stats (6 sources, 7 concepts), sources + concepts cədvəlləri, naviqasiya sətri.
- İstifadəçi dəqiqləşdirməsi: dashboard **yalnız referans/ilham**, təsdiqlənmiş tələb deyil → scope qərarı (Q2) açıq qalır.

## [2026-05-20] ingest | Odoo Accounting giriş videosu (transkript) → 5 səhifə

- Mənbə: söhbətdə təqdim olunan video transkripti → [[sources/2026-05-20-odoo-accounting-intro]] (yalnız transkript faktları, kənar Odoo bilik əlavə edilməyib).
- Yeni concept: [[concepts/odoo-accounting-model]] — double-entry iyerarxiya (journal item → entry → journal → general ledger), hesabatlar, fiscal localization, lock date.
- Çərçivə: agri Odoo istifadə etmir (custom stack [[decisions/0002-tech-stack]]) → **referans model**, istifadə qərarı deyil.
- Çapraz: [[concepts/accounting-vs-operational-finance]] (Odoo = "tam accounting" nümunəsi) + [[concepts/financial-ratios]] (balance sheet/P&L mənbəyi) güncəlləndi.
- index.md: stats (7 sources, 8 concepts), cədvəllər + naviqasiya sətri.

## [2026-05-20] ingest | Odoo Accounting deep dive (transkript) → 6 səhifə

- Mənbə: söhbətdə təqdim olunan deep-dive video transkripti → [[sources/2026-05-20-odoo-accounting-deepdive]] (yalnız transkript faktları; rəqəmlər səs-küylü → nümunə kimi).
- Yeni concept: [[concepts/odoo-accounting-workflow]] — journal 1:1 qaydası, COA nömrələmə/type taxonomiyası, product-category→accounts, invoicing/control policy, payment lifecycle, reconciliation, historical import.
- Çapraz: [[concepts/odoo-accounting-model]] (account type taxonomiyası + workflow linki), [[concepts/accounting-vs-operational-finance]] (payment lifecycle → Q3), [[syntheses/open-questions]] Q3, [[concepts/financial-ratios]] (aged AR/AP) güncəlləndi.
- Çərçivə qorundu: referans, Odoo istifadə qərarı deyil.
- index.md: stats (8 sources, 9 concepts), cədvəllər + naviqasiya.

## [2026-05-20] ingest | Aqrar hesablar planı (draft, agri-spesifik) → 7 səhifə

- Mənbə: istifadəçi təqdim etdiyi markdown COA artefaktı → [[sources/2026-05-20-chart-of-accounts-agrarian]] (MMUS məntiqinə yaxın, ~35 hesab, 5 sinif, 2 ikili-yazılış nümunə).
- Yeni concept: [[concepts/chart-of-accounts]] — tam COA cədvəli + hesab→maliyyə əmsalı map + agri data model əlaqəsi. Status: **draft**.
- İlk **agri-spesifik** mühasibat artefaktı (xarici Odoo referansı deyil) → Q2 (tam mühasibat) üçün ən güclü dəlil. Amma ADR yoxdur, COA draft.
- Çapraz: [[concepts/accounting-vs-operational-finance]] (dəlil eskalasiyası), [[syntheses/open-questions]] Q2, [[concepts/financial-ratios]] (hesab→əmsal), [[syntheses/data-model-core]] (accounts/journal_entries alternativi), [[concepts/odoo-accounting-workflow]] güncəlləndi.
- index.md: stats (9 sources, 10 concepts), cədvəllər + naviqasiya.

## [2026-05-20] ingest | Məhsul spec pack (6 sənəd) → 13 səhifə

- Mənbə: istifadəçi təqdim etdiyi 6 spec sənədi (00 context, 01 accounting rules, 02 domain, 03 MVP, 04 data, 05 API) → [[sources/2026-05-20-product-spec-pack]]. İlk **normativ agri MVP** tərifi.
- 4 yeni concept: [[concepts/financial-record-model]], [[concepts/stock-and-intake]], [[concepts/customer-balance]], [[concepts/api-architecture-conventions]].
- ✅ **Q2 HƏLL (MVP)**: operational finance; double-entry GL non-goal/excluded. Tam mühasibat+COA gələcək. ([[concepts/accounting-vs-operational-finance]], [[syntheses/open-questions]] Q2).
- ⚠ **Yeni ziddiyyətlər flag edildi** (silinmədi): (1) pul tipi `bigint qəpik` vs `numeric(18,2)`; (2) MVP sıralaması operations-first vs storage-first; (3) rol sayı 6 vs 5. Hamısı [[syntheses/prd-vs-research-contradictions]] Bölmə 5.
- Çapraz güncəllənən: [[syntheses/mvp-roadmap]] (yeni 10-modul MVP), [[syntheses/data-model-core]] (pul ziddiyyəti + cross-cutting sahələr), [[syntheses/open-questions]] Q2/Q3/Q8, [[concepts/asset-rental]] (per_kg/service_fee modes), [[syntheses/project-overview]].
- index.md: stats (10 sources, 14 concepts), cədvəllər + naviqasiya.

## [2026-05-20] decision | spec pack 2 fork cavablandı

- **Pul/çəki tipi**: istifadəçi **hələ açıq saxla** dedi → bigint vs numeric(18,2) ziddiyyəti flag olaraq qalır ([[syntheses/prd-vs-research-contradictions]] Bölmə 5, [[concepts/financial-record-model]]).
- **MVP sıralaması**: istifadəçi **operations-first qalsın** dedi → spec-in storage-first sırası qəbul edilmədi; spec modul **məzmunu** saxlanır, [[syntheses/mvp-roadmap]] operations-first idarəedici. ADR yazılmadı.
- Güncəllənən: [[syntheses/mvp-roadmap]], [[syntheses/prd-vs-research-contradictions]], [[syntheses/project-overview]], [[sources/2026-05-20-product-spec-pack]].

## [2026-06-17] ingest | SoftFarm (rəqib FMS) torpaq qeydiyyatı transkripti → 6 səhifə

- Mənbə: istifadəçinin verdiyi təlim videosu transkripti → [[raw/transcripts/2026-06-17-softfarm-add-field-tutorial]] (toxunulmaz) + özet [[sources/2026-06-17-softfarm-add-field]].
- İlk **entity**: [[entities/orgs/softfarm]] (rəqib/nümunə app, tələb mənbəyi deyil).
- Müşahidə: 2-səviyyəli `Field → Land Plot` model; plot atributları soil type/area/**stoniness**/**slope**/**water condition**/note; grid daxiletmə, inline hover-delete, açıq Save; modul IA (Crop Rotation, Implementation Sheets, Document, References, Settings, Help).
- Çapraz: [[concepts/land-hierarchy]] (yeni "namizəd atributlar" bölməsi + 2-səviyyə müqayisəsi), [[concepts/farm-management-reference-models]] (model #8 SoftFarm).
- ⚠ Açıq suallar TOXUNULMADI — bu material onları cavablamır, yalnız land terminologiyası/atributlarına dəlildir. Q6/Q7 açıq qalır.
- index.md: stats (11 sources, 1 entity), entities cədvəli ilk dəfə dolduruldu, sources + raw siyahısı.

## [2026-06-17] ingest | SoftFarm (rəqib FMS) səpin/crop-rotation transkripti → 6 səhifə

- Mənbə: istifadəçinin verdiyi 2-ci SoftFarm videosu (ukraynaca ASR) → [[raw/transcripts/2026-06-17-softfarm-sowings-croprotation]] (toxunulmaz) + özet [[sources/2026-06-17-softfarm-sowings]].
- Müşahidə: "Посіви" modulu (Розміщення культур altında); cədvəl **il + iqlim sezonu** üzrə; sowing sahələri = səpin tarixi, kultura, yığım tarixi, sahə, əsas məhsul, **planlanan/faktiki məhsuldarlıq + avtomatik gross harvest**; 2 yaratma üsulu (kultura / **сівозміна sxemi**); **successor tövsiyə mühərriki** (yem çuğunduru → payızlıq çovdar).
- Çapraz: [[concepts/crop-season]] (SoftFarm müqayisə cədvəli + crop-rotation bölməsi + Q6 dəlili + sources), [[entities/orgs/softfarm]] (səpin modeli), [[syntheses/open-questions]] (Q6 dəlil + **yeni Q6b crop rotation MVP-də?**).
- ⚠ Açıq suallar bağlanmadı: Q6 (terminologiya) açıq qaldı; **yeni Q6b** əlavə edildi (crop rotation MVP scope-u qeyri-müəyyən). Yalnız dəlil/müşahidə yazıldı.
- index.md: stats (12 sources), sources + raw siyahısı.

## [2026-06-17] ingest | SoftFarm production program transkripti → 5 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-production-program]] + [[sources/2026-06-17-softfarm-production-program]].
- Observed: "Production program" module (Crop Allocation). Table cols Crop/Output/Price/Area/Productivity/Harvest Volume/**Revenue**; Revenue auto = price × volume; pre-filled from sowings. Operational-finance revenue projection (no ledger).
- Cross: [[entities/orgs/softfarm]] (revenue model), source links [[concepts/crop-season]] + [[concepts/accounting-vs-operational-finance]]. No open questions closed; candidate field noted = price/ton per crop.
- index.md: stats (13 sources).

## [2026-06-17] ingest | SoftFarm field map / GIS transkripti → 6 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-field-map]] + [[sources/2026-06-17-softfarm-field-map]].
- Observed: **Field Map** module (Branch/Year/Fields filters); polygon draw OR GPS-track upload; **auto area from polygon**; **field↔farm distance** (metric); edit/delete/save.
- Cross: [[entities/orgs/softfarm]], [[concepts/land-hierarchy]] §Parcel (GIS evidence), [[syntheses/open-questions]] **new Q14 (GIS/map MVP scope?)**.
- index.md: stats (14 sources).

## [2026-06-17] ingest | SoftFarm soil probe / agrochemical passport transkripti → 6 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-soil-probe]] + [[sources/2026-06-17-softfarm-soil-probe]].
- Observed: **Soil Probe** module (Land Holding); dated lab analysis **per soil layer (depth)**: composition, density, humus, N/P/K, pH (1–14), micronutrients B/Mo/Mn/Co/Cu/Zn (mg/kg); many/field; add/edit/remove.
- Cross: [[entities/orgs/softfarm]], source links [[concepts/land-hierarchy]], [[syntheses/open-questions]] **new Q15 (soil analysis MVP scope?)**.
- index.md: stats (15 sources).

## [2026-06-17] ingest | SoftFarm tech map + operations (costing) transkripti → 8 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-tech-map-operations]] + [[sources/2026-06-17-softfarm-tech-map-operations]].
- Observed: **Технологічні карти** + **Операції**; map = season+crop+field (area/distance/yield auto from sowings); **draft→approve(lock)→reject** workflow; per-operation auto wage (mechanic vs worker output-norm/rate/norm-shift) + auto fuel cost (L/ha×area×price); machines from References (energy vs agri machine classes).
- Cross: [[entities/orgs/softfarm]], [[concepts/operation-log]] (tech-map/costing evidence + links), [[concepts/financial-record-model]] (immutability approve/reject evidence), [[syntheses/open-questions]] **new Q16 (tech-map costing scope)** + Q4 link.
- index.md: stats (16 sources).

## [2026-06-17] ingest | SoftFarm seeds & CPP requirements transkripti → 6 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-seeds-cpp]] + [[sources/2026-06-17-softfarm-seeds-cpp]].
- Observed: **Implementation Sheets** module → **Seeds** & **CPP** sub-sections; per land plot input requirement = rate × area, **auto qty + auto cost**; Seeds (variety, reproduction class Elite, seeding rate centner/ha); CPP (type insecticide, substance Dezal, app rate L/ha, app month); References lookups (Crop Varieties, Type of CPP); shared **Production period** enum main/intermediate/unfinished.
- Cross: [[entities/orgs/softfarm]], [[concepts/operation-log]] (inputs_usage planning side), source links [[concepts/crop-season]] + [[concepts/accounting-vs-operational-finance]]. No questions closed; candidate fields/enums noted.
- index.md: stats (17 sources).

## [2026-06-17] ingest | SoftFarm production cost analysis (self-cost) transkripti → 7 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-production-cost-analysis]] + [[sources/2026-06-17-softfarm-production-cost-analysis]].
- Observed: **Implementation Sheets → Production Self-Cost**; auto on tech-map approval, per crop, planned vs actual; direct-cost rollup (payroll/fuel/seeds/CPP/fertilizers/services) vs revenue → **Profit = Rev−Cost**, **Profitability = Rev/Expenses**; per-ton & per-ha breakdowns; **no ledger**.
- ⚠ **Key insight (factual)**: operational finance CAN produce profit + profitability without double-entry → refines earlier "ratios need full accounting" to apply only to **balance-sheet ratios** (solvency/liquidity), not profitability.
- Cross: [[entities/orgs/softfarm]], [[concepts/accounting-vs-operational-finance]] (new evidence block, strengthens MVP=operational), [[concepts/financial-ratios]] (nuance on which ratio groups need accounting). No ADR written; Q2 still formally open.
- index.md: stats (18 sources).

## [2026-06-17] ingest | SoftFarm fertilizer requirement (balance method) transkripti → 6 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-fertilizer-requirement]] + [[sources/2026-06-17-softfarm-fertilizer-requirement]].
- Observed: **Implementation Sheets → Fertilizers → Calculate Balance**; couples crop nutrient removal (target yield) + **soil-probe** data → N/P/K application rate; matches fertilizer N-P-K %% vs need (Amophos 12/52/0 → N partial, P full, K unsatisfied); auto qty/cost; Fertilizers catalog in References; details popup (gross weight, standard vs planned rates). Agronomic decision-support (not just logging).
- Cross: [[entities/orgs/softfarm]], source links [[concepts/operation-log]] + [[concepts/crop-season]] + [[sources/2026-06-17-softfarm-soil-probe]], [[syntheses/open-questions]] Q15 extended (soil→fertilizer decision support).
- index.md: stats (19 sources).

## [2026-06-17] ingest | SoftFarm registration/login + product profile transkripti → 4 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-registration]] + [[sources/2026-06-17-softfarm-registration]].
- Observed: free online SaaS (soft.farm), promo site + app; domain **crop husbandry + cattle breeding (livestock)**; auth self-service signup (full name/email/phone/captcha + email confirm) + login (remember-me, reset password).
- ⚠ Scope difference noted (factual, not a decision): SoftFarm = public self-service SaaS + livestock; agri = single-tenant single-org, admin-provisioned, crop-only ([[decisions/0006-multi-farm-single-tenant]]).
- Cross: [[entities/orgs/softfarm]] (profile block), source links [[decisions/0002-tech-stack]] + [[decisions/0006-multi-farm-single-tenant]].
- index.md: stats (20 sources).

## [2026-06-17] ingest | SoftFarm initial settings + branches transkripti → 5 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-initial-settings-branches]] + [[sources/2026-06-17-softfarm-initial-settings-branches]].
- Observed: post-registration setup (Profile/password, **Organization Profile** for printed docs+payments, **Units of measurement** user-configurable); **Branches (відділення)** = top-level divisions via References (name + description = area); app shell (top=modules+balance+user, left=module features, lower-left=support+client ID); orange-outline unsaved cells.
- ⚠ **Branch ≈ agri Farm**; SoftFarm effective hierarchy Branch → Field → Land Plot.
- Cross: [[entities/orgs/softfarm]] (setup+structure block), [[concepts/land-hierarchy]] (Farm≈Branch evidence), [[syntheses/open-questions]] Q5 (multi-farm evidence).
- index.md: stats (21 sources).

## [2026-06-17] ingest | SoftFarm Eye mobile scouting app transkripti → 5 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-eye-mobile]] + [[sources/2026-06-17-softfarm-eye-mobile]].
- Observed: separate **mobile app** for field inspection/scouting — geo-tagged + dated crop photos + text notes, offline capture → sync to manager web dashboard; report (number, auto date, branch, plot, crop, images); dashboard views photos per field.
- = agri `observations`/scouting front-end. ⚠ **Conflicts with agri "no mobile app" decision** ([[decisions/0002-tech-stack]]).
- Cross: [[entities/orgs/softfarm]], [[concepts/operation-log]] (observations note), [[syntheses/open-questions]] **new Q17 (in-field scouting without mobile app — PWA vs native?)**.
- index.md: stats (22 sources).

## [2026-06-17] ingest | SoftFarm balance top-up + work-execution acts transkripti → 5 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-balance-topup-acts]] + [[sources/2026-06-17-softfarm-balance-topup-acts]].
- Observed (2 things): (1) **SoftFarm SaaS monetization** — "current balance" = prepaid wallet; **Work Execution** acts at 1 UAH each; top-up via act-invoice (bank) or promo code; Transactions ledger (year/month/season, opening/closing balance). **Not agri-relevant** — clarifies earlier "current balance". (2) **Agri-relevant**: acts = actual-data **primary documents / write-off** (field inspection act, fertilizer & CPP списання) = `inputs_usage` + stock-out + source document.
- Cross: [[entities/orgs/softfarm]] (monetization+acts block), [[concepts/operation-log]] (inputs_usage write-off note), source links [[concepts/stock-and-intake]] + [[concepts/financial-record-model]]. No new open question.
- index.md: stats (23 sources).

## [2026-06-17] skip | SoftFarm referral video transkripti CORRUPTED → ingest edilmədi

- Raw saxlandı (append-only): [[raw/transcripts/2026-06-17-softfarm-referral-CORRUPTED]].
- Başlıq: "Додатковий заробіток в IT та Agro разом з Софт Фарм" (referral/affiliate proqramı ehtimal).
- Body = korlanmış ASR (əlaqəsiz rus xəbər fraqmentləri). **Heç bir fakt çıxarılmadı; source/concept yaradılmadı; uydurulmadı.** Təmiz transkript lazımdır.
- stats DƏYIŞMƏDI (23 sources) — yararsız raw source sayılmadı.

## [2026-06-17] ingest | SoftFarm electronic land cadastre (PARTIAL/corrupted) → 4 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-land-cadastre-PARTIAL]] (verbatim) + [[sources/2026-06-17-softfarm-land-cadastre]] (status: draft, LOW CONFIDENCE).
- Transcript ağır korlanmış; yalnız fraqmentlər oxundu: cadastral maps, **cadastral number**, **ownership**, per-plot detail, "наносити поля на кадастр". Tam feature flow çıxarılmadı, uydurulmadı.
- Cross: [[entities/orgs/softfarm]] (low-confidence note), [[concepts/land-hierarchy]] §Parcel (cadastral number = namizəd sahə, aşağı etibar), [[syntheses/open-questions]] Q10 (AZ cadastre) + Q14 (GIS) linklə bağlandı.
- index.md: stats (24 sources). Təmiz transkript tövsiyə olunur.

## [2026-06-17] ingest | SoftFarm CPP write-off act (primary document) transkripti → 6 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-cpp-writeoff-act]] + [[sources/2026-06-17-softfarm-cpp-writeoff-act]].
- Observed: Work Execution → **Акт списання ЗЗР**; header (act#, auto date, app start/end, tech map, auto culture, method, qty) + line items (field/plot, cost period, active-substance %, rate t/ha, price, area → **auto physical weight + sum**); status not-approved→**approve→lock+download**; auto author/date; **1 UAH/act**; feeds accounting of production inventory (виробничі запаси).
- ⚠ Key: **inputs are inventory too** → agri needs input/material inventory + WASTE/LOSS/consumption + write-off source document; doc lifecycle = financial-record-model status/audit/source-document.
- Cross: [[entities/orgs/softfarm]], [[concepts/stock-and-intake]] (new input-inventory/write-off block), source links [[concepts/operation-log]] + [[concepts/financial-record-model]] + [[sources/2026-06-17-softfarm-tech-map-operations]].
- index.md: stats (25 sources).

## [2026-06-17] ingest | SoftFarm tractor-operator record sheet (əmək-ödəniş primary document) transkripti → 6 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-tractor-operator-record-sheet]] (⚠ səs-küylü, verbatim recoverable terms) + [[sources/2026-06-17-softfarm-tractor-operator-record-sheet]] (struktur orta etibar, rəqəmlər aşağı etibar).
- Observed: Work Execution → **обліковий лист тракториста-машиніста**; mexanikləşmiş iş (traktor/kombayn) üçün əmək-ödəniş primary document; header (doc#, auto date, tech map→auto culture, brigade, operator, machine+inventory# from References) + line items (field/plot, norma виробітку × розцінка × area → **auto operator pay** + fuel); status→approve→download.
- = agri `work_orders`-in labour-payment sənədi; CPP write-off aktının əmək qarşılığı. Wage düsturu = tech-map operations ([[sources/2026-06-17-softfarm-tech-map-operations]]).
- Cross: [[entities/orgs/softfarm]], [[concepts/operation-log]] (work_orders note), source links [[concepts/financial-record-model]] + Q4/Q16.
- index.md: stats (26 sources). ⚠ Səs-küylü transkript — təmiz versiya faydalı olar.

## [2026-06-17] ingest | SoftFarm mobile "field works" (полеві роботи) transkripti → 5 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-mobile-field-works]] + [[sources/2026-06-17-softfarm-mobile-field-works]].
- Observed: mobile app 2-ci funksiya — **offline** iş qeydi (field/plot, executor, energy machine, operation, **planlanan vs faktiki tarix/obyem**, optional foto) → sync → Work Execution + dashboard.
- = agri `work_orders` mobile front-end; SoftFarm Eye scouting-i tamamlayır.
- Cross: [[entities/orgs/softfarm]], [[concepts/operation-log]], [[syntheses/open-questions]] **Q17 genişləndi** (offline mobile yalnız foto deyil, rutin iş qeydi də).
- index.md: stats (27 sources).

## [2026-06-17] ingest | SoftFarm livestock (rabbits) journals/reports transkripti → 5 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-livestock-rabbits-journals-reports]] + [[sources/2026-06-17-softfarm-livestock-rabbits]].
- Observed (⚠ **agri scope-dan kənar** — heyvandarlıq): animal passport (Farm→Herd), journals (mating/slaughter) by stage + technical groups, **event-driven reminders** (mating→palpation 14d), 3 reports (general herd / non-productive females / expected meat plan-vs-deviation), 3-cü mobile app **SoftFarm Ranch**.
- Transferable pattern (agri-relevant): **event→follow-up task scheduling/reminders** (məs. treatment→re-entry/follow-up scouting).
- Cross: [[entities/orgs/softfarm]] (livestock + apps list), source links [[concepts/operation-log]] + [[sources/2026-06-17-softfarm-registration]], Q17.
- index.md: stats (28 sources).

## [2026-06-17] ingest | SoftFarm mobile field measurement transkripti → 5 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-mobile-field-measurement]] + [[sources/2026-06-17-softfarm-mobile-field-measurement]].
- Observed: mobile GPS field measurement — walk/drive perimeter → **area + perimeter** → export **KML** → upload to Field Map. Motivation: **cadastre area ≠ actual area** → per-ha input cost over/underpay.
- ⚠ Agri-relevant correctness: agri də xərci rate × area hesablayır → area dəqiqliyi vacib; namizəd Parcel: documented vs measured area, perimeter, polygon source.
- Cross: [[entities/orgs/softfarm]], [[concepts/land-hierarchy]] §Parcel (area accuracy block), [[sources/2026-06-17-softfarm-field-map]], Q14/Q17.
- index.md: stats (29 sources).

## [2026-06-17] ingest | SoftFarm satellite NDVI monitoring transkripti → 5 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-ndvi-satellite]] + [[sources/2026-06-17-softfarm-ndvi-satellite]].
- Observed: peyk **NDVI** vegetasiya indeksi; dashboard map (avg NDVI/date, time slider); ödənişli **NDVI report (1 UAH/ha)** + **NDVI history (100 UAH/ділянка/il)**; email → Work Execution → NDVI reports; GIS boundaries prerequisite.
- Cross: [[entities/orgs/softfarm]], [[concepts/operation-log]] (remote observation), [[syntheses/open-questions]] **new Q18 (remote sensing/NDVI, likely post-MVP)** + Q14 dependency.
- index.md: stats (30 sources).

## [2026-06-17] ingest | SoftFarm GPS + meteostansiya inteqrasiyası transkripti → 5 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-gps-meteo-integration]] + [[sources/2026-06-17-softfarm-gps-meteo-integration]].
- Observed: **Settings → Services** ilə üçüncü-tərəf GPS (Wialon/"WLAN", auth token + preset API URL) + weather station (MeteoTrack, credentials); pluggable partner; dashboard → Field works: texnika hərəkəti (green markers) + meteostansiya (blue markers, temp/weather).
- Cross: [[entities/orgs/softfarm]], [[concepts/api-architecture-conventions]] (external integration pattern), [[concepts/operation-log]], [[syntheses/open-questions]] **new Q19 (GPS/telematics + weather integrations, post-MVP)**.
- index.md: stats (31 sources).

## [2026-06-17] ingest | SoftFarm Cadastre / land-lease management (CLEAN) transkripti → 7 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-cadastre-land-accounting]] + [[sources/2026-06-17-softfarm-cadastre-land-accounting]] — əvvəlki korlanmış [[sources/2026-06-17-softfarm-land-cadastre]]-i əvəz edir (superseded işarələndi).
- Observed: **Cadastre** modulu (Land plots + Documents; refs Counterparty/landlords + Time ranges); landlord/паї bazası (fiz/hüquqi), **Excel toplu kadastr import**, xəritə icarə müddətinə görə rəng, **icarə müqaviləsi (start/end) + skan sənədlər**, boundary çəkmə; hesabatlar (müqaviləsiz / icarə bitir / götürülmüş-verilmiş / паєвики).
- ⚠ Agri gap: Parcel-də yalnız "ownership/lease" var → tam tenure subsystem namizədi (`landlords`, `lease_contracts`, `cadastral_number`). AZ üçün MVP-relevant ola bilər.
- Cross: [[entities/orgs/softfarm]], [[concepts/land-hierarchy]] §Parcel (lease block), [[sources/2026-06-17-softfarm-land-cadastre]] (superseded note), [[syntheses/open-questions]] **new Q20 (land lease/tenure)** + Q10/Q14.
- index.md: stats (32 sources).

## [2026-06-17] ingest | SoftFarm Field History (per-field aggregation) transkripti → 6 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-field-history]] + [[sources/2026-06-17-softfarm-field-history]].
- Observed: paid **Історія поля** — per-field 360° timeline: 5 subsection (Field History: weather+NDVI+soil, Eye photos + drone video on map; Weather charts: NDVI/active-temp-sum/precip; Field works: planned+actual, GPS auto-load Wialon/Overseer; Material resources: fertilizer/CPP/fuel this season; Harvest: products/qty/total revenue).
- ⚠ = Crop Season aqreqasiya/read-model. Operasion hissə MVP-feasible (data `crop_season_id`/`block_id` ilə mərkəzləşib); NDVI/hava/dron post-MVP (Q14/Q18/Q19). GPS provider = Wialon via Overseer (Q19).
- Cross: [[entities/orgs/softfarm]], [[concepts/crop-season]] (per-field aggregation block), source links NDVI/Eye/GPS-meteo.
- index.md: stats (33 sources).

## [2026-06-17] ingest | SoftFarm GPS monitoring (detailed: telematics + waybills) transkripti → 6 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-gps-monitoring-detailed]] + [[sources/2026-06-17-softfarm-gps-monitoring-detailed]].
- Observed: partner Overseer + Wialon Local/Pro; setup (add fields → check Wialon token → import tracker machines via References→Energy machines→Import); **telematics subscription** (period+equipment, overnight processing); completed works **auto-load** (mileage+fuel) into Field History; **waybills (шляхові листи)** from GPS tracks → **auto processed-area + fuel** (anti-fraud), speed-vs-fuel graph, Excel export.
- ⚠ Principle (GPS-siz də): sensor-derived data reduces false manual reporting. Equipment registry candidate: tracker/external id.
- Cross: [[entities/orgs/softfarm]], [[concepts/operation-log]], source links field-history + tractor-operator-record-sheet, [[syntheses/open-questions]] **Q19 detallandı**.
- index.md: stats (34 sources).

## [2026-06-17] ingest | SoftFarm variable-rate / task maps (precision-ag) transkripti → 5 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-variable-rate-task-maps]] + [[sources/2026-06-17-softfarm-variable-rate-task-maps]].
- Observed: **Technology → Task map (карта завдань)**; VRA — field zones low/med/high (green/yellow/red) auto from **NDVI** (manual override) → **Shapefile** → USB → **VRA machinery** (Raven/Trimble/John Deere) applies per-GPS-location rate. Future: from chem cartograms/soil density/relief.
- ⚠ Precision-ag; spatial version of fertilizer-requirement; depends NDVI(Q18)+GIS(Q14)+Shapefile+VRA. Likely post-MVP / out of orchard scope.
- Cross: [[entities/orgs/softfarm]], source links fertilizer-requirement + ndvi, [[syntheses/open-questions]] Q18 extended (precision-ag/VRA).
- index.md: stats (35 sources).

## [2026-06-17] ingest | SoftFarm cartograms (precision-ag soil maps) transkripti → 6 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-cartograms]] + [[sources/2026-06-17-softfarm-cartograms]].
- Observed: **Technology → Cartograms**; colored soil indicator maps (agrophysical/agrochemical, e.g. soil density) via **kriging** interpolation from georeferenced point samples (manual "Add point" or template import lat/long+indicator); partner **DataField**; markers per point, save→colored surface, export/edit/delete.
- ⚠ Precision-ag; complements point Soil Probe (interpolated surface vs lab points); feeds variable-rate task maps. Post-MVP / likely out of orchard scope.
- Cross: [[entities/orgs/softfarm]], [[concepts/land-hierarchy]] (spatial soil note), source links soil-probe + task-maps, [[syntheses/open-questions]] Q18.
- index.md: stats (36 sources).

## [2026-06-17] ingest | SoftFarm electronic field map (web, detailed) transkripti → 5 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-field-map-web-detailed]] + [[sources/2026-06-17-softfarm-field-map-web-detailed]] (əvvəlki [[sources/2026-06-17-softfarm-field-map]]-i tamamlayır).
- Observed: **Сівозміна → Мапа полів**; add via **KML import** (auto number+area) or **manual polygon** (auto area); field attrs (number, **branch**, area, **natural zone**, **soil type**); edit (pencil→red+handles), delete contour, **exclusion zone (окілок/island)**, distance-to-farm (ruler); edit params in References → Пункт поля.
- ⚠ Agri: exclusion zone → polygon modeli **multipolygon/holes** dəstəkləməlidir; yeni namizəd field attrs (natural zone, branch link).
- Cross: [[entities/orgs/softfarm]], [[concepts/land-hierarchy]] (web field map detail), [[sources/2026-06-17-softfarm-field-map]], Q14.
- index.md: stats (37 sources).

## [2026-06-17] ingest | SoftFarm "Agro-Constructor" konfrans çıxışı (sintez + yeni faktlar) → 5 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-agro-constructor-conference-agro2019]] + [[sources/2026-06-17-softfarm-agro-constructor-conference]].
- Concept: bütün agro-datanı tək sistemə birləşdir + iqtisadi analiz layı. Əvvəlki modullar recap (linklə).
- YENİ faktlar: ortofoto/dron audit (<1% xəta); refill/gon planlama (tank+en→keçid sayı); **seeding-rate control** (sensor→sowing map, norm alert, NDVI overlay); **1C-yə API export** (обліковий лист + write-off aktları сільгоспоблік forması); penetrometer; VRA monitorları (Trimble/JD/Topcon/Raven); adoption/training caveat.
- ⚠ Güclü Q2 dəlili: operational data + **mühasibata (1C) export** = ledger olmadan; agri "operational finance + export" modelini təsdiqləyir.
- Cross: [[entities/orgs/softfarm]] (vision block), [[concepts/accounting-vs-operational-finance]] (1C export dəlili), Q18/Q19.
- index.md: stats (38 sources).

## [2026-06-17] ingest | SoftFarm Cadastre lease-contract overview (yeni faktlar) → 5 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-cadastre-lease-contracts-overview]] + [[sources/2026-06-17-softfarm-cadastre-lease-contracts]] ([[sources/2026-06-17-softfarm-cadastre-land-accounting]]-i tamamlayır).
- YENİ: **mübadilə sxemləri (обміни)** + **faktiki emal vs hüquqi sahiblik** fərqi (operated area ≠ legally-held area); icarə müddəti filtri (3-10 il); export **Excel/KML/API** mühasibata.
- Cross: [[entities/orgs/softfarm]], [[concepts/land-hierarchy]]/[[syntheses/open-questions]] Q20 (legal_holder vs actual_operator namizəd), [[concepts/accounting-vs-operational-finance]] (export pattern).
- index.md: stats (39 sources).

## [2026-06-17] ingest | SoftFarm Cadastre audit / State Registry integration → 5 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-cadastre-audit-state-registry]] + [[sources/2026-06-17-softfarm-cadastre-audit-state-registry]].
- YENİ: 3-addım audit (contours→cadastral#→docs/vectorize); **Держреєстр API** (kadastr sahəsi, icazəli istifadə, orendar/orendodавci, mülkiyyət reg #/tarix, icarə başlama) + **auto-vektorizasiya ~20 sm** (manual 2.5k ha ≈ 2 həftə → auto ≈ 1 gün); şahmat/checkerboard, field rating, area balance, per-field PDF.
- ⚠ AZ üçün: ETSN/dövlət torpaq reyestri API ekvivalenti (Q10). Manual yol MVP-feasible.
- Cross: [[entities/orgs/softfarm]], [[concepts/land-hierarchy]], [[syntheses/open-questions]] Q10 (state registry) + Q20.
- index.md: stats (40 sources).

## [2026-06-17] ingest | SoftFarm vegetation indices (detailed NDVI/EVI/GNDVI/CVI) → 4 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-ndvi-indices-detailed]] + [[sources/2026-06-17-softfarm-ndvi-indices-detailed]] (əvvəlki NDVI mənbəyini tamamlayır).
- YENİ: indekslər NDVI/EVI/GNDVI/CVI/TrueColor; snapshot metadata (cloud/humidity/date); **çoxillik retrospektiv** (biomass dinamikası, məhsuldar/məhsulsuz zonalar, təkrarlanan problemlər); vegetation graph → VRA task map; KML/PDF export; **yield forecasting** modeli. 1 UAH/ha təsdiq.
- Cross: [[entities/orgs/softfarm]], [[sources/2026-06-17-softfarm-ndvi-satellite]], [[syntheses/open-questions]] Q18 (detal).
- index.md: stats (41 sources).

## [2026-06-17] ingest | SoftFarm Cadastre "Security" (anti-raider monitoring) → 4 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-cadastre-security-anti-raider]] + [[sources/2026-06-17-softfarm-cadastre-security]].
- Observed: gündəlik land-bank monitorinqi (ДРРП, ЄДРПОУ kodları) → registered kadastr sahə sayında gün-üstü fərq → **email/SMS alert** + dəyişiklik qrafiki. Məqsəd: reyderliyə qarşı erkən xəbərdarlıq.
- ⚠ Ukrayna-spesifik (reyderlik + ДРРП); AZ-də belə risk/reyestr varmı? — Q10/Q20, ehtimal scope-dan kənar. Generalizable pattern: registry diff-monitoring + alerting.
- Cross: [[entities/orgs/softfarm]], [[sources/2026-06-17-softfarm-cadastre-audit-state-registry]], Q10/Q20.
- index.md: stats (42 sources).

## [2026-06-17] ingest | SoftFarm Precision Planting 20|20 portal (maşın-data kartoqram) → 4 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-precision-planting-2020-portal]] + [[sources/2026-06-17-softfarm-precision-planting-2020-portal]].
- Observed: standartlar **ISOXML + Shapefile**; **Precision Planting 20|20** fayl import (USB→File storage→Cartograms); Технологія→Картограми→Load from file→geozone→work→supported params (səpin sürəti/norma/keyfiyyəti) → hər param = ayrı layer; **səpin QC** (səpilməmiş sahə, atlanan cərgə, dönüş yerləri), seeded-area count per indicator.
- ⚠ Soil-sample kartoqramdan fərqli: bu **as-applied maşın datası** → operation QC. Post-MVP, row-crop yönlü. Format dəstəyi: ISOXML/Shapefile/20|20/KML.
- Cross: [[entities/orgs/softfarm]], [[sources/2026-06-17-softfarm-cartograms]], [[syntheses/open-questions]] Q18/Q19.
- index.md: stats (43 sources).

## [2026-06-17] ingest | SoftFarm GPS Monitoring setup (auto-creation) → 4 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-gps-monitoring-setup]] + [[sources/2026-06-17-softfarm-gps-monitoring-setup]] (əvvəlki GPS mənbələrini tamamlayır).
- YENİ detal: Settings→Services→GPS (token "="→"&"), default-but-per-field params; **Field works → "Automatic creation"** GPS treklərini **işlər / keçidlər (переїзди) / dayanmalar (стоянки)** kimi təsnif edir; References→Енергомашини→Import (Telemetry); Telematics→Add (paid).
- Cross: [[entities/orgs/softfarm]], [[sources/2026-06-17-softfarm-gps-monitoring-detailed]], Q19.
- index.md: stats (44 sources).

## [2026-06-17] ingest | SoftFarm səpin planlama: birillik + çoxillik əkmə → 6 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-sowing-planning-annual-perennial]] + [[sources/2026-06-17-softfarm-sowing-planning-annual-perennial]] (sowings mənbəyini tamamlayır).
- ƏN VACİB: əvvəl yalnız **birillik (однорічні)**, indi **çoxillik əkmə (багаторічні насадження)** — bir əkmə → çox il yığım ("+", məs. 8 il). agri orchard/vineyard = perennial → birbaşa relevant.
- ⚠ Crop Season refinement: perennial üçün valideyn `plantings` entity (planting_date+lifespan) → N × yearly crop_seasons. Prereq references: cultures/varieties/products; geozone (bir və ya çox); planned/actual yield→auto gross.
- Cross: [[entities/orgs/softfarm]], [[concepts/crop-season]] (perennial bölmə + source), [[syntheses/open-questions]] Q6 (perennial dəlili).
- index.md: stats (45 sources).

## [2026-06-17] ingest | SoftFarm texnoloji xəritələr (crop growing) → 5 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-tech-maps-crop-growing]] + [[sources/2026-06-17-softfarm-tech-maps-crop-growing]] (tech-map-operations mənbəyini tamamlayır).
- Yeni/təsdiq: tech map ↔ **səpinlərlə avtomatik bağlanma** (area+orta yield auto); references (operations, agri/energy machines, fertilizers&CPP); operation bölmələri (equipment/labor/materials/other); **analitika bloku: planlı + xərc/gəlir + rentabellik + gözlənilən mənfəət** (planlaşdırma anında); **kopya/export** (illik yenidən yazma yox).
- ⚠ Planlama anında profitability → operational-finance ledger-siz təsdiqi (production self-cost-u tamamlayır).
- Cross: [[entities/orgs/softfarm]], [[concepts/operation-log]] (yenilənmiş tech-map note), [[sources/2026-06-17-softfarm-tech-map-operations]], [[concepts/accounting-vs-operational-finance]].
- index.md: stats (46 sources).

## [2026-06-17] ingest | SoftFarm torpaq bankı deep-dive (cadastre konsolidasiya) → 6 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-land-bank-management-deepdive]] + [[sources/2026-06-17-softfarm-land-bank-management-deepdive]] (bütün kadastr mənbələrini konsolidasiya edir).
- YENİ (vacib): (1) **icarə haqqı uçotu landlord-lara** — нарахування/виплата/borc balansı per owner + **mülkiyyət payı %**; borc hesabatı (start/accrual/payment/end) = AP-bənzər operational finance; (2) **geo-analiz**: plot-un %-i tarla içində/xaricində = **texniki itkilər** (istifadəsiz ödəniş) + **overlap** (ha/%); (3) auto-prolongation, normativ pul qiyməti, planned-actions enum (exchange/lease-out/re-register/buy/sell/terminate), mobil "Cadastre" app + **RTK Bluetooth**, geozone import KML/KMZ/Shapefile, filters (village council/landlord/tenant), field rating + land balance.
- ⚠ agri: icarə haqqı AP subsystem (lease_accruals/payments/landlord balance) — AZ paylardan icarə alırsa MVP-relevant; technical losses = area accuracy metrikası.
- Cross: [[entities/orgs/softfarm]], [[concepts/land-hierarchy]], [[concepts/accounting-vs-operational-finance]] (lease payable bölmə), [[concepts/customer-balance]], [[syntheses/open-questions]] Q20/Q10/Q14.
- index.md: stats (47 sources).

## [2026-06-17] ingest | SoftFarm precision ag: VRA + gon hesablama → 4 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-precision-ag-vra-gons]] + [[sources/2026-06-17-softfarm-precision-ag-vra-gons]] (precision-ag konsolidasiya).
- YENİ detallar: ~5 sat şəkli/ay; **3-illik tarixçə → alış/icarə qərarı** + lab sampling; kartoqram tipləri **səpin + məhsuldarlıq**; task map (cartogram/NDVI) → Shapefile → John Deere; **gon/refill hesablama** (en, norma/ha, tank həcmi, istiqamət → doldurma sayı (məs. 20) + son doldurma dəqiq litr (193 L), israfın qarşısı).
- ⚠ Gon planning = kiçik logistik kalkulyator (GIS-siz də faydalı ola bilər). Qalanı post-MVP precision-ag (Q18).
- Cross: [[entities/orgs/softfarm]], precision-ag mənbələri, Q18.
- index.md: stats (48 sources).

## [2026-06-17] ingest | SoftFarm GPS polевые işlər idarəetməsi (telemetry record sheet) → 4 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-gps-fieldworks-management]] + [[sources/2026-06-17-softfarm-gps-fieldworks-management]] (GPS auto-creation + record sheet konsolidasiya).
- YENİ: avtomatlaşdırılmış obliковец iş yeri — **hər növbə sonu auto field work + record sheet**; treklərə **navесnoy en** → hektar (first/last pass, overlap, **100% bağlama**); **boşluq narıncı**, overlap vizual; field work-də material write-off; **telemetriya ilə təsdiqlənmiş record sheet** (sübut, adi rəqəm vərəqindən üstün).
- ⚠ Anti-fraud prinsipi sərtləşdi: record sheet-in dəyəri telemetry proof layer; agri ekvivalenti verifiable work record (GPS = verification upgrade, post-MVP Q19).
- Cross: [[entities/orgs/softfarm]], [[concepts/operation-log]], GPS + record-sheet mənbələri, Q19.
- index.md: stats (49 sources).

## [2026-06-17] ingest | SoftFarm torpaq mübadilə sxemləri → 4 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-land-exchange-schemes]] + [[sources/2026-06-17-softfarm-land-exchange-schemes]] (deep-dive tenure-i tamamlayır).
- YENİ: **contract type enum** (icarə/subicarə/alınmış/emfiteuzis/mübadilə/mülkiyyət); mübadilə sxemi — bir orendar, verilən/alınan sahə → **auto balans + auto-sənəd** (sxem+müqavilə №); sil → yalnız sxem sənədləri silinir (yüklənmiş qalır); export.
- Cross: [[entities/orgs/softfarm]], [[sources/2026-06-17-softfarm-land-bank-management-deepdive]], [[syntheses/open-questions]] Q20 (contract_type/exchange_scheme namizəd).
- index.md: stats (50 sources).

## [2026-06-17] ingest | SoftFarm tarla xəritəsi icmal (kontur versiyalama + field hub) → 4 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-field-map-area-overview]] + [[sources/2026-06-17-softfarm-field-map-area-overview]] (field-map mənbələrini tamamlayır).
- YENİ: legend угодья tipi + kultura; **tarla detal səhifəsi = mərkəzi hub** (səpin/hava/NDVI/scouting/cartogram/task map/sənəd bir modulda, qeyri-məhdud tarix); **kontur yenilənmə** (KML/Shape import, köhnəni əvəz); **kontur arxivləşdirmə = versiyalama** (köhnə sərhəd saxlanır, reusable); məqsəd: precision ag, yield forecast, budget, **ərazi mübahisələri**.
- ⚠ agri: Parcel geometriyası **versiyalı** olmalı (parcel_contours effective/archived), tək mutable polygon deyil.
- Cross: [[entities/orgs/softfarm]], [[concepts/land-hierarchy]] §Parcel (kontur versiyalama), [[sources/2026-06-17-softfarm-field-history]], Q14.
- index.md: stats (51 sources).

## [2026-06-17] ingest | SoftFarm GPS işlənmiş hektar + tarla bağlama → 4 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-gps-processed-hectares-close-field]] + [[sources/2026-06-17-softfarm-gps-processed-hectares-close-field]] (gps-fieldworks-management tamamlayır).
- YENİ: tarla-bağlama lifecycle **Close field → Cancel closing → Calculate**; **boz=əvvəlki növbə sahəsi**; işlənmiş sahə **əl ilə korreksiya**; trek sürətə görə rəng, overlap/self-intersection/işlənməmiş; agro-plan-da qeyd təsdiqi; GPS→Reports.
- ⚠ Pattern: two-phase iş qeydi (auto-compute → human review/correct → close/commit → reopen) = draft→confirm→reopen (financial-record-model status ailəsi); sensor data kor-koranə qəbul edilmir.
- Cross: [[entities/orgs/softfarm]], [[concepts/operation-log]], [[concepts/financial-record-model]], [[sources/2026-06-17-softfarm-gps-fieldworks-management]], Q19.
- index.md: stats (52 sources).

## [2026-06-17] ingest | SoftFarm mobil sahə ölçmə (detallı) → 4 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-mobile-field-measurement-detailed]] + [[sources/2026-06-17-softfarm-mobile-field-measurement-detailed]] (mobile-field-measurement tamamlayır).
- YENİ: GPS və ya **künc nöqtə koordinatları** (gəzmək çətin sahələr); import **KML/Shape/PLT**; **GNSS anten → 2.5 sm**; saved-area/notes/color; distance; auditoriya землевпорядники.
- Cross: [[entities/orgs/softfarm]], [[sources/2026-06-17-softfarm-mobile-field-measurement]], Q14/Q17.
- index.md: stats (53 sources).

## [2026-06-17] ingest | SoftFarm kartoqramlar online (icmal) → 3 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-cartograms-online-overview]] + [[sources/2026-06-17-softfarm-cartograms-online-overview]] (cartograms konsolidasiya).
- Təsdiq/yeni: göstəricilər (humus/pH/qida/rütubət/**yield/posev vəziyyəti**); 2 üsul — manual **≥3 nöqtə** (Excel export) və hazır fayl (**John Deere/Precision Planting**: singulation/səpin/VRA/yield, per-section); penetrometr auto-import partnyorları **Scok Agro + DataField** (Excel şablon); NDVI/yield/chem ilə müqayisə.
- Cross: [[entities/orgs/softfarm]] (cartogram blokunda mövcud), [[sources/2026-06-17-softfarm-cartograms]], Q18.
- index.md: stats (54 sources).

## [2026-06-17] skip | SoftFarm kadastr/torpaq bankı map icmalı RECAP → source yaradılmadı

- Raw saxlandı: [[raw/transcripts/2026-06-17-softfarm-cadastre-landbank-map-overview-RECAP]].
- Tamamilə təkrar (geozone→cadastral # auto-bind→20sm kontur→sənəd manual/registry→şahmat/filter/hesabat/balans/icarə bitir). Yeni fakt yoxdur → mövcud kadastr mənbələri əhatə edir ([[sources/2026-06-17-softfarm-land-bank-management-deepdive]] və s.).
- Tək kiçik ad variantı: auto-find funksiyası burada "прив'язка кадастрових ділянок" adlanır.
- stats DƏYIŞMƏDI (54 sources) — dublikat source yaradılmadı.

## [2026-06-17] ingest | SoftFarm kadastr "Безпека" v2 (recap+) → mövcud source genişləndi

- Raw: [[raw/transcripts/2026-06-17-softfarm-cadastre-security-v2-RECAP]]. Əsasən təkrar.
- Kiçik yeni faktlar [[sources/2026-06-17-softfarm-cadastre-security]]-ə əlavə edildi: **iki istiqamətli aşkar** (yeni + artıq qeydiyyatda olmayan sahələr); **"Договори al"** manual refresh; **autozavantaження** ayarı (səhər yenilənmiş data).
- stats DƏYIŞMƏDI (54 sources) — yeni source yox, mövcud genişləndi.

## [2026-06-17] ingest | SoftFarm command center icmal (sintez + AI/provayderlər) → 4 səhifə

- Source: [[raw/transcripts/2026-06-17-softfarm-command-center-overview]] + [[sources/2026-06-17-softfarm-command-center-overview]].
- Əsasən sintez (4 sektor recap). YENİ: **AI təbii-dil sorğusu** sənədlər üzərində ("2024 vaxtı keçmiş müqavilələr" → ani); provayderlər **Sentinel/NASA, METOS/Davis, Wialon/John Deere Operations Center, AgroTrek (OTA xəritə→konsol)**; **yield prediction** (moisture+temp+orbital); master-map; real-time planned-vs-actual finance.
- ⚠ AI NL query = post-MVP namizəd (agri datası strukturlu olsa LLM query layer). *(→ LINT 2026-10-20: owner 2026-10-10 [[code-sessions/OWNER-QERARLAR-2]] §39 — məhsulda AI olacaq: aqronom köməkçisi, təbii dildə sual/hesabat, sənəddən data çıxarma)* Provayderlər Q19-a əlavə.
- Cross: [[entities/orgs/softfarm]] (command-center bloku), [[syntheses/open-questions]] Q19 (provayderlər+AI), [[concepts/api-architecture-conventions]].
- index.md: stats (55 sources).

## [2026-06-17] query | SoftFarm sintezi → syntheses/softfarm-competitor-analysis

- Bütün ~30 SoftFarm source-undan filed-back sintez: **adopt / maybe / skip** agri MVP üçün + per-source modul xəritəsi.
- ✅ Adopt: operational-finance təsdiqi, **perennial plantings**, **lease/rent accounting**, doc lifecycle (status+audit), inputs=inventory, field aggregation hub, land geometry (multipolygon/versiyalı kontur).
- ❌ Skip (post-MVP/scope-dan kənar): livestock, precision-ag (NDVI/cartogram/VRA/20|20), GPS/telematik, dövlət reyestri, native mobil, public SaaS/billing, AI NL query. *(→ LINT 2026-10-20: «AI NL query» skip-i owner §39 ilə əvəzləndi)*
- index.md: syntheses 5→6, naviqasiya cədvəlinə 2 sətir (SoftFarm analiz + entity).
- ⚠ Sessiya sonu — istifadəçi digər sessiyaya keçir. Açıq suallar bağlanmadı (qaydaya uyğun).

## [2026-07-03] decision | Backend arxitektura sessiyası → 5 yeni ADR + Q&A

- Metod: 2 adversarial workflow (design memo → red-team) + geo/ORM web research, vault + prototip grounding.
- **Fundamental qərarlar:** Nest(Express)+Postgres16+**PostGIS**+**TypeORM** ([[decisions/0007-backend-stack]], 0002 backend-i supersede); shared-schema **org-scoping**, RLS deferred ([[decisions/0008-multi-tenancy-org-scoping]], 0006 genişl.); **event-spine finance** + consumption-based cost allocation, double-entry YOX, pul=bigint qəpik ([[decisions/0009-finance-cost-model]]); **PostGIS** spatial, map UI sonra/substruktur indi ([[decisions/0010-spatial-postgis]]); build conventions — maliyyə SQL views-da+golden test, DB-audit, offline-ready, karpathy ([[decisions/0011-build-conventions]]).
- **Red-team finance boşluqları bağlandı:** plan≠fakt iki qeyd; inventar=weighted-average; allocation istehlaka bağlı (sum≤event); payment_application open-item; season-close snapshot.
- **İstifadəçi seçimləri:** ORM=TypeORM (araşdırma Drizzle tövsiyə etdi, runner-up seçildi), inventar=WAC, allocation=consumption; offline-ready; izləmə=vault.
- Q&A tam: [[decisions/2026-07-03-backend-qa]]. ⏳ Açıq: onboarding/marketing, ƏDV, multi-currency, rol modeli, map-lib.
- **Növbəti:** MVP-1 (Core Registry) xırda tasklara bölünəcək.

## [2026-07-04] extract+srs | Path dərin çıxarışı + SRS başlandı

- **Dərin oxuma** (`Fayl analizi və wiki` path, 7 klaster, 192 mənbə-sitatlı tapıntı, 9-agent workflow): discovery transkripti (real bağ sahibi) + wiki modul/konsept + master prompt + prototip kodu.
- **Owner qərarları (2026-07-04):** maya = **çəki payı** (kvartal daxilində sortlara), **per-kvartal + per-bağ per-sort**, yığımdan əvvəl planlanan yield təxmini (≈); ƏDV=sonra; kanonik model=yeni baseKvartals+userFin (Müqavilə№ köhnədən merge); ID=UUID; persistence=tam server-side; Sərmayə maya-dan xaric; modul=12; mobile-first.
- ADR-0009 yeniləndi (çəki-payı allocation). SRS başlandı: [[srs/00-index]] + [[srs/01-domain-model]].
- **Kritik tapıntı:** prototipdə 2 uzlaşmamış model (torpaq + maliyyə) + 2 ID sxemi → SRS tək kanonik model seçdi.
- ⏳ SRS-də qalan: RBAC matrisi, təhlükəsizlik dəyərləri, lifespan Armud/Nar, AKEA hesabat, loss/rollup dəqiqliyi, bad-debt, concurrency. Bax [[srs/00-index]].

## [2026-07-04] srs+handoff | §02 RBAC + §04 finance yazıldı; RESUME handoff sənədi

- **§02 Rollar & RBAC** ✅ təsdiqləndi ([[srs/02-roles-rbac]]): 5 rol × 12 modul matrisi; Menecer maliyyə=oxu, Operator maliyyə=gizli, lockout=5 cəhd/15 dəq; scope (Bağ əhatəsi) roldan ayrı ox; JWT/parol/lockout siyasəti.
- **§04 Maliyyə & Maya** ✅ ([[srs/04-finance-maya]]): Sərmayə/Məsrəf, per-sort çəki-payı maya (2 səviyyə), event spine, Cash Position 8 rəqəm+formula, nisyə FIFO, əmək qəpik-dəqiq.
- **[[resume]] yaradıldı** — növbəti context üçün giriş nöqtəsi (harda qaldıq / bitən / yarımçıq / ediləcək). index.md yuxarısından linklənir. Yaddaş (project-phase) yeniləndi.
- **App adı araşdırması** saxlanıldı: [[concepts/app-name-research]] (qərar yox; Novbar/Bağban tövsiyə; Soomla/Kəndçi rədd).
- **Növbəti:** SRS §05 Field Work (yeni context-də).

## [2026-07-04] srs | §05 Sahə işləri (Field Work) yazıldı

- **§05 Field Work** ✅ draft ([[srs/05-field-work]]): iki-fazalı səhər-plan/axşam-fakt, sənəd № (Sİ-001), taskDefs+vahidlər (cərgə/ədəd/metr/kq/observational), "Bütün kvartal" geometriya auto-hesab, multi-kvartal qəpik-dəqiq əmək bölgüsü (125÷2=62.50+62.50), Fərq yalnız numerik sahələrdən (mətn parse yox), dəyişməzlik + "Qalığı davam etdir" zənciri, material götür→sərf→qaytar, sahə-işi jurnalı.
- **RBAC bağı:** Operator plan+Tamamla (D=yalnız tamamlama), ləğv=Menecer/Sahib; əmək məbləği operational (Operator özü daxil edir) → maliyyə modulları gizli olsa da görünür. Ziddiyyət yoxdur.
- **2 owner qərarı (fork həll):** (1) **yığım** axşam-faktda **per-sort kq breakdown MƏCBURİ** — sort seçilməsə tamamlanmır → per-sort maya mənbəyi; (2) **itki/tələf** genişləndirilmiş **Scouting** müşahidəsinin strukturlaşmış sayı ilə (canlı say = qeyd − itki).
- ⏳ Açıq (registrdə): offline sənəd № ardıcıllığı + concurrency (§10 Q10), loss qranulyarlığı (Q5), AKEA format (Q4), gələcək-tarixli plan (default bugün).
- **Növbəti:** §06 Materiallar & Anbar (3-state, take/consume, WAC).

## [2026-07-04] srs+workflow | §06 Materiallar & Anbar (çox-agentli verified)

- **§06 Materiallar & Anbar** ✅ draft ([[srs/06-materials-inventory]]): 3-state (sahədə işlək/anbarda/yararsız), **per-bağ anbar + per-bağ WAC hovuzu** (kassa ilə simmetrik), "əvvəlcə anbar" (yalnız alışlar, hazır-bağ istisnası), katalog+izləmə (cərgə/kvartal), WAC mexanikası (alış/istehlak/qayıtma formulları, ilk-alış hal), **durable(Sərmayə) vs istehlak(Məsrəf)** mexaniki ayrımı, take/consume ANBAR-invariantları (§05 sahə tərəfi ilə təkrarsız), derived ağac sətri, ting, 3 giriş yolu + double-count qoruması, yararsız **sinfə görə** waste routing, maliyyə routing, RBAC, ekran.
- **Owner qərarları (2 fork):** (1) **per-bağ anbar + WAC** (bağlararası PUL transferi ≠ material transferi); (2) **yararsız → itki/waste xərci** (WAC-dəyəri o bağ ledgeri, kassaya toxunmur).
- **Metod — ultracode workflow:** draft → 5 paralel adversarial verifikator (§01/§04/§05/scope-fidelity/gap-critic) → sintez. **10 ziddiyyət + 20 boşluq** tapıldı və düzəldildi. Ən kritik: yararsız routing material-sinfinə ayrıldı (Sərmayə capex heç vaxt mayaya girmir — §04 §1 qorundu); §12 bağlararası material transferi "KİLİDLİ"-dən "AÇIQ"-a endirildi (owner ayrıca təsdiq etməyib); ting maliyyə-sinfi ≠ stok-hərəkəti; §7 §05 ilə təkrar silindi; qty native-vahid (gram yalnız harvest).
- **§04 dəqiqləşdirmə:** §4 "Bağlararası köçürmə" → "Bağlararası **PUL** köçürməsi" (material transferi ilə literal ziddiyyət aradan qalxdı).
- ⏳ Açıq (registr #11–19): material transferi scope, waste maya-treatment (Məsrəf), Sərmayə write-off booking, trellis-normalar, struktur-redaktə→trellis, vahid konversiya, lot/batch/expiry/FEFO, reorder/min-stok, təmir-qayıtma.
- **Növbəti:** §07 Torpaq tenure (mülkiyyət/icarə/pai).
- **Sonrakı owner qərarı (həmin gün):** bağlararası MATERIAL transferi = **MVP-də YOX (deferred)** — 2 bağ fərqli kultura, pul transferi kilidli qalır, material lazım olsa alış/yararsız ilə. §06 §12 + index #11 həll olundu (registr #11–19 → #12–19 açıq qaldı).

## [2026-07-04] architect-review | Maliyyə modeli re-review (30-agent) — 19 tapıntı, 8 owner qərarı

- **Metod:** system-architect mode + ultracode workflow — 4 lens (deferral yan-təsirləri / ERP best-practice / waste stress-test / cross-bağ ops) → hər tapıntı adversarial refutasiya → 19/daha-çox təsdiqləndi (7 owner-fork + 12 fix).
- **Owner qərarları (2 tur AskUserQuestion):**
  1. **Org kassası** — 3-cü cost-object "Org/Mərkəz"; org xərcləri (mühasib maaşı, ofis) mayaya GİRMİR; ümumi mənfəət = Σbağ − org; allokasiya deferred.
  2. **Tək org bank + per-bağ nağd** — Köçürmə→bank, Nağd→bağ kassası; hard-cap hesab-səviyyəsində; dashboard nağd/bank breakdown.
  3. **Operator əmək = yalnız "veriləcək"** — "verildi" (kassa çıxışı) çevirməsi Menecer/Sahib/Mühasib təsdiqi (RBAC ziddiyyəti bağlandı).
  4. **Fiziki daşıma LOCK** — qeydiyyatsız, hər bağ ayrıca alır; əvvəlki "yararsız+alış" workaround QADAĞAN (ikiqat sayma — mənim səhvim idi, düzəldildi).
  5. **Sezon kilidi / lock-date = deferred** (retro-dəyişiklik riski qəbul edildi).
  6. **Beh/avans MVP-də** — iki-istiqamətli "avans" sətir tipi (gəlir/xərc deyil, partiya-offset; ixrac beh axını).
  7. **Aylıq stocktake minimum** (maker-checker/foto deferred) — sərf-fraud aşkarlayıcı nəzarət.
  8. **Pai = yalnız etiket** (maliyyə hesablanmır; §07 üçün).
- **Tətbiq edilən fix-lər:** disposal event (alış-trace WAC altında mümkünsüz — ADR-0009-a qaytarıldı) · sahədə-işlək→yararsız (used+returned+wasted=taken) · "köhnə qeyd"=opening-balance klassı + retro hard-cap (günlük balans ≥0) · nisyə FIFO bağ-scoped · təchizatçı "ödəniş ver" simmetrik (FIFO, aged payable, per-kassa) · kassa sayımı (adjustment event) · sahibkar mədaxili (equity IN, gəlir deyil) · aylıq maaş axını (bağ-səviyyə Məsrəf → Q12) · satış-olmayan IN (subsidiya) · ortaq Məsrəf iki qeydə bölünür · ghost-stok qorunması (retrospektiv əkmə işarəsi). Q12 genişləndi: waste + aylıq əmək + stocktake-fərqi maya-hopması.
- **Dəyişən fayllar:** [[srs/04-finance-maya]] (6 edit) · [[srs/06-materials-inventory]] (5 edit) · [[srs/05-field-work]] (2) · [[srs/02-roles-rbac]] (1) · [[srs/00-index]] (qərar bloku + Q12). Trellis-normalar qismən həll (mənbədə var idi — index #14 düzəldildi).
- **Növbəti:** §07 Tenure (workflow işləyir).

## [2026-07-04] srs+workflow | §07 Torpaq tenure yazıldı (workflow-verified)

- **§07 Tenure** ✅ draft ([[srs/07-tenure]], 11 bölmə): tenure per-KVARTAL (KvartalMeta, parcel/kadastr qatı MVP-də yox), 4 tip (Mülkiyyət default / İcarə / İcarə(pai) / Subicarə=biz kirayəçiyik), owner=party FK (Reyestr kontragent, event-spine party registry), icarə haqqı=Məsrəf→kvartal-hədəfli→çəki-payı maya, məbləğ default=leaseFee×derived ha (redaktə olunan, prorasiya yox), leasePay İllik/Rüblük (anker=başlama; avto-generasiya/due-date İZLƏNMİR — deferred), ödənilməmiş icarə=verəcək (sətir-əsaslı, FIFO), önödəmə=avans-offset (§04 §5 yeni mexanizm), <180gün/keçmiş banner + "İcarə bitir" hesabatı + lease register, müqavilə uzadılması=KvartalMeta redaktə+tarixçə (audit), Mülkiyyət/pai server validasiyaları.
- **Dedup fix (verifikator tapdı, §01 yeniləndi):** `leaseEnd` ≡ `bitmə` — merge qərarından qalan dublikat; kanonik = tək `bitmə` sahəsi; §01 §2 `owner?` da opsionallaşdı (Mülkiyyət=NULL).
- **Owner qərarları:** pai = YALNIZ ETİKET (maliyyə hesablanmır, əllə Məsrəf; leaseFee/leasePay pai-də gizli+server rədd) · **tək nümayəndə owner FK** (çox pay sahibi qeyd mətnində; M:N pai maliyyəsi ilə deferred).
- ⏳ Açıq (registr #20–25): avto-generasiya/xatırlatma, müqavilə-sahə override, pai tam modeli, lease_contracts entity + kadastr, Operator lease-maskalama, icarəyə-vermə.
- **Növbəti:** §03 Modul ekranları (12 modul — ən böyük bölmə).

## [2026-07-04] srs+workflow | §03 Modullar (12 ekran) yazıldı — 17-agent workflow

- **§03 Modullar** ✅ draft ([[srs/03-modules]], 71KB, 12 modul + ⏳ icmal): 12 paralel modul-drafter (hərəsi öz prototip wiki səhifəsi + aid SRS bölmələri + master CLAUDE.md mobile-first) → 4 verifikator (RBAC-matris uyğunluğu / scope+mobile / spine-dedup / açıq-sual yerləşimi) → sintez. 23 tapıntı (9 dublikat) → 15 unikal fix sintezdə tətbiq olundu (blocker: Org kassası hesab-kartı→cost-object görünüşü; sınıq linklər; 130≠125 wage nümunəsi; "köhnə qeyd" enum→flag; təsdiq queue kanonik yeri Kassa §9.6).
- **Prinsip:** §03 = ekran müqaviləsi; dərin qaydalar §04–§07-yə istinad, təkrar yox. Bugünkü 9 owner qərarı ekranlara inteqrasiya olundu (Kassa 4 tab + əmək-təsdiq queue; Anbar stocktake ekranı; Gəlir beh/avans; Dashboard nağd/bank breakdown + org sətri).
- **LINT rekonsiliasiyası (dərhal, soruşmadan — §02 matris üstün mənbə):** kassa sayımı = **Sahib/Mühasib** (§04 §4-üm səhv "Menecer/Sahib" yazmışdı); bağlararası PUL köçürməsi = **Sahib/Mühasib** (§06 §14 düzəldildi); org Nağd xərc = bağ nağd kassasından, **cost-object=Org** (Q1+Q2 cavablarının derivasiyası — bağ mənfəətinə düşmür).
- **Registr:** #24 genişləndi (lease + Reyestr party balans masking); **#26 yeni** — ixrac format spesifikasiyası (→§09).
- **Növbəti:** §08 Data integrity/audit → §09 Non-functional → §10 Persistence & API.

## [2026-07-04] srs-complete | §08+§09+§10 yazıldı — SRS 10/10 TAMAMLANDI

- **Son üç bölmə bir workflow-da** (3 paralel drafter → 3 verifikator: korpus-uyğunluq/ADR-sadiqlik/gap-critic → sintez; 19 tapıntı → 16 fix, 0 false-positive):
  - [[srs/08-integrity-audit]] — status lifecycle, dəyişməzlik matrisi, audit entry, DB-trigger immutability (ADR 0011), derived-balans, void kaskad, uyğunsuzluq siqnalları.
  - [[srs/09-non-functional]] — mobile-first (master CLAUDE kilidli), i18n AZ+EN, vahid/format (maya 4-onluq istisnası fix), təhlükəsizlik dəyərləri #2-yə ⏳ bağlandı (özbaşına kilidlənməsi verifikatorda tutuldu), ixrac CSV+Excel (#26 təklif), offline-ready, perf/backup/monitorinq (#27-30 architect-təklif).
  - [[srs/10-persistence-api]] — tam server-side, org-scoping, ADR 0011 §5 API konvensiyaları (types layı bərpa fix), köhnə 15-modul → kanonik 12+spine map (storage/product-intake çıxarıldı), PostGIS MVP sərhədi (ADR 0010: polygon UI yox, GeoJSON konvensiya), Q10 concurrency = optimistic locking + 409 STALE_UPDATE (⏳ təklif), sənəd № harmonizasiya (zəncir=client-UUID, №=display), #31 API paketi.
- **Registr:** #27–#32 yeni (hamısı architect-təklifli, owner təsdiqi gözləyir). Faza yeniləndi: **SRS yazılması bitdi** → qalan: registr bağlama + owner review + MVP-1 task bölgüsü.

## [2026-07-04] blockers-closed | 3 bloker owner qərarı — maya modeli 100% tamam

- **Q12 HƏLL:** kvartala hədəflənməyən bağ-səviyyə Məsrəf (aylıq əmək, waste itkisi, stocktake fərqi) → **bağın BÜTÜN sortlarına çəki-payı ilə** (per-sort maya tam xərci əks etdirir; org xərcləri xaric). §04 §2-yə qayda əlavə edildi.
- **#13 HƏLL:** sınıq Sərmayə materialı → **ayrıca "Sərmayə itkisi" sətri** (mənfəətə/mayaya toxunmur, capex tarixi cəm dəyişmir). §06 §11 + §03 №7 yeniləndi.
- **Q8 HƏLL:** sezon sərhədi dəyişəndə maya **avtomatik retroaktiv yenilənir** (derived fəlsəfə; sezon-kilidi deferred ilə tutarlı). §04 §2 + §07 §4 yeniləndi.
- Bütün çarpaz istinadlar (5 faylda) HƏLL işarəsi ilə yeniləndi. **Kod yazmağa bloker açıq sual QALMADI** — qalan registr maddələri deferred/xırda/architect-təklif təsdiqləridir.
- **Növbəti:** owner SRS review (bölmə-bölmə) → MVP-1 karpathy task bölgüsü.

## [2026-09-23] lint | claude_design_logic_view → vault (dizayn 08-05…09-23 + owner cavabları 09-23) → [[syntheses/lint-2026-09-23-design-view]]

- **Qeyd:** 2026-07-04 → 2026-09-22 arası iş (texniki hesabat 07-16/17, dizayn deltası 08-10, ADR 0012–0016, kod sessiyaları) bu log-a yazılmayıb — izi [[resume]], [[code-sessions/SESSION-STATE]] və `code-sessions/Sessions/`-dadır.
- **Mənbə:** `claude_design_logic_view/` (bütün .md; 21–23.09 HTML hesabatları mətn kimi; kanonik `agri FMS.dc.html` hədəfli grep) + [[code-sessions/OWNER-QERARLAR]] (09-23) + ADR 0012–0016 + [[CONVENTIONS]]. Prioritet: owner 09-23 > ADR/CONVENTIONS/SESSION-STATE > prototip (tarixli) > hesabat/SRS/sintezlər.
- **Silindi (1):** `texniki-hesabat/TAM-HESABAT-v0.1.md` — 07-17 avtomatik birləşmə, köhnəlmiş dublikat (backup-da var). `sources/`-dan link alan köhnəlmiş səhifələr silinmədi (linklər qırılardı) — banner + inline ⚡SRS-v3 ilə düzəldildi.
- **Yeniləndi:** [[texniki-hesabat/_konvensiya]] (⚡SRS-v3 prioriteti və delta bölməsi; Redis/RLS/tenant konteksti; Maliyyə 7 alt-tab; ⚡#12/#13 B8/B10; ⚡#35 status), bütün hesabat bölmələri və 03-modullar faylları, SRS (köhnəlib bannerləri), concepts/ (15), syntheses (project-overview + mvp-roadmap yenidən yazıldı; data-model-core → ER hub-a yönləndirildi; open-questions status xəritəsinə çevrildi; prd-vs-research statusları; design-delta §8), [[index]], [[resume]].
- **Əsas nəticələr:** sezon modeli `(bağ, məhsul)` + hektar payı + snapshot yox + cavan kvartal = Sərmayə; reyestrlər bağ-bağ (B5); auth dəyərləri (C1a/C1b/F2); Mühasib Reyestr hüquqları (D26①); yeni səthlər (davamiyyət, tara, partiya mayası, saxlama lotu, yanacaq, lisenziya, dövr kilidi, idxal/ixrac). **⚡#35 yenidən açıqdır** — dizaynda Sahib rolları Reyestr → «Sistem girişi & Rollar»-da dəyişə bilir (modul × görmür/baxır/tam + custom rol; 05.08, owner təsdiqi 11.08).
- **Açıq ziddiyyətlər və qorunan fayllarda düzəlişlər:** [[syntheses/lint-2026-09-23-design-view]] §3–§4.

## [2026-09-23] canon | owner cavabları (OWNER-QERARLAR) qorunan fayllara köçürüldü → [[ACIQ-SUALLAR]] (cavablananlar arxivə, 8 bənd «⏳ Dəqiqləşdirmə gözləyir» bölməsində), ADR 0001–0007/0009/0013/0015/0016 «Düzəliş 2026-09-23», [[code-sessions/OWNER-YOXLAMA]] B0 qismən

## [2026-09-24] schema | yaddaş qatları: [[NOW]] (SessionStart hook ilə avtomatik) + SESSION-STATE 451 → 220 sətir
- **Yeni:** [[NOW]] (≤3 KB cari vəziyyət; `Projects/agri/.claude/hooks/session-start.sh` NOW + ADR indeksi + OWNER-YOXLAMA açıq bəndlərini hər sessiyanın əvvəlində kontekstə çap edir) · [[code-sessions/KOD-QERARLARI]] (SESSION-STATE «Qərarlar» cədvəli, mətn dəyişmədən) · [[archive/AGENTS-2026-05-27]].
- **Qısaldıldı:** [[code-sessions/SESSION-STATE]] 46.5 KB → 19.5 KB — tarixçə, bitmiş cədvəllər, ALINMADI №20–45 tam mətni çıxarıldı (tam mətn [[code-sessions/Sessions/2026-09-24-1225]]-dədir), ALINMADI dərsləri qısa formada qaldı.
- **Yeniləndi:** [[resume]] və [[index]] başlığı (giriş nöqtəsi = NOW) · `Projects/agri/AGENTS.md` statussuz yazıldı · `session-state` skill (NOW.md + limit addımı).
- **Səbəb (ölçülüb):** köhnə AGENTS.md (27.05) alətsiz təzə sessiyaya 6 sualdan 4-də inamla səhv cavab verdirdi; alətlə 6/6 düz, amma $0.59–0.91; resume + SESSION-STATE = 36.4k token.
- **LINT tapıntısı (düzəldilmədi, kanon):** [[ACIQ-SUALLAR]] «⏳ Dəqiqləşdirmə gözləyir» və SESSION-STATE «Açıq suallar» OWNER-QERARLAR §8-in 24.09 bağlanmasından sonra sinxron deyil (⚡#35 Dəq 5 = a, P2 = 2FA yox).
- **Əlavə:** hook-a «Canlı yoxlama» (branch · HEAD · commit sayı · SESSION-STATE updated) + `AGENTS.md` qaydası: sual/oriyentasiya NOW-dan cavablanır, orijinal yalnız kod/kanon/mənbə tələbi və ya NOW-da olmayan fakt üçün açılır. Ölçü (6 sual, mənbəsiz): 7/5 addım $0.46/$0.33 → 1/1 addım $0.21/$0.23, 6/6 düz.

## [2026-09-24] lint | vault sağlamlıq yoxlaması → [[syntheses/lint-2026-09-24]]
- **Mexaniki:** dizayn qovluğundan kənarda qırıq linklər 6 → 0, orphan-lar 20 → 0, index-də olmayan səhifələr 40 → 0. Dizayn qovluğunda 6 qırıq link və 75 orphan qaldı: qovluq qorunan mənbədir, toxunulmadı.
- **Ziddiyyət:** OWNER-QERARLAR §8-in 09-24 bağlanması ~60 yerə sinxronlaşdırıldı (⚡#35, Dəq 1–8), D16 adları 3.01/3.02/3.15/3.17-də yeniləndi. Single-tenant, konfiqurasiyalı iyerarxiya və Fastify iddialarına (source/concept) LINT qeydi qoyuldu. ADR 0008/0009/0011/0013/0014/0016-ya inline düzəliş, backend-qa-ya «Düzəliş 2026-09-24» bölməsi yazıldı.
- **Açıq qaldı (`⚠ Çəlişki`):** bölgü alqoritmi (round-qalıq ≠ largest-remainder, 5÷8 → −2), «Olacaq pul»-da nisyənin iki dəfə sayılması, `farm_limit` detalı, Kvartal=`block` vs UI «Blok»=Seksiya.
- **Toxunulmadı:** `raw/`, `claude_design_logic_view/`, `CONVENTIONS.md` və `PLAN-D16.md` (canlı D16 sessiyası). Backup: scratchpad `agri-vault-backup-2026-09-24.tgz`.

## [2026-09-24] lint | owner cavabları + lüğət + maya → [[code-sessions/OWNER-QERARLAR]] §9, [[concepts/glossary]], [[concepts/maya]]
- **Owner qərarları:** Kvartal və Seksiya ayrı səviyyələrdir; «Blok» Seksiyanın, «Parsel» Kvartalın sinonimidir; seksiyaya bölmək məcburi deyil. Kod adları: `kvartal → parcel`, `seksiya → section`. Repo-da K-14.4 agri-19 sessiyası tərəfindən düzəldildi (`owner-0924`: `3b7d1c5`, `af2d3a6`; vault nüsxəsi bayt-bayt eynidir). `farm_limit`: limiti superadmin panelində dəyişir, başlanğıc 1 bağ, açar sistemi MVP-dən sonra.
- **Architect düzəlişləri:** bölgü əsl largest-remainder-dir, bərabərlikdə birinci sətir (3.00, 3.04, 3.06, 08, ADR-0009); Olacaq pul = kassa + alacaq (nisyə daxil) − verəcək (3.09, 3.14, 08); ADR-0009-da `≤ event` → `Σ = event`.
- **Yeni səhifələr:** [[concepts/glossary]] (~70 termin; kod adları ✅/🔶/📄/💡 ilə işarələnib) və [[concepts/maya]] (cari maya qaydaları + nümunə + golden testdən əvvəl bağlanmalı 5 boşluq).

## [2026-09-24] lint | kod `main`-ə birləşdi → canon sinxronu
- agri-19 `owner-0924` və `farms` branch-larını birləşdirib push etdi: `origin/main` = `37c8033`. Repo-da yoxlanıldı: `farms` cədvəli `main`-dədir və CONVENTIONS-in iki nüsxəsi bayt-bayt eynidir.
- «branch `farms`, merge gözləyir» qeydləri «`main`, `37c8033`» kimi yeniləndi: 3.02, 3.03 (×2), ACIQ-dakı D30/D27/farm_limit/U3 sətri, ACIQ C10.
- [[concepts/glossary]]: `farms` + `farm_status`, `organizations.farm_limit`, `user_farm_scopes` FK və `GET /v1/roles` ✅ işarəsinə keçdi.
- [[index]]: PLAN-owner-0924 və PLAN-D16 «tamamlanıb/birləşib» kimi işarələndi. Snapshot adlarının dəyişməsini (1426/1632/1737/1806/1816) index-də agri-19 özü düzəltdi.

## [2026-09-26] lint | CONVENTIONS.md ↔ repo → [[syntheses/lint-2026-09-26-conventions]]

- 0 qırıq link. 6 sübutlu düzəliş: K-08 transaction → `TenantTransactionService.run` (ADR-0014); K-10 `23503`; K-10.1 «7 kod 409»; K-07 `cache-keys.constant.ts`; K-02 ağacı (planlananlar «hələ yoxdur» işarəsi ilə saxlanıldı); K-14 `.config`/`.validation`.
- K-18-ə toxunulmadı (owner təsdiqi; md5 eyni). Repo faylı ↔ vault surəti `cmp` ilə eyni. Repo dəyişikliyi `sales`-də commit olunmayıb.
- Owner qərarı: DTO adlandırması, siyahıda olmayan suffikslər, canon sırası (3 fərqli mətn), modul qeydlərinin yeri.

## [2026-09-26] decision | LINT §3 owner cavabları → [[syntheses/lint-2026-09-26-conventions]] §3

- DTO: canon repo-ya uyğunlaşır · suffikslər: olduğu kimi · canon sırası: qayda canondan, fakt repo-dan · modul qeydləri: eyni faylda K-20.
- ⏸ İcra (T-1…T-3) başlanmayıb — owner əvvəl düzəlişlər verəcək. Sual 1-in rəqəmləri səhv idi, düzəldildi (`…RequestDTO` 59, `Create/Update` prefiks ilə).

## [2026-09-26] decision | kod üslubu (ILoyal nümunəsi) → [[code-sessions/OWNER-QERARLAR]] §26

- `TABLE_X` TS-də (K-14.2 rəddi ləğv), SQL literal qalır · relation: əvvəl bir entity-də ölç · controller: `ROUTES` + param sabitləri, UUID pipe sabiti; GET/`/v1` qalır · tiplər prefikssiz, `models/<x>/x.type.ts`-də; ümumi `Page<T>`.
- Ölçmə: 64× `422`, 81 route literal, 66 `@Param` literal, 39 tip repo/service fayllarında. İcra başlanmayıb.

## [2026-09-26] code | PLAN-style: canon + `land` pilotu + relation sınağı → [[code-sessions/PLAN-style]]

- Canon: DTO adları (K-14.1/K-02.2), canon sırası (CONVENTIONS:13 · agri-api/CLAUDE.md · AGENTS.md), K-20 Modul invariantları (sözbəsöz köçürmə, silinən söz 0), K-14.2 `TABLE_X`, K-14.8 literal→sabit, K-02.2 tip qaydası. K-18 md5 dəyişməyib. Vault surəti `cmp` ilə eyni.
- Kod (`style-constants`, commit yoxdur): `BASE_COLUMNS`, `land` `TABLE_X` + 3 entity, `ROUTES` / `UUID_PARAM_PIPE` / `OPENAPI_TAG` / `FARM_SCOPE` + 3 controller, tiplər `models/`-a, `Page<T>`, SQL status parametri; `plantings` 2 entity + relation. Gate: lint/typecheck 0, unit 312/312, inteqrasiya 2656/2657 (tək xəta = mühit).
- Yeni fayllar: [[code-sessions/OWNER-QERARLAR-2]] (§27 pilot, §28 relation), A32 → [[code-sessions/CAVAB-GOZLEYIR]] «1a». Ziddiyyət düzəldi: CAVAB-GOZLEYIR köçürmə hədəfi və SL-4 sırası.

## [2026-09-26] code | üslub bütün modullarda (owner §29) → [[code-sessions/PLAN-style]] D

- Owner: «tək land yox, bütün modullar o cür» + CAVAB-GOZLEYIR default-ları qəbul ([[code-sessions/OWNER-QERARLAR-2]] §29; açıq tək §23 Q1 frontend). A18–A32 bağlandı, A28 Q1 açıq.
- T-20 41 entity `TABLE_X` (TypeORM metadata `main` ilə eyni — fərq yalnız relation) · T-21 `openapi.json` (B3) · T-22 36 controller (`openapi:check` 0 diff) · T-23 39 tip → `models/`, `Page<T>` · T-24 SQL enum 42 → 0 parametr (plan 16/16 eyni). Hər addımda mutasiya qırmızı. Commit yoxdur.

## [2026-09-26] git | üslub `main`-də, `sales` rebase olundu → [[code-sessions/PLAN-style]] E

- Owner git icazəsi ilə: 6 commit (`0eb8f66`…`3714cbd`), hər aralıq commit typecheck 0; `main` fast-forward + push (`a83b203..3714cbd`). CI nəticəsi yoxlanmadı (`gh` yoxdur).
- `sales` `main` üzərinə rebase (konflikt yalnız SL-1 entity-sində) + `422496e` satış kodu üsluba + `c0d6d5a` `openapi.json`; 217/217, drift tam yaşıl. `sales` push olunmayıb. `style-constants` silindi.

## [2026-10-01] query | «bütün app-i architect kimi code review et» → filed: [[syntheses/code-review-2026-10-01]]

- `main` = `d2359f8`; baseline typecheck 0 · lint 0 · `yarn test` 0 = 327 unit + 2781 integration (integration 891 s).
- 6 read-only agent (tenancy/auth · pul · konkurentlik · sxem/RLS · memarlıq · işlək mühit) + semgrep · gitleaks · dependency-cruiser · `yarn npm audit` (owner icazəsi). Əsas tapıntılar əl ilə yoxlanıb (✔ işarəsi).
- Nəticə: tenant sızması yoxdur; 6 High (CI vaxtı, isolation spec 49%, hovuz/timeout, login bcrypt tx-də, API-də migrator parolu, `.env.example` sirləri), 17 Medium; 9 ADR/CONVENTIONS ziddiyyəti owner-ə. Kod dəyişikliyi yoxdur.

## [2026-10-01] code | review düzəlişləri Dalğa 1–2 → [[code-sessions/PLAN-review-fixes]], branch `review-fixes`

- Owner cavabları [[code-sessions/OWNER-QERARLAR-2]] §31 (10 sual). RF-01…RF-28 + 2 yan düzəliş = 30 commit (`25a29cd`…`8096114`), push/merge yox.
- Son yoxlama: typecheck 0 · lint 0 · `yarn test` 0 = 363 unit + 2830 integration (314 s; əvvəl 891 s) · `openapi.json` sinxron · 75 migration geri-irəli.
- Kanon dəyişiklikləri: CONVENTIONS K-06 · K-09.1 · K-10 (16 kod, `UNAVAILABLE`) · K-19.3 · K-20.1 · K-20.2; 3.00 §3.0.2 + §3.0.5 · 3.06 q.6 · 3.09 · 04:186 · 05 §5.1.2 · ADR-0012 «Düzəliş 2026-10-01». Kod qərarları: [[code-sessions/KOD-QERARLARI]] «Review düzəlişləri».
- Snapshot: [[code-sessions/Sessions/2026-10-01-2023]]. Növbəti: Dalğa 3 (RF-29…RF-35).

## [2026-10-10] plan | R-52 dövr kilidi — spec + plan (kod yoxdur) → 5 səhifə

- [[texniki-hesabat/03-modullar/3.16-cross-cutting]] §3.16.10 yeni: `farm_settings.lock_date`, `PUT /v1/farm-settings/lock-date` (yalnız Sahib), 423 `LOCKED` `rule: R-52`, 29 qorunan yol (repo `0c0eb6c`, file:line), kilid sırasının yeni başı, qərar reyestri R52-D1…D20, 10 ziddiyyət; :131, :147, entity sətri, endpoint sayı — ⏳ silindi.
- 3.07:247, 3.08:189, 3.09:154 — «xəta kodu ⏳» → §3.16.10.
- [[code-sessions/PLAN-mvp2]] «R-52 — dövr kilidi (plan)» W6-dan əvvəl: golden, R52.1–R52.12 (+3b/3c şərti), owner sualları Q1–Q4 (bağlar · gec qiymət · köhnə plan · yarımçıq işlər).

## [2026-10-10] ingest | WareTrack X postu + video → 2 səhifə (+ index)

- [[sources/2026-10-10-waretrack-strategy-game-ui]]: post/cavablar fxtwitter ilə (x.com 402), video 73 kadr 1 fps + 21 s 4 fps; müəllif təsdiqi: React + R3F, «just Opus», data simulyasiya.
- [[syntheses/game-like-orchard-map-plan]] (draft): domen xəritəsi bağ → kvartal → cərgə → ağac, F0–F3, ⚠ ziddiyyət ADR-0010 («xəritə UI sonrakı feature») və OWNER-QERARLAR-2 §33 (frontend dizayndan sonra); 4 owner sualı.

## [2026-10-10] decision | R-52 sırası və W6 sualları → [[code-sessions/OWNER-QERARLAR-2]] §40, §41

- §40: R-52 W6-dan əvvəl (§34 Q10 təsdiqi); təchizatçı borcu xəbərdarlığı MA- + YN- nisyə alışlarına; «gördüm/gizlət» yox; doza pəncərəsi = norma-altı pəncərəsi.
- §41: hər bağın öz kilid tarixi + «hamısına eyni»; bağlı ayda gec qiymət yox (aç → yaz → bağla); PENDING planın ləğvi EXEMPT; kilid qoyanda açıq işlərin sayı.

## [2026-10-12] code | R-52 dövr kilidi `main`-də — merge `f1f6e9a` → [[texniki-hesabat/03-modullar/3.16-cross-cutting]] §3.16.10

- `r52-period-lock` ff-merge 2026-10-12 (`0c0eb6c..f1f6e9a`, 41 commit — `git rev-list --count`): `farm_settings.lock_date`, `PUT /v1/farm-settings/lock-date`, qorunan yazılarda 423 `LOCKED` `rule: R-52`, ədalətli advisory dövr kilidi (`de9c2c5`, LOW-3), UUID kiçik hərf qlobal (security HIGH düzəlişi).
- Review: code xhigh + security → düzəlişlər → delta review; icra qeydləri və ölçmələr 3.16 §3.16.10.11, qərarlar [[code-sessions/KOD-QERARLARI]] (2026-10-11 bəndləri). Snapshot: [[code-sessions/Sessions/2026-10-12-1814]].

## [2026-10-13] code | W6a xəbərdarlıqlar `main`-də — merge `6811724` → [[texniki-hesabat/03-modullar/3.13-alerts]] §3.13.10

- `w6a-alerts` ff-merge 2026-10-13 (`f1f6e9a..6811724`, 31 commit): `GET /v1/alerts` + `/summary`, 23 kodluq kataloq, hər ailə sahib modulun SQL-ində, `farm_settings.lease_warn_days`; cədvəl və cache yoxdur.
- Review: code xhigh + security high, sonra delta high/medium — crit/high/med yox, low/nit düzəldi. Owner §42: yüklü hostda K-19 ehtiyat tavanı keçmir — merge, spec sərt qalır. Plan/nəticə: [[code-sessions/PLAN-mvp2]] «W6a».

## [2026-10-14] code | W6b dashboard `main`-də — merge `62ba099` → [[texniki-hesabat/03-modullar/3.14-dashboard]] §3.14.10

- `w6b-dashboard` ff-merge 2026-10-14 (`6811724..62ba099`, 17 commit): 5 GET (`summary`, `monthly-chart`, `season-yield`, `signals`, `recent-operations`), hər rəqəm sahib modulun ixrac etdiyi metoddan; review M2 — zolaq yalnız 3 ailəni SQL hissələri ilə oxuyur (`signals.all` p95 247–308 → 112–143 ms).
- Owner §43: Db3 Baxış davamiyyət kartını görmür (matris) · Db1 `all` bir tarix. Owner §44: yüklü hostda `alerts-cost` büdcəni keçdi → serverə (A2) qədər gözlə, büdcə sakit hostda ödənir. MVP-2 W0–W6 bitdi. Snapshot: [[code-sessions/Sessions/2026-10-14-1309]].

## [2026-10-19] decision | məhsul adı Shoomla → [[code-sessions/OWNER-QERARLAR-2]] §45

- Owner: məhsul **Shoomla** adı ilə çıxır; K-17 «`agri-api` müvəqqəti texniki ad» bağlandı (brend §39-da 2026-10-10 qəti seçilmişdi).

## [2026-10-19] code | Shoomla adı kodda — merge `f0acb73`

- `rename-shoomla` ff-merge 2026-10-19 (`62ba099..f0acb73`, 8 commit): compose/konteyner/volume `shoomla-…`, DB `shoomla`/`shoomla_test`, rollar `shoomla_app`/`shoomla_migrator`, paket `shoomla-api`, e-poçt mətnləri, OpenAPI «Shoomla FMS API», JWT auditoriyaları `shoomla/…`, metadata `shoomla:…`, CONVENTIONS K-17. Tətbiq olunmuş migration-lar, qovluq adları, vault və tarixi qeydlər `agri` qalır (§45).

## [2026-10-19] code | migration-lar hər biri öz transaction-ında — merge `df6364b` (55P04)

- Boş bazada `yarn migration:run` və CI roundtrip `CreateFarmMonthTotals1790384900000`-da düşürdü: `unsafe use of new value "INCOME" of enum type fin_event_kind` (**55P04**) — `AddSales` `ALTER TYPE … ADD VALUE`, `farm_month_totals` eyni transaction-da həmin dəyəri oxuyur; CI `aaba7ec`-dən qırmızı idi.
- Düzəliş: `database.config.ts` `migrationsTransactionMode: 'each'` (app, CLI, roundtrip, globalSetup bir factory) → boş bazada roundtrip 125 migration geri-irəli; `'all'` mutasiyası yenə 55P04. Ətraflı: [[code-sessions/SESSION-STATE]] ALINMADI №107.

## [2026-10-19] decision | vault audit-dən sonra → [[code-sessions/OWNER-QERARLAR-2]] §46

- A4 frontend: **birlikdə** (frontend developer əsas ekranlar, Claude ayrı modullar + testlər) · qeydi olan kvartal/əkmə yalnız arxivlənir · hər bağa bank hesabı (kassa ayrı) · növbəti dalğa deploy-a hazırlıq.

## [2026-10-20] lint | vault təmizliyi (5 hissəli read-only audit 2026-10-19-un icrası) → ~50 səhifə

- Köhnə merge statusları repo `git reflog` merge-ləri ilə düzəldi (spec 3.03–3.16 «Kodda», PLAN-lar, CAVAB-GOZLEYIR, mvp-roadmap, index, 07); cavablanmış ⏳-lar bağlandı (§12, §30, §34, §36, §41); ziddiyyətlər (ADR-0009 valyuta/`payment_application`/Ziyan, ADR-0016 SECURITY DEFINER sayı, `farm_settings`, `lease_warn_days`, glossary adları, 3.17 kod adları) repo/owner qərarı ilə düzəldi — köhnə mətn ~~üstündən xətt~~ ilə qalır.
- Brend Shoomla (§39/§45), frontend A4 (§46) uyğunlaşdırıldı; qırıq link `Sessions/2026-10-10--1036` 5 faylda düzəldi; boş `Untitled.canvas` silindi; [[code-sessions/OWNER-YOXLAMA]] «Açıq qərarlar» əlavə olundu.

## [2026-11-03] lint | claude_design_logic_view (09-23 → 11-03) → vault · owner §48 → [[code-sessions/DIZAYN-UYGUNSUZLUQLAR-2026-11-03]]

- **Mexaniki yoxlama (skript, `raw/` və dizayn `uploads/` xaric):** qırıq `[[link]]` — 0 (52 namizədin hamısı `raw/`-dakı mövcud fayllardır); yetim səhifə — 0 (yalnız dizayn `hesabat/` sənədləri link almır, onlar mənbədir və index-də qovluq kimi göstərilib); index-də olmayan səhifə — `code-sessions/PLAN-deploy` → əlavə olundu.
- **Dizayn deltası (3 paralel read-only analiz, əsas iddialar mənbə ilə yoxlanıb):** dizayn wiki log-unda 09-23-dən sonra 320 yazı var + yeni hesabatlar (Backend vault analizi 10-17, Suvarma qəbul meyarları 10-19, Super Admin planı 10-28). Nəticə: 30 ziddiyyət (Z) + 16 dizayn qərarı backend-də yoxdur (Y). Owner qaydası §48: **kod və vault qalır**, hər bənd owner yoxlamasına → [[code-sessions/DIZAYN-UYGUNSUZLUQLAR-2026-11-03]]. 18 spec/ADR/concept faylının başına işarə qoyuldu.
- **Düzəlişlər:** vault daxili ziddiyyət 3.14 «yığımsız sezon → avto Ziyan» ↔ ADR-0009/§34 Q5 c — 3.14 kodla uyğunlaşdı (~~üstündən xətt~~); tamamlanma şərti (owner 09-24) [[resume]] + [[syntheses/mvp-roadmap]]-ə; yeni kavram səhifələri [[concepts/tara]], [[concepts/phi-ve-gozleme-muddetleri]], [[concepts/dovr-kilidi]], [[concepts/gonderme-ve-saxlama-lotu]]; brend qovluğu index-də; OWNER-YOXLAMA, CAVAB-GOZLEYIR, OWNER-QERARLAR-2 §48.
- **Silindi (owner icazəsi ilə):** `claude_design_logic_view/uploads/agri/` — vault-un 2026-10-14 tarixli nüsxəsi (229 MB, 898 .md). Eyni adlı səhifələr (NOW, index, CLAUDE) linkləri və axtarışı qarışdırırdı; dizayn sənədlərində yalnız mətn kimi adı çəkilir. Backup: `~/Documents/Obsidian/.backups/agri-design-uploads-agri-snapshot-2026-10-14.tar.gz` + `agri-vault-2026-11-03-prelint.tar.gz`.
- **Toxunulmadı:** `raw/`, dizayn qovluğunun qalan hissəsi, kod.

## [2026-11-04] lint | DIZAYN-UYGUNSUZLUQLAR sadə dildə yenidən yazıldı (hər sualda nümunə + a=kod / b=dizayn); Z-07 tara mənbələrlə araşdırıldı (IAS 16/2, IFRIC AP4A, taxes.gov.az); Z-15 «son ödəmə tarixi» kimi düzəldildi

## [2026-11-04] query | owner sualları sadə dildə yeni səhifəyə → filed: code-sessions/SUALLAR-2026-11-04.md (köhnə səhifə Obsidian buferi ilə iki dəfə üstələndi); prototip datası agri-data-2026-11-03.json oxundu (46 kvartaldan 41-i QA/test) — Z-09, Z-14, Z-26 tövsiyələrinə təsir etdi
