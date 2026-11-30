---
type: module
updated: 2026-12-01
tags: [module, irrigation, lakes]
---
# Irrigation («Suvarma & Göllər»)

Own module since owner Z-25 b: hours only, no wage, material or cash; fertigation stays in [[Field Work]]. Rights: owner,
manager, operator write; agronomist and viewer read; accountant none; no irrigation without field-work read (owner
decision 7a, 2026-11-30). «Bütün bağlar» is view only (OQ-2 c).

Sources: prototype map [[Irrigation Logic]] (67 elements), inventory `docs/inventory/drafts/irrigation-ir.md` (136 rows:
113 built, 16 api-need, 7 n-a), backend `main` `cdf4568` `/v1/irrigation/*` and `/v1/lakes`, owner question Q590
(defaults built), backend request BR-81, API needs AN-315 .. AN-323.

## Built (2026-12-01)

- IR1 `da9f65e`: route `/irrigation`, page head and tabs; **Jurnal**: filters (dates, product, kvartal, lake; text
  search sent as `q`, `pending` AN-315), LOG and WORK rows (cancelled struck through), year line and filtered line from
  `/journal/summary`, paging, «Suvarma yaz» (`POST /logs` with `clientUuid`, day ≤ today, hours ≤ 24 h, lake and
  responsible optional, same-day warning), «Ləğv» with reason 3 .. 200. Land detail «Bu sezon su» reads
  `/irrigation/parcels/{id}/season-water` and links to the journal. Tests `irrigationIr1` 30.
- IR2 `9da760b`: **Qrafik**: schedules with states FUTURE / WAIT / DUE / DONE / EXPIRED / ENDED, «Suvarıldı» opens the log
  dialog with the kvartal fixed, «Yeni qrafik» (five form errors in prototype order; every ≤ 365 days, hours ≤ 24),
  «Sonlandır» with a reason, «Qrafiki sil» (finished only), «Təkrarla». Order and counts are the backend's (AN-316);
  the day preview shows «—» until AN-317. Tests `irrigationIr2` 22.
- IR3 `925ba2f`: **Göllər**: cards (volume or dimensions, sources, served kvartals, year hours), new / edit dialog
  (`sources`, `parcelIds` sent `pending` AN-320 / AN-321), archive with reason and restore (owner only), delete:
  interim for IQ-8 — `DELETE` first, on 422 R-33 the archive choice with the backend's `factCount` / `parcelCount`
  (AN-322); «Bütün bağlar» reads one `GET /v1/lakes` per farm (AN-323). Tests `irrigationIr3` 22.

## Deviations worth knowing

- Lake moves (fill / level / pump, P:10492-10579) are dead code in the prototype: not built (IQ-1).
- Proposed texts (not in the prototype): the 24 h / 365 day limits, the plan-not-finished refusal, the lake delete
  confirm and the parcel-count archive text.
- Restore of an archived lake asks for confirmation (owner rule), the prototype restores in one click.
- Other users' names show «—» until AN-299.

No parity gate yet: the module joins the BW group gate.
