# Inventory: the stored crew text in the journal, the dialogs and the kvartal timeline (S3 F1b)

Status: draft
Scope: group F1 follow-ups, slice F1b (`findings.md` 2026-11-15 «journal crew column still joins categories»): the
backend keeps one crew text per work entry, written when the entry is created (prototype `w.crew`, P:14185: one name
«{name} {n} nəfər», several «{A} + {B} · {n} nəfər», each name once, n = every head incl. the monthly staff); every
place that shows the crew reads that text instead of joining the lines on the client. The mock already builds it for
the `fw` file and the «KİM» cell (`crewText`, `src/mocks/handlers/finance.ts:2586`, gate fieldwork-b19-b20 G-10 fix
`fb48d5c`). The frontend stops formatting it (non-negotiable: backend computes, frontend formats).
Prototype readers of `w.crew`: journal row `crew: w.crew` P:11043; complete dialog meta P:14790; cancel dialog meta
`fwcMeta` P:14811; kvartal timeline `who:(e.crew||'Sahə işi')` P:10496; `fw` file P:14249 (built).
Live (`scripts/parity/s3-f1/crew-column.mjs`): the prototype prints the stored text as it is (probe: Sİ-074 set to
«Həmyəlidən gələnlər + Göylərdən · 5 nəfər» → cell «Həmyəlidən gələnlər + Göylərdən · 5 nəfər», 190x85 at 1280, 256x70
at 390, `out/crew-proto-probe-*.txt`). The owner data has no multi-category entry (56 entries, data scan). App today
(`out/crew-app-1280.txt`): «Həmyəlidən gələnlər 3 nəfər, Göylərdən 2 nəfər» (190x99), staff only «Elşən Quliyev, Rauf
Hüseynov», one entry with an empty cell (190x51).
Gate: docs/inventory/gates/followups-f1.md
API: new field `crewText` (string) on the work entry and on the timeline FIELD_WORK item: AN-190 (to file).

## Elements

| id   | element                                                                                                                                             | prototype                           | expected app                                                                                                                                | status |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| I-1  | schema: `crewText: z.string()` on `workEntrySchema` (src/features/field-work/schemas.ts:225 area); mock sends `crewText(entry)` on every entry read | P:14185                             | every journal / detail read carries it; mock list, detail, create, complete, cancel responses                                               | todo   |
| I-2  | journal row BRİQADA cell, src/features/field-work/components/JournalCard.tsx:354                                                                    | P:11043 `crew: w.crew`              | `entry.crewText` as it is                                                                                                                   | todo   |
| I-3  | journal search text, JournalCard.tsx:121                                                                                                            | search over the row values          | matches `entry.crewText` («+» form)                                                                                                         | todo   |
| I-4  | complete dialog meta line, src/features/field-work/components/CompleteDialog.tsx:877                                                                | P:14790 `… · cEntry.crew`           | `entry.crewText`                                                                                                                            | todo   |
| I-5  | cancel dialog meta line, src/features/field-work/components/CancelDialog.tsx:92                                                                     | P:14811 `fwcMeta … · fwcE.crew`     | `entry.crewText`                                                                                                                            | todo   |
| I-6  | kvartal timeline FIELD_WORK row crew, src/features/land/components/ParcelTimeline.tsx:207-211 (mock src/mocks/timeline.ts:78)                       | P:10496 `who: e.crew`               | the item's `crewText`; the structured `crew` list goes if nothing else reads it                                                             | todo   |
| I-7  | entry with no crew and no staff (one seed entry, empty cell today)                                                                                  | `e.crew \|\| 'Sahə işi'` (timeline) | journal: empty as today (mock `''`, fw file P:14249 `w.crew\|\|''`); timeline: «Sahə işi» as the prototype fallback (new i18n key, az + en) | todo   |
| I-8  | `useFieldWorkLookups.crewText` and `fieldWork.crewLine` / `land.history.crew` i18n keys: removed when no caller is left                             | -                                   | dead code removed in the same commit; i18n parity                                                                                           | todo   |
| I-9  | «Bütün bağlar» journal (teskilat@ / sahib@): the same text per row                                                                                  | P:11043                             | `entry.crewText`                                                                                                                            | todo   |
| I-10 | tests pinning the joined text: src/test/landTimeline.test.tsx:82, :85, :312 and any `e2e/` hit: new «A + B · n nəfər» texts                         | -                                   | updated                                                                                                                                     | todo   |

## Behaviour table (tests red first)

| input / state                             | expected                                                                | source           |
| ----------------------------------------- | ----------------------------------------------------------------------- | ---------------- |
| Sİ-009 (two categories, 3 + 2)            | journal, timeline, dialogs: «Həmyəlidən gələnlər + Göylərdən · 5 nəfər» | P:14185          |
| Sİ-008 (two monthly staff, Q67 c)         | «Elşən Quliyev + Rauf Hüseynov · 2 nəfər»                               | P:14185, Q67 c   |
| one category entry                        | «Həmyəlidən gələnlər 4 nəfər» (unchanged)                               | P:14185          |
| search «+ Göylərdən»                      | Sİ-009 found                                                            | I-3              |
| open complete / cancel on a pending entry | meta ends with the stored text                                          | P:14790, P:14811 |
| entry without crew                        | journal empty cell; timeline per I-7                                    | P:10496          |

## Live check plan (own run, 1280 / 390)

`scripts/parity/s3-f1/crew-column.mjs app` after the change: cell text and box per row (Sİ-009 one line shorter: 190x99
→ about 190x85 as the prototype probe), plus the cancel / complete meta line and the timeline row (Quba f1k1) boxes.
