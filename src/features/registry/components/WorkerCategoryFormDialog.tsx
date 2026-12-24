import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { useSelectedFarm } from '@/features/farm-scope';
import { errorMessageKey, isApiError } from '@/shared/api';
import { cn } from '@/shared/lib/cn';
import { useChanged } from '@/shared/lib/useChanged';
import { Field, Input, Select, toast } from '@/shared/ui';
import { useCreateCatalogRow, useUpdateCatalogRow } from '../api/catalogApi';
import { workersSource } from '../api/workersApi';
import { NAME_MAX, PAY_MAX, catalogDuplicateSchema } from '../schemas';
import type { WorkerCategoryFields, WorkerCategoryRow } from '../types';
import { isUniqueClash } from '../uniqueClash';
import { WEEKDAYS, type Weekday } from '../workerText';
import { CatalogFormModal } from './CatalogFormModal';
import { useSimilarNames } from '../api/useSimilarNames';
import { SimilarNameNote } from './SimilarNameNote';

const NAME_MIN = 2;
const QEPIK = 100;

export type WorkerKind = 'DAILY' | 'MONTHLY' | 'DRIVER';
type Mode = 'GENERAL' | 'EVERY_N' | 'WEEKDAYS';

/** Number fields keep digits, «.» and «,» only (P:16423): «abc» → '', «-5» → «5». */
const amountFilter = (value: string) => value.replace(/[^\d.,]/g, '');
/** One number as the prototype's `nn` reads it (P:8379-8382): «12.» is 12, «,5» is 0,5 (BG1b G-14). */
const isNumber = (value: string) => /^(\d+[.,]?\d*|[.,]\d+)$/.test(value);
const amountOf = (value: string) => Number(value.replace(',', '.'));
const isAmount = (value: string) => isNumber(value) && amountOf(value) > 0;
/** Finer than a qəpik («25,555»): an error, never rounded; «12.» and «,5» stay readable (BG1b G-14). */
const isTooFine = (value: string) => /[.,]\d{3}/.test(value);
const toQepik = (value: string) => Math.round(amountOf(value) * QEPIK);
const isOverCap = (value: string) => isAmount(value) && toQepik(value) > PAY_MAX;
const fromQepik = (value: number | null) => (value ? String(value / QEPIK) : '');
/** The device's day, `YYYY-MM-DD`: the first pay day's prefill (resolved Q315 a); the backend judges by the orchard's day. */
const today = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};
/** «Neçə gündən bir»: a whole number 1..60 (owner Q316 a: «1,5» is an error, not every 1 day). */
const isEveryDays = (value: string) =>
  /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 60;

type WorkerCategoryFormDialogProps = {
  row: WorkerCategoryRow | null;
  onClose: () => void;
  onDelete?: ((row: WorkerCategoryRow) => void) | undefined;
  /** The orchard a new category belongs to (the plan drawer names its own); none = the selected one (P:16523). */
  farmId?: string | undefined;
  /** The saved category, or a duplicate's existing one, for the form that opened this one (owner Q319 a). */
  onCreated?: ((id: string) => void) | undefined;
  /** The staff kinds «Növ» offers (a create by a staff writer, owner Q307 a); picking one switches the form. */
  onStaffKind?: ((kind: Exclude<WorkerKind, 'DAILY'>) => void) | undefined;
};

/**
 * «Yeni işçi kateqoriyası» / «Redaktə — işçi kateqoriyası» (P:16352, P:16364-16372, P:16490-16494, P:16551-16558): the
 * worker form's day-labour variant. «Növ» is a create's only (owner Q307 a, 3.10-registry.md:77); name ≥ 2, the men's
 * rate > 0, the women's optional; the pay schedule (openapi `paySchedule`, BW8b4): general, every 1..60 whole days
 * from a first day (prefilled with today when the mode is picked, never sent empty: resolved Q315 a corrected; Q316 a),
 * or weekdays, at least one (Q317 a). A schedule change by a non-Owner is the backend's 403 (rule
 * `3.10.5-pay-schedule`), a first day out of its window its 422: both field errors. The name is unique per orchard
 * among categories and persons: the backend's 422 `3.10.5-unique` is a field error naming the existing one (Q318 a,
 * :93; the typed name without `details`, BR-26); from the plan drawer an existing category goes into the line instead
 * (P:16555, Q319 a). Rates the backend hides from the caller (their keys left out) are locked, not required and never
 * sent: the stored ones stay.
 */
