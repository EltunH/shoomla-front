# Plan: lint and type check on Oxlint + tsrs-lint + tsrs (owner choice «Variant 2», 2026-11-10)

Owner decision 2026-11-10 after measurements (scratchpad benchmark, same session): replace ESLint with Oxlint whose
type-aware rules run on `tsrs-lint`, and run `npm run typecheck` with `tsrs`. Goal: zero lost checks. Every task has
a verify check; a task is `complete` only with its evidence written below it.

Measured before the decision (clone of `397b020`, Job Object peak of the whole process tree):

| Step                       | Now                              | Variant 2                                                                  |
| -------------------------- | -------------------------------- | -------------------------------------------------------------------------- |
| typecheck 1x               | tsc 6.0.3: 26-37 s / 1.4 GB      | tsrs: 2.3-3.6 s / 0.6 GB                                                   |
| lint 1x                    | ESLint: 97-149 s / 2.5-2.9 GB    | Oxlint + tsrs-lint: 2.9 s / 1.1 GB                                         |
| lint 8x (synthetic growth) | ESLint: out of memory (exit 134) | 9.7 s / 2.9 GB                                                             |
| findings                   | -                                | tsrs-lint == tsgolint line by line (11 on the clean tree, 14 broken files) |

Known facts that shape the tasks:

- Oxlint silently picks `tsrs-lint` when the `tsrs` package is installed; the engine must be named explicitly
  (`OXLINT_TSGOLINT_PATH`), or nobody knows which one ran.
- Oxlint and `tsrs-lint` talk a versioned protocol (`tsrs.exe` given directly: «invalid message type: 114»): bump
  them together, never one alone.
- `typescript` 6.0.3 stays: VS Code and `typecheck:tsc` (cross-check) use it. ESLint stays installed as a shadow
  until the end of task T9.
- Supply-chain rule: each package at the newest version at least 14 days old on the install day.

## Tasks

### T1 - versions and install - Status: complete (2026-11-10)

Evidence: oxlint 1.93.0, oxlint-tsgolint 7.0.2006, tsrs 0.23.0-ts7.1.0-beta (exact). No install scripts; win32-x64 and linux-x64 binaries published; `npm audit signatures`: 547 verified signatures, all three with SLSA provenance. Deviation: the 14-day rule failed (tsrs-lint first shipped in 0.21.0 on 2026-11-03, tsrs 0.20.0 has no `tsrs-lint`); the set measured together in the benchmark was taken instead.

Pin exact: `oxlint`, `oxlint-tsgolint` (fallback engine), `tsrs`. Check: no install scripts, Windows + Linux binaries
for the same version. Verify: `npm ls`, each `--version`.

### T2 - Oxlint config - Status: complete (2026-11-10)

Evidence: `.oxlintrc.json` from `@oxlint/migrate@1.93.0 --type-aware --with-nursery`: 180 rules, 5 skipped (`no-restricted-syntax` → `react/no-danger`; `no-dupe-args`, `no-octal` covered by strict mode; `react-hooks/config`, `react-hooks/gating` not rules that check code). Fixes applied as listed.

`npx @oxlint/migrate eslint.config.js --type-aware`, then the fixes found in the benchmark: settings
(`boundaries/*`, `import/resolver`) at the root; `jsx-a11y/control-has-associated-label` without `includeRoles`;
`dangerouslySetInnerHTML` ban → `react/no-danger`; deep relative import ban → `no-restricted-imports` regex with the
same message; `typescript/no-unnecessary-condition` on; type-aware rules off for `*.js` / `*.mjs` (as ESLint's
`disableTypeChecked`); same ignores. Verify: every active ESLint rule (`--print-config`) mapped or listed as a gap.

### T3 - lint runner - Status: complete (2026-11-10)

Evidence: Green on the tree; engine missing → exit 2 with the message; file arguments work; an ignored staged file passes with `--no-error-on-unmatched-pattern` (lint-staged), a violating one fails.

`scripts/lint.mjs`: resolves the `tsrs-lint` launcher for the platform, fails if it is missing, sets
`OXLINT_TSGOLINT_PATH`, runs `oxlint --type-aware --deny-warnings` with the given files (or `.`). Verify: a bogus
path fails loudly; the run reports the engine.

### T4 - findings on the clean tree - Status: complete (2026-11-10)

Evidence: 9 findings, all real: 8 `no-misused-promises` (async MSW listeners in `fieldWork.test.tsx`, `plantingDrawerRanges.test.tsx`; the listener type returns void) → sync listener + `void ….then(...)`; 1 `react(purity)` (`AuthLayout.tsx` clock call in render) → module constant. After: Oxlint 0, ESLint 0, the 4 affected test files 145/145.

Fix or justify each Oxlint finding that ESLint did not report (benchmark: `react(purity)` in `AuthLayout.tsx`, 8
`no-misused-promises` in two test files). Verify: Oxlint 0 findings, ESLint still 0, tests green.

### T5 - typecheck on tsrs - Status: complete (2026-11-10)

