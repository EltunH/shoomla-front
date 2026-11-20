import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import type { Role } from '@/features/auth';
import { errorMessageKey } from '@/shared/api';
import { MODULES, type ModuleId } from '@/shared/config/routes';
import { cn } from '@/shared/lib/cn';
import { useInFlight } from '@/shared/lib/useInFlight';
import { LoadingLabel, Modal, toast } from '@/shared/ui';
import { useSetRoleLevel, type RoleLevel, type RoleRow } from '../api/rolesApi';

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
 * segment Görmür / Baxır / Tam. A pick writes that one cell for the header farm (Müzakirə 1b, owner Q481 a); the level
 * already set sends nothing (P:10114); one write at a time, the segments wait for it (owner rule 2026-11-09). The shown
 * level is the backend's answer. Escape and an outside click keep it open (the prototype has neither, live R4); ×
 * closes.
 */
export function RolePermissionsDialog({
  farmId,
  farmName,
  row,
  onClose,
}: RolePermissionsDialogProps) {
  const { t } = useTranslation();
  const setLevel = useSetRoleLevel(farmId);
  const inFlight = useInFlight();
  const [clicked, setClicked] = useState<{ module: ModuleId; level: RoleLevel } | null>(null);
  const roleLabel = t(`shell.roles.${row.role satisfies Role}`);

  const pick = (module: ModuleId, level: RoleLevel) => {
    if (row.modules[module] === level) return;
    setClicked({ module, level });
    inFlight.run(() =>
      setLevel.mutateAsync(
        { role: row.role, module, level, updatedAt: row.updatedAt },
        {
          onSuccess: () => toast.success(t('registry.roles.saved')),
          onError: (error) => toast.error(t(errorMessageKey(error))),
        },
      ),
    );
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
        return (
          // Row P:4154: gap 12, padding 7px 0, border-bottom #f8fafc; the label 13px / 500 #334155.
          <div
            key={module}
            className="flex items-center gap-3 border-b border-canvas py-[7px] last:-mb-4"
          >
            <span className="flex-1 text-body font-medium text-ink-2">{label}</span>
            {/* Segment P:4156: border #e2e8f0, radius 9, buttons 7px 12px 11.5px / 700. */}
            <div
              role="group"
              aria-label={label}
              className="inline-flex flex-none overflow-hidden rounded-[9px] border border-border"
            >
              {LEVELS.map((level) => {
                const busy =
                  inFlight.pending && clicked?.module === module && clicked.level === level;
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
                      current === level ? cn(FILLED[level], 'text-white') : 'bg-surface text-muted',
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
        );
      })}
    </Modal>
  );
}
