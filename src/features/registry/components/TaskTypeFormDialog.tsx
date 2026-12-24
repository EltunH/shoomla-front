import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { useSelectedFarm } from '@/features/farm-scope';
import { errorMessageKey } from '@/shared/api';
import { useChanged } from '@/shared/lib/useChanged';
import { Field, Input, Select, toast } from '@/shared/ui';
import { useCatalogListQuery, useCreateCatalogRow, useUpdateCatalogRow } from '../api/catalogApi';
import { isNormInvalid, taskRefusal, tasksSource, useSetTaskNorm } from '../api/tasksApi';
import { unitsSource } from '../api/unitsApi';
import { NAME_MAX, UNIT_SHORT_MAX, taskTypeDuplicateSchema } from '../schemas';
import {
  systemLabelClash,
  taskTypeName,
  unitLabelClash,
  unitName,
  unitOption,
} from '../systemLabels';
import type { TaskGroup, TaskTypeRow } from '../types';
import { CatalogFormModal } from './CatalogFormModal';
import { isUniqueClash } from '../uniqueClash';
import { useSimilarNames } from '../api/useSimilarNames';
import { SimilarNameNote } from './SimilarNameNote';
import { normMilliOf, normTextOf } from '../taskText';

const NAME_MIN = 2;
const OBSERVATION = '__observation';
const NEW_UNIT = '__new';
const GROUPS: readonly TaskGroup[] = ['GENERAL', 'WATER', 'CHEMICAL'];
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
 * «Yeni əməliyyat növü» / «Redaktə — əməliyyat növü» (P:16353, P:16404-16432, P:16501-16510, P:16559-16565; openapi
 * `/v1/task-types`, BW8b4): name (trimmed ≥ 2), the unit by id (a system unit by its short label, owner Q346 b; or
 * «müşahidə» = observation; or a «+ Yeni vahid» with its short, both needed, P:16425), the group, the material need (a
 * «Dərman-gübrə» task always needs it, P:7631: the form never offers «off»). A «+ Yeni vahid» is its own
 * `POST /v1/units` first (owner Q495 a, until AN-284): a refused task leaves the unit, which the select then holds; a
 * caller who cannot write units (D20: not every orchard) does not see it. The hand norm of this orchard (owner Q494
 * re-decided, Q236 a: empty or a number > 0, else the field error and nothing is sent) goes after the task's own save
 * on its pending path (BR-29), only when it changed and the task has a unit; its refusal is an error toast by name (the
 * task stays saved). A unit change on a task with completed work is the backend's field error (rule `3.10.5-unit`). Every
 * duplicate is the field error with the prototype text (Q246 a, Q248 a; a base row by its label, owner Q498 a); «Sil»
 * from the pencil (Q244 b).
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
  const user = useCurrentUser();
  const farmId = givenFarmId ?? row?.farmId ?? selected.farmId;
  const units = useCatalogListQuery(unitsSource, null);
  const tasks = useCatalogListQuery(tasksSource, farmId);
  const createUnit = useCreateCatalogRow(unitsSource);
  const create = useCreateCatalogRow(tasksSource);
  const update = useUpdateCatalogRow(tasksSource);
  const setNorm = useSetTaskNorm();
  // Unit writes need a caller who covers every orchard (openapi `/v1/units`, D20; empty `farmIds` = every orchard).
  const canWriteUnits = user.farmIds.length === 0;
  const [name, setName] = useState(row?.name ?? '');
  const similar = useSimilarNames(
    '/task-types',
    farmId,
    name,
    row?.id,
    (item) => taskTypeName(item, t),
    tasks.data,
  );
  // null = the default: the row's own unit, a new task's «cərgə» (P:16404) once the units are read.
  const [picked, setPicked] = useState<string | null>(row ? (row.unitId ?? OBSERVATION) : null);
  const [newName, setNewName] = useState('');
  const [newShort, setNewShort] = useState('');
  const [group, setGroup] = useState<TaskGroup>(row?.workGroup ?? 'GENERAL');
  const [needsMaterial, setNeedsMaterial] = useState(row?.needsMaterial ?? false);
  const [norm, setNormText] = useState(normTextOf(row?.normMilli));
  const [nameError, setNameError] = useState<string>();
  const [normError, setNormError] = useState<string>();
  const [unitError, setUnitError] = useState<string>();
  const [groupError, setGroupError] = useState<string>();
  const [materialError, setMaterialError] = useState<string>();
  const dirty = useChanged(
    name.trim(),
    picked,
    newName.trim(),
    newShort.trim(),
    group,
    needsMaterial,
    norm.trim(),
  );

  // One unit catalogue (owner Q204 a; 3.10-registry.md:18, :73): the active system rows, «müşahidə», the active user
  // rows (P:16334 order); switched-off units leave the list (P:8172); an edited task keeps its own unit.
  const all = units.data ?? [];
  const listed = all.filter((item) => item.active || item.id === row?.unitId);
  const systemUnits = listed.filter((item) => item.systemKey !== null);
  const userUnits = listed.filter((item) => item.systemKey === null);
  const unit = picked ?? all.find((item) => item.systemKey === 'ROW')?.id ?? OBSERVATION;
  const isNewUnit = unit === NEW_UNIT;
  const isChemical = group === 'CHEMICAL';
  const canSave =
    name.trim().length >= NAME_MIN &&
    farmId !== null &&
    units.isSuccess &&
    (!isNewUnit || (newName.trim() !== '' && newShort.trim() !== ''));

  const taken = (shown: string) =>
    row
      ? t('registry.catalog.tasks.renameDuplicate')
      : t('registry.catalog.tasks.duplicate', { name: shown });

  /** The existing task a clash names: from the plan drawer a live one goes into the line (P:16562). */
  const clashed = (
    existing: { id?: string; name: string; active: boolean } | undefined,
    typed: string,
  ) => {
    const text = taken(existing?.name ?? typed);
    if (!row && onSaved && existing?.id && existing.active) {
      toast.error(text);
      onSaved(existing.id);
      onClose();
      return;
    }
    setNameError(text);
  };

  const handleError = (error: unknown) => {
    if (isUniqueClash(error)) {
      clashed(taskTypeDuplicateSchema.safeParse(error.details).data?.existing, name.trim());
      return;
    }
    const refusal = taskRefusal(error);
    if (refusal?.rule === '3.10.5-unit') {
      setUnitError(t('registry.catalog.tasks.form.unitLocked'));
      return;
    }
    // Out of WATER while completed work carries water hours (openapi:35218, owner Q652 a).
    if (refusal?.rule === '3.10.5-water-facts') {
      setGroupError(t('registry.catalog.tasks.form.waterFacts'));
      return;
    }
    // Into WATER while a pending row of the task carries a wage (BE task-type.service.ts `hasPendingWage`).
    if (refusal?.rule === '3.6.5-irrigation') {
      setGroupError(t('registry.catalog.tasks.form.waterWage'));
      return;
    }
    if (refusal?.rule === '3.10.5-work-group') {
      const text = t('registry.catalog.tasks.form.workGroupError');
      if (refusal.field === 'needsMaterial') setMaterialError(text);
      else if (refusal.field === 'unitId') setUnitError(text);
      else setGroupError(text);
      return;
    }
    toast.error(t(errorMessageKey(error)));
  };

  const submit = async () => {
    const typed = name.trim();
    // A base row's label is the backend's duplicate too (owner Q498 a, until AN-285).
    const clash = systemLabelClash(tasks.data ?? [], typed, (item) => taskTypeName(item, t));
    if (clash && clash.id !== row?.id) {
      clashed({ id: clash.id, name: taskTypeName(clash, t), active: clash.active }, typed);
      return;
    }
    const normMilli = normMilliOf(norm);
    if (normMilli === undefined) {
      setNormError(t('registry.catalog.tasks.norm.invalid'));
      return;
    }
    let unitId = unit === OBSERVATION ? null : unit;
    if (isNewUnit) {
      // A system unit's label is the backend's duplicate too (owner Q498 a, until AN-285).
      const unitClash = unitLabelClash(units.data ?? [], newName.trim(), t);
      if (unitClash) {
        setUnitError(t('registry.catalog.units.duplicate', { name: unitName(unitClash, t) }));
        return;
      }
      try {
        const created = await createUnit.mutateAsync({
          name: newName.trim(),
          shortName: newShort.trim(),
        });
        toast.success(
          t('registry.catalog.tasks.unitAdded', { name: created.name, short: created.shortName }),
        );
        // The select holds the written unit: a refused task leaves it (owner Q495 a).
        setPicked(created.id);
        unitId = created.id;
      } catch (error) {
        toast.error(t(errorMessageKey(error)));
        return;
      }
    }
    const fields = {
      name: typed,
      unitId,
      workGroup: group,
      needsMaterial: isChemical || needsMaterial,
    };
    /** The changed hand norm of a task with a unit (BR-29); its failure is a toast, the task stays saved. */
    const writeNorm = async (saved: TaskTypeRow) => {
      if (unitId === null || normMilli === (row?.normMilli ?? null)) return;
      try {
        await setNorm.mutateAsync({ id: saved.id, farmId: saved.farmId, normMilli });
      } catch (error) {
        toast.error(
          t(isNormInvalid(error) ? 'registry.catalog.tasks.norm.invalid' : errorMessageKey(error)),
        );
      }
    };
    if (row) {
      return update
        .mutateAsync(
          { id: row.id, body: { ...fields, updatedAt: row.updatedAt } },
          { onError: handleError },
        )
        .then(async (saved) => {
          await writeNorm(saved);
          // «{name} yeniləndi» also for an unchanged save (P:16510).
          toast.success(t('registry.toast.updated', { name: taskTypeName(saved, t) }));
          onClose();
        });
    }
    if (!farmId) return;
    return create
      .mutateAsync({ farmId, ...fields }, { onError: handleError })
      .then(async (saved) => {
        await writeNorm(saved);
        toast.success(t('registry.catalog.saved'));
        onSaved?.(saved.id);
        onClose();
      });
  };

  return (
    <CatalogFormModal
      title={t(row ? 'registry.catalog.editTitle.tasks' : 'registry.catalog.newTitle.tasks')}
      isEdit={row !== null}
      canSave={canSave}
      onSubmit={submit}
      onClose={onClose}
      onDelete={row && onDelete ? () => onDelete(row) : undefined}
      dirty={dirty}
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
      <div>
        <Field label={t('registry.catalog.tasks.form.unit')} required error={unitError}>
          {(control) => (
            <Select
              {...control}
              value={unit}
              onChange={(event) => {
                setPicked(event.target.value);
                setUnitError(undefined);
              }}
              disabled={units.isPending}
            >
              {systemUnits.map((item) => (
                <option key={item.id} value={item.id}>
                  {unitOption(item, t)}
                </option>
              ))}
              <option value={OBSERVATION}>
                {t('registry.catalog.tasks.form.unitObservation')}
              </option>
              {userUnits.map((item) => (
                <option key={item.id} value={item.id}>
                  {unitOption(item, t)}
                </option>
              ))}
              {canWriteUnits && (
                <option value={NEW_UNIT}>{t('registry.catalog.tasks.form.unitNew')}</option>
              )}
            </Select>
          )}
        </Field>
        {isNewUnit && (
          <div className="mt-2 flex gap-2">
            <Input
              aria-label={t('registry.catalog.tasks.form.newUnitName')}
              value={newName}
              onChange={(event) => {
                setNewName(event.target.value);
                setUnitError(undefined);
              }}
              maxLength={NAME_MAX}
              placeholder={t('registry.catalog.tasks.form.newUnitNamePlaceholder')}
              className={`min-w-0 flex-[2] ${newUnitInput}`}
            />
            <Input
              aria-label={t('registry.catalog.tasks.form.newUnitShort')}
              value={newShort}
              onChange={(event) => setNewShort(event.target.value)}
              maxLength={UNIT_SHORT_MAX}
              placeholder={t('registry.catalog.tasks.form.newUnitShortPlaceholder')}
              className={`min-w-0 flex-1 ${newUnitInput}`}
            />
          </div>
        )}
      </div>
      <Field label={t('registry.catalog.tasks.form.group')} showOptional error={groupError}>
        {(control) => (
          <Select
            {...control}
            value={group}
            onChange={(event) => {
              setGroup(event.target.value as TaskGroup);
              setGroupError(undefined);
              setMaterialError(undefined);
            }}
          >
            {GROUPS.map((item) => (
              <option key={item} value={item}>
                {t(`registry.catalog.tasks.group.${item}`)}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label={t('registry.catalog.tasks.form.material')} required error={materialError}>
        {(control) => (
          <Select
            {...control}
            value={isChemical || needsMaterial ? 'on' : 'off'}
            onChange={(event) => {
              setNeedsMaterial(event.target.value === 'on');
              setMaterialError(undefined);
            }}
            disabled={isChemical}
          >
            {!isChemical && (
              <option value="off">{t('registry.catalog.tasks.material.toggleOff')}</option>
            )}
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
              setNormText(event.target.value);
              setNormError(undefined);
            }}
            placeholder={t('registry.catalog.tasks.form.normPlaceholder')}
          />
        )}
      </Field>
    </CatalogFormModal>
  );
}
