---
title: "PLAN — MVP-1 bağlanışı (idxaldan sonra)"
type: plan
status: bitdi — ✅ main c5182e1 + 07a2a45 (closeout-2) 2026-09-26 (LINT 2026-10-20)
updated: 2026-10-20
tags: [plan, k-18, k-19, lint]
---

# PLAN — MVP-1 bağlanışı

> Başlanğıc: 2026-09-26, [[PLAN-import]] IM-1…IM-5 commit olunub (`imports` branch, `0fc8573`). MVP-1-in 7 modulu + idxal kodda. Bu plan qalan işi kiçik, ayrıca yoxlanan tasklara bölür (CONVENTIONS K-18). Hər task: **nə · necə yoxlanır · «bitdi» nədir**. Bir task bitmədən növbətisi başlamır.
> Owner sualları ayrıca: [[OWNER-QERARLAR]] §16–§20 (default-lar kodda) — bu plan onları gözləmir.

## A — İdxalı bağla

| # | Nə | Yoxlama | Bitdi | Done |
|---|---|---|---|---|
| A1 | Chunk düzəlişindən sonra tam `yarn test` | exit kodu | exit 0; unit + integration sayı yazılıb | ✅ 305 unit + 2530 integration, exit 0 |
| A2 | `imports` → `main` merge, push | `git rev-parse main origin/main` | ikisi eyni; iş ağacı təmiz | ✅ ff-merge, `main` = `origin/main` = `0fc8573` |
| A3 | Dev bazasını migrate et | dev `migrations` cədvəli | 62 sətir, sonuncu `CreatePartyOpeningBalances` | ✅ 53 → 62 |
| A4 | SESSION-STATE + NOW + snapshot + index | `wc -c NOW.md`, snapshot `index.md`-də | NOW ≤ 3 KB; snapshot linklidir (orphan yox) | ✅ snapshot `2026-09-26-0515` |

## B — K-19: ölçülməmiş nöqtələr (rəqəm + 300 ms p95 payı)

