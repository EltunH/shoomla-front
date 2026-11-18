import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser, type Role } from '@/features/auth';
import { errorMessageKey, isApiError } from '@/shared/api';
import { formatDateTime } from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, Checkbox, Field, Input, Select, Textarea, toast } from '@/shared/ui';
import {
  useCreateUser,
  useUpdateUser,
  useUserAction,
  type UserAction,
  type UserRow,
} from '../api/usersApi';
import { CatalogFormModal } from './CatalogFormModal';

/** The role select (owner Q335 a, Q331 a): the prototype order, the two app roles it lacks after it, Sahib last. */
const ROLE_ORDER: readonly Role[] = [
  'OPERATOR',
  'AGRONOMIST',
  'VIEWER',
  'ACCOUNTANT',
  'MANAGER',
  'OWNER',
];
const NAME_MIN = 2;
const NAME_MAX = 120;
/** A real e-mail shape (owner Q332 a): a pure input check; the backend's format and uniqueness decide. */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

type FieldErrors = { name?: string; email?: string };

/**
 * «Yeni istifadəçi» / «Redaktə — istifadəçi» (P:16343, P:16331-16332, P:16478-16480, P:16585-16590) on the catalogue
 * form frame. The backend's rules: name, e-mail (create only, not in the PATCH, 3.02-users.md:64), one of the six
 * roles with none preselected (Q331 a, 04-rollar-rbac.md:197), «Bütün bağlar» xor ≥ 1 orchard (Q325 a, :93). A real
 * e-mail format; a taken e-mail answers a generic text that names no account (:91); a taken name is a field error
 * (Q332 a, AN-263). The edit carries the account actions of the backend flow (Q323 b, :123): reset link, unlock,
 * resend invite. No delete (:80).
 */
