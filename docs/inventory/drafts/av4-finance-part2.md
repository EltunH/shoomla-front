# AV4 - finance part II: Ziyan machinery options and price hint, lot purchase «Ödəyən», Ziyan value card, lot card cap, expense load links

Gate: docs/inventory/gates/av-group.md
Status: draft (built 2026-12-05, group AV; group gate `docs/inventory/gates/av-group.md` Result: pass in round 1 (0 bug / 0 risk / 6 nit); nits handled in AVF or kept, see the gate report)

Slice AV4 (the last) of group AV (`scripts/parity/av/BUILD-BRIEF.md`). Rows of `docs/AUDIT_2026-11-03.md` (F2-04, F2-08,
F2-11, F2-12, F2-16), measured in `docs/inventory/drafts/av-not-verified-b.md` (live outputs
`scripts/parity/av/out/b-proto-1280.txt`, `b-proto-390.txt`, `b-app-1280-b.txt`, `b-app-390.txt`). Owner questions
`docs/questions/av.md`: Q712 (F2-11) Default a, Q714 (F2-16) Default b; F2-04, F2-08, F2-12 take the prototype's measured
value (decided list at the top of that file).

## Rows

| id    | what                                                                                                                                                                                          | P:line                        | app file                                                                                              | ending                      |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- | ----------------------------------------------------------------------------------------------------- | --------------------------- |
| F2-04 | Ziyan «Texnika» options «{name} — {type}[ {model}][ · alış {price}]», the description filled «{name} — {type}[ {model}]», the hint names the machine's purchase price                         | P:13842-13847                 | `WriteOffRecordDialog.tsx:508-533`; `machinery/schemas.ts:26` (list `buyPrice`), `machineryApi.ts:70` | built                       |
| F2-08 | «Yeni lot» → Alış: «Ödəyən» starts as the signed-in user when the farm's cash list has them                                                                                                   | P:12322 `buyOd`               | `StorageLotForm.tsx:104`                                                                              | built                       |
| F2-11 | «İtkinin ₼ dəyəri» card max width 360 (was 420); the written value stays a button for writers (owner Q712 Default a)                                                                          | P:6785; P:2041 (span)         | `WriteOffDialogs.tsx:58` (at the use, `className`)                                                    | built; button kept (Q712 a) |
| F2-12 | lot card cap `max-height: 85vh` (765 px at 900 high), the body scrolls                                                                                                                        | P:4339                        | `StorageLotDialog.tsx:56` (`maxHeight="85vh"`, an existing `Modal` option)                            | built                       |
| F2-16 | a closed linked load: no inline alert, «Yadda saxla» stays on, the save shows the toast «Bağlanmış göndərməyə xərc yazıla bilməz — …» and writes nothing; add list stays farm-scoped (Q714 b) | P:15847-15848; P:12472 (list) | `ExpenseDrawer.tsx:329-347`, `:466`, `:865-872`; `ShipmentLinks.tsx:33-34`, `:123-127`                | built; list n-a (Q714 b)    |

F2-04 contract: the options read (`GET /v1/machines/options`, `MachineOptionResponseDTO`) has no money field on purpose
(backend `machine-option-response.dto.ts:4-8`, M-14 fail-closed for the Operator). The register read `GET /v1/machines`
(`MachineListItemResponseDTO extends MachineResponseDTO`, backend `machine-response.dto.ts:22` `model`, `:28` `buyPrice`)
already carries both for the MACHINERY readers, and the app already reads it for other modules through
`useMachineRegister` (`machineryApi.register`: `/machines` for a MACHINERY reader, else `/machines/options` with
`model: null`). So the dialog joins model and price from the register by id: no new field, no AN / BR. A role without
the MACHINERY read (options path) or a failed register read gets `buyPrice: null`: the label has no « · alış …», the hint
no price sentence. The prototype prints the sentence even for a price of 0 («0 ₼», P:13847) and the option only when > 0
(P:13843); the app does the same with the backend's integer (qəpik).

F2-11: the card keeps `variant="confirm"` (no ×, buttons on the right); only the width changes at the use site
(`className="max-w-[360px]"`, merged over the shared `compact` 420 by `cn`); the shared `Modal` widths stay.

F2-16: the backend refuses a closed load too (`ship-closed`, mock `finance.ts`; its 422 stays under the chips as before);
the other-farm / gone load (D-15, AV2 commit 7e411618) keeps its red text under the chips and its save block, now also
when another linked load is closed (the old `!hasClosedLoad` guard only kept the two texts from showing together).

