# ADR 0007 - Lint on Oxlint + tsrs-lint, type check on tsrs

Status: accepted 2026-11-10 (owner choice «Variant 2»). Plan and tasks: `docs/plans/toolchain-oxlint-tsrs.md`.

## Context

`npm run verify` runs on every code commit (husky). Measured on this machine (Job Object peak of the whole process
tree, clone of `397b020`): verify 306-416 s with a 6.6-6.8 GB peak; ESLint 97-149 s / 2.5-2.9 GB, and on a synthetic
8x code base ESLint ran out of memory (exit 134, twice); `tsc` 6.0.3 26-37 s / 1.4 GB. `typescript-eslint` caps
TypeScript below 6.1, so ESLint also blocks any move to the TypeScript 7 checkers.

## Decision

- Lint: Oxlint (`oxlint`), config `.oxlintrc.json` migrated from `eslint.config.js` (`@oxlint/migrate`), with its
  type-aware rules run on `tsrs-lint` (from the `tsrs` package). `scripts/lint.mjs` names the engine
  (`OXLINT_TSGOLINT_PATH`) and fails if it is missing. `eslint-plugin-boundaries` runs inside Oxlint as a JS plugin.
- Type check: `tsrs` (Rust port of the TypeScript 7 checker), default mode, never `--fast` (`scripts/typecheck.mjs`).
- Gate check: `scripts/check-toolchain.mjs` (in `verify`) writes broken files and fails unless the real `typecheck`
  and `lint` commands report 26 expected errors.
- Kept: `typescript` 6.0.3 (VS Code, `npm run typecheck:tsc` cross-check), ESLint as a shadow (`npm run lint:eslint`)
  until the plan's task T9, `oxlint-tsgolint` installed as the fallback engine.

## Evidence

|                                   | Before                     | After                                                                                               |
| --------------------------------- | -------------------------- | --------------------------------------------------------------------------------------------------- |
| verify (same machine, 2026-11-10) | 306-416 s, peak 6.6-6.8 GB | 124 s                                                                                               |
| typecheck 1x / 8x                 | 26 s / 109 s               | 2.3 s / 4.9 s                                                                                       |
| lint 1x / 8x                      | 97 s / out of memory       | 2.9 s / 9.7 s, 2.9 GB                                                                               |
| findings                          | ESLint 0                   | Oxlint 0 after fixing 9 it found and ESLint did not (8 async MSW listeners, 1 clock call in render) |

- tsrs, TypeScript 6.0.3, 7.0.2 and 7.1 beta report the same 15 errors on 14 broken files.
- tsrs-lint and oxlint-tsgolint report the same findings line by line (11 on the tree before the fixes, 14 broken
  files). Oxlint covers every active ESLint rule except `no-restricted-syntax` (replaced by `react/no-danger`) and
  four that do nothing here (`no-dupe-args`, `no-octal`: strict mode; `react-hooks/config`, `react-hooks/gating`).

## Consequences and rules

- tsrs is a beta (0.x, a release every 2-5 days, not by Microsoft). Versions are pinned exactly; Oxlint and tsrs are
  bumped together (they speak a versioned protocol), only after `npm run toolchain:check` and `npm run typecheck:tsc`
  pass. The 14-day supply-chain rule could not hold: `tsrs-lint` first shipped in 0.21.0 (2026-11-03); the pinned set
  is the one measured together, all three with npm provenance (SLSA) and verified signatures.
- Oxlint skips git-ignored paths; the gate check's probe folder is not git-ignored on purpose.
- Rollback, one step each: engine → `node_modules/.bin/tsgolint` in `scripts/lint.mjs`; `typecheck` →
  `typecheck:tsc`; `lint` → `lint:eslint` (until ESLint is removed).
- Not measured: Oxlint in the editor (VS Code still shows ESLint while it is installed).
