# Gate: materials-tara-count

Date: 2026-11-11
Checked: prototype P:2904, P:3097, P:6295-6331, P:6448-6474, P:7538-7539 (`_toastKind`), P:7675-7685 (`regPartiesOf`),
P:11449-11468, P:11493, P:11610-11616, P:11693-11708, P:11739-11740, P:11768-11770, P:11804-11809, P:16270-16318; app
/materials (Tara: «Sayım», «Tara növləri» trash), /finance?tab=opex (MS-002 ↔ TA-006), /finance?tab=capex (SR from a tara
alış with money), /finance?tab=write-offs; widths 1280 / 390; roles app sahib, menecer, muhasib, operator, baxis,
aqronom, yeni; prototype Sahib, Mühasib (test@agroshefa.az), Operator (kamran@), Baxış (qa-baxis@), Aqronom; owner data
agri-data-2026-11-03.json (Quba Bağı)
Result: fail

Scripts (round 1, `scripts/parity/s3-b11/`): `gate-count-proto.mjs [w] main|all|role`, `gate-count-app.mjs [w]
main|all|role|dbl`, `gate-count-app-flicker.mjs`, `gate-count-app-ziyan.mjs`, `gate-count-app-render.mjs`,
`gate-count-app-sr.mjs`, `gate-count-app-lock.mjs`, `gate-count-icons.mjs proto|app`, `gate-count-buttons.mjs proto|app`;
the builder's `count-proto.mjs`, `count-app.mjs`, `count-geo.mjs` re-run (1280 / 390, count / delete / stale).

| id  | severity (bug / risk / nit / q) | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | prototype                                                                                  | app                                                                                                                                                                                 |
| --- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-1 | bug                             | Toast kind of two texts is amber «warning» in the app, red «error» in the prototype: «Fərq yoxdur — qəbz yazılmadı.» (matches `yazılmadı` / `yoxdur —`) and «Bu növdə qəbzlər var — silinmir; deaktiv edin.» (matches `silinmir`). Live 1280 and 390: prototype toast start border rgb(220, 38, 38) both; app `role=status`, start border rgb(217, 119, 6) both. The inventory rows I-1 / I-11 / I-14 call them «warning toast» and the Status line says toast kinds are equal: both claims are wrong (I-1 itself is red on both sides: app `role=alert` rgb(220, 38, 38), prototype `^Əvvəl` → error). | P:7538 `_toastKind`, P:11701, P:11493; `gate-count-proto.mjs main` M5 / M7                 | `TaraCountForm.tsx:74`, `TaraView.tsx:136` (`toast.warning`); `gate-count-app.mjs main` M5 / M8                                                                                     |
| G-2 | bug                             | The «Yer» select gets a disabled «—» option between the farms and the parties that the prototype does not have. `_locAllOpts` is farms followed by parties, no separator (P:11465-11467). The prototype's «—» is a party name from the owner data (`regPartiesOf` also adds `r.party` of finance records, P:7681-7682): live it is `value=p:—`, enabled, and sorts first among the parties. So the app adds an element because of a misread, and inventory I-3 («a disabled «—»») is a claim the prototype does not support.                                                                            | P:11457-11467, P:7675-7685; live `gate-count-proto.mjs main` M1 `value=p:— disabled=false` | `TaraCountForm.tsx:171-174`; live M1 `value= disabled=true`                                                                                                                         |
| G-3 | bug                             | While a new «İndi neçə var?» figure waits for its preview, the card flips to the empty state: the difference line shows «Faktı yazın — fərqi sistem tapacaq» even though a figure is typed, the «Fərqin səbəbi *» field unmounts, and the card shrinks, then grows back when the answer lands. Live, 40 → 41 with reason typed: 1280 card 478 → 407 → 478, 390 card 523 → 437 → 523 (sampled every 40 ms). The prototype works the figure out synchronously (P:11697-11699), so it never shows this state. This is the same class as B11d1 G-2 / G-18. The reason text survives.                        | P:11697-11699, P:6319-6323                                                                 | `TaraCountForm.tsx:60` (`diff` null while `!isFresh`), `:237`; `gate-count-app-flicker.mjs 1280 / 390`                                                                              |
| G-4 | risk                            | «Sayıma keç» in «Bütün bağlar» calls `toast.error` during the render of MaterialsView. React logs «Cannot update a component (Toaster) while rendering a different component (MaterialsView)». This is a side effect in render (StrictMode / concurrent renders can repeat it). It belongs in an effect or in the click path. The landing itself is right (the OQ-2 c toast, nothing opens, Tara segment on). It does not happen in Quba Bağı.                                                                                                                                                          | P:11770                                                                                    | `MaterialsView.tsx:85` (render block `:81-90`; `openCount()` at `:88` would toast the same way for a farm without an active type); `gate-count-app-render.mjs` «all console errors» |
| G-5 | nit                             | The row trash background is transparent in the app and #fff in the prototype (`background:#fff`). Size, border, radius, padding and icon are equal (31×25, rgb(254, 202, 202), 8px, 5px 8px, 13 px rgb(220, 38, 38)). It shows only on a row whose background is not white.                                                                                                                                                                                                                                                                                                                             | P:3097                                                                                     | `TaraView.tsx:156`; `gate-count-buttons.mjs proto/app 1280, 390`                                                                                                                    |
| G-6 | nit                             | A role that voids money but cannot write tara (Mühasib) gets no «Sayıma keç» in the app. In the prototype Mühasib sees it, and the click opens the count in a module the role does not have («Bu modul rolunuza açıq deyil.»); the save is then refused («Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.»). Hiding it follows the app rule the owner accepted in Q56 a / OQ-35 (no write controls for a role that cannot write) and Q39. Inventory I-18 states the rule with no source: cite Q56 a there. No new owner question.                                                               | P:11770, P:7572-7596; `gate-count-proto.mjs role` (test@agroshefa.az)                      | `VoidExpenseDialog.tsx:195,219`; `gate-count-app.mjs role` (muhasib: «Aydındır» only)                                                                                               |
| G-7 | nit                             | Inventory row I-7 is broken: the `\|Δ\|` in the cell text splits the row, so «Δ» lands in the prototype column and the rule text lands in the status column (draft line 24). Escape the pipes before the file moves to `docs/inventory/` (the guard reads the status column).                                                                                                                                                                                                                                                                                                                           | -                                                                                          | `docs/inventory/materials-tara-count.md:24`                                                                                                                                         |

