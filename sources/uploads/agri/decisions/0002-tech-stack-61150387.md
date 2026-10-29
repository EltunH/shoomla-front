---
title: "ADR-0002 — Tech stack (backend + frontend + auth + storage + i18n)"
type: decision
status: active
created: 2026-05-19
updated: 2026-09-23
decided: 2026-05-18
sources:
  - "[[sources/2026-05-18-session-prd-review]]"
  - "[[sources/2026-05-18-fms-prd-techspec]]"
tags: [tech-stack, backend, frontend, auth, i18n]
---

# ADR-0002 — Tech stack

> ⚠️ **Qismən SUPERSEDED (2026-07-03):** backend + ORM hissəsi [[decisions/0007-backend-stack]] ilə əvəzlənib
> (Fastify **atıldı**, **PostGIS** əlavə olundu, TypeORM **təsdiqləndi**). "Sadəcə responsive web, mobil yox" →
> "online-first, offline-ready" kimi dəqiqləşdi ([[decisions/0011-build-conventions]]). **Frontend stack qüvvədədir.**

> Tək cümlə: **Nest.js+~~Fastify~~+TypeORM+PostgreSQL 16 backend (→ bax Düzəliş 2026-09-23), Vite+React+TS+TanStack frontend, JWT+bcrypt auth, AZ+EN məcburi, sadəcə responsive web, yerli file storage (sonra DigitalOcean Spaces).**

## Backend — ⚠ SUPERSEDED → [[decisions/0007-backend-stack]] (bax Düzəliş 2026-09-23)

| Komponent | Seçim | Qeyd |
|---|---|---|
| Runtime / framework | **Nest.js ~~+ Fastify adapter~~** → bax Düzəliş 2026-09-23 | PRD-də "Nest.js or Node.js or Python/FastAPI" ziddiyyəti həll edildi |
| ORM | **TypeORM** | PRD-dən təsdiq |
| DB | **PostgreSQL 16** | PRD-dən |
| Deployment | Docker | PRD-dən |

## Frontend

| Komponent | Seçim |
|---|---|
| Build tool | **Vite** (CRA deprecated) |
| Framework | React + TypeScript |
| Routing | **TanStack Router** (file-based, `src/routes/`) |
| Server state | **TanStack Query** |
| Client state | **Zustand** (əsas), Context (lazımi yerdə) |
| State persistence | **Zustand `persist` middleware** → localStorage |
| Styling | Tailwind CSS |
| Komponentlər | shadcn/ui (kopyala-yapışdır, kitabxana yox) |
| Icons | lucide-react |
| Forms | React Hook Form + Zod |
| Date | date-fns |

### Folder strukturu (frontend)
```
src/
  routes/          # TanStack Router file-based
  components/
    ui/            # shadcn komponentləri
    <feature>/     # feature-specific (animals/, milk/, ...)
  hooks/           # custom hooks (useAnimals, ...)
  lib/             # api.ts, utils.ts
  types/           # TS tipləri
  schemas/         # Zod sxemləri
```

### Client state: nə Zustand-da, nə TanStack Query-də

Assistant qeydi (uydurma deyil, qarışıqlığı önləmək üçün): server-side data (siyahılar, harvests, hər hansı API çağırışı nəticəsi) **TanStack Query cache**-ində qalır, Zustand-da yox. Çakışma riski.

| Zustand-da saxlanılır | TanStack Query-də saxlanılır |
|---|---|
| auth state (token, user info) | API-dən gələn siyahılar (animals, harvests, ...) |
| UI prefs (dil, sidebar, dark mode) | server-side filter nəticələri |
| `activeFarmId` (çox-farm üçün vacib) | server pagination |
| filter selections / form draft-lar | mutations |

## Auth

- **JWT + bcrypt**
- Sosial login (Google) **yoxdur**.

## i18n

- **AZ + EN**, hər ikisi v1-də **məcburi**.

## Mobil

- **Sadəcə responsive web**. Native app yox, PWA yox.

## File storage

- **İndi**: yerli disk.
- **Sonra**: DigitalOcean Spaces (S3-uyğun).

## Hosting / residency

- İstifadəçi özü edəcək. Residency tələbi **yoxdur**.

## Nəticələr

- Layihə Node.js/TypeScript mono-stack — frontend və backend ortaq dil.
- TypeORM seçilməsi DB modelinin Python-FastAPI-ya keçidini bağlayır.
- Çox-farm üçün `activeFarmId` client state-də kritik. → [[decisions/0006-multi-farm-single-tenant]]

## Mənbə

- [[sources/2026-05-18-session-prd-review]] (§F bölmə 3-4, §G)
- [[sources/2026-05-18-fms-prd-techspec]]

## Düzəliş 2026-09-23

> ADR tarixi qeyddir — orijinal mətn saxlanılır; köhnəlmiş sətirlər yuxarıda ~~üstündən xətt~~ ilə işarələnib.

- **Backend + ORM hissəsi [[decisions/0007-backend-stack]] (2026-07-03) ilə supersede olunub** — bu, faylın başındakı qeyddə var idi, indi «Backend» başlığında və TL;DR-da da göstərilir: Nest.js **Express** adapteri (Fastify atıldı), PostgreSQL 16 + **PostGIS**, TypeORM təsdiqləndi. Mənbə: [[syntheses/lint-2026-09-23-design-view]] §4.
- Frontend, auth, i18n və file storage bölmələrinə bu düzəliş toxunmur.
