---
project: agri-api
created: 2026-09-25
status: bitdi (M-1…M-16, M-5b) — 2026-09-25; ~~branch `materials`, merge/push owner icazəsi gözləyir (OWNER-YOXLAMA A17)~~ → ✅ main 0747659 2026-09-25 (LINT 2026-10-20)
branch: "materials (main fa9b15a-dən, 16 commit)"
tags: [plan, materials, batches, fifo, stocktake, disposal, seedlings]
---

# Plan — Həftə 6: `materials` (anbar: kataloq · alış · partiya · FIFO · sayım · yararsız · ting)

> K-18 planı. [[PLAN-plantings]]-in üstündədir. Mənbələr: [[texniki-hesabat/03-modullar/3.07-materials]] (M7) · [[texniki-hesabat/03-modullar/3.05-plantings]] q.1 (ting) ·
> [[texniki-hesabat/03-modullar/3.00-evrensel-qaydalar]] 3.0.1 · 3.0.4 · 3.0.6 · prototip `claude_design_logic_view/agri FMS.dc.html` (PROTO) · `wiki/Backend Handoff.md` R-08 · R-10 · R-12 · R-13 · R-31 (HO).
> Kodun vəziyyəti: `main` = `origin/main` `fa9b15a`. `NavModule.MATERIALS` matrisdə var (S/M FULL · Mh/B READ_EXPORT · O READ_ONLY · A NONE). `STOCK_INSUFFICIENT` (409), `LOCKED` (423) və `OVERDRAFT` (409) kodları var, heç yerdə atılmır. `DocNoService` (`MA-`) hazırdır, çağırılmır. Material kataloqu, maliyyə cədvəlləri **yoxdur**.
> **Owner cavabları (2026-09-25, [[OWNER-QERARLAR]] §13–§14):** Q4 = **a** (anbar sahə işlərindən əvvəl) · Dəq 5 = **a** qalır · Dəq 6 = **7 material + litr** statik data · əhatə = **minimum + sayım + yararsız** · **tək vahid** (#16).

## Bu fazada OLMAYANLAR

| Nə | Niyə indi yox | Harada |
|---|---|---|
| `financial_events` / `cost_allocations`, alışın kassa-çıxışı və nisyə borcu, **R-01 `OVERDRAFT`**, beh | Kassa qalığına giriş yolları (açılış qalığı, gəlir, mədaxil) yoxdur — yoxlama indi qoyulsa **hər** nağd alış 409 alardı. Alış sənədi bütün sahələri saxlayır (ödəniş üsulu, tərəf, şəxslər, məbləğ); maliyyə modulu hadisəni və R-01-i alış yoluna əlavə edir. Prod data yoxdur → backfill lazım deyil | 3.08 finance (MVP-1-in sonuncu modulu) |
| Anbarlararası transfer (`TR-`, R-34) | Owner əhatəsi (§14). MVP-1 bir bağla başlayır | MVP-1-dən sonra |
| «Sahədə işlək» state, trellis quraşdırma, kvartal wizard step-4, «Səviyyə» (cərgə/kvartal bağlanması), #14/#15 | Owner əhatəsi (§14). Enum dəyəri gələndə bir `ALTER TYPE … ADD VALUE` | MVP-1-dən sonra |
| Sahə işinin sərfi (`POST /v1/work-entries/:id/complete`), istifadəçinin partiya seçməsi | İstehlakçı 3.06 field-work-dür; FIFO servisi burada yazılır və 3 istehlakçı ilə sınanır (ting, yararsız, sayım) | 3.06 |
| «Maya NATAMAM» siqnalı, min-stok xəbərdarlığı (R-31) ekranı, Ziyan jurnalı tabı | Maya VIEW-ları və alerts yoxdur. Mənbə data burada yaranır (qiymətsiz partiya, `belowMinimum`, yararsız və sayım əskiyi sətirləri) | 3.08 / 3.13 |
| R-52 dövr kilidi | `org_settings` yoxdur (3.16) | 3.16 — gələndə anbar yazılarına guard əlavə olunur |
| Tara, CSV ixrac, çox-bağ stok cəmi, vahid konversiyası, FEFO (#17), təmir (#19) | Owner əhatəsi / ADR-0013 ixrac növbəsi / §14 tək vahid | sonra |

## Qərarlar (architect; owner-ə aid olanlar §14-də)

| # | Qərar | Mənbə / səbəb · rədd edilən |
|---|---|---|
| M-a | Cədvəllər: `materials` (kataloq), `material_purchases`, `material_batches`, `stock_movements`, `stock_disposals`, `stocktakes` + `stocktake_lines`, `price_overrides`. Route-lar spec-dəki kimi: `/v1/materials/catalog`, `/v1/materials/stock`, `/v1/materials/batches`, `/v1/purchases`, `/v1/stock-disposals`, `/v1/stocktakes`, `/v1/price-overrides` | D16 · M7:126-142. **Rədd:** `material_intakes` adı — route `/purchases`-dir, iki ad bir şey üçün |
| M-b | **Kataloq registry nümunəsindədir** (PLAN-registry R-a…R-k): `org_id` + `farm_id NOT NULL`, `system_key`, `catalogue_name_key()` unikallığı, kompozit FK, R-33 soft-delete, aktiv PATCH-lə. Sahələr: `name`, `unit_id`, `min_quantity_milli`, `is_preparation`, `phi_days`, `active_ingredient`, `dose_norm_milli`, `dose_unit` (`ML_PER_100L · G_PER_100L · L_PER_HA · KG_PER_HA`), `rei_hours`, `seedling_product_id`. Preparat sahələri yalnız `is_preparation` ilə (CHECK + 422) | M7:29-41 · B5 · R-b/R-c: sistem sətrinin adı kilidli, deaktiv olur, silinmir |
| M-c | **Seed (Dəq 6):** `UNIT_SEED`-ə `LITRE` («Litre», `L`); hər yeni bağa 7 sistem materialı — `TRELLIS_POST` «Trellis post» (PIECE) · `ANCHOR` (PIECE) · `WIRE` (METRE) · `CABLE` (METRE) · `IRRIGATION_HOSE` (METRE) · `GRIPPLE` (PIECE) · `MAIN_LINE_PIPE` (METRE). Mövcud seed CTE-sinə əlavə olunur (bir sorğu qalır — «Toxunulmamalı»); köhnə bağlara backfill yoxdur (R-d) | PROTO:6220-6223 (vahidlər eyni) · owner §14. AZ adı UI `systemKey` ilə göstərir |
| M-d | **Miqdar = materialın öz vahidinin mində biri, `bigint`** (`…_milli`, API `quantityMilli` tam ədəd): 2.5 L = 2500. Ən kiçik addım 0.001; float yoxdur. Konversiya yoxdur (§14 tək vahid) | K-04 · 3.0.1(e) · #16. **Rədd:** `numeric` (float hesab), tam vahid (0.25 L yazıla bilməz) |
| M-e | **Pul:** `unit_price bigint` qəpik (bütöv vahid üçün). Sətir dəyəri = `(quantity_milli × price + 500) / 1000` (yarı yuxarı, qəpiyə) — **yalnız SQL-də**, oxu anında; hərəkət sətirləri dəyər **saxlamır**. Alışın `amount`-u eyni düsturla INSERT-də SQL-də hesablanır | PROTO:11661 `round2(qty*price)` = yarı yuxarı · K-04 «yalnız real məbləğə vurulanda yuvarlaqlanır» · qiymət düzəlişi (№19) retroaktiv olsun deyə dəyər saxlanmır |
| M-f | **Qalıq yalnız ledger-dədir:** `stock_movements (batch_id, state, kind, quantity_milli ±, business_date, source_type, source_id)`; partiyanın «giriş miqdarı» = onun `RECEIPT` sətri. `state` enum = `IN_STOCK · UNUSABLE` (IN_FIELD sonra). Yararsız = iki sətir (−IN_STOCK, +UNUSABLE). Append-only trigger (audit-in 2F004 nümunəsi) | K-05 · 3.0.8. **Spec-dən sapma:** partiyada `qty_giris` sütunu yoxdur — ikinci həqiqət mənbəyi olardı |
| M-g | **Kilid:** hər stok yazısı toxunduğu `materials` sətir(lər)ini `FOR UPDATE` kilidləyir (id sırası ilə). Kataloq bağ-bağ olduğu üçün bir sətir = bir bağda bir material — bütün partiyalarının təbii kilidi. Əkmədə sıra: kvartal, sonra material | ALINMADI №26 (yarışı yalnız `FOR UPDATE` tutur) · P-i presedenti. **Rədd:** partiya-partiya kilid (sıra və deadlock riski) |
| M-h | **FIFO sırası:** partiyanın `received_on` (alış tarixi), sonra `created_at`, sonra `id`. Qalığı 0 olan partiya ötürülür; bölgü TS-də təmiz funksiyadır (miqdar), partiya qalıqları bir SQL sorğusu ilə gəlir; çatmırsa **409 `STOCK_INSUFFICIENT`** (`details`: lazım, mövcud, material) | M7 q.1 «ən köhnə partiya» · HO R-08. **PROTO-dan sapma:** prototip massiv sırası işlədir (PROTO:9268) — köhnə tarixli «köhnə qeyd» ən yeni sayılır |
| M-i | **Alış** (`POST /v1/purchases`): `materialId`, `quantityMilli > 0`, `kind` (`EXPENSE · CAPEX`, həmişə), `businessDate ≤ bu gün`. **Adi alış:** `unitPrice > 0`, `payMethod` (`CASH · BANK_TRANSFER · CREDIT`); CASH/BANK → `assignedById` + `paidById`; CREDIT → `partyId` (SUPPLIER) + `assignedById`, `dueDate` istəyə bağlı, keçmiş → 422 R-28. **Köhnə qeyd** (`retro: true`): şəxslər və ödəniş üsulu yoxdur, `unitPrice` boş ola bilər (qiymətsiz partiya). Şəxslər = həmin bağın aktiv işçiləri; tərəf/material = həmin bağ, aktiv (422 `3.10.5-fk`). Hər alışa **`MA-` nömrəsi** (köhnə qeyd daxil). Bir transaction: alış + partiya + `RECEIPT` + audit; retry `client_uuid` ilə | M7:45-59, :169 · 3.0.1(c) R-26 · PROTO:11660-11681. **PROTO-dan sapma:** prototip köhnə qeydə MA-№ vermir və `Sərmayə/Məsrəf` tipini atır (PROTO:11662) |
| M-j | **Alışın ləğvi** (`POST /v1/purchases/:id/void`, səbəb ≥3): şərti UPDATE `CONFIRMED → VOID` (0 sətir → 409 `STALE_UPDATE`); partiyada `RECEIPT`-dən başqa hərəkət varsa → **423 `LOCKED`**. Qalıq oxuda ləğv olunmuş alışın partiyası sayılmır (kompensasiya sətri yoxdur). Status-guarded trigger yalnız `status/void_*` dəyişikliyinə icazə verir | M7 q.11 · 3.0.4 · 3.0.6 · PROTO:13565 |
| M-k | **Stok oxusu** (`GET /v1/materials/stock?farmId=`): material üzrə `inStockMilli`, `unusableMilli`, `valueInStock` (qiymətli qalıqların dəyəri), `unpricedBatchCount`, `belowMinimum`. `GET /v1/materials/batches?farmId=&materialId=&unpriced=`: partiya, qalıqlar, qiymət, effektiv qiymət, mənbə `MA-`. `farmId` məcburidir | M7:131-132 · R-j. **Spec-dən sapma:** çox-bağ cəmi yoxdur (MVP-1 bir bağ) |
| M-l | **Toplu qiymət** (`POST /v1/price-overrides`, çox partiya): yalnız qiymətsiz, ləğv olunmamış partiya; `unitPrice > 0`; partiyaya **bir** override (unikal); effektiv qiymət = `COALESCE(batch.unit_price, override.unit_price)`. Pul hərəkəti yoxdur. Mühasib ⏳ → `RBAC_PENDING`, indi Sahib/Menecer | M7:111-116, :174 · PROTO:9967-9980. **PROTO-dan sapma:** prototip qalığı 0 olan (tam sərf olunmuş) partiyanı siyahıdan çıxarır, halbuki mayanı natamam edən məhz odur |
| M-m | **Yararsız** (`POST /v1/stock-disposals`): `materialId`, `quantityMilli`, `reason` ≥3, `businessDate ≤ bu gün`, istəyə bağlı `valueOverride`; FIFO ilə `IN_STOCK → UNUSABLE`; qalıqdan çox → 409 `STOCK_INSUFFICIENT`. Pul yoxdur, mayaya girmir (Ziyan). Ləğv/silmə yoxdur — düzəliş sayımla. `GET /v1/stock-disposals?farmId=` | M7 q.8 · PROTO:11557-11609, :11621 |
| M-n | **Sayım — tək addım** (`POST /v1/stocktakes`, çox sətir): hər sətir `materialId`, `countedMilli ≥ 0`, istifadəçinin gördüyü `systemMilli`, fərq varsa `reason` ≥3. Server kilid altında qalığı yenidən hesablayır; `systemMilli` fərqlidirsə → **409 `STALE_UPDATE`**. Əskik → köhnə partiyadan FIFO `STOCKTAKE −`; artıq → **ən köhnə canlı partiyaya** `STOCKTAKE +`; material heç partiyası yoxdursa → yeni **qiymətsiz** partiya (`source = STOCKTAKE`). Fərqsiz sətir də saxlanır və auditə düşür. Əskik sətri = Ziyan mənbəyi («Sayım fərqi»); stok ikinci dəfə azalmır. Pul yoxdur. `GET /v1/stocktakes?farmId=`, `GET /:id` | M7 q.10 · R-12 · PROTO:12429-12468. **Spec-dən sapma:** qaralama + təsdiq yoxdur (prototipdə də yoxdur, PROTO:8815) — sonra `status` ilə əlavə oluna bilər. **PROTO-dan sapma:** prototip snapshot-u yoxlamır, partiyası olmayan artığı itirir |
| M-o | **Ting:** material `seedling_product_id` ilə «X məhsulunun tingi»dir; vahidi `PIECE` olmalıdır (422); bağda məhsul başına bir ting materialı (partial unique). `plantings.mode` = `RETROSPECTIVE` (default, mövcud sətirlər) · `NEW`. `NEW`-də eyni transaction-da `planting_tree_count` qədər ting FIFO ilə çıxılır (`PLANTING −`); çatmırsa 409 `STOCK_INSUFFICIENT`. **Əkmə silinəndə** çıxılan miqdar həmin partiyalara qaytarılır (`PLANTING_RETURN +`). PATCH, carve, replant stoka toxunmur | 3.05:21, :63-64, :94 · §12 B2 · PROTO:11200-11217, :11316. **PROTO-dan sapma:** prototip alınmış tingi saymır (`crop` yalnız seed-də, PROTO:11200/11902) və silmədə qaytarmır |
| M-p | **RBAC:** kataloq — yeni `RegistrySubject.MATERIALS` (S/M yazır; Mh/B oxuyur — D26① ³; O/A → `FORM_SELECT_GAP`). Anbar route-ları — `NavModule.MATERIALS` (mövcud xanalar): yazı S/M, oxu Mh/B/O. **Düzəliş 2026-09-25 (M-6-dan əvvəl):** pul göstərən oxu (alış siyahısı/detalı) `NavModule.FINANCE` READ tələb edir — 3.07:133 sütunu (S Mh M B ✓, A O —) matrisin FINANCE sütunu ilə eynidir; stok/partiya oxularında pul sahələri (qiymət, dəyər) FINANCE READ-i olmayan rola (Operator) **cavabda göndərilmir** (04 §4.5.1 server-side masking). Sayım oxusu da (3.07:139: S Mh M B ✓, A O —) FINANCE READ ilə — əskik dəyəri pul daşıyır, sayım Operatorun sərfinə nəzarətdir (3.7.4 q.10) | M7:124-144 · 04:118-127 · R-h |
| M-q | **Audit:** `sourceModule` `materials` (kataloq `registry:materials`); `material_created/_updated/_deleted`, `purchase_created/_voided` (`docNo`), `disposal_recorded`, `stocktake_recorded` (sətir-sətir diff), `price_set`, `seedlings_issued/_returned` | 3.0.6 · R-k |

## Alt-tasklar

Hər task: typecheck · lint · hədəfli spec (`^Tests:` sətri oxunur) · mutasiya (`tools/mutate.sh`, kompilyasiya olunmalı, qırmızı testin adı oxunur) · commit. **Hər yeni FK-dan sonra `two-org-isolation.spec`** (ALINMADI №62). Tam `yarn test` — M-16-da. Ölçmələr lokal Docker-də, p95 büdcəsi 300 ms-ə nisbətən.

| # | Nə edilir (bir cümlə) | Necə yoxlanılır | Done |
|---|---|---|---|
| ✅ M-1 `c9db479` | `materials` kataloq cədvəli (RLS, kompozit FK-lar, CHECK-lər, ad unikallığı, `seedling_product_id` partial unique) + entity + tenancy registry | dump up→down boş · batareya · drift. Mutasiya: RLS off → qırmızı; preparat CHECK silinir → qırmızı | commit |
| ✅ M-2 `173b392` | Seed: `LITRE` vahidi + 7 sistem materialı yeni bağın seed CTE-sində | yeni bağda 8 vahid + 7 material, vahidlər düzgün; retry ikinci dəfə yazmır. Mutasiya: material vahidi səhv system_key → qırmızı | commit |
| ✅ M-3 `5f89180` | Kataloq CRUD: `GET/POST /v1/materials/catalog`, `PATCH/DELETE /:id` + `RegistrySubject.MATERIALS` | HTTP: yaratma, preparat sahələri 422, ad dublikatı 422, sistem sətri adı/silmə 422, deaktiv, ting vahidi PIECE deyil → 422, rollar (Mh oxuyur, yazmır; O/A 403) · kontrakt: R-33 DELETE siyahısı. Mutasiya ≥3 | commit |
| ✅ M-4 `82c86c5` | `material_batches` + `stock_movements` (append-only trigger) + qalıq/dəyər SQL funksiyası (M-e, M-f) | SQL: əl hesabı (2.5 L × 333 q = 833; 1 × 1 milli = 0) · UPDATE/DELETE 2F004 · ləğv olunmuş alışın partiyası sayılmır. Mutasiya: yuvarlaqlaşdırma, trigger | commit |
| ✅ M-5 `57b5f5e` | `material_purchases` + `POST /v1/purchases` (M-i): validasiya, `MA-`, partiya + `RECEIPT`, audit, retry. **Material kilidi (M-g) burada gəlir** (düzəliş 2026-09-25): eyni `clientUuid`-li paralel retry kilid altında ikinci dəfə axtarılır — kilidsiz ikinci partiya (fantom stok) yaranardı; gələcək tarix → 422 `3.0.9-3` | HTTP: 3 ödəniş üsulu + köhnə qeyd, hər qayda üçün rədd (R-26, R-28, tip, yad bağın işçisi/tərəfi, gələcək tarix, qiymətsiz adi alış), retry bir partiya, `MA-001/002`. Mutasiya ≥4 | commit |
| ✅ M-5b `d42f797` | Kataloq guard-ları partiya yarandıqdan sonra: partiyası olan materialın **vahidi dəyişmir** (miqdarı yenidən şərh edərdi) və **qalığı olan material silinmir** (stok siyahıdan itərdi; B3 «açıq balans → blok» analoqu) — 422 | HTTP: partiyalı materialda unitId → 422, partiyasız → 200; qalıqlı silmə → 422, qalığı 0 → 200. Mutasiya ≥2 | commit |
| ✅ M-6 `c216892` | `GET /v1/purchases?farmId=&materialId=&status=&from=&to=` + `GET /:id` | hər filtrin ayıran sətri · ləğv olunmuş siyahıda qalır. Mutasiya ≥2 | commit |
| ✅ M-7 `cc6a5f3` | `POST /v1/purchases/:id/void` (M-j) | toxunulmamış → VOID, qalıqdan çıxır · toxunulmuş → 423 · ikinci ləğv → 409 · səbəb 422 · status trigger. Mutasiya ≥3 | commit |
| ✅ M-8 `929dce1` | `GET /v1/materials/stock` + `GET /v1/materials/batches` (M-k) | 2 bağ, 3 material, qiymətli/qiymətsiz, ləğv, yararsız · `belowMinimum` sərhədi · **ölçmə:** 200 material × 50 partiya × 20 hərəkət | commit |
| ✅ M-9 `22baea6` | FIFO bölgü funksiyası (M-h) + material kilidi (M-g) | unit: tək/çox partiya, qismən, qalığı 0 ötürülür, tarix sırası (köhnə tarixli sonra yazılan əvvəl), çatmır → xəta · yarış testi (iki paralel çıxım, biri 409). Mutasiya: sıra, kilid | commit |
| ✅ M-10 `084338e` | `POST /v1/price-overrides` (M-l) | qiymətsiz → dəyər stokda görünür · qiymətli / ikinci override / ləğv / 0 → 422 · tam sərf olunmuş partiya qəbul olunur · rollar. Mutasiya ≥2 | commit |
| ✅ M-11 `cd106d5` | `POST/GET /v1/stock-disposals` (M-m) | FIFO 2 partiyadan · `UNUSABLE` qalığı · qalıqdan çox 409 · səbəb 422 · `valueOverride` · pul yoxdur. Mutasiya ≥3 | commit |
| ✅ M-12 `562e81a` | `POST/GET /v1/stocktakes` (+ `/:id`) (M-n) | əskik FIFO · artıq ən köhnə partiyaya · partiyasız artıq → qiymətsiz partiya · fərqsiz sətir auditdə · köhnə `systemMilli` → 409 · səbəb 422. Mutasiya ≥4 | commit |
| ✅ M-13 `d52732e` | `plantings.mode` + `NEW`-də ting çıxımı + silmədə qaytarma (M-o) | HTTP: 840 ağac → 840 000 milli çıxır, 2 partiyadan · çatmır 409 və əkmə yazılmır · RETROSPECTIVE stoka toxunmur · silmə qaytarır · PATCH toxunmur · yarış. Mutasiya ≥3 · plantings testləri yaşıl | commit |
| ✅ M-14 `471f900` | Golden-value spec: alış məbləği, stok dəyəri, yararsız və sayım əskiyi dəyəri, override-un retro təsiri (sabit seed → qəpik-dəqiq) | K-06 · 08 §8.4.2. Golden dəyəri testi keçirmək üçün dəyişmək qadağandır | commit |
| ✅ M-15 (plan) | Ölçmələr: FIFO çıxımının kilid altında gözləməsi, stok siyahısı, sayım (50 sətir) — rəqəm + p95 payı | K-19 | commit (plana) |
| ✅ M-16 `0747659` | CONVENTIONS (K-04 miqdar, K-05 ledger, K-08) + 3.07 «✅ Kodda» + tam `yarn test` + OpenAPI + reversibility | `yarn test` 0 · bütün migration-lar geri alınır və yenidən tətbiq olunur · `openapi.json` = generasiya | commit |

## Owner-ə deyilməli (prototipdən/spec-dən sapmalar)

1. **FIFO tarixlə gedir** (M-h): köhnə tarixli «köhnə qeyd» əvvəl sərf olunur; prototipdə yazılma sırası idi.
2. **Köhnə qeyd də `MA-` nömrəsi alır və Sərmayə/Məsrəf tipini saxlayır** (M-i).
3. **Tam sərf olunmuş qiymətsiz partiyaya da toplu qiymət verilə bilər** (M-l) — mayanı məhz o natamam edir.
4. **Alınmış ting sayılır, əkmə silinəndə ting anbara qayıdır** (M-o); prototip ikisini də etmirdi.
5. **Sayım tək addımdır** (prototip kimi, spec-dəki qaralama yoxdur), amma sayılan anda qalıq dəyişibsə 409 verir; partiyası olmayan artıq itmir — qiymətsiz partiya yaranır (M-n).
6. **Nağd alışın kassa limiti (R-01), beh, nisyə borcu maliyyə modulu ilə gəlir** — o vaxta qədər (prod yoxdur) nağd alış kassanı yoxlamır.
7. Stok siyahısı bağ-bağdır, «bütün bağlar» cəmi yoxdur (M-k).

## Ölçmələr

(M-8, M-9, M-13, M-15-də doldurulur.) Hamısı lokal Docker, test bazası, sintetik data `BEGIN … ROLLBACK` içində, app rolu + RLS altında; p95 büdcəsi 300 ms.

| Nə | Data | Nəticə | p95 payı |
|---|---|---|---|
| M-8 stok siyahısı, **ilk forma** (`LEFT JOIN LATERAL` qruplu view-a) | 1 bağ: 200 material × 50 partiya × 20 hərəkət (200k) | səhifə 20: 120–141 ms · səhifə 100: 178–319 ms — plan bütün bağın 10 000 partiyasını cəmləyirdi (lateral GROUP BY-a itələnmədi) | 43–47% · **büdcəni keçir** |
| M-8 stok siyahısı, **düzəldilmiş** (səhifənin id-ləri initplan massivi ilə view-a) | eyni | səhifə 20: 11.8–14.4 ms · səhifə 100: 59–63 ms (load 2–3) | 3.9–4.8% · 20–21% |
| M-8 partiya siyahısı (1 material, 20 sətir) | eyni | 0.37–0.40 ms | 0.1% |
| M-15 FIFO oxusu kilid altında (`fifoBatches`, 1 material, 50 partiya) | eyni | 0.87–1.19 ms (load 4.0–4.6) | 0.3–0.4% |
| M-15 sayımın anbar oxusu (`inStock`, 50 material = 2500 partiya × 20 hərəkət) | eyni | 33–39 ms (load 4.0–4.6) | 11–13% |
| M-15 sayım POST-u başdan sona (50 sətir), yararsız siyahısı | — | **ölçülmədi** — yalnız SQL hissələri ölçüldü | — |

Qeyd: stok xərci səhifədəki materialların partiya × hərəkət sayı ilə xətti artır (≈0.6 ms/material bu datada). Hərəkətlər illərlə yığıldıqca artacaq — derived-balans prinsipi (3.0.8) qalır; lazım olsa ayrıca qərar (ADR) ilə snapshot. İndi sübut olunmayıb ki, lazımdır.

## Nəticə (2026-09-25)

| Task | Commit | Sübut | Mutasiya (hamısı qırmızı; kompilyasiya olunmayanlar sayılmayıb və təkrarlanıb) |
|---|---|---|---|
| M-1 | `c9db479` | schema 11 · batareya 21 · drift | 3 (RLS off 10 qırmızı) |
| M-2 | `173b392` | farm-seed 8 material+litr; `units-list` 8 vahid (owner §14 dəyişikliyi) | 2 |
| M-3 | `5f89180` | kataloq 19 · RBAC unit 2 testi yeni tab | 4 (1 kompilyasiya olunmadı → təkrar) |
| M-4 | `82c86c5` | ledger SQL 16 · batareya 2×21 | 5 |
| M-5 | `57b5f5e` | alış 25 (paralel retry daxil); №62 təkrarı batareyada tutuldu | 5 (1 effektsiz → təkrar, №51) |
| M-5b | `d42f797` | +2 | 3 |
| M-6 | `c216892` | alış oxusu 9 | 5 (1 kompilyasiya → təkrar) |
| M-7 | `cc6a5f3` | ləğv 10 | 4 |
| M-8 | `929dce1` | stok oxusu 7 · ölçmə (LATERAL 120–319 ms → initplan 11.8–14.4 ms) | 7 |
| M-9 | `22baea6` | FIFO unit 6 + take 6 (yarış) | 3 unit + 4 |
| M-10 | `084338e` | toplu qiymət 13 | 4 |
| M-11 | `cd106d5` | yararsız 14 | 4 |
| M-12 | `562e81a` | sayım 13 | 5 (1 kompilyasiya → təkrar) |
| M-13 | `d52732e` | ting 7 · plantings+land 275 | 5 |
| M-14 | `471f900` | golden 13 (2-org) | 2 (test bazasında view/function, bərpa olundu) |
| M-15 | plan | ölçmələr yuxarıda | — |
| M-16 | `0747659` | **`yarn test` 0 — 268 unit + 1995 integration** · **53/53 migration geri alındı və yenidən tətbiq olundu** · golden yenidən yaşıl · `openapi.json` = generasiya · secret skanı təmiz | — |

**Sübut olunmayan:** sayım POST-unun və yararsız siyahısının başdan-sona gecikməsi (yalnız SQL hissələri ölçüldü) · material kilidinin yarışı alışda və `take`-də sınandı, ləğvdə və sayımda sınanmayıb (eyni kilid funksiyası) · silinmiş ting materialına qaytarılan ting siyahıda görünmür (kənar hal, test yoxdur).
