# Inventory: agronomy - recommendation search and the observation feed (group AG, slice AG3)

Status: draft (inventory 2026-12-03, group AG; not built)
Scope: group AG, AG3: the search box over the recommendation list (box, icon, input, ×, no-hit line, what it matches,
case, persistence) and the «Müşahidə lenti» card under the list (rows, cap, order, orchards, roles). The list itself
and its order are AG1 / AG2.
Prototype: P:2246-2253 (search markup), P:11847 (match), P:2300-2307 (feed markup), P:11873-11876 (feed rows).
Map: `wiki/prototype/Agronomy Logic.md` §5 «Search», §10 (commit `80801778`).
Gate: docs/inventory/gates/ag-group.md
API: search: `GET /v1/agro-tasks` has no text filter (`q` → 422 «property q should not exist»,
`scripts/parity/ag/out/ag0-backend.txt:15`), so the search filters the rows already read (AG1-25 reads every page).
Feed: `GET /v1/work-entries` (route root `work-entries`, `common/constant/routes.constant.ts:128`; query
`src/modules/field-work/models/work-entry/work-entry-list-query.dto.ts:9-57`: `farmId`, `from`, `to`, `parcelId`,
`taskTypeId`, `group`, one `status`, `belowNorm`, `doseDeviation`); row `work-entry-response.dto.ts`: `docNo` :207,
`parcelId` :213, `taskTypeId` :222, `status` :245, `note` :256 «The evening note; an observation's finding». PARTIAL is
an observation's status only. Rights (`auth/models/rbac/rbac-matrix.ts`): FIELD_WORK OWNER :132 FULL, ACCOUNTANT :181
READ_EXPORT, MANAGER :228 FULL, AGRONOMIST :276 READ_ONLY, OPERATOR :326 read / create / update, VIEWER :369 READ_EXPORT.
Live: `scripts/parity/ag/ag3-agronomy-search-feed-proto.mjs` (out `scripts/parity/ag/out/ag3-agronomy-search-feed-proto-1280.txt`,
`-390.txt`, 2026-12-03, owner export). Tags: `S` search on owner data, `Q` queries under «Bütün bağlar», `T` Tab, `E`
Escape, `O` orchard / view switch, `X` × click, `F` feed, `I` injected into the throw-away browser copy (observation
lines Sİ-911 .. Sİ-915 «tamamlandı» / «yarımçıq» on Quba Bağı put first, Sİ-913 without a result, Sİ-916 «gözləyir»,
Sİ-917 «ləğv»; AQ-003 with a pending line Sİ-901; AQ-005 priority `xyz`), `R` qa-baxis. Map run
`ag0-agronomy-proto-1280-read.txt` (queries «AQ-006», «monilioz», «Elçin», «Hell oldu» …).
App today: none for agronomy. Reusable: `SearchInput` (`src/shared/ui/SearchInput.tsx`: no icon, a text «Təmizlə»
button: differs from the prototype's icon + ×), the field-work journal read `useJournalQuery(farmId|null, filters)`
(`src/features/field-work/api/useFieldWorkQueries.ts:17`), task types `useTaskTypesQuery` (:51; observation types have
`unit` null, mock `src/mocks/fieldWork.ts:197` `scout`), case folding `toLocaleLowerCase('az')` as
`src/features/field-work/components/JournalCard.tsx:141`, `:165`. Mock observation entry today: `we-27` Sİ-032 (scout,
COMPLETED, f1k2, note «Tələlərdə 3 kəpənək, hədd altı», `src/mocks/fieldWork.ts` ~:1203-1215).
Owner answers used: map Q7 (search author / close note) default a, map Q8 («Bütün bağlar» scope) default a.

Element rows: 30. Planned ending: built 25, api-need 2 (AG3-21, AG3-27), n-a 1 (AG3-14), built on a new question 2
(AG3-13, AG3-26).

## Search box (map §5 «Search»)

| id     | element                                                                                                                | prototype (map / P)    | prototype live (2026-12-03)                                                                                              | backend source            | plan                                                                                                                                               | ending |
| ------ | ---------------------------------------------------------------------------------------------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------ | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| AG3-1  | Shown only when the orchard(s) on screen have at least one recommendation                                              | P:2246                 | ag1 F Test: no search box; Quba, QA-SEZON, Bütün bağlar: shown                                                           | -                         | rendered when the read list is not empty (AG1-30)                                                                                                  | built  |
| AG3-2  | Box: flex, gap 8, white, border 1px `#e2e8f0`, radius 10, padding 0 12, min-height 44, margin-bottom 12, max-width 520 | P:2247                 | S 520×44 at 1280 (362×44 at 390), border `rgb(226,232,240)`, r 10px, pad 0 12px, gap 8px, mb 12px; 46 high while × shows | -                         | own box in the feature (not `SearchInput`, its look differs); `max-w-[520px] min-h-11`                                                             | built  |
| AG3-3  | Icon `search` 16 `#94a3b8`                                                                                             | P:2248                 | S svg `lucide-search` 16×16 `rgb(148,163,184)`                                                                           | -                         | `Search` 16 `text-subtle`                                                                                                                          | built  |
| AG3-4  | Input: placeholder «Tövsiyə axtar: AQ-№, hədəf, preparat, kvartal, status…», 13.5px `#0f172a`, no border               | P:2249                 | S input 470×42, 13.5px `rgb(15,23,42)`, no border                                                                        | -                         | key `agronomy.search.placeholder` (en «Search recommendations: AQ-№, target, product, block, status…»); `aria-label` the same                      | built  |
| AG3-5  | Filters on every key stroke (no debounce)                                                                              | P:2249                 | S «zzz» typed: no-hit line at once                                                                                       | -                         | client filter in render (`useMemo`), no request                                                                                                    | built  |
| AG3-6  | × only while the trimmed query is not empty: 44×44, 18px `#64748b`, no border, pointer                                 | P:2250                 | S «AQ-00»: × 44×44 18px `rgb(100,116,139)` pointer; « » (spaces): no ×                                                   | -                         | `button` with `aria-label` key `agronomy.search.clear` («Axtarışı təmizlə»), text «×»                                                              | built  |
| AG3-7  | × click empties the query; focus leaves the box                                                                        | P:2250                 | X value '' and focus `BODY`                                                                                              | -                         | clear; focus back to the input (app a11y; the prototype loses focus) - noted as a deliberate difference                                            | built  |
| AG3-8  | Escape in the box does nothing                                                                                         | -                      | E value stays «AQ-00»                                                                                                    | -                         | no Escape handler                                                                                                                                  | built  |
| AG3-9  | Tab from the input goes to ×, then the first card button                                                               | -                      | T from the input: `BUTTON ×`                                                                                             | -                         | same DOM order                                                                                                                                     | built  |
| AG3-10 | No-hit line «Uyğun tövsiyə tapılmadı.» 13px `#64748b`, padding 14px 2px, in place of the cards                         | P:2253                 | S «zzz»: the line, 13px `rgb(100,116,139)` pad 14px 2px; no empty block                                                  | -                         | key `agronomy.search.none`                                                                                                                         | built  |
| AG3-11 | Spaces only: no filter, no ×                                                                                           | P:11847 (trim)         | S « »: every card, no ×; map live « wdadw » 1 (trimmed)                                                                  | -                         | `query.trim()`                                                                                                                                     | built  |
| AG3-12 | The head count «Açıq: N» and the pill do not change with a query                                                       | P:11871                | Q every query: head «Açıq: 4», «1 gecikmiş»                                                                              | `meta.openCount` (AG1-16) | counts from the read, never from the filtered list                                                                                                 | built  |
| AG3-13 | Query survives an orchard switch and a view change                                                                     | prototype global `agQ` | O after QA-SEZON switch and after Sahə işləri → Aqronomluq: value «AQ-00»                                                | -                         | query kept in the page's URL search param `q` (survives the orchard switch; a view change keeps it only through back / forward) - see new question | built  |
| AG3-14 | Header (global) search finds recommendations                                                                           | -                      | ag1 S, R: «AQ-00» → «Nəticə tapılmadı» for every role                                                                    | -                         | n-a: the prototype's header search has no recommendation source; `GlobalSearch` unchanged                                                          | n-a    |

## What the search matches (map §5 «match», Q7)

| id     | element                                                                                                                                                          | prototype (map / P) | prototype live (2026-12-03)                                                                                                | backend source           | plan                                                                                                                                                          | ending   |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| AG3-15 | Substring of the joined card words: AQ-№, target, text, preparation line, method, priority word, status label, where line (orchard · kvartal · sorts), date, due | P:11847             | Q «QA-S Regina», «Gilas», «q/100L», «250» → AQ-008; «adi» 5 cards; «AQ» all 10; I «iş qeydində» → AQ-003; I «xyz» → AQ-005 | -                        | haystack built from the same display strings the card shows (formatted dates, translated words), so what is seen is what is found                             | built    |
| AG3-16 | Date in the card format only: «2026-10-28» finds nothing                                                                                                         | P:11847             | Q «2026-10-28» 0; map live «07.07.2026» 5, due «11.10.2026» 1                                                              | -                        | DD.MM.YYYY strings only                                                                                                                                       | built    |
| AG3-17 | Linked work numbers and their status words are not searched                                                                                                      | P:11847             | Q «gözləyir», «tamamlandı», «Sİ-073» 0; I «Sİ-901» 0                                                                       | -                        | the linked line is left out of the haystack                                                                                                                   | built    |
| AG3-18 | Author and close note: not found (quirk; map Q7 default a: add both)                                                                                             | P:11847, P:11922    | Q «Zaur» 0; map live «Elçin» 0, «Hell oldu» 0                                                                              | `authorName`, `doneNote` | add `authorName`, `doneByName`, `doneNote` to the haystack (Q7 a)                                                                                             | built    |
| AG3-19 | Case: JavaScript `toLowerCase` on both sides                                                                                                                     | P:11847             | Q «MONILIOZ» → AQ-006; «AÇIQ» 0, «İCRA» 0 (dotted capital İ folds to i + combining dot); «Kuleksiz» → AQ-006               | -                        | `toLocaleLowerCase('az')` as the field-work journal: «AÇIQ», «İCRA» then match (better), «MONILIOZ» does not match «monilioz» (az I → ı): recorded difference | built    |
| AG3-20 | Search over «Bütün bağlar» covers both orchards' rows                                                                                                            | P:11847             | Q under «Bütün bağlar»: AQ-008 (QA-SEZON), AQ-006 (Quba)                                                                   | per-farm reads (AG1-24)  | filter the merged list                                                                                                                                        | built    |
| AG3-21 | Structured words (target, preparation, method, due, sorts) in the haystack                                                                                       | P:11847             | Q «Gilas», «q/100L» → AQ-008                                                                                               | none (AG1-28)            | found only when the row carries the fields (mock extension; real backend: text, number-less)                                                                  | api-need |

## Observation feed (map §10)

| id     | element                                                                                                                                                                  | prototype (map / P)   | prototype live (2026-12-03)                                                                                                    | backend source                                                                                                              | plan                                                                                                                                                                 | ending   |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------- | ------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| AG3-22 | Card: white, border 1px `#e2e8f0`, radius 14, overflow hidden, margin-top 18; hidden with no row                                                                         | P:2301                | F Quba card `rgb(226,232,240)`, r 14px, mt 18px; ag1 F Test: no feed                                                           | -                                                                                                                           | `section` with the same look; not rendered when the read is empty                                                                                                    | built    |
| AG3-23 | Head «Müşahidə lenti» + « — skautinq işlərinin son nəticələri»: padding 13px 18px, border-bottom `#f1f5f9`, 14px 600; icon `eye` 15 `#2563eb`; sub 12px 500 `#64748b`    | P:2302                | F head pad 13px 18px, 14px / 600, gap 8px; eye 15×15 `rgb(37,99,235)`; sub span 12px / 500 `rgb(100,116,139)`                  | -                                                                                                                           | keys `agronomy.feed.title`, `agronomy.feed.sub`                                                                                                                      | built    |
| AG3-24 | Row: padding 10px 18px, border-top `#f8fafc`; line 1 «{date} · {Sİ-№} · {block}» 11.5px `#94a3b8` tnum; result 12.5px `#334155` lh 1.5, margin-top 3; «—» when no result | P:2304                | F Quba «23.09.2026 · Sİ-064 · …» 11.5px `rgb(148,163,184)` tnum; result 12.5px `rgb(51,65,85)` mt 3px lh 18.75px; I Sİ-913 «—» | work entry `workDate`, `docNo` :207, `parcelId` :213, `note` :256                                                           | block = parcel label (product bağı · kvartal) from `useAllParcelsQuery`; result = `note` or «—»                                                                      | built    |
| AG3-25 | Rows: observation lines with status completed or partial (pending and cancelled left out) of the orchard(s) on screen                                                    | P:11874               | I Sİ-916 «gözləyir», Sİ-917 «ləğv» absent; Sİ-914 «yarımçıq» present; map live Quba Sİ-064 (yarımçıq)                          | `taskTypeId` (observation types: `unit` null), `status` COMPLETED / PARTIAL                                                 | one `GET /v1/work-entries?farmId=…&taskTypeId={each observation type}&status=COMPLETED` and `=PARTIAL` (`limit` 8 each), merged; task types from `useTaskTypesQuery` | built    |
| AG3-26 | Order: journal storage order (newest written first), no date sort                                                                                                        | P:11874               | F Bütün bağlar: «03.05.2026 · Sİ-081» above «23.09.2026 · Sİ-064»; I injected rows (written last, dated today) on top          | the journal answer is newest day first                                                                                      | new question below (default a: newest day first, as the backend journal)                                                                                             | built    |
| AG3-27 | The observation read as one call (observation filter, several statuses)                                                                                                  | -                     | -                                                                                                                              | `status` takes one value; no «observation» filter (`work-entry-list-query.dto.ts`)                                          | api-need (to file): `GET /v1/work-entries` with `observation=true` (or `group`) and a repeatable `status`, so the feed is one call per orchard                       | api-need |
| AG3-28 | Cap 8 rows                                                                                                                                                               | P:11874               | I Quba: 8 rows, Sİ-911 .. Sİ-915 (injected) then Sİ-064, Sİ-044, Sİ-037; Sİ-036, Sİ-034 cut                                    | `limit`                                                                                                                     | first 8 of the merged, ordered rows                                                                                                                                  | built    |
| AG3-29 | «Bütün bağlar»: rows of every covered orchard                                                                                                                            | P:11874 (`farmMatch`) | F Bütün bağlar: Sİ-081 (QA-SEZON) with Quba rows                                                                               | `farmId` per call                                                                                                           | one read set per covered orchard, merged, then cap 8                                                                                                                 | built    |
| AG3-30 | Roles: every reader of the page sees the feed (no row action)                                                                                                            | §10                   | R qa-baxis: feed shown, search works («Unlu»); ag1 R Mühasib test (no Sahə işləri item) and qa-aqronom: feed shown             | FIELD_WORK read for every role that opens the page: OWNER :132, ACCOUNTANT :181, MANAGER :228, AGRONOMIST :276, VIEWER :369 | the feed is read for every page reader, independent of the Sahə işləri nav level (as the prototype's Mühasib); a 403 hides the card only                             | built    |

## Behaviour table

| row   | input / action                                        | prototype result                                     | P:line / live | app plan (test)                                            |
| ----- | ----------------------------------------------------- | ---------------------------------------------------- | ------------- | ---------------------------------------------------------- |
| B3-1  | empty query                                           | every card, no ×                                     | S             | (T1)                                                       |
| B3-2  | «zzz»                                                 | «Uyğun tövsiyə tapılmadı.», no cards, head unchanged | S, Q          | (T1)                                                       |
| B3-3  | « » (spaces)                                          | every card, no ×                                     | S             | (T1)                                                       |
| B3-4  | «AQ-008», «aq-008»                                    | AQ-008                                               | map live      | (T2) mock `docNo`                                          |
| B3-5  | «250», «q/100L», «Gilas», «QA-S Regina»               | AQ-008                                               | Q             | (T2)                                                       |
| B3-6  | «2026-10-28»                                          | 0                                                    | Q             | (T2)                                                       |
| B3-7  | «AÇIQ», «İCRA»                                        | 0                                                    | Q             | app: match (az folding) - difference recorded (T3)         |
| B3-8  | «MONILIOZ»                                            | AQ-006                                               | Q             | app: 0 (az folding I → ı) - difference recorded (T3)       |
| B3-9  | «Zaur», «Hell oldu»                                   | 0                                                    | Q, map live   | app: found (Q7 a) (T3)                                     |
| B3-10 | «Sİ-073», «tamamlandı»                                | 0                                                    | Q             | 0 (T2)                                                     |
| B3-11 | × click                                               | query empty, focus body                              | X             | query empty, focus input (T4)                              |
| B3-12 | Escape in the box                                     | query stays                                          | E             | (T4)                                                       |
| B3-13 | Tab from the input                                    | ×                                                    | T             | (T4)                                                       |
| B3-14 | orchard switch with a query                           | query stays and filters the new orchard              | O             | (T5)                                                       |
| B3-15 | double click ×                                        | empty, nothing else                                  | -             | same                                                       |
| B3-16 | feed: 0 observation rows                              | no feed card                                         | ag1 F Test    | (T6)                                                       |
| B3-17 | feed: pending, cancelled, completed, partial, no note | only completed / partial; «—» for no note            | I             | (T6)                                                       |
| B3-18 | feed: more than 8 rows                                | 8 shown                                              | I             | (T7)                                                       |
| B3-19 | feed under «Bütün bağlar»                             | both orchards                                        | F             | (T7)                                                       |
| B3-20 | feed read 500                                         | n-a                                                  | -             | the feed card is not shown; the list stays (app only) (T8) |
| B3-21 | Viewer / Aqronom                                      | feed and search                                      | R, ag0 R      | (T8)                                                       |
| B3-22 | 390                                                   | box 362 wide, results identical, feed full width     | ag3 390       | live app run                                               |

## Tests to write first (`src/test/ag3AgronomySearchFeed.test.tsx`, red before the code)

1. T1 «B3-1 .. B3-3: no × with an empty or blank query; a query without a hit shows the no-hit line; the head count stays»
   (AG3-1, AG3-5, AG3-6, AG3-10 .. AG3-12)
2. T2 «B3-4 .. B3-6, B3-10: number, preparation, dose, sort and date match; ISO date and linked work do not» (AG3-15 ..
   AG3-17, AG3-21)
3. T3 «B3-7 .. B3-9: az case folding; author and close note match» (AG3-18, AG3-19)
4. T4 «B3-11 .. B3-13: × clears and focuses the input; Escape keeps the query; Tab order input → ×» (AG3-7 .. AG3-9)
5. T5 «B3-14: the query stays across an orchard switch» (AG3-13)
6. T6 «B3-16, B3-17: the feed lists only completed / partial observation entries, «—» without a note, and hides with
   none» (AG3-22 .. AG3-25)
7. T7 «B3-18, B3-19: cap 8, newest day first, both orchards under «Bütün bağlar»» (AG3-26, AG3-28, AG3-29)
8. T8 «B3-20, B3-21: a failed feed read hides the card only; Viewer and Aqronom see it» (AG3-30)

## MSW mock

Search needs nothing beyond AG1's seed (rows with structured fields, `authorName`, `doneNote`). The feed reads the
existing `GET /v1/work-entries` handler; the seed needs observation entries (task type `scout`, `unit` null) on `f1`:
more than 8 COMPLETED / PARTIAL ones (today one, `we-27`), one PENDING, one CANCELLED, one without `note`, all derived
from `db.workEntries` builders in `src/mocks/fieldWork.ts`; and a few on `f4` / `f5` for «Bütün bağlar». Adding them
changes a shared mock: the builder runs the full vitest once.

## New questions

- Observation feed order (AG3-26). Context: the prototype lists the first 8 observation lines in journal storage order
  (P:11874, no sort), so the newest written comes first, whatever its date; live under «Bütün bağlar» «03.05.2026 ·
  Sİ-081» stands above «23.09.2026 · Sİ-064». The backend journal answers newest day first. Choices: a) newest work day
  first (as the backend journal; an old day written late goes down); b) newest written first, as the prototype (needs a
  backend sort by `createdAt`). Tövsiyəm: a (the feed is «son nəticələr» of the field; the date order is what a reader
  expects and needs no backend change). Default: a.
- Search query after leaving the page (AG3-13). Context: the prototype keeps the query in global state, so it is still
  there after Sahə işləri → Aqronomluq (live O). Choices: a) keep it in the URL (`?q=`), so an orchard switch, reload and
  back keep it, a fresh visit from the nav starts empty; b) keep it for the whole session like the prototype. Tövsiyəm:
  a (a filter that silently hides cards on a fresh visit confuses). Default: a.

## API needs to file

- Observation feed in one call (AG3-27): `GET /v1/work-entries` with an observation filter and a repeatable `status`
  (COMPLETED, PARTIAL).
- Structured search words come with the structured fields of AG1 (AG3-21); no extra need.

## Not verified

- The search under «Bütün bağlar» with the same number in both orchards (numbers are one series, map §3).
- Feed rows of a «yarımçıq» line with an empty result live (only «tamamlandı» Sİ-913 without a result injected).
- The app's az case folding is a plan from `JournalCard.tsx:141`, not run.
