# Gate: land-sort-finder-links

Date: 2026-11-13
Checked: prototype P:262-290, P:500-530, P:10585-10605, P:10625-10640, P:10828-10846, P:16960-16980 (markup and logic,
and live), app `/orchards`, `/orchards/f1k1`, `/orchards/f1k3`, `/orchards/f2k3`, `/orchards/f4k1`, `/orchards/f1k4`
(archived through the app) under one orchard and «Bütün bağlar», widths 1280 / 390, roles app sahib@, baxis@,
aqronom@, operator@, teskilat@, bos@, sezonbaxis@ / prototype default owner, qa-baxis@qa.az, qa-aqronom@qa.az,
qa-operator@qa.az, owner data agri-data-2026-11-03.json
Result: fail

| id  | severity (bug / risk / nit / q) | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | prototype                                                                                                                                                                                                                                                                                                           | app                                                                                                                                                                                                                                                          |
| --- | ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| G-1 | risk                            | I-17 / B-22 (Aqronom: hits are text, no detail) is `deferred` on Q98, but Q98 (`MORNING_QUESTIONS.md:1000-1008`) is open and only about the KPI row and group totals; it does not decide detail access. The existing answer from the sources, LND-27 (`docs/OWNER_QUESTIONS_2026-11-03.md:438`), says the opposite: «Aqronom reads Bağlar & Torpaq fully (list and detail), view only; the backend's list-only / 403 is an API need». PARITY_GATE point 2: a `deferred` row needs an owner answer that exists and says that. Not a new `q` (LND-27 answers it). The same wrong citation was already flagged once (gate land-all-detail G-4). Fix: follow LND-27 (Aqronom hit is a link and the detail opens, the 403 an API need), or cite a real owner decision that overrides LND-27. | P:10843 (`open` has no role check); live qa-aqronom: the hit opens «QA-SEZON › Alma bağı › 1-ci kvartal» (`finder-proto-b.mjs 1280` / `390`, step 4)                                                                                                                                                                | `src/features/land/components/SortFinder.tsx:53` (div), `src/features/land/permissions.ts:7` (`LIST_ONLY`); live aqronom@ one orchard and «Bütün bağlar»: hits `DIV`, click stays on /orchards (`gate-app.mjs` S12, `finder-app-b.mjs` step 4, 1280 and 390) |
| G-2 | nit                             | Scroll after a hit click: the prototype keeps the page where it was; the app jumps to the top on the first visit of a kvartal (the detail skeleton makes the page 900 high, the scroll clamps to 0) and keeps the place only when the detail is cached. Inconsistent, and no inventory row covers it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | P:10843 (state only); live scrollY 120 before and after the click, breadcrumb y 260 (1280) / 385 (390) (`gate-proto.mjs` P1)                                                                                                                                                                                        | first visit f1k3: scrollY 120 then 0, document 1049 then 900 while loading; second visit f1k3: 120 stays (`gate-app-scroll.mjs` 1280 and 390; `gate-app.mjs` S7)                                                                                             |
| G-3 | nit                             | Chip order under «Bütün bağlar»: the prototype takes sorts first-seen over the kvartals in creation order across orchards; AN-19 (`docs/API_NEEDS.md:32` «in its orchard order») and the mock take them orchard by orchard. Owner data: Quba-only «Elegant Lady» comes after Şamaxı's «Mədrəsə, Bayanşirə». The hits follow the same prototype loop (P:10840); in the owner data their order is the same either way. I-9 / I-10 do not record the difference. Fix: write the prototype rule into AN-19 and I-9 / I-10, or list it as a deliberate difference.                                                                                                                                                                                                                           | P:10833 (`Object.keys(this.kvartals)` filtered by `scopedBagIds`), P:10840; live chips «Fuji, Rozblov, Golden, Gala, Cresthaven, Redhaven, Mədrəsə, Bayanşirə, Elegant Lady, QA-Aport, …» (`gate-proto.mjs` P3); Quba chips include Elegant Lady, Şamaxı chips are Mədrəsə, Bayanşirə (`finder-proto-b.mjs` 1b, 1g) | `src/mocks/handlers/land.ts:275-284` (orchard order), `docs/API_NEEDS.md:32`                                                                                                                                                                                 |
| G-4 | nit                             | Keyboard: after Enter on a hit link, focus falls to `BODY` (the panel mounts again on the detail page), and the next Tab goes to «Filtr: Fuji». App only (prototype hits cannot take focus, I-19), but the hit list is still there and focus could stay on it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | P:514 (no tabindex; live Tab skips the hits, `finder-proto-b.mjs` step 5)                                                                                                                                                                                                                                           | `gate-app.mjs` S16 at 1280 and 390: «after Enter: /orchards/f1k1 focus BODY», «next Tab: BUTTON «Filtr: Fuji»»                                                                                                                                               |
| G-5 | nit                             | I-2 cites AN-22 for «the read without `farmId`», but the AN-22 row (`docs/API_NEEDS.md:35`) does not name the variety-finder read; only AN-19 (line 32) does. A backend reader of AN-22 will not find it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | -                                                                                                                                                                                                                                                                                                                   | `docs/API_NEEDS.md:35`                                                                                                                                                                                                                                       |
| G-6 | nit                             | Draft «Differences left on purpose» says the prototype breadcrumb gap is «margin 14 + 4». In fact the breadcrumb `margin-bottom: 14px` and the next block's `margin-top: 18px` collapse to 18. The «Not verified live» line about the 1280 gap is now measured: 18 on both sides.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | live crumb y 380 h 16, next block y 414 mt 18 (1280); crumb y 505, next y 539 (390) (`gate-gap-roles.mjs`)                                                                                                                                                                                                          | crumb y 343, next y 377, gap 18 (1280); crumb y 432, next y 466 (390) (`gate-gap-roles.mjs`)                                                                                                                                                                 |

