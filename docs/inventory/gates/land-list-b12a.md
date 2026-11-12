# Gate: land-list-b12a

Date: 2026-11-12
Checked: prototype P:490-504, P:759-831, P:10590-10600, P:10850-10896, P:16968-16981, P:7864-7869, P:8826-8840; app
/orchards (Quba Bağı, Şamaxı Bağı, «Bütün bağlar»; yeni@ Test Bağı), widths 1280 / 390, roles sahib, menecer, muhasib,
baxis, aqronom, operator, yeni (prototype: owner + qa-aqronom, qa-muhasib, qa-baxis, qa-operator), owner data
agri-data-2026-11-03.json; code at `8cd16e9` (working tree differs only in line endings under src/)
Round 2 (2026-11-12): re-check of G-1 .. G-5 on fix commit `5a488cb` (working tree differs from it only in line
endings under src/: `git diff --ignore-all-space --ignore-cr-at-eol` empty); see «Round 2» below.
Result: pass

## Round 1

| id  | severity (bug / risk / nit / q) | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | prototype                                                                                                                                                                                  | app                                                                                                                                                                                                                                                  |
| --- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-1 | bug                             | Orchard with no kvartal: the order of the empty-orchard card and the KPI row is reversed, and the inventory says the prototype has the card under the KPI row (I-4 «with the empty-orchard card under it», B-3 «the empty-orchard card under it»). B12a made the KPI row appear for f3 (seed S-1), so it is new in this slice. Fix: the empty card above the KPI row (as P:496 before P:759) and correct I-4 / B-3.                                                                                                             | P:496-504 (`landEmptyNewBag` card) comes before P:759-775 (KPI grid). Live «Test» orchard, `gate-empty.mjs proto`: 1280 card 190-436, KPI grid top 450; 390 card 227-492, KPI grid top 506 | `LandView.tsx:35` renders `LandKpis` before `ParcelList` (`:36`), whose `EmptyState` is at `ParcelList.tsx:45-60`. Live yeni@ Test Bağı, `gate-empty.mjs app`: 1280 KPI grid top 190, empty title top 383; 390 KPI grid top 227, empty title top 626 |
| G-2 | risk                            | Q98 is cited as an owner answer («owner Q98 a») but it is still open. The Aqronom rows apply the default; they must read `deferred (Q98, default a applied)`, not settled behaviour. Places: inventory header lines 8-9, I-5, B-7, Decisions line 68; `docs/API_NEEDS.md:35` AN-22 «(owner Q98 a)». The app behaviour itself matches default a (live below).                                                                                                                                                                    | P:759-851, live qa-aqronom (`roles-proto.mjs 1280`): KPI row «Bağ 1 · Kvartal 38 · … · Mülkiyyət 83% · İcarə 17%», orchard summary and every group summary                                 | `MORNING_QUESTIONS.md:1000-1008` lists Q98 with «Default (to apply in B12a): a)» and no answer; `progress.md:76` «Owner 2026-11-12: Q97 and Q98 stay open for now (answers later); work goes on with the defaults»                                   |
| G-3 | nit                             | Inventory Decisions say the lease colour is a new token `--color-lease`; the code adds `--color-info-bar`                                                                                                                                                                                                                                                                                                                                                                                                                       | P:10863 `#38bdf8`                                                                                                                                                                          | `src/app/styles.css:71-72` `--color-info-bar: #38bdf8`, used as `bg-info-bar` in `LandKpis.tsx`; measured lease segment rgb(56, 189, 248)                                                                                                            |
| G-4 | nit                             | I-7 says the phone fruit heading is #eef2f6; the app heading is #eef2f7 (one unit off, pre-existing `bg-hairline`, not changed in B12a)                                                                                                                                                                                                                                                                                                                                                                                         | P:10893 `background:#eef2f6`, measured rgb(238, 242, 246) at 390                                                                                                                           | `ParcelCardList.tsx` h3 `bg-hairline`, `styles.css:121` `--color-hairline: #eef2f7`; measured rgb(238, 242, 247) at 390                                                                                                                              |
| G-5 | q                               | The group summaries print capacity as «… ağac» («ALMA BAĞI 3 kvartal · 9,7 ha · 14 696 ağac»), where the prototype prints planted trees (P:10594 `kvGeomL` trees = planted, P:10891). The Q13 answer keeps «Ağac (tutum)» for the column and KPI because capacity shown as «Ağac» would overstate the orchard (`MORNING_QUESTIONS.md:212-218`). The orchard summary already uses the same string (`az.json:507`, pre-existing). Mapped onto Q13: should the summaries say «ağac (tutum)»? Blocks only the wording of I-6 / I-7. | P:10891 `thou(ft)+' ağac'`, ft from `kvGeomL(id).trees` (planted, P:10594)                                                                                                                 | `OrchardSummary.tsx` with `land.orchardSummary` «{{count}} {{term}} · {{area}} ha · {{trees}} ağac», `treeCount` = capacity (`schemas.ts` farm rollup / group totals)                                                                                |

