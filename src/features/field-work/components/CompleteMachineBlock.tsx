import { CircleAlert, Fuel, Truck } from 'lucide-react';
import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import { Trans, useTranslation } from 'react-i18next';
import type { TermVars } from '@/features/farm-scope';
import { useFieldError } from '@/shared/i18n';
import { formatMoney, formatQuantity } from '@/shared/lib/format';
import { ErrorState, Input, Select } from '@/shared/ui';
import { formatRate } from '../format';
import { useMachineName } from '../hooks/useMachineName';
import type { CompleteFormValues, CompletePreview, FuelTankOption, WorkEntry } from '../types';

type CompleteMachineBlockProps = {
  entry: WorkEntry;
  /** The driver's name: as the line keeps it, else from the staff list. */
  driverName: string;
  /** The record orchard's term variables (owner Q128). */
  term: TermVars;
  register: UseFormRegister<CompleteFormValues>;
  errors: FieldErrors<CompleteFormValues>;
  /** Tanks of the farm; undefined while loading or failed. */
  tanks: FuelTankOption[] | undefined;
  /** The tank options failed: the fuel field cannot be offered until a retry. */
  tanksError: unknown;
  onTanksRetry: () => void;
  /** The tank the litres go to: the picked one, else the first (P:14987). */
  tankId: string;
  onTankChange: (tankId: string) => void;
  /** The preview's fuel answer for the current litres (AN-66); null without a fuel line. */
  fuel: CompletePreview['fuel'];
  /** The preview's driver pay for the current motor-hours (AN-64); null without a driver or an answer. */
  driverPay: CompletePreview['driverPay'];
};

const label = 'mb-1.5 block text-label font-semibold text-ink-2';
// Prototype inputs: 10px 12px padding, 9px radius, 13.5px (P:4832, P:4842).
const control = 'min-h-0 rounded-control px-3 py-[10px] pointer-coarse:min-h-11';

/**
 * F2 machine block (P:4831-4856), only on a line with a machine: optional motor-hours, the driver pay boxes and fuel
 * litres from a tank. The balance, the over-balance block and the driver pay are the backend's (tank options,
 * complete preview `fuel.short` AN-66, `driverPay` AN-64).
 */
