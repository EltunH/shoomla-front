import { Trees } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { errorMessageKey, isApiError } from '@/shared/api';
import { MODULE_PATHS } from '@/shared/config/routes';
import { useRetryKey } from '@/shared/hooks/useRetryKey';
import { looksAlike } from '@/shared/lib/nameKeys';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, Callout, DialogClose, Field, Input, Modal, toast } from '@/shared/ui';
import { useCreateFarmMutation } from '../api/farms';
import { useSelectedFarm } from '../hooks/useSelectedFarm';
import { useFarmScopeStore } from '../store/useFarmScopeStore';

const NAME_MIN = 2;
const TEXT_MAX = 200; // backend limit of the name and the place

/**
 * «Yeni bağ» (P:6819-6837, P:8636-8646): the name (2 trimmed characters) and an optional region. A save selects the new
 * orchard and opens Bağlar & Torpaq on its empty state. The full farm limit (422 `R-51`, owner Q425 a) and a used
 * name (owner Q435 a; 422 `3.10.5-unique`, a rule the backend does not have yet: request R-4 of slice B1) stay in the form; any other refusal (403 `FORBIDDEN_SCOPE`) is a toast. The licence counter is Phase SA (owner N1 a, Q427).
 */
export function FarmCreateDialog({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const select = useFarmScopeStore((state) => state.select);
  const create = useCreateFarmMutation();
  const inFlight = useInFlight();
  const [name, setName] = useState('');
  const [region, setRegion] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [limitError, setLimitError] = useState(false);
  // A save sent again gets the farm the first one created.
  const retryKey = useRetryKey();
  const canSave = name.trim().length >= NAME_MIN;
  // The creator holds every orchard (`/me` farms): a name that only looks like one of them gets the amber note, no
  // block (owner Q451 b, Q435 a; the backend has no farm `?similarTo=`, AN-155).
  const { farms } = useSelectedFarm();
  const similar = farms
    .filter((farm) => looksAlike(farm.name, name))
    .map((farm) => `«${farm.name}»`);

  const save = () => {
    // A blank region is left out (`location?`, BW8d5 D5-1).
    const body = { name: name.trim(), ...(region.trim() ? { location: region.trim() } : {}) };
    inFlight.run(() =>
      create.mutateAsync(
        { clientUuid: retryKey(body), ...body },
        {
          onSuccess: (farm) => {
            select(farm.id);
            void navigate(MODULE_PATHS.orchards);
            toast.success(t('shell.farmCreate.saved'));
            onClose();
          },
          onError: (error) => {
            if (isApiError(error) && error.code === 'VALIDATION' && error.rule === 'R-51') {
              setLimitError(true);
            } else if (isApiError(error) && error.rule === '3.10.5-unique') {
              setNameError(t('shell.farmCreate.duplicate'));
            } else {
              toast.error(t(errorMessageKey(error)));
            }
          },
        },
      ),
    );
  };

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      // A typed name or region asks before it closes (owner Q717 a).
      dirty={name.trim() !== '' || region.trim() !== ''}
      busy={inFlight.pending}
      variant="confirm"
      grows
      title={t('shell.farmCreate.title')}
      icon={
        <span className="flex size-[38px] flex-none items-center justify-center rounded-[10px] bg-brand-50">
          <Trees aria-hidden className="size-[18px] text-brand-600" />
        </span>
      }
      footer={
        <>
          <DialogClose asChild>
            <Button variant="secondary" size="lg" disabled={inFlight.pending}>
              {t('shell.farmCreate.cancel')}
            </Button>
          </DialogClose>
          <Button
            type="submit"
            form="farm-create-form"
            size="lg"
            disabled={!canSave}
            loading={inFlight.pending}
          >
            {t('shell.farmCreate.save')}
          </Button>
        </>
      }
    >
      <form
        id="farm-create-form"
        noValidate
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (canSave) save();
        }}
      >
        {limitError && <Callout tone="danger">{t('shell.farmCreate.limit')}</Callout>}
        <Field label={t('shell.farmCreate.name')} error={nameError ?? undefined}>
          {(control) => (
            <Input
              {...control}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setNameError(null);
                setLimitError(false);
              }}
              maxLength={TEXT_MAX}
              placeholder={t('shell.farmCreate.namePlaceholder')}
            />
          )}
        </Field>
        {similar.length > 0 && (
          <p role="status" className="-mt-1 text-[11.5px] leading-[1.5] text-warning-strong">
            {t('registry.catalog.similarName', { names: similar.join(', ') })}
          </p>
        )}
        <Field label={t('shell.farmCreate.region')} showOptional>
          {(control) => (
            <Input
              {...control}
              value={region}
              onChange={(event) => setRegion(event.target.value)}
              maxLength={TEXT_MAX}
              placeholder={t('shell.farmCreate.regionPlaceholder')}
            />
          )}
        </Field>
      </form>
    </Modal>
  );
}
