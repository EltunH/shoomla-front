---
title: "SRS §10 — Persistence & API sərhədləri"
type: srs-section
status: stale
created: 2026-07-04
updated: 2026-09-23
tags: [srs, api, persistence, backend, multi-tenancy, conventions]
---

# §10 — Persistence & API sərhədləri

> ⚠ **Köhnəlib (LINT 2026-09-23):** bu SRS bölməsi 2026-07-04 snapshot-dır; 2026-07-16-dan kanon = [[texniki-hesabat/02-texniki-memarliq]] (+ [[texniki-hesabat/_konvensiya]] ⚡SRS-v2/v3), sonra ADR 0012–0016, [[CONVENTIONS]] və [[code-sessions/OWNER-QERARLAR]] (2026-09-23).
> Ziddiyyətdə bu səhifə deyil, onlar keçərlidir. Tarixi istinad üçün saxlanılır.

> Mənbə: [[decisions/0007-backend-stack]] · [[decisions/0008-multi-tenancy-org-scoping]] · [[decisions/0010-spatial-postgis]] · [[decisions/0011-build-conventions]] · [[concepts/api-architecture-conventions]] (**diqqət:** oradakı 15-modul siyahısı köhnədir — §5-də kanonik xəritəyə map olunur) · §00 session qərarları (UUID, tam server-side persistence). Kilidli ADR qaydaları burada **təkrarlanmır** — yalnız istinad + SRS-səviyyə tamamlama.

## 1. Stack (istinad)
Nest.js (Express) + PostgreSQL 16 + PostGIS + TypeORM + JWT/bcrypt — [[decisions/0007-backend-stack]]-də kilidlidir; burada yenidən müzakirə olunmur. ORM `controller→service→repository` sərhədinin **arxasında qapalıdır** (ADR-0007 Consequences): heç bir controller/DTO TypeORM entity-ni birbaşa expose etmir — swap xərci məhdud qalır.

## 2. Persistence prinsipi: TAM server-side
- **Owner qərarı (§00, 2026-07-04): persistence = tam server-side.** Prototipin localStorage/in-memory pattern-ləri **KÖÇMÜR** — heç bir biznes datası client-də persist olunmur; source of truth həmişə API+Postgres-dir.
- Prototipdə "göstərilir amma tətbiq olunmur" olan hər şey (fake client-side auth, RBAC matrisi — [[srs/02-roles-rbac]]) real sistemdə **server-side enforce** olunur.
- Client-də yalnız ephemeral cache (TanStack Query və s.) — refresh-də itməsi problem yaratmamalıdır.

## 3. Tenancy və scope sərhədi (istinad + tamamlama)
- [[decisions/0008-multi-tenancy-org-scoping]] kilidli: `org_id NOT NULL` hər tenant-owned cədvəldə (leaf + spatial daxil); `org_id` **yalnız JWT claim-dən**; **bir məcburi choke point** (TenantContext + base-repository auto `WHERE org_id`, `.unsafeAllOrgs()` explicit); UUID PK; RLS deferred, seam hazır (non-superuser rol, `SET LOCAL app.current_org`).
- **İkinci filter — bağ-scope:** user-in bağ əhatəsi ([[srs/02-roles-rbac]] Scope oxu) org_id-dən sonra **server-side** tətbiq olunur. Fərq: user-ə təyin olunmuş scope = authorization (server yoxlayır); `activeFarmId` = scope daxilində UX filtri (client-supplied, security sərhədi deyil — ADR-0008).
- **Standing test:** 2-org parametric integration test (org A ↔ org B heç bir sətri oxuya/yaza bilməz, hesabat views daxil — ADR-0008).

