import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSelectedFarm } from '@/features/farm-scope';
import { errorMessageKey, isApiError } from '@/shared/api';
import { ConfirmDialog, Field, Input, Select, toast } from '@/shared/ui';
import { useCatalogListQuery, useUpdateCatalogRow } from '../api/catalogApi';
import { materialsSource, useCreateMaterial, useMaterialPreview } from '../api/materialsApi';
import { productsSource } from '../api/productsApi';
import { unitsSource } from '../api/unitsApi';
import {
  NAME_MAX,
  materialClearsSchema,
  materialNumberErrorSchema,
  taskTypeDuplicateSchema,
} from '../schemas';
import type { MaterialCategory, MaterialDoseUnit, MaterialRow } from '../types';
import { prepParts } from '../materialPrep';
import { CatalogFormModal } from './CatalogFormModal';
import { isUniqueClash } from '../uniqueClash';
import { useSimilarNames } from '../api/useSimilarNames';
import { SimilarNameNote } from './SimilarNameNote';
import { productName, storedUnitText, unitTextOption } from '../systemLabels';

const NAME_MIN = 2;
const REASON_MIN = 3;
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
// «+ Yeni vahid» inputs (P:4246): #86efac border, #f0fdf4, radius 10, padding 11px 13px, 13px.
const newUnitInput = 'border-brand-300 bg-brand-50 rounded-[10px] px-[13px] py-[11px] text-body';

/** Digits and «.» «,» only (P:16423); PHI keeps «-» so the field can say it is not allowed. */
const numeric = (value: string, minus = false) =>
  value.replace(minus ? /[^\d.,-]/g : /[^\d.,]/g, '');
