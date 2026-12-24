import type { TFunction } from 'i18next';
import { relabel } from '@/features/registry';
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
 * added up; a record's part in the figure is the backend's `recordAmount`. The server's own words come in both
 * languages (`…En`, null where the text is data alone).
 */
export function recordsOf(
  shares: MayaShare[],
  names: {
    parcel: (id: string, written: string | null) => string;
    variety: (id: string) => string;
    category: (id: string) => string;
    /** The category's name as the backend keeps it: its description begins with it. */
    storedCategory?: (id: string) => string | undefined;
  },
  t: TFunction,
  isEnglish = false,
): MayaRecord[] {
  const groups = new Map<string, MayaShare[]>();
  for (const share of shares) {
    groups.set(share.recordKey, [...(groups.get(share.recordKey) ?? []), share]);
  }
  return [...groups].flatMap(([key, rows]) => {
    const [first] = rows;
    if (!first) return [];
    const { categoryId } = first;
    const description = (isEnglish ? first.descriptionEn : null) ?? first.description;
    return [
      {
        key,
        source: first.source,
        eventId: first.source === 'EVENT' ? first.eventId : null,
        workEntryId: first.workEntryId,
        carrySeasonId: first.carrySeasonId,
        businessDate: first.businessDate,
        docNo: first.docNo ?? '—',
        description:
          categoryId === null
            ? (description ?? t(`finance.maya.source.${first.source}`))
            : description === null
              ? names.category(categoryId)
              : relabel(
                  description,
                  names.storedCategory?.(categoryId),
                  names.category(categoryId),
                ),
        partyName: first.partyName ?? null,
        assignedByName: first.assignedByName,
        paidByName: first.paidByName,
        fullAmount: first.itemAmount ?? null,
        amount: first.recordAmount ?? null,
        lines: rows.map((share) => ({
          farmId: share.farmId,
          parcelId: share.parcelId,
          parcelName: share.parcelId
            ? names.parcel(share.parcelId, share.parcelName)
            : (share.parcelName ?? '—'),
          varietyId: share.varietyId,
          varietyName: share.varietyId ? names.variety(share.varietyId) : '—',
          type: lineTypeOf(share),
          sharePercent: share.sharePercent ?? null,
          amount: share.amount ?? null,
          unpriced: share.unpriced,
          crew: isEnglish ? share.crewEn : share.crew,
          materialText: share.materialText,
        })),
      },
    ];
  });
}
