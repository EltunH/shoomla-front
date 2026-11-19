---
title: "ADR-0009 — Finance & cost model: event spine + consumption-based allocation, no double-entry"
type: decision
status: active
created: 2026-07-03
updated: 2026-10-20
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
**Accepted (2026-07-03).** İstiqamət istifadəçi tərəfindən təsdiqləndi; boşluqlar adversarial red-team ilə bağlandı. — **amended 2026-09-23** (bax Düzəliş 2026-09-23) · **2026-10-20** (bax Düzəliş 2026-10-20) · **2026-11-05** (bax Düzəliş 2026-11-05) · **2026-11-14** (bax Düzəliş 2026-11-14).

## Context
agri **farm management** proqramıdır, finance/mühasibat proqramı YOX. İstifadəçi "ön mühasibə" istəyir: yetişdirdiyi məhsulun (məs. alma) **xərcini, borcunu, dəyərini, satış qiymətini** görsün — gübrə alışı, əmək, bütün xərclər maya dəyərinə axsın. Real mühasibat (double-entry, COA, ƏDV) **təxirə salınır**; müştərinin mühasibi 1C/Odoo işlədir → agri **integration-ready** olmalıdır. Domen: dəyişməz gündəlik qeydlər, audit (old/new/reason, no-hard-delete), kopek-dəqiq bölgü, derived-not-stored data.

## Decision — üç qatlı model
**1. Financial event spine** (append-only, dəyişməz, hard-delete YOX):
`id (uuid)` · `direction (IN/OUT)` · `amount (bigint qəpik)` · ~~`currency`~~ (bax Düzəliş 2026-10-20) · `category_id` (FK → `finance_category`, hansının boş `external_account_code` sütunu var → sonra 1C/Odoo map ucuz olsun) · `party_type + party_id` (strukturlu counterparty, sərbəst mətn YOX) · `business_date` (created/updated-dən ayrı) · `status` (DRAFT/CONFIRMED/CANCELLED/VOIDED/ARCHIVED → DB dəyərləri `DRAFT · CONFIRMED · VOID · ARCHIVED`, [[CONVENTIONS]] K-14.5 — yalnız **CONFIRMED** sayılır) · `source_module + source_entity_id` (provenance + re-export de-dup) · audit (actor/timestamp/old/new/reason). Düzəlişlər = **yeni sətir**.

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
- ~~**`payment_application`**~~ (bax Düzəliş 2026-10-20) (open-item link): nisyə/receivable event-ini sonrakı ödənişlərə bağlayır → aged alacaq/verəcək (net balans ΣIN−ΣOUT kifayət etmir).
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
- Read-time derivation yavaşlasa → closed-season snapshot materialize. — **ekip haqqının örtüyü üçün açıldı** (bax Düzəliş 2026-11-14).
- İkinci valyuta → ~~currency kodu onsuz da saxlanılır;~~ (bax Düzəliş 2026-10-20 — sütun yoxdur) conversion maşınını əlavə et.

## Düzəliş 2026-09-23

> ADR tarixi qeyddir — orijinal mətn saxlanılır; köhnəlmiş sətirlər yuxarıda ~~üstündən xətt~~ ilə işarələnib. Aşağıdakı dəyişikliklərin hər birinin öz tarixi var; 2026-09-23 onların bu ADR-ə köçürülmə tarixidir.