export function WorkerCategoryFormDialog({
  row,
  onClose,
  onDelete,
  farmId,
  onCreated,
  onStaffKind,
}: WorkerCategoryFormDialogProps) {
  const { t } = useTranslation();
  const { farms } = useCurrentUser();
  const selected = useSelectedFarm().farmId;
  const targetFarm = row?.farmId ?? farmId ?? selected;
  const farmName = farms.find((farm) => farm.id === targetFarm)?.name ?? '';
  const create = useCreateCatalogRow(workersSource);
  const update = useUpdateCatalogRow(workersSource);
  const schedule = row?.paySchedule ?? null;
  const ratesHidden = row !== null && row.rate === undefined;
  const [name, setName] = useState(row?.name ?? '');
  const similar = useSimilarNames('/worker-categories', targetFarm, name, row?.id);
  const [rate, setRate] = useState(fromQepik(row?.rate ?? null));
  const [rateFemale, setRateFemale] = useState(fromQepik(row?.rateFemale ?? null));
  const [mode, setMode] = useState<Mode>(
    !schedule ? 'GENERAL' : 'everyDays' in schedule ? 'EVERY_N' : 'WEEKDAYS',
  );
  const [everyDays, setEveryDays] = useState(
    schedule && 'everyDays' in schedule ? String(schedule.everyDays) : '',
  );
  const [startDate, setStartDate] = useState(
    schedule && 'everyDays' in schedule ? schedule.startOn : '',
  );
  const [weekdays, setWeekdays] = useState<number[]>(
    schedule && 'weekdays' in schedule ? schedule.weekdays : [],
  );
  const f = (key: string) =>
    t(`registry.catalog.workers.form.${key}` as 'registry.catalog.workers.form.name');
  const [nameError, setNameError] = useState<string>();
  const [scheduleError, setScheduleError] = useState<string>();
  const [startError, setStartError] = useState<string>();
  const dirty = useChanged(name.trim(), rate, rateFemale, mode, everyDays, startDate, weekdays);

  const everyDaysError =
    mode === 'EVERY_N' && everyDays !== '' && !isEveryDays(everyDays)
      ? t('registry.catalog.workers.form.everyDaysError')
      : undefined;
  // The first day is prefilled with today and never sent empty (resolved Q315 a corrected).
  const startEmpty = mode === 'EVERY_N' && startDate === '';
  const canSave =
    name.trim().length >= NAME_MIN &&
    targetFarm !== null &&
    (ratesHidden || isAmount(rate)) &&
    // The women's rate is optional and never blocks the save (P:16428): «0» or «.» saves the category without one
    // (P:16553 `rtF>0`; BG1b G-59). Neither rate passes the contract's cap (owner Q655 a).
    !isOverCap(rate) &&
    !isOverCap(rateFemale) &&
    !isTooFine(rate) &&
    !isTooFine(rateFemale) &&
    (mode !== 'EVERY_N' || (isEveryDays(everyDays) && !startEmpty)) &&
    (mode !== 'WEEKDAYS' || weekdays.length > 0);

  const fields = () => ({
    name: name.trim(),
    ...(ratesHidden
      ? {}
      : {
          rate: toQepik(rate),
          rateFemale: isAmount(rateFemale) ? toQepik(rateFemale) : null,
        }),
    paySchedule:
      mode === 'EVERY_N'
        ? { everyDays: Number(everyDays), startOn: startDate }
        : mode === 'WEEKDAYS'
          ? { weekdays: weekdays.toSorted((a, b) => a - b) }
          : null,
  });

  const handleError = (error: unknown) => {
    // The schedule is the Owner's (403) and held to its window (422): rule 3.10.5-pay-schedule (openapi).
    if (isApiError(error) && error.rule === '3.10.5-pay-schedule') {
      if (error.field === 'paySchedule.startOn') {
        setStartError(f('startDateRange'));
      } else {
        setScheduleError(
          f(error.code === 'FORBIDDEN_SCOPE' ? 'scheduleForbidden' : 'scheduleInvalid'),
        );
      }
      return;
    }
    if (isUniqueClash(error)) {
      const existing = catalogDuplicateSchema.safeParse(error.details).data?.existing;
      // From the plan drawer a live category goes into the line (P:16555, owner Q319 a).
      if (!row && onCreated && existing?.id && existing.kind === 'CATEGORY' && existing.active) {
        toast.error(t('registry.catalog.workers.form.existing', { name: existing.name }));
        onCreated(existing.id);
        onClose();
        return;
      }
      setNameError(
        t('registry.catalog.staff.form.duplicate', { name: existing?.name ?? name.trim() }),
      );
      return;
    }
    toast.error(t(errorMessageKey(error)));
  };

  const submit = () => {
    if (row) {
      return update.mutateAsync(
        { id: row.id, body: { ...fields(), updatedAt: row.updatedAt } },
        {
          // «{name} yeniləndi» also for an unchanged save (P:16494).
          onSuccess: (saved) => {
            toast.success(t('registry.toast.updated', { name: saved.name }));
            onClose();
          },
          onError: handleError,
        },
      );
    }
    if (!targetFarm) return;
    const created: WorkerCategoryFields = { farmId: targetFarm, payType: 'DAILY', ...fields() };
    return create.mutateAsync(created, {
      // A catalogue create toasts «Yadda saxlanıldı» (P:16555, owner Q203 a).
      onSuccess: (saved) => {
        toast.success(t('registry.catalog.saved'));
        onCreated?.(saved.id);
        onClose();
      },
      onError: handleError,
    });
  };

  const amountInput = (
    label: string,
    placeholder: string,
    value: string,
    onChange: (value: string) => void,
    required: boolean,
  ) => (
    <Field
      label={label}
      required={required && !ratesHidden}
      showOptional={!required && !ratesHidden}
      error={
        isOverCap(value)
          ? f('rateMax')
          : isTooFine(value)
            ? t('validation.moneyDecimals')
            : undefined
      }
      {...(ratesHidden ? { hint: t('registry.catalog.staff.form.amountHidden') } : {})}
    >
      {(control) => (
        <Input
          {...control}
          inputMode="decimal"
          disabled={ratesHidden}
          value={value}
          onChange={(event) => onChange(amountFilter(event.target.value))}
          placeholder={ratesHidden ? '—' : placeholder}
        />
      )}
    </Field>
  );
  return (
    <CatalogFormModal
      title={t(row ? 'registry.catalog.editTitle.workers' : 'registry.catalog.newTitle.workers')}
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
        <Field label={t('registry.catalog.staff.form.kind')} required>
          {(control) => (
            <Select
              {...control}
              value="DAILY"
              onChange={(event) => {
                const next = event.target.value as WorkerKind;
                if (next !== 'DAILY') onStaffKind?.(next);
              }}
            >
              <option value="DAILY">{f('kindDaily')}</option>
              {onStaffKind && (
                <>
                  <option value="MONTHLY">{t('registry.catalog.staff.form.kindMonthly')}</option>
                  <option value="DRIVER">{t('registry.catalog.staff.form.kindDriver')}</option>
                </>
              )}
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
      {amountInput(f('rate'), f('ratePlaceholder'), rate, setRate, true)}
      {amountInput(f('rateFemale'), f('rateFemalePlaceholder'), rateFemale, setRateFemale, false)}
      <Field label={f('schedule')} required error={scheduleError}>
        {(control) => (
          <Select
            {...control}
            value={mode}
            onChange={(event) => {
              const next = event.target.value as Mode;
              setMode(next);
              setScheduleError(undefined);
              if (next === 'EVERY_N' && startDate === '') setStartDate(today());
            }}
          >
            {(['GENERAL', 'EVERY_N', 'WEEKDAYS'] as const).map((value) => (
              <option key={value} value={value}>
                {t(`registry.catalog.workers.form.scheduleMode.${value}`)}
              </option>
            ))}
          </Select>
        )}
      </Field>
      {mode === 'EVERY_N' && (
        <>
          <Field label={f('everyDays')} required error={everyDaysError}>
            {(control) => (
              <Input
                {...control}
                inputMode="numeric"
                value={everyDays}
                onChange={(event) => setEveryDays(amountFilter(event.target.value))}
                placeholder={f('everyDaysPlaceholder')}
              />
            )}
          </Field>
          <Field
            label={f('startDate')}
            required
            error={startError ?? (startEmpty ? f('startDateRequired') : undefined)}
          >
            {(control) => (
              <Input
                {...control}
                type="date"
                value={startDate}
                onChange={(event) => {
                  setStartDate(event.target.value);
                  setStartError(undefined);
                  setScheduleError(undefined);
                }}
                className="min-h-11"
              />
            )}
          </Field>
        </>
      )}
      {mode === 'WEEKDAYS' && (
        // Chips (P:16372, P:4244): white, #64748b, border #e2e8f0, radius 8, padding 7px 11px, 12px / 600; on
        // #f0fdf4 / #15803d / #16a34a. Required (owner Q317 a).
        <fieldset aria-label={`${f('weekdays')} *`} className="flex flex-col gap-[6px]">
          <legend className="mb-[6px] text-compact font-semibold text-ink-2">
            {f('weekdays')} <span className="text-danger">*</span>
          </legend>
          <div className="flex flex-wrap gap-[6px]">
            {WEEKDAYS.map((day: Weekday) => {
              const isOn = weekdays.includes(day);
              return (
                <button
                  key={day}
                  type="button"
                  aria-pressed={isOn}
                  onClick={() => {
                    setWeekdays(
                      isOn ? weekdays.filter((item) => item !== day) : [...weekdays, day],
                    );
                    setScheduleError(undefined);
                  }}
                  className={cn(
                    'cursor-pointer rounded-[8px] border px-[11px] py-[7px] text-label font-semibold pointer-coarse:min-h-11',
                    isOn
                      ? 'border-brand-600 bg-brand-50 text-brand-700'
                      : 'border-border bg-surface text-muted',
                  )}
                >
                  {t(`registry.catalog.workers.form.dayLong.${day}`)}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}
    </CatalogFormModal>
  );
}
