---
title: "Aqrar hesablar planı — draft (istifadəçi təqdim etdi)"
type: source
status: active
created: 2026-05-20
updated: 2026-05-20
sources:
  - "söhbətdə istifadəçi tərəfindən təqdim olunan markdown artefakt (raw fayl yoxdur)"
tags: [finance, accounting, chart-of-accounts, mmus, azerbaijan, source, draft]
---

# Aqrar hesablar planı — draft

> İstifadəçi 2026-05-20-də aqrar mühasibatlıq üçün **başlanğıc hesablar planı** (chart of accounts) təqdim etdi. Artefaktın öz qeydi: *"domen üçün başlanğıc ... müştəri ehtiyacına görə dəqiqləşdirilməlidir"* → **draft**. Nömrələmə *"Azərbaycan MMUS məntiqinə yaxın"* (rəsmi MMUS olduğu iddia edilmir).
>
> Bu, əvvəlki Odoo materiallarından fərqli olaraq **agri-yə spesifik dizayn artefaktıdır** (xarici referans deyil). Tam işlək versiya: [[concepts/chart-of-accounts]].

## Nə təqdim olundu
- 5 sinif: Aktivlər (1), Öhdəliklər (2), Kapital (3), Gəlirlər (4), Xərclər (5).
- ~35 hesab, agri domeninə uyğunlaşdırılmış (bioloji aktivlər, toxum/gübrə/yem ehtiyatı, bitkiçilik/heyvandarlıq satışı, subsidiya, baytarlıq).
- 2 **ikili-yazılış (double-entry)** nümunə əməliyyat (qəpik integer ilə).

## Açar çıxarımlar (agri üçün)
1. Bu artefakt **ikili-yazılış mühasibatını** (Debet/Kredit, balanslı) açıq nümayiş etdirir → [[concepts/accounting-vs-operational-finance]]-dəki "tam accounting" istiqamətində **ən güclü dəlil** (KPI dashboard + Odoo materiallarından sonra, indi agri-spesifik). (**LINT 2026-09-24:** Q2 [[decisions/0009-finance-cost-model]] ilə bağlanıb — double-entry yox; bu artefakt yalnız gələcək faza üçün referansdır.)
2. Hesab nömrələri [[concepts/financial-ratios]]-dakı əmsalların girişlərinə birbaşa map olunur (AR=123, AP=212, satış=411-419, COGS=511-519).
3. Qəpik integer nümunələr mövcud vahid qərarı ilə uyğundur ([[syntheses/data-model-core]]).
4. ⚠ MMUS uyğunluğu **rəsmi mənbə ilə yoxlanılmalı** (taxes.gov.az / e-qanun.az) — bax: [[syntheses/open-questions]] Q1/Q9.

## Bağlantılar
- [[concepts/chart-of-accounts]] — bu artefaktdan yaradılan işlək COA
- [[concepts/accounting-vs-operational-finance]] — scope sualı (Q2), tam accounting dəlili
- [[concepts/financial-ratios]] — hesab → əmsal map
- [[concepts/odoo-accounting-workflow]] — COA nömrələmə/idarəetmə patterni (referans)
- [[syntheses/data-model-core]] — Finance cədvəlləri
