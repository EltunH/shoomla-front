import { CircleAlert, Plus, TriangleAlert, X } from 'lucide-react';
import { Trans, useTranslation } from 'react-i18next';
import { useFieldArray, useWatch, type UseFormReturn } from 'react-hook-form';
import { useFieldError } from '@/shared/i18n';
import { formatMetres, formatNumber } from '@/shared/lib/format';
import { IconButton, Input } from '@/shared/ui';
import { ARRAY_MAX, parseDecimal } from '@/features/land/schemas';
import type { ParcelFormValues, ParcelPreview } from '@/features/land/types';
import { ParcelSummary } from './ParcelSummary';
import { SMALL_INPUT, SmallField } from './SmallField';

type StepRowsProps = {
  form: UseFormReturn<ParcelFormValues>;
  preview: ParcelPreview | undefined;
  /** The step 4 material of the group goes with it. */
  onRemoveGroup: (index: number) => void;
};

/**
 * Step 2 «Cərgələr»: row groups (P:5468-5514). Ranges, auto trees and lengths, the R-29 check and the summary are the
 * backend's preview (AN-15, AN-21); the step only formats them.
 */
export function StepRows({ form, preview, onRemoveGroup }: StepRowsProps) {
  const { t } = useTranslation();
  const fieldError = useFieldError();
  const groups = useFieldArray({ control: form.control, name: 'rowGroups' });
  const typed = useWatch({ control: form.control, name: 'rowGroups' });
  const treeSpacing = useWatch({ control: form.control, name: 'treeSpacing' });
  const groupErrors = form.formState.errors.rowGroups;

  return (
    <div className="flex flex-col gap-3">
      <p className="text-compact leading-[1.55] text-muted">
        <Trans
          i18nKey="land.wizard.rowsIntro"
          components={{ b: <b className="text-ink-2" />, n: <span className="tabular-nums" /> }}
        />
      </p>
      {groups.fields.map((group, index) => {
        const errors = groupErrors?.[index];
        const figures = preview?.groups[index];
        const value = typed[index];
        const autoLength = figures?.autoLengthCm ?? null;
        return (
          <section
            key={group.id}
            aria-label={t('land.wizard.groupTitle', { n: index + 1 })}
            className="rounded-[11px] border border-border px-[13px] py-3"
          >
            <div className="mb-[10px] flex items-center gap-[9px]">
              <span className="text-label font-bold text-brand-700">
                {t('land.wizard.groupTitle', { n: index + 1 })}
              </span>
              <span className="text-badge font-semibold text-subtle tabular-nums">
                {figures?.fromRow != null && figures.toRow != null
                  ? t('land.wizard.groupRange', { from: figures.fromRow, to: figures.toRow })
                  : '—'}
              </span>
              <span className="ms-auto text-badge font-bold text-brand-600 tabular-nums">
                {t('land.wizard.groupTrees', { value: formatNumber(figures?.treesPerRow ?? 0) })}
              </span>
              {groups.fields.length > 1 && (
                <IconButton
                  label={t('land.wizard.removeGroup', { n: index + 1 })}
                  icon={<X className="size-[14px]" />}
                  onClick={() => {
                    groups.remove(index);
                    onRemoveGroup(index);
                  }}
                  // 28px like the prototype (P:5477).
                  className="size-7 rounded-[7px]"
                />
              )}
            </div>
            {/* Three columns on every width, like the prototype (P:5480). A started group shows what it
                still misses at once (`deps`), not only on the field typed in (owner OQ-22 b). */}
            <div className="grid grid-cols-3 gap-[10px]">
              <SmallField label={t('land.wizard.rowCount')} error={fieldError(errors?.rowCount)}>
                {(id) => (
                  <Input
                    id={id}
                    {...form.register(`rowGroups.${index}.rowCount`, {
                      deps: [`rowGroups.${index}.treesPerRow`, `rowGroups.${index}.length`],
                    })}
                    aria-invalid={Boolean(errors?.rowCount)}
                    inputMode="numeric"
                    placeholder="15"
                    className={SMALL_INPUT}
                  />
                )}
              </SmallField>
              <SmallField
                label={t('land.wizard.treesPerRow')}
                error={fieldError(errors?.treesPerRow)}
              >
                {(id) => (
                  <Input
                    id={id}
                    {...form.register(`rowGroups.${index}.treesPerRow`, {
                      deps: [`rowGroups.${index}.rowCount`, `rowGroups.${index}.length`],
                    })}
                    aria-invalid={Boolean(errors?.treesPerRow)}
                    inputMode="numeric"
                    placeholder={
                      figures?.treesPerRow
                        ? String(figures.treesPerRow)
                        : t('land.wizard.autoTrees')
                    }
                    className={SMALL_INPUT}
                  />
                )}
              </SmallField>
              <SmallField
                label={t('land.wizard.length')}
                note={t('land.wizard.lengthAuto')}
                error={fieldError(errors?.length)}
              >
                {(id) => (
                  <Input
                    id={id}
                    {...form.register(`rowGroups.${index}.length`, {
                      deps: [`rowGroups.${index}.rowCount`, `rowGroups.${index}.treesPerRow`],
                    })}
                    aria-invalid={Boolean(errors?.length)}
                    inputMode="decimal"
                    title={t('land.wizard.lengthTitle')}
                    placeholder={
                      autoLength === null ? t('land.wizard.autoLength') : formatMetres(autoLength)
                    }
                    className={`${SMALL_INPUT} border-brand-200 bg-brand-50`}
                  />
                )}
              </SmallField>
            </div>
            {figures?.isTooShort && (
              <div className="mt-[9px] flex items-start gap-[7px] rounded-[8px] border border-danger-border bg-danger-tint px-[11px] py-2">
                <CircleAlert aria-hidden className="mt-px size-[13px] shrink-0 text-danger" />
                <span
                  role="alert"
                  className="text-[11px] leading-[1.45] font-semibold text-danger-strong"
                >
                  {t('land.wizard.lengthTooShort', {
                    gap: treeSpacing,
                    trees: value?.treesPerRow ?? '',
                    min: formatMetres(autoLength ?? 0),
                    // The parsed length, «100.0» shows «100» (P:12932).
                    length: String(parseDecimal(value?.length ?? '')).replace('.', ','),
                  })}
                </span>
              </div>
            )}
            {figures?.isLongAuto && (
              <div className="mt-[9px] flex items-start gap-[7px] rounded-[8px] border border-warning-soft bg-warning-tint px-[11px] py-2">
                <TriangleAlert
                  aria-hidden
                  className="mt-px size-[13px] shrink-0 text-warning-strong"
                />
                <span className="text-[11px] leading-[1.45] text-warning-strong">
                  {t('land.wizard.lengthLongAuto', { length: formatMetres(autoLength ?? 0) })}
                </span>
              </div>
            )}
          </section>
        );
      })}
      {groups.fields.length < ARRAY_MAX && (
        <button
          type="button"
          onClick={() => groups.append({ rowCount: '', treesPerRow: '', length: '' })}
          className="flex items-center justify-center gap-[7px] rounded-callout border border-dashed border-disabled bg-surface p-3 text-body font-semibold text-ink-3 hover:brightness-[0.97]"
        >
          <Plus aria-hidden className="size-[15px]" />
          {t('land.wizard.addGroup')}
        </button>
      )}
      <div className="rounded-callout border border-divider bg-canvas px-[14px] py-3">
        <ParcelSummary preview={preview} />
      </div>
    </div>
  );
}
