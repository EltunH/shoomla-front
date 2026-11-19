---
project: agri-api
created: 2026-09-25
status: bitdi (F-1…F-20 ✅) — `main` push `fcc260b` (2026-09-26)
branch: "field-work (main 0747659-dən)"
tags: [plan, field-work, work-entries, wage, harvest, norma, dose]
---

# Plan — Həftə 7: `field-work` (sahə işləri: səhər plan · axşam «Tamamla» · ləğv · jurnal)

> K-18 planı. [[PLAN-materials]]-in üstündədir. Mənbələr: [[texniki-hesabat/03-modullar/3.06-field-work]] (F6) · [[texniki-hesabat/03-modullar/3.00-evrensel-qaydalar]] 3.0.1(c)(e) · 3.0.4 · 3.0.5 · [[texniki-hesabat/04-rollar-rbac]] (04) · [[texniki-hesabat/03-modullar/3.10-registry]] qeyd ¹ ² · prototip `claude_design_logic_view/agri FMS.dc.html` (PROTO) · `wiki/Backend Handoff.md` (HO).
> **Owner (2026-09-25, çat):** «tövsiyənə uyğun davam et» → §15 Q5 = a (3.06). Plan owner-ə göstərilir, amma **cavab gözlənilmədən icra olunur** (owner göstərişi); suallar [[OWNER-QERARLAR]] §16-dadır — hər biri default ilə, cavab fərqli olsa geri dönülür.
> Kodun vəziyyəti: `main` = `origin/main` `0747659`. `NavModule.FIELD_WORK` matrisdə var (S/M FULL · Mh/B READ_EXPORT · O READ+CREATE+UPDATE · A NONE). `DocNoService` `FIELD_WORK` (`Sİ-`) seriyası hazırdır, çağırılmır. Kataloqlar hazırdır: `task_types` (vahid, `needs_material`; vahidsiz = müşahidə), `worker_categories` (`DAILY|MONTHLY`, `rate`, `rate_female`), `employees` (aylıq). `StockLedgerService.take` (FIFO, material kilidi) hazırdır.

## Bu fazada OLMAYANLAR

| Nə | Niyə indi yox | Harada |
|---|---|---|
| Avto «Əmək» maliyyə qeydi (Məsrəf/Sərmayə + hədəf sətirləri), `verildi`-də kassa çıxışı, **R-01 `OVERDRAFT`**, işçi borcu (R-24) | Maliyyə cədvəlləri və kassaya giriş yolları yoxdur ([[PLAN-materials]]-dəki R-01 qərarı ilə eyni səbəb). İş qeydi haqq sahələrinin hamısını saxlayır (`wage_share`, `wage_status`, `is_capex`, tapşıran/ödəyən); maliyyə modulu hadisəni `complete` yoluna əlavə edir. Prod data yoxdur → backfill lazım deyil | 3.08 finance |
| Sezonun bağlanması/yenidən açılması və **R-07f** (bağlı sezona gec qeyd → səbəb) | Bağlama R-07d avto-Ziyan yazır (maliyyə). Heç bir sezon bağlana bilmədiyi üçün R-07f indi boş yoxlama olardı | 3.08 finance |
| Texnika (`machine_id`, motor-saat, aqreqat cütü), sürücü əməyi, **yanacaq** (`YN-`) | `machinery` MVP-1-də deyil (owner 2026-08-11, 7 modul) | 3.12 |
| PHI xəbərdarlığı (R-30), REI, `phi_mode=block` 423 | Prototipdə yalnız xəbərdarlıqdır və saxlanmır (PROTO:12581-12590); `block` rejimi `org_settings` tələb edir. Mənbə data (çiləmə tarixi + material `phi_days`) bu fazada yaranır — sonra read-time hesablanır | 3.13 / 3.16 |
| R-52 dövr kilidi, `cfgNormPct`/`cfgDozaPct` tənzimləməsi, bağın əl norması (`userTaskNorm`) | `org_settings` yoxdur (3.16). Hədlər indi sabit 20% (B9 default, `cfgDozaPct` default) | 3.16 |
| Jurnal CSV ixracı (`POST /export`) | ADR-0013: ixrac BullMQ-dadır, app tərəfi yoxdur | ümumi ixrac işi |
| Aqronomun oxuları | D26⑥: Aqronom yalnız Aqronomluğu görür; 3.11 MVP-1-də deyil | 3.11 |
| Operatorun kvartal referens-oxusu | 3.03:42 «O referens-oxu ⏳» — sual §16 Q4; fail-closed qalır | owner |
| «Davam et» zənciri üçün sütun | Prototip yalnız plan mətninə istinad yazır (PROTO:12824-12831); ayrıca endpoint də yoxdur (F6 3.6.3) | — |
| Tamamlanmış qeydin void yolu | F6 q.16 ⏳ (3.0.6 kaskad) | owner |

