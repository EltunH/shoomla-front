import { useQuery } from '@tanstack/react-query';
import { ChevronDown, Package } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { accessOf, useCurrentUser } from '@/features/auth';
import { termVars, useTerm } from '@/features/farm-scope';
import { cn } from '@/shared/lib/cn';
import { formatQuantity } from '@/shared/lib/format';
import { ErrorState, Skeleton } from '@/shared/ui';
import { materialKeys, materialsApi } from '../api/materialsApi';
import { useParcelFieldStore } from '../store/useParcelFieldStore';
import { placeText } from '../format';
import { materialPermissions } from '../permissions';
import { FieldOrphanDialog, type FieldOrphan } from './FieldOrphanDialog';

// Row buttons (P:593-594): 36 high, 8px radius, 6px 12px, 12px / 600.
const ROW_BUTTON =
  'min-h-9 cursor-pointer rounded-lg border px-3 py-1.5 text-[12px] font-semibold disabled:cursor-not-allowed';

/**
 * Kvartal detail «Sahədəki materiallar · N qeyd» (P:584-600, P:10707-10713, audit LND-06): one row per stored record
 * of the kvartal (AN-182), «Anbara qaytar» back to the orchard's stock. Mounted by the page layer into the land detail.
 * The buttons follow the land write rule (`canWrite`: a writer inside one orchard) and the materials one; every reader
 * sees the list.
 */
export function ParcelFieldMaterials({
  farmId,
  parcelId,
  farmName,
  kvartalName,
  canWrite,
}: {
  farmId: string;
  parcelId: string;
  farmName: string;
  /** «{product} bağı · {label}» (the Maya toast, P:10260-10262). */
  kvartalName: string;
  canWrite: boolean;
}) {
  const { t, i18n } = useTranslation();
  // The move is a materials write (MATERIALS CREATE), beside the land rule of the card.
  const canMove = materialPermissions(accessOf(useCurrentUser(), farmId)).canWrite && canWrite;
  // The parcel's own orchard term, also under «Bütün bağlar» (owner Q128).
  const terms = termVars(useTerm(farmId));
  const { open, toggle } = useParcelFieldStore();
  const [moving, setMoving] = useState<{
    action: 'RETURN' | 'WRITE_OFF';
    record: FieldOrphan & { locationEn: string };
  } | null>(null);
  const query = useQuery({
    queryKey: materialKeys.parcelField(farmId, parcelId),
    queryFn: ({ signal }) => materialsApi.parcelField(parcelId, signal),
  });
  if (query.isPending) return <Skeleton className="h-10" />;
  if (query.isError) {
    return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  }
  const records = query.data;
  // Only a kvartal with field records has the block (P:584).
  if (records.length === 0) return null;

  return (
    // 13px under the block above, a 1px rule and 12px inside (P:585).
    <div data-field-materials className="-mt-px border-t border-divider pt-3">
      <button
        type="button"
        aria-expanded={open}
        onClick={toggle}
        className="flex min-h-10 w-full cursor-pointer items-center gap-2 bg-transparent text-start"
      >
        <Package aria-hidden className="size-[15px] flex-none text-brand-600" />
        <span className="flex-1 text-[13px] font-bold text-ink-2">
          {t('materials.parcelField.head', { n: records.length })}
        </span>
        <ChevronDown
          aria-hidden
          className={cn(
            'size-[15px] flex-none text-subtle transition-transform duration-150',
            open && 'rotate-180',
          )}
        />
      </button>
      {open && (
        <>
          <p className="mt-1 mb-1.5 text-[11px] leading-[1.5] text-subtle">
            {t('materials.parcelField.hint')}
          </p>
          <ul>
            {records.map((record) => (
              <li
                key={record.recordId}
                data-testid="field-record"
                className="flex flex-wrap items-center gap-[10px] border-b border-canvas py-[9px]"
              >
                <div className="min-w-[150px] flex-1">
                  <div className="text-[13px] font-semibold text-ink">{record.name}</div>
                  <div className="text-[11.5px] text-muted tnum">
                    {formatQuantity(record.quantityMilli, record.unit)} ·{' '}
                    {record.fromRow === null || record.toRow === null
                      ? t('materials.parcelField.whole', terms)
                      : t('materials.parcelField.rows', { from: record.fromRow, to: record.toRow })}
                  </div>
                </div>
                {canMove && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setMoving({ action: 'RETURN', record })}
                      className={cn(ROW_BUTTON, 'border-brand-200 bg-brand-50 text-brand-700')}
                    >
                      {t('materials.parcelField.return')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setMoving({ action: 'WRITE_OFF', record })}
                      className={cn(
                        ROW_BUTTON,
                        'border-warning-border bg-warning-tint text-warning-strong',
                      )}
                    >
                      {t('materials.parcelField.unusable')}
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      {moving && (
        <FieldOrphanDialog
          farmId={farmId}
          farmName={farmName}
          kvartalName={kvartalName}
          action={moving.action}
          source="PARCEL"
          orphan={{ ...moving.record, location: placeText(moving.record, i18n.language) }}
          onClose={() => setMoving(null)}
        />
      )}
    </div>
  );
}
