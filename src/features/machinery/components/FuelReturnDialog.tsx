import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useWriteErrorText } from '@/features/farm-scope';
import { todayIso } from '@/features/plantings';
import { isApiError } from '@/shared/api';
import { formatDate } from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import { useRetryKey } from '@/shared/hooks/useRetryKey';
import { Button, Callout, DialogClose, Field, Input, Modal, Select, toast } from '@/shared/ui';
import { useFuelReturnMutation } from '../api/useFuelMutations';
import type { CreateFuelReturnBody, FuelDebt, FuelTank } from '../fuelSchemas';
import { litres, litresMilliOf } from './fuelNames';

type Values = { tankId: string; date: string; litres: string };

type Props = {
  farmId: string;
  farmName: string;
  tanks: readonly FuelTank[];
  /** The debt row «Qayıdış yaz» was pressed on (served `openMilli`). */
  debt: FuelDebt;
  onClose: () => void;
};

/**
 * «Kənardan qayıdış — {party}» (P:3893-3910, P:11397-11406, map Machinery Fuel Logic §11): litres an outside party gives
 * back into a tank, at most its served open debt (R-48; the value at the debt's share is the backend's, F-12). The
 * period lock answers here too (423 R-52, TX-Q12: `fuel-return.service.ts:56`).
 */
export function FuelReturnDialog({ farmId, farmName, tanks, debt, onClose }: Props) {
  const { t } = useTranslation();
  const writeErrorText = useWriteErrorText();
  const giveBack = useFuelReturnMutation();
  const today = todayIso();
  const retryKey = useRetryKey();
  const [isLess, setIsLess] = useState(false);
  const form = useForm<Values>({
    // P:11399: the whole debt by default (the input's plain decimal).
    defaultValues: {
      tankId: tanks[0]?.id ?? '',
      date: today,
      litres: String(debt.openMilli / 1000),
    },
  });
  const values = useWatch({ control: form.control }) as Values;
  const errors = form.formState.errors;
  const litresMilli = litresMilliOf(values.litres);
  const isComplete =
    values.tankId !== '' &&
    values.date !== '' &&
    values.date <= today &&
    litresMilli !== null &&
    litresMilli <= debt.openMilli;

  const onError = (error: unknown) => {
    if (isApiError(error) && error.code === 'STOCK_INSUFFICIENT') {
      setIsLess(true);
    } else if (isApiError(error) && error.status === 422 && error.field === 'businessDate') {
      const lastOn = (error.details as { lastOn?: unknown } | undefined)?.lastOn;
      form.setError('date', {
        message:
          error.rule === 'R-47-cutoff' && typeof lastOn === 'string'
            ? t('machinery.fuel.purchase.errors.cutoff', { date: formatDate(lastOn) })
            : t('machinery.fuel.purchase.errors.future'),
      });
    } else {
      toast.error(writeErrorText(error));
    }
  };

  const inFlight = useInFlight();
  const save = () => {
    if (litresMilli === null) return Promise.resolve();
    setIsLess(false);
    const body: Omit<CreateFuelReturnBody, 'clientUuid'> = {
      farmId,
      tankId: values.tankId,
      partyId: debt.partyId,
      businessDate: values.date,
      litresMilli,
    };
    return giveBack.mutateAsync({ clientUuid: retryKey(body), ...body }).then(() => {
      toast.success(t('machinery.fuel.return.created'));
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
      title={t('machinery.fuel.return.title', { party: debt.partyName })}
      description={t('machinery.fuel.return.owed', { litres: litres(debt.openMilli) })}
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
            {t('machinery.fuel.return.save')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        {/* Live prototype (txf-return-proto-1280.txt): Çən | Tarix 400 + 400, Litr alone on the next row, 812 wide. */}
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
        <Field label={t('machinery.fuel.purchase.litres')} required size="compact">
          {(control) => (
            <Input {...control} {...form.register('litres')} inputMode="decimal" className="tnum" />
          )}
        </Field>
        {isLess && (
          <Callout tone="danger" className="font-semibold">
            {t('machinery.fuel.return.less')}
          </Callout>
        )}
        <p className="text-[11.5px] leading-normal text-[#64748b]">
          {t('machinery.fuel.return.note')}
        </p>
      </div>
    </Modal>
  );
}