| # | Nə | Yoxlama | Bitdi | Done |
|---|---|---|---|---|
| B1 | Jurnal `COUNT` (filtrsiz, 5 il, 43–72 ms) | `EXPLAIN (ANALYZE, BUFFERS)` əvvəl/sonra, 5 təkrar | səbəb adlanıb; düzəliş varsa ölçü + test yaşıl; yoxdursa niyə yox | ✅ `3ce2f92` — səbəb: TypeORM `getCount()` = `COUNT(DISTINCT e.id)` + plan join. İndi `count(*)` + `e.farm_id`, join yalnız tarix filtrində. 72–100 → 24–29 ms (p95 24–33 % → 8–10 %). **Tələ tutuldu:** yalnız `e.farm_id` ilə səhifə 0.1 → 40 ms (plan indeksi itdi) → join-da `p.farm_id = e.farm_id` → 0.12 ms. `meta.total` testləri + 3 mutasiya |
| B1b | Digər `getCount()` çağırışları (hamısı `COUNT(DISTINCT id)` verir) | siyahı + hər birinin böyük datada ölçüsü | ölçüsü p95-in ≥ 5 %-i olanlar düzəldilib, qalanı rəqəmlə qeyd | ✅ `0eb9f7e` — 10 `getCount` çağırışı; böyüyən 3-ü (hadisə, kassa, alış) + jurnal `countRows` (`count(*)`): 100k hadisə 42 → 15 ms, 100k kassa 40 → 18 ms (alış ölçülməyib, eyni forma); qalan 7-si bağ başına kiçik (bağ, kvartal, istifadəçi, sezon, əkmə, kataloq, tabel günü) — ölçülməyib, `getCount` qalır. K-19 qaydası CONVENTIONS-da |
| B2 | R-01 balans oxusu uzun tarixdə (22k-da 4.3–4.8 ms, xətti) | 100k və 250k kassa sətrində ölç | p95 payı yazılıb; həddi keçirsə ayrıca task | ✅ ölçüldü (dev, səs-küylü): 24k 6.6–7.2 ms · 110k 32–33 ms · 275k 89–94 ms — xətti. Commit olunmuş, vacuum-lu data (2 bağ × 275k): **104–111 → 46–57 ms** qismən örtən indekslərlə (index-only, heap fetch 0). **Qərar (B2a):** iki qismən indeks migration-u (`paid AND CONFIRMED` hadisələr, `CONFIRMED` kassa); balansı saxlamaq (snapshot) FN-c/K-07-yə ziddir — R-52 dövr kilidi ilə birgə owner/ADR mövzusu |
| B2a | Balans üçün iki qismən örtən indeks (migration) | ölçü əvvəl/sonra; geri-irəli dump; tam test | view dəyişmir; ölçü yazılıb | ✅ `3ad89fc` — migration indeksləri ilə 44–50 ms (p95 35–37 % → 15–17 %), EXPLAIN: ikisi də index-only; dump up→down boş diff; 274 spec yaşıl |
| B3 | Sahə işi «Tamamla» uçdan-uca böyük datada | HTTP p95, 5 il sintetik | rəqəm yazılıb | ✅ 82 125 tamamlanmış sətir + 100 000 ödənilmiş xərc (vacuum-lu), 2 × 30 ölçmə: **veriləcək** p50 18–20 / p95 22–23 ms (7–8 % — kiçik datadakı kimi); **verildi** p50 42–45 / p95 49–52 ms (16–17 %) — fərq ~25 ms R-01 balans cəmidir (B2a indeksləri ilə). Müvəqqəti spec silindi, commit yox |
| B4 | Anbar: sayım POST-u və yararsız siyahı uçdan-uca | HTTP p95 | rəqəm yazılıb | ✅ 50 material × 200 partiya (10k partiya, 20k hərəkət) + 300 yararsız, 3 run: **yararsız siyahısı** p50 6–7 / p95 7–16.5 ms (≤ 6 %); **sayım POST** (50 sətir, hər biri əskik) p50 147–154 / p95 158–165 ms (**53–55 %**, büdcə daxilində). Səbəb (pg log): `inStock` ~52 ms + FIFO `available` ~51 ms — ikisi də `material_batch_balances`-in partiya-başı LATERAL cəmi (10k axtarış). Örtən indeks: 29.5 → 27 / 25 → 22 ms (az). Qruplu join: 13.5 / 16.5 ms (2×). **Tətbiq olunmadı:** view qaydasını (ləğv alış istisnası) repo-ya köçürər, ayda bir dəfəlik əməliyyat büdcədədir; isti yol (bir material) ~1 ms. Partiya sayı artsa — bu variant hazırdır |
| B5 | Əkmə: R-15 POST böyük kvartalda · `planting_row_losses` 200×60 · `freePlace` | SQL + HTTP ölçü | rəqəm yazılıb | ✅ 120 cərgəlik kvartal, 60 cərgəlik əkmədə 200 itki, 2 run: **əkmə kartı** p50 16–17 / p95 19–23 ms (6–8 %) · **yeni əkmə** (R-15 kvartal kilidi altında, kvartalda 30–65 əkmə) p50 11–12 / p95 13.6–14 ms (~5 %) · **replant** (`freePlace` + itki bölgüsü) p50 41–47 / p95 46–55 ms (15–18 %). Müvəqqəti spec silindi |

## C — LINT: «✅ Kodda» sapmalarını spec mətninə köçür

Hər modulun «✅ Kodda → Spec-dən sapmalar» bəndi spec gövdəsinə keçir (mətn koda uyğunlaşır, köhnə mətn üstündən xətt/qeydlə qalır); yoxlama: hər sapma bəndi üçün gövdədə uyğun düzəliş `grep` ilə tapılır, yeni ziddiyyət qalmır.

