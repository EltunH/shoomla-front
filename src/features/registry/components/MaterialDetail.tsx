import { useTranslation } from 'react-i18next';
import { formatQuantity, formatUpTo } from '@/shared/lib/format';
import { fromMilli, prepParts } from '../materialPrep';
import { unitShort } from '../systemLabels';
import type { MaterialRow } from '../types';
import { CatalogDetailRow, CatalogRelations } from './CatalogDetailDialog';

const STATES = ['IN_FIELD', 'IN_STOCK', 'UNUSABLE'] as const;

/**
 * Detail body of a material (P:9864-9872; live L-11): «Vahid» (the unit row's short label), «Dərman / gübrə» («bəli» and
 * the prep values; PHI 0 shown, owner Q254 a), «Minimum qalıq», «Mənbə», and the orchard's records: «Partiyalar» and
 * «Vəziyyət bölgüsü» in the app's number format and the stock screen's state labels (owner Q256 a). The records are not
 * in the backend yet (BR-56): a row without them shows «—» (owner Q494 a).
 */
export function MaterialDetail({ row }: { row: MaterialRow }) {
  const { t } = useTranslation();
  const { stock } = row;
  const unit = row.unit ? unitShort(row.unit, t) : '—';
  const states = stock
    ? STATES.filter((state) => stock.states[state] > 0).map(
        (state) => `${t(`materials.stock.states.${state}.label`)} ×${String(stock.states[state])}`,
      )
    : [];
  return (
    <>
      <dl>
        <CatalogDetailRow label={t('registry.catalog.materials.columns.unit')}>
          {unit}
        </CatalogDetailRow>
        <CatalogDetailRow label={t('registry.catalog.materials.detail.prep')}>
          {row.isPreparation
            ? [t('registry.catalog.materials.detail.prepYes'), ...prepParts(row, t)].join(' · ')
            : '—'}
        </CatalogDetailRow>
        <CatalogDetailRow label={t('registry.catalog.materials.detail.minStock')}>
          {row.minQuantityMilli === null ? '—' : formatUpTo(fromMilli(row.minQuantityMilli), 2)}
        </CatalogDetailRow>
        <CatalogDetailRow label={t('registry.detail.source')}>
          {t(row.systemKey ? 'registry.catalog.source.base' : 'registry.detail.sourceKind.USER')}
        </CatalogDetailRow>
      </dl>
      <CatalogRelations
        rows={[
          {
            label: t('registry.catalog.materials.detail.batches'),
            value: !stock
              ? '—'
              : stock.batchCount > 0
                ? t('registry.catalog.materials.detail.batchCount', {
                    n: stock.batchCount,
                    qty: formatQuantity(stock.totalMilli, unit),
                  })
                : t('registry.catalog.materials.detail.batchesNone'),
          },
          {
            label: t('registry.catalog.materials.detail.states'),
            value: states.join(' · ') || '—',
          },
        ]}
      />
    </>
  );
}
