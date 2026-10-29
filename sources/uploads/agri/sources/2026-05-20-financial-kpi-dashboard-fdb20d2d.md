---
title: "Maliyyə KPI dashboard (10 əmsal — gauge görünüşü)"
type: source
status: active
created: 2026-05-20
updated: 2026-05-20
sources:
  - "söhbətdə təqdim olunan screenshot + tərif mətni (raw fayl yoxdur)"
tags: [finance, kpi, ratios, dashboard, source]
---

# Maliyyə KPI dashboard

> İstifadəçi 2026-05-20-də söhbətdə bir **maliyyə sağlamlıq dashboard-u** təqdim etdi: 10 maliyyə əmsalı, hər biri gauge (yarımdairə ölçən) ilə, formul + həddlər + şərh ilə. Mənbə bir maliyyə təhlili şablonu/aləti görünür (gerçək mənbə adı verilməyib).

## Nə təqdim olundu

- **Şəkil**: 10 gauge, 2 sütunlu layout (8 əsas + 2 dövriyyə əmsalı).
- **Mətn**: hər əmsalın AZ tərcüməsi — ad, formul, "yaxşı/pis" həddi, mümkün problem.
- Raw fayl `raw/` altına qoyulmayıb. İstədikdə screenshot `raw/assets/`-ə əlavə edilə bilər.

## 10 əmsal (xam siyahı)

| # | Əmsal | Formul | Nümunə dəyər (gauge) |
|---|---|---|---|
| 1 | Gross profit margin | (Net sales − COGS) / Net sales | 100.0% |
| 2 | Net profit margin | Net income / Revenue | 100.0% |
| 3 | Operating margin | EBIT / Net sales | 100.0% |
| 4 | Debt-to-equity | Total liabilities / Total shareholders' equity | 0.3 |
| 5 | Current ratio | Current assets / Current liabilities | 4.6 |
| 6 | Cash flow ratio | Cash flow / Current liabilities | 11.2 |
| 7 | Working capital | Current assets − Current liabilities | 4769 |
| 8 | Quick ratio | Quick assets / Current liabilities | 12.2 |
| 9 | Average debtor days | Sales on account / Average AR balance | 1.2 |
| 10 | Average payable days | Net credit purchases / Average AP balance | — |

> Nümunə dəyərlər demo məlumatıdır (real deyil) — 3 marjanın da 100% olması bunu göstərir.

## Açar çıxarımlar

1. **Bu əmsalların əksəriyyəti tam mühasibat (balans hesabatı) məlumatı tələb edir** — öhdəliklər, kapital, cari aktivlər/öhdəliklər, AR/AP qalıqları, cash flow. Bu, MVP-nin "operational finance" scope-undan **kənardadır**. Detallı təhlil: [[concepts/financial-ratios]].
2. **Formul uyğunsuzluğu**: #9 və #10 "days" (gün) adlanır, amma yazılmış formul (Satış / orta qalıq) əslində **dövriyyə əmsalını (turnover)** verir, gün deyil. Gün üçün tərs × dövr (365) lazımdır. ⚠ Mənbə dəqiqləşdirilməlidir.
3. **Sektor asılılığı**: debitor/kreditor günləri üçün mənbə özü "sektordan çox asılıdır, rəqiblərlə müqayisə ən yaxşıdır" deyir — kənd təsərrüfatı üçün mövsümilik nəzərə alınmalıdır.

## Çapraz təsir

- [[concepts/financial-ratios]] — bu mənbədən yaradılan əsas concept səhifəsi (tam tərif + data model implikasiyaları).
- [[concepts/accounting-vs-operational-finance]] — bu dashboard **tam mühasibat** istiqamətində dəlildir.
- [[syntheses/open-questions]] — Q2 (mühasibat səviyyəsi) və Q3 (AR/AP detalı) bu dəlillə güncəlləndi.
