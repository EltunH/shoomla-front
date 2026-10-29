import { MapPin } from 'lucide-react';
import { useEffect } from 'react';
import { useWatch, type UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useSelectedFarm, useTerm } from '@/features/farm-scope';
import { useLakesQuery, useProductsQuery } from '@/features/land/api/useLandQueries';
import { TEXT_MAX } from '@/features/land/schemas';
import type { ParcelFormValues } from '@/features/land/types';
import { useFieldError } from '@/shared/i18n';
import { Field, FormSearchSelect, Input, Select } from '@/shared/ui';
import { TenureDetails, TenureSelect } from './TenureFields';

type StepPlaceProps = {
  form: UseFormReturn<ParcelFormValues>;
  farmId: string;
  isEdit: boolean;
};

const IRRIGATIONS = ['DRIP', 'TANK', 'CANAL'] as const;

/**
 * Step 1 «Yer» laid out as the prototype (P:5287-5378): Bağ | Meyvə, spacing pair, Suvarma | Mülkiyyət, then
 * landowner, lease terms, start point and water source. The live density preview is backend work (L-32).
 */
export function StepPlace({ form, farmId, isEdit }: StepPlaceProps) {
  const { t } = useTranslation();
  const fieldError = useFieldError();
  const { farm } = useSelectedFarm();
  const { level2 } = useTerm();
  const products = useProductsQuery(farmId);
  const lakes = useLakesQuery(farmId);
  const productId = useWatch({ control: form.control, name: 'productId' });
  const irrigation = useWatch({ control: form.control, name: 'irrigation' });
  const productName = products.data?.find((product) => product.id === productId)?.name;
  const { errors } = form.formState;
  const firstProductId = products.data?.[0]?.id;
  const productOptions = (products.data ?? []).map((product) => ({
    value: product.id,
    label: product.name,
  }));

  // Prototype preselects the first fruit for a new kvartal (P:7816 default «Alma»).
  useEffect(() => {
    if (!isEdit && firstProductId && form.getValues('productId') === '') {
      form.setValue('productId', firstProductId);
    }
  }, [isEdit, firstProductId, form]);

  return (
    <div className="flex flex-col gap-[14px]">
      {!isEdit && (
        <div className="flex items-start gap-[9px] rounded-input border border-brand-100 bg-brand-50 px-[13px] py-[10px] text-compact leading-normal text-brand-800">
          <MapPin aria-hidden className="mt-px size-[15px] shrink-0 text-brand-600" />
          <span>
            {productName && (
              <b className="font-bold">
                {t('land.wizard.placeTitle', {
                  product: productName,
                  term: level2.toLocaleLowerCase('az'),
                })}
              </b>
            )}
            {productName ? ' — ' : ''}
            {farm?.name}. {t('land.wizard.positionInfo')}
          </span>
        </div>
      )}
      <div className="grid gap-3 md:grid-cols-2">
        <Field label={t('land.wizard.farm')} size="large">
          {(control) => (
            // The wizard writes to the selected orchard; switching orchard happens in the top bar.
            <Select {...control} value={farm?.id ?? ''} disabled onChange={() => undefined}>
              <option value={farm?.id ?? ''}>{farm?.name}</option>
            </Select>
          )}
        </Field>
        <Field
          label={t('land.wizard.product')}
          size="large"
          required
          {...(isEdit ? { labelHint: t('land.wizard.productLocked') } : {})}
          error={fieldError(errors.productId)}
        >
          {(control) =>
            isEdit ? (
              <Select {...control} value={productId} disabled onChange={() => undefined}>
                {productOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            ) : (
              // Search picker «meyvə axtar…» (selKvP, P:5303).
              <FormSearchSelect
                {...control}
                control={form.control}
                name="productId"
                options={productOptions}
                placeholder={t('land.wizard.productPlaceholder')}
                emptyText={t('land.wizard.noMatch')}
              />
            )
          }
        </Field>
        <Field
          label={t('land.wizard.rowSpacing')}
          size="large"
          error={fieldError(errors.rowSpacing)}
        >
          {(control) => <Input {...control} {...form.register('rowSpacing')} inputMode="decimal" />}
        </Field>
        <Field
          label={t('land.wizard.treeSpacing')}
          size="large"
          error={fieldError(errors.treeSpacing)}
        >
          {(control) => (
            <Input {...control} {...form.register('treeSpacing')} inputMode="decimal" />
          )}
        </Field>
        <Field label={t('land.wizard.irrigation')} size="large">
          {(control) => (
            <Select {...control} {...form.register('irrigation')}>
              {/* No empty option in the prototype; shown only so a stored «none» is not silently replaced. */}
              {irrigation === '' && <option value="">{t('land.irrigation.none')}</option>}
              {IRRIGATIONS.map((value) => (
                <option key={value} value={value}>
                  {t(`land.irrigation.${value}`)}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <TenureSelect form={form} />
      </div>
      <TenureDetails form={form} farmId={farmId} />
      <Field
        label={t('land.wizard.startPoint')}
        labelHint={t('land.wizard.startPointHint')}
        size="large"
        required
        error={fieldError(errors.startPoint)}
      >
        {(control) => (
          <Input
            {...control}
            {...form.register('startPoint')}
            maxLength={TEXT_MAX}
            placeholder={t('land.wizard.startPointPlaceholder')}
          />
        )}
      </Field>
      <Field
        label={t('land.wizard.lake')}
        labelHint={t('land.wizard.lakeHint')}
        size="large"
        showOptional
      >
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
    </div>
  );
}
