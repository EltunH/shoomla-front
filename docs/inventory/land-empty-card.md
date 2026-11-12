# Inventory: land - empty orchard card body (follow-up F-B12-1, with audit LND-29)

Status: complete (2026-11-12, gate round 1 pass, build `1a50e8d`)
Gate: docs/inventory/gates/land-empty-card.md
Scope: follow-up F-B12-1 (gate B12a R2-1, `task_plan.md`), audit `docs/AUDIT_2026-11-03.md:400` LND-29 (empty state
copy only; the rest of LND-29 stays with its own rows).
Prototype: P:496-503 (`landEmptyNewBag` card), P:777-781 (ledger header), P:8823-8836 (terminology `tt()`),
P:10603 (`kvOpen`), P:16973-16974. Map: `wiki/prototype/Land Orchards Logic.md` §4. App:
src/features/land/components/ParcelList.tsx (empty branch), ParcelTable.tsx, src/shared/ui/EmptyState.tsx (shared, 5
uses).

## Live runs before the build (owner data «Test»; app yeni@ Test Bağı)

Scripts: `scripts/parity/s3-b12/empty-proto.mjs [width]` (card, terminology toggles, role test@),
`empty-order-geo.mjs proto|app [width]` (block order, ledger header), `empty-card-geo.mjs proto|app [width]`.

| measure                  | prototype 1280                                 | app 1280 before            | prototype 390 | app 390 before |
| ------------------------ | ---------------------------------------------- | -------------------------- | ------------- | -------------- |
| card                     | 984 × 245.8 at y 190                           | 984 × 228                  | 362 × 265.1   | 362 × 244      |
| description              | 420 × 38.75, line height 19.375 (1.55)         | 420 × 31, line normal      | 316 × 58.13   | 316 × 47       |
| button                   | «İlk kvartalı yarat» 167.27 × 38 at (408, 173) | «Kvartal əlavə et» 147× 32 | 167.27 × 38   | 147 × 32       |
| KPI grid top             | 449.8                                          | 432                        | 506.1         | 485            |
| ledger under the KPI row | 984 × 38 at y 551.8, header 36 high, radius 14 | none                       | none          | none           |
| next block               | «Göllər & Suvarma» y 608                       | y 538                      | y 818         | y 797          |

Ledger header cells (prototype 1280): KVARTAL x 283 w 211, MEYVƏ · SORT 504 / 225, MÜLKIYYƏT 739 / 104, CƏRGƏ 853 / 60
(right), SAHƏ 923 / 66 (right), AĞAC 999 / 84 (right), SUVARMA 1093 / 110, empty 1213 / 20. No orchard section row
(an orchard with no kvartal is not in `scopedBagIds`).

Terminology (prototype, toggles «Parsel» / «Blok» clicked): the card still reads «Bu bağda hələ kvartal yoxdur», «…
ilk kvartalı yaradın: … → seksiya → …», «İlk kvartalı yarat»: the markup text is static, `tt()` runs only on data
(P:8833-8836).

## Elements

| id  | element                                                                                                                                                    | prototype        | status | where / why (app)                                                                                                                                                                                                                         |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I-1 | description «Başlamaq üçün ilk kvartalı yaradın: yer və meyvə → cərgələr → seksiya → materiallar. Sonra əkmələri qeyd edib sahə işlərinə keçə bilərsiniz.» | P:500            | built  | src/shared/i18n/locales/az.json:283 `land.empty.text`, static like the prototype under every term (an accusative form is never term-built in the app, az.json «Kvartalı yarat»); the title keeps the term (B12a, nominative)              |
| I-2 | description line height 1.55, max-width 420                                                                                                                | P:500            | built  | src/shared/ui/EmptyState.tsx:21 shared: P:497 is the only source of the pattern (PATTERNS.md §15); its other uses have no description (StockView, PartyList) or no prototype screen (ModulePlaceholderPage, NotFoundPage): change for all |
| I-3 | button text «İlk kvartalı yarat» (plus icon 15), static under every term                                                                                   | P:501            | built  | src/shared/i18n/locales/az.json:284 new key `land.empty.create`                                                                                                                                                                           |
| I-4 | button #16a34a, white, radius 10, padding 11px 20px, 13.5px / 700, margin-top 4 (167.27 × 38)                                                              | P:501            | built  | src/features/land/components/ParcelList.tsx:92 land card only (`className` on the shared Button; the other 4 EmptyState uses have their own buttons)                                                                                      |
| I-5 | the button opens the kvartal wizard; the prototype shows it to every role (test@ Mühasib view role: shown, wizard opens)                                   | P:501, P:10603   | built  | src/features/land/components/ParcelList.tsx:90 owner Q102 open (maps onto OQ-25, owner a for Əkmələr), default a applied: only roles that may create (`onCreate`); a view role sees the card without the button                           |
| I-6 | desktop: the ledger box with its header row only, under the KPI row, before «Göllər & Suvarma»; phone: nothing                                             | P:777-781, P:496 | built  | src/features/land/components/ParcelList.tsx:103 the empty branch renders the desktop table with no fruit group and no orchard row                                                                                                         |

## Behaviour table (input → prototype result → source; tests in src/test/landEmptyCard.test.tsx)

| id   | input / action                         | expected (prototype)                                                                        | source                           |
| ---- | -------------------------------------- | ------------------------------------------------------------------------------------------- | -------------------------------- |
| B-1  | owner opens an orchard with no kvartal | card: icon, «Bu bağda hələ kvartal yoxdur», I-1 text, «İlk kvartalı yarat»                  | P:497-502, live                  |
| B-2  | same                                   | description line height 1.55                                                                | P:500, live 19.375 px            |
| B-3  | same                                   | button radius 10, padding 11px 20px, 13.5px / 700, margin-top 4                             | P:501, live                      |
| B-4  | click «İlk kvartalı yarat»             | the kvartal wizard opens on step 1 with this orchard                                        | P:10603, live                    |
| B-5  | the orchard term is «Parsel» / «Blok»  | title follows the term in the app (B12a); description and button stay «kvartal» / «seksiya» | P:8833-8836, live                |
| B-6  | a view role opens an empty orchard     | Q102 default a: card without the button                                                     | owner Q102                       |
| B-7  | desktop, empty orchard                 | after the KPI row a ledger box with the 8 header cells only, no orchard / fruit row         | P:777-781, live                  |
| B-8  | phone, empty orchard                   | no ledger, no cards                                                                         | P:777 `desk` (P:819 `mob`), live |
| B-9  | block order on the empty orchard       | card → KPI row → ledger (desktop) → «Göllər & Suvarma»                                      | P:496, P:759, P:777              |
| B-10 | the list read fails / is loading       | unchanged: error / skeleton under the KPI row, no card                                      | app ParcelList                   |

## Gate round 1 (pass) follow-up

- G-1 q: Q102 maps onto OQ-25 (written into Q102 and I-5); Q102 stays open, default a applied.
- G-2 nit: en text and button now say «quarter», the en default term the title uses.
- G-3 nit: B-8 cites P:777 `desk` / P:819 `mob`.
- G-4 nit kept: the app puts a tenant term in nominative places (title, ledger header column 1) by its own rule
  (`wiki/modules/Orchards and Land.md:323`, owner Q65 a); the prototype keeps both static. Older code, not this slice.
