import { ClipboardCheck } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useWriteErrorText } from '@/features/farm-scope';
import { isDecimal, MILLI, toScaled } from '@/features/field-work';
import { errorMessageKey, isApiError } from '@/shared/api';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { cn } from '@/shared/lib/cn';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, Callout, DialogClose, Field, Input, Modal, toast } from '@/shared/ui';
import { useStocktakeMutation } from '../api/useMaterialsMutations';
import { useStocktakePreviewQuery } from '../api/useMaterialsQueries';
import { isQuantityWithin, stocktakeFormSchema } from '../schemas';

/** The value of the counted quantity is past what a record may be (BE stocktake, `max` in the details). */
const isValueOver = (error: unknown) => isApiError(error) && error.rule === '3.0.9-2';
import { rawQuantity } from '../format';
import type { StockRow, StocktakeDirection, StocktakePreviewRequest } from '../types';

type StocktakeDialogProps = {
  farmId: string;
  /** The live stock row: after a 409 re-read «Sistemdə» shows the new figure. */
  row: StockRow;
  onClose: () => void;
};

/** Difference box colours (P:14661-14662): grey until a count, green equal, red shortage, blue surplus. */
const DIFF_TONES: Record<StocktakeDirection | 'IDLE', string> = {
  IDLE: 'bg-canvas text-subtle',
  EQUAL: 'bg-brand-50 text-brand-600',
  SHORTAGE: 'bg-danger-tint text-danger',
  SURPLUS: 'bg-selected text-info',
};

const inputClasses = 'min-h-0 rounded-control px-3 py-[10px] pointer-coarse:min-h-11';

/**
 * F2 «{material} — sayım» (MATERIALS_SPEC 3.2, P:6079-6110, logic P:14650-14686): one material of «Anbarda». The
 * difference text comes from the backend preview (AN-85; the save never waits for it);
 * the reason field opens when the typed count differs from the shown stock (owner Q43 a). The write
 * (`CreateStocktakeRequestDTO`, BW8h3) sends the stock the user saw; the server refuses it with 409 when the stock moved
 * meanwhile (PMt:45). A stocktake moves no money.
 */