## Behaviour table

Mock seed (Quba Bağı f1, sahib@ = Elçin Şəfa): machines Belarus MTZ-82 (Traktor, model Trl-45, alış 45 000 ₼), the f1
register; storage lots LT-001 / LT-002; loads GS-001 / GS-002. Prototype: owner data, Sahib (`b-proto-*.txt`).

| #   | row   | input / action                                                                          | expected (prototype)                                                                                                                                                                          | source                                  |
| --- | ----- | --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| 1   | F2-04 | Ziyan «Yeni» → Kateqoriya «Texnika», open «Texnika (reyestrdən)»                        | first option «— maşın seçin (reyestrdən)», then «Belarus MTZ-82 — Traktor Trl-45 · alış 45 000 ₼» (model after the type, price when > 0)                                                      | P:13843, `b-proto-1280.txt` ZYTEX       |
| 2   | F2-04 | a machine without a model                                                               | «{name} — {type} · alış {price}» (no double space)                                                                                                                                            | P:13843                                 |
| 3   | F2-04 | pick Belarus MTZ-82                                                                     | «Nə zərər gördü» = «Belarus MTZ-82 — Traktor Trl-45»; hint ««Dəyər» = … (tam sıradan çıxıbsa tam qiyməti yazın). Bu maşının alış qiyməti: 45 000 ₼. Reyestr toxunulmur — qeyd jurnala düşür.» | P:13845, P:13847                        |
| 4   | F2-04 | pick back «— maşın seçin»                                                               | hint gone, Save off (unchanged)                                                                                                                                                               | P:13846 `zyTexHintHas`                  |
| 5   | F2-04 | register read refused / options path (no price)                                         | options «{name} — {type}» only; after a pick the hint without the price sentence (today's text)                                                                                               | backend options DTO (no money)          |
| 6   | F2-04 | real backend 5180 (Sahib)                                                               | `/machines` answers with `model` / `buyPrice`; the same label and hint as the mock (Zod parse ok)                                                                                             | backend `machine-response.dto.ts:22-28` |
| 7   | F2-08 | Saxlama lotları «Yeni lot» → «Alış»                                                     | «Ödəyən» shows «Elçin Şəfa» (signed-in user); the save can go without touching it                                                                                                             | P:12322, `b-proto-1280.txt` LOTFORM     |
| 8   | F2-08 | pick another payer (Elşən Quliyev)                                                      | the pick replaces it; the body sends its id                                                                                                                                                   | P:12322                                 |
| 9   | F2-08 | the user not in the farm's cash list                                                    | «Ödəyən» empty (no prefill), Save waits for a pick                                                                                                                                            | R-53 (cash list)                        |
| 10  | F2-08 | «Nisyə» payment                                                                         | no «Ödəyən» field (unchanged)                                                                                                                                                                 | P:12322                                 |
| 11  | F2-11 | Ziyan list «₼ dəyər» → value card, 1280                                                 | card 360 × 244 (width 360), buttons «İmtina» 79.7 × 39, «Saxla» 72.8 × 39                                                                                                                     | P:6785, `b-proto-1280.txt` ZYVAL        |
| 12  | F2-11 | the same at 390                                                                         | card 350 × 224 (viewport-capped width), side padding 22px (found in the live run, added)                                                                                                      | `b-proto-390.txt` ZYVAL                 |
| 13  | F2-11 | a written value, writer role                                                            | stays a button that opens the card (owner Q712 Default a); a reader sees a span (unchanged)                                                                                                   | Q712                                    |
| 14  | F2-12 | Saxlama lotları → LT row → card, 1280 × 900                                             | `max-height` 765 px (85vh), height ≤ 765, the body scrolls                                                                                                                                    | P:4339, `b-proto-1280.txt` LOTCAP       |
| 15  | F2-12 | the same at 390 × 900                                                                   | `max-height` 765 px                                                                                                                                                                           | `b-proto-390.txt` LOTCAP                |
| 16  | F2-16 | load card «+ Xərc əlavə et» on GS-001, the load closed meanwhile, amount 50, köhnə qeyd | no `role=alert` closed text under the chips; «Yadda saxla» on                                                                                                                                 | P:15847                                 |
| 17  | F2-16 | click «Yadda saxla» on row 16                                                           | toast «Bağlanmış göndərməyə xərc yazıla bilməz — bağlantını çıxarın və ya göndərməni Sahib yenidən açsın.»; nothing written, drawer stays open                                                | P:15848                                 |
| 18  | F2-16 | remove the closed link (×)                                                              | the save goes as a plain expense (unchanged)                                                                                                                                                  | P:15848                                 |
| 19  | F2-16 | a closed season date and a closed load, short note                                      | the closed-load toast first (the prototype checks it first)                                                                                                                                   | P:15848 order                           |
| 20  | F2-16 | other-farm load after a farm change (D-15)                                              | red «shipLink» text under the chips, Save off (unchanged, AV2)                                                                                                                                | P:15800, AV2                            |
| 21  | F2-16 | add list on GS-001 (Quba Bağı)                                                          | only Quba Bağı's open loads (Q714 b)                                                                                                                                                          | Q714 b                                  |

## Tests to write first (`src/test/av4FinancePart2.test.tsx`; the closed-load test of `finance.test.tsx` changes with it)

1. F2-04: Texnika options carry the model and « · alış 45 000 ₼»; a pick fills «… — Traktor Trl-45» and the hint names
   «Bu maşının alış qiyməti: 45 000 ₼.» (rows 1, 3).
2. F2-04: `/v1/machines` refused (403) → option «Belarus MTZ-82 — Traktor», hint without the price sentence (row 5).
3. F2-08: purchase form → «Ödəyən» shows «Elçin Şəfa» (row 7).
4. F2-11: the value card has `max-w-[360px]` (rows 11-12; geometry live).
5. F2-12: the lot card has `max-h-[85vh]` (rows 14-15; geometry live).
6. F2-16 (`finance.test.tsx` «a load closed meanwhile …»): no closed alert, Save on, click → the toast, nothing written
   (rows 16-17).

## Build evidence

Tests: `src/test/av4FinancePart2.test.tsx` (5 tests) and two changed tests of `finance.test.tsx` («Ziyan record:
machinery needs a machine» now pins the price hint, «a load closed meanwhile» the save toast). Red before the code
(`scripts/parity/av/out/av4-red.txt`): 6 failed for the expected reasons (options without model / price, «Ödəyən» empty,
`max-w-[420px]`, `max-h-[calc(100vh-40px)]`, the missing `machineHintPrice` text, Save disabled). Not evidence: the F2-04
«register refused» test passed before the code (it guards today's text). The 22px side padding of the value card was found
in the live run after the first fix; its assertion was seen red alone (`av4-red-22px.txt`), then green. Green:
`av4-green.txt`, `av4-green2.txt` (16 passed). Neighbour suites (finance, lot purchase payer, machinery register readers,
AV2): 16 files, 366 passed (`av4-neighbour-tests.txt`). Full vitest once (shared machinery schema and register helper):
330 files, 5044 passed, 2 failed (`av4-full-vitest.txt`, 925 s under load): the F2-11 test (the 22px assertion was added
while the run went, before its code) and `ag6AgronomyWorkEval.test.tsx` «T1c B6-3, B6-6» (an agronomy drawer, nothing this
slice reads); alone 13 / 13 passed (`av4-ag6-rerun.txt`). Typecheck, lint, i18n parity (5454 keys) clean
(`av4-typecheck.txt`, `av4-lint.txt`, `av4-i18n.txt`).

Commits: `ea294a8f` chore(budget) 804.8; `c63a5ce7` fix(finance) code + tests (pre-commit verify:fast green,
`av4-commit-code.txt`).

Bundle: app 804.7 KB against 804.5 (`av4-bundle.txt`) → `ea294a8f` 804.8; the code commit's check read 804.7 / 804.8. Mock
344.4 / 344.4.

Live, prototype 8090 (owner data, Sahib; `b-proto-1280.txt`, `b-proto-390.txt`) vs app mock 5173 (sahib@); app before
`av4-before-1280.txt` / `-390.txt`, after `av4-after-1280.txt` / `-390.txt`, `av4-after-ship-*.txt` (toast),
`av4-after2-zyval-*.txt` (after the 22px fix):

| row   | width | prototype                                                                                         | app before                                                                             | app after                                                                                                                                                                                                                                        |
| ----- | ----- | ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| F2-04 | both  | «Belarus MTZ-82 — Traktor Trl-45 · alış 45 000 ₼»; hint with «Bu maşının alış qiyməti: 45 000 ₼.» | «Belarus MTZ-82 — Traktor»; hint without price; description «Belarus MTZ-82 — Traktor» | «Belarus MTZ-82 — Traktor Trl-45 · alış 45 000 ₼», «Çiləyici — Çiləyici · alış 14 000 ₼»; description «… Trl-45»; hint with the price sentence; select 812 × 41 / 302 × 41 unchanged; hint box 812 × 52.5 at 1280, 302 × 87 at 390 (longer text) |
| F2-08 | both  | «Ödəyən» «Elçin Şəfa»                                                                             | empty                                                                                  | «Elçin Şəfa»; input 254 × 38 at 1280, 272 × 38 at 390 unchanged                                                                                                                                                                                  |
| F2-11 | 1280  | 360 × 244, padding 0 34px                                                                         | 420 × 252 at 430; title 352 wide                                                       | 360 × 252 at 460, padding 26px 34px; title 292 wide; İmtina 79.7 × 39, Saxla 72.8 × 39 equal                                                                                                                                                     |
| F2-11 | 390   | 350 × 224, side padding 22px                                                                      | 350 × 232, padding 16px 24px, title at 44                                              | 350 × 232, padding 16px 22px, title at 42 (306 wide)                                                                                                                                                                                             |
| F2-12 | 1280  | 880 × 765, `max-height` 765px, scrolls                                                            | 700 × 791, `max-height` 860px                                                          | 700 × 765, `max-height` 765px, body scrolls (614 / 640)                                                                                                                                                                                          |
| F2-12 | 390   | 350 × 765, `max-height` 765px                                                                     | 350 × 860                                                                              | 350 × 765, `max-height` 765px, body scrolls (621 / 784)                                                                                                                                                                                          |
| F2-16 | both  | closed load: toast at save only (P:15848)                                                         | inline alert, Save disabled (grey)                                                     | no alert; Save on (green); click → error toast with the prototype text (360 × 82.5 at 1280, 358 at 390); written 17 → 17; drawer open                                                                                                            |
| F2-16 | both  | add list: every farm's open sales (owner Q714 b keeps the farm's own)                             | GS-002, GS-004 (Quba Bağı)                                                             | unchanged                                                                                                                                                                                                                                        |

Re-measured after the fix (controls reading the changed parts): the AV2 live script on the same drawer
(`av4-recheck-av2-app.txt`): D-14 closed-season toast «Tarix bağlı sezona düşür — …» still at 1280 / 390; D-15 after a
farm change the other-farm text «Bu göndərmələrə xərc bağlamaq olmur — …» still shows. The other register readers
(Materials «Texnika & Aqreqat» mirror, Ziyan journal names) are covered by `materialsMachineMirror`, `tx1`, `tx2`, `tx4`
in the neighbour run (the list schema now requires `buyPrice`, which the backend and the mock send).

Residuals (not fixed, reason):

- F2-11: the card is 8 px taller than the prototype's (252 vs 244, 232 vs 224): the shared confirm frame's 26px / 16px top
  and bottom padding; outside this row (width).
- F2-12: at 1280 the prototype lot card is 880 wide, the app's 700 (`width="record"`): a width difference outside this
  row (cap); not filed by the audit row, reported to the orchestrator.
- F2-04: the mock's MTZ-80 shows «alış 0,01 ₼» (its seed price is 1 qəpik, `mocks/machinery.ts:116` default); the
  prototype prints the option price only when > 0, the app does the same with the backend's integer.
- F2-16: a closed link is reached on the mock by closing the load in the page's mock db (as `finance.test.tsx`); on the
  prototype it is not reachable from the add list (only open loads), so the toast is compared with P:15848 by text.

Real backend 5180 (`av4-real.txt`, one Sahib login, in-app navigation, no write): `GET /v1/machines` 200 (parses with
`buyPrice`), options «TX0 MTZ-82 — Kombayn · alış 45 000 ₼» (no model on that card), the pick fills «TX0 MTZ-82 —
Kombayn», the hint names «Bu maşının alış qiyməti: 45 000 ₼.» at 1280 and 390; lot purchase «Ödəyən» «Sahib Əliyev» (the
signed-in user). No written Ziyan value, no lot and no load on the real backend (`GET /v1/finance/shipments` 404, a known
missing route): F2-11, F2-12, F2-16 not reachable there. Console showed 422 / 404 resource errors whose URLs the script did
not record (not attributed; `docs/process/REAL_BACKEND.md` lists the known 404 / 422 routes).
