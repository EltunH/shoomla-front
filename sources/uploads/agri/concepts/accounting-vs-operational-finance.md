---
title: "Accounting vs Operational Finance (mühasibat ≠ əməliyyat maliyyəsi)"
type: concept
status: active
created: 2026-05-19
updated: 2026-10-20
sources:
  - "[[sources/2026-05-18-session-prd-review]]"
  - "[[sources/2026-05-18-fms-prd-techspec]]"
  - "[[sources/2026-05-20-financial-kpi-dashboard]]"
  - "[[sources/2026-05-20-odoo-accounting-intro]]"
  - "[[sources/2026-05-20-odoo-accounting-deepdive]]"
  - "[[sources/2026-05-20-chart-of-accounts-agrarian]]"
  - "[[sources/2026-05-20-product-spec-pack]]"
tags: [finance, accounting, scope, open-question]
---

# Accounting vs Operational Finance

> Mühasibat (ikitərəfli yazılış, hesablar planı, baş kitab) və əməliyyat maliyyəsi (xərc loqu, satış loqu) **fərqli şeylərdir**.

> ## ✅ HƏLL (MVP) — 2026-05-20 spec pack
> Məhsul spec pack ([[sources/2026-05-20-product-spec-pack]]) açıq şəkildə təsbit edir:
> - **MVP = operational finance.** "full double-entry general ledger" **non-goal** (§00); "double-entry ledger" **excluded** (§03).
> - Prinsip: *"track business reality first, then produce accounting reports from clean operational data"*.
> - Profit/Loss MVP = `confirmed income − confirmed expenses` ([[concepts/financial-record-model]]).
>
> **Tam mühasibat + COA = gələcək faza** (referans qalır: [[concepts/chart-of-accounts]], [[concepts/odoo-accounting-model]], [[concepts/financial-ratios]]). Bu, istifadəçinin əvvəlki "draft saxla / reference" cavabları ilə **uyğundur** — fazalı yanaşma.
>
> ~~⚠ Bu spec çox güclü mənbədir, amma **formal ADR hələ yazılmayıb** (istifadəçi spec-i normativ təsdiq edəndə yazılacaq). Ona qədər Q2 "MVP üçün həll, formal olaraq yarı-açıq".~~ → **✅ Q2 BAĞLANIB (LINT 2026-09-23):** formal ADR var — [[decisions/0009-finance-cost-model]] (Accepted 2026-07-03): operational finance (ön mühasibə), **double-entry YOX**, append-only `financial_events` + maya; real mühasibat (COA, ƏDV) təxirə salınıb, 1C/Odoo üçün integration-ready (`finance_category.external_account_code`). Kanon: [[texniki-hesabat/03-modullar/3.08-finance]].

## İki yanaşmanın fərqi

### Operational Finance (PRD-də olan)
- "expense log + sale log"
- Hər xərc və satış bir cərgə kimi qeyd olunur.
- Kvartal / sezon üzrə cəm hesablanır.
- **Profit per block, profit per season, profit per crop** dashboard.
- Müştəri kitabı (general ledger, journal) **yoxdur**.
- ƏDV ayrıca sahə yox (PRD-də ümumiyyətlə yoxdur).

### Tam Accounting
- İkitərəfli yazılış (double-entry bookkeeping).
- Hesablar planı (chart of accounts) — Azərbaycanda MMUS-a uyğun.
- Jurnal → Baş kitab → Balans.
- Müştəri/təchizatçı debit-krediti (accounts receivable/payable).
- ƏDV hesablanma və bəyannamə.
- Fixed assets dəyər azalması, və s.

> **Konkret referans nümunə**: Odoo Accounting məhz bu modeli realizə edir — journal item (debit/credit) → balanslı journal entry → journal → general ledger; balance sheet + P&L + aged payables/receivables + tax return hesabatları. Tam struktur: [[concepts/odoo-accounting-model]]; praktik iş axını: [[concepts/odoo-accounting-workflow]]. (agri Odoo istifadə etmir — yalnız referans, [[decisions/0002-tech-stack]].)
>
> **Payment lifecycle qeydi (Q3 üçün)**: Odoo-da ödəniş `draft → posted → in payment → paid (reconciled)` keçir — PRD-dəki `payment_status: paid/pending/partial` enum-undan zəngindir. Müştəri/təchizatçı borc-alacaq detalı seçilərkən bu referansdır. Bax: [[concepts/odoo-accounting-workflow]] §6.