## Qərarlar (architect; owner-ə aid olanlar [[OWNER-QERARLAR]] §16-da)

| # | Qərar | Mənbə / səbəb · rədd edilən |
|---|---|---|
| F-a | **Cədvəllər:** `work_plans` (səhər planı = bir briqadanın bir günü: bağ, tarix, `client_uuid`, günəmuzd cəmi) → `work_plan_workers` (günəmuzd sətirləri: kateqoriya, say, cins, dərəcə) · ~~`work_plan_staff` (adbaad aylıq işçilər)~~ (**LINT 2026-10-20, kod:** ayrıca cədvəl yoxdur — adbaad aylıq işçi `work_plan_workers` sətridir, `employee_id` ilə) → `work_entries` (kvartal sətri: `Sİ-№`, `wage_share`, status, fakt…) → `work_entry_attendees` · `work_entry_harvests`. Route `/v1/work-entries` | F6 3.6.2-dəki `group_id/group_n` + hər sətirdə crew əvəzinə. **Səbəb:** prototip crew-u hər fan-out sətrinə kopyalayır (PROTO:11889); tabeldə adam-gün N dəfə sayılardı. Plan cədvəli briqadanı bir dəfə saxlayır. **Spec-dən sapma** |
| F-b | **Material sərfi ayrıca cədvəl DEYİL:** `stock_movements` `kind = FIELD_WORK`, `source_id` = iş qeydi (sayım/yararsız nümunəsi). Sərf dəyəri oxu anında view-dan (`stock_line_value`). Enum-a `ALTER TYPE … ADD VALUE` | K-05 bir həqiqət mənbəyi. **Rədd:** F6-nın `work_entry_material_uses` — ledger-in dublikatı olardı. **Spec-dən sapma** |
| F-c | **Fan-out haqqı largest-remainder ilə** (3.00 (e), owner §9): `wage_total` = Σ say × dərəcə (günəmuzd sətirləri); N sətrə bərabər çəki, qəpik-dəqiq. Hesablama serverdədir, client-in payı qəbul edilmir | 3.0.1(e) · 3.0.9(8). **PROTO-dan sapma:** prototip `round2(total/N)` + sonuncu = qalıq (PROTO:11878-11881) — 3.00-da səhv adlandırılıb |
| F-d | **Dərəcə:** kateqoriyanın `rate`-i (qadın → `rate_female ?? rate`), sorğuda `rate` verilsə əl override (F6 q.6). Kateqoriya `DAILY` olmalıdır; aylıq işçilər ada görə (`staffIds`) — say yox (log 08-11·7) | PROTO:11738-11739 · F6 q.6 |
| F-e | **Plan validasiyası:** kvartal (canlı, həmin bağ), iş növü (canlı, aktiv), sort (varsa) seçilmiş cərgələrdə **canlı əkmədə** olmalıdır (overlap), `rowRanges` `[{fromRow,toRow}]` kvartalın cərgə sayı daxilində (əkmə ilə eyni forma); Σ baş sayı (say + adbaad) > 0; yığım (`HARVEST`) tarixi kvartalın ən erkən canlı əkməsindən əvvəl → 422 R-17. Gələcək tarix planı olar | F6 q.4-7, 3.6.5 · PROTO:11769-11775, :11848-11852. **Rədd:** `int4range` (P-b ilə eyni səbəb — iki forma olardı) |
| F-f | **`Sİ-` nömrəsi** hər kvartal sətrinə, `DocNoService` ilə ardıcıl (plan sətirlərinin sırası ilə) | 3.0.5 · F6 q.17 |
| F-g | **Retry:** `work_plans (org_id, client_uuid)` unikal; təkrar sorğu eyni planı qaytarır (paralel təkrar — unikal indeks + yenidən axtarış) | 3.0.5 |
| F-h | **Tamamla** (`POST /:id/complete`) — bir transaction: şərti `PENDING → COMPLETED/PARTIAL` (0 sətir → 409 `STALE_UPDATE`); tarix > bu gün → 422 `3.0.9-3`; kvartal silinibsə → 422. **Ölçülən iş:** `actualMilli > 0` (iş vahidinin mində biri). **Müşahidə** (vahidsiz): `note` məcburi, `outcome` `COMPLETED | PARTIAL`, miqdar/material yoxdur. **Yığım** (`HARVEST` system key): `harvest[{varietyId, quantityGram > 0}]` məcburi, sort kvartalın canlı əkməsindən, fakt = Σ (gram = kq-ın mində biri) | F6 q.2, 3.6.5 · PROTO:12729-12743. **PROTO-dan sapma:** prototip yığımı vahidə görə tanıyır (`kq`), biz `HARVEST` açarı ilə (kq-lı başqa iş yığım sayılmır); prototip 0 faktı buraxır — spec «qty > 0» (sual §16 Q5) |
| F-i | **Sərf** `materials[{materialId, batchId?, quantityMilli}]`: `batchId` verilsə həmin partiya (spesifik identifikasiya, owner 07-17), yoxsa FIFO; eyni partiyadan cəm ≤ qalıq, əks halda 409 `STOCK_INSUFFICIENT`. `StockLedgerService`-ə partiya seçimli çıxım əlavə olunur (material kilidi eyni). `needs_material` iş növündə sərf boşdursa `noMaterialReason` ≥ 3 məcburi (ayrıca sütun, nota yapışdırılmır) | F6 q.8 · PROTO:12494-12542. **PROTO-dan sapma:** «[materialsız: …]» nota yazılmır — ayrıca sahədir |
| F-j | **Norma (R-27):** son 10 tamamlanmış qeyd (eyni bağ + iş növü + vahid, fakt > 0, baş sayı > 0), `fakt ÷ baş sayı` medianı; < 5 qeyd → yoxlama yoxdur; fakt/baş < median × 0.8 → `belowNormReason` ≥ 3 məcburi, `below_norm` jsonb yazılır, status dəyişmir. **Baş sayı = günəmuzd say + adbaad aylıq** (prototip). Hesab SQL-də (`percentile_cont` yox — tam ədəd müqayisəsi) | F6 q.9 · PROTO:12653-12684. **Spec-dən sapma:** F6 «Σ günəmuzd say» deyir, prototip hamını sayır (sual §16 Q3) |
| F-k | **Doza (R-36):** materialın `dose_norm_milli + dose_unit`-u varsa: `/100L` yalnız `solutionMilli > 0` verildikdə (fakt = sərf ÷ su × 100); `/ha` — seçilmiş cərgələrin sahəsi, yoxsa kvartalın sahəsi (`parcel_figures`, SQL); kənarlaşma > 20% → `doseReason` ≥ 3, `dose_deviation` jsonb; **blok yoxdur**. Litrlik materialda sərf > su → «fiziki mümkün deyil» kənarlaşma. Müqayisə tam ədədlə (BigInt), float yox. Vahid ailəsi uyğun gəlmirsə (məs. kq material + ml/100L) yoxlama aparılmır | F6 q.11 · PROTO:12597-12636 |
| F-l | **Haqq:** `wageStatus` `PAID | PAYABLE`, `isCapex`; haqqı > 0 olan sətirdə: PAID → `assignedById` + `paidById`, PAYABLE → `assignedById` (həmin bağın aktiv işçiləri). **Operator:** haqq sahələri qulaqardı → `PAYABLE`, capex yox, şəxs yox (R-21, PROTO:12548-12557) | F6 q.13 · 3.0.1(c) |
| F-m | **İştirakçılar** (`attendeeIds`): həmin bağın aktiv işçiləri (adbaad, aylıq) — tabelin mənbəyi | F6 q.14 · PROTO:12396-12405 |
| F-n | **Ləğv** (`POST /:id/cancel`, səbəb ≥ 3): yalnız `PENDING`, şərti UPDATE; stok toxunulmayıb | F6 q.16 |
| F-o | **RBAC:** `NavModule.FIELD_WORK` — oxu S Mh M O B · plan (CREATE) S M O · tamamla (UPDATE) S M O · ləğv (VOID) S M · norma helper UPDATE. **Tabel** — yeni subyekt `FieldWorkSubject.ATTENDANCE`: S Mh M oxuyur; O/B ⏳ (`RBAC_PENDING`), A yox. **Pul** (dərəcə, `wage_total`, `wage_share`, sərf dəyəri) FINANCE READ-i olmayan rola göndərilmir (M-p nümunəsi; sual §16 Q2) | F6 3.6.3 · 04:72, :86, :181 |
| F-p | **Operatorun form oxuları** (FORM_SELECT_GAP bağlanır): Operator READ — employees (ad-siyahı, `salary` yox), worker-categories (`rate` yox), task-types, units, varieties, products, materials kataloqu. Aqronom ⏳ qalır (3.11) | 3.10:66 qeyd ² · rbac-matrix `FORM_SELECT_GAP` |
| F-q | **Audit:** `sourceModule` `field-work`; `work_entry_planned` (hər sətir), `work_entry_completed` (fakt, haqq, bayraqlar + partiya-partiya sərf diff-i), `work_entry_cancelled` | 3.0.6 · F6 3.6.7 audit |
| F-r | **Kvartal etiketi snapshot-u:** `parcel_no` (planlanan anda `parcels.position`) — silinmiş kvartalın `position`-u NULL olur, köhnə qeyd adını itirməsin | F6 3.6.2 `kvartal_label` · 3.03 q.9 «tarixi jurnal istinadları toxunulmaz» |

