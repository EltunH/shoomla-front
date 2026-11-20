# BW8 module slice brief (for the builder agent)

The standing brief for one BW8 sub-slice (a module moving from the hand-written Zod / MSW contract to the backend
contract, owner Q441 a, Q442 b). The session fills in `{SUB}` (e.g. `BW8c1`), `{sub}` (lower case) and `{DRAFT}` (the
module's draft in `docs/inventory/drafts/`).

Build sub-slice `{SUB}` in `c:\Users\user\Desktop\Shoomla Front`, branch `feat/finance-17i`. You are the only agent
editing `src/`.

Spec: `{DRAFT}` — read it in full; build ONLY the rows of sub-slice `{SUB}` (its behaviour table, its drift entries, its
mock and reader changes). Owner questions in `MORNING_QUESTIONS.md` that the draft cites have no answers unless an
answer is written: build on each «Tövsiyəm», and when your sub-slice used one, write «Built: <choice> ({SUB}, <date>)»
on that entry (leave «Cavab:» empty).

Read before coding: `api/openapi.json` (vendored backend contract, `api/SOURCE.md`), generated types
`src/shared/api/openapi.gen.ts` (`npm run api:gen` / `api:check`), helpers `src/shared/api/contract.ts` (`ApiSchemas`,
`ApiQuery`, `ApiBody`), `farmScopeQuery` (`src/shared/api/farmScope.ts`), the mock guard `src/mocks/contractGuard.ts`
and the drift ratchet `src/mocks/contractDrift.ts` (+ its test `src/test/apiContractBw8a.test.ts`). The finished BW8b
group (`docs/inventory/drafts/bw8b-registry-catalogues.md`, its «BW8bN built» paragraphs) set the patterns: response
shapes from the generated types (a thin Zod schema typed `z.ZodType<DTO>` may stay as the runtime check); bodies /
queries typed with `ApiBody` / `ApiQuery` so an undeclared key fails typecheck; `clientUuid` per open form
(`useClientUuid` / `useCreateWithUuid`); system rows carry `systemKey` and show labels from
`src/features/registry/systemLabels.ts`; stored texts other modules join on stay language-independent (data never
depends on the UI language); DELETE answers 200 with the row; a missing backend value shows «—» (owner Q455 note), never
a frontend formula; the mock answers the backend DTO shape. Backend code facts: a read-only clone of `w9` may be in the
session scratchpad (`zami/`); never open its `.env` / `.env.develop`.

Process, strictly:

1. Tests first in `src/test/contract{SUB}.test.tsx` from the behaviour table, run RED on the current code before any
   code change.
2. Drift «Verify» order: delete the sub-slice's drift entries first, see the guard refuse (existing tests fail on 422),
   then fix the code.
3. Re-run every existing test the draft lists as flipping; change a flipped test only to the same intent (list each in
   the report; a changed intent only when an owner answer changed the rule, cite it).
4. Full `npm run test` once and `npm run e2e` once before your last code commit; if code changes after e2e, run it again.
   An e2e failure: run it alone; if it fails alone, find the root cause (raising a timeout is not a fix).
5. Own live run: new script `scripts/parity/s3-bw/{sub}-app.mjs` (helpers `scripts/parity/proto.mjs`; the dev server is
   already on http://localhost:5173 via `npx vite` — never start another, never `npm run dev`) at 1280 and 390 over every
   screen the sub-slice touches and the other modules' readers of the same data: the texts the user saw before still
   show, request bodies equal the openapi key sets, no 4xx except intended refusals, no console error, no overflow;
   outputs under `scripts/parity/s3-bw/out/`.
6. Docs: mark the draft rows built (a «{SUB} built» paragraph with deviations), one line on the wiki module page.

Rules (repo `CLAUDE.md`): MSW test path `${env.apiBaseUrl}/v1/...`; never the same query key in two tests; every UI
string az + en (`npm run i18n:check`); logical Tailwind only; request buttons `useInFlight` + loading; bundle: if the
build goes over `bundle-budget.json` `totalGzipKB`, raise it in its OWN commit first with the reason. Commits:
Conventional Commits, pathspec only; never `git add -A` / stash / amend / reset / `--no-verify` / push. EOL-only modified
files in the working tree (`git diff` empty) are not yours. Pre-commit runs `verify:fast` + staged tests; do not run
`npm run verify` by hand. Multi-line patches via a script written with the Write tool, not a heredoc. End every commit
message with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

Report (final message): commits, tests (red count then green; full suite count; e2e), drift entries removed / re-tagged
(count, list), flipped tests and why, live-run results, bundle numbers, deviations, the next sub-slice's first concern.