## 4. API konvensiyaları (ADR-0011 §5 təsdiqi)
- **Zərf:** `{data, meta}` / `{error:{code,message,details,request_id}}` — Nest global interceptor + exception filter ([[concepts/api-architecture-conventions]]). `request_id` hər cavabda (log korrelyasiyası → [[srs/09-non-functional]] §8.3).
- **Laylar (hər modul):** `controller → service → repository → dto → types → converter/mapper` ([[concepts/api-architecture-conventions]] — ADR-0011 §5 ilə təsdiqlənmiş tam siyahı); **transaction sərhədi service-də**.
- **ID = UUID** (§00 session + ADR-0008). **Tarixlər ayrı:** `business_date` (əməliyyat) · `created_at` · `updated_at`.
- **Validation sinfi** (concept-dən): required · positive amount/quantity · valid date · **valid status transition** ([[srs/01-domain-model]] status modeli) · permission (RBAC §02) + org/bağ scope (§3).
- **Error kodları — minimal sabit siyahı (SRS-səviyyə):** tam kataloq kod fazasında sabit registry-dir, amma SRS-in artıq adlandırdığı rəddlər üçün kodlar indidən sabitlənir ([[srs/08-integrity-audit]] §3 bloklanmış-cəhd jurnalı ilə 1:1):
  `STALE_UPDATE` (§8) · `HARD_CAP_CASH` (hesab hard-cap, §04 §4) · `HARD_CAP_RETRO` (retro hard-cap, §04 §3) · `STOCK_INSUFFICIENT` (mənfi-stok/ting çatışmazlığı, §06 §7) · `OVERLAP_CONFLICT` (əkmə conflict-guard, §03 №3) · `TRANSFER_LOCKED` (material daşıma LOCK, §06 §12) · `FORBIDDEN_SCOPE` (RBAC/scope rəddi, §02).
