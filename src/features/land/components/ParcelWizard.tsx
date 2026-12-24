import { zodResolver } from '@hookform/resolvers/zod';
import type { ParseKeys } from 'i18next';
import { ArrowLeft } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { accessOf, allowsToggle, useCurrentUser } from '@/features/auth';
import {
  termVars,
  useFarmSettingsQuery,
  useSelectedFarm,
  useTerm,
  useWriteErrorText,
} from '@/features/farm-scope';
import { isApiError } from '@/shared/api';
import { isFreshAnswer, useDebouncedBody } from '@/shared/hooks/useDebouncedBody';
import { useChanged } from '@/shared/lib/useChanged';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, Callout, DialogClose, Drawer, ErrorState, toast } from '@/shared/ui';
import { useParcelPreviewQuery, useProductsQuery } from '../api/useLandQueries';
import { useParcelLabel } from '../hooks/useParcelLabel';
import { useSaveParcel } from '../hooks/useSaveParcel';
import {
  NEW_TRELLIS,
  isTrellisInputValid,
  keptGroups,
  withoutGroup,
  toFormValues,
  toPreviewRequest,
  type TrellisInput,
} from '../parcelFields';
import { parcelFormSchema, parcelImpactSchema } from '../schemas';
import type { Parcel, ParcelFormValues, ParcelImpact, ParcelPreview, ParcelTenure } from '../types';
import { WIZARD_STEPS, isStepValid, wizardErrorOf } from '../wizardErrors';
import { StepPlace } from './wizard/StepPlace';
import { StepRows } from './wizard/StepRows';
import { StepMaterial } from './wizard/StepMaterial';
import { StepSections } from './wizard/StepSections';
import { ImpactDialog } from './wizard/ImpactDialog';
import { WizardStepper } from './wizard/WizardStepper';

type ParcelWizardProps = {
  farmId: string;
  /** null = create a new parcel. */
  parcel: Parcel | null;
  /** Current tenure card of the parcel; null when creating. */
  tenure: ParcelTenure | null;
  onClose: () => void;
  onSaved: (parcel: Parcel) => void;
  /**
   * The sort name of a planting of this kvartal by its id, from the plantings module (the page layer): the backend's 423
   * names the plantings by id only (BW8e3). Unknown: «—».
   */
  plantingName?: ((plantingId: string) => string | undefined) | undefined;
};

const LAST_STEP = WIZARD_STEPS.length - 1;
/** Prototype drawer input lock (P:14786): a fast second click on the primary does nothing. */
const CLICK_LOCK_MS = 400;

const TENURE_FIELDS = [
  'tenure',
  'ownerPartyId',
  'leaseFee',
  'leaseArea',
  'leasePay',
  'contractNo',
  'leaseStart',
  'leaseEnd',
] as const;

/**
 * The backend's live checks for a step (P:13060): R-29 on the rows, the section sum, the material intervals. Without a
 * preview no step after the first goes on.
 */
function backendAllows(step: number, preview: ParcelPreview | undefined, isEdit: boolean) {
  if (step === 0) return true;
  if (!preview) return false;
  if (step === 1) return !preview.groups.some((group) => group.isTooShort);
  if (step === 2) return preview.sections.isValid;
  return isEdit || preview.trellis?.isValid === true;
}

