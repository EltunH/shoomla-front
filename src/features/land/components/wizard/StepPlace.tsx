import { Lock, MapPin } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useWatch, type UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { roleLabelOf, useCurrentUser } from '@/features/auth';
import { termVars, useSelectedFarm, useTerm } from '@/features/farm-scope';
import { useLakesQuery, useProductsQuery } from '@/features/land/api/useLandQueries';
import { TEXT_MAX } from '@/features/land/schemas';
import type { Parcel, ParcelFormValues, ParcelPreview, ParcelTenure } from '@/features/land/types';
import { useFieldError } from '@/shared/i18n';
import { formatDateTime, formatNumber } from '@/shared/lib/format';
import { Field, FormSearchSelect, Input, Select } from '@/shared/ui';
import { LeasePanel, OwnerField, TenureSelect } from './TenureFields';

type StepPlaceProps = {
  form: UseFormReturn<ParcelFormValues>;
  /** The writer sees money on the form's orchard: the lease shows its fee and schedule. */
  seesMoney: boolean;
  /** The stored tenure on an edit. */
  tenure: ParcelTenure | null;
  /** null = create. */
  parcel: Parcel | null;
  /** «Alma bağı · 5-ci kvartal». */
  placeLabel: string;
  farmName: string;
  preview: ParcelPreview | undefined;
};

const IRRIGATIONS = ['DRIP', 'TANK', 'CANAL'] as const;

/**
 * Step 1 «Yer» laid out as the prototype (P:5373-5464): Bağ | Meyvə, spacing pair, Suvarma | Mülkiyyət, density,
 * landowner, start point, lease terms, position, water source, profile stamp. Figures (density, position) come from
 * the backend preview (AN-15, AN-127).
 */
