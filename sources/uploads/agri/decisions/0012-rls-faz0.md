---
title: "ADR-0012 — RLS-i deferred-dən Faz 0-a keçir (row-level security hər tenant cədvəlində)"
type: decision
status: active
created: 2026-08-11
updated: 2026-10-19
decided: 2026-08-11
sources:
  - "[[decisions/0008-multi-tenancy-org-scoping]] (supersede olunan bənd: RLS deferred)"
  - "owner qərarı 2026-08-11: agri MƏHSULDUR — başqa təsərrüfatlara satılacaq"
  - "[[texniki-hesabat/02-texniki-memarliq]] §2.2–2.3 · [[texniki-hesabat/06-inteqrasiyalar]] §6.3 sətir 133"
tags: [security, multi-tenancy, rls, postgres, decision, superseding]
---

# ADR-0012 — RLS Faz 0-a

## Status
**Accepted** (owner, 2026-08-11) — [[decisions/0008-multi-tenancy-org-scoping]]-in «RLS deferred» bəndini **supersede edir**.

## Context

ADR-0008 shared-schema `org_id` scoping seçdi və RLS-i «seam hazır, sonra» kimi təxirə saldı. Həmin qərar **tək-tenant deploy** fərziyyəsi altında verilmişdi və o fərziyyə altında **doğru idi**: `TenantContext` choke-point + `org_id NOT NULL` + 2-org parametric test kifayət edən müdafiə paketidir.

2026-08-11-də owner təsdiqlədi ki, agri **başqa təsərrüfatlara satılacaq məhsuldur**. Bu, təhlükə modelini dəyişir: eyni bazada bir-birinin **rəqibi olan** təşkilatlar oturacaq. Unudulmuş `WHERE org_id` daxili sistemdə xoşagəlməz bug idi; məhsulda bir təsərrüfatın maliyyəsinin rəqibinə görünməsidir.

İki əlavə amil:
- **Kodun böyük hissəsi LLM ilə yazılır** ([[decisions/0007-backend-stack]]) — «hər sorğuda choke-point-dən keçməyi unutma» intizamı insan diqqətindən daha zəif mexanizmə söykənir.
- **ADR-0013 ilə Redis əlavə olundu** — ikinci datastore, yəni məlumatın çıxa biləcəyi səth genişləndi (cache açarlarında org scope-u ayrıca qayda tələb edir).

Texniki hazırlıq onsuz da mövcuddur: app **non-superuser Postgres rolu** ilə qoşulur və `SET LOCAL app.current_org` seam-i planlaşdırılıb ([[texniki-hesabat/02-texniki-memarliq]] §2.2).

## Decision

Hər tenant-owned cədvəl **yaradıldığı migration-ın içində** RLS ilə birlikdə yaradılacaq:

- `ALTER TABLE <t> ENABLE ROW LEVEL SECURITY;`
- policy: `org_id = current_setting('app.current_org')::uuid`
- Tenant transaction-ı başında `SET LOCAL app.current_org` yazılır (mexanizm → [[decisions/0014-tenant-context-propagation]]).

Tenancy choke-point (`TenantTransactionService`) və base-repository avtomatik `WHERE org_id` **qalır** — RLS onları əvəz etmir, altlarına ikinci müstəqil qat qoyur.

## Consequences

**Müsbət:**
- Scoping unudulanda DB sorğunu boş qaytarır — səssiz **sızma** yerinə səssiz **boşluq**; uğursuzluq təhlükəsiz istiqamətə düşür.
- `.unsafeAllOrgs()` artıq yalnız greppable deyil, **ayrıca rol/`BYPASSRLS` tələb edir** — təsadüfən icra oluna bilməz.
- Mövcud 2-org parametric testi ləğv olunmur — indi **iki müstəqil qatı** yoxlayır.
- Satış danışığında «izolyasiya DB səviyyəsindədir» demək mümkün olur (məhsul üçün real dəyər).

**Qəbul etdiyimiz xərc:**
- **Debug sürtünməsi:** kontekst qoyulmayanda sorğu boş qayıdır, səbəb dərhal aydın olmur. Əlac: test harness-də «kontekstsiz sorğu → xəta» guard-ı.
- Hər cədvəl migration-ında ~4 sətir boilerplate.
- Admin/migration skriptləri ayrıca rol tələb edir.
- Cüzi performans xərci (policy predicate; `org_id` onsuz da indekslidir).

