---
title: "PLAN — accounts minimumu (ÖD- ödəniş + tərəf balansları)"
type: plan
status: bitdi (AC-1…AC-10) — ✅ main 6c1ee31 2026-09-26 (LINT 2026-10-20)
updated: 2026-10-20
tags: [plan, k-18, accounts, 3.09]
---

# PLAN — accounts minimumu

> Mənbə: owner [[OWNER-QERARLAR]] §23 Q2 default (a) · spec [[texniki-hesabat/03-modullar/3.09-accounts]] (S) · prototip `claude_design_logic_view/agri FMS.dc.html` (P) · repo. Tədqiqat 2026-09-26 (Explore agent, sitatlar aşağıda).
> **Məqsəd:** MVP-1-in yaratdığı borcları bağlamaq — nisyə alış, «veriləcək» xərc, «veriləcək» haqq, idxal olunan açılış borcları. Aging, netting (№46), maaş (MW-), beh, satış (GS-) — **bu plana daxil deyil**.

## Tədqiqatın nəticəsi (faktlar)

- **Spec:** `payments` (S:27-28): ÖD-№, `payee_type PARTY|EMPLOYEE`, `party_id`, `dir in|out`, `amount`, `farm_id` (kassa), R-26 şəxsləri, void; `payment_targets` (S:29-30): `payment_id · seq · source`. **Bölgü saxlanmır — canlı FIFO** (R-24). Hədəfli + qalanı FIFO (S:51, S:69); B10: tarix ≥ borc tarixi yalnız hədəflidə; artıq ödəniş bloklanmır → avans (S:69); açılış borcu FIFO növbəsinin başıdır (S:76, S:155). Ləğv: səbəb; giriş ləğvi kassanı mənfiyə salırsa 409; **hədəfli** ödənişi olan borc ləğv olunmur (423), yalnız FIFO ilə örtülən xəbərdarlıqla ləğv olunur, payı avansa çevrilir (S:52, S:70). Balans (tərəf, bağ), `farm` məcburi, bir bağın ödənişi başqasının borcunu örtmür (S:46, S:71).
- **Prototip:** hər seçilmiş qeyd üçün **ayrıca ÖD** (P:13326-13343) — spec-dən fərqli; borc hər hansı bölgü ilə örtülübsə ləğv bloklanır (P:13568) — spec-dən fərqli; R-01 yalnız çıxışda (P:13312-13315); qismən və artıq ödəniş olar (P:13316, :13542-13548).
- **Repo:** borc = `financial_events` `paid = false AND NOT is_retro` (+ `party_id`); nisyə alış da hadisə yazır (`partyId` ilə); **«veriləcək» haqq hadisəsi `party_id = NULL`** (work-completion.service.ts:114-133) — briqada adsızdır, ödəyici yoxdur. Satış modulu yoxdur → alacaq yalnız `RECEIVABLE` açılış borcudur. `ÖD-` seriyası artıq var (doc-series.constant.ts:16). Kassa view-u ödənişləri saymır.

## Qərarlar