## Alt-tasklar

Hər task: typecheck · lint · hədəfli spec (`^Tests:` sətri oxunur) · mutasiya (`tools/mutate.sh`, kompilyasiya olunmalı, qırmızı testin adı oxunur) · commit. **Hər yeni FK-dan sonra `two-org-isolation.spec`** (ALINMADI №62). Tam `yarn test` — F-16-da. Ölçmələr lokal Docker-də, p95 büdcəsi 300 ms-ə nisbətən.

| # | Nə edilir (bir cümlə) | Necə yoxlanılır | Done |
|---|---|---|---|
| ✅ F-1 `c101972` | `work_plans`, `work_plan_workers`, `work_plan_staff`, `work_entries` cədvəlləri (RLS, kompozit FK-lar, CHECK-lər, enum-lar) + entity + tenancy registry | dump up→down boş · batareya · drift. Mutasiya: RLS off → qırmızı; CHECK silinir → qırmızı | commit |
| ✅ F-2 `4c0dd85` | Largest-remainder bölgü funksiyası (təmiz, `common/utils`) | unit: 100÷6 → 17·17·17·17·16·16; 12500÷2; 5÷8 heç biri mənfi deyil; cəm dəyişmir; bərabər qalıqda sıra. Mutasiya: floor→round | commit |
| ✅ F-3 `d5a5319` | `POST /v1/work-entries` (F-a, c–g, r): validasiya, fan-out, `Sİ-`, haqq bölgüsü, audit, retry | HTTP: 3 kvartal → 3 sətir `Sİ-001..003`, pay qəpik-dəqiq · hər qayda üçün rədd (baş sayı 0, MONTHLY kateqoriya, yad bağ, cərgə kənarı, sortsuz cərgə, R-17) · retry bir plan · rollar (Mh/B/A 403). Mutasiya ≥4 | commit |
| ✅ F-4 `39901ad` | `GET /v1/work-entries` (filtrlər) + `GET /:id` (crew, adbaad, pul maskası) | hər filtrin ayıran sətri · Operatora pul açarı yox · Mh oxuyur. Mutasiya ≥2 | commit |
| ✅ F-5 `f21d35f` | `POST /:id/cancel` (F-n) | gözləyən → CANCELLED, jurnalda qalır · ikinci ləğv 409 · səbəb 422 · Operator 403. Mutasiya ≥2 | commit |
| ✅ F-6 `cf06234` | `POST /:id/complete` — əsas: fakt, müşahidə, iştirakçılar, haqq + şəxslər, Operator məcburiyyəti, gələcək tarix, audit (+ `work_entry_attendees`) | HTTP: ölçülən tamamlanır · müşahidə PARTIAL · ikinci tamamla 409 · Operatorun PAID-i PAYABLE olur · R-26 422-ləri · gələcək 422. Mutasiya ≥4 | commit |
| ✅ F-7 `5b4bc13` | Yığım bölgüsü (`work_entry_harvests`, R-09) | split məcburi · əkilməmiş sort 422 · fakt = Σ gram. Mutasiya ≥2 | commit |
| ✅ F-8 `e4e4490` | Sərf: `FIELD_WORK` hərəkət növü + partiya seçimli çıxım + materialsız qapı + detalda sərf siyahısı | FIFO default · seçilmiş partiya · eyni partiyadan cəm 409 · materialsız səbəb 422 · stok çıxır · yarış (iki tamamla bir partiyadan). Mutasiya ≥4 | commit |
| ✅ F-9 `b6373ad` | Norma: SQL median + `GET /v1/work-entries/norma` + complete qapısı (F-j) | < 5 → passiv · 5 qeyd median · 0.8 sərhədi · ləğv/gözləyən sayılmır · səbəb 422 · `below_norm` yazılır. Mutasiya ≥3 | commit |
| ✅ F-10 `5d17a36` | Doza: cərgə-alt-çoxluğu sahəsi (SQL) + qiymətləndirmə + qapı (F-k) | /100L və /ha əl hesabı · ±20% sərhədi · su < sərf · vahid uyğunsuzluğu keçir · səbəb 422 · blok yox. Mutasiya ≥3 | commit |
| ✅ F-11 `b9204d7` | `GET /v1/work-entries/attendance` tabel (3 kart) + `FieldWorkSubject.ATTENDANCE` | adbaad gün sayı (bir gün 3 iş = 1 gün) · günəmuzd adam-gün plan başına bir dəfə · ləğv/gözləyən sayılmır · O/B 403. Mutasiya ≥2 | commit |
| ✅ F-12 `5ca6804` | Operator form oxuları + pul maskası (F-p) | Operator 7 kataloqu oxuyur, `salary`/`rate` açarı yoxdur; Aqronom 403 qalır; rbac unit testləri. Mutasiya ≥2 | commit |
| ✅ F-13 `e5b3637` | Kataloq istinadları: deaktiv/silinmiş iş növü, kateqoriya, işçi, kvartal — yeni planda 422, köhnə qeyd oxunur (F-3 öz toplu sorğusunu işlədir, `REFERENCED` lazım olmadı) | deaktiv iş növü yeni planda 422, köhnə qeyd oxunur. Mutasiya ≥1 | commit |
| ✅ F-14 `49bdce4` | Golden: haqq bölgüsü, norma medianı, doza faizləri (sabit seed → dəqiq dəyər) | K-06 — gözlənilən dəyər dəyişdirilmir | commit |
| ✅ F-15 (plan + tabel sorğusu) | Ölçmələr: jurnal siyahısı, norma sorğusu, tamamla (sərf + doza) — rəqəm + p95 payı | K-19 | commit (plana) |
| ✅ F-16 `cb5f454` | CONVENTIONS + 3.06 «✅ Kodda» + tam `yarn test` + OpenAPI + reversibility | `yarn test` 0 · migration-lar geri alınır · `openapi.json` = generasiya | commit |

