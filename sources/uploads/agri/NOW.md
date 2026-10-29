---
title: "NOW — agri cari vəziyyət"
type: synthesis
status: active
updated: 2026-10-14
tags: [now, state, handoff]
---

# NOW — agri (2026-10-14)

> Hər sessiyanın əvvəlində hook ilə avtomatik yüklənir. **Limit 3 KB:** yalnız cari vəziyyət və linklər, tarixçə yox.
> İş vəziyyətində ziddiyyət: **repo > [[code-sessions/SESSION-STATE]] > NOW > [[resume]]**. `session-state` skill-i sessiya sonunda yeniləyir.

**Faza:** kod 2026-08-17-dən, `agri-api/` (NestJS · TypeORM · PG16 + PostGIS). `main` = `origin/main` = `62ba099` (… R-52 dövr kilidi, W6a alerts, W6b dashboard — MVP-2 W0–W6 bitdi). Dev bazası 90/90.
**Növbəti:** owner seçir (plan-da dalğa yoxdur): frontend (§33, dizayndan sonra) · hosting A2 (K-19 orada ölçülür, §44) · Brevo · texniki borclar. Handoff: [[code-sessions/SESSION-STATE]].

**Tez-tez səhv salınan faktlar:**
- **Kvartal** = `parcel` (`/v1/parcels`): uzunluq **sm**, sahə **m²**, sahə/ağac yalnız SQL-də (`parcel_figures`); `insertIdempotent` yox (№54).
- **Əkmə (`plantings`):** intervallar `row_ranges jsonb`, `sectionIndex` 1-dən; ağac/itki yalnız SQL (`planting_tree_count` · `planting_row_losses`); kvartal kilidi altında; sezon `(bağ, məhsul)`; `mode: NEW` ting çıxır.
- **Kataloq:** ad müqayisəsi `catalogue_name_key()` (i/ı/I/İ bir hərf), `lower()` yox; dublikat → 422 `3.10.5-unique`, istinad → 422 `3.10.5-fk`.
- **D16:** DB/API/kod adları ingiliscə; istisna e-poçt mətni, `Sİ-`/`ÖD-`.
- **Multi-tenant:** `org_id NOT NULL` + RLS hər tenant cədvəlində (ADR-0008 · 0012 · 0014); `tenant_id` yox; org-da çox bağ (`farm_id`); platforma admini ayrıca (ADR-0016).
- **Pul `bigint` qəpik, API-də tam ədəd** (K-04, R-t); çəki `gram` integer, float qadağan. Maliyyə əməliyyat maliyyəsidir, double-entry yox (ADR-0009).
- **Anbar:** miqdar `…_milli`; dəyər yalnız SQL `stock_line_value`; stok yalnız `StockLedgerService` ilə çıxır; Operatora pul açarı yox.
- **Sahə işləri:** `work_plans` (briqada bir dəfə) → `work_entries` (`Sİ-`); haqq largest-remainder; tamamla bir dəfə (şərti UPDATE).
- **İdxal:** `/v1/imports/*` sinxron CSV, hamısı ya heç biri, dublikat ötürülür; açılış borcu `party_opening_balances`.
- **Kassa:** bağ = kassa, balans yalnız view `farm_cash_balances`; hər nağd çıxış `CashBalanceService` (bağ kilidi, 409 OVERDRAFT); bank yoxdur. **Satış** = `financial_events` `INCOME`: ödənilmiş → kassa +, nisyə → alacaq; ləğvi də qapıdan keçir.
- **AI funksiyası:** yazmazdan əvvəl [[code-sessions/OWNER-QERARLAR-2]] §39 xatırlatması.
- **⚡#35 rollar:** Dəq 5 = **a** — kodda default-lar (OWNER-QERARLAR §8).

**Harada nə var:** kod qaydaları `agri-api/CONVENTIONS.md` · kod qərarları [[code-sessions/KOD-QERARLARI]] · açıq suallar [[ACIQ-SUALLAR]] · owner işləri [[code-sessions/OWNER-YOXLAMA]] · vault xəritəsi [[index]] · son LINT [[syntheses/lint-2026-09-26-conventions]] · ADR-lər aşağıda.
