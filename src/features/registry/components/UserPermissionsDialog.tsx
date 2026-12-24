import { Fragment, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isApiError } from '@/shared/api';
import { MODULES, type ModuleId } from '@/shared/config/routes';
import { cn } from '@/shared/lib/cn';
import { formatDateTime } from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import {
  Button,
  Callout,
  ConfirmDialog,
  DialogClose,
  ErrorState,
  ListSkeleton,
  Modal,
  Select,
  Switch,
  toast,
} from '@/shared/ui';
import {
  financeNeedsMoney,
  isRoleToggle,
  roleErrorText,
  showsSwitch,
  toggleLock,
  useRoleLabel,
  useRolesQuery,
  type RoleLevel,
  type RoleToggleRow,
} from '../api/rolesApi';
import {
  useUserPermissionsQuery,
  useUserPermissionsWrite,
  type UserPermissionsDraft,
} from '../api/userPermissionsApi';
import type { UserRow } from '../api/usersApi';

const LEVELS: readonly RoleLevel[] = ['NONE', 'VIEW', 'FULL'];
// The role modal's segment colours (P:10113, `RolePermissionsDialog`).
const FILLED: Record<RoleLevel, string> = {
  NONE: 'bg-muted',
  VIEW: 'bg-warning-accent',
  FULL: 'bg-brand-600',
};
const isMoney = (toggle: Pick<RoleToggleRow, 'module' | 'key'>) =>
  toggle.module === 'finance' && toggle.key === 'SEE_MONEY';
const sameCells = (a: UserPermissionsDraft, b: UserPermissionsDraft) =>
  MODULES.every((module) => a.modules[module] === b.modules[module]) &&
  a.toggles.every((toggle, at) => toggle.on === b.toggles[at]?.on);

type UserPermissionsDialogProps = {
  user: UserRow;
  /** The farms of the user's scope where it is not OWNER, in farm id order (D4). */
  farms: readonly { id: string; name: string }[];
  /** The header farm when it is one of `farms`, else the first (D4). */
  initialFarmId: string;
  onClose: () => void;
};

/**
 * «Fərdi icazələr — {ad}» (Phase UPR, owner Q743 a / Q744 a / Q745 a; BR-185, not in the prototype: the role modal's
 * look, D3): the user's own copy of the role's farm row. Edits are a local draft and «Yadda saxla» sends the whole row
 * with the token (D3); «Rola qaytar» removes the row after a confirm. The money rule and the Tam-bound toggles work as
 * in the role editor (Q611, Q484 a). A module or toggle that differs from the role's row on that farm is marked (D5);
 * without the roles read no marks. The close rule of Q717 a: a changed draft asks, a running request keeps it open.
 */
