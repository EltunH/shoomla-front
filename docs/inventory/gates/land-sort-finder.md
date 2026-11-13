# Gate: land-sort-finder

Date: 2026-11-13
Checked: prototype P:30-36, P:266-272, P:494-526, P:10588-10602, P:10831-10843, P:16963-16980 (slice S3 B14a: the
list under one orchard, rows B-1 .. B-11, B-14, B-15, B-24 .. B-27; I-1 .. I-10, I-13, I-15, I-16, I-18 .. I-25), app
`/orchards` (plus `/orchards/f1k2` and «Bütün bağlar» for the I-23 «Tezliklə» state), widths 1280 / 390, roles app
sahib@, baxis@, aqronom@, muhasib@, menecer@, operator@, yeni@, teskilat@; prototype Sahib, qa-baxis, qa-aqronom,
qa-muhasib, qa-operator; owner data `agri-data-2026-11-03.json`
Result: pass

| id  | severity (bug / risk / nit / q) | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | prototype                                                                                                                                    | app                                                                                                                                    |
| --- | ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| G-1 | nit                             | An orchard whose parcels are all archived: the prototype leaves it out of the finder scope, so the panel has no chip and no hit (it also shows the empty-orchard card); the AN-19 text and the mock take every parcel of `farmId`, archived included, with no such exception, so the same orchard would show the archived sorts as chips. No seed orchard is in that state (not reachable live on either side). Add the exception to AN-19 (or ask the owner) before B14b. | P:10596 `bagIdsL` skips archived kvartals, P:10598 `scopedBagIds`, P:10833 / P:10840 iterate only scoped orchards; P:16974 `landEmptyNewBag` | src/mocks/handlers/land.ts:277 (`db.parcels.filter(farmId)`), src/mocks/plantings.ts:858; docs/API_NEEDS.md AN-19 «archived included»  |
| G-2 | nit                             | Seed need S-3 of the inventory («a sort alive on one parcel and all lost on another of the same orchard») is neither built nor marked dropped. The parcel-level case of Q112 a was checked by setting the pick from the page instead: teskilat@ Sezon Bağı, «Fuji» (f4k1 rows 13-16 all lost) gives the no-hit text, «Golden» gives «Alma bağı · 1-ci kvartal \| cərgə 1–12 · 12 cərgə» (gate-lost.mjs). Doc-only: mark S-3 as done another way or dropped.                | P:10841-10842 (no live check; Q112 open)                                                                                                     | docs/inventory/drafts/land-sort-finder.md «Seed needs» S-3; src/mocks/plantings.ts:880 (parcel-level live check), :885-889 (row-level) |
| G-3 | nit                             | I-1 lists the header button's style but not its hover; the prototype button is `agri-ghost` (`brightness(.955)`). The app is equal live (closed and picked, 1280 and 390: `filter: brightness(0.955)`). Doc-only: name the hover in I-1 or I-21.                                                                                                                                                                                                                           | P:269 `class="agri-ghost"`, P:34                                                                                                             | src/shared/ui/Button.tsx:16 (secondary `hover:brightness-[0.955]`)                                                                     |

## What was checked (all measured, scripts below)

Same steps on both sides, Quba Bağı (sahib@ / owner data Sahib), `gate-measure.mjs`:

| what                                                         | prototype 1280 / 390                                                                                                                                                     | app 1280 / 390                                                                                                                                                           |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| «Filtr» closed                                               | 74×34 at 926,98, pad 8px 13px, #fff / #334155 / #e2e8f0, r 9, 13px/600, gap 7 / 96×38, pad 10px 13px, `flex 1 1 0%`                                                      | 74×34 at 1019,98, the same styles / 127×38, pad 10px 13px, `flex 1 1 28px` (x and phone width: no «İxrac», B18 in `docs/inventory/drafts/A4-group-b-status.md:174`, I-1) |
| «Filtr» hover (closed, picked)                               | `brightness(0.955)`                                                                                                                                                      | `brightness(0.955)`                                                                                                                                                      |
| «Filtr» open, nothing picked                                 | unchanged                                                                                                                                                                | unchanged, `aria-expanded=true`                                                                                                                                          |
| «Filtr: Fuji» / «Filtr: Gala»                                | 104×34 / 110×34, #f0fdf4, #15803d, border #16a34a                                                                                                                        | 104×34 / 110×34, the same colours (390: 127×38, row share)                                                                                                               |
| «Filtr» after unpicking                                      | border rgb(0, 0, 0) (I-22)                                                                                                                                               | border #e2e8f0 (I-22, fresh-render value)                                                                                                                                |
| panel, nothing picked                                        | 984×85 at 266,190; r 13, pad 14px 16px, mb 14 / 362 wide at 14,227                                                                                                       | 984×85 at 266,190, the same box / 362 wide at 14,227 (137 high: 6 chips on 2 lines against 7 on 3)                                                                       |
| head 1280                                                    | icon 15×15 #16a34a at 283,206; «Sort tapıcı» 65×16 13px/700 #0f172a; subtitle 254×14 11.5px #94a3b8; «Təmizlə ×» 55×14 at 1178,206 11.5px/700 #64748b                    | identical positions, sizes and colours                                                                                                                                   |
| head 390                                                     | icon 12×15, title 51×32, subtitle 197×28 at 109,244, «Təmizlə ×» 45×28 at 314,244                                                                                        | identical                                                                                                                                                                |
| chips                                                        | row gap 7 wrap; «Fuji» 62×29, r 8, pad 6px 12px, 12px/600; dot 9×9 r 2; off #fff/#334155/#e2e8f0, on #16a34a/#fff; hover `brightness(0.955)`                             | identical («Fuji» 62×29, Fuji dot rgb(245, 158, 11), Golden rgb(22, 163, 74), Gala rgb(14, 165, 233))                                                                    |
| hits box                                                     | mt 11, border-top 1px #f1f5f9, pt 10, gap 6                                                                                                                              | identical                                                                                                                                                                |
| hit                                                          | 950×31 / 328×31, #f8fafc, border #f1f5f9, r 9, pad 7px 10px, gap 9, wrap; label 12.5px/600 #0f172a `flex 0 0 auto`; runs 12px/600 #15803d `tabular-nums`; cursor pointer | identical box and text styles; cursor auto (no link until B14b, I-11)                                                                                                    |
| long hit at 390 («Rozblov» «cərgə 10, 20, 30, 40 · 4 cərgə») | 328×55, label 137×15, runs 172×15 under it                                                                                                                               | 328×55, label 137×15, runs 172×15 under it                                                                                                                               |
| panel with hits                                              | «Fuji» three hits 984×212                                                                                                                                                | «Fuji» two hits 984×175 (mock data, Q112 a)                                                                                                                              |
| no-hit (Şamaxı, «Fuji» carried)                              | text 950×15 12px #64748b; panel 984×122                                                                                                                                  | text 950×15 12px #64748b; panel 984×122                                                                                                                                  |
| empty orchard (proto Test, app yeni@)                        | panel 984×56 at 266,450, under the card; picked: 984×93 with the no-hit text / 362×72 at 14,506; picked 362×109                                                          | 984×56 at 266,450, under the card; picked (store set from the page): 984×93 with the no-hit text / 362×72 at 14,506; picked 362×109                                      |
| ledger rows / cards outside the panel with a pick (B-25)     | 0 elements with opacity < 1 or an inset ring                                                                                                                             | 0                                                                                                                                                                        |
| scroll width                                                 | 1280 / 390                                                                                                                                                               | 1280 / 390 (every step, error state included)                                                                                                                            |

