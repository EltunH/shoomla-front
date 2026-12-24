import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRightLeft, Tag } from 'lucide-react';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useWriteErrorText } from '@/features/farm-scope';
import { useCurrentUser } from '@/features/auth';
import { MILLI, toScaled, useEmployeesQuery } from '@/features/field-work';
import { todayIso } from '@/features/plantings';
import { useNewStaff } from '@/features/registry';
import { errorMessageKey, isApiError } from '@/shared/api';
import { isFreshAnswer, useDebouncedBody } from '@/shared/hooks/useDebouncedBody';
import { useFieldError } from '@/shared/i18n';
import { formatMoney } from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import {
  Button,
  DialogClose,
  Field,
  FormSearchSelect,
  InfoTip,
  Input,
  Modal,
  Select,
  toast,
} from '@/shared/ui';
import { useTransferMutation } from '../api/useMaterialsMutations';
import { useTransferPreviewQuery } from '../api/useMaterialsQueries';
import { rawQuantity } from '../format';
import { transferTargets } from '../permissions';
import { isQuantity, transferFormSchema } from '../schemas';
import type {
  StockRow,
  TransferFormValues,
  TransferPreview,
  TransferPreviewRequest,
} from '../types';

type TransferDialogProps = {
  /** The sending farm: the one picked (writes need one farm, owner Q47 b). */
  farmId: string;
  material: StockRow;
  onClose: () => void;
};

/** Request fields the backend blames (`details.field`) -> form field. */
const FORM_FIELD: Record<string, keyof TransferFormValues> = {
  toFarmId: 'toFarmId',
  quantityMilli: 'quantity',
  businessDate: 'date',
  requestedById: 'requestedById',
  handedOverById: 'handedOverById',
};

/**
 * F4 «Anbarlararası transfer — {ad}» (MATERIALS_SPEC 3.4, P:6391-6469, logic P:15247-15295). The FIFO split, value,
 * unpriced quantity, debt and whether the quantity fits come from `POST /v1/stock-transfers/preview` (AN-86); nothing
 * is multiplied or summed here. No money moves: the value becomes an inter-farm debt (R-34).
 */
