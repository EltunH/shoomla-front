import type { TFunction } from 'i18next';
import { Check, Leaf, ShieldAlert, X } from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { addDaysIso, fromScaled, isDecimal, MILLI, toScaled } from '@/features/field-work';
import { termVars, useTerm, useWriteErrorText } from '@/features/farm-scope';
import { useParcelLabel, useProductName } from '@/features/land';
import {
  distinctVarietyIds,
  todayIso,
  useActiveParcels,
  usePlantingsByParcel,
} from '@/features/plantings';
import { isApiError, isFieldRefusal } from '@/shared/api';
import { useRetryKey } from '@/shared/hooks/useRetryKey';
import { cn } from '@/shared/lib/cn';
import { formatDate } from '@/shared/lib/format';
import { nameKey } from '@/shared/lib/nameKeys';
import { useChanged } from '@/shared/lib/useChanged';
import { useInFlight } from '@/shared/lib/useInFlight';
import {
  Button,
  Callout,
  DialogClose,
  ErrorState,
  Field,
  IconButton,
  Input,
  Modal,
  openListProps,
  Select,
  toast,
} from '@/shared/ui';
import {
  useAgroTargets,
  useCreateAgroTask,
  usePreparations,
  type AgroTaskCreate,
} from '../api/agronomyApi';
import type { AgroTask, DoseUnit, Preparation } from '../schemas';

type Method = NonNullable<AgroTask['method']>;
type Priority = AgroTask['priority'];
type Row = { key: number; materialId: string; dose: string; unit: DoseUnit };

const UNITS: readonly DoseUnit[] = ['L_PER_HA', 'KG_PER_HA', 'ML_PER_100L', 'G_PER_100L'];
const METHODS: readonly Method[] = ['SPRAY', 'FERTIGATION', 'ROOT'];
const PRIORITIES: readonly Priority[] = ['NORMAL', 'IMPORTANT', 'URGENT'];
/** The «Başqa (yaz)» option of «Hədəf» (P:3569). */
const OTHER = '__other';
/** AGRONOMY_LIMIT of the backend (agronomy.constant.ts:21-32): the note, the target, the preparations. */
const TEXT_MAX = 200;
const TARGET_MAX = 200;
const MATERIALS_MAX = 20;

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

/**
 * A typed dose in thousandths: none when empty, the number when it is a positive decimal («1,5» / «1.5») of at most three
 * decimals (the backend keeps no more), else `null`: not a dose (owner Q698 a: the row says so and the save waits; the
 * prototype dropped it silently, P:11922).
 */
function doseOf(dose: string): number | undefined | null {
  if (dose.trim() === '') return undefined;
  if (!isDecimal(dose) || /[.,]\d{4,}\s*$/.test(dose)) return null;
  return toScaled(dose, MILLI) || null;
}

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
  /** «Təkrar lazımdır» (AG6, P:11845): the executed recommendation the form starts from and its save evaluates. */
  repeatOf?: AgroTask | null;
};

/**
 * «Yeni tövsiyə» (P:3560-3599, map §6): the form's fields, their options, defaults, prefill and the way a field clears
 * another. Mounted per open, so İmtina and a new open start fresh (P:11919): İmtina also drops a pending repeat. The
 * validation line, the save, its toast and the refused fields (AG5); the journal rows are the backend's. A repeat starts
 * from the old one: orchard, kvartal, sorts, target, preparations, method (none: «çiləmə»), «vacib», «Təkrar: {AQ}».
 */
