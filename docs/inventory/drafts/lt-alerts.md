# LT «Xəbərdarlıqlar» (alerts) - text fate table

Owner decision 2026-12-20 (Phase LT, `scripts/parity/lt/BUILD-BRIEF.md`). Test: `src/test/ltAlertsText.test.tsx`.

| #     | Key                                                       | az text                                                            | File:line (before) | Fate   | Reason                                                                 | Status |
| ----- | --------------------------------------------------------- | ------------------------------------------------------------------ | ------------------ | ------ | ---------------------------------------------------------------------- | ------ |
| ALT-1 | `alerts.subtitle`                                         | Bütün modullardan aktiv siqnallar — sətrə klik aid səhifəyə aparır | AlertsView.tsx:84  | remove | repeats the title and the list head; usage instruction                 | built  |
| ALT-2 | `alerts.headHint`                                         | — sətrə klik aid səhifəyə aparır · həll olunan özü itir            | AlertsView.tsx:152 | remove | usage instruction; a solved signal leaving the list shows itself       | built  |
| ALT-3 | `alerts.period.hint`                                      | — yalnız norma-altı siqnallara təsir edir                          | AlertsView.tsx:230 | «i»    | scope of the setting; beside its label (text without the leading dash) | built  |
| ALT-4 | `alerts.kinds.*.sub`                                      | the signal's facts (sums, names, dates)                            | alertText.ts       | keep   | data of each signal                                                    | kept   |
| ALT-5 | `alerts.empty`, `emptyCategory`, `headActive`, `headSeen` | empty texts / counts                                               | AlertsView.tsx     | keep   | empty states and counts                                                | kept   |
