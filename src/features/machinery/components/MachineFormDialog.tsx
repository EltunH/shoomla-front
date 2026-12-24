import { Tractor } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  fromScaled,
  isDecimal,
  MILLI,
  QEPIK_PER_MANAT,
  toScaled,
  useEmployeesQuery,
  type Employee,
} from '@/features/field-work';
import { todayIso } from '@/features/plantings';
import { machineTypeName, useNewStaff } from '@/features/registry';
import { errorMessageKey, isApiError } from '@/shared/api';
import { useRetryKey } from '@/shared/hooks/useRetryKey';
import { cn } from '@/shared/lib/cn';
import { formatNumber } from '@/shared/lib/format';
import { isMoney } from '@/shared/lib/isMoney';
import { similarKey } from '@/shared/lib/nameKeys';
import { useChanged } from '@/shared/lib/useChanged';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, DialogClose, Field, Input, Modal, SearchSelect, Select, toast } from '@/shared/ui';
import {
  useCreateMachineMutation,
  useCreateMachineTypeMutation,
  useUpdateMachineMutation,
} from '../api/useMachineryMutations';
import { useMachineTypes } from '../api/useMachineryQueries';
import type {
  CreateMachineBody,
  MachineClass,
  MachineDetail,
  MachineType,
  UpdateMachineBody,
} from '../schemas';

/** MACHINERY_LIMIT (backend machinery.constant.ts:43-53): name 120, model 200, the year from 1900, life 1..100. */
const NAME_MAX = 120;
const MODEL_MAX = 200;
const YEAR_MIN = 1900;
const LIFE_MAX = 100;
const LIFE_DEFAULT = 10;
/** P:16852 `mxOk`: a name of two characters at least. */
const NAME_MIN = 2;
const CLASSES: readonly MachineClass[] = ['SELF_PROPELLED', 'IMPLEMENT'];

/** The milli fields: hours, the service target, litres per hour, litres of the tank (× 1000). */
const MILLI_FIELDS = ['baseHours', 'nextService', 'fuelNorm', 'sprayerTank'] as const;
type MilliField = (typeof MILLI_FIELDS)[number];
const API_KEY = {
  baseHours: 'baseHoursMilli',
  nextService: 'nextServiceMilli',
  fuelNorm: 'fuelNormMilli',
  sprayerTank: 'sprayerTankMilli',
} as const;

type Draft = Record<MilliField, string> & {
  machineClass: MachineClass;
  name: string;
  typeId: string;
  newType: string;
  model: string;
  buyYear: string;
  buyPrice: string;
  lifeYears: string;
  inspection: string;
  driverId: string;
};
type ErrorKey = keyof Draft;

/** The most a buy price may be, in qəpik (BE money.constant.ts:8). */
const PRICE_MAX = 100_000_000_000;

/** The backend's `details.field` → the form field it names. */
const FIELD_OF: Record<string, ErrorKey> = {
  name: 'name',
  typeId: 'typeId',
  model: 'model',
  buyYear: 'buyYear',
  buyPrice: 'buyPrice',
  lifeYears: 'lifeYears',
  baseHoursMilli: 'baseHours',
  nextServiceMilli: 'nextService',
  fuelNormMilli: 'fuelNorm',
  sprayerTankMilli: 'sprayerTank',
  inspectionDueOn: 'inspection',
  driverId: 'driverId',
};

/** A stored milli figure as typed text; none or 0 is empty (P:11267 `||''`). */
const milliText = (value: number | null | undefined) => (value ? fromScaled(value, MILLI) : '');

/** «Yeni …» (P:11162: this year, life 10, the rest empty); the edit prefills its five fields (P:11267). */
function draftOf(machineClass: MachineClass, machine: MachineDetail | null): Draft {
  return {
    machineClass,
    name: '',
    typeId: '',
    newType: '',
    model: '',
    buyYear: todayIso().slice(0, 4),
    buyPrice: '',
    lifeYears: String(LIFE_DEFAULT),
    baseHours: '',
    nextService: milliText(machine?.nextServiceMilli),
    fuelNorm: milliText(machine?.fuelNormMilli),
    sprayerTank: milliText(machine?.sprayerTankMilli),
    inspection: machine?.inspectionDueOn ?? '',
    driverId: machine?.driverId ?? '',
  };
}

