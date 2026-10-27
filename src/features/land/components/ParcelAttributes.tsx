import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { formatHectares, formatMetres, formatNumber } from '@/shared/lib/format';
import { Callout } from '@/shared/ui';
import { useLakesQuery } from '../api/useLandQueries';
import type { Parcel } from '../types';

function Attribute({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-[11px] text-subtle">{label}</dt>
      <dd className="text-body font-semibold text-ink-2 tnum">{children}</dd>
    </div>
  );
}

function useDivisionText(parcel: Parcel) {
  const { t } = useTranslation();
  const sections = parcel.sectionLengthsCm;
  if (!sections) return t('land.detail.noSections');
  const text = t('land.detail.sectionsValue', {
    count: sections.length,
    lengths: sections.map(formatMetres).join(' + '),
  });
  if (parcel.sectionGapCm === 0) return text;
  return text + t('land.detail.gapValue', { gap: formatMetres(parcel.sectionGapCm) });
}

/** Attribute grid of the kvartal card (LAND_SPEC 2.2): stored inputs and backend figures, formatted only. */
export function ParcelAttributes({ parcel }: { parcel: Parcel }) {
  const { t } = useTranslation();
  const lakes = useLakesQuery(parcel.farmId);
  const division = useDivisionText(parcel);
  const lakeName = lakes.data?.find((lake) => lake.id === parcel.lakeId)?.name;

  return (
    <div className="flex flex-col gap-[14px]">
      <dl className="grid grid-cols-1 gap-x-5 gap-y-3 sm:grid-cols-2">
        <Attribute label={t('land.detail.size')}>
          {t('land.detail.sizeValue', {
            area: formatHectares(parcel.areaM2),
            trees: formatNumber(parcel.treeCount),
            rows: formatNumber(parcel.rowCount),
          })}
        </Attribute>
        <Attribute label={t('land.detail.division')}>{division}</Attribute>
        <Attribute label={t('land.detail.spacing')}>
          {t('land.detail.spacingValue', {
            row: formatMetres(parcel.rowSpacingCm),
            tree: formatMetres(parcel.treeSpacingCm),
          })}
        </Attribute>
        <Attribute label={t('land.detail.startPoint')}>{parcel.startPoint}</Attribute>
        <Attribute label={t('land.detail.irrigation')}>
          {t(`land.irrigation.${parcel.irrigation ?? 'none'}`)}
        </Attribute>
        {lakeName && <Attribute label={t('land.detail.waterSource')}>{lakeName}</Attribute>}
      </dl>
      {parcel.materialNote && <Callout tone="warning">{parcel.materialNote}</Callout>}
      {parcel.rowGroups.length > 1 && (
        <div>
          <p className="mb-2 text-[11px] text-subtle">{t('land.detail.rowGroups')}</p>
          <ul className="flex flex-wrap gap-2">
            {parcel.rowGroups.map((group, index) => (
              <li
                key={index}
                className="rounded-chip border border-border bg-canvas px-[10px] py-1 text-label font-semibold text-ink-3 tnum"
              >
                {t('land.detail.rowGroupChip', {
                  rows: formatNumber(group.rowCount),
                  length: formatMetres(group.lengthCm),
                })}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
