import { Trash2 } from 'lucide-react';
import { Fragment, useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { MODULES, type ModuleId } from '@/shared/config/routes';
import { cn } from '@/shared/lib/cn';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, ConfirmDialog, LoadingLabel, Modal, Switch, toast } from '@/shared/ui';
import {
  financeNeedsMoney,
  isRoleToggle,
  roleErrorText,
  showsSwitch,
  roleUsedRefusal,
  useDeleteRole,
  useRoleWrite,
  type CustomRole,
  type RoleLevel,
  type RoleRow,
  type RoleToggle,
  type RoleWrite,
} from '../api/rolesApi';

const LEVELS: readonly RoleLevel[] = ['NONE', 'VIEW', 'FULL'];
// The current level filled #64748b / #d97706 / #16a34a with white text, the others white #64748b (P:10113).
const FILLED: Record<RoleLevel, string> = {
  NONE: 'bg-muted',
  VIEW: 'bg-warning-accent',
  FULL: 'bg-brand-600',
};

type RolePermissionsDialogProps = {
  farmId: string;
  farmName: string;
  /** The role's row of the farm's matrix, as the roles query holds it now. */
  row: RoleRow;
  /** The role's label: a system role's text or a created role's name. */
  label: string;
  /** A role the Sahib created (group RE3; its user count is the row's); null for the six system roles. */
  custom: CustomRole | null;
  /** «Rolu sil» needs a Sahib covering every orchard (403 rule 4.4; BG1b G-30). */
  canDelete: boolean;
  onClose: () => void;
};

/**
 * «Rol icazələri — {role}» (P:4145-4159, P:10106-10115; group RE1, owner Q458 b): one row per nav module with the
 * segment Görmür / Baxır / Tam, and under it the module's «əlavə icazə» switches the API lists (group RE2, Müzakirə
 * 2026-11-19 1a, owner Q483 a; not in the prototype, the switch row is its kassa row P:4424). A pick writes that one
 * cell for the header farm (Müzakirə 1b, owner Q481 a); the level already set sends nothing (P:10114); one write at a
 * time, everything waits for it (owner rule 2026-11-09). A write toggle is locked while its module is below Tam (owner
 * Q484 a); the shown levels and toggles are the backend's answer. Escape and an outside click keep it open (the
 * prototype has neither, live R4); × closes. A role the Sahib created ends with «Rolu sil» while no user holds it, else
 * the note with the API's count (P:4160-4167, Müzakirə 1d; group RE3, owner Q485 c: the system roles have neither); the
 * delete is confirmed first (owner rule: destructive actions confirm). FX3a: on today's backend (the organisation's
 * rows) a segment offers only the levels its cell allows (C9), only the toggles with a cell of their own show, and with
 * no user count «Rolu sil» shows and the refusal says the role is used without a number (BR-10d).
 */
