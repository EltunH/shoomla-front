# LT5 builder brief: dialogs and drawers (one module group per agent)

Read `scripts/parity/lt/BUILD-BRIEF.md` first: its owner decision, golden rule, keep / «i» / remove rules, steps,
shell rules and final message apply here unchanged. This brief only narrows the scope.

## Scope

The page-level pass is done (`docs/inventory/drafts/lt-*.md`, one per module). Page dialogs / drawers so far lost only
the description line that repeats the title. Now the inside of every dialog, drawer and sheet of your modules:

- Remove: intro paragraphs that restate the title or the button («Bu formada ... daxil edin»), usage instructions
  («sətri seçin», «aşağıdakı ...-ə klikləyin»), captions that repeat a field label or the value next to them,
  «backend hesablayır» / «canlı» style notes, footers that repeat what the submit button says.
- Move into `InfoTip` (beside the field label or section title it explains): rules and formulas (how a preview figure
  is made, FIFO, which records count), term explanations.
- Keep visible: field labels, placeholders, validation errors, warnings that prevent a wrong or irreversible entry
  (ConfirmDialog consequences, «geri qaytarılmır», stock / balance shortfalls, a loss needs a reason), preview figures,
  empty states, permission notices, the only place a fact shows. When unsure, keep.
- Field-work completion dialog: the FIFO / wage note stays visible (owner, earlier LT decision); do not move it.
- Do not change behaviour, validation, request flow, focus order or the dialog sizes; style frozen.

## Your group

Given in the agent prompt. Fate table: `docs/inventory/drafts/lt5-<group>-dialogs.md`. Test:
`src/test/lt5<Group>Dialogs.test.tsx`. Live script: `scripts/parity/lt/<group>-dialogs-check.mjs` (open each changed
dialog at 1280 and 390: no overflow, every new «i» inside the viewport). Commit «feat(<group>): less text in dialogs
(LT5)». Do not push.

Visibility (found in LT5 stock, 3df57eeb): an «i» panel can open inside the viewport yet sit under the dialog (z-index).
Check each opened panel with `document.elementFromPoint(centre of the panel)` landing inside the panel, not only its
bounding box.

The dev server http://localhost:5173 is running (started by the orchestrator); never start, stop or restart it.
