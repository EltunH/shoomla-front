# Clickable rows audit brief (2026-12-20)

Repo: `c:\Users\user\Desktop\Shoomla Front` (React SPA, Tailwind). AUDIT ONLY: never edit `src/`, `e2e/`, `wiki/`.

## Why

Owner bug 2026-12-20: on «Bağlar & Torpaq» at 1280 a click on a kvartal row opened nothing; only the name was a link.
The prototype row has `onClick` on the whole row and `cursor:pointer`. The inventory had accepted «link» as built and
every test clicked the name link. «Row is clickable» is NOT «row has a link»: you must check a click on a part of the
row / card that is NOT the name link or a button of its own (a number, a badge, empty space, the chevron).

Already fixed (skip): `src/features/land/components/ParcelTable.tsx` (land ledger). Known good pattern in the app: the
name link / button stretches over the row with `after:absolute after:inset-0` on a `relative` row
(e.g. `src/features/plantings/components/ParcelPlantingList.tsx:162`, `src/features/alerts/components/AlertRow.tsx:125`),
or the whole card is the link (`src/features/land/components/ParcelCardList.tsx:98`), or the row has its own onClick.

## Your scope

The logic maps named in your task (in `wiki/prototype/`). For each map:

1. Find every list / table / card list whose row or card is clickable in the prototype (map says «row click», «whole
   row», «pointer», «click → detail/drawer/modal», or the prototype markup has `onClick` on the row container). Confirm
   in `sources/agri FMS.dc.html` (or `sources/Super Admin.dc.html`) that the `onClick` sits on the row / card container,
   not only on a name or a button inside it. Cite P:line. Ignore rows whose only click target is an inner button.
2. Find the app component that renders that list (grep `src/features`). Read it: is the whole row / card clickable
   (row onClick, stretched link/button, whole card is a link/button)? At 1280 (table) AND 390 (card list) if they are
   different components.
3. Live check in the app for every row you mark «gap» or «unsure», and for a sample of the «ok» ones (at least one per
   map): app dev server is already running at http://localhost:5173 (MSW mock; do not start or stop any server; never
   run `npm run dev`). Login `sahib@shoomla.az` / `demo1234` (other demo logins in repo `CLAUDE.md`). Write ONE
   Playwright script per group, `scripts/parity/clickable/<group>-check.mjs` (`import { chromium } from
   '@playwright/test'`), that for each list: opens the page, takes the first data row/card, clicks with
   `page.mouse.click(x, y)` at the centre of a cell/area that is NOT the name link (e.g. a number cell), and records
   whether the expected thing opened (URL change, dialog, drawer) and `getComputedStyle(cell).cursor`. Write its output
   to `scripts/parity/clickable/out/<group>-check.txt` and read only the summary. Prototype live check is optional
   (prototype served at http://127.0.0.1:8090/agri%20FMS.dc.html, helpers in `scripts/parity/proto.mjs` `openProto`,
   owner data via env `SHOOMLA_OWNER_DATA="/c/Users/user/Documents/Projects/Layihə analizi və hesabat export
   03.11.26/agri-data-2026-11-03.json"`); use it only where the source is ambiguous.

## Output

Write `docs/inventory/drafts/clickable-rows/<group>.md` with one table:

`| id | screen / list | width | P:line (row onClick) | map line (file:line) | prototype result | app file:line | app now (live: what a click on a number cell does, cursor) | result |`

`result` = `ok` (whole row works) / `gap` (only name or nothing) / `n-a` (reason). Ids `<GROUP>-1`, `<GROUP>-2` ...
Then a short list of the gaps with the app file:line where the row container is, so the fix is mechanical.

Rules: never invent a P:line or file:line, open it. If unsure write «not verified». Cap: about 60 tool calls; if you
reach it, write what you have and list the maps you did not finish. Final reply: the table path, counts ok / gap /
n-a, and the gap list (short). No full test outputs into your context.
