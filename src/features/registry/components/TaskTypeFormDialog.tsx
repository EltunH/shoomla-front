import { Lock } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSelectedFarm } from '@/features/farm-scope';
import { errorMessageKey } from '@/shared/api';
import { Field, Input, Select, toast } from '@/shared/ui';
import { useCatalogListQuery, useUpdateCatalogRow } from '../api/catalogApi';
import { isNormError, tasksSource, useCreateTaskType } from '../api/tasksApi';
import { unitsSource } from '../api/unitsApi';
import { NAME_MAX, taskTypeDuplicateSchema } from '../schemas';
import type { TaskGroup, TaskTypeRow } from '../types';
import { CatalogFormModal } from './CatalogFormModal';
import { isUniqueClash } from '../uniqueClash';
import { useSimilarNames } from '../api/useSimilarNames';
import { SimilarNameNote } from './SimilarNameNote';
import { storedUnitText, unitTextOption } from '../systemLabels';

const NAME_MIN = 2;
const OBSERVATION = '__observation';
const NEW_UNIT = '__new';
const GROUPS: readonly TaskGroup[] = ['GENERAL', 'IRRIGATION', 'SPRAY_FERT'];
// «+ Yeni vahid» inputs (P:4246; live L-14): #86efac border, #f0fdf4, radius 10, padding 11px 13px, 13px.
const newUnitInput = 'border-brand-300 bg-brand-50 rounded-[10px] px-[13px] py-[11px] text-body';

type TaskTypeFormDialogProps = {
  row: TaskTypeRow | null;
  onClose: () => void;
  onDelete?: (row: TaskTypeRow) => void;
  /** The orchard of a new task when it is not the selected one (the plan drawer's, P:14085). */
  farmId?: string;
  /** The plan drawer puts the saved task, or the duplicate's existing one, into its line (P:16562-16564; Q251 a). */
  onSaved?: (taskTypeId: string) => void;
};

/**
 * «Yeni əməliyyat növü» / «Redaktə — əməliyyat növü» (P:16353, P:16404-16432, P:16501-16510, P:16559-16565): name
 * (trimmed ≥ 2), unit (or «müşahidə» = observation, or a «+ Yeni vahid» with its short, both needed, P:16425), group,
 * material need, the norm for this orchard (validated by the backend, owner Q236 a). A task with completed lines keeps
 * its unit: the amber lock box (P:16404-16408, AN-227; by id, Q249 a). Every duplicate is the field error with the
 * prototype text (Q246 a, Q248 a, Q215 a); a refused task writes no unit (Q247 a); «Sil» from the pencil (Q244 b).
 */
