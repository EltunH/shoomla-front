---
title: "PLAN — satış minimumu (GS-)"
type: plan
status: bitdi (SL-1…SL-5) — ✅ main 05f93e9 2026-09-30 (LINT 2026-10-20)
updated: 2026-10-20
tags: [plan, k-18, finance, 3.08, sales]
---

# PLAN — satış minimumu (GS-)

> Mənbə: owner [[OWNER-QERARLAR]] §25 Q1 default (a) · spec [[texniki-hesabat/03-modullar/3.08-finance]] (S) · prototip `agri FMS.dc.html` (P) · ADR-0009. Tədqiqat 2026-09-26 (Explore agent).
> **Məqsəd:** məhsul satışını yazmaq — nağd → kassaya, nisyə → müştəri alacağı (ÖD- giriş ilə bağlanır). **Daxil deyil:** maya, məhsul qalığı (amber xəbərdarlıq), beh, «Xidmət/Digər gəlir», ixrac (N9), R-52.

## Faktlar

- Spec: gəlir sahələri `product_id? / product_name_free?` · `sort_id?` · `qty_gram` · `price_per_kg` (qəpik/kq) · `channel_id` (Kanal) · müştəri · `pay_method` (nağd/köçürmə/nisyə) · nisyədə `due_date` MƏCBURİ (S:33-34, q.12 S:85, B8 a) · nağdda «Qəbul edən» məcburi (S:104) · server qty × qiyməti yenidən hesablayır (S:114) · ləğv: pulu xərclənmiş nağd gəlir → 409 (S:57).
- Prototip: məbləğ `round(qty*price*100)/100` (P:12960); ödəniş «Ödənildi | Nisyə | Köhnə qeyd», köçürmə düyməsi yoxdur (P:5044); default kanal «Sezon» (P:13842); nisyə satış (tərəf, bağ) FIFO ilə bağlanır (P:7033-7046).
- Repo: `GS-` seriyası var (doc-series.constant.ts:12); INCOME kateqoriyaları `CROP_SALES, SERVICES`, CHANNEL `SEASON, OFF_SEASON, EXPORT` (registry-seed.constant.ts:124-128); `work_entry_harvests` qalıq üçün sonra.

## Qərarlar

| # | Qərar | Mənbə / rədd |
|---|---|---|
| SL-a | **Satış `financial_events`-dədir** — `kind` + `INCOME` (spine: bir pul hərəkəti cədvəli, `direction IN/OUT`) | ADR-0009:25-26 · rədd: ayrıca `sales` cədvəli (ödəniş hədəfi, bölgü, ləğv qoruması ikiləşərdi) |
| SL-b | Yeni sütunlar (INCOME üçün): `variety_id?` / `product_name?` (biri), `quantity_gram`, `price` (qəpik/kq), `channel_id` (Kanal kateqoriyası), `due_date?`, `received_by_id?`. Məbləğ = `div(quantity_gram × price + 500, 1000)` — yarım yuxarı, **CHECK-də** | S:34, S:114 · `stock_line_value` presedenti |
| SL-c | Ödəniş: `PAID` (nağd; «Qəbul edən» məcburi) → kassaya **girir**; `OWED` (nisyə; müştəri + `due_date` ≥ bu gün məcburi) → müştəri alacağı; `RETRO` → heç yerə | S:85-86, S:104 · B8 a |
| SL-d | View-lar növə görə işarə: kassa — ödənilmiş INCOME `+`; `party_balances` — ödənilməmiş INCOME `−` (müştəri borcludur) | AC-b |
| SL-e | Enum dəyəri eyni migration run-ında DDL-də işlədilmir (№65): CHECK/view-lar `kind::text` ilə | ALINMADI №65 |
| SL-f | Route `POST /v1/finance/sales` (DTO xərcdən çox fərqlidir); siyahı/kart/ləğv mövcud `/v1/finance/events` ilə | spec: `/v1/finance/events` (sapma LINT-ə) |
| SL-g | Ləğv: ödənilmiş satışın ləğvi kassadan pulu çıxarır → R-01 (409); adı çəkilən satış (ÖD- giriş) → 423 | S:57 · AC-8 |
| SL-h | ÖD- giriş satışı hədəf ala bilər; balans kartında alacaqlar = RECEIVABLE açılış + ödənilməmiş satışlar | AC-5, AC-9c |

## Alt-tasklar

