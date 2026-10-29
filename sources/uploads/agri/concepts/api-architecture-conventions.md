---
title: "API və arxitektura konvensiyaları (MVP)"
type: concept
status: active
created: 2026-05-20
updated: 2026-09-23
sources:
  - "[[sources/2026-05-20-product-spec-pack]]"
tags: [architecture, api, backend, conventions, data-rules, mvp]
---

# API və arxitektura konvensiyaları

> agri backend üçün konkret konvensiyalar ([[sources/2026-05-20-product-spec-pack]] §04, §05). Tech stack qərarını ([[decisions/0002-tech-stack]]; backend hissəsi → [[decisions/0007-backend-stack]]) tamamlayır (Nest.js (Express) + TypeORM + PostgreSQL 16 + PostGIS).

## API cavab formatı
**Success:**
```json
{ "data": {}, "meta": {} }
```
**Error:**
```json
{ "error": { "code": "ERROR_CODE", "message": "Human readable", "details": {}, "requestId": "uuid" } }
```
> **LINT 2026-09-23:** zərf sahələri camelCase — ~~`request_id`~~ → `requestId` (+ `rule?`), owner 2026-08-16 (ACIQ D6) — [[CONVENTIONS]] K-10. Kontrakt = **OpenAPI 3.1**, koddan generasiya + CI drift gate (K-10.1, 2026-08-17).

## Backend layları (hər modul)
`controller → service → repository → dto → types → converter/mapper`
- **Controller**: request alır, input validate edir, service çağırır, cavab qaytarır.
- **Service**: biznes qaydaları, orkestrasiya, **transaction sərhədləri**.
- **Repository**: yalnız DB sorğuları.
- **Converter**: DB entity → response DTO.

## Modullar (15)
~~auth · users · roles · customers · suppliers · products · units · storage · product-intake · stock-movements · income · expenses · payments · balances · dashboard · audit-log.~~ (spec-pack siyahısı — köhnəlib)

→ **LINT 2026-09-23 — cari 15 Nest modulu** ([[texniki-hesabat/_konvensiya]] §3): `auth` · `users` · `land` · `tenure` · `plantings` · `field-work` · `materials` · `finance` · `accounts` · `registry` · `agronomy` · `machinery` · `alerts` · `dashboard` · `audit`. MVP-1 kəsimi = 7 modul: auth → registry → land → plantings → field-work → materials → finance (owner 2026-08-11).

## Data qaydaları
- **ID**: UUID.
- **Tarixlər ayrı**: business date (əməliyyat) · created at · updated at.
- Maliyyə qeydi sahələri: [[concepts/financial-record-model]].

## Validation
required fields · positive amounts · positive quantities · valid date · **valid status transition** · capacity rules · permissions.

## Transaction boundary (DB transaction)
Bir biznes əməliyyatı çox qeyd yaradanda atomik DB transaction:
- product intake + stock movement (spec-pack; product intake MVP-də YOX)
- ~~payment + customer balance update~~ → payment (**balans saxlanmır, derived** — [[texniki-hesabat/_konvensiya]] §2)
- sale + stock movement + income

> **LINT 2026-09-23:** bir sorğu = bir transaction + `SET LOCAL app.current_org` ([[decisions/0014-tenant-context-propagation]], 2026-08-16); RLS Faz 0-dan ([[decisions/0012-rls-faz0]]).

## agri implikasiya
- Bu konvensiyalar kod fazasında ([[syntheses/project-overview]]) birbaşa tətbiq olunacaq.
- `valid status transition` validasiyası [[concepts/financial-record-model]] status modelinə bağlıdır.
- ~~Module siyahısı [[syntheses/mvp-roadmap]]-dakı MVP scope ilə uyğundur.~~ → köhnəlib; cari modul dəsti yuxarıda (LINT 2026-09-23). Kanonik konvensiyalar: [[CONVENTIONS]], [[decisions/0011-build-conventions]].

## Bağlantılar
- [[sources/2026-05-20-product-spec-pack]]
- [[decisions/0002-tech-stack]] — stack qərarı (bu konvensiyalar onu tamamlayır)
- [[concepts/financial-record-model]] · [[syntheses/mvp-roadmap]]
