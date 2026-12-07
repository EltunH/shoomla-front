import { formatQuantity } from '@/shared/lib/format';
import { zodResolver } from '@hookform/resolvers/zod';
import { XCircle } from 'lucide-react';
import type { TFunction } from 'i18next';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { errorMessageKey, isApiError } from '@/shared/api';
import { useFieldError, VALIDATION_KEYS } from '@/shared/i18n';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, DialogClose, Field, Input, Modal, toast } from '@/shared/ui';
import { useCancelMutation } from '../api/useFieldWorkMutations';
import { crewTextOf } from '../format';
import type { FieldWorkLookups } from '../hooks/useFieldWorkLookups';
import { cancelFormSchema, REASON_MAX } from '../schemas';
import type { CancelFormValues, WorkEntry } from '../types';

type CancelDialogProps = {
  farmId: string;
  entry: WorkEntry;
  lookups: FieldWorkLookups;
  onClose: () => void;
};

/** «YN-001 · 20 L» per fuel issue of the line, else the doc numbers of the 422 (`details.fuelDocNos`, S6:192). */
function fuelDocs(entry: WorkEntry, details: unknown, t: TFunction): string[] {
  if (entry.fuel.length) {
    return entry.fuel.map((line) =>
      t('fieldWork.cancel.fuelDoc', {
        docNo: line.docNo,
        litres: formatQuantity(line.litresMilli, 'L'),
      }),
    );
  }
  const docNos =
    typeof details === 'object' && details !== null && 'fuelDocNos' in details
      ? details.fuelDocNos
      : null;
  return Array.isArray(docNos) ? docNos.filter((item) => typeof item === 'string') : [];
}

/**
 * F3 «Səhər planını ləğv et?» (P:6058-6077): pending lines only, reason ≥ 3, the line stays as «ləğv». The prototype's
 * green «materials go back to stock» box (P:6065) does not apply: the backend spends materials at completion only.
 */
export function CancelDialog({ farmId, entry, lookups, onClose }: CancelDialogProps) {
  const { t } = useTranslation();
  const fieldError = useFieldError();
  const cancel = useCancelMutation(farmId);
  const form = useForm<CancelFormValues>({
    resolver: zodResolver(cancelFormSchema),
    defaultValues: { reason: '' },
  });
  // Grey until a reason of 3+ (`fwcOk`, P:14633).
  const isComplete = cancelFormSchema.safeParse({
    reason: useWatch({ control: form.control, name: 'reason' }),
  }).success;

  // One request at a time (owner rule 2026-11-09): taken at the submit, before the async validation.
  const inFlight = useInFlight();
  const submit = form.handleSubmit(({ reason }) =>
    cancel.mutateAsync(
      { entry, reason: reason.trim() },
      {
        onSuccess: () => {
          toast.success(t('fieldWork.cancel.done'));
          onClose();
        },
        onError: (error) => {
          // 409: someone completed it meanwhile; 422 3.6.5-fuel: a fuel issue is linked and issues are never voided -
          // the way out is completing the line (S6:192, S12:279, P:14638).
          if (isApiError(error) && error.rule === '3.6.5-fuel') {
            const docs = fuelDocs(entry, error.details, t);
            toast.error(
              docs.length
                ? t('fieldWork.cancel.fuelLinked', {
                    docs: docs.join(t('fieldWork.cancel.fuelDocSeparator')),
                  })
                : t('fieldWork.cancel.fuelLinkedNoDocs'),
            );
            return;
          }
          // The backend's length refusal of the reason (3..200) goes under the field (gate BG4 G-17).
          if (isApiError(error) && error.code === 'VALIDATION' && error.field === 'reason') {
            form.setError('reason', {
              message:
                reason.trim().length < 3
                  ? VALIDATION_KEYS.reasonTooShort
                  : VALIDATION_KEYS.textTooLong,
            });
            return;
          }
          toast.error(t(errorMessageKey(error)));
          if (isApiError(error) && error.status === 409) onClose();
        },
      },
    ),
  );

  const meta = [
    entry.docNo,
    lookups.taskName(entry),
    lookups.parcelName(entry.parcelId, entry.parcelNo),
    crewTextOf(entry, t),
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      dirty={form.formState.isDirty}
      busy={inFlight.pending}
      width="narrow"
      grows
      variant="confirm"
      title={t('fieldWork.cancel.title')}
      icon={
        <span className="flex size-[38px] shrink-0 items-center justify-center rounded-[10px] bg-danger-soft">
          <XCircle aria-hidden className="size-[18px] text-danger" />
        </span>
      }
      footer={
        <>
          <DialogClose asChild>
            <Button variant="secondary" size="lg" disabled={inFlight.pending}>
              {t('fieldWork.cancel.back')}
            </Button>
          </DialogClose>
          <Button
            type="submit"
            form="work-cancel"
            variant="danger"
            size="lg"
            disabled={!isComplete}
            loading={inFlight.pending}
          >
            {t('fieldWork.cancel.submit')}
          </Button>
        </>
      }
    >
      <form
        id="work-cancel"
        onSubmit={(event) => {
          event.preventDefault();
          inFlight.run(submit);
        }}
        noValidate
        className="flex flex-col gap-2"
      >
        {/* Under the header line like the prototype (P:6063): 8px under it, 12px above the label. */}
        <p className="-mt-1 mb-1 text-compact text-muted">{meta}</p>
        <Field
          label={t('fieldWork.cancel.reason')}
          size="compact"
          required
          error={fieldError(form.formState.errors.reason)}
        >
          {(control) => (
            <Input
              {...control}
              {...form.register('reason')}
              maxLength={REASON_MAX}
              placeholder={t('fieldWork.cancel.reasonPlaceholder')}
              // Prototype input: 13.5px, 10px 12px padding, 9px radius (P:6069).
              className="min-h-0 rounded-control px-3 py-[10px] pointer-coarse:min-h-11"
            />
          )}
        </Field>
        {/* 16px above the button strip (P:6070; the confirm body leaves 20px). */}
        <p className="-mb-1 text-[11.5px] leading-normal text-subtle">
          {t('fieldWork.cancel.note')}
        </p>
      </form>
    </Modal>
  );
}
