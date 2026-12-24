import { AlertCircle, Plus, Trash2 } from 'lucide-react';
import { useFieldArray, useWatch, type UseFormReturn } from 'react-hook-form';
import { Trans, useTranslation } from 'react-i18next';
import { useFieldError, VALIDATION_KEYS } from '@/shared/i18n';
import { cn } from '@/shared/lib/cn';
import { FormSearchSelect, Input } from '@/shared/ui';
import {
  CUSTOM_VARIETY,
  RANGES_MAX,
  TREES_PER_ROW_MAX,
  VARIETY_NAME_MAX,
  YEARS_MAX,
} from '../schemas';
import { EMPTY_RANGE, isBadWhole, isOver, isWholeText } from '../rangeForm';
import type { TermVars } from '@/features/farm-scope';
import type { PlantingFormValues, PlantingPreview } from '../types';

/** The prototype test for a reversed range: both sides typed and to < from (P:13294). */
const isReversed = (from: string, to: string) => {
  const a = Number.parseInt(from, 10);
  const b = Number.parseInt(to, 10);
  return !Number.isNaN(a) && !Number.isNaN(b) && b < a;
};

const small =
  'min-h-0 rounded-[7px] px-[7px] py-[5px] text-[11.5px] pointer-coarse:min-h-11 pointer-coarse:text-[16px]';

type PlantingRangesProps = {
  form: UseFormReturn<PlantingFormValues>;
  /** Rows of the kvartal; 0 with no kvartal (P:5021). */
  rowCount: number;
  /** Per range: automatic trees and «needs a count», from the backend preview (AN-26). */
  previewRanges: (PlantingPreview['ranges'][number] | undefined)[];
  /** The product's active sorts and «Digər sort…» (P:13283); a range has no «Əsas sort» item (P:7770). */
  varietyOptions: { value: string; label: string }[];
  emptyText: string;
  /** The term variables of the drawer's orchard (owner Q128). */
  terms: TermVars;
};

/**
 * «Cərgələr» (P:5019-5055, logic P:13288-13314): range lines with from / to / trees per row, the reverse warning, the
 * per-range «sort/tarix fərqləndir» line, «İnterval əlavə et» and the help text. Map: wiki/prototype/Planting Drawer
 * Logic.md §3.
 */
