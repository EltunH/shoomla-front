# Screen inventory (process guard P1)

Owner decision 2026-11-03, after the audit (`docs/AUDIT_2026-11-03.md`): 226 of 241 differences were features the
prototype already had and the build cut or misread, many without a trace. An inventory makes every cut visible and
checkable. `npm run guards` (part of `npm run verify`, so of every code commit) enforces the format below.

## When

Before writing code for a phase, one inventory per screen or dialog the phase builds or changes:
`docs/inventory/<area>-<screen>.md` (a draft for a later phase waits in `docs/inventory/drafts/`). Fixing an audit finding counts: the inventory of that screen is written first.

## How to build it

1. Open the prototype live (`scripts/parity/proto.mjs`, with `SHOOMLA_OWNER_DATA` set) and reach every state of the
   screen: empty, filled, error, each role, «Bütün bağlar», phone width. Create data through the prototype's own
   forms when a state is missing.
2. Read its markup and logic (`sources/agri FMS.dc.html`) and list every element: each text, button, link, column,
   chip, badge, field, validation message, state, modal, toast, rule, role visibility, number format. One row each.
   «I read one line and it looked absent» is not an inventory: a row about absence needs the live check too.
3. Fill the status while building, and nowhere else decide to skip.

## Behaviour table and tests first (owner 2026-11-04, after the A3-PL gate loop)

A3-PL needed five gate rounds: every bug was edge behaviour written from a guess (parseInt, the change event, «no
change, no save», first page only, a failed read) and found by the gate hours later. So, before code:

1. **Slice.** A phase builds at most one screen section, about 15-20 rows. The next slice starts only when this one is
   built, tested and checked live.
2. **Behaviour table.** For every interactive row (field, button, list, dialog) add under the inventory a table
   `| row | input / action | prototype result | P:line |`, read from the prototype's logic and confirmed live:
   empty, 0, invalid, decimal, the same value again, focus + Tab without typing, Escape / outside click, double click,
   a failed read, no data, many pages, each role. The prototype source line is the rule, not a summary of it.
3. **Tests from the table, red first.** One test per table line, run and seen failing before the code exists; then
   the code until they pass. A test written after the code is not evidence.
4. **Own edge run.** Before the gate, run the same table live on both sides with the committed parity scripts
   (`scripts/parity/`); a difference is fixed first, with its test.

## Format

```md
# Inventory: <area> - <screen>

Status: draft | complete
Prototype: P:<from>-<to> (markup), P:<from>-<to> (logic)
Gate: docs/inventory/gates/<same name>.md

| id  | element                     | prototype | status      | ref                                      |
| --- | --------------------------- | --------- | ----------- | ---------------------------------------- |
| I-1 | Header button «Yeni lot»    | P:1890    | built       | src/features/finance/components/X.tsx:42 |
| I-2 | «CSV» export                | P:2017    | coming-soon | AN-115                                   |
| I-3 | «Lotdan götür» on a sale    | P:5790    | deferred    | OQ-1 (owner, 2026-11-03)                 |
| I-4 | Lot figure the mock lacks   | P:12120   | api-need    | AN-111                                   |
| I-5 | Dead branch `kbNisye=false` | P:12865   | n-a         | never rendered in the prototype          |
```

Statuses and what the `ref` column must hold:

| status      | meaning                                                      | ref                                    |
| ----------- | ------------------------------------------------------------ | -------------------------------------- |
| built       | in the app as in the prototype                               | `path:line` that exists                |
| coming-soon | shown disabled with «tezliklə» (Q17), backend missing        | `AN-n` in `docs/API_NEEDS.md`          |
| api-need    | built against the MSW mock, the real API is still a need     | `AN-n`                                 |
| deferred    | left out on an owner answer, never on the builder's own call | `Q-n` / `OQ-n` with the owner's answer |
| n-a         | not a user-facing element (dead code, prototype-only debug)  | the reason, with evidence              |

There is no status for «skipped». A row the builder cannot place goes to the owner as a question first.

## Done

`Status: complete` only after the parity gate (`docs/process/PARITY_GATE.md`) wrote its report with `Result: pass`.
`npm run guards` fails on: a draft inventory, a missing or failing gate report, a row without a status, prototype line
or valid reference, and a `built` reference to a file or line that does not exist.
