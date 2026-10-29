---
project: agri-api
created: 2026-09-24
status: bitdi (T-D16.1–T-D16.7) — 2026-09-24
branch: "d16-english-names → origin/main-də (merge+push 2026-09-24 14:17-dən sonra, b19ebd1, OWNER-YOXLAMA A8); branch silindi"
tags: [plan, d16, naming, migration]
---

# Plan — D16: statik adlar ingiliscə

> K-18 planı. Qərar: [[OWNER-QERARLAR]] D16 cavabı (117-ci sətir) + §8 Dəq 1 = **a**. Owner planı 2026-09-24-də təsdiqlədi («bu planla davam et»).
> Əlavə owner cavabları (2026-09-24, bu sessiyada): API xəta mesajları → **ingiliscə** · e-poçt mətnləri → **azərbaycanca qalır** · sənəd prefiksləri `Sİ-`/`ÖD-` → **qalır** (D17).

## Vəziyyət (ölçülüb, 2026-09-24)

- Baseline `551823c`: `yarn test` exit 0 — **203 unit + 695 integration**.
- Dev DB-də azərbaycanca identifikatorlar (tam sxem dump-ı, `information_schema` + `pg_enum` + `pg_proc`):
  `users.ad/rol/aktiv/son_giris_at` · `platform_admins.ad/aktiv/son_giris_at` · **`audit_entries.actor_rol`** (ilkin planda yox idi) · enum tipi `user_rol`.
  Başqa cədvəl, enum dəyəri, constraint, index adı azərbaycanca deyil.
- Kodda əlavə olaraq: TS `actorRol`, JWT claim `rol` (avtorizasiya oxumur — ACIQ D10), CLI bayrağı `--ad`, audit `diff`-də `field: 'ad'|'rol'|'aktiv'`.
- Mətn gövdəli SQL funksiyası: yalnız `platform_organization_summaries()` köhnə sütunlara istinad edir (`u.aktiv`, `u.son_giris_at`) — rename onu **avtomatik yeniləmir**, migration-da yenidən yaradılmalıdır. `auth_resolve_login()` yalnız `id, org_id, email` oxuyur.
- Sütun qrantları (`agri_app`, sütun səviyyəli) `attnum`-a bağlıdır — rename-dən sonra qalmalıdır; **ölçüləcək**.
- **Production yoxdur** → köhnə açarlı audit sətirləri yalnız dev/test DB-dədir. Audit sətirləri yenidən yazılmır (append-only trigger).

## Alt-tasklar

Hər dilim (T-D16.1…4) = **bir migration + kod + testlər + `openapi.json`**, bir commit. Dilim daxilində addımlar ayrıca yoxlanılır.
Test gözləntilərindəki sahə adlarının dəyişməsi testi yaşıl etmək üçün deyil — **kontrakt D16 qərarı ilə dəyişir**.

| # | Nə edilir | Necə yoxlanılır | Done |
|---|---|---|---|
| ✅ T-D16.1a | Migration: `son_giris_at → last_login_at` (`users`, `platform_admins`) + `platform_organization_summaries()` yeni adla yenidən yaradılır | dev DB: sxem dump-ı → run → dump → revert → dump **= əvvəlki** (diff boş) → run; sütun qrantları qalıb | diff boş |
| ✅ T-D16.1b `c8bebc0` | TS: `sonGirisAt → lastLoginAt` (entity, DTO, converter, service, test) + `openapi.json` | typecheck · lint · köhnə ad grep = 0 (köhnə migration-lardan kənar) · aid spec-lər + `entity-schema-drift` yaşıl · kontrakt diff yalnız bu sahə · **mutasiya:** migration-da funksiya yenilənməsə `organization-list` qırmızı | commit |
| ✅ T-D16.2a/b `1746263` | Eyni forma: `aktiv → active`; audit diff `field: 'active'` | eyni kriteriyalar; mutasiya: funksiya köhnə gövdə ilə → qırmızı | commit |
| ✅ T-D16.3a/b `dabab05` | Eyni forma: `ad → name` (`users`, `platform_admins`); CLI `--ad → --name`; audit diff `field: 'name'` | eyni kriteriyalar; mutasiya: entity köhnə sütun adına map olunur → `entity-schema-drift` qırmızı | commit |
| ✅ T-D16.4a/b `620c33a` | Eyni forma: `rol → role`, `actor_rol → actor_role`, tip `user_rol → user_role`; TS `rol/actorRol → role/actorRole`; JWT claim `role`; siyahı filtri `role` | eyni kriteriyalar; `CHK_audit_entries_actor` yeni adla işləyir (dump); mutasiya: entity `enumName: 'user_rol'` → qırmızı | commit |
| ✅ T-D16.5 `807ba57` | API xəta mesajları (`DomainException` mətni) ingiliscə | grep: `src`-də şərhdən kənar AZ diakritikası yalnız `account-mail.service.ts`, `doc-series.constant.ts`, Swagger nümunə adı; mesajı yoxlayan testlər (varsa) sayı ilə hesabatda | commit |
| ✅ T-D16.6 `b19ebd1` | CONVENTIONS K-14.4 «domen terminləri azərbaycanca» → D16 **a** + 2 istisna (e-poçt mətni, sənəd prefiksi); vault nüsxəsi eyni | `diff` repo ↔ vault nüsxəsi boş | commit |
| ✅ T-D16.7 | Yekun | tam `yarn test` 0 · OpenAPI build-siz diff boş · CI-nin reversibility addımı test DB-də (run → hamısını revert → `show`-da `[X]` yox → run) | SESSION-STATE · NOW · KOD-QERARLARI · [[OWNER-YOXLAMA]] merge bəndi |

