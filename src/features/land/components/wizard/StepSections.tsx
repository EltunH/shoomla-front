import { Plus, X } from 'lucide-react';
import { useFieldArray, useWatch, type UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useTerm } from '@/features/farm-scope';
import { useFieldError } from '@/shared/i18n';
import { formatOrdinalAz } from '@/shared/lib/format';
import { Button, Callout, Checkbox, Field, IconButton, Input, Textarea } from '@/shared/ui';
import { ARRAY_MAX, TEXT_MAX } from '@/features/land/schemas';
import type { ParcelFormValues } from '@/features/land/types';

/** Step 3: optional division into seksiyas + gap, and the material note (trellis lines wait for 3.07, L-43). */
export function StepSections({ form }: { form: UseFormReturn<ParcelFormValues> }) {
  const { t } = useTranslation();
  const fieldError = useFieldError();
  const { level3 } = useTerm();
  const term = level3.toLocaleLowerCase('az');
  const sections = useFieldArray({ control: form.control, name: 'sections' });
  const hasSections = useWatch({ control: form.control, name: 'hasSections' });
  const { errors } = form.formState;

  return (
    <div className="flex flex-col gap-[14px]">
      <Checkbox
        label={t('land.wizard.hasSections', { term: level3 })}
        {...form.register('hasSections')}
      />
      <p className="text-compact text-muted">{t('land.wizard.sectionsHelp')}</p>
      {hasSections ? (
        <>
          {sections.fields.map((section, index) => (
            <div key={section.id} className="flex items-end gap-2">
              <div className="flex-1">
                <Field
                  label={t('land.wizard.sectionLength', {
                    ordinal: formatOrdinalAz(index + 1),
                    n: index + 1,
                    term,
                  })}
                  required
                  error={fieldError(errors.sections?.[index]?.length)}
                >
                  {(control) => (
                    <Input
                      {...control}
                      {...form.register(`sections.${index}.length`)}
                      inputMode="decimal"
                      placeholder="105"
                    />
                  )}
                </Field>
              </div>
              {sections.fields.length > 1 && (
                <IconButton
                  label={t('land.wizard.removeSection', { n: index + 1 })}
                  icon={<X className="size-4" />}
                  onClick={() => sections.remove(index)}
                />
              )}
            </div>
          ))}
          {sections.fields.length < ARRAY_MAX && (
            <Button
              variant="secondary"
              className="self-start"
              onClick={() => sections.append({ length: '' })}
            >
              <Plus aria-hidden className="size-[15px]" />
              {t('land.wizard.addSection', { term: level3 })}
            </Button>
          )}
          <p className="text-label text-muted">{t('land.wizard.sumRule')}</p>
          <Field
            label={t('land.wizard.gap')}
            showOptional
            hint={t('land.wizard.gapHelp')}
            error={fieldError(errors.sectionGap)}
          >
            {(control) => (
              <Input
                {...control}
                {...form.register('sectionGap')}
                inputMode="decimal"
                placeholder={t('land.wizard.gapPlaceholder')}
              />
            )}
          </Field>
        </>
      ) : (
        <Callout tone="warning">{t('land.wizard.noSectionsNote')}</Callout>
      )}
      <Field
        label={t('land.wizard.materialNote')}
        showOptional
        error={fieldError(errors.materialNote)}
      >
        {(control) => (
          <Textarea
            {...control}
            {...form.register('materialNote')}
            maxLength={TEXT_MAX}
            placeholder={t('land.wizard.materialNotePlaceholder')}
          />
        )}
      </Field>
    </div>
  );
}
