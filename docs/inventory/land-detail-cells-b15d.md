# Inventory: land - kvartal detail merged «Tarixçə» timeline (S3 B15d)

Status: complete
Scope: slice B15d of `docs/inventory/drafts/land-detail-cells.md` (S3 B15, split 2026-11-14): audit LND-17 (one
«Tarixçə» timeline with chips, sub-lines, paging; LAND_SPEC L-26). Replaces the land-audit-only history of
src/features/land/components/ParcelHistory.tsx. Depends on B14d (Aqronom reads the history, AN-178).
Prototype: P:611-634 (markup), P:10721-10740 (events, sort, filter, paging), P:10741 (`histRows`, unused), P:10746
(open flag). Map: `wiki/prototype/Land Kvartal Detail Logic.md` §3.
Gate: docs/inventory/gates/land-b14d-b15.md (one group gate for B14d and B15a .. B15d)
API: AN-133 (change note), AN-178 (Aqronom reads); new AN-183 (merged timeline with counts per group, paged). Events,
their texts, order and counts come from the backend; the app maps kind and status to the dot colour and formats dates.

## Live runs (confirmed 2026-11-14)

- Prototype, Sahib: `node cells-proto.mjs 1280 all` → `out/confirm-proto-all-1280.txt` T0 .. T14 (Quba «Alma 1-ci»,
  «Alma 4-cü», QA-SEZON «Albalı 4-cü», «Alma 2-ci»); `… 390 all` → `out/confirm-proto-all-390.txt` T0 .. T7 (the run
  reloads per kvartal and stops at T8, as on 2026-11-13). Cross-kvartal at 390 without a reload:
  `node cells-proto-extra.mjs 390 phone` → `out/confirm-extra-phone-390.txt` C1 .. C10 (breadcrumb orchard → list →
  next card; empty filter on «Nar bağı · 1-ci kvartal»).
- Roles: `out/confirm-proto-all-1280.txt` «R … tarixçə» (qa-baxis, qa-muhasib: «13 hadisə»), `out/confirm-extra-1280.txt`
  «B tl open» (qa-aqronom: chips «Hamısı · 13», «Sahə işləri · 8», «Əkmə & itki · 4», «Struktur · 1»).
- App before the slice: `out/confirm-app-1280.txt`, `out/confirm-app-390.txt` (= the 2026-11-13 outputs); mock:
  `out/confirm-mock-probe.txt` (`GET /v1/parcels/{id}/history` of f1k1 .. f2k4; no timeline handler: «no mock handler»).

### Prototype, measured (confirmed)

| what                        | 1280                                                                                                                                                                                       | 390                                                 |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------- |
| «Tarixçə» head              | block margin-top 13, padding-top 12, border-top 1px #f1f5f9; row 445×15, gap 6, pointer; «Tarixçə» 12px / 600 #475569; count 11px / 400 #94a3b8; caret 13 #94a3b8, rotate 90° open (.2s)   | row 324×15                                          |
| chips                       | min-height 36, radius 999, padding 0 12px, 11.5px / 600; on #0f172a / white / #0f172a; off white / #475569 / #e2e8f0; «Hamısı · 22» 88×36, «Sahə işləri · 16» 105×36, «Struktur · 1» 86×36 | the same; «Struktur» wraps to a second line (y +42) |
| event row                   | 445×46 (two lines), gap 9, padding 6px 0, border-top #f8fafc; title 12.5px / 600 #0f172a; sub 11.5px / 400 #64748b line 16.675px; date 11px #94a3b8 nowrap                                 | 324×62 (three lines), 324×77 for the loss row       |
| «Daha çox göstər (7 qalıb)» | 445×44, 1px dashed #cbd5e1, radius 9, 12.5px / 600 #475569, margin-top 8                                                                                                                   | 324×44                                              |
| empty filter text           | «Bu süzgəcdə hadisə yoxdur.» 12px #94a3b8, padding 6px 0                                                                                                                                   | the same, 324×27 (added; was «not measured»)        |
| scroll width                | 1280 / 1280                                                                                                                                                                                | 390 / 390                                           |

