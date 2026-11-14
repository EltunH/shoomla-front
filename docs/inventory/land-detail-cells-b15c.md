# Inventory: land - kvartal detail «Yararsız» with Ziyan or Maya (S3 B15c)

Status: complete
Scope: slice B15c of `docs/inventory/drafts/land-detail-cells.md` (S3 B15, split 2026-11-14): the «Yararsız» button of
the «Sahədəki materiallar» rows (audit LND-06), the kvartal variant of the loss dialog with the Ziyan / Maya choice.
Built right after B15b on the same list, read and dialog component (`land-detail-cells-b15b.md`).
Size: 7 interactive rows + 1 added (B-36b). Kept apart from B15b (14 rows; together 22, over the ~20 of the slice rule):
it adds a second write mode (MAYA, into the kvartal's maya, P:12155) and the lock refusal, so it gets its own red-first
tests and commit; build it back to back with B15b inside the group (one gate).
Prototype: P:3936-3957 (markup), P:10247-10268 (confirm), P:16987-16994 (title, choice, button label, value text).
Maps: `wiki/prototype/Materials Stock Dialogs Logic.md` §4 (the `src 'kv'` branch); `wiki/prototype/Land Kvartal Detail
Logic.md` §2.3.
Gate: docs/inventory/gates/land-b14d-b15.md (one group gate for B14d and B15a .. B15d)
API: AN-87, AN-110 (Ziyan journal), AN-182 (write-off of any parcel record with `mode ZIYAN | MAYA`). The value, the
Ziyan row, the maya amount and the lock come from the backend.

«to build» marks a row the slice builds; it becomes `built` with its `path:line` when built.

## Live runs (confirmed 2026-11-14)

`node cells-proto.mjs 1280 all` → `out/confirm-proto-all-1280.txt` M8 .. M13; `node cells-proto.mjs 390 mats` →
`out/confirm-proto-mats-390.txt` M8 .. M14 (owner data, Sahib, «Alma bağı · 4-cü kvartal»). Mock:
`out/confirm-mock-probe.txt` (`places[].lossValue` of f1k1's records on `GET /v1/materials/field`).

### Prototype, measured (confirmed)

| what           | 1280                                                                                                 | 390      |
| -------------- | ---------------------------------------------------------------------------------------------------- | -------- |
| loss dialog    | 880×430 (the global rule: a card with ≥ 5 children widens to 880 at ≥ 960, map §4), overlay z 61     | 350×519  |
| choice buttons | min-height 48, radius 9; off white / #334155 / border #e2e8f0; on #fffbeb / #92400e / border #b45309 | the same |
| confirm        | «Seçin» #cbd5e1, white, not-allowed; «Ziyan yaz» / «Mayaya yaz» #b45309, pointer                     | the same |

### Prototype, observed (confirmed)

- «Yararsız» → «Yararsız — ziyan, yoxsa maya?», «9 ədəd «Parsinka (stolba)» — «Alma · 4-cü kvartal · cərgə 1–1»
  yerindən «Yararsız» qrupuna köçürüləcək. Qiymət qeydlərdə yoxdur — ziyan dəyərsiz (yalnız say) yazılacaq.», «Dəyər
  hara yazılsın? *», «Ziyan» / «gözlənilməz itki — Ziyan jurnalı», «Maya» / «normal köhnəlmə — kvartalın mayası»,
  «Ziyan yazılan miqdar (maks 9 ədəd)», the hint «Az yazsan qalanı sahədə (istinadlı) qalır — salamat hissəni «anbara
  qaytar» ilə ayrıca qaytara bilərsən.», the note «Pul hərəkəti yoxdur — alış xərci vaxtında yazılıb; bu qeyd itkini
  sənədləşdirir (jurnal + audit). Material salamatdırsa bunun əvəzinə «anbara qaytar» istifadə edin.», «İmtina»,
  «Seçin».
- «Seçin» click → toast «Seçin: ziyan, yoxsa maya.», stays open. Ziyan → «Ziyan yaz»; Ziyan again → unchanged; Maya →
  «Mayaya yaz»; «99999» → «Maksimumdan çoxdur — 9 ədəd-dən artıq yazıla bilməz.». «İmtina» and reopen → no choice,
  «Seçin». Maya with an empty qty → toasts «Yadda saxlanıldı», «Yararsız yazıldı — dəyər Alma bağı · 4-cü kvartal
  mayasına düşdü.», the record leaves («8 qeyd»). Ziyan 2 of 27 → «Yadda saxlanıldı», «Ziyan yazıldı — 2 ədəd
  «Yararsız» qrupuna köçdü.», row «25 ədəd · cərgə 2–2», still 8. No timeline event («3 hadisə» after, M13). The same
  at 390.

## Elements

| id   | element                                                                                                                                                                                                                   | prototype                       | status   | where / why                                                                                                                                                                                   |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I-17 | loss dialog from the kvartal: title «Yararsız — ziyan, yoxsa maya?», «Dəyər hara yazılsın? *» with «Ziyan» / «Maya», confirm «Seçin» (grey, not-allowed) until a choice, «Ziyan yaz» / «Mayaya yaz»                       | P:3936-3956, P:16987-16991      | built    | src/features/materials/components/FieldOrphanDialog.tsx:51, :148-170 (confirm «Seçin» / «Ziyan yaz» / «Mayaya yaz»), :184-212 (choice, reset on each open)                                    |
| I-18 | value text: priced «Tam miqdarın dəyəri (FIFO): {fmt} — qismən yazsan dəyər mütənasib hesablanır.», unpriced «Qiymət qeydlərdə yoxdur — ziyan dəyərsiz (yalnız say) yazılacaq.»                                           | P:3940, P:10712, P:16992        | built    | src/features/materials/components/FieldOrphanDialog.tsx:65-77 with AN-182 `lossValue` (mock src/mocks/handlers/materials.ts field-records read)                                               |
| I-19 | confirm Ziyan: the qty into «Yararsız», ONE Ziyan row «Kvartaldan yararsız — {name} («{loc}»)», reason «yararsız», kvartal set, value qty × price or none; toast «Ziyan yazıldı — {qty} {unit} «Yararsız» qrupuna köçdü.» | P:10247-10268                   | built    | src/mocks/handlers/materials.ts:706-719 (mock: one Ziyan row «Kvartaldan yararsız — …», reason «yararsız», kvartal set); toast src/features/materials/components/FieldOrphanDialog.tsx:93-101 |
| I-20 | confirm Maya: the qty into «Yararsız», its value to this kvartal's maya; toast «Yararsız yazıldı — dəyər {product} bağı · {label} mayasına düşdü.»                                                                        | P:10257, P:10260-10262, P:12155 | built    | src/features/materials/components/FieldOrphanDialog.tsx:96 toast; the maya figure stays the backend's (AN-182; the mock does not feed the Maya read)                                          |
| I-21 | the kvartal loss is refused in a locked period (lock toast)                                                                                                                                                               | P:10252                         | built    | src/mocks/handlers/materials.ts:607-614 (mock 423 R-52); toast `useWriteErrorText` src/features/materials/components/FieldOrphanDialog.tsx:107                                                |
| I-22 | first toast «Yadda saxlanıldı» before the loss toast                                                                                                                                                                      | P:10261, P:10264                | deferred | Q118 (MORNING_QUESTIONS.md, default a: one toast, the specific one; gate land-b14d-b15 G-6, was B9b G-11)                                                                                     |

## Behaviour table

| id    | input / action                                            | prototype result (live unless «code»)                                                                  | P:line                     | app expected                                                                                                                                              |
| ----- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| B-33  | «Yararsız»                                                | «Yararsız — ziyan, yoxsa maya?», no choice, confirm «Seçin» #cbd5e1 not-allowed, qty = the full record | P:3939-3953, P:16987-16991 | the same; the confirm shows «Seçin» greyed                                                                                                                |
| B-34  | confirm without a choice                                  | toast «Seçin: ziyan, yoxsa maya.», stays open                                                          | P:10251                    | the grey «Seçin» stays clickable (`aria-disabled`, not `disabled`): a click shows «Seçin: ziyan, yoxsa maya.» and sends nothing                           |
| B-35  | Ziyan, Ziyan again, Maya; over max; «İmtina» and reopen   | «Ziyan yaz»; unchanged; «Mayaya yaz»; red line; choice reset                                           | P:16989-16991, P:16994     | the same                                                                                                                                                  |
| B-36  | an unpriced record                                        | «Qiymət qeydlərdə yoxdur — ziyan dəyərsiz (yalnız say) yazılacaq.» (every owner-data record)           | P:16992                    | f1k1 fm-1 «Məftil»: the same text (mock answers `lossValue null`)                                                                                         |
| B-36b | a priced record                                           | code: «Tam miqdarın dəyəri (FIFO): {fmt} — qismən yazsan dəyər mütənasib hesablanır.»                  | P:16992                    | fm-2 «Tros»: «Tam miqdarın dəyəri (FIFO): 2 400 ₼ — …»; fm-4 «Anker» «360 ₼» (mock answers `lossValue` 240 000 and 36 000 on /materials/field)            |
| B-37  | Ziyan with a part of the qty                              | toast «Ziyan yazıldı — 2 ədəd «Yararsız» qrupuna köçdü.»; the row keeps the rest; the count unchanged  | P:10263-10267              | the same toast; the row keeps the rest; Maliyyə › Ziyan lists «Kvartaldan yararsız — {name} («{place}»)», reason «yararsız» (guess until the AN-182 mock) |
| B-38  | Maya with an empty qty                                    | toast «Yararsız yazıldı — dəyər Alma bağı · 4-cü kvartal mayasına düşdü.»; the record leaves; count −1 | P:10257, P:10260-10262     | f1k1: «Yararsız yazıldı — dəyər Alma bağı · 1-ci kvartal mayasına düşdü.»; «3 qeyd»                                                                       |
| B-39  | a locked period; a failed write (503, network, 409 stale) | code: lock toast, nothing written                                                                      | P:10252                    | the backend's lock answer as an error toast; the dialog stays, the button enabled again                                                                   |

## Seed needs (MSW)

- S-6b (B-33 .. B-39): `POST /v1/materials/field/{id}/write-off` on any record of the parcel (today orphans only, 409,
  src/mocks/handlers/materials.ts:558-559) with `mode: 'ZIYAN' | 'MAYA'` (the body has no mode today,
  `fieldMoveBody` src/mocks/handlers/materials.ts:39); ZIYAN writes the Ziyan row as the orphan path does, MAYA adds the
  value to the parcel's maya (the finance maya mock; not checked which read shows it); the lock check with
  `isLocked(farmId, today)` as the AN-110 write (src/mocks/handlers/finance.ts:591).

## Built (2026-11-14)

Tests `src/test/landFieldMaterials.test.tsx` B-33 .. B-39 (7, all seen red first). Own live run
`scripts/parity/s3-b15/cells-app-b15c.mjs` → `out/b15c-app-1280.txt`, `out/b15c-app-390.txt`: dialog 880 / 350 wide
(height 453 / 542; the B9b loss dialog was already +17 over the prototype, 364 vs 347, accepted at its gate); segments
402×52 13px / 700, off white / #334155 / #e2e8f0, on #fffbeb / #92400e / #b45309, radius 9; confirm «Seçin» #cbd5e1
not-allowed `aria-disabled`, «Ziyan yaz» / «Mayaya yaz» #b45309 pointer; a «Seçin» click → «Seçin: ziyan, yoxsa maya.»,
stays open; «99999» → the red line; Maya with an empty qty → «Yararsız yazıldı — dəyər Alma bağı · 1-ci kvartal
mayasına düşdü.», «3 qeyd»; reopen → no choice; Ziyan 2 of «Gripler» → «Ziyan yazıldı — 2 ədəd «Yararsız» qrupuna
köçdü.», «2 398 ədəd», still «3 qeyd»; scroll 1280 / 390.

## Not verified

- The priced value text live (every owner-data record has no price; code P:16992).
- The lock refusal live (code P:10252).
- Where the Maya amount appears afterwards (the prototype `woMaya`, P:10257; Maliyyə › Maya was not opened) and the
  Ziyan journal row after a Ziyan (not opened in the run; code P:10265).
- The app side of every row; every «guess».
