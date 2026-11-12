# Gate: materials-tara-type-form

Date: 2026-11-12
Checked: prototype P:2905, P:3096, P:6332-6382, P:7642-7643, P:7747-7749, P:8379-8382, P:11444-11449, P:11468,
P:11492, P:11611, P:11709-11742, P:11811-11815; app /materials › Tara (Quba Bağı, Şamaxı Bağı, «Bütün bağlar»), widths
1280 / 390 (also 390 × 640 and 390 × 560), roles Sahib, Menecer, Mühasib, Operator, Baxış (app; Aqronom has no
Materials), Sahib (prototype), owner data agri-data-2026-11-03.json
Result: fail

Round 1. Inventory: docs/inventory/drafts/materials-tara-type-form.md (I-1 .. I-14). Scripts (saved for the builder's
rerun): `scripts/parity/s3-b11/gate-type-proto.mjs <w> geo|edge|save`, `gate-type-app.mjs <w> geo|edge|save`,
`gate-type-measure.mjs` (shared probe), `gate-type-open.mjs proto|app <w>`, `gate-type-app-all.mjs`,
`gate-type-app-fail.mjs <w> <h>`, `gate-type-app-farm2.mjs`, `gate-type-overlay.mjs proto|app`,
`gate-type-short.mjs proto|app`.