/** The select's order (P:11140): the system types as the backend seeds them, the farm's own next, «Digər» last. */
const rankOf = (type: MachineType) =>
  type.systemKey === null ? 1 : type.systemKey.startsWith('OTHER_') ? 2 : 0;

type Props = {
  farmId: string;
  /** Add: the class the form opens on (the open tab). */
  machineClass: MachineClass;
  /** Edit: the opened card (self-propelled only, TX2-20); null adds. */
  machine?: MachineDetail | null;
  onClose: () => void;
  /** The new machine's id (the expense drawer selects it, TX4-37). */
  onCreated?: (machineId: string) => void;
};

/**
 * «Yeni özügedən texnika» / «Yeni aqreqat» / «{ad} — redaktə» (P:3710-3747, P:11134-11179, map Machinery Logic §7). The
 * add writes the card (`POST /v1/machines`), the edit only the five fields the prototype offers, the changed ones
 * (`PATCH`, emptied → null). A changed form asks before it closes (owner Q717 a).
 */
export function MachineFormDialog({
  farmId,
  machineClass,
  machine = null,
  onClose,
  onCreated,
}: Props) {
  const { t } = useTranslation();
  const isEdit = machine !== null;
  const types = useMachineTypes(farmId);
  const employees = useEmployeesQuery(farmId);
  const staff = useNewStaff();
  const create = useCreateMachineMutation();
  const update = useUpdateMachineMutation();
  const createType = useCreateMachineTypeMutation();
  const inFlight = useInFlight();
  const typeFlight = useInFlight();
  const retryKey = useRetryKey();
  const [draft, setDraft] = useState(() => draftOf(machine?.machineClass ?? machineClass, machine));
  const [errors, setErrors] = useState<Partial<Record<ErrorKey, string>>>({});
  // The raw type pick, not the shown first type (that one arrives with the type list, not from the user).
  const dirty = useChanged(...Object.values(draft).map((value) => value.trim()));
  const set = (next: Partial<Draft>) => {
    setDraft((current) => ({ ...current, ...next }));
    // A field's error goes once the field is changed.
    setErrors(
      (current) =>
        Object.fromEntries(Object.entries(current).filter(([key]) => !(key in next))) as Partial<
          Record<ErrorKey, string>
        >,
    );
  };

  const isSelf = draft.machineClass === 'SELF_PROPELLED';
  const classTypes = (types.data ?? [])
    .filter((type) => type.machineClass === draft.machineClass)
    .map((type, index) => ({ type, index }))
    .sort((a, b) => rankOf(a.type) - rankOf(b.type) || a.index - b.index)
    .map(({ type }) => type);
  const firstType = (of: MachineClass) =>
    (types.data ?? [])
      .filter((type) => type.machineClass === of)
      .sort((a, b) => rankOf(a) - rankOf(b))[0]?.id ?? '';
  // The select shows the class's first type until one is picked (TX-Q1: the type sent is the one shown).
  const typeId = draft.typeId || firstType(draft.machineClass);
  const thisYear = Number(todayIso().slice(0, 4));

  const drivers = (employees.data ?? []).filter((person) => person.active && person.isDriver);
  const rate = (qepik: number) => formatNumber(qepik / QEPIK_PER_MANAT);
  // P:11158: the pay mode in the label; the rate left out when the backend masks it.
  const driverLabel = (person: Employee) => {
    if (person.payMode === 'HOURLY')
      return person.hourRate === null
        ? t('machinery.form.driverHourlyMasked', { name: person.name })
        : t('machinery.form.driverHourly', { name: person.name, rate: rate(person.hourRate) });
    if (person.payMode === 'DAILY')
      return person.dayRate === null
        ? t('machinery.form.driverDailyMasked', { name: person.name })
        : t('machinery.form.driverDaily', { name: person.name, rate: rate(person.dayRate) });
    return t('machinery.form.driverMonthly', { name: person.name });
  };

  // Q310 a: the full staff form; the saved person goes into «Sürücü».
  const staffAdd = staff.add(farmId, (driverId) => set({ driverId }));

  const name = draft.name.trim();
  const price = draft.buyPrice.trim();
  const isPriceOver = toScaled(price, QEPIK_PER_MANAT) > PRICE_MAX;
  const isReady =
    isEdit ||
    (name.length >= NAME_MIN && isDecimal(price) && toScaled(price, 100) > 0 && !isPriceOver);

  const addType = () => {
    const typed = draft.newType.trim();
    if (!typed) return;
    const key = similarKey(typed);
    const named = (list: readonly MachineType[]) =>
      list.find(
        (type) =>
          type.machineClass === draft.machineClass &&
          (similarKey(type.name) === key || similarKey(machineTypeName(type, t)) === key),
      );
    const known = named(classTypes);
    // P:11145: a name the class has picks it, no write and no toast.
    if (known) {
      set({ typeId: known.id, newType: '' });
      return;
    }
    typeFlight.run(async () => {
      try {
        const made = await createType.mutateAsync({
          clientUuid: crypto.randomUUID(),
          farmId,
          machineClass: draft.machineClass,
          name: typed,
        });
        set({ typeId: made.id, newType: '' });
        toast.success(t('machinery.form.typeSaved'));
      } catch (error) {
        // Added by someone else meanwhile: the list read again holds it.
        const fresh =
          isApiError(error) && error.rule === '3.10.5-unique'
            ? named((await types.refetch()).data ?? [])
            : undefined;
        if (fresh) set({ typeId: fresh.id, newType: '' });
        else toast.error(t(errorMessageKey(error)));
      }
    });
  };

  /** The milli fields as the API wants them: empty or 0 → none, else × 1000; 'bad' for an unreadable number. */
  const milliOf = (field: MilliField) => {
    const raw = draft[field].trim();
    if (raw === '') return null;
    if (!isDecimal(raw)) return 'bad' as const;
    return toScaled(raw, MILLI) || null;
  };

  /** The local checks the backend would refuse with 422 (create-machine-request.dto.ts, machine.service.ts:383-393). */
  const check = () => {
    const found: Partial<Record<ErrorKey, string>> = {};
    const shown = isSelf ? MILLI_FIELDS : (['sprayerTank'] as const);
    const fields = isEdit ? MILLI_FIELDS.filter((field) => field !== 'baseHours') : shown;
    for (const field of fields)
      if (milliOf(field) === 'bad') found[field] = t('machinery.form.errors.number');
    if (!isEdit) {
      const year = draft.buyYear.trim();
      if (year !== '' && !(/^\d+$/.test(year) && +year >= YEAR_MIN && +year <= thisYear))
        found.buyYear = t('machinery.form.errors.buyYear', { thisYear });
      const life = draft.lifeYears.trim();
      if (life !== '' && life !== '0' && !(/^\d+$/.test(life) && +life <= LIFE_MAX))
        found.lifeYears = t('machinery.form.errors.lifeYears');
      if (!isMoney(price)) found.buyPrice = t('validation.moneyDecimals');
    }
    setErrors(found);
    return Object.keys(found).length === 0;
  };

  const onError = (error: unknown) => {
    const key = isApiError(error) && error.status === 422 ? FIELD_OF[error.field ?? ''] : undefined;
    if (!key) {
      toast.error(t(errorMessageKey(error)));
      return;
    }
    const text =
      key === 'buyYear'
        ? t('machinery.form.errors.buyYear', { thisYear })
        : key === 'lifeYears'
          ? t('machinery.form.errors.lifeYears')
          : key === 'driverId'
            ? t('machinery.form.errors.driver')
            : key === 'typeId'
              ? t('machinery.form.errors.type')
              : t(errorMessageKey(error));
    setErrors((current) => ({ ...current, [key]: text }));
  };

  const submitAdd = () => {
    const engine = Object.fromEntries(
      (isSelf ? MILLI_FIELDS : (['sprayerTank'] as const)).flatMap((field) => {
        const value = milliOf(field);
        return typeof value === 'number' ? [[API_KEY[field], value]] : [];
      }),
    );
    const year = draft.buyYear.trim();
    const life = draft.lifeYears.trim();
    const model = draft.model.trim();
    const body: Omit<CreateMachineBody, 'clientUuid'> = {
      farmId,
      name,
      machineClass: draft.machineClass,
      typeId,
      ...(model && { model }),
      // P:11164: an empty year is this year; an empty life or 0 is 10.
      buyYear: year === '' ? thisYear : Number(year),
      buyPrice: toScaled(price, QEPIK_PER_MANAT),
      lifeYears: life === '' || life === '0' ? LIFE_DEFAULT : Number(life),
      ...engine,
      ...(isSelf && draft.inspection && { inspectionDueOn: draft.inspection }),
      ...(isSelf && draft.driverId && { driverId: draft.driverId }),
    };
    inFlight.run(() =>
      create.mutateAsync({ ...body, clientUuid: retryKey(body) }).then((card) => {
        toast.success(t('machinery.form.created'));
        onCreated?.(card.id);
        onClose();
      }, onError),
    );
  };

  const submitEdit = (card: MachineDetail) => {
    const now = {
      nextServiceMilli: milliOf('nextService'),
      fuelNormMilli: milliOf('fuelNorm'),
      inspectionDueOn: draft.inspection || null,
      sprayerTankMilli: milliOf('sprayerTank'),
      driverId: draft.driverId || null,
    };
    const changed = Object.fromEntries(
      Object.entries(now).filter(
        ([key, value]) => (card[key as keyof typeof now] ?? null) !== value,
      ),
    ) as Partial<UpdateMachineBody>;
    // P:11166: nothing changed writes nothing.
    if (Object.keys(changed).length === 0) {
      toast.success(t('machinery.form.noChange'));
      onClose();
      return;
    }
    inFlight.run(() =>
      update
        .mutateAsync({
          machineId: card.id,
          body: { farmId, updatedAt: card.updatedAt, ...changed },
        })
        .then(() => {
          toast.success(t('machinery.form.updated'));
          onClose();
        }, onError),
    );
  };

  const submit = () => {
    if (!isReady || !check()) return;
    if (machine) submitEdit(machine);
    else submitAdd();
  };

  const numberField = (
    field: MilliField | 'buyYear' | 'buyPrice' | 'lifeYears',
    placeholder?: string,
    required = false,
  ) => (
    <Field
      label={t(`machinery.form.${field}`)}
      size="compact"
      required={required}
      error={field === 'buyPrice' && isPriceOver ? t('validation.overLimit') : errors[field]}
    >
      {(control) => (
        <Input
          {...control}
          inputMode="decimal"
          className="tabular-nums"
          {...(placeholder && { placeholder })}
          value={draft[field]}
          onChange={(event) => set({ [field]: event.target.value })}
        />
      )}
    </Field>
  );

  const engineFields = (
    <>
      {isSelf && !isEdit && numberField('baseHours', t('machinery.form.placeholders.baseHours'))}
      {isSelf && numberField('nextService', t('machinery.form.placeholders.nextService'))}
      {isSelf && numberField('fuelNorm', t('machinery.form.placeholders.fuelNorm'))}
      {isSelf && (
        <Field label={t('machinery.form.inspection')} size="compact" error={errors.inspection}>
          {(control) => (
            <Input
              {...control}
              type="date"
              value={draft.inspection}
              onChange={(event) => set({ inspection: event.target.value })}
            />
          )}
        </Field>
      )}
      {numberField('sprayerTank', t('machinery.form.placeholders.sprayerTank'))}
    </>
  );

  const title = machine
    ? t('machinery.form.titleEdit', { name: machine.name })
    : t(isSelf ? 'machinery.form.titleMachine' : 'machinery.form.titleImplement');

  return (
    <>
      <Modal
        open
        onOpenChange={(open) => !open && onClose()}
        dirty={dirty}
        busy={inFlight.pending || typeFlight.pending}
        variant="confirm"
        overlay="import"
        width="movement"
        grows={!isEdit}
        maxHeight="85vh"
        title={title}
        icon={
          <span className="flex size-[34px] flex-none items-center justify-center rounded-[9px] bg-brand-50">
            <Tractor aria-hidden className="size-[18px] text-brand-600" />
          </span>
        }
        footer={
          <>
            <DialogClose asChild>
              <Button variant="secondary" size="lg" disabled={inFlight.pending}>
                {t('machinery.form.cancel')}
              </Button>
            </DialogClose>
            <Button
              size="lg"
              aria-disabled={!isReady}
              loading={inFlight.pending}
              onClick={submit}
              // P:16852: grey and «not-allowed» until the rule holds; a click then does nothing.
              className={cn(!isReady && 'cursor-not-allowed bg-disabled hover:bg-disabled')}
            >
              {t(isEdit ? 'machinery.form.save' : 'machinery.form.add')}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-[14px]">
          {isEdit && <p className="text-label text-muted">{t('machinery.form.editNote')}</p>}
          {!isEdit && (
            <div>
              <div id="machine-class-label" className="mb-1.5 text-label font-semibold text-ink-2">
                {t('machinery.form.class')}
              </div>
              <div
                role="radiogroup"
                aria-labelledby="machine-class-label"
                className="grid grid-cols-2 gap-2"
              >
                {CLASSES.map((item) => (
                  <button
                    key={item}
                    type="button"
                    role="radio"
                    aria-checked={draft.machineClass === item}
                    onClick={() => set({ machineClass: item, typeId: firstType(item) })}
                    // P:3715-3720: 50 high, r 10, the chosen one green with a 3px ring.
                    className={cn(
                      'cursor-pointer rounded-[10px] border px-[10px] py-[9px] text-start',
                      draft.machineClass === item
                        ? 'border-brand-600 bg-brand-50 shadow-[0_0_0_3px_#16a34a22]'
                        : 'border-border bg-surface',
                    )}
                  >
                    <span className="block text-[13px] font-bold text-ink">
                      {t(`machinery.form.classes.${item}.title`)}
                    </span>
                    <span className="block text-[10px] text-subtle">
                      {t(`machinery.form.classes.${item}.sub`)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
          <div
            className={cn('grid grid-cols-1 gap-3', isEdit ? 'lg:grid-cols-2' : 'lg:grid-cols-5')}
          >
            {!isEdit && (
              <>
                <div className="lg:col-span-5">
                  <Field
                    label={t('machinery.form.name')}
                    size="compact"
                    required
                    error={errors.name}
                  >
                    {(control) => (
                      <Input
                        {...control}
                        maxLength={NAME_MAX}
                        placeholder={t('machinery.form.placeholders.name')}
                        value={draft.name}
                        onChange={(event) => set({ name: event.target.value })}
                      />
                    )}
                  </Field>
                </div>
                <div>
                  <Field label={t('machinery.form.type')} size="compact" error={errors.typeId}>
                    {(control) => (
                      <Select
                        {...control}
                        value={typeId}
                        onChange={(event) => set({ typeId: event.target.value })}
                      >
                        {classTypes.map((type) => (
                          <option key={type.id} value={type.id}>
                            {machineTypeName(type, t)}
                          </option>
                        ))}
                      </Select>
                    )}
                  </Field>
                  <div className="mt-1.5 flex gap-1.5">
                    <Input
                      aria-label={t('machinery.form.newType')}
                      placeholder={t('machinery.form.newType')}
                      maxLength={NAME_MAX}
                      value={draft.newType}
                      onChange={(event) => set({ newType: event.target.value })}
                      className="min-w-0 text-label"
                    />
                    <Button
                      variant="secondary"
                      loading={typeFlight.pending}
                      onClick={addType}
                      // P:3725: #f1f5f9, 12.5px / 600, r 8, padding 7px 12px.
                      className="flex-none rounded-[8px] border-0 bg-divider px-3 py-[7px] text-[12.5px] font-semibold text-ink-2"
                    >
                      {t('machinery.form.newTypeAdd')}
                    </Button>
                  </div>
                </div>
                <Field label={t('machinery.form.model')} size="compact" error={errors.model}>
                  {(control) => (
                    <Input
                      {...control}
                      maxLength={MODEL_MAX}
                      placeholder={t('machinery.form.placeholders.model')}
                      value={draft.model}
                      onChange={(event) => set({ model: event.target.value })}
                    />
                  )}
                </Field>
                {numberField('buyYear')}
                {numberField('buyPrice', t('machinery.form.placeholders.buyPrice'), true)}
                {numberField('lifeYears')}
              </>
            )}
            {engineFields}
            {isSelf && (
              <div className={isEdit ? 'lg:col-span-2' : 'lg:col-span-5'}>
                <Field
                  label={t('machinery.form.driver')}
                  labelHint={t('machinery.form.driverHint')}
                  size="compact"
                  error={errors.driverId}
                  // P:11160: the orchard has no driver: where to mark one (the list itself shows only the add row).
                  {...(employees.data &&
                    drivers.length === 0 && { hint: t('machinery.form.driverEmpty') })}
                >
                  {(control) => (
                    <SearchSelect
                      {...control}
                      options={drivers.map((person) => ({
                        value: person.id,
                        label: driverLabel(person),
                      }))}
                      value={draft.driverId}
                      onChange={(driverId) => set({ driverId })}
                      placeholder={t('machinery.form.placeholders.driver')}
                      emptyText={t('machinery.form.driverNoMatch')}
                      {...(staffAdd && { add: staffAdd })}
                    />
                  )}
                </Field>
              </div>
            )}
          </div>
        </div>
      </Modal>
      {staff.dialog}
    </>
  );
}
