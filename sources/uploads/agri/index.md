---
title: index
updated: 2026-11-03
---

# agri vault — kataloq

> Bu fayl bütün wiki səhifələrinin kataloqudur. Hər ingest/LINT-də güncəllənir.
> Bax: [[CLAUDE]] (şema).
>
> ▶️ **HARDA QALMIŞIQ? [[NOW]]** (≤3 KB, hər sessiyada hook ilə avtomatik yüklənir) → kod işləyirsənsə [[code-sessions/SESSION-STATE]], layihə fazası [[resume]]. Son owner cavabları: [[code-sessions/OWNER-QERARLAR-2]] §46 (2026-10-19; §1–§26 arxivi [[code-sessions/OWNER-QERARLAR]]). Məhsulun adı **Shoomla** (§39, §45); ilk müştəri — Şamaxıda hazır bağ, məhsul hazır olandan sonra ödənişsiz pilot (§39). Repo `main` = `df6364b` (2026-10-19). Son LINT: dizayn sinxronu 2026-11-03 ([[log]], [[code-sessions/DIZAYN-UYGUNSUZLUQLAR-2026-11-03]]) · vault təmizliyi 2026-10-20 · [[syntheses/lint-2026-09-26-conventions]] (CONVENTIONS ↔ repo; əvvəlki: [[syntheses/lint-2026-09-24]], [[syntheses/lint-2026-09-23-design-view]]).

## Statistika (2026-09-24)

- Mənbələr (sources): 75 · Varlıqlar (entities): 2 · Kavramlar (concepts): 21 (+4 LINT 2026-11-03)
- Qərarlar (decisions): 18 (ADR 0000–0016 + 2026-07-03 Q&A)
- Sentezlər (syntheses): 14 fayl (design-delta 4 alt-faylı və 2026-09-23 + 2026-09-24 + 2026-09-26 LINT daxil)
- Texniki hesabat: 9 bölmə + 18 modul faylı + `_konvensiya` · SRS: 12 (köhnəlib)
- Dizayn/prototip mənbəyi: `claude_design_logic_view/` (toxunulmaz mənbə)

---

> ⚡ **Performans borcları (K-19):** [[code-sessions/PERFORMANS-BORCLARI]] — optimizasiya sualında bura bax.

## 🚀 Hardan başlayım?

