import { Plus, X } from 'lucide-react';
import { useFieldArray, type UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useFieldError } from '@/shared/i18n';
import { Button, Callout, Field, IconButton, Input } from '@/shared/ui';
import { ARRAY_MAX } from '@/features/land/schemas';
import type { ParcelFormValues } from '@/features/land/types';

/** Step 2 «Cərgələr»: row groups. No live area/tree preview: the backend computes them (LAND_SPEC L-6). */
export function StepRows({ form }: { form: UseFormReturn<ParcelFormValues> }) {
  const { t } = useTranslation();
  const fieldError = useFieldError();
  const groups = useFieldArray({ control: form.control, name: 'rowGroups' });
  const groupErrors = form.formState.errors.rowGroups;

  return (
    <div className="flex flex-col gap-[14px]">
      <p className="text-compact text-muted">{t('land.wizard.rowsIntro')}</p>
      {groups.fields.map((group, index) => {
        const errors = groupErrors?.[index];
        return (
          <fieldset key={group.id} className="relative rounded-card-sm border border-border p-4">
            <legend className="px-1 text-body font-bold text-ink">
              {t('land.wizard.groupTitle', { n: index + 1 })}
            </legend>
            {groups.fields.length > 1 && (
              <IconButton
                label={t('land.wizard.removeGroup', { n: index + 1 })}
                icon={<X className="size-4" />}
                onClick={() => groups.remove(index)}
                className="absolute top-1 right-1"
              />
            )}
            <div className="grid gap-[14px] md:grid-cols-3">
              <Field
                label={t('land.wizard.rowCount')}
                required
                error={fieldError(errors?.rowCount)}
              >
                {(control) => (
                  <Input
                    {...control}
                    {...form.register(`rowGroups.${index}.rowCount`)}
                    inputMode="numeric"
                    placeholder="15"
                  />
                )}
              </Field>
              <Field
                label={t('land.wizard.treesPerRow')}
                showOptional
                error={fieldError(errors?.treesPerRow)}
              >
                {(control) => (
                  <Input
                    {...control}
                    {...form.register(`rowGroups.${index}.treesPerRow`)}
                    inputMode="numeric"
                  />
                )}
              </Field>
              <Field label={t('land.wizard.length')} required error={fieldError(errors?.length)}>
                {(control) => (
                  <Input
                    {...control}
                    {...form.register(`rowGroups.${index}.length`)}
                    inputMode="decimal"
                    placeholder="150"
                  />
                )}
              </Field>
            </div>
          </fieldset>
        );
      })}
      {groups.fields.length < ARRAY_MAX && (
        <Button
          variant="secondary"
          className="self-start"
          onClick={() => groups.append({ rowCount: '', treesPerRow: '', length: '' })}
        >
          <Plus aria-hidden className="size-[15px]" />
          {t('land.wizard.addGroup')}
        </Button>
      )}
      <Callout>{t('land.wizard.noPreview')}</Callout>
    </div>
  );
}