## Rows checked and found as the inventory says

Scripts (saved under `scripts/parity/s3-b12/`): `kpi-geo.mjs` (builder's, re-run by the gate: proto 1280 / 390, app
1280 / 390 sahib, app 1280 muhasib / baxis / menecer / aqronom / yeni, app 390 aqronom), `roles-proto.mjs 1280`
(re-run), and the gate's own `gate-empty.mjs`, `gate-states.mjs`, `gate-term-proto.mjs`, `gate-refresh.mjs`,
`gate-scope.mjs`.

- I-1 «Bağ»: prototype value is `scopedBagIds.length` over orchards with a non-archived kvartal (P:10596-10598,
  P:10858); live proto Quba / Şamaxı «1», Test «0». App Quba / Şamaxı «1», Test Bağı «0». Card geometry equal at 1280
  and 390: label (52, 21) 11.5px / 500 rgb(100, 116, 139), value (16, 50) 20px / 700 rgb(15, 23, 42) tabular-nums.
- I-2 split card: label (16, 14) 11.5px / 500; bar (16, 36) 155 × 9 (143 × 9 at 390), radius 5px, rgb(241, 245, 249),
  flex, overflow hidden, mb 7px; segments rgb(22, 163, 74) / rgb(56, 189, 248) with `width: n%`; caption (16, 52)
  11px / 600 rgb(148, 163, 184) tabular-nums, two lines (h 28) and card 94 high at 390: equal on both sides.
- I-3 split rule: P:10855-10856 (own = tenure contains «Mülk», everything else lease, 0 when the area is 0) matches the
  mock `src/mocks/handlers/land.ts:190-196` (`tenure === 'OWNED'`, round, 0 at area 0, lease = 100 − own); the app
  prints both numbers from the rollup (`LandKpis.tsx`).
- B-1 app Quba «Bağ 1 · Kvartal 4 · 11,1 ha · 15 616 · Mülkiyyət 48% · İcarə 52%», bars 74 / 81 px of 155; B-2 app
  Şamaxı «Bağ 1 · Parsel 4 · 9,6 ha · 27 672 · 22% / 78%», bars 34 / 121; prototype values as the inventory states
  (72 / 28, bars 112 / 43; 0 / 100, bars 0 / 155).
- B-3 / I-4 zeros: proto Test and app Test Bağı both «0 · 0 · 0,0 ha · 0 · Mülkiyyət 0% · İcarə 100%», bars 0 / 155, no
  ErrorState (order: G-1).
- B-5 390: grid 175px 175px gap 12, split card alone on row 3 at (14, 427) 175 × 94 on both; app bars 69 / 74 of 143.
- I-5 / B-6 roles: app muhasib, baxis, menecer show «Bağ 1» and «Mülkiyyət 48% · İcarə 52%» and every summary as sahib;
  prototype qa-muhasib / qa-baxis show the KPI row (roles-proto). B-7 aqronom (1280 and 390): no KPI row, no orchard
  summary, group summaries «3 kvartal · 9,7 ha · 14 696 ağac», «1 kvartal · 1,4 ha · 920 ağac» (status: G-2). B-8
  operator: prototype nav has no land (roles-proto); app no nav link, `/orchards` lands on `/field-work`
  (gate-scope). B-9 «Bütün bağlar»: app shows the notice only, no KPI row, no group totals request target.
- I-6 desktop group summary: 11px / 600 rgb(148, 163, 184) tabular-nums, ls normal, tt none, 16 px from the header's
  end edge, both sides. Orchard summary 11.5px at 1280, 11px at 390, both sides.
