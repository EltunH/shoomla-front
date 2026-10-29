import { ClipboardCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isDecimal, MILLI, toScaled } from '@/features/field-work';
import { errorMessageKey, isApiError } from '@/shared/api';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { cn } from '@/shared/lib/cn';
import { Button, Field, Input, Modal, toast } from '@/shared/ui';
import { useStocktakeMutation } from '../api/useMaterialsMutations';
import { useStocktakePreviewQuery } from '../api/useMaterialsQueries';
import { rawQuantity } from '../format';
import type { StockRow, StocktakeDirection, StocktakePreviewRequest } from '../types';

type StocktakeDialogProps = {
  farmId: string;
  /** The stock row as last read: «Sistemdə» and the `systemMilli` sent; a 409 re-read updates it. */
  material: StockRow;
  onClose: () => void;
};

/** Reason length the backend requires on a differing line (PMt:45, P:14656). */
const MIN_REASON = 3;

/** Difference box per preview answer (P:14660-14662). */
const DIFF_CLASSES: Record<StocktakeDirection, string> = {
  EQUAL: 'bg-brand-50 text-brand-600',
  SHORTAGE: 'bg-danger-tint text-danger',
  SURPLUS: 'bg-selected text-info',
};
const DIFF_KEYS = {
  EQUAL: 'materials.stocktake.equal',
  SHORTAGE: 'materials.stocktake.shortage',
  SURPLUS: 'materials.stocktake.surplus',
} as const;
const SAVED_KEYS = {
  EQUAL: 'materials.stocktake.savedEqual',
  SHORTAGE: 'materials.stocktake.savedShortage',
  SURPLUS: 'materials.stocktake.savedSurplus',
} as const;

/**
 * F2 «{material} — sayım» (MATERIALS_SPEC 3.2, P:6079-6110, logic P:14650-14686): one material of the «Anbarda» group
 * counted against the system stock. The difference text comes from `POST /v1/stocktakes/preview` (AN-85); whether the
 * reason is asked is an equality check of the typed count with the shown stock (owner Q43 a), not a figure.
 */
export function StocktakeDialog({ farmId, material, onClose }: StocktakeDialogProps) {
  const { t } = useTranslation();
  const save = useStocktakeMutation(farmId);
  const [count, setCount] = useState('');
  const [reason, setReason] = useState('');
  const systemMilli = material.inStockMilli;
  const countedMilli = isDecimal(count) ? toScaled(count, MILLI) : null;
  const differs = countedMilli !== null && countedMilli !== systemMilli;
  const isReasonOk = !differs || reason.trim().length >= MIN_REASON;

  const requestJson = JSON.stringify(
    countedMilli === null
      ? null
      : { farmId, lines: [{ materialId: material.materialId, countedMilli }] },
  );
  const debouncedJson = useDebouncedValue(requestJson, 300);
  const preview = useStocktakePreviewQuery(
    useMemo(() => JSON.parse(debouncedJson) as StocktakePreviewRequest | null, [debouncedJson]),
  );
  // Fresh = the answer to this count against the stock as now read: a refetch after a 409 re-read is not fresh yet.
  const isFresh =
    debouncedJson === requestJson && !preview.isPlaceholderData && !preview.isFetching;
  const line = countedMilli !== null && isFresh ? preview.data?.lines[0] : undefined;
  const previewError = countedMilli !== null && isFresh && preview.isError ? preview.error : null;
  // Save waits for the backend's answer to the typed count, like the purchase drawer; grey until complete (P:14666).
  const canSave = line !== undefined && isReasonOk && !save.isPending;

  const submit = () => {
    if (!canSave || countedMilli === null) return;
    save.mutate(
      [
        {
          materialId: material.materialId,
          countedMilli,
          systemMilli,
          ...(differs ? { reason: reason.trim() } : {}),
        },
      ],
      {
        onSuccess: (stocktake) => {
          toast.success(t(SAVED_KEYS[stocktake.lines[0]?.direction ?? 'EQUAL']));
          onClose();
        },
        onError: (error) => {
          // 409: the stock moved since it was read; the mutation re-reads it and «Sistemdə» shows the new figure.
          if (isApiError(error) && error.code === 'STALE_UPDATE') {
            toast.error(t('materials.stocktake.stale'));
            return;
          }
          if (isApiError(error) && error.field === 'reason') {
            toast.error(t('materials.stocktake.reasonShort'));
            return;
          }
          toast.error(t(errorMessageKey(error)));
        },
      },
    );
  };

  const diffText = () => {
    if (countedMilli === null) return t('materials.stocktake.enterCount');
    if (previewError) return t(errorMessageKey(previewError));
    if (!line) return '—';
    return t(DIFF_KEYS[line.direction], {
      qty: rawQuantity(line.differenceMilli, material.unit),
    });
  };

  return (
    <Modal
      open
      onOpenChange={(open) => !open && !save.isPending && onClose()}
      // The prototype card has ≥ 5 children, so its `:has(> *:nth-child(5))` rule widens it to 880px (P:59).
      width="wide"
      variant="confirm"
      title={t('materials.stocktake.title', { name: material.materialName })}
      icon={
        <span className="flex size-[38px] shrink-0 items-center justify-center rounded-[10px] bg-brand-100">
          <ClipboardCheck aria-hidden className="size-[18px] text-brand-600" />
        </span>
      }
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={onClose} disabled={save.isPending}>
            {t('materials.stocktake.cancel')}
          </Button>
          <Button size="lg" onClick={submit} disabled={!canSave} aria-busy={save.isPending}>
            {t('common.actions.save')}
          </Button>
        </>
      }
    >
      <p className="-mt-2 mb-[14px] text-compact text-muted">
        {t('materials.stocktake.subtitle', {
          state: t('materials.stock.states.IN_STOCK.label'),
        })}
      </p>
      <div className="mb-3 grid grid-cols-2 gap-3">
        <div>
          <span className="mb-1.5 block text-label font-semibold text-ink-2">
            {t('materials.stocktake.system')}
          </span>
          <div className="tnum rounded-[9px] border border-border bg-canvas px-3 py-[10px] text-input font-bold text-ink">
            {rawQuantity(systemMilli, material.unit)}
          </div>
        </div>
        <Field label={t('materials.stocktake.counted')} required size="compact">
          {(control) => (
            // Text with a decimal keyboard, not type=number: a number input drops «1,2» (the app's decimal comma).
            <Input
              {...control}
              type="text"
              inputMode="decimal"
              className="tnum px-3 py-[10px] text-input"
              placeholder={t('materials.stocktake.countedPlaceholder')}
              value={count}
              onChange={(event) => setCount(event.target.value)}
            />
          )}
        </Field>
      </div>
      <div
        aria-live="polite"
        className={cn(
          'mb-3 rounded-[9px] px-3 py-[10px] text-compact font-semibold',
          line
            ? DIFF_CLASSES[line.direction]
            : previewError
              ? DIFF_CLASSES.SHORTAGE
              : 'bg-canvas text-subtle',
        )}
      >
        {diffText()}
      </div>
      {differs && (
        <div className="mb-2">
          <Field label={t('materials.stocktake.reason')} required size="compact">
            {(control) => (
              <Input
                {...control}
                className="px-3 py-[10px]"
                placeholder={t('materials.stocktake.reasonPlaceholder')}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
              />
            )}
          </Field>
        </div>
      )}
      {/* The prototype note sits 16px above the buttons (P:6104), the confirm card leaves 20. */}
      <p className="-mb-1 text-badge leading-normal text-subtle">{t('materials.stocktake.note')}</p>
    </Modal>
  );
}
