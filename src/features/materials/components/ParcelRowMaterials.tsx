import { useQuery } from '@tanstack/react-query';
import { Dot, StickyNote } from 'lucide-react';
import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { accessOf, canSee, useCurrentUser } from '@/features/auth';
import { termVars, useAccess, useTerm } from '@/features/farm-scope';
import { MODULE_PATHS } from '@/shared/config/routes';
import { cn } from '@/shared/lib/cn';
import { formatNumber, formatOneDecimal, formatQuantity } from '@/shared/lib/format';
import { ErrorState, InfoTip, Skeleton } from '@/shared/ui';
import { materialKeys, materialsApi } from '../api/materialsApi';
import { placeText } from '../format';
import { materialPermissions } from '../permissions';
import { FieldOrphanDialog, type FieldOrphan } from './FieldOrphanDialog';

// The kvartal card's buttons (P:745-746 = P:593-594): 36 high, 8px radius, 6px 12px, 12px / 600.
const ROW_BUTTON =
  'min-h-9 cursor-pointer rounded-lg border px-3 py-1.5 text-[12px] font-semibold disabled:cursor-not-allowed';

/** The backend's rounded share (whole, or one decimal under 100) as the prototype prints it, with the app's comma. */
const formatShare = (milli: number) =>
  milli % 1000 === 0 ? formatNumber(milli / 1000) : formatOneDecimal(Math.round(milli / 100));

/**
 * Row card «MATERİALLAR — cərgənin payı, kvartal qeydlərindən» (P:728-753, map Land Row Detail Logic §5): the row share
 * of each field record of the kvartal from AN-189; «Anbara qaytar» / «Yararsız» move the WHOLE record (P:10807) through
 * the kvartal card's dialogs. Mounted by the page layer into the land row card; `canWrite` is the land write rule.
 */
export function ParcelRowMaterials({
  farmId,
  parcelId,
  row,
  farmName,
  kvartalName,
  canWrite,
}: {
  farmId: string;
  parcelId: string;
  row: number;
  farmName: string;
  /** «{product} bağı · {label}» (the Maya toast, P:10260-10262). */
  kvartalName: string;
  canWrite: boolean;
}) {
  const { t, i18n } = useTranslation();
  // The move is a materials write (MATERIALS CREATE), beside the land rule of the card.
  const canMove = materialPermissions(accessOf(useCurrentUser(), farmId)).canWrite && canWrite;
  const access = useAccess();
  // The parcel's own orchard term, also under «Bütün bağlar» (owner Q128).
  const terms = termVars(useTerm(farmId));
  const [moving, setMoving] = useState<{
    action: 'RETURN' | 'WRITE_OFF';
    record: FieldOrphan & { locationEn: string };
  } | null>(null);
  const query = useQuery({
    queryKey: materialKeys.parcelRow(farmId, parcelId, row),
    queryFn: ({ signal }) => materialsApi.parcelRow(parcelId, row, signal),
  });
  const link = t('materials.rowShare.link');

  return (
    <div data-testid="row-materials">
      <p className="mb-[5px] flex items-center gap-1.5 text-caption font-bold tracking-[.03em] text-subtle">
        <span>{t('materials.rowShare.caption').toLocaleUpperCase('az')}</span>
        {/* LT (owner 2026-12-20): the share rule and its «Sahə işləri» link sit in the «i» (the caption tail went). */}
        {query.isSuccess && query.data.length > 0 && (
          <InfoTip>
            <span data-testid="row-materials-info">
              {t('materials.rowShare.info', terms)}{' '}
              {/* A link only for a role with «Sahə işləri» (as owner Q115 b); the prototype links for every role. */}
              {canSee(access, 'fieldWork') ? (
                <Link to={MODULE_PATHS.fieldWork} className="font-bold text-info underline">
                  {link}
                </Link>
              ) : (
                link
              )}
              .
            </span>
          </InfoTip>
        )}
      </p>
      {query.isPending && <Skeleton className="h-10" />}
      {query.isError && <ErrorState error={query.error} onRetry={() => void query.refetch()} />}
      {query.isSuccess && query.data.length === 0 && (
        <p
          data-testid="row-materials-empty"
          className="pt-1.5 pb-0.5 text-label leading-[1.6] text-muted"
        >
          <Trans
            i18nKey="materials.rowShare.none"
            values={terms}
            components={{ b: <b className="font-semibold text-muted" /> }}
          />
        </p>
      )}
      {query.isSuccess && query.data.length > 0 && (
        <>
          {query.data.map((record) => (
            <div
              key={record.recordId}
              data-testid="row-material"
              className="border-b border-canvas py-[9px]"
            >
              <div className="flex items-center gap-3">
                <Dot aria-hidden className="size-3.5 flex-none text-brand-600" />
                <span className="flex-1 text-[13px] font-medium text-ink-2">
                  {record.name}
                </span>{' '}
                <span className="text-[13px] font-semibold text-ink tnum">
                  {record.approximate && '≈ '}
                  {formatShare(record.shareMilli)} {record.unit}
                </span>{' '}
                <span className="w-[132px] flex-none text-end text-[11.5px] text-subtle tnum">
                  {record.fromRow === null || record.toRow === null
                    ? t('materials.rowShare.whole', {
                        ...terms,
                        qty: formatQuantity(record.quantityMilli, record.unit),
                      })
                    : t('materials.rowShare.range', {
                        from: record.fromRow,
                        to: record.toRow,
                        qty: formatQuantity(record.quantityMilli, record.unit),
                      })}
                </span>
              </div>{' '}
              {record.note && (
                <div className="mt-[3px] flex items-start gap-1.5 ps-[26px]">
                  <StickyNote
                    aria-hidden
                    className="mt-px size-[11px] flex-none text-warning-accent"
                  />{' '}
                  <span className="text-[11px] leading-[1.4] text-warning-strong">
                    {record.note}
                  </span>
                </div>
              )}{' '}
              {canMove && (
                <div className="mt-1.5 flex flex-wrap gap-2 ps-[26px]">
                  <button
                    type="button"
                    onClick={() => setMoving({ action: 'RETURN', record })}
                    className={cn(ROW_BUTTON, 'border-brand-200 bg-brand-50 text-brand-700')}
                  >
                    {t('materials.parcelField.return')}
                  </button>{' '}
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
            </div>
          ))}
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
