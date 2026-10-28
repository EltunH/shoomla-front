import { TriangleAlert } from 'lucide-react';
import type { UseFormRegister } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { formatDate } from '@/shared/lib/format';
import { Field, Select } from '@/shared/ui';
import { useMachineOptionsQuery } from '../api/useFieldWorkQueries';
import type { MachineOption, PlanFormValues, PlanPreview } from '../types';

type MachineFieldsProps = {
  farmId: string;
  register: UseFormRegister<PlanFormValues>;
  machineId: string;
  implementId: string;
  /** The plan preview's busy list (AN-65); undefined while there is no answer. */
  busy: PlanPreview['machineBusy'] | undefined;
  /** Id of the no-tractor banner, focused by the drawer when a save is refused for it. */
  noTractorId: string;
};

// Prototype selects: 10px 12px padding on the compact 13.5px control (P:5135).
const selectClass = 'px-3 py-[10px]';
const amberBox =
  'flex gap-2 rounded-[9px] border border-warning-border bg-warning-tint px-3 py-[9px] text-[11.5px] font-semibold text-warning-strong';

/**
 * F1 «Texnika (özügedən) / Aqreqat» (P:5133-5145): one machine and one towed implement per plan, shown only when the
 * farm has a self-propelled machine. The busy warning is the backend's (R-58, AN-65); the driver select is 15e-2.
 */
export function MachineFields({
  farmId,
  register,
  machineId,
  implementId,
  busy,
  noTractorId,
}: MachineFieldsProps) {
  const { t } = useTranslation();
  const machines = useMachineOptionsQuery(farmId);
  const options = machines.data ?? [];
  const tractors = options.filter((item) => item.class === 'SELF_PROPELLED');
  const towed = options.filter((item) => item.class === 'IMPLEMENT');
  if (tractors.length === 0) return null;

  const label = (item: MachineOption) =>
    t('fieldWork.machine.option', { name: item.name, type: item.typeName });
  const nameOf = (id: string) => options.find((item) => item.id === id)?.name ?? '—';
  // Only units still picked: the answer on screen may be an older one that named a unit cleared since.
  const busySentences = (busy ?? [])
    .filter((item) => item.unitId === machineId || item.unitId === implementId)
    .map((item) => {
      const options = {
        name: nameOf(item.unitId),
        count: item.more,
        list: item.entries
          .map((entry) =>
            t('fieldWork.machine.busyEntry', {
              docNo: entry.docNo,
              task: entry.taskTypeName,
              date: formatDate(entry.businessDate),
            }),
          )
          .join(t('fieldWork.machine.listSeparator')),
      };
      return {
        unitId: item.unitId,
        text:
          item.more > 0
            ? t('fieldWork.machine.busyMore', options)
            : t('fieldWork.machine.busy', options),
      };
    });

  return (
    <>
      <div className="grid items-stretch gap-[14px] lg:grid-cols-2 lg:gap-x-5 lg:gap-y-4">
        <Field
          label={t('fieldWork.machine.machine')}
          labelHint={t('fieldWork.machine.machineHint')}
          size="compact"
        >
          {(control) => (
            <Select {...control} {...register('machineId')} className={selectClass}>
              <option value="">{t('fieldWork.machine.noMachine')}</option>
              {tractors.map((item) => (
                <option key={item.id} value={item.id}>
                  {label(item)}
                </option>
              ))}
            </Select>
          )}
        </Field>
        {towed.length > 0 && (
          <Field
            label={t('fieldWork.machine.implement')}
            labelHint={t('fieldWork.machine.implementHint')}
            size="compact"
          >
            {(control) => (
              <Select {...control} {...register('implementId')} className={selectClass}>
                <option value="">{t('fieldWork.machine.noImplement')}</option>
                {towed.map((item) => (
                  <option key={item.id} value={item.id}>
                    {label(item)}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        )}
      </div>
      {busySentences.length > 0 && (
        <p role="status" className={`${amberBox} items-start leading-[1.5]`}>
          <TriangleAlert aria-hidden className="mt-px size-[14px] flex-none text-warning" />
          <span>
            {busySentences.map((sentence) => (
              <span key={sentence.unitId}>{sentence.text} </span>
            ))}
            {t('fieldWork.machine.busyNote')}
          </span>
        </p>
      )}
      {implementId && !machineId && (
        <p id={noTractorId} tabIndex={-1} role="alert" className={`${amberBox} items-center`}>
          <TriangleAlert aria-hidden className="size-[14px] flex-none text-warning" />
          <span>{t('fieldWork.machine.noTractor')}</span>
        </p>
      )}
    </>
  );
}
