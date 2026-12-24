import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { termVars, useTerm } from '@/features/farm-scope';
import { isApiError } from '@/shared/api';
import { cn } from '@/shared/lib/cn';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, Field, Input, Select, toast } from '@/shared/ui';
import { useCreatePlanMutation, type CreatePlanBody } from '../api/irrigationApi';
import { hoursMilliOf } from '../format';
import { useFarmLookups } from '../hooks/useFarmLookups';
import { useRetryKey } from '@/shared/hooks/useRetryKey';
import { refusalKey } from '../refusal';

/** The form's values as typed (P:10432 `irF`): «Yeni qrafik» opens it empty, «Təkrarla» prefilled (P:10354). */
export type PlanDraft = {
  parcelId: string;
  every: string;
  hours: string;
  start: string;
  end: string;
  note: string;
};

/** Backend `IRRIGATION_LIMIT` (irrigation.constant.ts): every ≤ 365 days, ≤ 24 h, a 500-character note (IQ-10 a). */
const EVERY_MAX = 365;
const HOURS_MAX_MILLI = 24_000;
const NOTE_MAX = 500;

/**
 * «Yeni suvarma qrafiki» (P:2384-2399, P:10362-10369, P:10432-10435): the inline panel above the rows. The first failing
 * rule shows after a try (each open starts untried: the prototype's kept `irTried` is a defect, map §11.3). The day
 * preview needs the backend (AN-317, IQ-4 a): «—» until then.
 */
