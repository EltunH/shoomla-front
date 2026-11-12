# Inventory: land - empty orchard card body (follow-up F-B12-1, with audit LND-29)

Status: draft (2026-11-12, written from the map and the B12a measurements; prototype not re-run for this draft)
Gate: docs/inventory/gates/land-empty-card.md
Scope: follow-up F-B12-1 (gate B12a R2-1, `task_plan.md`), audit `docs/AUDIT_2026-11-03.md:400` LND-29 (empty state
copy only; the rest of LND-29 stays with its own rows).
Prototype: P:496-503 (`landEmptyNewBag` card), P:16973-16974, P:16981 (terminology). Map:
`wiki/prototype/Land Orchards Logic.md` §4. App: src/features/land/components/ParcelList.tsx (empty branch),
src/shared/ui/EmptyState.tsx (shared, 5 uses), src/shared/ui/Button.tsx.

## Measured before (B12a, `scripts/parity/s3-b12/empty-card-geo.mjs proto|app 1280`)

Prototype card 984 × 246 at y 190, padding 34px 22px, border 1px dashed #cbd5e1, radius 14, margin-bottom 14; title
15px / 700 at (386, 91); description 12.5px / 400 line height 19.375px (1.55) #64748b, 420 × 39 at (282, 120); button
«İlk kvartalı yarat» 167 × 38 at (408, 173), 13.5px / 700. App card 984 × 228; description line height normal, 420 × 31;
button «Kvartal əlavə et» 147 × 32, 13px / 600. KPI row top 450 against 432 (the 18 px are these three parts).

## Elements (to confirm live before building)

| id  | element                                                                                                                                                                                        | prototype        | status  | where / why (app)                                                                                         |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- | ------- | --------------------------------------------------------------------------------------------------------- |
| I-1 | description text «Başlamaq üçün ilk kvartalı yaradın: yer və meyvə → cərgələr → seksiya → materiallar. Sonra əkmələri qeyd edib sahə işlərinə keçə bilərsiniz.» (map §4); with «Parsel»: check | P:500, P:16981   | pending | app `land.empty.text` «Başlamaq üçün ilkini yaradın: yer və meyvə → cərgələr → bölgü. …» (LND-29 COPY)    |
| I-2 | description line height 1.55 (19.375 px), max-width 420                                                                                                                                        | P:500            | pending | shared EmptyState `text-compact` line height normal; 4 other uses must be checked against their prototype |
| I-3 | button text «İlk kvartalı yarat» (plus icon 15); with «Parsel»: check                                                                                                                          | P:501, P:16981   | pending | app reuses `land.add` «Kvartal əlavə et»                                                                  |
| I-4 | button style #16a34a, white, radius 10, padding 11px 20px, 13.5px / 700, margin-top 4 (167 × 38)                                                                                               | P:501            | pending | default Button md: radius 9, padding 8px 14px, 13px / 600 (147 × 32)                                      |
| I-5 | the button opens the kvartal wizard directly, no permission pre-check (unlike the header button); which roles see it in the prototype: check live per role                                     | P:501            | pending | app shows it only when the role may create (`onCreate`)                                                   |
| I-6 | desktop: the ledger header row still shows under the empty card and KPI row (map §4 «the desktop ledger shows only its header row»); phone shows no cards                                      | P:777-781, P:496 | pending | app shows no ledger at all on an empty orchard (live yeni@ Test Bağı, B12a)                               |

## Questions for the build

- Shared `EmptyState` (5 uses): change it for all only if each use's prototype card has line height 1.55 and the same
  button; else give the land card its own description / button style.
- I-5: a role that cannot create seeing a button that opens the wizard would be a write path for a view role; if the
  prototype shows it to every role, that is an owner question (default: keep the app's role check).
