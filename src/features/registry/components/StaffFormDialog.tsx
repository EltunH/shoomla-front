import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { useAccess, useSelectedFarm } from '@/features/farm-scope';
import { errorMessageKey, isApiError } from '@/shared/api';
import { isMoney } from '@/shared/lib/isMoney';
import { useChanged } from '@/shared/lib/useChanged';
import { Field, Input, Select, toast } from '@/shared/ui';
import { useCreateCatalogRow, useUpdateCatalogRow } from '../api/catalogApi';
import { staffSource } from '../api/staffApi';
import { canWriteSalary } from '../permissions';
import { NAME_MAX, PARTY_TEXT_MAX, PAY_MAX, catalogDuplicateSchema } from '../schemas';
import { staffRefusal } from '../staffText';
import type { StaffCreate, StaffFields, StaffGender, StaffPayMode, StaffRow } from '../types';
import { isUniqueClash } from '../uniqueClash';
import { CatalogFormModal } from './CatalogFormModal';
import { useSimilarNames } from '../api/useSimilarNames';
import { SimilarNameNote } from './SimilarNameNote';

const NAME_MIN = 2;
const QEPIK = 100;

type StaffFormDialogProps = {
  row: StaffRow | null;
  onClose: () => void;
  onDelete?: ((row: StaffRow) => void) | undefined;
  /** The orchard a new person belongs to (a cascade entry names its own); none = the selected one (P:16523). */
  farmId?: string | undefined;
  /** The saved person, for the form that opened this one (owner Q310 a). */
  onCreated?: ((row: StaffRow) => void) | undefined;
  /** The kind a create starts on (the category form's «Növ» switches here, owner Q307 a). */
  initialKind?: Kind | undefined;
  /** «Növ» offers «Günəmuzd» (a create by a category writer, Q307 a); picking it switches to the category form. */
  onDaily?: (() => void) | undefined;
};

/** Number fields keep digits, «.» and «,» only (P:16423): «abc» → '', «-5» → «5». */
const amountFilter = (value: string) => value.replace(/[^\d.,]/g, '');
const isAmount = (value: string) =>
  /^\d+([.,]\d+)?$/.test(value) && Number(value.replace(',', '.')) > 0;
const toQepik = (value: string) => Math.round(Number(value.replace(',', '.')) * QEPIK);
const isOverCap = (value: string) => isAmount(value) && toQepik(value) > PAY_MAX;
const fromQepik = (value: number | null) => (value ? String(value / QEPIK) : '');

/**
 * `_pdClean` (P:16400): an en / em dash is «-», only digits and the first «-», each part at most 2 digits («a1–5x» →
 * «1-5», «156-965» → «15-96»).
 */
function cleanPayday(raw: string) {
  const text = raw.replace(/[–—]/g, '-').replace(/[^\d-]/g, '');
  const dash = text.indexOf('-');
  if (dash < 0) return text.slice(0, 2);
  return `${text.slice(0, dash).slice(0, 2)}-${text
    .slice(dash + 1)
    .replace(/-/g, '')
    .slice(0, 2)}`;
}

/** `_pdErr` (P:16401-16403): the input check the form shows while typing; the backend decides again (AN-246). */
function paydayError(payday: string) {
  if (!payday) return null;
  const match = /^(\d{1,2})(?:-(\d{1,2}))?$/.exec(payday);
  if (!match) return 'format';
  const from = Number(match[1]);
  const to = match[2] === undefined ? from : Number(match[2]);
  if (from < 1 || from > 31 || to < 1 || to > 31) return 'range';
  if (to < from) return 'order';
  return to - from > 7 ? 'span' : null;
}

