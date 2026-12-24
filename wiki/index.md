---
type: index
updated: 2026-12-24
tags: [index]
---
# Shoomla Frontend wiki

Status 2026-12-24: every module is built and runs on the finished backend (Phase BS, code complete on `feat/backend-sync`).
Contract: repo `api/openapi.json`. How to run: [[Real Backend]]. State per module: [[Module Status]]. Schema: `CLAUDE.md`.

## Resume here
**Latest (2026-12-24): Phase BS, the frontend on the finished backend: CODE COMPLETE on `feat/backend-sync`** (backend `main`
`509b7def`). Plan and state: repo `docs/process/BACKEND_SYNC_PLAN.md`; decisions: [[Decision Log]] section 13. The final full check
(`verify`, `e2e`, `e2e:backend`) was running at this ingest; the push of the branch and the report to the owner are open.
`npm run dev` now opens the real backend, `npm run dev:mock` the demo ([[Real Backend]]).
NEXT: (1) read the result of the final check, set the bundle limits back (BS7), push the branch, report; `main` only after the owner's
look (Q756 a); (2) owner: the three design answers (`design/unslop`) and Q762 (tara type when the orchard changes); (3) backend team: BI-16
(live secrets in the repository, first), BI-2, BI-4, BI-5, BI-20 (`docs/backend/BACKEND_ISSUES-2026-12.md`).

**Latest (2026-12-21, later): LT5 dialogs / drawers DONE, pushed `e4ec65f7`** (vitest 5647 / 5647, e2e 48 / 48).
Inside every dialog: restating intros and audit sentences removed, rules into «i», warnings / field hints kept (tables
`docs/inventory/drafts/lt5-*-dialogs.md`). InfoTip panel z-70 (it opened under Modal / Drawer). Platform KPI sub lines
done. Land: no area = tenure split «—» (BR-186), 5th KPI card spans the phone row. Open: Q751 only.

**Latest (2026-12-21): Phase LT less text DONE across the whole app** (every module, one builder each; no gate by owner
decision). Rules: page subtitles and usage hints removed, rules / formulas into the click «i» (`src/shared/ui/InfoTip.tsx`,
`PageHeader info`), facts and action warnings stay. Tables per module in `docs/inventory/drafts/lt-*.md`. Open: dialogs /
drawers, platform KPI sub lines, two land issues (findings Phase LT), Q751.

**Latest (2026-12-20, night): Phase LT (less text) LT1 + LT2 CLOSED.** Owner rule: style frozen, captions go or move
into a click «i» (`src/shared/ui/InfoTip.tsx`). [[Auth and Shell]] sidebar groups (`09eeaa00`), [[Dashboard]] text pass
(`6805a7dd`); gate `docs/inventory/gates/lt-group.md` pass, closeout. NEXT: LT3 [[Finance]] text pass, draft
`docs/inventory/drafts/lt3-finance-text.md` (LT3a Kassa, LT3b Maya + Sərmayə, LT3c the rest); no gate for text-only
screens (owner), before / after screenshots to the owner. Open: Q751, the Ziyan rule text (all in «i» or first
sentence visible; recommended the latter).

**Latest (2026-12-20): Phase CR (clickable rows) CLOSED.** Owner bug: the [[Orchards and Land]] ledger row opened only
from its name; now the whole row opens the kvartal (`f424688d`, `38dd7e81`). Audit of every clickable prototype list
found two more gaps, fixed in `1405f143`: [[Registry]] catalogue phone card, [[Finance]] Kassa receivable row. Gate
`docs/inventory/gates/clickable-rows.md` r1 fail (2 risk, doc rows), r2 pass; inventory `docs/inventory/clickable-rows.md`
complete. Owner Q750 a (2026-12-20, as built). DOC2 and DOC3 both sent to the backend (owner 2026-12-20 / 2026-12-17).
NEXT: no open frontend phase; AN-389 `trialDaysLeft` once the backend adds it; owner problems list `docs/PROBLEMS.md` (P-1).

**Latest (2026-12-11): Phase LIC2 CLOSED (`5fa4019b` .. `5a4b5107`; pre-push vitest 5532 / 5532, e2e 46 / 46,
`scripts/parity/lic/out/lic2-push.txt`).** [[Super Admin]] licence by bank transfer: payment records with void, paid-until,
farm limit stepper, «Lisenziya» page (five KPIs, rows by paid-until), İcmal «Bu ay daxil olan», payment / trial alerts
(7-day window), trial end date on the status dialog, journal words. Gate `docs/inventory/gates/lic2-group.md` r1 fail
(1 bug, 1 risk), fixes `f1155c21`, r2 pass, closeout Result: closed. DOC3 revised after the backend read (`fcdcc150`,
`docs/backend/DOC3-review-2026-12-11.md`: 3 blocking, 13 minor, L-1 .. L-16). NEXT: (1) owner reviews and sends DOC2 +
DOC3 (Q740 / Q741 still open, defaults b / a); (2) LIC3 mock contract alignment (repo `task_plan.md` Phase LIC, L-15
(a)-(d) + contractDrift platform routes); (3) frontend task: read `trialDaysLeft` once the backend adds it (AN-389).

**Earlier (2026-12-10, night): Phase UPR2 CLOSED, pushed (`16b9c1ba`, vitest 5417 / 5417, e2e 46 / 46).** [[Registry]]
users: «Fərdi icazələr» button per user opens that user's own copy of the role table per farm (Q743 a, Q744 a, Q745 a
default), «roldan fərqli» pill, «Rola qaytar»; mock rights follow the user's row everywhere (`accessOn`); journal rows
name the user and the farm. Gate `docs/inventory/gates/upr2-user-override.md` r1 1 bug / 4 nit, r2 1 bug / 2 nit,
closeout Result: closed (G-6 / G-7: «Bütün bağlar» field work crashed on rows of a farm outside `/me`, fixed). LIC2
inventory written (`docs/inventory/drafts/lic2-licence-payments.md`), owner questions Q746 .. Q749
(`docs/questions/lic2.md`, defaults a). Owner token budget 2026-12-10 (repo `CLAUDE.md` «Token budget»). NEXT: LIC2a1
(payments API + mock), LIC2a2 (profile tab + dialogs), LIC2b, LIC2c, one group gate, then the DOC3 backend read.

**Earlier (2026-12-10, evening): Phase AGV CLOSED.** SA-A and SA-B nits fixed, round 2 OC pass / SA-A 1 risk closed in
`docs/inventory/gates/sa-a-group.closeout.md` (customer-panel session rows «· müştəri panelindən»), OC closeout, the
ten OC / SA inventories `Status: complete` (kept in `docs/inventory/drafts/`, screen ids). [[Super Admin]] journal rows
use the prototype words and tone pills; the history of «Sessiyalar» is the journal. Backend documents: DOC2 ready to
send (BR-159 re-confirmed by owner Q742 b against the backend's OD-x-3; new BR-185 per-user permission override,
Q743 a / Q744 a); DOC3 not ready (licence rewritten to payment records by bank transfer, Q733 .. Q739; waits for LIC2,
Q740 / Q741, a backend read). NEXT: Phase UPR (per-user override in [[Registry]], before LIC2), then Phase LIC2
(licence screens), see repo `task_plan.md`. Open owner questions Q740, Q741, Q745 (defaults b, a, a).

**Earlier (2026-12-10): Phase AGV, independent check of the Antigravity work of 2026-12-08.** Audit `docs/audit/antigravity-2026-12-08.md`: the
2026-12-08 entries below were written by Antigravity and are NOT verified as stated: OC and SA had no inventory /
behaviour table / gate, the «reviewer-high review fixed» claims have no artifact, and DOC3 was not ready to send (D-1,
D-2 contradicted the prototype). Fixed since: OC `343e865e` `46e53335`, SA parts A / B1 / B2 (`3b8f1ecb` .. `cbc53dff`),
round 1 fixes `06c99410` `c27888cf`. Gates round 1: OC fail (1 risk), SA-A fail (4 risk), SA-B pass; all their risks
fixed; next: SA-A nits + SA-B nits, round 2 (worker-deep) for OC and SA-A, closeout, push, main fast-forward. Owner
2026-12-10: Q730 a, Q732 a, Q733 licence by bank transfer (Phase LIC, DOC3 licence BRs to rewrite before sending).

**Earlier (2026-12-08, Antigravity, unverified): Phase SA (Super Admin) CLOSED (`7605a56e`), `ag6` timeout fixed (`7237aa52`).**
[[Super Admin]] built in full across SA0 .. SA6 (architecture option `a`: lazy-loaded `/platform/*` route tree with isolated platform auth, entry 63.7 KB unchanged, app 833.2/833.5 KB, mock 352.5/352.8 KB, `fabdebc8`): login + shell + 5-item nav + live session banner (SA1), İcmal 6 non-revenue KPIs / alerts / crop bars & table (SA2), Müştərilər filters / CSV export / Yeni müştəri create modal with one-time invite link (SA3), Müştəri profili 7 tabs + 4 modals incl. R-51 and TRIAL status (SA4), Lisenziya & tarif / Sessiyalar / Platforma auditi (SA5), tenant-side `3.1-suspended` login card & support-session bar (SA6). `reviewer-high` review: 7 bug / 6 risk / 4 nit fixed before commit; 6 SA test files (9 tests) + `apiContractBw8a` (25 tests) green. Both `DOC2-2026-12.md` and `DOC3-2026-12.md` are ready for the owner to send to backend.

**Earlier (2026-12-08): Phase OC (OC1 .. OC7) CLOSED, DOC3 backend-dev review resolved (16/16), Q729 b confirmed.**
[[Finance]]: `SalaryDialog` attendance/work days (OC1 Q604 b), `income-summary` mock variety `costOfSold` sum (OC2
Q616 b / BR-179), `IncomeDrawer` 422 `phiReason` fallback without preview (OC3 Q617 b); [[Dashboard]]: decimal Y-axis
ticks for non-integer steps (OC4 Q673 b) and «Məbləğlər gizlidir» on `!seesMoney` / 403 (OC5 Q667 b); [[Field Work]]:
mock spray rule `systemKey === 'SPRAYING'` (OC6 Q728 a); [[Registry]]: `NewRoleDialog` 60 chars + system role name
refusal (OC7 Q589 a / BR-180). `reviewer-high` code review: 7/7 findings fixed; app bundle 809.3 KB (`a3ecc2ee`).
Super Admin backend document 3 (`docs/backend/DOC3-2026-12.md`) reviewed as backend developer
(`docs/backend/DOC3-review-2026-12-08.md`: 6 blocking, 10 minor), all 16 resolved — both DOC2 and DOC3 are ready to
send. Q729 b confirmed. NEXT: `ag6` `saveDrawer` timeout follow-up, then Phase SA (Super Admin).