| # | Nə | Yoxlama | Done |
|---|---|---|---|
| SL-1 | Migration: enum + sütunlar + CHECK-lər (növə görə şəxslər, məbləğ = qty × qiymət) | sxem testi · dump up→down · mövcud maliyyə testləri yaşıl | ✅ `9bbfa01` — 4 sxem testi, 3 mutasiya qırmızı, dump boş diff, 325 yaşıl |
| SL-2 | Kassa + `party_balances` view-ları satışı sayır | golden (əl hesabı) yenilənir | ✅ `a45a2f2` — kassa 365.00 ₼, Bazar −55.00 ₼ (əl hesabı); 2 mutasiya qırmızı; cashbook istiqaməti SL-3 testində |
| SL-3 | `POST /v1/finance/sales` (GS-, R-26, kanal, sort/ad, nisyə tarixi, retry, audit) | HTTP + mutasiya | ✅ `24abdd2` — 24 HTTP (nağd +150 ₼, yuvarlaqlaşdırma, «Digər məhsul» nisyə + ÖD- giriş, köhnə qeyd, 13 rədd, retry, rollar), 5 mutasiya qırmızı |
| SL-4 | Ləğv (R-01), ÖD- giriş hədəfi, balans kartı alacaqları — alt-tasklar aşağıda (2026-09-30) | HTTP + mutasiya | ✅ `05f93e9` (SL-4.1…4.4 bir commit-də) |
| SL-4.1 | `FinEventService.cancel`: ödənilmiş `INCOME` ləğvi `cash.lockAndCheck` qapısından keçir (R-01, sətir kilidindən sonra) | `sales.spec`: ləğv kassanı azaldır · xərclənmiş kassada 409 OVERDRAFT · nisyə satış boş kassada ləğv olunur; mutasiya: qapı, `&& paid` | ✅ working tree (commit yox) — sales.spec 3 test (ləğv 650→500 ₼ · xərclənmiş kassada 409 OVERDRAFT `{balance 5000, amount 15000}` · nisyə satış boş kassada 200); 2 mutasiya qırmızı (qapı → OVERDRAFT testi, `&& paid` → nisyə testi); finance-void + fin-events yaşıl |
| SL-4.2 | ÖD- giriş satışı adla bağlayır: `lockEvents` `kind` oxuyur, `assertTargets` istiqaməti növə görə yoxlayır | `sales.spec`: 201 · OUT satışı adlandırsa 422 `3.9.5-target` · ödənilmiş satış 422 · adı çəkilən satışın ləğvi 423; `payments.spec` tam; mutasiya: köhnə `!out`, direction | ✅ working tree — 5 test (201 + 100 ₼ girir, 50 ₼ qalır · 3 rədd 422 `3.9.5-target` · adı çəkilən satış 423 → ödənişin ləğvindən sonra 200); 3 mutasiya qırmızı; payments.spec tam yaşıl. **Tapıntı:** ÖD- çıxış satışı adlandıra bilirdi (SL-3-dən qalma səhv, `sales` branch-ında) — indi 422 |
| SL-4.3 | `BalanceRepo.debts`: `INCOME` → `RECEIVABLE` | `sales.spec` əl hesabı (50+30 ₼ nisyə, 40 ₼ giriş, ikincini adlandırır → 10/40 və 30/0); mutasiya: `'PAYABLE'` | ✅ working tree — əl hesabı: `receivables` [5000 → 1000/4000, 3000 → 3000/0], `payables` []; 1 mutasiya (`'PAYABLE'`) qırmızı; balances.spec yaşıl |
| SL-4.4 | `openapi.json`, typecheck, lint, tam `yarn test`; PLAN/3.08/CONVENTIONS qeydləri | `openapi:check` · `yarn test` 0 | ✅ working tree (2026-09-30) — `openapi.json` diff yalnız 3 təsvir sətri; typecheck 0 · lint 0 · `yarn test` 0: **312 unit + 2697 integration**; 3.08 «Kodda» + CONVENTIONS K-20.2 yazıldı |
| SL-5 | CONVENTIONS, 3.08 «✅ Kodda», OpenAPI, tam test, merge + push | `yarn test` 0 | ✅ 2026-09-30 — sənədlər SL-4.4-də; `sales` push, `main` ff-merge + push (`3714cbd..05f93e9`, `git ls-remote` ilə yoxlandı), dev `yarn migration:run` (AddSales, CountSalesInBalances; gözləyən 0). **CI nəticəsi məlum deyil** (`gh` yoxdur) |

## İcra qeydləri
- **2026-09-30 (SL-4):** `sales` branch-ında ÖD- çıxış satışı adlandıra bilirdi (SL-3 `assertTargets` yalnız «giriş hadisə adlandırmasın» deyirdi, çıxış üçün hadisənin növünə baxmırdı) — SL-4.2 testi əvvəl 201 verdi (qırmızı), indi 422 `3.9.5-target`. **Bilinən məhdudiyyət (test edilmir):** eyni ödənilmiş satışın paralel iki ləğvində ikinci sorğu kassa azdırsa `STALE_UPDATE` əvəzinə `OVERDRAFT` ala bilər — `PaymentService.cancel`-dəki eyni formadır (status kiliddən əvvəl oxunur); 409 hər iki halda, pul yazılmır.
