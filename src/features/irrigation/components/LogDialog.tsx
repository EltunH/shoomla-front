import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { todayIso } from '@/features/plantings';
import { termVars, useTerm } from '@/features/farm-scope';
import { cn } from '@/shared/lib/cn';
import { useChanged } from '@/shared/lib/useChanged';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, DialogClose, Field, Input, Modal, Select, toast } from '@/shared/ui';
import { useCreateLogMutation, useSameDayQuery, type CreateLogBody } from '../api/irrigationApi';
import { hoursMilliOf, hoursText } from '../format';
import { useFarmLookups } from '../hooks/useFarmLookups';
import { useRetryKey } from '@/shared/hooks/useRetryKey';
import { refusalKey } from '../refusal';

/** Backend `IRRIGATION_LIMIT` (irrigation.constant.ts): 24 h a fact, a 500-character note. */
const HOURS_MAX_MILLI = 24_000;
const NOTE_MAX = 500;

/**
 * «Suvarma yaz» (P:2430-2444, P:10391-10404): kvartal, day (today; never later), hours, an optional lake of the farm, the
 * responsible person (me by default) and a note. The first failing rule shows after a try; the same-day facts of the
 * kvartal warn but never block. A changed form asks before it closes (owner Q717 a). From a schedule's
 * «Suvarıldı» (`fixed`, P:10356) the kvartal is fixed (its name, no select) and the hours are the schedule's.
 */
