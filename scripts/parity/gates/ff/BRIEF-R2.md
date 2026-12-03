# FF group gate, round 2 - confirmation brief

Repo `c:\Users\user\Desktop\Shoomla Front`, branch `feat/finance-17i`. Round 1 report: `docs/inventory/gates/ff-group.md`
(fail: G-1 risk, G-2 q, G-3 nit). Round 2 confirms the round 1 fixes and checks only the controls that read the changed
data (project `CLAUDE.md` «Slice run order» (4); `docs/process/PARITY_GATE.md` «Round limit»). Read the general brief
`scripts/parity/gates/ff/BRIEF.md` for the environment, the real backend rules and the prohibitions; they all apply.

## What changed (commit `git log -1 --format=%H -- scripts/parity/gates/ff/BRIEF-R2.md` and its parent)

- G-1: the «Təchizatçısız» line's sub line now reads «Təchizatçı» chip + «son hərəkət —» (`PayablesSection.tsx`, the
  `showNoParty` block); AN-346 in `docs/API_NEEDS.md`, BR-118 in `docs/backend/w9/BACKEND_REQUESTS.md`; inventory row
  FF1-15 (api-need); test «B-1 …» in `src/test/ff1KassaNoParty.test.tsx`.
- G-2: owner question Q684 in `docs/questions/ff.md` (default a, built a); inventory row FF1-16 (deferred).
- G-3: the inventory head block is now «App before FF1 …».

## Check

1. Each fix against its finding: text, P:line, AN / BR / Q numbers exist and say what the backend lacks (check
   `Shoomla Backend` balances summary: still no such key), test red-then-green claim (run the test file).
2. Live at 1280 and 390 on the mock (5173), roles Sahib and Menecer, plus «Bütün bağlar» (`teskilat@` or Sahib's
   «Bütün bağlar»): the line's sub line text and geometry against a party row's sub line (font, colour, gap, wrap at
   390, row height), the amount right edge still equal to the party rows' (Sahib) / the no-«Ödə» rows' (Menecer),
   no overflow, the hidden «Ödə» copy still out of the Tab order.
3. Real backend (5180, Owner, ONE login, in-app navigation only): still no line, no crash.
4. English: the line's sub text in en («last movement —») if the language switch works; else «Not verified».

Append a section «Round 2» to `docs/inventory/gates/ff-group.md` (date, checker, wall time, per finding «confirmed
fixed» / «not fixed» with evidence, any NEW finding as `R2-n` with severity) and set the top «Result:» to `pass` only
if no bug / risk is open. Scripts `scripts/parity/gates/ff/r2-*.mjs`, outputs `out/r2-*.txt`.

Rules (repeat): never heredoc, `python -c`, `node -e`, `sed -i`, `printf >>` or PowerShell Set-Content; Write / Edit
tools only; edit no repo file except the gate report; no git add / commit; no subagents; never start, stop or kill a
server or a process by name; finish well before ~80 tool calls.

Final message: Result, each finding's status in one line, new findings, wall time.
