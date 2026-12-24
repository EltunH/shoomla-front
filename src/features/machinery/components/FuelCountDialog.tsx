import { ClipboardCheck } from 'lucide-react';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useWriteErrorText } from '@/features/farm-scope';
import { MILLI, toScaled } from '@/features/field-work';
import { todayIso } from '@/features/plantings';
import { isApiError } from '@/shared/api';
import { isFreshAnswer, useDebouncedBody } from '@/shared/hooks/useDebouncedBody';
import { cn } from '@/shared/lib/cn';
import { formatDate } from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import { useRetryKey } from '@/shared/hooks/useRetryKey';
import { Button, Callout, DialogClose, Field, Input, Modal, Select, toast } from '@/shared/ui';
import { useFuelCountMutation, useFuelCountPreviewQuery } from '../api/useFuelMutations';
import type { CreateFuelCountBody, FuelCountPreviewBody, FuelTank } from '../fuelSchemas';
import { REASON_MAX, litres } from './fuelNames';

const DECIMAL = /^\d+([.,]\d+)?$/;

type Values = { tankId: string; date: string; fact: string; reason: string };

type Props = {
  farmId: string;
  farmName: string;
  tanks: readonly FuelTank[];
  onClose: () => void;
};

/**
 * «Çən sayımı» (P:3871-3892, P:11383-11396, map Machinery Fuel Logic §10): the fact against the served balance. «Fərq»
 * comes from the count preview (AN-376, mock only; without it the line does not show); a fact other than the balance
 * needs a reason of 3+ (R-12, TX-Q10), a negative fact is refused on the field (`countedMilli` ≥ 0, TX-Q13); a 409 means
 * the balance moved (the tanks are read again).
 */
