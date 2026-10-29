---
title: "Məhsul spec pack (6 sənəd: context, accounting rules, domain, MVP, data, API)"
type: source
status: active
created: 2026-05-20
updated: 2026-05-20
sources:
  - "söhbətdə təqdim olunan 6 markdown sənəd (00–05; raw fayl yoxdur)"
tags: [spec, mvp, accounting, domain, data-rules, architecture, source]
---

# Məhsul spec pack — 6 sənəd

> İstifadəçi 2026-05-20-də agri üçün **6 spesifikasiya sənədi** təqdim etdi (LLM kodlama agenti üçün yazılmış kontekst). Bu, ilk dəfə **agri MVP-nin konkret, normativ tərifidir**. Bu səhifə faktları əks etdirir; çıxarılan modellər ayrı concept-lərə yazılıb.

> ⚠ **LINT 2026-09-24:** spec-pack-in soyuducu/ticarət MVP-si **qəbul olunmayıb** ([[concepts/stock-and-intake]] banneri); cari MVP-1 = 7 modul ([[syntheses/mvp-roadmap]]). Pul/çəki tipi həll olunub: `bigint` qəpik, `gram` integer ([[CONVENTIONS]] K-04, [[decisions/0009-finance-cost-model]]).

## 00 — Product Context
- Sistem: aqrar biznes üçün **praktik veb mühasibat + əməliyyat aləti**.
- v1 izləməlidir: product intake, stok hərəkəti, müştəri balansları, gəlir, xərc, icarə/istifadə gəliri, sadə mənfəət/zərər, nağd+bank hərəkəti, audit tarixçəsi.
- İstifadəçilər: Owner, Accountant, Warehouse/cold-storage operator, Farm manager, Worker/data entry.
- Biznes tipləri: soyuducu anbar, meyvə/tərəvəz ticarəti, bağ/ferma, kiçik emal/çeşidləmə, **farm+storage+sales+services** birləşməsi.
- **MVP fəlsəfəsi**: ağır ERP olmamalı; sadə, minimum klik, gündəlik real əməliyyat, güclü audit, owner-səviyyə maliyyə görünüşü, **lazımsız mühasibat mürəkkəbliyindən qaç**.
- **🔴 Non-goals (MVP)**: **full double-entry general ledger**, payroll, qabaqcıl vergi avtomatlaşdırması, bank inteqrasiyaları, e-invoice, tam istehsal costing, AI vergi məsləhəti.

## 01 — Accounting Core Rules
- **Əsas prinsip**: əvvəl biznes reallığını izlə, sonra **təmiz operational data-dan** hesabat çıxar.
- **Pul**: JS float istifadə etmə; PostgreSQL-də `numeric(18,2)` (və ya bənzər decimal); TS-də Decimal və ya integer minor units; multi-currency mümkünsə currency code saxla. Sahələr: amount, currency, exchangeRate, amountBaseCurrency, transactionDate.
  - ⚠ **ZİDDİYYƏT**: vault qərarı `qəpik integer (bigint)` idi ([[syntheses/data-model-core]]). Bax: [[concepts/financial-record-model]], [[syntheses/prd-vs-research-contradictions]].
- **Transaction integrity**: hər maliyyə hərəkəti — unique id, transaction date, created date, actor/user, source module, source entity id, amount, **direction IN/OUT**, category, note, audit metadata.
- **No hard delete**: void / reversal / correction / archived / soft delete + audit log.
- **Audit**: hər create/update/delete — user id, timestamp, old value, new value, reason, request id.
- **Status model**: DRAFT, CONFIRMED, CANCELLED, VOIDED, ARCHIVED. Confirmed-ləri düzəltmək çətin olmalı → correction/reversal.
- **Mühasib təsdiqi tələb edir** (kod yazılmadan): tax categories, VAT rules, invoice requirements, depreciation rules, rəsmi hesabat formatları, payroll/əmək qaydaları. → [[syntheses/open-questions]] Q1.

## 02 — Agricultural Domain Accounting
- Əsas entity-lər: Farm, Land Parcel, Section, Crop, Season, Product, Batch/Lot, Customer, Supplier, Storage Room, Stock Movement, Service/Rental Agreement, Income, Expense, Payment, Debt/Receivable.
- Xərc kateqoriyaları: toxum/şitil, gübrə, pestisid, suvarma, əmək, texnika, yanacaq, qablaşdırma, nəqliyyat, saxlama, çeşidləmə/emal, təmir, icarə, kommunal, digər.
- **Product intake** sahələri → [[concepts/stock-and-intake]].
- **Stock movement types**: INTAKE, SALE, RETURN, TRANSFER, ADJUSTMENT, LOSS, WASTE, PROCESSING_IN, PROCESSING_OUT → [[concepts/stock-and-intake]].
- **Cold storage gəlir modelləri**: fixed rent/room, per ton, per kg, per day/month, service fee/operation, mixed. **Bir modeli hardcode etmə** → [[concepts/asset-rental]].
- **Customer balance** (konsiqnasiya daxil — biznes müştəri adından satır) → [[concepts/customer-balance]].
- **Profit/Loss MVP**: `mənfəət = confirmed income − confirmed expenses`. Sonra: satılmamış inventar, crop/season üzrə cost allocation, storage cost, depreciation, labor, tax.

