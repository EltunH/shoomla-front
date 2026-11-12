# Inventory: materials - Tara «Bağlararası köçürmə» block (S3 B11e2b, audit M-02)

Status: draft (2026-11-11 prototype rows; 2026-11-12 S3 B11e2b built, live on both sides, gate pending).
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

| id  | element (input → prototype result)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | prototype                  | status | where / why                                                                                                                                                                                                                                                                                                                                                                |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| K-1 | block «Bağlararası köçürmə»: shown only when the in-list or the out-list has a row (Şamaxı before the write: none). Card #fff, border #e2e8f0, radius 14, overflow hidden, margin-bottom 16; head 58 high, padding 13px 18px, border-bottom #f1f5f9, `arrow-left-right` 16 #0369a1, title 14px / 700 #0f172a, sub 11px #94a3b8 «netto: geri köçürmə avtomatik qaytarma sayılır»                                                                                                                                                                                                                             | P:3021-3026, P:11469-11474 | built  | src/features/materials/components/TaraView.tsx:68 `TransferBlock` (replaces `LaterBlock`); AN-90 `GET /v1/tara/transfers`; live app Q1 984 × 230, head 58, card / icon / title equal to the prototype at 1280 and 390; test «B-1», «B-3», «B-15»                                                                                                                           |
| K-2 | in heading «BAŞQA BAĞDAN KÖÇÜRÜLÜB — BİZDƏDİR» 10.5px / 700 #64748b, letter-spacing .06em, padding 10px 18px 4px; row (holder = active farm) flex wrap, padding 10px 18px, border-top #f8fafc: holder type name 13px / 600, «{owner}-dan köçürülüb» 11.5px #64748b (literal: «Test-dan», «Quba Bağı-dan»), qty `tnum` 13px / 700 #0369a1 «55 ədəd» / «1.5 ədəd». Quba: «Bim · Test-dan … · 55 ədəd»; Test: «Plastik yeşik · Quba Bağı-dan … · 10 ədəd»; Şamaxı after the write: Plastik yeşik 3, Bim 1.5. Row 65 high with «Qaytar», 51 without; 390: 105 high, «Qaytar» wraps to a second line at the left | P:3027-3035, P:11476-11477 | built  | src/features/materials/components/TaraView.tsx:98; app rows «Bim · Şamaxı Bağı-dan köçürülüb · 55 ədəd · Qaytar» 65 high (390: 105, «Qaytar» at 33,431 as the prototype), name / sub / qty at the prototype's x, y, font and colour; test «B-1», «B-2», «B-8»                                                                                                              |
| K-3 | «Qaytar» 71 × 44, min-height 44, border #bae6fd, #f0f9ff, #0369a1, radius 9, padding 8px 14px, 12.5px / 700: only in one farm and when qR = max(0, min(net, holder's physical balance)) > 0.004. Şamaxı net 3 with balance 1 (after a loss of 2) → «Qaytar» prefills 1; after it net 2 with balance 0 → row stays «… 2 ədəd» without «Qaytar». «Bütün bağlar»: never. A view role: the prototype does not check write rights here (the save would toast «Rolunuz bu modulda YALNIZ BAXIR …»); not verified live (the QA role farm has no pair)                                                              | P:3033, P:11476-11477      | built  | src/features/materials/components/TaraView.tsx:110; qR is `returnMilli` from the backend (null = no button); app writers in one farm only (OQ-25 a, OQ-2 c); live W3 / W4 (1.5 then «2 ədəd» without «Qaytar»); test «B-4», «B-5», «B-8, B-9»                                                                                                                              |
| K-4 | «Qaytar» click opens «Tara qəbzi» (640 × 592; 390: 350 × 572) as «Bağlar arası köçürmə», «Tara növü» = the holder farm's type («Bim · 1 ₼»), «Say» = qR («55»), date today, «Haradan» holder («Quba Bağı»), «Hara» owner («Test»), «Qeyd» «Qaytarma — Test-dan köçürülmüş tara»; balance «Quba Bağı — anbarda: 535 ədəd», «Dəyər: 55 ₼ (55 × 1 ₼)», save green. Say 60 (> net) still green; 600 → «— say AŞIR!», «Balans çatmır — Quba Bağı: 535 ədəd», grey. A qty above the net flips the pair's direction (map P:11473-11474; not verified live)                                                         | P:11478, P:6199-6294       | built  | src/features/materials/components/TaraView.tsx:114 prefill, src/features/materials/components/TaraReceiptForm.tsx:101 (note), :199 (`typeIdTo` / `ret` in the body); live Q2 640 × 592 (390: 350 × 572) with the prototype's fields; Say 60 green, 6000 «— say AŞIR!» grey; test «B-1, B-6»                                                                                |
| K-5 | save from «Qaytar»: success toast «TA-037 yazıldı», journal «Qaytarma · Plastik yeşik · 1 ədəd · Şamaxı Bağı → Quba Bağı · — · Qaytarma — Quba Bağı-dan köçürülmüş tara»; the net drops by the qty, a full return removes the row (Bim 1.5 → gone; the out row in Quba goes too). Double click → one receipt (TA-038 only); the second click lands on the page under the closed form (it opened «Plastik yeşik — harada nə qədər»). Type changed away and back before saving → `typeIdTo` / `ret` cleared: TA-039 «Köçürmə» (not «Qaytarma») with the «Qaytarma — …» note kept, net 55 → 50                 | P:11674-11680, P:11774     | built  | src/features/materials/components/TaraReceiptForm.tsx:353 (a type change clears the link), mock src/mocks/handlers/tara.ts:639 (`ret` only for the prefilled owner type); live W4 «TA-037 yazıldı», journal «Qaytarma»; W5 double click → TA-038 only, «Köçürmə» with the note kept; W6 full return removes the row and the other farm's out row; test «B-7, B-10», «B-11» |
| K-6 | out heading «BİZİM TARA BAŞQA BAĞDADIR» (as in); row (owner = active farm) NO wrap, 51 high also at 390: owner type name, «{holder}-a köçürülüb» (literal: «Test-a», «Şamaxı Bağı-a»), qty #b45309. Quba: «Plastik yeşik · Test-a … · 10 ədəd», after the write «Plastik yeşik · Şamaxı Bağı-a … · 3 ədəd», «Bim · Şamaxı Bağı-a … · 1.5 ədəd». «Bütün bağlar»: no out list; the in list holds every farm's pairs (984 × 189: «Plastik yeşik · Quba Bağı-dan … · 10 ədəd», «Bim · Test-dan … · 55 ədəd»; two rows with the same text when two farms hold one owner's type)                                  | P:3037-3045, P:11479       | built  | src/features/materials/components/TaraView.tsx:138; out row no wrap, 51 high also at 390, qty #b45309; «Bütün bağlar» no out list (A1 984 × 189 as the prototype); test «B-1», «B-2», «B-4»                                                                                                                                                                                |

