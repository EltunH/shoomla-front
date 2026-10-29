---
project: agri-api
created: 2026-09-23
status: bitdi — 2026-09-24; T-1…T-12 (T-9 ayrıca sayğacsız, owner qərarı); `yarn test` 0 — 203 unit + 695 integration
branch: "owner-0923 → origin/main-də (push 2026-09-24, 551823c); branch silindi"
tags: [plan, auth, security, platform]
---

# Plan — owner cavabları 2026-09-23, kod hissəsi

> K-18 planı. Mənbə: [[OWNER-QERARLAR]] (cavablar + §8). Yalnız **təsdiqlənmiş və dəqiqləşdirmədən asılı olmayan** işlər.
> Dəqiqləşdirmə gözləyənlər (D16 adların dəyişməsi, B2, parol tərkibi, rol konfiqurasiyası, statik data, `farm_limit`,
> login audit) **bu plana daxil deyil** — cavab gələndə ayrıca plan.

## Branch
Üç yoxlanmamış branch bir-birindən asılı deyil, amma yeni iş hamısının üstündə getməlidir. Ona görə `owner-0923` =
`platform-admin` + `guard-denial-audit` + `user-name-trim` (yerli merge, push YOX). Review sırası dəyişmir: əvvəl üç branch, sonra bu.

## Yoxlama
Hər task: `yarn typecheck` · `yarn lint` · aid spec · mutasiya · commit. Kontrakt dəyişəndə `openapi.json` build-siz
yenilənir (`ts-node` eksportu). Tam `yarn test` sonda. `yarn build` yoxdur.

## Tasklar (ən təhlükəlidən başlayaraq)

