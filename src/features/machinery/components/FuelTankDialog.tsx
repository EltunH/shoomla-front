import { Fuel, Pencil } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useWriteErrorText } from '@/features/farm-scope';
import { fromScaled, MILLI, toScaled } from '@/features/field-work';
import { isApiError } from '@/shared/api';
import { useChanged } from '@/shared/lib/useChanged';
import { useInFlight } from '@/shared/lib/useInFlight';
import { useRetryKey } from '@/shared/hooks/useRetryKey';
import { Button, Callout, DialogClose, Field, Input, Modal, toast } from '@/shared/ui';
import { useCreateFuelTankMutation, useUpdateFuelTankMutation } from '../api/useFuelMutations';
import type { FuelTank, UpdateFuelTankBody } from '../fuelSchemas';

/** The prototype's save rule (P:11316, P:11320): a name of two letters at least; the DTO's 120 at most. */
const NAME_MIN = 2;
const NAME_MAX = 120;
const LITRES = /^\d+([.,]\d+)?$/;

type Props = {
  farmId: string;
  /** null: «Yeni çən / depo»; else the tank «Çəni redaktə et». */
  tank: FuelTank | null;
  /** The create's name (P:11313: «Əsas çən» on an orchard without a tank, else empty). */
  defaultName?: string;
  onClose: () => void;
};

/** A litre field: its milli (null = empty), or the text of what is wrong with it. */
function litresOf(value: string): { milli: number | null; error?: 'negative' | 'invalid' } {
  const trimmed = value.trim();
  if (trimmed === '') return { milli: null };
  if (trimmed.startsWith('-')) return { milli: null, error: 'negative' };
  if (!LITRES.test(trimmed)) return { milli: null, error: 'invalid' };
  return { milli: toScaled(trimmed, MILLI) };
}

/**
 * «Yeni çən / depo» and «Çəni redaktə et — {ad}» (P:3781-3797, P:3958-3974, map Machinery Fuel Logic §5, §6). The
 * capacity is sent from 1 L (an empty or 0 capacity is «tutum yazılmayıb», the prototype's outcome); a negative litre
 * value is the field's message (the backend refuses it). The edit sends the changed keys only, an emptied one as null;
 * nothing changed closes without a request. A changed form asks before it closes (owner Q717 a).
 */
