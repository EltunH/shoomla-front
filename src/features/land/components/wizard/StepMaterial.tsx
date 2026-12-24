import { CircleAlert, Info, Plus, X } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { useWatch, type UseFormReturn } from 'react-hook-form';
import { Trans, useTranslation } from 'react-i18next';
import { termVars, useTerm } from '@/features/farm-scope';
import { inLanguage } from '@/features/land/format';
import { PARCEL_LIMIT, TEXT_MAX } from '@/features/land/schemas';
import {
  isNumberText,
  isPerRowOverLimit,
  keptGroups,
  lineKey,
  type IntervalInput,
  type TrellisCustomInput,
  type TrellisInput,
  type TrellisLineInput,
} from '@/features/land/parcelFields';
import type { MaterialUnit, ParcelFormValues, ParcelPreview } from '@/features/land/types';
import { useCatalogQuery } from '@/features/materials';
import { useFieldError } from '@/shared/i18n';
import { formatMetres, formatNumber, formatQuantity } from '@/shared/lib/format';
import { Field, IconButton, Input, Select, Textarea } from '@/shared/ui';
import { ParcelSummary } from './ParcelSummary';
import { SMALL_INPUT, SmallField } from './SmallField';

type StepMaterialProps = {
  form: UseFormReturn<ParcelFormValues>;
  isEdit: boolean;
  placeLabel: string;
  farmName: string;
  preview: ParcelPreview | undefined;
  trellis: TrellisInput;
  onTrellisChange: (next: TrellisInput) => void;
};

const UNITS: readonly MaterialUnit[] = ['PIECE', 'METRE', 'KG', 'LITRE', 'SET'];
const MILLI = 1000;

const milliText = (milli: number) => String(milli / MILLI).replace('.', ',');

/** «≈ 15 ədəd/cərgə»: one decimal under 10 («≈ 1,4»), whole above, like the prototype (P:12994). */
function perRowText(milli: number) {
  const value = milli / MILLI;
  return value < 10 ? milliText(Math.round(value * 10) * 100) : formatNumber(Math.round(value));
}

/** Red line under a step 4 input whose text is not a number (owner OQ-19 a; the prototype blocks letters). */
function NumberError({ texts }: { texts: (string | undefined)[] }) {
  const { t } = useTranslation();
  if (texts.every(isNumberText)) return null;
  return (
    <p role="alert" className="mt-1 text-[11px] text-danger-strong">
      {t('validation.nonNegativeNumber')}
    </p>
  );
}

/**
 * Step 4 «Material» on create (P:5570-5705): trellis norm lines per row group, row intervals, free lines, totals;
 * every quantity is the backend's preview (AN-128). On edit it is the «Xülasə» (P:5708-5725).
 */
export function StepMaterial(props: StepMaterialProps) {
  const { t } = useTranslation();
  const fieldError = useFieldError();
  const { form, isEdit, placeLabel, farmName, preview } = props;
  const note = (
    // 12px label, 13px two-row textarea (52px), like P:5702-5703 / P:5714-5715.
    <Field
      label={t('land.wizard.materialNote')}
      labelHint={t('land.wizard.materialNoteHint')}
      size="compact"
      error={fieldError(form.formState.errors.materialNote)}
    >
      {(control) => (
        <Textarea
          {...control}
          {...form.register('materialNote')}
          rows={2}
          maxLength={TEXT_MAX}
          className="min-h-0 resize-y px-[11px] py-[9px] text-[13px] leading-[normal]"
          placeholder={t(
            isEdit
              ? 'land.wizard.materialNoteEditPlaceholder'
              : 'land.wizard.materialNotePlaceholder',
          )}
        />
      )}
    </Field>
  );

  if (isEdit) {
    return (
      <div className="flex flex-col gap-3">
        {/* Blue info box with the prototype's own colours (P:5710-5711). */}
        <div className="flex items-start gap-[9px] rounded-callout border border-[#bfdbfe] bg-[#eff6ff] px-[13px] py-[10px]">
          <Info aria-hidden className="mt-px size-[15px] shrink-0 text-[#2563eb]" />
          <span className="text-compact leading-normal text-[#1e40af]">
            <Trans i18nKey="land.wizard.materialEditInfo" components={{ b: <b /> }} />
          </span>
        </div>
        {note}
        <div className="rounded-[11px] border border-divider bg-canvas px-[15px] py-[13px]">
          <p className="mb-[10px] text-body font-bold text-ink">
            {placeLabel} — {farmName}
          </p>
          <ParcelSummary preview={preview} />
        </div>
      </div>
    );
  }
  return <TrellisBlock {...props} note={note} />;
}

