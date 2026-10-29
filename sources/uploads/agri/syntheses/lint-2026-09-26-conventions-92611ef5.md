---
title: "LINT 2026-09-26 — CONVENTIONS.md ↔ repo"
type: synthesis
status: active
created: 2026-09-26
updated: 2026-09-26
sources:
  - "[[CONVENTIONS]]"
  - "[[decisions/0014-tenant-context-propagation]]"
  - "[[syntheses/lint-2026-09-24]]"
tags: [lint, conventions, drift, contradictions]
---

# LINT 2026-09-26 — CONVENTIONS.md ↔ repo

> **TL;DR:** yalnız [[CONVENTIONS]] yoxlandı: wikilink-lər, fayldaxili ziddiyyətlər, repo ilə sürüşmə (`agri-api` `sales` @ `24abdd2`). **Qırıq link 0.** Sübutu olan **6 düzəliş** edildi. Planlaşdırılan struktur (cache, queue, `pipes`, `app.config`, `redis.config`) silinmədi, «hələ yoxdur» kimi işarələndi. **K-18-ə toxunulmadı**: owner onu təsdiq edib; bölmənin md5-i redaktədən əvvəl və sonra eynidir. Owner qərarı tələb edən 4 məsələ var (§3) — owner cavab verdi, icra olundu (PLAN-style).

## 0. Metod

- Backup: `scratchpad/CONVENTIONS.backup.md`. Repo faylı və vault surəti redaktədən əvvəl `cmp` ilə eyni idi. Redaktədən sonra repo → vault köçürüldü və yenidən `cmp` ilə yoxlandı.
- Mexaniki yoxlama: bütün `[[…]]` link-lər vault-da həll olunur. Backtick içindəki bütün yol və identifikatorlar `src/`, `test/` və `git ls-files`-da axtarıldı. Nəticələr əl ilə süzüldü: nümunə adları (`OrderStatus`, `CreateWorkDTO`…) və rədd edilmiş bəndlər sürüşmə sayılmadı.
- Hər tapıntı redaktədən əvvəl repo-da yoxlandı. Aşağıdakı rəqəmlərin hamısı ölçülüb.

## 1. Düzəldilənlər (repo və ya yuxarı canon ilə sübut olunub)

| # | Yer | Nə idi | Sübut | Düzəliş |
|---|---|---|---|---|
| 1 | K-08 «Transaction» | `dataSource.transaction(manager => …)` | ADR-0014 qayda 1 «bir request = bir transaction», K-19 §19.3. `src/`-də `dataSource.transaction` 0 dəfə, `tenantTx.run(orgId, …)` isə 130 dəfə işlənir. `tenant-transaction.service.ts:16`: RLS-in cavab verdiyi `EntityManager`-in yeganə mənbəyi | `TenantTransactionService.run(orgId, manager => …)`. Köhnə mətn ~~üstündən xətt~~ çəkilib saxlanıldı |
| 2 | K-10 xəta çevrilməsi | «`23503` (FK) → domen kodu» | Eyni bölmədə bir az aşağıdakı «`23503` bağlandı» qeydi (2026-09-24): bug kimi 500 qalır. `src/`-də `23503` handler-i yoxdur | Sətir qeydə uyğunlaşdırıldı |
| 3 | K-10.1 | «5 kod 409-dur» | `error-code.constant.ts`-də `HttpStatus.CONFLICT` 7 dəfədir (`LAST_OWNER` və `DUPLICATE` sonradan əlavə olunub) | «7 kod, 2026-09-26» |
| 4 | K-07 | `cache-keys.ts` | K-02 §2.1 `cache-keys.constant` deyir, K-14 suffiks qaydası `.constant` tələb edir | `cache-keys.constant.ts` |
| 5 | K-02 §2.1 ağac | `tenancy/ tenant-context.ts` (git tarixçəsində heç vaxt olmayıb). `common/` siyahısında `helper`, `bootstrap` yox idi; `infrastructure/mail/` yox idi; `config/` siyahısı köhnə idi | `find src` | Mövcud fayllar yazıldı. Olmayanlar **saxlanıldı** və «hələ yoxdur» işarəsi aldı: cache və queue (ADR-0013, `package.json`-da Redis və BullMQ hələ yoxdur), `pipes`, `app.config`, `redis.config` |
| 6 | K-14 suffiks siyahısı | `.config`, `.validation` yox idi | K-02 onları özü adlandırır (`database.config`, `env.validation`), repo-da 5 + 2 fayl var | Siyahıya əlavə edildi |
| — | Başlıq, frontmatter | «repo kökünə köçürülür (Faz 0)» · `updated: 2026-09-25` | Fayl artıq repo-dadır. `6c1ee31` (09-26) `updated` sahəsini yeniləməmişdi | «repo kökündədir; vault surəti eynidir» · `2026-09-26` |

