---
project: agri-api
created: 2026-09-26
status: bitdi (FN-1…FN-10 ✅) — `main` push `87a1cae` (2026-09-26)
tags: [plan, finance, kassa, overdraft, draft]
---

# Plan — `finance` (3.08, MVP-1-in son modulu): Məsrəf + per-bağ kassa

> Mənbə araşdırması 2026-09-26 (Explore agent, fayl:sətir istinadları ilə). K-18 planı hələ yazılmayıb. Qısaltmalar: F = 3.08-finance · A = 3.09-accounts · U = 3.00 · ADR = 0009 · OQ = OWNER-QERARLAR · H = Backend Handoff.

## MVP-1 əhatəsi (owner)
- F:171 «MVP-1 kəsimi (owner 2026-08-11): `finance` MVP-1-də yalnız **Məsrəf + per-bağ kassa**»; A:153 «per-bağ kassa MVP-1-də finance ilə birgə; `accounts` (aging) MVP-2»; mvp-roadmap:35/37.
- İdxal B4 = b: kontragentlər + açılış borcları + işçilər (OQ:276-285; format ⏳).
- **Açıq (owner-ə sual):** MVP-1-də ÖD- ödənişlər, KS- mədaxil/köçürmə, kassa sayımı, MW- maaş, Gəlir, sezon bağlama varmı? «per-bağ kassa» mədaxilsiz mənasızdır (R-01 hər nağd xərcə 409 verərdi — PLAN-materials:20 səbəbi).

## Varlıqlar (spec)
- `financial_events` spine (F:26-29): kind gelir|xerc|sermaye|kassa · direction · amount (server) · category · party · farm_id = kassa (R-02) · doc_no · status DRAFT·CONFIRMED·VOID · is_retro · pay_method · due_date · row_type · source_module/entity · R-26 şəxsləri · xərc əlavələri (machine, sal{key,month}, auto_wkr/src_fw_id).
- `cost_allocations` (F:31-32): event → kvartal/qrup/bağ, sort?, cərgələr, amount, basis; Σ = event.amount.
- accounts: kassa cədvəli YOX (balans törəmədir); `cash_operations` (KS-), `payments` (ÖD-) + `payment_targets`, `cash_counts` (A:24-32).
- Seriyalar: GS- MS- SR- MW- KS- ÖD- TR- (U:136-152).

## Qaydalar (vaciblik sırası)
1. Kassa balansı yalnız törəmə, bağ-bağ, versiyalı view + golden (A:22, :66; U:195-199).
2. **R-01 OVERDRAFT 409** bütün çıxışlara: nağd xərc/sərmayə/alış, KS- çıxış, Ödə, haqq verildi, maaş ödənildi, xərclənmiş nağd gəlirin void-u — canlı balans, status keçidi ilə eyni transaction (A:64; H:187).
3. R-06: yalnız Məsrəf mayaya; kəmiyyətli mal yalnız anbar alışı ilə; salınma işi → Sərmayə (F:69-71).
4. R-07 maya ailəsi: sezon (bağ, məhsul) əl ilə bağlanır; ortaq xərc ha payı ilə, kvartal daxilində yığım çəkisi ilə; R-07c/d/e/f (F:72, :88; ADR:61-69). Sezon cədvəli kodda VAR (plantings); bağlama/yenidən açma buraya köçüb.
5. Borclar (tərəf, bağ) üzrə; nisyə due_date istəyə bağlı (B8) (A:71-72).
6. R-24 ödəniş: hədəfli Ödə əvvəl hədəfi, sonra FIFO; B10; artıq ödəniş = avans; hədəfli ödənişli qeyd void olmur (423) (A:69-73).
7. R-04 retro: maya/mənfəətə girir, kassa/borca yox; açılış balansı tərəfin FIFO başında (F:77; A:76).
8. R-52 dövr kilidi — `org_settings` yoxdur (3.16).