## Rows checked (no finding)

- Builder scripts re-run unchanged: `finder-proto-b.mjs` and `finder-app-b.mjs` at 1280 and 390. The output matches the
  committed `out/out-*-b-*.txt` line for line (first 400 characters per line diffed).
- I-1 / B-1: «Filtr» on the detail is enabled, `aria-expanded=false`, 74×34 at 1019,98 (1280) and 127×38 (390),
  white, #e2e8f0.
- I-3 / B-2: the panel is the first block on the detail at 266,154 / 14,191, the breadcrumb right under it, margin-bottom 14. View role: the banner is above the panel (app panel y 209 against the prototype's 197 at 1280, y 265 against 236
  at 390, because of the app banner height; recorded in the draft table at 1280).
- I-4: the hit box is the same on both sides: 950×31 / 328×31, bg rgb(248,250,252), border rgb(241,245,249), radius 9,
  padding 7px 10px, label 12.5px/600 rgb(15,23,42), runs 12px/600 rgb(21,128,61), `cursor: pointer`, no change on hover
  (`gate-proto-hover.mjs`, `finder-app-b.mjs` 1a).
- I-5 / I-6 / B-3 .. B-6: a hit opens /orchards/f1k1 with the panel and «Filtr: Fuji»; the same hit again stays; another
  hit opens /orchards/f1k3, also on a double click; under «Bütün bağlar» a double click opens /orchards/f2k3. Prototype
  P6: a double click opens «3-cü kvartal».
- I-7 / B-12 / B-13: the archived f1k4 hit links to /orchards. Clicked on the list the page stays; clicked on a detail it
  goes to /orchards with the panel and «Filtr: Cresthaven» (prototype 2d the same).
- I-8 / B-7 .. B-9: chip, «Filtr» and «Təmizlə ×» on the detail behave as on the list; the address stays /orchards/f1k3.
  Escape and an outside click leave the panel open on both sides (P2 / S8). «Təmizlə ×» hover is `brightness(0.955)`
  on both sides (P7 / S18).
- B-10: the breadcrumb orchard leads to /orchards with the panel kept. Under «Bütün bağlar» it leads to the «Bütün
  bağlar» list with the panel kept, as in the prototype (P5 / S10).
- I-9 / I-10 / B-14 / B-15: under «Bütün bağlar» there is one read without `farmId` (S1 log: `/parcels/variety-finder`
  once). Chips are one per name. Hits carry «{orchard} · …» (Q111 a), each hit in its own orchard's word («1-ci parsel»).
- I-11 / B-16: a Şamaxı hit under «Bütün bağlar» opens /orchards/f2k3 with no write button; the header stays «Bütün
  bağlar».