function TrellisBlock({
  form,
  preview,
  placeLabel,
  trellis,
  onTrellisChange,
  note,
}: StepMaterialProps & { note: ReactNode }) {
  const { t, i18n } = useTranslation();
  const vars = termVars(useTerm());
  const numberError = (text: string) =>
    !isNumberText(text)
      ? t('validation.nonNegativeNumber')
      : isPerRowOverLimit(text)
        ? t('validation.overLimit')
        : undefined;
  const farmId = useWatch({ control: form.control, name: 'farmId' });
  // The backend's groups by their place in the form, which the changed lines are kept by.
  const kept = keptGroups(useWatch({ control: form.control, name: 'rowGroups' }));
  const catalog = useCatalogQuery(farmId);
  const listId = useId();
  const figures = preview?.trellis;
  const unitLabel = (unit: MaterialUnit) => t(`land.wizard.units.${unit}`);
  const lineOf = (id: string): TrellisLineInput => trellis.lines[id] ?? {};
  const setLine = (id: string, patch: Partial<TrellisLineInput>) =>
    onTrellisChange({ ...trellis, lines: { ...trellis.lines, [id]: { ...lineOf(id), ...patch } } });
  const setCustom = (index: number, patch: Partial<TrellisCustomInput>) =>
    onTrellisChange({
      ...trellis,
      custom: trellis.custom.map((line, at) => (at === index ? { ...line, ...patch } : line)),
    });
  const allIds = (figures?.groups ?? []).flatMap((group, index) =>
    group.lines.map((line) => lineKey(kept[index] ?? index, line.key)),
  );
  const isAllOff =
    allIds.length > 0 && allIds.every((id) => lineOf(id).isOff) && trellis.custom.length === 0;

  const skip = () =>
    onTrellisChange({
      ...trellis,
      lines: Object.fromEntries(allIds.map((id) => [id, { ...lineOf(id), isOff: true }])),
      custom: [],
    });
  const restore = () =>
    onTrellisChange({
      ...trellis,
      lines: Object.fromEntries(
        Object.entries(trellis.lines).map(([id, line]) => [id, { ...line, isOff: false }]),
      ),
    });

  return (
    <div className="flex flex-col gap-3">
      <p className="text-compact leading-[1.55] text-muted">
        <Trans
          i18nKey="land.wizard.materialIntro"
          values={vars}
          components={{ b: <b className="text-ink-2" /> }}
        />
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-badge text-subtle">{t('land.wizard.materialOptional')}</span>
        <button
          type="button"
          onClick={isAllOff ? restore : skip}
          className={
            isAllOff
              ? 'ms-auto rounded-[8px] border border-brand-200 bg-brand-50 px-3 py-[7px] text-label font-semibold text-brand-700'
              : 'ms-auto rounded-[8px] border border-border bg-surface px-3 py-[7px] text-label font-semibold text-muted'
          }
        >
          {isAllOff ? t('land.wizard.materialRestore') : t('land.wizard.materialSkip')}
        </button>
      </div>
      <div className="grid grid-cols-2 gap-[10px]">
        <SmallField label={t('land.wizard.wireRows')} error={numberError(trellis.wireRows)}>
          {(id) => (
            <Input
              id={id}
              aria-invalid={numberError(trellis.wireRows) !== undefined}
              value={trellis.wireRows}
              onChange={(event) => onTrellisChange({ ...trellis, wireRows: event.target.value })}
              inputMode="numeric"
              className={SMALL_INPUT}
            />
          )}
        </SmallField>
        <SmallField label={t('land.wizard.cablesPerRow')} error={numberError(trellis.cablesPerRow)}>
          {(id) => (
            <Input
              id={id}
              aria-invalid={numberError(trellis.cablesPerRow) !== undefined}
              value={trellis.cablesPerRow}
              onChange={(event) =>
                onTrellisChange({ ...trellis, cablesPerRow: event.target.value })
              }
              inputMode="numeric"
              className={SMALL_INPUT}
            />
          )}
        </SmallField>
      </div>
      {figures?.groups.map((group, groupIndex) => (
        <section
          key={groupIndex}
          className="rounded-[11px] border border-border px-[13px] py-[11px]"
          aria-label={t('land.wizard.groupTitle', { n: groupIndex + 1 })}
        >
          <p className="mb-[5px] text-label font-bold text-brand-700 tabular-nums">
            {t('land.wizard.materialGroup', {
              n: groupIndex + 1,
              rows: formatNumber(group.rowCount),
              length: formatMetres(group.lengthCm),
            })}
          </p>
          {group.lines.map((figure) => {
            const line = { ...figure, name: inLanguage(i18n.language, figure.name, figure.nameEn) };
            const id = lineKey(kept[groupIndex] ?? groupIndex, line.key);
            const state = lineOf(id);
            const unit = unitLabel(line.unit);
            const intervals = state.intervals;
            const setIntervals = (next: IntervalInput[] | undefined) =>
              setLine(id, { intervals: next });
            return (
              <div
                key={line.key}
                className={`border-b border-canvas py-1.5 ${line.isOn ? '' : 'opacity-40'}`}
              >
                <div className="flex items-center gap-[9px]">
                  <input
                    type="checkbox"
                    aria-label={line.name}
                    checked={line.isOn}
                    onChange={() => setLine(id, { isOff: line.isOn })}
                    className="shrink-0 accent-brand-600"
                  />
                  <span className="min-w-0 flex-1 truncate text-compact font-medium text-ink-2">
                    {line.name}
                  </span>
                  {intervals ? (
                    <span className="shrink-0 text-compact font-bold text-ink tabular-nums">
                      {formatQuantity(line.quantityMilli, unit)}
                    </span>
                  ) : (
                    <>
                      <Input
                        controlSize="compact"
                        aria-label={t('land.wizard.lineQuantity', { name: line.name })}
                        aria-invalid={!isNumberText(state.quantity)}
                        value={state.quantity ?? milliText(line.normQuantityMilli)}
                        onChange={(event) => setLine(id, { quantity: event.target.value })}
                        inputMode="decimal"
                        className="w-[86px] shrink-0 px-[9px] py-[7px] text-end text-compact"
                      />
                      <span className="w-[38px] shrink-0 text-[11px] text-subtle">{unit}</span>
                    </>
                  )}
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-[10px] ps-[22px]">
                  <span className="shrink-0 text-caption text-subtle tabular-nums">
                    {line.perRowMilli === null
                      ? t('land.wizard.byIntervals')
                      : t('land.wizard.perRow', { value: perRowText(line.perRowMilli), unit })}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setIntervals(
                        intervals
                          ? undefined
                          : [{ from: String(group.fromRow), to: String(group.toRow), per: '' }],
                      )
                    }
                    className="shrink-0 text-caption font-bold text-info"
                  >
                    {intervals ? t('land.wizard.splitOff') : t('land.wizard.splitOn')}
                  </button>
                  <input
                    aria-label={t('land.wizard.lineNote', { name: line.name })}
                    value={state.note ?? ''}
                    onChange={(event) => setLine(id, { note: event.target.value })}
                    maxLength={TEXT_MAX}
                    placeholder={t('land.wizard.lineNotePlaceholder')}
                    className="min-w-[130px] flex-1 rounded-[7px] border border-divider bg-[#fafafa] px-2 py-1 text-caption text-ink-3 outline-none"
                  />
                </div>
                {!intervals && <NumberError texts={[state.quantity]} />}
                {intervals && (
                  <Intervals
                    intervals={intervals}
                    totals={line.intervals.map((item) => item.totalMilli)}
                    unit={unit}
                    perPlaceholder={milliText(line.normPerRowMilli)}
                    perTitle={t('land.wizard.intervalPerTitle')}
                    emptyTotal="—"
                    error={
                      line.intervalsValid
                        ? null
                        : t('land.wizard.intervalError', { from: group.fromRow, to: group.toRow })
                    }
                    onChange={setIntervals}
                  />
                )}
              </div>
            );
          })}
        </section>
      ))}
      <div className="rounded-[11px] border border-dashed border-disabled px-[13px] py-[11px]">
        <p className="mb-1.5 text-label font-bold text-ink-2">
          {t('land.wizard.customTitle')}{' '}
          <span className="font-medium text-subtle">— {t('land.wizard.customHint')}</span>
        </p>
        {trellis.custom.length === 0 && (
          <p className="text-[11px] leading-normal text-subtle">
            <Trans
              i18nKey="land.wizard.customEmpty"
              components={{ b: <b className="text-brand-700" /> }}
            />
          </p>
        )}
        {trellis.custom.map((line, index) => {
          const result = figures?.custom[index];
          const unit = unitLabel(line.unit);
          const rowCount = preview?.rowCount ?? 0;
          return (
            <div key={index} className="flex flex-col gap-1 border-b border-canvas py-1.5">
              <div className="flex items-center gap-[7px]">
                <Input
                  controlSize="compact"
                  list={listId}
                  aria-label={t('land.wizard.customName')}
                  value={line.name}
                  onChange={(event) => setCustom(index, { name: event.target.value })}
                  maxLength={TEXT_MAX}
                  placeholder={t('land.wizard.customName')}
                  className="min-w-0 flex-[2] px-[9px] py-2 text-compact"
                />
                {!line.intervals && (
                  <Input
                    controlSize="compact"
                    aria-label={t('land.wizard.customPerRow')}
                    aria-invalid={!isNumberText(line.perRow)}
                    value={line.perRow}
                    onChange={(event) => setCustom(index, { perRow: event.target.value })}
                    inputMode="decimal"
                    placeholder={t('land.wizard.customPerRow')}
                    title={t('land.wizard.customPerRowTitle')}
                    className="w-[74px] shrink-0 border-brand-200 bg-brand-50 px-[9px] py-2 text-end text-compact"
                  />
                )}
                <Select
                  controlSize="compact"
                  aria-label={t('land.wizard.customUnit')}
                  value={line.unit}
                  onChange={(event) =>
                    setCustom(index, { unit: event.target.value as MaterialUnit })
                  }
                  className="w-[72px] shrink-0 px-1.5 py-2 text-label"
                >
                  {UNITS.map((item) => (
                    <option key={item} value={item}>
                      {unitLabel(item)}
                    </option>
                  ))}
                </Select>
                {line.intervals ? (
                  <span className="shrink-0 text-compact font-bold text-ink tabular-nums">
                    {formatQuantity(result?.totalMilli ?? 0, unit)}
                  </span>
                ) : (
                  <Input
                    controlSize="compact"
                    aria-label={t('land.wizard.customRows')}
                    value={line.rows}
                    onChange={(event) => setCustom(index, { rows: event.target.value })}
                    maxLength={PARCEL_LIMIT.customRowsText}
                    placeholder={t('land.wizard.customRows')}
                    className="w-20 shrink-0 px-[9px] py-2 text-label"
                  />
                )}
                <IconButton
                  label={t('land.wizard.customRemove')}
                  icon={<X className="size-[15px]" />}
                  // 32px like the prototype (P:5654).
                  className="size-8 rounded-[7px]"
                  onClick={() =>
                    onTrellisChange({
                      ...trellis,
                      custom: trellis.custom.filter((_, at) => at !== index),
                    })
                  }
                />
              </div>
              <div className="flex items-center gap-3 ps-0.5">
                <button
                  type="button"
                  onClick={() =>
                    setCustom(
                      index,
                      line.intervals
                        ? { intervals: undefined }
                        : {
                            intervals: [
                              { from: '1', to: rowCount ? String(rowCount) : '', per: line.perRow },
                            ],
                            perRow: '',
                            rows: '',
                          },
                    )
                  }
                  className="text-caption font-bold text-info"
                >
                  {line.intervals ? t('land.wizard.splitOff') : t('land.wizard.splitOn')}
                </button>
                {!line.intervals && result?.rowCount != null && result.totalMilli > 0 && (
                  <span className="text-caption font-bold text-ink tabular-nums">
                    {t('land.wizard.customLineTotal', {
                      total: formatQuantity(result.totalMilli, unit),
                      rows: result.rowCount,
                    })}
                  </span>
                )}
              </div>
              {line.intervals && (
                <Intervals
                  intervals={line.intervals}
                  totals={result?.intervals.map((item) => item.totalMilli) ?? []}
                  unit={unit}
                  perPlaceholder={t('land.wizard.customPerRow')}
                  perTitle={t('land.wizard.customIntervalTitle')}
                  emptyTotal={null}
                  error={
                    result && !result.intervalsValid
                      ? t('land.wizard.intervalError', { from: 1, to: rowCount })
                      : null
                  }
                  onChange={(next) => setCustom(index, { intervals: next })}
                />
              )}
              {!line.intervals && <NumberError texts={[line.perRow]} />}
              {result && !result.rowsValid && (
                <p role="alert" className="text-caption text-danger">
                  {t('land.wizard.customRowsError', { max: rowCount })}
                </p>
              )}
            </div>
          );
        })}
        <button
          type="button"
          onClick={() =>
            onTrellisChange({
              ...trellis,
              custom: [...trellis.custom, { name: '', perRow: '', unit: 'PIECE', rows: '' }],
            })
          }
          className="mt-2 flex w-full items-center justify-center gap-[7px] rounded-callout border border-dashed border-disabled bg-surface p-[9px] text-badge font-bold text-brand-700"
        >
          <Plus aria-hidden className="size-[13px]" />
          {t('land.wizard.customAdd')}
        </button>
        <datalist id={listId}>
          {catalog.data?.map((material) => (
            <option key={material.id} value={material.name} />
          ))}
        </datalist>
      </div>
      <div className="rounded-[11px] border border-brand-100 bg-brand-50 px-[14px] py-3">
        <p className="mb-[7px] text-caption font-bold tracking-[0.03em] text-brand-700">
          {t('land.wizard.totalsTitle')}
        </p>
        {figures?.totals.map((total) => (
          <div
            key={`${total.name}-${total.unit}`}
            className="flex justify-between py-[3px] text-compact"
          >
            <span className="font-medium text-ink-2">
              {inLanguage(i18n.language, total.name, total.nameEn)}
            </span>
            <span className="font-bold text-ink tabular-nums">
              {formatQuantity(total.quantityMilli, unitLabel(total.unit))}
            </span>
          </div>
        ))}
        <p className="mt-2 text-[11px] leading-normal text-[#4d7c0f]">
          {t('land.wizard.totalsNote', { label: placeLabel })}
        </p>
      </div>
      {note}
    </div>
  );
}