| Sual | Səhifə |
|---|---|
| Layihə nədir, ümumi mənzərə (2026-09-23) | [[syntheses/project-overview]] |
| Harda qalmışıq — layihə fazası | [[resume]] |
| Kod sessiyasının vəziyyəti | [[code-sessions/SESSION-STATE]] · owner yoxlama siyahısı [[code-sessions/OWNER-YOXLAMA]] |
| Owner-in son qərarları (cavab vərəqi) | [[code-sessions/OWNER-QERARLAR-2]] (§27-dən; §1–§26 arxivi [[code-sessions/OWNER-QERARLAR]]) · cavab səhifəsi [[code-sessions/CAVAB-GOZLEYIR]] |
| Açıq suallar (canlı növbə) | [[ACIQ-SUALLAR]] · tarixi May–İyun registri: [[syntheses/open-questions]] |
| Kod qaydaları | [[CONVENTIONS]] |
| **Backend spec (kanon)** | [[texniki-hesabat/00-uz-mundericat]] · arbitraj/kanon faktlar: [[texniki-hesabat/_konvensiya]] |
| Rollar və icazələr | [[texniki-hesabat/04-rollar-rbac]] (⚡#35 bağlandı 2026-09-24: Dəq 5 = a — MVP-1-də kodda default-lar, Sahibin dəyişdirməsi MVP-1-dən sonra · [[code-sessions/OWNER-QERARLAR]] §8) |
| MVP-də nə var, sıra | [[syntheses/mvp-roadmap]] (MVP-1 = 7 modul) · MVP-1 backend audit-i [[syntheses/mvp1-backend-audit-2026-09-30]] · arxitektura code review [[syntheses/code-review-2026-10-01]] → düzəliş planı [[code-sessions/PLAN-review-fixes]] (Dalğa 1–3 bitdi, `main`-də; ~~branch `review-fixes`~~) · MVP-2 planı [[code-sessions/PLAN-mvp2]] (W0–W6 ✅ `main` `62ba099`, 2026-10-14; LINT 2026-10-20) |
| Data modeli | [[texniki-hesabat/03-modullar/3.17-er-hub]] · terminlər və kod adları: [[concepts/glossary]] · maya: [[concepts/maya]] |
| Prototip ↔ spec deltaları | [[syntheses/demo-vs-srs-2026-07-16]] → [[syntheses/design-delta-2026-08-10/00-MASTER]] (§8 = 09-23 statusu) → [[syntheses/lint-2026-09-23-design-view]] |
| Hansı qərarlar verilib (ADR) | aşağıda «Decisions» |
| PRD ilə araşdırma arasında ziddiyyət (May, statuslu) | [[syntheses/prd-vs-research-contradictions]] |
| İlk müştəri / pilot · məhsul adı | Şamaxıda hazır bağ — məhsul hazır olandan sonra ödənişsiz pilot · ad **Shoomla** ([[code-sessions/OWNER-QERARLAR-2]] §39, §45) |
| Rəqiblər | [[syntheses/softfarm-competitor-analysis]] · [[entities/orgs/softfarm]] · [[entities/orgs/litefarm]] · Agromanager (prototip araşdırması: `claude_design_logic_view/wiki/research/`) |
| Maliyyə referansları (gələcək tam mühasibat üçün) | [[concepts/accounting-vs-operational-finance]] · [[concepts/chart-of-accounts]] · [[concepts/odoo-accounting-model]] · [[concepts/odoo-accounting-workflow]] · [[concepts/financial-ratios]] |

---

## Canlı iş sənədləri (kök + `code-sessions/`)

| Səhifə | Mövzu |
|---|---|
| [[NOW]] | Cari vəziyyət (≤3 KB): faza, növbəti işlər, tez-tez səhv salınan faktlar — hook ilə avtomatik yüklənir |
| [[resume]] | Layihə fazası, MVP-1 kəsiyi, dizayn tarixçəsi |
| [[ACIQ-SUALLAR]] | Owner qərar növbəsi (təcililik sırası ilə) |
| [[CONVENTIONS]] | Kod konvensiyaları K-01…K-19 |
| [[code-sessions/SESSION-STATE]] | Kod sessiyası vəziyyəti (branch, gate-lər, ALINMADI siyahısı) |
| [[code-sessions/KOD-QERARLARI]] | Kod sessiyalarının qərarları: qərar · səbəb · rədd edilən alternativ |
| [[code-sessions/OWNER-QERARLAR]] | Owner cavab vərəqi §1–§26 (2026-09-23…26) — arxiv, bölmə-bölmə oxunur |
| [[code-sessions/OWNER-QERARLAR-2]] | Owner qərarları §27-dən (2026-09-26): kod üslubu pilotu, relation sınağı |
| [[code-sessions/W4-SUALLAR]] | MVP-2 W4 (aylıq maaş MW- + maya / mövsüm bağlama): 13 owner sualı (5 bloklayan), soruşulmayanlar mənbə ilə, ziddiyyətlər, plan qaralaması (2026-10-06) |
| [[code-sessions/PLAN-style]] | Canon + literal→sabit (`TABLE_X`, `ROUTES`, tiplər, SQL enum parametri) — bütün modullarda bitdi (2026-09-26, ~~branch `style-constants`, commit yoxdur~~ → ✅ `main` `3714cbd`); relation sınağı; «Nəticə» cədvəli |
| [[code-sessions/OWNER-YOXLAMA]] | Owner-in baxacağı/qərar verəcəyi işlər |
| [[code-sessions/SUALLAR-2026-11-04]] | **Owner cavab səhifəsi (sadə dil):** 30 sual (a = indiki, b = dizayn) + 16 yeni funksiya; texniki detal sətir aşağıda |
| [[code-sessions/DIZAYN-UYGUNSUZLUQLAR-2026-11-03]] | **Owner yoxlaması:** dizayn (09-23…11-03) ↔ vault/kod — 30 ziddiyyət (Z) + 16 yeni dizayn qərarı (Y), hər birində «Cavabın:»; qayda §48 (kod qalır) |
| [[code-sessions/PLAN-deploy]] | Deploy-a hazırlıq (branch `deploy-readiness`, 2026-10-20-dən, aktiv): §46/§47 — Claude repoda yazır və lokal test edir, server/DNS/sirlər owner-dədir; runbook `agri-api/docs/runbook.md` |
| [[code-sessions/PLAN-superadmin]] · [[code-sessions/PLAN-B21]] · [[code-sessions/PLAN-ad-trim]] · [[code-sessions/PLAN-owner-0923]] | Tamamlanmış kod planları (09-22 … 09-24) |
| [[code-sessions/PLAN-farms]] | Tamamlanmış kod planı (2026-09-24, `main`-də): `farms` cədvəli, `farm_limit`, D27/D30, U3 |
| [[code-sessions/PLAN-registry]] | Faza R — bitdi (2026-09-24, `main`-də, A12 push 2026-09-25): 9 bağ-bağ kataloq, seed, R-33 silmə, 8 RBAC subyekti; «Nəticə» + 3.10 sinxron siyahısı |
| [[code-sessions/PLAN-p6]] | P6 — bitdi (2026-09-25, ~~branch `p6`, merge A13 gözləyir~~ → ✅ `main` `4d8efbb`): superadmin org-giriş tokeni ilə müştəri org-una OWNER kimi daxil olur, yazılar `PLATFORM`; variantlar, premortem, «Nəticə» |
| [[code-sessions/PLAN-owner-0924]] | Tamamlanmış kod planı (2026-09-24, `main`-də): parol qaydası (Dəq 3), superadmin `.env` bootstrap, login audit, `GET /v1/roles` |
| [[code-sessions/PLAN-D16]] | D16 statik adlar ingiliscə — bitdi, `main`-ə birləşib və push olunub (2026-09-24) |
| [[code-sessions/PLAN-land]] | Həftə 4 `land` — bitdi (2026-09-25, `main`-də, A14 push): kvartal (`parcel`), göl (`lake`), həndəsə SQL funksiyaları, bağ cəmləri; «Nəticə» cədvəli |
| [[code-sessions/PLAN-plantings]] | Həftə 5 `plantings` — bitdi (2026-09-25, `main`-də — A15 push `fa9b15a`): əkmə CRUD, R-15 + carve, itki bölgüsü, yenidən əkin, impact-gate 423, standart ömür, sezonlar; «Nəticə» cədvəli |
| [[code-sessions/PLAN-materials]] · [[code-sessions/PLAN-field-work]] · [[code-sessions/PLAN-finance]] · [[code-sessions/PLAN-import]] · [[code-sessions/PLAN-closeout]] · [[code-sessions/PLAN-accounts]] · [[code-sessions/PLAN-sales]] · [[code-sessions/CAVAB-GOZLEYIR]] (owner-in cavab vərəqi) | Həftə 6 `materials` — bitdi (2026-09-25, ~~branch `materials`, 16 commit, merge/push A17 gözləyir~~ → ✅ `main` `0747659`; «Nəticə» cədvəli): kataloq + 7 sistem materialı + litr, alış `MA-` + ləğv, partiya + append-only ledger, FIFO, toplu qiymət, yararsız, tək-addım sayım, «yeni əkin»də ting; M-1…M-16 |
| [[log]] | Zaman damğalı olay qeydi (ingest / query / lint, append-only) |
| `code-sessions/Sessions/` | Sessiya arxivi — SESSION-STATE snapshot-ları: [[code-sessions/Sessions/2026-08-17-1359\|08-17 13:59]] · [[code-sessions/Sessions/2026-08-17-1445\|14:45]] · [[code-sessions/Sessions/2026-08-17-1620\|16:20]] · [[code-sessions/Sessions/2026-08-17-1805\|18:05]] · [[code-sessions/Sessions/2026-08-17-1930\|19:30]] · [[code-sessions/Sessions/2026-08-17-1945\|19:45]] · [[code-sessions/Sessions/2026-08-18-1145\|08-18 11:45]] · [[code-sessions/Sessions/2026-08-18-1320\|13:20]] · [[code-sessions/Sessions/2026-08-18-1605\|16:05]] · [[code-sessions/Sessions/2026-08-18-1740\|17:40]] · [[code-sessions/Sessions/2026-08-19-0940\|08-19 09:40]] · [[code-sessions/Sessions/2026-08-19-1620\|16:20]] · [[code-sessions/Sessions/2026-08-19-1705\|17:05]] · [[code-sessions/Sessions/2026-08-19-1810\|18:10]] · [[code-sessions/Sessions/2026-08-19-1840\|18:40]] · [[code-sessions/Sessions/2026-09-22-1603\|09-22 16:03]] · [[code-sessions/Sessions/2026-09-22-1840\|18:40]] · [[code-sessions/Sessions/2026-09-23-2134\|09-23 21:34]] · [[code-sessions/Sessions/2026-09-24-1142\|09-24 11:42]] · [[code-sessions/Sessions/2026-09-24-1225\|12:25]] · [[code-sessions/Sessions/2026-09-24-1425\|14:25]] · [[code-sessions/Sessions/2026-09-24-1426\|14:26]] · [[code-sessions/Sessions/2026-09-24-1632\|16:32]] · [[code-sessions/Sessions/2026-09-24-1737\|17:37]] · [[code-sessions/Sessions/2026-09-24-1806\|18:06]] · [[code-sessions/Sessions/2026-09-24-1816\|18:16]] · [[code-sessions/Sessions/2026-09-24-2154\|21:54]] · [[code-sessions/Sessions/2026-09-25-0114\|09-25 01:14]] · [[code-sessions/Sessions/2026-09-25-0258\|02:58]] · [[code-sessions/Sessions/2026-09-25-1313\|13:13]] · [[code-sessions/Sessions/2026-09-25-1318\|13:18]] · [[code-sessions/Sessions/2026-09-25-1340\|13:40]] · [[code-sessions/Sessions/2026-09-25-1633\|16:33]] · [[code-sessions/Sessions/2026-09-25-1711\|17:11]] · [[code-sessions/Sessions/2026-09-25-2011\|20:11]] · [[code-sessions/Sessions/2026-09-26-0335\|09-26 03:35]] · [[code-sessions/Sessions/2026-09-26-0515\|05:15]] · [[code-sessions/Sessions/2026-09-26-0639\|06:39]] · [[code-sessions/Sessions/2026-09-26-0837\|08:37]] · [[code-sessions/Sessions/2026-09-26-0919\|09:19]] · [[code-sessions/Sessions/2026-09-30-1726\|09-30 17:26]] · [[code-sessions/Sessions/2026-09-30-1952\|19:52]] · [[code-sessions/Sessions/2026-09-30-2032\|20:32]] · [[code-sessions/Sessions/2026-10-01-2023\|10-01 20:23]] · [[code-sessions/Sessions/2026-10-02-1531\|10-02 15:31]] · [[code-sessions/Sessions/2026-10-02-1550\|15:50]] · [[code-sessions/Sessions/2026-10-02-1901\|19:01]] · [[code-sessions/Sessions/2026-10-02-1925\|19:25]] · [[code-sessions/Sessions/2026-10-05-1921\|10-05 19:21]] · [[code-sessions/Sessions/2026-10-06-2027\|10-06 20:27]] · [[code-sessions/Sessions/2026-10-07-1552\|10-07 15:52]] · [[code-sessions/Sessions/2026-10-07-1814\|18:14]] · [[code-sessions/Sessions/2026-10-08-1948\|10-08 19:48]] · [[code-sessions/Sessions/2026-10-10-1036\|10-10 10:36]] · [[code-sessions/Sessions/2026-10-10-1411\|14:11]] · [[code-sessions/Sessions/2026-10-11-1821\|10-11 18:21]] · [[code-sessions/Sessions/2026-10-12-1814\|10-12 18:14]] · [[code-sessions/Sessions/2026-10-14-1309\|10-14 13:09]] |

## Texniki hesabat (`texniki-hesabat/`) — backend spec, kanon

| Səhifə | Mövzu |
|---|---|
| [[texniki-hesabat/_konvensiya]] | Arbitraj çərçivəsi + kanonik faktlar (⚡SRS-v2, ⚡SRS-v3) — **əvvəl bunu oxu** |
| [[texniki-hesabat/00-uz-mundericat]] | Üz, mündəricat, status |
| [[texniki-hesabat/01-layihe-ozeti]] · [[texniki-hesabat/02-texniki-memarliq]] | Özət · memarlıq |
| [[texniki-hesabat/03-modullar/3.00-evrensel-qaydalar]] … [[texniki-hesabat/03-modullar/3.17-er-hub]] | 15 backend modulu + cross-cutting + ER hub: [[texniki-hesabat/03-modullar/3.01-auth\|3.01 auth]] · [[texniki-hesabat/03-modullar/3.02-users\|3.02 users]] · [[texniki-hesabat/03-modullar/3.03-land\|3.03 land]] · [[texniki-hesabat/03-modullar/3.04-tenure\|3.04 tenure]] · [[texniki-hesabat/03-modullar/3.05-plantings\|3.05 plantings]] · [[texniki-hesabat/03-modullar/3.06-field-work\|3.06 field-work]] · [[texniki-hesabat/03-modullar/3.07-materials\|3.07 materials]] · [[texniki-hesabat/03-modullar/3.08-finance\|3.08 finance]] · [[texniki-hesabat/03-modullar/3.09-accounts\|3.09 accounts]] · [[texniki-hesabat/03-modullar/3.10-registry\|3.10 registry]] · [[texniki-hesabat/03-modullar/3.11-agronomy\|3.11 agronomy]] · [[texniki-hesabat/03-modullar/3.12-machinery\|3.12 machinery]] · [[texniki-hesabat/03-modullar/3.13-alerts\|3.13 alerts]] · [[texniki-hesabat/03-modullar/3.14-dashboard\|3.14 dashboard]] · [[texniki-hesabat/03-modullar/3.15-audit\|3.15 audit]] · [[texniki-hesabat/03-modullar/3.16-cross-cutting\|3.16 cross-cutting]] |
| [[texniki-hesabat/04-rollar-rbac]] · [[texniki-hesabat/05-tehlukesizlik-uygunluq]] · [[texniki-hesabat/06-inteqrasiyalar]] | Rollar · təhlükəsizlik · inteqrasiyalar |
| [[texniki-hesabat/07-layihe-teqvimi]] · [[texniki-hesabat/08-inkisaf-prosesi]] | Təqvim (MVP-1-ə görə yenidən sıralanmalı) · proses |

## SRS (`srs/`) — ⚠ köhnəlib (2026-07-04 snapshot; kanon texniki hesabatdır)

[[srs/00-index]] · [[srs/01-domain-model]] · [[srs/02-roles-rbac]] · [[srs/03-modules]] · [[srs/04-finance-maya]] · [[srs/05-field-work]] · [[srs/06-materials-inventory]] · [[srs/07-tenure]] · [[srs/08-integrity-audit]] · [[srs/09-non-functional]] · [[srs/10-persistence-api]] · [[srs/registry-evidence-2026-07-04]]

---

## Sources (`sources/`)

Hər raw kaynak üçün özet səhifəsi.

| Səhifə | Növ | Tarix |
|---|---|---|
| [[sources/2026-05-18-fm-architecture-research]] | LLM araşdırma çıxışı | 2026-05-18 |
| [[sources/2026-05-18-fms-prd-techspec]] | PRD + TechSpec | 2026-05-18 |
| [[sources/2026-05-18-session-vault-bootstrap]] | Söhbət (vault qurulması) | 2026-05-18 |
| [[sources/2026-05-18-session-prd-review]] | Söhbət (PRD review, scope+tech qərarları) | 2026-05-18 |
| [[sources/2026-05-19-session-resume-howto]] | Söhbət (sessiya bərpası, INGEST tələbi) | 2026-05-19 |
| [[sources/2026-05-20-financial-kpi-dashboard]] | Maliyyə KPI dashboard (10 əmsal) | 2026-05-20 |
| [[sources/2026-05-20-odoo-accounting-intro]] | Odoo Accounting giriş videosu (transkript) | 2026-05-20 |
| [[sources/2026-05-20-odoo-accounting-deepdive]] | Odoo Accounting deep dive (setup + iş axını) | 2026-05-20 |
| [[sources/2026-05-20-chart-of-accounts-agrarian]] | Aqrar hesablar planı (draft, agri-spesifik) | 2026-05-20 |
| [[sources/2026-05-20-product-spec-pack]] | Məhsul spec pack — 6 sənəd (MVP, accounting, domain, data, API) | 2026-05-20 |
| [[sources/2026-06-17-softfarm-add-field]] | Rəqib FMS (SoftFarm) — torpaq qeydiyyatı axını (transkript) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-sowings]] | Rəqib FMS (SoftFarm) — səpin (посіви) + crop rotation (transkript) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-production-program]] | Rəqib FMS (SoftFarm) — production program / revenue planı (transkript) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-field-map]] | Rəqib FMS (SoftFarm) — field map / GIS, polygon+area+məsafə (transkript) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-soil-probe]] | Rəqib FMS (SoftFarm) — soil probe / aqrokimyəvi pasport (transkript) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-tech-map-operations]] | Rəqib FMS (SoftFarm) — tech map + operations, wage/fuel costing (transkript) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-seeds-cpp]] | Rəqib FMS (SoftFarm) — toxum & CPP/pestisid tələbat planı (transkript) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-production-cost-analysis]] | Rəqib FMS (SoftFarm) — production self-cost / mənfəət & rentabellik (transkript) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-fertilizer-requirement]] | Rəqib FMS (SoftFarm) — mineral gübrə tələbatı, balans metodu (transkript) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-registration]] | Rəqib FMS (SoftFarm) — qeydiyyat/login + məhsul profili (transkript) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-initial-settings-branches]] | Rəqib FMS (SoftFarm) — ilkin tənzimləmə + branches/відділення (transkript) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-eye-mobile]] | Rəqib FMS (SoftFarm Eye) — mobil scouting app, geo-foto + offline sync (transkript) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-balance-topup-acts]] | Rəqib FMS (SoftFarm) — balans poponlama + work-execution aktları/write-off (transkript) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-land-cadastre]] | Rəqib FMS (SoftFarm) — elektron torpaq kadastrı (⚠ qismən, korlanmış transkript) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-cpp-writeoff-act]] | Rəqib FMS (SoftFarm) — CPP write-off aktı (primary document axını) (transkript) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-tractor-operator-record-sheet]] | Rəqib FMS (SoftFarm) — traktorçu uçot vərəqi / əmək-ödəniş sənədi (⚠ səs-küylü transkript) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-mobile-field-works]] | Rəqib FMS (SoftFarm) — mobil "полеві роботи", offline iş qeydi + sync (transkript) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-livestock-rabbits]] | Rəqib FMS (SoftFarm) — heyvandarlıq (krolik) jurnal/hesabat + Ranch app (⚠ agri scope-dan kənar) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-mobile-field-measurement]] | Rəqib FMS (SoftFarm) — mobil sahə ölçmə (GPS → area/perimeter → KML) (transkript) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-ndvi-satellite]] | Rəqib FMS (SoftFarm) — peyk NDVI monitorinqi (transkript) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-gps-meteo-integration]] | Rəqib FMS (SoftFarm) — GPS (Wialon) + meteostansiya inteqrasiyası (transkript) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-cadastre-land-accounting]] | Rəqib FMS (SoftFarm) — Kadastr / torpaq icarə idarəetməsi (təmiz; köhnəni əvəz edir) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-field-history]] | Rəqib FMS (SoftFarm) — Tarla tarixçəsi (per-field 360° aqreqasiya) (transkript) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-gps-monitoring-detailed]] | Rəqib FMS (SoftFarm) — GPS monitorinqi detallı (telematik abunə + waybill) (transkript) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-variable-rate-task-maps]] | Rəqib FMS (SoftFarm) — diferensial/VRA task map (NDVI→Shapefile→texnika) (transkript) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-cartograms]] | Rəqib FMS (SoftFarm) — kartoqramlar (kriging torpaq xəritəsi) (transkript) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-field-map-web-detailed]] | Rəqib FMS (SoftFarm) — elektron tarla xəritəsi (web detallı, KML/polygon/exclusion) (transkript) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-agro-constructor-conference]] | Rəqib FMS (SoftFarm) — "Agro-Constructor" vizyonu + yeni modullar (konfrans) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-cadastre-lease-contracts]] | Rəqib FMS (SoftFarm) — Kadastr icmal: mübadilə/legal-vs-actual + export (transkript) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-cadastre-audit-state-registry]] | Rəqib FMS (SoftFarm) — Kadastr audit: dövlət reyestri API + auto-vektorizasiya (transkript) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-ndvi-indices-detailed]] | Rəqib FMS (SoftFarm) — vegetasiya indeksləri NDVI/EVI/GNDVI/CVI + retrospektiv (transkript) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-cadastre-security]] | Rəqib FMS (SoftFarm) — Kadastr "Təhlükəsizlik" anti-reyder monitorinqi (transkript) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-precision-planting-2020-portal]] | Rəqib FMS (SoftFarm) — Precision Planting 20\|20 import + maşın-data kartoqram (transkript) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-gps-monitoring-setup]] | Rəqib FMS (SoftFarm) — GPS Monitoring quraşdırma (auto-creation: işlər/keçidlər/dayanmalar) (transkript) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-sowing-planning-annual-perennial]] | Rəqib FMS (SoftFarm) — səpin planlama: birillik + **çoxillik əkmə** (transkript) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-tech-maps-crop-growing]] | Rəqib FMS (SoftFarm) — texnoloji xəritələr (səpinlə bağlanma + rentabellik analitika) (transkript) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-land-bank-management-deepdive]] | Rəqib FMS (SoftFarm) — torpaq bankı deep-dive: icarə haqqı uçotu + geo-analiz (transkript) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-precision-ag-vra-gons]] | Rəqib FMS (SoftFarm) — precision ag: VRA + gon (doldurma) hesablama (transkript) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-gps-fieldworks-management]] | Rəqib FMS (SoftFarm) — GPS polевые işlər: auto record sheet + telemetriya (transkript) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-land-exchange-schemes]] | Rəqib FMS (SoftFarm) — torpaq mübadilə sxemləri (contract type enum) (transkript) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-field-map-area-overview]] | Rəqib FMS (SoftFarm) — tarla xəritəsi icmal: kontur versiyalama + field hub (transkript) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-gps-processed-hectares-close-field]] | Rəqib FMS (SoftFarm) — GPS işlənmiş hektar + tarla bağlama (transkript) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-mobile-field-measurement-detailed]] | Rəqib FMS (SoftFarm) — mobil sahə ölçmə detallı (GNSS 2.5 sm, PLT/Shape) (transkript) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-cartograms-online-overview]] | Rəqib FMS (SoftFarm) — kartoqramlar online icmal (manual/machine, ≥3 nöqtə) (transkript) | 2026-06-17 |
| [[sources/2026-06-17-softfarm-command-center-overview]] | Rəqib FMS (SoftFarm) — command center icmal: AI NL sorğu + provayderlər (transkript) | 2026-06-17 |
| [[sources/2026-06-17-litefarm-create-location]] | **LiteFarm** — farm map location (area/line/point + organic + line width) | 2026-06-17 |
| [[sources/2026-06-17-litefarm-create-area]] | ⛔ superseded → litefarm-create-location (köhnə noisy PT transkript) | 2026-06-17 |
| [[sources/2026-06-17-litefarm-add-crop]] | **LiteFarm** — Crop Catalog: crop/variety əlavə etmə + certification/organic sourcing (transkript) | 2026-06-17 |
| [[sources/2026-06-17-litefarm-management-plan-overview]] | **LiteFarm** — Management Plan icmal: variety→plan→task, 4 state, succession planting | 2026-06-17 |
| [[sources/2026-06-17-litefarm-create-management-plan]] | **LiteFarm** — Management Plan yaratma wizard: planting/in-ground/wild, transplant, crop calendar, planting method, auto-task | 2026-06-17 |
| [[sources/2026-06-17-litefarm-openteam-presentation-2021]] | **LiteFarm** — OpenTEAM təqdimat (2021): arxitektura/strategiya, crop data model, certification/finance/sustainability, agroforestry (⚠ partial) | 2026-06-17 |
| [[sources/2026-06-17-litefarm-export-farm-map]] | **LiteFarm** — farm map export (WYSIWYG → PNG, download/e-mail) | 2026-06-17 |
| [[sources/2026-06-17-litefarm-retire-location]] | **LiteFarm** — location retire (soft-delete + referential guard) | 2026-06-17 |
| [[sources/2026-06-17-litefarm-invite-user]] | **LiteFarm** — user invite & rollar (RBAC: owner/manager/worker/extension officer, email=login, hourly wage) | 2026-06-17 |
| [[sources/2026-06-17-litefarm-farm-boundary]] | **LiteFarm** — farm boundary (3rd-party integration enabler, biodiversity, rented land) | 2026-06-17 |
| [[sources/2026-06-17-litefarm-farmizen-workshop-2024]] | **LiteFarm** — Farmizen workshop demo (2024): 15 area type, crop-plan/tasks/finance/cert export, integrations, limitlər (⚠ partial) | 2026-06-17 |
| [[sources/2026-06-17-litefarm-tutorial-overview]] | **LiteFarm** — məhsul icmal turu: navigation, OpenWeather, 8 dil, certification export 4 Excel, owner-first | 2026-06-17 |
| [[sources/2026-06-17-litefarm-create-account-and-farm]] | **LiteFarm** — onboarding: account⇄farm, user fields, location (pin/coords/address), data sovereignty | 2026-06-17 |
| [[sources/2026-06-17-litefarm-navigating-map-page]] | **LiteFarm** — map page naviqasiya: standard/satellite toggle, areas/lines/points taksonomiyası | 2026-06-17 |
| [[sources/2026-06-17-litefarm-add-second-farm-switch]] | **LiteFarm** — ikinci farm əlavə + farm switch (in-app switcher, what's-my-location, per-farm role) | 2026-06-17 |
| [[sources/2026-06-17-litefarm-farm-settings]] | **LiteFarm** — farm settings: name/phone/image + units metric/imperial (anytime, full recalc) | 2026-06-17 |
| [[sources/2026-06-17-litefarm-help-request]] | **LiteFarm** — help/feedback widget: typed request, email/WhatsApp, 2 iş-günü SLA | 2026-06-17 |
| [[sources/2026-06-17-litefarm-add-new-variety]] | **LiteFarm** — crop-a yeni variety: (common name, varietal) unikallıq qaydası | 2026-06-17 |
| [[sources/2026-06-17-litefarm-edit-crop-variety]] | **LiteFarm** — variety məlumatını redaktə: Details tab → Edit → fields → Update | 2026-06-17 |
| [[sources/2026-06-17-litefarm-animals-feature]] | **LiteFarm** — Animals/livestock inventory (beta): individual vs batch, attributes; ⚠ agri scope-dan kənar | 2026-06-17 |
| [[sources/2026-10-10-waretrack-strategy-game-ui]] | X postu + video: WareTrack «strategiya oyunu kimi» anbar UI (React + R3F, Opus 5.5, simulyasiya data) | 2026-10-10 |

Raw mənbələr (toxunulmaz, `raw/`):
- [[raw/articles/2026-05-18-farm-management-architecture-research]]
- [[raw/articles/2026-05-18-fms-prd-techspec-v1.0]]
- [[raw/transcripts/2026-05-18-session-f5713cfb]]
- [[raw/transcripts/2026-05-18-session-2eed02f0]]
- [[raw/transcripts/2026-05-19-session-adc16822]]
- [[raw/transcripts/2026-06-17-softfarm-add-field-tutorial]]
- [[raw/transcripts/2026-06-17-softfarm-sowings-croprotation]]
- [[raw/transcripts/2026-06-17-softfarm-production-program]]
- [[raw/transcripts/2026-06-17-softfarm-field-map]]
- [[raw/transcripts/2026-06-17-softfarm-soil-probe]]
- [[raw/transcripts/2026-06-17-softfarm-tech-map-operations]]
- [[raw/transcripts/2026-06-17-softfarm-seeds-cpp]]
- [[raw/transcripts/2026-06-17-softfarm-production-cost-analysis]]
- [[raw/transcripts/2026-06-17-softfarm-fertilizer-requirement]]
- [[raw/transcripts/2026-06-17-softfarm-registration]]
- [[raw/transcripts/2026-06-17-softfarm-initial-settings-branches]]
- [[raw/transcripts/2026-06-17-softfarm-eye-mobile]]
- [[raw/transcripts/2026-06-17-softfarm-balance-topup-acts]]
- [[raw/transcripts/2026-06-17-softfarm-referral-CORRUPTED]] ⚠ yararsız (ASR noise, fakt çıxarılmadı)
- [[raw/transcripts/2026-06-17-softfarm-land-cadastre-PARTIAL]] ⚠ qismən (korlanmış, az fraqment)
- [[raw/transcripts/2026-06-17-softfarm-cpp-writeoff-act]]
- [[raw/transcripts/2026-06-17-softfarm-tractor-operator-record-sheet]] ⚠ səs-küylü
- [[raw/transcripts/2026-06-17-softfarm-mobile-field-works]]
- [[raw/transcripts/2026-06-17-softfarm-livestock-rabbits-journals-reports]]
- [[raw/transcripts/2026-06-17-softfarm-mobile-field-measurement]]
- [[raw/transcripts/2026-06-17-softfarm-ndvi-satellite]]
- [[raw/transcripts/2026-06-17-softfarm-gps-meteo-integration]]
- [[raw/transcripts/2026-06-17-softfarm-cadastre-land-accounting]]
- [[raw/transcripts/2026-06-17-softfarm-field-history]]
- [[raw/transcripts/2026-06-17-softfarm-gps-monitoring-detailed]]
- [[raw/transcripts/2026-06-17-softfarm-variable-rate-task-maps]]
- [[raw/transcripts/2026-06-17-softfarm-cartograms]]
- [[raw/transcripts/2026-06-17-softfarm-field-map-web-detailed]]
- [[raw/transcripts/2026-06-17-softfarm-agro-constructor-conference-agro2019]]
- [[raw/transcripts/2026-06-17-softfarm-cadastre-lease-contracts-overview]]
- [[raw/transcripts/2026-06-17-softfarm-cadastre-audit-state-registry]]
- [[raw/transcripts/2026-06-17-softfarm-ndvi-indices-detailed]]
- [[raw/transcripts/2026-06-17-softfarm-cadastre-security-anti-raider]]
- [[raw/transcripts/2026-06-17-softfarm-precision-planting-2020-portal]]
- [[raw/transcripts/2026-06-17-softfarm-gps-monitoring-setup]]
- [[raw/transcripts/2026-06-17-softfarm-sowing-planning-annual-perennial]]
- [[raw/transcripts/2026-06-17-softfarm-tech-maps-crop-growing]]
- [[raw/transcripts/2026-06-17-softfarm-land-bank-management-deepdive]]
- [[raw/transcripts/2026-06-17-softfarm-precision-ag-vra-gons]]
- [[raw/transcripts/2026-06-17-softfarm-gps-fieldworks-management]]
- [[raw/transcripts/2026-06-17-softfarm-land-exchange-schemes]]
- [[raw/transcripts/2026-06-17-softfarm-field-map-area-overview]]
- [[raw/transcripts/2026-06-17-softfarm-gps-processed-hectares-close-field]]
- [[raw/transcripts/2026-06-17-softfarm-mobile-field-measurement-detailed]]
- [[raw/transcripts/2026-06-17-softfarm-cartograms-online-overview]]
- [[raw/transcripts/2026-06-17-softfarm-cadastre-landbank-map-overview-RECAP]] ⚠ recap (yeni fakt yox)
- [[raw/transcripts/2026-06-17-softfarm-cadastre-security-v2-RECAP]] ⚠ recap+ (security mənbəyinə əlavə)
- [[raw/transcripts/2026-06-17-softfarm-command-center-overview]]
- [[raw/transcripts/2026-06-17-litefarm-create-area]] (LiteFarm, ⚠ səs-küylü)
- [[raw/transcripts/2026-06-17-litefarm-add-crop]] (LiteFarm)
- [[raw/transcripts/2026-06-17-litefarm-create-location]] (LiteFarm, clean)
- [[raw/transcripts/2026-06-17-litefarm-management-plan-overview]] (LiteFarm)
- [[raw/transcripts/2026-06-17-litefarm-create-management-plan]] (LiteFarm)
- [[raw/transcripts/2026-06-17-litefarm-openteam-presentation-2021]] (LiteFarm, ⚠ partial)
- [[raw/transcripts/2026-06-17-litefarm-export-farm-map]] (LiteFarm)
- [[raw/transcripts/2026-06-17-litefarm-retire-location]] (LiteFarm)
- [[raw/transcripts/2026-06-17-litefarm-invite-user]] (LiteFarm)
- [[raw/transcripts/2026-06-17-litefarm-farm-boundary]] (LiteFarm, PT)
- [[raw/transcripts/2026-06-17-litefarm-farmizen-workshop-2024]] (LiteFarm, ⚠ partial)
- [[raw/transcripts/2026-06-17-litefarm-tutorial-overview]] (LiteFarm)
- [[raw/transcripts/2026-06-17-litefarm-create-account-and-farm]] (LiteFarm)
- [[raw/transcripts/2026-06-17-litefarm-navigating-map-page]] (LiteFarm)
- [[raw/transcripts/2026-06-17-litefarm-add-second-farm-switch]] (LiteFarm)
- [[raw/transcripts/2026-06-17-litefarm-farm-settings]] (LiteFarm)
- [[raw/transcripts/2026-06-17-litefarm-help-request]] (LiteFarm)
- [[raw/transcripts/2026-06-17-litefarm-add-new-variety]] (LiteFarm)
- [[raw/transcripts/2026-06-17-litefarm-edit-crop-variety]] (LiteFarm)
- [[raw/transcripts/2026-06-17-litefarm-animals-feature]] (LiteFarm)

---

## Entities (`entities/`)

> Konkret varlıqlar: insanlar, məhsullar, yerlər, təşkilatlar.

| Səhifə | Növ |
|---|---|
| [[entities/orgs/softfarm]] | Rəqib/nümunə veb FMS (SoftFarm Online Service) |
| [[entities/orgs/litefarm]] | Referans FMS (LiteFarm) — ⚠ SoftFarm ilə qarışdırma |

_(müştəri səhifəsi hələ yoxdur — müştəri müsahibəsi №1: Səlahəddin bəy, «Meladora», İsmayıllı, 2026-08-11 → `claude_design_logic_view/wiki/research/`; prototip demo tenant-ı AgroŞəfa MMC)_

---

## Concepts (`concepts/`)

> ⚠ May–İyun səhifələri — bir hissəsi köhnəlib (`status: stale`, hər birində LINT 2026-09-23 banneri cari səhifəyə yönləndirir).

| Səhifə | Mövzu |
|---|---|
| [[concepts/glossary]] | **Lüğət:** AZ termin ↔ ingilis kod adı (D16) ↔ tərif ↔ kanon bölmə (2026-09-24) |
| [[concepts/maya]] | **Maya** (₼/kq): nə girir, nə girmir, sezon, bölgü qaydası, nümunə — cari kanon xülasəsi (2026-09-24) |
| [[concepts/tara]] | Tara (qayıdan qablaşdırma): TA- qəbzləri, Sərmayə, Ziyan; backend-də yoxdur (2026-11-03) |
| [[concepts/phi-ve-gozleme-muddetleri]] | PHI / REI: `phi_days`, `rei_hours`, R-30, `phi_mode` warn\|block (2026-11-03) |
| [[concepts/dovr-kilidi]] | Dövr kilidi R-52: bağ-bağ `lock_date`, 423 `LOCKED`, nə qorunur (2026-11-03) |
| [[concepts/gonderme-ve-saxlama-lotu]] | Göndərmə və saxlama lotu (LT-, R-40…R-45); backend-də yoxdur (2026-11-03) |
| [[concepts/land-hierarchy]] | Torpaq iyerarxiyası (cari: Bağ→Meyvə→Kvartal→Seksiya→Cərgə→Ağac) + SoftFarm/LiteFarm dəlilləri |
| [[concepts/crop-season]] | Sezon (cari: `(bağ, məhsul)`, 2026-09-22/23) + rəqib dəlilləri |
| [[concepts/asset-rental]] | Generic rental modulu — MVP-də yoxdur (təxirdə) |
| [[concepts/operation-log]] | İş/əməliyyat qeydləri (cari: iki-fazalı iş qeydi) |
| [[concepts/accounting-vs-operational-finance]] | Mühasibat ≠ əməliyyat maliyyəsi (Q2 bağlı — ADR-0009) |
| [[concepts/financial-ratios]] | 10 maliyyə əmsalı (referans) |
| [[concepts/odoo-accounting-model]] | Odoo double-entry modeli — referans |
| [[concepts/odoo-accounting-workflow]] | Odoo praktik iş axını — referans |
| [[concepts/chart-of-accounts]] | Aqrar hesablar planı (draft, referans) |
| [[concepts/financial-record-model]] | Maliyyə qeydi: integrity, audit, status, no-delete |
| [[concepts/stock-and-intake]] | Spec-pack məhsul qəbulu/stok (referans; cari: 3.07 + N8 lot) |
| [[concepts/customer-balance]] | Müştəri balansı (referans; cari: (tərəf, bağ) balansları) |
| [[concepts/api-architecture-conventions]] | API zərfi, laylar, modullar |
| [[concepts/farm-management-reference-models]] | USDA, JDE, LPIS, farmOS, AgriERP |
| [[concepts/app-name-research]] | App adı araşdırması (qərar yoxdur) |

---

## Decisions (`decisions/`)

ADR formatında qərarlar.

| ADR | Mövzu |
|---|---|
| [[decisions/0000-vault-bootstrap]] | llm-wiki vault, agriculture domain |
| [[decisions/0001-scope-docs-only-mvp]] | Docs-only MVP, AZ ilk, sonra çox-ölkəli |
| [[decisions/0002-tech-stack]] | Tam stack (backend hissəsi 0007 ilə supersede; frontend qüvvədə) |
| [[decisions/0003-domain-model]] | Konkret cədvəllər (⚠ konfiqurasiya olunan land köhnəlib) |
| [[decisions/0004-crop-season-first-class]] | Crop Season ayrı entity (⚠ cari sezon modeli `(bağ, məhsul)`) |
| [[decisions/0005-asset-rental-module]] | Generic Asset Rental (⚠ MVP-də yox — prototip scope) |
| [[decisions/0006-multi-farm-single-tenant]] | Bir təşkilat, çox bağ (⚠ 0008/0012 ilə genişlənib) |
| [[decisions/0007-backend-stack]] | Nest(Express)+Postgres16+PostGIS+TypeORM |
| [[decisions/0008-multi-tenancy-org-scoping]] | Shared-schema org-scoping (RLS bəndi 0012 ilə supersede) |
| [[decisions/0009-finance-cost-model]] | Event spine + consumption-allocation, double-entry yox (⚠ WAC/snapshot/çəki bəndləri köhnəlib — LINT §4) |
| [[decisions/0010-spatial-postgis]] | PostGIS (map UI sonra, substruktur indi) |
| [[decisions/0011-build-conventions]] | Maliyyə SQL views-da, DB-audit, offline-ready, karpathy |
| [[decisions/0012-rls-faz0]] | RLS Faz 0-da məcburi + app rolu (`shoomla_app`, §45; əvvəl `agri_app`) NOSUPERUSER/NOBYPASSRLS |
| [[decisions/0013-redis-cache-queue]] | Cache və queue ayrı Redis instansiyalarında |
| [[decisions/0014-tenant-context-propagation]] | Sorğu-başına transaction + `SET LOCAL`; ALS rədd |
| [[decisions/0015-authorization-principal-per-request]] | Rol/scope hər sorğuda DB-dən |
| [[decisions/0016-platform-admin]] | Platforma admini (superadmin) — ayrıca cədvəl, CLI (2026-09-22) |
| [[decisions/2026-07-03-backend-qa]] | Backend sessiyası — suallar & cavablar (2026-07-03) |

---

## Syntheses (`syntheses/`)

| Səhifə | Mövzu |
|---|---|
| [[syntheses/project-overview]] | Ümumi mənzərə (2026-09-23) |
| [[syntheses/mvp-roadmap]] | MVP-1 (7 modul) / MVP-2 |
| [[syntheses/mvp1-backend-audit-2026-09-30]] | MVP-1 backend spesifikasiya ↔ kod audit-i (2026-09-30) |
| [[syntheses/code-review-2026-10-01]] | agri-api arxitektura code review: 6 High · 17 Medium, owner ziddiyyətləri (2026-10-01) |
| [[syntheses/data-model-core]] | ⚠ köhnəlib → [[texniki-hesabat/03-modullar/3.17-er-hub]] |
| [[syntheses/open-questions]] | May–İyun sualları → status xəritəsi |
| [[syntheses/prd-vs-research-contradictions]] | PRD ↔ araşdırma ziddiyyətləri (statuslu) |
| [[syntheses/softfarm-competitor-analysis]] | SoftFarm rəqib analizi → adopt/skip |
| [[syntheses/demo-vs-srs-2026-07-16]] | Demo ↔ SRS delta registri (07-16, tarixi) |
| [[syntheses/design-delta-2026-08-10/00-MASTER]] | Dizayn deltası 08-10 (+ §8 status 09-23) · [[syntheses/design-delta-2026-08-10/01-hesabat-delta]] · [[syntheses/design-delta-2026-08-10/02-wiki-handoff-delta]] · [[syntheses/design-delta-2026-08-10/03-mobil-artefakt-delta]] |
| [[syntheses/lint-2026-09-23-design-view]] | LINT: dizayn qovluğu → vault yeniləməsi (2026-09-23) |
| [[syntheses/lint-2026-09-24]] | LINT sağlamlıq yoxlaması: linklər, yetimlər, index, ziddiyyətlər, kavram boşluqları (2026-09-24) |
| [[syntheses/lint-2026-09-26-conventions]] | LINT: CONVENTIONS.md ↔ repo sürüşməsi, 6 düzəliş, 4 owner qərarı (2026-09-26) |
| [[syntheses/game-like-orchard-map-plan]] | Plan (draft): «strategiya oyunu kimi» bağ xəritəsi — F0 landing → F1 R3F spike → F2 real data → F3; owner sualları (2026-10-10) |

---

## Dizayn / prototip mənbəyi (`claude_design_logic_view/`) — toxunulmaz

Kanonik prototip `agri FMS.dc.html` (tək nüsxə, 21.09) · prototip wiki: [[claude_design_logic_view/wiki/index]] · [[claude_design_logic_view/wiki/Decisions]] · [[claude_design_logic_view/wiki/log]] · [[claude_design_logic_view/wiki/Backend Handoff]] · [[claude_design_logic_view/wiki/Backlog]] · tarixli hesabatlar `hesabat/` · idxal şablonları `import-sablonlar/` · mobil build-lər `mobil/`. · Shoomla brend faylları `brend/shoomla/` (svg, png) · son sinxron: LINT 2026-11-03 → [[code-sessions/DIZAYN-UYGUNSUZLUQLAR-2026-11-03]] (köhnə vault nüsxəsi `uploads/agri/` silindi, backup `~/Documents/Obsidian/.backups/`).

---

## Yan qeydlər

| Səhifə | Mövzu |
|---|---|
| [[tedbir-networking-plani-2026-07]] | Aqrar tədbir networking planı (2026-07-04/05, pilot müştəri axtarışı — tarixi) |

---

## Archive (`archive/`)

| Səhifə | Mövzu |
|---|---|
| [[archive/AGENTS-2026-05-27]] | Köhnə `Projects/agri/AGENTS.md` (2026-09-24-də əvəzləndi: tək-tenant, Fastify və s. köhnə faktlar) |

_(2026-09-23 LINT-də silinən: `texniki-hesabat/TAM-HESABAT-v0.1.md` (avtomatik birləşmə, köhnəlmiş dublikat; backup-da var))_