| # | Qərar | Mənbə |
|---|---|---|
| AC-a | **Bir ÖD, çox hədəf** (spec): `payments` + `payment_targets`; bölgü saxlanmır, SQL ilə FIFO törənir | S:27-30, R-24 · prototipin «hədəf başına ÖD»-u rədd (§24 Q2) |
| AC-b | Balans (tərəf, bağ): açılış (PAYABLE +, RECEIVABLE −) + borc hadisələri − ÖD çıxış + ÖD giriş; FIFO növbəsi: açılış, sonra borclar tarix + yaranma sırası ilə | S:69, S:76 · P:7791-7813 |
| AC-c | **«Veriləcək» haqq** tərəfsizdir → ödəniş yalnız **hədəfli** (qeyd-qeyd), `payee_type WAGE`, tərəf yoxdur; bağın açıq haqq borcları ayrıca siyahı | P:13350-13353 (adsız günəmuzd qeyd-qeyd) · §24 Q1 |
| AC-d | Kassa view-u ÖD-ləri sayır (çıxış −, giriş +); çıxış R-01 qapısından (`CashBalanceService`) | S:64 · FN-d |
| AC-e | Ləğv: ÖD səbəblə; giriş ÖD-nin ləğvi mənfiyə salırsa 409; **hədəfli** ödənişi olan borcun (hadisə/alış) ləğvi → 423; FIFO ilə örtülən borc ləğv olunur (pay avansa keçir — törəmə olduğu üçün avtomatik) | S:52, S:70 · prototipin bloku rədd (§24 Q3) |
| AC-c′ | **Plan dəyişikliyi (2026-09-26, ölçüdən sonra):** haqq ödənişinin sətir-sətir bölgüsü **ödənişin öz məzmunudur** və `payment_targets.amount`-da saxlanır (yalnız WAGE; tərəf ödənişlərində `NULL` — onların FIFO bölgüsü sonrakı ləğvlərlə dəyişir, R-24 qalır). Açıq qalıq = haqq − canlı ödənişlərin sətir məbləğləri (SQL cəmi). Səbəb: tarixçə replay-i 20k haqq / 5k ödənişdə siyahı p95 172–223 ms, ödəniş p95 209–276 ms (büdcənin 57–92 %-i) və tarixçə ilə böyüyür. Əlavə fayda: sonrakı ödənişin bölgüsü əvvəlkinin ləğvi ilə yerini dəyişmir (qəbz nə deyirsə o). Prototip də hər qeydə ayrıca ÖD + məbləğ yazır (P:13326-13343) | ölçü (AC-9d) · rədd: replay (xətti), balansı saxlamaq (FN-c) |
| AC-f | RBAC: ÖD yaz/ləğv — `FINANCE` CREATE/VOID (Sahib, Mühasib); **Menecer yalnız haqq (WAGE) ödənişi** — ayrıca subyekt | S:57 · §24 Q4 |

## Alt-tasklar

