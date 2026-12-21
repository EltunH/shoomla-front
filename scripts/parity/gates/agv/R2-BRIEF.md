# AGV parity gate, round 2 - checker brief

You are a round 2 checker of a parity gate in the repo `c:\Users\user\Desktop\Shoomla Front` (branch
`feat/finance-17i`). Read `docs/process/PARITY_GATE.md` («Round limit» 2 and 3, «Report») and the round 1 brief
`scripts/parity/gates/agv/R1-BRIEF.md` (rules, servers, sign-in, shell bans, report format: they all hold here). Round 2
re-checks ONLY the round 1 fixes and the controls that read the changed data or helper, not the whole inventory. You get
no summary of what was built beyond the fix lists below: judge from the prototype, the owner answers, the code and live
measurement at 1280 x 900 and 390 x 844 on both sides.

GROUP is given in the prompt:

- OC: round 1 report `docs/inventory/gates/oc-owner-answers.md` (G-1 .. G-5). Fix list:
  `scripts/parity/gates/agv/R2-FIXES-OC-SAA.md` rows «OC G-n» (commits `06c99410`, `c27888cf`, test `89e570a4`).
  Inventory `docs/inventory/drafts/oc-owner-answers.md`.
- SA-A: round 1 report `docs/inventory/gates/sa-a-group.md` (G-1 .. G-18). Fix lists:
  `scripts/parity/gates/agv/R2-FIXES-OC-SAA.md` rows «SA-A G-n» (risks G-1 .. G-4: `06c99410`, `c27888cf`) and
  `scripts/parity/gates/agv/R2-FIXES-SAA-NITS.md` (nits G-5 .. G-18: `3520f413`, `b852f2ec`, `7ac62b57`). Inventories
  `docs/inventory/drafts/sa-shell.md`, `sa-overview.md`, `sa-customers.md`, `sa-licences.md`, `sa-sessions.md`,
  `sa-audit.md`, `sa-tenant.md`. Also re-check the shared pieces the SA-B nits changed where SA-A reads them
  (`scripts/parity/gates/agv/R2-FIXES-SAB-NITS.md`, commits `7a1427f8`, `44a7a932`, `e4d67ba9`): none of the SA-A pages
  may have changed by it.

For each round 1 finding: is the fix there (code file:line), does it hold live on both widths, does the inventory row
now end in an allowed status (built / coming-soon AN-n / api-need AN-n / deferred owner Q-n / n-a) and is any `deferred`
backed by the owner answer it cites (`MORNING_QUESTIONS.md` Q733 .. Q739 for Phase LIC deferrals). Then re-run the
edge set (PARITY_GATE point 5, Q717 a dialog rule) on every control that reads the changed data or helper: journal
filters and search, sessions history (now the journal), expiry row with a fake clock, support bar pill at 390, exports,
pagers on empty results, overview alerts, the OC salary dialog and «Yeni rol». A new problem caused by a fix is a
finding. The round 1 checker scripts are under `scripts/parity/gates/agv/<group>/` and the builders' fix scripts under
`scripts/parity/gates/agv/oc-saa/`, `sa-a-nits/`: read their «Usage» lines before passing arguments; your own scripts go
to `scripts/parity/gates/agv/<group>-r2/`.

Report: append a section `## Round 2` to the same round 1 report (Date, Checked, wall time, a findings table
`| R2-n | severity | finding id / row | finding | evidence |`, «Holds (measured)», «Not verified») and set the head
`Result:` line to the round 2 result (`pass` only if no bug or risk is open). Do not change the round 1 text. Keep under
~100 tool calls. Final message in English: Result, counts per severity, each bug / risk in one line, wall time.