export function FuelCountDialog({ farmId, farmName, tanks, onClose }: Props) {
  const { t } = useTranslation();
  const writeErrorText = useWriteErrorText();
  const count = useFuelCountMutation();
  const today = todayIso();
  const retryKey = useRetryKey();
  const [isStale, setIsStale] = useState(false);
  const form = useForm<Values>({
    defaultValues: { tankId: tanks[0]?.id ?? '', date: today, fact: '', reason: '' },
  });
  const values = useWatch({ control: form.control }) as Values;
  const errors = form.formState.errors;
  const tank = tanks.find((item) => item.id === values.tankId);
  const fact = values.fact.trim();
  const isNegative = /^-/.test(fact);
  const countedMilli = DECIMAL.test(fact) ? toScaled(fact, MILLI) : null;
  // R-12 is the backend's; the form only compares the fact with the served balance (no figure is made).
  const differs = countedMilli !== null && tank !== undefined && countedMilli !== tank.leftMilli;
  const reasonOk = !differs || Array.from(values.reason.trim()).length >= 3;

  const previewBody: FuelCountPreviewBody | null =
    tank && countedMilli !== null ? { farmId, tankId: tank.id, countedMilli } : null;
  const request = useDebouncedBody(previewBody);
  const preview = useFuelCountPreviewQuery(request.debounced);
  const figures = isFreshAnswer(preview, request.isCurrent) ? preview.data : undefined;
  const diffMilli = countedMilli === null ? null : (figures?.differenceMilli ?? null);

  const isComplete =
    values.tankId !== '' &&
    values.date !== '' &&
    values.date <= today &&
    countedMilli !== null &&
    reasonOk;

  const onError = (error: unknown) => {
    const field = isApiError(error) && error.status === 422 ? error.field : undefined;
    if (isApiError(error) && error.code === 'STALE_UPDATE') {
      setIsStale(true);
    } else if (isApiError(error) && field === 'businessDate') {
      const lastOn = (error.details as { lastOn?: unknown } | undefined)?.lastOn;
      form.setError('date', {
        message:
          error.rule === 'R-47-cutoff' && typeof lastOn === 'string'
            ? t('machinery.fuel.count.errors.cutoff', { date: formatDate(lastOn) })
            : t('machinery.fuel.purchase.errors.future'),
      });
    } else if (field === 'reason') {
      form.setError('reason', { message: t('machinery.fuel.count.errors.reason') });
    } else {
      toast.error(writeErrorText(error));
    }
  };

  const inFlight = useInFlight();
  const save = () => {
    if (countedMilli === null || !tank) return Promise.resolve();
    setIsStale(false);
    const reason = values.reason.trim();
    const body: Omit<CreateFuelCountBody, 'clientUuid'> = {
      farmId,
      tankId: tank.id,
      businessDate: values.date,
      expectedMilli: tank.leftMilli,
      countedMilli,
      ...(reason ? { reason } : {}),
    };
    return count.mutateAsync({ clientUuid: retryKey(body), ...body }).then(() => {
      toast.success(t('machinery.fuel.count.created'));
      onClose();
    }, onError);
  };

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      dirty={form.formState.isDirty}
      busy={inFlight.pending}
      variant="confirm"
      overlay="import"
      width="movement"
      grows
      title={t('machinery.fuel.count.title')}
      icon={
        <span className="flex size-[34px] flex-none items-center justify-center rounded-[9px] bg-[#fffbeb]">
          <ClipboardCheck aria-hidden className="size-[18px] text-[#b45309]" />
        </span>
      }
      footer={
        <>
          <DialogClose asChild>
            <Button variant="secondary" size="lg" disabled={inFlight.pending}>
              {t('machinery.fuel.purchase.cancel')}
            </Button>
          </DialogClose>
          <Button
            size="lg"
            disabled={!isComplete}
            loading={inFlight.pending}
            onClick={() => inFlight.run(save)}
          >
            {t('machinery.fuel.count.save')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label={t('machinery.fuel.purchase.tank')} required size="compact">
            {(control) => (
              <Select {...control} {...form.register('tankId')}>
                {tanks.map((item) => (
                  <option key={item.id} value={item.id}>
                    {t('machinery.fuel.purchase.tankOption', { name: item.name, farm: farmName })}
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
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field
            label={t('machinery.fuel.count.fact')}
            required
            size="compact"
            error={isNegative ? t('machinery.fuel.count.errors.negative') : undefined}
          >
            {(control) => (
              <Input
                {...control}
                {...form.register('fact')}
                inputMode="decimal"
                placeholder={t('machinery.fuel.count.factPlaceholder')}
                className="tnum"
              />
            )}
          </Field>
          <div>
            <p className="mb-1.5 text-label font-semibold text-ink-2">
              {t('machinery.fuel.count.expected')}
            </p>
            <p className="tnum rounded-[10px] bg-[#f8fafc] px-3 py-2.5 text-[13px] font-semibold text-[#0f172a]">
              {tank ? t('machinery.fuel.count.litres', { litres: litres(tank.leftMilli) }) : '—'}
            </p>
          </div>
        </div>
        {diffMilli !== null && (
          <p className="flex items-center gap-2 text-[12.5px] font-semibold text-[#334155]">
            {t('machinery.fuel.count.diff')}
            {/* P:11386: red below −0,004 L, else green; the difference is the preview's (AN-376). */}
            <span className={cn('tnum', diffMilli < -4 ? 'text-[#dc2626]' : 'text-[#15803d]')}>
              {t('machinery.fuel.count.litres', {
                litres: `${diffMilli > 0 ? '+' : ''}${diffMilli < 0 ? '-' : ''}${litres(Math.abs(diffMilli))}`,
              })}
            </span>
          </p>
        )}
        <Field
          label={t('machinery.fuel.count.reason')}
          required={differs}
          size="compact"
          error={errors.reason?.message}
        >
          {(control) => (
            <Input
              {...control}
              {...form.register('reason')}
              maxLength={REASON_MAX}
              placeholder={t('machinery.fuel.count.reasonPlaceholder')}
            />
          )}
        </Field>
        {isStale && (
          <Callout tone="danger" className="font-semibold">
            {t('machinery.fuel.count.stale')}
          </Callout>
        )}
        <p className="text-[11.5px] leading-normal text-[#64748b]">
          {t('machinery.fuel.count.note')}
        </p>
      </div>
    </Modal>
  );
}