## Hissə B — N2 gündəlik davamiyyət (§16 Q1 default a; F-16-dan sonra)

> Mənbə: F6 q.14 (⚡SRS-v3 N2, owner 2026-08-11) · 3.6.5 «N2 davamiyyət qapısı» · PROTO `userAttendance` (F:12191, :12224-12243) və plan qapısı (F:11859-11868) — prototip araşdırması bu sessiyada.

| # | Qərar | Mənbə / səbəb · rədd edilən |
|---|---|---|
| F-s | **Cədvəl `attendance_days`:** (bağ, gün) unikal; `staff_ids uuid[]` (adbaad aylıq işçilər), `crews jsonb [{categoryId, gender?, count}]` (günəmuzd, adsız), `note`, `status` `CONFIRMED · PENDING`, `approved_by/at`. **Redaktə olunur** (prototip: eyni günə təkrar yazı = düzəliş) — hər yazı/düzəliş/təsdiq auditə (sahə diff-i). Siyahılar jsonb/massiv, uşaq cədvəl yox (düzəliş fiziki silmə olardı — P-b presedenti); işçi/kateqoriya id-ləri serverdə yoxlanır | PROTO F:12224-12243 · F6 q.14. **Rədd:** uşaq cədvəllər (K-05 fiziki silmə) |
| F-t | **`PUT /v1/attendance-days/{day}`** (upsert, açar bağ + gün; düzəlişdə `updatedAt` optimistik kilid): gün ∈ [bu gün − 3, bu gün], əks halda 422; keçmiş günə Sahibdən başqasının yazısı → `PENDING`; Sahibin yazısı və bu günün yazısı → `CONFIRMED`; boş gün icazəlidir. `GET /v1/attendance-days?farmId&from&to` | PROTO F:12193, :12219, :12231 |
| F-u | **`POST /v1/attendance-days/{day}/approve`** — yalnız Sahib; `PENDING → CONFIRMED` şərti UPDATE | F6 q.14 «yalnız Sahib təsdiqi açır» |
| F-v | **Plan qapısı (sərt, 422 `N2`):** bağın heç olmasa bir davamiyyət qeydi varsa və plan günü ∈ [bu gün − 3, bu gün]: həmin günün qeydi olmalıdır; kateqoriya üzrə Σ plan başları ≤ Σ qeyddəki say (cins yox, kateqoriya səviyyəsi); hər `staffIds` qeydin `staff_ids`-indədir. `PENDING` qeyd də sayılır (prototip qapısı statusa baxmır). Gələcək gün (sabahın planı) qapıya düşmür | PROTO F:11859-11868 · 3.6.5 |
| F-w | **RBAC:** yeni subyekt `FieldWorkSubject.ATTENDANCE_DAYS` — yazı S M O (briqadir), oxu S Mh M O; təsdiq ayrıca subyekt `ATTENDANCE_APPROVAL` — yalnız S. B ⏳ (`RBAC_PENDING`) | §16 Q1 default |

