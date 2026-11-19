# Inventory: registry - party row and card open the detail (group AU, slice AU1, audit AR-07, AR-08)

Status: draft
Scope: group AU, slice AU1. Audit AR-07 «Phone card: … only the name opens the detail, prototype the whole card» and AR-08
«Desktop: only the name opens the detail; prototype any text cell» (`docs/AUDIT_2026-11-03.md:382-383`). The AR-07
colour part (a positive card balance in ink, not blue) is already built: `src/features/registry/components/PartyBalance.tsx:38-43`
prints the card balance `text-ink` / `text-danger` (live `scripts/parity/s3-au/out/au-app-today-390.txt` card «12 100 ₼»).
Not here: the detail modal content (built, `docs/inventory/registry-detail-rp1.md`), the balance link target (built,
AR-05), the phone card line (built, AR-06), the switch on the card (app deviation G-25, `PartyCardList.tsx:17-20`).
Prototype: P:2833 (card markup), P:2836 (table row markup); logic P:9789-9806 (`_pdOpen`, `_pdCell`, `_telCell`,
`_partyRow`), P:9783-9788 (`_regBalCell`, no `open`), P:10066-10068 (`regCards`).
Map: `wiki/prototype/Registry Parties Logic.md` §2 (`:41-74`). The map says «Every text cell click (and the phone link's
cell around it) opens the detail» (`:56-57`) and «A card click opens the detail; «Redaktə» opens the edit modal» (`:73-74`);
the card balance and status pill as click targets were not in the map: read in `sources/agri FMS.dc.html` P:2833 (the
whole card `onClick: rc.open`, the balance a plain `span`, only «Redaktə» stops the click) and confirmed live.
Gate: docs/inventory/gates/auth-shell-au.md
API: none (the list and the detail already load).
Owner answers used: OQ-2 c (`docs/OWNER_QUESTIONS_2026-11-03.md:11`, «Bütün bağlar» view only: the detail still opens,
RP3), owner rule «pointer cursor» (memory `pointer-cursor.md`: every clickable control `cursor-pointer`).
Live: prototype `scripts/parity/s3-au/out/au1-proto-1280.txt`, `au1-proto-390.txt` (Sahib, Quba Bağı; Mühasib `test@`);
app today `au-app-today-1280.txt`, `-390.txt` (rows «T …», «C …»).

Draft convention as LF1: `status` / `ref` are the planned final values; «now / plan» says what the app does today and
what the build changes. Element rows: 12.

| id   | element                                                                                                                | prototype                                             | status | ref                                                          | now / plan                                                                                                                                |
| ---- | ---------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- | ------ | ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| O-1  | Table: a click anywhere in the Ad cell opens the detail (not only on the text)                                         | P:9792, P:9799; live T cell 0                         | built  | src/features/registry/components/PartyTable.tsx:77-86        | now only the name `button` (live: a click at 90 % of the cell width opens nothing); plan: the cell is the target                          |
| O-2  | Növ / Kateqoriya cell opens the detail                                                                                 | P:9799; live T cell 1                                 | built  | src/features/registry/components/PartyTable.tsx:87-90        | now nothing; plan: opens                                                                                                                  |
| O-3  | Telefon cell: the `tel:` link dials, the rest of the cell opens the detail                                             | P:9795-9796 (`stopP`); live T cell 2                  | built  | src/features/registry/components/PartyTable.tsx:91-103       | now nothing outside the link; plan: the link keeps `tel:` and stops the click, the cell opens                                             |
| O-4  | Ünvan, VÖEN, Qeyd cells open the detail                                                                                | P:9799; live T cells 3-5                              | built  | src/features/registry/components/PartyTable.tsx:104-106      | now nothing; plan: opens                                                                                                                  |
| O-5  | Balans cell: the link goes to Maliyyə, the rest of the cell does nothing; «— hərəkət yoxdur» / «0 ₼» text does nothing | P:9783-9788 (no `open`); live T cell 6                | built  | src/features/registry/components/PartyTable.tsx:107-109      | now as the prototype; plan: unchanged (the cell is not a detail target)                                                                   |
| O-6  | Status and action cells do not open the detail (switch, pencil)                                                        | P:9747-9751, P:10049; live T cells 7-8                | built  | src/features/registry/components/PartyTable.tsx:110-125      | now as the prototype; plan: unchanged                                                                                                     |
| O-7  | Text cells show `cursor:pointer`; the balance, status and action cells do not                                          | P:9793 `tdStyle`; live T row 1 cells                  | built  | src/features/registry/components/PartyTable.tsx:77           | now every cell `cursor: auto` (live); plan: pointer on the six text cells                                                                 |
| O-8  | Phone card: a click anywhere on the card opens the detail (name, sub line, balance text, status pill, empty space)     | P:2833 `onClick: rc.open`; live C                     | built  | src/features/registry/components/PartyCardList.tsx:39-60     | now only the name / sub-line button (live: balance, status, empty space open nothing); plan: the card is the target                       |
| O-9  | Phone card «Redaktə» opens the edit modal only (stops the click)                                                       | P:10068 `edit` with `stopPropagation`; live C Redaktə | built  | src/features/registry/components/PartyCardList.tsx:66-74     | now edit only; plan: unchanged, stops the card click                                                                                      |
| O-10 | Phone card active switch (app deviation G-25) does not open the detail                                                 | n-a in the prototype (no switch on the card)          | built  | src/features/registry/components/PartyCardList.tsx:65        | plan: the switch stops the card click (its ConfirmDialog stays the only effect)                                                           |
| O-11 | Torpaq sahibləri: the same targets; the landowner detail opens (Tip «Torpaq sahibi», «Anbar alışları …»)               | P:9799, P:9829-9854; live L (1280 and 390)            | built  | src/features/registry/components/PartyDetailDialog.tsx:72-92 | now name only; plan: as O-1 .. O-8. The landowner detail itself is RP1 (built); its live text was «not verified» in the map, now measured |
| O-12 | Read-only role (Mühasib) and «Bütün bağlar»: the same targets open the detail (no status / action column)              | P:9800; live R (Mühasib 1280 and 390)                 | built  | src/features/registry/components/PartyTable.tsx:65-70        | now name only; plan: as O-1 .. O-8                                                                                                        |