export function RecommendationForm({
  farms,
  farmId: initialFarmId,
  onClose,
  onCloseAutoFocus,
  repeatOf = null,
}: Props) {
  const { t } = useTranslation();
  const [farmId, setFarmId] = useState(initialFarmId);
  const [parcelId, setParcelId] = useState(repeatOf?.parcelId ?? '');
  const [varietyIds, setVarietyIds] = useState<string[]>(() =>
    (repeatOf?.varieties ?? []).map((item) => item.id),
  );
  const [sortsOpen, setSortsOpen] = useState(false);
  // The repeat's target waits for the list: a list name, else «Başqa» with it (P:11845).
  const [pendingTarget, setPendingTarget] = useState(repeatOf?.target ?? null);
  const [target, setTarget] = useState('');
  const [other, setOther] = useState('');
  // The target and «Başqa» text the form starts from once the repeat's target settles (owner Q722 a).
  const [targetStart, setTargetStart] = useState(['', '']);
  const [rows, setRows] = useState<Row[]>(() =>
    repeatOf?.materials.length
      ? repeatOf.materials.map((line) => ({
          key: (lastRowKey += 1),
          materialId: line.materialId,
          // Back to the typed text the dose box parses («1,5»); none: an empty box.
          dose: line.doseMilli === null ? '' : fromScaled(line.doseMilli, MILLI),
          unit: line.doseUnit,
        }))
      : [emptyRow()],
  );
  const [method, setMethod] = useState<Method | null>(repeatOf?.method ?? 'SPRAY');
  // A form default, not a business figure: the day + 5 (P:11917).
  const [due, setDue] = useState(() => addDaysIso(todayIso(), 5));
  const [priority, setPriority] = useState<Priority>(repeatOf ? 'IMPORTANT' : 'NORMAL');
  // Without a number the old one's date names it (owner Q700 a).
  const [note, setNote] = useState(() =>
    !repeatOf
      ? ''
      : repeatOf.docNo
        ? t('agronomy.repeat.note', { no: repeatOf.docNo })
        : t('agronomy.repeat.noteNoNumber', { date: formatDate(repeatOf.taskDate) }),
  );
  // The backend's refusal of a field (422): the field shows it until the form changes.
  const [refused, setRefused] = useState<{ body: string; field: string; text: string }>();
  const retryKey = useRetryKey();
  const createTask = useCreateAgroTask();
  const { pending, run } = useInFlight();
  const writeErrorText = useWriteErrorText();

  const term = termVars(useTerm(farmId));
  const parcelLabel = useParcelLabel(farmId);
  const productName = useProductName(farmId);
  const parcels = useActiveParcels(farmId);
  const plantings = usePlantingsByParcel(farmId);
  const preparations = usePreparations(farmId);
  const targets = useAgroTargets(farmId);
  const preps = preparations.data ?? [];
  if (pendingTarget !== null && targets.data) {
    const listed = targets.data.find((item) => nameKey(item.name) === nameKey(pendingTarget));
    setPendingTarget(null);
    setTarget(listed ? listed.name : OTHER);
    if (!listed) setOther(pendingTarget);
    setTargetStart([listed ? listed.name : OTHER, listed ? '' : pendingTarget.trim()]);
  }
  // The defaults, or the repeat's values, are start values: only a change asks before closing (owner Q717 a, Q722 a).
  const dirty =
    useChanged(
      farmId,
      parcelId,
      varietyIds,
      rows.map((row) => [row.materialId, row.dose.trim(), row.unit]),
      method,
      due,
      priority,
      note.trim(),
    ) ||
    (pendingTarget === null && (target !== targetStart[0] || other.trim() !== targetStart[1]));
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
  // A chosen kvartal's sorts are not known until its plantings are read: the save waits, a sort is never lost silently.
  const plantingsRead = parcelId === '' || (!plantings.isPending && plantings.error === null);
  // The repeated recommendation's sorts that no longer grow there: listed until the person takes them out.
  const goneSorts = plantingsRead ? varietyIds.filter((id) => !planted.includes(id)) : [];
  const sortName = (id: string) =>
    plantings.varietyName(id, repeatOf?.varieties.find((item) => item.id === id)?.name);

  // The validation line (map §6, P:11911-11915): rows without a name are ignored; a blank «Başqa» is no target; a name
  // of the list in any case is that list target (owner Q699 a).
  const named = rows.filter((row) => row.materialId !== '');
  const typed = target === OTHER ? other.trim() : target;
  const targetName =
    (targets.data ?? []).find((item) => nameKey(item.name) === nameKey(typed))?.name ?? typed;
  // Every planted sort is the whole kvartal.
  const sorts = varietyIds.length > 0 && !planted.every((id) => varietyIds.includes(id));
  // The kvartal is optional: none is the whole orchard (owner Q688 b).
  const missing = [
    typed === '' && t('agronomy.form.missingPart.target'),
    named.length === 0 && t('agronomy.form.missingPart.preparation'),
  ].filter(Boolean);
  const twice = named.find((row, index) =>
    named.some((item, at) => at < index && item.materialId === row.materialId),
  );
  const problem = twice
    ? t('agronomy.form.duplicate', {
        name: preps.find((item) => item.id === twice.materialId)?.name ?? twice.materialId,
      })
    : missing.length > 0
      ? t('agronomy.form.missing', { parts: missing.join(', ') })
      : null;
  // The backend refuses a day before the farm's today.
  const isDuePast = due !== '' && due < todayIso();
  const isOk =
    problem === null &&
    !isDuePast &&
    plantingsRead &&
    goneSorts.length === 0 &&
    named.every((row) => doseOf(row.dose) !== null);

  const body: Omit<AgroTaskCreate, 'clientUuid'> = {
    farmId,
    // None: the whole orchard, no key (the backend reads absent as the whole farm, Q688 b).
    ...(parcelId ? { parcelId } : {}),
    text: note.trim(),
    priority,
    target: targetName,
    materials: named.map((row) => {
      const doseMilli = doseOf(row.dose);
      return {
        materialId: row.materialId,
        ...(doseMilli ? { doseMilli } : {}),
        doseUnit: row.unit,
      };
    }),
    ...(method ? { method } : {}),
    ...(due ? { dueDate: due } : {}),
    ...(sorts ? { varietyIds } : {}),
    ...(repeatOf ? { repeatOfId: repeatOf.id } : {}),
  };
  const bodyJson = JSON.stringify(body);
  const refusalOf = (field: string) =>
    refused?.body === bodyJson && refused.field === field ? refused.text : undefined;
  const refusalText = (field: string) => {
    if (field === 'parcelId') return t('agronomy.form.parcelGone', term);
    if (field === 'text') return t('agronomy.form.textInvalid');
    if (field === 'target') return t('agronomy.form.targetRefused');
    if (field === 'dueDate') return t('agronomy.form.duePast');
    if (field === 'varietyIds') return t('agronomy.form.sortsGone', term);
    if (/^materials\.\d+\.materialId$/.test(field)) return t('agronomy.form.preparationGone');
    if (/^materials\.\d+\.doseUnit$/.test(field)) return t('agronomy.form.unitRefused');
    return null;
  };

  const save = () => {
    if (!isOk) return;
    setRefused(undefined);
    run(() =>
      createTask.mutateAsync({ ...body, clientUuid: retryKey(body) }).then(
        (task) => {
          toast.success(
            task.docNo
              ? t('agronomy.toast.created', { no: task.docNo })
              : t('agronomy.toast.createdNoNumber'),
          );
          onClose();
        },
        (error: unknown) => {
          // The old one was evaluated or removed meanwhile: nothing was made, the form stays (B6-15).
          if (repeatOf && isApiError(error) && (error.status === 409 || error.status === 404))
            toast.error(t('agronomy.evaluation.stale'));
          else {
            const field = isFieldRefusal(error) ? error.field : undefined;
            const said = field === undefined ? null : refusalText(field);
            if (field === undefined || said === null) toast.error(writeErrorText(error));
            else setRefused({ body: bodyJson, field, text: said });
          }
        },
      ),
    );
  };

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
      dirty={dirty}
      busy={pending}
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
      onCloseAutoFocus={onCloseAutoFocus}
      // P:3562 `0 24px 70px rgba(15,23,42,.28)`.
      className="shadow-modal"
      footer={
        <>
          <DialogClose asChild>
            <Button variant="secondary" size="lg">
              {t('agronomy.form.cancel')}
            </Button>
          </DialogClose>
          {/* Not ok: the grey look of P:3595 (no `disabled`, focusable, a click does nothing); while it saves: disabled
              with the spinner (request buttons rule). */}
          <Button
            size="lg"
            loading={pending}
            {...(isOk ? {} : { 'aria-disabled': true })}
            className={cn(!isOk && 'cursor-not-allowed bg-disabled hover:bg-disabled')}
            onClick={save}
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
              // A repeat is of the same orchard (the backend answers 404 for another one).
              disabled={repeatOf !== null}
              value={farmId}
              onChange={(event) => {
                // P:11908 clears the kvartal and the sorts; the preparations too (owner Q697 a): a catalogue row is one
                // orchard's.
                setFarmId(event.target.value);
                setParcelId('');
                setVarietyIds([]);
                setSortsOpen(false);
                setRows([emptyRow()]);
                // A target this farm added is not in the next farm's list: it stays as the «Başqa» text.
                if (targets.data?.some((item) => item.name === target && item.systemKey === null)) {
                  setTarget(OTHER);
                  setOther(target);
                }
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
        <Field label={term.Term} size="compact" error={refusalOf('parcelId')}>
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
              <option value="">{t('agronomy.form.parcelWhole', term)}</option>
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

      {parcelId !== '' && plantings.error && (
        <ErrorState error={plantings.error} onRetry={plantings.retry} />
      )}

      {planted.length + goneSorts.length > 0 && (
        <div className="mt-3" {...openListProps(sortsOpen, () => setSortsOpen(false))}>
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
              ? varietyIds.map(sortName).join(', ')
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
                {[...planted, ...goneSorts].map((id) => {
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
                      <span className="min-w-0 flex-1">{sortName(id)}</span>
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
          {(goneSorts.length > 0 || refusalOf('varietyIds')) && (
            <p className="mt-1 text-label text-danger-strong">
              {t('agronomy.form.sortsGone', term)}
            </p>
          )}
        </div>
      )}

      <div className="mt-3">
        <Field
          label={t('agronomy.form.target')}
          required
          size="compact"
          error={refusalOf('target')}
        >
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
            maxLength={TARGET_MAX}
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
            const badDose = row.materialId !== '' && doseOf(row.dose) === null;
            // The backend counts the sent rows: those with a name.
            const line = `materials.${String(named.indexOf(row))}`;
            const refusal = refusalOf(`${line}.materialId`) ?? refusalOf(`${line}.doseUnit`);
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
                    aria-invalid={badDose}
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
                {badDose && (
                  <p className="mt-1 text-label text-danger-strong">
                    {t('agronomy.form.doseInvalid')}
                  </p>
                )}
                {refusal && <p className="mt-1 text-label text-danger-strong">{refusal}</p>}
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
          disabled={rows.length >= MATERIALS_MAX}
          onClick={() => setRows((current) => [...current, emptyRow()])}
          className="mt-2 min-h-11 rounded-control border border-dashed border-disabled bg-surface px-[14px] text-compact font-semibold text-ink-2 hover:bg-canvas disabled:cursor-not-allowed disabled:text-muted"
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
        <Field
          label={t('agronomy.form.due')}
          size="compact"
          error={isDuePast ? t('agronomy.form.duePast') : refusalOf('dueDate')}
        >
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
        <Field label={t('agronomy.form.note')} size="compact" error={refusalOf('text')}>
          {(control) => (
            <Input
              {...control}
              maxLength={TEXT_MAX}
              placeholder={t('agronomy.form.notePlaceholder')}
              className={cn(CONTROL, 'px-3')}
              value={note}
              onChange={(event) => {
                setNote(event.target.value);
              }}
            />
          )}
        </Field>
      </div>
      {/* P:3592: 12px #b91c1c, 10px under the fields, there from the open. */}
      {problem && (
        <p
          data-testid="agro-missing"
          aria-live="polite"
          className="mt-2.5 text-label text-danger-strong"
        >
          {problem}
        </p>
      )}
    </Modal>
  );
}
