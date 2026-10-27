import { zodResolver } from '@hookform/resolvers/zod';
import { Info, Sprout } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { errorMessageKey, isApiError } from '@/shared/api';
import { useFieldError } from '@/shared/i18n';
import { formatDateLong, formatNumber } from '@/shared/lib/format';
import { Button, Field, Input, Modal, toast } from '@/shared/ui';
import { useFillLossMutation, useReplantMutation } from '../api/usePlantingMutations';
import { lossRows, todayIso } from '../format';
import { replantFormSchema } from '../schemas';
import type { PlantingLoss, ReplantFormValues } from '../types';

type ReplantDialogProps = {
  farmId: string;
  loss: PlantingLoss;
  varietyName: string;
  parcelName: string;
  onClose: () => void;
};

/** `details.max` of a 422 on qty: the free space the backend allows. */
const maxOf = (details: unknown) =>
  typeof details === 'object' &&
  details !== null &&
  'max' in details &&
  typeof details.max === 'number'
    ? details.max
    : null;

/** R-15 row conflicts (SAME / NEED_COUNT, as in the drawer) are not "no free space" (inferred kind, AN-31). */
const isRowConflict = (details: unknown) =>
  typeof details === 'object' &&
  details !== null &&
  'kind' in details &&
  (details.kind === 'SAME' || details.kind === 'NEED_COUNT');

/**
 * Replant F5 (PLANTINGS_SPEC 3.5), opened from the Tarixçə loss list. The free space («maksimum N») has no read field
 * (AN-31): the count defaults to the loss and the backend clamps it; a 409 means the rows are full, and the dialog
 * offers the manual «yeri doldurulub» stamp instead (P:6560-6563).
 */
export function ReplantDialog({
  farmId,
  loss,
  varietyName,
  parcelName,
  onClose,
}: ReplantDialogProps) {
  const { t } = useTranslation();
  const fieldError = useFieldError();
  const replant = useReplantMutation(farmId);
  const fill = useFillLossMutation(farmId);
  const [isBlocked, setBlocked] = useState(false);
  const form = useForm<ReplantFormValues>({
    resolver: zodResolver(replantFormSchema),
    defaultValues: { qty: String(loss.qty), plantDate: todayIso() },
  });
  const errors = form.formState.errors;

  const submit = form.handleSubmit((values) => {
    replant.mutate(
      { loss, body: { qty: Number(values.qty), plantDate: values.plantDate } },
      {
        onSuccess: () => {
          toast.success(t('plantings.replantDialog.done'));
          onClose();
        },
        onError: (error) => {
          if (
            isApiError(error) &&
            error.code === 'OVERLAP_CONFLICT' &&
            !isRowConflict(error.details)
          ) {
            setBlocked(true);
            return;
          }
          if (isApiError(error) && error.code === 'VALIDATION') {
            const max = maxOf(error.details);
            if (error.field === 'qty' && max !== null) {
              form.setError('qty', {
                message: t('plantings.replantDialog.qtyTooHigh', { max: formatNumber(max) }),
              });
              return;
            }
            if (error.field === 'plantDate' && error.rule === 'R-17') {
              form.setError('plantDate', { message: t('plantings.replantDialog.futureDate') });
              return;
            }
          }
          toast.error(t(errorMessageKey(error)));
        },
      },
    );
  });

  const markFilled = () =>
    fill.mutate(loss, {
      onSuccess: () => {
        toast.success(t('plantings.replantDialog.filled'));
        onClose();
      },
      onError: (error) => toast.error(t(errorMessageKey(error))),
    });

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      variant="confirm"
      title={t('plantings.replantDialog.title', { variety: varietyName })}
      icon={
        <span className="flex size-[38px] shrink-0 items-center justify-center rounded-input bg-brand-100">
          <Sprout aria-hidden className="size-[18px] text-brand-600" />
        </span>
      }
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={onClose}>
            {t('plantings.replantDialog.cancel')}
          </Button>
          {isBlocked ? (
            <Button
              size="lg"
              onClick={markFilled}
              disabled={fill.isPending}
              aria-busy={fill.isPending}
              className="bg-warning hover:bg-warning-strong"
            >
              {t('plantings.replantDialog.fill')}
            </Button>
          ) : (
            <Button
              type="submit"
              form="replant-dialog"
              size="lg"
              disabled={replant.isPending}
              aria-busy={replant.isPending}
            >
              {t('plantings.replantDialog.submit')}
            </Button>
          )}
        </>
      }
    >
      <p className="mb-[14px] text-label leading-[1.55] text-muted">
        {t('plantings.replantDialog.info', {
          parcel: parcelName,
          rows: lossRows(loss),
          qty: formatNumber(loss.qty),
          reason: loss.reason,
          date: formatDateLong(loss.lossDate),
        })}
      </p>
      {isBlocked ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-callout border border-warning-border bg-warning-tint px-3 py-[10px]"
        >
          <Info aria-hidden className="mt-px size-[14px] flex-none text-warning" />
          <span className="text-label leading-[1.55] text-warning-strong">
            {t('plantings.replantDialog.blocked')}
          </span>
        </div>
      ) : (
        <form
          id="replant-dialog"
          onSubmit={(event) => void submit(event)}
          noValidate
          className="flex flex-col gap-2"
        >
          <div className="grid grid-cols-2 gap-3">
            <Field label={t('plantings.replantDialog.qty')} error={fieldError(errors.qty)}>
              {(control) => (
                <Input
                  {...control}
                  {...form.register('qty')}
                  inputMode="numeric"
                  className="tnum"
                />
              )}
            </Field>
            <Field
              label={t('plantings.replantDialog.date')}
              required
              error={fieldError(errors.plantDate)}
            >
              {(control) => (
                <Input {...control} {...form.register('plantDate')} type="date" max={todayIso()} />
              )}
            </Field>
          </div>
          <p className="text-badge leading-normal text-subtle">
            {t('plantings.replantDialog.note')}
          </p>
        </form>
      )}
    </Modal>
  );
}
