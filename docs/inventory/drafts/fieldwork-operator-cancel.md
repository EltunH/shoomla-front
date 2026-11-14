# Inventory: field work - the Operator cancels a pending plan (S3 FW-19b)

Status: draft
Scope: owner answer FW-19 (`docs/OWNER_QUESTIONS_2026-11-03.md:443`: «Operator may cancel a pending plan (write on
`emeliyyatlar`; app limits it to Sahib / Menecer in `src/features/field-work/permissions.ts:14-15`, backend source for
that limit not found)»), second part. The ✕ on a pending journal row and the cancel dialog for the Operator. The dialog
itself is built and gated for Sahib / Menecer (journal and detail maps); this slice only opens it to the Operator.
Prototype: X condition P:11049 (`pending:(pending&&_cwCur)`), `askCancel` P:11050, X markup P:1410, cancel modal
P:6142-6164, `fwcConfirm` P:14808-14828, Operator `emeliyyatlar` 2 P:7865.
Maps: `wiki/prototype/Field Work Detail Logic.md` §4, §5; `wiki/prototype/Field Work Journal Logic.md` §2.
Gate: docs/inventory/gates/fw19-owner-answers.md
API: AN-185 (new: `POST /v1/work-entries/{id}/cancel` for OPERATOR, own farm only; backend 3.06 lists cancel for
Sahib / Menecer, `docs/design/FIELD_WORK_SPEC.md:63` «no cancel»).

## Live runs (2026-11-14)

- Prototype: `SHOOMLA_OWNER_DATA=… node scripts/parity/fw/detail.mjs proto 1280 operator` and `… 390 operator`
  (`scripts/parity/s3-fw19/out/detail-proto-operator-{1280,390}.txt`; the script adds the pending Sİ-990 to the page's
  own storage). Operator (resad@agroshefa.az): pending row «Tamamla», eye, X; X opens «Səhər planını ləğv et?» 880×334
  at 1280, overlay .44 z70; Escape and an outside click keep it; «Ləğv et» grey `not-allowed` for «» and « ab », red
  pointer for «abc»; save → toast «Yadda saxlanıldı», modal closed, row opacity .55, fact «Ləğv: yağış düşdü», detail
  badge «ləğv». `journal.mjs proto 1280 resad@agroshefa.az` (`journal-proto-operator-1280.txt`).
- App before the slice: `node scripts/parity/s3-fw19/roles-app.mjs 1280` (`out/roles-app-before-1280.txt`): operator@
  pending row «Tamamla», «Ətraflı bax», no ✕ («C0 cancel: no cancel button»); sahib@ ✕ 32×32 at x 1204, dialog
  880×286 «Səhər planını ləğv et?», «İmtina» 80×39, «Ləğv et» 86×39 disabled.

## Elements

| id   | element                                                                                      | prototype             | status   | ref                                                          |
| ---- | -------------------------------------------------------------------------------------------- | --------------------- | -------- | ------------------------------------------------------------ |
| I-1  | ✕ «Səhər planını ləğv et (səbəblə, audit izi ilə)» on a pending row for the Operator (table) | P:1410, P:11049       | api-need | AN-185; src/features/field-work/permissions.ts:15 (to build) |
| I-2  | the same ✕ on the phone card (390)                                                           | P:1410, P:11049       | api-need | AN-185                                                       |
| I-3  | no ✕ on a completed / cancelled / partial row, for every role                                | P:11049               | built    | src/features/field-work/components/JournalCard.tsx:425       |
| I-4  | dialog for the Operator: title, meta, materials note, reason, note, «İmtina», «Ləğv et»      | P:6142-6164           | built    | src/features/field-work/components/CancelDialog.tsx          |
| I-5  | «Ləğv et» enabled at a trimmed reason of 3+ characters                                       | P:6159, P:14828       | built    | src/features/field-work/components/CancelDialog.tsx          |
| I-6  | Escape and an outside click keep the dialog                                                  | P:6144 (measured)     | built    | src/features/field-work/components/CancelDialog.tsx          |
| I-7  | save: one request in flight, busy button, toast, row «ləğv» .55 with «Ləğv: {reason}»        | P:14817-14828         | api-need | AN-185; mock src/mocks/handlers/fieldWork.ts:1437 (to build) |
| I-8  | the Operator cancels only lines of its own orchard (its scope); another orchard's line → 403 | P:16650-16655 (scope) | api-need | AN-185                                                       |
| I-9  | the period lock and the fuel issue refusals apply to the Operator as to Sahib                | P:14817-14824         | built    | src/mocks/handlers/fieldWork.ts (cancel rules, unchanged)    |
| I-10 | the cancel is not offered in the detail (no cancel button there), for every role             | P:4634-4639           | built    | src/features/field-work/components/EntryDetailDialog.tsx     |
| I-11 | Aqronom and Baxış still get no ✕                                                             | P:11049 (`_cwCur`)    | built    | src/features/field-work/permissions.ts:15                    |

## Behaviour table

| id  | input / state                         | expected (prototype)                                                             | source                    |
| --- | ------------------------------------- | -------------------------------------------------------------------------------- | ------------------------- |
| B-1 | operator@, pending row                | «Tamamla», eye, ✕                                                                | P:11049, live P0          |
| B-2 | operator@, completed or cancelled row | the eye only                                                                     | P:11049                   |
| B-3 | ✕                                     | the dialog opens with the row's meta; the reason empty                           | P:11050, live C1          |
| B-4 | reason «», « ab »                     | «Ləğv et» disabled                                                               | P:14828, live C2          |
| B-5 | reason «abc» and «Ləğv et»            | one cancel request with the trimmed reason; toast; dialog closed; row «ləğv» .55 | P:14825-14828, live C3-C4 |
| B-6 | double click «Ləğv et»                | one request (useInFlight), button busy until the answer                          | owner 2026-11-09          |
| B-7 | the request fails (409 / 403 / 423)   | error toast, dialog stays, button enabled again                                  | app error rule            |
| B-8 | Escape / outside click                | the dialog stays                                                                 | live C esc / outside      |
| B-9 | 390 phone card of a pending line      | ✕ on the card                                                                    | P:1410                    |