## 2. Yoxlandı, ziddiyyət yoxdur

Xəta registri 15 koddur (K-10 ilə eyni). `migrationsRun: false` və `synchronize: false` (K-09.1). Base entity və base DTO-lar mövcuddur (K-14.2a). DoD §8.7 14 bənddir (K-13). `postgis/postgis:16-3.5` CI-dadır. `.nvmrc` = 24, yarn 4.14.1 (K-17). Env-də `OPENAPI_ENABLED` və `TRUST_PROXY` var (K-11). Adı çəkilən bütün servis və helper-lər mövcuddur.

## 3. Owner qərarları (2026-09-26) — ✅ icra olundu ([[code-sessions/PLAN-style]])

> **Kanonik qeyd:** [[code-sessions/OWNER-QERARLAR]] §26 (bu 4 cavab + kod üslubu üzrə 4 cavab: `TABLE_X`, relation, controller, tiplər).

> Owner 4 suala cavab verdi, sonra düzəlişlərini (ILoyal nümunəsi → §26 q.5–8) dedi və «dəyişiklikləri et, sonra bildir» dedi. T-1…T-3 və üslub qaydaları 2026-09-26-da icra olundu, sübutlar [[code-sessions/PLAN-style]] «Nəticə»-dədir.

| # | Sual | Owner cavabı | İcra planı (gözləyir) |
|---|---|---|---|
| 1 | DTO adlandırması | **Canon repo-ya uyğunlaşsın** | T-1: K-14.1 və K-02.2 yenilənir: əməliyyat prefiksi + `RequestDTO` (`CreateXRequestDTO`, `create-x-request.dto.ts`), filtr üçün `…QueryDTO` / `-query.dto.ts`, `.sort-dto` çıxarılır. Kod dəyişmir |
| 2 | Siyahıda olmayan suffikslər | **Olduğu kimi qalsın** | Heç nə edilmir: nə siyahı dəyişir, nə də fayl adları |
| 3 | Canon sırası | **Qayda canondan, fakt repo-dan** | T-2: `CONVENTIONS.md:13`, `agri-api/CLAUDE.md` və `AGENTS.md` eyni mətnə gətirilir. Necə olmalıdır → ADR > CONVENTIONS > texniki-hesabat > srs > NestJS. Nə var → repo. Fərq tapılanda heç biri səssizcə dəyişdirilmir, owner qərar verir |
| 4 | Modul qeydləri | **Eyni faylda modul bölməsinə yığılsın** | T-3: yeni «K-20 Modul invariantları» bölməsi. Köçən: yalnız bir modula aid bloklar, bütöv halda — K-04 əkmə ağacları və sahə işi faktı; K-05 Anbar, Sahə işləri və Maliyyə paraqrafları; K-08 ÖD- və İdxal. Yerində qalan: bir neçə modulu bağlayan qaydalar — vahidlər (sm/m², `_milli`), kvartal kilidi, `StockLedgerService`, `CashBalanceService`, ümumi kilid sırası, `FinEventWriterService`, pul görünürlüyü. Köçən bloğun yerində göstərici sətir qalır. Yoxlama: söz çoxluğu eyni qalmalı, K-18-in md5-i dəyişməməli, link-lər həll olunmalı |

**Düzəliş — sual 1-in rəqəmləri səhv idi.** Sualda «`Create…DTO` 27, `Update…DTO` 14, `…RequestDTO` 14» yazılmışdı. Klassifikasiya skripti prefiksi suffiksdən əvvəl tutduğu üçün sayı səhv çıxdı. Dəqiq say (`src/`, 179 DTO class):

- `…RequestDTO` **59**: `Create…` 27, `Update…` 14, digər əməliyyat prefiksi 18 (`Cancel…`, `Complete…`, `Void…`, `Put…`, `Login…`…). Hamısı `-request.dto.ts` faylındadır.
- `…ResponseDTO` 77.
- `…QueryDTO` 26 (`-query.dto.ts`).
- Suffikssiz iç-içə DTO 17 (`WorkRowRangeDTO`, `FinEventLineDTO`, `ImportResultDTO`…).
- `.sort-dto.ts` 0.

