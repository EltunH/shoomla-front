---
type: overview
updated: 2026-12-24
tags: [overview, rules, workflow, owner]
---
# Working Rules

Every rule that applies when working on the Shoomla frontend, with its reason. Owner rules win over defaults; where two
rules conflict, the resolution is stated. Start at [[Start Here]]; decisions are in [[Decision Log]]; code-level
conventions in [[Code Conventions]]. Back to [[index]].

## 1. Communication with the owner

- **Reply in Azerbaijani**, every message. Code, comments, commits, repo docs, wiki pages and memory files in
  **English**. Standard technical terms stay in English (build, deploy, hook, frontmatter).
- **No emoji or decorative symbols** anywhere in replies: no emoticons, checkmarks, crosses, warning signs, stars,
  decorative arrows. Status as words: "done", "ok", "fixed", "failed". Normal punctuation, code backticks and markdown
  tables are fine.
- **Critical advisor, not agreeable assistant.** Analyse the owner's assumptions, point out weak spots, offer a better
  alternative openly with arguments. Lead with the main point; no preamble, no validation padding, no consolation.
- **Confidence tags** on claims: **[Əminəm]** (certain), **[Ehtimal]** (likely), **[Təxmin edirəm]** (guess);
  subjective opinions **[Subyektiv]**.