export function UserFormDialog({ row, onClose }: { row: UserRow | null; onClose: () => void }) {
  const { t } = useTranslation();
  const { farms } = useCurrentUser();
  const create = useCreateUser();
  const update = useUpdateUser();
  const [name, setName] = useState(row?.name ?? '');
  const [email, setEmail] = useState(row?.email ?? '');
  const [role, setRole] = useState<Role | ''>(row?.role ?? '');
  // The prototype's scope select starts at «Bütün bağlar» (P:16332).
  const [allFarms, setAllFarms] = useState(row?.allFarms ?? true);
  const [farmIds, setFarmIds] = useState<string[]>(
    row && !row.allFarms ? row.farms.map((farm) => farm.id) : [],
  );
  const [note, setNote] = useState(row?.note ?? '');
  const [errors, setErrors] = useState<FieldErrors>({});
  const canSave =
    name.trim().length >= NAME_MIN &&
    (row !== null || email.trim().length >= 2) &&
    role !== '' &&
    (allFarms || farmIds.length > 0);

  const handleError = (error: unknown) => {
    const rule = isApiError(error) ? error.rule : undefined;
    if (rule === '3.2.5-email') setErrors({ email: t('registry.users.form.emailTaken') });
    else if (rule === '3.2.5-email-format')
      setErrors({ email: t('registry.users.form.emailError') });
    else if (rule === '3.2.5-name') setErrors({ name: t('registry.users.form.nameTaken') });
    else toast.error(t(errorMessageKey(error)));
  };

  const submit = () => {
    if (role === '') return undefined;
    const fields = {
      name: name.trim(),
      role,
      allFarms,
      farmIds: allFarms ? [] : farms.map((farm) => farm.id).filter((id) => farmIds.includes(id)),
      note: note.trim() || null,
    };
    if (row) {
      return update.mutateAsync(
        { id: row.id, body: { ...fields, updatedAt: row.updatedAt } },
        {
          onSuccess: (saved) => {
            toast.success(t('registry.toast.updated', { name: saved.name }));
            onClose();
          },
          onError: handleError,
        },
      );
    }
    const login = email.trim().toLowerCase();
    if (!EMAIL.test(login)) {
      setErrors({ email: t('registry.users.form.emailError') });
      return undefined;
    }
    return create.mutateAsync(
      { ...fields, email: login },
      {
        onSuccess: (saved) => {
          toast.success(
            t('registry.users.toast.created', { name: saved.name, email: saved.email }),
          );
          onClose();
        },
        onError: handleError,
      },
    );
  };

  return (
    <CatalogFormModal
      title={t(row ? 'registry.users.form.editTitle' : 'registry.users.form.newTitle')}
      isEdit={row !== null}
      canSave={canSave}
      onSubmit={submit}
      onClose={onClose}
    >
      <Field label={t('registry.users.form.name')} required error={errors.name}>
        {(control) => (
          <Input
            {...control}
            value={name}
            maxLength={NAME_MAX}
            placeholder={t('registry.users.form.namePlaceholder')}
            onChange={(event) => {
              setName(event.target.value);
              setErrors((current) => ({ ...current, name: undefined }));
            }}
          />
        )}
      </Field>
      <Field label={t('registry.users.form.email')} required error={errors.email}>
        {(control) => (
          <Input
            {...control}
            type="email"
            value={email}
            readOnly={row !== null}
            placeholder={t('registry.users.form.emailPlaceholder')}
            onChange={(event) => {
              setEmail(event.target.value);
              setErrors((current) => ({ ...current, email: undefined }));
            }}
          />
        )}
      </Field>
      <Field label={t('registry.users.form.role')} required>
        {(control) => (
          <Select
            {...control}
            value={role}
            onChange={(event) => setRole(event.target.value as Role | '')}
          >
            <option value="">{t('registry.users.form.rolePick')}</option>
            {ROLE_ORDER.map((item) => (
              <option key={item} value={item}>
                {t(`shell.roles.${item}`)}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-[6px] text-label font-semibold text-ink-2">
          {t('registry.users.form.scope')} <span className="text-danger">*</span>
        </legend>
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          <Checkbox
            label={t('registry.users.allFarms')}
            checked={allFarms}
            onChange={(event) => setAllFarms(event.target.checked)}
          />
          {!allFarms &&
            farms.map((farm) => (
              <Checkbox
                key={farm.id}
                label={farm.name}
                checked={farmIds.includes(farm.id)}
                onChange={(event) =>
                  setFarmIds((current) =>
                    event.target.checked
                      ? [...current, farm.id]
                      : current.filter((id) => id !== farm.id),
                  )
                }
              />
            ))}
        </div>
      </fieldset>
      <Field label={t('registry.users.form.note')} showOptional>
        {(control) => (
          <Textarea
            {...control}
            rows={3}
            value={note}
            placeholder={t('registry.users.form.notePlaceholder')}
            onChange={(event) => setNote(event.target.value)}
          />
        )}
      </Field>
      {row && <AccountActions row={row} />}
    </CatalogFormModal>
  );
}

/**
 * The backend's account actions in the edit (3.02-users.md:67-69, :123; owner Q323 b): a reset link for a usable
 * account, unlock for a locked one (with the time it ends), the invite again for a pending one. Each one request at a
 * time.
 */
function AccountActions({ row }: { row: UserRow }) {
  const { t } = useTranslation();
  const action = useUserAction();
  const inFlight = useInFlight();
  const run = (name: UserAction, done: string) =>
    inFlight.run(() =>
      action.mutateAsync(
        { id: row.id, action: name },
        {
          onSuccess: () => toast.success(done),
          onError: (error) => toast.error(t(errorMessageKey(error))),
        },
      ),
    );
  const buttons: { name: UserAction; label: string; done: string }[] = [];
  if (row.status === 'LOCKED') {
    buttons.push({
      name: 'unlock',
      label: t('registry.users.form.unlock'),
      done: t('registry.users.toast.unlocked', { name: row.name }),
    });
  }
  if (row.status === 'ACTIVE' || row.status === 'LOCKED') {
    buttons.push({
      name: 'reset-password',
      label: t('registry.users.form.reset'),
      done: t('registry.users.toast.resetSent', { email: row.email }),
    });
  }
  if (row.status === 'INVITED') {
    buttons.push({
      name: 'resend-invite',
      label: t('registry.users.form.resend'),
      done: t('registry.users.toast.inviteSent', { email: row.email }),
    });
  }
  if (buttons.length === 0) return null;
  return (
    <div className="flex flex-col gap-2">
      {row.status === 'LOCKED' && row.lockedUntil && (
        <p className="text-badge text-warning">
          {t('registry.users.form.lockedUntil', { time: formatDateTime(row.lockedUntil) })}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {buttons.map((button) => (
          <Button
            key={button.name}
            variant="secondary"
            size="sm"
            loading={inFlight.pending && action.variables?.action === button.name}
            disabled={inFlight.pending}
            onClick={() => run(button.name, button.done)}
          >
            {button.label}
          </Button>
        ))}
      </div>
    </div>
  );
}