## Behaviour table

| row  | input / action                                                          | prototype result                                                                                   | P:line / live             |
| ---- | ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------- |
| B-1  | 1280, click at the right end of the Ad cell                             | detail «Bakı Marketləri ASC · Tip Müştəri …»                                                       | P:9799; au1 T cell 0      |
| B-2  | click in the Növ cell                                                   | detail                                                                                             | au1 T cell 1              |
| B-3  | click in the Telefon cell outside the link                              | detail; on the link itself the `tel:` link (not clicked live: it dials)                            | P:9796; au1 T cell 2      |
| B-4  | click in the Ünvan / VÖEN / Qeyd cell («—»)                             | detail                                                                                             | au1 T cells 3-5           |
| B-5  | click in the Balans cell outside the link                               | nothing                                                                                            | P:9785-9788; au1 T cell 6 |
| B-6  | click in the Status / action cell outside the controls                  | nothing                                                                                            | au1 T cells 7-8           |
| B-7  | hover a row                                                             | row background `#f8fafc`                                                                           | P:30; au1 T row hover     |
| B-8  | 390, click the card name / sub / balance / status / empty bottom middle | detail, every time                                                                                 | P:2833; au1 C             |
| B-9  | 390, «Redaktə» on a card                                                | the edit modal, no detail                                                                          | P:10068; au1 C Redaktə    |
| B-10 | Torpaq sahibləri row / card                                             | landowner detail with «Anbar alışları / Məsrəf / Sərmayə / Verilən ödənişlər», «Sil», «Redaktə et» | au1 L                     |
| B-11 | Mühasib, row / card                                                     | detail with × and the balance link only                                                            | au1 R                     |
| B-12 | keyboard: Tab to the row                                                | n-a in the prototype (cells are not focusable; only links and buttons)                             | P:2836                    |
| B-13 | double click a cell                                                     | the detail opens once (one state flag); not run live                                               | P:9790 (code read)        |
| B-14 | failed read, no rows                                                    | n-a (no row to click); the list states are RP / R1 rows                                            | -                         |

Accessibility (app rule, not a prototype row): the name stays the focusable `button` (keyboard and screen reader open the
detail with it); the rest of the row / card is a mouse target only, so no nested interactive element is added.

## Not verified

- B-3 on the link itself (a click would start a `tel:` call in the browser) and B-13 (double click) on both sides.
- The app «Bütün bağlar» list (RP3) after the change: only the Quba list was opened today.

## Build (2026-11-19, commit ec7cd87)

Final status: O-1 .. O-12 `built` (12 of 12). Refs as planned: `PartyTable.tsx` (every text cell `onClick` +
`cursor-pointer`, the phone link `stopPropagation`; the name button keeps the keyboard path, its click bubbles),
`PartyCardList.tsx` (the card `li` is the target; «Redaktə» and the switch wrapper stop the click, the switch's confirm
too, since its portal bubbles through React). O-12 is checked with the Viewer `baxis@`: the app's Mühasib writes parties
(`src/features/registry/permissions.ts:6`, gate G-17), so it is not a read-only role here.

Tests: `src/test/registryPartyOpenAu1.test.tsx` (10). Seen red on the old components (swapped in from HEAD): B-1 .. B-4,
O-7, B-13, B-8, B-10, B-11, O-12 «Bütün bağlar» (7 failing); B-3 (the link), B-5 / B-6 (balance, status, action) and
B-9 / O-10 («Redaktə», switch) are guards that passed before. B-13 in jsdom uses two clicks without a pointerdown: a
`user.dblClick` presses on the cell under the open modal and closes it, a browser presses on the overlay (live
«T double click»: one detail).

Live `scripts/parity/s3-au/au1-app.mjs`, out `au1-app-1280.txt` / `au1-app-390.txt`: 1280 the six text cells `cursor
pointer` open the detail, balance / status / action cells `auto` open nothing, Enter on the name opens it; Torpaq
sahibləri, «Bütün bağlar» Təchizatçılar and the Viewer the same; 390 the card (`cursor pointer`) opens from the name, the
sub line, the balance, the status pill and the empty bottom; «Redaktə» opens only the edit form, the switch only its
confirm, «Ləğv et» there leaves no dialog. Not run: the `tel:` link click itself (it dials).
