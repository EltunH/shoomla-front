---
project: agri-api
created: 2026-09-22
status: bitdi (T-AD.1–T-AD.3) — 2026-09-22
branch: "user-name-trim → origin/main-də (push 2026-09-24, 551823c); branch silindi"
tags: [plan, users, defekt]
---

# Plan — tenant `ad`: yalnız boşluqdan ibarət ad

> K-18 planı. Mənbə: [[SESSION-STATE]] «Bitmiş, təsdiqlənməyib» — P.6 defektinin (org adı `''` yazılırdı) oxşarı.

## Vəziyyət (koddan oxunub)

- `create-user-request.dto.ts:29-33` və `update-user-request.dto.ts:58-63`: `@IsString @IsNotEmpty @MaxLength(200)` —
  `IsNotEmpty` `"   "`-i **buraxır**. Servis trim etmir (`user.service.ts:162`, `:338`), `users.ad`-da CHECK yoxdur.
- Gözlənilən nəticə: `"   "` ad kimi olduğu kimi yazılır. **Hələ sübut deyil** — T-AD.1 bunu testlə yoxlayır.
- Platforma DTO-su bunu artıq həll edib: validasiyadan əvvəl trim (`create-organization-request.dto.ts:13-18`).

## Qərar

- Platforma həllinin eynisi: trim → sonra validasiya. `"   "` → `""` → 422; `"  Ad  "` → `"Ad"`.
- Trim funksiyası 3 yerdə lazım olur → `src/common/helper/trim.helper.ts` (K-01: təkrar olunan məntiq). Platforma DTO-su oradan import edir.
- DB CHECK əlavə edilmir (platforma presedenti də DTO səviyyəsindədir; migration tələb edərdi).

## Alt-tasklar

| # | Nə edilir | Necə yoxlanılır | Done |
|---|---|---|---|
| ✅ **T-AD.1** | Testlər: create və update-də `ad: '   '` → 422; kənar boşluqlu ad trim olunub saxlanılır | koddan **əvvəl** qırmızı olmalıdır — defektin sübutu budur | qırmızı görüldü |
| ✅ **T-AD.2** `fc68528` | `trimmed` helper-ə köçür; create + update `ad`-a `@Transform(trimmed)` | T-AD.1 yaşıl + platforma org testləri yaşıl; mutasiya: create-dən `@Transform`-u sil → qırmızı (icrada: silmək `TS6133` verərdi — ALINMADI №10 — ona görə trim-siz dəyər qaytaran variant işlədildi) | typecheck + lint + spec-lər, commit |
| ✅ **T-AD.3** | Yekun | tam `yarn test` 0; OpenAPI build-siz `diff` (gözlənilən: boş) | SESSION-STATE + [[OWNER-YOXLAMA]] |

## Nəticə (2026-09-22)

| Sübut | Rəqəm |
|---|---|
| Testlər koddan əvvəl | **3 qırmızı** — create `'   '` → 201, update `'   '` → 200, kənar boşluq saxlanılırdı. Defekt real idi |
| Mutasiyalar (hamısı kompilyasiya olunur, TS xətası 0) | create DTO trim-siz → 2 qırmızı · update DTO trim-siz → 1 · helper trim etmir → 4 (platforma daxil) |
| Tam suite (build-siz) | `yarn test` exit 0 · **194 unit + 669 integration** · 83 s |
| OpenAPI (build-siz) | `diff` boş — `@Transform` sənədi dəyişmir |
