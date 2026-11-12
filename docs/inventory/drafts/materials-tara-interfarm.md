# Inventory: materials - Tara «Bağlararası köçürmə» block (S3 B11e2b, audit M-02)

Status: draft (2026-11-11, written while the S3 B11e1 gate ran; live on the prototype only, the app not opened).
Split 2026-11-12: the type form rows I-1 .. I-14 moved to docs/inventory/drafts/materials-tara-type-form.md (S3
B11e2a); this file keeps the inter-farm rows K-1 .. K-6 (S3 B11e2b). The type form text below stays for its live
record.
Gate: docs/inventory/gates/materials-tara-interfarm.md (pending)
Prototype: P:2905 (header «Tara növü»), P:3096 + P:11492 (row pencil), P:6332-6382 + P:11709-11738 + P:11811-11815
(type form), P:7747 `_nrmNm`, P:7749 `_simNm`, P:11449 `_ttNeedF`, P:11611 (open new); P:3021-3047 + P:11469-11479
(inter-farm block), P:11674-11680 (transfer save: `typeIdTo`, `ret`, auto type), P:11774 (type change clears `typeIdTo`
/ `ret`). Map: `wiki/prototype/Materials Tara Modals Logic.md` §6, §0, §4; `Materials Tara Logic.md` §4, §5, §7, §9.
Live: `scripts/parity/s3-b11/b11e2-proto-type.mjs 1280 write | 1280 | 390` and
`scripts/parity/s3-b11/b11e2-proto-kocur.mjs 1280 write | 390 write` (2026-11-11, owner data
`agri-data-2026-11-03.json`, Quba Bağı, Sahib; writes stay in the test page's localStorage). API: AN-90 (types,
duplicate and similar-material checks as new needs inside it, the inter-farm net list with the returnable quantity),
unit registry rows AN-136 (the unit create call is not named in `docs/API_NEEDS.md`: not verified).

Live summary. Type form: 880 × 511 at 1280 for a new type and for an edit (the «İlkin qalıq» cell shares the «Ömür»
row, so the height does not change), 880 × 567 with the new-unit input; 350 × 540 at 390 (350 × 608 with the new unit),
two-column grids stay two columns (400 + 400 / 147 + 147). Card padding 0 34px with 26px white borders at ≥ 960, 0 22px
/ 16px at 390, radius 16, `agriFade`. Inter-farm block in Quba Bağı: 984 × 230 at 1280, 362 × 270 at 390; owner pairs
Quba ↔ Test: in «Bim · Test-dan köçürülüb · 55 ədəd · Qaytar», out «Plastik yeşik · Test-a köçürülüb · 10 ədəd»
(TA-012, TA-020 .. TA-028; Taxta palet nets to 0 and is dropped). Session write Quba → Şamaxı (Plastik yeşik 3, Bim
1.5), a loss of 2 in Şamaxı and the returns measured the qR rule and the row removal. Toasts: success «✓» on #fff /
#0f172a, error «!».

Seed needs for the app (rule 5, states reachable): a pair whose holder's physical balance is below the net (qR < net),
a pair returned in full (row gone), a decimal net, a catalogue material that trips the similar check, a type without
receipts in the active farm, a farm without any pair (block hidden).

## Behaviour table and status

