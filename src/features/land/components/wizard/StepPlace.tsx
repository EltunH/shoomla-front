import type { UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useFieldError } from '@/shared/i18n';
import { Callout, Field, Input, Select } from '@/shared/ui';
import { useLakesQuery, useProductsQuery } from '@/features/land/api/useLandQueries';
import { TEXT_MAX } from '@/features/land/schemas';
import type { ParcelFormValues } from '@/features/land/types';
import { TenureFields } from './TenureFields';

type StepPlaceProps = {
  form: UseFormReturn<ParcelFormValues>;
  farmId: string;
  isEdit: boolean;
};

const IRRIGATIONS = ['DRIP', 'TANK', 'CANAL'] as const;

/** Step 1 «Yer» (LAND_SPEC 3.1): fruit, spacing, irrigation, start point, water source, tenure. */
export function StepPlace({ form, farmId, isEdit }: StepPlaceProps) {
  const { t } = useTranslation();
  const fieldError = useFieldError();
  const products = useProductsQuery(farmId);
  const lakes = useLakesQuery(farmId);
  const { errors } = form.formState;

  return (
    <div className="flex flex-col gap-[14px]">
      {!isEdit && <Callout tone="success">{t('land.wizard.positionInfo')}</Callout>}
      <div className="grid gap-[14px] md:grid-cols-2">
        <Field
          label={t('land.wizard.product')}
          required
          {...(isEdit ? { hint: t('land.wizard.productLocked') } : {})}
          error={fieldError(errors.productId)}
        >
          {(control) => (
            <Select {...control} {...form.register('productId')} disabled={isEdit}>
              <option value="">{t('land.wizard.productPlaceholder')}</option>
              {products.data?.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={t('land.wizard.irrigation')}>
          {(control) => (
            <Select {...control} {...form.register('irrigation')}>
              <option value="">{t('land.irrigation.none')}</option>
              {IRRIGATIONS.map((value) => (
                <option key={value} value={value}>
                  {t(`land.irrigation.${value}`)}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={t('land.wizard.rowSpacing')} required error={fieldError(errors.rowSpacing)}>
          {(control) => <Input {...control} {...form.register('rowSpacing')} inputMode="decimal" />}
        </Field>
        <Field label={t('land.wizard.treeSpacing')} required error={fieldError(errors.treeSpacing)}>
          {(control) => (
            <Input {...control} {...form.register('treeSpacing')} inputMode="decimal" />
          )}
        </Field>
      </div>
      <Field label={t('land.wizard.startPoint')} required error={fieldError(errors.startPoint)}>
        {(control) => (
          <Input
            {...control}
            {...form.register('startPoint')}
            maxLength={TEXT_MAX}
            placeholder={t('land.wizard.startPointPlaceholder')}
          />
        )}
      </Field>
      <Field label={t('land.wizard.lake')} showOptional>
        {(control) => (
          <Select {...control} {...form.register('lakeId')}>
            <option value="">{t('land.wizard.lakeNone')}</option>
            {lakes.data?.map((lake) => (
              <option key={lake.id} value={lake.id}>
                {lake.name}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <TenureFields form={form} farmId={farmId} />
    </div>
  );
}
