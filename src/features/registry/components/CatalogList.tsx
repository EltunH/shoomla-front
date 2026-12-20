import { Pencil, Rows3 } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { termVars, useSelectedFarm, useTerm } from '@/features/farm-scope';
import { cn } from '@/shared/lib/cn';
import {
  Button,
  EmptyState,
  ErrorState,
  IconButton,
  ListSkeleton,
  Table,
  TableHead,
  Td,
  Th,
  Tr,
} from '@/shared/ui';
import type { useCatalogListQuery } from '../api/catalogApi';
import { cardLine, compareCells, truncate } from '../partyFields';
import { useRegistrySortStore } from '../store/useRegistrySortStore';
import type { CatalogRow, CatalogTab, StatusMode } from '../types';
import { CatalogActiveSwitch } from './CatalogActiveSwitch';

type CatalogListProps<R extends CatalogRow, F> = {
  tab: CatalogTab<R, F>;
  query: ReturnType<typeof useCatalogListQuery<R, F>>;
  search: string;
  /** The chip strip's narrowing (products' category); none = every row. */
  filter?: ((row: R) => boolean) | undefined;
  statusMode: StatusMode;
  /** The write mode of the tab's own cell (varieties' palette): the status mode before a read role's status text. */
  cellMode: StatusMode;
  /** Opens the detail; none on a tab without one (losses, P:10026): plain text cells, a click opens nothing. */
  onOpen?: ((row: R) => void) | undefined;
  onEdit: (row: R) => void;
};

const cardHead = (name: string, details: string) => (
  <>
    <span className="block text-input font-bold text-ink">{name}</span>
    {details && <span className="mt-0.5 block text-label text-muted">{details}</span>}
  </>
);

/**
 * The catalogue list: loading, error and empty states, then the table (desktop) or the cards (phone). The whole list is
 * loaded; the search filters it like the prototype (P:17104: the lower-cased joined cell texts contain the trimmed
 * lower-cased query, no İ/I folding) and the sort is the Registry's one column sort (P:9755-9760, P:10054-10059).
 */
