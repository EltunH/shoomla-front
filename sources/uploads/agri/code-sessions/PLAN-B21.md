---
project: agri-api
created: 2026-09-22
status: bitdi (T-21.1–T-21.3) — 2026-09-22
branch: "guard-denial-audit → origin/main-də (push 2026-09-24, 551823c); branch silindi"
tags: [plan, audit, rbac, faza-b]
---

# Plan — B.21: guard rədd sətirləri audit-də

> K-18 planı. Kod bu plandan kənara çıxarsa, **əvvəl bu fayl yenilənir**, sonra kod.
> Owner-in yoxlaması: [[OWNER-YOXLAMA]] A3.

## Mənbə

- 4.1 (`04-rollar-rbac.md:32`) və 4.4 (`:158`): icazəsiz birbaşa endpoint müraciəti → **403 + audit qeydi**.
- 3.15.4 qayda 5 + [[srs/08-integrity-audit]] §3: rədd sətri = `error_code` + `rule` + **sistemin yazdığı `reason`**
  (reason-un məcburi olduğu hal №6 — «bloklanmış cəhdin rədd səbəbi»).

## Hazırkı vəziyyət (koddan oxunub, 2026-09-22)

| Rədd yolu | Jurnal | `error_code` | `rule` | `reason` |
|---|---|---|---|---|
| Matris xanası yoxdur — `role-permission.guard.ts:75` | ✅ `forbidden_<aksiya>` | ✅ | ❌ | ❌ |
| Bağ scope-dan kənardır — `farm-scope.guard.ts:54` | ✅ `forbidden_farm` | ✅ | ❌ | ❌ |
| Route bağ tələb edir, sorğu bağ göstərmir — `farm-scope.guard.ts:63` | ❌ | — | — | — |
| `principal`/`@Requires` yoxdur — `role-permission.guard.ts:66` | toxunulmur: əlçatmazdır (startup auditor) və principal olmadan org yoxdur, sətir yazıla bilməz | | | |

## Qərarlar (architect; geri qaytarıla bilir)

- **`rule` = hesabat bölməsi**, kodun mövcud konvensiyası ilə (`3.2.5-scope`, `3.0.4-1`): matris → `4.3`, bağ scope → `4.4`.
  R-## siyahısında RBAC/scope üçün qayda yoxdur — uydurulmur.
- **`reason` = zəng edənə qaytarılan mesajın özü.** Sistem yazır, ikinci mətn uydurulmur.
- **HTTP cavabı dəyişmir** — `rule` 403 cavabına əlavə edilmir (tapşırıq audit sətridir, kontrakt yox). Nəticə: build/openapi lazım deyil.
- **`operation` adları dəyişmir** (`forbidden_<aksiya>`, `forbidden_farm`). Spec tək `'rədd'` deyir — bu **D16**-dır, owner qərarıdır ([[OWNER-YOXLAMA]] B3).

## Yoxlama siyasəti (owner, 2026-09-22: «lazım deyilsə build etmə»)

- Hər alt-task: `yarn typecheck` · `yarn lint` · aid spec (`jest --selectProjects integration --runInBand <fayl>`) · mutasiya.
- Tam unit + integration **bir dəfə, sonda** (T-21.4).
- `yarn build` **yoxdur**: testlər (ts-jest) və typecheck `dist/` istifadə etmir. `openapi:check` yalnız kontrakt dəyişəndə lazımdır.
  Burada kontrakt dəyişmir; sübut üçün eksport build-siz işlədilir (`ts-node`, transpile-only).

## Alt-tasklar

> **Düzəliş (2026-09-22, koddan əvvəl):** ilkin plan T-21.1 (matris) və T-21.2 (bağ) ayrı idi. Jurnalın imzası iki guard
> üçün ortaqdır — imza dəyişəndə hər iki çağırış eyni commit-də dəyişməlidir, yoxsa kompilyasiya olunmur. Birləşdirildi.

| # | Nə edilir | Necə yoxlanılır | Done |
|---|---|---|---|
| ✅ **T-21.1** `74b4c0d` | Jurnal `rule` + `reason` qəbul edir; mövcud iki rədd sətri (matris `4.3`, bağ `4.4`) onları mesajla birlikdə yazır | `role-permission.spec`: sətirdə `rule:'4.3'` + `reason:'Bu əməliyyat üçün icazəniz yoxdur'`; `farm-scope.spec`: `rule:'4.4'` + `reason:'Bu bağa girişiniz yoxdur'`. Mutasiya: hər guard-da rule dəyərini dəyiş → aid test qırmızı | typecheck + lint + 2 spec yaşıl, commit |
| ✅ **T-21.2** `3977f37` | Bağ tələb edən route-a bağsız sorğu da jurnala düşür (`forbidden_farm`, bağ yoxdur, `4.4`) | yeni test: boş body → 403 + **dəqiq bir** sətir. Mutasiya: jurnal çağırışını sil → qırmızı | eyni |
| ✅ **T-21.3** | Yekun yoxlama + sənəd | tam unit + integration exit 0; OpenAPI eksportu build-siz, `diff` boş | SESSION-STATE + [[OWNER-YOXLAMA]] yenilənib |

## Nəticə (2026-09-22)

| Sübut | Rəqəm |
|---|---|
| T-21.1 testləri koddan əvvəl | 2 qırmızı (`rule`/`reason` = null), 25 yaşıl |
| T-21.1 mutasiyaları | matris `4.3→4.4` 1 qırmızı · bağ `4.4→4.3` 1 qırmızı · reason yerinə rule 2 qırmızı |
| T-21.2 testi koddan əvvəl | 1 qırmızı (`Array []` — sətir yazılmırdı) |
| T-21.2 mutasiyası | jurnal çağırışını silmək → 1 qırmızı |
| Tam suite (build-siz) | `yarn test` exit 0 · **194 unit + 667 integration** · 90 s |
| OpenAPI (build-siz, `ts-node`) | eksport 3 s, `diff` boş (kontrakt dəyişmədi). Üsulun özü sınandı: dəyişdirilmiş `summary` → `diff=1` |
| `yarn build` | **işlədilmədi** — lazım olmadı (`dist` 15:50-dəndir) |

**Sübut olunmayan:** HTTP 403 cavabının baytları əvvəlki kimi qalıb — mövcud testlər (`code`, `message`, `details` yoxdur) yaşıldır,
amma cavabın **bütün** gövdəsi ilə müqayisə aparılmayıb.
