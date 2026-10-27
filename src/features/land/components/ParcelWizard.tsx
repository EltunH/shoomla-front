import { zodResolver } from '@hookform/resolvers/zod';
import type { ParseKeys } from 'i18next';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useSelectedFarm, useTerm } from '@/features/farm-scope';
import { errorMessageKey } from '@/shared/api';
import { Button, Callout, Drawer, toast } from '@/shared/ui';
import { useParcelLabel } from '../hooks/useParcelLabel';
import { useSaveParcel } from '../hooks/useSaveParcel';
import { toFormValues } from '../parcelFields';
import { parcelFormSchema } from '../schemas';
import type { Parcel, ParcelFormValues, ParcelTenure } from '../types';
import { STEP_FIELDS, WIZARD_STEPS, wizardErrorOf } from '../wizardErrors';
import { StepPlace } from './wizard/StepPlace';
import { StepRows } from './wizard/StepRows';
import { StepMaterial } from './wizard/StepMaterial';
import { StepSections } from './wizard/StepSections';
import { WizardStepper } from './wizard/WizardStepper';

type ParcelWizardProps = {
  farmId: string;
  /** null = create a new parcel. */
  parcel: Parcel | null;
  /** Current tenure card of the parcel; null when creating. */
  tenure: ParcelTenure | null;
  onClose: () => void;
  onSaved: (parcel: Parcel) => void;
};

const LAST_STEP = WIZARD_STEPS.length - 1;

const TENURE_FIELDS = [
  'tenure',
  'ownerPartyId',
  'leaseFee',
  'leasePay',
  'contractNo',
  'leaseStart',
  'leaseEnd',
] as const;

/** Kvartal wizard (LAND_SPEC 3.1): steps Yer (with tenure) → Cərgələr → Bölgü in the right-side drawer. */
export function ParcelWizard({ farmId, parcel, tenure, onClose, onSaved }: ParcelWizardProps) {
  const { t } = useTranslation();
  const { level2, level3 } = useTerm();
  const { farm } = useSelectedFarm();
  const parcelLabel = useParcelLabel();
  const [step, setStep] = useState(0);
  const [stepError, setStepError] = useState<ParseKeys | null>(null);
  const saving = useSaveParcel(farmId, parcel, tenure);
  const form = useForm<ParcelFormValues>({
    resolver: zodResolver(parcelFormSchema),
    defaultValues: toFormValues(parcel, tenure, t('land.wizard.defaultStartPoint')),
  });

  const goTo = (next: number) => {
    setStepError(null);
    setStep(next);
  };

  const handleNext = async () => {
    if (await form.trigger([...(STEP_FIELDS[step] ?? [])])) goTo(step + 1);
  };

  const handleSaved = (saved: Parcel) => {
    const label = parcelLabel(saved);
    toast.success(parcel ? t('land.wizard.updated') : t('land.wizard.created', { label }));
    onSaved(saved);
  };

  const handleError = (error: unknown) => {
    const target = wizardErrorOf(error);
    if (target.kind === 'other') {
      toast.error(t(errorMessageKey(error)));
      return;
    }
    setStep(target.step);
    if (target.kind === 'step') {
      setStepError(target.messageKey);
      return;
    }
    const message = target.messageKey ? t(target.messageKey) : target.message;
    form.setError(target.field, { message: message ?? '' });
  };

  const submit = form.handleSubmit(async (values) => {
    setStepError(null);
    const { dirtyFields } = form.formState;
    const result = await saving.save(
      values,
      TENURE_FIELDS.some((field) => dirtyFields[field]),
    );
    if (result.ok) {
      handleSaved(result.parcel);
      return;
    }
    handleError(result.error);
    // The parcel part is stored already; say so, so the user does not think nothing was saved.
    if (result.isPartial) setStepError('land.wizard.tenurePartial');
  });

  const stepNames = WIZARD_STEPS.map((name) => {
    if (name === 'sections') return level3;
    if (name === 'material' && parcel) return t('land.wizard.steps.summary');
    return t(`land.wizard.steps.${name}`);
  });
  const isLast = step === LAST_STEP;
  return (
    <Drawer
      open
      onOpenChange={(open) => !open && onClose()}
      title={
        parcel
          ? t('land.wizard.editTitle', { label: parcelLabel(parcel) })
          : t('land.wizard.newTitle', { term: level2.toLocaleLowerCase('az') })
      }
      description={t('land.wizard.stepOf', {
        step: step + 1,
        total: WIZARD_STEPS.length,
        name: parcel
          ? parcelLabel(parcel)
          : t('land.wizard.newShort', { term: level2.toLocaleLowerCase('az') }),
        farm: farm?.name ?? '',
      })}
      footer={
        <>
          {step > 0 && (
            <Button
              variant="secondary"
              size="lg"
              className="mr-auto"
              onClick={() => goTo(step - 1)}
            >
              {t('land.wizard.back')}
            </Button>
          )}
          <Button variant="secondary" size="lg" onClick={onClose}>
            {t('common.actions.cancel')}
          </Button>
          {isLast ? (
            <Button
              type="submit"
              form="parcel-wizard"
              size="lg"
              disabled={saving.isPending}
              aria-busy={saving.isPending}
            >
              {parcel ? t('common.actions.save') : t('land.wizard.create', { term: level2 })}
            </Button>
          ) : (
            <Button size="lg" onClick={() => void handleNext()}>
              {t('land.wizard.next')}
            </Button>
          )}
        </>
      }
    >
      <WizardStepper steps={stepNames} current={step} />
      <form id="parcel-wizard" onSubmit={(event) => void submit(event)} noValidate>
        {stepError && (
          <div className="mb-[14px]">
            <Callout tone="danger">{t(stepError)}</Callout>
          </div>
        )}
        {step === 0 && <StepPlace form={form} farmId={farmId} isEdit={parcel !== null} />}
        {step === 1 && <StepRows form={form} />}
        {step === 2 && <StepSections form={form} />}
        {step === 3 && <StepMaterial form={form} />}
      </form>
    </Drawer>
  );
}
