---
title: "ADR-0007 — Backend stack: Nest.js (Express) + PostgreSQL 16 + PostGIS + TypeORM"
type: decision
status: active
created: 2026-07-03
updated: 2026-09-23
decided: 2026-07-03
supersedes: "[[decisions/0002-tech-stack]] (backend + ORM hissəsi)"
sources:
  - "[[decisions/0002-tech-stack]]"
  - "backend architecture session 2026-07-03 → [[decisions/2026-07-03-backend-qa]]"
tags: [tech-stack, backend, orm, postgis, nest, decision]
---

# ADR-0007 — Backend stack

## Status
**Accepted (2026-07-03).** [[decisions/0002-tech-stack]]-nin **backend + ORM** hissəsini supersede edir. Frontend stack (Vite/React/TanStack/shadcn) toxunulmur. — **amended 2026-09-23** (Cache & Queue → ADR-0013; bax Düzəliş 2026-09-23).

## Context
- Tək backend+devops developer (istifadəçi), 1 frontend developer. Kodun böyük hissəsi LLM ilə yazılacaq.
- Deploy: local dev indi → sonra tək DigitalOcean droplet + docker-compose (k8s/managed-cloud yox).
- İş yükü **iki ağır tərəfli**: (a) korrektlik-kritik maliyyə aqreqasiyası (maya dəyəri per kg/sort, cash-position, recursive land hierarchy), (b) PostGIS spatial sorğular (xəritə sonra gəlir, amma ORM-u indi təyin edir).
- SaaS-later → multi-tenant ([[decisions/0008-multi-tenancy-org-scoping]]).

## Decision
- **Nest.js** — Express adapter (Fastify **atıldı**; tək droplet-də perf ehtiyacı yox). Çox-modullu domen + LLM authorship üçün məcburi modul sərhədləri dəyər verir.
- **PostgreSQL 16 + PostGIS** — `postgis/postgis:16-3.5` image (sıfır əlavə infra). Bax [[decisions/0010-spatial-postgis]].
- **TypeORM** — ORM. (Fakt-təsdiqli iki namizəddən biri; **Prisma eliminasiya**, aşağı bax. Yekun seçim istifadəçininki, 2026-07-03.)
- **JWT + bcrypt** auth; Node/TS mono-stack.
- **Məcburi şərt** (TypeORM-u sağlam edən): bütün maliyyə aqreqasiyası versiyalı Postgres VIEW/function-larda + golden-value testlərdə yaşayır, TypeORM QueryBuilder-də YOX. → [[decisions/0011-build-conventions]].

## Consequences
**Müsbət:** ən yetkin native PostGIS dəstəyi (native Polygon/MultiPolygon, GeoJSON, `spatial:true` GiST); first-party `@nestjs/typeorm`; ən böyük LLM corpus → solo dev üçün ən az plumbing; ADR-0002 default olduğu üçün ən aşağı keçid xərci.
**Qəbul edilən xərclər:** QueryBuilder zəif-typed (`getRawMany()→any`) → [[decisions/0011-build-conventions]] VIEW qaydası ilə neytrallaşır; TypeORM tələləri (`cascade`/`save()` sehri, səs-küylü migration autogen) → explicit repository metodları + əl ilə yazılmış migration-larla qaçırılır.
**Neytral:** ORM `controller→service→repository` sərhədinin arxasında qapalıdır (bax `concepts/api-architecture-conventions`) → swap xərci məhdud.

## Alternatives Considered
- **Drizzle** — araşdırma #1 (SQL-first; typed `sql\`\`` həm maliyyə CTE/ROLLUP-u, həm ST_* spatial-ı daşıyır). Steel-man: korrektlik üçün ən yaxşı fit. Seçilmədi: istifadəçi TypeORM-un spatial yetkinliyi + Nest inteqrasiyası + LLM corpus-unu solo dev üçün daha yüksək qiymətləndirdi; Drizzle-in MULTIPOLYGON custom-type + gənc ekosistem + LLM-in köhnə API yazması həlledici mənfilər idi.
- **Kysely + kysely-postgis** — ən yaxşı typed SQL, amma spatial add-on immature (v0.5.2, ~26 star) + migration/schema DIY.
- **Prisma — ELİMİNASİYA**: native PostGIS yoxdur (`Unsupported("geometry")`; native dəstək tələbi Dek 2024 "not planned" bağlanıb) + aggregate API `ROLLUP`/window ifadə edə bilmir → **hər iki** əsas tələbdə uğursuz.
- **Fastify + bare modular monolith** — rədd: korrektlik-kritik app-da Nest-in cross-cutting maşınını əl ilə yenidən qurmaq.

## Revisit when
- TypeORM migration/typing ağrısı delivery bottleneck olar → Drizzle-i yenidən düşün (schema repository arxasında qapalı olduğu üçün swap məhduddur).
- Express-ə aid ölçülmüş throughput tavanı (tək droplet-də olmayacaq).

## Düzəliş 2026-09-23

> ADR tarixi qeyddir — orijinal mətn saxlanılır.

- **Cache & Queue — [[decisions/0013-redis-cache-queue]] ilə supersede olunub** (owner 2026-08-11): Redis cache + BullMQ, iki ayrı Redis instansiyası, qadağan zona ilə. ADR-0013 özünü bu ADR-in «Cache & Queue YOXDUR» bəndinin supersede-i sayır; qeyd: bu mətndə həmin adda bənd hərfən yoxdur — ADR-0013-ün Context-i onu «Redis və queue tək-droplet / tək-org miqyasında YAGNI sayılıb rədd edilmişdi» kimi ifadə edir. Mənbə: [[syntheses/lint-2026-09-23-design-view]] §4.
- **Hosting/deploy — owner-də (A2, 2026-09-23).** Context-dəki deploy hədəfinə dair seçim owner-indir ([[code-sessions/OWNER-QERARLAR]] §5).