**Bilməli:** development-də policy-ni söndürən bayraq mümkündür; **production-da yox**.

## Alternatives Considered

**Deferred saxlamaq (ADR-0008-in cari mövqeyi).** Ən güclü arqumenti realdır: RLS erkən mərhələdə inkişaf sürətini yavaşladır, və choke-point + 2-org testi **düzgün işlədikdə** kifayət edir. Rədd səbəbi: «düzgün işlədikdə» şərti 48 cədvəl və LLM-yazılan kod miqyasında zəmanət deyil, ümiddir.

**Sonra əlavə etmək.** Hər cədvəl üçün ayrı migration + hər sorğunun yenidən yoxlanması + kontekst qoyulmayan yerlərin production-da aşkarlanması. Bu, birtərəfli qapının bahalı tərəfidir; indi etmək cədvəl-cədvəl mexanikidir.

**Schema-per-tenant.** Ən güclü izolyasiya. Rədd səbəbi ADR-0008-dəki ilə eynidir: migration-ın N sxemə tətbiqi, cross-tenant hesabatın imkansızlığı, connection pool problemi.

## Revisit when

Debug sürtünməsi ölçülə bilən şəkildə inkişaf sürətini aşağı salarsa — həll RLS-i çıxarmaq deyil, dev-mühit bayrağı və daha yaxşı xəta mesajıdır.

## Düzəliş 2026-10-01 — migrator API-də yoxdur; prod-da NOSUPERUSER (review H5)

- **Kod (owner [[code-sessions/OWNER-QERARLAR-2]] §31 «yalnız kod»):** API prosesi `DATABASE_MIGRATION_*` olmadan başlayır və onlarsız deploy olunmalıdır; migrator kimi yalnız migration CLI, superadmin bootstrap-ı və testlər qoşulur (`buildDataSourceOptions(env, 'migration')` onlarsız xəta verir).
- **Hostinq tələbi (owner-in işi, kodla yoxlanmır):** dev/CI compose-da migrator `POSTGRES_USER`-dir, yəni **superuser + BYPASSRLS** ([[syntheses/code-review-2026-10-01]] H5). Prod-da sxem sahibi superuser olmamalıdır — ayrıca bootstrap superuser, `shoomla_migrator` NOSUPERUSER. Səbəb: sxem sahibinin parolu sızsa, superuser həm RLS-i, həm `COPY … TO PROGRAM` ilə serveri verir.
- Qeyd: test helper-i `test/support/truncate-cascade.ts` `session_replication_role`-u işlədir, bu superuser tələb edir — test mühiti dev/CI compose-dur, prod deyil.

## Düzəliş 2026-10-02 — RLS altında axtarış: `audit_search_page` (owner [[code-sessions/OWNER-QERARLAR-2]] §32)

- **Fakt (ölçülüb):** `ILIKE` (`texticlike`) `LEAKPROOF` deyil — RLS olan cədvəldə Postgres onu app rolu üçün indeks şərti kimi işlətmir; `pg_trgm` GIN indeksi `agri_app` altında seçilmədi (parallel seq scan, say 205 ms), migrator altında 0.95 ms. Yəni RLS-li cədvəldə «contains» axtarışı indekslə yalnız RLS-dən kənarda işləyir.
- **Qərar:** `GET /v1/audit` `q` SECURITY DEFINER funksiyası `audit_search_page` ilə (`auth_resolve_login`, `platform_organization_summaries` presedenti). Funksiya org-u **arqumentdən yox**, `app.current_org`-dan oxuyur; bağlanmamış sessiya → boş. Səhifənin id-ləri və 10 000-də dayanan say funksiyadan, sətirlər id ilə ikinci oxuda RLS altında. Cədvəllər `ENABLE` (FORCE yox) RLS-dədir — sahib funksiyası RLS-dən keçir.
- **İtən:** bu bir sorğuda RLS-in ikinci qatı yoxdur, yalnız funksiyanın öz `org_id` filtri. Qoruyucu: `audit-list.spec` — ikinci org-un eyni əməliyyatlı sətri səhifəyə **və saya** düşmür; funksiyada `a.org_id = $1` pozulanda iki test qırmızı (say sızırdı, səhifə yox — sızmanın kanalı saydır).
- **Hostinq tələbi:** `pg_trgm` trusted extension-dur (PG 13+) — migrator-a superuser yox, bazada `CREATE` lazımdır.