type Kind = 'MONTHLY' | 'DRIVER';
type FormKey =
  | 'kind'
  | 'kindMonthly'
  | 'kindDriver'
  | 'name'
  | 'namePlaceholder'
  | 'surname'
  | 'surnamePlaceholder'
  | 'gender'
  | 'position'
  | 'positionPlaceholder'
  | 'payMode'
  | `mode.${StaffPayMode}`
  | 'hourRate'
  | 'hourRatePlaceholder'
  | 'dayRate'
  | 'dayRatePlaceholder'
  | 'salary'
  | 'salaryPlaceholder'
  | 'payday'
  | 'paydayPlaceholder'
  | 'salaryLocked'
  | 'hiredOn'
  | 'leftOn';

/**
 * «Yeni işçi» / «Redaktə — işçi» (P:16360-16384, P:16399-16435, P:16484-16489, P:16540-16550): the worker form's
 * named-staff variant. The title follows the kind and «Növ» is a create's only (owner Q307 a; «Günəmuzd» joins with
 * RS2b); a driver has no position and pays by the day, the hour or the month (AN-63); the monthly pay needs the salary
 * and the pay days, the hire day is optional. A switched-off person's leave day is edited here, not before the hire day
 * (Q306 b, 3.10-registry.md:158). The full name is unique per orchard among persons and day-labour categories: the
 * backend's 422 `3.10.5-unique` is a field error naming the existing one (Q304 a, :93). On an edit the salary, the pay
 * day and the move into or out of monthly pay are the Sahib's and the Mühasib's (W8-26, BW4): the Manager sees them
 * disabled with one hint (Q469 a); a back-dated day the backend refuses him (403 `3.10.5-pending-salary`) shows on its
 * date field (Q470 a, no date rule here). An amount the backend hides from the caller (its key left out) is locked, not
 * required and never sent, so the stored one stays; a new pay mode still asks its own amount. The leave day of a person
 * already out is refused by the backend today (sync a2.md R1): the field says how to correct it.
 */
