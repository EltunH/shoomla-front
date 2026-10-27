import { zodResolver } from '@hookform/resolvers/zod';
import { Leaf } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { errorMessageKey, isApiError } from '@/shared/api';
import { useFieldError } from '@/shared/i18n';
import { formatNumber } from '@/shared/lib/format';
import { Button, ComingSoon, Field, Input, Modal, Select, toast } from '@/shared/ui';
import { useAddLossMutation } from '../api/usePlantingMutations';
import { formatRowRanges } from '../format';
import { lossFormSchema, ROW_SPAN } from '../schemas';
import type { LossFormValues, Planting } from '../types';

// Base reasons of the registry «İtki səbəbləri» (P:7026). The backend stores free text (S5:37); a reason catalogue
// is not in the backend yet (PLANTINGS_SPEC P-26), so «Başqa səbəb» is typed per loss and not saved as a choice.
const BASE_REASONS = ['drying', 'unproductive', 'pest', 'mechanical', 'frost'] as const;
const OTHER = 'other';

type LossDialogProps = {
  farmId: string;
  planting: Planting;
  parcelName: string;
  varietyName: string;
  onClose: () => void;
};

const todayIso = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};

/** Tree loss F2 (PLANTINGS_SPEC 3.2), loss mode only: «köçürmə» is not in the backend (P-25). */
export function LossDialog({
  farmId,
  planting,
  parcelName,
  varietyName,
  onClose,
}: LossDialogProps) {
  const { t } = useTranslation();
  const fieldError = useFieldError();
  const addLoss = useAddLossMutation(farmId);
  const firstReason = t(`plantings.lossDialog.reasons.${BASE_REASONS[0]}`);
  const form = useForm<LossFormValues>({
    resolver: zodResolver(lossFormSchema),
    defaultValues: { qty: '', lossDate: todayIso(), reason: firstReason, rows: '' },
  });
  // The picker only fills `reason`; «Başqa səbəb» clears it for typing.
  const [reasonChoice, setReasonChoice] = useState(firstReason);
  const errors = form.formState.errors;

  const submit = form.handleSubmit((values) => {
    const match = ROW_SPAN.exec(values.rows);
    const fromRow = match ? Number(match[1]) : null;
    addLoss.mutate(
      {
        plantingId: planting.id,
        body: {
          qty: Number(values.qty),
          reason: values.reason.trim(),
          lossDate: values.lossDate,
          fromRow,
          toRow: match?.[2] ? Number(match[2]) : fromRow,
        },
      },
      {
        onSuccess: () => {
          toast.success(t('plantings.lossDialog.done'));
          onClose();
        },
        onError: (error) => {
          // The backend owns the live count and the date rule (S5:37, S5:91); show its answer on the field.
          if (isApiError(error) && error.code === 'VALIDATION') {
            if (error.field === 'qty') {
              form.setError('qty', {
                message: t('plantings.lossDialog.qtyTooHigh', {
                  live: formatNumber(planting.liveCount),
                }),
              });
              return;
            }
            if (error.field === 'lossDate') {
              form.setError('lossDate', { message: t('plantings.lossDialog.dateBeforePlant') });
              return;
            }
          }
          toast.error(t(errorMessageKey(error)));
        },
      },
    );
  });

  const context = [
    [t('plantings.lossDialog.parcel'), parcelName],
    [t('plantings.lossDialog.rows'), formatRowRanges(planting.rowRanges)],
    [t('plantings.lossDialog.variety'), varietyName],
  ] as const;

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      width="wide"
      variant="confirm"
      title={t('plantings.lossDialog.title')}
      icon={
        <span className="flex size-[38px] shrink-0 items-center justify-center rounded-input bg-danger-soft">
          <Leaf aria-hidden className="size-[18px] text-danger" />
        </span>
      }
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={onClose}>
            {t('plantings.lossDialog.cancel')}
          </Button>
          <Button
            type="submit"
            form="loss-dialog"
            variant="danger"
            size="lg"
            disabled={addLoss.isPending}
            aria-busy={addLoss.isPending}
          >
            {t('plantings.lossDialog.submit')}
          </Button>
        </>
      }
    >
      <form
        id="loss-dialog"
        onSubmit={(event) => void submit(event)}
        noValidate
        className="flex flex-col gap-3"
      >
        <div className="grid grid-cols-2 overflow-hidden rounded-control border border-border">
          <span className="bg-ink py-[9px] text-center text-body font-bold text-white">
            {t('plantings.lossDialog.modeLoss')}
          </span>
          {/* Moving trees to another parcel is not in the backend (PLANTINGS_SPEC P-25). */}
          <ComingSoon className="*:w-full">
            <button
              type="button"
              disabled
              className="bg-surface py-[9px] text-body font-bold text-ink-3"
            >
              {t('plantings.lossDialog.modeMove')}
            </button>
          </ComingSoon>
        </div>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-control border border-divider bg-canvas px-3 py-[9px] md:grid-cols-4">
          {context.map(([label, value]) => (
            <div key={label}>
              <dt className="text-[10.5px] font-bold tracking-[0.04em] text-subtle uppercase">
                {label}
              </dt>
              <dd className="text-label font-semibold text-ink">{value}</dd>
            </div>
          ))}
          <div>
            <dt className="text-[10.5px] font-bold tracking-[0.04em] text-subtle uppercase">
              {t('plantings.lossDialog.live')}
            </dt>
            <dd className="text-label font-semibold text-brand-700 tnum">
              {t('plantings.card.treesValue', { value: formatNumber(planting.liveCount) })}
            </dd>
          </div>
        </dl>
        <div className="grid gap-3 md:grid-cols-2">
          <Field label={t('plantings.lossDialog.qty')} required error={fieldError(errors.qty)}>
            {(control) => <Input {...control} {...form.register('qty')} inputMode="numeric" />}
          </Field>
          <Field
            label={t('plantings.lossDialog.date')}
            required
            error={fieldError(errors.lossDate)}
          >
            {(control) => (
              <Input {...control} {...form.register('lossDate')} type="date" max={todayIso()} />
            )}
          </Field>
        </div>
        <Field label={t('plantings.lossDialog.reason')} error={fieldError(errors.reason)}>
          {(control) => (
            <Select
              {...control}
              value={reasonChoice}
              onChange={(event) => {
                setReasonChoice(event.target.value);
                form.setValue('reason', event.target.value === OTHER ? '' : event.target.value, {
                  // After a failed submit, re-check right away so a stale error does not linger.
                  shouldValidate: form.formState.isSubmitted,
                });
              }}
            >
              {BASE_REASONS.map((key) => {
                const label = t(`plantings.lossDialog.reasons.${key}`);
                return (
                  <option key={key} value={label}>
                    {label}
                  </option>
                );
              })}
              <option value={OTHER}>{t('plantings.lossDialog.otherReason')}</option>
            </Select>
          )}
        </Field>
        {reasonChoice === OTHER && (
          <Input
            {...form.register('reason')}
            aria-label={t('plantings.lossDialog.otherReasonPlaceholder')}
            placeholder={t('plantings.lossDialog.otherReasonPlaceholder')}
          />
        )}
        <Field
          label={t('plantings.lossDialog.rowSpan')}
          showOptional
          error={fieldError(errors.rows)}
        >
          {(control) => (
            <Input
              {...control}
              {...form.register('rows')}
              placeholder={t('plantings.lossDialog.rowSpanPlaceholder')}
              className="md:max-w-[calc(50%-6px)]"
            />
          )}
        </Field>
        <p className="text-[11.5px] leading-normal text-subtle">{t('plantings.lossDialog.note')}</p>
      </form>
    </Modal>
  );
}
