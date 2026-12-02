# Inventory: registry - task-type WATER facts (422) and the user mail limit (429) (group FX5, slice FX5a)

Status: draft (built 2026-12-02; group gate `docs/inventory/gates/fx5-group.md` passed 2026-12-03 in round 2;
nits G-7 .. G-9, G-12, G-13 listed)
Gate: docs/inventory/gates/fx5-group.md
Scope: group FX5 (`task_plan.md` «Phase FX5», FX5a): `docs/backend/main-2026-11/FRONTEND_FIXES.md:134` (P2 task type
out of WATER, source `bx1-c-registry-land-finance.md:80` C 2.5) and `:81` (P2 user mail limit and scope, source
`bx1-a-core.md:48` A C12).
Contract: `api/openapi.json:35218` (`UpdateTaskTypeRequestDTO.workGroup`: «WATER → another group is refused while
completed work of the type carries water hours (422 3.10.5-water-facts, details.field workGroup); moving into WATER is
free»); `:24389` (`POST /v1/users`), `:25501` (`POST /v1/users/{id}/reset-password`), `:25612`
(`POST /v1/users/{id}/resend-invite`): «owner-sent account mails (invitations, resent invitations, reset links) are capped
at OWNER_MAIL_LIMIT a rolling 24 hours (100): past it 429 RATE_LIMITED 3.2.5-mail-limit, nothing written. At the cap no
account is created»; `:24389` also «A caller covering some farms only … 403 FORBIDDEN_SCOPE»; `:25501` «while its live
link is younger, 429 RATE_LIMITED 3.2.4-link-interval».
Prototype: no text for either rule (grep `sources/agri FMS.dc.html` «24 saat», «məktub», «Dəvət», «su saat»: none).
The prototype's task edit (P:16502-16511) blocks only a unit change on a type with completed work, with a toast
(P:16506 ««{ad}» üzrə N tamamlanmış iş var — vahid dəyişmir …»); a group change is free there (P:16510 `grp:` written
without a check). The prototype has no user e-mail at all (local accounts), so no invite / reset mail and no limit.
Maps: `wiki/prototype/Registry Catalog 2 Logic.md`, `wiki/prototype/Registry Users Logic.md`.
Owner answers used: Q323 b (account actions in the edit), owner rule «frontend logic first» (2026-11-30), «request
buttons busy» (2026-11-09). New questions: Q652 (water-facts text), Q653 (mail-limit text).

App today:

- Task-type form: `src/features/registry/components/TaskTypeFormDialog.tsx:131-149` `handleError` maps `3.10.5-unit`
  (unit field, `registry.catalog.tasks.form.unitLocked`, az.json:1171) and `3.10.5-work-group` (`workGroupError`,
  az.json:1172, field by `details.field`); `3.10.5-water-facts` falls to `toast.error(errorMessageKey)` = «Xəta baş verdi.
  Yenidən cəhd edin.» (az.json:34). Mock: `src/mocks/handlers/taskTypes.ts:563-564` has the unit rule
  (`completedOf`, `:92-93`), no water-facts rule (grep empty): the state is not reachable.
- Users: create `UserFormDialog.tsx:86-98` (`handleError`), the account actions `:307-313` (`actionErrorKey`) and
  `:320-379` (`AccountActions`): a 429 maps to `common.errors.rateLimited` «Çox sayda cəhd — bir az sonra yenidən
  yoxlayın.» (`src/shared/api/errorMessage.ts:12`, az.json:43), the same text for the resend interval and the mail cap.
  Mock: `src/mocks/handlers/users.ts:443-454` answers the resend interval as 429 rule `3.2.4-9`; no mail counter (grep
  empty): the cap is not reachable. Note: `actionErrorKey` maps `3.2.4-9` only under `VALIDATION` (the accepted invite),
  so the mock's 429 `3.2.4-9` already shows the generic 429 text.

Element rows: 14.

