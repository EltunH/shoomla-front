# Inventory: the stored crew text in the journal, the dialogs and the kvartal timeline (S3 F1b)

Status: complete
Scope: group F1 follow-ups, slice F1b (`findings.md` 2026-11-15 «journal crew column still joins categories»): the
backend keeps one crew text per work entry, written when the entry is created (prototype `w.crew`, P:14185: one name
«{name} {n} nəfər», several «{A} + {B} · {n} nəfər», each name once, n = every head incl. the monthly staff); every
place that shows the crew reads that text instead of joining the lines on the client. The mock already builds it for
the `fw` file and the «KİM» cell (`crewText`, then in the finance handler, gate fieldwork-b19-b20 G-10 fix `fb48d5c`;
moved in this slice to `src/mocks/fieldWork.ts:193`, the entry form `entryCrewText` :208). The frontend stops formatting it (non-negotiable: backend computes, frontend formats).
Prototype readers of `w.crew`: journal row `crew: w.crew` P:11043; complete dialog meta P:14790; cancel dialog meta
`fwcMeta` P:14811; kvartal timeline sub-line part `(w.crew||'')` P:10730-10732 (no who); `fw` file P:14249 (built).
Correction (session 30): the draft cited P:10496 `who:(e.crew||'Sahə işi')` for the kvartal timeline; that line is the
lake card's irrigation rows (`_fwIrr`, Göllər), not the kvartal timeline, so the timeline has no «Sahə işi» fallback.
Live (`scripts/parity/s3-f1/crew-column.mjs`): the prototype prints the stored text as it is (probe: Sİ-074 set to
«Həmyəlidən gələnlər + Göylərdən · 5 nəfər» → cell «Həmyəlidən gələnlər + Göylərdən · 5 nəfər», 190x85 at 1280, 256x70
at 390, `out/crew-proto-probe-*.txt`). The owner data has no multi-category entry (56 entries, data scan). App today
(`out/crew-app-1280.txt`): «Həmyəlidən gələnlər 3 nəfər, Göylərdən 2 nəfər» (190x99), staff only «Elşən Quliyev, Rauf
Hüseynov», one entry with an empty cell (190x51).
Gate: docs/inventory/gates/followups-f1.md
API: new field `crewText` (string) on the work entry and on the timeline FIELD_WORK item: AN-190 (to file).

## Elements

The element cell holds the element and what the app shows (the former «expected app» column).

| id   | element                                                                                                                                                                                                             | prototype                                                      | status | ref                                                                                                                                                            |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I-1  | schema `crewText: z.string()` on `workEntrySchema`; the mock sends the stored text on every entry read (list, detail, create, complete, cancel responses)                                                           | P:14185                                                        | built  | src/features/field-work/schemas.ts:228; mock `served` src/mocks/handlers/fieldWork.ts:355                                                                      |
| I-2  | journal row BRİQADA cell: `entry.crewText` as it is                                                                                                                                                                 | P:11043 `crew: w.crew`                                         | built  | src/features/field-work/components/JournalCard.tsx:356                                                                                                         |
| I-3  | journal search text: matches `entry.crewText` («+» form)                                                                                                                                                            | P:11013 (the search string joins `w.crew` with the row values) | built  | src/features/field-work/components/JournalCard.tsx:123                                                                                                         |
| I-4  | complete dialog meta line ends with `entry.crewText`                                                                                                                                                                | P:14790 `… · cEntry.crew`                                      | built  | src/features/field-work/components/CompleteDialog.tsx:877                                                                                                      |
| I-5  | cancel dialog meta line ends with `entry.crewText`                                                                                                                                                                  | P:14811 `fwcMeta … · fwcE.crew`                                | built  | src/features/field-work/components/CancelDialog.tsx:92                                                                                                         |
| I-6  | kvartal timeline FIELD_WORK row: the item's `crewText` in the sub-line; the structured `crew` list goes (nothing else reads it)                                                                                     | P:10730-10732 (`w.crew` or an empty text, no who)              | built  | src/features/land/components/ParcelTimeline.tsx:211 (sub-line :198-215); schema src/features/land/schemas.ts:315; mock src/mocks/timeline.ts:99                |
| I-7  | entry with no crew and no staff (one seed entry, Sİ-032): journal cell empty (mock gives an empty text, as the `fw` file P:14249 `w.crew` or empty); timeline: no crew part (no fallback, see the correction above) | P:10730-10732 (`w.crew` or an empty text)                      | built  | src/mocks/fieldWork.ts:209 (`entryCrewText`: empty without crew and staff)                                                                                     |
| I-8  | `useFieldWorkLookups.crewText` and the i18n keys `fieldWork.crewLine` / `land.history.crew`: removed when no caller is left (dead code removed in the same commit; i18n parity)                                     | P:11043 (the prototype prints the stored text, no client join) | built  | src/features/field-work/components/JournalCard.tsx:356 (the cell reads `entry.crewText`; the three names have no hit in `src/` outside tests, grep 2026-11-15) |
| I-9  | «Bütün bağlar» journal (teskilat@ / sahib@): the same text per row, `entry.crewText`                                                                                                                                | P:11043                                                        | built  | src/features/field-work/components/JournalCard.tsx:356                                                                                                         |
| I-10 | tests pinning the joined text (and any `e2e/` hit): new «A + B · n nəfər» texts                                                                                                                                     | P:14185 (the «A + B · n nəfər» form)                           | built  | src/test/landTimeline.test.tsx:82, :85, :312                                                                                                                   |