- I-7 phone group summary: same text style, 12 px from the end edge, both sides (colour of the heading: G-4).
- I-8: the mock sums every active parcel of the product (`land.ts:227-246`), not a page.
- I-9 / B-11: verified live on the prototype now (`gate-term-proto.mjs`): toggling TERMİNOLOGİYA to «Parsel» turns
  every group summary to «4 parsel · 9,8 ha · 15 322 ağac» etc. App Şamaxı (term Parsel): «2 parsel · 7,5 ha ·
  25 072 ağac», «2 parsel · 2,1 ha · 2 600 ağac».
- B-10 app Quba «ALMA BAĞI 3 kvartal · 9,7 ha · 14 696 ağac», «ŞAFTALI BAĞI 1 kvartal · 1,4 ha · 920 ağac»; prototype
  values as the inventory states.
- B-12 (gate-refresh, live): archiving Quba «1-ci kvartal» from its detail turns the KPI row into «Kvartal 3 · 7,2 ha ·
  9 736 · 20% / 80%» and «ALMA BAĞI 2 kvartal · 5,8 ha · 8 816 ağac» on return; restoring it from the archive section
  brings back 4 / 11,1 / 48% / 3 kvartal. Code: `landKeys.groupTotals` sits under `landKeys.farm`, invalidated by
  every parcel and tenure write (`useParcelMutations.ts:13-20`).
- B-26 (gate-states, live): group totals 500 → headers bare, list and KPI row stay, no error UI; rollup 500 → KPI
  ErrorState «Məlumat yüklənmədi … Yenidən cəhd et», orchard summary bare, group summaries stay; retry after recovery
  restores the row. B-27: group totals slowed 4 s → headers bare at 1.8 s, summaries at 5.8 s (sahib 1280, aqronom 390).
- `src/test/land.test.tsx`: 52 tests pass (`npx vitest run src/test/land.test.tsx`); `npm run i18n:check`: parity ok.
- Edge set: the slice adds no input or button (KPI cards, bar and summaries are read-only text), so empty / 0 /
  invalid / hover / disabled / double click / Escape apply only as the zero and failure states above.

## Not verified

- B-4 live (no all-owned orchard in either data set); covered by the B-4 test only.
- B-27 KPI skeleton while the rollup loads (not timed).
- Widths other than 1280 / 390, and the English locale live.
- A long fruit name in the phone group heading (no such product in the mock), so wrapping of the summary next to a
  long label is not compared.

## Round 2

Scope (PARITY_GATE «Round limit» 2): the round 1 fixes of `5a488cb` and the controls that read the changed code. The
fix moved the KPI row from `LandView.tsx` into `ParcelList.tsx` (`kpis` prop, rendered in every ParcelList state), so
the KPI row's place was re-run in every ParcelList state, role, orchard and both widths. Not a full pass.

Scripts: round 1 `gate-empty.mjs proto|app 1280|390`, `empty-card-geo.mjs proto|app 1280|390`, `gate-states.mjs 1280
sahib`, `gate-states.mjs 390 aqronom`, `gate-states.mjs 390 sahib`, `kpi-geo.mjs proto|app 1280|390 sahib «Quba Bağı»
«Şamaxı Bağı»`; new `gate2-order.mjs [width] [login] [farm ...] [--modes=normal,listSlow,listFail]` (vertical order and
page top / bottom of every block of the land list; `listSlow` delays and `listFail` fails only
`GET /parcels?status=ACTIVE`).