| # | Nə edilir | Necə yoxlanılır | Done |
|---|---|---|---|
| ✅ F-17 `256a2d1` | `attendance_days` cədvəli + entity + tenancy + `PUT`/`GET` (F-s, F-t, F-w) | pəncərə 422 · keçmiş gün Operator → PENDING, Sahib → CONFIRMED · düzəliş + stale 409 · yad işçi/kateqoriya 422 · audit · rollar. Mutasiya ≥3 | commit |
| ✅ F-18 `87c2fd4` | `POST /{day}/approve` (F-u) | Sahib təsdiqləyir · Menecer 403 · ikinci təsdiq 409. Mutasiya ≥2 | commit |
| ✅ F-19 `7ef4d06` | Plan qapısı (F-v) | qeydsiz gün (qeydli bağda) 422 · başlar çox 422 · adbaad qeyddə yox 422 · cins fərqi qapını keçir · gələcək gün keçir · heç qeydi olmayan bağ keçir. Mutasiya ≥3 | commit |
| ✅ F-20 `fcc260b` | CONVENTIONS + 3.06 blokunun yenilənməsi + tam `yarn test` + OpenAPI + reversibility | `yarn test` 0 | commit |

## Owner-ə deyilməli (sapmalar)

1. **Briqada planı ayrıca cədvəldir** (F-a) — tabeldə adam-gün bir dəfə sayılır.
2. **Material sərfi ledger-dədir** (F-b), ayrıca cədvəl yox.
3. **Haqq bölgüsü largest-remainder** (F-c) — prototipdən fərqli qəpik bölgüsü ola bilər (3.00 qaydası).
4. **Yığım `HARVEST` iş növü ilə tanınır**, vahidlə yox (F-h).
5. **Materialsız səbəbi ayrıca sahədir** (F-i).
6. **Norma baş sayına aylıq işçilər də daxildir** (F-j, prototip kimi).
7. **Gələcək tarixli plan tamamlana bilməz** (F-h) — faktı hələ olmayan gün.