export function PlanForm({
  farmId,
  draft,
  onClose,
}: {
  farmId: string;
  draft: PlanDraft;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const vars = termVars(useTerm(farmId));
  const lookups = useFarmLookups(farmId);
  const create = useCreatePlanMutation();
  const inFlight = useInFlight();
  const panel = useRef<HTMLElement>(null);
  const retryKey = useRetryKey();
  const [values, setValues] = useState(draft);
  const [tried, setTried] = useState(false);
  const set = (next: Partial<PlanDraft>) => setValues((current) => ({ ...current, ...next }));

  // «Təkrarla» scrolls the form into view (P:10354 scrolls to the top).
  // A block body: a current Chrome answers scrollIntoView with a promise, which an effect must not return.
  useEffect(() => {
    panel.current?.scrollIntoView({ block: 'nearest' });
  }, []);

  // Only an active kvartal of the farm (P:10363 `kvOptsSorted`): «Təkrarla» of a schedule whose kvartal is archived
  // starts without one.
  const parcelId = lookups.parcels.some((parcel) => parcel.id === values.parcelId)
    ? values.parcelId
    : '';
  // P:10365 `parseInt` («2.5» → 2) and `_pnum` (comma accepted).
  const every = Number.parseInt(values.every, 10);
  const hoursMilli = hoursMilliOf(values.hours);
  // P:10365, in its order; the upper limits are IQ-10 a (owner Q590 default, the backend's maximums).
  const error = !parcelId
    ? t('irrigation.plans.form.errors.parcel', vars)
    : !(every >= 1)
      ? t('irrigation.plans.form.errors.every')
      : every > EVERY_MAX
        ? t('irrigation.plans.form.errors.everyMax')
        : hoursMilli === null
          ? t('irrigation.plans.form.errors.hours')
          : hoursMilli > HOURS_MAX_MILLI
            ? t('irrigation.plans.form.errors.hoursMax')
            : !values.start
              ? t('irrigation.plans.form.errors.start')
              : values.end && values.end < values.start
                ? t('irrigation.plans.form.errors.end')
                : null;

  const submit = () => {
    if (error !== null || hoursMilli === null) {
      setTried(true);
      return;
    }
    const note = values.note.trim();
    const body: Omit<CreatePlanBody, 'clientUuid'> = {
      farmId,
      parcelId,
      everyDays: every,
      hoursMilli,
      startOn: values.start,
      ...(values.end && { endOn: values.end }),
      ...(note && { note }),
    };
    inFlight.run(() =>
      create.mutateAsync(
        { ...body, clientUuid: retryKey(body) },
        {
          onSuccess: () => {
            toast.success(t('irrigation.plans.form.saved'));
            onClose();
          },
          onError: (failure) =>
            toast.error(
              isApiError(failure) && failure.rule === '3.18-plan-days'
                ? t('irrigation.plans.form.errors.end')
                : t(refusalKey(failure), vars),
            ),
        },
      ),
    );
  };

  return (
    <section
      ref={panel}
      aria-label={t('irrigation.plans.form.title')}
      className="mb-[14px] flex flex-col gap-3 rounded-card border border-brand-200 bg-surface p-4"
    >
      <div className="text-input font-bold text-ink">{t('irrigation.plans.form.title')}</div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,180px),1fr))] gap-3">
        <div className="col-span-full">
          <Field label={t('irrigation.plans.form.parcel', vars)} required>
            {(control) => (
              <Select
                {...control}
                value={parcelId}
                onChange={(event) => set({ parcelId: event.target.value })}
              >
                <option value="">{t('irrigation.plans.form.pickParcel', vars)}</option>
                {lookups.parcels.map((parcel) => (
                  <option key={parcel.id} value={parcel.id}>
                    {lookups.parcelName(parcel.id, parcel.position)}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>
        <Field label={t('irrigation.plans.form.every')} required>
          {(control) => (
            <Input
              {...control}
              type="number"
              min={1}
              className="tabular-nums"
              placeholder={t('irrigation.plans.form.everyPlaceholder')}
              value={values.every}
              onChange={(event) => set({ every: event.target.value })}
            />
          )}
        </Field>
        <Field label={t('irrigation.plans.form.hours')} required>
          {(control) => (
            <Input
              {...control}
              inputMode="decimal"
              className="tabular-nums"
              placeholder={t('irrigation.plans.form.hoursPlaceholder')}
              value={values.hours}
              onChange={(event) => set({ hours: event.target.value })}
            />
          )}
        </Field>
        <Field label={t('irrigation.plans.form.start')} required>
          {(control) => (
            <Input
              {...control}
              type="date"
              value={values.start}
              onChange={(event) => set({ start: event.target.value })}
            />
          )}
        </Field>
        <Field
          label={t('irrigation.plans.form.end')}
          labelNote={t('irrigation.plans.form.optional')}
        >
          {(control) => (
            <Input
              {...control}
              type="date"
              value={values.end}
              onChange={(event) => set({ end: event.target.value })}
            />
          )}
        </Field>
        <div className="col-span-full">
          <Field
            label={t('irrigation.plans.form.note')}
            labelNote={t('irrigation.plans.form.optional')}
          >
            {(control) => (
              <Input
                {...control}
                maxLength={NOTE_MAX}
                placeholder={t('irrigation.plans.form.notePlaceholder')}
                value={values.note}
                onChange={(event) => set({ note: event.target.value })}
              />
            )}
          </Field>
        </div>
      </div>
      {error === null && (
        // P:10435: the first days of the rule; no backend route yet (AN-317), so «—».
        <div className="text-label text-brand-700 tabular-nums">
          {t('irrigation.plans.form.preview', { days: '—' })}
        </div>
      )}
      {tried && error !== null && (
        <p role="alert" className="text-label font-semibold text-danger-strong">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button variant="secondary" size="lg" onClick={onClose} disabled={inFlight.pending}>
          {t('irrigation.plans.form.cancel')}
        </Button>
        <Button
          size="lg"
          data-ready={error === null}
          loading={inFlight.pending}
          onClick={submit}
          // Grey until valid, still clickable: a click shows the first error (P:10434 `irSaveStyle`).
          className={cn(error !== null && 'bg-disabled hover:bg-disabled')}
        >
          {t('irrigation.plans.form.save')}
        </Button>
      </div>
    </section>
  );
}