- **Critique always with reasons.** The owner welcomes critique at any time, but each critique must state the
  concrete failure it prevents and the better alternative (example the owner liked: "don't put server data in
  Zustand, because cache / loading / refetch logic gets duplicated"). Why: bare disagreement is useless to them.
- **State every non-obvious decision in one line with the reason**; if a request conflicts with the project rules,
  say so with reasons and propose the better way.

Sources: `C:\Users\user\.claude\CLAUDE.md` «No symbols», «Language», «Critical advisor mode»; memory
`C:\Users\user\.claude\projects\c--Users-user-Desktop-Shoomla-Front\memory\critique-with-reasons.md`;
`C:\Users\user\Desktop\Shoomla Front\SHOOMLA_FRONTEND_PROMPT.md` section 12.

## 2. Act, or ask

- **Act, don't ask** (standing authorization, global and repeated in `progress.md` for this repo): make taste and
  routine calls yourself - naming, formatting, defaults, approach, scope, refactors, installs of listed packages,
  config. Never open with a permission question, never end a turn waiting for one. Do the work, then report what
  changed in one or two lines. A question from the owner ("what should we do?") is a request for a recommendation
  **and** the action that follows.
- **Narrow exceptions - state the exact command and wait:** deleting or overwriting the owner's own files, source or
  database data; `git push --force`, `reset --hard`, history rewrites; production DB drops or migrations; publishing
  to a public repo or external service; anything that spends money; installing, enabling or removing skills,
  plugins, subagents or MCP servers (owner rule 2026-10-13: recommend first, install only after explicit approval).
- **Not exceptions, just do it:** uninstalling / reinstalling packages you installed, removing your own scratch files,
  reverting your own edit, cleaning build artifacts, anything one command restores.
- **When in doubt, stop and ask** (overrides act-don't-ask): missing facts or unclear intent are not taste calls. If
  something is unknown, unverifiable, or the request has more than one plausible meaning, ask one focused question
  with your best guess as the first option. Never fill the gap with a guess. When proceeding on non-trivial work,
  state the key assumptions in one or two lines first.
- **Contradictions between sources** (wiki vs prototype, brief vs backend): list the contradiction and ask the owner;
  do not pick silently. Existing contradictions and their answers: [[Open Questions]].
- **Never ask what the sources already answer** (owner 2026-10-29, «Bütün proyekti oxumamısan sən?»): before any
  owner question, check the prototype, specs, product wiki and backend vault; a backend-side gap is an API need, not a
  question. Verify a subagent's draft questions against their own cited sources before relaying. Ask the rest as
  plain-language choices, recommended option first.
- A harness permission dialog is the CLI's own gate, not a reason to ask again in text.
- **No approval between phases** (owner 2026-11-02: «bundan sonraki addıma məndən təsdiq istəmədən davam et»): finish a
  phase (verify, review, commit, ingest, push) and start the next one; report at a natural stop, never ask to go on.
- **Continuous mode until «dayan»** (owner 2026-10-30: «mən sənə dayan yazana qədər təsdiq gözləmədən növbəti işlərə
  keç»): after a phase is done (commit, wiki ingest, push, PR), start the next one from [[index]] «Resume here»
  without asking. Owner questions that come up go to `MORNING_QUESTIONS.md` with the recommended default applied, as
  in unattended mode; the narrow exceptions above (force-push, deleting the owner's files, spending money, installing
  skills / plugins / MCP servers) still wait for the owner. «dayan» ends the mode.

Sources: `C:\Users\user\.claude\CLAUDE.md` «Standing authorization», «When in doubt, stop and ask»;
`progress.md` «RESUME HERE» last bullet ("act without asking"); `SHOOMLA_FRONTEND_PROMPT.md` section 0.1.

## 3. Unattended mode

When a session starts with "UNATTENDED MODE" the owner is away; this overrides every "ask me" rule:

- Do not ask. Write each question to `MORNING_QUESTIONS.md` (question, why it matters, default chosen, what changes
  if answered differently, affected files) and continue with the default. Default rule: the recommended option in
  the brief; otherwise the most reversible option; otherwise the one that keeps the change smallest.
- No `openapi.json` -> build against the Zod + MSW contract. Hosting unknown -> local git, no remote, no push.
- Truly blocked work -> "Blocked" section of `MORNING_QUESTIONS.md`, skip to the next independent task. Never idle
  while unblocked work remains.
- Never while unattended (log as a question instead): delete or overwrite files not created this session; push,
  force-push, history rewrite; publish or upload anything; spend money; install skills / plugins / MCP servers; edit
  the product wiki or the design export. Installing the npm packages of the stack table is allowed.
- Commit locally after every green phase; update `progress.md` and the wiki at each checkpoint.
- A failing check: at most 3 different fix attempts per problem, then record the exact error in
  `MORNING_QUESTIONS.md`, revert that part to the last green commit, continue elsewhere.
- Stop only when every unblocked phase in `task_plan.md` is done; then write a morning report at the top of
  `MORNING_QUESTIONS.md` (done with verify output, blocked, questions by priority). In the morning give that report
  and the questions one by one, in Azerbaijani.

Source: `SHOOMLA_FRONTEND_PROMPT.md` section 11.

## 4. Product non-negotiables

- **MVP is orchard / planting (bağ / əkin) only.** Cold storage, sorting, post-harvest logistics are never built.
- **The backend calculates everything** - cost price (maya dəyəri), cash position, balances, stock states, rules
  R-01..R-36, totals, aggregates, alert lists. The frontend only displays and formats (number / date / AZN formatting
  from integer qepik, sorting returned rows). A prototype JS calculation (footer totals, KPI cards, quantity x price)
  is never ported: it becomes an entry in `docs/API_NEEDS.md` and the owner is told. Why: one source of truth for
  money and rules; web and mobile clients cannot disagree ([[ADR Index]] 0002).
- **Build every prototype feature; every figure from the backend** (owner 2026-10-27: «əsas prototipdir amma bütün
  hesablamalar backend-də aparılacaq» - "the prototype is the main reference, but all calculations happen in the
  backend"). Do not cut a prototype feature because the backend lacks it: add an API need, mock it in MSW, mark the
  Zod names `(inferred)`. A live figure the prototype computes while typing (wage totals, «≈» share, running sums)
  comes from a backend endpoint - an existing one or a new preview endpoint mocked in MSW - never a frontend formula.
  Why: the field-work spec had proposed dropping live sums; the owner wanted the features kept.
- **Zod checks input shape only** (required, format, length, ranges). Business validation is the backend's; its 422
  `rule` / `field` is shown on the matching field.
- **CSV import / export**: the file goes to and comes from the backend. The frontend does not parse or build CSV.
- **Roles in the UI are UX only**; the backend enforces permissions.
- **API shapes** live in each feature's `schemas.ts` (Zod) until `openapi.json` exists; then codegen
  (openapi-typescript) replaces them. Never hand-write types a spec already has.
- **UI follows the prototype; the data layer follows the backend contract.** Every field or endpoint the prototype
  needs but the backend lacks goes to `docs/API_NEEDS.md` (with the gap-report reference), mocked in MSW and clearly
  marked (`NOT IN BACKEND YET` + AN id), never faked silently. Build modules where backend and prototype agree first.
- **Every UI string in both `az.json` and `en.json`**; run `npm run i18n:check`. Never touch one locale only.
- **Prototype-only tooling is not a feature**: no device-preview toggle, no demo-data controls.
- **Configurable terminology**: tenant level names (Kvartal / Parsel, Seksiya / Blok) come from farm settings through
  `useTerm()`, never from locale files or hardcoded.

Sources: `SHOOMLA_FRONTEND_PROMPT.md` sections 0.1-0.4, 1; repo `CLAUDE.md` «Non-negotiables»;
memory `prototype-features-backend-math.md`; `CONTRIBUTING.md` «Before you write code», «i18n».

## 5. Visual parity (owner rule 2026-10-27)

- **Every screen must look exactly like the rendered prototype** `agri FMS.dc.html` - modals, drawers, spacing,
  button order, texts. «hazır şablon ola ola özbaşına dizayn dəyişmə» ("with a ready template, don't change the
  design on your own"). Never design from text specs. Why: on 2026-10-27 the owner caught screens built from
  agent-written specs (registry modal 420px with right-aligned buttons vs the prototype's 880px with left buttons,
  invented subtitles, an extra "remember me").
- **Elements with no backend data** are shown disabled with a «tezliklə» (coming soon) hint ([[ComingSoon]], owner
  answer Q17). Every remaining difference goes to repo `docs/design/VISUAL_DIFF.md` with its reason.
- **Typography first**: the prototype renders Inter with `line-height: normal` and content-box buttons; a font or
  line-height mismatch shifts every measurement (root cause found 2026-10-27, fixed in 419fd19).
- **Pointer cursor** (owner 2026-10-28): every clickable control shows `cursor: pointer`, disabled ones
  `not-allowed`, handled globally in `src/app/styles.css` `@layer base` (commit 28198ef). New custom clickable
  elements (div / span with `onClick`) need `role="button"` or `cursor-pointer`. This overrides parity for selects.
  Why: the owner noticed buttons and selects showed the default arrow (Tailwind v4 preflight dropped the pointer).
- Each module uses the container its prototype screen uses (modal or drawer) - Q4.
- **Behaviour too, not only looks** (owner 2026-10-29, angry: «bunu sənə kim dedi? özbaşına heç nə dəyişmə»): never
  swap a prototype control for a simpler one (a native select for its search picker [[SearchSelect]]), never drop its
  add rows, its grey-until-complete save or shown values like «0 ₼», and never justify a swap with a repo precedent
  that was itself a deviation. Only an owner answer or the backend-math rule changes a prototype behaviour; anything
  else is built as the prototype does, or asked first.
- **The prototype wins** (owner 2026-10-30: «prototip necədirsə proqram elə olmalıdır»): over older backend docs and
  specs too; a backend doc that forbids what the prototype shows is an API need, not a reason to change the screen.
  Before citing a ban, read the product `Decisions.md` for a newer owner decision. Why: the Gəlir maya note was cut
  on the strength of a backend note that a 19.10 owner decision had already overtaken.
- **Confirm every cancel / delete / undo / deactivate / restore** (owner 2026-10-29: «ümumiyyətlə ləğv, silmək, geri
  al falan təsdiqlə olmalıdır»): an action that changes saved data that way opens the shared [[ConfirmDialog]] first
  (`tone="primary"` with its own icon for restore-type actions), even where the prototype does it in one click (PHI
  «Geri al», P:15130). The dialog cannot be dismissed while its request runs. Activating or creating needs no
  confirm; unsaved form edits (removing a form row, «Hesablanana qaytar») are not covered. Tests cover both cancel (no
  request sent) and confirm. Applied 2026-10-29 to PHI «Geri al», archive «Geri qaytar», party deactivation; cancel,
  delete, archive and season close / reopen already had a modal.

Sources: memory `prototype-visual-parity.md` (incl. 2026-10-29 control rule), `pointer-cursor.md`, `confirm-destructive-actions.md`; `progress.md` «RESUME HERE»; [[Visual Parity]].

### Measuring method (how to compare)

1. Serve the export read-only:
   `python -I -m http.server 8090 --bind 127.0.0.1 --directory "C:/Users/user/Desktop/Layihə analizi və hesabat"`.
   (On this machine the interpreter is `python`; `python3` is a Microsoft Store stub.)
2. Open `http://127.0.0.1:8090/agri%20FMS.dc.html` in Playwright; the login button is prefilled.
3. Run the app (`npx vite`, port 5173, demo data) and compare side by side at **1280px and 390px**. Read sizes with
   `browser_evaluate` computed styles and grep the prototype's own markup / CSS.
4. Measure text-node rects with `Range.getBoundingClientRect` in both tabs.
5. **Reload the app tab before measuring**: MSW's service worker dies in a background Playwright tab, and requests
   then fail with `ERR_CONNECTION_REFUSED`.
6. **Do not use the claude.ai design link** - it freezes the browser tab. The local export (2026-10-26) is the source.
7. If the Playwright MCP browser is locked by another session, run a small `@playwright/test` `chromium` script from
   the repo root (screenshots + computed styles); this was used for field work 14c.
8. Prototype on a phone: open it directly at 390px and use the `panel-left` button for the nav. **Do not resize a
   running prototype page** - it crashes (`removeChild` error).

Sources: `progress.md` «RESUME HERE» (opening paragraph, items 2 and 5); memory `prototype-visual-parity.md`;
`C:\Users\user\.claude\CLAUDE.md` «Environment facts».

## 6. Verification and grounded claims

- **Verify before claiming success**: run the actual build / test / command and show its output; report failures
  faithfully. Turn each task into a checkable criterion first ("fix bug" -> a test reproduces it, then passes).
- **Commit only through the hook** (`verify:fast` + staged tests; the pre-push hook runs the full `npm run verify` + e2e for a push with code, ADR 0008; a phase ends with a full local `npm run verify`); run `npm run e2e` for UI
  flows. Conventional Commits. Keep the harness `Co-Authored-By: Claude ...` trailer on commits.
- **No fabrication**: never invent function names, paths, APIs, config keys, flags, versions, numbers or sources;
  confirm each in code, docs or a tool result, otherwise say "not verified". Check package versions with
  `npm view <pkg> version`, never from memory.
- **Grounded progress claims**: audit each progress claim against a tool result from the session.
- **Search first** when the answer depends on current information (library APIs, versions). Research fallback when
  WebFetch / WebSearch fail: propose Firecrawl in one line; it is not installed and needs explicit approval.
- Before claiming a long task done, verify every phase from the files and build / test output, not from memory.

Sources: `C:\Users\user\.claude\CLAUDE.md` «Working discipline», «Frontier-behavior rules», «Skill arbitration»;
repo `CLAUDE.md` «Non-negotiables»; `SHOOMLA_FRONTEND_PROMPT.md` section 0.6.

### 6a. Phase guards (owner 2026-11-03)

Why: the audit of 2026-11-03 (`docs/AUDIT_2026-11-03.md`) found 241 differences from the prototype, 226 already in the
version the code was built from. The rules above existed and were broken (features cut silently or as «tezliklə»
without an owner answer, prototype lines misread, «matches» and «no demo lots» written unchecked). So the checks are
now enforced, not only written:

- **Inventory before code**: `docs/process/INVENTORY.md`. Every prototype element of the phase's screens, from the live
  prototype with the owner's data (`scripts/parity/proto.mjs`, env `SHOOMLA_OWNER_DATA`), each ending `built` /
  `coming-soon` / `api-need` / `deferred` (owner Q) / `n-a`. No status for «skipped»: ask the owner.
- **Parity gate**: `docs/process/PARITY_GATE.md`. A fresh agent without the builder's summary checks inventory and app
  live at 1280 / 390 and writes `docs/inventory/gates/<name>.md`; only `Result: pass` completes the inventory.
- **Round limit** (owner 2026-11-04, after 10 rounds on the kvartal wizard): the builder runs the edge set (empty, 0,
  half-filled, invalid, hover, disabled, double click, Escape / outside click) itself before round 1; at most two
  rounds (full pass, then re-check); what round 2 leaves open the builder fixes with a test and lists in
  `<name>.closeout.md` (`Result: closed`, accepted by the guard). Owner questions once per phase, only those no
  answer in `docs/OWNER_QUESTIONS_2026-11-03.md` covers. Drafts of later phases in `docs/inventory/drafts/`.
- **Enforced**: `npm run guards` (in `verify`) fails on a draft inventory, a missing / failing gate, a row without a
  valid reference, or a new `<ComingSoon` without an AN-n / Q-n comment (16 older uses are in a shrinking baseline in
  `scripts/check-coming-soon.mjs`). The husky pre-commit runs `npm run verify:fast` (guards included) for any commit that stages code.
- **Claims**: never state what the prototype has or lacks without opening it in that state; cite P:line and the
  measurement, or write «not verified».
- **E2E before the gate** (2026-11-08): `npm run verify` does not run Playwright; three specs went stale unseen for a
  day. A green `npm run e2e` comes before gate round 1; round 2 relies on the slice's pre-push e2e (owner 2026-11-11).
- **Slice run order** (owner 2026-11-11, after B11d1 took 3 h 17 min; replaces «e2e before every gate round» of 2026-11-08): (1) no manual `npm run verify` before a commit: the hooks run it (pre-commit `verify:fast` + staged tests, pre-push the full `verify` + `e2e`); run only the slice's own test files by hand; (2) one push per slice: build, round 1 fixes and closeout are commits, pushed once at the end (the pre-push hook is the full verify + e2e of the slice), then the wiki ingest as a docs-only push; `npm run e2e` by hand once, before gate round 1; (3) while a gate agent runs, do the work that does not touch `src/`: wiki ingest draft, `progress.md`, the next slice's inventory draft and prototype live run; (4) the round 2 brief names only the round 1 fixes and the controls that read the changed data or helper (PARITY_GATE «Round limit» 2).
- **Request buttons** (owner 2026-11-09): every button that sends a request (add, save, edit, delete, pay, void,
  approve, complete …) disables at the click, shows a spinner inside (same size, label kept) and re-enables after the
  answer, success or error. The disabled look alone is not a guard (React renders after a fast second click): a
  synchronous in-flight flag is. A time window (400 ms) is not a guard either (double submit found 2026-11-09).
  How: [[useInFlight]] (built 2026-11-09, S4); while the request runs nothing leaves the dialog (Q74 a).

Sources: owner chat 2026-11-03 (options 1 + 2 + 3 + 4 + 5 and the commit hook approved); repo `CLAUDE.md` «Definition
of done for a phase»; memory `verify-prototype-live.md`.

### 6b. Group run order and the 50 % context rule (owner 2026-11-14)

Source: repo `CLAUDE.md` «Group run order», «Context at about 50 %»; `docs/process/PARITY_GATE.md` point 8.

- Why: the owner asked to build without stops and test at the end. Measured in the B14b session: one gate round took
  about 20 minutes (19 and 21), the slice's 22 tests 93 seconds, the e2e run 1.6 minutes. So the tests are not the
  cost; the gate per slice and the wait for approval between slices are. Testing only at the end was rejected: the
  audit of 2026-11-03 (241 differences) and the five gate rounds of A3-PL came from late checks.
- The trial (group B14d + B15a .. B15d): inventories and prototype runs of the whole group first; one question file
  `docs/questions/<group>.md` (context, prototype fact, choices, default, «Cavab:») that the owner answers once; then
  the slices one after another with their own red-first tests, live run and commit, no approval in between; one gate
  for the group (two rounds at most), one e2e, one push, one ingest, one report. The builder measures the gate time.
  More than two rounds for a group gate: back to a gate per slice.
- Context at about 50 %: never stop mid-step; reach the nearest clean point (nothing half-fixed, nothing
  uncommitted, no gate running), sync (commits, push, `progress.md`, this vault's «Resume here») and hand over the
  next session's prompt. There is no exact gauge: judged at each slice boundary, early when in doubt.

## 7. Planning and knowledge

- **Plan long tasks on disk**: `task_plan.md` (phases with `Status: pending | in_progress | complete`), `findings.md`
  (decisions), `progress.md` (results, «RESUME HERE»), `MORNING_QUESTIONS.md` (owner questions). Re-read the plan
  before each major step.
- **Canonical memory** is this wiki plus the planning files; ignore skill-local stores (gstack learn,
  context-save / restore).
- **Wiki ingest is part of done** (see [[Start Here]] «End-of-phase routine»); «Resume here» in [[index]] always names
  the next step. When a source changes, the wiki page is updated in the same session.
- **Record launch recipes**: commands that were not documented go into the repo `CLAUDE.md`.
- At session start check memory and this wiki; write durable learnings back (update, do not duplicate; delete notes
  proven wrong).

Sources: `C:\Users\user\.claude\CLAUDE.md` «Working discipline», «Skill arbitration»; repo `CLAUDE.md` «Planning
files»; vault `CLAUDE.md` «Conventions», «Operations».

## 8. Reviews, skills and subagents

- **`/code-review` at effort high on every multi-file change before committing, and fix its findings** (owner
  working rule, `progress.md`). Each phase records "N findings, M fixed, K kept" with the reason for every kept one.
  Review severity is written as word tags `bug / risk / nit / q`, never emoji or coloured circles.
- **Use installed skills proactively** (standing approval 2026-10-27: «yeni sessiyaya keçəndə də bu skillərdən
  istifadə edə bilərsən» - "you may use these skills in new sessions too"): `code-review` on large diffs,
  `design-review` / `qa` after visual work, decision skills when the topic fits. Why: in the 2026-10-27 session no
  skill was invoked although shared components (Field, Modal, PageHeader) changed in a big diff.
- **Process skills are opt-in** (superpowers brainstorming / TDD / writing-plans): only when the owner invokes them
  or for genuinely multi-file feature work; never gate single-file edits, CSS tweaks, config changes or quick fixes.
- Review routing: working-diff review = built-in `/code-review`; `/review` is for GitHub PRs only.
- Kept review findings (owner 2026-11-02, asked why 2 of 10 stayed): keep one only with a verified reason (a
  prototype line, a source page); an unverified reason does not count, and a cheap fix of a real risk is made.
- **Subagents deliberately**: delegate fan-out work (many files, parallel searches); work directly for single-file
  or sequential edits. **Do independent work while a subagent runs** instead of waiting (owner working rule).
- No skill, plugin or hook may inject into `CLAUDE.md` / `AGENTS.md` on its own; Claude's own edits to these files are
  covered by the standing authorization.

Sources: `progress.md` «RESUME HERE» last bullet; memory `use-installed-skills.md`; `C:\Users\user\.claude\CLAUDE.md`
«Skill arbitration», «Use subagents deliberately».

## 9. Code volume and change discipline

Walk this ladder before writing code; stop at the first rung that solves it:

1. Does it need to exist? (YAGNI - not asked for and nothing breaks without it: do not build it.)
2. Already in this codebase? Search `src/shared` and the feature first; reuse or extend.
3. Standard library / language built-in?
4. Native platform feature? (CSS over JS, HTML validation over a validator.)
5. Already-installed dependency? A new dependency needs a stated reason; no second UI kit or icon set.
6. One line?
7. Only then the minimum code that works.

- No unrequested abstraction: no config layer, plugin system, interface for one implementation, or forwarding
  wrapper. Duplicate twice, extract on the third occurrence (repo rule: "duplicate once is fine; extract on the third
  occurrence").
- Deletion counts as work: code your change made dead is removed in the same edit; pre-existing dead code is
  mentioned in one line, not deleted.
- Surgical changes: every changed line traces to the request; match the file's style; edit only the asked-for
  section of docs and config.
- Fix root causes, not symptoms; no error handling for impossible cases.
- Never lazy about trust-boundary validation, auth checks, error and data-loss handling, security, accessibility,
  i18n parity.
- Report what you skipped in one line (example from 15d: «Plan qədər» skipped because the prototype shows it only for
  legacy lines, with the prototype line cited).
- No empty folders and no "for later" code; `shared/` only for things two or more features use.

Sources: `C:\Users\user\.claude\CLAUDE.md` «Code volume discipline»; `CONTRIBUTING.md` «Before you write code»,
«Structure»; `progress.md` 15d.

## 10. Team code rules (summary)

Full detail with examples in [[Code Conventions]]; condensed here so the rules travel with this page.

- Feature folders `api/`, `components/`, `hooks/`, `store/` (only if needed), `schemas.ts`, `types.ts`, `index.ts`
  (the only file others import). Import direction `app -> pages -> features -> shared`, alias `@/`, enforced by ESLint
  boundaries. Reference implementation: `src/features/registry`.
- TypeScript strict, no `any`, no `!`, `as` only at a proven boundary with a WHY comment; status values as unions.
- Components render; fetching and side effects live in hooks; soft limit ~150 lines per component file; early
  returns; no nested ternaries in JSX; routes in `shared/config/routes.ts`.
- Server data only in TanStack Query (key factories, farm id in the key, mutations invalidate). Zustand only for
  global client state, read with selectors, `persist` only for preferences and never tokens. URL search params for
  filters, search, tabs, paging.
- Every data view has loading (`ListSkeleton`), error (`ErrorState`) and empty (`EmptyState`) states. No silent
  `catch {}`; no `dangerouslySetInnerHTML`.
- Styling with Tailwind theme tokens from `src/app/styles.css`; no raw hex in components; Radix only through
  `shared/ui`; lucide-react icons only.
- Domain identifiers in English, one fixed term per Azerbaijani concept (`docs/GLOSSARY.md`, [[Glossary]]);
  Azerbaijani text only in locale files. Numbers, money, dates via `shared/lib/format.ts`.
- Accessibility: semantic elements, every input labelled through `Field`, keyboard reachable, visible focus, icon
  buttons with `label`, decorative icons `aria-hidden`.
- Tests through the UI with RTL + MSW (`src/test/renderApp.tsx`): list renders, create, backend validation error on
  its field, permission-hidden actions; key flows in Playwright (`e2e/`).
- Git: branches `feat/` `fix/` `chore/`, Conventional Commits, PRs under ~400 changed lines with screenshots for UI;
  pre-commit runs lint-staged + typecheck. Architecture decisions as ADRs in `docs/adr/` (context, decision, why).

Sources: `C:\Users\user\Desktop\Shoomla Front\CONTRIBUTING.md`; `SHOOMLA_FRONTEND_PROMPT.md` sections 1-9.

## 11. Machine and environment

- Windows. Use `python`, not `python3` (the latter is a Microsoft Store stub).
- The owner dislikes console windows popping up: prefer the dedicated Read / Write / Edit / Glob / Grep tools over
  shell for file work, batch shell steps into one call, run long-lived processes (dev server, watchers) in the
  background.
- `npm run dev` (real backend, 5180) and `npm run dev:mock` (demo, 5173) open Chrome (`vite --open`, owner choice 2026-10-28); Playwright starts `npx vite`, so tests open
  nothing.
- Remote since 2026-10-29: one private repo `EltunH/shoomla-front` holds code, `wiki/` and `sources/` (Q5 superseded).
- **Cloud sessions (claude.ai/code, owner works from home with the PC off):** the owner's `~/.claude/CLAUDE.md` and
  Claude's memory files are NOT there; this page carries those rules - follow it as if they were loaded. Linux VM:
  `python3` exists there; no console-window concern. A cloud session works on its own branch: commit there, push,
  then open a PR to `main` (the owner merges, or asks Claude to). The default network level blocks unpkg.com
  (prototype icons) and the Playwright browser download, so parity measuring and e2e need the environment's network
  set to Custom with those hosts, else they wait for the local machine.
- **Right the first time (owner 2026-11-04, binding in every session):** small slices (~15-20 rows); for every
  interactive row a behaviour table «input → prototype result → P:line» read from the prototype source and confirmed
  live; tests from it seen red before the code; own live run of the table with `scripts/parity/` before the gate; a
  gate fix only with its red/green test and a re-run of that control; no chained gate rounds. Repo `CLAUDE.md` DoD 0,
  `docs/process/INVENTORY.md` «Behaviour table and tests first». Reason: A3-PL took five gate rounds.
- **Two rounds, all bugs (owner 2026-11-05, «qətiyyən unutmasın»):** «mənə 6 raund gate lazım deyil, maks 2 raundda
  bütün buglar tapılıb həll olmalıdır». Round 1 finds everything, round 2 only confirms. Before round 1 every
  prototype element of the slice has an inventory row; after each fix every control that reads the changed data is
  re-checked. «Hər şeyi vermişəm: prototip, kod, dizayn, data»: no error is excused by missing input. Reason: A3-PLL
  round 1 had 7 rows I had not inventoried and round 2 two bugs my own fix caused in other controls.
- **RTL-ready (owner 2026-11-04):** the app will also be sold to Arabic-speaking markets. Layout uses logical
  Tailwind utilities only (`ms/me`, `ps/pe`, `start-/end-`, `border-s/e`, `rounded-s/e`, `text-start/end`); a physical
  one only behind `rtl:` / `ltr:` as the fix itself. `scripts/check-rtl.mjs` in `npm run guards` enforces it.
  `<html dir>` comes from `i18n.dir()`; shadows and slide-ins flip via `--flip`, lucide arrows/chevrons mirror via
  one CSS rule, a `rotate-90` disclosure chevron also gets `rtl:-rotate-90`.

Sources: `C:\Users\user\.claude\CLAUDE.md` «Environment facts», «Minimize visible terminal windows»; `progress.md`
15c notes; `MORNING_QUESTIONS.md` Q5.

## Prototype logic map (owner 2026-11-05)

Owner: «hər dəfə eyni kodu oxumamalısan, bir xəritəsini çıxarmalısan, amma tam dəqiq və ətraflı formada; hər dəfə
sadəcə onu oxumaq sənə kifayət etməlidir». Why: A3-PD D2 spent 17 of 111 minutes re-reading prototype JS that D1 had
already read; the product wiki (`sources/wiki`) has no line-level logic.

- Before building a prototype screen, write its map once in `wiki/prototype/<Screen> Logic.md`: every state field and
  default, every handler and its exact effect, every derived value with its formula and edge cases (empty, 0,
  reversed, decimal, out of range, section, edit, each role), every text verbatim, every style value, every show
  condition, each with its P:line. Later slices read only the map and write the behaviour table from it.
- The live prototype check stays (no claim without opening it); the map replaces only re-reading the code.
- After a new owner export, re-check the map's P:lines.
- Owner 2026-11-06 («ümumiyyətlə hamısını elə edək, əkmələrdən sonrakı modullarda da xəritənin hamısını yazıb sonra
  işə keçək»): every map first, then the building. Before any further slice, write the maps of every remaining
  screen of the built modules (repo `task_plan.md` Phase M), commit each, and only then go back to the slices.
  Why: a slice should never stop to read prototype code; risk accepted: maps written before an owner re-export need
  their P:lines re-checked.

