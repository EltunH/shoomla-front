import { ChevronRight } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useToggleSet } from '@/shared/hooks/useToggleSet';
import { cn } from '@/shared/lib/cn';
import { Card } from '@/shared/ui';

/** A batch or disposal line under a material, already formatted. */
export type StockLine = { id: string; label: string; price: string; qty: string };

/** A material row of a state group: the backend total and the backend lines under it. */
export type StockMaterialRow = {
  id: string;
  name: string;
  /** «Bütün bağlar» only (AN-92). */
  farmName: string | null;
  total: string;
  lines: StockLine[];
};

type StockGroupProps = {
  icon: ReactNode;
  /** Icon tile classes in the state colour. */
  tileClassName: string;
  label: string;
  description: string;
  /** «{N} qeyd» from the summary; null while a search narrows the rows (the backend has no figure for that). */
  count: number | null;
  rows: StockMaterialRow[];
  /** Row buttons «Transfer» / «Sayım» (Anbarda group, writers, P:2944-2947). */
  renderActions?: ((row: StockMaterialRow) => ReactNode) | undefined;
};

/** One state group «Anbarda» / «Yararsız» (P:2931-2964): material rows that open to their batch or disposal lines. */
export function StockGroup({
  icon,
  tileClassName,
  label,
  description,
  count,
  rows,
  renderActions,
}: StockGroupProps) {
  const { t } = useTranslation();
  const [open, toggle] = useToggleSet();

  return (
    <Card className="mb-4">
      <div className="flex items-center gap-[11px] border-b border-divider px-5 py-[14px]">
        <span
          className={cn(
            'flex size-[34px] shrink-0 items-center justify-center rounded-control',
            tileClassName,
          )}
        >
          {icon}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-[14.5px] font-semibold text-ink">{label}</h2>
          <p className="text-badge text-subtle">{description}</p>
        </div>
        {count !== null && (
          <span className="text-body font-semibold text-muted tnum">
            {t('materials.stock.records', { count })}
          </span>
        )}
      </div>
      {rows.map((row) => (
        <MaterialRow
          key={row.id}
          row={row}
          isOpen={open.has(row.id)}
          onToggle={() => toggle(row.id)}
          actions={renderActions?.(row)}
        />
      ))}
    </Card>
  );
}

type MaterialRowProps = {
  row: StockMaterialRow;
  isOpen: boolean;
  onToggle: () => void;
  actions: ReactNode;
};

/**
 * The whole row opens its lines, like the prototype's clickable row (P:2938): the toggle button covers the row and the
 * row buttons sit above it, so no button nests in another.
 */
function MaterialRow({ row, isOpen, onToggle, actions }: MaterialRowProps) {
  const { t } = useTranslation();
  const id = useId();
  return (
    <div>
      <div className="relative flex items-center gap-3 border-t border-divider px-5 py-[13px] hover:bg-canvas">
        <button
          type="button"
          aria-expanded={isOpen}
          aria-labelledby={[`${id}-name`, row.farmName && `${id}-farm`, `${id}-total`]
            .filter(Boolean)
            .join(' ')}
          onClick={onToggle}
          className="absolute inset-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-400"
        />
        <ChevronRight
          aria-hidden
          className={cn(
            'size-4 shrink-0 text-subtle transition-transform duration-200',
            isOpen && 'rotate-90 rtl:-rotate-90',
          )}
        />
        <span id={`${id}-name`} className="min-w-0 flex-1 text-control font-semibold text-ink">
          {row.name}
        </span>
        {row.farmName && (
          <span id={`${id}-farm`} className="text-badge text-subtle">
            {row.farmName}
          </span>
        )}
        {/* «{n} yer»: the place rows under it (P:2984). */}
        <span className="text-badge text-subtle">
          {t('materials.stock.places', { count: row.lines.length })}
        </span>
        {actions && <span className="relative flex shrink-0 gap-3">{actions}</span>}
        <span id={`${id}-total`} className="w-[120px] text-end text-input font-bold text-ink tnum">
          {row.total}
        </span>
      </div>
      {isOpen &&
        row.lines.map((line) => (
          <div
            key={line.id}
            className="flex items-center gap-3 border-t border-canvas bg-canvas py-[9px] pe-5 ps-12"
          >
            <span className="min-w-0 flex-1 text-compact text-ink-3">{line.label}</span>
            <span className="w-[70px] shrink-0 text-end text-badge text-subtle tnum">
              {line.price}
            </span>
            <span className="w-[120px] shrink-0 text-end text-body font-semibold text-ink tnum">
              {line.qty}
            </span>
          </div>
        ))}
    </div>
  );
}
