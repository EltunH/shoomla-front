# Parity gate (process guard P2)

Owner decision 2026-11-03. The builder does not judge its own parity: at the end of every phase a fresh agent, which
never sees the builder's summary, checks the phase's screens against the prototype. It is the per-phase version of
the audit that found 241 differences (`docs/AUDIT_2026-11-03.md`).

## How the builder starts it

Spawn one fresh agent (Agent tool, not a fork) with this file as its brief: `worker-medium` for round 1 checkers,
`worker-deep` for round 2 (owner 2026-12-02 effort trial; memory note `gate-effort-trial`). Give it only:

- the phase id and the list of inventory files `docs/inventory/<...>.md` it covers;
- the app routes of those screens;
- nothing else: no summary of what was built, no claims about what matches.

Prerequisites the builder runs first: `npm run dev:mock` (5173), the prototype server
(`python -I -m http.server 8090 --bind 127.0.0.1 --directory sources`), and `SHOOMLA_OWNER_DATA` pointing at the
owner's latest data export (outside the repo).

## What the gate agent does

1. Completeness of each inventory: open the prototype screens live with `scripts/parity/proto.mjs` and the owner's
   data, read the markup and logic, and list every element, state and rule the inventory misses.
2. Truth of each row: `built` rows are checked in the live app (1280 and 390 px, measured with computed styles /
   `getBoundingClientRect`, not by eye) and in the code at the cited line; `coming-soon` / `api-need` rows must cite an
   AN that exists in `docs/API_NEEDS.md`; `deferred` rows must cite an owner answer that exists and says that.
3. Roles: every role the prototype shows the screen to.
4. Claims: any wiki or doc sentence the phase added that says «matches», «parity equal», «not in the prototype» or
   «no demo X» needs evidence; an unsupported one is a finding.

5. One pass, everything (owner 2026-11-04, after six wizard rounds): walk every row, not only what changed, and for
   every input and button run the same edge set on both sides: empty, 0, half-filled group, invalid value, hover,
   disabled, double click, Escape / outside click. Report every finding and every owner question in this one report;
   a later round only re-checks the fixes.

Rules: read only, edit no repo file except its report; every finding with P:line and file:line or a measurement;
«not verified» where it could not check.

## Report

`docs/inventory/gates/<inventory name>.md`, one per inventory:

```md
# Gate: <inventory name>

Date: YYYY-MM-DD
Checked: prototype P:<range>, app <routes>, widths 1280 / 390, roles <list>, owner data <file name>
Result: pass | fail

| id  | severity (bug / risk / nit / q) | finding | prototype | app |
| --- | ------------------------------- | ------- | --------- | --- |
```

`Result: pass` only when no bug or risk is open and every missing inventory row was added. Nits may stay open when
listed. A `q` goes to the owner and blocks only the rows it is about (they stay `deferred` until answered).

## After a fail

The builder fixes the findings (or adds the missing rows), then starts a new gate agent; the report is rewritten.
The builder never edits a gate report to make it pass.

## Round limit (owner 2026-11-04)

The LND-02 wizard took 10 rounds (110k-400k tokens and 3-28 min each). So:

1. Before round 1 the builder runs the point 5 edge set itself, live on both sides, and fixes what it finds. The gate
   should find little.
2. At most two rounds: round 1 is the full pass, round 2 re-checks only the round 1 fixes. There is no round 3.
   The round 2 brief lists each round 1 finding id with its fix commit and the controls that read the changed data or
   helper; the agent re-runs those controls' tables and the round 1 scripts for them, not the whole inventory (owner
   2026-11-11: round 2 of B11d1 took 16 min; while any round runs the builder does the docs-only work in parallel).
3. If round 2 still has a bug or risk, the builder fixes each one with a test (red before, green after) and writes
   `docs/inventory/gates/<name>.closeout.md` with `Result: closed` and one row per open finding:
   `| G-n | fix file:line | test name |`. `npm run guards` accepts that instead of `Result: pass`. Doc-only findings
   (refs, wording) are fixed the same way. Nits stay listed in the report.
4. Owner questions: once per phase, as one batch, each first mapped onto `docs/OWNER_QUESTIONS_2026-11-03.md`; one an
   answer already covers is not asked.
5. Drafts of the next phase live in `docs/inventory/drafts/` (not checked by the guard) and move to `docs/inventory/`
   when their phase starts.
6. (Owner 2026-11-04, after A3-PL took five rounds and the session ran from 2:14.) A fix for a gate finding goes back
   only with: the behaviour table line for it, its test seen red without the fix and green with it, and the builder's
   own live run of the whole table of that control. No chained re-check rounds: what round 2 leaves open is closed in
   the closeout. Every gate agent saves its scripts under `scripts/parity/<phase>/` so the builder reruns them
   before the next gate.
7. (Owner 2026-11-05, «6 raund gate lazım deyil».) Two rounds are the ceiling and every bug is found and fixed inside
   them: round 1 finds, round 2 confirms. So before round 1 the builder gives every prototype element of the range a
   row, and after each fix re-runs the table of every control that reads the changed data or helper (A3-PLL round 2
   found two bugs a fix caused elsewhere). A closeout of bugs after round 2 is a builder failure to report, not a
   routine step.
8. (Owner 2026-11-14, trial.) Group gate: when the owner runs a group of slices under «Group run order» (repo
   `CLAUDE.md`), one gate covers every inventory of the group at the end. The brief lists all of them and their
   routes; the round limit stays two for the group. The builder still runs each slice's own edge set and live run
   before its commit, so the gate confirms. If a group gate needs more than two rounds, the next group returns to a
   gate per slice.
