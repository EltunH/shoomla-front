---
title: "Söhbət — PRD review + scope/tech qərarları (2026-05-18 ~09:40 UTC)"
type: source
status: active
created: 2026-05-19
updated: 2026-05-19
source_date: 2026-05-18
source_kind: chat-transcript
raw: "[[raw/transcripts/2026-05-18-session-2eed02f0]]"
session_id: 2eed02f0-19f0-4678-8aa2-bf0a66041d1c
tags: [scope, tech-stack, domain-model, prd, finance]
---

# Söhbət — PRD review + scope/tech qərarları

> agri layihəsinin **ən böyük və ən mühüm sessiyası**. İki referans sənəd (FM architecture research, FMS PRD/TechSpec) ingest edildi. Scope, tech stack, domain model qərarları verildi. 4 başlıqlı sual cədvəli yaradıldı — 3-ü cavablandı, **2-ci başlıq (Finance/mühasibat) cavabsız qalıb**.

> ⚠ **LINT 2026-09-24:** tarixi söhbət — burada verilən bir neçə qərar sonradan dəyişib: Fastify → **Express** ([[decisions/0007-backend-stack]]) · «Multi-tenant SaaS DEYİL» → **multi-tenant**, `org_id` + RLS ([[decisions/0008-multi-tenancy-org-scoping]], [[decisions/0012-rls-faz0]]) · konfiqurasiya olunan iyerarxiya → **sabit** ([[decisions/0003-domain-model]] Düzəliş) · 2-ci başlıq (Finance) [[decisions/0009-finance-cost-model]] ilə bağlanıb.

## Mənbə

- Raw transcript: [[raw/transcripts/2026-05-18-session-2eed02f0]]
- Session ID: `2eed02f0-19f0-4678-8aa2-bf0a66041d1c`
- Tarix: 2026-05-18 (09:40 – 11:48 UTC)
- Yer: `~/.claude/projects/-home-patriot-Documents-Projects-agri/2eed02f0-19f0-4678-8aa2-bf0a66041d1c.jsonl`

## Sessiyanın blokları

### A. Autoresearch qarışıqlığı (09:40 – 09:42)
İstifadəçi soruşdu: "auto research gore bilirse?". Aydınlaşdırıldı: autoresearch pattern yalnız ML model treninqi üçündür, agri layihəsinə **aidiyyəti yoxdur**. Heç bir şey başladılmadı.

### B. Layihə məqsədinin elanı (09:46)
İstifadəçi: kənd təsərrüfatı idarə etmə proqramı, çox modullu, finance daxil (alqı-satqı, giriş-çıxış, ƏDV təsiri, xərclər). MVP, real müştəri var. Agri (farmOS-a yaxın) və ya başqa sistemlər kimi.

**Qərarlar verildi**:
- Yalnız sənədləşdirmə (kod sonra). → [[decisions/0001-scope-docs-only-mvp]]
- Yer: `~/Documents/Obsidian/agri/` (yeni vault yox).
- Yurisdiksiya: Azərbaycan (indi), sonra çox-ölkəli.
- Texniki qərarlar istifadəçi tərəfdən gələcək.

### C. Farm management arxitektura araşdırması ingest (10:02)
İstifadəçi başqa LLM ilə aparılmış araşdırmanın çıxışını paylaşdı. raw-a saxlandı: [[raw/articles/2026-05-18-farm-management-architecture-research]]. Özet: [[sources/2026-05-18-fm-architecture-research]].

Əsas tezislər: farm operations platform pozisiyası, konfiqurasiya edilə bilən land hierarchy, 5-li nüvə (Asset/Location/CropSeason/OperationLog/Lot), MVP sıralaması, Asset Rental modulu.

### D. FMS PRD/TechSpec ingest (10:36)
İstifadəçi `.docx` faylı paylaşdı. Çıxarıldı, raw-a saxlandı: [[raw/articles/2026-05-18-fms-prd-techspec-v1.0]]. Özet: [[sources/2026-05-18-fms-prd-techspec]].

### E. 4 başlıqlı dəqiqləşdirmə sualları (10:42)
PRD-ni FM araşdırması və şifahi tələblərlə tutuşduraraq 4 qrup sual:

1. **PRD ↔ araşdırma ziddiyyətləri** (Crop Season, Land hierarchy, Asset/Log, Multi-tenant, Rental)
2. **Şifahi tələblərə (ƏDV, mühasibat, debit-kredit, avans) PRD-də uyğunsuzluqlar** ← **cavabsız**
3. **PRD daxili ziddiyyətlər** (Backend dili, ORM, Frontend Routing)
4. **Texniki qərarlar** (Backend, DB hosting, Storage, Auth, Dil, Mobil, Hosting yeri)

### F. İstifadəçinin cavabları (11:44 – 11:48)

**Bölmə 1 (domain model)**:
- 1.1 Crop Season cədvəli əlavə edilir.
- 1.2 PRD-nin sadə modeli baza, **konfiqurasiya edilə bilən** (`parcel → kvartal → section`), `row`/`plant` optional saxlanılır.
- 1.3 Konkret cədvəllər (generic Asset/Log yox).
- 1.4 Çox-farm.
- 1.5 Soyuducu kirayəyə verilir → Asset Rental var.

**Bölmə 3 (PRD daxili)**:
- 3.1 Nest.js + Fastify.
- 3.2 TypeORM.
- 3.3 Vite + React + TS + TanStack Router (file-based) + TanStack Query + Zustand/Context + Tailwind + shadcn/ui + lucide-react + React Hook Form + Zod + date-fns. Folder strukturu detallı verildi.

**Bölmə 4 (texniki)**:
- 4.1 Nest.js (təkrar)
- 4.2 hosting istifadəçi özü edəcək
- 4.3 File storage: yerli, sonra DigitalOcean Spaces
- 4.4 JWT + bcrypt (təsdiq)
- 4.5 AZ + EN hər ikisi v1-də məcburi
- 4.6 Sadəcə responsive web (mobil app yox, PWA yox)
- 4.7 Hosting residency tələbi yoxdur

**Bölmə 2**: Cavabsız qaldı — istifadəçi araşdırıb sonra deyəcək. → [[syntheses/open-questions]]

### G. Çox-farm və Zustand detalı (11:48)
- **Çox-farm = tək təşkilatın bir neçə farm-ı** (Quba, Şamaxı). Multi-tenant SaaS DEYİL.
- Data model: `farm_id` FK; ayrı `tenant_id` yox. Gələcəkdə multi-tenant lazım olsa `Company`/`Organization` cədvəli genişlənsin.
- Zustand əsas, Context lazımi yerdə. **`persist` middleware** ilə localStorage.

Assistant qeydi: server-side data (siyahılar, harvests, ...) **TanStack Query** cache-ində qalmalıdır, Zustand-da yox (çakışma riski). Zustand-da tipik saxlananlar: auth state, UI prefs, `activeFarmId`, filter/form draft-lar.

## Sessiyadan çıxan ADR-lar

- [[decisions/0001-scope-docs-only-mvp]]
- [[decisions/0002-tech-stack]]
- [[decisions/0003-domain-model]]
- [[decisions/0004-crop-season-first-class]]
- [[decisions/0005-asset-rental-module]]
