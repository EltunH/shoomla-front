import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { PLATFORM_ROUTES } from '@/shared/config/routes';
import { formatDateTime } from '@/shared/lib/format';
import { Badge, Table, TableHead, Td, Th, Tr } from '@/shared/ui';
import {
  auditActionTone,
  formatPlatformAuditDetailWithReason,
  sessionModeLabel,
} from '../lib/platformFormat';
import type { PlatformAuditRow } from '../schemas';

/**
 * Platform journal rows: time, admin, action, customer, mode, detail. The journal page and the «Sessiyalar» history
 * draw the same row (`aRow`, P:1019-1020, P:410-425).
 */
export function PlatformAuditTable({ rows }: { rows: PlatformAuditRow[] }) {
  const { t } = useTranslation();
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHead>
          <Tr>
            <Th>{t('platform.audit.col.time')}</Th>
            <Th>{t('platform.audit.col.admin')}</Th>
            <Th>{t('platform.audit.col.action')}</Th>
            <Th>{t('platform.audit.col.customer')}</Th>
            <Th>{t('platform.audit.col.mode')}</Th>
            <Th>{t('platform.audit.col.detail')}</Th>
          </Tr>
        </TableHead>
        <tbody>
          {rows.map((row) => (
            <Tr key={row.id}>
              <Td className="text-xs text-muted tnum">{formatDateTime(row.occurredAt)}</Td>
              <Td className="font-medium text-ink">{row.platformAdminName}</Td>
              <Td>
                <Badge tone={auditActionTone(row.action)}>
                  {t(`platform.audit.actions.${row.action}`, { defaultValue: row.action })}
                </Badge>
              </Td>
              <Td>
                {row.orgId && row.orgName ? (
                  <Link
                    to={PLATFORM_ROUTES.customer(row.orgId)}
                    className="font-medium text-ink hover:text-brand-700"
                  >
                    {row.orgName}
                  </Link>
                ) : (
                  '—'
                )}
              </Td>
              <Td>
                {row.mode ? (
                  <Badge tone={row.mode === 'A' ? 'success' : 'danger'}>
                    {sessionModeLabel(row.mode, t)}
                  </Badge>
                ) : (
                  '—'
                )}
              </Td>
              <Td className="text-xs text-muted">{formatPlatformAuditDetailWithReason(row, t)}</Td>
            </Tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
}