export function TransferDialog({ farmId, material, onClose }: TransferDialogProps) {
  const { t } = useTranslation();
  const writeErrorText = useWriteErrorText();
  const fieldError = useFieldError();
  const currentUser = useCurrentUser();
  const { farms } = currentUser;
  const save = useTransferMutation(farmId);
  // Idempotency key per request body: a retried POST after a lost response does not move the stock twice, and an
  // edited form after such a failure is a new transfer, not a replay of the first.
  const [idempotencyKeys] = useState(() => new Map<string, string>());
  const today = todayIso();
  const targets = transferTargets(currentUser, farmId);
  const farmName = (id: string) => farms.find((farm) => farm.id === id)?.name ?? '';

  const form = useForm<TransferFormValues>({
    resolver: zodResolver(transferFormSchema),
    // Prototype defaults: the first other farm, today (P:10081-10082).
    defaultValues: {
      toFarmId: targets[0]?.id ?? '',
      quantity: '',
      date: today,
      requestedById: '',
      handedOverById: '',
      note: '',
    },
  });
  const values = useWatch({ control: form.control }) as TransferFormValues;
  const errors = form.formState.errors;
  const receivers = useEmployeesQuery(values.toFarmId);
  const senders = useEmployeesQuery(farmId);
  const options = (data: typeof senders.data) =>
    (data ?? [])
      .filter((person) => person.active)
      .map((person) => ({ value: person.id, label: person.name }));
  const staff = useNewStaff();

  const hasQuantity = isQuantity(values.quantity);
  // No date yet: nothing to ask, the save just stays grey (`mtOk`, P:15275).
  const request = useDebouncedBody<TransferPreviewRequest | null>(
    hasQuantity && values.date
      ? {
          fromFarmId: farmId,
          materialId: material.materialId,
          quantityMilli: toScaled(values.quantity, MILLI),
          businessDate: values.date,
        }
      : null,
  );
  const preview = useTransferPreviewQuery(request.debounced);
  // Fresh = the answer to this quantity against the stock as now read (not while a 409 re-read refetches it).
  const isFresh = isFreshAnswer(preview, request.isCurrent);
  const figures = hasQuantity && isFresh ? preview.data : undefined;
  const previewError = hasQuantity && isFresh && preview.isError ? preview.error : null;
  // «Miqdar 0-dan böyük …» (P:6432): a typed quantity that is not a positive number, or the backend's «over the stock».
  const isQuantityBad = values.quantity.trim() !== '' && (!hasQuantity || figures?.insufficient);
  // Save grey until complete (`mtOk`, P:15275) and when the backend said the quantity does not fit; it never waits for
  // the preview (BR-08): the backend refuses an over-quantity on save (409).
  const canSave =
    transferFormSchema.safeParse(values).success && !figures?.insufficient && !save.isPending;

  // One request at a time (owner rule 2026-11-09): taken at the submit, before the async validation.
  const inFlight = useInFlight();
  const submit = form.handleSubmit((formValues) => {
    if (!canSave) return;
    const body = {
      toFarmId: formValues.toFarmId,
      materialId: material.materialId,
      quantityMilli: toScaled(formValues.quantity, MILLI),
      businessDate: formValues.date,
      requestedById: formValues.requestedById,
      handedOverById: formValues.handedOverById,
      ...(formValues.note.trim() ? { note: formValues.note.trim() } : {}),
    };
    const json = JSON.stringify(body);
    const clientUuid = idempotencyKeys.get(json) ?? crypto.randomUUID();
    idempotencyKeys.set(json, clientUuid);
    return save.mutateAsync(
      { ...body, clientUuid },
      {
        onSuccess: (transfer) => {
          toast.success(
            transfer.debt
              ? t('materials.transfer.savedDebt', { amount: formatMoney(transfer.debt) })
              : t('materials.transfer.saved'),
          );
          onClose();
        },
        onError: (error) => {
          // 409: the stock moved since the preview; the mutation re-reads it, «mövcud» shows the new figure.
          if (isApiError(error) && error.code === 'STOCK_INSUFFICIENT') {
            toast.error(t('materials.transfer.errors.quantity'));
            return;
          }
          const field = isApiError(error) && error.field ? FORM_FIELD[error.field] : undefined;
          const rule = isApiError(error) && error.code === 'VALIDATION' ? error.rule : undefined;
          // A refusal the form cannot name goes to the toast, not to a filled field as «required».
          const message =
            field === 'toFarmId' && rule === '3.10.5-fk'
              ? t('materials.transfer.errors.noMaterial')
              : rule === '3.0.9-3'
                ? t('materials.purchaseForm.errors.futureDate')
                : rule === '3.10.5-fk'
                  ? t('materials.purchaseForm.errors.inactive')
                  : undefined;
          if (field && message) {
            form.setError(field, { message });
            return;
          }
          toast.error(writeErrorText(error));
        },
      },
    );
  });

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      // A changed form asks before it closes (owner Q717 a); the first other farm and today are start values.
      dirty={form.formState.isDirty}
      busy={inFlight.pending}
      // The prototype card has ≥ 5 children, so its `:has(> *:nth-child(5))` rule widens it to 880px (P:59).
      width="wide"
      variant="confirm"
      // The card's own side padding below 960 px is 22 (P:6478, audit M-13).
      className="max-lg:px-[22px]"
      title={t('materials.transfer.title', { name: material.materialName })}
      icon={
        <span className="flex size-[38px] shrink-0 items-center justify-center rounded-[10px] bg-info-soft">
          <ArrowRightLeft aria-hidden className="size-[18px] text-info" />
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
            form="stock-transfer"
            size="lg"
            // The prototype greys this button lighter than other saves (P:15280).
            className="disabled:bg-border disabled:text-subtle disabled:hover:bg-border"
            disabled={!canSave}
            loading={inFlight.pending}
          >
            {t('materials.transfer.submit')}
          </Button>
        </>
      }
    >
      <form
        id="stock-transfer"
        onSubmit={(event) => {
          event.preventDefault();
          inFlight.run(submit);
        }}
        noValidate
      >
        <div className="mb-3 grid grid-cols-2 gap-3">
          <div>
            <span className="mb-1.5 block text-label font-semibold text-ink-2">
              {t('materials.transfer.from')}
              <span className="font-medium text-subtle"> — {t('materials.transfer.fromHint')}</span>
              <InfoTip className="ms-1 align-middle">{t('materials.transfer.subtitle')}</InfoTip>
            </span>
            <div className="rounded-[9px] border border-border bg-canvas px-3 py-[10px] text-body font-semibold text-ink">
              {farmName(farmId)}
            </div>
          </div>
          <Field
            label={t('materials.transfer.to')}
            labelHint={t('materials.transfer.toHint')}
            size="compact"
            error={fieldError(errors.toFarmId)}
          >
            {(control) => (
              <Select
                {...control}
                {...form.register('toFarmId', {
                  // «İstəyən» is a person of the receiving farm: another farm clears the pick.
                  onChange: () => form.setValue('requestedById', ''),
                })}
              >
                {targets.map((farm) => (
                  <option key={farm.id} value={farm.id}>
                    {farm.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>
        {/* The «mövcud» hint has the normal line height: the row is 79 px tall (P:6501-6505, audit M-13). */}
        <div className="mb-3 grid grid-cols-2 gap-3 [&_p]:leading-[normal]">
          <Field
            label={t('materials.transfer.quantity', { unit: material.unit })}
            required
            size="compact"
            // The backend's live figure once the preview answered, else the stock row as read.
            hint={t('materials.transfer.available', {
              qty: rawQuantity(figures?.availableMilli ?? material.inStockMilli, material.unit),
            })}
            error={fieldError(errors.quantity)}
          >
            {(control) => (
              <Input
                {...control}
                {...form.register('quantity')}
                inputMode="decimal"
                className="tnum px-3 py-[10px] text-input"
                placeholder={t('materials.transfer.quantityPlaceholder', { unit: material.unit })}
              />
            )}
          </Field>
          <Field
            label={t('materials.transfer.date')}
            required
            size="compact"
            error={fieldError(errors.date)}
          >
            {(control) => (
              <Input
                {...control}
                {...form.register('date')}
                type="date"
                max={today}
                className="tnum px-3 text-input"
              />
            )}
          </Field>
        </div>
        {(isQuantityBad || previewError) && (
          <p role="alert" className="-mt-1 mb-[10px] text-badge font-semibold text-danger">
            {previewError
              ? t(errorMessageKey(previewError))
              : t('materials.transfer.errors.quantity')}
          </p>
        )}
        <div className="mb-3 grid grid-cols-2 gap-3">
          <Field
            label={t('materials.transfer.requestedBy')}
            labelHint={t('materials.transfer.toHint')}
            required
            size="compact"
            error={fieldError(errors.requestedById)}
          >
            {(control) => (
              <FormSearchSelect
                {...control}
                control={form.control}
                name="requestedById"
                options={options(receivers.data)}
                placeholder={t('materials.purchaseForm.personPlaceholder')}
                emptyText={t('materials.purchaseForm.noPerson')}
                add={staff.add(values.toFarmId, (id) =>
                  form.setValue('requestedById', id, { shouldDirty: true, shouldValidate: true }),
                )}
              />
            )}
          </Field>
          <Field
            label={t('materials.transfer.handedOverBy')}
            labelHint={t('materials.transfer.fromHint')}
            required
            size="compact"
            error={fieldError(errors.handedOverById)}
          >
            {(control) => (
              <FormSearchSelect
                {...control}
                control={form.control}
                name="handedOverById"
                options={options(senders.data)}
                placeholder={t('materials.purchaseForm.personPlaceholder')}
                emptyText={t('materials.purchaseForm.noPerson')}
                add={staff.add(farmId, (id) =>
                  form.setValue('handedOverById', id, { shouldDirty: true, shouldValidate: true }),
                )}
              />
            )}
          </Field>
        </div>
        <div className="mb-3">
          <Field
            label={t('materials.transfer.note')}
            labelHint={t('materials.transfer.noteHint')}
            size="compact"
          >
            {(control) => (
              <Input
                {...control}
                {...form.register('note')}
                maxLength={200}
                className="px-3 py-[10px]"
                placeholder={t('materials.transfer.notePlaceholder')}
              />
            )}
          </Field>
        </div>
        {figures && figures.lines.length > 0 && (
          <SplitBox
            figures={figures}
            unit={material.unit}
            debtText={
              // The keys are left out, never null, for a caller without the money: nothing is claimed about the debt.
              figures.value === undefined
                ? t('materials.transfer.debtHidden')
                : figures.debt
                  ? t('materials.transfer.debt', {
                      to: farmName(values.toFarmId),
                      from: farmName(farmId),
                      amount: formatMoney(figures.debt),
                    })
                  : t('materials.transfer.noDebt')
            }
          />
        )}
        {figures?.unpricedMilli !== undefined && figures.unpricedMilli > 0 && (
          <div className="mb-3 flex items-start gap-2 rounded-[9px] border border-warning-border bg-warning-tint px-3 py-[9px] text-badge leading-normal text-warning-strong">
            <Tag aria-hidden className="mt-px size-[13px] shrink-0" />
            <span>
              {t('materials.transfer.unpriced', {
                qty: rawQuantity(figures.unpricedMilli, material.unit),
              })}
            </span>
          </div>
        )}
        {/* The prototype note sits 16px above the buttons (P:6462), the confirm card leaves 20. */}
        <p className="-mb-1 text-badge leading-normal text-subtle">
          {t('materials.transfer.footNote')}
        </p>
      </form>
      {staff.dialog}
    </Modal>
  );
}

/**
 * «PARTİYA BÖLGÜSÜ — FIFO» box (P:6442-6455): the backend's shares, value and debt, formatted; a money key left out is
 * named hidden, null is a batch without a price.
 */
function SplitBox({
  figures,
  unit,
  debtText,
}: {
  figures: TransferPreview;
  unit: string;
  debtText: string;
}) {
  const { t } = useTranslation();
  return (
    <div className="mb-3 rounded-[10px] border border-divider bg-canvas px-[13px] py-[11px]">
      <div className="mb-[7px] text-[11px] font-bold tracking-[.03em] text-subtle">
        {t('materials.transfer.splitTitle')}
      </div>
      {figures.lines.map((line) => (
        <div key={line.batchId} className="flex items-center gap-[10px] py-[3px]">
          <span className="min-w-0 flex-1 text-label text-ink-3">
            {line.unitPrice === undefined
              ? line.docNo
              : line.unitPrice === null
                ? t('materials.transfer.shareUnpriced', { docNo: line.docNo })
                : t('materials.transfer.share', {
                    docNo: line.docNo,
                    price: t('materials.stock.perUnit', {
                      price: formatMoney(line.unitPrice),
                      unit,
                    }),
                  })}
          </span>
          <span className="flex-none text-label font-semibold text-ink tnum">
            {rawQuantity(line.quantityMilli, unit)}
          </span>
          <span className="w-20 flex-none text-end text-label text-muted tnum">
            {line.value === undefined
              ? t('materials.moneyHidden')
              : line.value === null
                ? '—'
                : formatMoney(line.value)}
          </span>
        </div>
      ))}
      <div className="mt-[7px] flex items-center gap-[10px] border-t border-border pt-2">
        <span className="flex-1 text-compact font-bold text-ink">
          {t('materials.transfer.value')}
        </span>
        <span className="text-input font-bold text-ink tnum">
          {figures.value === undefined
            ? t('materials.moneyHidden')
            : formatMoney(figures.value ?? 0)}
        </span>
      </div>
      <div className="mt-[5px] text-badge leading-normal font-semibold text-info">{debtText}</div>
    </div>
  );
}
