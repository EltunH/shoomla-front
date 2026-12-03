# Brief: DS group gate round 1 fixes

Report: `docs/inventory/gates/ds-group.md` (round 1 fail: G-2 bug, G-6 / G-7 risk, G-1 / G-3 / G-4 / G-5 / G-8 nit).
Read the report rows in full, the inventories they cite, `scripts/parity/ds/BUILD-BRIEF.md` (all its rules apply:
tests red first, live run on mock 5173 AND real backend 5180, pathspec commits, budget raise in its own commit, no
heredoc / `python -c` / `node -e` / `sed -i` — earlier agents of this group broke that rule four times; use the Write /
Edit tools and script files).

## Fix

- **G-2 (bug, DS2-14 / DS2-6):** the S1 «İşçilərə borc» click must open a list whose rows add up to the signal's
  figure (salaried `EMPLOYEE` «İşçi» + day-wage `WORKER` «İşçi / briqada»), as the prototype (P:14368, P:14373,
  P:8325). Find how the Kassa Verəcək filter works (`PayablesSection.tsx`, `BalanceSections.tsx`, `?type=`); choose the
  smallest correct target (e.g. a filter value that keeps both types) without a frontend sum. Test red then green;
  re-run DS2's click table and every other control that reads `?type=` (Kassa Verəcək / Alacaq filters, other links
  into Kassa).
- **G-6 (risk, DS5-9):** a deleted user sort on a season harvest row. Owner Q230 b / AN-221: plantings keep the sort,
  soft delete. Check the real backend (`C:\Users\user\Desktop\Shoomla Backend`, `variety.service.ts:165-190`,
  `catalogue.repo.ts:88-90`, the `season-yield` DTO: does it carry the sort name?) and the existing app pattern for
  deleted names (grep `includeDeleted`, AN-221, AN-325). Show the name if any read in reach gives it; else «—» with an
  inventory row and an AN / BR. Test red then green.
- **G-7 (risk, DS5-24):** recent row of an archived kvartal: use `useArchivedParcels`
  (`src/features/plantings/hooks/useActiveParcels.ts:26-28`) next to the active list in `RecentOperations.tsx:84`,
  `:89`; keep AN-344 for the deleted task type / snapshot. Test red then green.
- **G-8 (nit, definition of done 5):** make the states reachable live in the MSW seed where it does not change other
  screens' figures that existing tests pin: > 7 yield rows, a PARTIAL «yarımçıq» pill, «ləğv» within a farm's first
  five recent rows, the same sort on two farms under «Bütün bağlar». Prefer the season orchards (`sezon@`: «Sezon
  Bağı», «Böyük Bağ») or another seed that the DS cards read only; never fill the empty «Test Bağı» (`yeni@`). Run
  every test file that reads the changed seed. If a state cannot be added safely, say why in the inventory.
- **Docs nits:** G-1 (DS1-9 ends `built` on Q131 b), G-3 (DS2 «Not verified» stale: real backend ran, S5 figures seen
  on the real backend), G-4 (DS3: questions named Q665 / Q671 / Q672, B3-13 «422» not «404», «Not verified» stale),
  G-5 (DS4-28: «Bütün bağlar» with figures is reachable as sahib@; teskilat@ / bos@ zeros are data).

## Finish

- Each fixed inventory row: the fix, test name, live output file. A section «Round 1 fixes» in each touched inventory.
- Commits by pathspec: `fix(dashboard): DS gate G-<n> ...` (code + tests), `docs(inventory): DS gate round 1 fixes`
  (docs). Do not touch `docs/inventory/gates/ds-group.md` (the coordinator does) or `docs/process/PARITY_GATE.md`.
  Do not push.
- Stop well before ~150 tool calls.

## Hand back (short)

Per finding: the fix, the test (seen red), live evidence (mock and real backend), the controls re-checked; commits;
anything not fixed and why.
