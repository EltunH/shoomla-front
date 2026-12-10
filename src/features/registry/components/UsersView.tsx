import { Info, Pencil, Plus, SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useCurrentUser } from '@/features/auth';
import { useSelectedFarm } from '@/features/farm-scope';
import { ROUTES } from '@/shared/config/routes';
import { cn } from '@/shared/lib/cn';
import { formatDateTime } from '@/shared/lib/format';
import {
  Button,
  Card,
  ErrorState,
  IconButton,
  ListSkeleton,
  PageHeader,
  Table,
  TableHead,
  Td,
  Th,
  Tr,
} from '@/shared/ui';
import { useRoleLabel } from '../api/rolesApi';
import { roleOnFarm, scopeFarmsOf, useUsersQuery, type UserRow } from '../api/usersApi';
import { RegistrySectionSelect } from './RegistrySectionSelect';
import { RoleMatrixCard } from './RoleMatrixCard';
import { UserFormDialog } from './UserFormDialog';
import { UserKassaCell } from './UserKassaCell';
import { UserPermissionsDialog } from './UserPermissionsDialog';
import { UserStatusCell } from './UserStatusCell';

const NOTE_MAX = 45;
/** «Elçin Şəfa» → «EŞ», «QA-İstifadəçi» → «Q»: the first letter of the first two words (P:10076). */
const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join('');
// th 11px / 600, 10px 20px at the edges, 10px 12px inside; td 11px 20px / 11px 12px (P:2714-2716, live U2).
const TH = 'px-3 py-[10px] text-[11px] first:ps-5 last:pe-5';
const TD = 'px-3 py-[11px] align-middle first:ps-5 last:pe-5';

type Dialog =
  | { kind: 'closed' }
  | { kind: 'create' }
  | { kind: 'edit'; row: UserRow }
  | { kind: 'permissions'; row: UserRow };

/** Role pill P:10089: 11.5px / 600 #15803d on #f0fdf4, radius 999, padding 2px 10px. */
function RolePill({ text }: { text: string }) {
  return (
    <span className="inline-block rounded-full bg-brand-50 px-[10px] py-[2px] text-badge font-semibold whitespace-nowrap text-brand-700">
      {text}
    </span>
  );
}

/**
 * Reyestr › «Sistem girişi & Rollar», the users half (P:2706-2720, P:10070-10089; S3 RS3a): the Sahib's only (owner
 * Q322 a, 3.02-users.md:57, :119). No search and no list frame (live L-1); the table scrolls sideways inside the card
 * on a phone (live L-21). Every figure is the backend's (status, scope, kassa flags, the employee link). The role
 * matrix below it is `RoleMatrixCard` (slice RS3b).
 */