## Plandan kənarlaşmalar (icra zamanı, bildirildi)

- **T-D16.4 mutasiyası plandakı kimi işləmədi:** `enumName: 'user_rol'` mutasiyası `entity-schema-drift`-də **yaşıl** qaldı — test enum tipi adını yoxlamırdı. Drift testinə «enum sütununun `enumName`-i = DB-dəki `udt_name`» yoxlaması əlavə olundu (+6 test, hər entity üçün 1).
- **T-D16.5 əhatəsi:** API mesajlarına əlavə olaraq superadmin CLI-nın 11 mətni də ingiliscəyə keçdi (D16 hərfi: «kod səviyyəsində heç nə azərbaycanca olmasın»; oxuyan operatordur, fermer yox). Guard rədd mesajları həm də audit `reason`-a yazılır — DB-də statik mətn idi.
- T-D16.1/2-də funksiya `DROP`+`CREATE`+qrant yerinə **`CREATE OR REPLACE`** ilə yeniləndi (nəticə sütunları dəyişmir, ACL qalır — dump-da ACL diff-i yoxdur).

## Nəticə (2026-09-24)

| Dilim | Commit | DB sübutu (dump) | Mutasiya | `yarn test` |
|---|---|---|---|---|
| T-D16.1 `son_giris_at→last_login_at` | `c8bebc0` | up: 2 sütun + funksiyada 1 sətir + qrantlar köçdü; down = əvvəl | funksiya yenilənmir → `organization-list` **4 qırmızı** (`column u.son_giris_at does not exist`) | 0 · 203+695 |
| T-D16.2 `aktiv→active` | `1746263` | up: 2 sütun + funksiyada 2 sətir; `platform_admins.active` yenə yalnız SELECT; down = əvvəl | eyni → **4 qırmızı** (`u.aktiv`) | 0 · 203+695 |
| T-D16.3 `ad→name` + CLI `--name` | `dabab05` | up: 2 sütun + qrantlar; funksiya/policy toxunulmur; down = əvvəl | `PlatformAdminEntity.name` → köhnə `ad` sütunu → drift **2 qırmızı**; CLI: `--ad` → `Unknown option '--ad'` | 0 · 203+695 |
| T-D16.4 `rol→role`, `actor_rol`, `user_rol` | `620c33a` | up: tip + 2 sütun + qrantlar; `CHK_audit_entries_actor` özü yeniləndi; down = əvvəl | `enumName 'user_rol'` → əvvəl **YAŞIL**, yeni yoxlama ilə **1 qırmızı**; `?rol=OWNER` → 422 (bir dəfəlik sınaq) | 0 · 203+701 |
| T-D16.5 mesajlar EN | `807ba57` | — | guard mətni AZ-a qaytarılır → `authentication.spec` qırmızı | 0 · 203+701 |
| T-D16.6 CONVENTIONS | `b19ebd1` | repo ↔ vault diff boş | — | — |
| T-D16.7 yekun | — | CI reversibility test DB-də: 21 revert, səhv 0, `[X]` yox, run 21/21 | — | 0 · 203+701 · 133 s |

**Kontrakt (OpenAPI) dəyişiklikləri — frontend üçün:** `sonGirisAt→lastLoginAt` · `aktiv→active` · `ad→name` (user, me, platform me, org owner) ·
`actorAd/platformAdminAd→actorName/platformAdminName` · `rol→role` (4 sxem) · query `?rol=→?role=` (2 siyahı; köhnə ad 422 alır) · `actorRol→actorRole` · JWT claim `rol→role` (oxunmur).
Xəta `message` mətnləri ingiliscə (kontrakta düşmür). Gözlənilən dəyəri dəyişən test assertion-ları: mesaj üçün 9 (6 spec) — tələb dəyişdi, kod yox.

**Sübut olunmayan:** `openapi:check` build ilə işlədilmədi (build-siz eksport `diff` boş); CI nəticəsi branch push olunmadığı üçün yoxdur.
**Toxunulmadı (qəsdən):** e-poçt mətni, `Sİ-`/`ÖD-`, `rbac-matrix` `gap` sitatları, `"Kilidi aç"` sitatı, Swagger nümunə adı, test datası (adlar, `'Yalnız ad'`, `'MUHASIB'`).
**Vault-da köhnə adlar:** `texniki-hesabat/03-modullar/3.01`/`3.02` hələ `rol`/`ad`/`aktiv` yazır — ziddiyyətdə repo üstündür (CLAUDE.md sırası); LINT borcuna əlavə.
