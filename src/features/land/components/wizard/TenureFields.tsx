import { CircleAlert } from 'lucide-react';
import { useState } from 'react';
import { useWatch, type UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { TEXT_MAX } from '@/features/land/schemas';
import type { ParcelFormValues, ParcelTenure, TenureType } from '@/features/land/types';
import { PartyFormDialog, usePartyPickerQuery } from '@/features/registry';
import { useFieldError } from '@/shared/i18n';
import { Field, Input, Select } from '@/shared/ui';
import { PANEL_INPUT, SmallField } from './SmallField';

type FormProps = { form: UseFormReturn<ParcelFormValues> };

// The prototype offers three kinds (P:12903); «Subicarə» is offered too (owner Z-21.1 a, BW5): we are the sublessee, the
// İcarə form and money flow (3.04-tenure.md:59, owner Q471 a).
const OFFERED: readonly TenureType[] = ['OWNED', 'LEASE', 'SHARE_LEASE', 'SUBLEASE'];
/** Option value of «+ Yeni torpaq sahibi…» (P:13078): opens the Registry form instead of picking. */
const NEW_OWNER = '__new';

/** «Mülkiyyət» select, next to «Suvarma» in the step-1 grid; no asterisk, like the prototype (P:5406). */
export function TenureSelect({ form }: FormProps) {
  const { t } = useTranslation();
  return (
    <Field label={t('land.wizard.tenure')} size="large">
      {(control) => (
        <Select {...control} {...form.register('tenure', { deps: ['leaseEnd'] })}>
          {OFFERED.map((kind) => (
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
 * «Torpaq sahibi» from the Registry landowners, with «+ Yeni torpaq sahibi…» opening the Registry form; the new owner
 * is picked (P:13069). Required on both leases, hidden on owned land (owner OQ-8 a).
 */
export function OwnerField({ form, tenure: stored }: FormProps & { tenure: ParcelTenure | null }) {
  const { t } = useTranslation();
  const fieldError = useFieldError();
  const farmId = useWatch({ control: form.control, name: 'farmId' });
  const tenure = useWatch({ control: form.control, name: 'tenure' });
  const ownerPartyId = useWatch({ control: form.control, name: 'ownerPartyId' });
  const landowners = usePartyPickerQuery(farmId, 'LANDOWNER');
  const [isAdding, setAdding] = useState(false);
  if (tenure === 'OWNED') return null;
  const owner = form.register('ownerPartyId');
  return (
    <>
      <Field
        // On a sublease the counterparty is the first lessee (owner Q472 b); the list stays the landowners.
        label={t(tenure === 'SUBLEASE' ? 'land.wizard.sublessor' : 'land.wizard.owner')}
        size="large"
        required
        hint={t('land.wizard.ownerHint')}
        error={fieldError(form.formState.errors.ownerPartyId)}
      >
        {(control) => (
          <Select
            {...control}
            {...owner}
            // Controlled, so an owner added in the Registry shows once the list has it.
            value={ownerPartyId}
            onChange={(event) => {
              if (event.target.value === NEW_OWNER) {
                setAdding(true);
                return;
              }
              void owner.onChange(event);
            }}
            // «Bu sahə məcburidir» only after the user left the field, never on switching to a lease (P:5417-5421).
            onBlur={(event) => {
              void owner.onBlur(event);
              void form.trigger('ownerPartyId');
            }}
          >
            <option value="">{t('land.wizard.ownerPlaceholder')}</option>
            {/* The stored owner stays on show when the list lacks it: switched off since, or no registry read (403). */}
            {stored?.ownerPartyId &&
              stored.ownerName &&
              !landowners.isPending &&
              !landowners.data?.some((party) => party.id === stored.ownerPartyId) && (
                <option value={stored.ownerPartyId}>{stored.ownerName}</option>
              )}
            {landowners.data?.map((party) => (
              <option key={party.id} value={party.id}>
                {party.name}
              </option>
            ))}
            <option value={NEW_OWNER}>{t('land.wizard.ownerNew')}</option>
          </Select>
        )}
      </Field>
      <PartyFormDialog
        open={isAdding}
        onOpenChange={setAdding}
        type="LANDOWNER"
        farmId={farmId}
        party={null}
        canDelete={false}
        onDelete={() => undefined}
        onSaved={(party) =>
          form.setValue('ownerPartyId', party.id, { shouldDirty: true, shouldValidate: true })
        }
      />
    </>
  );
}

/**
 * «İcarə şərtləri» on both leases: fee, contract area, schedule, dates in a grey box with the title inside
 * (P:5427-5439). A share lease keeps the fee and schedule too (owner OQ-8 a, AN-129). Without «Pul məbləğlərini görür» both
 * are left out: the backend hides them and refuses them in the write.
 */
export function LeasePanel({ form, seesMoney }: FormProps & { seesMoney: boolean }) {
  const { t } = useTranslation();
  const fieldError = useFieldError();
  const tenure = useWatch({ control: form.control, name: 'tenure' });
  const { errors } = form.formState;
  if (tenure === 'OWNED') return null;
  const dateError = fieldError(errors.leaseEnd);

  return (
    <section
      aria-label={t('land.wizard.leasePanel')}
      className="flex flex-col gap-[10px] rounded-[11px] border border-divider bg-canvas px-[14px] py-3"
    >
      <p className="text-[11px] font-bold tracking-[0.03em] text-subtle uppercase">
        {t('land.wizard.leasePanel')}
      </p>
      {/* Two columns on every width, like the prototype (P:5430). */}
      <div className="grid grid-cols-2 gap-[10px]">
        {seesMoney && (
          <SmallField label={t('land.wizard.leaseFee')} error={fieldError(errors.leaseFee)}>
            {(id) => (
              <Input
                id={id}
                {...form.register('leaseFee')}
                aria-invalid={Boolean(errors.leaseFee)}
                inputMode="decimal"
                placeholder={t('land.wizard.leaseFeePlaceholder')}
                className={PANEL_INPUT}
              />
            )}
          </SmallField>
        )}
        <SmallField label={t('land.wizard.leaseArea')} error={fieldError(errors.leaseArea)}>
          {(id) => (
            <Input
              id={id}
              {...form.register('leaseArea')}
              aria-invalid={Boolean(errors.leaseArea)}
              inputMode="decimal"
              placeholder={t('land.wizard.leaseAreaPlaceholder')}
              className={PANEL_INPUT}
            />
          )}
        </SmallField>
        {seesMoney && (
          <SmallField label={t('land.wizard.leasePay')}>
            {(id) => (
              <Select id={id} {...form.register('leasePay')} className={`${PANEL_INPUT} px-2`}>
                <option value="ANNUAL">{t('land.tenure.pay.ANNUAL')}</option>
                <option value="QUARTERLY">{t('land.tenure.pay.QUARTERLY')}</option>
              </Select>
            )}
          </SmallField>
        )}
        <SmallField label={t('land.wizard.leaseStart')}>
          {(id) => (
            <Input
              id={id}
              {...form.register('leaseStart', { deps: ['leaseEnd'] })}
              type="date"
              className={`${PANEL_INPUT} h-9 py-0`}
            />
          )}
        </SmallField>
        <SmallField label={t('land.wizard.leaseEnd')}>
          {(id) => (
            <Input
              id={id}
              {...form.register('leaseEnd')}
              aria-invalid={Boolean(errors.leaseEnd)}
              type="date"
              className={`${PANEL_INPUT} h-9 py-0`}
            />
          )}
        </SmallField>
        {/* App-only field after the prototype's five (I-51, owner OQ-5 a). */}
        <SmallField label={t('land.wizard.contractNo')} error={fieldError(errors.contractNo)}>
          {(id) => (
            <Input
              id={id}
              {...form.register('contractNo')}
              maxLength={TEXT_MAX}
              className={PANEL_INPUT}
            />
          )}
        </SmallField>
      </div>
      {dateError && (
        <div className="flex items-center gap-[7px]">
          <CircleAlert aria-hidden className="size-[13px] shrink-0 text-danger" />
          <span role="alert" className="text-badge font-semibold text-danger">
            {dateError}
          </span>
        </div>
      )}
    </section>
  );
}
