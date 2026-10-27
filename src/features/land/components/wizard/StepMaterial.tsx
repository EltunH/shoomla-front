import type { UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { TEXT_MAX } from '@/features/land/schemas';
import type { ParcelFormValues } from '@/features/land/types';
import { useFieldError } from '@/shared/i18n';
import { Callout, Field, Textarea } from '@/shared/ui';

/**
 * Step 4 «Material» / «Xülasə». The trellis norm lines (posts, anchors, wire) need the materials module and its norm
 * table (LAND_SPEC L-43); only the free note is stored today.
 */
export function StepMaterial({ form }: { form: UseFormReturn<ParcelFormValues> }) {
  const { t } = useTranslation();
  const fieldError = useFieldError();
  return (
    <div className="flex flex-col gap-[14px]">
      <Callout tone="info">{t('land.wizard.materialLater')}</Callout>
      <Field
        label={t('land.wizard.materialNote')}
        size="large"
        showOptional
        error={fieldError(form.formState.errors.materialNote)}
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
