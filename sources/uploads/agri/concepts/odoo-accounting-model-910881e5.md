---
title: "Odoo Accounting modeli (referans)"
type: concept
status: active
created: 2026-05-20
updated: 2026-09-23
sources:
  - "[[sources/2026-05-20-odoo-accounting-intro]]"
  - "[[sources/2026-05-20-odoo-accounting-deepdive]]"
tags: [finance, accounting, odoo, reference, double-entry, model]
---

# Odoo Accounting modeli (referans)

> Odoo Accounting modulunun anlayış strukturu — agri-nin gələcək finance/mühasibat dizaynı üçün **referans model**. ([[sources/2026-05-20-odoo-accounting-intro]])

> **Status**: yalnız referans. agri Odoo üzərində qurulmur — custom stack ([[decisions/0002-tech-stack]]). Bu səhifə Odoo istifadə qərarı DEYİL; tam mühasibatın necə strukturlaşdırıldığına dair konkret nümunədir. (Bənzər referans toplusu: [[concepts/farm-management-reference-models]].)
>
> Aşağıdakı hər şey **yalnız** təqdim olunan transkriptdən gəlir; kənar Odoo bilik əlavə edilməyib.

## Nüvə anlayış iyerarxiyası (double-entry)

```
Account            (hesab — chart of accounts-dan)
  ▲
Journal item       = bir account-a debit və ya credit (müsbət/mənfi məbləğ)
  ▲  (qruplaşır)
Journal entry      = balanslı journal item dəstəsi (Σdebit = Σcredit)
  ▲  (təşkil olunur)
Journal            = entry-ləri kateqoriyalara ayırma (sales / purchases / bank)
  ▲  (yekunlaşır)
General ledger     = bütün account-ların debit/credit balansı
```

| Termin | Tərif (transkriptdən) |
|---|---|
| **Journal item** | Bir account-a əlavə/çıxılan məbləğ; ya debit, ya credit. |
| **Journal entry** | Balanslı journal item kombinasiyası — debit = credit. |
| **Journal** | Journal entry-ləri təşkil etmə üsulu (sales/purchases/bank ayrı). |
| **General ledger** | Bütün account-ların balansı; hər account açılıb onu təşkil edən item-lər görünür; dövr üzrə. |
| **Chart of accounts** | Hesablar planı (Configuration menyusunda qurulur). |

> **Account type taxonomiyası** (deep dive, [[sources/2026-05-20-odoo-accounting-deepdive]]): balance sheet → assets / liabilities / equity (kritik: receivable, payable, bank, cash); P&L → income / other income / expenses / cost of revenue. Praktik setup + nömrələmə + product-category patternləri: [[concepts/odoo-accounting-workflow]].

## Avtomatik yazılış prinsipi

Hər **customer invoice**, **vendor bill** və **bank transaction** avtomatik bir **journal entry** yaradır (həmin sənədlə bağlı accounting hərəkətlərini izləmək üçün). Yəni əməliyyat sənədi ↔ mühasibat yazılışı bağlıdır.

## Hesabatlar (Reporting menyusu)

- **Balance sheet** (balans hesabatı)
- **Profit and loss statement** (mənfəət-zərər)
- **General ledger**
- **Partner ledger**, **aged payables / receivables** (yaşlandırılmış borc/alacaq)
- **Tax return** (vergi bəyannaməsi)

→ Balance sheet + P&L məhz [[concepts/financial-ratios]]-dəki balans-əsaslı əmsalları (current ratio, debt-to-equity, working capital, ...) qidalandıran sənədlərdir.

## Digər xüsusiyyətlər

- **Fiscal localization**: database-i ölkənin accounting tələblərinə uyğunlaşdırır. ⚠ İlk journal entry-dən sonra dəyişdirilə bilməz. → agri-nin çox-ölkəli planı ([[decisions/0001-scope-docs-only-mvp]]) üçün uyğun pattern.
- **Lock date**: müəyyən tarixdən sonra entry post etməni qadağan edir. (agri analoqu: **dövr kilidi** `cfgLockDate`, yalnız Sahib, R-52 — owner 28.08, [[texniki-hesabat/_konvensiya]] «⚡SRS-v3».)
- **Reconcile**: journal item / bank əməliyyatlarının uzlaşdırılması.
- Əlavə modullar (transkriptdə adı çəkilən): automatic transfers, analytic items, budgets, assets, loans, depreciation, inventory valuation, payment terms, taxes.

## agri üçün implikasiya

Əgər agri tam mühasibat istiqamətində gedərsə ([[concepts/accounting-vs-operational-finance]] Q2 — ~~hələ açıq~~ → **bağlanıb, MVP-də double-entry YOX**, [[decisions/0009-finance-cost-model]] 2026-07-03; LINT 2026-09-23), bu model gələcək faza üçün konkret istinad nöqtəsidir:
- `accounts` (chart of accounts) + balanslı `journal_entries` + `journal_items` (debit/credit) cədvəlləri.
- Hər sales/expense/bank sənədi journal entry generasiya edir.
- General ledger, balance sheet, P&L törəmə hesabatlardır.

⚠ Bu hələ **qərar deyil** — referansdır. ~~agri-nin scope qərarı [[syntheses/open-questions]] Q2-də açıqdır.~~ → Q2 ADR-0009 ilə bağlanıb (operational finance; LINT 2026-09-23).

## Bağlantılar
- [[sources/2026-05-20-odoo-accounting-intro]] — mənbə transkript
- [[concepts/accounting-vs-operational-finance]] — Odoo = "tam accounting" tərəfinin nümunəsi
- [[concepts/financial-ratios]] — balance sheet / P&L əsaslı əmsallar
- [[concepts/odoo-accounting-workflow]] — praktik setup + iş axını patternləri
- [[concepts/farm-management-reference-models]] — domain üzrə bənzər referans toplusu
- [[decisions/0002-tech-stack]] — agri custom stack (Odoo deyil)
