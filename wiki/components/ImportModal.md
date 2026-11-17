---
type: component
updated: 2026-11-17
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

## Props
`title`, `fields` (`{key, label, synonyms}` in mapping order), `template` (`{fileName, content}`), `dryRunKey` (query
key prefix per list and orchard), `dryRun(rows, signal)`, `errorText(error)`, `save(rows)` (toasts its own result),
`info` (note under the preview), `onClose`. Each feature keeps its fields and templates in its own `importConfig.ts`
and a small dialog (`PartyImportDialog`, `StockImportDialog`, `JournalImportDialog`).

## Tests
`src/test/registryImportIm1a.test.tsx`, `registryImportIm1b.test.tsx`, `materialsImportIm3.test.tsx`,
`fieldWorkImportIm4.test.tsx`; inventories `docs/inventory/registry-import-modal-im1a.md`,
`registry-import-save-im1b.md`; gate `docs/inventory/gates/registry-import-im.md`.