Verified equal (both sides, live):

- Sizes: count 880×407 at 1280, 350×437 at 390; delete 380×194 / 350×174; stale 440×239 / 350×240 (text height
  differs only by the record number). Every label, control and button sits at the same x / y / size (`count-geo.mjs`).
- Header icons: 38×38, radius 10, with the same colours (count #dcfce7 / #16a34a, stale #fef3c7 / #b45309). The overlay
  is rgba(15, 23, 42, .44) on both sides (`gate-count-icons.mjs`).
- «Sayım» button: 87×35 at the same spot at both widths, same colours, cursor pointer.
- Difference states:
  - empty: «Faktı yazın — fərqi sistem tapacaq»;
  - equal and 0.004 off: «Fərq yoxdur ✓» green;
  - short: «Fərq: -n … ƏSKİK» red;
  - over: «Fərq: +n … ARTIQ» amber;
  - 0 → «Fərq: -{sys}»; -1 is the same as 0; 1.5 → «-{sys-1.5}».
- Save button and reason: the reason input appears with a difference; «ab» keeps the save grey, «abc» turns it green.
- Saves and toasts:
  - surplus: toast «Sayım yazıldı — fərq +5», no «· ziyana düşdü», the card closes;
  - shortfall: toast «… -2 · ziyana düşdü», plus the Ziyan row «Tara sayım əskiyi — 2 ədəd Plastik yeşik (Quba Bağı):
    sınıb gate».
- Escape and an outside click keep the count, delete and stale cards open on both sides. «İmtina» / «Aydındır» close.
- Delete: the card opens for a type without receipts; «Sil» → toast «{name} silindi», the row goes, one DELETE on a
  double click. The count double click sends one POST.
- «Bütün bağlar» trash: the «Əvvəl bağ seçin — …» error toast on both sides.
- yeni@ «Sayım» with no type: the «Əvvəl tara növü əlavə edin …» error toast, nothing opens.
- Roles (app): menecer gets «Sayım» and the trash; operator, baxis and muhasib get neither; aqronom has no Tara. This
  matches the prototype Operator and Baxış (0 / 0).
- The stale card follows the void of MS-002 (Məsrəf) and of an SR written by a tara alış with money (Sərmayə,
  `gate-count-app-sr.mjs`). «Sayıma keç» from Quba Bağı opens «Tara sayımı» on the Tara segment, and Back does not
  reopen it.
- Deviations backed by owner answers (not findings):
  - «Sayım» is hidden in «Bütün bağlar» (OQ-2 c), where the prototype opens it on the first farm (`gate-count-proto.mjs
all` A1).
  - A «Yer» change to another farm takes the same-name type (Q89 a pattern), where the prototype keeps the old id
    (Şamaxı → dwadsaw).

Not verified:

- The count save in a locked period (I-12). The mock refuses a lock date of today (422 `R-52-date`), and the count is
  always dated today (`gate-count-app-lock.mjs`).
- The stale card after a Gəlir (qaldı income) void. There is no such record in the app seed or in the owner data; it
  uses the same `VoidExpenseDialog` path.
- Menecer in the prototype: the owner data has no Menecer login.
- A failed count / delete write keeping the form live: code only, `TaraCountForm.tsx:91`, `TaraView.tsx:147`.
- Sub-milli figures such as «43.0049» (the app scales to 0.001 before the backend rounds).
- The audit lines «tara sayımı» / «silindi» (backend; the mock writes none).

## Round 2

Date: 2026-11-11
Scope: the round 1 fixes of 364d392 (G-1 .. G-7) and the controls that read the changed data: the difference line, the
«Fərqin səbəbi» field, «Yadda saxla», «Yer» / «Tara növü» changes, clearing and retyping the figure, the no-difference
save, «Sayıma keç» (Quba Bağı from the «Anbar» and the «Tara» segment, «Bütün bağlar»), «Sayım» with no active type
(yeni@), the inventory rows edited in 364d392 (I-1, I-3, I-7, I-11, I-14, I-18, Status). Widths 1280 / 390.
Unit tests: `npx vitest run src/test/materialsTaraCount.test.tsx` 13 passed.
Result: fail

Scripts (round 2, `scripts/parity/s3-b11/`): `gate2-count-landing.mjs [w] [quba-anbar|quba-tara|all|yeni]`,
`gate2-count-diff.mjs [w]`, `gate2-count-proto.mjs [w]`, `gate2-count-geo-reason.mjs proto|app [w]`; round 1 re-run:
`gate-count-app.mjs [w] main` (1280, 390), `gate-count-app.mjs 1280 role`, `gate-count-app-flicker.mjs`,
`gate-count-app-render.mjs`, `gate-count-buttons.mjs proto|app` (1280, 390).

| id   | severity (bug / risk / nit / q) | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | prototype                                                                     | app                                                                                                                                                                                                                                            |
| ---- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R2-1 | bug                             | The G-4 fix re-shows an old error toast on a language switch. The `notice` effect depends on `t`, and the `notice` state is never cleared, so every language switch while Materiallar stays mounted fires the last notice again, with no click. Live, yeni@: «Sayım» → «Əvvəl tara növü əlavə edin — «+ Tara növü».» (once), toast gone after 7 s, then the language toggle → a new toast «Add a tara type first — «+ Tara type».», and switching back → a new «Əvvəl tara növü …» again (1280 and 390). The same for the «Bütün bağlar» landing of «Sayıma keç»: language toggle 7 s later → a new «Pick an orchard first — …» toast (1280). The prototype fires a toast only from the action call (`_fireToast`, P:7539); a prototype language switch was not run live.                                                                                                                                                                                                      | P:7539, P:11614, P:11770                                                      | `src/features/materials/components/MaterialsView.tsx:62-67` (`useEffect(…, [notice, t])`); `gate2-count-landing.mjs 1280 yeni` Y3 / Y4, `gate2-count-landing.mjs 390 yeni` Y3 / Y4, `gate2-count-landing.mjs 1280 all` «after language switch» |
| R2-2 | risk                            | With a figure typed, a «Yer» or «Tara növü» change drops the card to the empty state and shows the previous place's / type's system figure until the new preview lands: the difference line reads «Faktı yazın — fərqi sistem tapacaq», the «Fərqin səbəbi» field unmounts, the card shrinks (1280: 478 → 407 → 478; 390: 523 → 437 → 523) and «Sistemdə» still reads «43 ədəd» (Quba Bağı · Plastik yeşik) for Şamaxı Bağı (then 50), Aaf Meyvə MMC (then 0) and Taxta palet (then 11). In the mock this lasts one sample (the new state at +35-41 ms); with a real backend it lasts the preview round trip. The held difference itself does not leak (the G-3 brief point holds) and «Yadda saxla» is off meanwhile. The stale «Sistemdə» comes from the placeholder data and predates 364d392; the empty-state flip is the G-3 class on another trigger. The prototype shows the new system figure and difference at once, card height steady (474 / 519 before and after). | P:11697-11699, P:11804-11808; `gate2-count-proto.mjs 1280 / 390` P3 / P4 / P5 | `src/features/materials/components/TaraCountForm.tsx:45-46` (`data` = placeholder of the old key), `:65-72` (no held value for a new key), `:215` (`raw(data.systemMilli)`); `gate2-count-diff.mjs 1280 / 390` D5 / D7 / D8                    |
| R2-3 | nit                             | With the «Fərqin səbəbi» field shown, the note «Sayım pula toxunmur …» sits 4 px lower and the card is 4 px taller than the prototype: the prototype reason input has `margin-bottom:8px`, the app keeps the 12 px column gap. 1280: note y 365 vs 369, buttons 409 vs 413, card 474 vs 478; 390: note 385 vs 389, card 519 vs 523. Every element above the note is at the same place. Round 1 measured only the empty card. Not caused by 364d392.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | P:6322                                                                        | `src/features/materials/components/TaraCountForm.tsx:162` (`gap-3`), `:242-253`; `gate2-count-geo-reason.mjs proto                                                                                                                             | app 1280 / 390` |
| R2-4 | nit                             | Inventory app references not moved with the fix lines: I-1 `MaterialsView.tsx:156` (now the Tara segment button; «Sayım» is at `:166-175`), I-3 `TaraCountForm.tsx:166` (the «Yer» select is at `:171`), I-7 `:92` (the held difference is at `:50-72`, the line at `:108`), I-11 `:74` (the toast is at `:87`), I-18 `MaterialsView.tsx:69` (the landing is at `:80-100`). The `DeleteType` doc comment still says a type with receipts is refused «with a warning» (`TaraView.tsx:122-123`), the toast is now the error kind.                                                                                                                                                                                                                                                                                                                                                                                                                                                | -                                                                             | `docs/inventory/materials-tara-count.md:18,20,24,28,35`; `src/features/materials/components/TaraView.tsx:122-123`                                                                                                                              |

Round 1 findings re-checked:

- G-1 fixed. «Fərq yoxdur — qəbz yazılmadı.» and «Bu növdə qəbzlər var — silinmir; deaktiv edin.» are `role=alert`, start
  border rgb(220, 38, 38) at 1280 and 390 (`gate-count-app.mjs main` M5 / M8; `gate2-count-diff.mjs` D12). The prototype
  `_toastKind` sends `yazılmadı` and `silinmir` to `error` (P:7538, read).
- G-2 fixed. App «Yer»: 2 farms then 6 parties, no «—», no disabled option (`gate-count-app.mjs main` M1 `[]`,
  `gate2-count-diff.mjs` D0). Prototype: 24 options, 7 farms then 17 parties, no option disabled, the first party is
  «—» (`gate2-count-proto.mjs` P1). I-3's «7 farms, 17 parties» and «a party named like a farm is listed twice» match
  (the party «Test» has a farm of the same name).
- G-3 fixed for a figure edit: 40 → 41 and 40 → 45 keep the card at 478 / 523 with the old difference and the reason
  field until the answer, the reason text survives; «Yadda saxla» is off while the answer is pending; six forced clicks
  during the wait and Enter in the field sent no POST; 45 → the system figure holds «+2» then shows «Fərq yoxdur ✓» and
  drops the field; clearing the figure goes to the empty state at once with the save off; a no-difference save sends
  nothing, closes, error toast (`gate-count-app-flicker.mjs`, `gate2-count-diff.mjs` D1-D3, D9-D12, both widths).
  A «Yer» / «Tara növü» change shows no held difference of the other key (no leak), see R2-2 for what it shows instead.
- G-4 fixed for the render warning: no console error or warning in the Quba Bağı landings (from «Anbar» and from «Tara»,
  the count opens on Tara, Back + Forward does not reopen it), the «Bütün bağlar» landing (one «Əvvəl bağ seçin — …»
  error toast, nothing opens, Tara on) and yeni@ «Sayım» (one «Əvvəl tara növü …» error toast, nothing opens); a second
  click within 1.2 s adds no toast (the 1.5 s duplicate rule, as P:7539). Exactly one toast element appeared each time
  (MutationObserver count). See R2-1 for the regression.
- G-5 fixed. Trash background rgb(255, 255, 255) at rest and on hover on both sides, 1280 and 390; size, border, radius,
  padding and icon equal (`gate-count-buttons.mjs proto|app`).
- G-6 fixed (text). I-18 cites Q56 a / OQ-35 and Q39 (`MORNING_QUESTIONS.md:576`, `:436`). Roles unchanged: menecer
  «Sayım» + trash, muhasib / operator / baxis none, muhasib's stale card has only «Aydındır», aqronom no Tara
  (`gate-count-app.mjs 1280 role`).
- G-7 fixed. Every inventory row I-1 .. I-18 splits into 5 cells with the status `built` in column 4 (pipe split that
  skips `\|`).
- Inventory I-1 (`^Əvvəl` error kind, P:7538), I-11, I-14 (error kind, #fff trash P:3097) and the Status line («!» texts
  are the error kind on both sides) match the measurements above.

Not verified:

- The Status claim that the G-1 .. G-4 tests were seen red before the fix (not re-run against the pre-fix code).
- A language switch in the prototype (R2-1 rests on the prototype source, P:7539).
- R2-2 with real network latency (mock only).
