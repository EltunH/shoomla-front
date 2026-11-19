import { Pencil, Plus } from 'lucide-react';
import { Trans, useTranslation } from 'react-i18next';
import type { Role } from '@/features/auth';
import { MODULES } from '@/shared/config/routes';
import { cn } from '@/shared/lib/cn';
import {
  Button,
  Card,
  ComingSoon,
  ErrorState,
  ListSkeleton,
  Table,
  TableHead,
  Td,
  Th,
  Tr,
} from '@/shared/ui';
import { useRolesQuery, type RoleLevel } from '../api/rolesApi';
import { ROLE_ORDER } from '../roleOrder';

/** Sahib first, then the owner's order (Q335 a; P:7858, P:10096). */
const COLUMNS: readonly Role[] = ['OWNER', ...ROLE_ORDER.filter((role) => role !== 'OWNER')];
// Cell 15px / 700 centred, padding 12px 0: ✓ #16a34a, ◐ #d97706, · #cbd5e1 (P:10099-10103, live U6c).
const MARK: Record<RoleLevel, { mark: string; className: string }> = {
  FULL: { mark: '✓', className: 'text-brand-600' },
  VIEW: { mark: '◐', className: 'text-warning-accent' },
  NONE: { mark: '·', className: 'text-disabled' },
};

/**
 * «Rol – icazə matrisi» (P:2721-2731, P:10090-10103; S3 RS3b): the six fixed roles × the 12 nav modules, read-only.
 * The levels are the backend's `GET /v1/roles` (3.02-users.md:70, :121; AN-12, AN-267), never a frontend table. The
 * role editor (column pencils → role modal, «Yeni rol», «Rolu sil») comes after MVP-1 (owner Dəq 5 a,
 * OWNER-QERARLAR.md:803): its entry points are shown disabled «tezliklə» (owner Q333 a, Q17; AN-268). A cell is not a
 * control (P:10094-10095).
 */
export function RoleMatrixCard() {
  const { t } = useTranslation();
  const query = useRolesQuery();
  const title = t('registry.roles.card');

  const body = () => {
    if (query.isPending) return <ListSkeleton />;
    if (query.isError) {
      return (
        <div className="p-4">
          <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        </div>
      );
    }
    const levels = new Map(query.data.map((row) => [row.role, row.modules]));
    // The roles the backend sends, in the owner's order.
    const columns = COLUMNS.flatMap((role) => {
      const modules = levels.get(role);
      return modules ? [{ role, modules }] : [];
    });
    return (
      // min-width 520: on a phone the table scrolls inside the card (P:2727, live 390 scroll).
      <Table aria-label={title} className="min-w-[520px]">
        <TableHead>
          <tr>
            <Th>{t('registry.roles.module')}</Th>
            {columns.map(({ role }) => (
              <Th key={role} className="px-[6px] text-center">
                {t(`shell.roles.${role}`)}
                {role !== 'OWNER' && (
                  // Role editing is after MVP-1 (owner Dəq 5 a, Q333 a, Q17; AN-268).
                  <ComingSoon className="ms-1 align-middle">
                    <button
                      type="button"
                      disabled
                      aria-label={`${t('registry.roles.edit')}: ${t(`shell.roles.${role}`)}`}
                      className="px-[2px] text-muted"
                    >
                      <Pencil aria-hidden className="size-3" />
                    </button>
                  </ComingSoon>
                )}
              </Th>
            ))}
          </tr>
        </TableHead>
        <tbody>
          {MODULES.map((module) => {
            const label = t(`shell.nav.${module}`);
            return (
              <Tr key={module}>
                {/* Module 13px / 500 #334155, padding 11px 20px (P:2730); a row header for screen readers. */}
                <th
                  scope="row"
                  className="px-5 py-[11px] text-start text-body font-medium text-ink-2"
                >
                  {label}
                </th>
                {columns.map(({ role, modules }) => {
                  const level = modules[module];
                  return (
                    <Td
                      key={role}
                      title={`${t(`shell.roles.${role}`)} · ${label}: ${t(`registry.roles.levels.${level}`)}`}
                      className={cn(
                        'px-0 py-3 text-center text-[15px] font-bold',
                        MARK[level].className,
                      )}
                    >
                      {MARK[level].mark}
                    </Td>
                  );
                })}
              </Tr>
            );
          })}
        </tbody>
      </Table>
    );
  };

  return (
    <Card className="mt-[18px]">
      {/* Head P:2722-2726: 15px / 600, padding 15px 20px, gap 10, wraps; the legend 11.5px #94a3b8 (owner Q334 a). */}
      <div className="flex flex-wrap items-center gap-[10px] border-b border-divider px-5 py-[15px]">
        <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
        <p className="text-badge text-subtle">
          <Trans
            i18nKey="registry.roles.legend"
            components={{
              view: <span className="font-bold text-warning-accent" />,
              full: <span className="font-bold text-brand-600" />,
            }}
          />
        </p>
        {/* «Yeni rol»: custom roles come after MVP-1 (owner Dəq 5 a, Q333 a, Q17; AN-268). */}
        <ComingSoon className="ms-auto">
          <Button variant="secondary" size="sm" disabled className="gap-[6px] px-[13px]">
            <Plus aria-hidden className="size-[13px]" />
            {t('registry.roles.add')}
          </Button>
        </ComingSoon>
      </div>
      {body()}
    </Card>
  );
}