export function TaskTypeFormDialog({
  row,
  onClose,
  onDelete,
  farmId: givenFarmId,
  onSaved,
}: TaskTypeFormDialogProps) {
  const { t } = useTranslation();
  const selected = useSelectedFarm();
  const farmId = givenFarmId ?? selected.farmId;
  const units = useCatalogListQuery(unitsSource, null);
  const create = useCreateTaskType();
  const update = useUpdateCatalogRow(tasksSource);
  const isLocked = row !== null && row.completedCount > 0;
  const [name, setName] = useState(row?.name ?? '');
  const similar = useSimilarNames('/task-types', farmId, name, row?.id);
  const [unit, setUnit] = useState<string>(row ? (row.unit ?? OBSERVATION) : storedUnitText('ROW'));
  const [newName, setNewName] = useState('');
  const [newShort, setNewShort] = useState('');
  const [group, setGroup] = useState<TaskGroup>(row?.group ?? 'GENERAL');
  const [needsMaterial, setNeedsMaterial] = useState(row?.needsMaterial ?? false);
  const [norm, setNorm] = useState(row?.norm == null ? '' : String(row.norm).replace('.', ','));
  const [nameError, setNameError] = useState<string>();
  const [normError, setNormError] = useState<string>();

  // One unit catalogue (owner Q204 a; 3.10-registry.md:18, :73): the active system rows, «müşahidə», the active user
  // rows (P:16334 order); switched-off units leave the list (P:8172); an edited task keeps its own unit. A system unit
  // by its short label (owner Q346 b, Q449 a); the task still sends the stored text, not the label, until BW8b4 sends
  // `unitId` (AU-fix: the label followed the UI language).
  const active = (units.data ?? []).filter((item) => item.active);
  const systemUnits = active
    .filter((item) => item.systemKey !== null)
    .map((item) => unitTextOption(item, t));
  const options = active.filter((item) => item.systemKey === null).map((item) => item.name);
  if (
    row?.unit &&
    !systemUnits.some((option) => option.value === row.unit) &&
    !options.includes(row.unit)
  ) {
    options.push(row.unit);
  }
  const isNewUnit = unit === NEW_UNIT;
  const canSave =
    name.trim().length >= NAME_MIN &&
    farmId !== null &&
    (!isNewUnit || (newName.trim() !== '' && newShort.trim() !== ''));

  const fields = {
    name: name.trim(),
    group,
    needsMaterial,
    norm: norm.trim() || null,
    ...(isLocked
      ? {}
      : {
          unit: unit === OBSERVATION || isNewUnit ? null : unit,
          newUnit: isNewUnit ? { name: newName.trim(), short: newShort.trim() } : null,
        }),
  };

  const handleError = (error: unknown) => {
    if (isNormError(error)) {
      setNormError(t('registry.catalog.tasks.norm.invalid'));
      return;
    }
    const duplicate = isUniqueClash(error)
      ? taskTypeDuplicateSchema.safeParse(error.details).data
      : undefined;
    if (!duplicate) {
      toast.error(t(errorMessageKey(error)));
      return;
    }
    const text = row
      ? t('registry.catalog.tasks.renameDuplicate')
      : t('registry.catalog.tasks.duplicate', { name: duplicate.existing.name });
    // From the plan drawer the existing task goes into the line (P:16562) while the pickers have it.
    if (!row && onSaved && duplicate.existing.active) {
      toast.error(text);
      onSaved(duplicate.existing.id);
      onClose();
      return;
    }
    setNameError(text);
  };

  const submit = () => {
    if (row) {
      return update.mutateAsync(
        { id: row.id, body: { ...fields, updatedAt: row.updatedAt } },
        {
          // «{name} yeniləndi» also for an unchanged save (P:16510).
          onSuccess: (saved) => {
            toast.success(t('registry.toast.updated', { name: saved.name }));
            onClose();
          },
          onError: handleError,
        },
      );
    }
    if (!farmId) return;
    return create.mutateAsync(
      { farmId, unit: null, newUnit: null, ...fields },
      {
        onSuccess: (saved) => {
          if (saved.createdUnit) {
            toast.success(t('registry.catalog.tasks.unitAdded', saved.createdUnit));
          }
          toast.success(t('registry.catalog.saved'));
          onSaved?.(saved.id);
          onClose();
        },
        onError: handleError,
      },
    );
  };

  return (
    <CatalogFormModal
      title={t(row ? 'registry.catalog.editTitle.tasks' : 'registry.catalog.newTitle.tasks')}
      isEdit={row !== null}
      canSave={canSave}
      onSubmit={submit}
      onClose={onClose}
      onDelete={row && onDelete ? () => onDelete(row) : undefined}
    >
      <Field label={t('registry.catalog.tasks.form.name')} required error={nameError}>
        {(control) => (
          <>
            <Input
              {...control}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setNameError(undefined);
              }}
              maxLength={NAME_MAX}
              placeholder={t('registry.catalog.tasks.form.namePlaceholder')}
            />
            <SimilarNameNote names={similar} />
          </>
        )}
      </Field>
      {isLocked ? (
        <div>
          <p className="mb-1.5 text-compact font-semibold text-ink-2">
            {t('registry.catalog.tasks.form.unit')}
            <span className="text-danger"> *</span>
          </p>
          {/* Lock box (P:16404-16408; live L-10): #fffbeb, #fde68a, radius 10, padding 11px 13px, 12.5px #92400e. */}
          <div className="flex min-h-11 items-start gap-2 rounded-[10px] border border-warning-border bg-warning-tint px-[13px] py-[11px] text-compact leading-normal text-warning-strong">
            <Lock aria-hidden className="mt-0.5 size-[13px] shrink-0" />
            <span>
              {t('registry.catalog.tasks.form.unitLock', {
                unit: row.unit ?? t('registry.catalog.tasks.form.unitObservation'),
                n: row.completedCount,
              })}
            </span>
          </div>
        </div>
      ) : (
        <div>
          <Field label={t('registry.catalog.tasks.form.unit')} required>
            {(control) => (
              <Select
                {...control}
                value={unit}
                onChange={(event) => setUnit(event.target.value)}
                disabled={units.isPending}
              >
                {systemUnits.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
                <option value={OBSERVATION}>
                  {t('registry.catalog.tasks.form.unitObservation')}
                </option>
                {options.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
                <option value={NEW_UNIT}>{t('registry.catalog.tasks.form.unitNew')}</option>
              </Select>
            )}
          </Field>
          {isNewUnit && (
            <div className="mt-2 flex gap-2">
              <Input
                aria-label={t('registry.catalog.tasks.form.newUnitName')}
                value={newName}
                onChange={(event) => setNewName(event.target.value)}
                placeholder={t('registry.catalog.tasks.form.newUnitNamePlaceholder')}
                className={`min-w-0 flex-[2] ${newUnitInput}`}
              />
              <Input
                aria-label={t('registry.catalog.tasks.form.newUnitShort')}
                value={newShort}
                onChange={(event) => setNewShort(event.target.value)}
                placeholder={t('registry.catalog.tasks.form.newUnitShortPlaceholder')}
                className={`min-w-0 flex-1 ${newUnitInput}`}
              />
            </div>
          )}
        </div>
      )}
      <Field label={t('registry.catalog.tasks.form.group')} showOptional>
        {(control) => (
          <Select
            {...control}
            value={group}
            onChange={(event) => setGroup(event.target.value as TaskGroup)}
          >
            {GROUPS.map((item) => (
              <option key={item} value={item}>
                {t(`registry.catalog.tasks.group.${item}`)}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label={t('registry.catalog.tasks.form.material')} required>
        {(control) => (
          <Select
            {...control}
            value={needsMaterial ? 'on' : 'off'}
            onChange={(event) => setNeedsMaterial(event.target.value === 'on')}
          >
            <option value="off">{t('registry.catalog.tasks.material.toggleOff')}</option>
            <option value="on">{t('registry.catalog.tasks.material.toggleOn')}</option>
          </Select>
        )}
      </Field>
      <Field label={t('registry.catalog.tasks.form.norm')} showOptional error={normError}>
        {(control) => (
          <Input
            {...control}
            className="tnum"
            value={norm}
            onChange={(event) => {
              setNorm(event.target.value);
              setNormError(undefined);
            }}
            placeholder={t('registry.catalog.tasks.form.normPlaceholder')}
          />
        )}
      </Field>
    </CatalogFormModal>
  );
}
