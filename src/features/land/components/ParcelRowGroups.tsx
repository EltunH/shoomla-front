import { Rows3 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useTerm } from '@/features/farm-scope';
import { formatMetres, formatNumber, formatOrdinalAz } from '@/shared/lib/format';
import { Card, ErrorState, ListSkeleton } from '@/shared/ui';
import { useParcelRowsQuery } from '../api/useLandQueries';
import type { Parcel, ParcelRowGroup } from '../types';

function GroupRow({ group, farmId }: { group: ParcelRowGroup; farmId: string }) {
  const { t } = useTranslation();
  const { level3 } = useTerm(farmId);
  const term = level3.toLocaleLowerCase('az');
  const range =
    group.fromRow === group.toRow
      ? t('land.rows.single', { from: group.fromRow })
      : t('land.rows.range', { from: group.fromRow, to: group.toRow });
  const trees = formatNumber(group.treesPerRow);
  return (
    <li className="border-t border-divider py-3 first:border-t-0 first:pt-0">
      <p className="flex flex-wrap items-baseline gap-x-3 text-body tnum">
        <span className="font-semibold text-ink">{range}</span>
        <span className="text-muted">
          {t('land.rows.length', { length: formatMetres(group.lengthCm) })}
        </span>
        <span className="text-muted">
          {group.recorded ? t('land.rows.trees', { trees }) : t('land.rows.estimated', { trees })}
        </span>
      </p>
      {group.sections.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-2">
          {group.sections.map((section) => (
            <li
              key={section.index}
              className="rounded-chip bg-canvas px-[10px] py-1 text-label text-ink-3 tnum"
            >
              {t('land.rows.section', {
                ordinal: formatOrdinalAz(section.index),
                n: section.index,
                term,
                length: formatMetres(section.lengthCm),
                trees: formatNumber(section.trees),
              })}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

/**
 * «Cərgələr» card at row-group level from GET /rows (LAND_SPEC 2.3, iteration 1). The per-row variety list needs
 * a plantings overlay the backend does not return yet (L-28, docs/API_NEEDS.md AN-19).
 */
export function ParcelRowGroups({ parcel }: { parcel: Parcel }) {
  const { t } = useTranslation();
  const rows = useParcelRowsQuery(parcel.farmId, parcel.id);

  return (
    // Desktop: spans two grid rows and stretches to the attribute card + 18px; the list scrolls inside
    // (prototype grid-area 1/2/span 2 with an absolutely inset 18px body).
    // min-h-72 keeps a usable list when the attribute card next to it is short.
    <Card className="md:relative md:row-span-2 md:min-h-72 md:self-stretch">
      <div className="flex flex-col p-[18px] md:absolute md:inset-0">
        <div className="mb-1 flex items-center gap-2">
          <h2 className="flex items-center gap-2 text-input font-semibold text-ink">
            <Rows3 aria-hidden className="size-4 text-brand-600" />
            {t('land.rows.title')}
          </h2>
          <span className="ms-auto text-end text-[11px] font-semibold text-subtle tnum">
            {t('land.rows.caption', { startPoint: parcel.startPoint })}
          </span>
        </div>
        <p className="mb-3 text-badge text-subtle">{t('land.rows.sortNote')}</p>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {rows.isPending && <ListSkeleton rows={3} />}
          {rows.isError && <ErrorState error={rows.error} onRetry={() => void rows.refetch()} />}
          {rows.isSuccess && (
            <ul>
              {rows.data.map((group) => (
                <GroupRow key={group.fromRow} group={group} farmId={parcel.farmId} />
              ))}
            </ul>
          )}
        </div>
      </div>
    </Card>
  );
}
