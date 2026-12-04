import type { TFunction } from 'i18next';
import { Check, Leaf, ShieldAlert, X } from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { addDaysIso, fromScaled, MILLI } from '@/features/field-work';
import { termVars, useTerm } from '@/features/farm-scope';
import { useParcelLabel, useProductName } from '@/features/land';
import {
  distinctVarietyIds,
  todayIso,
  useActiveParcels,
  usePlantingsByParcel,
} from '@/features/plantings';
import { cn } from '@/shared/lib/cn';
import { Button, Callout, ErrorState, Field, IconButton, Input, Modal, Select } from '@/shared/ui';
import { useAgroTargets, usePreparations } from '../api/agronomyApi';
import type { AgroTask, DoseUnit, Preparation } from '../schemas';

type Method = NonNullable<AgroTask['method']>;
type Priority = AgroTask['priority'];
type Row = { key: number; materialId: string; dose: string; unit: DoseUnit };

const UNITS: readonly DoseUnit[] = ['L_PER_HA', 'KG_PER_HA', 'ML_PER_100L', 'G_PER_100L'];
const METHODS: readonly Method[] = ['SPRAY', 'FERTIGATION', 'ROOT'];
const PRIORITIES: readonly Priority[] = ['NORMAL', 'IMPORTANT', 'URGENT'];
/** The «Başqa (yaz)» option of «Hədəf» (P:3569). */
const OTHER = '__other';

/** A preparation row's React key: rows are removed from the middle (P:3578). */
let lastRowKey = 0;
/** A new row: no name, no dose, «L/ha» (P:3580). */
const emptyRow = (): Row => ({
  key: (lastRowKey += 1),
  materialId: '',
  dose: '',
  unit: 'L_PER_HA',
});

// P:3565: every control 44 high, 9px radius, 0 11px, 13.5px; the label 12px / 600, 6px under it (`Field size="compact"`).
const CONTROL = 'min-h-11 rounded-control py-0';
const LABEL = 'mb-1.5 block text-label font-semibold text-ink-2';
const pickRow = (isOn: boolean) =>
  cn(
    'flex min-h-11 w-full items-center gap-[9px] border-t border-canvas px-[11px] text-start text-body hover:bg-canvas',
    isOn ? 'bg-brand-50 font-bold text-brand-700' : 'bg-surface text-ink-2',
  );

/** «PHI … · sahəyə çıxış: əl … · maşın … · suvarma gözləməsi …» of a catalogue preparation (P:11893). */
function safetyText(prep: Preparation, t: TFunction) {
  const over = (value: number | null) => (value ?? 0) > 0;
  return [
    over(prep.phiDays) ? t('agronomy.safety.phi', { n: prep.phiDays }) : t('agronomy.safety.noPhi'),
    over(prep.reiHandDays) && t('agronomy.safety.hand', { n: prep.reiHandDays }),
    over(prep.reiMachineDays) && t('agronomy.safety.machine', { n: prep.reiMachineDays }),
    over(prep.washHours) && t('agronomy.safety.wash', { n: prep.washHours }),
    !over(prep.reiHandDays) && !over(prep.reiMachineDays) && t('agronomy.safety.noReEntry'),
  ]
    .filter(Boolean)
    .join(' · ');
}

type Props = {
  /** The orchards the role writes on (AG4-10). */
  farms: readonly { id: string; name: string }[];
  /** The orchard on screen, else the first one (AG4-51). */
  farmId: string;
  onClose: () => void;
  /** Focus back on the page's «+ Tövsiyə yaz» (the dialog has no Radix trigger to return to). */
  onCloseAutoFocus: (event: Event) => void;
};

/**
 * «Yeni tövsiyə» (P:3560-3599, map §6): the form's fields, their options, defaults, prefill and the way a field clears
 * another. Mounted per open, so İmtina and a new open start fresh (P:11919). The save, the validation line and the
 * journal rows come with AG5.
 */
