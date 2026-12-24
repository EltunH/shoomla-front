import { useQuery } from '@tanstack/react-query';
import { Fuel } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { termVars, useTerm, useWriteErrorText } from '@/features/farm-scope';
import { useQuickParty } from '@/features/finance';
import { allParcelsQueryOptions } from '@/features/land';
import { todayIso } from '@/features/plantings';
import { PartyFormDialog, usePartyNamesQuery } from '@/features/registry';
import { isApiError } from '@/shared/api';
import { cn } from '@/shared/lib/cn';
import { formatDate } from '@/shared/lib/format';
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
import { useMachineEntries } from '../api/fuelApi';
import { machineryApi, machineryKeys } from '../api/machineryApi';
import { useFuelIssueMutation } from '../api/useFuelMutations';
import type { CreateFuelIssueBody, FuelTank } from '../fuelSchemas';
import { REASON_MAX, litres, litresMilliOf, useKvartalLabel } from './fuelNames';

const TARGETS = ['MACHINE', 'OBJECT', 'EXTERNAL'] as const;
type Target = (typeof TARGETS)[number];
/** The 422 fields the form shows on their own field (fuel-issue.service.ts `reference` / `targetRefused`). */
const FIELDS = [
  'machineId',
  'workEntryId',
  'parcelId',
  'partyId',
  'objectName',
  'lateReason',
] as const;

type Values = {
  target: Target;
  tankId: string;
  date: string;
  litres: string;
  machineId: string;
  workEntryId: string;
  parcelId: string;
  objectName: string;
  partyId: string;
  lateReason: string;
};

type Props = {
  farmId: string;
  farmName: string;
  /** The orchard's live tanks with the served balance (`leftMilli`). */
  tanks: readonly FuelTank[];
  onClose: () => void;
};

/**
 * «Yanacaq verilməsi» (P:3827-3870, P:11356-11382, map Machinery Fuel Logic §9): a YN- issue to a self-propelled machine
 * (vault F-5; the backend's 422 for an implement), another object or an outside party (TX-Q8: the registry party picker,
 * a typed new name a Müştəri, Q705 a). A work link brings its kvartal (F-6); the over box compares the typed litres with
 * the served balance; a 422 R-07f asks «Gecikmə səbəbi» (Q547 a). Escape and an outside click keep it (Q691 a).
 */