| # | Mənbə | Nə edilir | Necə yoxlanılır |
|---|---|---|---|
| ✅ **T-1** `eb476b2` | F4 · P7 | Link statusu enum-u (`ACTIVE` · `USED` · `SUPERSEDED`). Yeni link verilməsi istifadəçinin aktiv linklərini `SUPERSEDED` edir; uğurlu istifadə qalanlarını `SUPERSEDED` edir. DB CHECK: `ACTIVE` ⇔ `used_at IS NULL`. **Cavab dəyişmir** — 3.01 §3.1.5 bütün etibarsız linklərə eyni 401 tələb edir, owner də tək mesajı bəyəndi (düzəliş: `details.linkStatus` planı götürüldü) | resend/forgot-dan sonra köhnə link 401 və DB-də `SUPERSEDED`; iki aktiv linkdən biri istifadə olunanda digəri `SUPERSEDED`; CHECK pozuntusu 23514; mutasiya |
| ✅ **T-2** `038c220` | F1 · C1b | Sessiyanın mütləq sonu: rotasiyada sessiyanın başlanğıc anı ötürülür, `expires_at = başlanğıc + TTL`. Refresh TTL **3 gün**, «məni xatırla» 30 gün, idle 8 saat qalır | TTL bitəndə refresh rədd olunur, rotasiya onu uzatmır; mutasiya |
| ✅ **T-3** `d968924` | F3 | UTF-8-də 72 baytdan uzun parol 422 (bcrypt kəsimi). Ən sadə həll — owner «sadə, tez» dedi; Argon2id yeni native asılılıq və ADR dəyişikliyi gətirərdi | 37 `ə` → 422, 36 `ə` → keçir; mutasiya |
| ✅ **T-4** `c190a40` | D32 | `forgot-password` məktubu sorğunu gözlətmir (göndəriş arxa planda, xəta log-a); hesab başına 60 s sakit cooldown. **Ölçmə** əvvəl/sonra: mövcud və naməlum ünvanın cavab vaxtı | cavab vaxtı fərqi rəqəmlə (K-19); cooldown ikinci məktubu göndərmir |
| ✅ **T-5a** `689df82` | D14 | `organizations.status` (`ACTIVE` · `SUSPENDED`). Dayandırılmış org: login eyni 401, açıq access token növbəti sorğuda 401, refresh 401; data qalır. Principal sorğusu org-u **eyni sorğuda** yoxlayır (əlavə round-trip yox) | dayandır → login/me/refresh 401; aktivləşdir → login işləyir; principal xərci əvvəl/sonra ölçülür (K-19); mutasiya |
| ✅ **T-5b** `1908108` | D14 · P4 b | `PATCH /v1/platform/organizations/:orgId/status` — superadmin statusu dəyişir, audit `PLATFORM` + diff | 404 naməlum org, 422 səhv status, audit sətri; kontrakt yenilənir |
| ✅ **T-5c** `322cbaf` | D14 · P3 | Superadmin-in org siyahısı `status`-u göstərir (SQL funksiyası yenilənir) | siyahıda status; LATERAL forması qalır |
| ✅ **T-6** `c419efc` | D33 | İstifadəsiz `users.invite_token_hash` sütunu silinir (ayrıca migration) | schema-drift testi; apply → revert → apply |
| ✅ **T-7** `152796f` | D20 | Son aktiv Sahibi endirmək/deaktiv etmək 422 əvəzinə **409 `LAST_OWNER`** (15-ci kod) | həm eyni sətir, həm iki fərqli Sahib paralel → 409 `LAST_OWNER`; kontrakt yenilənir |
| ✅ **T-8** `230fc75` | P8 | Platforma audit siyahısında `total` 10 000-də dayanır, `totalCapped: true` | 10 001 sətirdə `total = 10000`, `totalCapped = true`; ölçmə |
| ~~**T-9**~~ | §6.10 | ~~Login limiti IP-yə əlavə olaraq hesab (e-poçt) üzrə~~ **Owner 2026-09-24: ayrıca sayğac yazılmır** — 5/15 lockout (`lockout.constant.ts`, DB sayğacı, IP oxumur) tələbi artıq ödəyir; ikinci sayğac ikinci uydurma rəqəm olardı (K-13). Qalan yeganə iş: sübut testi → **T-9.1** (T-10-dan sonra, çünki fərqli IP yalnız `X-Forwarded-For` ilə simulyasiya olunur) | — |
| ✅ **T-10.1** `e4c052a` | F5 | `TRUST_PROXY` env = **hop sayı** (tam ədəd ≥ 0), K-11 üzrə məcburi; `.env.example`/`.env` = `0` (indiki davranış). Boolean **YOX**: Express `true` hər hop-a güvənir → `req.ip` = klientin yazdığı ən sol XFF → throttle saxta IP ilə keçilir (`express/lib/utils.js:197`) | unit: `'1'` → **number** 1 (sətir `'1'` Express-də IP kimi oxunur); yoxdursa / `true` / `-1` / `10.0.0.0/8` → startup rədd; mutasiya |
| ✅ **T-10.2** `facebd4` | F5 | `applyTrustProxy(app, hops)` helper-i (`applyGlobalPrefix` kimi), `main.ts` çağırır | integration: `0` → iki fərqli XFF bir bucket-dir (429); `1` → ayrı bucket-lər; `1` + `"saxta, real"` → sağdakı götürülür; mutasiya (`true` qoy → saxta testi qırmızı) |
| ✅ **T-9.1** `f188227` | §6.10 | Lockout fərqli IP-lərdən gələn cəhdləri eyni hesab üzrə sayır — test | `TRUST_PROXY=1`, 5 fərqli XFF-dən 5 uğursuz cəhd → heç biri 429 deyil, hesab kilidli (düz parol 401, `locked_until` dolu); mutasiya (lockout söndür → qırmızı) |
| ✅ **T-11** `c682c47` | D18 | Rol rəddi öz org-un, başqa org-un və mövcud olmayan id üçün **eyni 403 gövdəsi** verir — test | üç gövdə bayt-bayt eyni (`requestId` xaric) |
| ✅ **T-12** `551823c` | — | Yekun: tam suite, OpenAPI, CONVENTIONS (K-10 `LAST_OWNER`, K-17 commit üslubu C6) + repo nüsxəsi, SESSION-STATE, [[OWNER-YOXLAMA]] | `yarn test` 0 |

## Nəticə (2026-09-24)

- **T-10:** real server (ts-node, test DB, limit 2), 4 login, sonuncu yeni ünvandan — `TRUST_PROXY=0` → `401 401 429 429`, `=1` → `401 401 429 401`.
  Plana görə mexanizm hazırdır, **dəyər hostinq seçiləndə** təyin olunur (OWNER-QERARLAR §6 b.1).
- **T-11:** D18 testi `GET /v1/users/:id` üzərindədir (yeganə real `:id` route). Spec mətni (3.00 §3.0.2, §3.0.7) LINT-də artıq düzəldilmişdi.
- **T-12:** dev DB 4 migration tətbiq edildi (`migration:show` → gözləyən 0) · CONVENTIONS K-10/K-11/K-17 + vault nüsxəsi eynidir ·
  OpenAPI build-siz eksport = `openapi.json` · `yarn test` 0 (203 + 695, 100 s).
- **Plandan kənar:** K-11-ə `TRUST_PROXY` sətri əlavə edildi (planda yalnız K-10/K-17 var idi).
