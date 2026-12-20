# LT «Audit jurnalı» (audit) - text fate table

Owner decision 2026-12-20 (Phase LT, `scripts/parity/lt/BUILD-BRIEF.md`). Test: `src/test/ltAuditText.test.tsx`.

| #     | Key                                    | az text                                                 | File:line (before)                 | Fate   | Reason                                                 | Status |
| ----- | -------------------------------------- | ------------------------------------------------------- | ---------------------------------- | ------ | ------------------------------------------------------ | ------ |
| AUD-1 | `audit.subtitle`                       | Dəyişməz əməliyyat izi                                  | AuditView.tsx:136                  | remove | repeats `audit.immutable` in the card head             | built  |
| AUD-2 | `audit.immutable`                      | Dəyişməz jurnal — qeydlər silinmir, yalnız əlavə olunur | AuditView.tsx:148                  | keep   | the only place the no-delete rule shows (legal notice) | kept   |
| AUD-3 | `audit.searchHint`                     | Axtarış üçün ən az 3 hərf və ya rəqəm yazın             | AuditView.tsx:212                  | keep   | input hint that prevents a wrong entry                 | kept   |
| AUD-4 | detail labels, empty texts, count chip | field labels / empty states / counts                    | AuditDetail, AuditTable, AuditView | keep   | labels, empty states and counts                        | kept   |