| id  | severity (bug / risk / nit / q) | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | prototype                                                | app                                                                              |
| --- | ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | -------------------------------------------------------------------------------- |
| G-1 | bug (doc)                       | The AN-90 row of the API needs table is broken by this phase. The B11e2a text writes `typeId \| null`, `similarMaterial \| null`, `price \| null`, `lifeYears \| null`, `similarReason \| null` with bare pipes, so the row splits into 11 cells under a 6-column header. Measured with a cell count: header 6, AN-89 6, AN-90 11, AN-91 6; the parent of 0fdecf8 had AN-90 at 6. GFM drops the cells past the header, so the rendered row shows «null, name}`->`{duplicate, similarMaterial» … «null, initMilli, similarReason» in the later columns, and the module, source, «built in» and «open» status of AN-90 are gone. The re-format padded the whole table (358 lines changed in 0fdecf8). Fix: write «or null» or escape the pipe as `\|`. | n-a                                                      | docs/API_NEEDS.md:104                                                            |
| G-2 | nit                             | The typed price and opening stock are rounded before the checks. The price is rounded to qepik and the opening stock to 0.001 (`toScaled`). Price «0.001» with opening stock 5: the prototype is green (`nn` > 0) and the app is grey with «İlkin qalıq üçün qiymət yazın …» even though a price is typed. Opening stock «0.0001» with no price: the prototype shows the price line, the app is green and writes no receipt. A 3-decimal price (2.555) is saved as 2.56 with no notice. Sub-qepik input only; listed for the record (rows I-8, I-10, I-11).                                                                                                                                                                                          | P:11718-11719, P:11729, P:8382 (gate-type-proto edge E6) | src/features/materials/components/TaraTypeForm.tsx:50-51 (gate-type-app edge E6) |
| G-3 | nit                             | Focus on open lands on «İmtina». Measured before and after the preview answer, at 1280 and at 390 × 640. Tab then goes to «Ad». The prototype moves no focus. A form normally focuses its first field. Not checked whether this is the shared `Modal variant="confirm"` behaviour for every app form.                                                                                                                                                                                                                                                                                                                                                                                                                                                | P:6333-6334 (no focus handling)                          | TaraTypeForm.tsx:98-107; gate-type-app-fail F0-F2                                |
| G-4 | nit                             | «Yadda saxla» hover: the app darkens to rgb(21, 128, 61), the prototype stays rgb(22, 163, 74) (its save has no `agri-ghost` class). This is the shared Button. «İmtina» hover is equal on both sides (no change).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | P:6378, P:11741                                          | gate-type-app edge E8                                                            |
| G-5 | nit (doc)                       | Two inventory lines are out of date. «Decisions» says it was not verified whether the backend catalogue is per farm. The prototype's catalogue is per farm: `_catRows` keeps the user material rows of the active farm, plus the shared base registry rows. So the mock's per-farm similar check matches the prototype, and Şamaxı «Anker qutusu» gives «Anker» live. «Not verified live» lists the 390 write runs; this gate ran them: a new type with a double click, an edit with no change, the unit «CÜT», and the «Köhnə səbət» opening stock with a new unit «qutu» at 390 × 640, all as at 1280.                                                                                                                                             | P:7642-7643, P:8147                                      | docs/inventory/drafts/materials-tara-type-form.md:46-48, :55                     |

## Rows checked and equal (evidence)

- I-1: the header button is 110 × 35 at (1140, 154) at 1280 and (266, 205) at 390 on both sides. Font, colours,
  padding, radius, gap 6 and the 14 px icon are equal, with no hover change. Menecer gets the button and the form. Mühasib,
  Operator and Baxış get neither the button nor a pencil. In «Bütün bağlar» the header button and the pencil give the
  error toast «Əvvəl bağ seçin — tara növləri bağa məxsusdur («Bütün bağlar» yalnız baxışdır).» and no form (prototype
  S3 equal).
- I-2: the pencil is 31 × 25, #fff, border #e2e8f0, radius 8, padding 5px 8px, icon 13 rgb(71, 85, 105), title
  «Redaktə», on both sides. A click opens only the edit dialog, not the row's places dialog. The row's x position comes
  from the row layout (B11a scope).
- I-3: every label, field, text line and button has the same box (x, y, w, h relative to the card), font, colour,
  padding and radius on both sides. Checked in six states (new, duplicate, similar, new unit, price needed, edit
  Plastik yeşik) at 1280 (card 880 × 511 / 529 / 610 / 567 / 531 / 511) and 390 (350 × 540 / 558 / 674 / 608 / 574 /
  540). Remaining differences, all already kept or app-wide:
  - the title is a block (763 wide at 1280, 257 at 390) where the prototype's span is 204 wide; same position and font;
  - the card's 26 px top and bottom space is padding in the app and a border in the prototype;
  - the select has `cursor: pointer` (owner pointer rule) and a focused field has the green focus border;
  - the overlay z-index is 60 against 70, with the same rgba(15, 23, 42, .44); the enter animation is the same (fade
    - 6px rise, .18s);
  - Escape and an outside click keep the form; «İmtina» closes it, and a reopen is empty.
- I-4 / I-5: the names '', ' ', 'a', ' a ', 'ab', 'Bim', 'bim', 'BİM', 'Bım', 'B-i-m', 'Bim 2', 'plastik yesik',
  'Taxta palet', '12', '!!' and 'Bim!' give the same grey / green and duplicate line on both sides. The off type
  «Köhnə səbət» counts as a duplicate in Quba Bağı and not in Şamaxı. Editing Plastik yeşik: «plastik yeşik» and
  «PLASTIK YESIK» are allowed, «Bim» is blocked; equal on both sides.
- I-6: the names «Anker qutusu», «Yeni anker», «Anker», «ANKER» and «Ankerlər» open the similar box. «Plastik qutu»,
  «Kiçik səbət», «Alma səbəti», «Topaz qabı» and «Kran» do not. Equal on both sides.
  - The reason '', 'ab' and ' ab ' keep the save grey; 'abc' turns it green.
  - A duplicate hides the box, and the typed reason survives the switch.
  - An edit shows no similar box.
  - «Yeni test yeşiyi» matches the owner material «Test derman» in the prototype only (a data difference; the app seed
    has no such material).
- I-7: the unit list is base units, then registry units, then «+ Yeni vahid əlavə et…». The new-unit input is 400 × 33
  at 1280 and has the hint. '' and ' ' are grey, 'q' is green, and a switch to «dəst» and back keeps the typed name.
  «CÜT» saves as unit «cüt» with no second registry unit (owner Q95 a). «qutu» joins the list.
- I-8 .. I-11: the opening stock / price pairs 5/'', 5/0, 5/-2, 1.5/'', 5/2, -3/'', 0/'', ''/-2, 'e'/'' and the life
  values '', 0, -1, 1.5 and 'e' give the same save state and line on both sides (except G-2). «İlkin qalıq» is hidden
  when editing a type with receipts (Plastik yeşik; Gate yeşik after its own opening receipt). It is shown on a type
  with no receipts (prototype dwadsaw, app «Köhnə səbət»).
- I-12 / I-13: a new type « Gate yeşik » (price 2, opening stock 5, life 0, note « qeyd ») saved with a double
  click gives one type on both sides and the toast «Gate yeşik əlavə olundu». The row reads «5 ədəd · bağda 5 · 2 ₼ ·
  Aktiv». The journal's top row reads «Sayım | Gate jurnal | 5 (+5) | Quba Bağı → — | — | İlkin qalıq» on both sides.
  - In the app, one POST goes out with `lifeYears null` and the backend saves 5; the note is trimmed by the backend.
  - While the save is in flight (slowed to 1.5 s), «Yadda saxla» is disabled with a spinner and «İmtina» is disabled.
  - A failed save (500) gives the error toast «Xəta baş verdi. Yenidən cəhd edin.»; the form stays open with the name
    and the button comes back.
  - A failed preview read shows «Məlumat yüklənmədi» with «Yenidən cəhd et» after the retries, and a retry restores
    the fields. The prototype has no such state.
  - Enter in a field does not save, on either side.
  - In the prototype, the second click of the double click lands on the page under the closed form and opens a
    location detail; the app has no such side effect.
- I-14: editing with no change saves and toasts «Gate yeşik yeniləndi» on both sides. The prototype writes the audit
  «dəyişdirildi»: «Gate yeşik → Gate yeşik · qiymət 2 → 2 · ömür 5 → 5 il». «Köhnə səbət» with opening stock 4 and no
  price shows the amber line; at 3 ₼ with the new unit «qutu» it saves «4 qutu · bağda 4 · 3 ₼ · Deaktiv», and a
  reopen hides «İlkin qalıq».
- Short phone viewport (390 × 560, similar box open): the prototype card (674 tall) overflows the viewport (y -57). The
  app card is 520 tall with an inner scroller, and the title and «Yadda saxla» stay in view after a scroll. The app is
  better here; this is not a finding.
- Docs: AN-90 and AN-136 exist in docs/API_NEEDS.md; owner Q95 is answered (a) in MORNING_QUESTIONS.md:970-972. The
  cited code lines match: MaterialsView.tsx:178-189 and TaraView.tsx:347-357, and in TaraTypeForm.tsx lines 55, 67, 87,
  103, 153-171, 188, 208-250 and 252. The tests cited («I-1» ×4 and the rest) exist in
  src/test/materialsTaraTypeForm.test.tsx. `npm run i18n:check`: «en: ok (3185 keys, parity with az)».

## Not verified

- The audit lines «yaradıldı» / «dəyişdirildi» in the app: the backend writes them (AN-90). The mock writes no tara
  audit, so they cannot be read in the app.
- The opening receipt in a locked period: the mock refuses it, while the prototype writes it with no lock check. This
  was not run live (no locked period in the seed today).
- Prototype roles other than Sahib were not re-run live this round. The rule is `matCanWrite` (P:2904), and the B11a
  gate covered the Tara tab per role.
- Exponent input («1e2») parses differently on the two sides: the prototype's `_pnum` reads 1, the app's `Number`
  reads 100. Typed input only; not listed as a finding.
