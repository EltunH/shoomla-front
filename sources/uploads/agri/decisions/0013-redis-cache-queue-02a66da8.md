---
title: "ADR-0013 — Redis cache layer + BullMQ queue (məhdudlaşdırılmış zonada)"
type: decision
status: active
created: 2026-08-11
updated: 2026-09-23
decided: 2026-08-11
sources:
  - "owner qərarı 2026-08-11 (ADR-0007 «Cache & Queue YOXDUR» bəndini supersede edir)"
  - "[[texniki-hesabat/02-texniki-memarliq]] §2.1 · [[srs/08-integrity-audit]] §5 (derived-not-stored)"
  - "[[syntheses/design-delta-2026-08-10/00-MASTER]] B11 — İdxal səthi bloker"
tags: [cache, redis, bullmq, queue, decision, superseding]
---

# ADR-0013 — Redis + BullMQ

## Status
**Accepted** (owner, 2026-08-11) — [[decisions/0007-backend-stack]]-in «Cache & Queue YOXDUR» bəndini supersede edir. — **amended 2026-09-23** (bax Düzəliş 2026-09-23).

## Context

ADR-0007 Redis və queue-nu tək-droplet / tək-org miqyasında YAGNI sayaraq rədd etmişdi. Owner 2026-08-11-də qərarı dəyişdi. Eyni gün iki fakt aydınlaşdı:

- agri **məhsuldur** (çox təşkilat) → ADR-0012;
- delta registrində **İdxal (B11)** bloker durur — CSV/Excel idxalı HTTP request daxilində icra edilə bilməz.

Kritik kontekst: sistemin oxu modeli əsasən **append-only ledger üzərində read-time aqreqatdır** (derived-not-stored, [[srs/08-integrity-audit]] §5). Bu profil cache üçün ən əlverişsizidir — bir `financial_event` yazılışı balans, aging, maya, dashboard aqreqatlarının demək olar hamısını eyni anda köhnəldir.

## Decision

Redis cache layer və BullMQ queue əlavə olunur — **açıq şəkildə məhdudlaşdırılmış zonada**.

### İcazəli zona (cache)