export function FuelIssueDialog({ farmId, farmName, tanks, onClose }: Props) {
  const { t } = useTranslation();
  const writeErrorText = useWriteErrorText();
  const issue = useFuelIssueMutation();
  const today = todayIso();
  const retryKey = useRetryKey();
  const [isAddingParty, setIsAddingParty] = useState(false);
  // The 409 answer belongs to the tank and litres it answered.
  const [overKey, setOverKey] = useState<string | null>(null);
  const [askLate, setAskLate] = useState(false);

  const form = useForm<Values>({
    defaultValues: {
      target: 'MACHINE',
      tankId: tanks[0]?.id ?? '',
      date: today,
      litres: '',
      machineId: '',
      workEntryId: '',
      parcelId: '',
      objectName: '',
      partyId: '',
      lateReason: '',
    },
  });
  const values = useWatch({ control: form.control }) as Values;
  const errors = form.formState.errors;
  const tank = tanks.find((item) => item.id === values.tankId);
  const litresMilli = litresMilliOf(values.litres);
  const valueKey = `${values.tankId}|${values.litres}`;
  const isOver =
    (litresMilli !== null && tank !== undefined && litresMilli > tank.leftMilli) ||
    overKey === valueKey;

  // TX-Q9: only self-propelled machines take fuel (fuel-issue.service.ts:111-114); the first by name is the default.
  const machines = useQuery({
    queryKey: machineryKeys.list(farmId, 'SELF_PROPELLED'),
    queryFn: ({ signal }) => machineryApi.list(farmId, 'SELF_PROPELLED', signal),
  }).data;
  useEffect(() => {
    const first = machines?.[0]?.id;
    if (first && !form.getValues('machineId')) form.setValue('machineId', first);
  }, [machines, form]);
  const isMachine = values.target === 'MACHINE';
  const entries = useMachineEntries(farmId, isMachine ? values.machineId : '').data ?? [];
  const entry = entries.find((row) => row.id === values.workEntryId);
  const parcels = useQuery(allParcelsQueryOptions(farmId, 'ACTIVE')).data;
  const kvartalLabel = useKvartalLabel(farmId);
  // The orchard's own level-2 term in the fixed texts (owner Q128 / Q132 b, gate TX G-1).
  const terms = termVars(useTerm(farmId));
  // P:11368: by orchard, then by number (1, 2 … 10, not 1, 10, 2; gate TX G-2).
  const parcelOptions = (parcels ?? [])
    .map((parcel) => ({ value: parcel.id, label: kvartalLabel(parcel) }))
    .toSorted((a, b) => a.label.localeCompare(b.label, 'az', { numeric: true }));
  const entryParcel = entry?.parcelId
    ? parcelOptions.find((option) => option.value === entry.parcelId)?.label
    : undefined;
  const parties = usePartyNamesQuery(farmId).data;
  const partyOptions = (parties ?? [])
    .filter((party) => party.active)
    .map((party) => ({ value: party.id, label: party.name }));
  const pickParty = (id: string) => form.setValue('partyId', id, { shouldDirty: true });
  const quickParty = useQuickParty(farmId, 'CUSTOMER', pickParty);

  const isComplete =
    values.tankId !== '' &&
    values.date !== '' &&
    values.date <= today &&
    litresMilli !== null &&
    !isOver &&
    (values.target === 'MACHINE'
      ? values.machineId !== ''
      : values.target === 'OBJECT'
        ? Array.from(values.objectName.trim()).length >= 2
        : values.partyId !== '') &&
    (!askLate || values.target === 'EXTERNAL' || Array.from(values.lateReason.trim()).length >= 3);

  const onError = (error: unknown) => {
    const field = isApiError(error) && error.status === 422 ? error.field : undefined;
    const known = FIELDS.find((name) => name === field);
    if (isApiError(error) && error.code === 'STOCK_INSUFFICIENT') {
      setOverKey(valueKey);
    } else if (isApiError(error) && error.status === 422 && error.rule === 'R-07f') {
      setAskLate(true);
    } else if (isApiError(error) && field === 'businessDate') {
      const lastOn = (error.details as { lastOn?: unknown } | undefined)?.lastOn;
      form.setError('date', {
        message:
          error.rule === 'R-47-cutoff' && typeof lastOn === 'string'
            ? t('machinery.fuel.purchase.errors.cutoff', { date: formatDate(lastOn) })
            : t('machinery.fuel.purchase.errors.future'),
      });
    } else if (known) {
      form.setError(known, { message: t(`machinery.fuel.issue.errors.${known}`, terms) });
    } else {
      toast.error(writeErrorText(error));
    }
  };

  const inFlight = useInFlight();
  const isBusy = inFlight.pending || quickParty.isPending;
  const save = () => {
    if (litresMilli === null) return Promise.resolve();
    setOverKey(null);
    const late = askLate ? { lateReason: values.lateReason.trim() } : {};
    const parcel = values.parcelId ? { parcelId: values.parcelId } : {};
    const target: Partial<CreateFuelIssueBody> =
      values.target === 'MACHINE'
        ? {
            machineId: values.machineId,
            // F-6: the work row's parcel is the backend's; a parcel is sent only without a link.
            ...(values.workEntryId ? { workEntryId: values.workEntryId } : parcel),
            ...late,
          }
        : values.target === 'OBJECT'
          ? { objectName: values.objectName.trim(), ...parcel, ...late }
          : { partyId: values.partyId };
    const body: Omit<CreateFuelIssueBody, 'clientUuid'> = {
      farmId,
      tankId: values.tankId,
      businessDate: values.date,
      litresMilli,
      target: values.target,
      ...target,
    };
    return issue.mutateAsync({ clientUuid: retryKey(body), ...body }).then(() => {
      toast.success(t('machinery.fuel.issue.created'));
      onClose();
    }, onError);
  };

  const kvartalPicker = !(isMachine && entry) && values.target !== 'EXTERNAL' && (
    <Field
      label={t('machinery.fuel.issue.kvartal', terms)}
      size="compact"
      error={errors.parcelId?.message}
    >
      {(control) => (
        <FormSearchSelect
          {...control}
          control={form.control}
          name="parcelId"
          options={parcelOptions}
          placeholder={t('machinery.fuel.issue.kvartalPlaceholder', terms)}
          emptyText={t('machinery.fuel.issue.notFound')}
        />
      )}
    </Field>
  );

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      // The fields the user changed: the machine put in by the effect above is a start value (Q722 a).
      dirty={Object.keys(form.formState.dirtyFields).length > 0}
      busy={isBusy}
      variant="confirm"
      overlay="import"
      width="movement"
      grows
      title={t('machinery.fuel.issue.title')}
      icon={
        <span className="flex size-[34px] flex-none items-center justify-center rounded-[9px] bg-[#f0f9ff]">
          <Fuel aria-hidden className="size-[18px] text-[#0369a1]" />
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
            disabled={!isComplete}
            loading={inFlight.pending}
            onClick={() => inFlight.run(save)}
          >
            {t('machinery.fuel.issue.save')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <div>
          <div id="fuel-issue-to" className="mb-1.5 text-label font-semibold text-ink-2">
            {t('machinery.fuel.issue.to')}
          </div>
          <div role="radiogroup" aria-labelledby="fuel-issue-to" className="flex gap-2">
            {TARGETS.map((target) => (
              <button
                key={target}
                type="button"
                role="radio"
                aria-checked={values.target === target}
                onClick={() => form.setValue('target', target, { shouldDirty: true })}
                // P:3831-3834: flex 1, r 10, 9px 10px, 12.5px / 700; the chosen one green.
                className={cn(
                  'flex-1 cursor-pointer rounded-[10px] border px-[10px] py-[9px] text-[12.5px] font-bold',
                  values.target === target
                    ? 'border-[#16a34a] bg-[#f0fdf4] text-[#166534]'
                    : 'border-[#e2e8f0] bg-surface text-[#334155]',
                )}
              >
                {t(`machinery.fuel.issue.targets.${target}`)}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label={t('machinery.fuel.purchase.tank')} required size="compact">
            {(control) => (
              <div>
                <Select
                  {...control}
                  {...form.register('tankId', { onChange: () => form.setValue('parcelId', '') })}
                >
                  {tanks.map((item) => (
                    <option key={item.id} value={item.id}>
                      {t('machinery.fuel.purchase.tankOption', { name: item.name, farm: farmName })}
                    </option>
                  ))}
                </Select>
                {tank && (
                  <p className="mt-1 text-[10.5px] text-[#94a3b8]">
                    {t('machinery.fuel.issue.left', { litres: litres(tank.leftMilli) })}
                  </p>
                )}
              </div>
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
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label={t('machinery.fuel.purchase.litres')} required size="compact">
            {(control) => (
              <Input
                {...control}
                {...form.register('litres')}
                inputMode="decimal"
                placeholder={t('machinery.fuel.issue.litresPlaceholder')}
                className="tnum"
              />
            )}
          </Field>
          {isMachine && (
            <Field
              label={t('machinery.fuel.issue.machine')}
              required
              size="compact"
              error={errors.machineId?.message}
            >
              {(control) => (
                <Select
                  {...control}
                  {...form.register('machineId', {
                    onChange: () => form.setValue('workEntryId', ''),
                  })}
                >
                  {(machines ?? []).map((machine) => (
                    <option key={machine.id} value={machine.id}>
                      {machine.name}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          )}
          {values.target === 'OBJECT' && (
            <Field
              label={t('machinery.fuel.issue.object')}
              required
              size="compact"
              error={errors.objectName?.message}
            >
              {(control) => (
                <Input
                  {...control}
                  {...form.register('objectName')}
                  placeholder={t('machinery.fuel.issue.objectPlaceholder')}
                />
              )}
            </Field>
          )}
          {values.target === 'EXTERNAL' && (
            <Field
              label={t('machinery.fuel.issue.person')}
              required
              size="compact"
              error={errors.partyId?.message}
            >
              {(control) => (
                <FormSearchSelect
                  {...control}
                  control={form.control}
                  name="partyId"
                  options={partyOptions}
                  placeholder={t('machinery.fuel.issue.personPlaceholder')}
                  emptyText={t('machinery.fuel.issue.notFound')}
                  loading={quickParty.isPending}
                  add={{
                    fullLabel: t('machinery.fuel.issue.addPerson'),
                    onFull: () => setIsAddingParty(true),
                    quickLabel: (name) => t('machinery.fuel.issue.quickPerson', { name }),
                    onQuick: quickParty.add,
                  }}
                />
              )}
            </Field>
          )}
        </div>
        {isMachine && entries.length > 0 && (
          <Field
            label={t('machinery.fuel.issue.link')}
            size="compact"
            error={errors.workEntryId?.message}
          >
            {(control) => (
              <Select {...control} {...form.register('workEntryId')}>
                <option value="">{t('machinery.fuel.issue.noLink')}</option>
                {entries.map((row) => (
                  <option key={row.id} value={row.id}>
                    {t('machinery.fuel.issue.linkOption', {
                      docNo: row.docNo,
                      task: row.taskName,
                      date: formatDate(row.workDate),
                    })}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        )}
        {isMachine && entry && (
          <p className="rounded-[10px] border border-[#bbf7d0] bg-[#f0fdf4] px-3 py-2 text-[12px] font-semibold text-[#166534]">
            {t('machinery.fuel.issue.fromEntry', { ...terms, parcel: entryParcel ?? '—' })}
          </p>
        )}
        {kvartalPicker}
        {askLate && values.target !== 'EXTERNAL' && (
          <Field
            label={t('machinery.fuel.issue.lateReason')}
            required
            size="compact"
            error={errors.lateReason?.message}
          >
            {(control) => (
              <Input
                {...control}
                {...form.register('lateReason')}
                maxLength={REASON_MAX}
                placeholder={t('machinery.fuel.issue.latePlaceholder')}
              />
            )}
          </Field>
        )}
        {isOver && (
          <Callout tone="danger" className="font-semibold">
            {t('machinery.fuel.issue.over')}
          </Callout>
        )}
        <p className="text-[11.5px] leading-normal text-[#64748b]">
          {t('machinery.fuel.issue.note')}
        </p>
      </div>
      {isAddingParty && (
        <PartyFormDialog
          open
          onOpenChange={setIsAddingParty}
          type="CUSTOMER"
          farmId={farmId}
          party={null}
          canDelete={false}
          onDelete={() => undefined}
          onSaved={(party) => pickParty(party.id)}
        />
      )}
    </Modal>
  );
}
