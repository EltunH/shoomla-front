import { useWatch, type UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { TEXT_MAX } from '@/features/land/schemas';
import type { ParcelFormValues, TenureType } from '@/features/land/types';
import { usePartyPickerQuery } from '@/features/registry';
import { useFieldError } from '@/shared/i18n';
import { Field, Input, Select } from '@/shared/ui';

type FormProps = { form: UseFormReturn<ParcelFormValues> };

// Prototype offers three kinds (P:12733); SUBLEASE is shown only for a parcel that already has it (L-10).
const OFFERED: readonly TenureType[] = ['OWNED', 'LEASE', 'SHARE_LEASE'];

/** «Mülkiyyət» select, next to «Suvarma» in the step-1 grid. */
export function TenureSelect({ form }: FormProps) {
  const { t } = useTranslation();
  const tenure = useWatch({ control: form.control, name: 'tenure' });
  const kinds = OFFERED.includes(tenure) ? OFFERED : [...OFFERED, tenure];
  return (
    <Field label={t('land.wizard.tenure')} size="large" required>
      {(control) => (
        <Select {...control} {...form.register('tenure')}>
          {kinds.map((kind) => (
            <option key={kind} value={kind}>
              {t(`land.tenure.types.${kind}`)}
            </option>
          ))}
        </Select>
      )}
    </Field>
  );
}

/**
 * Landowner and lease terms under the step-1 grid (backend 3.04). Owned land shows neither (L-11) and a share lease
 * has no fee or schedule (L-12), because the backend rejects them there.
 */
export function TenureDetails({ form, farmId }: FormProps & { farmId: string }) {
  const { t } = useTranslation();
  const fieldError = useFieldError();
  const landowners = usePartyPickerQuery(farmId, 'LANDOWNER');
  const tenure = useWatch({ control: form.control, name: 'tenure' });
  const { errors } = form.formState;
  if (tenure === 'OWNED') return null;

  return (
    <>
      <Field
        label={t('land.wizard.owner')}
        size="large"
        required
        hint={t('land.wizard.ownerHint')}
        error={fieldError(errors.ownerPartyId)}
      >
        {(control) => (
          <Select {...control} {...form.register('ownerPartyId')}>
            <option value="">{t('land.wizard.ownerPlaceholder')}</option>
            {landowners.data?.map((party) => (
              <option key={party.id} value={party.id}>
                {party.name}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <fieldset className="rounded-card-sm border border-border p-4">
        <legend className="px-1 text-caption font-bold tracking-[0.06em] text-subtle uppercase">
          {t('land.wizard.leasePanel')}
        </legend>
        <div className="grid gap-3 md:grid-cols-2">
          {tenure !== 'SHARE_LEASE' && (
            <>
              <Field
                label={t('land.wizard.leaseFee')}
                size="large"
                showOptional
                error={fieldError(errors.leaseFee)}
              >
                {(control) => (
                  <Input
                    {...control}
                    {...form.register('leaseFee')}
                    inputMode="decimal"
                    placeholder={t('land.wizard.leaseFeePlaceholder')}
                  />
                )}
              </Field>
              <Field label={t('land.wizard.leasePay')} size="large">
                {(control) => (
                  <Select {...control} {...form.register('leasePay')}>
                    <option value="ANNUAL">{t('land.tenure.pay.ANNUAL')}</option>
                    <option value="QUARTERLY">{t('land.tenure.pay.QUARTERLY')}</option>
                  </Select>
                )}
              </Field>
            </>
          )}
          <Field
            label={t('land.wizard.contractNo')}
            size="large"
            showOptional
            error={fieldError(errors.contractNo)}
          >
            {(control) => (
              <Input {...control} {...form.register('contractNo')} maxLength={TEXT_MAX} />
            )}
          </Field>
          <Field label={t('land.wizard.leaseStart')} size="large" showOptional>
            {(control) => <Input {...control} {...form.register('leaseStart')} type="date" />}
          </Field>
          <Field
            label={t('land.wizard.leaseEnd')}
            size="large"
            showOptional
            error={fieldError(errors.leaseEnd)}
          >
            {(control) => <Input {...control} {...form.register('leaseEnd')} type="date" />}
          </Field>
        </div>
      </fieldset>
    </>
  );
}
