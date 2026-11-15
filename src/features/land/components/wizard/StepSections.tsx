import { MoveHorizontal, Plus, WandSparkles, X } from 'lucide-react';
import { useFieldArray, useWatch, type UseFormReturn } from 'react-hook-form';
import { Trans, useTranslation } from 'react-i18next';
import { termVars, useTerm } from '@/features/farm-scope';
import { useFieldError } from '@/shared/i18n';
import { cn } from '@/shared/lib/cn';
import { formatMetres, formatNumber, formatOrdinalAz } from '@/shared/lib/format';
import { IconButton, Input } from '@/shared/ui';
import { ARRAY_MAX } from '@/features/land/schemas';
import { SMALL_INPUT } from './SmallField';
import type { ParcelFormValues, ParcelPreview } from '@/features/land/types';

type StepSectionsProps = {
  form: UseFormReturn<ParcelFormValues>;
  preview: ParcelPreview | undefined;
};

/**
 * Step 3 «Seksiya»: optional division into sections and the gap between them (P:5517-5562). The longest row, the
 * sum check, the auto split and the per-group split come from the backend preview (AN-15).
 */
export function StepSections({ form, preview }: StepSectionsProps) {
  const { t } = useTranslation();
  const fieldError = useFieldError();
  const terms = useTerm();
  const { level3 } = terms;
  const term = level3.toLocaleLowerCase('az');
  const vars = termVars(terms);
  const sections = useFieldArray({ control: form.control, name: 'sections' });
  const hasSections = useWatch({ control: form.control, name: 'hasSections' });
  const { errors } = form.formState;
  const longest = formatMetres(preview?.longestRowCm ?? 0);
  const auto = preview?.sections.autoCm ?? [];

  return (
    <div className="flex flex-col gap-3">
      <label className="flex cursor-pointer items-center gap-[10px] rounded-[11px] border border-border px-[14px] py-[13px]">
        <input
          type="checkbox"
          className="size-[17px] accent-brand-600"
          {...form.register('hasSections')}
        />
        <span className="text-[13.5px] font-semibold text-ink">
          {t('land.wizard.hasSections', vars)}
        </span>
      </label>
      <p className="text-label leading-[1.55] text-muted">
        <Trans
          i18nKey="land.wizard.sectionsHelp"
          values={vars}
          components={{ b: <b className="text-muted" /> }}
        />
      </p>
      {!hasSections ? (
        <div className="flex items-center gap-[9px] rounded-callout border border-caution-border bg-caution-tint px-[13px] py-[10px]">
          <MoveHorizontal aria-hidden className="size-[15px] shrink-0 text-[#ea580c]" />
          <span className="text-compact text-caution-ink">
            {t('land.wizard.noSectionsNote', { ...vars, length: longest })}
          </span>
        </div>
      ) : (
        <div className="flex flex-col gap-[10px]">
          <button
            type="button"
            disabled={auto.length === 0}
            onClick={() =>
              form.setValue(
                'sections',
                auto.map((lengthCm) => ({ length: formatMetres(lengthCm).replace(/\s/g, '') })),
                { shouldDirty: true, shouldValidate: true },
              )
            }
            className="flex items-center justify-center gap-[7px] rounded-control border border-border bg-surface p-[11px] text-compact font-semibold text-ink-2 hover:brightness-[0.97] disabled:cursor-not-allowed disabled:text-subtle"
          >
            <WandSparkles aria-hidden className="size-[14px]" />
            {t('land.wizard.autoSplit')}
          </button>
          {sections.fields.map((section, index) => (
            <div key={section.id}>
              <div className="flex items-center gap-[10px]">
                <label
                  htmlFor={`section-${section.id}`}
                  className="w-24 shrink-0 text-compact font-semibold text-ink-2"
                >
                  {t('land.wizard.sectionLength', { ordinal: formatOrdinalAz(index + 1), term })}
                </label>
                <Input
                  id={`section-${section.id}`}
                  {...form.register(`sections.${index}.length`)}
                  // No message under the field: the red sum line below says it, as the prototype (P:12955-12957).
                  aria-invalid={Boolean(errors.sections?.[index]?.length)}
                  inputMode="decimal"
                  placeholder="105"
                  className={`${SMALL_INPUT} min-w-0 flex-1`}
                />
                <span className="shrink-0 text-label text-muted">m</span>
                {sections.fields.length > 1 && (
                  <IconButton
                    label={t('land.wizard.removeSection', { n: index + 1 })}
                    icon={<X className="size-[14px]" />}
                    onClick={() => sections.remove(index)}
                    // 28px like the prototype (P:5539).
                    className="size-7 rounded-[7px]"
                  />
                )}
              </div>
            </div>
          ))}
          {sections.fields.length < ARRAY_MAX && (
            <button
              type="button"
              onClick={() => sections.append({ length: '' })}
              className="flex items-center justify-center gap-[7px] rounded-control border border-dashed border-disabled bg-surface p-[10px] text-compact font-semibold text-ink-3 hover:brightness-[0.97]"
            >
              <Plus aria-hidden className="size-[14px]" />
              {t('land.wizard.addSection', { term: level3 })}
            </button>
          )}
          {preview && (
            <p
              className={cn(
                'text-label font-semibold tabular-nums',
                preview.sections.isValid ? 'text-brand-600' : 'text-danger',
              )}
            >
              {t('land.wizard.sumRule', { sum: formatMetres(preview.sections.sumCm), longest })}
            </p>
          )}
          <div className="flex items-center gap-[10px] border-t border-divider pt-[11px]">
            <label htmlFor="section-gap" className="shrink-0 text-compact font-semibold text-ink-2">
              {t('land.wizard.gap', vars)}
            </label>
            <Input
              id="section-gap"
              {...form.register('sectionGap')}
              aria-invalid={Boolean(errors.sectionGap)}
              inputMode="decimal"
              placeholder={t('land.wizard.gapPlaceholder')}
              className={`${SMALL_INPUT} max-w-[110px] min-w-0 flex-1`}
            />
            <span className="shrink-0 text-label text-muted">m</span>
          </div>
          {errors.sectionGap && (
            <p role="alert" className="text-label text-danger-strong">
              {fieldError(errors.sectionGap)}
            </p>
          )}
          <p className="-mt-1 text-[11px] leading-normal text-subtle">
            <Trans
              i18nKey="land.wizard.gapHelp"
              values={vars}
              components={{ b: <b className="text-ink-3" /> }}
            />
          </p>
          {preview && preview.sections.split.length > 0 && (
            <div className="rounded-callout border border-divider bg-canvas px-[13px] py-[11px]">
              <p className="mb-[7px] text-caption font-bold tracking-[0.03em] text-subtle">
                {t('land.wizard.splitTitle')}
              </p>
              {preview.sections.split.map((group, index) => (
                <div key={index} className="flex justify-between gap-[10px] py-1 text-compact">
                  <span className="font-semibold text-ink-3">
                    {t('land.wizard.splitGroup', {
                      rows: formatNumber(group.rowCount),
                      length: formatMetres(group.lengthCm),
                    })}
                  </span>
                  <span className="font-semibold text-ink tabular-nums">
                    {t('land.wizard.splitPieces', {
                      ...vars,
                      n: group.piecesCm.length,
                      pieces: group.piecesCm.map(formatMetres).join(' + '),
                    })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
