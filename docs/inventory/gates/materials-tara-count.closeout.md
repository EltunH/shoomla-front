# Closeout: materials-tara-count

Date: 2026-11-11
Result: closed

Round 2 (`materials-tara-count.md`) confirmed every round 1 fix: G-1 (error toast kind), G-2 (no «—» in «Yer»), G-3 (a
new figure keeps the difference and the reason), G-4 (no side effect in render), G-5 (white trash fill), G-6 and G-7
(inventory text). It failed on R2-1, a bug my G-4 fix caused: the `notice` effect re-ran on a language switch and showed
the last error toast again. It also failed on R2-2, a risk: a «Yer» / «Tara növü» change with a figure typed showed the
old place's «Sistemdə» figure and dropped to the empty line for one preview round trip. Nits R2-3 and R2-4 were open too.
All four are fixed below. Each code fix has a test that was seen red before the code.

Note on the report: the inventory moved from `docs/inventory/drafts/` to `docs/inventory/` at this closeout. A repo-wide
path rename also rewrote that path string inside both rounds of the gate report. No finding, severity or status changed.

Left as is, with the reason: at 390 the waiting line «…» is one line where the answered line wraps to two. While a new
place or type loads, the card measures 504 instead of 519 for one round trip (about 40 ms in the mock). At 1280 it holds 474. The prototype has no waiting state, because it works the figure out at once. Keeping the old text to hold the
height would show the previous place's difference, which is what R2-2 removed.

Re-run after the fixes:

- `src/test/materialsTaraCount.test.tsx`: 15 passed.
- `npm run typecheck`, `npm run lint`, `npm run guards`.
- Live at 1280 and 390:
  - the round 2 scripts `gate2-count-landing.mjs` (yeni, all), `gate2-count-diff.mjs` and `gate2-count-geo-reason.mjs`;
  - the round 1 scripts `gate-count-app.mjs main`, `gate-count-app-flicker.mjs` and `gate-count-app-render.mjs`. These
    re-check every control that reads the changed difference, place or notice: no console errors, one toast per action,
    no toast on a language switch, no POST during a wait.
- The slice's pre-push `npm run verify` and `npm run e2e`.

| id   | fix file:line                                                                                                                                                                                             | test name                                                                                                           |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| G-1  | `src/features/materials/components/TaraCountForm.tsx:92`, `TaraView.tsx:137` `toast.error` (`364d392`), confirmed by round 2                                                                              | I-11: no difference: error toast «Fərq yoxdur — qəbz yazılmadı.», closed, nothing written; I-14, I-15, I-16: delete |
| G-2  | `src/features/materials/components/TaraCountForm.tsx:185` farms then parties, no separator (`364d392`), confirmed by round 2                                                                              | I-1, I-2, I-3, I-5 .. I-10: the count opens on the active farm                                                      |
| G-3  | `src/features/materials/components/TaraCountForm.tsx:54` `heldDiff` by place and type (`364d392`), confirmed by round 2                                                                                   | I-7, I-8: a new figure keeps the last difference and the reason while its preview loads (gate G-3)                  |
| G-4  | `src/features/materials/components/MaterialsView.tsx:87` state in render, toast and store switch in effects (`364d392`), confirmed by round 2 (R2-1 below)                                                | I-18: «Sayıma keç» in «Bütün bağlar» asks for a farm outside the render (gate G-4)                                  |
| R2-1 | `src/features/materials/components/MaterialsView.tsx:63` `notice` holds the toast text fixed when asked; the effect depends on `notice` only                                                              | I-1: the «no type» toast shows once; a language switch does not repeat it (gate R2-1)                               |
| R2-2 | `src/features/materials/components/TaraCountForm.tsx:75-78` `isOtherPlace` / `isWaiting` / `showsReason`: «…» in «Sistemdə» and the difference line, the reason field kept, save off until the new answer | I-3, I-5, I-7: a «Yer» change with a figure typed shows no stale system figure and keeps the reason (gate R2-2)     |
| R2-3 | `src/features/materials/components/TaraCountForm.tsx:247` the reason field in `-mb-1` (8px, P:6322)                                                                                                       | live only: `gate2-count-geo-reason.mjs proto                                                                        | app 1280 | 390` note at y 369 before, 365 after; equal to the prototype at both widths (note 365 / 385, buttons, card) |
| R2-4 | `docs/inventory/materials-tara-count.md` every row re-pointed by its code text; `TaraView.tsx:122` comment says error toast                                                                               | doc only                                                                                                            |
