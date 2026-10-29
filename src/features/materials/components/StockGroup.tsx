import { ChevronRight } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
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
  /** Row buttons «Transfer» / «Sayım» (Anbarda group, writers, P:2944-2950). */
  actions?: ReactNode;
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
};

/** One state group «Anbarda» / «Yararsız» (P:2931-2964): material rows that open to their batch or disposal lines. */
export function StockGroup({
  icon,
  tileClassName,
  label,
  description,
  count,
  rows,
}: StockGroupProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const toggle = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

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
      {rows.map((row) => {
        const isOpen = open.has(row.id);
        return (
          <div key={row.id}>
            {/* The name button stretches over the row (`after:inset-0`), so the whole row toggles like the prototype's
                row click (P:2940) while the row buttons stay separate buttons above it. */}
            <div className="relative flex w-full items-center gap-3 border-t border-divider px-5 py-[13px] hover:bg-canvas">
              <ChevronRight
                aria-hidden
                className={cn(
                  'size-4 shrink-0 text-subtle transition-transform duration-200',
                  isOpen && 'rotate-90',
                )}
              />
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggle(row.id)}
                className="min-w-0 flex-1 text-left text-control font-semibold text-ink after:absolute after:inset-0"
              >
                {row.name}
              </button>
              {row.farmName && <span className="text-badge text-subtle">{row.farmName}</span>}
              {row.actions && <span className="relative flex shrink-0 gap-2">{row.actions}</span>}
              <span className="w-[120px] shrink-0 text-right text-input font-bold text-ink tnum">
                {row.total}
              </span>
            </div>
            {isOpen &&
              row.lines.map((line) => (
                <div
                  key={line.id}
                  className="flex items-center gap-3 border-t border-canvas bg-canvas py-[9px] pr-5 pl-12"
                >
                  <span className="min-w-0 flex-1 text-compact text-ink-3">{line.label}</span>
                  <span className="w-[70px] shrink-0 text-right text-badge text-subtle tnum">
                    {line.price}
                  </span>
                  <span className="w-[120px] shrink-0 text-right text-body font-semibold text-ink tnum">
                    {line.qty}
                  </span>
                </div>
              ))}
          </div>
        );
      })}
    </Card>
  );
}