| id  | round 1 severity | round 2 status | evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| --- | ---------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-1 | bug              | fixed          | Code: `ParcelList.tsx` renders `kpis` before the skeleton, before the ErrorState, after the EmptyState wrapper `mb-[14px]`, and before the ledger Card; `LandView.tsx:36` passes `canSeeRollup && <LandKpis …/>`. Live yeni@ Test Bağı (`gate-empty.mjs`): order «empty card above KPI» at 1280 and 390 on both sides; title top 281 / 318 on both sides; gap card bottom to KPI grid 14 px on both sides (1280 app 418 → 432, proto 436 → 450; 390 app 471 → 485, proto 492 → 506). KPI row in every ParcelList state: see the state table below; I-4 and B-3 in the inventory now say the card comes first. |
| G-2 | risk             | fixed          | `grep -rn Q98 src docs/API_NEEDS.md docs/inventory/drafts/land-list-b12a.md`: `useLandQueries.ts:19`, `ParcelList.tsx:42`, `schemas.ts:72`, `landListTotals.test.tsx:95` «Q98 open, default a»; `docs/API_NEEDS.md:35` AN-22 «(owner Q98 open, default a applied)»; inventory lines 8-9, I-5 (`deferred`, «Q98 open, default a applied»), B-7, Decisions line 68. `MORNING_QUESTIONS.md:1000-1008` Q98 unchanged, no answer. Leftover outside the named places: R2-2.                                                                                                                                         |
| G-3 | nit              | fixed          | Inventory Decisions line 71 `--color-info-bar`; `src/app/styles.css:72` `--color-info-bar: #38bdf8`; `LandKpis.tsx:63` `bg-info-bar`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| G-4 | nit              | kept (listed)  | Not in the round 2 brief; the inventory I-7 names it as a pre-existing `hairline` difference. Stays a nit.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| G-5 | q                | filed          | `MORNING_QUESTIONS.md:1010-1018` «Q99 - S3 B12a: «ağac» or «ağac (tutum)» in the land summaries (gate land-list-b12a G-5)», default a applied, alternative b; the file ends with it.                                                                                                                                                                                                                                                                                                                                                                                                                          |

### KPI row in every ParcelList state (`gate2-order.mjs`, app, page tops in px)

| state                                               | 1280                                                                                         | 390                                                                 |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| list loaded, sahib / menecer, Quba and Şamaxı       | toggle 161, KPI 190-278, table 293                                                           | toggle 198, KPI 227-521, first group heading 585                    |
| list loaded, muhasib / baxis, Quba and Şamaxı       | read-only callout 165, toggle 215, KPI 245-333, table 348                                    | callout 202, toggle 271, KPI 301-595, first group heading 659       |
| list loading (ACTIVE read delayed 6 s), sahib, both | KPI 190-278, list skeleton 292; after load table 293                                         | KPI 227-521, skeleton 535; after load heading 585                   |
| list read failed (ACTIVE 500), sahib, both          | KPI 190-278, ErrorState 292-474, lakes after it                                              | KPI 227-521, ErrorState 535-717                                     |
| empty orchard, yeni@ Test Bağı                      | empty card 190-418, KPI 432-520                                                              | empty card 227-471, KPI 485-779                                     |
| empty orchard while loading / failed, yeni@         | KPI 190-278, then skeleton 292 / ErrorState 292 (the empty card only after the list answers) | KPI 227-521, then skeleton 535 / ErrorState 535                     |
| aqronom, Quba and Şamaxı: loaded / loading / failed | no KPI row; callout 165, toggle 215, table 246 / skeleton 245 / ErrorState 245               | no KPI row; toggle 271, heading 351 / skeleton 301 / ErrorState 301 |
| «Bütün bağlar», sahib and aqronom                   | notice only (165, aqronom callout 165 + notice 220); no toggle, KPI or list                  | notice only (202; aqronom 202 + 276)                                |

Prototype, list loaded (`kpi-geo.mjs`, Quba and Şamaxı): KPI grid at y 190, 984 × 88, 5 columns, gap 12, mb 14 at 1280;
y 227, 362 × 294, 175 px × 2, gap 12, mb 14 at 390. App sahib: the same boxes on both orchards, values «Mülkiyyət 48% ·
İcarə 52%» (Quba) and «22% · 78%» (Şamaxı) against the prototype's 72 / 28 and 0 / 100 from the owner data (data
differs, as in round 1). Request states of the rollup and the group totals (`gate-states.mjs`) unchanged from round 1:
groups 500 → bare headers, list and KPI stay; groups slow → summaries at 5.8 s; rollup 500 → KPI ErrorState with
retry, retry restores the row (sahib 1280 / 390); aqronom 390: no KPI row and no retry in any mode. The loading and
failed states have no prototype counterpart (local data, B-26 / B-27 n-a); the order KPI then list body is the same as
before the fix.

### Builder claim on the remaining KPI offset (inventory «Gate round 1 fixes», G-1)

`empty-card-geo.mjs`, empty card on Test (proto) / Test Bağı (app):

