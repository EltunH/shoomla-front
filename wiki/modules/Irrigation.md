---
type: module
updated: 2026-12-24
tags: [module, irrigation, lakes]
---
# Irrigation («Suvarma & Göllər»)

Own module since owner Z-25 b: hours only, no wage, material or cash; fertigation stays in [[Field Work]]. Rights: owner,
manager, operator write; agronomist and viewer read; accountant none; no irrigation without field-work read (owner
decision 7a, 2026-11-30). «Bütün bağlar» is view only (OQ-2 c).

Sources: prototype map [[Irrigation Logic]] (67 elements), inventory `docs/inventory/drafts/irrigation-ir.md` (136 rows:
113 built, 16 api-need, 7 n-a), backend `main` `cdf4568` `/v1/irrigation/*` and `/v1/lakes`, owner question Q590
(defaults built), backend request BR-81, API needs AN-315 .. AN-323.

## Backend sync (Phase BS, 2026-12-24)

Source: repo `docs/backend/sync-2026-12/b4.md`. Wins over older lines of this page where they differ.

- Adding or editing a lake follows the **Registry** level (`registry:lakes`), not Irrigation: by default Sahib, Menecer,
  Operator. Archive, restore and delete need `irrigation.VOID_LAKES` and that right; Menecer and Operator have both by default.
- A lake edit sends `parcelIds` only when a chip was changed. Before this fix every edit on the real backend could rewrite
  the served kvartals; an archived served kvartal is still lost when the chips change (request).
- `q`, lake `sources`, `parcelIds` and the names on journal rows are live (AN-315, AN-320, AN-321, AN-325). Search from 2 characters.
- Hours only, no m³ on a log and no lake level; a watering takes nothing from the lake. No period lock here.
- «Today» is the browser's day, the backend's is the orchard's time zone: a refusal near midnight has its text.
- Open requests: AN-316 .. AN-319, AN-322 .. AN-324 and who cancelled, wrote or archived ([[API Needs]]).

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
  (`sources`, `parcelIds`, live since 2026-12-24), archive with reason and restore (by `VOID_LAKES`), delete:
  interim for IQ-8 — `DELETE` first, on 422 R-33 the archive choice with the backend's `factCount` / `parcelCount`
  (AN-322); «Bütün bağlar» reads one `GET /v1/lakes` per farm (AN-323). Tests `irrigationIr3` 22.

## Deviations worth knowing

- Lake moves (fill / level / pump, P:10492-10579) are dead code in the prototype: not built (IQ-1).
- Proposed texts (not in the prototype): the 24 h / 365 day limits, the plan-not-finished refusal, the lake delete
  confirm and the parcel-count archive text.
- Restore of an archived lake asks for confirmation (owner rule), the prototype restores in one click.
- Other users' names show «—» until AN-299.

## Gate BG4 (Phase BG, 2026-12-01)

Report `docs/inventory/gates/bg4-field-work-irrigation.md` (with [[Field Work]]), closeout `950367a`, `Result: closed`;
the irrigation inventory passed round 2.

- Lake dialog (G-1): an unchanged saved lake shows the backend's volume («= 12 000 m³»), other dimensions «= — m³»
  (the figure is the backend's, AN-324, BR-81), an empty field the hint.
- «Sil / Arxiv» and «Geri qaytar» follow the `irrigation.VOID_LAKES` cell: a Menecer or Operator granted VOID gets
  them, the Sahib always (G-2, Q590 IQ-13).
- The tab, the Qrafik segment, the search and the dates are kept across navigation (`useIrrigationViewStore`); a
  reload opens Qrafik, `?tab=journal` opens Jurnal (G-4).
- Journal rows name the responsible person and the task type as written (gate BG3 G-12; AN-325 asks
  `responsibleName` / `taskTypeName` on `IrrigationJournalRowDTO`).
- Open: the irrigation alerts («… bu gün suvarma günüdür», «… suvarma gecikib», «… sonlandırdı», I-133) have no owning
  slice yet (`task_plan.md` BG-follow, pending; backend kinds `irrigation_due_today`, `irrigation_overdue`,
  `irrigation_plan_ended_by_other`).
