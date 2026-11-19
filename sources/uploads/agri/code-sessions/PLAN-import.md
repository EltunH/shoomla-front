---
project: agri-api
created: 2026-09-26
status: bitdi (IM-1…IM-5) — ✅ main 0fc8573 2026-09-26 (LINT 2026-10-20); plan owner §18 default-ları ilə
tags: [plan, import, csv, parties, employees, opening-balances]
---

# Plan — MVP-1 idxalı (B4 = b): kontragentlər · işçilər · açılış borcları

> K-18. Mənbələr: [[texniki-hesabat/06-inteqrasiyalar]]:172-174 · [[code-sessions/OWNER-QERARLAR]] B4, §18 · prototip şablonları `claude_design_logic_view/import-sablonlar/` (1, 2) · [[decisions/0013-redis-cache-queue]].

## Olmayanlar
| Nə | Niyə |
|---|---|
| BullMQ fon işi, fayl yükləmə, iş statusu | §18 Q1 a — sinxron, ~100 KB (Express JSON limiti) |
| Qalan 4 prototip şablonu (kateqoriyalar, materiallar, sortlar, iş növləri), jurnal idxalı | B4 = b; jurnal idxalı MVP-1-də yox (owner 09-23) |
| Açılış borcunun balansda/ödənişdə işlənməsi | accounts MVP-2 (§17 Q1 a) |

## Qərarlar
| # | Qərar |
|---|---|
| IM-a | `POST /v1/imports/{parties,employees,opening-balances}`: body `{farmId, csv, dryRun?}` (+ `partyType` kontragentlərdə: SUPPLIER · CUSTOMER — şablon faylına görə). CSV: UTF-8, BOM istəyə bağlı, `;`, `"…"` sitat, başlıq sətri şablonun başlıqları ilə **dəqiq** (sıra da). |
| IM-b | **Hamısı ya heç biri:** bütün sətirlər yoxlanır; bir xəta → 422 `details.errors[{line, column, message}]`, heç nə yazılmır. Uğurda bir transaction, sətir başına audit. `dryRun` eyni yoxlamanı edib yazmır. Cavab: `{created, skipped[{line, name, reason}]}`. |
| IM-c | **Dublikat** (§18 Q2 a): eyni bağda eyni adlı (catalogue_name_key; kontragentdə növ də) sətir **ötürülür**, üstündən yazılmır; faylın içindəki təkrar da. |
| IM-d | **Pul** mətnindən qəpiyə dəqiq: `1234`, `1234,5`, `1 234.56` — ən çox 2 onluq, float yox. **Tarix** `YYYY-MM-DD` və ya `DD.MM.YYYY`. |
| IM-e | **Açılış borcu** cədvəli `party_opening_balances` (bağ, tərəf, istiqamət, məbləğ > 0, tarix ≤ bu gün, qeyd; **tərəf başına bir**). İstiqamət idxal anında tərəfin növündən (təchizatçı → `PAYABLE` biz borcluyuq; müştəri → `RECEIVABLE` o borcludur) və **sütunda saxlanır**. |
| IM-e′ | **Plan dəyişikliyi (2026-09-26, IM-4-dən əvvəl):** istiqamət əvvəl «növdən törənir» idi — amma `PATCH /v1/parties` növü dəyişə bilir, onda törənən istiqamət səssizcə çevrilərdi; ona görə sütun. «Canlı» sözü çıxdı: MVP-1-də açılış borcunu ləğv/düzəltmə yolu yoxdur (owner §20). Tərəf adla + növlə tapılır (ad bağda növ daxilində unikaldır); tapılmayan tərəf də sətir xətasıdır (hamısı birlikdə siyahılanır). |
| IM-f | **RBAC:** kontragent idxalı `registry:parties` CREATE, işçi `registry:employees` CREATE, açılış borcu `FINANCE` CREATE. |

## Alt-tasklar
| # | Nə | Yoxlama | Done |
|---|---|---|---|
| IM-1 | CSV + pul + tarix parser-i (təmiz, unit) | BOM, sitat, `""`, CRLF, boş sətir, başlıq uyğunsuzluğu; pul `1 234,56` → 123456, `1,234` rədd, 3 onluq rədd | ✅ `cf8a4de` — 16 unit |
| IM-2 | Kontragent idxalı | yaradılır + audit · dublikat ötürülür · xətalı sətir 422 heç nə yazılmır · dryRun yazmır · rollar | ✅ `6f7cfe4` — 13 HTTP test; 14 mutasiya qırmızı (3-ü əvvəl kompilyasiya olunmadı → yenidən; `errors.length > 1` sağ qaldı → tək xətalı sətir halı əlavə); yarış (commit olunmamış eyni ad) → 422 `3.10.5-unique`; 100 KB+ body 500 idi → 400 (§19) |
| IM-3 | İşçi idxalı | eyni | ✅ `92c1f67` — 11 HTTP test; 10 mutasiya + 2 (paylaşılan `splitFresh`) qırmızı |
| IM-4 | `party_opening_balances` + açılış borcu idxalı | tərəf adla tapılır · yoxdursa 422 · tərəf başına bir · RLS/battery | ✅ `6cb4dea` — 12 HTTP + 1 sxem testi; battery-də yeni hal; 12 servis/repo + 3 migration mutasiyası qırmızı (O9 əvvəl yanlış səbəbdən qırmızı idi — `$1` itdi → yenidən) |
| IM-5 | CONVENTIONS + 06 «✅ Kodda» + tam test + OpenAPI + reversibility + push | `yarn test` 0 | ✅ `0fc8573` — **tapıntı:** 100 KB-lıq qısa sətirli fayl (8 000 kontragent) bir INSERT-də 112 000 bind dəyəri → PG limiti 65 535 → 500; indi 1 000 sətirlik hissələr (entity + jurnal), 3 mutasiya qırmızı. K-19: 8 000 kontragent 1.9–2.3 s, 5 500 işçi 1.25–1.36 s (bütün test, 3 dəfə) ≈ 0.24 ms/sətir — tam fayl p95 büdcəsinin 4–8 qatı (sinxron, §18 Q1). 62/62 migration geri-irəli; dump up→down boş diff |