## 03 — MVP Scope
- **Modullar (10)**: 1) Auth & Users (rollar: **OWNER, ACCOUNTANT, MANAGER, OPERATOR, VIEWER**), 2) Core Registry, 3) Product Intake, 4) Storage Room Occupancy, 5) Stock Movements, 6) Income, 7) Expenses, 8) Payments & Balances, 9) Dashboard, 10) Audit Log.
- **Excluded**: full legal tax reporting, auto bank sync, payroll, **double-entry ledger**, advanced inventory costing, mobile app, offline.
- **SIRALAMA fərqi (həll: operations-first)**: bu MVP storage/intake/finance-mərkəzlidir; [[syntheses/mvp-roadmap]] "əvvəl operations" deyir. ✅ İstifadəçi operations-first saxladı (2026-05-20) → spec-in sırası deyil, məzmunu götürülür.
- ⚠ **Rol fərqi**: spec-də **5 rol**; köhnə qeyd PRD-də "6 rol" idi ([[syntheses/open-questions]] Q8).

## 04 — Data Rules
- **ID**: UUID. **Tarixlər**: business date / created at / updated at ayrı.
- **Units**: hər miqdarda unit (kg, ton, box, piece, hectare, liter); səssiz qarışdırma, açıq çevir.
- **Weight**: grossWeight, tareWeight, deductionWeight, netWeight; `net = gross − tare − deduction`; mənfi net qadağan → [[concepts/stock-and-intake]].
- **Capacity**: capacityQuantity/Unit, currentOccupiedQuantity, availableQuantity; tutumu aşma yox (override + reason istisna).
- **Financial record**: amount, currency, transactionDate, status, categoryId, counterpartyId, sourceModule, sourceEntityId, note.
- **Editing**: DRAFT redaktə olunur; CONFIRMED birbaşa redaktə məhdud → correction/reversal.
- **Deletion**: maliyyə, intake, stock movement, payment, audit — fiziki silmə YOX; archivedAt/By/Reason.

## 05 — API & Architecture Rules
- API: success `{data, meta}`; error `{error:{code, message, details, request_id}}`.
- Backend laylar: controller / service / repository / dto / types / converter → [[concepts/api-architecture-conventions]].
- Modullar (15): auth, users, roles, customers, suppliers, products, units, storage, product-intake, stock-movements, income, expenses, payments, balances, dashboard, audit-log.
- Validation: required, positive amount/qty, valid date, valid status transition, capacity, permissions.
- **Transaction boundary**: bir biznes əməliyyatı çox qeyd yaradanda DB transaction (intake+stock movement; payment+balance update; sale+stock movement+income).

## Açar nəticələr
1. **Q2 (operational vs full accounting) MVP üçün həll olunur**: MVP = operational finance, double-entry GL **non-goal**. Tam mühasibat + COA gələcək. → [[concepts/accounting-vs-operational-finance]].
2. ⚠ Pul/çəki tipi ziddiyyəti (qəpik/gram int vs numeric(18,2)) — **istifadəçi: hələ açıq saxla** (2026-05-20). ~~Flag qalır.~~ → **HƏLL (LINT 2026-09-24):** `bigint` qəpik + `gram` integer, float/numeric yox (K-04).
3. MVP sıralaması — **istifadəçi qərarı: operations-first qalır** (2026-05-20). Spec-in storage-first sırası qəbul edilmədi; modul **məzmunu** saxlanır. [[syntheses/mvp-roadmap]].
4. **Formal ADR yazılmadı** — istifadəçi spec-i normativ qərar kimi rəsmiləşdirmədi; modul məzmunu + qaydalar referans/işlək bilik kimi saxlanılır.

## Bağlantılar
- [[concepts/financial-record-model]] · [[concepts/stock-and-intake]] · [[concepts/customer-balance]] · [[concepts/api-architecture-conventions]]
- [[concepts/accounting-vs-operational-finance]] · [[concepts/asset-rental]]
- [[syntheses/mvp-roadmap]] · [[syntheses/data-model-core]] · [[syntheses/open-questions]] · [[syntheses/prd-vs-research-contradictions]]
