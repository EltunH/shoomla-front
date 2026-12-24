import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { fromScaled, toScaled, QEPIK_PER_MANAT, QUANTITY_MAX } from '@/features/field-work';
import { errorMessageKey } from '@/shared/api';
import { isFreshAnswer, useDebouncedBody } from '@/shared/hooks/useDebouncedBody';
import { cn } from '@/shared/lib/cn';
import { useInFlight } from '@/shared/lib/useInFlight';
import { formatMoney, formatPerKg } from '@/shared/lib/format';
import { ConfirmDialog, LoadingLabel, toast } from '@/shared/ui';
import { useSaveMayaForecastMutation } from '../api/useFinanceMutations';
import { useMayaForecastPreviewQuery } from '../api/useFinanceQueries';
import { isMoney, isOverAmount } from '../schemas';
import type { MayaParcel } from '../types';

const GRAM_PER_TON = 1_000_000;
/** Tons down to the gram the API keeps. */
const TONS = /^\d+([.,]\d{1,6})?$/;
const INPUT =
  'min-h-9 rounded-lg border border-forecast-border bg-surface text-end text-compact text-ink tnum outline-none disabled:bg-canvas disabled:text-subtle aria-invalid:border-danger';
const CELL = 'flex flex-col items-end px-[10px] py-1.5 text-end tnum';

/** Unsaved text of the two fields; null is «as saved». */
export type ForecastDraft = { tons: string | null; price: string | null };
const NO_DRAFT: ForecastDraft = { tons: null, price: null };

/**
 * Forecast columns of a kvartal row (D-12, P:1601-1610, logic P:12044-12069): expected tons × price, typed by hand. The
 * figures are the backend's: saved ones from `GET /v1/finance/maya/forecast`, unsaved ones from the preview (AN-125).
 * Facts stay untouched. Only the figure that was changed is sent: the backend keeps one left out, so a price this reader
 * may not see is never overwritten. Emptying a saved forecast deletes it, so it asks first (owner rule 2026-10-29).
 */
