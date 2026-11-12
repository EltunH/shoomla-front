# Closeout: materials-tara-interfarm

Date: 2026-11-12
Result: closed

Round 2 (`materials-tara-interfarm.md`) confirmed the round 1 fixes G-2 (the empty card before the block, y 229 / 338
at 1280, 294 / 439 at 390) and G-1 for the «Qaytar» of an off holder type and for a «Haradan» farm change, and the
inventory fixes G-4, G-5, G-6. It failed on G-9, a bug my G-1 fix caused, and on the G-8 reference. Both are fixed
below; the code fix has a test seen red before the code.

- G-9 (bug): with the holder type off, «Qaytar», then the kind changed to alış / qayıt / qaldı and back to köçürmə
  dropped the off type and the return (the kind change empties «Haradan», P:11620, and the keep rule only accepted the
  prefilled «Haradan»). Fix: `src/features/materials/components/TaraReceiptForm.tsx:143-147` also keeps the linked type
  while «Haradan» is empty (no other farm was picked). Test «G-9» (`src/test/materialsTaraInterfarm.test.tsx`) failed
  on `1f9c525` and passes now. Live `node scripts/parity/s3-b11/gate2-kocur-app.mjs kind alis|qayit|qaldi 1280`: each
  writes «TA-035 · Qaytarma · Plastik yeşik · 10 ədəd · Şamaxı Bağı → Quba Bağı» and removes the row, as the prototype's
  TA-034 (`gate2-kocur-proto.mjs kind alis 1280`).
- G-8 (nit, reference): the kept reason now cites the milli rule where it lives
  (`TaraReceiptForm.tsx:77`, `:113`); the 0.0004 case is a receipt form (B11d1) rule.

| id  | severity | round | fix                                                                                     | test                     |
| --- | -------- | ----- | --------------------------------------------------------------------------------------- | ------------------------ |
| G-1 | bug      | 1     | `1f9c525` (off holder type kept; a derived switch clears the link), confirmed round 2   | «G-1 a», «G-1 b»         |
| G-2 | bug      | 1     | `1f9c525` (empty card before the block), confirmed round 2                              | «G-2»                    |
| G-9 | bug      | 2     | `TaraReceiptForm.tsx:143-147` (an empty «Haradan» keeps the linked type), this closeout | «G-9» (red on `1f9c525`) |

Note on the report: the inventory moved from `docs/inventory/drafts/` to `docs/inventory/` at this closeout; the path
string inside the gate report was renamed with it, and the element rows K-1 .. K-6 the reports cite are now I-1 .. I-6
(the inventory guard reads I-n rows). No finding, severity or status changed.

Left as is, with the reason (round 2 accepted each): G-3 (no loading state in the prototype), G-7 (the 2 px at 390 in
«Bütün bağlar» come from B10a's header «İxrac», 34 against 36), G-8 (integer milli), and a «Haradan» change away and
back with the holder type off losing the return (owner Q89 a plus the P:11774 rule of G-1 b).

Re-run after the fix:

- `src/test/materialsTaraInterfarm.test.tsx` 15 passed; every materials test file 229 passed; `npm run typecheck`,
  `npm run lint`.
- Live at 1280: `gate2-kocur-app.mjs kind alis`, `kind qayit`, `kind qaldi`, `from on`, `from off`, `loc`, `new`
  (every control that reads the changed keep rule: the type select, the save rule and the derived switch for all seven
  kinds from «Yeni tara qəbzi» and from the location «Qaytar»): no other change.
- The slice's pre-push `npm run verify` and `npm run e2e`.

Not verified: G-9 at 390 (the same code path as 1280).
