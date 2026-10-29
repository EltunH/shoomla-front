---
title: "ADR-0009 — Finance & cost model: event spine + consumption-based allocation, no double-entry"
type: decision
status: active
created: 2026-07-03
updated: 2026-09-23
decided: 2026-07-03
sources:
  - "[[concepts/financial-record-model]]"
  - "[[concepts/accounting-vs-operational-finance]]"
  - "prototype wiki: Cost Price, Cash Position, Materials and Stock"
  - "SoftFarm write-off model → [[sources/2026-06-17-softfarm-cpp-writeoff-act]]"
tags: [finance, cost-price, maya-deyeri, data-model, decision]
---

# ADR-0009 — Finance & cost model

## Status
**Accepted (2026-07-03).** İstiqamət istifadəçi tərəfindən təsdiqləndi; boşluqlar adversarial red-team ilə bağlandı. — **amended 2026-09-23** (bax Düzəliş 2026-09-23).

## Context
agri **farm management** proqramıdır, finance/mühasibat proqramı YOX. İstifadəçi "ön mühasibə" istəyir: yetişdirdiyi məhsulun (məs. alma) **xərcini, borcunu, dəyərini, satış qiymətini** görsün — gübrə alışı, əmək, bütün xərclər maya dəyərinə axsın. Real mühasibat (double-entry, COA, ƏDV) **təxirə salınır**; müştərinin mühasibi 1C/Odoo işlədir → agri **integration-ready** olmalıdır. Domen: dəyişməz gündəlik qeydlər, audit (old/new/reason, no-hard-delete), kopek-dəqiq bölgü, derived-not-stored data.

## Decision — üç qatlı model
**1. Financial event spine** (append-only, dəyişməz, hard-delete YOX):
`id (uuid)` · `direction (IN/OUT)` · `amount (bigint qəpik)` · `currency` · `category_id` (FK → `finance_category`, hansının boş `external_account_code` sütunu var → sonra 1C/Odoo map ucuz olsun) · `party_type + party_id` (strukturlu counterparty, sərbəst mətn YOX) · `business_date` (created/updated-dən ayrı) · `status` (DRAFT/CONFIRMED/CANCELLED/VOIDED/ARCHIVED → DB dəyərləri `DRAFT · CONFIRMED · VOID · ARCHIVED`, [[CONVENTIONS]] K-14.5 — yalnız **CONFIRMED** sayılır) · `source_module + source_entity_id` (provenance + re-export de-dup) · audit (actor/timestamp/old/new/reason). Düzəlişlər = **yeni sətir**.

**2. `cost_allocations`** (ayrı cədvəl): `event_id` · `cost_object_type` · `cost_object_id` · `basis (DIRECT | manual | driver-ref)` · `weight/amount`. **İstehlak/write-off event-inə bağlanır, alış fakturasına YOX.** Invariant: **`sum(allocated) ≤ event`** (→ spec [[texniki-hesabat/03-modullar/3.08-finance]] §3.8.2: `Σ amount = event.amount` — event ya tam bölünür, ya heç bölünmür; bölünməmiş event sətirsiz qalır və bağ hovuzuna düşür, LINT 2026-09-24); qalıq = anbar və ya explicit "bölüşdürülməmiş overhead" cost object.

**Allocation bazası = yığılan məhsulun ÇƏKİ (kq) payı** *(owner təsdiqi, 2026-07-04 — əvvəlki "ağac payı"nı əvəz edir)* (ortaq xərc üçün → bax Düzəliş 2026-09-23):
- Kvartala düşən xərc həmin kvartaldan yığılan sortlar arasında **çəki payına** görə bölünür.
- **Hədəfli xərc** (məs. yalnız 1-ci kvartala dərman/xəstəlik xərci) yalnız o kvartalın sortlarına dəyir.
- **Hər sort üçün İKİ səviyyəli maya dəyəri:** (a) **kvartal üzrə** — Golden@kvartal-1 ≠ Golden@kvartal-2 (xəstəlik xərci yalnız kvartal-1-ə düşür); (b) **ümumi bağ üzrə** — sortun bütün kvartallardan yığımının çəki-cəmi ilə. Hər sortun ayrıca maya dəyəri var.
- ~~**Yığımdan əvvəl** çəki bilinmədiyi üçün maya **planlanan yield çəkisi ilə təxmin edilir (≈ işarəsi)**; yığım faktı (mandatory sort+kq breakdown) gələndə dəqiqləşir.~~ → bax Düzəliş 2026-09-23
- Qeyd: ~~WAC~~ → bax Düzəliş 2026-09-23 (inventar dəyərləndirmə) **sərf olunan materialın dəyərini** verir; çəki-payı isə o dəyəri **sortlara paylayır** — ikisi ayrı mərhələdir.

**3. Read-time derivation** → maya dəyəri per kg/sort, rentabellik, cash position (alacaq/verəcək/nisyə/olacaq pul).