| Nə | TTL | Invalidation |
|---|---|---|
| Reyestr kataloqları (sortlar · vahidlər · əməliyyatlar · maliyyə kateqoriyaları · material kataloqu) | LONG | Həmin kataloqa yazılışda |
| `farm_settings` (~~`org_settings`~~, owner 2026-09-30: bağ-bağ) + terminology | LONG | PATCH-də |
| Rol-icazə matrisi (kod-sabit, ⚡#35) — ✅ 2026-09-24 Dəq 5 = a: MVP-1-də kod-sabit qalır, bax Düzəliş 2026-09-23 | LONG | Deploy-da |
| IP rate-limit sayğacı | SHORT | TTL |
| ~~Refresh token denylist~~ → bax Düzəliş 2026-09-23 | ~~token TTL~~ | — |

### 🚫 QADAĞAN ZONA (kilidli)

**Heç vaxt cache olunmur:** kassa balansı · tərəf balansları və aging · stok qalıqları və partiya qalıqları · **maya (hər iki səviyyə)** · `financial_events` üzərindən hesablanan istənilən aqreqat · dashboard maliyyə kartları · Ziyan/Məsrəf/Gəlir cəmləri.

Səbəb: invalidation matrisi hər yazıda bütün açar fəzasını əhatə edər (hit rate ≈ 0), risk isə **köhnəlmiş pul rəqəmidir**. Səhv rəqəm göstərmək yavaş rəqəm göstərməkdən qat-qat bahadır.

Maya view-u yavaşlayarsa həll **sırası**: ① index/query düzəlişi → ② **materialized view + write-də refresh** (eyni transaction, eyni source of truth) → ③ ancaq bundan sonra Redis müzakirəyə açılır (ayrıca ADR ilə).

### Redis-ə GETMƏYƏNLƏR (yoxlanmış)

- **Lockout** — `users.failed_login_count` + `locked_until` sütunlarında qalır ([[texniki-hesabat/03-modullar/3.01-auth]]); hesab-səviyyəli və davamlı olmalıdır.
- **Idempotency (client-UUID)** — yazma ilə **eyni transaction-da** commit olunmalıdır → Postgres.

### BullMQ — icazəli işlər

**CSV/Excel idxalı** (B11) · **ixrac generasiyası** (5 hesabat tipi) · **e-poçt** (dəvət linki, parol-bərpa) — SMTP nasazlığı login/reset sorğusunu uğursuz etməməlidir.

**Queue-ya girməyən:** maliyyə yenidən hesablanması (derived views job tələb etmir) · audit yazılışı (mutation ilə eyni transaction-da qalır).

## Consequences

**Müsbət:** ⏳ #2/#31-in rate-limit hissəsi bağlanır · idxal (B11) üçün düzgün infrastruktur · kataloq oxuları hər ekranda DB-yə dəymir.

**Qəbul etdiyimiz xərc:** droplet-də ikinci datastore (yaddaş limiti, monitorinq). **Redis backup-a girmir** — kataloq cache bərpa oluna bilir, itən queue işi (idxal) yenidən başladılır.

**Operasiya tələsi (kilidli qayda) — ⚠️ 2026-08-16-da DÜZƏLDİLDİ:** cache və BullMQ **ayrı Redis instansiyalarında** işləyir. Bu bəndin ilkin redaktəsi «ayrı DB indeksi + BullMQ tərəfində `noeviction`» yazırdı — **bu icra edilə bilməz**: `maxmemory-policy` və `maxmemory` Redis-də **server-səviyyəli** parametrlərdir, logical DB-yə görə təyin olunmur, və `allkeys-lru` **bütün DB-lərdən** evict edir. «BullMQ tərəfi» deyə ayrıca siyasət yoxdur.

Ölçülmüş sübut (2026-08-16, `redis:7.4-alpine`, `maxmemory 3mb`, `allkeys-lru`): logical DB **1**-ə yazılmış `bull:import:job:1` açarı, logical DB **0**-a cache yükü verildikdən sonra `EXISTS` → **0** qaytardı (`evicted_keys:3201`). Yəni DB indeksi ilə ayırmaq queue işini qorumur.

**Məcburi konfiqurasiya:** iki ayrı instansiya — cache instansiyası `maxmemory <limit> --maxmemory-policy allkeys-lru`, queue instansiyası `--maxmemory-policy noeviction --appendonly yes`. Tək instansiyada qalmaq istənilsə yeganə təhlükəsiz variant bütün server üçün `noeviction`-dur (o halda cache açarlarının hamısı TTL ilə yaşayır və OOM riski qəbul edilir) — bu, ayrıca qərar tələb edir.

**Redis düşəndə:** tətbiq işləyir — cache miss → Postgres. ~~Rate-limit və refresh denylist üçün fail-open/fail-closed ⏳ [[ACIQ-SUALLAR]] C2 (təklif: rate-limit fail-open, denylist fail-closed).~~ → bax Düzəliş 2026-09-23

## Alternatives Considered

**Redis-siz qalmaq (ADR-0007).** Ən güclü arqumenti operasiya sadəliyidir — bir droplet, bir datastore, sıfır invalidation riski. Owner qərarı ilə rədd edildi.

**Yalnız BullMQ, cache yox.** İdxal problemini həll edirdi, kataloq oxularını yox; Redis onsuz da qurulduğuna görə məhdud kataloq cache-i marjinal xərcdir.

**Postgres `UNLOGGED` cədvəl ilə cache.** İkinci datastore-dan qaçırdı, amma hər sorğuda rate-limit yazma yükü qalırdı.

## Revisit when

Qadağan zonanın hər hansı bəndinə cache tələbi yaranarsa — **ayrıca ADR tələb edir**, PR-da həll edilmir.

## Düzəliş 2026-09-23

> ADR tarixi qeyddir — orijinal mətn saxlanılır; köhnəlmiş sətirlər yuxarıda ~~üstündən xətt~~ ilə işarələnib.

- **«Refresh token denylist» sətri silindi** — owner 2026-09-23 [[code-sessions/OWNER-QERARLAR]] §6 bənd 8-i qəbul etdi (§6-dan yalnız bənd 2-yə etiraz etdi): sətir 3.01 və kodla ziddiyyətli idi, Redis-də denylist yoxdur.
- **Redis düşəndə rate-limit yaddaşdakı (in-memory) ehtiyat sayğacla işləyir və xəbərdarlıq yazır** — eyni bənd 8 (C2 bağlandı → [[ACIQ-SUALLAR]] arxivi 2026-09-23).
- **«Rol-icazə matrisi (kod-sabit, ⚡#35)» sətri yenidən açıqdır** — owner 2026-09-23 D26②–⑥: default-lar indi, sonra Sahib rolların icazəsini Reyestrdən dəyişə bilsin; dizaynda bu artıq var. Kod-sabit matris saxlanacaqmı (cache sətrinin «deploy-da» invalidasiyası buna bağlıdır) — [[code-sessions/OWNER-QERARLAR]] §8 Dəqiqləşdirmə 5 → **✅ 2026-09-24 = a:** MVP-1-də matris kod-sabit qalır, cache sətrinin «deploy-da» invalidasiyası qüvvədədir; Sahib redaktəsi MVP-1-dən sonra gələndə bu sətir yenidən baxılır; [[syntheses/lint-2026-09-23-design-view]] §3 Z1, §5.
