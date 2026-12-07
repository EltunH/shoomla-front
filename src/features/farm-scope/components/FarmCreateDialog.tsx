import { Trees } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { errorMessageKey, isApiError } from '@/shared/api';
import { MODULE_PATHS } from '@/shared/config/routes';
import { looksAlike } from '@/shared/lib/nameKeys';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, Callout, DialogClose, Field, Input, Modal, toast } from '@/shared/ui';
import { useCreateFarmMutation } from '../api/farms';
import { useSelectedFarm } from '../hooks/useSelectedFarm';
import { useFarmScopeStore } from '../store/useFarmScopeStore';

const NAME_MIN = 2;

/**
 * «Yeni bağ» (P:6819-6837, P:8636-8646): the name (2 trimmed characters) and an optional region. A save selects the new
 * orchard and opens Bağlar & Torpaq on its empty state. The full farm limit (422 `R-51`, owner Q425 a) and the mock's
 * used name (AN-155, Q435 a) stay in the form; any other refusal (403 `FORBIDDEN_SCOPE`) is a toast. The licence counter is Phase SA (owner N1 a, Q427).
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
  // One retry key per open form (the dialog mounts per open): a save sent again gets the farm the first one created.
  const [clientUuid] = useState(() => crypto.randomUUID());
  const canSave = name.trim().length >= NAME_MIN;
  // The creator holds every orchard (`/me` farms): a name that only looks like one of them gets the amber note, no
  // block (owner Q451 b, Q435 a; the backend has no farm `?similarTo=`, AN-155).
  const { farms } = useSelectedFarm();
  const similar = farms
    .filter((farm) => looksAlike(farm.name, name))
    .map((farm) => `«${farm.name}»`);

  const save = () =>
    inFlight.run(() =>
      create.mutateAsync(
        // A blank region is left out (`location?`, BW8d5 D5-1).
        { clientUuid, name: name.trim(), ...(region.trim() ? { location: region.trim() } : {}) },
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
            } else if (isApiError(error) && error.code === 'VALIDATION' && error.field === 'name') {
              setNameError(t('shell.farmCreate.duplicate'));
            } else {
              toast.error(t(errorMessageKey(error)));
            }
          },
        },
      ),
    );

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
              placeholder={t('shell.farmCreate.regionPlaceholder')}
            />
          )}
        </Field>
        <p className="text-[11.5px] leading-normal text-subtle">{t('shell.farmCreate.note')}</p>
      </form>
    </Modal>
  );
}
