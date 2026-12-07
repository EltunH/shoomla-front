import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch, type UseFormSetError } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { errorMessageKey, isApiError } from '@/shared/api';
import { useFieldError } from '@/shared/i18n';
import { useInFlight } from '@/shared/lib/useInFlight';
import {
  Button,
  Callout,
  DialogClose,
  Field,
  Input,
  Modal,
  Select,
  Textarea,
  toast,
} from '@/shared/ui';
import { useClientUuid } from '../api/catalogApi';
import { useCreatePartyMutation, useUpdatePartyMutation } from '../api/usePartyMutations';
import { toFormValues, toPartyFields } from '../partyFields';
import { NAME_MAX, NAME_MIN, PHONE_DROP, PHONE_MAX, partyFormSchema } from '../schemas';
import type { Party, PartyFormValues, PartyType } from '../types';
import { partyHolderOf } from '../uniqueClash';
import { useSimilarNames } from '../api/useSimilarNames';
import { SimilarNameNote } from './SimilarNameNote';

type PartyFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  type: PartyType;
  farmId: string;
  /** null = create a new party. */
  party: Party | null;
  canDelete: boolean;
  onDelete: (party: Party) => void;
  /**
   * Another module's picker takes the saved party (purchase drawer «+ Yeni təchizatçı», P:16323), or the existing one
   * of a same-type duplicate (P:16527, P:16529; owner Q422 a).
   */
  onSaved?: (party: Pick<Party, 'id' | 'name'>) => void;
};

const FORM_FIELDS = new Set<string>(Object.keys(partyFormSchema.shape));

function isFormField(field: string | undefined): field is keyof PartyFormValues {
  return field !== undefined && FORM_FIELDS.has(field);
}

/**
 * Puts a backend validation error on its field; returns false when it belongs to no field. A 422 `3.10.5-unique` with
 * no holder in `details` (the backend's answer until BR-26) names the typed name.
 */
function applyServerError(
  error: unknown,
  setError: UseFormSetError<PartyFormValues>,
  duplicateText: string,
) {
  if (!isApiError(error) || error.code !== 'VALIDATION') return false;
  if (error.rule === '3.10.5-unique') {
    setError('name', { message: duplicateText });
    return true;
  }
  if (!isFormField(error.field)) return false;
  setError(error.field, { message: error.message });
  return true;
}

