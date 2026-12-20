# LT builder brief (text pass, one module per agent)

Repo `c:\Users\user\Desktop\Shoomla Front`, branch `feat/finance-17i`. Cap about 60 tool calls; near it, commit what is
green and hand back the rest (list the screens left).

## Owner decision (2026-12-20)

Too much text under everything; the owner wants the surplus words gone across the whole app, without asking him per
screen (no gate, no screenshots to the owner, no approval wait). Sources: `task_plan.md` «Phase LT», `findings.md`
«Phase LT», memory note `style-frozen-less-text`.

- Golden rule: the style stays exactly as is: no new font size, colour, radius, shadow, spacing scale.
- Remove: page subtitles that repeat the title or the nav, usage instructions («sətrə bas …», «çipə klik …», «→
  ətraflı»), captions that repeat what the card or table already shows, «— canlı», «backend hesablayır» style notes.
- Move into the click «i» (`InfoTip` from `@/shared/ui`, beside the title / label it explains): rules and formulas the
  user may want once (how a figure is made, which records count), hints that explain a term.
- Keep visible: numbers, amounts, counts, statuses, warnings that ask the user to act, empty-state texts, form labels,
  validation errors, the only place a fact shows, legal / permission notices.
- Layout may change only where removing text leaves cards uneven or a lone card in a row (equal heights, e.g. grid
  `auto-fill` -> `auto-fit`, 2 + 2 -> 4 in a row). Measure live before and after.
- Dialogs and drawers: only their description lines under the title, when they repeat the title; keep form hints that
  prevent a wrong entry.

## Models

The LT commits (`git log --oneline -8`): dashboard `6805a7dd`, Gəlir (feat(finance): Gəlir with less text), Kassa
`6779b45a`. Tests to copy: `src/test/lt3IncomeText.test.tsx`, `src/test/lt3KassaText.test.tsx` (the «i» = role button
name `t('common.explain')` inside the title's parent; open it, read role `dialog`; wait for the data before asserting an
absence, a test green before the code proves nothing).

## Steps

1. List the page-level secondary text of your module (grep the components for `text-subtle`, `text-muted`,
   `text-badge`, `subtitle`, `hint`, `note`, `sub`, `desc` and read each key's az text in
   `src/shared/i18n/locales/az.json`). Write a short fate table to `docs/inventory/drafts/lt-<module>.md` (key, az text,
   file:line, fate, one-line reason). Never invent a key, line or text.
2. Write `src/test/lt-<module>Text.test.tsx` from the table; run it and see it fail for the right reason.
3. Change the code. Remove the i18n keys your change orphans in az.json and en.json (grep `src` and `e2e` first; keep a
   key still used). Edit JSON with a python script (json load / dumps `ensure_ascii=False, indent=2`, then prettier).
4. Update older tests and e2e specs that read the moved / removed texts (grep per key and per az text); keep them
   testing behaviour; delete a test only when its element is gone, with a one-line comment.
5. Run your test and the changed old tests (`> scripts/parity/lt/out/<module>.txt 2>&1`, grep `Test Files|Tests |FAIL`),
   then once the whole suite `npx vitest run > scripts/parity/lt/out/<module>-all.txt 2>&1` (grep the summary and FAIL
   lines only), then `npm run typecheck`, `npm run lint`, `npm run i18n:check`, `npm run guards` (outputs to files,
   read errors only).
6. Live check on the owner's mock app http://localhost:5173 (never start, stop or restart it): copy
   `scripts/parity/lt/kassa-check.mjs` to `scripts/parity/lt/<module>-check.mjs`, open the module's screens at 1280 and
   390 as `sahib@` (openApp default; other logins in the repo `CLAUDE.md`, password `demo1234`): no horizontal
   overflow, every new «i» opens inside the viewport, equal card heights in shared rows; look at your own screenshot
   once per screen.
7. Mark the table rows built / kept. Commit: `git add` only your files, `git diff --cached --name-only`,
   `git commit -F <msgfile>` with «feat(<module>): less text (LT)» and the trailer line
   `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`; hook output to `scripts/parity/lt/out/<module>-commit.txt`,
   read failure lines only; `git show --stat HEAD`. If lint-staged says «Failed to restore unstaged changes», check
   `git status` and commit again. Do not push.

## Shell rules

No `sed -i` on JSON; no heredoc patches (python patch scripts in
`C:\Users\user\AppData\Local\Temp\claude\s\910460300589\scratchpad` via Write, run `python -I`); `python`, not
`python3`; one vitest process at a time; never read a full vitest output into context. Do not touch
`docs/process/PARITY_GATE.md` or `docs/inventory/gates/oc-owner-answers.md` (not yours).

## Final message

Max 12 lines, in Azerbaijani: commit hash, counts removed / «i» / kept, tests (own + full suite), live result, anything
not done.