type IntervalsProps = {
  intervals: IntervalInput[];
  /** Backend total per interval; null = outside the rows or overlapping. */
  totals: (number | null)[];
  unit: string;
  perPlaceholder: string;
  perTitle: string;
  /** Shown for an interval without a total: «—» on norm lines, nothing on free lines (P:5679). */
  emptyTotal: string | null;
  error: string | null;
  onChange: (next: IntervalInput[] | undefined) => void;
};

/** «cərgə [a] – [b] [per] unit/cərgə = total» rows of a split line (P:5608-5627, P:5661-5682). */
function Intervals({
  intervals,
  totals,
  unit,
  perPlaceholder,
  perTitle,
  emptyTotal,
  error,
  onChange,
}: IntervalsProps) {
  const { t } = useTranslation();
  const update = (index: number, patch: Partial<IntervalInput>) =>
    onChange(intervals.map((item, at) => (at === index ? { ...item, ...patch } : item)));
  return (
    <div className="mt-[7px] ms-[22px] flex flex-col gap-1.5 rounded-input border border-divider bg-canvas px-[10px] py-[9px]">
      {intervals.map((interval, index) => {
        const total = totals[index];
        return (
          <div key={index}>
            <div className="flex flex-wrap items-center gap-[5px]">
              <span className="shrink-0 text-[11px] text-muted">
                {t('land.wizard.intervalRow')}
              </span>
              <Input
                controlSize="compact"
                aria-label={t('land.wizard.intervalFrom', { n: index + 1 })}
                value={interval.from}
                onChange={(event) => update(index, { from: event.target.value })}
                inputMode="numeric"
                className="w-[50px] shrink-0 px-[7px] py-1.5 text-label"
              />
              <span className="shrink-0 text-label text-muted">–</span>
              <Input
                controlSize="compact"
                aria-label={t('land.wizard.intervalTo', { n: index + 1 })}
                value={interval.to}
                onChange={(event) => update(index, { to: event.target.value })}
                inputMode="numeric"
                className="w-[50px] shrink-0 px-[7px] py-1.5 text-label"
              />
              <Input
                controlSize="compact"
                aria-label={t('land.wizard.intervalPer', { n: index + 1 })}
                value={interval.per}
                onChange={(event) => update(index, { per: event.target.value })}
                inputMode="decimal"
                placeholder={perPlaceholder}
                title={perTitle}
                className="ms-[3px] w-[78px] shrink-0 border-brand-200 bg-brand-50 px-[7px] py-1.5 text-label"
              />
              <span className="shrink-0 text-[11px] text-muted">
                {t('land.wizard.unitPerRow', { unit })}
              </span>
              {(total != null || emptyTotal !== null) && (
                <span className="ms-auto shrink-0 text-badge font-bold text-ink tabular-nums">
                  = {total == null ? emptyTotal : formatQuantity(total, unit)}
                </span>
              )}
              <IconButton
                label={t('land.wizard.intervalRemove', { n: index + 1 })}
                icon={<X className="size-[13px]" />}
                onClick={() => {
                  const next = intervals.filter((_, at) => at !== index);
                  onChange(next.length ? next : undefined);
                }}
                // 24px like the prototype (P:5618).
                className="size-6 rounded-[6px]"
              />
            </div>
            <NumberError texts={[interval.from, interval.to, interval.per]} />
          </div>
        );
      })}
      <button
        type="button"
        onClick={() => onChange([...intervals, { from: '', to: '', per: '' }])}
        className="flex items-center gap-[5px] self-start rounded-[7px] border border-dashed border-disabled bg-surface px-[10px] py-[5px] text-[11px] font-semibold text-ink-3"
      >
        <Plus aria-hidden className="size-3" />
        {t('land.wizard.intervalAdd')}
      </button>
      {error && (
        <div className="flex items-start gap-1.5">
          <CircleAlert aria-hidden className="mt-px size-3 shrink-0 text-danger" />
          <span role="alert" className="text-caption leading-[1.4] text-danger">
            {error}
          </span>
        </div>
      )}
    </div>
  );
}