export function CompleteMachineBlock({
  entry,
  driverName,
  term,
  register,
  errors,
  tanks,
  tanksError,
  onTanksRetry,
  tankId,
  onTankChange,
  fuel,
  driverPay,
}: CompleteMachineBlockProps) {
  const { t } = useTranslation();
  const machineName = useMachineName(entry);
  // Shown only with an amount above 0 (P:4920, P:15183): a monthly driver or no hours get no box. A role without
  // money read gets the amount without the rate (owner Q27 b, 2026-11-08).
  const payBox =
    driverPay && driverPay.amount !== null && driverPay.amount > 0
      ? {
          amount: formatMoney(driverPay.amount),
          name: driverName,
          rate:
            driverPay.rate === null
              ? null
              : t(
                  driverPay.mode === 'DAILY'
                    ? 'fieldWork.machine.driverRateDaily'
                    : 'fieldWork.machine.driverRateHourly',
                  { rate: formatRate(driverPay.rate) },
                ),
        }
      : null;
  const fieldError = useFieldError();
  const tank = tanks?.find((item) => item.id === tankId);
  const balanceMilli = fuel?.tankId === tankId ? fuel.balanceMilli : tank?.balanceMilli;
  const hoursError = fieldError(errors.machineHours);
  // A 409 R-47 says the same as the preview's box: show it once.
  const fuelError = fuel?.short ? undefined : fieldError(errors.fuelLitres);

  return (
    <div className="flex flex-col gap-[11px]">
      <div>
        <label htmlFor="work-complete-hours" className={label}>
          {t('fieldWork.machine.hours', { machine: machineName })}{' '}
          <span className="font-medium text-subtle">
            {t(
              driverPay?.mode === 'HOURLY'
                ? 'fieldWork.machine.hoursHintHourly'
                : 'fieldWork.machine.hoursHint',
            )}
          </span>
        </label>
        <Input
          id="work-complete-hours"
          {...register('machineHours')}
          inputMode="decimal"
          aria-invalid={Boolean(hoursError)}
          placeholder={t('fieldWork.machine.hoursPlaceholder')}
          className={`${control} tnum`}
        />
        {hoursError && (
          <p role="alert" className="mt-1 text-label text-danger-strong">
            {hoursError}
          </p>
        )}
        <p className="mt-[3px] text-caption text-subtle">{t('fieldWork.machine.hoursNote')}</p>
        {payBox && (
          <p className="mt-[9px] flex items-start gap-2 rounded-[9px] border border-view-border bg-selected px-3 py-[9px] text-[11.5px] leading-[1.5] text-view-ink tnum">
            <Truck aria-hidden className="mt-px size-[14px] flex-none text-view" />
            <span>
              <Trans
                i18nKey={
                  payBox.rate === null
                    ? 'fieldWork.machine.driverPayAmount'
                    : 'fieldWork.machine.driverPay'
                }
                values={payBox}
                components={{ b: <b /> }}
              />
            </span>
          </p>
        )}
        {driverPay?.dayAlreadyCharged && (
          <p className="mt-[9px] rounded-[9px] border border-border bg-canvas px-3 py-[9px] text-[11.5px] leading-[1.5] text-ink-3">
            {t('fieldWork.machine.driverDayDone', { name: driverName })}
          </p>
        )}
      </div>

      {tanksError !== null && <ErrorState error={tanksError} onRetry={onTanksRetry} />}

      {tanks && tanks.length > 0 && (
        <div>
          <label htmlFor="work-complete-fuel" className={label}>
            {t('fieldWork.machine.fuel')}{' '}
            <span className="font-medium text-subtle">{t('fieldWork.machine.fuelHint')}</span>
          </label>
          <div className="flex gap-2">
            <Input
              id="work-complete-fuel"
              {...register('fuelLitres')}
              inputMode="decimal"
              aria-invalid={Boolean(fuelError ?? fuel?.short)}
              placeholder={t('fieldWork.machine.fuelPlaceholder')}
              className={`${control} min-w-0 flex-1 tnum`}
            />
            {tanks.length > 1 && (
              <Select
                // Controlled: the form starts with no tank and the first one is the default.
                value={tankId}
                onChange={(event) => onTankChange(event.target.value)}
                aria-label={t('fieldWork.machine.tank')}
                className={`${control} min-w-0 flex-1 px-[11px]`}
              >
                {tanks.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </Select>
            )}
          </div>
          {tank && balanceMilli !== undefined && (
            <p className="mt-1 text-[11px] text-muted tnum">
              {t('fieldWork.machine.fuelBalance', {
                ...term,
                tank: tank.name,
                balance: formatQuantity(balanceMilli, 'L'),
                docNo: entry.docNo,
              })}
            </p>
          )}
          {fuelError && (
            <p role="alert" className="mt-1 text-label text-danger-strong">
              {fuelError}
            </p>
          )}
          {fuel?.short && (
            <p
              role="alert"
              className="mt-1.5 flex items-center gap-[7px] rounded-[9px] border border-danger-border bg-danger-tint px-[11px] py-2 text-[11.5px] font-semibold text-danger-strong"
            >
              <CircleAlert aria-hidden className="size-[13px] flex-none text-danger" />
              {t('fieldWork.machine.fuelOver')}
            </p>
          )}
        </div>
      )}

      {tanks?.length === 0 && (
        <p className="flex items-start gap-2 rounded-[9px] border border-border bg-canvas px-3 py-[9px] text-[11.5px] leading-normal text-ink-3">
          <Fuel aria-hidden className="mt-px size-[14px] flex-none text-muted" />
          {t('fieldWork.machine.noTank')}
        </p>
      )}
    </div>
  );
}
