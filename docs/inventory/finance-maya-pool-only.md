# Inventory: finance - Maya dəyəri «yığım yoxdur» chip and note

Status: complete
Prototype: P:1638-1665 (row and detail markup), P:12180 (`poolOnly`), P:12186 (note), P:12210 (chip), P:12168 (young kvartals)
Gate: docs/inventory/gates/finance-maya-pool-only.md

Scope (A3-rest slice Y-4, audit Y-4): which Maya kvartal rows carry the «yığım yoxdur» chip and the «Xərc yığılır …» note.
Not here: the «sortsuz yığım» chip and its note (built, unchanged), the forecast columns.

Logic source: `wiki/prototype/Finance Maya Logic.md` §2 («Kvartal block»: `poolOnly` = no sort rows and cost > 0) and
§6 (row, detail notes).

| id  | element                                                                                                                                                         | prototype        | status   | ref                                                   | gap                                                                                                                                                                                                                                 |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- | -------- | ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I-1 | Chip «yığım yoxdur» (10px / 700 #b45309 on #fffbeb) only when the kvartal has no sort rows and its cost > 0, sortless harvest or not (`poolOnly` wins the chip) | P:12180, P:12210 | built    | src/features/finance/components/CostPriceView.tsx:533 | Y-4: the app showed it for any kvartal with 0 kg (a sort row with a targeted cost and no harvest too, or a kvartal without cost); test Y-4; gate G-1: a sortless kvartal without sorts showed «sortsuz yığım»; test Y-4 (Kvartal D) |
| I-2 | Detail note «Xərc yığılır — bu kvartalda hələ yığım faktı yoxdur; maya yığımdan sonra çıxır.» on the same rule                                                  | P:1664           | built    | src/features/finance/components/CostPriceView.tsx:533 | same flag drives the note; test «Maya shows the backend figures …» (Kvartal 2); with sortless harvest both notes show (test Y-4, Kvartal D)                                                                                         |
| I-3 | A kvartal with sortless harvest and sort rows (or no cost) shows «sortsuz yığım»                                                                                | P:12210          | built    | src/features/finance/components/CostPriceView.tsx:531 | unchanged                                                                                                                                                                                                                           |
| I-4 | A young kvartal is not in the table (it goes to «Cavan kvartallar»)                                                                                             | P:12168          | api-need | AN-123                                                | gate G-3: the parcels list must leave young kvartals out (AN-123 note); the mock has none                                                                                                                                           |
| I-5 | A kvartal with no sort rows and no cost is not listed                                                                                                           | P:12165          | n-a      | not-listed                                            | gate G-2: neither side lists it; the Y-4 test case «Kvartal C» is a guard only                                                                                                                                                      |

## Behaviour table

| row          | input / action                                                     | prototype result                                                            | P:line               | test                             |
| ------------ | ------------------------------------------------------------------ | --------------------------------------------------------------------------- | -------------------- | -------------------------------- |
| for I-1      | no sort rows, cost 50 ₼                                            | chip «yığım yoxdur»                                                         | P:12180              | Y-4 (Kvartal A)                  |
| for I-1      | a sort row (targeted cost 30 ₼), 0 kg                              | no chip                                                                     | P:12180              | Y-4 (Kvartal B)                  |
| for I-1      | no sort rows, cost 0                                               | no chip                                                                     | P:12180              | Y-4 (Kvartal C)                  |
| for I-1, I-2 | no sort rows, a cost, 25 kq sortless                               | chip «yığım yoxdur»; notes «Xərc yığılır …» and «Diqqət: … sortsuz yığım …» | P:12180, P:1664-1665 | Y-4 (Kvartal D)                  |
| for I-3      | sort rows + sortless harvest; no sorts + cost 0 + sortless harvest | «sortsuz yığım» chip and the «Diqqət» note only                             | P:12210, P:1665      | gate rounds 1-2 (measured equal) |
| for I-2      | a sort row with 0 kg (Kvartal B)                                   | no «Xərc yığılır» note                                                      | P:1664               | gate round 2 (measured equal)    |

Tests: `src/test/finance.test.tsx` Y-4, red before the fix 2026-11-08 (Kvartal B showed the chip); round 1: Kvartal D red before its fix. Own live run:
`scripts/parity/fin-m/maya-chip.mjs 1280` (Alma Kvartal 2 and Şaftalı Kvartal 1 with the chip, no sorts and a cost).
