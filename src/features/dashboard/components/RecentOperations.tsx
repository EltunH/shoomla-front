import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { isApiError } from '@/shared/api';
import { termVars, useTerm } from '@/features/farm-scope';
import { useTaskTypesQuery } from '@/features/field-work';
import { useParcelLabel, useProductName } from '@/features/land';
import { useActiveParcels, useArchivedParcels } from '@/features/plantings';
import { formatDate } from '@/shared/lib/format';
import { Badge, ErrorState, Skeleton, Table, TableHead, Td, Th, Tr } from '@/shared/ui';
import { useRecentOperationsQuery } from '../api/dashboardApi';
import type { DashboardRecentItem } from '../schemas';

/** Margin-top 18; white, border, radius 14, overflow hidden (P:420-421). */
const CARD = 'mt-[18px] overflow-hidden rounded-card border border-border bg-surface';
/**
 * The dashboard's own pill tones (`statusBadge`, P:8345-8362, the raw status passed at P:8812): «gözləyir» and
 * «yarımçıq» are the neutral grey here, not the journal's orange (`STATUS_TONE`, P:11058).
 */
const TONE = {
  COMPLETED: 'success',
  CANCELLED: 'danger',
  PENDING: 'neutral',
  PARTIAL: 'neutral',
} as const;

/**
 * «Son əməliyyatlar» (map §8, P:420-442): the journal's latest rows from `GET /v1/dashboard/recent-operations`, in the
 * backend's order, each named from its own farm's catalogues. A reader whose role does not read field work gets 403:
 * the card is not shown (owner Q668 a). No row opens anything (owner Q663 a).
 */
export function RecentOperations({ farmId }: { farmId: string | null }) {
  const { t } = useTranslation();
  const terms = termVars(useTerm());
  const headId = useId();
  const recent = useRecentOperationsQuery(farmId);

  if (recent.isError && isApiError(recent.error) && recent.error.status === 403) return null;
  if (recent.isError)
    return (
      <div data-testid="dashboard-recent" className={`${CARD} p-5`}>
        <ErrorState error={recent.error} onRetry={() => void recent.refetch()} />
      </div>
    );
  if (recent.isPending)
    return (
      <div
        data-testid="dashboard-recent"
        role="status"
        aria-live="polite"
        className={`${CARD} p-5`}
      >
        <span className="sr-only">{t('common.states.loading')}</span>
        <Skeleton className="h-[259px] rounded-card" />
      </div>
    );
  return (
    <section data-testid="dashboard-recent" aria-labelledby={headId} className={CARD}>
      <h2 id={headId} className="border-b border-divider px-5 py-4 text-card-title font-semibold">
        {t('dashboard.recent.title')}
      </h2>
      <Table>
        <TableHead>
          <tr>
            <Th className="py-2.5">{t('dashboard.recent.columns.date')}</Th>
            <Th className="px-3 py-2.5">{t('dashboard.recent.columns.type')}</Th>
            <Th className="px-3 py-2.5">{t('dashboard.recent.columns.parcel', terms)}</Th>
            <Th className="py-2.5">{t('dashboard.recent.columns.status')}</Th>
          </tr>
        </TableHead>
        <tbody>
          {recent.data.items.map((row) => (
            <RecentRow key={row.workEntryId} row={row} />
          ))}
        </tbody>
      </Table>
    </section>
  );
}

/** One row, named from its own farm («Bütün bağlar» mixes farms): task type, parcel and product by id. */
function RecentRow({ row }: { row: DashboardRecentItem }) {
  const { t } = useTranslation();
  const taskTypes = useTaskTypesQuery(row.farmId);
  // One land read per farm, split by status: an archived parcel is named as the «Kvartallar» list names it (gate G-7).
  const active = useActiveParcels(row.farmId);
  const archived = useArchivedParcels(row.farmId);
  const parcelLabel = useParcelLabel(row.farmId);
  const productName = useProductName(row.farmId);
  // A task type deleted since is not listed: the name the row carries.
  const taskName = taskTypes.data?.find((type) => type.id === row.taskTypeId)?.name ?? row.taskName;
  const parcel = [...active.parcels, ...archived.parcels].find((item) => item.id === row.parcelId);
  const parcelName = parcel
    ? t('fieldWork.parcelName', {
        product: productName(parcel.productId, parcel.productName),
        label: parcelLabel(parcel),
      })
    : row.parcelId !== null && row.productName !== null
      ? // Not listed (deleted since): the row's own product and number.
        t('fieldWork.parcelName', {
          product: row.productName,
          label: parcelLabel({ position: row.parcelNo }),
        })
      : '—';

  return (
    // `agri-row` (P:432): the hover tint only; Q663 a: no click, cursor auto.
    <Tr data-recent-row>
      <Td className="py-[11px] text-muted tnum">{formatDate(row.businessDate)}</Td>
      {/* No wrap, as the prototype's cells (live 390: 114 / 79 / 170 / 125 in a 360 table); the app scrolls the table
          inside the card where the prototype clips it. */}
      <Td className="px-3 py-[11px] font-medium whitespace-nowrap text-ink">{taskName}</Td>
      <Td className="px-3 py-[11px] whitespace-nowrap">{parcelName}</Td>
      {/* The prototype's status cell sets no font size (P:437): the page's 16px line around the pill makes the row 45. */}
      <Td className="py-[11px] text-[16px]">
        <Badge tone={TONE[row.status]}>{t(`fieldWork.status.${row.status}`)}</Badge>
      </Td>
    </Tr>
  );
}
