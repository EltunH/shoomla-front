# Inventory: finance - Kassa «+ İlkin qalıq» (S3 B1, audit F-1)

Status: draft (moves to `docs/inventory/` with its gate)
Prototype: P:2115, P:2134 (buttons), P:3325-3368 (modal markup), P:15889-15915 (logic)
Map: `wiki/prototype/Finance Kassa Logic.md` §7. Live: `scripts/parity/s3-b1/proto.mjs`, `styles.mjs` (owner data
`agri-data-2026-11-03.json`, 1280, 2026-11-09). API: AN-167 (inferred paths), mocked in this slice.

Scope: the party opening balance from before the system: the header buttons on «Alacaq — kənar» and «Verəcək —
kənar», the modal (form, list, cancel), and its effect on the party balance (backend; the mock adds it to the party
ledger like the seed openings). Not here: the party detail modal lines (already read from the balance items) and
Registry (reads the same balance).

## Behaviour table (prototype, measured live)

| id   | input / action                          | prototype result                                                                                                                                                                                                        | source                         |
| ---- | --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| I-1  | Alacaq header                           | «+ İlkin qalıq» before the total; 88 × 32, 12px / 600 `#334155`, white, border `#e2e8f0`, radius 8, padding 6px 10px, title «Sistemdən əvvəlki borc — kassaya düşmür»                                                   | P:2115, live S-1               |
| I-2  | Verəcək header                          | the same button                                                                                                                                                                                                         | P:2134, live B1-1              |
| I-3  | role / scope                            | shown only with write permission, a money role and one orchard (`obCan`); otherwise absent                                                                                                                              | P:15891, map §7                |
| I-4  | click (Alacaq / Verəcək)                | modal opens with «Bizə borcludur» / «Biz borcluyuq», date today, nothing else filled                                                                                                                                    | P:15892, live B1-2             |
| I-5  | modal frame                             | card 520 wide (stays 520 from 960 px), radius 16, padding 20 20 18; title «İlkin borc qalığı — {farm}» 16px / 700; text 12px `#64748b` line 18; × 44 × 44 `#f1f5f9` radius 10                                           | P:3325-3330, live S-2          |
| I-6  | Escape / outside click                  | nothing (stays open)                                                                                                                                                                                                    | live B1-12                     |
| I-7  | «İstiqamət» toggle                      | two 40 px buttons, gap 8, 13px / 600, on `#16a34a` white, off white `#334155` border `#e2e8f0`; a switch clears the party                                                                                               | P:3333-3337, live S-3, B1-6    |
| I-8  | party select                            | label «Müştəri *» (in) / «Təchizatçı / torpaq sahibi *» (out); «— seçin» then the farm's customers (in) or suppliers and landowners (out); 44 px, radius 9, 14px                                                        | P:3338-3343, live B1-3, B1-5   |
| I-9  | «Məbləğ (₼) *»                          | text, decimal keypad, placeholder «məs. 1 250,50»; «1 250,50», «1250.5» valid; «12,345» saves 12,35 ₼; empty, 0, −5, «abc» → amount error                                                                               | P:3344-3346, live B1-7         |
| I-10 | «Tarix *»                               | date, default today, max today; amount and date side by side (2 columns, gap 12)                                                                                                                                        | P:3347-3349, live B1-8, S-6    |
| I-11 | «Qeyd»                                  | text, placeholder «məs. 2025 payız satışından qalıq», full row                                                                                                                                                          | P:3350-3351                    |
| I-12 | error line (live, from open)            | first match, 12px `#b45309`: «Tərəfi seçin» → «Məbləğ 0-dan böyük olmalıdır» → «Tarixi yazın» → «Tarix gələcəkdə ola bilməz» → duplicate → «Bu tarix bağlı dövrdədir»                                                   | P:15896-15903, live B1-4, B1-7 |
| I-13 | duplicate                               | one active opening per farm + direction + party: «Bu tərəfin ilkin qalığı artıq var ({amount}) — əvvəl onu ləğv edin»                                                                                                   | P:15901, live B1-10            |
| I-14 | «Yaz» / «Bağla»                         | 44 px, radius 9, 14px / 600; «Yaz» `#cbd5e1` not-allowed while any error, green `#16a34a` when none; «Bağla» outline closes                                                                                             | P:3352-3354, live S-6          |
| I-15 | save                                    | toast «İlkin qalıq yazıldı — yalnız tərəfin balansına»; the modal stays; party, amount and note cleared, direction and date kept; the list shows the row                                                                | P:15904-15908, live B1-9       |
| I-16 | list                                    | «BU BAĞIN İLKİN QALIQLARI» 11px / 700 `#94a3b8`, newest first; row party, sub «{bizə borcludur · biz borcluyuq} · {dd.mm.yyyy}[ · note][ · ləğv edilib — {reason}]» 11.5px `#64748b`, amount 13px / 700                 | P:3356-3364, live S-7, B1-11   |
| I-17 | row «Ləğv» (active only)                | 36 px, 12px / 600 `#b91c1c`, border `#fecaca`, radius 8; opens the cancel view in place of the form                                                                                                                     | P:3362, live S-7               |
| I-18 | cancel view                             | «Ləğv: {party} · {amount}» 13px / 600; amber box «Bu qalığa artıq ödəniş yazılıbsa, ləğvdən sonra həmin ödəniş tərəfin avansı kimi qalır.»; «Səbəb (məcburi, ən azı 3 hərf)»; «Geri» / «Ləğv et» (grey until 3 letters) | P:3365-3368, live S-8, B1-11   |
| I-19 | cancel save                             | toast «İlkin qalıq ləğv edildi»; row gets «· ləğv edilib — {reason}» and no «Ləğv»; back to the form                                                                                                                    | P:15910-15914, live B1-11      |
| I-20 | balance                                 | an active opening adds to the party's balance (in +, out −): Alacaq / Verəcək rows, totals, party detail, Registry; a cancelled one does not                                                                            | map §7, P:8296-8303            |
| I-21 | request buttons (owner rule 2026-11-09) | «Yaz» and «Ləğv et» disabled with a spinner while sending; one request on a double click; the modal cannot be left meanwhile                                                                                            | owner rule S4, Q74 a           |

