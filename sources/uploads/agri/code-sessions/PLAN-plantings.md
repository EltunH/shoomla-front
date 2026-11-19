---
project: agri-api
created: 2026-09-25
status: bitdi (P-1…P-15, S-1, S-2) — 2026-09-25; ~~branch `plantings`, merge/push owner icazəsi gözləyir (OWNER-YOXLAMA A15)~~ → ✅ main fa9b15a 2026-09-25 (LINT 2026-10-20)
branch: "plantings (main 59b9f77-dən)"
tags: [plan, plantings, parcel, impact-gate, losses]
---

# Plan — Həftə 5: `plantings` (əkmələr, itkilər, kvartal impact-gate)

> K-18 planı. [[PLAN-land]]-ın üstündədir. Mənbələr: [[texniki-hesabat/03-modullar/3.05-plantings]] (P5) · [[texniki-hesabat/03-modullar/3.03-land]] §R-19 ·
> prototip `claude_design_logic_view/agri FMS.dc.html` (PROTO; əkmə məntiqi 6456–6516, 11043–11455, 11626–11639; impact-gate 10930–11019) ·
> `wiki/Backend Handoff.md` R-15/R-16/R-17/R-19 (HO) · [[syntheses/design-delta-2026-08-10/00-MASTER]] B4–B7, C3, C5, C6 · [[texniki-hesabat/_konvensiya]] §0 bənd 6 (tarixli prototip qərarı hesabatdan üstündür).
> Kodun vəziyyəti: HEAD `59b9f77`. `NavModule.PLANTINGS` matrisdə var (S/M FULL · Mh/B R+E · A/O yox), `OVERLAP_CONFLICT` (409) və `LOCKED` (423) kodları var, heç yerdə atılmır.
> **Owner cavabları (2026-09-25, [[OWNER-QERARLAR]] §12):** Q1 = prototip kimi — əkmə-il mövsümü yoxdur, **kvartal yaradılanda bağ+məhsul sezonu açılır** (P-q) · Q2 = **b** (istənilən məhsulun sortu) · Q3 = **a** · B hamısı ok (tenure MVP-2/3) · C (Həftə 4) hamısı ok.

## Bu fazada OLMAYANLAR

| Nə | Niyə indi yox | Harada |
|---|---|---|
| `tenure` | Owner 2026-08-11: MVP-1 = 7 modul, tenure **MVP-2** ([[resume]]:43). Təqvimin Həftə 5 sətri köhnədir (07:23 «yenidən sıralama lazımdır») | MVP-2 |
| «Yeni əkin» rejimi (ting stokundan çıxım) | Anbar cədvəli yoxdur. Həftə 5-də bütün əkmələr retrospektivdir (PROTO-da da `mode` qeydə yazılmır, yalnız stok çıxımını idarə edir — 11316) | 3.07 materials (H6–7), `mode` sahəsi additiv gəlir |
| Əkmə-il «mövsüm» cədvəli (`planting_seasons`) | Q1: prototip ona yazmır (PROTO 11260, 11295, 11451 — həmişə `seasons:[]`) | yoxdur |
| Sezonun bağlanması / yenidən açılması / başlanğıc redaktəsi / sort pəncərəsi / «yığım bitdi» | Bağlama yoxlamaları yığım və iş qeydlərinə baxır (R-07a) — onlar yoxdur | 3.06 field-work |
| `/rows`-da sort overlay (`rowSorts`) | Əkmələr tabının redizaynı prototipdə gözləyir (log 09-23·8 №3) — oxu forması dəyişə bilər; yazı qaydaları dəyişmir | redizayndan sonra |
| CSV ixrac | ADR-0013: ixrac BullMQ-dadır, app tərəfi yoxdur | ümumi ixrac işi |
| «İtki = Ziyan» jurnalı (HO:347) | Maliyyə modulu yoxdur | 3.08 |
| İstinadlı əkmənin silinmə guard-ı (yığım/iş qeydi) | İstinad edən modul yoxdur | 3.06 |
| Aqronomun itki yazması | D26⑥ default: Aqronom yalnız Aqronomluğu görür | MVP-2 |