| id  | element (input → prototype result)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | prototype                  | status  | where / why                                                                                                                                                                             |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| K-1 | block «Bağlararası köçürmə»: shown only when the in-list or the out-list has a row (Şamaxı before the write: none). Card #fff, border #e2e8f0, radius 14, overflow hidden, margin-bottom 16; head 58 high, padding 13px 18px, border-bottom #f1f5f9, `arrow-left-right` 16 #0369a1, title 14px / 700 #0f172a, sub 11px #94a3b8 «netto: geri köçürmə avtomatik qaytarma sayılır»                                                                                                                                                                                                                             | P:3021-3026, P:11469-11474 | pending | today `LaterBlock` «Tezliklə» in src/features/materials/components/TaraView.tsx:54; the net list and qR from the backend (AN-90); live Q1, S0                                           |
| K-2 | in heading «BAŞQA BAĞDAN KÖÇÜRÜLÜB — BİZDƏDİR» 10.5px / 700 #64748b, letter-spacing .06em, padding 10px 18px 4px; row (holder = active farm) flex wrap, padding 10px 18px, border-top #f8fafc: holder type name 13px / 600, «{owner}-dan köçürülüb» 11.5px #64748b (literal: «Test-dan», «Quba Bağı-dan»), qty `tnum` 13px / 700 #0369a1 «55 ədəd» / «1.5 ədəd». Quba: «Bim · Test-dan … · 55 ədəd»; Test: «Plastik yeşik · Quba Bağı-dan … · 10 ədəd»; Şamaxı after the write: Plastik yeşik 3, Bim 1.5. Row 65 high with «Qaytar», 51 without; 390: 105 high, «Qaytar» wraps to a second line at the left | P:3027-3035, P:11476-11477 | pending | live Q1, T1, W3; 390 Q1, W3                                                                                                                                                             |
| K-3 | «Qaytar» 71 × 44, min-height 44, border #bae6fd, #f0f9ff, #0369a1, radius 9, padding 8px 14px, 12.5px / 700: only in one farm and when qR = max(0, min(net, holder's physical balance)) > 0.004. Şamaxı net 3 with balance 1 (after a loss of 2) → «Qaytar» prefills 1; after it net 2 with balance 0 → row stays «… 2 ədəd» without «Qaytar». «Bütün bağlar»: never. A view role: the prototype does not check write rights here (the save would toast «Rolunuz bu modulda YALNIZ BAXIR …»); not verified live (the QA role farm has no pair)                                                              | P:3033, P:11476-11477      | pending | app: writers in one farm only (owner OQ-25 a and OQ-2 c, as the location «Qaytar», B11d1 I-3 / G-1); live W4, W5, A1                                                                    |
| K-4 | «Qaytar» click opens «Tara qəbzi» (640 × 592; 390: 350 × 572) as «Bağlar arası köçürmə», «Tara növü» = the holder farm's type («Bim · 1 ₼»), «Say» = qR («55»), date today, «Haradan» holder («Quba Bağı»), «Hara» owner («Test»), «Qeyd» «Qaytarma — Test-dan köçürülmüş tara»; balance «Quba Bağı — anbarda: 535 ədəd», «Dəyər: 55 ₼ (55 × 1 ₼)», save green. Say 60 (> net) still green; 600 → «— say AŞIR!», «Balans çatmır — Quba Bağı: 535 ədəd», grey. A qty above the net flips the pair's direction (map P:11473-11474; not verified live)                                                         | P:11478, P:6199-6294       | pending | the receipt form of B11d1 gains `typeIdTo` / `ret` (B11d1 I-27, gate G-4); live Q2, Q3, W5, W6                                                                                          |
| K-5 | save from «Qaytar»: success toast «TA-037 yazıldı», journal «Qaytarma · Plastik yeşik · 1 ədəd · Şamaxı Bağı → Quba Bağı · — · Qaytarma — Quba Bağı-dan köçürülmüş tara»; the net drops by the qty, a full return removes the row (Bim 1.5 → gone; the out row in Quba goes too). Double click → one receipt (TA-038 only); the second click lands on the page under the closed form (it opened «Plastik yeşik — harada nə qədər»). Type changed away and back before saving → `typeIdTo` / `ret` cleared: TA-039 «Köçürmə» (not «Qaytarma») with the «Qaytarma — …» note kept, net 55 → 50                 | P:11674-11680, P:11774     | pending | backend `ret` and receiving type (AN-90); app: one request, the button busy; keep the prototype's type-change rule (no owner question: the net is the same either way); live W5, W6, X1 |
| K-6 | out heading «BİZİM TARA BAŞQA BAĞDADIR» (as in); row (owner = active farm) NO wrap, 51 high also at 390: owner type name, «{holder}-a köçürülüb» (literal: «Test-a», «Şamaxı Bağı-a»), qty #b45309. Quba: «Plastik yeşik · Test-a … · 10 ədəd», after the write «Plastik yeşik · Şamaxı Bağı-a … · 3 ədəd», «Bim · Şamaxı Bağı-a … · 1.5 ədəd». «Bütün bağlar»: no out list; the in list holds every farm's pairs (984 × 189: «Plastik yeşik · Quba Bağı-dan … · 10 ədəd», «Bim · Test-dan … · 55 ədəd»; two rows with the same text when two farms hold one owner's type)                                  | P:3037-3045, P:11479       | pending | live Q1, W2, W7, A1, W8; 390 Q1, A1                                                                                                                                                     |

## Not verified live

- 390 farm switches need a dispatched click (the mobile menu covers the option); the 390 loss / return writes were not
  run (the menu backdrop covers the header button after a switch): those rows are 1280 only.
- A view role on the block and on the type form (the role farm QA-SEZON has no pair); the life 1.5 save; off types in
  the duplicate check; a qty above the net; a failed save.

## Owner question

- Q95 answered a (2026-11-11), built in S3 B11e2a.
