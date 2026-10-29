import { formatQuantity } from '@/shared/lib/format';
import { zodResolver } from '@hookform/resolvers/zod';
import { XCircle } from 'lucide-react';
import type { TFunction } from 'i18next';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { errorMessageKey, isApiError } from '@/shared/api';
import { useFieldError } from '@/shared/i18n';
import { Button, Field, Input, Modal, toast } from '@/shared/ui';
import { useCancelMutation } from '../api/useFieldWorkMutations';
import type { FieldWorkLookups } from '../hooks/useFieldWorkLookups';
import { cancelFormSchema } from '../schemas';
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

/** F3 «Səhər planını ləğv et?» (P:6058-6077): pending lines only, reason ≥ 3, the line stays as «ləğv». */
export function CancelDialog({ farmId, entry, lookups, onClose }: CancelDialogProps) {
  const { t } = useTranslation();
  const fieldError = useFieldError();
  const cancel = useCancelMutation(farmId);
  const form = useForm<CancelFormValues>({
    resolver: zodResolver(cancelFormSchema),
    defaultValues: { reason: '' },
  });

  const submit = form.handleSubmit(({ reason }) => {
    cancel.mutate(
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
          toast.error(t(errorMessageKey(error)));
          if (isApiError(error) && error.status === 409) onClose();
        },
      },
    );
  });

  const meta = [
    entry.docNo,
    lookups.taskName(entry.taskTypeId),
    lookups.parcelName(entry.parcelId, entry.parcelNo),
    lookups.crewText(entry),
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      width="narrow"
      variant="confirm"
      title={t('fieldWork.cancel.title')}
      description={meta}
      icon={
        <span className="flex size-[38px] shrink-0 items-center justify-center rounded-[10px] bg-danger-soft">
          <XCircle aria-hidden className="size-[18px] text-danger" />
        </span>
      }
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={onClose}>
            {t('fieldWork.cancel.back')}
          </Button>
          <Button
            type="submit"
            form="work-cancel"
            variant="danger"
            size="lg"
            disabled={cancel.isPending}
            aria-busy={cancel.isPending}
          >
            {t('fieldWork.cancel.submit')}
          </Button>
        </>
      }
    >
      <form
        id="work-cancel"
        onSubmit={(event) => void submit(event)}
        noValidate
        className="flex flex-col gap-2"
      >
        <Field
          label={t('fieldWork.cancel.reason')}
          required
          error={fieldError(form.formState.errors.reason)}
        >
          {(control) => (
            <Input
              {...control}
              {...form.register('reason')}
              placeholder={t('fieldWork.cancel.reasonPlaceholder')}
            />
          )}
        </Field>
        <p className="text-[11.5px] leading-normal text-subtle">{t('fieldWork.cancel.note')}</p>
      </form>
    </Modal>
  );
}