App decisions (not prototype): the party picker lists active parties only (R-25, as every app picker); the lock date
check reads the farm lock date the app already has; duplicate and lock are also refused by the backend (422 / 423).

## Status

Built 2026-11-09. Code: `src/features/finance/components/OpeningBalanceDialog.tsx` (dialog, `OpeningBalanceButton`),
headers `ReceivablesSection.tsx`, `PayablesSection.tsx`; API `financeApi.openingBalances / createOpeningBalance /
cancelOpeningBalance` (AN-167); mock `src/mocks/handlers/finance.ts` (opening-balances handlers), ledger
`src/mocks/finance.ts` (`activeOpenings`, `partyItems` sums every opening). Tests `src/test/financeOpening.test.tsx`
(13, seen red first). Own live run: `scripts/parity/s3-b1/app.mjs` against `styles.mjs` at 1280 and 390.

| id          | status | note                                                                                                                                                     |
| ----------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I-1 .. I-19 | built  | measured equal at 1280 / 390 (button 88 × 32, at 390 it wraps to 50 × 59 like the prototype)                                                             |
| I-20        | built  | Alacaq / Verəcək rows and totals, party detail (mock ledger); Registry list balance: api-need AN-2 / AN-167 (the registry mock keeps its fixture figure) |
| I-21        | built  | `useInFlight` on «Yaz» and «Ləğv et»; ×, «Bağla», «Geri» and row «Ləğv» locked meanwhile                                                                 |

Open nits (own run): the card is 508 px high against 524 (the prototype's bottom padding is 18, the app card
variant pads 20 and spaces its parts 14); the required star is red in the app (`Field`), the prototype's colour was
not measured.