export function StocktakeDialog({ farmId, row, onClose }: StocktakeDialogProps) {
  const { t } = useTranslation();
  const writeErrorText = useWriteErrorText();
  const save = useStocktakeMutation(farmId);
  // One per typed count and reason: the same form sent again after a lost answer returns the stocktake it recorded; a
  // changed count is a new stocktake (gate BG5 G-10). Not keyed on «Sistemdə»: its re-read must not make a retry new.
  const [keys] = useState(() => new Map<string, string>());
  const systemId = useId();
  const [counted, setCounted] = useState('');
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<{ counted?: string; reason?: string }>({});
  // The 409 text belongs to the count it answered: a change to the form hides it.
  const [staleFor, setStaleFor] = useState<string | null>(null);

  const isCount = isDecimal(counted);
  const isOverLimit = !isQuantityWithin(counted);
  const countedMilli = isCount ? toScaled(counted, MILLI) : 0;
  const differs = isCount && countedMilli !== row.inStockMilli;
  // Save grey until a count, and a reason of 3+ when it differs (`mcCanSave`, P:14657).
  const isComplete = stocktakeFormSchema(row.inStockMilli).safeParse({ counted, reason }).success;

  const debouncedCounted = useDebouncedValue(counted, 300);
  const previewBody = useMemo(
    (): StocktakePreviewRequest | null =>
      isDecimal(debouncedCounted) && isQuantityWithin(debouncedCounted)
        ? {
            farmId,
            lines: [
              {
                materialId: row.materialId,
                countedMilli: toScaled(debouncedCounted, MILLI),
                systemMilli: row.inStockMilli,
              },
            ],
          }
        : null,
    [debouncedCounted, farmId, row.materialId, row.inStockMilli],
  );
  const preview = useStocktakePreviewQuery(previewBody);
  const isFresh = isCount && debouncedCounted === counted && !preview.isPlaceholderData;
  const line = isFresh
    ? preview.data?.lines.find((item) => item.materialId === row.materialId)
    : undefined;
  const previewError = isFresh && preview.isError ? preview.error : null;

  const diffText = () => {
    if (!isCount) return t('materials.stocktake.diff.IDLE');
    if (isOverLimit) return t('validation.overLimit');
    // A surplus whose value is past the limit (422 on the preview and the save).
    if (previewError)
      return t(isValueOver(previewError) ? 'validation.overLimit' : errorMessageKey(previewError));
    if (!line) return '—';
    return t(`materials.stocktake.diff.${line.direction}`, {
      qty: rawQuantity(line.differenceMilli, row.unit),
    });
  };
  const formKey = `${counted}\u0000${reason}`;

  const handleError = (error: Error) => {
    if (isApiError(error) && error.code === 'STALE_UPDATE') {
      setStaleFor(formKey);
      return;
    }
    // R-12: a differing line without a reason of 3+ letters (`details.materialId`; the modal sends one line).
    if (isApiError(error) && error.code === 'VALIDATION' && error.rule === 'R-12') {
      setErrors({ reason: t('validation.reasonTooShort') });
      return;
    }
    const field =
      isApiError(error) && error.code === 'VALIDATION' ? error.field?.split('.').at(-1) : undefined;
    if (field === 'countedMilli') {
      setErrors({
        counted: t(isValueOver(error) ? 'validation.overLimit' : 'validation.nonNegativeNumber'),
      });
      return;
    }
    toast.error(writeErrorText(error));
  };

  // One request at a time (owner rule 2026-11-09).
  const inFlight = useInFlight();
  const submit = () => {
    if (!isComplete) return;
    setStaleFor(null);
    // The count and the reason as typed, not whether they differ: a re-read after a written-but-lost answer turns the
    // same form «Uyğundur», and its retry must keep the key (gate BG5 G-36).
    const typedKey = `${String(countedMilli)}|${reason.trim()}`;
    const clientUuid = keys.get(typedKey) ?? crypto.randomUUID();
    keys.set(typedKey, clientUuid);
    return save.mutateAsync(
      {
        clientUuid,
        lines: [
          {
            materialId: row.materialId,
            countedMilli,
            systemMilli: row.inStockMilli,
            ...(differs ? { reason: reason.trim() } : {}),
          },
        ],
      },
      {
        onSuccess: (stocktake) => {
          // The side of the backend's signed difference (counted − system): a sign check, no arithmetic.
          const difference = stocktake.lines[0]?.differenceMilli ?? 0;
          const direction: StocktakeDirection =
            difference === 0 ? 'EQUAL' : difference < 0 ? 'SHORTAGE' : 'SURPLUS';
          toast.success(t(`materials.stocktake.saved.${direction}`));
          onClose();
        },
        onError: handleError,
      },
    );
  };

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      // A typed count or reason asks before it closes (owner Q717 a).
      dirty={counted.trim() !== '' || reason.trim() !== ''}
      // A pending save keeps the modal: its answer (toast, field errors) needs it mounted.
      busy={inFlight.pending}
      width="narrow"
      grows
      variant="confirm"
      title={t('materials.stocktake.title', { name: row.materialName })}
      icon={
        <span className="flex size-[38px] shrink-0 items-center justify-center rounded-[10px] bg-brand-100">
          <ClipboardCheck aria-hidden className="size-[18px] text-brand-600" />
        </span>
      }
      footer={
        <>
          <DialogClose asChild>
            <Button variant="secondary" size="lg" disabled={inFlight.pending}>
              {t('materials.stocktake.cancel')}
            </Button>
          </DialogClose>
          <Button
            type="submit"
            form="material-stocktake"
            size="lg"
            // The save never waits for the preview: the backend checks the stock and the reason on save.
            disabled={!isComplete}
            loading={inFlight.pending}
          >
            {t('common.actions.save')}
          </Button>
        </>
      }
    >
      <form
        id="material-stocktake"
        onSubmit={(event) => {
          event.preventDefault();
          inFlight.run(submit);
        }}
        noValidate
        className="flex flex-col gap-3"
      >
        {staleFor === formKey && <Callout tone="danger">{t('materials.stocktake.stale')}</Callout>}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <span id={systemId} className="mb-1.5 block text-label font-semibold text-ink-2">
              {t('materials.stocktake.system')}
            </span>
            <div
              aria-labelledby={systemId}
              role="group"
              className="tnum rounded-control border border-border bg-canvas px-3 py-[10px] text-input font-bold text-ink"
            >
              {rawQuantity(row.inStockMilli, row.unit)}
            </div>
          </div>
          <Field
            label={t('materials.stocktake.counted')}
            size="compact"
            required
            error={errors.counted}
          >
            {(control) => (
              <Input
                {...control}
                value={counted}
                onChange={(event) => {
                  setCounted(event.target.value);
                  setErrors({});
                }}
                // Text with a decimal keyboard, not type=number: a number input drops «1,2» (the app's decimal comma).
                inputMode="decimal"
                placeholder={t('materials.stocktake.countedPlaceholder')}
                className={cn(inputClasses, 'tnum text-input')}
              />
            )}
          </Field>
        </div>
        <div
          aria-live="polite"
          className={cn(
            'rounded-control px-3 py-[10px] text-compact font-semibold',
            DIFF_TONES[isCount && line ? line.direction : 'IDLE'],
            previewError && DIFF_TONES.SHORTAGE,
          )}
        >
          {diffText()}
        </div>
        {differs && (
          <Field
            label={t('materials.stocktake.reason')}
            size="compact"
            required
            error={errors.reason}
          >
            {(control) => (
              <Input
                {...control}
                value={reason}
                maxLength={200}
                onChange={(event) => {
                  setReason(event.target.value);
                  setErrors({});
                }}
                placeholder={t('materials.stocktake.reasonPlaceholder')}
                className={inputClasses}
              />
            )}
          </Field>
        )}
        {/* 8px under the reason (P:6097), 16px above the button strip (P:6098; the confirm body leaves 20px). */}
        <p className={cn('-mb-1 text-[11.5px] leading-normal text-subtle', differs && '-mt-1')}>
          {t('materials.stocktake.note')}
        </p>
      </form>
    </Modal>
  );
}