export function UserPermissionsDialog({
  user,
  farms,
  initialFarmId,
  onClose,
}: UserPermissionsDialogProps) {
  const { t } = useTranslation();
  const roleLabel = useRoleLabel();
  const selectId = useId();
  const [farmId, setFarmId] = useState(initialFarmId);
  const query = useUserPermissionsQuery(user.id, farmId);
  const { save, reset } = useUserPermissionsWrite(user.id, farmId);
  const roles = useRolesQuery(farmId);
  const inFlight = useInFlight();
  const [asking, setAsking] = useState(false);
  const data = query.data;
  // The draft belongs to one read of one farm: a new token (save, 409 re-read) or another farm starts from the answer.
  const dataKey = data ? `${data.farmId}:${data.updatedAt ?? ''}:${data.hasOverride}` : '';
  const [edit, setEdit] = useState<{ key: string; draft: UserPermissionsDraft } | null>(null);
  const draft = edit?.key === dataKey ? edit.draft : data;
  const dirty = Boolean(data && edit?.key === dataKey && !sameCells(edit.draft, data));
  const farmName = farms.find((farm) => farm.id === farmId)?.name ?? '—';
  const roleRow = data && roles.data?.find((row) => row.role === data.role);

  const update = (next: UserPermissionsDraft) => setEdit({ key: dataKey, draft: next });
  const pick = (module: ModuleId, level: RoleLevel) => {
    if (!draft || draft.modules[module] === level) return;
    // Owner rule Q611 / BR-159, as the role editor: no Finance without the money amounts.
    if (financeNeedsMoney(draft, module, level)) {
      toast.error(t('registry.roles.errors.moneyOff'));
      return;
    }
    update({
      modules: { ...draft.modules, [module]: level },
      toggles: draft.toggles.map((toggle) => {
        // Finance back to «Görmür» keeps the money it saw by it (Q611).
        if (module === 'finance' && level === 'NONE' && isMoney(toggle))
          return { ...toggle, on: true };
        // Below Tam the module's write toggles go off (owner Q484 a).
        if (toggle.module === module && toggle.on && toggle.requiresFull && level !== 'FULL')
          return { ...toggle, on: false };
        return toggle;
      }),
    });
  };
  const flip = (module: ModuleId, key: string, on: boolean) =>
    draft &&
    update({
      modules: draft.modules,
      toggles: draft.toggles.map((toggle) =>
        toggle.module === module && toggle.key === key ? { ...toggle, on } : toggle,
      ),
    });
  const roleToggle = (toggle: RoleToggleRow) =>
    roleRow?.toggles.find((item) => item.module === toggle.module && item.key === toggle.key);
  const toggleDiffers = (toggle: RoleToggleRow) => {
    const own = roleToggle(toggle);
    return own !== undefined && own.on !== toggle.on;
  };
  const moduleDiffers = (module: ModuleId) =>
    Boolean(
      draft &&
      roleRow &&
      (roleRow.modules[module] !== draft.modules[module] ||
        draft.toggles.some((toggle) => toggle.module === module && toggleDiffers(toggle))),
    );

  const submit = () =>
    data &&
    draft &&
    inFlight.run(async () => {
      try {
        await save.mutateAsync({ draft, updatedAt: data.updatedAt });
      } catch (error) {
        toast.error(roleErrorText(error, t, true));
        return;
      }
      toast.success(t('registry.userPermissions.saved'));
      onClose();
    });
  const remove = async () => {
    try {
      await reset.mutateAsync();
    } catch (error) {
      setAsking(false);
      toast.error(roleErrorText(error, t, true));
      return;
    }
    toast.success(t('registry.userPermissions.resetDone'));
    onClose();
  };

  const mark = (
    <span title={t('registry.userPermissions.differs')} className="inline-flex">
      <span aria-hidden className="size-1.5 rounded-full bg-warning-accent" />
      <span className="sr-only">{t('registry.userPermissions.differs')}</span>
    </span>
  );
  const role = roleLabel(data?.role ?? user.role);

  const body = () => {
    if (query.isPending) return <ListSkeleton />;
    // The backend has no such route yet (BR-185).
    if (isApiError(query.error) && query.error.status === 404)
      return <p className="text-body text-muted">{t('registry.userPermissions.notAvailable')}</p>;
    if (query.isError)
      return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
    if (!draft) return null;
    const roleChanged = user.farmOverrides.find((item) => item.farmId === farmId)?.roleChanged;
    return (
      <>
        <p className="mb-2 text-[12px] leading-normal text-muted">
          {data?.hasOverride && data.updatedAt
            ? t('registry.userPermissions.differsSince', { date: formatDateTime(data.updatedAt) })
            : t('registry.userPermissions.same')}
        </p>
        {roleChanged && (
          <Callout tone="warning" className="mb-3">
            {t('registry.userPermissions.roleChanged')}
          </Callout>
        )}
        {MODULES.map((module) => {
          const label = t(`shell.nav.${module}`);
          const current = draft.modules[module];
          const toggles = draft.toggles.flatMap((toggle) =>
            toggle.module === module && isRoleToggle(toggle.key) && showsSwitch(draft, toggle)
              ? [{ ...toggle, key: toggle.key }]
              : [],
          );
          return (
            <Fragment key={module}>
              <div className="flex items-center gap-3 border-b border-canvas py-[7px] last:-mb-4">
                <span className="flex flex-1 items-center gap-1.5 text-body font-medium text-ink-2">
                  {label}
                  {moduleDiffers(module) && mark}
                </span>
                <div
                  role="group"
                  aria-label={label}
                  className="inline-flex flex-none overflow-hidden rounded-[9px] border border-border"
                >
                  {LEVELS.map((level) => (
                    <button
                      key={level}
                      type="button"
                      aria-pressed={current === level}
                      aria-label={`${label}: ${t(`registry.roles.options.${level}`)}`}
                      disabled={inFlight.pending}
                      onClick={() => pick(module, level)}
                      className={cn(
                        'px-3 py-[7px] text-badge font-bold disabled:cursor-not-allowed',
                        current === level
                          ? cn(FILLED[level], 'text-white')
                          : 'bg-surface text-muted',
                      )}
                    >
                      {t(`registry.roles.options.${level}`)}
                    </button>
                  ))}
                </div>
              </div>
              {toggles.length > 0 && (
                <div className="flex flex-col gap-2 border-b border-canvas py-2 ps-4 last:-mb-4">
                  {toggles.map((toggle) => {
                    const name = t(`registry.roles.toggles.${toggle.key}`);
                    const locked = toggleLock(toggle, current);
                    return (
                      <label
                        key={toggle.key}
                        className={cn(
                          'flex min-h-11 items-center justify-between gap-2 rounded-[10px] border border-border bg-surface px-3 py-2 text-body font-semibold text-ink-2',
                          locked ? 'cursor-not-allowed' : 'cursor-pointer',
                        )}
                      >
                        <span className="flex flex-col">
                          <span className="flex items-center gap-1.5">
                            {name}
                            {toggleDiffers(toggle) && mark}
                          </span>
                          {locked && (
                            <span className="text-badge font-normal text-muted">
                              {t(`registry.roles.${locked}`)}
                            </span>
                          )}
                        </span>
                        <Switch
                          checked={toggle.on}
                          label={`${label}: ${name}`}
                          disabled={inFlight.pending || locked !== null}
                          onCheckedChange={(on) => flip(module, toggle.key, on)}
                        />
                      </label>
                    );
                  })}
                </div>
              )}
            </Fragment>
          );
        })}
      </>
    );
  };

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      dirty={dirty}
      busy={inFlight.pending}
      width="large"
      grows
      maxHeight="86vh"
      title={t('registry.userPermissions.title', { name: user.name })}
      description={t('registry.userPermissions.description', { role, farm: farmName })}
      footer={
        <>
          {data && (
            <Button size="lg" loading={inFlight.pending} disabled={!dirty} onClick={submit}>
              {t('common.actions.save')}
            </Button>
          )}
          <DialogClose asChild>
            {/* Off while the save or the reset runs, as the save button (gate UPR2 G-5). */}
            <Button variant="secondary" size="lg" disabled={inFlight.pending || reset.isPending}>
              {t('common.actions.dismiss')}
            </Button>
          </DialogClose>
          {data?.hasOverride && (
            <Button
              variant="dangerOutline"
              size="lg"
              disabled={inFlight.pending}
              onClick={() => setAsking(true)}
              className="ms-auto"
            >
              {t('registry.userPermissions.reset')}
            </Button>
          )}
        </>
      }
    >
      <p className="-mt-[10px] mb-[14px] text-[12px] leading-normal text-muted">
        {t('registry.userPermissions.note')}
      </p>
      {farms.length > 1 && (
        <div className="mb-3 flex items-center gap-2">
          <label htmlFor={selectId} className="text-label font-semibold text-ink-2">
            {t('registry.userPermissions.farm')}
          </label>
          <Select
            id={selectId}
            value={farmId}
            disabled={dirty || inFlight.pending}
            onChange={(event) => setFarmId(event.target.value)}
            className="w-auto"
          >
            {farms.map((farm) => (
              <option key={farm.id} value={farm.id}>
                {farm.name}
              </option>
            ))}
          </Select>
        </div>
      )}
      {body()}
      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        title={t('registry.userPermissions.resetAsk', { name: user.name })}
        confirmLabel={t('registry.userPermissions.reset')}
        cancelLabel={t('registry.userPermissions.resetCancel')}
        onConfirm={remove}
      >
        {t('registry.userPermissions.resetText', { farm: farmName, role })}
      </ConfirmDialog>
    </Modal>
  );
}