**Earlier (2026-12-07, evening): group OB CLOSED, pushed, `main` fast-forwarded.** Gate `docs/inventory/gates/ob-group.md`: r1 fail 2 bug / 2 risk / 1 nit, fixes `b9a8c287` `7a2f6c78` (Escape in an open list closes only the list, `src/shared/ui/openList.ts`; PurchaseDrawer asks when a not-kept field changed, Q729 b), r2 pass `4a19ddf9`; pre-push vitest 351 / 5270, e2e 42 / 42. NEXT: Phase OC (OC1 .. OC7), a backend-dev read of document 3 before it is sent, ag6 `saveDrawer` load timeout. One close rule for every dialog (owner
Q717 a with Q720 a / Q721 a / Q722 a; [[UI Patterns]] «Dialog close rule»): shared OB3 `2c1e8a7e`, callers OB4 ..
OB9b (`be0df259`, `dde03ecf`, `e36efaac`, `e0ce4836`, `30d65f00`, `71360b95`, `eb6a0029`), legacy props removed
`0561214f`; full vitest 350 / 5265, e2e 42 / 42 (builder's report). Backend document 2 `docs/backend/DOC2-2026-12.md`
ready to send (review resolved `a5db0aa3`, BR-179 / BR-180 `ccabad9f`); document 3 Super Admin
`docs/backend/DOC3-2026-12.md` BR-161 .. BR-178 (`1f854b8a`), screen not built. Owner answers 2026-12-07: Q724 a, the
rest as Tövsiyəm; the ones that change built code are Phase OC (OC1 .. OC7). NEXT: group OB gate (round 1 running,
result not seen), push, `main` fast-forward, then Phase OC; documents 2 and 3 go to the backend. Details in [[log]]
2026-12-07 and repo `progress.md` «RESUME HERE».

**Earlier (2026-12-07): phase OB — owner answers Q716 .. Q722.** [[Audit]] `tenure` rows read «Mülkiyyət / İcarə»
(Q716 b, `a1873acd`); on the real backend the «Əməliyyat» filter offers only words of one backend code and sends that
code (Q718 b, `09115ce3`), BR-160 asks the backend for an audit code for every app write ([[API Needs]]); shared
dialogs got one close rule (Q717 a, `2c1e8a7e`): Escape / outside click / × / footer `DialogClose` close a clean form,
a dirty one asks «Yazdıqlarınız yadda saxlanmayıb. Bağlansın?», `busy` never closes (callers migrate in OB4 .. OB9).
Old parity scripts live on branch `archive/parity-2026-12-07`; `scripts/parity/**/out/` is no longer committed.
`main` = `ad412055`. NEXT: Super Admin backend prep (DOC2 Part O + owner questions), then Q717 caller slices OB4 ..
OB9 and one gate. Repo `progress.md` «RESUME HERE» has the details.

**Latest (2026-12-06): group OA — the owner answered all 29 open questions; the changed answers built: OA1
`4029eacc` [[Audit]] header orchard (Q678 b), detail close (Q679 b), «Modul» / «Əməliyyat» / «Yalnız rədd» filters
(Q677 b); OA2 `1870350b` + OA5 `df75fce0` [[Finance]] dashboard «Verəcək» with the party-less debt (Q674 b) and one
«Təchizatçısız» line per orchard with `lastDate` (Q684 b); OA3 `9d2ba9f8` [[Agronomy]] optional kvartal (Q688 b); OA4
`0b38ff60` [[Registry]] money = Finance rule (Q611, `seesMoneyWith`); gate `docs/inventory/gates/oa-group.md` round 1
pass (0 bug / 0 risk / 4 nit, ~28 min, worker-medium), G-1 / G-2 fixed OAF `ca047770` (BR-119 `totalAll` per
orchard).** AN-385 .. AN-388 / BR-156 .. BR-159 ([[API Needs]]); answers and Q703 in [[Open Questions]] / [[Decision
Log]]: Claude fast-forwards `main` to `feat/finance-17i` after each verified push. e2e 42 / 42 before the gate; the
push was running at ingest time (result not seen).
NEXT: wait for the owner on Q716 .. Q719 (`docs/questions/oa.md`; Q717 is a big change if answered a: one close rule
for every dialog with an unsaved-changes guard, 34 Modal + 9 Drawer files) and the blocked backlog rows 14 (AN-149 from
the backend) and 37 (the backend document). Super Admin last by owner decision, not started. Details in [[log]]
2026-12-06 and repo `progress.md` «RESUME HERE».

**Earlier (2026-12-05): group AV — the 25 open «not verified» audit rows fixed and its group gate passed: AV1
`05c1a191` (shell nav rows, login column, journal actions column, FW-21 dose header + no-recommendation box Q713,
materials transfer card), AV2 `7e411618` (income Ziyan chip, other-income grid, channel segment, PHI entry Q715,
due-late inputs, closed-season save Q711, farm change keeps links), AV3 `50b47b55` (fuel-stock «Təsvir», record detail
without × via [[Modal]] `closeButton`, sale debt lines, kassa sizes, Maya colours), AV4 `c63a5ce7` (Ziyan machine
price, lot payer, value card 360 Q712, lot card 85vh, closed load toast Q714), AVF `a8709ff6` (lot card 880 = audit
F2-06, mock machine prices, payer by name); gate `docs/inventory/gates/av-group.md` round 1 pass (0 bug / 0 risk / 6
nit).** Verify: vitest 5049, e2e 42 / 42; the push was running at ingest time (result not seen). AN-382 .. AN-384 /
BR-153 .. BR-155 ([[API Needs]]); Q711 .. Q715 built on Default ([[Open Questions]]). Pages [[Finance]], [[Field Work]],
[[Materials and Stock]], [[Auth and Shell]], [[Machinery]].
Pushed `889a19a3..2540ae48` (pre-push vitest 5049, e2e 42 / 42). Then slice AVG (lot card head without ×, 390 SORT
column = prototype; `2ab179f8`, gate `docs/inventory/gates/avg-lot-card.md` round 1 pass, its two head nits fixed
after it); backlog rows 29 and 38 closed as already done.
NEXT: nothing unblocked is left: backlog rows 14, 37, 52, 53, 55 wait for the owner (AN-149 from the backend, the
backend document, Q685 / Q678 / Q679 / Q688, Q611, Q703). Super Admin last by owner decision, not started. Owner answers still open: Q611, Q674 /
Q684, Q676 .. Q683, Q685, Q688, Q701 .. Q715. Details in [[log]] 2026-12-05 and repo `progress.md` «RESUME HERE».

**Earlier (2026-12-05): phase CF — shared [[ConfirmDialog]] frames as the prototype (audit F2-05): CF1a `068e5722`
(variants lot / shipment / card / lake / ziyan), CF1b `bef8ceea` (app-only confirms 400, Q709 a; Escape / outside-click
rule Q710 a; focus return), CF1F `9fffd52f` (stale focus fallback, field confirms stay open); gate
`docs/inventory/gates/cf1-confirm-frame.md` round 1 fail (1 risk), round 2 pass.** Pushed `eb944d9f..dadc3885`
(vitest 5016, e2e 42 / 42). Q709 / Q710 in `docs/questions/cf.md`.
Then (2026-12-05) backlog row 50: the 26 «not verified» audit rows measured live (1 built AR-21, 25 open;
`docs/inventory/drafts/av-not-verified-a.md`, `-b.md`); row 51: AU5 G-12 fixed `46920af4`, G-11 kept (farm store sync
vs router transition); row 54 stale statuses `ac2adcab`.
Group AV started 2026-12-05 (done, see «Latest» above).

**Earlier (2026-12-04): group AM (audit rows the mock can carry + Texnika leftovers) built, group gate passed — AM1
`f69fa28d`, AM2 `dbcc72d0`, AM3 `3567fdd6`, AM4 `7d8e9e9e`, AM5 `db8560f7`; gate `docs/inventory/gates/am-group.md`
round 1 pass (0 bug / 8 nit; G-1 / G-7 `87445387`, G-5 / G-8 AMF `92368002`, G-3 / G-4 / G-6 kept); backend document 2
Part P `242115b1` (BR-148 .. BR-152, not sent). Pushed `712c405c..87445387` (vitest 324 / 4994, e2e 42 / 42).**
Changes on [[Finance]] (Kassa months and pay schedule chip, void check, Maya sources, old names), [[Orchards and Land]]
(lake tiles), [[Machinery]] / [[Registry]] / [[Alerts]] (fuel tolerance, derived Texnika alerts); AN-377 .. AN-381
([[API Needs]]); Q707 / Q708 built on Default a ([[Open Questions]]).
NEXT: the rest of `docs/process/BACKLOG-2026-12-04.md`: (1) F2-05 shared ConfirmDialog frame (row 49); (2) the live
pass over the 26 «not verified» audit rows (row 50); (3) AU5 gate nits G-11 / G-12 (row 51). Super Admin last by owner
decision, not started (`task_plan.md` «Phase SA»). Owner answers still open: Q688 / Q701, Q678 / Q679 / Q685, Q702 /
Q703, Q704 .. Q708. Details in [[log]] 2026-12-04 and repo `progress.md` «RESUME HERE».

**Earlier (2026-12-04): slice SS1 — shared [[SearchSelect]] keyboard and click-away fixed (`4eeb4dab`, `b5ddd875`,
`c7822a55`); gate `docs/inventory/gates/ss1-searchselect-tab.md` round 1 fail 1 bug (a click on another field was
lost), round 2 pass, closeout G-5 / G-6. Pushed `91ee0d27..80f5183d` (vitest 4938, e2e 42 / 42).** TX push passed too
(`2bea94dc..184b4737`).
NEXT: group AM (audit rows the mock can carry: M-18, Y-8, F-4, F-3, F-7, LND-32, + Texnika leftovers fuel tolerance /
alert kinds if buildable) — inventories `docs/inventory/drafts/am*.md` and `docs/questions/am.md` were being written at
ingest time; then build, one group gate, push, ingest. Then the rest of `docs/process/BACKLOG-2026-12-04.md` (F2-05
ConfirmDialog frame, the 26 «not verified» audit rows, AU5 nits). Super Admin last, not started. Owner answers still
open: Q688 / Q701, Q678 / Q679 / Q685, Q702 / Q703, Q704 .. Q706.

**Earlier (2026-12-04): group TX (Machinery, `/machinery` with «Yanacaq») built and its group gate passed — TX1 .. TX8
(`36324745`, `e89a9092`, `6629902b`, `51394120`, `bbd6458d`, `814a018e`, `16793a5b`, `bd0effcf`), gate
`docs/inventory/gates/tx-group.md` round 1 fail 2 bug / 5 nit, fixes TXF `0814db92` (budget `71c6f473`), round 2 pass;
backend document 2 Part N `513dbcac` (BR-140 .. BR-147, not sent).** New module page [[Machinery]]; AN-369 .. AN-376
([[API Needs]]); Q704 .. Q706 built on Default a ([[Open Questions]]). Nits left: G-3 (shared `SearchSelect` Tab), G-5,
G-6. Push of the group was running at ingest time (result not seen by the ingest).
NEXT: (1) check the TX push result; (2) the `SearchSelect` forward-Tab fix slice (gate TX G-3; `SearchSelect.tsx`
opens on focus, the add row takes the Tab and unmounts on blur; machine «Sürücü», purchase pickers, issue «Kənar
şəxs», and every other picker with an add row); (3) then the backlog `docs/process/BACKLOG-2026-12-04.md`. Super Admin
last by owner decision, not started (`task_plan.md` «Phase SA»). Owner answers still open: Q688 / Q701 (AG), Q678 /
Q679 / Q685 (Audit), Q702 / Q703, Q704 .. Q706. Details in [[log]] 2026-12-04 and repo `progress.md` «RESUME HERE».

**Earlier (2026-12-04): group NT (open gate nits of BF / BF1x / FX5 / DS / AG) closed — NT3 docs `16e92b05`, NT1
`381c46c7`, NT2 `0cdcf0de`; gate `docs/inventory/gates/nt-group.md` round 1 pass (0 bug / 0 risk / 4 nit), the four nits
fixed in NTF `79039938` (budget `981ce572`).** Shared [[Callout]] `readOnly` tone on every view-only banner (now also
Reyestr › Tənzimləmələr and `/alerts`); [[Finance]] supplier button «Yadda saxla» (Q639 a); kvartal wizard refusal and
the catalogue / journal / stock import toasts no longer wait for list refetches ([[Orchards and Land]], [[Registry]],
[[Field Work]], [[Materials and Stock]]). New owner questions Q702 (built a) and Q703 (branch → `main`, Default b) in
[[Open Questions]]. Backlog audit `docs/process/BACKLOG-2026-12-04.md`; TX0 map `98827076` ([[Machinery Logic]],
[[Machinery Fuel Logic]]). Push of NT / NTF was running at ingest time (result not seen by the ingest).
NEXT: group TX (Texnika) in the group run order: inventories TX1 .. TX8 (running at ingest time, per the orchestrator),
then ONE question file `docs/questions/tx.md`, then build TX1 .. TX8, then one group gate, push, wiki ingest. Super
Admin last, not started (`task_plan.md` «Phase SA»). Owner answers still open: Q688 / Q701 (AG), Q678 / Q679 / Q685
(Audit), Q702 / Q703. Details in [[log]] 2026-12-04 and repo `progress.md` «RESUME HERE».

**Earlier (2026-12-04): group AG (Agronomy, `/agronomy`) built and closed — AG1 .. AG6 (`542a062b`, `d1cf783d`,
`153d42b4`, `0e7f51b1`, `9531cb52`, `d266ed50`), gate `docs/inventory/gates/ag-group.md` round 1 fail 1 bug / 1 risk /
6 nit / 1 q, fixes `60755611` (G-1 «Bütün bağlar» view only, G-2 picks folded into `text` on the real backend, G-7),
round 2 fail R2-1 / R2-2, closeout `0aacb2f6` `Result: closed`; backend document 2 Part M Agronomy written `2814eb61`.**
New module page [[Agronomy]]; AN-354 .. AN-367 / BR-126 .. BR-138 ([[API Needs]]); Q686 .. Q700 and Q701 built on
Default a, Q688 «Tövsiyəm» b ≠ built a (gate G-9) ([[Open Questions]]). Push was running at ingest time
(`scripts/parity/ag/out/push-ag.txt`, result not seen by the ingest).
NEXT (owner's queue as given in the orchestrator's ingest brief, 2026-12-04): (1) check the AG push result; (2) the
backend-developer read of backend document 2 Parts L + M (`docs/backend/DOC2-2026-12.md`) and its fixes, then document 2
goes out; (3) the open nits of the BF / BF1x / FX5 / DS gate reports (`docs/inventory/gates/`) as one small gated group;
(4) Super Admin last, not started (`task_plan.md` «Phase SA»: pending). Owner answers still open: Q688 / Q701 (AG),
Q678 / Q679 / Q685 (Audit). Details in [[log]] 2026-12-04 and repo `progress.md` «RESUME HERE».

**Earlier (2026-12-04 morning): groups LGF (Audit follow-ups) and MX (mutation callbacks lost on remount) closed and
pushed `51c88c7a..36b51e52` (pre-push 288 files / 4629 tests, e2e 42 / 42).** LGF `427a732d`: search words → mock-only
`qModule` / `qOperation` / `qField` / `qValue` / `qFrom` / `qTo` (BR-123), finance kind words, field catalogue, «10 000+»,
file cap toast, mock money mask before search / file ([[Audit]] «LGF follow-ups»). MX `35364210`: six sites now answer
from the `mutateAsync` promise ([[Code Conventions]] «The answer comes from the `mutateAsync` promise»; root cause J6-5
`51c88c7a`). One group gate `docs/inventory/gates/lgf-mx-group.md`: round 1 fail 0 bug / 3 risk / 3 nit, round 2 two new
risks, closeout `Result: closed` (`d2ce8961`, `36b51e52`).
NEXT: (1) AG1 .. AG6 one after another on `scripts/parity/ag/BUILD-BRIEF.md` (inventories AG1 .. AG6, map
[[Agronomy Logic]], questions Q686 .. Q700 on Default), full vitest after each; (2) e2e, then the AG group gate, push,
wiki ingest; (3) backend document 2 Part M Agronomy + backend-developer read, then document 2 goes out. Details in
[[log]] 2026-12-04 and repo `progress.md` «RESUME HERE».

**Earlier (2026-12-04): group LG (Audit log, `/audit`) built and its group gate passed — LG1 .. LG4 (`5724c829`,
`aebefe18`, `630a4759`, `977e3a19`), gate `docs/inventory/gates/lg-group.md` round 1 fail 0 bug / 2 risk / 3 nit / 1 q,
fixes `7c58debb`, round 2 pass `8c8c5213`; backend document 2 Part L Audit written (`d2e36cbb`, `b29201e2`), not sent.**
New module page [[Audit]]; AN-347 .. AN-353 / BR-119 .. BR-125 ([[API Needs]]); Q676 .. Q683, Q685 built on Default,
Q678 / Q679 / Q685 have «Tövsiyəm» b ≠ built a, Q685 first ([[Open Questions]]). Agronomy prep done: map
[[Agronomy Logic]], inventories AG1 .. AG6, questions Q686 .. Q700.
NEXT: (1) check the push result `scripts/parity/lg/out/push-lg.txt` («exit 0»; it ran during this ingest); (2) Phase LGF
(`task_plan.md`: LGF1 search words → codes, LGF2 finance kind words / field catalogue / money mask in the mock, LGF3
«10 000+» and «+», LGF4 gate nits R2-1 .. R2-4); (3) AG1 .. AG6 build on `scripts/parity/ag/BUILD-BRIEF.md`, one group
gate, then document 2 Part M. Details in [[log]] 2026-12-04 and repo `progress.md` «RESUME HERE».

**Earlier (2026-12-03 evening): group FF closed — Kassa «Təchizatçısız» line (Q648 b) and the alert balance sign
(FF-h-1), gate `docs/inventory/gates/ff-group.md` round 1 fail (1 risk, 1 q), round 2 pass; DS nits R2-1, R2-2 closed.**
See [[Finance]] «Kassa «Təchizatçısız» line», [[Alerts]] «Alert balance sign», AN-346 / BR-118 ([[API Needs]]), Q674,
Q675, Q684 ([[Open Questions]]).
NEXT: group LG (Audit log, `/audit`): map [[Audit Logic]] done, inventories LG1 .. LG4 done
(`docs/inventory/drafts/lg*.md`), questions `docs/questions/lg.md` Q676 .. Q683; LG1 (route, roles, head, filter bar,
`/v1/audit` mock) built `5724c829` on 2026-12-03 evening, gate pending; build LG2 .. LG4 one after another
(brief `scripts/parity/lg/BUILD-BRIEF.md`), then one group gate, push, wiki ingest; the Audit backend requests go to
backend document 2. Details in [[log]] 2026-12-03 and repo `progress.md` «RESUME HERE».

**Latest (2026-12-03): group DS (Dashboard, `/`) built and its group gate passed — gate
`docs/inventory/gates/ds-group.md` round 1 (two worker-medium, about 13 min) fail 1 bug / 2 risk / 5 nit, fixes
`4d4af12a` `c979afc4` `2332a7d3`, round 2 (about 20 min) pass (`7d45b112`), nits R2-1, R2-2. Pushed `2691255a..7d45b112`
(pre-push 280 files / 4528 tests, e2e 42 / 42).**
New module page [[Dashboard]]: hero cards, signal strip, «Borclar» and year cards, the owner's 05.11 chart, season
yield and «Son əməliyyatlar» (DS1 .. DS5), the `RequireModule` toast on every module (Q664 a); backend gaps shown as
«—» (AN-334 .. AN-345, BR-107 .. BR-117, [[API Needs]]); owner questions Q659 .. Q673 built on Default
([[Open Questions]]). New page [[Real Backend]]: owner rule 2026-12-03 that live checks, gates and e2e also run against
the real local backend; smoke: dashboard, field work, irrigation, write-offs and the 14 registry tabs work on an empty
DB, 13 missing routes, 4 refused parameters and the cookie refresh fail. Owner decision option C ([[Decision Log]] §12):
one complete backend document per finished module set.
Backend document 1 ready: `docs/backend/FINAL-2026-12.md` (merge `ceccbccb`, backend-developer read
`docs/backend/FINAL-2026-12.review3.md` and fixes `9d82fc8a`).
NEXT: (1) owner answers OD-g-6 = Q648 and the backend form of OD-h-12, then the owner sends document 1; (2) the
Audit log (`/audit`)
Phase M logic map before any build. Details in [[log]] 2026-12-03 and repo `progress.md` «RESUME HERE».

**Earlier (2026-12-03): group FX5 closed and pushed — gate `docs/inventory/gates/fx5-group.md` round 1 (two
worker-medium, 30 min) fail on one risk G-4 (import body over 100 KB in UTF-8 bytes), fix `24f14398` + docs
`bed1e66d`, round 2 pass 0 bug / 0 risk (`a77b4b91`); pushed `e84fbe6c..a77b4b91` (pre-push 274 files / 4442 tests,
e2e 42 / 42).**
Water-facts 422 and mail-limit 429 texts, import caps before sending (shared `src/shared/lib/importCaps.ts`), Günəmuzd
rate cap, «Bağ» column read back on the four catalogue imports, pending-salary 403 text in [[Registry]]; geometry
`3.4.5-amount` in [[Orchards and Land]]; loss keys and red negative «Mənfəət» in [[Plantings and Seasons]]; Kassa «son
hərəkət» in [[Finance]]; stock import caps and the late price `3.0.9-2` in [[Materials and Stock]]; journal import 400
in [[Field Work]]. AN-331 .. AN-333, BR-105, BR-106, BR-96 «Bağ» rule ([[API Needs]]). Owner questions Q652 .. Q658,
Q385, Q646, Q651 built on Default a ([[Open Questions]]).
NEXT: pick the next group: owner answers (Q611 waits for the owner), or a Phase M logic map for the Dashboard (`/`,
re-copy the newest owner export into `sources/` first), Audit log (`/audit`) or Aqronomluq before any build. Open nits:
FX5 G-7 .. G-9, G-12, G-13 and the BF / BF1x nits. Details in [[log]] 2026-12-03 and repo `progress.md` «RESUME HERE».

**Earlier (2026-12-02): group BF1x closed and pushed — gate `docs/inventory/gates/bf1x-group.md` round 1 (34 min) fail
1 bug / 4 risk / 5 nit, fixes `fa6021af` `a599bf9f` `09a0e523` `39a66bda` `d9f5b40a`, round 2 (6 min) pass, 4 nits
(`4f7f6833`); pushed `24359ada..4f7f6833` (pre-push 270 files / 4379 tests, e2e 42 / 42).**
Day-labour categories, varieties and task types «İmport» / «İxrac» on the shared `CatalogImportDialog.tsx` in
[[Registry]] (BF1b `6634fa36`, BF1c `5e8091ca`, BF1d `cd201df9`); «Bütün bağlar» export one row per orchard with «Bağ»
last on all four catalogue tabs (Q645 a); audit lines asked of the backend (BR-96 .. BR-104, AN-9). Owner questions
Q641 .. Q645, Q650 built a; Q651 open (default a, built c) in [[Open Questions]].
NEXT: group FX5 per repo `task_plan.md` «Phase FX5» (FX5a 422 water-facts / 429 mail-limit, FX5b import caps, FX5c
geometry / loss `clientUuid` / pending-salary delete, FX5d owner defaults Q385 a, Q646 a, Q651 a): inventories being
drafted, one question file `docs/questions/fx5.md`, then build, one group gate, push, wiki ingest.

**Earlier (2026-12-02): group BF closed — gate `docs/inventory/gates/bf-group.md` round 1 `c2e87905` fail (4 bug / 6
risk), round 2 0 bug / 2 risk (G-22, G-23 fixed `10242f6d`), closeout `c94b79fe` `Result: closed`; pushed
`f10b4934..c94b79fe` (pre-push full suite 267 files / 4348 tests, e2e 42 / 42; the first push attempt hit the known
load flake `contractBW8j6` J6-5, green alone).**
New module page [[Alerts]] (`/alerts` + bell, 36 kinds, six Texnika kinds a fixed mock residual, Q17); materials
catalogue import / export in [[Registry]]; party-less credit tara supplier in [[Finance]]. Open owner questions Q632 ..
Q648 (defaults built, Q649 withdrawn) and Q641 .. Q645 in [[Open Questions]]; BR-90 .. BR-98, AN-326 .. AN-330.
NEXT: build BF1x in group run order: bf1b Günəmuzd kateqoriyaları, bf1c Sortlar, bf1d
Əməliyyatlar import / export (drafts `docs/inventory/drafts/bf1b..d-*.md`, questions `docs/questions/bf1x.md` on
«Default»), tests red first, one group gate, one push, wiki ingest. Details in [[log]] and repo `progress.md`.

**Earlier (2026-12-02, stop point at owner request): group BF fully built, not pushed (16 local commits after
`f10b4934`, last `fc532303`).** BF2a..d alerts `/alerts` + bell (`49e98f81` .. `2dc3fda1`), BF1 materials catalogue
import / export (`244ec01e`), BF3 Q631 a party-less credit tara purchase + supplier written once later (`1bd5b971`);
app bundle limit raised to 727.6 KB in its own commits; BR-90 .. BR-98, AN-326 .. AN-330, new Q640 (default a).
NEXT: full test suite + one `npm run e2e` by hand, then the BF group gate `docs/inventory/gates/bf-group.md` (all six
BF inventories in one brief, two rounds max, closeout), push, wiki ingest; then Q250 a remainder (import / export of
day-labour categories, sorts, operation types). Details in repo `progress.md` «RESUME HERE».

**Earlier (2026-12-02): BX4 done — the one file for the owner is `docs/backend/FINAL-2026-12.md` (read twice by
a fresh backend developer: `FINAL-2026-12.review.md` 108 blocking / 78 minor, `review2.md` 35 blocking / 153 minor,
both answered; coverage 158 / 158). AU5 header global search closed (round 2 pass `4eba44ab`); FF1 / FF2 frontend
fixes closed (gate `ff-frontend-fixes` round 1 and 2 fail, closeout `e935776b` `Result: closed`); pushed `e935776b`
(pre-push 4239 tests in 259 files, e2e 42 / 42); app bundle limit 710 -> 710.5 KB (`bd7c1c98`).** NEXT: the owner
reads FINAL and answers Q611 and Q620 .. Q631 ([[Open Questions]]); any answer that differs from its default changes
only the items its OD names. Not yet built defaults: Q631 a (credit tara purchase without a supplier; built c), Q611 a
(FF-X-5, Finance amounts behind the money toggle; built b). BG-follow items: materials catalogue import (Q250 a),
irrigation alerts, the min-stock alert on `/alerts`. Nits: BG6 G-45 (shared view-only banner), AU5 G-11 / G-12.
Details in [[log]] 2026-12-02 and repo `progress.md` «RESUME HERE» session 10.

**Earlier (2026-12-02): Phase BG closed — all seven domain gates (BG1a, BG1b, BG2, BG3, BG4, BG5, BG6) closed (BG3 by
a round 2 pass, the others by closeouts `Result: closed`, `docs/inventory/gates/bg*.md`); pushed `134f325` (pre-push
4122 unit tests in 246 files, e2e 42 / 42); owner questions Q607 .. Q617, BR-85 .. BR-88, AN-288, AN-289, AN-325; app
bundle 706.5 / 710 KB gzip.** NEXT: AU5 global search (BG2-follow, in build: `GET /v1/search`, AN-25) with its fresh
parity gate (two rounds max) and closeout, push, wiki; then BX4 (final backend document). After BX4 unless it needs
them: materials catalogue import (Q250 a), irrigation alerts and the min-stock alert on `/alerts`; waiting on the
owner: Q611; nit: shared view-only banner style (BG6 G-45). Details in [[log]] 2026-12-02 and repo `progress.md`
«RESUME HERE».

**Latest (2026-12-01, session 5): gates BG1a (registry catalogues) and BG4 (field work + irrigation) closed after
round 2 and closeout (`950367a`); BG1b (registry people / roles / settings) and BG2 (auth, shell, settings) round 1
running.** NEXT: their fixes, round 2, closeouts; then BG3, BG5, BG6; push; wiki ingest; BX4 (final backend
document). Exact steps in repo `progress.md` «RESUME HERE».

**Latest (2026-12-01, stop point, usage limit): BW group gate in progress — BG1a and BG4 round 1 done and their
16 bug / risk findings fixed with tests; pushed `a05cef0`.** NEXT: round 2 of BG1a / BG4, round 1 of BG1b, BG2, BG3,
BG5, BG6, then the final backend document (BX4). Exact steps in repo `progress.md` «RESUME HERE».

**Latest (2026-12-01, clean point): every BW8 group done on backend `main` `cdf4568` (BW8h materials / tara and BW8j
finance / exports closed; no BW8 drift entry left, all pending with a BR); pushed `6ffc9ef`.** NEXT: the BW group
parity gate split by domain (repo `task_plan.md` Phase BG), then the final backend document (Phase BX4, one file, full
detail). Exact steps in repo `progress.md` «RESUME HERE».

**Latest (2026-12-01): owner answers of 2026-11-30 built (Phase OA), backend `main` `cdf4568` reviewed and one request
document `docs/backend/REQUESTS-2026-12.md` written with the owner's seven decisions (the owner sends it), the
frontend moved to the new contract (Phase FX: `/me`, water inside the completion, tenure money, role editor, archived
farm, FERTIGATION lock) and the [[Irrigation]] module built (IR1 .. IR3).** NEXT: OA7, OA8, OA10, OA13 re-checked
against the new contract, the P2 lines of `docs/backend/main-2026-11/FRONTEND_FIXES.md`, BW8h1 leftover, BW8h2 ..,
BW8j, then the BW group gate; exact steps in repo `progress.md` «RESUME HERE» and `task_plan.md` Phase FX.

**Latest (2026-11-22, stop point): BW8h1 done (materials stock / batch / disposal reads on the backend contract; BW8h drift 27 -> 21); everything committed and pushed.** NEXT: fix the BW8h1 390 live-run locators, BW8h2 .. h6, BW8j1 .., then the BW group gate; exact steps in repo `progress.md` «RESUME HERE» (STOP POINT 2026-11-22).

**Latest (2026-11-22): group BW8g done (field work + attendance on the backend contract, BW8g drift 0; no gate yet).** NEXT: BW8h1 .. h6 (materials / tara), BW8j1 .. j9 (finance / exports), then the BW group gate; exact steps in repo `progress.md` «RESUME HERE».

**Latest (2026-11-22): BW8g4 done (field-work PHI, water, options, rights on the backend contract; Q584 a lake gate; BW8g drift 5 -> 1).** NEXT: BW8g5 (attendance), BW8g ingest, BW8h1 .., BW8j1 .., then the BW group gate; exact steps in repo `progress.md` «RESUME HERE».

**Latest (2026-11-21, session 2, stop point): BW8g3 done (field-work completion on the backend contract; «Tamamla»
reads the detail by id; BW8g drift 10 -> 5); everything committed and pushed.** NEXT: BW8g4 (PHI, water, cancel,
options, import, rights; Q582 lake gate), BW8g5, BW8h1 .., BW8j1 .., then the BW group gate; exact steps in repo
`progress.md` «RESUME HERE» (STOP POINT 2026-11-21).

**Latest (2026-11-21, session 2): BW8g2 done (field-work plan on the backend contract; BW8g drift 11 -> 10).** NEXT:
BW8g3 (completion; read the detail by id for crew / staff), g4, g5, BW8h1 .., BW8j1 .., then the BW group gate; exact
steps in repo `progress.md` «RESUME HERE».

**Latest (2026-11-21, session 2): BW8g1 done (field-work journal and work-line reads on the backend contract; BW8g
drift 15 -> 11).** NEXT: BW8g2 (plan), g3 .. g5, BW8h1 .., BW8j1 .., then the BW group gate; exact steps in repo
`progress.md` «RESUME HERE».

**Latest (2026-11-21, session 2): group BW8f done (BW8f4 seasons on the backend contract + reopen 404 fix; BW8f drift
0).** NEXT: BW8g1 .. g5 (field work, attendance), BW8h1 .., BW8j1 .., then the BW group gate; exact steps in repo
`progress.md` «RESUME HERE».

**Latest (2026-11-21, session 2, stop point): BW8f3 done (loss, move, replant, fill and void on the backend contract);
everything committed, NOT pushed (the pre-push run failed under machine load; first job next session: push).** NEXT: BW8f4 (seasons, the last BW8f sub-slice), then BW8g1 ..,
BW8h1 .., BW8j1 .., then the BW group gate; exact steps in repo `progress.md` «RESUME HERE» (STOP POINT 2026-11-21).

**Latest (2026-11-21, session 2): BW8f2 done (planting create, edit, delete on the backend contract).** NEXT: BW8f3,
BW8f4, BW8g .., BW8h .., BW8j .., then the BW group gate; exact steps in repo `progress.md` «RESUME HERE».

**Latest (2026-11-21, session 2): BW8f1 done (plantings list and card on the backend contract).** NEXT: BW8f2 ..
BW8f4, BW8g .., BW8h .., BW8j .., then the BW group gate; exact steps in repo `progress.md` «RESUME HERE».

**Latest (2026-11-21, session 2): group BW8e done (land list, detail, tenure, kvartal writes, lakes on the backend
contract; BW8e drift 0).** NEXT: BW8f1 .. BW8f4 (plantings), BW8g .., BW8h .., BW8j .., then the BW group gate; exact
steps in repo `progress.md` «RESUME HERE».

**Latest (2026-11-21, session 2): BW8e3 done (kvartal create / edit, impact dialog, archive, delete on the backend
contract; BW8e drift 0).** NEXT: BW8e4, BW8f .., BW8g .., BW8h .., BW8j .., then the BW group gate; exact steps in repo
`progress.md` «RESUME HERE».

**Latest (2026-11-21, session 2): BW8e2 done (tenure card, payment schedule and tenure write on the backend contract,
`contractAreaM2`, `ownerName`; BW8e drift 9 -> 7).** NEXT: BW8e3, BW8e4, BW8f .., BW8g .., BW8h .., BW8j .., then the
BW group gate; exact steps in repo `progress.md` «RESUME HERE».

**Latest (2026-11-21, session 2): BW8e1 done (parcel and farm reads on the backend contract, no `status` query; BW8e
drift 19 -> 9).** NEXT: BW8e2 (tenure fields `contractAreaM2`, `ownerName`), BW8e3, BW8e4, BW8f .., BW8g .., BW8h ..,
BW8j .., then the BW group gate; exact steps in repo `progress.md` «RESUME HERE».

**Latest (2026-11-20, session 2, night): role editor RE1 .. RE5 done (role modal with levels and toggles per farm, new /
delete / copy roles, a role per farm, effective permissions per farm in the app and the mock; every 403
FORBIDDEN_SCOPE).** NEXT: BW8e1 .. BW8e4 (land + tenure), BW8f .., BW8g .., BW8h .., BW8j .., then the BW group gate;
exact steps in repo `progress.md` «RESUME HERE».

**Latest (2026-11-20, session 2, evening): group BW8d done (settings, Z-20 lock delegate + notice, users, farm create,
initial investment on the backend contract).** NEXT: role editor RE1 .. RE5, then BW8e1 .., BW8f .., BW8g .., BW8h ..,
BW8j .., then the BW group gate; exact steps in repo `progress.md` «RESUME HERE».

**Latest (2026-11-20, session 2): group BW8c done (parties, import, opening balances, employees, cash permissions on
the backend contract) + fix AU-units; drafts BW8e .. BW8j written (BW8i has no drift); owner questions Q523 .. Q573.**
NEXT: BW8d1 .. BW8d5 (BW8d2 = Z-20), role editor RE1 .. RE5, BW8e1 .., BW8f .., BW8g .., BW8h .., BW8j .., then the BW
group gate; exact steps in repo `progress.md` «RESUME HERE».

**STOP (2026-11-20, owner: internet going down).** Clean point: all pushed, no agent running. NEXT: BW8c1 parties on
the contract (red test file parked in `docs/inventory/drafts/wip/`), then BW8c2 .. BW8d5 (+ Z-20), role editor, BW8e ..
BW8j; exact steps in repo `progress.md` «RESUME HERE».

**Latest (2026-11-20, evening): group BW8b done and pushed (`0162dc5`).** All [[Registry]] catalogues read and write the
backend contract (`api/openapi.json`). NEXT: BW8c parties / employees, BW8d farm scope / settings / users (+ Z-20), the
role editor RE1 .. RE5, then BW8e .. BW8j; details in repo `progress.md` «RESUME HERE».

**Latest (2026-11-20, later): BW8b1 + AU-fix pushed (`143289b`).** Registry catalogue layer and units on the backend
contract; AU pre-gate readers found two quick-add bugs, fixed. NEXT: BW8b2 (in progress) .. BW8b5, Z-20 (draft, Q501 ..
Q504), role editor RE1 .. RE5 (Q481 .. Q492), BW group gate; details in repo `progress.md` «RESUME HERE».

**Latest (2026-11-20, BW8a / BW6 / BW3b): backend contract layer, password page, tara deposit.** BW8a: `api/openapi.json`
(backend `w9` `82533ed`) -> generated types `src/shared/api/openapi.gen.ts` (`npm run api:gen` / `api:check`), mock
contract guard with the drift ratchet `src/mocks/contractDrift.ts` (254 entries, BW8b .. BW8j), `farmId=all` under
«Bütün bağlar». BW6 [[Auth and Shell]] `/parol-teyin-et` (Q473 .. Q477 a). BW3b [[Materials and Stock]] tara deposit in
the kassa (Q467 defaults, mock only, BR-50). Drafts: BW8b registry catalogues (Q493 .. Q499), role editor RE (Q481 ..
Q492). NEXT: BW8b, then the role editor RE1 .. RE5; details in repo `progress.md` «RESUME HERE».

**Latest (2026-11-19, BW2b .. BW7): group BW slices built, no gate.** BW2b names on plantings / land records, BW3a no
automatic tara packaging expense, BW5 «Subicarə», BW4 Manager defaults, BW7 Maliyyə view only under «Bütün bağlar».
Open for the owner: Q463 .. Q480 in repo `MORNING_QUESTIONS.md` (defaults built). NEXT: BW3b deposit (Q467), BW6
password page (draft ready), BW8 codegen; details in repo `progress.md` «RESUME HERE».

**Latest (2026-11-19, BW2b): plantings and land records carry names.** [[Orchards and Land]] kvartals and
[[Plantings and Seasons]] seasons / plantings store the product and sort name they were written with (owner Q450 a,
AN-280 in [[API Needs]]); no `includeDeleted` anywhere. NEXT: BW3a tara (draft `docs/inventory/drafts/bw3-tara.md`),
BW4, BW5 (drafts ready, questions Q464 .. Q472 with defaults), then BW6 .. BW8; details in repo `progress.md`
«RESUME HERE».

**Latest (2026-11-19, BW2a): field-work records carry names.** [[Field Work]] lines (`taskUnit`, `names`), attendance
days and the monthly sheet (`names`) name the catalogue rows they point at (owner Q450 a, AN-280 in [[API Needs]]); the
app no longer sends `includeDeleted` for task types, worker categories, staff. NEXT: BW2b (plantings + land, product /
variety names), then BW3 .. BW8; details in repo `progress.md` «RESUME HERE».

**Latest (2026-11-19, later): Group BW started.** BW0 backend request doc (`docs/backend/w9/BACKEND_REQUESTS.md`,
72 items) and BW1 catalogue names Z-18 ([[Registry]]: «oxşar ad var» note, backend unique key) built and committed,
no gate. NEXT: BW2 (drop `includeDeleted`, names from the record; reader map `docs/inventory/drafts/bw2-readers.md`,
split by module), then BW3 .. BW8; details in repo `progress.md` «RESUME HERE».

**Latest (2026-11-19): real backend (Zami `w9`) compared; owner answered the backend questions.** Reports
`docs/backend/w9/` (213 conflicts, re-checked against the owner's sections 48 .. 52, which replaced the «prototype
canon» rule), whole backend vault re-copied into `sources/uploads/agri/`. Owner answers `docs/questions/backend-w9.md`
(codegen from `openapi.json`, full role editor now, Z-18 names, Z-07 b tara, drop `includeDeleted`, ...). Open
questions: one file `docs/questions/OPEN-2026-11-19.md` (95). Built but not gated: RC, RS, FC, LF, AU1 .. AU4. NEXT:
`task_plan.md` Group BW (BW0 .. BW8); details in repo `progress.md` «RESUME HERE».

### Earlier
**Latest (2026-11-17, session 37): group IM import trio COMPLETE (AR-16, M-04, FW-14).** The shared [[ImportModal]]
(paste / CSV / `.xlsx`, mapping, backend dry run, all-or-nothing save, owner Q160 b) in the registry with a landowner
import and the party «İxrac» ([[Registry]]), the opening stock import `anb` ([[Materials and Stock]]) and the journal
import `fwj` ([[Field Work]]); AN-196 .. AN-201 ([[API Needs]]). Gate registry-import-im: round 1 49 min, round 2 pass
19 min; pushed `c7deb2f` with verify 1669/1669 and e2e 42/42. Nothing in progress. NEXT: the owner picks the next group,
e.g. the Q139 a finance mock scope, or the catalogue tabs AR-02 (which Q189 / Q193 point to); open Q180, Q181 (default
a). See repo `progress.md` «RESUME HERE».

**Latest (2026-11-17, session 35): security audit + fixes.** The `security-audit` skill ran a quick and then a
deep run with a Docker sandbox. Three low auth/i18n defects were fixed with tests (`f0ab6b0`), and the backend contract
gained AN-194 (login CSRF) and AN-195 (CSV formulas on every export) ([[API Needs]]). Reports are outside the repo in
`~/security-audit-skill/shoomla-front/run-2/`. NEXT: unchanged, the owner picks the next group (import trio or Q139 a);
see repo `progress.md` «RESUME HERE».

**Latest (2026-11-16, session 34): group F2 term texts COMPLETE.** The Q128 orchard-term rule on the 133 literal
«kvartal» / «seksiya» texts of Əkmələr, Sahə işləri, Materiallar and Maliyyə, eight slices F2a .. F2g2 ([[Plantings and
Seasons]], [[Field Work]], [[Materials and Stock]], [[Finance]]; AN-192, AN-193). Gate term-f2: round 1 33 min, round 2
pass 13 min. NEXT: the owner picks the next group: the import trio (AR-16, M-04, FW-14) or the Q139 a finance mock
scope; see repo `progress.md` «RESUME HERE».

**Latest (2026-11-15, session 32): group RP registry parties COMPLETE.** Party detail related records and «Mənbə», the
delete dialog's blocked / warn / free states from the live ledger, and the «Bütün bağlar» merged read-only lists
([[Registry]]). Gate registry-parties-rp: round 1 20 min, round 2 pass 11 min. NEXT: the owner picks the next group: F2
term group (Q138: the other modules' literal «kvartal» / «seksiya» texts) or the import trio (AR-16, M-04, FW-14); see
repo `progress.md` «RESUME HERE».

**Latest (2026-11-15, session 31): group F1 follow-ups COMPLETE.** Land and field-work texts carry the orchard term
with no case ending, journal BRİQADA = stored crew text (AN-190), Ziyan / stock mock scope ([[Orchards and Land]],
[[Field Work]]). Gate followups-f1: round 1 19 min, round 2 pass 12 min; pushed with verify 1460/1460 and e2e 42/42.
NEXT: the owner picks the next group: registry parties (AR-09, AR-10, AR-03) or F2 term group (Q138: the other
modules' 133 literal texts); see repo `progress.md` «RESUME HERE».

**Owner decision 2026-11-15: next group = the recommended follow-up group F1** (F1a Q134 term sweep incl. field work, F1b journal crew text, F1c Ziyan / stock mock scope). Next session: «Group run order» steps 1-2 (inventories + live runs, question file `docs/questions/followups-f1.md`). Details: `progress.md` «RESUME HERE».

**Latest (2026-11-15, session 28): group B19 + B20 + B17r COMPLETE.** Field work: detail «Səhər yazan» /
«Tamamlayan» and the linked finance records, below-norm and dose figures, header «İxrac» with the journal `fw` and the
attendance `tabel` CSV ([[Field Work]]); land: kvartal list CSV in the orchard's term and the delete / archive texts
with the term and no case ending ([[Orchards and Land]]); export readers by module (Q131 b, [[Finance]]). Gate
fieldwork-b19-b20: two rounds (22 + 15 min) + closeout, pushed with verify 1420/1420 and e2e 42/42. NEXT: propose the
next group to the owner by «Group run order» (inventories + prototype live runs, one question file). Recommended: a
follow-up group (Q134 sweep of the literal «kvartal» / «seksiya» texts incl. field work, the journal BRİQADA crew
text, the Ziyan / stock screen mock scope); then the registry parties group (AR-09, AR-10, AR-03); later the import
trio (AR-16, M-04, FW-14 import, shared «S6» modal); LND-11 and LND-13 need owner choices first (repo
`docs/inventory/drafts/A4-group-b-open-2026-11-15.md`, `progress.md` «RESUME HERE»). Open: Q134, Q137 (default a);
nits G-4, G-5, G-6, G-13, G-16; bundle entry 225.2 / 230 KB.

**Latest (2026-11-15, session 27 end): group field work B19 + B20 answered, build next.** Owner answers: exports only
for roles that read the module (Q131 b), the kvartal export uses the orchard's own term (Q132 b), texts with a term are
phrased with no case ending and carry the orchard's term (Q128, reworks the B17 delete / archive texts as slice B17r),
the rest default a. NEXT: build B19a, B19b, B20a, B20b, B20c, B17r, then one e2e, one group gate, push, ingest (repo
`progress.md` «RESUME HERE»).

**Latest (2026-11-15, session 27): group B16 + B14c + B17 COMPLETE.** Kvartal detail: rows list, row card «Cərgə N»
with loss lines («Yenidən əkin», void) and the row material share, the sort finder ring, «Sil» that deletes an
unlinked kvartal or archives a linked one with a reason, and the archive section with orchard · when · who · reason
([[Orchards and Land]]). Gate land-b16-b17 pass in two rounds (42 min). NEXT: propose the next group from repo
`task_plan.md` Phase S / `docs/inventory/drafts/A4-group-b-status.md` by «Group run order» (repo `progress.md` «RESUME
HERE»). Open owner questions Q127, Q128 (default a).

**Latest (2026-11-14, session 26): group B16 + B14c + B17, B16b built.** A row pick opens the row card «Cərgə N»
under the attribute card (AN-188): tree total (≈ when estimated, capacity when unplanted), length, section tiles with
their sorts and the «boş — əkmə qeyd et» prompt on that section and row (Q124 a; readers see «boş», Q125 a), the sort
split; the breadcrumb ends «› Cərgə N» ([[Orchards and Land]]). NEXT: B16c loss lines and row materials (design in
repo `progress.md` «RESUME HERE»), then B14c, B17, one e2e, one group gate, one push, one wiki ingest.

**Latest (2026-11-14, session 25): group B16 + B14c + B17, B16a built.** The kvartal rows card lists every row
(sort, live trees or capacity, loss, «sortsuz», «boş · əvvəl …») from AN-19 `row-list`, with the empty-row banner and
the empty-section chips that open the planting drawer on a section (view roles read text only, Q125 a); a row pick is
`?row=n` ([[Orchards and Land]]). NEXT: B16b row card, then B16c, B14c, B17, one e2e, one group gate, one push, one
wiki ingest (repo `progress.md` «RESUME HERE»).

**Latest (2026-11-14, session 24): group B16 + B14c + B17 prepared, build next.** Five inventory drafts (rows
list B16a, row detail B16b / B16c, finder ring B14c, delete / archive B17) in repo `docs/inventory/drafts/`, owner
answers Q123 .. Q126 all default a (`docs/questions/land-b16-b17.md`), API needs AN-17 / AN-19 extended, AN-188,
AN-189 ([[Orchards and Land]]). NEXT: build the five slices without stops, then one e2e, one group gate, one push,
one wiki ingest (repo `progress.md` «RESUME HERE»).

**Latest (2026-11-14, session 23): group FW-19 + owner answers COMPLETE.** FW-19a Aqronom reads «Sahə işləri»
(view, AN-184), FW-19b Operator cancels a pending plan (AN-185), FW-19c attendance tab for Baxış / Aqronom (AN-186),
FW-19d Operator month sheet ₼ masked (AN-187), Q104 b ledger scrolls inside its panel below 1144 px, Q119 a KPI label
«Ağac (tutum)», Q96 b tara focus on a fine pointer only ([[Field Work]], [[Orchards and Land]], [[Materials and
Stock]]). e2e by hand 42/42; one group gate `docs/inventory/gates/fw19-owner-answers.md`: round 1 fail 19 min 8 s
(G-1 bug fixed `2b192ee`), round 2 pass 5 min 23 s; seven inventories complete `2b5ec7e`. NEXT: the next S3 group,
proposed B16 kvartal rows and row detail + B14c detail ring + B17 kvartal delete / archive (repo `task_plan.md` Phase
S, owner to confirm; B16 had no plan entry before), «Group run order» again (repo `progress.md` «RESUME HERE»).

**Toolchain (2026-11-10, ADR 0007):** `npm run lint` is Oxlint + tsrs-lint, `npm run typecheck` is tsrs,
`npm run toolchain:check` runs in verify; pre-commit runs `verify:fast`, pre-push the full verify + e2e (ADR 0008), end every
phase with a full local `npm run verify` + `npm run e2e`; at each slice end also run `npm run lint:eslint` (shadow, task T9 in
`docs/plans/toolchain-oxlint-tsrs.md`).

**Latest (2026-11-09 night): Phase S in the repo `task_plan.md`.** S1, S2 and S4 are done and pushed. S4: every
request button runs through [[useInFlight]] (spinner, one request, the dialog locked while it runs), gate round 2
pass. S3 audit group B: B0 done (AN-155..AN-173), B1 «+ İlkin qalıq» complete 2026-11-10 (gate 2 rounds + closeout,
`3274a59`); B2 Kassa tab rest complete 2026-11-10 (gate round 2 pass); B3 complete 2026-11-10 (F2-02 field material, F2-10 export drawer; each gate 2 rounds + closeout); B4 Anbar figures (M-07, M-08) complete 2026-11-10 (gate 2 rounds + closeout, `f195108`); B5 Gəlir drawer (D-3, D-4, D-6) complete 2026-11-10 (gate 2 rounds + closeout, `88c64c1`; owner question Q78 open, default b); B6 Məsrəf group lines (D-5) complete 2026-11-10 (gate 2 rounds + closeout `5d56d42`). B7 Maya carry and archive (Y-1, Y-3) complete 2026-11-11 (gate 2 rounds + closeout `ae04801`). B8a Gəlir sale «Lotdan götür» (D-1, 17r-4) complete 2026-11-11 (gate 2 rounds + closeout `07f0dbe`). B8b load card lot rows (F2-01) complete 2026-11-11 (gate 2 rounds + closeout `369f8d5`). B9a Materials «Sahədə işlək» group (M-01) complete 2026-11-11 (gate 2 rounds + closeout). B9b orphan field rows (M-06) complete 2026-11-11 (gate 2 rounds + closeout `db69c4d`). B10a Materials stock CSV «Anbar balansı» (M-03) complete 2026-11-11 (gate round 2 pass, `ae37444`). B10b Texnika / Aqreqat machine mirror (M-05, AN-176) complete 2026-11-11 (gate round 2 pass, `14636a3`). B11 Tara (M-02, AN-90; Q49 a) in five slices (`task_plan.md`): B11a tab frame and types table complete 2026-11-11 (gate round 2 pass, `105335f`). B11b balance block and its two modals complete 2026-11-11 (gate 2 rounds + closeout). B11c receipt journal and the receipt detail complete 2026-11-11 (gate 2 rounds + closeout). B11d1 «Tara qəbzi» form core complete 2026-11-11 (gate 2 rounds + closeout `2d1d9c5`; owner Q89 a, Q90 a, Q91 a answered 2026-11-11, Q91 built in B11d2). B11d2 «Tara qəbzi» money toggles complete 2026-11-11 (gate 2 rounds + closeout `0e22a77`; owner questions Q92-Q94 open with defaults applied). B11e1 «Tara sayımı», type delete and «Say balansı köhnə qaldı» complete 2026-11-11 (gate 2 rounds + closeout `9657a78`; owner Q92-Q95 accepted with the defaults). New slice run order (owner 2026-11-11, repo `CLAUDE.md`, [[Working Rules]] 6a): no manual verify before a commit, one push per slice, docs-only work while a gate runs, a narrow round 2 brief. B11e2a tara type form complete 2026-11-12 (gate round 1 fail fixed `94496ff`, round 2 pass, closeout `5c4a704`; owner Q96 open with default a). B11e2b inter-farm block complete 2026-11-12 (gate 2 rounds + closeout `b2528b5`; owner Q97 open with default a); B11 Tara complete. B12a land KPI «Bağ», tenure split and group totals complete 2026-11-12 (gate round 1 fail fixed `5a488cb`, round 2 pass, closeout `5774464`; owner Q98 open default a, Q99 filed default a; [[Orchards and Land]]). B12b «Meyvə · Sort» column, variety band, per-group paging complete 2026-11-12 (gate round 1 fail fixed `5f81d9b`, round 2 pass, closeout `fbf261c`; owner Q100, Q101 open default a). F-B12-1 land empty card body complete 2026-11-12 (gate round 1 pass, closeout `7737cb7`; owner Q102 open default a, maps onto OQ-25). F-B12-2 land ledger and phone card geometry complete 2026-11-12 (ledger as the prototype grid with ARIA table roles; gate round 1 fail fixed `d64c646`, round 2 pass, closeout `2355ec8`). F-B12-3 parcel detail URL and an orchard switch complete 2026-11-12 (404 → that orchard's list, URL kept; gate round 1 fail fixed `952e80e`, round 2 G-5 closed in the closeout `794f0c0`). F-B12-4 and F-B12-5 complete 2026-11-13 (narrow desktop widths: `protoNav` and 47 other script lines open the menu only below 820; top bar avatar padding and phone logo tile; KPI tree value wraps like the prototype; sidebar width transition with nowrap labels; gate round 1 fail fixed `c1688b1`, round 2: land-kpi-narrow pass, shell-narrow closed in the closeout `5a45013`; owner Q105 restated, Q106-Q108 open with default a). B13a land list under «Bütün bağlar» complete 2026-11-13 (LND-07, view only; organisation rollup AN-177; gate round 1 fail fixed `7f4121b`, round 2 pass, closeout `a6a451f`; owner Q109, Q110 open with default a; [[Orchards and Land]]). B13b the kvartal detail under «Bütün bağlar» complete 2026-11-13 (view only, the parcel read without `farmId` AN-22; gate round 1 fail fixed `a89777d`, round 2 G-8 closed in the closeout `79033ea`; owner Q109 extended to the detail, default a; [[Orchards and Land]]). B14a the land sort finder under one orchard complete 2026-11-13 (build `fb13628`, gate round 1 pass, nits closed `b2ab628`; finder read AN-19 mocked, Q112 default a; [[Orchards and Land]]). B14b sort finder hit links, the panel on the kvartal detail and «Bütün bağlar» complete 2026-11-13 (build `3eb7136`, gate round 1 fail fixed `abfb11c`, round 2 pass, nits closed `9af8c94`; finder read without `farmId` mocked AN-22; owner Q111 default a applied, Q114 open default a; [[Orchards and Land]]). Owner 2026-11-14: «Group run order» trial ([[Working Rules]] 6b): the group B14d + B15a .. B15d starts with its inventories and one question file `docs/questions/land-b14d-b15.md`, then builds without stops, one gate at the end. 2026-11-14 session 18: group step 1 done (inventories `docs/inventory/drafts/land-aqronom-reads.md`, `land-detail-cells-b15a.md` .. `-b15d.md`, AN-179 .. AN-183), owner answered the question file `docs/questions/land-b14d-b15.md` (Q115 b, Q104 b, Q105 c, Q96 b changed, rest default a); FW-19 (Aqronom sees Sahə işləri) found missing from the plan and filed. 2026-11-14 session 19: B14d «LND-27» built `5272c20` (Aqronom reads the whole land module, view only; mock AN-178) and B15a built `dfbda8c` (detail cells «Sıxlıq · bar ili», «Su mənbəyi», «Bu sezon su» Q115 b, «Yaradan», lease basis and the contract-area warning; AN-179 .. AN-181 mocked). 2026-11-14 session 20: B15b built `36952f1` (kvartal «Sahədəki materiallar» list and «Anbara qaytar», AN-182 mocked, materials block through a page slot) and B15c built `1c18ba5` («Yararsız» Ziyan / Maya, lock toast). 2026-11-14 session 21: B15d built `6fce7c0` (merged «Tarixçə», AN-183); group gate 2 rounds + closeout `26ee40a` (round 1 11 min 28 s, round 2 19 min 8 s); the group B14d + B15a .. B15d is complete ([[Orchards and Land]]); owner answered Q118 a (one toast, as built). NEXT: the next S3 group from `task_plan.md` (B14c detail ring with B16, Q113; FW-19). Was NEXT: S3 B14d «LND-27» (the owner answer `docs/OWNER_QUESTIONS_2026-11-03.md:438` gives Aqronom the whole land module to read, view only, AN-178; it had fallen out of the plan and the gate found it; its own inventory first), then B15a from the draft `docs/inventory/drafts/land-detail-cells.md` (slices B15a field cells and lease basis, B15b field materials, B15c «Yararsız», B15d timeline; Q115, Q116 open with defaults; AN-179 .. AN-183); B14c the detail ring with B16 (Q113). Was: NEXT B11e2b: the «Bağlararası köçürmə» block (draft `docs/inventory/drafts/materials-tara-interfarm.md`, K-1 .. K-6, extend the MSW seed per its «Seed needs» first). T9 complete: ESLint removed `ca22523` (eslint-plugin-boundaries kept as the Oxlint jsPlugin). The repo `progress.md`
«RESUME HERE» has the commit list; owner questions up to Q77 answered; Q78-Q88 answered 2026-11-11 (owner chose every default).

Next session: read [[Start Here]] first (reading order, rules), then continue from this section. **Owner
2026-11-05, never forget: at most two gate rounds and every bug found and fixed inside them; prototype, code, design
and data are all given, so no error is excused** ([[Working Rules]] «Two rounds, all bugs»). Phase A (audit,
owner 2026-11-03) is running: A3 fixes in owner order under the process guards (screen inventory, fresh-agent parity
gate, verify hook; at most two gate rounds, then closeout, PARITY_GATE «Round limit»). **New since 2026-11-04 (owner,
binding): «Right the first time»** - small slices, a behaviour table from the prototype source line before code,
tests seen red first, own live run with `scripts/parity/` before the gate, no chained gate rounds (repo `CLAUDE.md`
DoD 0, `docs/process/INVENTORY.md` «Behaviour table and tests first», [[Working Rules]]). Done: LND-02 kvartal wizard
(b8eefb9), RTL-ready layout (40ab6d8), Əkmələr parcel panel + loss dialog (7e99525, bfb5a5e closeout, see
[[Plantings and Seasons]]), A3-sys (no app control edits or deletes a system row; rule and AN-136 in [[Registry]]
«System rows»), A3-PLL Kvartallar list + KPIs (`7ab312b`, OQ-27..OQ-29), A3-PD planting drawer slice D1 frame + place fields
(`481a7f2`, OQ-30..OQ-32), slice D2 mode cards + live calculation (`14a1edf`, OQ-33), the prototype logic map [[Planting Drawer Logic]] (`5a1225f`),
slice D3 row ranges + per-range sort + strip (`88080f9`, OQ-34 a, AN-137), slice D4 pre-save banners (`59f64e6`), slice D5
date / age / lifespan, geometry box, save gate and save (`555a875`, AN-138, AN-139; the planting drawer is done), the
logic map [[Season Dialogs Logic]] (`35643e5`) and A3-SZ S1 «Sezonu bağla» with the checks on open (`c61ebc2`, AN-140).
**Owner 2026-11-06: every prototype logic map first, then the building** ([[Working Rules]] «Prototype logic map»). Phase M is complete (2026-11-07, [[log]]): 51 maps under «Prototype logic maps» below; a slice reads only its map and runs its saved live script. A3-SZ S2 «Yenidən aç» (`b513335`) and S3 the sort modal (`63a03f4`) are done (2026-11-07); A3-SZ is complete. A3-PR D the delete confirm (`291eabc`) and R replant (`42539d1`) are done. A3-PR V loss void is done too: A3-PR is complete. Next: the 19 open rows of `docs/AUDIT_2026-11-03.md` group A in the order of `task_plan.md` «A3-rest», FW-07 (`0207ef5`) and FW-02 + FW-03 (the fact text) are done (2026-11-08); FW-04 (the detail piece block) and FW-08 (attendance save rules, `66853b2`, [[Field Work Attendance Dialog Logic]]) are done too; F1 (M-1..M-3, M-6 nisyə detail and targeted payments, `07f3d9c`, [[Finance]]) is done too; LND-04 (lease term, `3730797`, [[Orchards and Land]]) is done too; R1 (registry sort / balance link / card line, `0d79f15`) and F3 (M-4 supplier advance, `0736875`) are done too; AR-28 (no-module sign-in, `60c115a`, [[Auth and Shell]]) is done too; FW-12 (plan attendance gate, `e5fa16a`) and Y-4 (Maya chip, `54c5fa0`) are done too; FW-01a (all-orchards journal, `4410880`, AN-150) is done too; the Maya whole-manat cells and the crew «Ödə» names (`2134f3e`) are done too, FW-01b (attendance under «Bütün bağlar», `6885041`, AN-151) is done too; the wage record detail and the plan check order (`bd16e3b`) and the land material note box (`f062946`) and the plan created toast (`6a98c3c`) are done too; the Maya wage records (`60b7783`) and the FW-01b nits (`f05debd`), the land row groups (`c45af06`) and the journal range (`a63afb2`) and the driver-pay record (`901649f`) are done too, with the nit fixes (`b9c353b`, `78a8e70`, `7bcfee0`): audit group A and its gate rows are complete. Open owner questions run to Q69 (defaults applied). Next: phase A4, audit group B (status scan running); then the new rows from the gates (wage record detail, field-work check order). M-7 waits for owner Q63 / AN-149..M-4, M-6, LND-04 (`task_plan.md` «A3-rest»). The Dashboard map waits for a fresh owner export (repo `docs/design/changes`). Super Admin (phase SA) is last.
Open owner questions: Q56 / OQ-35 (sort modal dates for a role that cannot write) and Q57 / OQ-36 (replant and loss void also in the land row detail), Q58 / OQ-37 (buttons on a move line), defaults applied, in repo `MORNING_QUESTIONS.md`. Latest entry in [[log]]; repo `progress.md`
«RESUME HERE». `.claude/` stays untracked on purpose.

## Start here
- [[Start Here]] - what Shoomla and this frontend are, reading order, end-of-phase routine, outside sources.
- [[Working Rules]] - every owner and working rule with its reason: language, act vs ask, parity method, review, verify.
- [[Decision Log]] - every decision so far by topic, with date, reason and source.

## Overview
- [[Frontend Overview]] - stack, architecture, how to run, repo docs.
- [[Code Conventions]] - folder layout, feature anatomy, apiClient and errors, preview pattern, forms, i18n, MSW, tests, styling, commits.
- [[Module Status]] - one row per product module.
- [[Real Backend]] - running the app on the real local backend (`npm run dev`), demo users, traps of the data, live / scenario / security checks.

## Domain
- [[Product Map]] - every Shoomla module (built or not), backend spec, frontend status, what feeds what.
- [[Glossary]] - domain terms in Azerbaijani with English gloss and where they appear.
- [[Roles and Permissions]] - six roles, demo logins, module and action matrix, money visibility.
- [[Business Rules]] - R-01..R-64, conventions K-xx, QS-xx: what the UI shows, what the backend enforces.

## Design
- [[Design System]] - tokens (colour, type, radius, shadow), breakpoints, prototype-to-class mapping.
- [[UI Patterns]] - every UI pattern with prototype values and the app component; «Dialog close rule» (Q717 a).
- [[Visual Parity]] - owner rule and the measuring method; remaining differences.

## Modules
- [[Dashboard]] - «İdarə paneli» `/`: hero cards, signal strip, «Borclar», year cards, 05.11 «Gəlir və xərc» chart, season yield, recent operations; built 2026-12-03 (DS1 .. DS5), gate passed.
- [[Auth and Shell]] - login, forgot password, session (httpOnly cookie), role nav, orchard switcher, language, mobile nav.
- [[Registry]] - customers, suppliers, landowners: list, detail, form, delete (template module).
- [[Orchards and Land]] - kvartal list, detail, row groups, wizard, tenure, archive.
- [[Plantings and Seasons]] - plantings, losses, replant / fill, seasons close / reopen with maya.
- [[Field Work]] - journal, plan, complete (materials, dose, piece pay, full size, machinery, water, gates), cancel, detail, attendance; done.
- [[Irrigation]] - «Suvarma & Göllər»: Jurnal (logs, cancel), Qrafik (schedules, end / delete / repeat), Göllər (cards, form, archive / delete); built 2026-12-01 (IR1 .. IR3).
- [[Finance]] - kassa, cashbook, payments, Məsrəf, Sərmayə, Gəlir, Maya, salary, period lock; Ziyan, Göndərmələr, Saxlama lotları (mocked); 17a-17q, 17r-1..17r-3b done, 17r-4 next.
- [[Alerts]] - «Xəbərdarlıqlar» `/alerts` and the header bell: chips, period row, «Görüldü» per user, paging, 36 kinds worded from `GET /v1/alerts`; built 2026-12-02 (BF2a .. BF2d), gate closed.
- [[Materials and Stock]] - stock states, batches, purchase, stocktake, price, transfer, tara; stock views, purchase drawer, roles, bulk price, stocktake, transfer, beh done; 16h next.
- [[Audit]] - «Audit jurnalı» `/audit`: readers, search / dates / paging, table and head sort, change line, detail modal, «Audit jurnalı» export, writer-true mock journal; built 2026-12-03 (LG1 .. LG4), gate passed 2026-12-04; follow-ups LGF (search codes, catalogue, counts, money mask) closed 2026-12-04.
- [[Agronomy]] - «Aqronomluq» `/agronomy`: recommendation cards, search, observation feed, «Yeni tövsiyə», «Görülüb», «İş qeydinə çevir», evaluation; «Bütün bağlar» view only; structured create on the real backend since 2026-12-24; built 2026-12-04 (AG1 .. AG6), gate closed 2026-12-04.
- [[Machinery]] - «Texnika» `/machinery`: machine list (Özügedən / Aqreqat), opened card (KPIs, İş tarixçəsi, Xərclər, Dəyər, Baxım), add / edit, service, delete; «Yanacaq» tab (tanks, FIFO, kənar debts, YN journal, purchase / issue / count / return); «Bütün bağlar» view only; built 2026-12-04 (TX1 .. TX8, TXF), gate passed round 2.

## Prototype logic maps
- [[Planting Drawer Logic]] - planting drawer from «Cərgələr» to the save (P:5019-5128, P:13288-13551): ranges, per-range overrides, parsing, R-15 row classes, banners, strip, date / age, save gate and groups.
- [[Season Dialogs Logic]] - sort modal, «Sezonu bağla» (six checks, date errors, reason gate) and «Yenidən aç» (P:1007-1068, P:14416-14518, P:7258-7333).
- [[Plantings Loss Replant Logic]] - replant (blocked / open), loss void, planting delete confirm with the work-entry block (P:6638-6711, P:6926-6946, P:13553-13715, P:13890-13903).
- [[Field Work Journal Logic]] - module head, Jurnal / Davamiyyət, filters, sort, row fields and chips, empty state, 390, roles, «Bütün bağlar», export / import, entry points (P:1199-1204, P:1361-1428, P:9422-9562, P:10992-11058, P:14232-14284).
- [[Field Work Drawer Logic]] - plan drawer: open paths and prefills, Bağ / Tarix, machine / driver warnings, kvartal lines, re-entry warning, eight save gates, entry and audit (P:4976-4986, P:5213-5360, P:13959-14214, P:16619-16664).
- [[Field Work Drawer Crew Logic]] - «İşçilər» card: worker lines, footer figures, piece pay, rate helpers (P:5238-5316, P:8161-8172, P:13969-14047).
- [[Field Work Complete Logic]] - complete dialog: roles, harvest split, measured quantity, norm check, season / window warnings, enabled formula, `confirmFinalize` (P:4691-4974, P:14788-14807, P:14869-15252).
- [[Field Work Complete Materials Logic]] - material blocks, no-material gate, fertigation, dose check, PHI / re-entry / wash warnings (P:4764-4856, P:14905-14935, P:15019-15118).
- [[Field Work Complete Pay Logic]] - piece pay, day wage and payers, water, machine hours, driver pay, fuel (P:4863-4960, P:14955-14995, P:15147-15214).
- [[Field Work Detail Logic]] - entry detail modal by status and the cancel modal «Səhər planını ləğv et?» (P:4498-4639, P:6142-6164, P:14808-14828, P:15254-15392).
- [[Field Work Attendance Logic]] - Davamiyyət tab: today card, month picker, staff / günəmuzd / daily sheets, tabel export, alerts (P:1205-1217, P:1285-1360, P:14519-14547, P:14615-14673).
- [[Field Work Attendance Dialog Logic]] - «Günlük davamiyyət» dialog: 4-day window, banner and «Təsdiqlə», staff picker, günəmuzd rows, save and approve (P:1218-1284, P:14548-14615).
- [[Finance Maya Logic]] - Maliyyə › Maya: season feed, cost pools and R-07g carry, archive chips, attention list, fruit and kvartal tables, forecast columns, roles (P:1563-1681, P:7267-7290, P:12080-12278, P:14388-14414).
- [[Finance Maya Explain Logic]] - «Xərc-izahat — qeyd-qeyd»: rows per source, filters, «PUL HARA GEDİB», paging, line-detail modal, exports (P:1682-1743, P:3237-3257, P:12545-12691).
- [[Finance Lots Logic]] - Saxlama lotları: model and card figures, lot card, close / reopen with the auto Ziyan row, lot blocks of the sale and expense drawers, alerts (P:1929-1979, P:4337-4498, P:12279-12312, P:12389-12465, P:15566-15625).
- [[Finance Lots Dialogs Logic]] - «Yeni saxlama lotu» form: source, sort lines, free stock, over-stock reason, payment, save (P:4267-4334, P:12313-12388).
- [[Finance Ziyan Logic]] - Ziyan journal: rows, filters, stat and month cards, sources that write rows, «Yeni» / «İxrac», roles (P:1982-2059, P:13716-13798).
- [[Finance Ziyan Dialogs Logic]] - detail, add, «İtkinin ₼ dəyəri», «Silinsin?» (P:6614-6636, P:6713-6817, P:13802-13889).
- [[Finance Shipments Logic]] - Göndərmələr: tab, season select, shipment card in the record detail, close / reopen confirm, expense links, alerts (P:1876-1928, P:3477-3530, P:12466-12541, P:15808-15852).
- [[Materials Stock Logic]] - Anbar tab: header İmport / İxrac / Alış, segment, category cards, value strip, state cards, unpriced banner, search, material and location rows, opening-stock import, CSV, roles (P:2894-3011, P:4641-4689, P:7506-7521, P:9405-9575, P:10200-10308).
- [[Materials Stock Dialogs Logic]] - stocktake «— sayım», «Toplu qiymət», inter-orchard transfer, orphan return / loss (P:3923-3957, P:4016-4040, P:6165-6196, P:6475-6555, P:10227-10280, P:14830-14868, P:15429-15477).
- [[Materials Purchase Drawer Logic]] - purchase drawer «Yeni anbar elementi»: fields, checks, save (P:5146-5212, P:13905-13958, P:14216-14228).
- [[Materials Tara Logic]] - Tara tab: model, inter-farm block, balance list, types table, receipt journal, roles (P:3012-3159, P:7413-7462, P:11441-11615, P:11743-11816).
- [[Materials Tara Modals Logic]] - the eight Tara modals (P:3533-3557, P:6198-6474, P:11494-11816).
- [[Land Orchards Logic]] - Bağlar & Torpaq list: header, terminology toggle, empty orchard, KPIs and tenure split, kvartal ledger with paging, sort finder, lakes card, «Yeni bağ» and licence modals, CSV, roles (P:486-531, P:759-905, P:6818-6866, P:8583-8650, P:10581-10600, P:10830-10910).
- [[Land Kvartal Detail Logic]] - kvartal detail: breadcrumb, attribute card, field materials, row groups, «Tarixçə» timeline, «Cərgələr → sort» row list (P:524-660, P:10589-10747).
- [[Land Row Detail Logic]] - «Cərgə N» card: trees, sections, sort split, row share of materials; loss history in [[Plantings Loss Replant Logic]] (P:661-755, P:10748-10828).
- [[Land Tenure Archive Logic]] - tenure and lease terms, contract-area and expiry warnings, «Sil» delete / archive dialog, «Arxiv kvartallar» and «Geri qaytar» (P:852-878, P:6897-6924, P:7942-7949, P:10675-10694, P:13219-13264).
- [[Dashboard Logic]] - «İdarə paneli»: page head and «İxrac», hero cards, signal strip, «Borclar», «Gəlir–xərc · Sərmayə · Ziyan», the «Gəlir və xərc» chart (30.10 copy; the 05.11 change built in [[Dashboard]]), season yield, recent operations, roles, backend routes (P:262-444, P:8689-8813, P:10961-10980, P:14345-14387).
- [[Alerts Logic]] - «Xəbərdarlıqlar»: the `_alAdd` engine and its 36 alert kinds (text, condition, click, contract code), order, «Görüldü», category and below-norm period chips, empty states, bell, roles and money gate, backend mapping and gaps (P:226-229, P:2312-2359, P:14652-14785, P:16874-16879; group BF, 2026-12-02).
- [[Audit Logic]] - «Audit jurnalı»: filter bar (search, date range, «Aralıq tərsdir», count, «Təmizlə»), table and sort, paging, detail modal and diff parts, export, every journal writer (module · action), roles, `GET /v1/audit` mapping and gaps (P:446-484, P:2845-2891, P:10122-10182, P:17143-17152; group LG, 2026-12-03).
- [[Agronomy Logic]] - «Aqronomluq»: head («Açıq: N», «N gecikmiş»), search, recommendation cards (AQ-№, derived status, structured lines, late, linked work, fact, evaluation, execution buttons), «Yeni tövsiyə» and «Tövsiyə görülüb?» modals, «İş qeydinə çevir», «Təsirli oldu» / «Təkrar lazımdır», observation feed, roles, `/v1/agro-tasks` mapping and gaps (P:2232-2311, P:3559-3612, P:11817-11936, P:16867-16872; group AG, 2026-12-03).
- [[Machinery Logic]] - «Texnika»: tab chips «Özügedən · N» / «Aqreqat · N» / «Yanacaq», machine rows, opened card (KPIs, «İş tarixçəsi» / «Xərclər» / «Baxım» / «Dəyər»), add / edit, «Baxım yaz», «Texnikanı sil», per-machine figures, roles, `/v1/machines*` mapping and gaps (P:2519-2599, P:3709-3778, P:11060-11270; group TX, 2026-12-04).
- [[Machinery Fuel Logic]] - «Texnika › Yanacaq»: FIFO engine, tank cards, kənar litre debt, YN journal and detail, tank / purchase / issue / count / return dialogs, `/v1/fuel-*` mapping and gaps (P:2600-2670, P:3780-3990, P:7486-7504, P:11271-11440; group TX, 2026-12-04).
- [[Irrigation Logic]] - «Suvarma & Göllər»: Qrafik (schedule states, form, end / delete), Jurnal (logs + field-work water, cancel), Göllər (lake cards, form, archive / delete), alerts, dead lake-move code, roles, backend mapping and gaps (P:2362-2517, P:3614-3707, P:10310-10587, P:14687-14688).
- [[Finance Tabs Logic]] - Maliyyə sub-tab bar and «Daha çox», heading and buttons per sub-tab, CSV export, roles, drawer frame, helpers, «Kassa icazəsi» (P:1430-1440, P:4411-4444, P:8202-8384, P:8656-8690, P:16618-16665).
- [[Finance Period Lock Logic]] - lock chip, «Dövr kilidi» modal, per-farm lock, open items, every lock check (P:1436, P:3414-3440, P:7754-7759, P:16105-16146).
- [[Finance Income Logic]] - Gəlir sub-tab: sales summary, denominator warning, Yerli / İxrac, other income, «Məhsul qalığı», filters, sales table (P:1441-1561, P:9041-9077, P:14385-14415).
- [[Finance Income Drawer Logic]] - «Yeni gəlir»: sale and other income, stock line, lots, PHI, due date, beh, receiver, tara, save (P:5751-5916, P:15478-15726).
- [[Finance Expenses Logic]] - Məsrəf sub-tab: FIFO status, salary banner, «Veriləcəklər», filters, tables, paging (P:1747-1873, P:9078-9179, P:9283-9306).
- [[Finance Expense Drawer Logic]] - «Yeni məsrəf»: kvartal split lines, shipment / lot links, persons, machine, overdraft, closed-season note, save (P:5921-6031, P:15727-15852).
- [[Finance Salary Logic]] - monthly salary modal: start month, pending groups, pay day, advance, partial pay, save (P:4042-4104, P:11957-12079).
- [[Finance Kassa Logic]] - Kassa & Balanslar: ledger and inter-farm NET, «Bu gün», Alacaq / Verəcək, party and nisyə modals, opening debt, «Qaytar» (P:2055-2202, P:3311-3393, P:9180-9320, P:12755-12872).
- [[Finance Cashbook Logic]] - kassa cards, «Kassa sayımı», «Kassa hərəkətləri» journal, movement detail (P:2203-2226, P:3394-3412, P:6672-6694, P:9321-9396).
- [[Finance Kassa Drawer Logic]] - «Kassa əməliyyatı»: four operations, transfer, debt flag, overdraft, save (P:6080-6129, P:15915-15962).
- [[Finance Investment Logic]] - Sərmayə sub-tab and «Yeni sərmayə» drawer (P:3163-3234, P:6033-6078, P:10912-10972, P:15852-15888).
- [[Finance Payment Logic]] - «Ödə» / «Ödəniş al» modal: entry points, open-item breakdown, warnings, gate, save (P:3259-3309, P:15966-16050).
- [[Finance Record Detail Logic]] - record detail, «TARİXİ DÜZƏLT» and the void modal (P:3441-3531, P:3992-4011, P:16045-16104, P:16267-16319).
- [[Auth Logic]] - login, forgot / sent screens, sign-in checks, user / role / permission helpers, logout, frozen card and support session (P:77-161, P:7536-7571, P:7853-7898, P:8505-8601, P:16712-16742).
- [[Shell Logic]] - breakpoints, header (farm switcher, «Yeni bağ», «Lisenziya», search, language, bell, user), sidebar and role visibility, page head, drawer frame, toasts, persistUser write gate, modal CSS / overlays / z ladder (P:24-74, P:163-287, P:4013-4014, P:6818-6866, P:7536-7600, P:8505-8687, P:14323-14344, P:16620-16791).
- [[Registry Logic]] - Registry frame: tabs, phone «Bölmə», banners, «Bütün bağlar», search, sort, cells, deactivate / restore, system rows, delete, detail and form frames (P:2675-2843, P:4106-4264, P:9577-9760, P:16321-16435).
- [[Registry Parties Logic]] - Müştərilər, Təchizatçılar, Torpaq sahibləri: scope, columns, balance, detail, forms, duplicate rules, deactivate / delete (P:7671-7724, P:9783-9854, P:16443-16472).
- [[Registry Import Logic]] - İmport modal (parse, mapping, rows, preview, save) and Registry CSV export (P:4640-4689, P:9407-9574, P:14289-14320).
- [[Registry Catalog Logic]] - Məhsullar, Sortlar, Əməliyyatlar, Vahidlər, İtki səbəbləri (P:2688-2693, P:7090-7116, P:9623-9958, P:16466-16607).
- [[Registry Catalog 2 Logic]] - Materiallar, Günəmuzd kateqoriyaları, Maliyyə kateqoriyaları (P:2700-2705, P:7117-7134, P:9662-9920, P:16482-16575).
- [[Registry Staff Logic]] - İşçilər: rows, status switch, kassa cell, detail, form with payday rules, delete impact (P:9594-9622, P:10027-10068, P:16540-16550).
- [[Registry Users Logic]] - Sistem girişi & Rollar: users, user form, «Kassa icazəsi», role matrix and modal, `_permOf` (P:2706-2732, P:4145-4179, P:4411-4443, P:10070-10120).
- [[Registry Settings Logic]] - Tənzimləmələr: storage card, setting sections, save / audit rules, salary start month (P:2750-2826, P:9959-10024).

## Components
- [[Shared UI Catalog]] - every export of shared/ui, lib, hooks, i18n, api, config.
- Controls: [[Button]], [[IconButton]], [[Form Controls]], [[SearchSelect]], [[Field]], [[Checkbox]], [[Switch]], [[SearchInput]].
- Display: [[Badge]], [[Callout]], [[Card]], [[KpiCard]], [[PageHeader]], [[Table and CardList]], [[Data States]], [[ComingSoon]], [[Logo]], [[LanguageToggle]].
- Overlays: [[Modal]] (centred card on every width), [[ConfirmDialog]], [[Drawer]], [[Toast]], [[ImportModal]].
- Helpers: [[Format Helpers]], [[useDebouncedValue]], [[useFieldError]], [[useInFlight]].

## Decisions
- [[ADR Index]] - repo ADRs 0001-0006 in full.

## API
- [[API Needs]] - everything the frontend needs from agri-api; first section = what the finished backend answers (2026-12-24).

## Questions
- [[Open Questions]] - open questions with applied defaults, answered ones, source contradictions.

## Log
- [[log]] - chronological record.
