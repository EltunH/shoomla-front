# Backend w9 vs frontend - conflict index (2026-11-19)

> Re-checked: `recheck-2026-11-19.md`. The «prototype + design wiki are canon» basis (`sources/wiki/Decisions.md:26`)
> used below was replaced by the owner's §48 / §49 (`OWNER-QERARLAR-2.md:280-344`: the code and vault spec stay, each
> mismatch answered item by item); 29 verdicts changed, 13 settled, and «Recommendation» 2-3 below are superseded there.

Backend: `https://github.com/Bekaring-Development/Zami.git`, branch `w9`, head `15faf63` (2026-11-19), NestJS,
`openapi.json` 190 paths. Frontend: branch `feat/finance-17i`, head `98ad452`. Read-only comparison: the backend was
not built or run, no test was run on either side, `.env` values were not read. Five domain reports in this folder;
every row cites a file:line on both sides and the source.

| report             | domain                                                                                             | conflicts | blocker / critical | high | medium | low |
| ------------------ | -------------------------------------------------------------------------------------------------- | --------: | -----------------: | ---: | -----: | --: |
| `cmp-core.md`      | envelope, errors, auth, users, roles, farm scope, settings, period lock, cash permissions, exports |        33 |                  3 |   13 |     12 |   5 |
| `cmp-registry.md`  | catalogues, parties, staff, worker categories, delete rule, imports                                |        35 |                  6 |   13 |     11 |   5 |
| `cmp-land.md`      | farms, parcels, tenure, plantings, seasons, terminology, agronomy                                  |        35 |                 15 |   11 |      5 |   4 |
| `cmp-fieldwork.md` | work entries, attendance, machinery, materials, tara                                               |        70 |                  - |   44 |     24 |   2 |
| `cmp-finance.md`   | every finance read and write, lock, salary, tara on sale, exports                                  |        40 |                 25 |    8 |      5 |   2 |
| total              |                                                                                                    |       213 |                    |      |        |     |

## Root causes (most rows follow from these)

1. The backend rejects any undeclared body or query key with 422 (`src/app.module.ts:119-124`,
   `whitelist` + `forbidNonWhitelisted`); the frontend sends extra keys (`sort`, `includeDeleted`, `status`, ...).
2. Every list read requires `farmId` (`src/common/models/farm-page-query.dto.ts:9-12`) and returns a page; only 10
   routes accept `farmId=all`. The frontend omits `farmId` for «Bütün bağlar» (OQ-2 c) and parses some lists as objects.
3. 53 backend POSTs require `clientUuid`; the frontend never sends it.
4. The frontend Zod schemas were written from the MSW mock before `openapi.json` existed (repo `CLAUDE.md`: «until
   openapi.json is available; then codegen replaces them»). Field names and enums differ in every module.
5. The backend omits money keys for roles without money (`CONVENTIONS.md:217`); the frontend expects them as `null`.

## Recommendation

1. Frontend: switch API shapes to codegen from `openapi.json` (the repo rule), then adapt module by module; the MSW
   mock follows the generated contract. This closes roots 1-5 and most of the mechanical rows.
2. Backend changes the sources favour (owner decisions / vault / prototype canon, `sources/wiki/Decisions.md:26`):
   per-farm terminology (`3.16-cross-cutting.md:27`, `3.03-land.md:69`); `farmId=all` on every read (OQ-2 c, Q47 b);
   task name snapshot R-25 (`3.10-registry.md:73`, Q249 a); write previews (AN-96, «backend calculates everything»);
   archive with reason / who / when and no planting cascade on a linked parcel delete (data loss); Operator cancels a
   pending plan (FW-19); Aqronom / Baxış reads (Decisions.md:22 ⑦); ə/e name fold (Decisions.md:22, Q9 a);
   business-date fix (AN-108); finance exports and R-63; delete-impact reads (B3, `OWNER-QERARLAR.md:482`).
3. Owner decisions needed: tara on a sale (auto «Qablaşdırma» expense `3.08-finance.md:185` vs backend TARA in maya);
   salary cost day (both sides use month end, Decisions.md:26 ③ says the day it is written); refresh token in an
   httpOnly cookie (AN-1) vs in the body (vault `3.01-auth.md:59` leaves it open); system rows stored in English with a
   label map vs Azerbaijani names; role matrix Q356; the owner decisions «OQ2 §49» the backend cites (Z-04, Z-07, Z-18,
   Z-20, Z-29, D14) are not in this repo's `sources/` - ask the backend developer for that file.

## Security

Backend commit `15faf63` («addd env files») adds `.env` and `.env.develop` with JWT secrets, database passwords, the
SMTP key and the super admin password. Rotate them and take the files out of git.
