---
type: component
updated: 2026-12-07
tags: [component, import, modal]
---
# ImportModal

`src/shared/ui/ImportModal.tsx` (barrel `@/shared/ui`: `ImportModal` and the types `ImportField`, `ImportRowStatus`,
`ImportRowError`, `ImportRowInput`, `ImportDryRun`). The shared import modal «S6» of the prototype (P:4640-4689, map
[[Registry Import Logic]]), built in group IM (IM1a `eab6511`, IM1b `5f3d1ae`, 2026-11-17). Used by the registry party
import ([[Registry]]), the opening stock import `anb` ([[Materials and Stock]]) and the journal import `fwj`
([[Field Work]]). Catalog: [[Shared UI Catalog]]. Back to [[index]].

## What it does
- Paste box, CSV or `.xlsx` file (owner Q166 b: `read-excel-file` 9.3.14 loaded only when an `.xlsx` is picked; a
  broken file toasts «Excel faylı oxunmadı. …» and keeps the text, Q180 open, default a), «Nümunə şablon (CSV)»,
  «İlk sətir başlıqdır» switch, column mapping with the prototype's auto map (a manual pick replaces the whole map;
  new text, a file or the switch go back to the auto map, P:9444, P:9566).
- Parsing and mapping: the pure module `src/shared/lib/importTable.ts` (`readImportTable`, `autoMapColumns`,
  `sheetToText`; drops one leading `'` per cell, owner Q169 a).
- Preview = the backend dry run (AN-197) of the mapped rows, debounced 300 ms and keyed on the payload: counts, a badge
  per row (YENİ / DƏYİŞİKSİZ / XƏTA), every error row or one of the first 40, at most 60 (P:9568). The client lists the
  answer and computes nothing.
- «Yaz — N qeyd» = the backend's `writable` for the current text only: 0 and grey until that answer arrives (gate IM
  G-7); 0 with any XƏTA row (owner Q160 b, all or nothing). A failed dry run is tried again on the next input (G-6).
- Save through [[useInFlight]]; Escape, an outside click and «Bağla» are blocked while it runs; the modal stays 400 ms
  after the click so the second click of a double click cannot reach the page. Escape and an outside click close it
  otherwise (owner OQ-18 / OQ-24; the prototype keeps it open). Every open starts empty with the switch on (P:17126).
- Close rule (Q717 a / Q720 a, OB3 `2c1e8a7e`): with text typed, the switch off or a column picked by hand, Escape /
  outside click / «Bağla» ask «Yazdıqlarınız yadda saxlanmayıb. Bağlansın?» first ([[UI Patterns]] «Dialog close rule»).

## Import caps (group FX5, 2026-12-02)
- `src/shared/lib/importCaps.ts` (owner Q654 a, FX5b `a0d20071`, gate FX5 G-4 `24f14398`): `checkImportCaps(body,
  rows)` throws `ImportCapError` before a CSV dry run is sent when the file has more than 20 000 data rows, more than
  102 400 characters in `csv`, or a JSON write body (`dryRun: false`) over 100 KB in UTF-8 bytes («ə» is 2 bytes, a
  JSON-escaped line break 2), since the backend's 400 body cap answers before its 422 `csv` rule. `importCapKey(error)`
  gives `registry.importTooManyRows` or `registry.importTooLarge` for the helper's own error, a 400 BAD_REQUEST, a 422
  VALIDATION on `csv`, or an IM-format error naming a line past 20 001; null otherwise.
- Callers: `CatalogImportDialog.tsx` (the four catalogue imports, [[Registry]]), `PartyImportDialog.tsx`,
  `StockImportDialog.tsx` ([[Materials and Stock]]); the journal import ([[Field Work]], JSON rows) only maps the
  answer. Mock: the 400 body cap `importBodyTooLarge` (`src/mocks/handlers/parties.ts`) first on the party, catalogue
  and journal import routes; the opening-stock mock has none (the frontend stops it first).

## «Bağ» column (group FX5, owner Q651 a)
- `ImportField.headerOnly`: the field is mapped automatically only by its header, never by its place in a file without
  one (the «Bağ» column of the catalogue imports).
- The counts line adds «· başqa bağ — {other}» (`importModal.countsOther`) when the dry run counts other orchards'
  rows (FX5d `040902e7`).

## Props
`title`, `fields` (`{key, label, synonyms}` in mapping order), `template` (`{fileName, content}`), `dryRunKey` (query
key prefix per list and orchard), `dryRun(rows, signal)`, `errorText(error)`, `save(rows)` (toasts its own result),
`info` (note under the preview), `onClose`. Each feature keeps its fields and templates in its own `importConfig.ts`
and a small dialog (`PartyImportDialog`, `StockImportDialog`, `JournalImportDialog`).

## Tests
`src/test/registryImportIm1a.test.tsx`, `registryImportIm1b.test.tsx`, `materialsImportIm3.test.tsx`,
`fieldWorkImportIm4.test.tsx`; inventories `docs/inventory/registry-import-modal-im1a.md`,
`registry-import-save-im1b.md`; gate `docs/inventory/gates/registry-import-im.md`.