| # | Nə | Yoxlama | Done |
|---|---|---|---|
| AC-1 | Migration: `payments` + `payment_targets` (RLS, kompozit FK-lar, CHECK-lər, void guard) + entity + batareya + drift | sxem testi (məbləğ > 0, istiqamət ↔ şəxslər, hədəf eyni bağ) · dump up→down · batareya | ✅ `b0e0a05` — 5 sxem testi, batareya 1080 yaşıl (açılış borcu halı CASCADE — №61/62), dump boş diff, 3 mutasiya qırmızı |
| AC-2 | Kassa view-u ödənişləri sayır + cashbook | golden (əl hesabı) yenilənir, K-06 | ✅ `7613c23` — golden 340 → 320 ₼ (əl hesabı), cashbook Σ = balans (ödənişlərlə), 3 mutasiya qırmızı, dump boş diff |
| AC-3 | Balans/FIFO SQL-i (tərəf, bağ): açıq qalıqlar qeyd-qeyd | golden: açılış + 3 borc + ümumi ÖD + hədəfli ÖD + artıq → avans | ✅ **bölündü:** AC-3a `a12850d` view `party_balances` (SQL cəm, golden əl hesabı, 5 mutasiya) · AC-3b `3716207` `allocateDebts` (PROTO :7791-7813 portu, 7 unit, 3 mutasiya; `max(0, owed)` artıq idi → silindi). Bölgü ardıcıl məntiqdir, bir tərəfin sətirləri üzərində TS-də; cəm SQL-dədir (K-19) |
| AC-4 | `POST /v1/payments` çıxış (təchizatçı borcu, ümumi FIFO): R-01, R-26, ÖD-№, audit, retry | HTTP + mutasiya + deterministik yarış (iki ÖD, bir kassa) | ✅ `f3974c2` (AC-6 daxil) — 19 HTTP (kassa + tərəf balansı, avans, müştəri girişi, OVERDRAFT, yarış 201/409, 6 rədd, silinmiş vs deaktiv tərəf, retry, rollar), 4 mutasiya qırmızı |
| AC-5 | Hədəflər: borc id-ləri, eyni (tərəf, bağ), B10 tarix | HTTP + rədd testləri | ✅ `0b155b8` — 13 HTTP (sıra, müştəri açılışı, 11 rədd), 5 mutasiya qırmızı; hədəf hadisələri `FOR UPDATE` (bağdan əvvəl) |
| AC-6 | Giriş ÖD: müştəri alacağı, təchizatçı avansının qaytarılması | HTTP | ↪ **AC-4-ə birləşdi (2026-09-26, plan dəyişikliyi):** eyni yol, R-01 yox; şəxslər CHECK-dədir |
| AC-7 | Haqq ödənişi (WAGE, hədəfli) + Menecer hüququ | HTTP + rollar | ✅ `7cc8e80` — ayrıca `POST /v1/payments/wages`, subyekt `finance:wage-payments` (S/Mü/Me; Operator yox — R-21); açıq qalıq ödəniş tarixçəsinin replay-i ilə; 14 HTTP, 4 mutasiya (biri əvvəl kompilyasiya olunmadı → təkrar) |
| AC-8 | `POST /v1/payments/{id}/cancel` + borc ləğvinin 423 qoruması (hadisə, alış) | HTTP + mutasiya | ✅ `b954043` — ləğv (kassa/balans geri, OVERDRAFT, 409), 423 `3.9.5-named` (yazılmış borc + nisyə alış), FIFO ilə örtülən borc avansa çevrilir; 3 mutasiya qırmızı |
| AC-9a | `GET /v1/payments` (səhifə, filtr) + cavabda hədəflər | HTTP + `meta.total` | ✅ `b6df600` — 3 mutasiya qırmızı |
| AC-9b | `GET /v1/balances?farmId=` — tərəf balansları (sıfırdan fərqli) | HTTP (golden ilə eyni rəqəmlər) | ✅ `a732998` |
| AC-9c | `GET /v1/balances/{partyId}?farmId=` — balans + açıq borclar qeyd-qeyd (`allocateDebts`, iki tərəf: borclarımız / alacaqlarımız) | HTTP: FIFO, hədəfli, avans | ✅ `a732998` — 5 HTTP əl hesabı; istiqamət filtri artıq idi (mutasiya yaşıl qaldı) → silindi; 5 mutasiya qırmızı |
| AC-9d | `GET /v1/balances/wages?farmId=` — açıq haqq borcları (replay) | HTTP + ölçmə (K-19) | ✅ `6d9b33b` — replay ölçüdə ağır çıxdı → **AC-c′** (bölgü saxlanır): 20k haqq / 5k ödəniş — siyahı p95 172–223 → 58–66 ms, haqq ödənişi 209–276 → 18–27 ms; 4 mutasiya qırmızı |
| AC-10 | CONVENTIONS, 3.09 «✅ Kodda», OpenAPI, tam test, merge + push | `yarn test` 0 | ✅ `6c1ee31` CONVENTIONS + OpenAPI (6 yol, 13 sxem əlavə, silinən yox); `yarn test` 312 unit + 2656 integration exit 0; 67/67 migration geri-irəli; ff-merge `main` = `origin/main` = `6c1ee31`; dev 67 |
| AC-11 | **B3 (owner 05.08, OQ:480):** balansı sıfır olmayan tərəf silinmir (422); «tarixçə var → xəbərdarlıq» UI-dır | HTTP: açıq borc / avans → 422, sıfır balans → silinir; mutasiya | ✅ `a83b203` — test əvvəl 200 verdi (boşluq sübutu); 2 mutasiya qırmızı; ödəniş tərəf sətrini kilidləmir — yarış boşluğu qeyd olunub |

## İcra qeydləri