export function PlantingRanges({
  form,
  rowCount,
  previewRanges,
  varietyOptions,
  emptyText,
  terms,
}: PlantingRangesProps) {
  const { t } = useTranslation();
  const fieldError = useFieldError();
  const ranges = useFieldArray({ control: form.control, name: 'ranges' });
  const typed = useWatch({ control: form.control, name: 'ranges' });
  const errors = form.formState.errors.ranges;
  const d = (key: string, options?: Record<string, unknown>) =>
    t(`plantings.drawer.${key}` as never, options as never) as unknown as string;

  return (
    <fieldset>
      <legend className="mb-1.5 text-label font-semibold text-ink-2">
        {d('rangesTitle')}{' '}
        <span className="font-medium text-subtle">
          {d('rangesCount', { count: rowCount, ...terms })}
        </span>
      </legend>
      <ul className="flex flex-col gap-2">
        {ranges.fields.map((item, index) => {
          const range = typed[index] ?? EMPTY_RANGE;
          const rangeErrors = errors?.[index];
          const reversed = isReversed(range.fromRow, range.toRow);
          const typedBad = [range.fromRow, range.toRow, range.treesPerRow].some(isBadWhole);
          const message =
            fieldError(rangeErrors?.fromRow) ??
            (reversed ? undefined : fieldError(rangeErrors?.toRow)) ??
            fieldError(rangeErrors?.treesPerRow) ??
            (typedBad ? t(VALIDATION_KEYS.positiveWhole) : undefined) ??
            (isOver(range.treesPerRow, TREES_PER_ROW_MAX)
              ? t(VALIDATION_KEYS.overLimit)
              : undefined);
          const ageMessage =
            fieldError(rangeErrors?.treeAge) ??
            (range.diff && range.treeAge.trim() !== '' && !isWholeText(range.treeAge)
              ? t(VALIDATION_KEYS.nonNegativeWhole)
              : isOver(range.treeAge, YEARS_MAX)
                ? t(VALIDATION_KEYS.overLimit)
                : undefined);
          const nameMessage =
            fieldError(rangeErrors?.varietyId) ??
            fieldError(rangeErrors?.customVarietyName) ??
            (range.customVarietyName.trim().length > VARIETY_NAME_MAX
              ? t(VALIDATION_KEYS.textTooLong)
              : undefined);
          const info = previewRanges[index];
          const auto =
            info?.autoTreesMin == null || info.autoTreesMax == null
              ? '—'
              : info.autoTreesMin === info.autoTreesMax
                ? String(info.autoTreesMin)
                : `${String(info.autoTreesMin)}–${String(info.autoTreesMax)}`;
          const errorId = `${item.id}-error`;
          // Toggle on clears the old overrides; off drops them, so nothing stays hidden (P:13307).
          const toggle = () =>
            form.setValue(
              `ranges.${index}`,
              {
                ...EMPTY_RANGE,
                fromRow: range.fromRow,
                toRow: range.toRow,
                treesPerRow: range.treesPerRow,
                diff: !range.diff,
              },
              { shouldDirty: true },
            );
          return (
            <li key={item.id} className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <Input
                  {...form.register(`ranges.${index}.fromRow`)}
                  controlSize="compact"
                  inputMode="numeric"
                  placeholder={d('fromRow')}
                  aria-label={d('fromRow')}
                  aria-invalid={Boolean(rangeErrors?.fromRow) || isBadWhole(range.fromRow)}
                  aria-describedby={message ? errorId : undefined}
                  className="min-w-0 flex-1"
                />
                <span aria-hidden className="flex-none text-[13px] text-muted">
                  —
                </span>
                <Input
                  {...form.register(`ranges.${index}.toRow`)}
                  controlSize="compact"
                  inputMode="numeric"
                  placeholder={d('toRow')}
                  aria-label={d('toRow')}
                  aria-invalid={reversed || Boolean(rangeErrors?.toRow) || isBadWhole(range.toRow)}
                  aria-describedby={
                    reversed ? `${item.id}-reversed` : message ? errorId : undefined
                  }
                  className="min-w-0 flex-1"
                />
                <span aria-hidden className="flex-none text-[13px] text-disabled">
                  ·
                </span>
                <Input
                  {...form.register(`ranges.${index}.treesPerRow`)}
                  controlSize="compact"
                  inputMode="numeric"
                  // «avto 70» from the geometry, or «ağac sayını yazın!» on rows of another sort (P:13404-13408).
                  placeholder={
                    info?.needsCount ? d('treesPerRowNeed') : d('treesPerRowAuto', { value: auto })
                  }
                  aria-label={d('treesPerRow')}
                  title={d('treesPerRowHint')}
                  aria-invalid={Boolean(rangeErrors?.treesPerRow) || isBadWhole(range.treesPerRow)}
                  aria-describedby={message ? errorId : undefined}
                  className={cn(
                    'min-w-0 flex-1',
                    info?.needsCount
                      ? 'border-[1.5px] border-[#f59e0b] bg-warning-tint'
                      : 'border-brand-200 bg-brand-50',
                  )}
                />
                {ranges.fields.length > 1 && (
                  // 32px bordered white button (P:5033), not the shared ghost IconButton.
                  <button
                    type="button"
                    aria-label={d('removeRange')}
                    title={d('removeRange')}
                    onClick={() => ranges.remove(index)}
                    className="flex size-8 flex-none cursor-pointer items-center justify-center rounded-lg border border-border bg-surface hover:brightness-[0.955] pointer-coarse:size-11"
                  >
                    <Trash2 aria-hidden className="size-[14px] text-subtle" />
                  </button>
                )}
              </div>
              {reversed && (
                <p
                  id={`${item.id}-reversed`}
                  role="alert"
                  className="flex items-center gap-1.5 ps-0.5"
                >
                  <AlertCircle aria-hidden className="size-3 flex-none text-danger" />
                  <span className="text-[11px] font-semibold text-danger">
                    {d('rangeReversed')}
                  </span>
                </p>
              )}
              {message && (
                <p id={errorId} role="alert" className="text-label text-danger-strong">
                  {message}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-[7px] ps-0.5">
                <button
                  type="button"
                  onClick={toggle}
                  className="cursor-pointer text-[10.5px] font-bold text-info hover:brightness-[0.955] pointer-coarse:min-h-11"
                >
                  {range.diff ? d('diffOff') : d('diffOn')}
                </button>
                {range.diff && (
                  <>
                    <div className="inline-block w-full max-w-[170px]">
                      <label htmlFor={`${item.id}-variety`} className="sr-only">
                        {d('rangeVariety')}
                      </label>
                      <FormSearchSelect
                        id={`${item.id}-variety`}
                        control={form.control}
                        name={`ranges.${index}.varietyId`}
                        clearable={false}
                        compact
                        options={varietyOptions}
                        placeholder={d('varietyPlaceholder')}
                        emptyText={emptyText}
                        inputClassName={small}
                      />
                    </div>
                    {range.varietyId === CUSTOM_VARIETY && (
                      <Input
                        {...form.register(`ranges.${index}.customVarietyName`)}
                        aria-label={d('rangeCustomLabel')}
                        placeholder={d('rangeCustomPlaceholder')}
                        aria-invalid={Boolean(nameMessage)}
                        className={cn(small, 'w-[100px]')}
                      />
                    )}
                    <Input
                      {...form.register(`ranges.${index}.plantDate`)}
                      type="date"
                      aria-invalid={Boolean(rangeErrors?.plantDate)}
                      aria-label={d('rangeDate')}
                      title={d('rangeDate')}
                      className={cn(small, 'w-auto py-1')}
                    />
                    <Input
                      {...form.register(`ranges.${index}.treeAge`)}
                      inputMode="numeric"
                      aria-label={d('rangeAge')}
                      title={d('rangeAgeHint')}
                      placeholder={d('rangeAgePlaceholder')}
                      aria-invalid={Boolean(ageMessage)}
                      className={cn(small, 'w-[52px] py-1')}
                    />
                  </>
                )}
              </div>
              {(ageMessage ?? nameMessage ?? fieldError(rangeErrors?.plantDate)) && (
                <p role="alert" className="text-label text-danger-strong">
                  {ageMessage ?? nameMessage ?? fieldError(rangeErrors?.plantDate)}
                </p>
              )}
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        onClick={() => ranges.append(EMPTY_RANGE)}
        // The backend takes at most 100 ranges.
        disabled={ranges.fields.length >= RANGES_MAX}
        className="mt-2 flex w-full cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 items-center justify-center gap-[7px] rounded-[10px] border border-dashed border-disabled bg-surface p-[9px] text-[12px] font-semibold text-brand-700 hover:brightness-[0.955] pointer-coarse:min-h-11"
      >
        <Plus aria-hidden className="size-[13px]" />
        {d('addRange')}
      </button>
      <p className="mt-1.5 text-[11px] leading-normal text-subtle">
        <Trans
          i18nKey="plantings.drawer.rangesHelp"
          components={{
            green: <b className="text-brand-700" />,
            blue: <b className="text-info" />,
          }}
        />
      </p>
    </fieldset>
  );
}