## Mövcud modulların qidalanması
- MA- alış: spec «partiya + MA-№ + maliyyə hadisəsi» eyni transaction-da (3.07:134, F:118); nisyə → təchizatçı borcu; void → tərsinə.
- Sİ- tamamla: avto «Əmək» sətri (LABOUR; capex → ORCHARD_PLANTING_LABOUR), hədəf sort/cərgə daşıyır; verildi → kassa + R-01; veriləcək → işçi borcu (3.06:18, :70, :109).
- Backfill lazım deyil (prod data yoxdur — PM:20, PF:19). Seriya: avto sətirlərin MS-/SR- nömrəsi spec-də yoxdur.

## Ziddiyyətlər / açıq (plan yazılanda həll olunmalı)
1. ADR:43 `payment_application` saxlanır ↔ A:28/F:78 saxlanmır (canlı FIFO).
2. ADR:28 maya istehlakdan, alış fakturasından yox ↔ F:69/:127 MA- Məsrəf hadisəsi — ikiqat sayılmanın qarşısı spec-də yazılmayıb.
3. Kassa açılış qalığı: prototip «kart qalığı = açılış + hamısı»; spec-də yalnız tərəf açılışı; B4 kassa idxal etmir.
4. MVP-1 sərhədi: kassa MVP-1, amma mədaxil/ödəniş endpoint-ləri 3.09-da (MVP-2).
5. Handoff-un köhnə mətnləri (R-05 bölgü, çəki payı, MS- maaş, CONFLICT kodu…) — spec + OQ qalib.
6. ⏳: R-07c, №49, Q7 ümidsiz borc, C1, C7 beh, R-52 kodu, HARD_CAP_RETRO, sezon yolları, oflayn nömrə.

## Prototip kassa məntiqi (araşdırma 2026-09-26, PROTO = `agri FMS.dc.html`)
- **Balans törəmədir, bağ-bağ** (`finLedger` PROTO:7011-7022): açılış + gəlir (borc/retro deyil) − ödənilmiş xərc/sərmayə (retro deyil) ± KS (transfer: −from +to; çıxış/məxaric −; mədaxil +) ± ÖD (in +, out −) − material alışı (Nisyə deyilsə). Ləğv olunanlar düşür (PROTO:6956-6958). Tarixə görə deyil — cari cəm.
- **Bank anlayışı YOXDUR.** Yeganə qeyri-nağd üsul alışdakı «Köçürmə» — kassanı Nağd kimi azaldır və R-01 ilə yoxlanır (PROTO:7022, :11664). Xərc/sərmayə/ÖD formalarında ödəniş üsulu sahəsi yoxdur. KS «köçürmə» = bağlararası.
- **Açılış qalığı:** yalnız 2 demo bağ üçün kodda sabit (PROTO:6902-6905); UI yoxdur, yeni bağ 0-dan; praktiki yol — mədaxil («Sahibkar qoyuluşu yaz» prefill PROTO:13165).
- **KS növləri** (PROTO:13261): `transfer` bağlararası · `cixis` sahibkar çıxışı (dividend) · `medaxil` (sahib pulu/kredit/subsidiya — satış YOX) · `mexaric` (təsnifatdan kənar: kredit qaytarma, səhv düzəlişi; qeyd ≥3). Kateqoriya YOXDUR; tərəf yalnız mədaxil/məxaric, istəyə bağlı. R-01 mədaxildən başqa hamısında. Şəxslər: transfer/çıxış/məxaric → tapşıran + ödəyən; mədaxil → qəbul edən. Ləğv UI-da yoxdur (Handoff: qaytarma = əks köçürmə).
- **Xərc formu** (PROTO:13108-13229): bağ, tarix, kateqoriya (Xərc), tərəf (veriləcəkdə məcburi), ümumi / kvartal bölgüsü sətirləri `{kvId, amount, sort?, rows?}`, Ödənildi / Veriləcək / Köhnə qeyd, tapşıran (retro deyil), ödəyən (ödənildi), texnika?, qeyd; **due date və ödəniş üsulu yoxdur**. `MS-`. Sərmayə (PROTO:13233-13259): obyekt kvId, köhnə qeyd yoxdur, `SR-`. Nömrə = say + 1 (ləğv daxil).
- **Ləğv** (PROTO:13550-13590): səbəb ≥3, status ləğv, siyahıda qalır; blok: ödəniş bağlanmış veriləcək, xərclənmiş nağd gəlir, alışın istifadə olunmuş partiyası.
- **R-01** (PROTO:7370, :13163): yalnız nağd, bağ-bağ, cari balans; veriləcək/nisyə/köhnə qeyd yoxlanmır. Mesaj: «Kassada bu məbləğ yoxdur (qalıq X) — … «Veriləcək (borc)» seçin, ya da … «Bağlararası köçürmə» ilə pul gətirin.»
- **Avto qeydlər:** alış `userFin`-ə yazılmır — Məsrəf siyahısında törəmə sətir («Material alışı», paid = Nisyə deyil) (PROTO:6978-6988); nisyə → Təchizatçı borcu (party, farm). Sahə işi → `xerc` (və ya `sermaye` salınma işində) «Əmək» / «Bağ salınma işçiliyi — podratçı», `auto`, `srcFw`, hədəf sətirləri, `paid` (Operator → false), tarix = bu gün.
- **Borc** (PROTO:7053): ödənilməmiş xerc/sermaye → (tərəf, bağ) balansı; ÖD out geri qaytarır; status törəmə (hədəfli əvvəl, sonra FIFO).
- **Kassa sayımı:** yoxdur.

