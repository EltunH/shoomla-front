---
title: "ADR-0016 — Platforma admini (superadmin): təşkilatlardan kənar ayrıca kimlik"
type: decision
status: active
created: 2026-09-22
updated: 2026-10-20
decided: 2026-09-22
sources:
  - "owner, 2026-09-22 (kod sessiyası): 1a · 2a · 3b · 4b — [[code-sessions/PLAN-superadmin]]"
  - "[[decisions/0012-rls-faz0]] — agri satılacaq məhsuldur, rəqib təsərrüfatlar eyni bazada"
  - "[[decisions/0015-authorization-principal-per-request]] — principal hər sorğuda DB-dən"
  - "[[ACIQ-SUALLAR]] N1 — bootstrap CLI prinsipləri (migrator rolu, parol arqument/env/faylda yox) — env bəndi owner 2026-09-24 A9 ilə dəyişdi"
  - "owner, 2026-09-24 (kod sessiyası, A9): superadmin `.env`-dən — [[code-sessions/PLAN-owner-0924]]"
  - "agri-api `1786968110049-CreateAuthLoginResolver.ts` — yeganə RLS istisnası və rədd edilən BYPASSRLS rolu"
  - "owner, 2026-09-25 (kod sessiyası): P6 planı təsdiqi + dayandırılmış org-a giriş yox — [[code-sessions/PLAN-p6]]"
tags: [platform, auth, security, rls, multi-tenancy, decision]
---

# ADR-0016 — Platforma admini (superadmin)

> ⚠ **Dizayn ↔ kod fərqləri (LINT 2026-11-03):** [[code-sessions/DIZAYN-UYGUNSUZLUQLAR-2026-11-03]] Z-30. Owner cavabına qədər bu səhifə (kod) qüvvədədir — OWNER-QERARLAR-2 §48.

## Status

**Accepted** — owner qərarları 2026-09-22 (3b, 4b); texniki forma architect qərarıdır. — **amended 2026-09-23** (P2 c · P4 b · P5 b; bax Düzəliş 2026-09-23) — **amended 2026-09-24** (A9: `.env`-dən yaratma; bax Düzəliş 2026-09-24) — **amended 2026-09-25** (P6: org-a daxil olma tokeni; bax Düzəliş 2026-09-25).
ADR-0008/0012/0015-i əvəz etmir; K-03-ə **bir dar istisna** əlavə edir (aşağıda).

## Context

Satıcı səviyyəsində admin heç bir sənəddə təsvir olunmamışdı. N1 ilk Sahibi CLI ilə yaratmağı nəzərdə tuturdu,
ikinci müştərini qoşmağın yolu isə yox idi. Owner istədi: ayrıca parolla giriş, bütün müştərilərin bağlarını və
statistikasını görmək (3b — «hər şeyi, həmişə»; tövsiyə edilən müddətli dəstək girişi rədd edildi), və bunu ilk Sahib
skriptindən əvvəl qurmaq (4b). Auditin müştəri ekranı hələlik açılmır (owner: «audit hələlik superadmində»).

Mövcud məhdudiyyət: RLS `app.current_org` GUC-u ilə işləyir, app rolu hər transaction-da **bir** org görür.

## Decision