## Behaviour table (tests red first)

| input / state                             | expected                                                                | source           |
| ----------------------------------------- | ----------------------------------------------------------------------- | ---------------- |
| Sİ-009 (two categories, 3 + 2)            | journal, timeline, dialogs: «Həmyəlidən gələnlər + Göylərdən · 5 nəfər» | P:14185          |
| Sİ-008 (two monthly staff, Q67 c)         | «Elşən Quliyev + Rauf Hüseynov · 2 nəfər»                               | P:14185, Q67 c   |
| one category entry                        | «Həmyəlidən gələnlər 4 nəfər» (unchanged)                               | P:14185          |
| search «+ Göylərdən»                      | Sİ-009 found                                                            | I-3              |
| open complete / cancel on a pending entry | meta ends with the stored text                                          | P:14790, P:14811 |
| entry without crew                        | journal empty cell; timeline sub-line without a crew part               | P:10730-10732    |

## Live check plan (own run, 1280 / 390)

`scripts/parity/s3-f1/crew-column.mjs app` after the change: cell text and box per row (Sİ-009 one line shorter: 190x99
→ about 190x85 as the prototype probe), plus the cancel / complete meta line and the timeline row (Quba f1k1) boxes.

## Result (session 30, 2026-11-15)

Built I-1 .. I-10. `crewText` on the work entry schema and on the timeline FIELD_WORK item (AN-190 filed); the mock
stores it at create (seed builder, `POST`) and recomputes it at every read (`served`), one helper `entryCrewText` in
`src/mocks/fieldWork.ts` (moved `crewText` there from the finance handler, no import cycle) for the entry, the timeline,
the `fw` file and the finance party. The journal cell and search, the complete and cancel meta and the timeline
sub-line print it as is; `useFieldWorkLookups.crewText`, `fieldWork.crewLine` and `land.history.crew` removed (i18n
parity 3325 keys). Tests: `src/test/fieldWorkCrewText.test.tsx` 5 seen red first, then green; `landTimeline` B-42 / G-2
updated and seen red against the old code; field-work, landTimeline, finance, attendance suites 22 files 500 passed.
Own live run: journal column `scripts/parity/s3-f1/crew-column.mjs app` (`out/crew-app-after-{1280,390}.txt` against
`out/crew-app-{1280,390}.txt`): Sİ-009 «Həmyəlidən gələnlər + Göylərdən · 5 nəfər» 190x99 (unchanged, the wage lines
set the height), Sİ-008 «Elşən Quliyev + Rauf Hüseynov · 2 nəfər» 190x70 -> 190x85 (two lines, the prototype form),
every other cell unchanged. Timeline `scripts/parity/s3-f1/crew-timeline-app.mjs` before / after: 445x46 rows unchanged
at 1280; at 390 Sİ-008 324x46 -> 324x62 (longer text), Sİ-009 324x62 unchanged; cancel meta of Sİ-015 unchanged (one
category).