## Bu fazada OLMAYANLAR (owner §17 default-ları: Q1 a, Q2 a, Q3 a)

| Nə | Niyə | Harada |
|---|---|---|
| Gəlir (GS-), məhsul balansı | 3.08:171 MVP-1 = Məsrəf + kassa (§17 Q1 c deyil) | MVP-2 |
| «Ödə» (ÖD-) ilə borc bağlanması, aging, `/balances` | 3.09 MVP-2 (A:153); borclar YAZILIR (ödənilməmiş xərc/nisyə alış/veriləcək haqq) | MVP-2 |
| Maya hesabı, sezon bağlama/yenidən açma, R-07 ailəsi | §17 Q3 a — xərclər hədəfi ilə yazılır, hesab MVP-2 | MVP-2 |
| MW- aylıq maaş, beh, avans | ÖD- yoxdur | MVP-2 |
| R-52 dövr kilidi | `org_settings` yoxdur | 3.16 |
| Kassa sayımı | prototipdə yoxdur, spec-də var (A:32) | MVP-2 |

## Qərarlar

| # | Qərar | Mənbə / səbəb · rədd edilən |
|---|---|---|
| FN-a | **Cədvəllər:** `financial_events` (spine: `kind` `EXPENSE · CAPEX`, `doc_no`, `business_date`, `category_id`, `party_id?`, `amount` qəpik, `paid` bool, `is_retro`, `status` `CONFIRMED · VOID`, `source_module/source_id` (avto sətirlər), R-26 şəxsləri, `note`) · `financial_event_lines` (hədəf: `parcel_id?`, `variety_id?`, `row_ranges?`, `amount`; Σ = event.amount) · `cash_operations` (KS-: `op` `OPENING · CASH_IN · CASH_OUT · OWNER_WITHDRAWAL · TRANSFER`, `farm_id`, `counter_farm_id?`, `amount`, `party_id?`, şəxslər, `note`, `status`) | F:26-32, A:24-32; PROTO KS növləri (:13261). **Rədd:** bir cədvəldə hər şey (KS-in sahələri fərqlidir); `cost_allocations` adı — MVP-1-də yalnız hədəf sətirləri, maya yox |
| FN-b | **Ödəniş üsulu yoxdur, bank yoxdur:** ödənilmiş (`paid`) nağd xərc kassanı azaldır. Alışın «Köçürmə»-si də kassanı azaldır (PROTO:7022) | PROTO: bank anlayışı yoxdur |
| FN-c | **Kassa balansı yalnız törəmə** — view `farm_cash_balances` (bağ-bağ): açılış + mədaxil − məxaric − çıxış ± köçürmə − ödənilmiş, retro olmayan, VOID olmayan xərc/sərmayə (əl ilə + avto). Saxlanmır, cache-lənmir (K-07) | A:22, :66; PROTO:7011-7022 |
| FN-d | **R-01 `OVERDRAFT` 409** hər nağd çıxışda: ödənilmiş xərc/sərmayə, nağd/köçürmə alış, «verildi» haqq, KS məxaric/çıxış/köçürmə (göndərən), mədaxilin ləğvi. **Kilid: bağ sətri `FOR UPDATE`** (kassa = bağ); sıra: sətir → material(lar) → bağ(lar) id sırası ilə | A:64; PROTO:13163; ALINMADI №26 presedenti |
| FN-e | **Avto sətirlər mənbənin transaction-ında:** alış → `EXPENSE` (MATERIAL_PURCHASE) və ya `CAPEX` (kateqoriyasız), `paid` = üsul ≠ CREDIT, retro alış → retro sətir; sahə işi tamamlama → `EXPENSE` LABOUR (və ya `CAPEX` ORCHARD_PLANTING_LABOUR), `amount` = `wage_share`, `paid` = PAID, hədəf = sətrin kvartal/sort/cərgəsi. `doc_no` = mənbənin nömrəsi (MA-/Sİ-), öz seriyası yox. Alışın ləğvi sətri də ləğv edir | 3.07:134, 3.06:18/:109; PROTO:6978-6988, :12705-12724 |
| FN-f | **Əl ilə xərc/sərmayə** (`POST /v1/finance/events`): kateqoriya tipi uyğun (EXPENSE/CAPEX), `amount > 0`, hədəf sətirləri (Σ = məbləğ; kvartal canlı; sort×cərgə 3.06 qaydası), `paid`/ödənilməmiş/retro; R-26: tapşıran (retro yox), ödəyən (ödənilmiş); ödənilməmişdə tərəf məcburi. `MS-`/`SR-` `DocNoService` ilə | PROTO:13108-13259; U:41-48 |
| FN-g | **Ləğv:** əl ilə sətir və KS — səbəb ≥ 3, şərti UPDATE; avto sətir birbaşa ləğv olunmur (mənbə ilə). Mədaxilin/açılışın ləğvi balansı mənfiyə salırsa 409 | PROTO:13550-13590; A:64 |
| FN-h | **Açılış qalığı** (§17 Q2 a): KS `OPENING`, bağ başına bir canlı (partial unique) | PROTO:6902-6905 |
| FN-i | **RBAC:** `NavModule.FINANCE` — oxu S Mh Me B; yazı (events, KS) S Mh; ləğv S Mh | F:46-62; A:40-55 |