| id      | element                                                                                                       | prototype / contract                         | status | ref                                                                                                                                                                                                                                                                                                                                  |
| ------- | ------------------------------------------------------------------------------------------------------------- | -------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| FX5a-1  | Task-type edit: group WATER → GENERAL / CHEMICAL refused 422 `3.10.5-water-facts`: the text under «Qrup»      | openapi:35218; text Q652 (no P:line)         | built  | `TaskTypeFormDialog.tsx:141-145` (`setGroupError`, key `registry.catalog.tasks.form.waterFacts`); test A-1; live T GENERAL / CHEMICAL                                                                                                                                                                                                |
| FX5a-2  | The dialog stays open, nothing saved, the busy button comes back                                              | openapi:35218 «refused»                      | built  | `TaskTypeFormDialog.tsx:131-154` (`handleError` returns, no close); test A-1; live «dialogs: 1», «save enabled: true»                                                                                                                                                                                                                |
| FX5a-3  | Changing the group again clears the error (as the other field errors)                                         | app pattern `TaskTypeFormDialog.tsx:325-329` | built  | `TaskTypeFormDialog.tsx:325-329` (`setGroupError(undefined)` on change, `:327`); test A-1 (A-3 part); live T A-3                                                                                                                                                                                                                     |
| FX5a-4  | Moving into WATER stays free                                                                                  | openapi:35218 «moving into WATER is free»    | built  | no front check (grep); mock checks only out of WATER (`taskTypes.ts:590`); test A-5                                                                                                                                                                                                                                                  |
| FX5a-5  | Mock: PATCH refuses WATER → other while a COMPLETED / PARTIAL line of the type has water hours (DoD 5)        | openapi:35218                                | built  | `src/mocks/handlers/taskTypes.ts:96-101` (`hasWaterFacts`), `:588-592` (after `3.10.5-unit` `:585`), field `workGroup`; tests A-1 / A-2, A-4 / A-6, A-7                                                                                                                                                                              |
| FX5a-6  | Seed / test reach: a WATER type with a completed line carrying `waterHoursMilli`                              | DoD 5                                        | built  | the seed's WATER types are base rows (`3.10.5-system` first); the test and the live run add a user type and push one line (`typeWithLine`)                                                                                                                                                                                           |
| FX5a-7  | «Yeni istifadəçi» create refused 429 `3.2.5-mail-limit`: its own text, nothing created, the dialog stays open | openapi:24389; text Q653                     | built  | `UserFormDialog.tsx:94-95` (`handleError`, error toast); test A-9; live U A-9                                                                                                                                                                                                                                                        |
| FX5a-8  | «Reset linki göndər» refused 429 `3.2.5-mail-limit`: its own text                                             | openapi:25501; text Q653                     | built  | `UserFormDialog.tsx:313-314` (`actionErrorKey`); test A-10; live U A-10, U A-13                                                                                                                                                                                                                                                      |
| FX5a-9  | «Dəvəti yenidən göndər» refused 429 `3.2.5-mail-limit`: its own text                                          | openapi:25612; text Q653                     | built  | `UserFormDialog.tsx:313-314`; test A-11; live U A-11                                                                                                                                                                                                                                                                                 |
| FX5a-10 | Reset inside its link interval 429 `3.2.4-link-interval`: keeps the generic 429 text                          | openapi:25501                                | built  | `src/shared/api/errorMessage.ts:12`; test A-12 (answer stubbed: the mock has no reset interval, see Build result)                                                                                                                                                                                                                    |
| FX5a-11 | Resend inside the interval 429 (mock rule `3.2.4-9`): keeps the generic 429 text                              | openapi:25612                                | built  | `UserFormDialog.tsx:313-322`; `src/mocks/handlers/users.ts:480`; `contractBW8d4` D4-17                                                                                                                                                                                                                                               |
| FX5a-12 | Mock: an organisation mail counter, 100 per rolling 24 h over create / resend / reset (DoD 5)                 | openapi:24389, :25501, :25612                | built  | `src/mocks/db.ts` `ownerMails`; `src/mocks/handlers/users.ts:26-46` (`mailRefused`), `:366`, `:469`, `:482`; tests A-9, A-13, rolling window                                                                                                                                                                                         |
| FX5a-13 | 403 for a Sahib whose scope covers some farms only (scope of every farm, or a farm past its own)              | openapi:24389 (audit F-04)                   | n-a    | unreachable: only the Sahib reaches the users screen (gate FX5 live: menecer@, muhasib@, baxis@ redirected, `scripts/parity/gates/fx5/out/A-fx5a-1280-U.txt` «R») and a Sahib is organisation-wide (`UserFormDialog.tsx:78`), so no partial-scope caller reaches the create; a 403 would read the generic text (`errorMessage.ts:7`) |
| FX5a-14 | i18n: the two new texts in `az.json` and `en.json`, `npm run i18n:check`                                      | CLAUDE.md non-negotiable                     | built  | `az.json:473`, `:1178`, `en.json` same keys; `npm run i18n:check` «en: ok (4742 keys, parity with az)»                                                                                                                                                                                                                               |

