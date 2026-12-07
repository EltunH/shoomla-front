import { useQueryClient } from '@tanstack/react-query';
import { CalendarX, Download, Lock, TriangleAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { allowsToggle } from '@/features/auth';
import { ExportDrawer } from '@/features/exports';
import { useAccess, useSelectedFarm } from '@/features/farm-scope';
import { farmScopeQuery } from '@/shared/api';
import { env } from '@/shared/config/env';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { cn } from '@/shared/lib/cn';
import { formatNumber } from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, ErrorState, Input, ListSkeleton, PageHeader, Select } from '@/shared/ui';
import {
  AUDIT_PAGE,
  auditKeys,
  auditSearch,
  filterQuery,
  searchQuery,
  useAuditQuery,
  type AuditSort,
  type AuditSortKey,
} from '../api/auditApi';
import { AUDIT_SOURCES, backendOperation, moduleLabel, OPERATION_KEYS } from '../labels';
import type { AuditEntry } from '../schemas';
import { defaultWindow, instantOf } from '../window';
import { AuditDetail } from './AuditDetail';
import { AuditTable } from './AuditTable';

// The bar's inputs (P:2850-2854): border `#e2e8f0`, radius 8, 12.5px.
const BAR_CONTROL = 'min-h-0 rounded-[8px] py-[6px] text-compact';
// The filter selects (owner Q677 b, no prototype): two share a 390 line, 170 wide from `sm` up.
const FILTER_SELECT = 'min-w-[140px] flex-1 px-[9px] sm:w-[170px] sm:flex-none';

/** One choice per word, its value every code with that word as a comma list. */
function choicesOf<Code extends string>(codes: readonly Code[], word: (code: Code) => string) {
  const byWord = new Map<string, string[]>();
  for (const code of codes) byWord.set(word(code), [...(byWord.get(word(code)) ?? []), code]);
  return [...byWord].map(([label, group]) => ({ label, value: group.join(',') }));
}

/** The rows of every page read, each once: a row written between two reads shifts the pages by one (repo :76). */
function uniqueRows(pages: { items: AuditEntry[] }[] | undefined) {
  const seen = new Set<string>();
  return (pages ?? [])
    .flatMap((page) => page.items)
    .filter((row) => !seen.has(row.id) && Boolean(seen.add(row.id)));
}

/**
 * «Audit jurnalı» `/audit` (map `wiki/prototype/Audit Logic.md` §1-§4): the page head with «İxrac» (P:8668, P:16620),
 * then one card with the filter bar (P:2847-2861, plus the backend's module / operation / «Rədd» filters, owner Q677 b)
 * and the journal of `GET /v1/audit`. The backend picks the reader's rows (role, farms) and filters them; the header
 * orchard narrows them (owner Q678 b). No read-only banner (P:16791).
 */
