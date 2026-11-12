# Closeout: land-detail-switch

Date: 2026-11-12
Result: closed

Round 2 (`land-detail-switch.md`) confirmed G-1 .. G-4 fixed and found one new risk (G-5) caused by the G-1 fix. The
builder fixed G-5 with a test seen red before the fix, re-ran the archive element's whole table live at 1280 and 390
(`gate-archive-toasts.mjs`, `gate-switch-toast2.mjs`, `gate2-switch-back.mjs`) and the land tests (60).

| id  | fix file:line                                                                                                                                                   | test name                                                                           |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| G-1 | src/features/land/components/ArchiveParcelDialog.tsx:34 (the `mutateAsync` promise, not per-call callbacks, `952e80e`)                                          | gate G-1: the archive answer after the detail unmounted still shows the toast       |
| G-5 | src/features/land/components/ArchiveParcelDialog.tsx:34 (no navigation after the answer; the list comes from ParcelDetailView.tsx:187 only while on the detail) | gate G-5: leaving the detail while the archive runs keeps the page the user went to |

Live after the G-5 fix (1280 and 390): archive from the detail → done toast, /orchards, `history.length` 2 → 2; a
failing PATCH → error toast, dialog stays, then a retry archives; Back to /finance while the PATCH is held → /finance
stays after the answer, done toast shown, `history.length` 4 → 4; restore from the list archive → restored toast.

Nits G-2 (row I-5 `selRowL`, api-need AN-19), G-3 (B-7 wording), G-4 (AN-22 text) were fixed in `952e80e` and confirmed
in round 2. Not checked by the gate: the prototype archive dialog live (code read, P:13244), Manager on the archive
path. Note: `RestoreButton` (src/features/land/components/ArchivedParcels.tsx:16-24) keeps per-call callbacks; its
toast shows live at 1280 and 390, so it is left as is.
