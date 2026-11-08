# Inventory: field work - the plan created toast

Status: complete
Prototype: P:14212 (`opSave` toast)
Gate: docs/inventory/gates/fieldwork-plan-toast.md

Scope (A3-rest gate row FW-12 O-1): after a plan save the toast names the line's doc number when one line was created,
the count when several. Not here: the other save answers (check order, done).

Logic source: `wiki/prototype/Field Work Drawer Logic.md` (save, line 197).

| id  | element                                                                                                    | prototype     | status | ref                                                   | gap                                                                                                                   |
| --- | ---------------------------------------------------------------------------------------------------------- | ------------- | ------ | ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| I-1 | One line: success toast «İş qeydi yaradıldı — {Sİ-n}»                                                      | P:14212       | built  | src/features/field-work/components/PlanDrawer.tsx:496 | FW-12 gate O-1: «İş qeydi yaradıldı (1 sətir)»                                                                        |
| I-2 | Several lines (one per kvartal): «{N} iş qeydi yaradıldı»                                                  | P:14212       | built  | src/features/field-work/components/PlanDrawer.tsx:496 | was «… ({N} sətir)»                                                                                                   |
| I-3 | The journal lists lines saved together with the higher number first (same date and status: newer id first) | P:11034-11036 | built  | src/mocks/handlers/fieldWork.ts:776                   | gate G-1: the mock kept the request order (Sİ-032 above Sİ-033); the seed order test now reads Sİ-015, Sİ-014, Sİ-012 |

## Behaviour table

| row     | input / action                    | prototype result                                       | P:line        | test                                           |
| ------- | --------------------------------- | ------------------------------------------------------ | ------------- | ---------------------------------------------- |
| for I-1 | one kvartal, «Ot biçini», «Saxla» | green toast «İş qeydi yaradıldı — Sİ-n», drawer closed | P:14212       | plan drawer: the created toast names the doc … |
| for I-2 | two kvartals                      | «2 iş qeydi yaradıldı» (map line 197, measured)        | P:14212       | same (the plural text)                         |
| for I-3 | two kvartals saved in one plan    | the higher «Sİ-n» on top                               | P:11034-11036 | journal order: lines saved together …          |

Tests: `src/test/fieldWork.test.tsx` «plan drawer: the created toast names the doc …», red before the code 2026-11-08 (the
old «(1 sətir)» text); round 1: the journal order test red before the mock fix. G-4 nit: the plural is checked through `t()` and live by the gate (two kvartals), not by a drawer test.
