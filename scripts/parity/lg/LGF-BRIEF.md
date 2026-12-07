# Brief: group LGF, Audit follow-ups (one builder, four small slices)

Group LGF (`task_plan.md` «Phase LGF»): the frontend changes backend document 2 (`docs/backend/DOC2-2026-12.md`,
«Open points» and items BR-119, BR-121, BR-123, BR-124, BR-125) assumes, and the LG gate round 2 nits R2-1 .. R2-4
(`docs/inventory/gates/lg-group.md` «Round 2»). The Audit screen is built (LG1 .. LG4); read `wiki/modules/Audit.md`,
`src/features/audit/`, `src/mocks/audit.ts`, `src/mocks/handlers/audit.ts`, `src/mocks/journal.ts` first.

## Order and slices

1. Inventory first: one file `docs/inventory/drafts/lgf-audit-followups.md` (format `docs/process/INVENTORY.md`), a
   row per change below with its source (DOC2 item + line, gate finding, backend file:line), a behaviour table
   (input → expected → source) and «Tests to write first». No new prototype elements: where a row touches what the
   user sees, cite the map `wiki/prototype/Audit Logic.md` P:line and keep the LG measurements.
2. LGF1 search words → codes: the app expands typed words into `qModule` / `qOperation` / `qFrom` / `qTo` next to `q`
   exactly as DOC2 BR-123 now asks (keys, match rules from `labels.ts`, folding, partial dates). On the real backend
   these keys are refused today (`forbidNonWhitelisted`): they go out only once the backend has them — decide with the
   pattern the app already uses for pending keys (`src/mocks/contractDrift.ts`, LG2 `sort` / Q682 a): if the search would
   turn every read into a 422 on today's backend, send the new keys only to the mock and file nothing new; state the
   choice in the inventory with its reason. Mock follows BR-123.
3. LGF2 finance kind words for the `finance:<kind>` codes (BR-121), the field catalogue read (BR-125, mock only until the
   backend has it, raw code fallback stays), money diff parts and `lines[].amount` masked in the mock `/audit` for
   readers without money read (DOC2 BR-125 / document 1 «Fields hidden without money read»).
4. LGF3 «10 000+» on the count when `totalAllCapped` / the file preview's `rowCountCapped`, the over-cap 422 of the file
   with its toast, «+» after `totalAll` (BR-119, BR-124; mock follows the proposals).
5. LGF4 gate nits: R2-1 the mock attendance seed stamps today's approvals at `${today}T09:00Z`
   (`src/mocks/attendance.ts:80`): stamp no later than now (find every reader of that seed first); R2-2 mock `readableBy`
   follows `audit-reader.helper.ts` for `settings:farm` (every role) and `report` (Manager too); R2-3 `party_deleted`
   carries the old values in its diff and the derived create row stays after a delete (as the backend keeps it); R2-4
   the change line leaves out empty fields of a create, like the detail (`change.ts:96`).

Every UI string az + en (`npm run i18n:check`). Every request button: `useInFlight` + disabled + spinner.

## Tests and checks

As `scripts/parity/lg/BUILD-BRIEF.md` «Tests and checks»: tests from the inventory seen red first
(`src/test/lgf*.test.tsx`, red output saved to `scripts/parity/lg/out/lgf-red.txt`); own live run
`scripts/parity/lg/lgf-app.mjs` at 1280 and 390 on the mock (roles: Sahib, Menecer, Mühasib, Baxış, a reader without
money) and the real backend (one login, in-app navigation only, no sortable head click, no writes); full `npx vitest run`
once at the end (`scripts/parity/lg/out/lgf-full-vitest.txt`; you changed shared mocks). Re-measure every control that
reads changed data.

## Finish

Inventory row endings with evidence; `task_plan.md` Phase LGF lines `Status: built 2026-12-04, group gate pending
(<hashes>)`; DOC2 «Open points»: mark the frontend items built (one line each, cite the commit). Commits:
`feat(audit): LGF<n> …` / `fix(mocks): …`; budget only in its own `chore(budget): …` commit (current app 749.7, mock
327.1 KB). Rules exactly as BUILD-BRIEF.md «Finish» (pathspec commits, no heredoc / `python -c` / `node -e` / `sed -i` /
`printf >>` / Set-Content, never stage PARITY_GATE.md / progress.md / MORNING_QUESTIONS.md / EOL-only files, never
`--no-verify`, no push, never kill by name). Stop well before ~150 tool calls; commit a clean state and hand back what
remains.

## Hand back (short)

Commits; per slice rows built / api-need; tests (count, red seen); live result mock + real; full vitest; new AN / BR;
new questions (unnumbered, with default); your own mistakes.
