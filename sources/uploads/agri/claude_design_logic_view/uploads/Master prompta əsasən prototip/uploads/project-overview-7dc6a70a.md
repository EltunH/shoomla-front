---
title: "Project overview — agri / Farm Management System"
type: synthesis
status: active
created: 2026-05-19
updated: 2026-05-19
sources:
  - "[[sources/2026-05-18-session-vault-bootstrap]]"
  - "[[sources/2026-05-18-session-prd-review]]"
  - "[[sources/2026-05-18-fms-prd-techspec]]"
  - "[[sources/2026-05-18-fm-architecture-research]]"
tags: [overview, project, scope]
---

> ⚠️ **STALE — historical planning doc (May 2026); superseded.** The product has since narrowed:
> **MVP = orchard/planting (bağ/əkin) only** — cold storage, sorting, product-intake and the deep
> `Site→Parcel→…→Bed` hierarchy are **out of scope**. Live hierarchy: **Bağ → Meyvə → Kvartal →
> Seksiya → Cərgə → Ağac**; **12 modules**, **2 bağ**. **Current source of truth: the `wiki/` vault +
> `agri FMS.dc.html`.** Kept for history only.

# Project overview — agri

> Tək cümlə: **Azərbaycanda kənd təsərrüfatı (orchard/vineyard) idarə etmə veb proqramı; MVP-də real müştəri üçün, çox-farm tək təşkilat, soyuducu kirayəsi daxil.**

## Layihə kimliyi

| Sahə | Dəyər |
|---|---|
| Ad | agri (Farm Management System — FMS) |
| Pozisiya | **Farm operations platform** (sadəcə soyuducu/anbar proqramı deyil) |
| Domain | Kənd təsərrüfatı (orchard, vineyard, sonra geniş) |
| İstifadəçi | Tək təşkilat, bir neçə farm (Quba, Şamaxı, ...) |
| Yurisdiksiya | Azərbaycan (indi), sonra çox-ölkəli |
| Mərhələ | MVP scope, real müştəri var |
| İş prinsipi | Sənəd → kod (`~/Documents/Projects/agri/`) |

## Modullar (PRD-dən + qərarlardan)

1. **Orchard & Vineyard** — bağ/üzümlük idarəetmə (Land + CropSeason + Operations)
2. **Warehouse** — anbar, post-harvest, lot/batch
3. **Equipment** — texnika reyestri və təmir
4. **HR** — işçi, deductions (avans/cərimə — açıq sual)
5. **Finance** — operational finance (MVP); tam mühasibat **açıq sual** ([[concepts/accounting-vs-operational-finance]])
6. **Asset Rental** — soyuducu kirayəsi (yeni, PRD-də yox idi) ([[decisions/0005-asset-rental-module]])

> 🆕 **2026-05-20 spec pack** ([[sources/2026-05-20-product-spec-pack]]) konkret 10-modulluq **operational MVP** məzmunu verdi (double-entry **xaric**). ✅ İstifadəçi qərarı: **sıralama operations-first qalır** (spec-in storage-first sırası qəbul edilmədi; modul məzmunu saxlanır). Detal: [[syntheses/mvp-roadmap]].

## Tech stack — qısa

- **Backend**: Nest.js + Fastify, TypeORM, PostgreSQL 16
- **Frontend**: Vite + React + TS, TanStack (Router file-based + Query), Zustand (`persist`), Tailwind + shadcn/ui, RHF + Zod, date-fns
- **Auth**: JWT + bcrypt
- **Storage**: yerli (sonra DigitalOcean Spaces)
- **i18n**: AZ + EN (məcburi)
- **Vahidlər**: AZN qepik integer, gram integer
- **Platform**: responsive web (mobil app yox)

Tam: [[decisions/0002-tech-stack]].

## Domain model — qısa

- **Konfiqurasiya edilə bilən land hierarchy**: `Org → Farm → Site → Parcel → Block → Section → Row → Bed → Plant` (lazımi səviyyələr aktiv)
- **Crop Season** first-class entity (illik dövr ayrı entity)
- **Konkret cədvəllər** (generic Asset/Log yox)
- **Çox-farm, tək təşkilat**

Tam: [[decisions/0003-domain-model]], [[syntheses/data-model-core]].

## Qərar matrisı (cəm)

| ADR | Mövzu |
|---|---|
| [[decisions/0000-vault-bootstrap]] | llm-wiki vault, agriculture domain |
| [[decisions/0001-scope-docs-only-mvp]] | docs-only MVP, AZ, sonra çox-ölkəli |
| [[decisions/0002-tech-stack]] | tam tech stack |
| [[decisions/0003-domain-model]] | konfiqurasiya land, konkret cədvəllər |
| [[decisions/0004-crop-season-first-class]] | Crop Season ayrı entity |
| [[decisions/0005-asset-rental-module]] | generic rental modulu |
| [[decisions/0006-multi-farm-single-tenant]] | bir təşkilat, çox farm |

## Açıq suallar

→ [[syntheses/open-questions]]

Ən kritik: ƏDV statusu, tam mühasibat vs operational finance, debit-kredit detalı, avans qaydaları.

## Tarix

| Tarix | Hadisə |
|---|---|
| 2026-05-18 ~06:35 UTC | Vault bootstrap, llm-wiki desen ([[sources/2026-05-18-session-vault-bootstrap]]) |
| 2026-05-18 ~09:40 UTC | Layihə məqsədi elan, FM araşdırması + PRD ingest, qərarlar ([[sources/2026-05-18-session-prd-review]]) |
| 2026-05-19 ~15:36 UTC | Köhnə sessiya bərpası + bütün danışıqların wiki-yə yazılması ([[sources/2026-05-19-session-resume-howto]]) |
| 2026-05-20 | Maliyyə bilik bazası: KPI əmsalları, Odoo modeli/iş axını, aqrar COA, **məhsul spec pack** (10-modulluq operational MVP) ([[sources/2026-05-20-product-spec-pack]]) |

## Layihə kodu

- Yer: `~/Documents/Projects/agri/`
- Status: kod hələ yazılmayıb, yalnız `.claude/settings.json` mövcuddur
- Documentation tam yazıldıqdan sonra kod başlayacaq
