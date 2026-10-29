---
title: "Odoo accounting praktik iş axını (referans)"
type: concept
status: active
created: 2026-05-20
updated: 2026-09-23
sources:
  - "[[sources/2026-05-20-odoo-accounting-deepdive]]"
tags: [finance, accounting, odoo, reference, workflow, model]
---

# Odoo accounting praktik iş axını (referans)

> Odoo Accounting-in praktik setup + gündəlik iş axını patternləri — agri-nin gələcək finance dizaynı üçün referans. Anlayış modeli ([[concepts/odoo-accounting-model]]) "nədir"i, bu səhifə "necə işləyir"i toplayır. ([[sources/2026-05-20-odoo-accounting-deepdive]])

> **Status**: yalnız referans. agri Odoo istifadə etmir ([[decisions/0002-tech-stack]]). Hamısı transkript faktıdır.

## Setup ardıcıllığı
chart of accounts → journals → contacts → products → (sales / purchase / bank reconcile / reports).

## 1. Journal patternləri
- Journal tipləri: sales, purchase, bank, cash, miscellaneous.
- **1:1 qaydası**: hər fiziki **bank hesabı / kredit kartı / kassa** öz journal-ına ehtiyac duyur. Sales/purchase üçün isə default kifayətdir (yalnız branch/faktor üzrə ayırmaq istəsən əlavə).
- Hər journal-ın **short code**-u var (entry adının prefiksi: IV, Bill, ...).
- Bank journal-da **suspense account** = journal entry-nin payment-ə bağlanana qədərki müvəqqəti o biri tərəfi.
- **agri implikasiyası**: əgər tam mühasibat seçilərsə, agri-də də hər bank hesabı/kassa ayrıca journal/defter olmalı; satış vs alış vs bank ayrılır.

## 2. Chart of accounts patternləri
- **Hesabları silmə, yalnız əlavə et** (silmək tarixçəni pozur).
- **Nömrələmə**: əlaqəli hesabları yaxın kodlarla qrupla (product sales 400000 → bakery 410000; advertising 613000).
- **Account type taxonomiyası**:
  - Balance sheet: assets, liabilities, equity (kritik: **receivable, payable, bank, cash** düzgün yerdə).
  - P&L: **income**, **other income** (gündəlik olmayan), **expenses**, **cost of revenue** (məhsulla birbaşa bağlı maya).
- **agri implikasiyası**: gəlir/xərci məhsul və ya əməliyyat üzrə qruplaşdırmaq üçün hesab strukturu (məs. "alma sales", "üzüm sales", "gübrə expense", "cost of revenue: toxum"). agri-nin draft COA-sı bu məntiqi tətbiq edir → [[concepts/chart-of-accounts]]. Bax həm: [[concepts/financial-ratios]] (COGS gross margin üçün lazımdır).

## 3. Product category → accounting (vacib pattern)
- Income/expense hesabı **məhsulun özündə deyil, product category-də** qoyulur; məhsul kateqoriyadan (yoxdursa parent-dən) **miras alır**.
- **agri implikasiyası**: agri-də məhsul/sort (crop/variety) kateqoriyaları gəlir/xərc hesabını idarə edə bilər → invoice/bill avtomatik düzgün hesaba gedir. Bax: [[syntheses/data-model-core]] (crops, varieties).

## 4. Invoicing / control policy (vacib pattern)
| Policy | Variantlar | Tövsiyə |
|---|---|---|
| **Invoicing policy** (satış invoice nə zaman) | ordered qty (SO təsdiqdə) / delivered qty (təhvildə) | əmin deyilsənsə **ordered** |
| **Purchase control** (bill nə zaman ödənilir) | ordered / on received | **on received** (mal gəlmədən ödəmə yox) |
- **agri implikasiyası**: harvest satışı (təhvil vacibdir → delivered) vs input alışı (mal qəbulundan sonra ödəniş → received). Bu, [[concepts/operation-log]] ilə bağlanır (təhvil/qəbul hadisəsi).

## 5. Transaction → journal entry → reports axını
- Hər **invoice/bill/bank/cash** sənədi **draft → posted (confirmed)** olur; yalnız posted hesabatlarda görünür.
- Hər entry ≥2 journal item (debit=credit): məs. satış → income (credit) + accounts receivable (debit); alış → expense (debit) + accounts payable (credit); + tax received/paid balance sheet hesabı.
- Hesabatlar: **Profit & Loss**, **Aged Receivable**, **Aged Payable** (3 əsas).

## 6. Payment lifecycle (Q3 üçün vacib)
Odoo ödəniş statusu agri PRD-dəki sadə `paid/pending/partial`-dən **zəngindir**:
```
draft → posted (not paid) → in payment (payment yaradıldı, RECONCILE olunmadı) → paid (bank/cash-ə reconcile edildi)
```
- "in payment" = payment var amma journal-da bank sətrinə bağlanmayıb.
- **agri implikasiyası**: [[syntheses/open-questions]] Q3 — müştəri/təchizatçı balansı və ödəniş tarixçəsi üçün bu lifecycle `payment_status` enum-undan daha real modeldir. Bax: [[concepts/accounting-vs-operational-finance]]. → **LINT 2026-09-23:** agri kanonu — hədəfli ÖD qeydi + ÖD qəbz reyestri, ləğv sırası (əvvəl ödəniş, sonra qeyd), (party, bağ) derived balanslar — R-24 / R-35, [[texniki-hesabat/03-modullar/3.09-accounts]].

## 7. Bank / petty cash reconciliation
- Bank: canlı sync ilə statement gəlir; **petty cash**: öz statement-ini əl ilə yaradırsan.
- **Reconciliation model**: təkrarlanan, sənədsiz xərclər (məs. bank fees) üçün bir düymə ilə avtomatik hesaba push.
- **agri implikasiyası**: nağd əməliyyatlar (kənd təsərrüfatında geniş) üçün manual statement + reconcile pattern uyğun ola bilər.

## 8. Historical data import (miqrasiya pattern)
- Bütün detalı gətirmə; **aylıq xülasə journal entry** ilə P&L/balance sheet düzəlt.
- Sales/purchase history-ni "fully invoiced/received" kimi import et ki, açıq trail qalmasın amma müştəri/təchizatçı tarixçəsi qalsın.
- **agri implikasiyası**: real müştəri var ([[syntheses/project-overview]]) — keçmiş sezon məlumatı bu pattern-lə gətirilə bilər. → **LINT 2026-09-23:** MVP-1 idxalı yalnız **kontragentlər + açılış borcları + işçilər** (owner 2026-09-23 B4, [[code-sessions/OWNER-QERARLAR]]); prototip S6 idxalı (29.08) kassa/maliyyə idxalını qəsdən etmir.

## Bağlantılar
- [[sources/2026-05-20-odoo-accounting-deepdive]] — mənbə
- [[concepts/odoo-accounting-model]] — anlayış strukturu
- [[concepts/accounting-vs-operational-finance]] — scope sualı (Q2), payment lifecycle
- [[concepts/financial-ratios]] — COGS, aged AR/AP ↔ əmsallar
- [[syntheses/data-model-core]] — agri cədvəlləri (crops, sales, expenses)
- [[decisions/0002-tech-stack]] — agri custom stack