export function LogDialog({
  farmId,
  fixed,
  onClose,
}: {
  farmId: string;
  fixed?: { parcelId: string; parcelNo: number | null; hours: string };
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const vars = termVars(useTerm(farmId));
  const lookups = useFarmLookups(farmId);
  const create = useCreateLogMutation();
  const inFlight = useInFlight();
  const today = todayIso();
  const retryKey = useRetryKey();
  const [parcelId, setParcelId] = useState(fixed?.parcelId ?? '');
  const [day, setDay] = useState(today);
  const [hours, setHours] = useState(fixed?.hours ?? '');
  const [lakeId, setLakeId] = useState('');
  // In a support session «me» is the platform administrator, whom the backend cannot name as the writer: one of the
  // staff is picked.
  const isSupport = lookups.me.platformSession != null;
  const [personId, setPersonId] = useState(isSupport ? '' : lookups.me.id);
  const [note, setNote] = useState('');
  const [tried, setTried] = useState(false);
  const dirty = useChanged(parcelId, day, hours.trim(), lakeId, personId, note.trim());

  const hoursMilli = hoursMilliOf(hours);
  // P:10394, in its order; the 24 h limit is IQ-10 a (owner Q590 default, the backend's maximum).
  const error = !parcelId
    ? t('irrigation.log.errors.parcel', vars)
    : !day
      ? t('irrigation.log.errors.date')
      : day > today
        ? t('irrigation.log.errors.future')
        : hoursMilli === null
          ? t('irrigation.log.errors.hours')
          : hoursMilli > HOURS_MAX_MILLI
            ? t('irrigation.log.errors.hoursMax')
            : !personId
              ? t('irrigation.log.errors.person')
              : null;

  const sameDay = useSameDayQuery(farmId, parcelId, day);
  // P:10401-10404: the field-work facts first, then the module's logs.
  const facts = [...(sameDay.data ?? [])].sort(
    (a, b) => Number(a.source === 'LOG') - Number(b.source === 'LOG'),
  );
  const sameDayItems = facts.map((fact) =>
    fact.source === 'WORK'
      ? t(fact.hoursMilli > 0 ? 'irrigation.log.sameDayWorkHours' : 'irrigation.log.sameDayWork', {
          docNo: fact.docNo ?? '—',
          type: lookups.taskName(fact.taskTypeId, fact.taskTypeName),
          hours: hoursText(fact.hoursMilli),
        })
      : t('irrigation.log.sameDayLog', {
          hours: hoursText(fact.hoursMilli),
          name: lookups.personName(
            fact.responsibleUserId,
            fact.responsibleEmployeeId,
            fact.responsibleName,
          ),
        }),
  );

  const submit = () => {
    if (error !== null || hoursMilli === null) {
      setTried(true);
      return;
    }
    const trimmed = note.trim();
    const body: Omit<CreateLogBody, 'clientUuid'> = {
      farmId,
      parcelId,
      irrigatedOn: day,
      hoursMilli,
      ...(lakeId && { lakeId }),
      // Left out for me: the backend names the writer (irrigation-log.service.ts responsible).
      ...(personId !== lookups.me.id && { responsibleId: personId }),
      ...(trimmed && { note: trimmed }),
    };
    inFlight.run(() =>
      create.mutateAsync(
        { ...body, clientUuid: retryKey(body) },
        {
          onSuccess: () => {
            toast.success(t('irrigation.log.saved'));
            onClose();
          },
          onError: (failure) => toast.error(t(refusalKey(failure), vars)),
        },
      ),
    );
  };

  const people = [
    isSupport ? { id: '', name: '—' } : { id: lookups.me.id, name: lookups.me.name },
    ...lookups.employees,
  ];
  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      dirty={dirty}
      busy={inFlight.pending}
      variant="card"
      width="detail"
      title={t('irrigation.log.add')}
      footer={
        <>
          <DialogClose asChild>
            <Button variant="secondary" size="lg" disabled={inFlight.pending}>
              {t('irrigation.log.close')}
            </Button>
          </DialogClose>
          <Button
            size="lg"
            data-ready={error === null}
            loading={inFlight.pending}
            onClick={submit}
            // Grey until valid, still clickable: a click shows the first error (P:10414 `irLSaveStyle`).
            className={cn(error !== null && 'bg-disabled hover:bg-disabled')}
          >
            {t('irrigation.log.save')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        {fixed ? (
          // P:2432 `irLKvFixed`: the schedule's kvartal, 14px / 600.
          <div className="text-input font-semibold text-ink">
            {lookups.parcelName(fixed.parcelId, fixed.parcelNo)}
          </div>
        ) : (
          <Field label={t('irrigation.log.parcel', vars)} required>
            {(control) => (
              <Select
                {...control}
                value={parcelId}
                onChange={(event) => {
                  setParcelId(event.target.value);
                  setLakeId('');
                }}
              >
                <option value="">{t('irrigation.log.pickParcel', vars)}</option>
                {lookups.parcels.map((parcel) => (
                  <option key={parcel.id} value={parcel.id}>
                    {lookups.parcelName(parcel.id, parcel.position)}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        )}
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,150px),1fr))] gap-3">
          <Field label={t('irrigation.log.date')} required>
            {(control) => (
              <Input
                {...control}
                type="date"
                value={day}
                onChange={(event) => setDay(event.target.value)}
              />
            )}
          </Field>
          <Field label={t('irrigation.log.hours')} required>
            {(control) => (
              <Input
                {...control}
                inputMode="decimal"
                className="tabular-nums"
                value={hours}
                onChange={(event) => setHours(event.target.value)}
              />
            )}
          </Field>
        </div>
        <Field label={t('irrigation.log.lake')} labelNote={t('irrigation.log.optional')}>
          {(control) => (
            <Select {...control} value={lakeId} onChange={(event) => setLakeId(event.target.value)}>
              <option value="">{t('irrigation.log.noLake')}</option>
              {lookups.activeLakes.map((lake) => (
                <option key={lake.id} value={lake.id}>
                  {lake.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={t('irrigation.log.person')} required>
          {(control) => (
            <Select
              {...control}
              value={personId}
              onChange={(event) => setPersonId(event.target.value)}
            >
              {people.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={t('irrigation.log.note')} labelNote={t('irrigation.log.optional')}>
          {(control) => (
            <Input
              {...control}
              maxLength={NOTE_MAX}
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          )}
        </Field>
        {sameDayItems.length > 0 && (
          <div className="rounded-[8px] border border-warning-border bg-warning-tint px-[10px] py-2 text-label leading-[1.45] font-semibold text-warning-strong">
            {t('irrigation.log.sameDay', { ...vars, items: sameDayItems.join(' · ') })}
          </div>
        )}
        {tried && error !== null && (
          <p role="alert" className="text-label font-semibold text-danger-strong">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}
