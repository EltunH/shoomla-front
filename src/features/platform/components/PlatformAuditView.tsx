import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { PLATFORM_ROUTES } from '@/shared/config/routes';
import { formatDateTime } from '@/shared/lib/format';
import { saveText } from '@/shared/lib/saveText';
import { useInFlight } from '@/shared/lib/useInFlight';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  ListSkeleton,
  PageHeader,
  SearchInput,
  Select,
  Table,
  TableHead,
  Td,
  Th,
  Tr,
  toast,
} from '@/shared/ui';
import { platformApi, platformKeys } from '../api/platformApi';

type ActionFilter =
  | 'ALL'
  | 'SESSIONS'
  | 'SILENT_B'
  | 'imp_change'
  | 'lic'
  | 'status'
  | 'note'
  | 'login'
  | 'export'
  | 'org_create'
  | 'org_update'
  | 'invite';

export function PlatformAuditView() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<ActionFilter>('ALL');
  const [page, setPage] = useState(1);
  const exporting = useInFlight();

  const trimmedQ = search.trim().slice(0, 100);
  const q = trimmedQ.length >= 2 ? trimmedQ : undefined;
  const action =
    filter === 'SESSIONS'
      ? 'imp_start,imp_extend,imp_end'
      : filter === 'ALL' || filter === 'SILENT_B'
        ? undefined
        : filter;
  const mode = filter === 'SILENT_B' ? ('B' as const) : undefined;

  const queryParams = { q, action, mode, page, limit: 25 };

  const auditQuery = useQuery({
    queryKey: platformKeys.audit(queryParams),
    queryFn: ({ signal }) => platformApi.audit(queryParams, signal),
  });

  function onExport() {
    exporting.run(async () => {
      try {
        const file = await platformApi.exportCsv('platform-audit', { q, action, mode });
        saveText(file.fileName ?? 'shoomla-platform-audit.csv', file.content);
        await queryClient.invalidateQueries({ queryKey: ['platform', 'audit'] });
        toast.success(t('platform.customers.exported'));
      } catch {
        toast.error(t('platform.customers.exportFailed'));
      }
    });
  }

  const totalPages = auditQuery.data
    ? Math.max(1, Math.ceil(auditQuery.data.meta.total / auditQuery.data.meta.limit))
    : 1;

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('platform.audit.title')}
        subtitle={t('platform.audit.subtitle')}
        actions={
          <Button variant="secondary" loading={exporting.pending} onClick={onExport}>
            <Download aria-hidden className="size-4" />
            {t('platform.common.csvExport')}
          </Button>
        }
      />

      <Card className="grid grid-cols-1 gap-2 p-4 sm:grid-cols-2">
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          label={t('platform.audit.searchPlaceholder')}
          placeholder={t('platform.audit.searchPlaceholder')}
        />
        <Select
          aria-label={t('platform.audit.actionFilter')}
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value as ActionFilter);
            setPage(1);
          }}
        >
          <option value="ALL">{t('platform.audit.filters.ALL')}</option>
          <option value="SESSIONS">{t('platform.audit.filters.SESSIONS')}</option>
          <option value="SILENT_B">{t('platform.audit.filters.SILENT_B')}</option>
          <option value="imp_change">{t('platform.audit.filters.imp_change')}</option>
          <option value="lic">{t('platform.audit.filters.lic')}</option>
          <option value="status">{t('platform.audit.filters.status')}</option>
          <option value="note">{t('platform.audit.filters.note')}</option>
          <option value="login">{t('platform.audit.filters.login')}</option>
          <option value="export">{t('platform.audit.filters.export')}</option>
          <option value="org_create">{t('platform.audit.filters.org_create')}</option>
          <option value="org_update">{t('platform.audit.filters.org_update')}</option>
          <option value="invite">{t('platform.audit.filters.invite')}</option>
        </Select>
      </Card>

      {auditQuery.isPending ? (
        <ListSkeleton rows={6} />
      ) : auditQuery.isError ? (
        <ErrorState error={auditQuery.error} onRetry={() => void auditQuery.refetch()} />
      ) : auditQuery.data.items.length === 0 ? (
        <Card className="p-8">
          <EmptyState title={t('platform.audit.empty')} />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHead>
                <Tr>
                  <Th>{t('platform.audit.col.time')}</Th>
                  <Th>{t('platform.audit.col.admin')}</Th>
                  <Th>{t('platform.audit.col.action')}</Th>
                  <Th>{t('platform.audit.col.customer')}</Th>
                  <Th>{t('platform.audit.col.mode')}</Th>
                  <Th>{t('platform.audit.col.reason')}</Th>
                </Tr>
              </TableHead>
              <tbody>
                {auditQuery.data.items.map((row) => (
                  <Tr key={row.id}>
                    <Td className="text-xs text-muted tnum">{formatDateTime(row.at)}</Td>
                    <Td className="font-medium text-ink">{row.platformAdminName}</Td>
                    <Td className="text-xs">
                      {t(`platform.audit.actions.${row.action}`, { defaultValue: row.action })}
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
                    <Td className="text-xs">{row.mode ?? '—'}</Td>
                    <Td className="text-xs text-muted">{row.reason ?? '—'}</Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted">
              <span className="tnum">
                {t('platform.common.pageOf', { page, total: totalPages })}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  {t('platform.common.prev')}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  {t('platform.common.next')}
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