export function CatalogList<R extends CatalogRow, F>({
  tab,
  query,
  search,
  filter,
  statusMode,
  cellMode,
  onOpen,
  onEdit,
}: CatalogListProps<R, F>) {
  const { t } = useTranslation();
  const terms = termVars(useTerm());
  const { farm, farms } = useSelectedFarm();
  const { sort, setSort } = useRegistrySortStore();

  if (query.isPending) return <ListSkeleton />;
  if (query.isError) {
    return (
      <div className="p-4">
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      </div>
    );
  }

  const columns = tab.columns(
    t,
    terms,
    (farmId) => farms.find((item) => item.id === farmId)?.name ?? '',
    farm === null,
  );
  // A base unit has no status at all, a base loss reason has its switch (P:10048); the text mode reads like the
  // prototype's level-1 cell (P:9747).
  const hasStatus = (row: R) => row.systemKey === null || tab.baseSwitch;
  // A system row says why it has no switch, to every role (tasks' «sistem qeydi — söndürülmür», P:9744).
  const lockedText = (row: R) => (statusMode === 'none' ? null : tab.lockedStatus?.(row, t));
  // A tab's own status text (staff: «İşdən çıxıb · {day}», P:10048) is searched and shown in every mode but a read
  // role's; the text mode says «aktiv» / «deaktiv» otherwise.
  const ownStatus = (row: R) => (statusMode === 'none' ? null : (tab.status?.text(row, t) ?? null));
  const statusText = (row: R) =>
    lockedText(row) ??
    (statusMode === 'none' || !hasStatus(row)
      ? ''
      : (ownStatus(row) ??
        (statusMode === 'text'
          ? t(
              row.active
                ? 'registry.catalog.statusText.active'
                : 'registry.catalog.statusText.inactive',
            )
          : '')));
  // A writers-only cell (staff «Kassa icazəsi») is not a read role's column (P:9756); some sit after the status.
  const shownCells = (tab.cells ?? []).filter((cell) => !cell.writersOnly || cellMode !== 'none');
  const cellsBefore = shownCells.filter((cell) => !cell.afterStatus);
  const cellsAfter = shownCells.filter((cell) => cell.afterStatus);
  const cellsOf = (row: R) => columns.map((column) => truncate(column.text(row)));
  const needle = search.trim().toLowerCase();
  const kept = filter ? query.data.filter(filter) : query.data;
  const found = needle
    ? kept.filter((row) =>
        [...cellsOf(row), statusText(row)].join(' ').toLowerCase().includes(needle),
      )
    : kept;
  const active = sort?.tab === tab.segment ? sort : null;
  const sortIndex = columns.findIndex((column) => column.id === active?.column);
  // The status column (switch or text) compares as '' like the prototype's switch cell (P:10056).
  const rows =
    active && sortIndex >= 0
      ? found.toSorted(
          (a, b) =>
            (active.dir === 'desc' ? -1 : 1) *
            compareCells(cellsOf(a)[sortIndex] ?? '', cellsOf(b)[sortIndex] ?? ''),
        )
      : found;
  // Unsorted → asc → desc → off (P:9760).
  const onSort = (column: string) =>
    setSort(
      active?.column !== column
        ? { tab: tab.segment, column, dir: 'asc' }
        : active.dir === 'asc'
          ? { tab: tab.segment, column, dir: 'desc' }
          : null,
    );
  if (rows.length === 0) {
    return (
      <div className="p-4">
        <EmptyState
          icon={<Rows3 aria-hidden className="size-[22px]" />}
          title={t(needle || filter ? 'registry.noMatches' : 'registry.empty')}
        />
      </div>
    );
  }

  const hasSwitch = (row: R) => statusMode === 'switch' && hasStatus(row) && !lockedText(row);
  // The tab's own switch (staff: it asks the leave day and shows it), else the frame one.
  const statusSwitch = (row: R) =>
    tab.status ? <tab.status.Cell row={row} /> : <CatalogActiveSwitch tab={tab} row={row} />;
  // The pencil is a user row's only (P:10049), a base row's too where the tab edits it (varieties, P:9730).
  const isWritable = (row: R) =>
    statusMode === 'switch' && (row.systemKey === null || tab.baseEdit === true);
  const isDimmed = (row: R) => statusMode === 'switch' && !row.active;
  // A labelled header sorts on click; « ↑» / « ↓» after the label; the whole cell is the target (P:2835, P:9759).
  const head = (id: string, label: string) => (
    <Th
      key={id}
      className="relative cursor-pointer select-none"
      aria-sort={
        active?.column === id ? (active.dir === 'asc' ? 'ascending' : 'descending') : undefined
      }
    >
      <button
        type="button"
        onClick={() => onSort(id)}
        className="cursor-pointer uppercase select-none after:absolute after:inset-0"
      >
        {label}
        {active?.column === id && (active.dir === 'asc' ? ' ↑' : ' ↓')}
      </button>
    </Th>
  );

  // Every text cell opens the detail (P:10026-10029), or only the name (tasks, P:9941); the first one holds the keyboard
  // target, whose click bubbles to its cell. A tab without a detail keeps plain 400 #475569 cells.
  const opensFrom = (index: number) => onOpen && (index === 0 || !tab.detailFromName);
  const table = (
    <Table>
      <TableHead>
        <tr>
          {columns.map((column) => head(column.id, column.label))}
          {cellsBefore.map((cell) => head(cell.id, cell.label(t)))}
          {statusMode !== 'none' && head('status', t('registry.columns.status'))}
          {cellsAfter.map((cell) => head(cell.id, cell.label(t)))}
          {statusMode === 'switch' && (
            // `relative`: the sr-only label stays inside the sideways scroller on a phone (tasks, P:10066).
            <Th className="relative">
              <span className="sr-only">{t('registry.columns.actions')}</span>
            </Th>
          )}
        </tr>
      </TableHead>
      <tbody>
        {rows.map((row) => (
          <Tr key={row.id} isDimmed={isDimmed(row)}>
            {cellsOf(row).map((text, index) =>
              opensFrom(index) ? (
                <Td
                  key={columns[index]?.id}
                  className={cn('cursor-pointer', index === 0 && 'font-semibold text-ink')}
                  onClick={() => onOpen?.(row)}
                >
                  {index === 0 ? (
                    <button type="button" className="text-start">
                      {text}
                    </button>
                  ) : (
                    text
                  )}
                </Td>
              ) : (
                <Td key={columns[index]?.id}>{text}</Td>
              ),
            )}
            {cellsBefore.map((cell) => (
              <Td key={cell.id}>
                <cell.Cell row={row} mode={cellMode} />
              </Td>
            ))}
            {statusMode === 'text' && <Td>{statusText(row)}</Td>}
            {statusMode === 'switch' && (
              <Td>{hasSwitch(row) ? statusSwitch(row) : lockedText(row)}</Td>
            )}
            {cellsAfter.map((cell) => (
              <Td key={cell.id}>
                <cell.Cell row={row} mode={cellMode} />
              </Td>
            ))}
            {statusMode === 'switch' && (
              <Td>
                {isWritable(row) && (
                  <IconButton
                    variant="row"
                    size="sm"
                    label={`${t('common.actions.edit')}: ${tab.name?.(row, t) ?? row.name}`}
                    title={t('common.actions.edit')}
                    icon={<Pencil className="size-[13px]" />}
                    onClick={() => onEdit(row)}
                  />
                )}
              </Td>
            )}
          </Tr>
        ))}
      </tbody>
    </Table>
  );
  // The tasks table at every width (P:10066): the shared Table scrolls sideways inside the card.
  if (tab.phoneTable) return table;

  return (
    <>
      <div className="hidden md:block">{table}</div>
      <div className="md:hidden">
        {/* Phone cards (< 820, P:2833, P:10066-10068); the app keeps the switch on a writable card (G-25). */}
        <ul aria-label={t('registry.catalog.cardsLabel')} className="flex flex-col gap-2 p-[10px]">
          {rows.map((row) => {
            const [name = '', ...rest] = cellsOf(row);
            // A system row's card adds its lock text to the line, the pill stays (fin categories, live 390); a
            // tab's own status text when no switch shows it (staff leaver, P:10066), and the cells' card texts.
            const details = cardLine([
              ...rest,
              lockedText(row) ?? null,
              hasSwitch(row) ? null : ownStatus(row),
              ...shownCells.map((cell) =>
                cell.cardAside ? null : (cell.cardText?.(row, t) ?? null),
              ),
            ]);
            const aside = shownCells.find((cell) => cell.cardAside);
            // A click anywhere on the card opens the detail (`rc.open` on the card, P:2833); the head button is the
            // keyboard path, its click bubbles to the card.
            const head = onOpen ? (
              <button type="button" className="min-w-0 text-start">
                {cardHead(name, details)}
              </button>
            ) : (
              <div className="min-w-0">{cardHead(name, details)}</div>
            );
            // The switch, its confirm (a portal, its clicks bubble through React), «Redaktə» and the aside cell do
            // their own job and do not open the detail.
            const own = (node: ReactNode) => (
              // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
              <span className="contents" onClick={(event) => event.stopPropagation()}>
                {node}
              </span>
            );
            return (
              // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
              <li
                key={row.id}
                onClick={onOpen ? () => onOpen(row) : undefined}
                className={cn(
                  'flex flex-col gap-2 rounded-card-sm border border-border bg-surface px-[14px] py-3',
                  onOpen && 'cursor-pointer',
                  isDimmed(row) && 'opacity-60',
                )}
              >
                {aside ? (
                  <div className="flex items-start justify-between gap-3">
                    {head}
                    <span className="shrink-0">
                      {own(<aside.Cell row={row} mode={cellMode} />)}
                    </span>
                  </div>
                ) : (
                  head
                )}
                <div className="flex items-center gap-3">
                  {/* Status pill (P:10067-10068): 11.5px / 700, #15803d on #f0fdf4, off #94a3b8 on #f1f5f9. */}
                  <span
                    className={cn(
                      'rounded-full px-[10px] py-[3px] text-badge font-bold',
                      row.active ? 'bg-brand-50 text-brand-700' : 'bg-divider text-subtle',
                    )}
                  >
                    {t(row.active ? 'common.status.active' : 'common.status.inactive')}
                  </span>
                  {hasSwitch(row) && own(statusSwitch(row))}
                  {isWritable(row) &&
                    own(
                      <Button
                        variant="secondary"
                        className="ms-auto min-h-11 px-[14px] text-body"
                        onClick={() => onEdit(row)}
                      >
                        {t('registry.cardEdit')}
                      </Button>,
                    )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