| part                        | proto 1280           | app 1280       | proto 390    | app 390      | P:line |
| --------------------------- | -------------------- | -------------- | ------------ | ------------ | ------ |
| card top, padding, border   | 190, 34 / 22, dashed | equal          | 227, equal   | equal        | P:497  |
| title box (offset in card)  | (386, 91) 213 × 19   | equal          | (75, 91)     | equal        | P:499  |
| description height, line h. | 39, 19.375 px (1.55) | 31, normal     | 58 (3 lines) | 47 (3 lines) | P:500  |
| gap description to button   | 14 (gap 10 + mt 4)   | 10             | 14           | 10           | P:501  |
| button height, font         | 38, 13.5px / 700     | 32, 13px / 600 | 38           | 32           | P:501  |
| card height                 | 246                  | 228 (−18)      | 265          | 244 (−21)    |        |
| card bottom to KPI grid     | 14                   | 14             | 14           | 14           | P:497  |

Judgement: «only from the card body» is right: card top, padding, title and the 14 px gap are equal, and the whole
offset (18 px at 1280, 21 px at 390) is inside the card. The breakdown is incomplete: line height 8 (11 at 390) and
button 6 make 14, not 18; the other 4 px is the button's `margin-top:4px` (P:501). «Belongs to LND-29» holds only for the
texts: LND-29 (`docs/AUDIT_2026-11-03.md:400`) is a COPY row, «Texts: … empty state», and names no style; the line
height 1.55 (P:500) and the CTA box (padding 11px 20px, 13.5px / 700, radius 10, margin-top 4, P:501; also
`docs/design/PATTERNS.md:42` «Empty-state CTA») are recorded in no audit row or inventory (grep of `docs/AUDIT_2026-11-03.md`,
`docs/inventory`). The card body predates B12a (the shared `EmptyState` and default `Button`), so it is not a B12a
regression: R2-1.

### Test

`npx vitest run src/test/landListTotals.test.tsx src/test/land.test.tsx`: 2 files, 61 tests passed (83 s). The new test
«B-3 (gate G-1): on an orchard with no parcel the empty card comes before the KPI row (P:496, P:759)» checks
`compareDocumentPosition` of the empty title and the split caption; with the round 1 code (`LandKpis` before
`ParcelList` in `LandView.tsx`) the caption precedes the title, so the assertion would fail (code read; the gate did not
run it against `8cd16e9`).

### New findings

| id   | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | prototype                                                                                           | app                                                                                                                                            |
| ---- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| R2-1 | nit      | The inventory note on the 18 px KPI offset (`land-list-b12a.md` «Gate round 1 fixes», G-1) leaves out the 4 px button `margin-top` (its parts add to 14) and files the whole card body under LND-29, a text-only row. The style differences (description line height 1.55, CTA 11px 20px 13.5px / 700 38 px, margin-top 4) are tracked nowhere. Pre-existing `EmptyState`, not a B12a regression. Fix: name all three parts and give the style difference its own row or owner. | P:500 `line-height:1.55`; P:501 `padding:11px 20px;font-size:13.5px;font-weight:700;margin-top:4px` | `EmptyState.tsx:13` `gap-[10px]`, `:20` text without line height, action = default `Button`; measured above (card 228 / 244 against 246 / 265) |
| R2-2 | nit      | Two stale wordings left outside the places G-1 / G-2 named: `progress.md:59` still says «so Aqronom sees them, owner Q98 a)», and the B12 draft `docs/inventory/drafts/land-list-b12.md:47` (I-4) still says «with the empty-orchard card under it» (rows moved to the B12a draft, but the wrong text stays). Fix: «Q98 open, default a» and «under the empty-orchard card» (or strike the moved rows).                                                                         | P:496 before P:759                                                                                  | -                                                                                                                                              |

### Not verified in round 2

- The read-only callout and toggle positions for muhasib / baxis against the prototype's qa-muhasib / qa-baxis (not changed
  by the fix; `LandView.tsx` callout untouched).
- The new test run red against `8cd16e9` (code read only, see «Test»).
- Note for the scripts: `gate-empty.mjs` reports the app `emptyCard` box as the title (h 19) because Tailwind's
  preflight gives every element `border-style: solid`; `empty-card-geo.mjs` (border width) and `gate2-order.mjs`
  (dashed) find the card itself.
