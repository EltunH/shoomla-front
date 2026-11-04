# Gate: plantings-loss-dialog

Date: 2026-11-04
Checked: round 5 (owner-approved extra round 2026-11-04: narrow re-check of every finding open after round 4, and of the changes made since round 4). Prototype P:6592 (earlier prototype readings stand); app /plantings?parcel=f1k1 («İtki / köçür» on Golden), widths 1280 / 390, role sahib; owner data agri-data-2026-11-03.json. Code: the working tree
Result: pass

Method (round 5). No finding was open after round 4. `LossDialog.tsx` was last written at 16:15 (file time), before the round 4 report (16:53); `git diff` against HEAD still shows only the `className="hover:bg-danger"` save change checked in round 3. The inventory file was rewritten after round 4 (16:56), so every `LossDialog.tsx` ref of its 42 `built` rows was printed at its line (gate scratchpad, one `node -e` pass): each names its element (e.g. I-14 :300 and I-22 :432 the `grid grid-cols-2 gap-3`, I-23 :449 the hint `Trans`, I-29 :248 `disabled={!isOk || isPending}`, I-43 :105 the whole-number qty, I-39 :166 the move toast); I-40 cites `src/shared/ui/Modal.tsx:79`, I-4 stays `n-a`. No `SeasonsPanel.tsx` / `PlantingsView.tsx` ref in this inventory. `npx vitest run src/test/plantingsPanel.test.tsx`: 24 passed (includes «gate loss G-2»). No live re-measure: no dialog code changed since round 3's live pass at 1280 / 390.

| id  | severity (bug / risk / nit / q) | finding                                                                                                      | prototype                     | app                                                        |
| --- | ------------------------------- | ------------------------------------------------------------------------------------------------------------ | ----------------------------- | ---------------------------------------------------------- |
| G-1 | risk, fixed                     | Closed in round 3 (Escape and outside click leave 0 dialogs; I-40 with OQ-18 / OQ-24).                       | P:6559-6560                   | `src/shared/ui/Modal.tsx:79`, `:83`                        |
| G-2 | risk, fixed                     | Closed in round 3; `LossDialog.tsx` unchanged since, test «gate loss G-2» passes.                            | P:6573-6574, P:13573, P:13622 | `LossDialog.tsx:105`, `:316-324`, `:424-428`               |
| G-3 | risk, fixed                     | All 42 `built` refs still name their element after the inventory rewrite (printed at each line this round).  | inventory                     | `docs/inventory/plantings-loss-dialog.md`                  |
| G-4 | nit, fixed                      | Closed in round 3 (valid save keeps rgb(220,38,38) on hover; disabled save rgb(203,213,225), `not-allowed`). | P:6608, P:13653               | `LossDialog.tsx:246-248`, `src/shared/ui/Button.tsx:16-17` |
| G-5 | nit, fixed                      | Closed in round 3.                                                                                           | P:6560, P:6572                | inventory I-2, I-14                                        |
| G-6 | nit, fixed                      | Closed in round 3.                                                                                           | P:13573, P:6574               | inventory I-42, I-43                                       |
| G-7 | nit, fixed                      | Closed in round 4; I-22 cites :432 (the two-column grid), I-23 :449 (the hint).                              | P:6592                        | `LossDialog.tsx:432`, `:449`                               |

No bug or risk open, no missing row, no nit open. No owner question.
