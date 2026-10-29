---
title: "1. Layihə Özəti"
type: texniki-hesabat
status: draft
created: 2026-07-16
updated: 2026-09-23
tags: [texniki-hesabat, backend, spec, layihe-ozeti]
---

# 1. Layihə Özəti

> Mənbə: [[srs/00-index]] · [[decisions/0007-backend-stack]]–[[decisions/0011-build-conventions]] · [[syntheses/demo-vs-srs-2026-07-16]] ("Hesabat üçün material" + delta registri) · [[texniki-hesabat/_konvensiya]] §0/§2 · prototip wiki (Backend Handoff §1–§7, R-01…R-36)

## 1.1 Əsas hədəflər

**agri FMS** — bağ təsərrüfatı (perennial orchard) idarəetmə sistemidir. İlk müştəri **AgroŞəfa MMC**-dir: sistem single-org deploy kimi qurulur, lakin memarlıq **SaaS-hazırdır** (shared-schema, hər cədvəldə `org_id NOT NULL`, 2-org parametrik izolyasiya testi — ikinci müştəri kod dəyişikliyi olmadan onboard edilə bilir). Mövcud vəziyyət: Excel/kağız + HTML demo-prototip (təqdimat, 2026-06). **⚡SRS-v3 (2026-08-11, [[decisions/0012-rls-faz0]]):** agri başqa təsərrüfatlara **satılan məhsuldur** — «single-org deploy» çərçivəsi köhnəlib; çox-təşkilatlı, RLS Faz 0-dan, təşkilatları platforma admini (superadmin) açır ([[decisions/0016-platform-admin]], 2026-09-22). «İlk müştəri» kimliyi ⏳: AgroŞəfa MMC = prototipin tenant/test datası (owner 21.09: prototip datası layihə sonunadək iş/test datasıdır); real müştəri müsahibəsi №1 — «Meladora», İsmayıllı, 120 ha (2026-08-11, `claude_design_logic_view/wiki/research/Görüş - Səlahəddin bəy 2026-08-11.md`) → [[syntheses/lint-2026-09-23-design-view]].

- **Prototip pariteti:** təqdimatda göstərilmiş 11 nav modulunun davranışı backend-də **real** olur. Demo-nun məlum məhdudiyyətləri aradan qalxır: fake auth (email→rol map) → real **JWT + server-side RBAC**; `localStorage['agriUserData.v1']` → **PostgreSQL** (persistensiya TAM server-side, localStorage köçmür); mock rəqəmlər → **real hesablama mühərriki** (bütün balanslar derived, heç vaxt saxlanmır).

- **"Kağızda mənfəət var, pul hanı?" problemi:** Mənfəət ≠ Kassa. Maliyyə mövqeyi bloku accrual mənfəəti ilə real kassa qalığını yanaşı göstərir (prototip nümayişində Mənfəət 146 400 ₼ vs Kassa 90 900 ₼ — demo rəqəmləri illüstrativdir); "Olacaq pul" formulu sahibin real sualından çıxıb: *"Sistem deyər 40 000 xeyrin var, amma o pul haradır?"*