export function StepPlace({
  form,
  seesMoney,
  tenure,
  parcel,
  placeLabel,
  farmName,
  preview,
}: StepPlaceProps) {
  const { t } = useTranslation();
  const vars = termVars(useTerm());
  const fieldError = useFieldError();
  const user = useCurrentUser();
  const { farms } = useSelectedFarm();
  const isEdit = parcel !== null;
  const farmId = useWatch({ control: form.control, name: 'farmId' });
  const products = useProductsQuery(farmId);
  // A new kvartal is offered the active lakes (`active=true`, R-25); the edit reads every lake so a switched-off lake the
  // kvartal holds keeps its name, and offers no other switched-off one (BW8e4).
  const lakes = useLakesQuery(farmId, !isEdit);
  const lakeOptions = (lakes.data ?? []).filter(
    (lake) => lake.active || lake.id === parcel?.lakeId,
  );
  const productId = useWatch({ control: form.control, name: 'productId' });
  const irrigation = useWatch({ control: form.control, name: 'irrigation' });
  const position = useWatch({ control: form.control, name: 'position' });
  const productName = products.data?.find((product) => product.id === productId)?.name;
  const { errors } = form.formState;
  // A product switched off in «Reyestr › Məhsullar» leaves the picker (P:12901, AN-136); the kept value stays.
  const pickable = (products.data ?? []).filter(
    (product) => product.active || product.id === productId,
  );
  const firstProductId = pickable[0]?.id;
  const productOptions = pickable.map((product) => ({
    value: product.id,
    label: product.name,
  }));
  const userStamp = `${user.name} · ${roleLabelOf(user, t)}`;
  const positionCount = isEdit ? 0 : (preview?.positionCount ?? 0);
  const density = preview?.densityPerHa ?? null;

  // Prototype preselects the first fruit for a new kvartal (P:7925 default «Alma»); after a «Bağ» change it keeps
  // the fruit (P:13067), found by name because every farm has its own product ids.
  const [keptFruit, setKeptFruit] = useState<string | null>(null);
  useEffect(() => {
    if (isEdit || !firstProductId || form.getValues('productId') !== '') return;
    const same = products.data?.find((product) => product.name === keptFruit);
    form.setValue('productId', same?.id ?? firstProductId);
  }, [isEdit, firstProductId, products.data, keptFruit, form]);

  const farm = form.register('farmId');
  return (
    <div className="flex flex-col gap-[14px]">
      <div className="flex items-start gap-[9px] rounded-input border border-brand-100 bg-brand-50 px-[13px] py-[10px] text-compact leading-normal text-brand-800">
        <MapPin aria-hidden className="mt-px size-[15px] shrink-0 text-brand-600" />
        <span>
          <b className="font-bold">{placeLabel}</b> — {farmName}. {t('land.wizard.positionInfo')}
        </span>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <Field label={t('land.wizard.farm')} size="large">
          {(control) => (
            <Select
              {...control}
              {...farm}
              disabled={isEdit}
              // The disabled edit field stays white like the prototype (P:5382).
              className="disabled:cursor-default disabled:bg-surface disabled:text-ink"
              onChange={(event) => {
                // The fruit and the position stay (P:13067, clamped by the backend preview, P:12908); lakes and
                // landowners are records of the old farm, so their picks are cleared.
                setKeptFruit(productName ?? null);
                void farm.onChange(event);
                form.setValue('productId', '');
                form.setValue('lakeId', '');
                form.setValue('ownerPartyId', '');
              }}
            >
              {farms
                .filter((item) => item.status === 'ACTIVE' || item.id === farmId)
                .map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
            </Select>
          )}
        </Field>
        {isEdit ? (
          <div>
            <p className="mb-[7px] text-body font-semibold text-ink-2">
              {t('land.wizard.product')}
            </p>
            {/* Read-only box, not a disabled select (P:5388). */}
            <div className="rounded-control border border-divider bg-canvas px-[13px] py-[11px] text-input text-muted">
              {productName}{' '}
              <span className="text-[11px] text-subtle">— {t('land.wizard.productLocked')}</span>
            </div>
          </div>
        ) : (
          <Field label={t('land.wizard.product')} size="large" error={fieldError(errors.productId)}>
            {(control) => (
              // Search picker «meyvə axtar…» without a clear button (selKvP, P:5389).
              <FormSearchSelect
                {...control}
                control={form.control}
                name="productId"
                options={productOptions}
                clearable={false}
                placeholder={t('land.wizard.productPlaceholder')}
                emptyText={t('land.wizard.noMatch')}
              />
            )}
          </Field>
        )}
        <Field
          label={t('land.wizard.rowSpacing')}
          size="large"
          error={fieldError(errors.rowSpacing)}
        >
          {/* Text input with a decimal comma, kept by owner OQ-19 (I-28). */}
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
      <div className="flex flex-wrap items-center gap-[10px] rounded-callout border border-divider bg-canvas px-3 py-[9px]">
        <span className="shrink-0 text-[10.5px] font-bold tracking-[0.03em] text-muted">
          {t('land.wizard.density')}
        </span>
        <span className="text-compact font-bold text-brand-700 tabular-nums">
          {density === null
            ? t('land.wizard.densityEmpty')
            : t('land.wizard.densityValue', { value: formatNumber(density) })}
        </span>
        <span className="text-[11.5px] text-muted">{t('land.wizard.densityNote')}</span>
      </div>
      <OwnerField form={form} tenure={tenure} />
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
      <LeasePanel form={form} seesMoney={seesMoney} />
      {!isEdit && positionCount > 0 && (
        <Field
          label={t('land.wizard.position')}
          labelHint={t('land.wizard.positionHint')}
          size="large"
          hint={t('land.wizard.positionNote', vars)}
          error={fieldError(errors.position)}
        >
          {(control) => (
            <Select
              {...control}
              value={String(
                position === '' ? positionCount : Math.min(Number(position), positionCount),
              )}
              // A pick is the user's change: the wizard asks before closing it away (owner Q717 a).
              onChange={(event) =>
                form.setValue('position', event.target.value, { shouldDirty: true })
              }
            >
              {Array.from({ length: positionCount }, (_, index) => index + 1).map((n) => (
                <option key={n} value={String(n)}>
                  {n === positionCount
                    ? t('land.wizard.positionLast', { n })
                    : t('land.wizard.positionInsert', { n })}
                </option>
              ))}
            </Select>
          )}
        </Field>
      )}
      <Field
        label={t('land.wizard.lake')}
        labelHint={t('land.wizard.lakeHint')}
        size="large"
        error={fieldError(errors.lakeId)}
      >
        {(control) => (
          <Select {...control} {...form.register('lakeId')}>
            <option value="">{t('land.wizard.lakeNone')}</option>
            {lakeOptions.map((lake) => (
              <option key={lake.id} value={lake.id}>
                {lake.source ? `${lake.name} (${lake.source})` : lake.name}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <div>
        <p className="mb-[7px] text-body font-semibold text-ink-2">
          {t('land.wizard.profile')}{' '}
          <span className="font-medium text-subtle">— {t('land.wizard.profileHint')}</span>
        </p>
        <div className="flex items-start gap-[9px] rounded-control border border-divider bg-canvas px-[13px] py-[11px]">
          <Lock aria-hidden className="mt-0.5 size-[13px] shrink-0 text-subtle" />
          <div className="min-w-0">
            <p className="text-body font-semibold text-ink-3">
              {!isEdit
                ? t('land.wizard.profileCreate', { user: userStamp })
                : parcel.createdBy
                  ? t('land.wizard.profileCreator', {
                      who: parcel.createdBy.name,
                      when: formatDateTime(parcel.createdBy.at),
                    })
                  : t('land.wizard.profileNoCreator')}
            </p>
            {isEdit && (
              <p className="mt-0.5 text-label text-muted">
                {t('land.wizard.profileEditor', { user: userStamp })}
              </p>
            )}
          </div>
        </div>
      </div>
      <p className="text-[11.5px] leading-[1.55] text-subtle">
        {t('land.wizard.defaultsNote', vars)}
      </p>
    </div>
  );
}