export function AuditView() {
  const { t } = useTranslation();
  const [range, setRange] = useState(defaultWindow);
  const [search, setSearch] = useState('');
  const typed = useDebouncedValue(search, 300);
  // Typing waits 300 ms; an emptied field applies at once. Fewer than three letters or digits in a row: no search, a
  // hint (owner Q676 a; the backend refuses such a `q`).
  const term = search.trim() === '' ? '' : typed.trim();
  const q = auditSearch(term);
  // The head sort lives in the page: the filters and «× Təmizlə» keep it (LG2-11).
  const [sort, setSort] = useState<AuditSort | null>(null);
  const [detail, setDetail] = useState<AuditEntry | null>(null);
  // The «Bax» of the open row, kept after the close: focus returns there once the card is gone (LG4-28).
  const [view, setView] = useState<HTMLElement | null>(null);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const access = useAccess();
  const { farm, farmId } = useSelectedFarm();
  const [module, setModule] = useState('');
  const [operation, setOperation] = useState('');
  const [rejected, setRejected] = useState(false);
  const filter = { farmId, module, operation, rejected };
  const queryClient = useQueryClient();
  // The rows asked for (P:10178): 50, then 50 more per click; a new search, orchard or filter starts at 50 again
  // (P:17146, OA1-11), a date, the sort and «× Təmizlə» keep them (P:17144, P:17145, live P).
  const scopeOf = (text: string, ...rest: unknown[]) => JSON.stringify([text, farmId, ...rest]);
  const scope = scopeOf(q, module, operation, rejected);
  const [asked, setAsked] = useState({ scope, rows: AUDIT_PAGE });
  if (asked.scope !== scope) setAsked({ scope, rows: AUDIT_PAGE });
  const wanted = asked.scope === scope ? asked.rows : AUDIT_PAGE;
  // P:10132: from after to is shown, not sent (the backend refuses it, rule 3.15.5-range).
  const reversed = range.from > range.to;
  const journal = useAuditQuery({ ...range, q, sort, ...filter }, !reversed);
  const { hasNextPage, isFetching, isFetchNextPageError, isFetchingNextPage, fetchNextPage } =
    journal;
  const meta = journal.data?.pages.at(-1)?.meta;
  const loaded = uniqueRows(journal.data?.pages);
  const shown = loaded.slice(0, wanted);
  const short = loaded.length < wanted && hasNextPage;
  const more = useInFlight();

  // After a date or sort change (or a window read before with fewer rows) the pages up to the rows asked for are read
  // again, one after another; a failed page waits for «Yenidən cəhd et».
  useEffect(() => {
    if (short && !isFetching && !isFetchNextPageError) void fetchNextPage({ cancelRefetch: false });
  }, [short, isFetching, isFetchNextPageError, fetchNextPage]);

  const showMore = () => {
    const rows = shown.length + AUDIT_PAGE;
    // Rows read before (a window or search read again): shown at once, no request, so no busy flash.
    if (loaded.length >= rows || !hasNextPage) {
      setAsked({ scope, rows });
      return;
    }
    more.run(() => {
      setAsked({ scope, rows });
      return fetchNextPage({ cancelRefetch: false });
    });
  };
  const retryPage = () => more.run(() => fetchNextPage({ cancelRefetch: false }));
  const sortBy = (key: AuditSortKey) =>
    // P:9025-9031: the same key while ascending turns descending, anything else ascending.
    setSort((current) => ({
      key,
      dir: current?.key === key && current.dir === 'asc' ? 'desc' : 'asc',
    }));
  const rest = meta ? meta.total - shown.length : 0;

  const empty = (
    // P:2862-2867: the block on any empty result, a reversed range too.
    <div className="flex flex-col items-center gap-[9px] px-5 py-9">
      <CalendarX aria-hidden className="size-8 text-disabled" />
      <p className="text-body font-semibold text-muted">{t('audit.empty')}</p>
    </div>
  );

  return (
    <>
      <PageHeader
        title={t('shell.nav.audit')}
        subtitle={t('audit.subtitle')}
        actions={
          // P:16620: the export views show one green «İxrac» (LG4-31).
          <Button size="page" onClick={() => setIsExportOpen(true)}>
            <Download aria-hidden className="size-[15px]" />
            {t('audit.export')}
          </Button>
        }
      />
      <section className="overflow-hidden rounded-card border border-border bg-surface">
        <div className="flex flex-wrap items-center gap-[9px] border-b border-divider px-5 py-[14px] text-body text-muted">
          <Lock aria-hidden className="size-[15px] text-brand-600" />
          <span>{t('audit.immutable')}</span>
          {/* The backend's filters (owner Q677 b, no prototype): at 1280 right on the lock text's line, at 390 a line of
              their own where the two selects share the width (OA1-14, OA1-15). */}
          <div className="ms-auto flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <Select
              value={module}
              onChange={(event) => setModule(event.target.value)}
              aria-label={t('audit.heads.module')}
              className={cn(BAR_CONTROL, FILTER_SELECT)}
            >
              <option value="">{t('audit.filters.moduleAll')}</option>
              {choicesOf(AUDIT_SOURCES, (code) => moduleLabel(code, t)).map((choice) => (
                <option key={choice.value} value={choice.value}>
                  {choice.label}
                </option>
              ))}
            </Select>
            <Select
              value={operation}
              onChange={(event) => setOperation(event.target.value)}
              aria-label={t('audit.heads.operation')}
              className={cn(BAR_CONTROL, FILTER_SELECT)}
            >
              <option value="">{t('audit.filters.operationAll')}</option>
              {choicesOf(OPERATION_KEYS, (key) => t(`audit.operations.${key}`))
                // Owner Q718 b: the real backend filters one exact code until BR-156.
                .filter(
                  (choice) =>
                    env.isApiMocking || backendOperation(choice.value.split(',')) !== null,
                )
                .map((choice) => (
                  <option key={choice.value} value={choice.value}>
                    {choice.label}
                  </option>
                ))}
            </Select>
            {/* PATTERNS §5 filter chip: on brand green, off white. */}
            <button
              type="button"
              aria-pressed={rejected}
              onClick={() => setRejected(!rejected)}
              className={cn(
                'flex-none cursor-pointer rounded-full border px-[14px] py-[6px] text-compact font-semibold pointer-coarse:min-h-11',
                rejected
                  ? 'border-brand-600 bg-brand-50 text-brand-700'
                  : 'border-border bg-surface text-ink-3',
              )}
            >
              {t('audit.filters.rejected')}
            </button>
          </div>
          <div className="ms-auto flex flex-wrap items-center gap-2">
            <div className="flex flex-col gap-1">
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t('audit.search')}
                aria-label={t('audit.search')}
                aria-describedby={term !== '' && q === '' ? 'audit-search-hint' : undefined}
                // dto :44: the backend takes 100 characters at most.
                maxLength={100}
                className={cn(BAR_CONTROL, 'w-[210px] px-[10px]')}
              />
              {term !== '' && q === '' && (
                <p id="audit-search-hint" className="w-[210px] text-caption text-muted">
                  {t('audit.searchHint')}
                </p>
              )}
            </div>
            <span className="text-label font-semibold text-muted">{t('audit.dateLabel')}</span>
            <Input
              type="date"
              value={range.from}
              // A cleared field falls back to the default day and shows it (P:10123-10125).
              onChange={(event) =>
                setRange({ ...range, from: event.target.value || defaultWindow().from })
              }
              aria-label={t('audit.from')}
              className={cn(BAR_CONTROL, 'w-auto px-[9px]')}
            />
            <span aria-hidden className="text-disabled">
              —
            </span>
            <Input
              type="date"
              value={range.to}
              onChange={(event) =>
                setRange({ ...range, to: event.target.value || defaultWindow().to })
              }
              aria-label={t('audit.to')}
              className={cn(BAR_CONTROL, 'w-auto px-[9px]')}
            />
            {reversed && (
              // P:2855-2857.
              <span className="inline-flex items-center gap-[5px] rounded-chip border border-danger-border bg-danger-tint px-[10px] py-1 text-badge font-bold text-danger-strong">
                <TriangleAlert aria-hidden className="size-3" />
                {t('audit.rangeReversed')}
              </span>
            )}
            {(reversed || meta) && (
              <span className="rounded-chip bg-brand-100 px-[10px] py-1 text-badge font-bold text-brand-700 tnum">
                {t('audit.count', {
                  shown:
                    !meta || reversed
                      ? '0'
                      : meta.totalCapped
                        ? `${formatNumber(meta.total)}+`
                        : String(meta.total),
                  // The unfiltered total is the backend's (BR-119, AN-347): «—» until it is sent; capped like
                  // the first figure (LGF3-1).
                  all:
                    meta?.totalAll === undefined || reversed
                      ? '—'
                      : meta.totalAllCapped
                        ? `${formatNumber(meta.totalAll)}+`
                        : String(meta.totalAll),
                })}
                {!reversed && rest > 0 && t('audit.shown', { n: shown.length })}
              </span>
            )}
            {/* Always shown, the default window too (P:2859); the sort and the rows asked for stay (P:17145). */}
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setRange(defaultWindow());
                setModule('');
                setOperation('');
                setRejected(false);
                setAsked({ scope: scopeOf('', '', '', false), rows: wanted });
              }}
              className="cursor-pointer rounded-[8px] border border-border bg-surface px-[11px] py-[6px] text-label font-semibold text-ink-3"
            >
              {t('audit.clear')}
            </button>
          </div>
        </div>
        {reversed ? (
          empty
        ) : journal.isPending ? (
          <ListSkeleton />
        ) : !journal.data ? (
          <div className="p-4">
            <ErrorState error={journal.error} onRetry={() => void journal.refetch()} />
          </div>
        ) : shown.length === 0 ? (
          empty
        ) : (
          <>
            <AuditTable
              rows={shown}
              sort={sort}
              onSort={sortBy}
              onOpen={(row, opener) => {
                setDetail(row);
                setView(opener);
              }}
            />
            {isFetchNextPageError && !isFetchingNextPage ? (
              // The rows read stay; the failed page is offered again in the button's place.
              <div className="border-t border-divider p-4">
                <ErrorState error={journal.error} onRetry={retryPage} />
              </div>
            ) : (
              rest > 0 &&
              (shown.length < loaded.length || hasNextPage) && (
                // P:2889, P:10177-10179.
                <div className="flex justify-center border-t border-divider p-[14px]">
                  <Button
                    variant="secondary"
                    loading={more.pending || isFetchingNextPage}
                    // The second click of a double click (`detail` 2) is no second step, also when the rows were
                    // read before and no request holds the button (live P: double click 50 → 100).
                    onClick={(event) => {
                      if (event.detail < 2) showMore();
                    }}
                    className="min-h-11 px-[18px] py-[10px] text-body"
                  >
                    {t('audit.more', {
                      n: Math.min(AUDIT_PAGE, rest),
                      rest: meta?.totalCapped ? `${String(rest)}+` : String(rest),
                    })}
                  </Button>
                </div>
              )
            )}
          </>
        )}
      </section>
      <AuditDetail row={detail} returnTo={view} onClose={() => setDetail(null)} />
      {isExportOpen && (
        <ExportDrawer
          // No type asked: the drawer starts at `fin` (P:16620, P:14232-14233, live X).
          initialType="fin"
          farmName={farm?.name ?? null}
          query={farmScopeQuery(farmId)}
          // The journal file is the page's current filter (lg.md «sual olmayanlar», vault 3.15.3), the header orchard
          // and the bar's filters too (owner Q678 b, Q677 b). A reversed range is sent as shown: the backend refuses it
          // (count «—», B4-24).
          typeQuery={{
            audit: {
              from: instantOf(range.from, 'start'),
              to: instantOf(range.to, 'end'),
              // `q` and, on the mock, the codes its words name (BR-123, LGF1-6).
              ...searchQuery(q),
              ...filterQuery(filter),
            },
          }}
          seesMoney={allowsToggle(access, 'finance.SEE_MONEY')}
          onClose={() => {
            setIsExportOpen(false);
            // The file writes its own journal row (P:14284): the open journal reads it.
            void queryClient.invalidateQueries({ queryKey: auditKeys.all });
          }}
        />
      )}
    </>
  );
}