Edge set, both sides unless marked: same chip again unpicks (B-4); double click on a chip leaves it unpicked (B-5);
another chip replaces the pick (B-6); Escape and a click outside keep the panel (B-7, B-8); «Filtr» closes and keeps
the sort, reopened the chip is still picked (B-9); double click on «Filtr» leaves it open (B-10); «Təmizlə ×» clears
and closes (B-11); keyboard: Enter on the picked chip unpicks it, Tab moves to the next chip, Space picks it; a pick
survives the orchard switch with the Şamaxı chips and the no-hit text (B-14); Şamaxı hits in its own word «1-ci parsel»
(I-16, Q110 a).

App only (no backend in the prototype), `gate-edges.mjs`, `gate-roles.mjs`, `gate-focus.mjs`, `gate-lost.mjs` at 1280
and 390: failed sorts read is an ErrorState inside the panel, the header and page stay usable; closed on the failure
and reopened reads again (second visit); a failed hits read keeps the chips, retry brings the hits; a double click on
retry sends one request; a slow first pick never shows under a later one (Cresthaven 2 s, then Redhaven: Redhaven's hit);
an orchard switch during a hits read shows the new orchard; «Bütün bağlar» and `/orchards/f1k2` show the disabled
«Filtr» with «Tezliklə» (I-23) and the pick and panel come back on the list; another module and back keeps both; a
reload clears both; sign-out then a sign-in as baxis@ without a reload starts with «Filtr» and no panel; a focused chip
keeps its node and focus when the ledger list arrives after it (I-4). Roles: baxis@, aqronom@, muhasib@, menecer@ open
the panel and see hits (prototype qa-baxis, qa-aqronom, qa-muhasib the same); operator@ lands on /field-work with no
module (prototype qa-operator has no «Bağlar & Torpaq»).

Later-slice rows (status and reference only): I-11, I-12, I-14 (B14b) and I-17 (B14c) are `n-a` with «planned slice»,
as land-all-detail I-15 and land-all-orchards I-26 before them; B14b and B14c are in `task_plan.md:558-561`. I-23
`coming-soon` cites AN-19 and AN-22, both in `docs/API_NEEDS.md`; I-7, I-10, I-19 cite AN-19 / AN-40, both exist; Q110,
Q112 exist in `MORNING_QUESTIONS.md:1130, 1153`. Every `built` reference was opened at its line and holds the cited code.
`npx vitest run src/test/landSortFinder.test.tsx`: 21 passed; `npm run i18n:check` ok; `npm run guards` ok.

## Not verified

- A planting or loss write refreshing the open finder live (code: src/features/plantings/api/usePlantingMutations.ts:34,
  src/features/land/api/useParcelMutations.ts:20; test «a parcel or planting write of the orchard marks the finder
  reads stale»).
- A failed fruit-name (products) read under the hits (code SortFinder.tsx:32-33 only).
- The prototype panel subtitle under «Parsel» (P:506 static markup; the app keeps it static, seen on Şamaxı).
- The prototype roles at 390 (run at 1280 only).
- That the 21 tests were seen red before the code (inventory claim; not checkable after the fact).

## Scripts

`scripts/parity/s3-b14/gate/`: `gate-measure.mjs` (proto | app, 1280 / 390), `gate-edges.mjs`, `gate-roles.mjs`,
`gate-focus.mjs`, `gate-lost.mjs` (app), `gate-proto-roles.mjs` (prototype). Outputs were written outside the repo.
