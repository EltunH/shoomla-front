import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { useSelectedFarm } from '@/features/farm-scope';
import { errorMessageKey, isApiError } from '@/shared/api';
import { formatNumber } from '@/shared/lib/format';
import { useChanged } from '@/shared/lib/useChanged';
import { ConfirmDialog, Field, Input, Select, toast } from '@/shared/ui';
import { useCatalogListQuery, useCreateCatalogRow, useUpdateCatalogRow } from '../api/catalogApi';
import { materialsSource, useMaterialPreview } from '../api/materialsApi';
import { productsSource } from '../api/productsApi';
import { unitsSource } from '../api/unitsApi';
import { NAME_MAX, UNIT_SHORT_MAX, taskTypeDuplicateSchema } from '../schemas';
import type { MaterialCategory, MaterialDoseUnit, MaterialRow } from '../types';
import { fromMilli, materialCategory, prepParts } from '../materialPrep';
import { CatalogFormModal } from './CatalogFormModal';
import { isUniqueClash } from '../uniqueClash';
import { useSimilarNames } from '../api/useSimilarNames';
import { SimilarNameNote } from './SimilarNameNote';
import {
  materialName,
  productName,
  systemLabelClash,
  unitLabelClash,
  unitName,
  unitOption,
} from '../systemLabels';

const NAME_MIN = 2;
const NEW_UNIT = '__new';
const CATEGORIES: readonly MaterialCategory[] = ['INVENTORY', 'AGROCHEMICAL', 'SEEDLING'];
const DOSE_UNITS: readonly MaterialDoseUnit[] = [
  'ML_PER_100L',
  'G_PER_100L',
  'L_PER_HA',
  'KG_PER_HA',
];
const PREP_FIELDS = ['phi', 'reEntryHand', 'reEntryMachine', 'wash', 'doseNorm'] as const;
type NumberField = (typeof PREP_FIELDS)[number] | 'minStock';
/**
 * Whole days and hours (openapi integers, resolved Q253 a) with the backend's maximums, ten years
 * (BE:src/modules/materials/materials.constant.ts `MATERIAL_LIMIT`); the dose and the minimum are thousandths.
 */
const WHOLE_MAX: Partial<Record<NumberField, number>> = {
  phi: 3650,
  reEntryHand: 3650,
  reEntryMachine: 3650,
  wash: 87_600,
};
const WHOLE_TEXT = /^\d+$/;
const MILLI_TEXT = /^\d+([.,]\d{1,3})?$/;
// «+ Yeni vahid» inputs (P:4246): #86efac border, #f0fdf4, radius 10, padding 11px 13px, 13px.
const newUnitInput = 'border-brand-300 bg-brand-50 rounded-[10px] px-[13px] py-[11px] text-body';

/** Digits and «.» «,» only (P:16423); PHI keeps «-» so the field can say it is not allowed. */
const numeric = (value: string, minus = false) =>
  value.replace(minus ? /[^\d.,-]/g : /[^\d.,]/g, '');
const asText = (value: number | null | undefined) =>
  value == null ? '' : String(value).replace('.', ',');
const milliText = (milli: number | null | undefined) =>
  asText(milli == null ? null : fromMilli(milli));
const toMilli = (text: string) => Math.round(Number(text.replace(',', '.')) * 1000);

type MaterialFormDialogProps = {
  row: MaterialRow | null;
  onClose: () => void;
  onDelete?: (row: MaterialRow) => void;
  /** The orchard of a new material when it is not the selected one (the purchase drawer's, P:16158). */
  farmId?: string;
  /** The purchase drawer takes the saved material, or the duplicate's existing one (P:16539; owner Q260 a). */
  onSaved?: (materialId: string) => void;
};