## Qərarlar (architect; owner-ə aid olanlar §12-də)

| # | Qərar | Mənbə / səbəb · rədd edilən |
|---|---|---|
| P-a | Cədvəllər `plantings`, `planting_row_ranges`, `planting_losses`; route **`/v1/plantings`** | D16 |
| P-b | **Cərgə intervalları `plantings.row_ranges jsonb`** — `[{fromRow, toRow, treesPerRow?}]`, kvartalın `row_groups`-u kimi (forma CHECK-də, məzmun serverdə). ~~ayrıca `planting_row_ranges` cədvəli~~ (düzəliş 2026-09-25, P-1-dən əvvəl) | Əkmə redaktəsində uşaq sətirlər fiziki silinərdi (K-05); interval siyahısı bir neçə elementdir, overlap yoxlaması bir kvartalın canlı əkmələrini oxuyur (indeks `parcel_id`-dədir). **Rədd:** ayrıca cədvəl (yuxarıdakı səbəb + əlavə tenant cədvəli) · P5 `int4range[]` + indeksə bağlı `row_overrides jsonb` (iki paralel struktur). **Spec-dən sapma** — sinxron LINT-ə |
| P-c | API-də interval `{fromRow, toRow, treesPerRow?}` obyektidir | `/rows`-un `fromRow/toRow` adları ilə eyni. **Rədd:** P5 «start-end» sətri — ikinci parser |
| P-d | Əkmə yalnız `variety_id` saxlayır; məhsul sortdan törəyir. **İstənilən məhsulun sortu** istənilən kvartala əkilə bilər (Q2 = b); sezon və yığım kvartalın məhsulu ilə gedir (PROTO 6372) | Məhsul sütunu ikinci həqiqət mənbəyi olardı |
| P-e | **Bir POST = bir əkmə** (bir sort, bir tarix, bir yaş); intervallar bir-biri ilə üst-üstə düşə bilməz (422) | PROTO drawer-i bir saxlamada bir neçə qeyd yaradır (11245); client bunu ardıcıl POST-larla edir. **Rədd:** çox-qeydli POST — idempotentlik və xəta cavabı qarışır |
| P-f | Seksiya indeksi **1-dən** başlayır (`sectionIndex`), `null` = bütöv cərgə | `/rows` `sections[].index` 1-dəndir. PROTO 0-dandır — yalnız köçürmədə nəzərə alınır |
| P-g | **R-15 təsnifatı (PROTO 11119–11141, HO:221), hər seçilmiş cərgə üçün:** bütöv rejim — cərgədə eyni sort (bütöv və ya istənilən seksiyada) → **SAME**; başqa sort var, say yazılıb → **ADD** (icazəli); başqa sort var, say yoxdur → **NEED_COUNT**. Seksiya rejimi — həmin seksiyanın xanasında eyni sort → SAME; başqa sort + say → ADD; say yox → NEED_COUNT; xana boş, amma bütöv qeyd var → **CARVE**. SAME və NEED_COUNT → **409 `OVERLAP_CONFLICT`** (`details.rows`, `details.kind`). Tutum aşımı bloklamır (C5) | Owner 22.07 «Heç vaxt məcbur etmə» (S4 v2:16), C6 |
| P-g2 | **Sayı yazılmış seksiya qeydi bütöv qeydin üstünə → ƏLAVƏ olunur, bölünmür** (2026-09-25, P-5 testi tapdı) | Prototip (PROTO:11139–11141) bu halda da bölür və 2 tozlayıcı üçün seksiyanın 70 ağacını silir — owner §12 B3 («başqa sort yalnız say ilə ƏLAVƏ olunur») ilə ziddir. Bölmə yalnız saysız seksiya qeydində. **Prototipdən sapma** — owner-ə deyildi |
| P-h | Qısa cərgə seçilmiş seksiyaya çatmır → **422** rule `R-15-clip` (409 yox) | Başqa qeyddən asılı deyil, giriş həndəsəyə ziddir (R-29 kimi). «Çatma» = `parcel_segments`-in həmin indeksi var |
| P-i | **Yarış:** bütün əkmə yazıları və kvartal PATCH/DELETE kvartal sətrini `FOR UPDATE` kilidləyir | ALINMADI №26: yalnız `FOR UPDATE` yarışı tutur. İndi kvartal PATCH-i kilidsizdir (`parcel.service.ts:192` yalnız bağ kilidi) |
| P-j | Ağac sayı (brutto) = interval × (`treesPerRow` varsa o; seksiyada seksiya payı `round(seg/treeSpacing)`; bütöv cərgədə `parcel_row_trees`). **SQL funksiyasıdır**, TS-də hesablanmır | L-d presedenti, PROTO 6763, R-16 |
| P-k | **İtki bölgüsü = PROTO `lossRowAllocOf` (6504–6516), tək SQL funksiyası:** tarix, sonra id sırası; aralığın başından; hər cərgədə həmin əkmənin qalan canlısına qədər; artıq qalan sonuncu cərgəyə. Yazı yoxlaması və oxu **eyni funksiyanı** işlədir | PROTO-da 3 fərqli bölgü var (bug #4) — birini seçirik. Nümunə testi: 150 @ 60–62, hər cərgədə 70 → 70/70/10 |
| P-l | Əkmə PATCH-i `parcelId`-ni dəyişmir | PROTO kvartalı dəyişməyə icazə verir, itkilər köhnə cərgədə qalır (bug #7) |
| P-m | Əkmə tarixi `≤ bu gün` (R-17, 422). 1990-dan əvvəl yalnız client xəbərdarlığıdır | PROTO 11240, 14050 |
| P-n | Arxiv kvartala əkmə yazılmır (422 `3.10.5-fk`) | fail-closed; arxiv = istifadədə deyil |
| P-o | Audit: `sourceModule` `plantings`; `planting_created/_updated/_deleted/_carved`, `loss_recorded/_deleted/_filled`; kvartal impact tətbiqi 2 sətir yazır (kvartal + əkmə) | L-m · P5 q.14 · 3.03:64 |
| P-p | Kvartala FK üçün `parcels`-ə `UNIQUE (org_id, farm_id, id)` əlavə olunur | Bağ FK-da daşınır (L-c presedenti); indi yoxdur |
| P-q | **Sezon (Q1):** `seasons (farm_id, product_id, start_on, end_on NULL, status OPEN·CLOSED)`. Kvartal yaradılanda və ya məhsulu dəyişəndə həmin `(bağ, məhsul)` üçün sezon yoxdursa, **eyni transaction-da** açıq sezon yazılır: `start_on` = həmin ilin 1 yanvarı (Asia/Baku, K-16). Migration mövcud canlı kvartallar üçün də yazır. Bir açarda ən çox bir açıq sezon (partial unique) | PROTO 6367 `_seasonVirtual` (sezon yoxdursa cari ilin 1 yanvarından virtual açıq sezon), 12069 (siyahı = kvartalı olan məhsullar). **Rədd:** virtual sezon (sətir yazmamaq) — başlanğıcı hər il özü sürüşərdi, keçən ilin qeydləri sezonsuz qalardı |
| P-s | **«Bu gün» = `ORG_TIME_ZONE` (`Asia/Baku`)** — `common/constant/org-time.constant.ts`, bir adlı sabit; `(now() AT TIME ZONE …)::date` kvartal kilidi sorğusunda | K-16 org qurşağı tələb edir, amma `org_settings` yoxdur (3.16); bütün org-lar Azərbaycandadır (ADR-0001). 3.16 gələndə oxuyanlar org ayarına keçir. **Rədd:** server saatı (K-16 qadağası), UTC+14 ilə yumşaq yoxlama (Bakıda sabahı qəbul edərdi) |
| P-t | **Yenidən əkin R-15-dən keçmir** — boş yer həddi ilə idarə olunur | Məqsəd eyni sortu ölmüş ağacların yerinə yazmaqdır (PROTO:11440–11455 drawer-in konflikt yoxlamasını işlətmir; `rowSorts` eyni sortu fərqli qeydlərdən toplayır, 6459–6466). Boş yer = hər cərgənin tam tutumu − kvartalın bütün əkmələrinin canlısı (PROTO:11420–11424) |
| P-r | Standart ömür `products.lifespan_years` (Q3 = a): APPLE 25 · GRAPE 30 · PEACH 18 · PEAR 25 · POMEGRANATE 20; istifadəçi məhsulunda `NULL`. Əkmədə boşdursa sortun məhsulunun dəyəri göstərilir, o da boşdursa `null` | PROTO 6738; HO:352 «yeni məhsulda boş» |

## Alt-tasklar

Hər task: typecheck · lint · hədəfli spec (`^Tests:` sətri oxunur) · mutasiya (`tools/mutate.sh`, kompilyasiya olunmalı, qırmızı testin adı oxunur) · commit. Tam `yarn test` — P-15-də. Ölçmələr lokal Docker-də, p95 büdcəsi 300 ms-ə nisbətən yazılır.

| # | Nə edilir (bir cümlə) | Necə yoxlanılır | Done |
|---|---|---|---|
| ✅ P-1 `3956fc3` | `plantings` migration-u (RLS, kompozit FK-lar, P-p) + entity + tenancy registry sətri | dump up→down boş · 2-org batareyası · drift. Mutasiya: RLS off → qırmızı | commit |
| ✅ P-2 `af8205b` | Ağac sayı SQL funksiyası (P-j) — 11 əl hesabı; mutasiya 3/3 qırmızı | Əl hesabı: 10 cərgə × qrupun `treesPerRow` 100 → 1000; həndəsi (L-1 halı); seksiya payı; `treesPerRow` intervalı üstələyir; çatmayan seksiya → 0. Mutasiya: override nəzərə alınmır → qırmızı | commit |
| ✅ P-3 `4053daa` | `varieties` REFERENCED-ə + `POST /v1/plantings` (boş cərgələrə): validasiya, retry, audit | 27 HTTP testi (840/126/700 ağac, armud alma kvartalında, retry, rollar, 16 rədd) · kontrakt: 1 yol + 4 sxem, başqa dəyişiklik yox · 6 mutasiya, hər biri öz testində qırmızı | commit |
| ✅ P-4 `90e0194` | R-15 konflikt guard-ı kvartal kilidi altında (P-g, P-i); carve P-5-ə qədər rədd | 11 unit (təsnifat) + 8 HTTP + yarış (biri keçir, biri rədd) · 4 mutasiya qırmızı (kilid · yoxlama · seksiya filtri · say); M4-ün ilk forması kompilyasiya olunmadı (№48 təkrarı) — sayılmadı, təkrarlandı | commit |
| ✅ P-5 `aac5951` | Carve-out: saysız seksiya qeydi bütöv qeydin üstünə → köhnə qeyd bölünür + audit; sərt rədd şərtləri (§12 B4) | ağac cəmi qorunur (1000 = 700 + 210 + 90; qısa cərgə 880 = 670 + 210) · retry bir dəfə bölür · 7 unit · 4 mutasiya qırmızı | commit |
| ✅ P-6 `e52fe8b` | `GET /v1/plantings?farmId=&parcelId=&varietyId=&productId=&plantYear=` + `GET /:id` | 17 test (hər filtrin ayıran sətri) · 4 mutasiya (biri SQL-i qırdı, təkrarlandı) · **ölçmə:** 5000 əkmə — səhifə 0.08–0.10 ms, say 1.05–1.33 ms, 50 əkmənin törəməsi 4.5–4.9 ms (p95-in 1.6%-i; `planting_tree_count` ~0.09 ms/əkmə) | commit |
| ✅ P-7 `b409299` | `PATCH /v1/plantings/:id` — optimistic lock, R-15 özü xaric, carve eyni qayda, `parcelId` dəyişmir (P-l) | 9 HTTP · 4 mutasiya qırmızı | commit |
| ✅ P-8 `b5a03c9` | `planting_losses` + `planting_row_losses` (lossRowAllocOf) + `planting_row_trees` + `POST /v1/plantings/:id/losses`; `lostCount`/`liveCount`; detalda itkilər; itkili cərgədə carve və itkini kənarda qoyan PATCH rədd | SQL: 70/70/10, tarix sırası, qalıq son cərgəyə · 14 HTTP · dump up→down iz yoxdur · batareya 21/21 · 6 mutasiya qırmızı (RLS off 10) | commit |
| ✅ P-9 `4d63bb3` | `DELETE /v1/plantings/:id/losses/:lossId` (C3) — soft-delete + surət; kontraktın R-33 DELETE siyahısına əlavə | 4 HTTP · 3 mutasiya qırmızı. «Doldurulmuş itki» yoxlaması P-11a-ya köçdü | commit |
| ✅ P-10 `dbfa87b` | `DELETE /v1/plantings/:id` — əkmə + itkiləri tombstone, surətlər jurnalda | 3 HTTP (test əvvəl yalnız jurnalı oxuyurdu — itki sətri də yoxlanır) · 3 mutasiya qırmızı. Dolduran əkmə silinəndə itkinin açılması P-11b-də | commit |
| ✅ P-11a `5961b86` | `filled_on` / `filled_by_planting_id` + `replant_of_loss_id`; `POST …/losses/:lossId/fill`; doldurulmuş itki silinmir | 3 HTTP · dump iz yoxdur · 2 mutasiya qırmızı | commit |
| ✅ P-11b `fc6a1fe` | `POST …/losses/:lossId/replant` (B4): min(itki, boş yer); PROTO bölgüsü; `filledBy`; silmədə itki açılır | 4 unit + 9 HTTP (150 → 70/70/10, boş yer 5/0, tarix, retry, açılma) · 4 mutasiya qırmızı | commit |
| ✅ P-12 `50adef8` | Kvartal PATCH impact-gate (R-19, 423) — `ParcelImpactService` (plantings), land çağırır | 5 unit + 6 HTTP · land testləri yaşıl · 4 mutasiya qırmızı · itkili əkmənin kəsilməsi də blok (B8-də yox idi, fail-closed) | commit |
| ✅ P-13 `922573e` | Kvartal DELETE → əkmələr və itkilər birlikdə (3.03:65) | 1 HTTP · 3 mutasiya qırmızı | commit |
| ✅ P-14 `b282f7c` | `products.lifespan_years` (seed + backfill) + əkmədə `lifespanDefault` | seed 5 dəyər · məhsul PATCH · əkmə 3 hal · backfill test bazasında NULL → 18 · 2 mutasiya qırmızı | commit |
| ✅ S-1 `a5ef747` | `seasons` + kvartal POST/PATCH-də açılış (P-q) + backfill | 4 test · batareya 21/21 · backfill test bazasında (2 kvartal → 1 sezon 2026-01-01) · 3 mutasiya qırmızı; `NOT EXISTS` mutasiyası yaşıl (partial unique örtür — iki qat). P-11a batareya reqressiyası da burada düzəldi (ALINMADI №62) | commit |
| ✅ S-2 `2c78d8e` | `GET /v1/seasons?farmId=&productId=` | 5 HTTP · 2 mutasiya qırmızı | commit |
| ✅ P-15 `fa9b15a` | CONVENTIONS (K-04, K-08, K-16) + 3.05 «✅ Kodda» + tam `yarn test` + OpenAPI + reversibility | `yarn test` 0 — **262 unit + 1629 integration** · 44/44 migration geri alındı və yenidən tətbiq olundu · `openapi.json` = generasiya | commit |

**Sıra:** P-1…P-14, sonra S-1, S-2, sonda P-15.

## Ölçmələr (K-19)

- ✅ **Siyahı (P-6, ölçüldü):** test bazası, `BEGIN … ROLLBACK`, app rolu + RLS, 5000 əkmə / 100 kvartal, load 0.8–2.2: səhifə 0.08–0.10 ms (kvartal indeksi) · say 1.05–1.33 ms · 50 əkmənin törəməsi 4.5–4.9 ms (**p95-in 1.6%-i**; join 0.12–0.15 ms, `planting_tree_count` ~0.09 ms/əkmə). Statistikasız planlayıcı 100-dövrlü plan seçdi (join 4.7 ms) — sintetik datanın artefaktı.
- ~~⏳ **Ölçülmədi:** R-15 … `freePlace`~~ → ✅ **ölçüldü 2026-09-26** ([[PLAN-closeout]] B5): kart (200 itki) p95 19–23 ms · yeni əkmə p95 13.6–14 ms · replant p95 46–55 ms (15–18 %).

## Nəticə (2026-09-25)

| Task | Commit | Sübut | Mutasiya (hamısı qırmızı, istisnalar yazılıb) |
|---|---|---|---|
| P-1 cədvəl | `3956fc3` | dump iz yoxdur · batareya 21 | RLS off (10) |
| P-2 ağac sayı | `af8205b` | 11 əl hesabı | say · çatma (1; «0» halı SQL `sum` NULL-u atdığı üçün yaşıl) · qrup sərhədi |
| P-3 POST | `4053daa` | 27 HTTP | 6 (clip · arxiv · tarix · ortaq cərgə · sərhəd · sort aktiv) |
| P-4 R-15 | `90e0194` | 11 unit + 8 HTTP + yarış | kilid · yoxlama · seksiya · say (bir forma kompilyasiya olunmadı — №48) |
| P-5 carve | `aac5951` | ağac cəmi qorunur (1000 = 700 + 210 + 90) | 4 · **prototipdən sapma P-g2** test tapdı |
| P-6 GET | `e52fe8b` | 17 HTTP · ölçmə | 4 (biri SQL-i qırdı, təkrarlandı) |
| P-7 PATCH | `b409299` | 9 HTTP | 4 |
| P-8 itkilər | `b5a03c9` | SQL 70/70/10 · 14 HTTP · batareya 21 | 6 (RLS off 10) |
| P-9 itki silmə | `4d63bb3` | 4 HTTP | 3 |
| P-10 əkmə silmə | `dbfa87b` | 3 HTTP (test əvvəl yalnız jurnalı oxuyurdu) | 3 |
| P-11a əl işarəsi | `5961b86` | 3 HTTP · dump | 2 · **batareyanı işlətmədi → №62** |
| P-11b replant | `fc6a1fe` | 4 unit + 9 HTTP | 4 |
| P-12 impact-gate | `50adef8` | 5 unit + 6 HTTP | 4 |
| P-13 kaskad | `922573e` | 1 HTTP | 3 |
| P-14 ömür | `b282f7c` | seed · backfill NULL → 18 | 2 |
| S-1 sezon | `a5ef747` | 4 test · backfill · batareya 21 · №62 düzəlişi | 3 · `NOT EXISTS` yaşıl (partial unique örtür) |
| S-2 sezon siyahısı | `2c78d8e` | 5 HTTP | 2 |
| P-15 | `fa9b15a` | `yarn test` 0 — 262 + 1629 · 44/44 reversibility · OpenAPI = kod | — |

**Owner-ə deyilməli architect qərarları (mənbə yox idi və ya prototipdən sapma):** P-g2 (sayı yazılmış seksiya qeydi əlavə olunur, bölünmür) · itkili və ya yeri doldurulmuş əkmənin kvartal cərgəsi kəsilmir (423 blok) · P-s «bu gün» = Asia/Baku · sezon açılışı jurnala düşür · yenidən əkin yaşı default 1 (PROTO:11449) · itki cərgə aralığı ≤ 10 000 (⏳ provisional).
**Açıq qalan:** 3.05 «Hələ yoxdur» siyahısı ([[texniki-hesabat/03-modullar/3.05-plantings]] «✅ Kodda») · ölçülməmiş iki K-19 nöqtəsi (yuxarıda). → **LINT 2026-10-20:** «Hələ yoxdur»-un sezon bağlama/yenidən açma və mövsüm gəliri hissəsi ✅ W4b `43ab4d2`, «Yeni əkin» + ting ✅ materials `0747659` (3.05 yeniləndi); qalanı 3.05-dədir.