## İcra qeydləri

- **F-1:** schema spec 20/20; test `CHK_work_plan_workers_kind`-da NULL boşluğunu tapdı (`"rate" >= 0` NULL-u buraxırdı → `IS NOT NULL` əlavə olundu). Battery 3 cədvəl × 21 = 63 test. Dump up→down boş. Mutasiya: RLS off (10 qırmızı) · R-26 CHECK · guard trigger.
- **F-2:** unit 7 test; mutasiya 3/3 qırmızı (tie sırası, qalıq paylanmır, floor→ceil).
- **F-3:** HTTP 24 test. Mutasiya 7 effektiv qırmızı (çəki, qadın dərəcəsi, overlap, R-17, sort SQL-in iki yarısı, pul maskası); **kompilyasiya olunmayan 3 (TS6133) və effektsiz 1 sayılmadı, təkrarlandı** — effektsiz olan sort SQL-in birinci yarısı idi → «18–20» fərqləndirən testi əlavə olundu. **Sübut olunmadı:** paralel iki eyni `clientUuid` (insertIdempotent-in `created=false` qolu) — yarış testi yoxdur.
- **F-4:** HTTP 13 test; mutasiya 4/4 (sıra, bağ filtri, kvartal filtri, pul maskası). Server «son ay» default-u qoymur — UI göndərir (purchases siyahısı kimi); tərs aralıq boş siyahıdır. **Lint gate-i boruda itdi** (`yarn lint | tail` — ALINMADI №19 təkrarı), commit amend edildi; artıq gate skripti exit kodunu saxlayır.
- **F-5:** HTTP 8 test; mutasiya 3/3.
- **F-6:** HTTP 24 test (yarış testi daxil: iki paralel tamamla → 200 + 409, attendees 1 dəfə). Mutasiya 6/6; bir mutasiya mətni uyğun gəlmədi (`WHERE` sözü yox idi) — tətbiq olunmamışdı, düzəldilib təkrarlandı. Haqqı 0 olan sətirdə haqq sahəsi göndərmək 422 R-26 (səssiz atılmır). `wageStatus/isCapex/şəxslər` pul məbləği deyil — Operatora da görünür.
- **F-7:** HTTP 9 test; mutasiya 5/5. Test səhvi: `it.each` cədvəli `beforeAll`-dan ƏVVƏL qiymətləndirilir — `gala` `undefined` idi (DTO 422). Cədvəl gövdələri funksiya edildi (kod düzgün idi).
- **F-8:** HTTP 13 test (yarış: iki sətir eyni partiyanın son 1 L-i üçün → 200 + 409). Mutasiya 5/5; «pick-dən sonra qalan» mutasiyası əvvəlcə effektsiz olardı → fərqləndirən test (1.8 + 1.5 → 409) əvvəlcədən əlavə olundu. **Migration dərsi:** TypeORM gözləyən migration-ları BİR transaction-da işlədir; yeni enum etiketi eyni transaction-da DDL-də (view) işlədilə bilməz → sərf oxusu runtime sorğusudur (`StockLedgerService.usedBy`), view yox; `down` tipi yenidən qurur (2 view `pg_get_viewdef` ilə saxlanıb bərpa olunur) — dump up→down boş. `sum(bigint)` = numeric → `stock_line_value` üçün `::bigint` cast.
- **F-9:** unit 6 + HTTP 9 test; mutasiya 5/5 integration + 1 unit. Median seçimi SQL-də (son 10, `completed_at DESC` — «son 10 tamamlanmış»; plan tarixi yox), müqayisə TS-də BigInt kəsrlə (plan «SQL-də» deyirdi — dəqiqlik üçün dəyişdi). `status = 'COMPLETED'` şərti `actual_milli > 0` ilə üst-üstə düşür (gözləyən/ləğv/müşahidədə fakt NULL) — ayrıca mutasiya ilə sübut olunmur, qismən indeksə xidmət edir. Norma altı olmayan faktla gələn səbəb saxlanmır (UI köhnə median ilə göndərə bilər). **Test səhvi:** `done()` köməkçisi tarix qurarkən norma altı düşən sətirlərə səbəb vermirdi (kod düzgün 422 verdi). **Proses səhvi:** jest `grep`-ə boru ilə verildi, uğursuz test commit-ə getdi → amend; `itest.sh` exit kodunu saxlayır. **Açıq:** istifadəçi iş növünün vahidi dəyişsə köhnə faktlar başqa vahiddə qalır → F-13-də «qeydi olan iş növünün vahidi dəyişmir» guard-ı (M-5b analoqu).
- **F-10:** unit 7 + HTTP 7 test; mutasiya 6/6 (sahə alt-çoxluğu, hədd, səbəb, məhlul, vahid ailəsi, «fiziki mümkün deyil»); 1 kompilyasiya olunmayan mutasiya sayılmadı, təkrarlandı. Sahə `parcel_area_cm2`-dən (cərgə qrupu üzrə xətti) — hədəf cərgələrin sayı qrup-qrup SQL-də. Dəqiqlik: fakt × bölən və norma × bölən BigInt müqayisəsi; faiz yalnız göstərmək üçün yuvarlaqlaşdırılır. Doza kənarı olmayan sətirdə göndərilən səbəb saxlanmır.
- **F-11:** HTTP 10 test; mutasiya 4/4. Qazanılan = plan-in TAMAMLANMIŞ sətirlərinin payları, plan-in günəmuzd sətirlərinə baş × dərəcə çəkisi ilə largest-remainder (ləğv sətrinin payı sayılmır; prototip tabeli fan-out-da adam-günü N dəfə sayırdı — PROTO:12162-12187). Yeni RBAC subyekti `field-work:attendance` (S/Mh/M READ; O/B `RBAC_PENDING`, A yox); `PERMISSION_SUBJECTS` 22 → 23. **Sübut olunmadı:** tabeldə pul maskası — oxuya bilən 3 rolun hamısı maliyyə görür, maskanı test edəcək rol yoxdur.
- **F-12:** Operator 7 kataloqu oxuyur (employees `salary`-siz, worker-categories `rate/rateFemale`-siz); `FORM_SELECT_GAP` yalnız Aqronom üçün qalır (3.11). `seesMoney` `auth/models/rbac/`-a köçdü (registry də işlədir). 7 integration testi «Operator 403» → «Operator 200» dəyişdi — siyasət qərarı (3.10:66 ²), test uydurulmayıb; RBAC unit testi yeniləndi. Mutasiya 3/3. **LINT sinxronu lazımdır:** 04 + 3.10 Operator xanaları «O²» ⏳-dən ✅-ə.
- **F-13:** HTTP 4 test; mutasiya 2/2. Tamamlanmış işi olan iş növünün vahidi dəyişmir (422 `3.10.5-unit`, qismən indekslə). Deaktiv iş növü / kateqoriya, silinmiş kvartal yeni plana düşmür; əvvəl planlanan sətir yenə tamamlanır və oxunur.
- **F-14:** golden 5 test (230 ₼ → 7667·7667·7666; 1.2 L FIFO 333 + 40 q; 1.6 L seçilmiş partiya 318 q, +60 %; qalıq; tabel kişi 10 000 q, qadın 5 333 q). Mutasiya 2/2. Gözlənilən **sıra** (dəyər yox) işə salmadan əvvəl koda görə düzəldildi (gender boş → əvvəl).

