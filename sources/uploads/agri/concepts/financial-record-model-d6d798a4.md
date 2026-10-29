---
title: "Maliyyə qeydi modeli (integrity, audit, status, no-delete)"
type: concept
status: active
created: 2026-05-20
updated: 2026-09-23
sources:
  - "[[sources/2026-05-20-product-spec-pack]]"
tags: [finance, accounting, audit, status, money, data-rules, mvp]
---

# Maliyyə qeydi modeli

> Hər maliyyə hərəkətinin (income, expense, payment, balance dəyişikliyi) ümumi qaydaları — integrity, audit, status, silinməmə. agri MVP üçün ~~**normativ**~~ **referans** ([[sources/2026-05-20-product-spec-pack]] §01, §04; LINT 2026-09-24: spec-pack MVP-si qəbul olunmayıb — kanon [[texniki-hesabat/03-modullar/3.00-evrensel-qaydalar]] + [[texniki-hesabat/03-modullar/3.08-finance]]). Bu, operational finance modelidir (double-entry deyil — [[concepts/accounting-vs-operational-finance]]).

## Əsas prinsip
Əvvəl **biznes reallığını** izlə, sonra **təmiz operational data-dan** hesabat çıxar. (Hesabatlar data üzərində törəmədir.)

## Pul saxlanması
- JS floating-point `number` **istifadə etmə** (yekun hesablama üçün).
- Sahələr: `amount`, `currency`, `exchangeRate`, `amountBaseCurrency`, `transactionDate`.
- Multi-currency mümkünsə **currency code həmişə saxla**.

> ~~⚠ **AÇIQ ZİDDİYYƏT — pul tipi**~~ → **✅ HƏLL (LINT 2026-09-23): pul = `bigint` qəpik**, `numeric(18,2)` ziddiyyəti bunun xeyrinə bağlandı; çəki = gram integer; float qadağan — [[decisions/0009-finance-cost-model]] (2026-07-03) + [[texniki-hesabat/_konvensiya]] §2. Tarixi kontekst:
> - Spec (§01): PostgreSQL `numeric(18,2)`; TS-də Decimal **və ya** integer minor units.
> - Vault qərarı ([[syntheses/data-model-core]], [[syntheses/mvp-roadmap]]): **qəpik integer (`bigint`)**, decimal yox.
> - Üst-üstə düşən nöqtə: "integer minor units" hər ikisində var. Fərq: DB-də `numeric` vs `bigint`.
> - ~~**Susmaqla həll edilmir** — istifadəçi qərarı gözlənilir.~~ Bax: [[syntheses/prd-vs-research-contradictions]].
> - Eyni sual **çəki** üçün də: vault "gram integer" vs spec gross/tare/net (vahidli). Bax: [[concepts/stock-and-intake]]. (→ gram integer, ADR-0009.)

## Transaction integrity (hər maliyyə hərəkəti)
unique id · transaction date · created date · actor/user · **source module** · **source entity id** · amount · **direction: IN / OUT** · category · note · audit metadata.

> `sourceModule` + `sourceEntityId` = hər maliyyə sətri öz mənbə sənədinə bağlıdır (intake, sale, rental invoice, ...). [[concepts/customer-balance]] də bu prinsipə əsaslanır.

## Status modeli
~~`DRAFT → CONFIRMED → (CANCELLED | VOIDED | ARCHIVED)`~~ → **LINT 2026-09-24 (kanon):** `DRAFT → CONFIRMED → (VOID | ARCHIVED)` — `CANCELLED` yoxdur ([[texniki-hesabat/03-modullar/3.00-evrensel-qaydalar]] «Kanonik lifecycle»)
- DRAFT: redaktə açıq.
- CONFIRMED: birbaşa redaktə **məhdud** → correction/reversal üstün.
- **LINT 2026-09-23 (kanon):** append-only `financial_events` spine (IN/OUT, bigint qəpik), hesablamalara **yalnız CONFIRMED** sayılır, düzəliş = yeni sətir, balanslar derived — [[decisions/0009-finance-cost-model]], [[texniki-hesabat/03-modullar/3.08-finance]].

> 🆕 **Dəlil (2026-06-17, SoftFarm)**: rəqib SoftFarm tech-map üçün eyni patterni göstərir — **draft → approve (затвердити) → kilidli (redaktə yox) → reject (відхилити) ilə geri aç** ([[sources/2026-06-17-softfarm-tech-map-operations]]). agri-nin DRAFT→CONFIRMED immutability qaydası ilə üst-üstə düşür.

## No hard delete
Maliyyə, intake, stock movement, payment, audit log **fiziki silinmir**. İcazəli üsullar:
- void transaction · reversal transaction · correction transaction · archived status · soft delete + audit log.
- Sahələr: `archivedAt`, `archivedBy`, `archiveReason`.
- **LINT 2026-09-23 — ⚡SRS-v2 #30 (owner 2026-07-17), üç qat:** (a) maliyyə qeydləri **heç vaxt silinmir** (yalnız ləğv — cəmdən çıxır); (b) system/base kataloq silinmir (deaktiv); (c) yalnız user kataloq əlavəsi silinə bilər — soft-delete (`deleted_at`) + sahə-sahə surəti audit-ə ([[texniki-hesabat/_konvensiya]] ⚡#30).

## Audit tələbləri
Hər create/update/delete-bənzər əməliyyat: user id · timestamp · old value · new value · reason (varsa) · request id (varsa).
→ MVP modulu: Audit Log (hər write loglanır). (**LINT 2026-09-23:** owner 11.08 «HƏR ŞEY auditə» — hər yazı + sessiya hadisələri (giriş/çıxış/rədd), oxunuşlar yox — [[claude_design_logic_view/wiki/Backend Handoff|Handoff]]; → [[texniki-hesabat/03-modullar/3.15-audit]].)

## Mühasib təsdiqi (kod yazılmadan)
Yerli mühasiblə təsdiqlənməli: tax categories, **VAT rules**, invoice requirements, depreciation rules, rəsmi maliyyə hesabat formatları, payroll/əmək qaydaları. → [[syntheses/open-questions]] Q1.

## agri implikasiya
- Bu model bütün Finance modullarının (income, expenses, payments, balances) baza qaydasıdır.
- ƏDV (VAT) ~~açıqdır~~ təxirə salınıb ([[decisions/0009-finance-cost-model]]) → `amount` strukturuna gələcəkdə vergi sahələri əlavə oluna bilər.
- Profit/Loss MVP = `confirmed income − confirmed expenses` (yalnız CONFIRMED status).

## Bağlantılar
- [[sources/2026-05-20-product-spec-pack]]
- [[concepts/accounting-vs-operational-finance]] — operational (double-entry deyil)
- [[concepts/customer-balance]] · [[concepts/stock-and-intake]] · [[concepts/api-architecture-conventions]]
- [[syntheses/data-model-core]] · [[syntheses/open-questions]]