- I-12 / B-17: checked in the code only (`src/mocks/handlers/land.ts:281-284`, P:10596). No live state: no seed orchard
  has every kvartal archived.
- I-13 / B-11: switching orchards on a one-orchard detail and on a «Bütün bağlar» detail shows the new scope's list
  with its panel and keeps the URL; switching back reopens the detail; switching to the parcel's own orchard shows the
  detail with write buttons. The prototype P4 behaves the same.
- I-14 / B-20: another module and back keeps the panel and the sort; the app shows the list (Q114, open, default a).
- I-15 / B-19: Şamaxı «parsel»; the subtitle does not change.
- I-16 / B-21: baxis@ (and sezonbaxis@ on its one orchard) opens the detail with the banner above the panel and no
  toast.
- I-18 / B-23: operator@ is sent to /field-work and has no /orchards link; qa-operator has no «Bağlar & Torpaq» nav
  (`gate-gap-roles.mjs`).
- I-19 / B-24: Tab after the last chip reaches the first hit link (outline 2px rgb(22,163,74), offset 2); Enter opens
  /orchards/f1k1. Enter and Space on «Filtr» toggle the panel on both sides.
- I-20 / B-25: under «Bütün bağlar» a slow sorts read shows the chip skeleton. A failed read shows ErrorState in the
  panel and the page under it stays usable; retry restores. A second visit after a failure (close, open) reads again
  and shows the chips. A failed hits read shows ErrorState in the hits box with the chips kept; retry restores. If the
  Şamaxı fruit names fail, the hits box shows ErrorState and retry restores (S2-S6).
- B-26: on an «Bütün bağlar» detail loaded by URL, with the Şamaxı words slowed 4 s from the first request, the Şamaxı
  hit is a skeleton at 0.3 / 1 / 2.5 s and reads «1-ci parsel» at 5 s. If that read fails, it falls back to the base
  word «1-ci kvartal», as designed (`gate-app-words.mjs`).
- I-21 / B-27: at 390 the panel is 362 wide at x 14, the hits are 328 wide, and the scroll width is 390 on every page
  checked.
- B-18: one orchard, no orchard name on the hit.
- teskilat@ «Bütün bağlar»: chip Golden only, hit «Sezon Bağı · Alma bağı · 1-ci kvartal» opens /orchards/f4k1, view
  only. bos@ «Bütün bağlar»: head only, no chips.
- Browser Back after a hit click returns to /orchards with the panel and the scroll place (app only).
- Claims: Q111 (prototype shows «Alma bağı · 1-ci kvartal» more than once under «Bütün bağlar») is confirmed live:
  Quba, QA-Bağ and QA-SEZON for Golden (P3). Q114 (the prototype reopens the detail after another module) is confirmed
  by `finder-proto-b.mjs` 1i.
- Tests: `npx vitest run src/test/landSortFinderLinks.test.tsx`: 22 passed. «Seen red first» is not verified (history
  only).

## Not verified

- An «Bütün bağlar» orchard whose kvartals are all archived (I-12, B-17): code and the builder's test only.
- The red-before-green history of the 22 tests.

## Scripts (outside the repo, scratch `gate-b14b/`; copy to `scripts/parity/s3-b14/gate-b/`)

- `gate-proto.mjs [width]`: prototype scroll, Escape / outside click, double click, «Təmizlə ×» hover, «Bütün bağlar»
  hit order by orchard, breadcrumb and orchard switch from an «Bütün bağlar» detail.
- `gate-app.mjs [width]`: the same on the app, plus slow and failed finder reads under «Bütün bağlar», a second visit
  after a failure, slow and failed fruit names, roles teskilat@ / bos@ / sezonbaxis@ / aqronom@ / baxis@, keyboard
  focus after Enter.
- `gate-app-words.mjs [width] [delay-ms|fail]`: B-26, the other orchard's words slowed or failed from the first request.
- `gate-app-scroll.mjs [width]`: scroll place after a hit click, first and cached visit.
- `gate-gap-roles.mjs [width]`: breadcrumb gap on both sides; Operator has no module on either side.
- `gate-proto-hover.mjs [width]`: prototype hit box style at rest and on hover.
- `keys.py`: lists the top-level keys of the owner data (used to look for the kvartal order; not conclusive).
- Outputs: `gate-b14b/out/` (re-runs of `finder-*-b.mjs` and every script above, 1280 and 390).
