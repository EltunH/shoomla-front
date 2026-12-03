# FF1 own live run (builder's pre-gate check) - brief

Repo: `C:\Users\user\Desktop\Shoomla Front`, branch `feat/finance-17i`. Read first: `CLAUDE.md`,
`docs/inventory/drafts/ff1-kassa-noparty-alert-sign.md` (rows FF1-1 .. FF1-14, behaviour B-1 .. B-15),
`docs/process/REAL_BACKEND.md`. Model scripts to copy from: `scripts/parity/fx5/fx5-proto.mjs` (prototype, owner data),
`scripts/parity/fx5/fx5d-app.mjs` (app on the mock, Kassa payables, Q646), `scripts/parity/ds/ds3-debts-year-app.mjs`
and `scripts/parity/ds/ds3-backend-seed.mjs` (real backend). Read each script's «Usage» line before passing arguments.

Servers (already running, do not start or stop them): prototype `http://127.0.0.1:8090` (serves `sources/`), app on the
MSW mock `http://localhost:5173`, app on the real backend `http://localhost:5180` (API :5000). Owner data:
`SHOOMLA_OWNER_DATA="/c/Users/user/Documents/Projects/Layihə analizi və hesabat export 03.11.26/agri-data-2026-11-03.json"`.

Goal: measure FF1 live and write the result to `scripts/parity/ff/out/ff1-live.md` (plus the raw `.txt` outputs).

1. Prototype (`scripts/parity/ff/ff1-proto.mjs`): Sahib, Kassa («Maliyyə» → Kassa), open «Verəcək — kənar»; write a
   party-less credit tara purchase of 9 ₼ the way `scripts/parity/gates/bf/` did (see `scripts/parity/gates/bf/out/A-bf3-proto.txt:10`
   and the script that wrote it); then measure the «—» row and one party row at 1280 and 390: text, font size / weight /
   colour of the name, the sub line, the amount; row height, padding; the card «Verəcək — kənar» total before and after.
2. App on the mock 5173 (`scripts/parity/ff/ff1-app.mjs`): Sahib, Maliyyə → Kassa → «Verəcək — kənar». Reach the
   party-less state by seeding the mock db: import the mock module through the URL with `?t=` that
   `performance.getEntriesByType('resource')` lists (a bare `/src/mocks/*.ts` import gives another instance), and add a
   party-less OWED CAPEX event of 900 qəpik on f1 exactly like `seed()` in `src/test/ff1KassaNoParty.test.tsx`; then
   in-app navigation (no reload) back to Kassa. Measure at 1280 and 390: the line «Təchizatçısız» (last row, chip
   «Təchizatçı», «9 ₼» colour, no «Ödə»), the same properties of a party row next to it, the card total before / after
   (+9 ₼), type chips (B-4, B-5), sort «Tarix ↓» and a date range (B-7), «Bütün bağlar» (B-10, needs a party-less event
   on f2 too), and after writing the supplier through the record detail (Sərmayə → the record's eye → «Tərəf» picker →
   save; B-9): line gone, card total same. Compare each measure with the prototype row (step 1) and list differences
   other than the owner-decided ones (name «Təchizatçısız» instead of «—», no «Ödə», no «son ödəniş» sub text, last
   position).
3. App on the real backend 5180: log in ONCE as the Owner (see REAL_BACKEND.md for the user; the API throttles login:
   never in a loop), then in-app navigation only (a reload or `goto` ends the session, BR-02). Open Kassa → «Verəcək —
   kənar»: record what `/v1/balances/summary` answers (status) and that the page shows no «Təchizatçısız» line and no
   crash; 1280 and 390 screenshots.
4. Alerts (FF-h-1): on the mock, note whether any `debt_due_today_in` row shows (Bildirişlər / bell) and its text; the
   balance branch is not reachable on the mock or the real backend (no `balance` key) - confirm by reading
   `/v1/alerts` responses for `balance`.

Rules: write scripts only with the Write tool into `scripts/parity/ff/`; never heredoc, `python -c`, `node -e`,
`sed -i`, `printf >>` or PowerShell Set-Content. Do not edit anything under `src/`, `docs/` or `sources/`. Do not
commit. Never `taskkill` chrome-headless-shell by name. Report: the path of `ff1-live.md`, each B-row result (pass /
fail with the measure), and every geometry / style difference found, in under 40 lines.