## Ölçmələr (F-15, lokal Docker, p95 büdcəsi 300 ms)

Sintetik bağ, `BEGIN … ROLLBACK`, app rolu + RLS altında `EXPLAIN ANALYZE`; iki təkrar (səs-küy böyükdür — maşın yükü 1.0–1.6).

| Sorğu | 1 il (5 475 plan · 16 425 sətir) | 5 il (27 375 plan · 82 125 sətir · 147 826 iştirakçı) | p95 payı (5 il, pis hal) |
|---|---|---|---|
| Jurnal səhifəsi (20 ən yeni) | 0.067 ms | 0.094–0.175 ms | 0.06 % |
| Jurnal `COUNT(DISTINCT)` (filtrsiz) | 7.7 ms | 42.6–71.8 ms | **24 %** — tarix boyu xətti; `e.farm_id` ilə count 24–28 ms-ə düşür (ölçüldü), tətbiq olunmadı (tarix filtri plan join-u tələb edir) — **açıq optimallaşdırma** |
| Norma nümunələri (son 10) | 0.086 ms | 0.114–0.201 ms | 0.07 % |
| Tabel crew (ay) — əvvəl | 3.4 ms | 9.4–22.9 ms | 7.6 % |
| Tabel staff (ay) — əvvəl | 5.7 ms | 7.5–27.6 ms | 9.2 % |
| Tabel crew/staff — `ANY(ARRAY(ayın planları))` | — | 8.3–9.6 / 8.5–9.4 ms (soyuq oxu `read=740` daxil) | ~3 % |