## Behaviour table

| row  | input / action                                               | expected result                                                     | source line                    |
| ---- | ------------------------------------------------------------ | ------------------------------------------------------------------- | ------------------------------ |
| A-1  | WATER type with completed water work: group → «Adi iş», save | 422 water-facts; Q652 text under «Qrup»; dialog open; nothing saved | openapi:35218                  |
| A-2  | same, group → «Dərman-gübrə», save                           | same as A-1                                                         | openapi:35218                  |
| A-3  | after A-1, pick «Suvarma» again, save                        | error cleared on change; save is no change (no request or 200)      | TaskTypeFormDialog.tsx:325-329 |
| A-4  | WATER type with no completed work: group → «Adi iş»          | saved                                                               | openapi:35218                  |
| A-5  | GENERAL type → WATER                                         | saved (moving in is free)                                           | openapi:35218                  |
| A-6  | WATER type, only a pending line (not completed)              | saved                                                               | openapi:35218 «completed work» |
| A-7  | A-1 with the unit also changed (unit locked too)             | the backend's first rule decides; each text on its own field        | TaskTypeFormDialog.tsx:137-147 |
| A-8  | save double click                                            | one request (busy)                                                  | owner rule 2026-11-09          |
| A-9  | create a user at the cap                                     | 429 mail-limit; Q653 text; no account; dialog open; fields kept     | openapi:24389                  |
| A-10 | reset link at the cap                                        | Q653 text as an error toast; status unchanged                       | openapi:25501                  |
| A-11 | resend invite at the cap                                     | Q653 text as an error toast                                         | openapi:25612                  |
| A-12 | reset again inside its link interval                         | generic 429 «Çox sayda cəhd …»                                      | openapi:25501; az.json:43      |
| A-13 | create at 99 mails                                           | created, invite toast; the 100th counted                            | openapi:24389                  |
| A-14 | a 429 with no rule                                           | generic 429 text                                                    | errorMessage.ts:12             |
| A-15 | network failure on create                                    | `common.errors.network`                                             | errorMessage.ts:5              |

## Slice summary

- Built: 13 rows: the 2 mappings (water-facts under «Qrup», the mail limit's own text), the 2 mock rules, the 2 i18n
  texts, tests A-1 .. A-15. FX5a-3, FX5a-4, FX5a-10, FX5a-11 were built before the slice.
- n-a: FX5a-13 (no partial-scope caller reaches the users create, see its row).

## Not verified

- Whether the real backend checks water-facts before or after the unit rule when both break (A-7).
- The 403 of a partial-scope Sahib on create (FX5a-13): read from openapi only.
- Whether the backend counts a refused create (A-9) toward the 100 (openapi: «nothing written»).

## Build result

Built 2026-12-02 (slice FX5a). Rows: 13 built, 1 n-a (FX5a-13). Owner Q652 a, Q653 a built on their «Default».

- Tests: `src/test/fx5aErrorMappings.test.tsx`, 14 tests. Seen red first: 8 of 14 (A-1, A-1 / A-2 mock, A-8, A-9, A-13,
  rolling window, A-10, A-11); the 6 green from the start are rows already built (A-4 / A-6, A-5, A-7, A-12, A-14,
  A-15). After the code 14 / 14 green. The 17 test files that read the changed code (task types, users) 358 / 358 green.
- Live run `scripts/parity/fx5/fx5a-app.mjs` at 1280 and 390, outputs `scripts/parity/fx5/out/fx5a-app-1280.txt`,
  `fx5a-app-390.txt`, `fx5a-app-1280-T.txt` (the task step again after the create toast is gone). Every refusal is the
  page mock's own answer (`/v1>=400` lines: 422 `3.10.5-water-facts`, 429 `3.2.5-mail-limit`); the type's completed
  water line and the mail count are set through the page's own mock modules. Double click on «Yadda saxla» and «Əlavə
  et»: one request each. The group error sits inside the dialog at 390 (error 44..346 in dialog 20..370); no page
  overflow.
- Mock order (assumption, A-7): the unit rule answers before the water rule when both break; the mail cap is the last
  check before the write (a refused create counts no mail; only a sent mail counts). The real backend's order is not
  verified (see «Not verified»).
- Left as it was: the mock's resend interval answers rule `3.2.4-9` (FX5a-11), the contract's reset interval
  `3.2.4-link-interval` is not in the mock (FX5a-10 shows the generic 429 text either way; test A-12 stubs the answer).
- No new AN / BR: both rules are in the contract.
