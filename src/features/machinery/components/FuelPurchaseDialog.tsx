import { Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { useWriteErrorText } from '@/features/farm-scope';
import { MILLI, QEPIK_PER_MANAT, toScaled, useEmployeesQuery } from '@/features/field-work';
import { isMoney, useCashPayerOptions, useQuickParty } from '@/features/finance';
import { todayIso } from '@/features/plantings';
import { PartyFormDialog, useNewStaff, usePartyPickerQuery } from '@/features/registry';
import { isApiError } from '@/shared/api';
import { isFreshAnswer, useDebouncedBody } from '@/shared/hooks/useDebouncedBody';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import { useRetryKey } from '@/shared/hooks/useRetryKey';
import {
  Button,
  Callout,
  DialogClose,
  Field,
  FormSearchSelect,
  Input,
  Modal,
  Select,
  toast,
} from '@/shared/ui';
import { moneyText } from './fuelNames';
import { useFuelPurchaseMutation, useFuelPurchasePreviewQuery } from '../api/useFuelMutations';
import type { CreateFuelPurchaseBody, FuelPurchasePreviewBody, FuelTank } from '../fuelSchemas';

const PAYS = ['CASH', 'CREDIT'] as const;
/** Without «Pul görmək» the backend refuses a purchase that moves the cash box (403). */
const PAYS_WITHOUT_MONEY = ['CREDIT'] as const;
const DECIMAL = /^\d+([.,]\d+)?$/;

type Values = {
  tankId: string;
  date: string;
  litres: string;
  price: string;
  partyId: string;
  pay: (typeof PAYS)[number];
  assignedById: string;
  paidById: string;
};

/** A positive decimal as the API integer at `scale`; null when not one (0, negative, text). */
function scaled(value: string, scale: number) {
  const trimmed = value.trim();
  if (!DECIMAL.test(trimmed)) return null;
  const result = toScaled(trimmed, scale);
  return result > 0 ? result : null;
}

type Props = {
  farmId: string;
  farmName: string;
  /** The orchard's live tanks, by name (TX7-5). */
  tanks: readonly FuelTank[];
  seesMoney: boolean;
  onClose: () => void;
};

/**
 * «Yanacaq alışı — çənə mədaxil» (P:3798-3826, P:11333-11355, map Machinery Fuel Logic §8): the YN- purchase into a
 * tank; the backend writes its expense under the same number (F-3). The supplier is the registry SUPPLIER picker with
 * the quick add (owner Q436 a, TX-Q8); «Tapşırıq verən» the orchard's staff, «Ödəyən» the farm's cash list (R-53),
 * the caller first. «CƏM», the cash box and the over block come from the preview; the save's 409 shows the block too.
 * Without «Pul görmək» only «Nisyə» is offered. Escape and an outside click keep it (owner Q691 a).
 */
export function FuelPurchaseDialog({ farmId, farmName, tanks, seesMoney, onClose }: Props) {
  const { t } = useTranslation();
  const writeErrorText = useWriteErrorText();
  const user = useCurrentUser();
  const purchase = useFuelPurchaseMutation();
  const employees = useEmployeesQuery(farmId);
  const suppliers = usePartyPickerQuery(farmId, 'SUPPLIER');
  const payerOptions = useCashPayerOptions(farmId);
  const staff = useNewStaff();
  const today = todayIso();
  const retryKey = useRetryKey();
  const [isAddingSupplier, setIsAddingSupplier] = useState(false);
  // The 409 text belongs to the form it answered: a change that reaches the preview hides it.
  const [overError, setOverError] = useState<string | null>(null);

  const form = useForm<Values>({
    defaultValues: {
      tankId: tanks[0]?.id ?? '',
      date: today,
      litres: '',
      price: '',
      partyId: '',
      pay: seesMoney ? 'CASH' : 'CREDIT',
      assignedById: '',
      paidById: '',
    },
  });
  const values = useWatch({ control: form.control }) as Values;
  const errors = form.formState.errors;
  const isCredit = values.pay === 'CREDIT';
  const litresMilli = scaled(values.litres, MILLI);
  const isPriceBad = values.price.trim() !== '' && !isMoney(values.price);
  const unitPrice = isPriceBad ? null : scaled(values.price, QEPIK_PER_MANAT);

  // «Ödəyən» starts on the caller when the farm's cash list has them (P:11347, R-53).
  const payerSet = useRef(false);
  useEffect(() => {
    if (payerSet.current || !payerOptions.some((option) => option.value === user.id)) return;
    payerSet.current = true;
    if (!form.getValues('paidById')) form.setValue('paidById', user.id);
  }, [payerOptions, user.id, form]);

  const previewBody: FuelPurchasePreviewBody = {
    farmId,
    ...(values.tankId ? { tankId: values.tankId } : {}),
    ...(values.date ? { businessDate: values.date } : {}),
    ...(litresMilli === null ? {} : { litresMilli }),
    ...(unitPrice === null ? {} : { unitPrice }),
    payMethod: values.pay,
  };
  const previewJson = JSON.stringify(previewBody);
  const request = useDebouncedBody(previewBody);
  const preview = useFuelPurchasePreviewQuery(request.debounced);
  const figures = isFreshAnswer(preview, request.isCurrent) ? preview.data : undefined;
  const isOver = (figures?.overdraft ?? null) !== null || overError === previewJson;

  const isComplete =
    values.tankId !== '' &&
    values.date !== '' &&
    values.date <= today &&
    litresMilli !== null &&
    unitPrice !== null &&
    values.partyId !== '' &&
    values.assignedById !== '' &&
    (isCredit || values.paidById !== '');

  const pickSupplier = (id: string) => form.setValue('partyId', id, { shouldDirty: true });
  const quickSupplier = useQuickParty(farmId, 'SUPPLIER', pickSupplier);

  const onError = (error: unknown) => {
    if (isApiError(error) && (error.code === 'OVERDRAFT' || error.code === 'HARD_CAP_RETRO')) {
      setOverError(previewJson);
      return;
    }
    if (isApiError(error) && error.rule === 'R-53') {
      form.setError('paidById', { message: t('machinery.fuel.purchase.errors.noCashGrant') });
      return;
    }
    const field = isApiError(error) && error.status === 422 ? error.field : undefined;
    if (isApiError(error) && field === 'businessDate') {
      const lastOn = (error.details as { lastOn?: unknown } | undefined)?.lastOn;
      form.setError('date', {
        message:
          error.rule === 'R-47-cutoff' && typeof lastOn === 'string'
            ? t('machinery.fuel.purchase.errors.cutoff', { date: formatDate(lastOn) })
            : t('machinery.fuel.purchase.errors.future'),
      });
      return;
    }
    if (field === 'partyId') {
      form.setError('partyId', { message: t('machinery.fuel.purchase.errors.supplier') });
      return;
    }
    if (field === 'assignedById' || field === 'paidById') {
      form.setError(field, { message: t('machinery.fuel.purchase.errors.person') });
      return;
    }
    toast.error(writeErrorText(error));
  };

  const inFlight = useInFlight();
  const isBusy = inFlight.pending || quickSupplier.isPending;
  const save = () => {
    if (litresMilli === null || unitPrice === null) return Promise.resolve();
    setOverError(null);
    const body: Omit<CreateFuelPurchaseBody, 'clientUuid'> = {
      farmId,
      tankId: values.tankId,
      businessDate: values.date,
      litresMilli,
      unitPrice,
      payMethod: values.pay,
      partyId: values.partyId,
      assignedById: values.assignedById,
      ...(isCredit ? {} : { paidById: values.paidById }),
    };
    return purchase.mutateAsync({ clientUuid: retryKey(body), ...body }).then(() => {
      toast.success(t('machinery.fuel.purchase.created'));
      onClose();
    }, onError);
  };

  const personOptions = (employees.data ?? [])
    .filter((person) => person.active)
    .map((person) => ({ value: person.id, label: person.name }));
  const supplierOptions = (suppliers.data ?? []).map((party) => ({
    value: party.id,
    label: party.name,
  }));

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      // The fields the user changed: the payer put in by the effect above is a start value (Q722 a).
      dirty={Object.keys(form.formState.dirtyFields).length > 0}
      busy={isBusy}
      variant="confirm"
      overlay="import"
      width="movement"
      grows
      title={t('machinery.fuel.purchase.title')}
      icon={
        <span className="flex size-[34px] flex-none items-center justify-center rounded-[9px] bg-[#f0fdf4]">
          <Plus aria-hidden className="size-[18px] text-[#16a34a]" />
        </span>
      }
      footer={
        <>
          <DialogClose asChild>
            <Button variant="secondary" size="lg" disabled={isBusy}>
              {t('machinery.fuel.purchase.cancel')}
            </Button>
          </DialogClose>
          <Button
            size="lg"
            disabled={!isComplete || isOver}
            loading={inFlight.pending}
            onClick={() => inFlight.run(save)}
          >
            {t('machinery.fuel.purchase.save')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('machinery.fuel.purchase.tank')} required size="compact">
            {(control) => (
              <Select {...control} {...form.register('tankId')}>
                {tanks.map((tank) => (
                  <option key={tank.id} value={tank.id}>
                    {t('machinery.fuel.purchase.tankOption', { name: tank.name, farm: farmName })}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field
            label={t('machinery.fuel.purchase.date')}
            required
            size="compact"
            error={errors.date?.message}
          >
            {(control) => (
              <Input
                {...control}
                {...form.register('date')}
                type="date"
                max={today}
                className="tnum"
              />
            )}
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('machinery.fuel.purchase.litres')} required size="compact">
            {(control) => (
              <Input
                {...control}
                {...form.register('litres')}
                inputMode="decimal"
                placeholder={t('machinery.fuel.purchase.litresPlaceholder')}
                className="tnum"
              />
            )}
          </Field>
          <Field
            label={t('machinery.fuel.purchase.price')}
            required
            size="compact"
            error={isPriceBad ? t('validation.moneyDecimals') : undefined}
          >
            {(control) => (
              <Input
                {...control}
                {...form.register('price')}
                inputMode="decimal"
                placeholder={t('machinery.fuel.purchase.pricePlaceholder')}
                className="tnum"
              />
            )}
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field
            label={t('machinery.fuel.purchase.supplier')}
            required
            size="compact"
            error={errors.partyId?.message}
          >
            {(control) => (
              <FormSearchSelect
                {...control}
                control={form.control}
                name="partyId"
                options={supplierOptions}
                placeholder={t('machinery.fuel.purchase.supplierPlaceholder')}
                emptyText={t('machinery.fuel.purchase.noSupplier')}
                loading={quickSupplier.isPending}
                add={{
                  fullLabel: t('machinery.fuel.purchase.addSupplier'),
                  onFull: () => setIsAddingSupplier(true),
                  quickLabel: (name) => t('machinery.fuel.purchase.quickSupplier', { name }),
                  onQuick: quickSupplier.add,
                }}
              />
            )}
          </Field>
          <Field label={t('machinery.fuel.purchase.pay')} size="compact">
            {(control) => (
              <Select {...control} {...form.register('pay')}>
                {(seesMoney ? PAYS : PAYS_WITHOUT_MONEY).map((pay) => (
                  <option key={pay} value={pay}>
                    {t(`machinery.fuel.purchase.pays.${pay}`)}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field
            label={t('machinery.fuel.purchase.assignedBy')}
            required
            size="compact"
            error={errors.assignedById?.message}
          >
            {(control) => (
              <FormSearchSelect
                {...control}
                control={form.control}
                name="assignedById"
                options={personOptions}
                placeholder={t('machinery.fuel.purchase.personPlaceholder')}
                emptyText={t('machinery.fuel.purchase.noPerson')}
                add={staff.add(farmId, (id) =>
                  form.setValue('assignedById', id, { shouldDirty: true }),
                )}
              />
            )}
          </Field>
          {!isCredit && (
            <Field
              label={t('machinery.fuel.purchase.paidBy')}
              required
              size="compact"
              error={errors.paidById?.message}
            >
              {(control) => (
                <FormSearchSelect
                  {...control}
                  control={form.control}
                  name="paidById"
                  options={payerOptions}
                  placeholder={t('machinery.fuel.purchase.personPlaceholder')}
                  emptyText={t('machinery.fuel.purchase.noPerson')}
                  add={staff.add(farmId)}
                />
              )}
            </Field>
          )}
        </div>
        <div className="flex items-center justify-between gap-2.5 rounded-[10px] bg-[#f8fafc] px-3.5 py-2.5">
          <span className="text-[12.5px] font-bold text-[#0f172a]">
            {t('machinery.fuel.purchase.total')}
          </span>
          <span className="tnum text-[12.5px] font-bold text-[#0f172a]">
            {/* The preview's amount; without an answer «—», without litres and price «0 ₼» (P:3814). */}
            {figures ? formatMoney(figures.amount ?? 0) : '—'}
          </span>
        </div>
        {!isCredit && (
          <p className="tnum text-[12.5px] font-semibold text-[#334155]">
            {t('machinery.fuel.purchase.kassa', {
              farm: farmName,
              // The box does not follow the typing: the last answer stands while the next one is on its way.
              balance: moneyText(preview.data?.cashBalance),
            })}
          </p>
        )}
        {isOver && !isCredit && (
          <Callout tone="danger" className="font-semibold">
            {t('machinery.fuel.purchase.over')}
          </Callout>
        )}
        <p className="text-[11.5px] leading-normal text-[#64748b]">
          {t('machinery.fuel.purchase.note')}
        </p>
      </div>
      {isAddingSupplier && (
        <PartyFormDialog
          open
          onOpenChange={setIsAddingSupplier}
          type="SUPPLIER"
          farmId={farmId}
          party={null}
          canDelete={false}
          onDelete={() => undefined}
          onSaved={(party) => pickSupplier(party.id)}
        />
      )}
      {staff.dialog}
    </Modal>
  );
}
