import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { errorMessageKey, isApiError } from '@/shared/api';
import { formatDateTime } from '@/shared/lib/format';
import { similarKey } from '@/shared/lib/nameKeys';
import { useChanged } from '@/shared/lib/useChanged';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, Checkbox, Field, Input, Select, Textarea, toast } from '@/shared/ui';
import { useCatalogListQuery } from '../api/catalogApi';
import { useCustomRolesQuery } from '../api/rolesApi';
import { staffSource } from '../api/staffApi';
import {
  useCreateUser,
  useUpdateUser,
  roleFields,
  roleOnFarm,
  useUserAction,
  useUsersQuery,
  type UserAction,
  type UserRow,
} from '../api/usersApi';
import { ROLE_ORDER } from '../roleOrder';
import { CatalogFormModal } from './CatalogFormModal';

const NAME_MIN = 2;
const NAME_MAX = 120;
/** The note's length the backend is asked to keep (BR-71). */
const NOTE_MAX = 500;
/** A real e-mail shape (owner Q332 a): a pure input check; the backend's format and uniqueness decide. */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

type FieldErrors = { name?: string; email?: string; employeeId?: string };

/**
 * «Yeni istifadəçi» / «Redaktə — istifadəçi» (P:16343, P:16331-16332, P:16478-16480, P:16585-16590) on the catalogue
 * form frame. The backend's rules: name, e-mail (create only, not in the PATCH, 3.02-users.md:64), one of the six
 * roles with none preselected (Q331 a, 04-rollar-rbac.md:197), «Bütün bağlar» xor ≥ 1 orchard (Q325 a, :93), sent as
 * openapi `scope`. A real e-mail format; a taken e-mail answers rule `3.2.5-email` with no field and a generic text
 * that names no account (:91); the DTO's own e-mail check answers `details[{field: 'email'}]`; a name another
 * user has is refused here (Q332 a; the backend has no name rule, AN-263). The roles the Sahib created follow the system
 * roles, «Sahib» last (P:16331, live R13; group RE3, owner Q482 a). Without «Bütün bağlar» each picked orchard has its own role (group RE4, Müzakirə 1b, owner
 * Q486 a), sent as `farmRoles` when they differ (AN-312). The note (AN-261, owner Q519 b / Q353 a, BR-71) is
 * sent trimmed when it has text, `null` when an edit clears a stored one. The edit carries the account actions of the
 * backend flow (Q323 b, :123): reset link, unlock, resend invite. No delete (:80).
 */