## Əlavə qərarlar (red-team düzəlişləri + istifadəçi seçimləri)
- ~~**İnventar dəyərləndirmə = weighted-average** (input×vahid üzrə). *(İstifadəçi seçimi.)* Maya dəyəri per kg buna bağlıdır.~~ → bax Düzəliş 2026-09-23
- **Pul = bigint qəpik** (integer minor units); `numeric(18,2)` ziddiyyəti bunun XEYRİNƏ bağlandı. Derived RATE-lər (₼/kg) yüksək dəqiqliklə hesablanır, yalnız real məbləğə vurulanda qəpiyə yuvarlaqlanır. Bölgü = integer **largest-remainder** (125 qəpik ÷ 2 → 63 + 62; ~~qalıq sonuncuya~~ → qalan qəpik ən böyük kəsr qalığına, bərabərlikdə sətir sırası ilə — dəqiq qayda [[texniki-hesabat/03-modullar/3.00-evrensel-qaydalar]] §3.0.1(e), LINT 2026-09-24); **float qadağan**.
- **Plan vs Fakt = İKİ ayrı qeyd** (bir sətrin DRAFT→CONFIRMED-i YOX); fərq derived. İş planı **pul event-i deyil**.
- **`payment_application`** (open-item link): nisyə/receivable event-ini sonrakı ödənişlərə bağlayır → aged alacaq/verəcək (net balans ΣIN−ΣOUT kifayət etmir).
- ~~**Season-close snapshot**: owner ilk dəfə maya/rentabellik hesabatına baxandan sonra rəqəm **dondurulur**; sonrakı düzəliş bağlı mövsümü səssizcə dəyişmir.~~ → bax Düzəliş 2026-09-23
- **Stock movements = ayrı append-only ledger** (vahid = gram), financial event-lərə `source_entity_id` ilə bağlı. Standing-trees derived stock kimi qalır (saxlanmır).

## Consequences
**Müsbət:** rentabellik doğruluğu + 1C/Odoo-ya təmiz export (data ledger-uyğun formada); immutability/audit domeni event spine-ə nativdir.
**Xərc:** əsl mürəkkəblik **derivation engine-dədir** (largest-remainder, ~~WAC~~ → bax Düzəliş 2026-09-23, rate-precision, sort splits) — bu MVP-də ilk gündən gəlir, çünki maya dəyəri məhsulun ÖZÜDÜR. Golden-value testlərlə örtülür → [[decisions/0011-build-conventions]].

## Alternatives Considered
- **Cost allocation-ı transaction sətrinə "bişir"** — rədd: multi-object split (600→400/200) və immutability-ni pozur, 1C export-u korlayır.
- **İndi double-entry (COA + journal_entries + journal_items)** — rədd: owner mühasibi 1C işlədir; solo dev-in double-entry invariant-lərini saxlaması YAGNI/over-engineering.

## Revisit when
- Owner agri-nin ÖZÜNÜN statutar kitab olmasını istəsə → spine üstünə ledger əlavə et.
- VAT-registered + in-app ƏDV → event-ə nullable tax bloku (append-only, ucuz).
- Read-time derivation yavaşlasa → closed-season snapshot materialize.
- İkinci valyuta → currency kodu onsuz da saxlanılır; conversion maşınını əlavə et.

## Düzəliş 2026-09-23

> ADR tarixi qeyddir — orijinal mətn saxlanılır; köhnəlmiş sətirlər yuxarıda ~~üstündən xətt~~ ilə işarələnib. Aşağıdakı dəyişikliklərin hər birinin öz tarixi var; 2026-09-23 onların bu ADR-ə köçürülmə tarixidir.

- **İnventar dəyərləndirməsi WAC deyil — partiya-səviyyəli uçot, seçim defaultu FIFO** (⚡#4, owner 2026-07-17): hər alış sətri öz qiyməti ilə partiyadır; sərf mənbə sətrinin qiyməti ilə mayaya düşür; default ən köhnə partiya, istifadəçi Tamamlada başqasını seçə bilər. Qiymətsiz partiya → «maya NATAMAM». Mənbə: [[texniki-hesabat/_konvensiya]] ⚡#4.
- **Yığımdan əvvəl maya göstərilmir** (⚡#21, 2026-07-13): fakt yoxdursa boşdur; «planlanan yield ilə ≈» ləğv olunub. Mənbə: [[texniki-hesabat/_konvensiya]] ⚡#21.
- **Season-close snapshot yoxdur** (prototip 2026-09-22 ⑦): bağlanan sezonun mayası kopyalanmır; bağlama qapıdır (yenidən açma = Sahib + səbəb + audit), bağlanma anındakı rəqəm audit sətrinə yazılır. Mənbə: [[texniki-hesabat/_konvensiya]] §2 və «⚡SRS-v3» bölməsi.
- **Ortaq (hədəfsiz) xərc kvartallar/məhsullar arasında hektar payı ilə** bölünür; kvartal daxilində sortlar arası **çəki payı qalır** (prototip 2026-09-22 ⑤ + 2026-09-23 C-1, Handoff R-07b). Hədəfli xərc qaydası dəyişməyib.
- **Cavan kvartalın xərci = Sərmayə** (IAS 16; Handoff R-07e) — mayaya düşmür. **Yığımsız (0 kq) bağlanan sezonun xərci → avto Ziyan** (dövrün xərci) (prototip 2026-09-23).
- Sezon modeli `(bağ, məhsul)` → [[decisions/0004-crop-season-first-class]] «Düzəliş 2026-09-23».
- Mənbə (hamısı üçün): [[syntheses/lint-2026-09-23-design-view]] §3 («tarixlə həll edilənlər») və §4.