## PRD-də olan finance modulu

PRD-nin Finance moduluna görə (5-ci modul):
- Yalnız operational level.
- `sales` cədvəli: total qepik (ƏDV ayrılmayıb).
- `expenses` cədvəli: kateqoriya + qepik.
- `payment_status` (paid/pending/partial) — müştəri balansı **yox**.
- AgriERP üçün adı çəkilən (general ledger, AP/AR, fixed assets, procurement) — PRD-də **yoxdur**.

## İstifadəçinin şifahi tələbi vs PRD

İstifadəçi (09:46): *"muhasibe islemleri ucun. alqi satqi, giri cixis, edv-nin tesiri, xercler"*.

→ Bu tələb **operational finance-dən geniş** səslənir. Tam accounting-ə bənzəyir.

→ **Açıq sual** (istifadəçi araşdırıb sonra deyəcək):

1. **ƏDV statusu**: müştəri ƏDV ödəyicisidir? Sadələşdirilmiş vergi rejimindədir? Kənd təsərrüfatı üçün vergi güzəştləri var (dəqiqləşdirmə lazım).
2. ~~**Hansı səviyyə lazımdır**: operational finance kifayət edir, yoxsa tam accounting (ikitərəfli yazılış)?~~ → **bağlanıb:** operational finance, double-entry YOX ([[decisions/0009-finance-cost-model]], 2026-07-03).
3. **Müştəri/təchizatçı borc-alacaq**: nə qədər detallı? → **kanonda həll:** (party, bağ)-scoped derived balanslar, nisyə FIFO, ödəniş həyat dövrü R-24 — [[texniki-hesabat/03-modullar/3.09-accounts]] (LINT 2026-09-23).
4. **İşçi avans/cərimə**: PRD-də HR-da "Deductions (advances, fines)" var amma `worker_advances` cədvəli yox. Avans verilirsə harada yazılır? → **✅ owner [[code-sessions/OWNER-QERARLAR-2]] §34 Q6 a (2026-10-06):** avans işçiyə ÖD- ödənişidir (borcdan artığı = avans, `employee_balances` mənfi), maaşdan avtomatik çıxılır; ayrıca tutulma növü yoxdur, cərimə = maaş məbləğini dəyişib qeyd yazmaq (Q3 a); `worker_advances` cədvəli yoxdur (LINT 2026-10-20).

Tam siyahı: [[syntheses/open-questions]].

## Yeni dəlil (2026-05-20): maliyyə KPI dashboard

İstifadəçi 10 əmsallı maliyyə sağlamlıq dashboard-u təqdim etdi ([[concepts/financial-ratios]], [[sources/2026-05-20-financial-kpi-dashboard]]). Bu əmsallar — debt-to-equity, current ratio, quick ratio, working capital, cash flow ratio, debtor/payable days — **balans hesabatı məlumatı tələb edir**:
- Cari/qeyri-cari aktiv-öhdəlik təsnifatı
- Səhmdar kapitalı
- Müştəri/təchizatçı balansları (orta AR/AP)
- Pul axını

→ Bu, "expense log + sale log" (operational finance) ilə **hesablana bilməz**.

**İstifadəçi dəqiqləşdirməsi (2026-05-20)**: KPI dashboard hələ **yalnız referans/ilhamdır**, təsdiqlənmiş tələb DEYİL. Scope qərarı (operational vs tam mühasibat) sonraya saxlanılır. Yəni bu dəlil Q2-ni hələ **bağlamır** — yalnız tam mühasibat ehtimalını gücləndirir.