export function UsersView() {
  const { t } = useTranslation();
  const me = useCurrentUser();
  const navigate = useNavigate();
  const { farm, select: selectFarm } = useSelectedFarm();
  const query = useUsersQuery();
  const roleLabel = useRoleLabel();
  const [dialog, setDialog] = useState<Dialog>({ kind: 'closed' });
  const close = () => setDialog({ kind: 'closed' });

  // The scope's names from the session orchards (openapi `farmIds`); an unknown orchard «—».
  const scopeText = (row: UserRow) =>
    row.allFarms
      ? t('registry.users.allFarms')
      : scopeFarmsOf(row, me.farms)
          .map((farm) => farm.name)
          .join(' · ') || '—';
  // The role on the header farm; under «Bütün bağlar» one pill per farm when the roles differ (group RE4, owner Q487 a).
  const roleCell = (row: UserRow) => {
    if (farm) {
      const role = roleOnFarm(row, farm.id);
      return role === null ? (
        <span className="text-compact text-muted">—</span>
      ) : (
        <RolePill text={roleLabel(role)} />
      );
    }
    if (!row.farmRoles) return <RolePill text={roleLabel(row.role)} />;
    return (
      <div className="flex flex-wrap gap-1">
        {scopeFarmsOf(row, me.farms).map((item) => (
          <RolePill
            key={item.id}
            text={`${roleLabel(roleOnFarm(row, item.id) ?? row.role)} · ${item.name}`}
          />
        ))}
      </div>
    );
  };
  // The farms a per-user row can be made for (Phase UPR, D4): the scope's, not where the user is OWNER, farm id order.
  const overrideFarms = (row: UserRow) =>
    scopeFarmsOf(row, me.farms)
      .filter((item) => roleOnFarm(row, item.id) !== 'OWNER')
      .toSorted((a, b) => a.id.localeCompare(b.id));
  // «roldan fərqli» (D2, Q744 a / Q745 a): the header farm's row, or any farm's under «Bütün bağlar»; the title names them.
  const overridePill = (row: UserRow) => {
    const rows = row.farmOverrides.filter(
      (item) => item.hasOverride && (!farm || item.farmId === farm.id),
    );
    if (rows.length === 0) return null;
    const names = rows.map((item) => me.farms.find((f) => f.id === item.farmId)?.name ?? '—');
    return (
      <span
        title={t('registry.userPermissions.differsTitle', { farms: names.join(', ') })}
        className="inline-block rounded-full bg-warning-tint px-2 py-[2px] text-badge font-semibold whitespace-nowrap text-warning-strong"
      >
        {t(
          rows.some((item) => item.roleChanged)
            ? 'registry.userPermissions.differsRoleChanged'
            : 'registry.userPermissions.differs',
        )}
      </span>
    );
  };
  const openEmployee = (employee: NonNullable<UserRow['employee']>) => {
    selectFarm(employee.farmId);
    void navigate(`${ROUTES.registryTab('staff')}?open=${encodeURIComponent(employee.id)}`);
  };

  const body = () => {
    if (query.isPending) return <ListSkeleton />;
    if (query.isError) {
      return (
        <div className="p-4">
          <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        </div>
      );
    }
    return (
      <Table aria-label={t('registry.users.card')}>
        <TableHead>
          <tr>
            <Th className={TH}>{t('registry.users.columns.name')}</Th>
            <Th className={TH}>{t('registry.users.columns.role')}</Th>
            <Th className={TH}>{t('registry.users.columns.scope')}</Th>
            <Th className={TH}>{t('registry.users.columns.status')}</Th>
            {/* «Son giriş» (owner Q355 b; vault 3.02-users.md:39, :120): desktop only. */}
            <Th className={cn(TH, 'hidden md:table-cell')}>
              {t('registry.users.columns.lastLogin')}
            </Th>
            <Th className={TH}>{t('registry.users.columns.kassa')}</Th>
            <Th className={TH}>{t('registry.users.columns.employee')}</Th>
            <Th className={cn(TH, 'relative')}>
              <span className="sr-only">{t('registry.columns.actions')}</span>
            </Th>
          </tr>
        </TableHead>
        <tbody>
          {query.data.map((row) => {
            const isOwn = row.id === me.id;
            const pill = overridePill(row);
            const note =
              row.note && row.note.length > NOTE_MAX ? `${row.note.slice(0, NOTE_MAX)}…` : row.note;
            return (
              <Tr key={row.id}>
                <Td className={TD}>
                  <div className="flex items-center gap-[10px]">
                    {/* Avatar P:2717: 30×30, #f0fdf4 / #15803d, 11px / 700. */}
                    <span
                      aria-hidden
                      className="flex size-[30px] shrink-0 items-center justify-center rounded-full bg-brand-50 text-[11px] font-bold text-brand-700"
                    >
                      {initials(row.name)}
                    </span>
                    <div className="min-w-0">
                      <p className="text-body font-semibold text-ink">{row.name}</p>
                      <span className="block text-[11px] text-subtle">{row.email}</span>
                      {note && (
                        <span className="block max-w-[260px] text-[11px] text-warning">{note}</span>
                      )}
                    </div>
                  </div>
                </Td>
                <Td className={TD}>
                  {pill ? (
                    <div className="flex flex-wrap items-center gap-1">
                      {roleCell(row)}
                      {pill}
                    </div>
                  ) : (
                    roleCell(row)
                  )}
                </Td>
                <Td className={TD}>{scopeText(row)}</Td>
                <Td className={TD}>
                  <UserStatusCell row={row} isOwn={isOwn} />
                </Td>
                <Td
                  className={cn(
                    TD,
                    'hidden whitespace-nowrap text-compact text-muted md:table-cell',
                  )}
                >
                  {row.lastLoginAt ? formatDateTime(row.lastLoginAt) : '—'}
                </Td>
                <Td className={TD}>
                  <UserKassaCell row={row} />
                </Td>
                <Td className={TD}>
                  {row.employee ? (
                    <button
                      type="button"
                      onClick={() => row.employee && openEmployee(row.employee)}
                      className="cursor-pointer text-compact font-semibold text-info underline underline-offset-3"
                    >
                      {t('registry.users.employeeLink')}
                    </button>
                  ) : (
                    <span className="text-compact text-muted">—</span>
                  )}
                </Td>
                <Td className={TD}>
                  {!isOwn && (
                    <div className="flex items-center gap-1">
                      <IconButton
                        variant="row"
                        size="sm"
                        label={`${t('common.actions.edit')}: ${row.name}`}
                        title={t('common.actions.edit')}
                        icon={<Pencil className="size-[13px]" />}
                        onClick={() => setDialog({ kind: 'edit', row })}
                      />
                      {/* D1: the per-user rights beside the pencil (Q743 a); none for an OWNER user. */}
                      {overrideFarms(row).length > 0 && (
                        <IconButton
                          variant="row"
                          size="sm"
                          label={t('registry.userPermissions.actionLabel', { name: row.name })}
                          title={t('registry.userPermissions.action')}
                          icon={<SlidersHorizontal className="size-[13px]" />}
                          onClick={() => setDialog({ kind: 'permissions', row })}
                        />
                      )}
                    </div>
                  )}
                </Td>
              </Tr>
            );
          })}
        </tbody>
      </Table>
    );
  };

  return (
    <>
      <PageHeader
        title={t('registry.system.tabs.users')}
        subtitle={t('registry.users.subtitle')}
        actions={
          <Button size="page" onClick={() => setDialog({ kind: 'create' })}>
            <Plus aria-hidden className="size-[15px]" />
            {t('registry.users.primary')}
          </Button>
        }
      />
      <RegistrySectionSelect segment="users" />
      {/* Banner P:2706-2711, the box of the İşçilər / tasks notes (owner Q329 a: the real invite flow). */}
      <div className="mb-3 flex items-start gap-2 rounded-callout border border-[#eef2f6] bg-canvas px-[13px] py-[10px]">
        <Info aria-hidden className="mt-px size-[14px] shrink-0 text-subtle" />
        <span className="text-label leading-[18px] text-muted">
          <Trans
            i18nKey="registry.users.banner"
            components={{ strong: <strong className="font-bold text-ink-2" /> }}
          />
        </span>
      </div>
      <Card>
        {/* Head P:2712: 15px / 600, padding 15px 20px, bottom border #f1f5f9. */}
        <h2 className="border-b border-divider px-5 py-[15px] text-[15px] font-semibold text-ink">
          {t('registry.users.card')}
        </h2>
        {body()}
        {/* Footer P:2719: 11.5px #94a3b8, line 1.55, padding 11px 20px. */}
        <p className="border-t border-divider px-5 py-[11px] text-badge leading-[1.55] text-subtle">
          {t('registry.users.footer')}
        </p>
      </Card>
      <RoleMatrixCard />
      {dialog.kind === 'create' && <UserFormDialog row={null} onClose={close} />}
      {dialog.kind === 'permissions' && (
        <UserPermissionsDialog
          // The live row: the pill's `roleChanged` and the list refresh after a save.
          user={query.data?.find((row) => row.id === dialog.row.id) ?? dialog.row}
          farms={overrideFarms(dialog.row)}
          initialFarmId={
            overrideFarms(dialog.row).find((item) => item.id === farm?.id)?.id ??
            overrideFarms(dialog.row)[0]?.id ??
            ''
          }
          onClose={close}
        />
      )}
      {dialog.kind === 'edit' && (
        // The live row: an account action (unlock) changes its status and token while the form is open.
        <UserFormDialog
          row={query.data?.find((row) => row.id === dialog.row.id) ?? dialog.row}
          onClose={close}
        />
      )}
    </>
  );
}
