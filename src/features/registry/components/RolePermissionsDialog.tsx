import { Fragment, useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import type { Role } from '@/features/auth';
import { errorMessageKey } from '@/shared/api';
import { MODULES, type ModuleId } from '@/shared/config/routes';
import { cn } from '@/shared/lib/cn';
import { useInFlight } from '@/shared/lib/useInFlight';
import { LoadingLabel, Modal, Switch, toast } from '@/shared/ui';
import {
  isRoleToggle,
  useRoleWrite,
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
  onClose: () => void;
};

/**
 * «Rol icazələri — {role}» (P:4145-4159, P:10106-10115; group RE1, owner Q458 b): one row per nav module with the
 * segment Görmür / Baxır / Tam, and under it the module's «əlavə icazə» switches the API lists (group RE2, Müzakirə
 * 2026-11-19 1a, owner Q483 a; not in the prototype, the switch row is its kassa row P:4424). A pick writes that one
 * cell for the header farm (Müzakirə 1b, owner Q481 a); the level already set sends nothing (P:10114); one write at a
 * time, everything waits for it (owner rule 2026-11-09). A write toggle is locked while its module is below Tam (owner
 * Q484 a); the shown levels and toggles are the backend's answer. Escape and an outside click keep it open (the
 * prototype has neither, live R4); × closes.
 */
export function RolePermissionsDialog({
  farmId,
  farmName,
  row,
  onClose,
}: RolePermissionsDialogProps) {
  const { t } = useTranslation();
  const roleWrite = useRoleWrite(farmId);
  const inFlight = useInFlight();
  // The control the running write came from: `{module}:{level}` or `{module}.{toggle}`.
  const [clicked, setClicked] = useState<string | null>(null);
  const roleLabel = t(`shell.roles.${row.role satisfies Role}`);

  const send = (control: string, write: RoleWrite) => {
    setClicked(control);
    inFlight.run(() =>
      roleWrite.mutateAsync(write, {
        onSuccess: () => toast.success(t('registry.roles.saved')),
        onError: (error) => toast.error(t(errorMessageKey(error))),
      }),
    );
  };
  const pick = (module: ModuleId, level: RoleLevel) => {
    if (row.modules[module] === level) return;
    send(`${module}:${level}`, { role: row.role, module, level, updatedAt: row.updatedAt });
  };
  const flip = (module: ModuleId, toggle: RoleToggle, on: boolean) =>
    send(`${module}.${toggle}`, { role: row.role, module, toggle, on, updatedAt: row.updatedAt });
  const busyOn = (control: string) => inFlight.pending && clicked === control;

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
        // Keys the app has no label for yet stay out (RE2-16).
        const toggles = row.toggles.flatMap((toggle) =>
          toggle.module === module && isRoleToggle(toggle.key)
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
                {LEVELS.map((level) => {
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
    </Modal>
  );
}