- **İnventar dəyərləndirməsi WAC deyil — partiya-səviyyəli uçot, seçim defaultu FIFO** (⚡#4, owner 2026-07-17): hər alış sətri öz qiyməti ilə partiyadır; sərf mənbə sətrinin qiyməti ilə mayaya düşür; default ən köhnə partiya, istifadəçi Tamamlada başqasını seçə bilər. Qiymətsiz partiya → «maya NATAMAM». Mənbə: [[texniki-hesabat/_konvensiya]] ⚡#4.
- **Yığımdan əvvəl maya göstərilmir** (⚡#21, 2026-07-13): fakt yoxdursa boşdur; «planlanan yield ilə ≈» ləğv olunub. Mənbə: [[texniki-hesabat/_konvensiya]] ⚡#21.
- **Season-close snapshot yoxdur** (prototip 2026-09-22 ⑦): bağlanan sezonun mayası kopyalanmır; bağlama qapıdır (yenidən açma = Sahib + səbəb + audit), bağlanma anındakı rəqəm audit sətrinə yazılır. Mənbə: [[texniki-hesabat/_konvensiya]] §2 və «⚡SRS-v3» bölməsi.
- **Ortaq (hədəfsiz) xərc kvartallar/məhsullar arasında hektar payı ilə** bölünür; kvartal daxilində sortlar arası **çəki payı qalır** (prototip 2026-09-22 ⑤ + 2026-09-23 C-1, Handoff R-07b). Hədəfli xərc qaydası dəyişməyib.
- **Cavan kvartalın xərci = Sərmayə** (IAS 16; Handoff R-07e) — mayaya düşmür. ~~**Yığımsız (0 kq) bağlanan sezonun xərci → avto Ziyan** (dövrün xərci) (prototip 2026-09-23).~~ → bax Düzəliş 2026-10-20.
- Sezon modeli `(bağ, məhsul)` → [[decisions/0004-crop-season-first-class]] «Düzəliş 2026-09-23».
- Mənbə (hamısı üçün): [[syntheses/lint-2026-09-23-design-view]] §3 («tarixlə həll edilənlər») və §4.

## Düzəliş 2026-10-20

> LINT 2026-10-20 — repo (`main` = `df6364b`) və owner qərarları ilə uzlaşdırma; köhnə sətirlər yuxarıda ~~üstündən xətt~~ ilə işarələnib.

- **Valyuta sütunu yoxdur** — `financial_events`-də (və heç bir cədvəldə) `currency` yoxdur; bütün məbləğlər **AZN qəpik** `bigint`-dir (K-04). «İkinci valyuta → currency kodu onsuz da saxlanılır» doğru deyil: qeyri-AZN müştəri (bəyan edilən BƏƏ / Polşa / Ukrayna — [[code-sessions/OWNER-QERARLAR-2]] §39) gəlməzdən əvvəl sütun + migration lazımdır. Mənbə: repo migration-ları (`grep currency` — 0 nəticə).
- **`payment_application` cədvəli yoxdur** — ödənişin adlı örtüyü `payment_targets`-dədir (`payment_id`, `seq`, `event_id` \| `opening_id`, `amount`); qalan hissə FIFO ilə oxu anında bölünür, saxlanmır (`finance/utils/debt-allocation.helper.ts`, R-24); alacaq yaşı qeydin tarixindən törəmədir ([[code-sessions/OWNER-QERARLAR-2]] §30).
- ~~**Yığımsız sezon → avto Ziyan yoxdur** — owner [[code-sessions/OWNER-QERARLAR-2]] §34 Q5 c (2026-10-06): maya «—», «Ziyan» adı/bayrağı yoxdur; owner Ziyan jurnalını sonra verəcək, onda yenidən baxılır. Kod: `CreateMayaFunctions`, `SeasonCloseCheck.NO_HARVEST`.~~ → bax Düzəliş 2026-11-05.
- **Status dəsti** — DB enum `fin_status` = `CONFIRMED · VOID` (DRAFT/ARCHIVED kodda yoxdur).

## Düzəliş 2026-11-04

- **Bar ili (R-07e):** cavan kvartal qaydası qalır; bar ili ~~alma ənənəvi (hektara < 400 ağac) əkmə ili + 4, qalanı + 2~~ → **hamısında ilk əkmə ili + 2, Sahib kvartal üçün öz ilini yaza bilər** — «OQ2 §49 Z-09» ([[code-sessions/OWNER-QERARLAR-2]] §49). Maya törəmədir: dəyişiklik bağlı sezonlara da dərhal düşür. Kod: miqrasiya `ParcelBearingYear` (`parcels.bearing_year`, `season_parcel_years`).

## Düzəliş 2026-11-05

- **Yığımsız sezon → avto Ziyan** — «OQ2 §49 Z-01» ([[code-sessions/OWNER-QERARLAR-2]] §49: **b**; [[code-sessions/SUALLAR-2026-11-04]] №1). Bağlı sezonun **yetkin** kvartalları heç nə yığmayıbsa (cavan kvartalın yığımı sayılmır — P:14492 «mayaya girən yığım faktı»), yetkin kvartallardakı xərc (maya hovuzuna düşəcək məbləğ, P:14434 `costAllP`; cavan kvartal xərci Sərmayə qalır, R-07e) Ziyan jurnalında Məhsul sətri kimi görünür, tarixi sezonun son günü; xərc 0 → sətir yoxdur. Ziyan **xərc deyil**: maya, mənfəət, kassa dəyişmir — xərc qeydləri olduğu kimi qalır, sətir məlumatdır. Bir yığım faktı olan sezonda yığımsız kvartalların xərci mayaya girmir və Ziyan yazılmır (P:14492).
- **Snapshot yoxdur qalır** (Düzəliş 2026-09-23): sətir **törəmədir** (`season_no_harvest_loss`, `damage_journal_rows`), cədvələ yazılmır — yenidən açma onu götürür, gec qeyd (R-07f) mayanı dəyişdiyi kimi onu da dəyişir. Bağlama anındakı məbləğ bağlama audit sətrindədir (`noHarvestLoss`). Prototip sətri bağlamada saxlayır (P:7311-7316) — fərq budur.
- **Y4 tikişi:** «yığım bitdi»dən sonra növbəti sezona keçən hissə (DH:249) çıxılmalıdır; Y4 qurulmayıb ([[code-sessions/PLAN-dizayn-sync]] T-5.2) — indi heç nə çıxılmır, T-5.2 `season_no_harvest_loss`-da çıxır.
- **Qiymət (K-19):** yığımsız hər bağlı yetkin sezon oxuda bir xərc hesabıdır (~25 ms); heç yığım yazmayan bağda bütün tarix səhifəsi 4 belə sezonla p95 153–182 ms (300 ms-in 51–61 %-i), yığım yazan bağda 80–96 ms. Saxlanan sətir O(1) olardı, amma məbləği bağlama anına dondurardı — owner-ə açıq sual.
- Kod: miqrasiyalar `CreateDamageJournal`, `AddNoHarvestDamage`; `SeasonCloseCheck.NO_HARVEST` amber qalır.

## Düzəliş 2026-11-14
- **Ekip haqqının örtüyü proyeksiyadır — `wage_covers`** (W8 T-8.3g g3, [[code-sessions/PLAN-dizayn-sync]] «T-8.3g»; CONVENTIONS K-19.4 ②, K-20.2, K-08). Səbəb ölçüdür: açıq haqq («məbləğ > canlı haqq ödənişlərinin hədəf cəmi») oxunanda bağın **bütün** haqları və **bütün** hədəfləri keçilirdi — tarixlə xətti (T-8.3e: `open_wage_dues` 3 bağ 237 ms, payroll-today.all p50 398 ms, 300 ms büdcədən çox); örtücü indekslər (①) səs-küy daxilində heç nə dəyişmədi (g1: 162.5 → 158.0 ms p50).
- **Həqiqət dəyişmir:** hadisə append-only qalır (`paid` yaranma anının faktıdır), bölgü ödənişin öz məzmunudur (`payment_targets`); `wage_covers (amount, covered)` törəmədir, əllə yazılmır. Yeganə yazan `wage_covers_sync` — adı çəkilən haqların örtüyünü həqiqətdən **yenidən hesablayır** (delta yox; idempotent), servis onu haqqın yaranması, haqq ödənişi və onun ləğvi ilə eyni transaction-da çağırır. **Trigger yox** (ADR-0011 §2 pozulmur). Sapma yoxlaması `wage_cover_drift(org)`.
- **Deploy qeydi:** backfill miqrasiyadadır; miqrasiyadan sonra köhnə app nüsxəsi haqq ödənişi yazsa proyeksiyanı yeniləməz → miqrasiya API dayanmışkən işləsin və ya yeni app qalxandan sonra `wage_cover_drift` boş yoxlansın.
- **Geri qaytarma (rollback) — 2026-11-16, review fix 1:** T-8.3g-dən köhnə image yeni sxemdə **xətasız işləyir**, amma `wage_covers`-i yeniləmir → proyeksiya səssizcə sapır. Ona görə bu buraxılışdan geriyə yalnız runbook §3 **variant 2**: əvvəl `1790393400000`, sonra `1790393300000` revert, sonra köhnə image (irəli gedəndə backfill yenidən işləyir). Köhnə image artıq yeni sxemdə nəsə yazıbsa → **API dayanmışkən** tam yenidənqurma `wage_covers_sync(org, NULL)` (kilidsizdir; işləyən API-nin ödənişini köhnə görüntü ilə üstələyə bilər). Hər deploy və rollback-dan sonra yoxlama əmri (0 sətir) — repo `docs/runbook.md` §2 «Projection check»; migrate addımına log əlavə olunmayıb (sənədli əmr minimal seçimdir).
- Owner üçün məlumat: davranış və API müqaviləsi dəyişmir; owner qərarı tələb olunmur (K-19.4 ② CONVENTIONS-da icazəlidir).