HTTP uçdan-uca (test bazası, 30 ölçmə isinmədən sonra, 2 təkrar): **plan (3 sətir) p50 14.8–16.9 ms, p95 17.1–21.6 ms (7 %)**; **Tamamla (material + doza + norma + iştirakçı) p50 18.5–21.1 ms, p95 23.8–25.7 ms (8.6 %)**. ~~**Ölçülmədi:** böyük datalı bazada uçdan-uca Tamamla.~~ ✅ 2026-09-26 ([[PLAN-closeout]] B3): 5 il + 100k xərc — veriləcək p95 22–23 ms, verildi p95 49–52 ms. Jurnal `COUNT` 72–100 → 24–29 ms (B1).
- **F-16:** CONVENTIONS (K-04 fakt/bölgü/BigInt, K-05 sahə işləri dəyişməzliyi, K-08 `take` partiya seçimi + tamamla kilid sırası, K-09 enum `ADD VALUE`, K-10 Operator pul maskası, K-19.2 ay pəncərəsi initplan) + vault surəti sinxronlaşdırıldı (köhnə idi — anbar qeydləri də yox idi) · 3.06 «✅ Kodda» bloku · **58/58 migration geri alındı və yenidən tətbiq olundu** · OpenAPI 6 yeni yol. Birinci tam `yarn test`: 289 unit + 2266/2267 integration — 1 qırmızı: DTO-larda `nullable: true` (3.0) → 3.1 `oneOf` formalarına keçirildi (ALINMADI №67), kontrakt 17/17.
- **F-16 nəticə:** ikinci tam `yarn test` **0 — 289 unit + 2267 integration** (111 suite). Secret + arxiv şəxsi-data skanı təmiz. `main` ff `0747659..cb5f454` + push (owner icazəsi bu sessiya üçün, çat 2026-09-25).
- **F-17:** HTTP 13 test (hər test öz bağında — pəncərə cəmi 4 gündür); mutasiya 5/5. Yeni subyekt `field-work:attendance-days` (S/M/O yazır, Mh oxuyur, B ⏳).
- **F-18:** +5 test; mutasiya 2/2 (bir mutasiya mətni uyğun gəlmədi — matrisdə sətir sırası; düzəldilib təkrarlandı). `CHK_attendance_days_approval` push-dan əvvəl yumşaldıldı: superadmin Sahib kimi təsdiqləyəndə `approved_by` NULL (userId yoxdur) — aktor auditdədir.
- **F-19:** HTTP 6 test; mutasiya 5/5 (kateqoriya cəmi mutasiyası üçün «4 + 4 qadın = 8» fərqləndirən sətri əvvəlcədən əlavə olundu). Tamamla çiplərindəki «gəlməyən adbaad işçi» kilidi serverdə yoxdur (prototipdə də yalnız UI).
- **F-20:** `yarn test` 0 — **289 unit + 2316 integration** (113 suite) · **59/59 migration geri alındı və yenidən tətbiq olundu** · OpenAPI yeniləndi · secret skanı təmiz · `main` ff `cb5f454..fcc260b` + push.

## Nəticə
Sahə işləri (3.06) + N2 gündəlik davamiyyət `main`-də: 21 commit (`c101972`…`fcc260b`). Hər task-da mutasiyalar qırmızı (kompilyasiya olunmayan/effektsiz mutasiyalar sayılmayıb, təkrarlanıb — «İcra qeydləri»). Owner-ə: §16 Q1–Q6 default-ları koda getdi; «Owner-ə deyilməli» 7 sapma. Növbəti: [[PLAN-finance]].