/**
 * «Yeni material» / «Redaktə — material» (P:16385-16398, P:16423-16440, P:16482-16483, P:16536-16539; openapi
 * `/v1/materials/catalog`, BW8b5): name ≥ 2, the unit by id (a system unit by its short label, owner Q346 b; or a «+ Yeni
 * vahid» with its short: its own `POST /v1/units` first, owner Q495 a, hidden for a caller who cannot write units, D20),
 * the category with its fields (Ting: the crop from the orchard's products, Q279, `seedlingProductId`; Gübrə-dərman:
 * `isPreparation` with PHI, re-entry, wash, dose), the minimum. Whole days and hours, thousandths for the dose and the
 * minimum (resolved Q253 a): a text that does not read is its field's error before any request. A tara-like name is a
 * warning only (OPEN Q252 a: no reason). A duplicate (Q255 a: a toast and the existing material; a switched-off one
 * stays on the field; a base row by its label, owner Q498 a); leaving Gübrə-dərman with stored values asks first and
 * clears them in the same PATCH (Q257 a). The backend's refusals (3.7.5-seedling, 3.7.5-unit, 3.7.5-preparation) are
 * their field's error. «Sil» from the pencil (frame RC1).
 */
export function MaterialFormDialog({
  row,
  onClose,
  onDelete,
  farmId: givenFarmId,
  onSaved,
}: MaterialFormDialogProps) {
  const { t } = useTranslation();
  const selected = useSelectedFarm();
  const user = useCurrentUser();
  const farmId = givenFarmId ?? selected.farmId;
  const units = useCatalogListQuery(unitsSource, null);
  const products = useCatalogListQuery(productsSource, farmId);
  const materials = useCatalogListQuery(materialsSource, farmId);
  const createUnit = useCreateCatalogRow(unitsSource);
  const create = useCreateCatalogRow(materialsSource);
  const update = useUpdateCatalogRow(materialsSource);
  // Unit writes need a caller who covers every orchard (openapi `/v1/units`, D20; empty `farmIds` = every orchard).
  const canWriteUnits = user.farmIds.length === 0;
  const [name, setName] = useState(row?.name ?? '');
  const similarNames = useSimilarNames(
    '/materials/catalog',
    farmId,
    name,
    row?.id,
    (item) => materialName(item, t),
    materials.data,
  );
  // null = the default: the row's own unit, a new material's PIECE (owner Q346 b) once the units are read.
  const [picked, setPicked] = useState<string | null>(row?.unitId ?? null);
  const [newName, setNewName] = useState('');
  const [newShort, setNewShort] = useState('');
  const [category, setCategory] = useState<MaterialCategory>(
    row ? materialCategory(row) : 'INVENTORY',
  );
  const [cropId, setCropId] = useState(row?.seedlingProductId ?? '');
  const [numbers, setNumbers] = useState<Record<NumberField, string>>({
    phi: asText(row?.phiDays),
    reEntryHand: asText(row?.reiHandDays),
    reEntryMachine: asText(row?.reiMachineDays),
    wash: asText(row?.washHours),
    doseNorm: milliText(row?.doseNormMilli),
    minStock: milliText(row?.minQuantityMilli),
  });
  const [doseUnit, setDoseUnit] = useState<MaterialDoseUnit>(row?.doseUnit ?? 'ML_PER_100L');
  const [nameError, setNameError] = useState<string>();
  const [unitError, setUnitError] = useState<string>();
  const [cropError, setCropError] = useState<string>();
  const [doseUnitError, setDoseUnitError] = useState<string>();
  const [numberErrors, setNumberErrors] = useState<Partial<Record<NumberField, string>>>({});
  const [clearing, setClearing] = useState<string | null>(null);
  const dirty = useChanged(
    name.trim(),
    picked,
    newName.trim(),
    newShort.trim(),
    category,
    cropId,
    numbers,
    doseUnit,
  );

  // One unit catalogue (owner Q204 a; 3.10-registry.md:18, :73): its active rows, system then user (the list's order);
  // switched-off units leave the list (P:8172); an edited material keeps its own unit.
  const listed = (units.data ?? []).filter((item) => item.active || item.id === row?.unitId);
  const unit =
    picked ?? listed.find((item) => item.systemKey === 'PIECE')?.id ?? listed[0]?.id ?? '';
  const isNewUnit = unit === NEW_UNIT;
  const crops = (products.data ?? []).filter((product) => product.active);
  const crop = cropId || crops[0]?.id || '';
  const isPrep = category === 'AGROCHEMICAL';
  const trimmed = name.trim();
  const preview = useMaterialPreview(
    // Asked only on one farm (`enabled` below), so `''` is never sent (FF-e-5).
    { farmId: farmId ?? '', name: trimmed, category },
    row === null && farmId !== null && category === 'INVENTORY' && trimmed.length >= NAME_MIN,
  );
  const similar = row === null && category === 'INVENTORY' ? preview.data?.similarTara : null;
  const phiNegative = isPrep && numbers.phi.includes('-');
  const canSave =
    trimmed.length >= NAME_MIN &&
    farmId !== null &&
    units.isSuccess &&
    unit !== '' &&
    (!isNewUnit || (newName.trim() !== '' && newShort.trim() !== '')) &&
    (category !== 'SEEDLING' || crop !== '') &&
    !phiNegative;

  const setNumber = (field: NumberField, value: string) => {
    setNumbers((current) => ({ ...current, [field]: numeric(value, field === 'phi') }));
    setNumberErrors((current) => ({ ...current, [field]: undefined }));
  };

  /** The typed numbers as the API's integers; null when a text does not read (its field's error is set). */
  const readNumbers = () => {
    const errors: Partial<Record<NumberField, string>> = {};
    const values: Partial<Record<NumberField, number | null>> = {};
    for (const field of [...(isPrep ? PREP_FIELDS : []), 'minStock'] as const) {
      const text = numbers[field].trim();
      const max = WHOLE_MAX[field];
      if (!text) values[field] = null;
      else if (max !== undefined) {
        if (!WHOLE_TEXT.test(text)) errors[field] = t('validation.nonNegativeWhole');
        else if (Number(text) > max) {
          errors[field] = t('registry.catalog.materials.form.numberMax', {
            max: formatNumber(max),
          });
        } else values[field] = Number(text);
      } else if (MILLI_TEXT.test(text)) {
        const milli = toMilli(text);
        // A dose of 0 is no dose (openapi `doseNormMilli` minimum 1).
        values[field] = field === 'doseNorm' && milli === 0 ? null : milli;
      } else {
        errors[field] = t(
          field === 'doseNorm' ? 'validation.positiveNumber' : 'validation.nonNegativeNumber',
        );
      }
    }
    setNumberErrors(errors);
    return Object.keys(errors).length > 0 ? null : values;
  };

  /** The existing material a clash names (Q255 a): from a new form a live one is the answer (P:16539). */
  const clashed = (
    existing: { id: string; name: string; active: boolean } | undefined,
    typed: string,
  ) => {
    const listedRow = materials.data?.find((item) => item.id === existing?.id);
    const shown = listedRow ? materialName(listedRow, t) : (existing?.name ?? typed);
    if (row) {
      setNameError(t('registry.catalog.renameDuplicate', { name: shown }));
    } else if (!existing) {
      // The backend sends no details yet (BR-26): the typed text.
      setNameError(t('registry.catalog.materials.taken', { name: typed }));
    } else if (existing.active) {
      // Nothing written; the existing material is the answer (owner Q255 a: a toast for every spelling).
      toast.success(t('registry.catalog.materials.duplicate', { name: shown }));
      onSaved?.(existing.id);
      onClose();
    } else {
      setNameError(t('registry.catalog.materials.duplicateOff', { name: shown }));
    }
  };

  const handleError = (typed: string) => (error: unknown) => {
    if (isUniqueClash(error)) {
      clashed(taskTypeDuplicateSchema.safeParse(error.details).data?.existing, typed);
      return;
    }
    if (isApiError(error) && error.code === 'VALIDATION') {
      if (error.rule === '3.7.5-seedling') {
        if (error.field === 'unitId') {
          setUnitError(t('registry.catalog.materials.form.seedlingUnit'));
        } else setCropError(t('registry.catalog.materials.form.seedlingTaken'));
        return;
      }
      if (error.rule === '3.7.5-unit') {
        setUnitError(t('registry.catalog.materials.form.unitLocked'));
        return;
      }
      if (error.rule === '3.7.5-preparation' && error.field === 'doseUnit') {
        setDoseUnitError(t('validation.required'));
        return;
      }
    }
    toast.error(t(errorMessageKey(error)));
  };

  const submit = async (confirmed = false) => {
    const typed = name.trim();
    // A base row's label is the backend's duplicate too (owner Q498 a, until AN-285).
    const clash = systemLabelClash(materials.data ?? [], typed, (item) => materialName(item, t));
    if (clash && clash.id !== row?.id) {
      clashed({ id: clash.id, name: clash.name, active: clash.active }, typed);
      return;
    }
    const values = readNumbers();
    if (!values) return;
    // Leaving Gübrə-dərman clears the stored label values: the app asks first (owner Q257 a).
    if (row?.isPreparation && !isPrep && !confirmed) {
      const parts = prepParts(row, t);
      if (parts.length > 0) {
        setClearing(parts.join(' · '));
        return;
      }
    }
    let unitId = unit;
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
        // The select holds the written unit: a refused material leaves it (owner Q495 a).
        setPicked(created.id);
        unitId = created.id;
      } catch (error) {
        toast.error(t(errorMessageKey(error)));
        return;
      }
    }
    const doseNormMilli = values.doseNorm ?? null;
    const prep = {
      phiDays: values.phi ?? null,
      reiHandDays: values.reEntryHand ?? null,
      reiMachineDays: values.reEntryMachine ?? null,
      washHours: values.wash ?? null,
      doseNormMilli,
      doseUnit: doseNormMilli === null ? null : doseUnit,
    };
    const seedlingProductId = category === 'SEEDLING' ? crop : null;
    const fields = {
      name: typed,
      unitId,
      isPreparation: isPrep,
      minQuantityMilli: values.minStock ?? null,
    };
    if (row) {
      return update.mutateAsync(
        {
          id: row.id,
          body: {
            ...fields,
            seedlingProductId,
            // Not a preparation: every label value goes with it (BE rule 3.7.5-preparation).
            ...(isPrep
              ? prep
              : {
                  phiDays: null,
                  activeIngredient: null,
                  doseNormMilli: null,
                  doseUnit: null,
                  reiHandDays: null,
                  reiMachineDays: null,
                  washHours: null,
                }),
            updatedAt: row.updatedAt,
          },
        },
        {
          onSuccess: (saved) => {
            toast.success(t('registry.toast.updated', { name: materialName(saved, t) }));
            onClose();
          },
          onError: handleError(typed),
          onSettled: () => setClearing(null),
        },
      );
    }
    if (!farmId) return;
    return create.mutateAsync(
      {
        farmId,
        ...fields,
        ...(isPrep ? prep : {}),
        ...(seedlingProductId ? { seedlingProductId } : {}),
      },
      {
        onSuccess: (saved) => {
          toast.success(t('registry.catalog.saved'));
          onSaved?.(saved.id);
          onClose();
        },
        onError: handleError(typed),
      },
    );
  };

  const numberInput = (field: NumberField, label: string, placeholder: string) => (
    <Field
      key={field}
      label={label}
      showOptional
      error={
        field === 'phi' && phiNegative
          ? t('registry.catalog.materials.phiNegative')
          : numberErrors[field]
      }
    >
      {(control) => (
        <Input
          {...control}
          className="tnum"
          inputMode="decimal"
          value={numbers[field]}
          onChange={(event) => setNumber(field, event.target.value)}
          placeholder={placeholder}
        />
      )}
    </Field>
  );
  const form = (key: string) => t(`registry.catalog.materials.form.${key}` as never) as string;

  return (
    <>
      <CatalogFormModal
        title={t(
          row ? 'registry.catalog.editTitle.materials' : 'registry.catalog.newTitle.materials',
        )}
        isEdit={row !== null}
        canSave={canSave}
        onSubmit={() => submit()}
        onClose={onClose}
        onDelete={row && onDelete ? () => onDelete(row) : undefined}
        dirty={dirty}
      >
        <Field label={form('name')} required error={nameError}>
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
                placeholder={form('namePlaceholder')}
              />
              <SimilarNameNote names={similarNames} />
            </>
          )}
        </Field>
        <div>
          <Field label={form('unit')} required error={unitError}>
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
                {listed.map((item) => (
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
        <Field label={form('category')} required>
          {(control) => (
            <Select
              {...control}
              value={category}
              onChange={(event) => {
                setCategory(event.target.value as MaterialCategory);
                setNumberErrors({});
                setUnitError(undefined);
                setCropError(undefined);
              }}
            >
              {CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {t(`registry.catalog.materials.category.${item}`)}
                </option>
              ))}
            </Select>
          )}
        </Field>
        {category === 'SEEDLING' && (
          <Field label={form('crop')} required error={cropError}>
            {(control) => (
              <Select
                {...control}
                value={crop}
                onChange={(event) => {
                  setCropId(event.target.value);
                  setCropError(undefined);
                }}
                disabled={products.isPending}
              >
                {crops.map((product) => (
                  <option key={product.id} value={product.id}>
                    {productName(product, t)}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        )}
        {isPrep && (
          <>
            {numberInput('phi', form('phi'), form('phiPlaceholder'))}
            {numberInput('reEntryHand', form('reEntryHand'), form('reEntryHandPlaceholder'))}
            {numberInput(
              'reEntryMachine',
              form('reEntryMachine'),
              form('reEntryMachinePlaceholder'),
            )}
            {numberInput('wash', form('wash'), form('washPlaceholder'))}
            {numberInput('doseNorm', form('doseNorm'), form('doseNormPlaceholder'))}
            <Field label={form('doseUnit')} showOptional error={doseUnitError}>
              {(control) => (
                <Select
                  {...control}
                  value={doseUnit}
                  onChange={(event) => {
                    setDoseUnit(event.target.value as MaterialDoseUnit);
                    setDoseUnitError(undefined);
                  }}
                >
                  {DOSE_UNITS.map((item) => (
                    <option key={item} value={item}>
                      {t(`fieldWork.doseUnit.${item}`)}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          </>
        )}
        {numberInput('minStock', form('minStock'), form('minStockPlaceholder'))}
        {similar && (
          // Tara-like name (P:4249-4253; live L-7): #fffbeb, #fde68a, radius 9, padding 10px 12px, 11.5px #92400e. A
          // warning only (OPEN Q252 a): no reason is asked or sent.
          <p className="rounded-[9px] border border-warning-border bg-warning-tint px-3 py-[10px] text-badge leading-[1.5] text-warning-strong">
            {t('registry.catalog.materials.taraWarning', { tara: similar })}
          </p>
        )}
      </CatalogFormModal>
      {clearing !== null && (
        <ConfirmDialog
          open
          onOpenChange={(open) => !open && setClearing(null)}
          title={t('registry.catalog.materials.clear.title')}
          confirmLabel={t('registry.catalog.materials.clear.confirm')}
          onConfirm={() => submit(true)}
          isPending={update.isPending}
        >
          <p>
            {t('registry.catalog.materials.clear.body', {
              category: t(`registry.catalog.materials.category.${category}`),
              list: clearing,
            })}
          </p>
        </ConfirmDialog>
      )}
    </>
  );
}