Deməli repo canondan **az** fərqlənir: `RequestDTO` suffiksi hər yerdədir, fərq yalnız əməliyyat prefiksi, `QueryDTO` və iç-içə DTO-lardadır. Qərarın istiqaməti dəyişmir, amma owner qərarı səhv rəqəmlə verib. Bunu owner-ə bildirmək lazımdır.

<details><summary>Sualın ilkin mətni (səhv rəqəmlərlə)</summary>

1. **DTO adlandırması — canon ↔ repo.** K-14.1 `MaterialRequestDTO`, K-02.2 isə `-request.dto.ts` və `.sort-dto.ts` deyir. Repo-da: `…ResponseDTO` 77, `Create…DTO` 27, `Update…DTO` 14, `…RequestDTO` 14, `…QueryDTO` 26 (`-query.dto.ts`), `.sort-dto.ts` 0. K-14.1-in öz «Class» sətrində də `CreateWorkDTO` nümunəsi var — fayl özü-özü ilə ziddiyyətdədir, repo isə o nümunənin arxasınca gedib.
</details>

İlkin sualların qalanı (2–4, tarixçə üçün):
2. **Siyahıda olmayan suffikslər** («yenisini uydurma»): `.mailer` (2), `.auditor` (1), `.journal` (1), `.query` (1, `plantings/utils/variety-target.query.ts`), `.registry` (1, test), `.fixture` (2, test). Seçim: siyahıya əlavə etmək, ya da faylların adını dəyişmək.
3. **Canon sırası üç yerdə üç cür yazılıb.**
   - `CONVENTIONS.md:13`: ADR > bu fayl > NestJS.
   - `agri-api/CLAUDE.md`: **repo** > ADR > CONVENTIONS > texniki-hesabat > srs.
   - `AGENTS.md`: ADR və CONVENTIONS canondur, repo onlarla razılaşmırsa bunu demək lazımdır.
   - Fərq real nəticə verir: məsələn, №1-də repo qalib gəlməlidir, yoxsa canon? Bu LINT-də repo ilə canon arasındakı fərq yalnız canonun özündə ziddiyyət olanda düzəldildi, qalan hallar bura yazıldı.
4. **Modula aid qeydlər.** K-04, K-05 və K-08 ümumi qaydaların altında modul qərarlarını daşıyır (kvartal, əkmə, anbar, kassa, ÖD-). Owner 2026-09-26-da dedi: «orada app-in əsas strukturu üçün məlumat var, hələ əlavə də edəcəyik». Ona görə **heç nə köçürülmədi**. Qruplaşdırılsın, ya olduğu kimi qalsın — owner qərarıdır.

## 4. Aşağı prioritet (qeyd)

- **Magic string qaydası yoxdur.** Literal-ı sabitə çıxarmaq yalnız cache açarı və TTL üçün yazılıb (K-07). Ümumi qayda yoxdur. Owner kodu bu səbəbdən bəyənmədi və mövzuya sonra qayıdacaq.
- **K-14.5 status lifecycle.** `DRAFT · CONFIRMED · VOID · ARCHIVED` universal kimi yazılıb, amma repo-nun enum-larında `DRAFT` yoxdur, `work_entries` isə `PENDING → COMPLETED | PARTIAL | CANCELLED` işlədir (K-05). Lifecycle modula görə dəyişir. Qaydanın əsas mənası (ingilis kodları) pozulmur.
- **K-17 «TS 6.0.3-ə pinlənib».** `package.json`-da `^6.0.3` yazılıb, versiyanı `yarn.lock` saxlayır, CI isə `yarn install --immutable` ilə yoxlayır. Deməli versiya praktikada sabitdir, amma `yarn up typescript` 6.1-i gətirə bilər, typescript-eslint isə onu dəstəkləmir.
- **`[[#K-01]]` tipli link-lər** başlığın tam mətninə yox, `K-NN` prefiksinə gedir. Obsidian-da bu link-in düz başlığa aparıb-aparmadığı yoxlanmadı.
- **`common/helper/` ↔ modul `utils/`.** Modulda helper `utils/`-dədir (K-02.2), `common`-da isə ayrıca `helper/` qovluğu var. Qovluq quruluşu iki cürdür.