### Prototype, observed

- Confirmed: «Alma bağı · 1-ci kvartal» closed by default, «Tarixçə» «22 hadisə · struktur, əkmə, itki, sahə işləri,
  yığım». Open: chips «Hamısı · 22» (on), «Sahə işləri · 16», «Əkmə & itki · 5», «Struktur · 1»; 15 rows newest first
  («Sİ-074 · Budama · tamamlandı» / «15 cərgə · Ugurlu oldu · Həmyəlidən gələnlər 4 nəfər» / 19.10.2026 #7c3aed; «Sİ-071
  · Ot biçini · ləğv» / «plan: Ot bicilecek · …» #cbd5e1; «İtki · −280 Fuji» / «cərgə 60–64 · Quruma · yeri doldurulub
  04.08.2026» / «Elçin Şəfa» / 22.07.2026 #dc2626; «Sİ-041 · Məhsul yığımı · ləğv» #cbd5e1). «Daha çox göstər (7 qalıb)»
  → 22 rows, button gone. «Sahə işləri» → 15 of 16, «(1 qalıb)»; the same chip again → unchanged; double click
  «Struktur» → on, «Kvartal redaktə edildi» / «kiçik düzəliş» / «Elçin Şəfa» / 04.07.2026 #0ea5e9. «Əkmə & itki»: «İtki
  · −280 Fuji …», «Əkmə · Golden» / «cərgə 60–63 · 280 ağac» / «Elçin Şəfa» / 15.03.2026, «Əkmə · Fuji» / «cərgə 60–75»
  / 2019 (no who, year only), «Əkmə · Golden» / «cərgə 1–9, 11–19, 21–29, 31–39, 41–59, 76–84 · 675 ağac» / 15.03.2018,
  «Əkmə · Rozblov» / «cərgə 10, 20, 30, 40» / 2018. Used materials in a field-work sub: «Sİ-058 · Dərmanlama ·
  tamamlandı» / «1 cərgə · Həmyəlidən gələnlər 4 nəfər · Parsinka (stolba) 1 ədəd».
- The open flag and the filter are one for the session: confirmed at 1280 (T7: «Alma 4-cü» opens with the timeline
  open and «Əkmə & itki · 1» on) and, added, at 390 without a reload (C4 the same; C6 «Şaftalı 2-ci» opens with «Əkmə &
  itki · 4» on).
- Corrected: a head double click is timing-dependent in the prototype (each click toggles from the state of the last
  render): at 1280 closed stayed closed (T11), at 390 open became closed (C9). The draft said «leaves it as it was».
- Confirmed: QA-SEZON «Albalı bağı · 4-cü kvartal» «1 hadisə»; «Sahə işləri · 0» → «Bu süzgəcdə hadisə yoxdur.»
  (1280 T12c; 390 on «Nar bağı · 1-ci kvartal», C7 .. C8). Creation sub «4 cərgə · 0.12 ha · seksiyasız» (dot
  decimal, T8). QA-SEZON «Alma bağı · 2-ci kvartal»: five «Kvartal redaktə edildi» / «kiçik düzəliş» and «Kvartal
  yaradıldı» / «80 cərgə · 4,70 ha · seksiyasız», all 21.10.2026, above the field work of that day (T13); added: the
  same on qa-aqronom's «Alma bağı · 1-ci» («Kvartal yaradıldı» above «Sİ-088», 21.10.2026).
- Added, roles: qa-muhasib (no «Sahə işləri» and no «Əkmələr» in his menu) and qa-baxis see «13 hadisə» on QA-SEZON
  «Alma 1-ci», field work and plantings included; qa-aqronom sees the same 13 with the chips.
- Not observed live: a harvest that is not cancelled (#d97706): the only harvest in the owner data, «Sİ-041 · Məhsul
  yığımı», is cancelled (#cbd5e1); code P:10731.

### App before the slice, measured (confirmed)

`details`, block mt −1 (13 with the card gap), pt 12, border-top 1px #f1f5f9; summary «Tarixçə» + «1 hadisə» 12px /
600 #475569; open: one row «Yaradıldı» / «Elçin Şəfa» / «24.09.2026», 34 high, padding 9px 0, gap 12; no chips; a
summary double click on the open block leaves it open. Every seed parcel answers one history
row `CREATED` «Elçin Şəfa» 2026-09-24 (mock-probe f1k1 .. f2k4, `total 1`); no timeline handler exists.

## Elements

| id   | element                                                                                                                                                                                                                                                                                      | prototype                     | status | where / why                                                                                                                                                                                                                    |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| I-25 | «Tarixçə» block only when the kvartal has an event; «Tarixçə», «{n} hadisə · struktur, əkmə, itki, sahə işləri, yığım»                                                                                                                                                                       | P:611-616, P:10738, P:10740   | built  | src/features/land/components/ParcelTimeline.tsx:71 (no block at total 0), :65-80 head «{n} hadisə · struktur, əkmə, itki, sahə işləri, yığım» from AN-183 `counts.all`                                                         |
| I-26 | head toggles the timeline; closed by default; one open flag and one filter for the session                                                                                                                                                                                                   | P:613-614, P:10735, P:10746   | built  | src/features/land/store/useParcelTimelineStore.ts:17 (Q116 a: open flag and filter for the session, cleared on sign-out); src/features/land/components/ParcelTimeline.tsx:87 head, rotate 90° .2s                              |
| I-27 | chips «Hamısı · N», «Sahə işləri · N», «Əkmə & itki · N», «Struktur · N» (counts over all events); on / off styles; a pick sets the filter and the first 15                                                                                                                                  | P:618, P:10735-10738          | built  | src/features/land/components/ParcelTimeline.tsx:108-124 (chips with AN-183 `counts`, `aria-pressed`, on #0f172a / off white #e2e8f0); a pick reads that group's first page                                                     |
| I-28 | event row: dot 9 by kind, title, sub (only when not empty), who (only when not empty), date right nowrap                                                                                                                                                                                     | P:620-630, P:10739            | built  | src/features/land/components/ParcelTimeline.tsx:221-250 (dot 9 by kind, title, sub only when not empty, who only when not empty, date nowrap)                                                                                  |
| I-29 | structure events «Kvartal yaradıldı» / «Kvartal redaktə edildi» with the change note, who, date                                                                                                                                                                                              | P:10724                       | built  | src/features/land/components/ParcelTimeline.tsx:161-168 (AN-183 structure items with the AN-133 note); mock src/mocks/timeline.ts from `db.parcelHistory`                                                                      |
| I-30 | planting events «Əkmə · {sort}», «cərgə {ranges}[ · {trees} ağac]», creator, date or the plant year                                                                                                                                                                                          | P:10725-10727                 | built  | src/features/land/components/ParcelTimeline.tsx:169-178 (ranges, typed trees); a year-only planting is n-a: the app planting always has `plantDate` (src/features/plantings/schemas.ts:35)                                     |
| I-31 | loss events «İtki · −{qty} {sort}», «cərgə {a–b} · {reason} · yeri doldurulub {date}», who, date                                                                                                                                                                                             | P:10728-10729                 | built  | src/features/land/components/ParcelTimeline.tsx:179-189 («İtki · −{qty} {sort}», rows, reason, «yeri doldurulub {date}»); `who` from the backend (the mock sends none)                                                         |
| I-32 | field-work events «{docNo} · {type} · {status}»; sub actual (completed: «{qty} {unit}» + « (Sort qty, …)» for a harvest, « · note», « · [materialsız: reason]», P:15232-15238) or «plan: …», crew, used materials «{name} {qty} {unit}»; #7c3aed, harvest #d97706, cancelled #cbd5e1; no who | P:10730-10732                 | built  | src/features/land/components/ParcelTimeline.tsx:190-218 (status label from `fieldWork.status`, actual of a completed line or «plan: …», crew «{name} {n} nəfər» / staff names, materials); colours #7c3aed / #d97706 / #cbd5e1 |
| I-33 | archive event «Arxivə göndərildi», «səbəb: …»                                                                                                                                                                                                                                                | P:10733                       | n-a    | an archived kvartal cannot be opened (P:10600; app redirect src/features/land/components/ParcelDetailView.tsx:231); map §3 «dead in practice»                                                                                  |
| I-34 | order: newest first; on one day the time-stamped structure rows above date-only rows                                                                                                                                                                                                         | P:10734                       | built  | src/mocks/timeline.ts:121 (AN-183 order as the backend's: key descending, audit timestamps above the date-only rows of the day)                                                                                                |
| I-35 | first 15 rows; «Daha çox göstər ({rest} qalıb)» full width dashed → next 15; gone at the end                                                                                                                                                                                                 | P:631, P:10735, P:10740       | built  | src/features/land/components/ParcelTimeline.tsx:135-147 («Daha çox göstər ({rest} qalıb)», rest = AN-183 `meta.total` − loaded; dashed 44 high; `useInFlight` + spinner; failed page: toast role=alert, rows kept)             |
| I-36 | empty filter «Bu süzgəcdə hadisə yoxdur.»                                                                                                                                                                                                                                                    | P:619, P:10740                | built  | src/features/land/components/ParcelTimeline.tsx:126-128 «Bu süzgəcdə hadisə yoxdur.»                                                                                                                                           |
| I-37 | field-material moves (B15b, B15c) add no timeline event                                                                                                                                                                                                                                      | P:10721-10733                 | n-a    | nothing to build; recorded so the app adds none (live: «3 hadisə» before and after, M13)                                                                                                                                       |
| I-38 | `histRows` (the old history list)                                                                                                                                                                                                                                                            | P:10741                       | n-a    | computed, never rendered (map §3)                                                                                                                                                                                              |
| I-39 | every role that opens the detail sees the whole timeline: Viewer, Mühasib, Aqronom (after B14d, was «sent to the list»), «Bütün bağlar»; Operator has no module                                                                                                                              | P:285-287, P:7864-7869, P:611 | built  | src/mocks/handlers/land.ts:365 (AN-183 READERS incl. AGRONOMIST, every kind, Q117 a); the block has no write control                                                                                                           |

## Behaviour table

| id    | input / action                                                     | prototype result (live unless «code»)                                                                                       | P:line                   | app expected                                                                                                                  |
| ----- | ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- | ------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| B-40  | timeline head, closed                                              | «Tarixçə» «22 hadisə · struktur, əkmə, itki, sahə işləri, yığım»                                                            | P:613-616                | «Tarixçə» «{n} hadisə · struktur, əkmə, itki, sahə işləri, yığım» (n from the backend)                                        |
| B-41  | open                                                               | chips with counts, «Hamısı» on; 15 rows newest first; dots by kind                                                          | P:617-630, P:10734-10739 | the same; f1k1 (guess S-7: about 12 events)                                                                                   |
| B-42  | each kind of event                                                 | structure with note; planting with ranges and trees or the year; loss with reason and refill; field work with status colour | P:10724-10732            | one row per kind from AN-183 fields; dot #0ea5e9 / #16a34a / #dc2626 / #7c3aed / #d97706 / #cbd5e1                            |
| B-43  | «Daha çox göstər (7 qalıb)»                                        | the next 15; gone at the end                                                                                                | P:631, P:10740           | the next page; «({rest} qalıb)» from the total                                                                                |
| B-44  | chip «Sahə işləri»                                                 | 15 of 16, «(1 qalıb)»; chip on                                                                                              | P:10737                  | the filtered first page with the filtered rest                                                                                |
| B-45  | the same chip again; a double click on a chip                      | unchanged; on                                                                                                               | P:10737                  | unchanged, no second read                                                                                                     |
| B-45b | the active chip after «Daha çox göstər» (gate G-1, G-12)           | back to the first 15 (P:10737 `kvTlN: 15`)                                                                                  | P:10737                  | back to the first 15 with «Daha çox göstər (1 qalıb)»; test G-1                                                               |
| B-46  | a filter with no events                                            | «Bu süzgəcdə hadisə yoxdur.» (1280 and 390)                                                                                 | P:619                    | f2k3 «Sahə işləri · 0» (the seed has no field work on f2k3, src/mocks/fieldWork.ts)                                           |
| B-47  | head click again; head double click                                | closes; a double click is timing-dependent (closed stayed closed at 1280, open became closed at 390)                        | P:10746                  | closes; a double click toggles twice and leaves it as it was                                                                  |
| B-48  | another kvartal with the timeline open and «Əkmə & itki» on        | open, the filter kept (1280 and 390, no reload)                                                                             | P:10735, P:10746         | Q116 a: open and the filter kept for the session; the new kvartal starts at its first 15                                      |
| B-49  | a kvartal with no event                                            | code: no «Tarixçə» block                                                                                                    | P:611                    | no block when the total is 0 (test only; every create writes an event)                                                        |
| B-50  | timeline read fails; next page fails; slow                         | n-a                                                                                                                         | -                        | ErrorState with retry inside the block; a failed next page keeps the rows and offers the button again; skeleton while loading |
| B-51  | many pages (31 events)                                             | owner data 22 → two pages                                                                                                   | P:10735                  | three pages 15 / 15 / 1 (test-only answer); counts from the backend, not from the loaded rows                                 |
| B-52  | a planting, loss, field-work or kvartal write elsewhere, then back | n-a (computed on render)                                                                                                    | -                        | the timeline and its counts read again (cache invalidation)                                                                   |
| B-53  | Viewer, Mühasib, Aqronom, «Bütün bağlar»                           | the whole timeline, view only (qa-muhasib and qa-baxis «13 hadisə», qa-aqronom the same chips)                              | P:611                    | the same for baxis@, muhasib@, aqronom@ (B14d) and under «Bütün bağlar»                                                       |
| B-54  | 390                                                                | chips 36 high wrap; rows 324 wide; date nowrap; «Daha çox» 324×44                                                           | P:618-631                | the same, no page scroll                                                                                                      |
| B-55  | events of one day (structure with a time, field work by date)      | QA-SEZON «Alma 2-ci»: five «redaktə» and «yaradıldı» above the field work of 21.10.2026                                     | P:10734                  | backend order (AN-183); test with a same-day pair                                                                             |
| B-56  | a field-material return or «Yararsız» (B15b, B15c), then the head  | «3 hadisə» before and after                                                                                                 | P:10721-10733            | the count and rows unchanged                                                                                                  |

## Seed needs (MSW)

- S-7 (B-40 .. B-56): `GET /v1/parcels/:id/timeline` built from `db.parcelHistory`, `db.plantings`, `db.losses` and the
  field-work entries of the parcel. f1k1: 1 history row (mock answers), 3 plantings (src/mocks/plantings.ts:143-155),
  its losses (src/mocks/plantings.ts:182), 7 field-work entries (src/mocks/fieldWork.ts, `parcelId: 'f1k1'` ×7):
  about 12 events (guess), under 15, so paging (B-43, B-51) needs a test-only answer or more seed events on one parcel;
  f2k3 (no field work) reaches the empty filter (B-46).

## App after the slice, measured (2026-11-14)

`node cells-app-b15d.mjs 1280|390` → `out/b15d-app-1280.txt`, `out/b15d-app-390.txt` (seed f1k1: 16 events, field work
8, «Əkmə & itki» 5, «Struktur» 3; two seed edits take it past one page). Head 445×15 / 324×15, gap 6, «Tarixçə» 12px /
600 #475569, count 11px #94a3b8, caret 13 rotate 90° .2s; chips 36 high radius 999, padding 0 12px, 11.5px / 600, on
#0f172a / white, off white / #475569 / #e2e8f0, «Hamısı · 16» 86×36, «Struktur · 3» 88×36 (at 390 on a second line,
y +42); rows 445×46 (two lines) and 445×61 (with who), 324×62 (three lines), padding 6px 0, border-top #f8fafc, dot 9×9
by kind; «Daha çox göstər (1 qalıb)» 445×44 / 324×44 dashed #cbd5e1 radius 9, 12.5px / 600 #475569, mt 8 → 16 rows,
button gone; each chip its group (8 / 5 / 3), a double click on the active chip unchanged; f1k3 without a reload: open,
«Əkmə & itki · 2» kept; f2k3 «Sahə işləri · 0» «Bu süzgəcdə hadisə yoxdur.» 445×27 / 324×27; head double click open
stays open, a click closes; baxis@, muhasib@, aqronom@: the same chips and 15 rows; teskilat@ («Bütün bağlar») f4k1
«4 hadisə»; scroll width 1280 / 1280, 390 / 390. The first own run found the rows 1px short (45 vs 46, 61 vs 62): the
sub and who lines lacked the prototype's `margin-top:1px` (P:625-626), fixed.

## Built (2026-11-14)

- `src/features/land/components/ParcelTimeline.tsx` (replaces `ParcelHistory.tsx`), store
  `src/features/land/store/useParcelTimelineStore.ts`, schema `timelineItemSchema` / `parcelTimelineSchema`
  (`src/features/land/schemas.ts`), `landApi.timeline` and `useParcelTimelineQuery` (keys under
  `landKeys.parcels(farmId)`, so planting and parcel writes refresh it; field-work writes refresh
  `landKeys.timelines(farmId)`, `src/features/field-work/api/useFieldWorkMutations.ts:31`). The old `/history` read
  is gone from the app and the mock.
- Mock AN-183 `src/mocks/timeline.ts`, handler `src/mocks/handlers/land.ts:365`; seed: creation note on every seed
  parcel, two edits on f1k1 (`src/mocks/db.ts`).
- Tests `src/test/landTimeline.test.tsx` B-40 .. B-56 (20, all red first); B-52 also seen red with the field-work
  invalidation removed. `src/test/land.test.tsx` wizard test opens the timeline (closed by default) before the note.

## Gate round 1 fixes (2026-11-14, docs/inventory/gates/land-b14d-b15.md)

- G-1 bug: a chip pick (the active one too) and each new visit of the kvartal drop the pages loaded with «Daha çox
  göstər» (`src/features/land/components/ParcelTimeline.tsx:46-63`, key `landKeys.parcelTimeline`), so the list goes
  back to the first 15 as the prototype (P:10737 `kvTlN: 15`) and Q116 a. Tests G-1 ×3 red first; gate script
  `scripts/parity/gate-land-b14d-b15/tl-paging.mjs app` → `out/tl-paging-app-after-r1.txt` (a, b, c: 15 rows).
- G-2 bug: a completed line's sub-line adds the harvest split « (Sort qty, …)», the fact note and «[materialsız:
  reason]» (P:15232-15238); AN-183 FIELD_WORK gains `harvest`, `note`, `noMaterialReason` (mock src/mocks/timeline.ts).
  Tests B-42 (Sİ-007 split) and G-2 red first.
- G-3 risk: field-work writes refresh `landKeys.parcels(farmId)` and `landKeys.org()` (the parcel read with «Bu sezon
  su» and the «Bütün bağlar» detail), `src/features/field-work/api/useFieldWorkMutations.ts`. Test G-3 red first.
- G-7 nit: test G-7 (test-only answer) shows the who line on a planting and a loss; a pin, green at once (generic
  render path). The mock has no creator for plantings and losses (AN-183 `who`, backend).
- Own live run again after the fixes: `out/b15d-app-1280.txt`, `out/b15d-app-390.txt`.

## Not verified

- Code only: the archive event (P:10733); a harvest that is not cancelled (#d97706, P:10731); the same-day order of a
  time-stamped row against a date-only row beyond the observed days (P:10734); more than two pages (owner data max 22).
- The prototype timeline T8 .. T14 steps at 390 in the reload run (covered instead by the no-reload run C1 .. C10).
- Who of a planting and of a loss: the prototype shows the creator; the mock sends none (AN-183 `who`, AN-132).