## Alt-tasklar

| # | Nə edilir | Necə yoxlanılır | Done |
|---|---|---|---|
| ✅ FN-1 `db6bbfc` | 3 cədvəl + enum + entity + tenancy + schema spec | dump up→down · batareya · drift · CHECK-lər. Mutasiya ≥2 | |
| ✅ FN-2 `ebdf84f` | `farm_cash_balances` view + golden | əl hesabı: açılış + mədaxil − xərc … · VOID/retro/ödənilməmiş sayılmır | |
| ✅ FN-3 `77f6772` | KS: `POST/GET /v1/cash-operations` + R-01 + bağ kilidi | hər növ · köçürmə iki bağ · R-01 409 · yarış (iki çıxış) · açılış bir dəfə · rollar | |
| ✅ FN-4 `8f59dc8` | `POST/GET /v1/finance/events` (+ `/{id}`) — əl ilə xərc/sərmayə | kateqoriya tipi · sətir cəmi · R-26 · R-01 · retro · `MS-/SR-` · rollar | |
| ✅ FN-5 `8875911` | `POST /events/{id}/cancel` + `POST /cash-operations/{id}/cancel` | ləğv balansdan düşür · mədaxil ləğvi 409 · avto sətir 422 · ikinci ləğv 409 | |
| ✅ FN-6 `ac24cd4` | Alış → avto sətir + R-01 (+ ləğv) | nağd alış kassanı azaldır · nisyə azaltmır · 409 · ləğv qaytarır · mövcud anbar testləri açılış qalığı ilə | |
| ✅ FN-7 `17b3bdb` | Tamamla → avto «Əmək» + R-01 | verildi azaldır · veriləcək azaltmır · capex → SR · 409 · hədəf sətri | |
| ✅ FN-8 `48415fd` | `GET /v1/accounts/cash` (bağlar) + `/cashbook` | view ilə eyni rəqəm · jurnal sətirləri | |
| ✅ FN-9 (plan) | Golden + ölçmələr (R-01 kilid altında balans, cashbook) | K-06, K-19 | |
| ✅ FN-10 `87a1cae` | CONVENTIONS + 3.08/3.09 «✅ Kodda» + tam test + reversibility + push | `yarn test` 0 | |