export function UserFormDialog({ row, onClose }: { row: UserRow | null; onClose: () => void }) {
  const { t } = useTranslation();
  const { farms } = useCurrentUser();
  const create = useCreateUser();
  const update = useUpdateUser();
  const custom = useCustomRolesQuery();
  const users = useUsersQuery();
  const [name, setName] = useState(row?.name ?? '');
  const [email, setEmail] = useState(row?.email ?? '');
  const [role, setRole] = useState(row?.role ?? '');
  // A new user starts with no orchard ticked (owner Q354 b, BG1b G-19; the prototype starts at «Bütün bağlar»,
  // P:16332): a role per orchard is picked on purpose, never given to every orchard in silence.
  const [allFarms, setAllFarms] = useState(row?.allFarms ?? false);
  const [farmIds, setFarmIds] = useState<string[]>(row && !row.allFarms ? (row.farmIds ?? []) : []);
  // The role per picked farm (group RE4, Müzakirə 1b, owner Q486 a): a farm ticked later starts at the first picked
  // farm's role, else at the role picked above (the user's own picks; Q331 a still preselects nothing; Q577 a).
  const [farmRoles, setFarmRoles] = useState<Record<string, string>>(() =>
    row && !row.allFarms
      ? Object.fromEntries((row.farmIds ?? []).map((id) => [id, roleOnFarm(row, id) ?? '']))
      : {},
  );
  const [note, setNote] = useState(row?.note ?? '');
  // The linked İşçilər person (owner Q622 a, Q326 a, BR-71): the backend keeps `employeeId` on the account.
  const staff = useCatalogListQuery(staffSource, null);
  const [employeeId, setEmployeeId] = useState(row?.employee?.id ?? '');
  const [errors, setErrors] = useState<FieldErrors>({});
  // The e-mail of this form's last failed create: its answer may have been lost after the account was stored.
  const [failedLogin, setFailedLogin] = useState<string | null>(null);
  const dirty = useChanged(
    name.trim(),
    email.trim(),
    role,
    allFarms,
    farmIds,
    farmRoles,
    note.trim(),
    employeeId,
  );
  // The picked farms in the session's order, each with its role.
  const picked = farms
    .filter((farm) => farmIds.includes(farm.id))
    .map((farm) => ({ farm, role: farmRoles[farm.id] ?? '' }));
  const canSave =
    name.trim().length >= NAME_MIN &&
    (row !== null || email.trim().length >= 2) &&
    (allFarms ? role !== '' : picked.length > 0 && picked.every((item) => item.role !== ''));
  // The Sahib is organisation-wide (Müzakirə 1c): picked for a farm, the user covers every farm (RE4-10).
  const pickFarmRole = (farmId: string, value: string) => {
    if (value === 'OWNER') {
      setRole(value);
      setAllFarms(true);
    } else setFarmRoles((current) => ({ ...current, [farmId]: value }));
  };

  const handleError = (error: unknown) => {
    if (!isApiError(error)) toast.error(t(errorMessageKey(error)));
    // The backend names no field on a taken e-mail (BE user.service.ts:178-183): the rule decides.
    else if (error.rule === '3.2.5-email')
      setErrors({ email: t('registry.users.form.emailTaken') });
    else if (error.code === 'VALIDATION' && error.field === 'email')
      setErrors({ email: t('registry.users.form.emailError') });
    // A person deactivated or linked to another account meanwhile: the field, no rule (BE user.service.ts:847-857).
    else if (error.code === 'VALIDATION' && error.field === 'employeeId')
      setErrors({ employeeId: t('registry.users.form.employeeRefused') });
    // The organisation's account mails of 24 hours are used up (openapi:24389, owner Q653 a): no account created.
    else if (error.rule === '3.2.5-mail-limit') toast.error(t('registry.users.errors.mailLimit'));
    else toast.error(t(errorMessageKey(error)));
  };

  const submit = () => {
    if (!canSave) return undefined;
    // One name, one person in the organisation (owner Q332 a): the backend has no such rule (AN-263), the list is here.
    const key = similarKey(name.trim());
    const login = email.trim().toLowerCase();
    // The account this very form may have made does not count: the same save again returns it (`clientUuid`).
    const isOwn = (user: UserRow) =>
      row ? user.id === row.id : login === failedLogin && user.email.toLowerCase() === login;
    if (users.data?.some((user) => !isOwn(user) && similarKey(user.name) === key)) {
      setErrors({ name: t('registry.users.form.nameTaken') });
      return undefined;
    }
    const roles = picked.map((item) => item.role);
    // The note only with text; an edit that empties a stored note clears it (BR-71).
    const noteText = note.trim();
    const noteField = noteText ? { note: noteText } : row?.note ? { note: null } : {};
    // The person only when changed: picked, or `null` when an edit takes a stored link away (BR-71 absent = unchanged).
    const personField =
      employeeId === (row?.employee?.id ?? '') ? {} : { employeeId: employeeId || null };
    // `farmRoles` only when the farms' roles differ; `role` is then the first farm's (AN-312). A created role goes out as
    // its base `role` + `customRoleId` (`roleFields`, backend `cdf4568`).
    const fields = allFarms
      ? { name: name.trim(), ...roleFields(role, row?.role, custom.data), scope: { allFarms } }
      : {
          name: name.trim(),
          ...roleFields(roles[0] ?? '', row?.role, custom.data),
          scope: { allFarms, farmIds: picked.map((item) => item.farm.id) },
          ...(new Set(roles).size > 1
            ? { farmRoles: picked.map((item) => ({ farmId: item.farm.id, role: item.role })) }
            : {}),
        };
    if (row) {
      return update.mutateAsync(
        { id: row.id, body: { ...fields, ...noteField, ...personField, updatedAt: row.updatedAt } },
        {
          onSuccess: (saved) => {
            toast.success(t('registry.toast.updated', { name: saved.name }));
            onClose();
          },
          onError: handleError,
        },
      );
    }
    if (!EMAIL.test(login)) {
      setErrors({ email: t('registry.users.form.emailError') });
      return undefined;
    }
    return create.mutateAsync(
      { ...fields, ...noteField, ...personField, email: login },
      {
        onSuccess: (saved) => {
          // The account stands without its invite when the mail failed (BE user.service.ts:276-288): no `inviteSentAt`.
          if (saved.inviteSentAt)
            toast.success(
              t('registry.users.toast.created', { name: saved.name, email: saved.email }),
            );
          else toast.warning(t('registry.users.toast.createdNoMail', { name: saved.name }));
          onClose();
        },
        onError: (error) => {
          setFailedLogin(login);
          handleError(error);
        },
      },
    );
  };

  // The system roles, the created ones, «Sahib» last (P:16331, live R13; group RE3, owner Q482 a).
  const roleOptions = (
    <>
      <option value="">{t('registry.users.form.rolePick')}</option>
      {ROLE_ORDER.filter((item) => item !== 'OWNER').map((item) => (
        <option key={item} value={item}>
          {t(`shell.roles.${item}`)}
        </option>
      ))}
      {custom.data?.map((item) => (
        <option key={item.id} value={item.id}>
          {item.name}
        </option>
      ))}
      <option value="OWNER">{t('shell.roles.OWNER')}</option>
    </>
  );

  return (
    <CatalogFormModal
      title={t(row ? 'registry.users.form.editTitle' : 'registry.users.form.newTitle')}
      isEdit={row !== null}
      canSave={canSave}
      onSubmit={submit}
      onClose={onClose}
      dirty={dirty}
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
      {allFarms && (
        <Field label={t('registry.users.form.role')} required>
          {(control) => (
            <Select {...control} value={role} onChange={(event) => setRole(event.target.value)}>
              {roleOptions}
            </Select>
          )}
        </Field>
      )}
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-[6px] text-label font-semibold text-ink-2">
          {t('registry.users.form.scope')} <span className="text-danger">*</span>
        </legend>
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          <Checkbox
            label={t('registry.users.allFarms')}
            checked={allFarms}
            // The Sahib covers every farm (Müzakirə 1c, RE4-10).
            disabled={allFarms && role === 'OWNER'}
            onChange={(event) => setAllFarms(event.target.checked)}
          />
          {!allFarms &&
            farms.map((farm) => (
              <Checkbox
                key={farm.id}
                label={farm.name}
                checked={farmIds.includes(farm.id)}
                onChange={(event) => {
                  const { checked } = event.target;
                  setFarmIds((current) =>
                    checked ? [...current, farm.id] : current.filter((id) => id !== farm.id),
                  );
                  if (checked)
                    setFarmRoles((current) => ({
                      ...current,
                      [farm.id]: current[farm.id] || picked[0]?.role || role,
                    }));
                }}
              />
            ))}
        </div>
      </fieldset>
      {/* A role per picked farm (Müzakirə 1b, owner Q486 a): each one required. */}
      {!allFarms &&
        picked.map(({ farm, role: farmRole }) => (
          <Field
            key={farm.id}
            label={t('registry.users.form.farmRole', { farm: farm.name })}
            required
          >
            {(control) => (
              <Select
                {...control}
                value={farmRole}
                onChange={(event) => pickFarmRole(farm.id, event.target.value)}
              >
                {roleOptions}
              </Select>
            )}
          </Field>
        ))}
      <Field label={t('registry.users.form.employee')} showOptional error={errors.employeeId}>
        {(control) => (
          <Select
            {...control}
            value={employeeId}
            onChange={(event) => {
              setEmployeeId(event.target.value);
              setErrors((current) => ({ ...current, employeeId: undefined }));
            }}
          >
            <option value="">{t('registry.users.form.employeeNone')}</option>
            {staff.data
              ?.filter((person) => person.active || person.id === employeeId)
              .map((person) => (
                <option key={person.id} value={person.id}>
                  {`${person.name} · ${farms.find((farm) => farm.id === person.farmId)?.name ?? '—'}`}
                </option>
              ))}
          </Select>
        )}
      </Field>
      <Field label={t('registry.users.form.note')} showOptional>
        {(control) => (
          <Textarea
            {...control}
            rows={3}
            value={note}
            maxLength={NOTE_MAX}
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
 * A link refused by its rule (BE user.service.ts:249-291): the invite accepted, the account deactivated; the 24-hour
 * account mail limit (openapi:25501, :25612, owner Q653 a).
 */
function actionErrorKey(error: unknown) {
  if (isApiError(error) && error.rule === '3.2.5-mail-limit')
    return 'registry.users.errors.mailLimit';
  if (isApiError(error) && error.code === 'VALIDATION') {
    if (error.rule === '3.2.4-9') return 'registry.users.errors.inviteAccepted';
    if (error.rule === '3.2.5-inactive') return 'registry.users.errors.inactive';
  }
  return errorMessageKey(error);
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
          onSuccess: (saved) => {
            // A failed invite mail answers 200 with the old `inviteSentAt` (BE user.service.ts:424-429).
            if (name === 'resend-invite' && saved.inviteSentAt === row.inviteSentAt)
              toast.error(t('registry.users.toast.inviteNotSent', { email: row.email }));
            else toast.success(done);
          },
          onError: (error) => toast.error(t(actionErrorKey(error))),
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
  if (row.status === 'INVITE_PENDING') {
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