/** Kvartal wizard (LAND_SPEC 3.1): steps Yer (with tenure) → Cərgələr → Seksiya → Material in the right-side drawer. */
export function ParcelWizard({
  farmId,
  parcel,
  tenure,
  onClose,
  onSaved,
  plantingName,
}: ParcelWizardProps) {
  const { t } = useTranslation();
  const terms = useTerm();
  const { level2, level3 } = terms;
  const { farms } = useSelectedFarm();
  const settings = useFarmSettingsQuery(farmId);
  const parcelLabel = useParcelLabel();
  const [step, setStep] = useState(0);
  const [stepError, setStepError] = useState<ParseKeys | null>(null);
  const [trellis, setTrellis] = useState<TrellisInput>(NEW_TRELLIS);
  const [impact, setImpact] = useState<{ details: ParcelImpact; values: ParcelFormValues } | null>(
    null,
  );
  const lockedUntil = useRef(0);
  const isEdit = parcel !== null;
  const defaultStartPoint = t('land.wizard.defaultStartPoint');
  const form = useForm<ParcelFormValues>({
    resolver: zodResolver(parcelFormSchema),
    // Messages show while typing; the primary button stays grey until the step holds (P:16662).
    mode: 'onChange',
    defaultValues: toFormValues(parcel, tenure, {
      farmId,
      rowSpacingCm: settings.data?.defaultRowSpacingCm,
      startPoint: settings.data?.defaultStartPoint ?? defaultStartPoint,
    }),
  });
  const values = useWatch({ control: form.control }) as ParcelFormValues;
  const formFarmId = values.farmId;
  const seesMoney = allowsToggle(accessOf(useCurrentUser(), formFarmId), 'finance.SEE_MONEY');
  const saving = useSaveParcel(formFarmId, parcel, tenure, seesMoney);
  const writeErrorText = useWriteErrorText();
  const products = useProductsQuery(formFarmId);
  const productName = products.data?.find((product) => product.id === values.productId)?.name;

  // Registry defaults that arrive after the drawer opened still fill untouched fields (AN-23).
  const { defaultRowSpacingCm, defaultStartPoint: settingsStartPoint } = settings.data ?? {};
  useEffect(() => {
    if (isEdit) return;
    if (defaultRowSpacingCm && !form.getFieldState('rowSpacing').isDirty) {
      form.setValue('rowSpacing', String(defaultRowSpacingCm / 100).replace('.', ','));
    }
    if (settingsStartPoint && !form.getFieldState('startPoint').isDirty) {
      form.setValue('startPoint', settingsStartPoint);
    }
  }, [isEdit, defaultRowSpacingCm, settingsStartPoint, form]);

  const previewBody =
    values.productId === ''
      ? null
      : toPreviewRequest(values, parcel?.id ?? null, isEdit ? null : trellis);
  const { debounced, isCurrent } = useDebouncedBody(previewBody);
  const previewQuery = useParcelPreviewQuery(debounced);
  const isFresh = isFreshAnswer(previewQuery, isCurrent);
  const preview = previewQuery.data;
  const isPreviewFailed = isCurrent && previewQuery.isError && !previewQuery.isFetching;
  const canGoOn =
    isStepValid(values, step) &&
    (isEdit || step !== LAST_STEP || isTrellisInputValid(trellis, keptGroups(values.rowGroups))) &&
    backendAllows(step, isFresh ? preview : undefined, isEdit);

  const takeClick = () => {
    if (Date.now() < lockedUntil.current) return false;
    lockedUntil.current = Date.now() + CLICK_LOCK_MS;
    return true;
  };

  const goTo = (next: number) => {
    setStepError(null);
    setStep(next);
  };

  const handleError = (error: unknown) => {
    const target = wizardErrorOf(error, form.getValues('hasSections'));
    if (target.kind === 'other') {
      toast.error(writeErrorText(error));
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

  const runSave = async (formValues: ParcelFormValues, applyImpact = false) => {
    setStepError(null);
    const result = await saving.save(
      formValues,
      // The live field state: `form.formState.dirtyFields` read here (never during render) was the last rendered copy,
      // so an edit of the lease terms alone (fee, dates) was not saved (found by BW8e2 E2-8).
      TENURE_FIELDS.some((field) => form.getFieldState(field).isDirty),
      isEdit ? null : trellis,
      applyImpact,
    );
    // No toast after a save: the prototype closes the drawer and shows the kvartal (P:13188). Only a step 4 material
    // the second write lost is said (owner Q526 a).
    if (result.ok) {
      setImpact(null);
      if (result.isMaterialLost) toast.error(t('land.wizard.trellisPartial', termVars(terms)));
      onSaved(result.parcel);
      return;
    }
    // 423 R-19: the edit reaches plantings; the modal lists the clips to confirm or the blocks (Q525 a).
    const { error } = result;
    const details =
      isApiError(error) && error.code === 'LOCKED'
        ? parcelImpactSchema.safeParse(error.details)
        : null;
    if (details?.success) {
      setImpact({ details: details.data, values: formValues });
      return;
    }
    setImpact(null);
    handleError(result.error);
    // The parcel part is stored already; say so, so the user does not think nothing was saved.
    if (result.isPartial) setStepError('land.wizard.tenurePartial');
  };
  const submit = form.handleSubmit((formValues) => runSave(formValues));
  // One save at a time (the save and «Razıyam»): the 400 ms click lock alone let a second PATCH through on a busy
  // machine, where the validation before the request outlasts it (2026-11-09). Spinner and locked close meanwhile.
  const saveOnce = useInFlight();
  // A typed field or a step 4 material change asks first (owner Q717 a); the registry defaults that fill untouched
  // fields are start values (Q722 a), and a step change alone loses nothing.
  const isTrellisChanged = useChanged(trellis);

  const handlePrimary = () => {
    if (!canGoOn || !takeClick()) return;
    if (step < LAST_STEP) goTo(step + 1);
    else saveOnce.run(submit);
  };

  const stepNames = WIZARD_STEPS.map((name) => {
    if (name === 'sections') return level3;
    if (name === 'material' && isEdit) return t('land.wizard.steps.summary');
    return t(`land.wizard.steps.${name}`);
  });
  const position = isEdit ? parcel.position : (preview?.position ?? null);
  const label =
    position === null
      ? t('land.wizard.newShort', { term: level2.toLocaleLowerCase('az') })
      : parcelLabel({ position });
  const placeLabel = productName
    ? t('land.wizard.placeTitle', { product: productName, label })
    : label;
  const farmName = farms.find((farm) => farm.id === formFarmId)?.name ?? '';
  const isLast = step === LAST_STEP;
  return (
    <Drawer
      open
      onOpenChange={(open) => !open && onClose()}
      dirty={form.formState.isDirty || isTrellisChanged}
      busy={saveOnce.pending}
      // Prototype kvartal drawer min(80vw, 1150px) (P:8572).
      width="xl"
      title={
        isEdit
          ? t('land.wizard.editTitle', termVars(terms))
          : t('land.wizard.newTitle', { term: level2.toLocaleLowerCase('az') })
      }
      description={t('land.wizard.stepOf', {
        step: step + 1,
        total: WIZARD_STEPS.length,
        name: placeLabel,
        farm: farmName,
      })}
      footer={
        <>
          {step > 0 && (
            <Button
              variant="secondary"
              size="lg"
              // Prototype «Geri» pads 10px 16px (P:6133).
              className="me-auto gap-1.5 px-4"
              onClick={() => goTo(step - 1)}
              disabled={saveOnce.pending}
            >
              <ArrowLeft aria-hidden className="size-[15px]" />
              {t('land.wizard.back')}
            </Button>
          )}
          <DialogClose asChild>
            <Button variant="secondary" size="lg" disabled={saveOnce.pending}>
              {t('common.actions.cancel')}
            </Button>
          </DialogClose>
          {/* One handler for every step, behind the 400 ms lock, so a double click on «Növbəti» never saves (LND-02). */}
          <Button
            key={isLast ? 'submit' : 'next'}
            size="lg"
            disabled={!canGoOn}
            loading={saveOnce.pending}
            onClick={handlePrimary}
          >
            {!isLast
              ? t('land.wizard.next')
              : isEdit
                ? t('common.actions.save')
                : t('land.wizard.create', termVars(terms))}
          </Button>
        </>
      }
    >
      <WizardStepper steps={stepNames} current={step} />
      {/* Enter in a field neither moves nor saves (P:8393): the form never submits on its own. */}
      <form
        id="parcel-wizard"
        onSubmit={(event) => event.preventDefault()}
        // A «0» in a number field is selected on focus, so typing replaces it («01500», P:8395-8397).
        onFocus={(event) => {
          const input = event.target;
          if (
            input instanceof HTMLInputElement &&
            input.hasAttribute('inputmode') &&
            input.value === '0'
          ) {
            input.select();
          }
        }}
        noValidate
      >
        {stepError && (
          <div className="mb-[14px]">
            <Callout tone="danger">{t(stepError, termVars(terms))}</Callout>
          </div>
        )}
        {/* A step with a field error of its own says that one. */}
        {isPreviewFailed && isStepValid(values, step) && (
          <div className="mb-[14px]">
            <ErrorState error={previewQuery.error} onRetry={() => void previewQuery.refetch()} />
          </div>
        )}
        {step === 0 && (
          <StepPlace
            form={form}
            seesMoney={seesMoney}
            tenure={tenure}
            parcel={parcel}
            placeLabel={placeLabel}
            farmName={farmName}
            preview={preview}
          />
        )}
        {step === 1 && (
          <StepRows
            form={form}
            preview={preview}
            onRemoveGroup={(index) => setTrellis((current) => withoutGroup(current, index))}
          />
        )}
        {step === 2 && <StepSections form={form} preview={preview} />}
        {step === 3 && (
          <StepMaterial
            form={form}
            isEdit={isEdit}
            placeLabel={placeLabel}
            farmName={farmName}
            preview={preview}
            trellis={trellis}
            onTrellisChange={setTrellis}
          />
        )}
      </form>
      {impact && (
        <ImpactDialog
          impact={impact.details}
          isSaving={saveOnce.pending}
          onCancel={() => setImpact(null)}
          plantingName={(plantingId) => plantingName?.(plantingId) ?? '—'}
          onApply={() => saveOnce.run(() => runSave(impact.values, true))}
        />
      )}
    </Drawer>
  );
}