- **Rate limiting (architect təklifi — ⏳ registr #2 ilə birgə):** auth endpoint-lərinə (`login`, `refresh`, parol-reset) **IP-əsaslı throttle** (Nest throttler) — hesab-səviyyə lockout (5/15, §02 ✅) yalnız hesabı qoruyur, endpoint-i yox. Qalan API üçün ümumi throttle **açıq deferral** (tək-org daxili istehlakçı).
- **Atomik transaction nümunələri** — concept-dəki köhnə nümunələr (product-intake əsaslı) cari scope-a map olunur: material alışı + stok IN + kassa/verəcək sətri (§06/§04) · sahə işi "Tamamla" + material sərfi + əmək "veriləcək" (§05) · satış + harvest stok çıxışı + gəlir sətri (§04) · ödəniş + party balans/FIFO offset (§04 §5).

## 5. Backend modul xəritəsi: köhnə 15 → kanonik 12 + spine
[[concepts/api-architecture-conventions]]-dəki 15-lik siyahı (2026-05-20 spec-pack) **köhnəlib**: `storage` və `product-intake` scope-dan çıxıb; kanonik UI dəsti = **12 modul** ([[srs/02-roles-rbac]] matrisi). Nest backend modulları:

| Backend modul (Nest) | UI modul (§02) | Köhnə 15-likdən | Qeyd |
|---|---|---|---|
| `auth` | — (login) | auth | JWT + bcrypt (ADR-0007) |
| `users` | 11 İstifadəçilər & Rollar | users, roles | 5 rol **statik enum** (§02) — ayrıca roles-CRUD modulu YOX |
| `land` | 2 Bağlar & Torpaq | *(yeni)* | farm/kvartal/cərgə substruktur + PostGIS ([[decisions/0010-spatial-postgis]], §5.1) |
| `tenure` | 2 (KvartalMeta lease) | *(yeni)* | [[srs/07-tenure]] |
| `plantings` | 3 Əkmələr & Mövsümlər | *(yeni)* | crop-season first-class ([[decisions/0004-crop-season-first-class]]) |
| `field-work` | 4 Sahə işləri | *(yeni)* | [[srs/05-field-work]]; offline-ready seam (§7) |
| `materials` | 5 Materiallar & Anbar | products, units, stock-movements | **storage/product-intake ÇIXIB**; alış/take/consume/waste bu modulda ([[srs/06-materials-inventory]]) |
| `finance` (event-spine) | 6 Gəlir · 7 Sərmayə · 8 Məsrəf | income, expenses | tək append-only `financial_events` + təsnifat ([[srs/04-finance-maya]], ADR-0009) |
| `org-accounts` | 9 Kassa & Balanslar | payments, balances | hesablar = **tək org bank + per-bağ nağd kassa** ([[srs/04-finance-maya]] §4); **"Org/Mərkəz" = 3-cü cost-object, hesab DEYİL** (balans daşımır — §03 №9 §9.1) |
| `registry` | 10 Reyestr | customers, suppliers | vahid party registry (torpaq sahibi daxil — [[srs/07-tenure]] §3) |
| `dashboard` | 1 Dashboard | dashboard | read-only, maliyyə views üzərində (§6) |
| `audit` | 12 Audit jurnalı | audit-log | append-only, DB-trigger immutability (ADR-0011 §2) |

Modul sərhədi = Nest modulu, hər biri öz lay stack-i ilə (ADR-0007: məcburi modul sərhədləri). Endpoint-səviyyə kataloq kod fazasında modul-modul, karpathy intizamı ilə yazılır (ADR-0011 §4) — SRS açığı deyil.

### 5.1 Spatial sərhəd (ADR-0010 istinad — MVP əhatəsi)
- **Map UI MVP DEYİL** — ADR-0010: "map UI sonra, substruktur indi". MVP-də **polygon çəkmə/giriş UI yoxdur**; geometry sütunları schema-da **seam** kimi mövcuddur (retrofit qadağası).
- **Area/ha MVP-də** kvartal **row-group geometriyasından derived**-dir ([[srs/01-domain-model]] §1–2 — interval/cərgə həndəsəsi); polygon gələndə ADR-0010 `area_ha` generated sütunu (`ST_Area(geom::geography)/10000`) ilə **uzlaşma yoxlanmalıdır** (`documented_area` vs `measured_area` cross-check).
- **Map gələndə API sərhədi = GeoJSON** (`ST_AsGeoJSON` read / `ST_GeomFromGeoJSON`+`ST_SetSRID` write; axis-order API kənarında normallaşır); **heç vaxt xam `ST_Area` @4326**; GiST index hər geometry sütunda; `ST_IsValid`/`ST_MakeValid` maya-yoluna axmadan əvvəl — hamısı ADR-0010-da kilidlidir.
- `parcel_contours` versiyalama MVP-də **qurulmur**, bloklanmır (ADR-0010 seam).

## 6. Maliyyə oxu-yolu: views + golden testlər (istinad)
- ADR-0011 §1 kilidli: bütün maliyyə aqreqasiyası **versiyalı Postgres VIEW/function-larda**, TypeORM QueryBuilder-də YOX; **numeric golden-value testlər** məcburi; views **org-scoped** (ADR-0008). *(Əhatə dəqiqləşməsi — yalnız maliyyə; qeyri-maliyyə derived dəyərlər → [[srs/08-integrity-audit]] §4.)*
- API implikasiyası: Dashboard/hesabat endpoint-ləri repository vasitəsilə views-dən **oxuyur**; write-path event-spine-a **yazır** — read/write yolları bir sorğuda qarışdırılmır.

## 7. Yazı yolu: idempotentlik + offline seam
- ADR-0011 §3 kilidli: online-first, amma mutation API-ları **idempotent + client-generated UUID** qəbul edir. Eyni client-UUID ilə təkrar POST → duplicate yaradılmır, əvvəlki nəticə qaytarılır (mobil şəbəkədə retry-safe; §05 mobile-first briqadir konteksti).
- **Sənəd № offline altında (§05 ⏳ / [[srs/08-integrity-audit]] §6 ilə eyni registr maddəsi):** architect təklifi — client offline-da **müvəqqəti nömrə** göstərir (məs. `Sİ-TMP-…`), server sync-də **final ardıcıl №** verir (per-org, per-sənəd-tip sequence, insert transaction-ı daxilində). **⏳ owner təsdiqi.**
- **İki rol ayrılır (§08 §6 ilə harmonizasiya):** davam-zənciri / FK bağı **client-UUID üzərindən** qurulur — № üzərindən yox (temp→final keçiddə zəncir qırılmır); sənəd № = **insan-oxunaqlı display istinadı** və §05 §3 "stabil istinad" qaydası **final №-ə** aiddir. §05 §12 plan-mətn pre-fill-i (*"Davam — Sİ-004 №-li qeydin qalığı"*) № hərfi yazır → offline halda temp № göstərilir, sync-də final № ilə **yenilənir** (display mətnidir, fakt sahəsi deyil — dəyişməzlik matrisi pozulmur).

## 8. Concurrency (Q10 — AÇIQ)
- Problem (§00 Q10): multi-user paralel düzəliş siyasəti — last-write-wins / locking / merge.
- **Architect təklifi (⏳ owner təsdiqi), iki hissə:**
  - **(a) Editable entity-lər** (KvartalMeta/tenure, registry qeydləri, qaralama-status qeydlər): **optimistic locking** — client oxuduğu `updated_at`-ı mutasiya ilə göndərir; uyğunsuzluqda **`409 CONFLICT`** (`{error}` zərfi, kod `STALE_UPDATE`), client təzə datanı çəkib təkrar edir.
  - **(b) Status-keçidlər** ([[srs/08-integrity-audit]] §1/§8 həvaləsi — təsdiq/void/"veriləcək→verildi"): hər keçid **şərti UPDATE** ilə icra olunur — `UPDATE … SET status='yeni' WHERE id=… AND status='gözlənilən köhnə'`; **0 sətir → `409 STALE_UPDATE`**, keçidin yan-təsiri (məs. kassa-çıxış eventi) yaranmır. Bu, konkret riskləri bağlayır: iki istifadəçi eyni "veriləcək" sətrini eyni anda "verildi" edərsə ikinci cəhd 409 alır → **ikiqat kassa çıxışı yaranmır** (client-UUID idempotentliyi bunu örtmür — iki istifadəçi = iki fərqli UUID); paralel **təsdiq vs void** yarışında da ikinci keçid 409 alır. Void-un hard-cap yoxlaması (§08 §8 guard) keçidlə **eyni transaction-da** icra olunur.
- Əsaslandırma: event-spine **append-only + düzəliş = yeni sətir** ([[srs/04-finance-maya]] §3) olduğundan sətir-məzmun konflikti maliyyə yolunda strukturca nadirdir — yarış riski məhz **status-keçidlərdədir**, ona görə (b) ayrıca qayda kimi verilir. İki Operator eyni kvartal/gün = ayrı sənəd №, icazəli ([[srs/05-field-work]]). Pessimistic lock / field-merge MVP-də YOX (YAGNI).

## 9. API versiyalama (MVP-minimal) — *architect təklifi, ⏳ owner təsdiqi (#31)*
Heç bir ADR/concept-də təyin olunmayıb; MVP-minimal təklif:
- Bütün endpoint-lər **`/v1/...`** prefiksi altında.
- MVP-də tək istehlakçı = öz frontend, tək droplet mono-deploy (ADR-0007) → breaking-change qaydası minimal: `/v1` daxilində breaking dəyişiklik yalnız frontend **eyni deploy-da** yenilənəndə icazəlidir. `/v2` yalnız real xarici istehlakçı yarananda; ictimai/3-cü tərəf API scope-dan kənardır.

## 10. Pagination / filter konvensiyası — *architect təklifi, ⏳ owner təsdiqi (#31)*
Heç bir ADR/concept-də təyin olunmayıb; MVP-minimal təklif:
- **MVP: sadə offset** — `?page=&limit=` (server-side max cap), cavab `meta:{page, limit, total}`. Cursor-un mürəkkəbliyi tək-org data həcmində YAGNI.
- **Determinist sıralama:** `ORDER BY business_date/created_at DESC, id` (UUID tie-breaker) — offset altında sətir sürüşməsini minimuma endirir və gələcək keyset-pagination üçün seam-dir.
- Filter-lər modul-spesifik query param; bağ/kvartal filtri **scope yoxlamasından sonra** tətbiq olunur (§3).
- Revisit: append-heavy jurnallar (audit, financial_events) böyüyəndə keyset (cursor) pagination.

## ⏳ Bu bölmədə açıq (registrdə → [[srs/00-index]])
- **Q10 concurrency siyasəti (mövcud)** — §8 iki-hissəli təklif: (a) optimistic locking `updated_at`+409, (b) status-keçidlərdə şərti UPDATE (ikiqat "verildi"/təsdiq-void yarışı bağlanır) ⏳ owner təsdiqi.
- **Offline sənəd № strategiyası** — §7 client-temp → server-final-sequence + zəncir=client-UUID / №=display ayrımı ⏳ owner təsdiqi ([[srs/08-integrity-audit]] §6 və §05 ⏳ ilə **eyni maddə**).
- **#31 (yeni)** — API texniki konvensiya paketi: `/v1` versiyalama (§9) + offset pagination/determinist sıralama (§10) + auth rate-limiting (§4) + minimal error-kod siyahısı (§4) ⏳ owner təsdiqi (bir paket, xırda).
- **#2 (mövcud)** — auth rate-limiting dəyərləri təhlükəsizlik dəyərləri ilə birgə (§4; [[srs/09-non-functional]] §4).