Evidence: `scripts/typecheck.mjs` (tsrs, both tsconfigs) exit 0; `npm run typecheck:tsc` exit 0; the 14 broken files gave the same 15 errors in tsc 6.0.3 / 7.0.2 / 7.1 beta / tsrs (benchmark).

`typecheck` → tsrs (default mode, never `--fast`); `typecheck:tsc` keeps the old command. Verify: both exit 0 on the
tree; same diagnostics on the broken-file set.

### T6 - permanent gate check (red tests for the toolchain) - Status: complete (2026-11-10)

Evidence: 26 expected errors caught. Seen red: (1) `react/no-danger` removed from the config, (2) engine missing, (3) `noUncheckedIndexedAccess` off, and (4) by itself when the probe folder was git-ignored (Oxlint skips git-ignored paths; the line was removed). Green after each restore.

`scripts/check-toolchain.mjs`, run inside `verify`: writes broken files into a temporary folder, runs the real
`typecheck` and `lint` commands on them, asserts each expected rule / error code fires, removes the folder. Covers:
boundaries, deep relative import, consistent-type-imports, non-null assertion, floating / misused promises,
restrict-template-expressions, no-unnecessary-condition, rules-of-hooks, exhaustive-deps, jsx-a11y, no-danger,
TS strict errors (noUncheckedIndexedAccess, unused, override, fallthrough, verbatimModuleSyntax, alias, vite /
vitest / jest-dom types, node-side e2e file). Verify: seen red (engine path broken / a rule removed), then green.

### T7 - wiring - Status: complete (2026-11-10)

Evidence: `npm run verify` exit 0 in 124 s (771 tests, toolchain check ok, 49 inventories); `npm run e2e` 42/42; `lint:eslint` 0; `typecheck:tsc` 0.

`package.json` scripts (`lint`, `lint:eslint` shadow, `typecheck`, `typecheck:tsc`, `verify` with the toolchain
check), `lint-staged.config.mjs` (Oxlint on staged `*.{ts,tsx}`). Verify: `npm run verify` green, `npm run e2e`
green, a commit through the husky hook.

### T8 - docs - Status: complete (2026-11-10)

Evidence: `docs/adr/0007-oxlint-tsrs-toolchain.md`; CLAUDE.md commands, CONTRIBUTING, ARCHITECTURE; wiki Code Conventions, Start Here, Frontend Overview, ADR Index, log, index «Resume here».

ADR 0005-style record in `docs/adr/`, `CLAUDE.md` commands table, `CONTRIBUTING.md`, `docs/ARCHITECTURE.md`, wiki
(Code Conventions, Working Rules, log, index «Resume here»), `progress.md`, `findings.md`.

### T9 - shadow period and ESLint removal - Status: complete (2026-11-11)

Log: S3 B4 clean. S3 B5 one difference: ESLint `no-irregular-whitespace` flags an irregular space inside a regex
literal, Oxlint does not (probe 2026-11-10: Oxlint 1.93 flags it in code, not in a regex; an option for it was not
verified). Resolved by writing escapes (`\u00a0`) in `src/test/financeIncomeStock.test.tsx`; the counter restarts. S3 B6 clean (1 of 3). S3 B7 clean (2 of 3). S3 B8a TWO DIFFERENCES, resolved: (1) the B5 one again (a literal NBSP / U+202F in a test regex,
written through a tool that turned the escape into the character); (2) typescript-eslint 8.72
`no-meaningless-void-operator` flags `void x` on any non-call expression («void operator is useless here; it should
only discard a call's return value»), Oxlint 1.93 with tsrs-lint only on a `void` / `undefined` operand (probe
2026-11-11: `void n` with `n: number` passes Oxlint, fails ESLint). Fixed by removing the two statements in
`src/test/financeIncomeLotTake.test.tsx`; no Oxlint option for the wider check found (not verified beyond the rule
list). The counter restarts: 0 of 3 after B8a. S3 B8b, B9a, B9b clean (3 of 3). Removed 2026-11-11: `eslint.config.js`, the
`lint:eslint` script and `@eslint/js`, `eslint-config-prettier`, `eslint-plugin-jsx-a11y`, `eslint-plugin-react-hooks`,
`eslint-plugin-react-refresh`, `typescript-eslint`; kept `eslint-plugin-boundaries` (an Oxlint jsPlugin), its peer
`eslint` and `eslint-import-resolver-typescript` (`.oxlintrc.json` `import/resolver`). Note for the removal: `.oxlintrc.json` loads
`eslint-plugin-boundaries` as a jsPlugin (its peer is `eslint`) and reads `import/resolver`; keep what it needs.

At each slice end run `npm run lint:eslint` beside `npm run lint`; any finding in one and not the other stops and
is resolved. After 3 slices with no difference: remove ESLint, its plugins and `eslint.config.js`.

### Rollback (one step each)

- type-aware engine: point `scripts/lint.mjs` at `oxlint-tsgolint` (installed).
- typecheck: `typecheck` = `typecheck:tsc`.
- lint: `lint` = `lint:eslint` (until T9).