export function StaffFormDialog({
  row,
  onClose,
  onDelete,
  farmId,
  onCreated,
  initialKind,
  onDaily,
}: StaffFormDialogProps) {
  const { t } = useTranslation();
  const { farms } = useCurrentUser();
  const access = useAccess();
  const selected = useSelectedFarm().farmId;
  const targetFarm = row?.farmId ?? farmId ?? selected;
  const farmName = farms.find((farm) => farm.id === targetFarm)?.name ?? '';
  const create = useCreateCatalogRow(staffSource);
  const update = useUpdateCatalogRow(staffSource);
  const [kind, setKind] = useState<Kind>(row?.isDriver ? 'DRIVER' : (initialKind ?? 'MONTHLY'));
  const [name, setName] = useState(row?.firstName ?? '');
  const [surname, setSurname] = useState(row?.surname ?? '');
  const similar = useSimilarNames(
    '/employees',
    targetFarm,
    [name.trim(), surname.trim()].filter(Boolean).join(' '),
    row?.id,
  );
  const [gender, setGender] = useState<StaffGender>(row?.gender ?? 'MALE');
  const [position, setPosition] = useState(row?.position ?? '');
  // A driver starts on the day wage (P:16378), a monthly person is monthly.
  const [payMode, setPayMode] = useState<StaffPayMode>(
    row?.payMode ?? (initialKind === 'DRIVER' ? 'DAILY' : 'MONTHLY'),
  );
  const [salary, setSalary] = useState(fromQepik(row?.salary ?? null));
  const [payday, setPayday] = useState(row?.payday ?? '');
  const [hourRate, setHourRate] = useState(fromQepik(row?.hourRate ?? null));
  const [dayRate, setDayRate] = useState(fromQepik(row?.dayRate ?? null));
  const [hiredOn, setHiredOn] = useState(row?.hiredOn ?? '');
  const [leftOn, setLeftOn] = useState(row?.leftOn ?? '');
  const [nameError, setNameError] = useState<string>();
  const [leftError, setLeftError] = useState<string>();
  const [hireError, setHireError] = useState<string>();
  const [modeError, setModeError] = useState<string>();
  const dirty = useChanged(
    kind,
    name.trim(),
    surname.trim(),
    gender,
    position.trim(),
    payMode,
    salary,
    payday,
    hourRate,
    dayRate,
    hiredOn,
    leftOn,
  );

  const isDriver = kind === 'DRIVER';
  const isMonthly = payMode === 'MONTHLY';
  // The Manager's edit: salary, pay day and the monthly switch stay as stored (a create is the Registry create right).
  const lockPay = row !== null && !canWriteSalary(access);
  // The leave day of a switched-off person only (Q306 b); an active one leaves through the switch.
  const hasLeftOn = row !== null && !row.active;
  // The amount of the stored mode when the backend hides it.
  const amountHidden =
    row !== null && payMode === row.payMode && (isMonthly ? row.salaryHidden : row.ratesHidden);
  const amount = isMonthly ? salary : payMode === 'HOURLY' ? hourRate : dayRate;
  // The stored pay days go back as they are: none, or a text older than the format rule (BE `checkedPayday`).
  const isPaydayStored = row?.payMode === 'MONTHLY' && payday === (row.payday ?? '');
  const payError = isPaydayStored ? null : paydayError(payday);
  const orderError =
    hasLeftOn && isMonthly && hiredOn && leftOn && leftOn < hiredOn
      ? t('registry.catalog.staff.form.leftBeforeHire')
      : undefined;
  const canSave =
    name.trim().length >= NAME_MIN &&
    targetFarm !== null &&
    (amountHidden || (isAmount(amount) && isMoney(amount) && !isOverCap(amount))) &&
    (!isMonthly || isPaydayStored || (payday.length > 0 && payError === null)) &&
    // A person switched off before leave days were kept has none.
    (!hasLeftOn || ((leftOn !== '' || row.leftOn === null) && !orderError));

  // The hire day only when given: the backend writes the orchard's today on a create without one and never clears a
  // written day (422 `3.10.5-hired`, BE employee.service.ts:166-171), so an empty field leaves the key out.
  const keepsSalary = row?.salaryHidden === true && (!isMonthly || amountHidden);
  const keepsRates = row?.ratesHidden === true && (isMonthly || amountHidden);
  const fields = () =>
    ({
      name: name.trim(),
      surname: surname.trim() || null,
      gender,
      position: isDriver ? null : position.trim() || null,
      payMode,
      ...(keepsSalary ? {} : { salary: isMonthly ? toQepik(salary) : null }),
      payday: isMonthly ? payday || null : null,
      ...(keepsRates
        ? {}
        : {
            hourRate: payMode === 'HOURLY' ? toQepik(hourRate) : null,
            dayRate: payMode === 'DAILY' ? toQepik(dayRate) : null,
          }),
      ...(isMonthly && hiredOn ? { hiredOn } : {}),
    }) satisfies Omit<StaffFields, 'farmId' | 'isDriver'>;

  /** A create leaves an unused optional key out (openapi: optional, not nullable; C3-4). */
  const createBody = (farm: string): StaffCreate => {
    const {
      surname: last,
      position: job,
      salary: month,
      payday: days,
      hourRate: hour,
      dayRate: day,
      ...rest
    } = fields();
    return {
      farmId: farm,
      isDriver,
      ...rest,
      ...(last ? { surname: last } : {}),
      ...(job ? { position: job } : {}),
      ...(month ? { salary: month } : {}),
      ...(days ? { payday: days } : {}),
      ...(hour ? { hourRate: hour } : {}),
      ...(day ? { dayRate: day } : {}),
    };
  };

  const handleError = (error: unknown) => {
    if (isUniqueClash(error)) {
      const existing = catalogDuplicateSchema.safeParse(error.details).data?.existing;
      const typed = [name.trim(), surname.trim()].filter(Boolean).join(' ');
      setNameError(t('registry.catalog.staff.form.duplicate', { name: existing?.name ?? typed }));
      return;
    }
    const refusal = staffRefusal(error, t);
    if (refusal) {
      if (refusal.field === 'hiredOn') setHireError(refusal.text);
      else if (refusal.field === 'payMode') setModeError(refusal.text);
      // Only a person already out has the field here: the backend moves that day with a switch-off alone.
      else setLeftError(t('registry.catalog.staff.leave.fixed'));
      return;
    }
    // A back-dated hire or leave day of the Manager (the backend names no field: the changed day carries it), with the
    // owner's Q657 a text.
    if (isApiError(error) && error.rule === '3.10.5-pending-salary' && row) {
      if (hiredOn !== (row.hiredOn ?? '')) {
        setHireError(t('registry.catalog.staff.pendingSalary'));
        return;
      }
      if (hasLeftOn && leftOn !== (row.leftOn ?? '')) {
        setLeftError(t('registry.catalog.staff.pendingSalary'));
        return;
      }
    }
    toast.error(t(errorMessageKey(error)));
  };

  const submit = () => {
    if (row) {
      return update.mutateAsync(
        {
          id: row.id,
          body: {
            ...fields(),
            updatedAt: row.updatedAt,
            ...(hasLeftOn && leftOn ? { active: false, leftOn } : {}),
          },
        },
        {
          // «{name} yeniləndi» also for an unchanged save (P:16489).
          onSuccess: (saved) => {
            toast.success(t('registry.toast.updated', { name: saved.name }));
            onClose();
          },
          onError: handleError,
        },
      );
    }
    if (!targetFarm) return;
    return create.mutateAsync(createBody(targetFarm), {
      // A catalogue create toasts «Yadda saxlanıldı» (P:16550, owner Q203 a).
      onSuccess: (saved) => {
        toast.success(t('registry.catalog.saved'));
        onCreated?.(saved);
        onClose();
      },
      onError: handleError,
    });
  };

  const amountField = (
    label: string,
    placeholder: string,
    value: string,
    onChange: (value: string) => void,
    { disabled = false, hint }: { disabled?: boolean; hint?: string } = {},
  ) => {
    const note = amountHidden ? t('registry.catalog.staff.form.amountHidden') : hint;
    return (
      <Field
        label={label}
        required={!amountHidden}
        error={
          isOverCap(value)
            ? t('registry.catalog.workers.form.rateMax')
            : isAmount(value) && !isMoney(value)
              ? t('validation.moneyDecimals')
              : undefined
        }
        {...(note ? { hint: note } : {})}
      >
        {(control) => (
          <Input
            {...control}
            inputMode="decimal"
            disabled={disabled || amountHidden}
            value={amountHidden ? '' : value}
            onChange={(event) => onChange(amountFilter(event.target.value))}
            placeholder={amountHidden ? '—' : placeholder}
          />
        )}
      </Field>
    );
  };
  const f = (key: FormKey) => t(`registry.catalog.staff.form.${key}`);

  return (
    <CatalogFormModal
      title={t(row ? 'registry.catalog.editTitle.staff' : 'registry.catalog.newTitle.staff')}
      isEdit={row !== null}
      canSave={canSave}
      onSubmit={submit}
      onClose={onClose}
      onDelete={row && onDelete ? () => onDelete(row) : undefined}
      dirty={dirty}
    >
      {/* Under the title (P:16899): 11px / 500 #64748b. */}
      <p className="-mt-2 text-[11px] font-medium text-muted">
        {t('registry.catalog.staff.form.farmNote', { farm: farmName })}
      </p>
      {!row && (
        <Field label={f('kind')} required>
          {(control) => (
            <Select
              {...control}
              value={kind}
              onChange={(event) => {
                const next = event.target.value as Kind | 'DAILY';
                if (next === 'DAILY') {
                  onDaily?.();
                  return;
                }
                setKind(next);
                // A driver starts on the day wage (P:16378), a monthly person is monthly.
                setPayMode(next === 'DRIVER' ? 'DAILY' : 'MONTHLY');
              }}
            >
              {onDaily && (
                <option value="DAILY">{t('registry.catalog.workers.form.kindDaily')}</option>
              )}
              <option value="MONTHLY">{f('kindMonthly')}</option>
              <option value="DRIVER">{f('kindDriver')}</option>
            </Select>
          )}
        </Field>
      )}
      <Field label={f('name')} required error={nameError}>
        {(control) => (
          <>
            <Input
              {...control}
              value={name}
              maxLength={NAME_MAX}
              onChange={(event) => {
                setName(event.target.value);
                setNameError(undefined);
              }}
              placeholder={f('namePlaceholder')}
            />
            <SimilarNameNote names={similar} />
          </>
        )}
      </Field>
      <Field label={f('surname')} showOptional>
        {(control) => (
          <Input
            {...control}
            value={surname}
            maxLength={NAME_MAX}
            onChange={(event) => {
              setSurname(event.target.value);
              setNameError(undefined);
            }}
            placeholder={f('surnamePlaceholder')}
          />
        )}
      </Field>
      <Field label={f('gender')} required>
        {(control) => (
          <Select
            {...control}
            value={gender}
            onChange={(event) => setGender(event.target.value as StaffGender)}
          >
            <option value="MALE">{t('registry.catalog.staff.gender.MALE')}</option>
            <option value="FEMALE">{t('registry.catalog.staff.gender.FEMALE')}</option>
          </Select>
        )}
      </Field>
      {isDriver ? (
        <Field label={f('payMode')} required error={modeError}>
          {(control) => (
            <Select
              {...control}
              value={payMode}
              disabled={lockPay && row.payMode === 'MONTHLY'}
              onChange={(event) => {
                setPayMode(event.target.value as StaffPayMode);
                setModeError(undefined);
              }}
            >
              <option value="DAILY">{f('mode.DAILY')}</option>
              <option value="HOURLY">{f('mode.HOURLY')}</option>
              {!(lockPay && row.payMode !== 'MONTHLY') && (
                <option value="MONTHLY">{f('mode.MONTHLY')}</option>
              )}
            </Select>
          )}
        </Field>
      ) : (
        <Field label={f('position')} showOptional>
          {(control) => (
            <Input
              {...control}
              value={position}
              maxLength={PARTY_TEXT_MAX}
              onChange={(event) => setPosition(event.target.value)}
              placeholder={f('positionPlaceholder')}
            />
          )}
        </Field>
      )}
      {payMode === 'HOURLY' &&
        amountField(f('hourRate'), f('hourRatePlaceholder'), hourRate, setHourRate)}
      {payMode === 'DAILY' &&
        amountField(f('dayRate'), f('dayRatePlaceholder'), dayRate, setDayRate)}
      {isMonthly && (
        <>
          {amountField(f('salary'), f('salaryPlaceholder'), salary, setSalary, {
            disabled: lockPay,
            hint: lockPay ? f('salaryLocked') : '',
          })}
          <Field
            label={f('payday')}
            required
            error={payError ? t(`registry.catalog.staff.form.paydayError.${payError}`) : undefined}
          >
            {(control) => (
              <Input
                {...control}
                value={payday}
                disabled={lockPay}
                onChange={(event) => setPayday(cleanPayday(event.target.value))}
                placeholder={f('paydayPlaceholder')}
              />
            )}
          </Field>
          <Field label={f('hiredOn')} showOptional error={hireError}>
            {(control) => (
              <Input
                {...control}
                type="date"
                value={hiredOn}
                onChange={(event) => {
                  setHiredOn(event.target.value);
                  setHireError(undefined);
                }}
                className="min-h-11"
              />
            )}
          </Field>
        </>
      )}
      {hasLeftOn && (
        <Field label={f('leftOn')} required error={orderError ?? leftError}>
          {(control) => (
            <Input
              {...control}
              type="date"
              value={leftOn}
              onChange={(event) => {
                setLeftOn(event.target.value);
                setLeftError(undefined);
              }}
              className="min-h-11"
            />
          )}
        </Field>
      )}
    </CatalogFormModal>
  );
}