export function FuelTankDialog({ farmId, tank, defaultName = '', onClose }: Props) {
  const { t } = useTranslation();
  const writeErrorText = useWriteErrorText();
  const create = useCreateFuelTankMutation();
  const update = useUpdateFuelTankMutation();
  const inFlight = useInFlight();
  const retryKey = useRetryKey();
  const [name, setName] = useState(tank?.name ?? defaultName);
  const [capacity, setCapacity] = useState(
    tank?.capacityMilli ? fromScaled(tank.capacityMilli, MILLI) : '',
  );
  const [min, setMin] = useState(
    tank && tank.minMilli !== null ? fromScaled(tank.minMilli, MILLI) : '',
  );
  const [nameError, setNameError] = useState<string>();
  const [stale, setStale] = useState(false);
  const dirty = useChanged(name.trim(), capacity.trim(), min.trim());
  const cap = litresOf(capacity);
  const low = litresOf(min);
  const trimmed = name.trim();
  const isValid = trimmed.length >= NAME_MIN && !cap.error && !low.error;
  // 0 L is no capacity (TX7-10): the backend takes 1 L and up.
  const capacityMilli = cap.milli === 0 ? null : cap.milli;
  const litreError = (error: 'negative' | 'invalid' | undefined) =>
    error === 'negative'
      ? t('machinery.fuel.tankForm.errors.negative')
      : error
        ? t('validation.positiveNumber')
        : undefined;

  const onError = (error: unknown) => {
    if (isApiError(error) && error.status === 422 && error.field === 'name') {
      setNameError(t('machinery.fuel.tankForm.errors.nameUsed'));
      return;
    }
    if (isApiError(error) && error.status === 409) {
      setStale(true);
      return;
    }
    toast.error(writeErrorText(error));
  };

  const save = () => {
    if (!tank) {
      const body = {
        farmId,
        name: trimmed,
        ...(capacityMilli === null ? {} : { capacityMilli }),
        ...(low.milli === null ? {} : { minMilli: low.milli }),
      };
      return create.mutateAsync({ clientUuid: retryKey(body), ...body }).then(() => {
        toast.success(t('machinery.fuel.tankForm.created'));
        onClose();
      }, onError);
    }
    const changes: Omit<UpdateFuelTankBody, 'farmId' | 'updatedAt'> = {
      ...(trimmed === tank.name ? {} : { name: trimmed }),
      ...(capacityMilli === tank.capacityMilli ? {} : { capacityMilli }),
      ...(low.milli === tank.minMilli ? {} : { minMilli: low.milli }),
    };
    if (Object.keys(changes).length === 0) {
      onClose();
      return Promise.resolve();
    }
    return update
      .mutateAsync({ id: tank.id, body: { farmId, updatedAt: tank.updatedAt, ...changes } })
      .then(() => {
        toast.success(t('machinery.fuel.tankForm.updated'));
        onClose();
      }, onError);
  };

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      dirty={dirty}
      busy={inFlight.pending}
      variant="confirm"
      overlay="import"
      width="doneAsk"
      grows
      title={
        tank
          ? t('machinery.fuel.tankForm.titleEdit', { name: tank.name })
          : t('machinery.fuel.tankForm.titleNew')
      }
      icon={
        <span className="flex size-[34px] flex-none items-center justify-center rounded-[9px] bg-[#f0fdf4]">
          {tank ? (
            <Pencil aria-hidden className="size-[18px] text-[#16a34a]" />
          ) : (
            <Fuel aria-hidden className="size-[18px] text-[#16a34a]" />
          )}
        </span>
      }
      footer={
        <>
          <DialogClose asChild>
            <Button variant="secondary" size="lg" disabled={inFlight.pending}>
              {t('machinery.fuel.tankForm.cancel')}
            </Button>
          </DialogClose>
          <Button
            size="lg"
            disabled={!isValid}
            loading={inFlight.pending}
            onClick={() => inFlight.run(save)}
          >
            {tank ? t('machinery.fuel.tankForm.save') : t('machinery.fuel.tankForm.create')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        {stale && <Callout tone="danger">{t('machinery.fuel.tankForm.errors.stale')}</Callout>}
        <Field label={t('machinery.fuel.tankForm.name')} required size="compact" error={nameError}>
          {(control) => (
            <Input
              {...control}
              maxLength={NAME_MAX}
              placeholder={t('machinery.fuel.tankForm.namePlaceholder')}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setNameError(undefined);
              }}
            />
          )}
        </Field>
        {/* P:3787-3788: capacity and minimum side by side on every width. */}
        <div className="grid grid-cols-2 gap-3">
          <Field
            label={t('machinery.fuel.tankForm.capacity')}
            size="compact"
            error={litreError(cap.error)}
          >
            {(control) => (
              <Input
                {...control}
                inputMode="decimal"
                className="tnum"
                placeholder={t('machinery.fuel.tankForm.capacityPlaceholder')}
                value={capacity}
                onChange={(event) => setCapacity(event.target.value)}
              />
            )}
          </Field>
          <Field
            label={t('machinery.fuel.tankForm.min')}
            size="compact"
            error={litreError(low.error)}
          >
            {(control) => (
              <Input
                {...control}
                inputMode="decimal"
                className="tnum"
                placeholder={t('machinery.fuel.tankForm.minPlaceholder')}
                value={min}
                onChange={(event) => setMin(event.target.value)}
              />
            )}
          </Field>
        </div>
        <p className="text-[11.5px] leading-normal text-[#64748b]">
          {tank ? t('machinery.fuel.tankForm.editNote') : t('machinery.fuel.tankForm.note')}
        </p>
      </div>
    </Modal>
  );
}
