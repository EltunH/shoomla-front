# Brief: build one slice of group OA (the owner's answers of 2026-12-06)

Group OA (`task_plan.md` «Phase OA»). The owner answered every open question on 2026-12-06
(`docs/questions/owner-open-2026-12-05.md`; each answer also sits on the «Cavab:» line of its own question file). Most
answers keep what is built; this group builds the ones that differ. Slices are built one after another; the prompt names
yours. General build rules: `scripts/parity/tx/BUILD-BRIEF.md` (read it whole) and `scripts/parity/av/BUILD-BRIEF.md`
(read it whole: the «Differences», «Rules» and «Shell» sections apply here word for word, with `av` → `oa`).

| slice | answers                                    | question file and the built state you change               |
| ----- | ------------------------------------------ | ---------------------------------------------------------- |
| OA1   | Q678 b, Q679 b, Q677 b                     | `docs/questions/lg.md` (Built lines name LG1 .. LG4 code)  |
| OA2   | Q674 b, Q684 b                             | `docs/questions/ff.md` (Built a, FF1)                      |
| OA3   | Q688 b                                     | `docs/questions/ag.md` (Built a, AG4 / AG5)                |
| OA4   | Q611 (owner's own rule, below)             | `MORNING_QUESTIONS.md` Q611 (read only; Built b)           |

## What each answer means

- **Q678 b**: the audit list reads the header orchard: `farmId` of the selected orchard on the list query and on the
  «Audit jurnalı» export; «Bütün bağlar» sends none (every orchard of the reader). Re-read when the orchard changes.
  The backend already takes `farmId` (check the audit query DTO in the backend before coding).
- **Q679 b**: «Audit qeydinin təfsilatı» closes on Escape and on an outside click too (it is read only); focus goes
  back to the row's «Bax» as today.
- **Q677 b**: add the backend's module, operation and «Rədd» (refusals only) filters to the audit filter bar, next to
  the date range and search. Owner: «UI nəzərə alınmalıdır: nə mobildə, nə desktopda problem çıxmamalıdır». No
  prototype exists for them: use the app's existing filter controls (`FILTER_CONTROL`, the select / chip patterns of
  other list screens, `docs/design/PATTERNS.md`) so they look native; at 390 they must wrap or collapse without
  horizontal scroll or overlap; at 1280 one tidy row if they fit. Values: the backend's query params and codes (read
  the backend audit controller / DTO, `src/modules/audit/`); labels from the existing `audit.modules` / operation words.
  «× Təmizlə» clears them too; the export follows the filters (it already sends the current filter). Inventory rows for
  each new control with its own behaviour table (empty, one value, combined with search and dates, clear, paging back
  to page 1, 390 layout).
- **Q674 b**: the dashboard «Verəcək» total also counts the supplier-less (no party) payable debt, as Kassa does. The
  app never adds it up: the mock's dashboard figure includes it (from the mock's own data), the app shows the backend
  figure; BR: the backend's dashboard payable includes the no-party debt (or a separate field the dashboard shows,
  your call after reading `dashboard.service.ts` in the backend; say which in the BR).
- **Q684 b**: in «Bütün bağlar» the Kassa «Verəcək — kənar» list shows one «Təchizatçısız» row per orchard, with the
  orchard name, as the party rows do (prototype P:8317). Mock sends a per-orchard breakdown (schema field nullable /
  optional); when the backend sends only the single total, today's single row stays. BR for the breakdown. Q675 a
  still holds (rows at the end, «Hamısı» / «Təchizatçı» chips only).
- **Q688 b**: in the agronomy recommendation form the quarter (kvartal / the orchard's own term, Q128) is optional,
  with a first choice «— bütün bağ» (term-aware wording, as other pickers do); saving without a quarter sends no
  `parcelId`; the list / card shows the whole-orchard recommendation readably. Remove the «Doldurun: kvartal» block.
  The backend already allows it.
- **Q611 (owner rule, verbatim gist)**: «Maliyyəyə Baxır səviyyəsi olan rolda pulu gizlət düyməsi olmamalıdır, çünki
  Maliyyə haqq-hesab üçündür. Pul məbləğini görmürsə, Maliyyə avtomatik bağlıdır; Maliyyəni açmaq istəsə, toast
  çıxsın ki, bu rol pul məbləğini görmür, Maliyyəni görə bilməz (mətni sən düzəlt).» So, in the role editor (find it:
  grep the toggle's i18n key and `seesMoney`):
  1. Finance level ≥ «Baxır» ⇒ the «Pul məbləğlərini görür» toggle is not shown and the role's money is on.
  2. Money off ⇒ Finance is «Yox» (no access) and cannot be raised: trying to raise it shows a toast, suggested text
     «Bu rol pul məbləğlərini görmür, ona görə Maliyyəni aça bilməz. Əvvəlcə «Pul məbləğlərini görür»ü yandırın.»
     (improve if the editor's wording differs; az + en).
  3. Turning money off while Finance ≥ «Baxır» is impossible (toggle hidden); to switch money off, Finance goes to
     «Yox» first.
  4. Existing data (mock seeds, roles loaded from the backend) with Finance ≥ «Baxır» and money off: shown and treated
     as money on; the mock fixes its own seed. Finance screens then need no money hiding (the Q611 a «—» work is
     dropped).
  5. BR: the backend enforces the same rule on role save (422 with a rule id) and `seesMoney` stays consistent; write
     what the backend must do. Check the backend's role / grant code (`grant-rules.ts`, custom roles) first and cite
     it.
  Prototype has no separate toggle (P:7871 money = Finance ≥ view): the rule is close to it.

## Your inventory first

`docs/inventory/drafts/oa<n>-<area>.md` before code (format as the AV brief): one row per answer and per control it
touches, behaviour table, tests to write first, header `Gate: docs/inventory/gates/oa-group.md`. Fill the «Built:» line
of the question (append «; OA<n> 2026-12-06: …» to it; never touch «Cavab:»). Q611 is in `MORNING_QUESTIONS.md`, which
you must not edit: put the Built text in your report.

## Numbers

Next free AN / BR after AN-384 / BR-155 (grep the highest first; an earlier OA slice may have used some). Bundle: app
804.7 / 804.8 KB, mock 344.4 / 344.4 KB, finance chunk 239.8 / 245 KB; raise a limit only in its own `chore(budget)`
commit before the code commit. Commit message `fix(<area>): OA<n> <what>` or `feat(<area>): OA<n> <what>`.

## Rules (repeat in every report)

As the AV brief «Rules» and «Shell» sections, verbatim, with `scripts/parity/oa/out/oa<n>-*.txt` for outputs. Shell ban
again: never heredoc, no `python -`, no `python -c`, no `node -e`, no `node -p`, no `sed -i`, no `printf >>`, no
`echo >>`, no `cat >`, no `<<<`, no PowerShell Set-Content, nothing that reads stdin; every file change with Edit /
Write. Commit by pathspec only; never stage `docs/process/PARITY_GATE.md`, `src/mocks/machinery.ts` (an uncommitted
change that is not yours), `progress.md`, `task_plan.md`, `MORNING_QUESTIONS.md`. Do not push.
