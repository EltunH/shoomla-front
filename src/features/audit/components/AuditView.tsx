import { CalendarX, Download, Lock } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { formatNumber } from '@/shared/lib/format';
import { Button, ErrorState, Input, ListSkeleton, Modal, PageHeader } from '@/shared/ui';
import { useAuditQuery, type AuditSort, type AuditSortKey } from '../api/auditApi';
import type { AuditEntry } from '../schemas';
import { defaultWindow } from '../window';
import { AuditTable } from './AuditTable';

// The bar's inputs (P:2850-2854): border `#e2e8f0`, radius 8, 12.5px.
const BAR_CONTROL = 'min-h-0 rounded-[8px] py-[6px] text-compact';

/**
 * «Audit jurnalı» `/audit` (map `wiki/prototype/Audit Logic.md` §1-§4): the page head with «İxrac» (P:8668, P:16620),
 * then one card with the filter bar (P:2847-2861) and the journal of `GET /v1/audit`. The backend picks the reader's
 * rows (role, farms); the header orchard does not narrow them (Q678 a). No read-only banner (P:16791).
 */
export function AuditView() {
  const { t } = useTranslation();
  const [range, setRange] = useState(defaultWindow);
  const [search, setSearch] = useState('');
  // The head sort lives in the page: the filters and «× Təmizlə» keep it (LG2-11).
  const [sort, setSort] = useState<AuditSort | null>(null);
  const [detail, setDetail] = useState<AuditEntry | null>(null);
  const journal = useAuditQuery({ ...range, sort });
  // P:9025-9031: the same key while ascending turns descending, anything else ascending.
  const sortBy = (key: AuditSortKey) =>
    setSort((current) => ({
      key,
      dir: current?.key === key && current.dir === 'asc' ? 'desc' : 'asc',
    }));
  const meta = journal.data?.meta;
  const shownCount = journal.data?.items.length ?? 0;

  return (
    <>
      <PageHeader
        title={t('shell.nav.audit')}
        subtitle={t('audit.subtitle')}
        actions={
          // P:16620: the export views show one green «İxrac»; its drawer is LG4.
          <Button size="page">
            <Download aria-hidden className="size-[15px]" />
            {t('audit.export')}
          </Button>
        }
      />
      <section className="overflow-hidden rounded-card border border-border bg-surface">
        <div className="flex flex-wrap items-center gap-[9px] border-b border-divider px-5 py-[14px] text-body text-muted">
          <Lock aria-hidden className="size-[15px] text-brand-600" />
          <span>{t('audit.immutable')}</span>
          <div className="ms-auto flex flex-wrap items-center gap-2">
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('audit.search')}
              aria-label={t('audit.search')}
              className={cn(BAR_CONTROL, 'w-[210px] px-[10px]')}
            />
            <span className="text-label font-semibold text-muted">{t('audit.dateLabel')}</span>
            <Input
              type="date"
              value={range.from}
              onChange={(event) => setRange({ ...range, from: event.target.value })}
              aria-label={t('audit.from')}
              className={cn(BAR_CONTROL, 'w-auto px-[9px]')}
            />
            <span aria-hidden className="text-disabled">
              —
            </span>
            <Input
              type="date"
              value={range.to}
              onChange={(event) => setRange({ ...range, to: event.target.value })}
              aria-label={t('audit.to')}
              className={cn(BAR_CONTROL, 'w-auto px-[9px]')}
            />
            {meta && (
              <span className="rounded-chip bg-brand-100 px-[10px] py-1 text-badge font-bold text-brand-700 tnum">
                {t('audit.count', {
                  shown: meta.totalCapped ? `${formatNumber(meta.total)}+` : String(meta.total),
                  // The unfiltered total is the backend's (BR-119, AN-347): «—» until it is sent.
                  all: meta.totalAll === undefined ? '—' : String(meta.totalAll),
                })}
                {shownCount < meta.total && t('audit.shown', { n: shownCount })}
              </span>
            )}
            {/* Always shown, the default window too (P:2859). */}
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setRange(defaultWindow());
              }}
              className="cursor-pointer rounded-[8px] border border-border bg-surface px-[11px] py-[6px] text-label font-semibold text-ink-3"
            >
              {t('audit.clear')}
            </button>
          </div>
        </div>
        {journal.isPending ? (
          <ListSkeleton />
        ) : journal.isError ? (
          <div className="p-4">
            <ErrorState error={journal.error} onRetry={() => void journal.refetch()} />
          </div>
        ) : shownCount === 0 ? (
          // P:2862-2867: the block on any empty result.
          <div className="flex flex-col items-center gap-[9px] px-5 py-9">
            <CalendarX aria-hidden className="size-8 text-disabled" />
            <p className="text-body font-semibold text-muted">{t('audit.empty')}</p>
          </div>
        ) : (
          <AuditTable rows={journal.data.items} sort={sort} onSort={sortBy} onOpen={setDetail} />
        )}
      </section>
      {/* «Audit qeydinin təfsilatı» (P:446-484): only × closes it (owner Q679 a); its parts are LG4. */}
      <Modal
        open={detail !== null}
        onOpenChange={(open) => {
          if (!open) setDetail(null);
        }}
        title={t('audit.detail.title')}
        width="wide"
        dismissible={false}
      />
    </>
  );
}