export function RolePermissionsDialog({
  farmId,
  farmName,
  row,
  label: roleLabel,
  custom,
  canDelete,
  onClose,
}: RolePermissionsDialogProps) {
  const { t } = useTranslation();
  const roleWrite = useRoleWrite(farmId);
  const deleteRole = useDeleteRole();
  const inFlight = useInFlight();
  // The control the running write came from: `{module}:{level}` or `{module}.{toggle}`.
  const [clicked, setClicked] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);

  const send = (control: string, write: RoleWrite) => {
    setClicked(control);
    inFlight.run(() =>
      roleWrite.mutateAsync(write, {
        onSuccess: () => toast.success(t('registry.roles.saved')),
        onError: (error) => toast.error(roleErrorText(error, t, row.mode === 'farm')),
      }),
    );
  };
  const pick = (module: ModuleId, level: RoleLevel) => {
    if (row.modules[module] === level) return;
    // Owner rule Q611: a role that does not see money gets no Finance; nothing is sent.
    if (financeNeedsMoney(row, module, level)) {
      toast.error(t('registry.roles.errors.moneyOff'));
      return;
    }
    send(`${module}:${level}`, { row, module, level });
  };
  const flip = (module: ModuleId, toggle: RoleToggle, on: boolean) =>
    send(`${module}.${toggle}`, { row, module, toggle, on });
  const busyOn = (control: string) => inFlight.pending && clicked === control;
  // Awaited, not per-call callbacks: the refetch after a delete drops the role's row and unmounts this modal before
  // such callbacks run, and the toast was lost (live re3-app 390).
  const remove = async (role: CustomRole) => {
    try {
      await deleteRole.mutateAsync(role.id);
    } catch (error) {
      // A user holds the role (P:10119 `if(used) return`, Müzakirə 1d): the ask closes; the refreshed count shows the
      // note where the API sends one, else the prototype's text without a number (P:4163; BR-10d).
      const used = roleUsedRefusal(error);
      if (used) setAsking(false);
      toast.error(
        !used
          ? roleErrorText(error, t)
          : used.count === null
            ? t('registry.roles.usedNoteBare')
            : t('registry.roles.usedNote', { count: used.count }),
      );
      return;
    }
    toast.success(t('registry.roles.deleted', { role: role.name }));
    onClose();
  };

  return (
    <Modal
      open
      onOpenChange={(open) => !open && !inFlight.pending && onClose()}
      width="large"
      grows
      maxHeight="86vh"
      dismissible={false}
      title={t('registry.roles.dialogTitle', { role: roleLabel })}
      description={farmName}
      footer={
        custom &&
        (row.userCount !== null && row.userCount > 0 ? (
          // 11.5px #94a3b8, line-height 1.5 (P:4161) with the API's count (Müzakirə 1d).
          <p className="text-badge leading-normal text-subtle">
            {t('registry.roles.usedNote', { count: row.userCount })}
          </p>
        ) : (
          // «Rolu sil» at the end, P:4164-4166: border #fecaca, radius 9, padding 8px 14px, 12.5px / 600 #dc2626.
          canDelete && (
            <Button
              variant="dangerOutline"
              size="sm"
              disabled={inFlight.pending}
              onClick={() => setAsking(true)}
              className="ms-auto gap-[7px] px-[14px] py-2 text-compact text-danger"
            >
              <Trash2 aria-hidden className="size-[13px]" />
              {t('registry.roles.delete')}
            </Button>
          )
        ))
      }
    >
      {/* 12px #64748b, line-height 1.5, 14px above the rows (P:4152). The prototype's head sits 6px above it (P:4149
          margin-bottom 6) and its last row on the card's frame (no footer): the frame's 16px body padding is taken
          back at both ends (live re1-app 1280). */}
      <p className="-mt-[10px] mb-[14px] text-[12px] leading-normal text-muted">
        <Trans i18nKey="registry.roles.note" components={{ b: <b /> }} />
      </p>
      {MODULES.map((module) => {
        const label = t(`shell.nav.${module}`);
        const current = row.modules[module];
        // Keys the app has no label for yet stay out (RE2-16); the money switch only below Finance «Baxır» (Q611).
        const toggles = row.toggles.flatMap((toggle) =>
          toggle.module === module && isRoleToggle(toggle.key) && showsSwitch(row, toggle)
            ? [{ ...toggle, key: toggle.key }]
            : [],
        );
        return (
          <Fragment key={module}>
            {/* Row P:4154: gap 12, padding 7px 0, border-bottom #f8fafc; the label 13px / 500 #334155. */}
            <div className="flex items-center gap-3 border-b border-canvas py-[7px] last:-mb-4">
              <span className="flex-1 text-body font-medium text-ink-2">{label}</span>
              {/* Segment P:4156: border #e2e8f0, radius 9, buttons 7px 12px 11.5px / 700. */}
              <div
                role="group"
                aria-label={label}
                className="inline-flex flex-none overflow-hidden rounded-[9px] border border-border"
              >
                {LEVELS.filter((level) => row.levels[module].includes(level)).map((level) => {
                  const busy = busyOn(`${module}:${level}`);
                  return (
                    <button
                      key={level}
                      type="button"
                      aria-pressed={current === level}
                      aria-label={`${label}: ${t(`registry.roles.options.${level}`)}`}
                      aria-busy={busy || undefined}
                      disabled={inFlight.pending}
                      onClick={() => pick(module, level)}
                      className={cn(
                        'relative px-3 py-[7px] text-badge font-bold disabled:cursor-not-allowed',
                        current === level
                          ? cn(FILLED[level], 'text-white')
                          : 'bg-surface text-muted',
                      )}
                    >
                      <LoadingLabel loading={busy}>
                        {t(`registry.roles.options.${level}`)}
                      </LoadingLabel>
                    </button>
                  );
                })}
              </div>
            </div>
            {toggles.length > 0 && (
              // The module's «əlavə icazə» rows, stacked under it at every width (RE2-13).
              <div className="flex flex-col gap-2 border-b border-canvas py-2 ps-4 last:-mb-4">
                {toggles.map((toggle) => {
                  const name = t(`registry.roles.toggles.${toggle.key}`);
                  const locked = toggle.requiresFull && current !== 'FULL';
                  return (
                    // The kassa switch row (P:4424): min-height 44, padding 8px 12px, border #e2e8f0, radius 10,
                    // 13px / 600 #334155; the switch 40×22 #16a34a / #cbd5e1 (P:9606).
                    <label
                      key={toggle.key}
                      className={cn(
                        'flex min-h-11 items-center justify-between gap-2 rounded-[10px] border border-border bg-surface px-3 py-2 text-body font-semibold text-ink-2',
                        locked ? 'cursor-not-allowed' : 'cursor-pointer',
                      )}
                    >
                      <span className="flex flex-col">
                        {name}
                        {locked && (
                          <span className="text-badge font-normal text-muted">
                            {t('registry.roles.needsFull')}
                          </span>
                        )}
                      </span>
                      <Switch
                        checked={toggle.on}
                        label={`${label}: ${name}`}
                        loading={busyOn(`${module}.${toggle.key}`)}
                        disabled={inFlight.pending || locked}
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
      {custom && (
        <ConfirmDialog
          open={asking}
          onOpenChange={setAsking}
          title={t('registry.roles.deleteAsk', { role: custom.name })}
          confirmLabel={t('registry.roles.deleteConfirm')}
          cancelLabel={t('registry.roles.deleteCancel')}
          onConfirm={() => remove(custom)}
        >
          {t('registry.roles.deleteText')}
        </ConfirmDialog>
      )}
    </Modal>
  );
}