## Behaviour table (S3 B11e2b, 2026-11-12)

App before the slice: `LaterBlock` «Tezliklə» under the head (src/features/materials/components/TaraView.tsx:56,
shown when the balance has a location). App seed (MSW, Quba Bağı = f1, Şamaxı Bağı = f2): TA-012 yeşik f1 → f2 10,
TA-013 Bim f2 → f1 55, TA-033 / TA-034 yeşik 2 out and back (nets into the yeşik pair). Seed decision (rule 5): the
decimal net, qR < net, qR = 0 and the full return are reached by writes in the live script, as the prototype run
reached them (Quba → Şamaxı «Taxta palet» 3.5, a Şamaxı loss of 2, the returns); a seed receipt would move 30+
journal / balance assertions of the earlier slices for no new state. Test Bağı (yeni@) has no pair: block hidden.
API: `GET /v1/tara/transfers?farmId` (AN-90, inferred): `inRows` `{key, typeId (holder type), typeIdTo (owner type),
name, unit, qtyMilli, ownerFarmId, ownerLabel, holderFarmId, returnMilli or null}` (null = no «Qaytar»: «Bütün bağlar»
or qR ≤ 0.004), `outRows` `{key, name, unit, qtyMilli, holderLabel}`; the receipt body gains `typeIdTo`, `ret`.