- **Per-sort canlı maya + xərc-izahat drill-down:** maya per-kvartal + per-bağ per-sort, çəki-payı ilə (**⚡SRS-v3, prototip 22–23.09, Handoff R-07b:** ortaq xərcin kvartallar/məhsullar arası bölgüsü **hektar** payı ilə, kvartal daxilində sortlara çəki payı; sezon açarı `(bağ, məhsul)`, əl ilə bağlama, snapshot YOX — [[texniki-hesabat/_konvensiya]] «⚡SRS-v3 — sezon modeli»), 4 onluq dəqiqliklə; hər rəqəm qeyd-qeyd "Xərc-izahat" pəncərəsi ilə izah olunur ("bu 0.1524 ₼/kq haradan gəldi") — bazarda nadir şəffaflıq. Blend/ümumi maya qadağandır (⚡SRS-v2 #18).

- **Management-by-exception:** Dashboard 3 hero kart + siqnal çipləri (⚡SRS-v2 #48) və ayrıca **Xəbərdarlıqlar** mərkəzi (gecikmiş borc, maya-natamam, satış>yığım, norma-altı, doza, PHI, min-stok, icarə bitmə və s. — ⚡SRS-v2 #25): sahib hər şeyi yox, yalnız kənarlaşmanı görür.

- **PHI/doza aqro-uyğunluq:** material kataloqunda `phi · aktiv_maddə · doza_norma · rei_saat`; tamamlamada doza yoxlaması, yığımda PHI xəbərdarlığı (warn-mode) — MRL/ixrac-bazar arqumenti (⚡SRS-v2 #9).

- **Kağız-dəftər prinsipi:** heç bir qeyd düzəldilmir — səbəblə ləğv + yeni qeyd; maliyyə append-only event-spine üzərindədir, bütün balanslar read-time derived. Nəticə: tam audit izi, "rəqəm haradan gəldi" sualı hər zaman cavablıdır.

- **4-səviyyəli torpaq drill-down:** Bağ → Kvartal → Cərgə → Seqment/Sort (Org → Bağ → Meyvə → Kvartal → Seksiya → Cərgə → Ağac iyerarxiyası üzərində) — rəqib sistemlər adətən sahə (field) səviyyəsində dayanır.

## 1.2 Layihə əhatəsi

| Əhatə daxilində | Əhatə xaricində (sonraya) |
|---|---|
| Backend monolith (NestJS + TypeScript, Express) | Map UI (PostGIS substruktur indi — seam hazır) |
| PostgreSQL 16 + PostGIS + TypeORM (versiyalı migration) | NDVI / peyk görüntüsü / precision-ag |
| 15 backend modulu (11 nav modulunu örtür — ⚡SRS-v2 #1); **⚡SRS-v3 (owner 2026-08-11, [[resume]] «MVP-1 kəsiyi»):** MVP-1 = 7 modul (`auth` → `registry` → `land` → `plantings` → `field-work` → `materials` → `finance`), qalan 8-i MVP-2 | Offline sync (mutation idempotent + client-UUID — seam hazır) |
| Partiya-FIFO inventar (⚡SRS-v2 #4) + çəki-payı maya mühərriki (versiyalı SQL views + golden-value testlər) — ⚡SRS-v3: + hektar payı və sezon modeli (Handoff R-07a…R-07f, 22–23.09) | Xarici messaging (WhatsApp / SMS / push) |
| 6-rollu RBAC + bağ-scope (server-side enforcement — ⚡SRS-v2 #2) (⚡#35 bağlandı 2026-09-24 — Dəq 5 = a: MVP-1-də kodda default-lar; Sahibin rol icazələrini dəyişməsi (dizayn: Reyestr → «Sistem girişi & Rollar») MVP-1-dən sonra — [[code-sessions/OWNER-QERARLAR]] §8, [[texniki-hesabat/_konvensiya]] ⚡#35 status) | Bank / POS inteqrasiyası |
| Append-only maliyyə spine (`financial_events` + `cost_allocations`) + DB-audit | 1C / Odoo canlı sync (CSV export-ready seam) |
| CSV ixrac (UTF-8 BOM + `;`, 5 hesabat tipi — ⚡SRS-v2 #33); ⚡SRS-v3: MVP-1 idxalı yalnız kontragentlər + açılış borcları + işçilər (owner 2026-09-23 B4), idxal/ixrac/e-poçt BullMQ ilə ([[decisions/0013-redis-cache-queue]]) | Multi-currency (yalnız AZN/qəpik, bigint) |
| Davamiyyət tabeli + aylıq maaş hesablanması (⚡SRS-v2 #15/#17) | ~~Row-Level Security (RLS — seam hazır, deferred)~~ → **⚡SRS-v3 (owner 2026-08-11, [[decisions/0012-rls-faz0]]):** RLS Faz 0-dan MƏCBURİ — artıq əhatə daxilindədir |
| Anbarlararası transfer (TR-seriyası, partiya-FIFO — ⚡SRS-v2 #3) | Soyuducu / post-harvest modulu (marja-disclaimer ilə, delta №36) |
| PHI / doza / norma-median siqnalları (⚡SRS-v2 #6/#9) | Konsiqnasiya · keyfiyyət dərəcəsi (grade) (delta №38–39) |
| Xəbərdarlıqlar modulu (derived siqnal mühərriki — ⚡SRS-v2 #25) | Foto əlavəsi (scouting/tamamlama) (delta №43) |
| – | İkinci tenant onboarding (memarlıq hazır, əməliyyat sonra) |

> Bu sənəd **backend logic** əhatəlidir; frontend (web app, mobile-first) ayrıca planlaşdırılır — burada yalnız interfeyslərin istehlak edəcəyi API müqavilələri, iş qaydaları və data modeli yer alır. **⚡SRS-v3 (owner 2026-09-23, [[code-sessions/OWNER-QERARLAR]] A4):** frontend-i sonra layihədə işləyən owner-in dostu yazır, backend öndə gedir.
>
> **⚡SRS-v3 əhatə əlavələri (LINT 2026-09-23 — göstərici):** Redis cache (məhdud zona) + BullMQ, iki ayrı Redis instansiyası ([[decisions/0013-redis-cache-queue]], 2026-08-11/16) · platforma admini `platform_admins`, yalnız CLI ilə ([[decisions/0016-platform-admin]], 2026-09-22) · prototipdə 08–09.2026-da icra olunan yeni backend səthləri (davamiyyət qapısı, tara, partiya mayası, saxlama lotu, yanacaq, dövr kilidi R-52, bağ-lisenziya R-50/R-51, sezon modeli, S6 idxal) — siyahı [[texniki-hesabat/_konvensiya]] «⚡SRS-v3 — 2026-08-05 → 2026-09-23 deltası».

## 1.3 Strateji mövqe

**1. Tələblərin mənbə zənciri (requirements provenance).** Bu layihə kabinet fərziyyəsi deyil — hər nüvə qaydası sənədli zəncirlə real mənbəyə gedib çıxır:

- **İyun 2025 — real sahə kəşfi:** işlək üzüm+alma bağında sahiblə müsahibə (ilkin ad "Shoomla ERP"). 3-state anbar, Sərmayə/Məsrəf ayrımı, per-sort maya, səhər/axşam briqadir axını, "Olacaq pul" — hamısı sitatlı tələblərdir. Real rəqəmlər də buradandır: günəmuzd 25 ₼ / alətli 35 ₼/gün; bağ mayası 30–40 qəp/kq; satış kanalları 0.80 / 1.50–1.60 / 3.00 (Dubai) ₼/kq.
- **Master prompt** → **HTML prototip:** tək-fayl interaktiv prototip (8443 sətir, 11 nav modulu, ~30 modal, 2 bağ / 6 rollu demo data) — satış-demosu yox, **canlı spesifikasiya laboratoriyası**: 2026-07-05→07-15 arası **~40 tarixli owner qərarı** ilə təkamül edib; keyfiyyət sübutu — 73-bəndlik regression checklist, G2 run **48/48 PASS, app bugu 0**.
- **SRS (10 bölmə, 2026-07-04 snapshot)** + ADR 0007–0011 → **bu hesabat.** **⚡SRS-v3 (LINT 2026-09-23):** + ADR 0012–0016, [[CONVENTIONS]], owner cavabları 2026-09-23 ([[code-sessions/OWNER-QERARLAR]]) və prototipin 08–09.2026 tarixli qərarları ([[claude_design_logic_view/wiki/log|prototip log]]).

**2. Rəqib müqayisəsi (SoftFarm, aktiv mənbə 2026-06-17).** SoftFarm — pulsuz public SaaS (Ukrayna), row-crop + precision-ag ağırlıqlı. Güclü tərəfləri (ledger-siz profit + 1C ixracı, dərin land-bank/lease accounting, inputs-as-inventory + write-off acts, Field History hub, precision-ag paketi) bizim operational nüvəni bazar səviyyəsində **təsdiqləyir**. Fərqləndiricimiz onların boşluğudur: **perennial orchard modeli yoxdur** (əkmə → N illik mövsüm) və **AZ reallıqları yoxdur** (pai icarəsi, AKEA 10m qaydası, nağd kassa mədəniyyəti, AZN/qəpik). Üstəlik SRS-in SoftFarm çıxarışından sonra əlavə etdiyi dərinlik — per-sort 2-səviyyəli maya, event-spine + derived balanslar, "Olacaq pul" kassa-həqiqəti, fraud-nəzarət paketi (iki-şəxs pul izi), beh/avans offseti — rəqib məhsulda yoxdur.

**3. Arbitraj mövqeyi (owner, 2026-07-16).** SRS 04.07-də dondurulub; prototip 05–15.07 qərarları ilə irəlidədir. Bu hesabat ikisini owner arbitrajı ilə birləşdirir: tarixli yeni owner qərarı köhnə kilidlə ziddiyyətdə olduqda **prototip kanondur** və mətndə **⚡SRS-v2 #N** işarəsi daşıyır; SRS-in 04.07 şüurlu əlavələri (beh/avans, equity IN, kassa sayımı, aylıq stocktake və s. — delta №35 paketi) qüvvədə qalır. ⚡ registrinin SRS-ə işlənməsi ayrıca çıxtıdır (D10). Owner qərarı gözləyən 15 sual ⏳ ilə işarələnib ([[syntheses/demo-vs-srs-2026-07-16]] "Açıq suallar").

**4. Tək müştəri üstünlüyü.** İlk deploy tək təsərrüfata olduğundan revizyon sürəti yüksəkdir — dəyişikliklər çox-müştərili məhsullardakı kimi gating tələb etmir; prototip fazası bunu artıq sübut edib (10 gündə ~40 tarixli qərar, hər biri real istifadəçi feedback-inə bağlı). SaaS-hazır memarlıq bu sürəti gələcək genişlənmə hesabına almır. **⚡SRS-v3 (2026-08-11, [[decisions/0012-rls-faz0]]):** agri satılan məhsuldur — eyni bazada rəqib təşkilatlar oturacaq; «tək müştəri» fərziyyəsi yalnız ilk deploy dövrünə aiddir.

## 1.4 Çıxtı siyahısı (Deliverables)

| # | Çıxtı | Açıqlama |
|---|---|---|
| D1 | Backend kod bazası | NestJS monolith, 15 modul, TypeORM migration-lar |
| D2 | Verilənlər bazası sxemi | PostgreSQL 16 + PostGIS, versiyalı migration-larla |
| D3 | Maliyyə SQL views + golden-value test paketi | Versiyalı Postgres VIEW/function-lar (org-scoped); maya/balans hesablamalarına sabit-nəticəli testlər |
| D4 | OpenAPI 3.1 sənədi | Bütün endpoint müqavilələri (`/v1`), frontend komandası üçün — **⚡SRS-v3 ([[CONVENTIONS]] K-10.1, owner 2026-08-17):** koddan generasiya olunur, `openapi.json` repo-ya commit + CI drift gate (`yarn openapi:check`) |
| D5 | Seed data | Base kataloqlar (materiallar, əməliyyatlar, işçi kateqoriyaları və s.) — **⚡SRS-v3 (owner 2026-09-23, [[code-sessions/OWNER-QERARLAR]] N3 b + B5):** yeni təşkilata yalnız sistem-qorunan sətirlər yazılır; yeni bağ yalnız sistemin statik datası ilə başlayır, birinci bağdan heç nə köçmür; statik siyahı: ✅ Dəq 6 (2026-09-24; **düzəliş owner 2026-09-25 §14: + 7 prototip materialı + litr**): vahidlər (metr və litr daxil) · sortlar · iş növləri · maliyyə kateqoriyaları · kilidli sistem sətirləri · 7 material (Parsinka, Anker, Məftil, Tros, Suvarma şlanqı, Gripler, Ana xətt turba); günəmuzd/göllər müştəri datasıdır |
| D6 | 2-org parametrik izolyasiya test paketi | Tenant-izolyasiyanın (org-scoping) avtomatik sübutu |
| D7 | E2E test paketi | Əsas axınlar (iş günü dövrəsi, satış-ödəniş, transfer, maaş) |
| D8 | Deploy paketi | docker-compose (tək droplet) + əməliyyat runbook-u — **⚡SRS-v3 (owner 2026-09-23, [[code-sessions/OWNER-QERARLAR]] §5):** hostinq/backup/deploy owner-in öz işidir; bu çıxtının tərkibi ⏳ |
| D9 | CSV ixrac spesifikasiyası | UTF-8 BOM + `;`, 5 hesabat tipi |
| D10 | SRS v2 sinxronizasiya sənədi | ⚡SRS-v2 registrinin owner review-dan sonra SRS/ADR-lərə işlənməsi |

---
*Naviqasiya: [[texniki-hesabat/00-uz-mundericat]] · Növbəti: [[texniki-hesabat/02-texniki-memarliq]]*