export function ForecastCells({
  parcel,
  canWrite,
  draft = NO_DRAFT,
  onDraft,
}: {
  parcel: MayaParcel;
  canWrite: boolean;
  draft: ForecastDraft | undefined;
  onDraft: (draft: ForecastDraft) => void;
}) {
  const { t } = useTranslation();
  const save = useSaveMayaForecastMutation();
  const saved = parcel.forecast;
  const savedTons = saved ? fromScaled(saved.expectedGram, GRAM_PER_TON) : '';
  const savedPrice = saved?.price ? fromScaled(saved.price, QEPIK_PER_MANAT) : '';
  const [isClearing, setIsClearing] = useState(false);
  const tons = (draft.tons ?? savedTons).trim();
  const price = (draft.price ?? savedPrice).trim();
  const isTonsBad =
    tons !== '' && (!TONS.test(tons) || toScaled(tons, GRAM_PER_TON) > QUANTITY_MAX);
  const isPriceBad = price !== '' && (!isMoney(price) || isOverAmount(price));
  const expectedGram = tons && !isTonsBad ? toScaled(tons, GRAM_PER_TON) : 0;
  // A zero price is no price (P:12052): the tons still save and the cell asks for one.
  const priceQepik = (price && !isPriceBad && toScaled(price, QEPIK_PER_MANAT)) || null;
  const isPriceHidden = saved?.isPriceHidden === true;
  // An empty or zero field over a hidden price is «not touched», not «no price».
  const isPriceChanged = price !== savedPrice && !(isPriceHidden && priceQepik === null);
  const isDirty = tons !== savedTons || isPriceChanged;

  const { debounced, isCurrent } = useDebouncedBody({
    farmId: parcel.farmId,
    seasonId: parcel.seasonId,
    parcelId: parcel.parcelId,
    expectedGram,
    price: priceQepik,
  });
  const preview = useMayaForecastPreviewQuery(debounced, isDirty && debounced.expectedGram > 0);
  const figures = isDirty ? (isFreshAnswer(preview, isCurrent) ? preview.data : null) : saved;

  const reset = () => {
    onDraft(NO_DRAFT);
    setIsClearing(false);
  };
  // One save at a time (owner rule 2026-11-09); the clear runs through ConfirmDialog's own guard.
  const inFlight = useInFlight();
  const busy = inFlight.pending || save.isPending;
  // openapi `PutForecastRequestDTO`: a figure left out stays as stored; null tons clear the forecast with its price.
  const target = { farmId: parcel.farmId, seasonId: parcel.seasonId, parcelId: parcel.parcelId };
  const write = () =>
    save.mutateAsync(
      expectedGram > 0
        ? {
            ...target,
            ...(tons !== savedTons ? { expectedGram } : {}),
            ...(isPriceChanged ? { expectedPrice: priceQepik } : {}),
          }
        : { ...target, expectedGram: null },
      {
        onSuccess: () => {
          toast.success(t('finance.maya.fc.saved'));
          reset();
        },
        onError: (error) => toast.error(t(errorMessageKey(error))),
      },
    );
  const submit = () => {
    if (isTonsBad || isPriceBad) return;
    if (expectedGram > 0) return write();
    else if (saved) setIsClearing(true);
    else reset();
  };

  const margin = figures?.margin ?? null;
  return (
    <>
      <span className="relative z-[1] flex items-center gap-1.5 px-[10px] py-1.5">
        <input
          type="text"
          inputMode="decimal"
          value={draft.tons ?? savedTons}
          disabled={!canWrite || busy}
          aria-invalid={isTonsBad}
          aria-label={t('finance.maya.fc.tons', { parcel: parcel.name })}
          placeholder="—"
          onChange={(event) => onDraft({ ...draft, tons: event.target.value })}
          className={cn(INPUT, 'w-[70px] px-[9px]')}
        />
        <span className="text-[11.5px] text-muted">{t('finance.maya.fc.tonsUnit')}</span>
        <input
          type="text"
          inputMode="decimal"
          value={draft.price ?? savedPrice}
          disabled={!canWrite || busy}
          aria-invalid={isPriceBad}
          aria-label={t('finance.maya.fc.price', { parcel: parcel.name })}
          title={t(isPriceHidden ? 'finance.maya.fc.priceHidden' : 'finance.maya.fc.priceHint')}
          placeholder="—"
          onChange={(event) => onDraft({ ...draft, price: event.target.value })}
          className={cn(INPUT, 'w-[62px] px-2')}
        />
        <span className="text-[11.5px] text-muted">{t('finance.maya.fc.priceUnit')}</span>
        {isDirty && canWrite && (
          <button
            type="button"
            disabled={busy}
            aria-busy={busy || undefined}
            onClick={() => inFlight.run(submit)}
            className="relative min-h-8 flex-none rounded-[7px] bg-variety px-[10px] text-[11px] font-bold text-white disabled:cursor-not-allowed"
          >
            <LoadingLabel loading={busy}>{t('finance.maya.fc.save')}</LoadingLabel>
          </button>
        )}
      </span>
      <span className={CELL}>
        <span
          className={cn(
            'text-compact font-bold',
            figures?.costPerKgE4 == null ? 'text-disabled' : 'text-variety',
          )}
        >
          {figures?.costPerKgE4 == null ? '—' : formatPerKg(figures.costPerKgE4)}
        </span>
        <span className="text-[10.5px] text-muted">
          {figures?.harvestPercent == null
            ? ''
            : t('finance.maya.fc.harvested', { percent: figures.harvestPercent })}
        </span>
      </span>
      <span className={CELL}>
        <span
          className={cn(
            'text-compact font-bold',
            figures?.revenue == null ? 'text-disabled' : 'text-ink',
          )}
        >
          {figures?.revenue == null ? '—' : formatMoney(figures.revenue)}
        </span>
        <span
          className={cn(
            'text-[10.5px]',
            margin === null ? 'text-subtle' : margin >= 0 ? 'text-brand-700' : 'text-warning',
          )}
        >
          {isDirty && preview.isError
            ? t('finance.maya.fc.previewError')
            : margin !== null
              ? t('finance.maya.fc.margin', {
                  sign: margin >= 0 ? '+' : '−',
                  amount: formatMoney(Math.abs(margin)),
                })
              : expectedGram > 0 && priceQepik === null && !isPriceHidden
                ? t('finance.maya.fc.needPrice')
                : ''}
        </span>
      </span>
      <ConfirmDialog
        open={isClearing}
        onOpenChange={setIsClearing}
        title={t('finance.maya.fc.clearTitle')}
        confirmLabel={t('finance.maya.fc.clearConfirm')}
        onConfirm={write}
        isPending={save.isPending}
      >
        {t('finance.maya.fc.clearText', { parcel: parcel.name })}
        {isPriceHidden && ` ${t('finance.maya.fc.clearHidden')}`}
      </ConfirmDialog>
    </>
  );
}
