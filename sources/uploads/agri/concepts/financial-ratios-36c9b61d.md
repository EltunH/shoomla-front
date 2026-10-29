---
title: "Maliyyə əmsalları (Financial ratios / KPI)"
type: concept
status: active
created: 2026-05-20
updated: 2026-09-23
sources:
  - "[[sources/2026-05-20-financial-kpi-dashboard]]"
tags: [finance, kpi, ratios, metrics, accounting, dashboard]
---

# Maliyyə əmsalları (Financial ratios)

> Şirkətin maliyyə sağlamlığını ölçən 10 əmsal, 4 qrupda: **gəlirlilik**, **borc yükü**, **likvidlik**, **dövriyyə**. agri-də gələcək Finance dashboard-u üçün referans ([[sources/2026-05-20-financial-kpi-dashboard]]).

> **Status (2026-05-20)**: yalnız **referans/ilham** — təsdiqlənmiş MVP tələbi deyil. ~~Scope qərarı (operational vs tam mühasibat) sonraya.~~ → **LINT 2026-09-23:** scope qərarı verilib — operational finance, double-entry YOX ([[decisions/0009-finance-cost-model]], 2026-07-03); balans-əsaslı əmsallar (qrup 2–4) MVP-dən kənardır. Bax: [[concepts/accounting-vs-operational-finance]].

---

## 1. Gəlirlilik (Profitability)

| Əmsal | Formul | Yaxşı | Pis | Mümkün problem |
|---|---|---|---|---|
| **Gross profit margin** (ümumi mənfəət marjası) | (Net sales − COGS) / Net sales | > 50% (çox gəlirli) | < 20% (gəlirli olmaq çətin) | Biznes modeli |
| **Net profit margin** (xalis mənfəət marjası) | Net income / Revenue | > 10% (çox səmərəli) | < 3% (səmərəsiz) | Birbaşa + dolayı xərclər |
| **Operating margin** (əməliyyat marjası) | EBIT / Net sales | > 10% (çox səmərəli) | < 5% (səmərəsiz) | COGS (maya dəyəri) |

## 2. Borc yükü / Ödəmə qabiliyyəti (Solvency / Leverage)

| Əmsal | Formul | Şərh |
|---|---|---|
| **Debt-to-equity** (borc-kapital nisbəti) | Total liabilities / Total shareholders' equity | < 2.5: çoxlu pul yığmış yetkin şirkət · > 5: çoxlu borc, az öz pul → resurs bölgüsü problemi və ya əldən qaçırılmış inkişaf |

## 3. Likvidlik (Liquidity)

| Əmsal | Formul | Yaxşı | Pis | Mümkün problem |
|---|---|---|---|---|
| **Current ratio** (cari nisbət) | Current assets / Current liabilities | > 1.5 (güclü) | < 1 (zəif) | Aktiv bölgüsü, pul mövcudluğu |
| **Cash flow ratio** (pul axını nisbəti) | Cash flow / Current liabilities | > 1 (öhdəlikləri qarşılayır) | < 0.8 (gəlir çox aşağı) | İllik pulla cari borcu neçə dəfə ödəmək olar |
| **Working capital** (dövriyyə kapitalı) | Current assets − Current liabilities | > 0 (öhdəlikləri qarşılaya bilir) | < 0 (qarşılaya bilməyə bilər) | Qısamüddətli pul mövcudluğu |
| **Quick ratio** (sürətli nisbət) | Quick (likvid) assets / Current liabilities | > 1 (yüksək ödəmə qabiliyyəti) | < 0.7 (qeyri-likvid aktivlərlə ilişib) | Qısamüddətli pul mövcudluğu |

> **Quick ratio vs Current ratio**: quick assets = current assets − inventory (anbar/məhsul ehtiyatı). Kənd təsərrüfatında anbarda yığılmış məhsul (lot/batch) böyük olduğundan bu iki əmsal arasında **böyük fərq** ola bilər — diqqət.

## 4. Dövriyyə / Səmərəlilik (Activity / Efficiency)

| Əmsal | Mənbədəki formul | Yaxşı | Pis | Qeyd |
|---|---|---|---|---|
| **Average debtor days** (orta debitor günləri) | Sales on account / Average AR balance | < 45 (tez ödəniş alır) | > 60 (yavaş) | Müştəri ödəniş şərtləri. Sektordan asılı; rəqiblərlə müqayisə et. |
| **Average payable days** (orta kreditor günləri) | Net credit purchases / Average AP balance | < 45 (tez ödəyir) | > 70 (yavaş; təchizatçı etibarı riski) | Təchizatçı ödənişləri. Sektordan asılı; rəqiblərlə müqayisə et. |

> ⚠ **Formul uyğunsuzluğu** ([[sources/2026-05-20-financial-kpi-dashboard]]): bunlar "days" (gün) adlanır, amma yazılmış formul `Satış / orta qalıq` əslində **dövriyyə əmsalını (turnover)** verir, gün deyil. Standart "days" formulu: `(orta AR qalıq / kreditli satış) × 365`. Kod yazılanda hansı interpretasiya istifadə olunacağı dəqiqləşdirilməlidir.

