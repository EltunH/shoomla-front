import { OctagonAlert, Wrench } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { fromScaled, isDecimal, MILLI, toScaled } from '@/features/field-work';
import { useWriteErrorText } from '@/features/farm-scope';
import { todayIso } from '@/features/plantings';
import { isApiError } from '@/shared/api';
import { cn } from '@/shared/lib/cn';
import { formatUpTo } from '@/shared/lib/format';
import { useChanged } from '@/shared/lib/useChanged';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, DialogClose, Field, Input, Modal, toast } from '@/shared/ui';
import { useServiceMachineMutation } from '../api/useMachineCardMutations';
import type { MachineDetail } from '../schemas';

/** MACHINERY_LIMIT (machinery.constant.ts): the note 3..200 characters. */
const NOTE_MIN = 3;
const NOTE_MAX = 200;

type Draft = { date: string; atH: string; note: string; nextH: string };
type ServerErrors = { date?: string; note?: string; box?: string };

type Props = {
  machine: MachineDetail;
  onClose: () => void;
  /** Focus back on «Baxım yaz» (the dialog has no Radix trigger). */
  onCloseAutoFocus: (event: Event) => void;
};

/**
 * «{ad} — baxım qeydi» (P:3748-3766, P:11180-11195, map Machinery Logic §8): a line of the service journal, no money
 * (`POST /v1/machines/{id}/services`). The box shows the prototype's two rules with the floor the form knows (a
 * comparison of served and typed numbers only); the backend's refusals land on their field. A changed form asks before
 * it closes (owner Q717 a).
 */
