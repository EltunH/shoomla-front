import type { TFunction } from 'i18next';
import type { MayaLineType, MayaRecord, MayaShare } from './types';

/** openapi `MayaBasis` → the line type of the chips and the rule (P:12382-12386). */
const BASIS_TYPE = { VARIETY: 'TARGETED', PARCEL: 'SHARED', FARM: 'FARM' } as const;
/** openapi `MayaSource` other than a financial event → its line type. */
const SOURCE_TYPE = {
  MATERIAL: 'MATERIAL',
  FUEL: 'FUEL',
  TARA: 'PACKAGING',
  CARRY_IN: 'CARRY_IN',
  CARRY_OUT: 'CARRY_OUT',
} as const;
const lineTypeOf = (share: MayaShare): MayaLineType =>
  share.overNorm
    ? 'OVER_NORM'
    : share.source === 'EVENT'
      ? BASIS_TYPE[share.basis]
      : SOURCE_TYPE[share.source];

/**
 * The shares of the page grouped by record in the browser (owner Q566 re-decided b), newest first as sent: nothing is
 * added up; a record's part in the figure is its one share, or the backend's `recordAmount` (pending BR-64).
 */
export function recordsOf(
  shares: MayaShare[],
  names: {
    parcel: (id: string, written?: string) => string;
    variety: (id: string) => string;
    category: (id: string) => string;
  },
  t: TFunction,
): MayaRecord[] {
  const groups = new Map<string, MayaShare[]>();
  for (const share of shares) {
    const key =
      share.recordKey ??
      share.eventId ??
      `${share.source}|${share.docNo ?? ''}|${share.businessDate}`;
    groups.set(key, [...(groups.get(key) ?? []), share]);
  }
  return [...groups].flatMap(([key, rows]) => {
    const [first] = rows;
    if (!first) return [];
    return [
      {
        key,
        source: first.source,
        eventId: first.source === 'EVENT' ? first.eventId : null,
        workEntryId: first.workEntryId,
        carrySeasonId: first.carrySeasonId ?? null,
        businessDate: first.businessDate,
        docNo: first.docNo ?? '—',
        description:
          first.description ??
          (first.categoryId
            ? names.category(first.categoryId)
            : t(`finance.maya.source.${first.source}`)),
        partyName: first.partyName ?? null,
        assignedByName: first.assignedByName ?? null,
        paidByName: first.paidByName ?? null,
        fullAmount: first.itemAmount,
        amount: rows.length === 1 ? first.amount : (first.recordAmount ?? null),
        lines: rows.map((share) => ({
          farmId: share.farmId ?? null,
          parcelId: share.parcelId ?? null,
          parcelName: share.parcelId
            ? names.parcel(share.parcelId, share.parcelName)
            : (share.parcelName ?? '—'),
          varietyId: share.varietyId ?? null,
          varietyName: share.varietyId ? names.variety(share.varietyId) : '—',
          type: lineTypeOf(share),
          sharePercent: share.sharePercent ?? null,
          amount: share.amount,
          crew: share.crew ?? [],
          materialText: share.materialText ?? null,
        })),
      },
    ];
  });
}