**Dəlil eskalasiyası (2026-05-20)** — Q2 üçün toplanan dəlillər tam mühasibat istiqamətinə doğru güclənir:
1. Maliyyə KPI dashboard (balans-əsaslı əmsallar) — [[concepts/financial-ratios]].
2. Odoo Accounting referansı (double-entry, COA, ledger) — [[concepts/odoo-accounting-model]], [[concepts/odoo-accounting-workflow]].
3. **🆕 agri-spesifik aqrar hesablar planı + ikili-yazılış nümunələri** — [[concepts/chart-of-accounts]]. Bu, ilk **agri-yə xas** mühasibat artefaktıdır (xarici referans deyil) → ən güclü dəlil.

→ ~~⚠ Buna baxmayaraq, hələ **rəsmi qərar (ADR) yoxdur**. COA artefaktı özünü "draft" adlandırır. Q2-nin bağlanması istifadəçinin təsdiqindən asılıdır.~~ → **LINT 2026-09-23:** Q2 ADR-0009 (2026-07-03) ilə bağlanıb — double-entry YOX; yuxarıdakı dəlillər gələcək faza üçün referans qalır.

## 🆕 Dəlil (2026-06-17, SoftFarm): operational finance profit + profitability verir

Rəqib SoftFarm **Production Self-Cost** modulu ([[sources/2026-06-17-softfarm-production-cost-analysis]]) **ledger olmadan**, yalnız əməliyyat datasından (tech-map xərcləri + production plan gəliri) hesablayır:
- direct cost rollup (payroll, fuel, seeds, CPP, fertilizers, services) → **Profit = Revenue − Costs**;
- **Profitability = Revenue / Expenses** (iqtisadi səmərəlilik əmsalı);
- planned vs actual, per-ton & per-hectare.

→ **Q2 üçün güclü praktik dəlil**: profit + gəlirlilik (profitability) **operational finance ilə tam mümkündür** — double-entry tələb etmir. Yəni [[concepts/financial-ratios]]-dakı "tam mühasibat lazımdır" nəticəsi yalnız **balans-əsaslı əmsallara** (solvency/liquidity) aiddir, gəlirlilik qrupuna deyil. Bu, MVP=operational finance qərarını möhkəmləndirir (~~ADR hələ yox~~ → ADR-0009, 2026-07-03).

## Praktik tövsiyə (MVP üçün)

> 🆕 **Dəlil (2026-06-17, SoftFarm Agro-Constructor)**: rəqib SoftFarm məhz bu modeli işlədir — operational data saxlayır və **standart formaları (обліковий лист, write-off aktları) API ilə xarici mühasibat proqramına (1C) export edir**, ledger özü olmur ([[sources/2026-06-17-softfarm-agro-constructor-conference]]). Yəni "operational finance + mühasibata export" praktikada işləyən modeldir. → agri üçün namizəd: xərc/write-off sənədlərinin müştərinin mühasibat proqramına export/inteqrasiyası.

Əgər müştəri kitablarını başqa proqramda (1C, Logo, vb.) tutursa — MVP-yə **yalnız operational finance** kifayətdir.

Əgər bu proqram **həm də rəsmi mühasibat** olacaqsa — dizayn fərqlidir:
- Chart of accounts cədvəli.
- Hər əməliyyat jurnal yazılışı yaradır.
- Müştəri/təchizatçı balansları cədvəli.
- ƏDV sahələri hər invoicedə.

## Bağlantılar

- [[decisions/0001-scope-docs-only-mvp]] — AZ yurisdiksiya, MVP
- [[syntheses/open-questions]] — bütün finance sualları
- [[concepts/asset-rental]] — rental invoice bu modul ilə inteqrasiya olur (LINT 2026-09-23: Asset Rental MVP-dən kənardır)

> 🆕 **Torpaq icarə haqqı (lease payable) — 2026-06-17**: rəqib SoftFarm torpaq sahiblərinə icarə haqqını **operational** uçotla aparır (нарахування → виплата → borc balansı hər landlord üzrə, mülkiyyət payı % ilə), ledger olmadan ([[sources/2026-06-17-softfarm-land-bank-management-deepdive]]). Bu, **accounts-payable-bənzər** modeldir — agri-də `customer-balance` məntiqinin landlord tərəfi (bax: [[concepts/customer-balance]]). AZ müştərisi paylardan icarə alırsa namizəd MVP subsystem.
