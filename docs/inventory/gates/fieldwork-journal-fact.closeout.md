# Closeout: fieldwork-journal-fact

Date: 2026-11-08
Result: closed

Round 2 (`fieldwork-journal-fact.md`) left one risk (G-7, inventory claims) and nits. The builder fixed the inventory
from the measured values and the code, and closed the cheap nits in the same change; re-ran `fieldWork.test.tsx` and
`fact.mjs app 1280`.

| id  | fix file:line                                                                                                                                                                        | test name                                                                                     |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| G-1 | src/features/field-work/fact.ts:30 (« · [materialsız: …]»)                                                                                                                           | FW-02 G-1: a line completed without material adds « · [materialsız: reason]»                  |
| G-2 | src/features/field-work/fact.ts:6 (weights by OQ-15)                                                                                                                                 | FW-02: the FAKT cell carries the harvest split … (tons)                                       |
| G-3 | src/features/field-work/fact.ts:51 (raw digits, plain spaces)                                                                                                                        | FW-02 G-3: the text search finds a quantity typed as plain digits (red with the old haystack) |
| G-4 | docs/inventory/fieldwork-journal-fact.md behaviour table (measured prototype values)                                                                                                 | doc only                                                                                      |
| G-5 | src/features/field-work/components/EntryDetailDialog.tsx:49 (the shared text, no callouts)                                                                                           | FW-02 G-5: the detail «Axşam: fakt» holds the same text as the journal                        |
| G-7 | docs/inventory/fieldwork-journal-fact.md I-1 gap and the behaviour rows: app values as `formatWeight` gives them, prototype values as measured (proto2 Sİ-208) or marked «from code» | doc only                                                                                      |

Nits: N-2 (fixed: the three orphaned i18n keys removed), N-3 (fixed: the map line), N-4 (fixed: «—» is no search hit),
N-1 (non-weight units keep the app number format; listed), N-5 (the complete dialog's harvest total stays in kq; outside
this slice, listed), N-6 (mock `docSequence` collides with seeded numbers; outside this slice, listed).
