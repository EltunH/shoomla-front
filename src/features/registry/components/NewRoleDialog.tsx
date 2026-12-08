import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isApiError } from '@/shared/api';
import { Field, Input, toast } from '@/shared/ui';
import { roleErrorText, useCreateRole } from '../api/rolesApi';
import { CatalogFormModal } from './CatalogFormModal';

const NAME_MIN = 2;
/** Owner Q589 a (OC7): matches backend `CreateCustomRoleRequestDTO.name` maxLength 60. */
const NAME_MAX = 60;
/** Prototype `_nrmNm` (P:7747, P:16591; owner Q589 a / BR-180): fold case, diacritics, ə/ı, letters and digits only. */
const foldRoleName = (value: string) =>
  value
    .toLowerCase()
    .replace(/ə/g, 'e')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
const SYSTEM_ROLE_KEYS = new Set(
  [
    'Sahib',
    'Owner',
    'Mühasib',
    'Accountant',
    'Menecer',
    'Manager',
    'Aqronom',
    'Agronomist',
    'Operator',
    'Operator (briqadir)',
    'Baxış',
    'Viewer',
  ].map(foldRoleName),
);

/**
 * «Yeni rol» (prototype form `sysrole` P:16344 on the catalogue frame P:4226-4264; group RE3, owner Q458 b): one field
 * «Rol adı *», open from two characters after trimming (P:16430). A name the organisation has is the backend's 422
 * `3.10.5-unique` (P:16591, `_nrmNm` P:7747; FX3a), shown under the field with the typed name; the form stays; the limit
 * and a Sahib without every farm are toasts (FX3a). The new role sees nothing
 * until the Sahib opens its modules (P:16592). Escape and an outside click close it, a typed name asks first (owner
 * Q717 a; was «keep the form», live L-6 N4). With a mouse the
 * field takes the focus; a touch screen opens no keyboard (owner Q96 b, as TaraTypeForm).
 */
export function NewRoleDialog({ withBase, onClose }: { withBase: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const create = useCreateRole();
  const [name, setName] = useState('');
  const [error, setError] = useState<string>();
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const submit = () => {
    const typed = name.trim();
    if (SYSTEM_ROLE_KEYS.has(foldRoleName(typed))) {
      setError(t('registry.roles.duplicate', { name: typed }));
      return;
    }
    return create.mutateAsync(
      { name: typed, withBase },
      {
        onSuccess: () => {
          toast.success(t('registry.roles.saved'));
          onClose();
        },
        onError: (failure) =>
          isApiError(failure) && failure.rule === '3.10.5-unique'
            ? setError(t('registry.roles.duplicate', { name: typed }))
            : toast.error(roleErrorText(failure, t)),
      },
    );
  };
  return (
    <CatalogFormModal
      title={t('registry.roles.add')}
      isEdit={false}
      canSave={name.trim().length >= NAME_MIN}
      onSubmit={submit}
      onClose={onClose}
      width="compact"
      dirty={name.trim() !== ''}
      createNote={false}
    >
      <Field label={t('registry.roles.nameLabel')} required error={error}>
        {(control) => (
          <Input
            {...control}
            // A mouse only: a touch screen opens no keyboard before the user taps the field (owner Q96 b).
            // oxlint-disable-next-line jsx-a11y/no-autofocus
            autoFocus={finePointer}
            value={name}
            maxLength={NAME_MAX}
            placeholder={t('registry.roles.namePlaceholder')}
            onChange={(event) => {
              setName(event.target.value);
              setError(undefined);
            }}
          />
        )}
      </Field>
    </CatalogFormModal>
  );
}