export function MachineServiceDialog({ machine, onClose, onCloseAutoFocus }: Props) {
  const { t } = useTranslation();
  const writeErrorText = useWriteErrorText();
  const service = useServiceMachineMutation();
  const inFlight = useInFlight();
  // One retry key per open (3.0.5): a repeated send returns the line it wrote.
  const [clientUuid] = useState(() => crypto.randomUUID());
  const counter = machine.figures.counterMilli ?? 0;
  const [draft, setDraft] = useState<Draft>(() => ({
    date: todayIso(),
    atH: fromScaled(counter, MILLI),
    note: '',
    nextH: machine.nextServiceMilli === null ? '' : fromScaled(machine.nextServiceMilli, MILLI),
  }));
  const [server, setServer] = useState<ServerErrors>({});
  const dirty = useChanged(draft.date, draft.atH.trim(), draft.note.trim(), draft.nextH.trim());
  const set = (next: Partial<Draft>) => {
    setDraft((current) => ({ ...current, ...next }));
    setServer({});
  };

  const today = todayIso();
  const hours = (value: number) => formatUpTo(value / MILLI, 1);
  const nextError = (floorMilli: number) =>
    t('machinery.service.errors.next', { cur: hours(floorMilli) });
  const atRaw = draft.atH.trim();
  const atMilli = isDecimal(atRaw) ? toScaled(atRaw, MILLI) : 0;
  const nextRaw = draft.nextH.trim();
  const nextMilli =
    nextRaw === '' ? null : isDecimal(nextRaw) ? toScaled(nextRaw, MILLI) : Number.NaN;
  const floorMilli = Math.max(atMilli, counter);
  // P:11184-11188: only with a date; the counter first, then the next target above max(reading, counter).
  const ruleError = !draft.date
    ? null
    : atMilli <= 0
      ? t('machinery.service.errors.counter')
      : nextMilli !== null && !(nextMilli > floorMilli)
        ? nextError(floorMilli)
        : null;
  // The backend's M-6: a day after the farm's today is refused (422 3.0.9-3).
  const dateError = draft.date > today ? t('machinery.service.errors.future') : server.date;
  const note = draft.note.trim();
  const isReady =
    Boolean(draft.date) && draft.date <= today && note.length >= NOTE_MIN && !ruleError;
  const box = ruleError ?? server.box;

  const onError = (error: unknown) => {
    const field = isApiError(error) && error.status === 422 ? error.field : undefined;
    if (field === 'nextServiceMilli') {
      const details = (isApiError(error) ? error.details : null) as { floorMilli?: unknown } | null;
      const floor = typeof details?.floorMilli === 'number' ? details.floorMilli : floorMilli;
      setServer({ box: nextError(floor) });
    } else if (field === 'atHoursMilli') setServer({ box: t('machinery.service.errors.counter') });
    else if (field === 'serviceOn') setServer({ date: t('machinery.service.errors.future') });
    else if (field === 'note') setServer({ note: t('machinery.service.errors.note') });
    else toast.error(writeErrorText(error));
  };

  const submit = () => {
    if (!isReady || (nextMilli !== null && Number.isNaN(nextMilli))) return;
    inFlight.run(() =>
      service
        .mutateAsync({
          machineId: machine.id,
          body: {
            clientUuid,
            farmId: machine.farmId,
            serviceOn: draft.date,
            atHoursMilli: atMilli,
            note,
            // QS-049: empty keeps the card's target, so it is not sent.
            ...(nextMilli !== null && { nextServiceMilli: nextMilli }),
          },
        })
        .then(() => {
          toast.success(t('machinery.service.saved'));
          onClose();
        }, onError),
    );
  };

  const numberField = (key: 'atH' | 'nextH', label: string, placeholder?: string) => (
    <Field label={label} size="compact">
      {(control) => (
        <Input
          {...control}
          inputMode="decimal"
          className="tabular-nums"
          {...(placeholder && { placeholder })}
          value={draft[key]}
          onChange={(event) => set({ [key]: event.target.value })}
        />
      )}
    </Field>
  );

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      onCloseAutoFocus={onCloseAutoFocus}
      dirty={dirty}
      busy={inFlight.pending}
      variant="confirm"
      overlay="import"
      width="compact"
      grows
      title={t('machinery.service.title', { name: machine.name })}
      icon={
        <span className="flex size-[34px] flex-none items-center justify-center rounded-[9px] bg-warning-tint">
          <Wrench aria-hidden className="size-[18px] text-warning" />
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
            // P:11189: grey and «not-allowed» until the rule holds; a click then does nothing.
            className={cn(!isReady && 'cursor-not-allowed bg-disabled hover:bg-disabled')}
          >
            {t('machinery.service.save')}
          </Button>
        </>
      }
    >
      {/* P:3752-3757 (live tx5-service-layout-proto): the date and the counter side by side at every width, then the
          note and the next target full width, 12 px apart. */}
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('machinery.service.date')} size="compact" required error={dateError}>
            {(control) => (
              <Input
                {...control}
                type="date"
                max={today}
                value={draft.date}
                onChange={(event) => set({ date: event.target.value })}
              />
            )}
          </Field>
          {numberField('atH', t('machinery.service.counter'))}
        </div>
        <Field label={t('machinery.service.note')} size="compact" required error={server.note}>
          {(control) => (
            <Input
              {...control}
              maxLength={NOTE_MAX}
              placeholder={t('machinery.service.notePlaceholder')}
              value={draft.note}
              onChange={(event) => set({ note: event.target.value })}
            />
          )}
        </Field>
        {numberField(
          'nextH',
          t('machinery.service.nextField'),
          t('machinery.service.nextPlaceholder'),
        )}
        {box && (
          <p
            role="alert"
            className="flex items-center gap-2 rounded-[8px] border border-danger-border bg-danger-tint px-3 py-2 text-[12.5px] font-semibold text-[#991b1b]"
          >
            <OctagonAlert aria-hidden className="size-[15px] flex-none" />
            {box}
          </p>
        )}
        <p className="text-[10.5px] leading-normal text-subtle">
          {t('machinery.service.moneyNote')}
        </p>
      </div>
    </Modal>
  );
}