| row  | input / action                                                      | prototype result (P:line)                                                                                                        | app expected                                                          |
| ---- | ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| B-1  | Quba Bağı, Sahib, Tara tab                                          | block; in «Bim · {owner}-dan köçürülüb · 55 ədəd · Qaytar»; out «Plastik yeşik · {holder}-a köçürülüb · 10 ədəd» (P:11475-11479) | same with Şamaxı Bağı as the other farm                               |
| B-2  | Şamaxı Bağı                                                         | in «Plastik yeşik · Quba Bağı-dan … · 10 ədəd · Qaytar»; out «Bim · Quba Bağı-a … · 55 ədəd»                                     | same                                                                  |
| B-3  | a farm without a pair (Test Bağı, yeni@; prototype Şamaxı before W) | no block (P:3021 `taraXHas`)                                                                                                     | no block, no «Tezliklə»                                               |
| B-4  | «Bütün bağlar»                                                      | in list of every farm's pairs, no «Qaytar», no out heading (P:11475 `_tF`, P:11479)                                              | same                                                                  |
| B-5  | a view role (Aqronom / Mühasib by `matCanWrite`)                    | not verified (QA farm has no pair); the prototype shows «Qaytar» and refuses at save                                             | no «Qaytar» (OQ-25 a, B11d1 G-1, as the location «Qaytar»)            |
| B-6  | «Qaytar» on Bim (Quba)                                              | «Tara qəbzi» kocur, Bim, Say 55, today, Haradan Quba, Hara Şamaxı, Qeyd «Qaytarma — Şamaxı Bağı-dan köçürülmüş tara» (P:11478)   | same; focus as the form's open                                        |
| B-7  | save that form                                                      | toast «TA-NNN yazıldı», journal «Qaytarma», the in row and the other farm's out row gone (net 0) (P:11674-11680)                 | same; one POST with `typeIdTo` = owner type, `ret` true               |
| B-8  | Quba → Şamaxı Taxta palet 3.5, then Şamaxı itki 2 (writes)          | Şamaxı in «Taxta palet · Quba Bağı-dan … · 3.5 ədəd · Qaytar» prefills 1.5 (qR = min(net, balance))                              | same; the receiving type auto-created in Şamaxı (existing B11d1 rule) |
| B-9  | return 1.5, then reread                                             | row «Taxta palet … · 2 ədəd» without «Qaytar» (balance 0)                                                                        | same                                                                  |
| B-10 | double click «Qəbzi yaz»                                            | one receipt (P:11665 guard)                                                                                                      | one POST, button busy                                                 |
| B-11 | change «Tara növü» away and back, then save                         | `typeIdTo` / `ret` cleared (P:11774): journal «Köçürmə», note kept, net drops by the qty                                         | same                                                                  |
| B-12 | Say 600 on the Bim return                                           | «— say AŞIR!», «Balans çatmır — Quba Bağı: …», grey save                                                                         | same (existing form rule)                                             |
| B-13 | Say 60 (> net 55, within balance)                                   | green; the pair flips (not verified live)                                                                                        | green; the backend nets (not a frontend rule)                         |
| B-14 | Escape / outside click / «İmtina» on the prefilled form             | form rules (Modals map §0)                                                                                                       | existing form rules; reopen from «Qaytar» prefilled again             |
| B-15 | the transfers read fails                                            | n-a (no server)                                                                                                                  | the block shows the error with «Yenidən cəhd et»                      |
| B-16 | 390                                                                 | block 362 wide; in row wraps «Qaytar» to a second line (105 high); out row no wrap 51 high                                       | same geometry                                                         |
| B-17 | English                                                             | n-a                                                                                                                              | every string from en.json                                             |

| R-1 | a decimal tara figure (now routine: 3.5 transfers, 1.5 returns) in the journal, its detail, the balance, the places dialog and the types table | raw with a dot, no grouping (`x.q + ' ' + unit`, `_tnum(m.qty)`, P:11476-11587): «1.5 ədəd» | raw with a dot (`taraQty`, src/features/materials/format.ts); the count difference keeps the app's minus «−» (journal I-11, gate B11c G-13) |

## Decisions

- Seed unchanged (rule 5): the decimal net, qR < net, qR = 0 and the full return are reached by writes in
  `scripts/parity/s3-b11/kocur-app.mjs 1280 write`, as the prototype run reached them; seed receipts would move 30+
  assertions of the earlier slices.
- R-1: before this slice the journal, balance, places and types table printed tara figures with `formatQuantity`
  («1,50 ədəd», «1 856») while the receipt and count forms printed them raw («1.5»); the integer seed under 1000 hid it.
  All tara figures now use one helper `taraQty` / `taraRaw` (the two form-local copies removed); test «R-1» seen red on
  the old journal and balance.
- Kept: the prototype's name / sub are inline spans (24 wide), the app's block spans fill the column (802 wide); x, y,
  height, font and colour are equal.
- Live 2026-11-12 (MSW seed, Sahib): `node scripts/parity/s3-b11/kocur-app.mjs 1280 write` and `… 390`; prototype
  `b11e2-proto-kocur.mjs 1280 write` and `… 390` with the owner data. Every block box, heading, row, part and button
  equal at 1280 (984 × 230, rows 27 / 65 / 27 / 51) and 390 (362 × 270, in row 105 with «Qaytar» on the second line);
  the form 640 × 592 / 350 × 572 on both sides.

## Not verified live

- 390 farm switches need a dispatched click (the mobile menu covers the option); the 390 loss / return writes were not
  run (the menu backdrop covers the header button after a switch): those rows are 1280 only.
- A view role on the block and on the type form (the role farm QA-SEZON has no pair); the life 1.5 save; off types in
  the duplicate check; a qty above the net; a failed save.

## Owner question

- Q95 answered a (2026-11-11), built in S3 B11e2a.
