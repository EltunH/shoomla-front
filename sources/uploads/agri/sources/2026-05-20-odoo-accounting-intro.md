---
title: "Odoo Accounting — giriş videosu (layout + əsas anlayışlar)"
type: source
status: active
created: 2026-05-20
updated: 2026-05-20
sources:
  - "söhbətdə təqdim olunan video transkripti (Odoo Accounting seriyası, 1-ci video; raw fayl yoxdur)"
tags: [finance, accounting, odoo, reference, source, transcript]
---

# Odoo Accounting — giriş videosu

> İstifadəçi 2026-05-20-də Odoo Accounting tutorial seriyasının 1-ci videosunun transkriptini təqdim etdi. Nümunə şirkət: **Bloom** (plants and supplies). Bu səhifə **yalnız transkriptdə deyilənləri** əks etdirir — kənar Odoo bilik əlavə edilməyib.
>
> **Çərçivə**: agri Odoo üzərində qurulmur (custom stack — [[decisions/0002-tech-stack]]). Bu transkript accounting **dizaynı üçün referans** kimi ingest edilir. Çıxarılan model: [[concepts/odoo-accounting-model]].

## Transkriptdən faktlar

### Odoo Accounting nədir (00:05–00:29)
- Digər accounting tətbiqlərinin xüsusiyyətlərinə malikdir: invoice, bill və payment idarəetməsi; bu qeydləri bank əməliyyatları ilə **reconcile** (uzlaşdırma); budget idarəetməsi.
- Əlavə üstünlük: Odoo database-indəki digər app-larla **inteqrasiya**.

### Settings və fiscal localization (00:48–02:00)
- Database-in görünüşü **fiscal localization**-dan asılıdır.
- Müxtəlif ölkələrin fərqli accounting tələbləri və normaları var; fiscal localization Odoo-nun database-i həmin ölkənin tənzimləmələrinə uyğunlaşdırma üsuludur.
- Dəyişdirmə: **Configuration → Settings → fiscal localization**.
- ⚠ **Kritik**: ilk journal entry yaradıldıqdan sonra fiscal localization **dəyişdirilə bilməz**. Invoice/bill yaratmazdan əvvəl düzgün qurulmalıdır.
- Settings səhifəsində: tax default-ları, customer invoice parametrləri, sənədlərin rəqəmsallaşdırılması (digitizing) parametrləri.
- Yuxarıdakı search bar ilə həm accounting, həm digər app-larda parametr axtarmaq olar.

### Menyu: Dashboard, Customers, Vendors (02:04–03:13)
- **Dashboard**: hər journal üçün bir kart olan **Kanban** görünüşü. Ümumi iş axınları: sales journal-da yeni customer invoice; purchases journal-da vendor bill yükləmə; bank journal-da bank əməliyyatlarının reconcile-i. "New" düyməsi ilə yeni journal yaratmaq olar (məs. başqa bank hesabı üçün).
- **Customers menyusu**: invoices, credit notes, payments, **direct debit mandates** (hesabını birbaşa tutmağa icazə vermiş müştərilər üçün) və s.
- **Vendors menyusu**: vendor bills, refunds, payments, **batch payments** (SEPA, NACHA kimi ödəniş faylları yaratmaq üçün) və s.

### Əsas accounting anlayışları (03:13–05:23)
- **Journal item**: bir hesaba (account) əlavə edilən və ya çıxılan məbləğ. Hər journal item ya **debit**, ya **credit**-dir (müsbət/mənfi olmasına görə).
- **Journal entry**: balanslı olmalı olan journal item-lərin kombinasiyası — debit və credit dəyərləri **bərabər** olmalıdır.
- Hər **customer invoice, vendor bill və bank transaction** bir journal entry yaradır (həmin qeydlə bağlı accounting hərəkətlərini izləmək üçün).
- "Journal Items" görünüşü (Review menyusu) ≠ "Journal Entries" görünüşü (Accounting menyusu): birincisi ayrı-ayrı journal item-lər haqqında daha çox detal, ikincisi journal entry-nin bütövlükdə məlumatını verir.
- **Journal**: journal entry-ləri təşkil etmə üsulu (sales / purchases / bank ayrı-ayrı saxlanılır).

### Menyu: Accounting, Review, Reporting, Configuration (05:23–07:04)
- **Accounting menyusu**: automatic transfers, analytic items, budgets, assets, loans. Action-lar: journal item reconcile, **lock date** (müəyyən tarixdən sonra entry post etməyi qadağan edir).
- **Review menyusu**: inventory valuation, asset-lər üçün depreciation schedule, loan analizi, fərdiləşdirilə bilən **annual audit report**.
- **Reporting menyusu**: **general ledger** (bütün hesabların debit/credit balansı; hər hesabı açıb onun balansını təşkil edən journal item-ləri görmək olar; müəyyən dövr üzrə baxış). Həmçinin: **balance sheet**, **profit and loss statement**, partner ledger, **aged payables/receivables**, **tax return**.
- **Configuration menyusu**: settings, payment terms, taxes, **chart of accounts** və s.

## Açar çıxarımlar (agri üçün)
1. Odoo accounting **tam ikitərəfli (double-entry)** modeldir: journal item (debit/credit) → balanslı journal entry → journal → general ledger. Bu, [[concepts/accounting-vs-operational-finance]]-dəki "Tam Accounting" tərəfinin **konkret nümunəsidir**.
2. Hər invoice/bill/bank transaction avtomatik journal entry yaradır — yəni əməliyyat sənədi ilə mühasibat yazılışı **bağlıdır**.
3. Balance sheet + P&L Odoo-da standart hesabatdır → [[concepts/financial-ratios]]-dəki balans-əsaslı əmsalları qidalandıran məhz bu hesabatlardır.
4. Fiscal localization anlayışı agri-nin çox-ölkəli planı ([[decisions/0001-scope-docs-only-mvp]]) üçün uyğun pattern ola bilər.

## Bağlantılar
- [[concepts/odoo-accounting-model]] — bu transkriptdən çıxarılan referans model
- [[concepts/accounting-vs-operational-finance]] — Odoo = "tam accounting" tərəfi
- [[concepts/financial-ratios]] — balance sheet / P&L əsaslı əmsallar
- [[decisions/0002-tech-stack]] — agri custom stack (Odoo istifadə olunmur)