/** Create/edit form (prototype catAdd modal, REGISTRY_SPEC.md 2.7); a centred card on every width (Modal). */
export function PartyFormDialog({
  open,
  onOpenChange,
  type,
  farmId,
  party,
  canDelete,
  onDelete,
  onSaved,
}: PartyFormDialogProps) {
  const { t } = useTranslation();
  const fieldError = useFieldError();
  const create = useCreatePartyMutation(farmId);
  const update = useUpdatePartyMutation(farmId);
  // One retry key per open form: a save sent again after a lost answer returns the row it made (openapi, BW8b B1-2).
  const uuid = useClientUuid();
  const inFlight = useInFlight();
  const form = useForm<PartyFormValues>({
    resolver: zodResolver(partyFormSchema),
    values: toFormValues(party),
  });
  const { errors } = form.formState;
  const phone = form.register('phone');
  // Grey and inert until the trimmed name has 2 characters, on create and edit (P:16430).
  const nameValue = useWatch({ control: form.control, name: 'name' });
  const hasName = nameValue.trim().length >= NAME_MIN;
  const similar = useSimilarNames('/parties', farmId, nameValue, party?.id);
  const showOptional = true;
  const typeLower = (of: PartyType) => t(`registry.form.typeLower.${of}`);

  const handleSuccess = (saved: Party) => {
    uuid.done();
    toast.success(
      t(party ? 'registry.toast.updated' : 'registry.toast.created', { name: saved.name }),
    );
    onSaved?.(saved);
    onOpenChange(false);
  };
  const handleError = (error: unknown) => {
    const existing = partyHolderOf(error);
    if (existing) {
      // The prototype's answers (owner Q422 a): the form stays open on a clash or a rename (P:16447-16472, P:16525).
      if (party) {
        toast.error(
          existing.type === type
            ? t('registry.form.renameDuplicate', { name: existing.name })
            : t('registry.form.renameClash', {
                name: existing.name,
                type: typeLower(existing.type),
              }),
        );
      } else if (existing.type === type && !existing.active) {
        // A switched-off party is not offered for new records: named, nothing picked, the form stays (owner Q505 a).
        toast.error(t('registry.form.switchedOff', { name: existing.name }));
      } else if (existing.type === type) {
        // Nothing written: the existing party is the answer and lands in the caller's picker (P:16526-16531).
        toast.success(
          t('registry.form.duplicateSelected', { name: existing.name, type: typeLower(type) }),
        );
        onSaved?.(existing);
        onOpenChange(false);
      } else {
        toast.error(
          t('registry.form.clash', {
            name: existing.name,
            type: typeLower(existing.type),
            typed: form.getValues('name').trim(),
            // The example names the form's own type (Q422 a; the prototype always writes «(torpaq)»).
            own: typeLower(type),
          }),
        );
      }
      return;
    }
    const typed = form.getValues('name').trim();
    if (!applyServerError(error, form.setError, t('registry.form.nameTaken', { name: typed }))) {
      toast.error(t(errorMessageKey(error)));
    }
  };

  // One request at a time (owner rule 2026-11-09): the guard is taken at the submit, before the async validation,
  // and held until the request settles.
  const submit = form.handleSubmit((values) => {
    const fields = toPartyFields(values, type);
    const callbacks = { onSuccess: handleSuccess, onError: handleError };
    if (party) {
      return update.mutateAsync(
        { id: party.id, body: { ...fields, farmId: party.farmId, updatedAt: party.updatedAt } },
        callbacks,
      );
    }
    return create.mutateAsync({ ...fields, clientUuid: uuid.take(), farmId, type }, callbacks);
  });

  const title = party ? t(`registry.form.editTitle.${type}`) : t(`registry.form.newTitle.${type}`);

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      dirty={form.formState.isDirty}
      busy={inFlight.pending}
      width="wide"
      title={title}
      footer={
        <>
          <Button
            type="submit"
            form="party-form"
            size="lg"
            // Grey and inert until the name is filled in, like the prototype's save button.
            disabled={!hasName}
            loading={inFlight.pending}
          >
            {t(party ? 'common.actions.save' : 'common.actions.add')}
          </Button>
          <DialogClose asChild>
            <Button variant="secondary" size="lg" disabled={inFlight.pending}>
              {t('common.actions.cancel')}
            </Button>
          </DialogClose>
          {party && canDelete && (
            <Button
              variant="dangerOutline"
              className="ms-auto px-[14px] py-[10px]"
              onClick={() => onDelete(party)}
              disabled={inFlight.pending}
            >
              {t('common.actions.delete')}
            </Button>
          )}
        </>
      }
    >
      <form
        id="party-form"
        onSubmit={(event) => {
          event.preventDefault();
          inFlight.run(submit);
        }}
        noValidate
        className="flex flex-col gap-[14px]"
      >
        <Field label={t('registry.form.name')} required error={fieldError(errors.name)}>
          {(control) => (
            <>
              <Input
                {...control}
                {...form.register('name')}
                maxLength={NAME_MAX}
                placeholder={t(`registry.form.namePlaceholder.${type}`)}
              />
              <SimilarNameNote names={similar} />
            </>
          )}
        </Field>
        {type === 'CUSTOMER' && (
          <Field label={t('registry.form.legalForm')} showOptional={showOptional}>
            {(control) => (
              <Select {...control} {...form.register('legalForm')}>
                <option value="">{t('registry.legalForm.none')}</option>
                <option value="INDIVIDUAL">{t('registry.legalForm.INDIVIDUAL')}</option>
                <option value="LEGAL">{t('registry.legalForm.LEGAL')}</option>
              </Select>
            )}
          </Field>
        )}
        {type === 'SUPPLIER' && (
          <Field
            label={t('registry.form.category')}
            showOptional={showOptional}
            error={fieldError(errors.category)}
          >
            {(control) => (
              <Input
                {...control}
                {...form.register('category')}
                placeholder={t('registry.form.categoryPlaceholder')}
              />
            )}
          </Field>
        )}
        <Field
          label={t('registry.form.phone')}
          showOptional={showOptional}
          error={fieldError(errors.phone)}
        >
          {(control) => (
            <Input
              {...control}
              {...phone}
              // Every other character is dropped while typing and on paste (P:16423).
              onChange={(event) => {
                event.target.value = event.target.value.replace(PHONE_DROP, '');
                void phone.onChange(event);
              }}
              type="tel"
              inputMode="tel"
              maxLength={PHONE_MAX}
              placeholder={t(`registry.form.phonePlaceholder.${type}`)}
            />
          )}
        </Field>
        <Field
          label={t('registry.form.address')}
          showOptional={showOptional}
          error={fieldError(errors.address)}
        >
          {(control) => (
            <Input
              {...control}
              {...form.register('address')}
              placeholder={t(`registry.form.addressPlaceholder.${type}`)}
            />
          )}
        </Field>
        <Field
          label={t('registry.form.taxId')}
          showOptional={showOptional}
          error={fieldError(errors.taxId)}
        >
          {(control) => (
            <Input
              {...control}
              {...form.register('taxId')}
              placeholder={t('registry.form.taxIdPlaceholder')}
            />
          )}
        </Field>
        <Field
          label={t('registry.form.note')}
          showOptional={showOptional}
          error={fieldError(errors.note)}
        >
          {(control) => (
            <Textarea
              {...control}
              {...form.register('note')}
              placeholder={t(`registry.form.notePlaceholder.${type}`)}
            />
          )}
        </Field>
        {party ? (
          <Callout tone="warning">{t('registry.form.editNote')}</Callout>
        ) : (
          <p className="text-badge text-subtle">{t('registry.form.createNote')}</p>
        )}
      </form>
    </Modal>
  );
}
