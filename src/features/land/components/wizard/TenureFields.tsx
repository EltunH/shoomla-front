import { useWatch, type UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useLandownersQuery } from '@/features/registry';
import { useFieldError } from '@/shared/i18n';
import { Field, Input, Select } from '@/shared/ui';
import { TEXT_MAX } from '@/features/land/schemas';
import type { ParcelFormValues, TenureType } from '@/features/land/types';

type TenureFieldsProps = { form: UseFormReturn<ParcelFormValues>; farmId: string };

// Prototype offers three kinds (P:12733); SUBLEASE is shown only for a parcel that already has it (L-10).
const OFFERED: readonly TenureType[] = ['OWNED', 'LEASE', 'SHARE_LEASE'];

/**
 * Tenure block of step 1 (LAND_SPEC 3.1, backend 3.04). The landowner picker is hidden for owned land (L-11) and the
 * fee / schedule for a share lease (L-12), because the backend rejects them there.
 */
export function TenureFields({ form, farmId }: TenureFieldsProps) {
  const { t } = useTranslation();
  const fieldError = useFieldError();
  const landowners = useLandownersQuery(farmId);
  const tenure = useWatch({ control: form.control, name: 'tenure' });
  const { errors } = form.formState;
  const kinds = OFFERED.includes(tenure) ? OFFERED : [...OFFERED, tenure];

  return (
    <div className="flex flex-col gap-[14px]">
      <div className="grid gap-[14px] md:grid-cols-2">
        <Field label={t('land.wizard.tenure')} required>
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
        {tenure !== 'OWNED' && (
          <Field
            label={t('land.wizard.owner')}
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
        )}
      </div>
      {tenure !== 'OWNED' && (
        <fieldset className="rounded-card-sm border border-border p-4">
          <legend className="px-1 text-label font-bold tracking-[0.04em] text-muted uppercase">
            {t('land.wizard.leasePanel')}
          </legend>
          <div className="grid gap-[14px] md:grid-cols-2">
            {tenure !== 'SHARE_LEASE' && (
              <>
                <Field
                  label={t('land.wizard.leaseFee')}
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
                <Field label={t('land.wizard.leasePay')}>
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
              showOptional
              error={fieldError(errors.contractNo)}
            >
              {(control) => (
                <Input {...control} {...form.register('contractNo')} maxLength={TEXT_MAX} />
              )}
            </Field>
            <Field label={t('land.wizard.leaseStart')} showOptional>
              {(control) => <Input {...control} {...form.register('leaseStart')} type="date" />}
            </Field>
            <Field
              label={t('land.wizard.leaseEnd')}
              showOptional
              error={fieldError(errors.leaseEnd)}
            >
              {(control) => <Input {...control} {...form.register('leaseEnd')} type="date" />}
            </Field>
          </div>
        </fieldset>
      )}
    </div>
  );
}