1. **Ayrıca cədvəl `platform_admins`** — org-a bağlı deyil, RLS yoxdur. Superadmin 6 rollu enum-a (⚡#35) 7-ci rol kimi
   girmir: rollar təşkilatın içində yaşayır və RBAC matrisi 6×11-dir.
2. **Yalnız CLI yaradır** (`yarn bootstrap:superadmin`, migrator rolu, parol terminalda gizli daxil edilir). App rolunun
   bu cədvəldə yalnız SELECT və 4 sütunda UPDATE hüququ var (kilid sayğacı, kilid vaxtı, son giriş, `updated_at`) —
   ələ keçirilmiş API prosesi belə yeni superadmin yarada, parolunu və ya e-poçtunu dəyişə bilməz.
3. **Ayrıca login və token**: öz auditoriyası (`shoomla/platform`) və öz imza açarı (`AUTH_PLATFORM_ACCESS_SECRET`).
   Tenant tokeni platforma route-unu, platforma tokeni tenant route-unu açmır. Principal hər sorğuda DB-dən (ADR-0015
   məntiqi): deaktiv superadmin növbəti sorğuda 401 alır. Refresh token yoxdur — sessiya access TTL qədərdir.
4. **Org daxilində iş həmin org-a bağlı adi tenant transaction-ındadır.** Org yaradılması da belədir: transaction yeni
   org id-yə bağlanır və `organizations` policy-sinin `WITH CHECK (id = current_org)` şərti ödənir. Org id `clientUuid`-dən
   UUIDv5 ilə törəyir — təkrar sorğu eyni org-a düşür (3.0.5 idempotentlik), cross-org axtarış lazım gəlmir.
5. **Yeganə cross-org oxunuş — org siyahısı və statistika** — `SECURITY DEFINER` funksiyadır (login resolver-in
   formasında). **RLS istisnası 1 → 2.** (→ 2026-10-02-dən 3, bax Düzəliş 2026-10-20) Funksiyanı yalnız platform modulu çağırır; bunu test tutur.
6. **Audit aktoru üç növdür** (2a): `USER` · `SYSTEM` · `PLATFORM`. Superadminin müştəri org-undakı hər yazısı həmin
   org-un jurnalına `PLATFORM` aktoru ilə düşür.
7. **Sahibin dəvət linki superadminə cavabda qaytarılır** — N1-in «linki stdout-a ver» kanalı platforma API-sinə
   köçür. Tenant endpoint-ləri linki heç vaxt qaytarmır (SESSION-STATE «Toxunulmamalı» qaydası qüvvədədir).
8. ~~**Superadmin müştəri datasına yazmır** — onboarding (org + Sahib) və link təkrarı istisnadır. Yazma lazım olarsa
   ayrıca qərar (ACIQ P4); o vaxta qədər fail-closed (K-13).~~ → bax Düzəliş 2026-09-23

## K-03 istisnası

K-03: «`org_id` yalnız JWT claim-dən, client parametrindən heç vaxt». Platforma route-ları org-u **URL-dən** alır —
3b-nin mənası budur. İstisna dardır: yalnız `@PlatformOnly()` route-ları, yalnız platforma tokeni ilə; tenant
route-larında `:orgId` parametri olmamalıdır (route testi tutur).

## Consequences

**Müsbət:** hər müştəri org-u superadmin API-si ilə açılır (N1 və N3-ün «kim yaradır» hissəsi həll olunur);
RLS modeli dəyişmir — org daxilində hər sorğu yenə bir org-a bağlıdır; superadmin hərəkətləri müştəri jurnalında izlənir.

**Qəbul edilən xərc (owner 3b ilə bilərəkdən):**
- Superadminin tək parolu bütün müştərilərin datasını açır. Kompensasiya: ayrıca açar, DB qrantları, 5/15 kilid,
  IP throttle, per-request principal. **İkifaktorlu giriş yoxdur** ~~(ACIQ P2 — tövsiyə olunur)~~ → owner P2 c (2026-09-23): 2FA olmayacaq, bax Düzəliş 2026-09-23.
- RLS istisnası iki olur (→ 2026-10-02-dən üç, bax Düzəliş 2026-10-20).
- `CreateOrganizations` migration şərhindəki «org yaratmaq migration/seed işidir, API yox» iddiası artıq doğru deyil
  (tətbiq olunmuş migration redaktə olunmur, K-09 — qeyd buradadır).
- Auditin müştəri ekranı hələlik yoxdur; bu, srs §12.1-in «Sahib/Mühasib/Menecer/Baxış = O İ» qaydasından owner
  qərarı ilə müvəqqəti kənara çıxmadır (audit ekranı onsuz da MVP-2-dədir).
- Platforma səviyyəli hadisələr (superadmin yaradılması, platforma login) org-a bağlı olmadığı üçün `audit_entries`-ə
  düşmür (ACIQ P5).

## Alternatives Considered

- **7-ci rol `SUPERADMIN` `users` cədvəlində** — bir org-a bağlanardı, RLS digər org-ları gizlədərdi; ⚡#35-i və
  RBAC matrisinin total `Record`-unu pozardı. Rədd.
- **`BYPASSRLS` rolu / ayrıca platforma DB rolu + ikinci bağlantı** — ən çevik, amma login resolver-in rədd etdiyi
  «daha geniş credential» məhz budur; indiki ehtiyac (bir siyahı) üçün artıqdır. Funksiyaların sayı artarsa yenidən bax.
- **Superadmin parolu linklə (HTTP endpoint)** — superadmin parolunu HTTP üzərindən təyin edən endpoint yaradardı.
  Terminal prompt-u daha dar səthdir. Rədd.
- **Müddətli dəstək girişi** (tövsiyə) — owner 3b ilə rədd etdi.

## İcra (2026-09-22, `agri-api` branch `platform-admin`, 9 commit)

| Addım | Commit | Nə sübut olundu (hər birində mutasiya qırmızı) |
|---|---|---|
| `platform_admins` | `54d10bf` | app rolu INSERT/DELETE/`password_hash`/`email`/`aktiv`/`ad` UPDATE → 42501; yalnız 4 login sütunu yenilənir |
| audit aktor növləri | `24d0b66` | CHECK hər növə bir forma; `CASE` yox, OR-forması (NULL CHECK-dən keçir) |
| `yarn bootstrap:superadmin` | `b4ee1f1` | gizli prompt, TTY-siz rədd; real CLI pty ilə 8 ssenari; app rolu ilə 42501 |
| platforma login | `6b36ce0` | eyni 401; 5/15; throttle; ayrı açar + auditoriya |
| `@PlatformOnly` + guard | `47c8f2d` | hər iki tərəfin tokeni o biri tərəfdə 401; deaktiv admin növbəti sorğuda 401 |
| org + Sahib | `37b97a9` | bir transaction; UUIDv5 retry; paralel təkrar açıq transaction arxasında gözləyir; link → parol → login uçdan-uca |
| link təkrarı (1a) | `0170b08` | köhnə linklər 401, yenisi işləyir; parolu olan / deaktiv → 422 |
| org siyahısı | `c7e9a3c` | SECURITY DEFINER, PUBLIC-ə yox; çağıran yalnız platform repo-su (statik test) |
| org daxili oxunuş | `3ee4b50` | A-nın endpoint-i B-nin sətrini qaytarmır; `:orgId` yalnız platforma route-unda (route testi) |

**Ölçmələr (K-19, lokal Docker, p95 büdcəsi 300 ms):**

| Sorğu | Ölçü | p95 | Büdcədən |
|---|---|---|---|
| org siyahısı, birinci səhifə | 1 000 org · 100 000 user | 5.58 ms | 1.9% |
| org siyahısı, 40-cı səhifə | eyni | 6.51 ms | 2.17% |
| org jurnalı, birinci səhifə | 200 000 sətir (cədvəldə 250 000) | 43.4 ms | 14.5% |
| org jurnalı, 500-cü səhifə | eyni | 63.6 ms | 21.2% |

- Org siyahısının ilk variantı (`LEFT JOIN users`) bütün `users`-i skan edirdi: 10k-da 4.5 ms, **100k-da 40.4 ms** —
  platforma ilə xətti. `CROSS JOIN LATERAL` ilə 100k-da 3.1 ms (indeks, 20 dövr). Qərar ölçmə ilə dəyişdi.
- Jurnalda səhifənin özü 0.09 ms-dir (indeks); qiyməti `count(*)` verir (paralel seq scan, 28.8 ms). Jurnal ~1M sətrə
  çatmazdan əvvəl sayılı cəmi (capped count) və ya keyset səhifələmə lazımdır — səhifə kontraktını dəyişir, ACIQ P8. → **✅ P8 a icra olunub** (`230fc75`): jurnal `total`-ı 10 000-də dayanır və bunu bildirir.

**Yol boyu tapılan defektlər (P.6, düzəldildi):** boşluqlu org adı `IsNotEmpty`-dən keçib `''` kimi yazılırdı;
owner-siz sorğu `ValidateNested`-dən keçib servisdə 500 verirdi.

## Revisit when

- ~~Registry/land datası yarananda — superadminin modul datasını necə görəcəyi (ACIQ P6).~~ → ✅ 2026-09-25, bax Düzəliş 2026-09-25.
- İkinci satıcı əməkdaşı lazım olanda — hazırda superadmin tək rolda, icazə bölgüsü yoxdur.
- Platforma cross-org funksiyalarının sayı 3-ü keçəndə — ayrıca platforma DB rolu yenidən qiymətləndirilir.

## Düzəliş 2026-09-23

> ADR tarixi qeyddir — orijinal mətn saxlanılır; köhnəlmiş sətirlər yuxarıda ~~üstündən xətt~~ ilə işarələnib.

- **P4 b — superadmin müştəri org-unda yaza bilər**; hər yazı həmin org-un audit jurnalına `PLATFORM` aktoru ilə düşür (Qərar 6-nın mexanizmi). Qərar 8-in «yazmır, fail-closed» bəndini əvəz edir. Mənbə: [[code-sessions/OWNER-QERARLAR]] §4 P4, §8.
- **P5 b — ayrıca platforma jurnalı yoxdur**: platforma səviyyəli hadisələr (superadmin yaradılması, platforma login-i) jurnala düşmür — Consequences-dəki qeyd indi owner qərarıdır. Mənbə: [[code-sessions/OWNER-QERARLAR]] §4 P5.
- **P2 c — 2FA yoxdur** (owner qərarı; tövsiyə «a — TOTP» idi). Mənbə: [[code-sessions/OWNER-QERARLAR]] §3 P2.
- **✅ Dəqiqləşdirmə 4 bağlandı 2026-09-24 — risk bilərəkdən qəbul edildi (a)** ([[code-sessions/OWNER-QERARLAR]] §8); P4 b üstündür, P6 «yalnız-oxuma» məcburi deyil. Tarixi sual: P2 c + P4 b birlikdə = bir parol bütün müştərilərin maliyyə datasını oxuyur və dəyişə bilir, superadmin girişləri isə yazılmır (P5 b). Sual: risk bilərəkdən qəbul olunur (a), yoxsa yazılar ayrıca «yazma rejimi» flag-ı ilə açılır (b). Eyni gün qəbul olunan §6 bənd 11 / P6 («registry gələndə superadmin org-a yalnız-oxuma rejimində daxil olur») P4 b ilə ziddiyyətdədir — o da bu cavabla həll olunur. Mənbə: [[code-sessions/OWNER-QERARLAR]] §8 Dəq 4; [[syntheses/lint-2026-09-23-design-view]] §3 Z11.
- **✅ Dəqiqləşdirmə 7 bağlandı 2026-09-24:** `organizations.farm_limit` — yeni təşkilat 1 bağla başlayır, limiti superadmin panelində dəyişir (audit-lə), lisenziya açarı MVP-dən sonra (owner 2026-09-24, [[code-sessions/OWNER-QERARLAR]] §9); `land` modulu ilə gəlir. Tarixi sual: lisenziya + bağ limiti (`farm_limit`, dizayn R-50/R-51) `organizations.status` ilə birlikdə əlavə olunsunmu. `status` (ACTIVE/SUSPENDED; dayandırılmış org-un istifadəçiləri girə bilmir, data qalır) D14 a ilə qərarlaşıb. Mənbə: [[code-sessions/OWNER-QERARLAR]] §4 D14, §8 Dəq 7.
- **⚡#35 → ✅ 2026-09-24 Dəq 5 = a:** MVP-1-də 6 rollu enum + kod-sabit matris qalır, Sahib redaktəsi MVP-1-dən sonra. Tarixi qeyd: Qərar 1-dəki «6 rollu enum, RBAC matrisi 6×11» ifadəsi rol modelinin cavabından asılıdır; superadminin təşkilat rolu olmaması qərarı bundan asılı deyil. Mənbə: [[syntheses/lint-2026-09-23-design-view]] §4, §5.

## Düzəliş 2026-09-24

**Owner (A9, AskUserQuestion):** superadmin `.env`-dən yaradılır. Qərar §2-nin «parol yalnız terminalda» bəndini genişləndirir, əvəz etmir:

- `yarn bootstrap:superadmin` **`--email` olmadan** işləyəndə `SUPER_ADMIN_EMAIL` + `SUPER_ADMIN_PASSWORD` (+ isteğe bağlı `SUPER_ADMIN_NAME`, default `Superadmin`) env-dən oxunur.
  Superadmin yoxdursa yaradılır, **varsa parola toxunulmur** — dəyişdirilmiş `.env` işləyən parolu səssizcə əvəz etmir; parol env-dən **heç vaxt sıfırlanmır** (`--email … --reset-password` qalır).
- Qoruma dəyişmir: komanda yenə **migrator rolu** ilə qoşulur, app roluna `platform_admins`-ə yazma icazəsi verilmir — ələ keçirilmiş API prosesi superadmin yarada bilməz.
- **Qəbul edilən risk:** parol `.env`-də açıq mətndir (DB parolları kimi). `SEED_SUPER_ADMIN_GSM` saxlanmır — istifadəsi yoxdur.
- **Rədd edilən alternativ:** tətbiq start zamanı özü yaratsın (Grafana/Keycloak modeli) — app roluna INSERT lazım olardı, §2-nin qoruması itərdi.
- İcra: `96e91c0` (saf qərar funksiyası + 10 unit test, 2 mutasiya qırmızı; real CLI 6 ssenari test DB-də).

## Düzəliş 2026-09-25 — P6: superadmin org-a daxil olur

**Owner:** P6 «org-a daxil ol» tenant sessiyası (§6 b.11); «yalnız-oxuma» P4 b + Dəq 4 ilə düşdü; planı təsdiqlədi və **dayandırılmış org-a giriş olmasın** dedi (2026-09-25, AskUserQuestion). Texniki forma architect qərarıdır → [[code-sessions/PLAN-p6]].

- **Üçüncü token:** `POST /v1/platform/organizations/:orgId/session` (`@PlatformOnly`) org-giriş tokeni verir: **platforma açarı** ilə imzalanır, auditoriyası **`shoomla/platform-org`**-dur, claim-ləri `sub = platformAdminId` və `orgId`-dir. Refresh yoxdur, TTL access TTL-idir. Tenant açarı sızsa belə bu token saxtalaşdırıla bilmir. Platforma tokeni ilə açar ortaqdır, ona görə ikisini auditoriya ayırır: hər biri o birinin qapısında 401 alır (test).
- **K-03 pozulmur:** org yenə imzalı claim-dən gəlir, klient parametrindən yox. §K-03 istisnası (`:orgId` yalnız `@PlatformOnly`-də) genişlənmir.
- **Tenant route-larında principal:** rol `OWNER`, `allFarms`, `userId: null`, audit aktoru `PLATFORM`. `AuthenticationGuard` üzv tokeni uğursuz olanda giriş tokenini yoxlayır. Hər sorğuda tək SQL işləyir: admin aktivdir və org `ACTIVE`-dir; biri pozulsa, növbəti sorğuda 401.
- **Aktor principal-da bir dəfə qurulur** (`principal.actor`). 32 yazıcı onu işlədir; `created_by` platforma yazısında `NULL` olur. Superadmin Sahib sayılmır: son Sahibi endirmək yenə 409 `LAST_OWNER`.
- **`/v1/auth/me`** giriş tokeninə 403 qaytarır (superadmin üzv deyil; `/v1/platform/me` var). **Girişin özü jurnala yazılmır** (P5 b ilə uyğun). Müştəri audit ekranı (MVP-2) gələndə «vendor girişi» sətri ayrıca qərardır.
- **Rədd edilən alternativlər:** hər modul üçün `/v1/platform/organizations/:orgId/<modul>` güzgü route-ları (hər yeni modulda təkrar kod); platforma tokeni + `X-Org-Id` header (K-03 istisnası bütün tenant route-larına yayılardı).
- **Ölçmə (K-19, 200 növbəli run, load 1.6 / 8 nüvə):** giriş principal-ının oxunuşu p95 **0.717 ms**-dir (üzvdə 1.16 ms). Guard-ın token yoxlaması giriş tokenində orta 0.220 ms, üzv tokenində 0.157 ms-dir (+0.063 ms; bu fərqi hər rədd edilən token də ödəyir). Cəmi p95 büdcəsinin **0.31%-i**.
- **İcra** (`agri-api` branch `p6`): `17a6744` token · `ee61091` `principal.actor` · `1542251` guard · `ccaaeb4` endpoint · `11f93da` HTTP izolyasiyası · `fde1815` PLATFORM jurnalı. Hər addımda mutasiya qırmızı verdi; cədvəl: [[code-sessions/PLAN-p6]] «Nəticə».
- **Revisit:** platforma cross-org funksiyalarının sayı dəyişmədi (hələ 1; giriş tokeni cross-org oxunuş deyil, bir org-un öz transaction-ıdır).

## Düzəliş 2026-10-20 — SECURITY DEFINER sayı

> LINT 2026-10-20 (repo `main` = `df6364b`). «RLS istisnası 1 → 2» yazıldığı vaxt doğru idi; 2026-10-02-dən üçüncü funksiya var.

- Kodda **3 SECURITY DEFINER** funksiya: №1 `auth_resolve_login` (login), №2 `platform_organization_summaries` (platforma org siyahısı — yeganə cross-org oxunuş), №3 `audit_search_page` (2026-10-02, owner [[code-sessions/OWNER-QERARLAR-2]] §32, [[decisions/0012-rls-faz0]] «Düzəliş 2026-10-02») — org-u `app.current_org`-dan oxuyur, cross-org deyil.
- «Revisit: platforma cross-org funksiyalarının sayı» sayğacı yalnız cross-org funksiyaları sayır — hələ **1**.