## İcra qeydləri
- **FN-1:** schema 11 test; battery 3 cədvəl (seed hadisəsi yalnız sətir case-ində — battery öz yazdığını sayır); mutasiya 3/3 (RLS off 10 qırmızı, R-26 CHECK, açılış partial unique).
- **FN-2:** golden 2 (A 340.00 ₼ on bir əl-hesab sətirdən, A2 100.00 ₼, B görünmür); mutasiya 4/5 — `NOT is_retro` şərti effektsiz çıxdı, çünki CHECK retro-nu ödənilmiş olmağa qoymur → view-dan çıxarıldı (şərh CHECK-i göstərir).
- **FN-3:** HTTP 23 test; mutasiya 4/4 — kilid mutasiyası əvvəlcə YAŞIL qaldı (sərbəst yarış testi) → test deterministik edildi (ALINMADI №68), sonra qırmızı.
- **FN-4:** HTTP 19 test; mutasiya 5/5. Sort×cərgə sorğusu `plantings/utils/variety-target.query.ts`-ə köçdü (düz funksiya — finance ↔ materials ↔ plantings modul dövrəsi olmasın); field-work 33 test ilə yoxlandı.
- **FN-5:** HTTP 6 test; mutasiya 3/3 (1 kompilyasiya olunmayan sayılmadı, təkrarlandı).
- **FN-6:** purchases.spec + 4 test (nağd → kassadan, MATERIAL_PURCHASE; nisyə → borc; qiymətli retro → RETRO; qiymətsiz → hadisə yox; 409; ləğv → nağd geri); anbar 169 test yaşıl. Mutasiya 4/4. Anbar testinin bağı əvvəl kassanı açır (1 000 000 ₼).
- **FN-7:** yeni `work-labour.spec` 4 test (verildi → LABOUR, kassadan; veriləcək → borc; capex → ORCHARD_PLANTING_LABOUR; 409 → sətir PENDING qalır; haqsız sətir → hadisə yox); complete spec-in bağı kassanı açır. Mutasiya 3/3. **Sapma:** avto «Əmək» tarixi = iş günü (prototip: bu gün, PROTO:12711) — mövsüm mayası üçün iş günü doğrudur.
- **FN-8:** HTTP 4 test (kassa kitabı Σ = balans); mutasiya 4/4.
- **FN-9 ölçmələr** (sintetik bağ: 20 000 hadisə + 2 000 KS, app rolu + RLS, 2 təkrar): **balans (R-01 oxusu) 4.3–4.8 ms (p95-in 1.6 %-i)** — tarix boyu xətti (hər ödənilmiş hadisəni cəmləyir); **kassa kitabı səhifəsi 5.7–6.0 ms (2 %)** — xətti; hadisə siyahısı səhifəsi 0.024–0.029 ms. Əlavə golden yazılmadı: FN-2 view golden-i + FN-6/FN-7 qəpik-dəqiq HTTP testləri məbləğləri bağlayır. **Açıq:** çox böyük tarixdə balans üçün aylıq qalıq cəmi (saxlanan balans K-05-ə ziddir — ayrıca qərar).
- **FN-10:** `yarn test` 0 — **289 unit + 2464 integration** (120 suite) · **61/61 migration geri alındı və yenidən tətbiq olundu** · OpenAPI 7 yeni yol · secret skanı təmiz · `main` ff `fcc260b..87a1cae` + push.

## Nəticə
MVP-1 maliyyəsi («Məsrəf + per-bağ kassa») `main`-də: 10 commit (`db6bbfc`…`87a1cae`). Alış və sahə işi artıq kassadan keçir (R-01). Owner-ə: §17 Q1–Q3 default-ları koda getdi (ÖD-/gəlir/maya MVP-2). Açıq MVP-1 işi: **idxal (B4)** — kontragentlər + açılış borcları + işçilər.