| # | Fayl | Done |
|---|---|---|
| C1 | 3.03 kvartal | ✅ route `/v1/parcels`, sahə adları + sm/m², `/rows` qrup-qrup, göl DELETE (S), həndəsə yalnız SQL |
| C2 | 3.05 əkmə | ✅ model adları (`variety_id`, `section_index` 1-dən, `row_ranges` jsonb obyekt, `mode`), mövsüm cədvəli yox → `seasons`, itki sahələri, carve-out əlavə/bölünmür, 422 `R-15-clip`, endpoint cədvəli (10) |
| C3 | 3.06 sahə işləri | ✅ kod sxemi bloku (`work_plans`, `work_plan_workers`, `parcel_no`, `row_ranges`, `HARVEST`, sərf `stock_movements`), norma pəncərəsi, validasiya sapmaları, N2 endpoint-ləri + RBAC, «Hələ yoxdur» maliyyə hissəsi bağlandı |
| C4 | 3.07 anbar | ✅ kod sxemi bloku (`material_purchases`, `…_milli`, `qty_giris` yox, state `IN_STOCK·UNUSABLE`, tək addımlı sayım, FIFO alış tarixi), stok bağ-bağ, transfer yoxdur, «Hələ yoxdur» yeniləndi |
| C5 | 3.08 maliyyə | ✅ MVP-1 sxem bloku (`kind EXPENSE·CAPEX`, `paid`/`is_retro`, `financial_event_lines`, avto hadisə mənbə nömrəsi, iş günü tarixi), siyahı filtrləri, POST növləri |
| C6 | 3.09 kassa | ✅ KS növ adları + `OPENING`, kateqoriya yox, açılış borcu idxalı; **tapıntı:** kod köçürməni ləğv edir, spec «olunmur» deyir — sapma siyahıda yox idi → owner §21 (A26) |
| C7 | 3.10 kataloq | ✅ endpoint cədvəli (aktiv PATCH-də, `farmId`, product-categories), unikallıq 422 + bağ səviyyəsi + ad açarı, «✅ Kodda» bloku yox idi — yazıldı |
| C8 | 06 inteqrasiyalar (idxal: sinxron, dublikat ötürülür) | ✅ sətir 172 (BullMQ → sinxron, ölçü ilə), 174 (şablon boşluğu default-larla bağlandı) |
| C9 | 04 rollar — Operator xanaları (kataloq O², tabel/N2 subyektləri) | ✅ Reyestr Operator xanası (form oxuları), tabel / N2 / təsdiq subyekt cədvəli koddan (⏳ = RBAC_PENDING) |
| C10 | 07 təqvim — faktiki sıra | ✅ §7.2-də faktiki sıra cədvəli (commit/migration tarixləri ilə; sahə işləri maliyyədən əvvəl, tenure MVP-2, transfer yox, idxal əlavə) |

## E — Qalan açıq yoxlamalar (SESSION-STATE «təsdiqlənməyib»)

| # | Nə | Yoxlama | Bitdi | Done |
|---|---|---|---|---|
| E1 | Material kilidinin yarışı: alış ləğvi ↔ sərf, sayım ↔ sərf | deterministik yarış testi (test sətri `FOR UPDATE` tutur, №68) + mutasiya (kilidi sil → qırmızı) | ikisi də sübut olunub və ya boşluq adlanıb | ✅ `ef8d27f` — ləğv ↔ yararsız: deterministik (test yararsızın retry açarını tutur → yararsız öz insert-ində, material kilidi altında dayanır); kilidsiz ləğv qırmızı; 3 təkrar yaşıl. **Sayım:** xaricdən müşahidə olunan fərq yoxdur (sətri stokdan əvvəl yazır, `take` mövcudluğu yenidən oxuyur — son partiya vəziyyəti eynidir) — boşluq adlandı |
| E2 | Silinmiş ting materialına qaytarılan ting siyahıda görünmür | davranışı testlə göstər; spec/owner qərarı ilə müqayisə | düzəliş və ya sənədləşmiş qərar | ✅ `07a2a45` — boşluq testlə sübut olundu (200), default §22 a: tingi canlı əkmədə olan material silinmir (422 `3.7.5-stock`); 3 mutasiya qırmızı |

## D — Kənar asılılıq (bloklanıb, owner-ə)

- **CI nəticəsi:** `gh` quraşdırılmayıb, repo private (API 404). Quraşdırma sistem dəyişikliyidir (`sudo pacman -S github-cli` + `gh auth login`) — owner edir.
- **Brevo real məktub (A4):** real açar owner-dədir.

## İcra qeydləri

