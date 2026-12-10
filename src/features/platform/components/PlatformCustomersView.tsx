import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { PLATFORM_ROUTES } from '@/shared/config/routes';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatHectares, formatManat } from '@/shared/lib/format';
import { saveText } from '@/shared/lib/saveText';
import { useInFlight } from '@/shared/lib/useInFlight';
import {
  Badge,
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
import {
  CROP_CODES,
  cropLabel,
  orgStatusLabel,
  orgStatusTone,
  platformExportError,
} from '../lib/platformFormat';
import type { OrgStatus } from '../schemas';
import { CreateOrganizationDialog } from './CreateOrganizationDialog';
import { PlatformPager } from './PlatformPager';

type ChipKey = 'ALL' | OrgStatus | 'ATTENTION';
type SortKey = 'area' | 'sales' | 'lastLogin' | 'paidUntil' | 'name';

const HEALTH_DOT = {
  OK: 'bg-brand-500',
  ATTENTION: 'bg-amber-500',
  RISK: 'bg-red-500',
} as const;

export function PlatformCustomersView() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [chip, setChip] = useState<ChipKey>('ALL');
  const [crop, setCrop] = useState('');
  const [sort, setSort] = useState<SortKey>('area');
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const exporting = useInFlight();

  // From one character, as P:897 (BR-171 amended; SI-9).
  const queryQ = search.trim().slice(0, 100) || undefined;
  const queryStatus =
    chip === 'ACTIVE' || chip === 'TRIAL' || chip === 'SUSPENDED' ? chip : undefined;
  const queryAttention = chip === 'ATTENTION' ? true : undefined;

  const queryParams = {
    q: queryQ,
    status: queryStatus,
    attention: queryAttention,
    crop: crop || undefined,
    sort,
    page,
    limit: 10,
  };

  const listQuery = useQuery({
    queryKey: platformKeys.organizations(queryParams),
    queryFn: ({ signal }) => platformApi.organizations(queryParams, signal),
  });

  function onExport() {
    exporting.run(async () => {
      try {
        const file = await platformApi.exportCsv('organizations', {
          q: queryQ,
          status: queryStatus,
          attention: queryAttention,
          crop: crop || undefined,
          sort,
        });
        saveText(file.fileName ?? 'shoomla-musteriler.csv', file.content);
        await queryClient.invalidateQueries({ queryKey: platformKeys.audit() });
        toast.success(t('platform.customers.exported'));
      } catch (error) {
        toast.error(platformExportError(error, t));
      }
    });
  }

  const counts = listQuery.data?.meta.statusCounts;
  const chips: Array<{ key: ChipKey; label: string; count: number | undefined }> = [
    { key: 'ALL', label: t('platform.customers.chips.all'), count: counts?.all },
    { key: 'ACTIVE', label: t('platform.status.ACTIVE'), count: counts?.active },
    { key: 'TRIAL', label: t('platform.status.TRIAL'), count: counts?.trial },
    { key: 'SUSPENDED', label: t('platform.status.SUSPENDED'), count: counts?.suspended },
    { key: 'ATTENTION', label: t('platform.customers.chips.attention'), count: counts?.attention },
  ];

  // «N müştəri · süzgəcdən sonra M» (P:163, P:924): N from the statistics read, M the list's own total.
  const statsQuery = useQuery({
    queryKey: platformKeys.statistics,
    queryFn: ({ signal }) => platformApi.statistics(signal),
  });
  const cropNames = listQuery.data?.meta.cropNames ?? {};

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('platform.customers.title')}
        subtitle={
          statsQuery.data && listQuery.data
            ? t('platform.customers.countLine', {
                total: statsQuery.data.organizations.total,
                filtered: listQuery.data.meta.total,
              })
            : undefined
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" loading={exporting.pending} onClick={onExport}>
              <Download aria-hidden className="size-4" />
              {t('platform.common.csvExport')}
            </Button>
            <Button onClick={() => setCreating(true)}>
              <Plus aria-hidden className="size-4" />
              {t('platform.customers.newBtn')}
            </Button>
          </div>
        }
      />

      <Card className="space-y-3 p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {chips.map((item) => (
            <button
              key={item.key}
              type="button"
              aria-pressed={chip === item.key}
              onClick={() => {
                setChip(item.key);
                setPage(1);
              }}
              className={cn(
                'inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors',
                chip === item.key
                  ? 'border-brand-600 bg-brand-50 text-brand-700'
                  : 'border-border bg-surface text-muted hover:bg-slate-50 hover:text-ink',
              )}
            >
              <span>{item.label}</span>
              {item.count !== undefined && <span className="tnum opacity-75">({item.count})</span>}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <SearchInput
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            label={t('platform.customers.searchPlaceholder')}
            placeholder={t('platform.customers.searchPlaceholder')}
            inputClassName="min-h-11"
          />
          <Select
            aria-label={t('platform.customers.cropFilter')}
            value={crop}
            onChange={(e) => {
              setCrop(e.target.value);
              setPage(1);
            }}
          >
            <option value="">{t('platform.customers.allCrops')}</option>
            {CROP_CODES.map((code) => (
              <option key={code} value={code}>
                {cropLabel(code, t)}
              </option>
            ))}
          </Select>
          <Select
            aria-label={t('platform.customers.sortLabel')}
            value={sort}
            onChange={(e) => {
              setSort(e.target.value as SortKey);
              setPage(1);
            }}
          >
            <option value="area">{t('platform.customers.sort.area')}</option>
            <option value="sales">{t('platform.customers.sort.sales')}</option>
            <option value="lastLogin">{t('platform.customers.sort.lastLogin')}</option>
            <option value="paidUntil">{t('platform.customers.sort.paidUntil')}</option>
            <option value="name">{t('platform.customers.sort.name')}</option>
          </Select>
        </div>
      </Card>

      {listQuery.isPending ? (
        <ListSkeleton rows={5} />
      ) : listQuery.isError ? (
        <ErrorState error={listQuery.error} onRetry={() => void listQuery.refetch()} />
      ) : listQuery.data.items.length === 0 ? (
        // An empty result keeps the pager with «0» (P:194-198; AGV G-12).
        <Card className="overflow-hidden">
          <div className="p-8">
            <EmptyState title={t('platform.customers.emptyTitle')} />
          </div>
          <PlatformPager
            page={page}
            limit={listQuery.data.meta.limit}
            total={listQuery.data.meta.total}
            onPage={setPage}
          />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHead>
                <Tr>
                  <Th>{t('platform.customers.col.customer')}</Th>
                  <Th>{t('platform.customers.col.status')}</Th>
                  <Th>{t('platform.customers.col.crops')}</Th>
                  <Th className="text-end">{t('platform.customers.col.area')}</Th>
                  <Th className="text-end">{t('platform.customers.col.sales')}</Th>
                  <Th>{t('platform.customers.col.licence')}</Th>
                  <Th>{t('platform.customers.col.lastLogin')}</Th>
                  <Th className="text-end">{t('platform.customers.col.health')}</Th>
                </Tr>
              </TableHead>
              <tbody>
                {listQuery.data.items.map((org) => (
                  <Tr
                    key={org.id}
                    onClick={() => void navigate(PLATFORM_ROUTES.customer(org.id))}
                    className="cursor-pointer hover:bg-slate-50"
                  >
                    <Td>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void navigate(PLATFORM_ROUTES.customer(org.id));
                        }}
                        className="text-start"
                      >
                        <span className="block font-semibold text-ink hover:text-brand-700">
                          {org.name}
                        </span>
                        <span className="block text-xs text-muted">
                          {[org.ownerName, org.region].filter(Boolean).join(' · ')}
                        </span>
                      </button>
                    </Td>
                    <Td>
                      <Badge tone={orgStatusTone(org.status)}>
                        {orgStatusLabel(org.status, t)}
                      </Badge>
                    </Td>
                    <Td className="text-xs text-muted">
                      {org.crops.length > 0
                        ? org.crops.map((c) => cropLabel(c, t, cropNames)).join(', ')
                        : '—'}
                    </Td>
                    <Td className="text-end tnum">{formatHectares(org.areaM2)} ha</Td>
                    <Td className="text-end tnum">{formatManat(org.salesAmount)}</Td>
                    <Td className="text-xs">
                      {/* B-22 (Q733, BR-171): paid-until over the farms, amber at the limit (P:187-188). */}
                      <span className="block font-medium text-ink tnum">
                        {org.status === 'TRIAL' && org.trialUntil
                          ? t('platform.licences.trialOn', { date: formatDate(org.trialUntil) })
                          : org.licence.paidUntil
                            ? formatDate(org.licence.paidUntil)
                            : '—'}
                      </span>
                      <span
                        className={cn(
                          'tnum',
                          org.activeFarmCount >= org.farmLimit ? 'text-amber-700' : 'text-muted',
                        )}
                      >
                        {org.activeFarmCount} / {org.farmLimit}
                      </span>
                    </Td>
                    <Td className="text-xs text-muted tnum">
                      {org.lastLoginAt ? formatDate(org.lastLoginAt) : '—'}
                    </Td>
                    <Td className="text-end">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink">
                        <span
                          aria-hidden
                          className={cn(
                            'inline-block size-2.5 rounded-full',
                            HEALTH_DOT[org.health],
                          )}
                        />
                        {t(`platform.health.${org.health}`)}
                      </span>
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </div>

          <PlatformPager
            page={page}
            limit={listQuery.data.meta.limit}
            total={listQuery.data.meta.total}
            onPage={setPage}
          />
        </Card>
      )}

      {creating && <CreateOrganizationDialog open onClose={() => setCreating(false)} />}
    </div>
  );
}
