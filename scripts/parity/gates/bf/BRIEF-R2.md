# BF group gate, round 2 - checker brief

You are the round 2 checker of the BF group parity gate in repo `c:\Users\user\Desktop\Shoomla Front` (branch
`feat/finance-17i`). Round 2 re-checks ONLY the round 1 fixes and the controls that read the changed data or helper
(`docs/process/PARITY_GATE.md` «Round limit» 2). It is not a new full pass.

## Read first

- `docs/process/PARITY_GATE.md`, repo `CLAUDE.md` (non-negotiables).
- The round 1 report `docs/inventory/gates/bf-group.md` (findings G-1 .. G-21; the prose keeps the checker ids A-n /
  B-n / C-n, the head line maps them) and the common round 1 brief `scripts/parity/gates/bf/BRIEF.md` (environment,
  browser lock, rules, severities: all still apply).
- The fixes: `git log --oneline c2e87905..HEAD` and `git show <commit>` for each fix commit listed below.

## What to re-check

| finding | fix | re-check |
| ------- | --- | -------- |
| G-4 bug (detail hints) | `64c8c2eb` | the Sərmayə record detail of a party-less credit tara record (active farm, archived farm, Mühasib, Viewer, «Bütün bağlar»): no text says the party never changes while the supplier block shows; an ordinary record (with a party) still shows the old «TARİXİ DÜZƏLT» note and no-edit note unchanged; 1280 and 390 |
| G-5 risk (false inventory claim) | `f16b1285` | the BF3 inventory header, T-12, B-15 against the prototype live (expanded Kassa «Verəcək — kənar»); Q648 filed |
| G-13 risk (finance alerts fixed) | `85e9eee8` | every «Maliyyə» alert row equals the module read the mock serves at the same moment (`/finance/salaries/pending`, `/balances/today` incl. the whole-balance amount of an out debt as P:14666, `/balances/nisye`, `/finance/payroll-today`, the lock notice and dialog, `/finance/product-balance`, shipment and lot cards); solving each cause (book a salary, pay a debt, set the salary start / pay day, «Gördüm» on the lock, close a lot) drops its row; f2 and the «Bütün bağlar» feed; the row links still open the right screen and record |
| G-9 risk (bell / list stay) | `85e9eee8`, `79385f95` | after a solved cause the bell count and the /alerts list head drop without a reload; the new rule «any successful write marks the alerts queries stale» (`src/shared/api/queryClient.ts`): one write in each module (finance, materials, field work, land) causes one alerts re-read, no loop, no re-read without a write, no request for roles without the bell (Operator, Aqronom), none after logout |
| G-15, G-16, G-17, G-18, G-19, G-20 (field, land, stock, fuel alerts fixed) | the commits after `f16b1285` (see `git log`) | each kind equals its module read (`/parcels/:id/row-list`, attendance, field-work spray rows and sales, season close, tara balances, the tank read); solving the cause drops the row and the count; f1, f2, f4, f5 (sezon@ / teskilat@), yeni@ / bos@ zero |
| G-21 nit (accepted residual) | - | the fixed rows left (machine counters, inspection, fuel counts) are only those the mock does not keep, and the code says so |

Re-run the round 1 scripts that found them first (`scripts/parity/gates/bf/B-stale.mjs`, `B-bell.mjs`, `C-1-derived.mjs`,
`C-2-links.mjs`, `C-3-data.mjs`, `C-5-rows-all.mjs`, `C-6-season.mjs`, `A-bf3-app.mjs`; read each Usage line; a script
step that looks for a removed fixed row is expected to fail: say so and check the derived row instead). New scripts
`scripts/parity/gates/bf/R2-*.mjs`, outputs `out/R2-*.txt`.

## Output

Append nothing to the round 1 report. Write `scripts/parity/gates/bf/out/section-R2.md`:

```md
# Round 2 (re-check of the round 1 fixes)

Date: 2026-12-02
Checked: ...
Overall after round 2: pass | fail (n bug, n risk, n nit)

| id | severity / state | finding | prototype | app |
```

One row per round 1 finding you re-checked (state `fixed` with the measurement, or `open` with severity), then new
findings as `G-22`, `G-23`, ... (bug / risk / nit / q). `pass` only with no open bug / risk. Final message: the counts,
each open bug / risk in one line, the section path, wall time.