---

## ⚠ Ən kritik nəticə: bu tam mühasibat tələb edir

10 əmsalı hesablamaq üçün lazım olan giriş məlumatı:

| Lazımi məlumat | Mənbə (mühasibat sənədi) | agri MVP-də var? |
|---|---|---|
| Net sales / Revenue | Mənfəət-zərər (income statement) | ✅ qismən (`sales`) |
| COGS, EBIT, Net income | Mənfəət-zərər | ⚠ xərc kateqoriyaları lazım |
| Total liabilities, Shareholders' equity | **Balans hesabatı** | ❌ yox |
| Current assets / liabilities | **Balans hesabatı** | ❌ yox |
| Quick (likvid) assets | **Balans hesabatı** (− inventory) | ❌ yox |
| Cash flow | **Pul axını hesabatı** | ❌ yox |
| Average AR / AP balance | **Müştəri/təchizatçı balansları** | ~~❌ yox (yalnız `payment_status`)~~ → törəmə `(tərəf, bağ)` balansları ([[texniki-hesabat/03-modullar/3.09-accounts]], LINT 2026-09-24) |

**Nəticə**: bu dashboard yalnız "expense log + sale log" (operational finance) ilə **hesablana bilməz**. Cari/qeyri-cari aktiv-öhdəlik təsnifatı, kapital, müştəri/təchizatçı balansları — yəni **balans hesabatı səviyyəsində tam mühasibat** lazımdır.

→ ~~Bu, [[concepts/accounting-vs-operational-finance]] sualına güclü dəlildir: istifadəçi **operational finance-dən geniş** (tam mühasibata yaxın) bir şey istəyir.~~ → **LINT 2026-09-24:** sual bağlanıb — operational finance, double-entry YOX ([[decisions/0009-finance-cost-model]]); yuxarıdakı Status banneri.

> 🆕 **Dəqiqləşmə (2026-06-17, SoftFarm)**: yuxarıdakı "tam mühasibat lazımdır" nəticəsi yalnız **2/3/4-cü qruplara** (borc yükü, likvidlik, dövriyyə = balans-əsaslı) aiddir. **1-ci qrup (gəlirlilik/profitability)** balans tələb etmir — rəqib SoftFarm bunu **ledger olmadan** operational data-dan hesablayır (Revenue − Costs = Profit; Revenue/Expenses = profitability; per-ton & per-ha). Bax: [[sources/2026-06-17-softfarm-production-cost-analysis]]. Yəni gəlirlilik dashboard-u operational-finance MVP-də mümkündür; yalnız balans-əsaslı əmsallar tam mühasibat gözləyir.

→ Açıq sual statusu: [[syntheses/open-questions]] Q2 (mühasibat səviyyəsi — **bağlanıb, ADR-0009 2026-07-03**), Q3 (AR/AP detalı).

## Business logic implikasiyaları (kod yazılanda)

1. **Data model**: Balans hesabatı üçün ya (a) tam **chart of accounts + double-entry** (`accounts`, `journal_entries`, `ledger`), ya da (b) bu əmsallara lazım olan minimal balans snapshot cədvəlləri (`balance_snapshots`: cari/qeyri-cari aktiv, öhdəlik, kapital). ~~Qərar [[concepts/accounting-vs-operational-finance]]-də verilməlidir.~~ → Qərar verilib: MVP-də (a) YOX — double-entry yoxdur ([[decisions/0009-finance-cost-model]]; LINT 2026-09-23).
2. **AR/AP**: `payment_status` (paid/pending/partial) **kifayət deyil** — orta qalıq üçün vaxt seriyalı müştəri/təchizatçı balansı və ödəniş tarixçəsi lazımdır.
3. **Vahidlər**: pul AZN qepik integer ([[syntheses/data-model-core]]). Marjalar faiz; əmsallar nisbət — UI-da hesablanır, saxlanmır (törəmə dəyər).
4. **Mövsümilik**: kənd təsərrüfatında gəlir mövsümi (harvest dövrü). İllik əmsallar yanılda bilər — dövr seçimi (sezon/kvartal/il) UI parametri olmalıdır. Bax: [[concepts/crop-season]].
5. **Inventory təsiri**: yığılmış məhsul (lot/batch) cari aktivdir amma likvid deyil → quick ratio ↔ current ratio fərqi izah edilməlidir.

## Bağlantılar

- [[sources/2026-05-20-financial-kpi-dashboard]] — mənbə
- [[concepts/accounting-vs-operational-finance]] — bu dashboard mühasibat istiqamətində dəlil
- [[syntheses/data-model-core]] — Finance cədvəlləri
- [[syntheses/open-questions]] — Q2, Q3 finance sualları
- [[concepts/crop-season]] — mövsümi dövr (əmsal hesablama dövrü)
- [[concepts/odoo-accounting-model]] — balance sheet / P&L mənbəyi (referans accounting model)
- [[concepts/odoo-accounting-workflow]] — aged receivable/payable (debtor/payable days mənbəyi), COGS strukturu
- [[concepts/chart-of-accounts]] — agri hesab → əmsal map (AR=123, AP=212, satış=411-419, COGS=511-519)