const asText = (value: number | null | undefined) =>
  value == null ? '' : String(value).replace('.', ',');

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
 * «Yeni material» / «Redaktə — material» (P:16385-16398, P:16423-16440, P:16482-16483, P:16536-16539): name ≥ 2, unit
 * (or a «+ Yeni vahid» written only with the material, owner Q247 a), category with its fields (Ting: the crop from the
 * orchard's products, Q279; Gübrə-dərman: PHI, re-entry, wash, dose), the minimum. The backend reads the numbers (owner
 * Q253 a: a refused one is its field's error), answers the tara-like name (Q252 a: a reason of 3+ needed), a duplicate
 * (Q255 a: a toast and the existing material; a switched-off one stays on the field) and a category change that clears
 * stored values (Q257 a: a confirm names them). «Sil» from the pencil (frame RC1).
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
  const farmId = givenFarmId ?? selected.farmId;
  const units = useCatalogListQuery(unitsSource, null);
  const products = useCatalogListQuery(productsSource, farmId);
  const create = useCreateMaterial();
  const update = useUpdateCatalogRow(materialsSource);
  const [name, setName] = useState(row?.name ?? '');
  const similarNames = useSimilarNames('/materials/catalog', farmId, name, row?.id);
  // PIECE first (the picker shows its short, owner Q346 b; the stored text is sent, AU-fix).
  const [unit, setUnit] = useState(row?.unit ?? storedUnitText('PIECE'));
  const [newName, setNewName] = useState('');
  const [newShort, setNewShort] = useState('');
  const [category, setCategory] = useState<MaterialCategory>(row?.category ?? 'INVENTORY');
  const [cropId, setCropId] = useState(row?.crop?.id ?? '');
  const [numbers, setNumbers] = useState<Record<NumberField, string>>({
    phi: asText(row?.phiDays),
    reEntryHand: asText(row?.reEntryHandDays),
    reEntryMachine: asText(row?.reEntryMachineDays),
    wash: asText(row?.washHours),
    doseNorm: asText(row?.dose?.norm),
    minStock: asText(row?.minStock),
  });
  const [doseUnit, setDoseUnit] = useState<MaterialDoseUnit>(row?.dose?.unit ?? 'ML_PER_100L');
  const [reason, setReason] = useState('');
  const [nameError, setNameError] = useState<string>();
  const [numberError, setNumberError] = useState<{ field: NumberField; text: string } | null>(null);
  const [clearing, setClearing] = useState<string | null>(null);

  // One unit catalogue (owner Q204 a; 3.10-registry.md:18, :73): its active rows, system then user; an edited material
  // keeps its stored unit. A system unit by its short label (owner Q346 b, Q449 a); the stored text, not the label, is
  // sent until BW8b5 sends `unitId` (AU-fix: the label followed the UI language).
  const unitOptions = (units.data ?? [])
    .filter((item) => item.active)
    .map((item) => unitTextOption(item, t));
  // A stored text no row has stays the value: a system unit's short («L», seed «Topaz 100 EC») takes that unit's row, so
  // its label is listed once; any other text is its own row.
  if (row && !unitOptions.some((option) => option.value === row.unit)) {
    const same = unitOptions.find((option) => option.label === row.unit);
    if (same) same.value = row.unit;
    else unitOptions.push({ value: row.unit, label: row.unit });
  }
  const crops = (products.data ?? []).filter((product) => product.active);
  const crop = cropId || crops[0]?.id || '';
  const isNewUnit = unit === NEW_UNIT;
  const isPrep = category === 'AGROCHEMICAL';
  const trimmed = name.trim();
  const preview = useMaterialPreview(
    { farmId, name: trimmed, category },
    row === null && farmId !== null && category === 'INVENTORY' && trimmed.length >= NAME_MIN,
  );
  const similar = row === null && category === 'INVENTORY' ? preview.data?.similarTara : null;
  const phiNegative = isPrep && numbers.phi.includes('-');
  const canSave =
    trimmed.length >= NAME_MIN &&
    farmId !== null &&
    (!isNewUnit || (newName.trim() !== '' && newShort.trim() !== '')) &&
    (category !== 'SEEDLING' || crop !== '') &&
    !phiNegative &&
    (!similar || reason.trim().length >= REASON_MIN);

  const setNumber = (field: NumberField, value: string) => {
    setNumbers((current) => ({ ...current, [field]: numeric(value, field === 'phi') }));
    setNumberError(null);
  };
  const text = (field: NumberField) =>
    isPrep || field === 'minStock' ? numbers[field].trim() || null : null;
  const fields = {
    name: trimmed,
    unit: isNewUnit ? null : unit,
    newUnit: isNewUnit ? { name: newName.trim(), short: newShort.trim() } : null,
    category,
    cropId: category === 'SEEDLING' ? crop : null,
    phi: text('phi'),
    reEntryHand: text('reEntryHand'),
    reEntryMachine: text('reEntryMachine'),
    wash: text('wash'),
    doseNorm: text('doseNorm'),
    doseUnit: isPrep ? doseUnit : null,
    minStock: text('minStock'),
  };

  const handleError = (error: unknown) => {
    if (!isApiError(error)) {
      toast.error(t(errorMessageKey(error)));
      return;
    }
    const bad =
      error.code === 'VALIDATION'
        ? materialNumberErrorSchema.safeParse(error.details).data
        : undefined;
    if (bad) {
      setNumberError({
        field: bad.field,
        text: t('registry.catalog.materials.numberError', {
          label: t(`registry.catalog.materials.numberLabel.${bad.field}`),
          raw: bad.raw,
        }),
      });
      return;
    }
    const clears =
      error.code === 'LOCKED' && error.rule === 'material-category-clears'
        ? materialClearsSchema.safeParse(error.details).data
        : undefined;
    if (clears && row) {
      setClearing(prepParts(row, t).join(' · '));
      return;
    }
    const duplicate = isUniqueClash(error)
      ? taskTypeDuplicateSchema.safeParse(error.details).data
      : undefined;
    if (!duplicate) {
      toast.error(t(errorMessageKey(error)));
      return;
    }
    const existing = duplicate.existing;
    if (row) {
      setNameError(t('registry.catalog.renameDuplicate', { name: existing.name }));
    } else if (existing.active) {
      // Nothing written; the existing material is the answer (P:16539; owner Q255 a: a toast for every spelling).
      toast.success(t('registry.catalog.materials.duplicate', { name: existing.name }));
      onSaved?.(existing.id);
      onClose();
    } else {
      setNameError(t('registry.catalog.materials.duplicateOff', { name: existing.name }));
    }
  };

  const save = (confirmClear: boolean) => {
    if (row) {
      return update.mutateAsync(
        { id: row.id, body: { ...fields, confirmClear, updatedAt: row.updatedAt } },
        {
          onSuccess: (saved) => {
            setClearing(null);
            toast.success(t('registry.toast.updated', { name: saved.name }));
            onClose();
          },
          onError: handleError,
        },
      );
    }
    if (!farmId) return;
    return create.mutateAsync(
      { farmId, ...fields, similarReason: similar ? reason.trim() : null, confirmClear: false },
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

  const numberInput = (field: NumberField, label: string, placeholder: string) => (
    <Field
      key={field}
      label={label}
      showOptional
      error={
        field === 'phi' && phiNegative
          ? t('registry.catalog.materials.phiNegative')
          : numberError?.field === field
            ? numberError.text
            : undefined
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
        onSubmit={() => save(false)}
        onClose={onClose}
        onDelete={row && onDelete ? () => onDelete(row) : undefined}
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
          <Field label={form('unit')} required>
            {(control) => (
              <Select
                {...control}
                value={unit}
                onChange={(event) => setUnit(event.target.value)}
                disabled={units.isPending}
              >
                {unitOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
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
        <Field label={form('category')} required>
          {(control) => (
            <Select
              {...control}
              value={category}
              onChange={(event) => {
                setCategory(event.target.value as MaterialCategory);
                setNumberError(null);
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
          <Field label={form('crop')} required>
            {(control) => (
              <Select
                {...control}
                value={crop}
                onChange={(event) => setCropId(event.target.value)}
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
            <Field label={form('doseUnit')} showOptional>
              {(control) => (
                <Select
                  {...control}
                  value={doseUnit}
                  onChange={(event) => setDoseUnit(event.target.value as MaterialDoseUnit)}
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
          // Tara-like name (P:4249-4253; live L-7): #fffbeb, #fde68a, radius 9, padding 10px 12px, 11.5px #92400e.
          <div className="flex flex-col gap-2 rounded-[9px] border border-warning-border bg-warning-tint px-3 py-[10px]">
            <p className="text-badge leading-[1.5] text-warning-strong">
              {t('registry.catalog.materials.taraWarning', { tara: similar })}
            </p>
            <Input
              aria-label={form('reason')}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder={form('reasonPlaceholder')}
              className="min-h-11 rounded-[9px] border-warning-ring px-3 py-[10px] text-body"
            />
          </div>
        )}
      </CatalogFormModal>
      {clearing !== null && (
        <ConfirmDialog
          open
          onOpenChange={(open) => !open && setClearing(null)}
          title={t('registry.catalog.materials.clear.title')}
          confirmLabel={t('registry.catalog.materials.clear.confirm')}
          onConfirm={() => save(true)}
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