export function RecommendationForm({
  farms,
  farmId: initialFarmId,
  onClose,
  onCloseAutoFocus,
}: Props) {
  const { t } = useTranslation();
  const [farmId, setFarmId] = useState(initialFarmId);
  const [parcelId, setParcelId] = useState('');
  const [varietyIds, setVarietyIds] = useState<string[]>([]);
  const [sortsOpen, setSortsOpen] = useState(false);
  const [target, setTarget] = useState('');
  const [other, setOther] = useState('');
  const [rows, setRows] = useState<Row[]>(() => [emptyRow()]);
  const [method, setMethod] = useState<Method | null>('SPRAY');
  // A form default, not a business figure: the day + 5 (P:11917).
  const [due, setDue] = useState(() => addDaysIso(todayIso(), 5));
  const [priority, setPriority] = useState<Priority>('NORMAL');
  const [note, setNote] = useState('');

  const term = termVars(useTerm(farmId));
  const parcelLabel = useParcelLabel(farmId);
  const productName = useProductName(farmId);
  const parcels = useActiveParcels(farmId);
  const plantings = usePlantingsByParcel(farmId);
  const preparations = usePreparations(farmId);
  const targets = useAgroTargets();
  const preps = preparations.data ?? [];
  const sortLabelId = useId();
  const prepLabelId = useId();
  const methodLabelId = useId();

  const kvartals = parcels.parcels
    .map((parcel) => ({ parcel, product: productName(parcel.productId, parcel.productName) }))
    .sort(
      (a, b) =>
        a.product.localeCompare(b.product, 'az') ||
        (a.parcel.position ?? 0) - (b.parcel.position ?? 0),
    );
  // The planted sorts of the kvartal (as the plan drawer); none, or no plantings read (the Aqronom on the backend
  // today, AN-178): no Sort field.
  const planted = parcelId ? distinctVarietyIds(plantings.plantingsOf(parcelId)) : [];

  const setRow = (key: number, change: (row: Row) => Row) => {
    setRows((current) => current.map((row) => (row.key === key ? change(row) : row)));
  };
  // P:11895: an empty dose takes the catalogue dose; the unit the catalogue unit when it has one.
  const pickName = (key: number, materialId: string) => {
    const prep = preps.find((item) => item.id === materialId);
    setRow(key, (row) => ({
      ...row,
      materialId,
      ...(prep && row.dose === '' && (prep.doseNormMilli ?? 0) > 0
        ? { dose: fromScaled(prep.doseNormMilli ?? 0, MILLI) }
        : {}),
      ...(prep?.doseUnit ? { unit: prep.doseUnit } : {}),
    }));
  };

  return (
    <Modal
      open
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title={t('agronomy.form.title')}
      icon={
        <span className="flex size-[34px] shrink-0 items-center justify-center rounded-[9px] bg-brand-50">
          <Leaf aria-hidden className="size-[18px] text-brand-600" />
        </span>
      }
      variant="confirm"
      width="lock"
      grows
      maxHeight="85vh"
      overlay="import"
      dismissible={false}
      onCloseAutoFocus={onCloseAutoFocus}
      // P:3562 `0 24px 70px rgba(15,23,42,.28)`.
      className="shadow-modal"
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={onClose}>
            {t('agronomy.form.cancel')}
          </Button>
          {/* The save and its ok look are AG5; until then the not-ok look of P:3595 (no `disabled`, a click does nothing). */}
          <Button
            size="lg"
            aria-disabled
            className="cursor-not-allowed bg-disabled hover:bg-disabled"
          >
            {t('agronomy.form.submit')}
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
        <Field label={t('agronomy.form.farm')} size="compact">
          {(control) => (
            <Select
              {...control}
              className={CONTROL}
              value={farmId}
              onChange={(event) => {
                // P:11908 clears the kvartal and the sorts; the preparations too (owner Q697 a): a catalogue row is one
                // orchard's.
                setFarmId(event.target.value);
                setParcelId('');
                setVarietyIds([]);
                setSortsOpen(false);
                setRows([emptyRow()]);
              }}
            >
              {farms.map((farm) => (
                <option key={farm.id} value={farm.id}>
                  {farm.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={term.Term} required size="compact">
          {(control) => (
            <Select
              {...control}
              className={CONTROL}
              value={parcelId}
              onChange={(event) => {
                setParcelId(event.target.value);
                setVarietyIds([]);
                setSortsOpen(false);
              }}
            >
              <option value="">{t('agronomy.form.parcelPlaceholder', term)}</option>
              {kvartals.map(({ parcel, product }) => (
                <option key={parcel.id} value={parcel.id}>
                  {t('agronomy.card.place', { product, label: parcelLabel(parcel) })}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>
      {parcels.error && <ErrorState error={parcels.error} onRetry={() => void parcels.refetch()} />}

      {planted.length > 0 && (
        <div className="mt-3">
          <p id={sortLabelId} className={LABEL}>
            {t('agronomy.form.sorts')}
            <span className="font-medium text-subtle"> — {t('agronomy.form.sortsHint', term)}</span>
          </p>
          <button
            type="button"
            aria-expanded={sortsOpen}
            onClick={() => setSortsOpen(!sortsOpen)}
            className={cn(
              'min-h-11 w-full rounded-[8px] border border-border bg-surface px-[10px] py-2 text-start text-compact',
              varietyIds.length ? 'text-ink' : 'text-muted',
            )}
          >
            {varietyIds.length
              ? varietyIds.map((id) => plantings.varietyName(id)).join(', ')
              : t('agronomy.form.allSorts', term)}
          </button>
          {sortsOpen && (
            <div
              role="group"
              aria-labelledby={sortLabelId}
              className="mt-1.5 overflow-hidden rounded-[10px] border border-border bg-surface shadow-dropdown"
            >
              <div className="max-h-[220px] overflow-y-auto">
                <button
                  type="button"
                  aria-pressed={varietyIds.length === 0}
                  onClick={() => setVarietyIds([])}
                  className={pickRow(varietyIds.length === 0)}
                >
                  <span className="min-w-0 flex-1">{t('agronomy.form.allSorts', term)}</span>
                  {varietyIds.length === 0 && <Check aria-hidden className="size-[15px]" />}
                </button>
                {planted.map((id) => {
                  const isOn = varietyIds.includes(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={isOn}
                      onClick={() =>
                        setVarietyIds(
                          isOn ? varietyIds.filter((item) => item !== id) : [...varietyIds, id],
                        )
                      }
                      className={pickRow(isOn)}
                    >
                      <span className="min-w-0 flex-1">{plantings.varietyName(id)}</span>
                      {isOn && <Check aria-hidden className="size-[15px]" />}
                    </button>
                  );
                })}
              </div>
              <div className="flex justify-end border-t border-divider px-[7px] py-[5px]">
                <button
                  type="button"
                  onClick={() => setSortsOpen(false)}
                  className="rounded-[8px] border border-border bg-surface px-[11px] py-[5px] text-badge font-semibold text-ink-2"
                >
                  {t('agronomy.form.sortsClose')}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="mt-3">
        <Field label={t('agronomy.form.target')} required size="compact">
          {(control) => (
            <Select
              {...control}
              className={CONTROL}
              value={target}
              onChange={(event) => setTarget(event.target.value)}
            >
              <option value="">{t('agronomy.form.targetPlaceholder')}</option>
              {(targets.data ?? []).map((item) => (
                <option key={item.name} value={item.name}>
                  {item.name}
                </option>
              ))}
              <option value={OTHER}>{t('agronomy.form.otherTarget')}</option>
            </Select>
          )}
        </Field>
        {/* The typed text stays while a list target is picked (P:3570). */}
        {target === OTHER && (
          <Input
            aria-label={t('agronomy.form.otherLabel')}
            placeholder={t('agronomy.form.otherPlaceholder')}
            value={other}
            onChange={(event) => setOther(event.target.value)}
            className={cn(CONTROL, 'mt-2 px-3')}
          />
        )}
        {targets.error && (
          <ErrorState error={targets.error} onRetry={() => void targets.refetch()} />
        )}
      </div>

      <div role="group" aria-labelledby={prepLabelId} className="mt-3">
        <p id={prepLabelId} className={LABEL}>
          {t('agronomy.form.preparations')}
          <span className="text-danger"> *</span>
          <span className="text-xs font-medium text-muted">
            {' '}
            {t('agronomy.form.preparationsHint')}
          </span>
        </p>
        {preparations.error ? (
          <ErrorState error={preparations.error} onRetry={() => void preparations.refetch()} />
        ) : (
          preparations.isSuccess &&
          preps.length === 0 && (
            <Callout tone="warning" className="mb-2 text-label">
              {t('agronomy.form.noPreparations')}
            </Callout>
          )
        )}
        <div className="flex flex-col gap-2">
          {rows.map((row) => {
            const prep = preps.find((item) => item.id === row.materialId);
            return (
              <div key={row.key}>
                <div className="grid grid-cols-[minmax(0,1fr)_76px_92px_auto] gap-1.5">
                  <Select
                    aria-label={t('agronomy.form.preparation')}
                    className={CONTROL}
                    value={row.materialId}
                    onChange={(event) => pickName(row.key, event.target.value)}
                  >
                    <option value="">{t('agronomy.form.preparationPlaceholder')}</option>
                    {preps.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </Select>
                  <Input
                    aria-label={t('agronomy.form.dose')}
                    inputMode="decimal"
                    placeholder={t('agronomy.form.dosePlaceholder')}
                    value={row.dose}
                    onChange={(event) => {
                      const dose = event.target.value;
                      setRow(row.key, (current) => ({ ...current, dose }));
                    }}
                    className={cn(CONTROL, 'px-[9px] tnum')}
                  />
                  <Select
                    aria-label={t('agronomy.form.unit')}
                    className={cn(CONTROL, 'px-1.5')}
                    value={row.unit}
                    onChange={(event) => {
                      const unit = event.target.value as DoseUnit;
                      setRow(row.key, (current) => ({ ...current, unit }));
                    }}
                  >
                    {UNITS.map((unit) => (
                      <option key={unit} value={unit}>
                        {t(`agronomy.doseUnit.${unit}`)}
                      </option>
                    ))}
                  </Select>
                  {rows.length > 1 && (
                    <IconButton
                      variant="outline"
                      label={t('agronomy.form.removePreparation')}
                      icon={<X aria-hidden className="size-4" />}
                      onClick={() =>
                        setRows((current) => current.filter((item) => item.key !== row.key))
                      }
                      className="size-11 border-danger-border text-danger hover:bg-danger-tint"
                    />
                  )}
                </div>
                {prep && (
                  <p
                    data-testid="agro-safety"
                    className="mt-1.5 flex items-start gap-1.5 rounded-[8px] border border-border bg-canvas px-[9px] py-1.5 text-[11.5px] leading-[1.45] text-ink-3"
                  >
                    <ShieldAlert aria-hidden className="mt-px size-[13px] shrink-0 text-warning" />
                    <span>{safetyText(prep, t)}</span>
                  </p>
                )}
              </div>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => setRows((current) => [...current, emptyRow()])}
          className="mt-2 min-h-11 rounded-control border border-dashed border-disabled bg-surface px-[14px] text-compact font-semibold text-ink-2 hover:bg-canvas"
        >
          {t('agronomy.form.addPreparation')}
        </button>
      </div>

      <div role="group" aria-labelledby={methodLabelId} className="mt-3">
        <p id={methodLabelId} className={LABEL}>
          {t('agronomy.form.method')}
        </p>
        <div className="flex flex-wrap gap-2">
          {METHODS.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={method === item}
              // P:11899: the picked chip again clears the method.
              onClick={() => setMethod(method === item ? null : item)}
              className={cn(
                'min-h-11 rounded-control border px-[14px] text-[13px] font-semibold',
                method === item
                  ? 'border-brand-600 bg-brand-50 text-brand-700'
                  : 'border-border bg-surface text-ink-2',
              )}
            >
              {t(`agronomy.method.${item}`)}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
        <div>
          <Field label={t('agronomy.form.due')} size="compact">
            {(control) => (
              <Input
                {...control}
                type="date"
                className={CONTROL}
                value={due}
                onChange={(event) => setDue(event.target.value)}
              />
            )}
          </Field>
          {/* A hint only (no block); the card's late state stays the backend's (AG1-19). */}
          {due !== '' && due < todayIso() && (
            <p className="mt-1.5 text-label text-warning-strong">{t('agronomy.form.duePast')}</p>
          )}
        </div>
        <Field label={t('agronomy.form.priority')} size="compact">
          {(control) => (
            <Select
              {...control}
              className={CONTROL}
              value={priority}
              onChange={(event) => setPriority(event.target.value as Priority)}
            >
              {PRIORITIES.map((item) => (
                <option key={item} value={item}>
                  {t(`agronomy.priority.${item}`)}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>

      <div className="mt-3">
        <Field label={t('agronomy.form.note')} size="compact">
          {(control) => (
            <Input
              {...control}
              // AGRONOMY_LIMIT.textMax (agronomy.constant.ts:17-21).
              maxLength={200}
              placeholder={t('agronomy.form.notePlaceholder')}
              className={cn(CONTROL, 'px-3')}
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          )}
        </Field>
      </div>
    </Modal>
  );
}
