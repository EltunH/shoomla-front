import { AlertTriangle, ChevronRight } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { termVars, useTerm } from '@/features/farm-scope';
import { useToggleSet } from '@/shared/hooks/useToggleSet';
import { cn } from '@/shared/lib/cn';
import { Card } from '@/shared/ui';
import type { FieldOrphan } from './FieldOrphanDialog';

/** A batch or disposal line under a material, already formatted; `orphan` = a field record past the kvartal's rows. */
export type StockLine = {
  id: string;
  label: string;
  price: string;
  qty: string;
  orphan?: FieldOrphan;
  /** Text the search reads besides the label and the price, not shown (a batch's place, AN-277). */
  match?: string;
};

/** A material row of a state group: the backend total and the backend lines under it. */
export type StockMaterialRow = {
  id: string;
  name: string;
  /** «Bütün bağlar» only (AN-92). */
  farmName: string | null;
  /** Field rows: the row's orchard, for its term (owner Q147 b). */
  farmId?: string;
  total: string;
  lines: StockLine[];
  /** A place points to rows the kvartal no longer has: chip «diqqət» (P:2983). */
  isOrphan?: boolean;
};

type StockGroupProps = {
  icon: ReactNode;
  /** Icon tile classes in the state colour. */
  tileClassName: string;
  label: string;
  description: string;
  /** «{N} qeyd»: the summary's count, while searching the lines shown (owner Q398 a); null = no figure. */
  count: number | null;
  rows: StockMaterialRow[];
  /** Row buttons «Transfer» / «Sayım» (Anbarda group, writers, P:2944-2947). */
  renderActions?: ((row: StockMaterialRow) => ReactNode) | undefined;
  /** «anbara qaytar» / «ziyan yaz» on an orphan place (writers, P:2996); absent = the pills are not shown. */
  onOrphan?: ((orphan: FieldOrphan, action: 'RETURN' | 'WRITE_OFF') => void) | undefined;
  /** The row a header search hit opened (P:14337), open at mount. */
  initialOpen?: string | undefined;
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
  onOrphan,
  initialOpen,
}: StockGroupProps) {
  const { t } = useTranslation();
  const [open, toggle] = useToggleSet(initialOpen ? [initialOpen] : []);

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
          onOrphan={onOrphan}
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
  onOrphan: StockGroupProps['onOrphan'];
};

// `flex:none`, one line (P:2996): they never shrink on a phone.
const ORPHAN_CHIP =
  'inline-flex flex-none cursor-help items-center gap-1 whitespace-nowrap rounded-full border border-warning-border bg-warning-tint font-bold text-warning';
const PILL =
  'relative flex-none whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold hover:brightness-[0.955]';

/**
 * The whole row opens its lines, like the prototype's clickable row (P:2938): the toggle button covers the row and the
 * row buttons sit above it, so no button nests in another.
 */
function MaterialRow({ row, isOpen, onToggle, actions, onOrphan }: MaterialRowProps) {
  const { t } = useTranslation();
  // The row's own orchard term under «Bütün bağlar» (owner Q147 b; field rows carry `farmId`, AN-87), else the selected orchard's (Q128).
  const terms = termVars(useTerm(row.farmId ?? undefined));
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
        <span
          id={`${id}-name`}
          className="flex min-w-0 flex-1 flex-wrap items-center gap-[7px] text-control font-semibold text-ink"
        >
          {row.name}
          {row.isOrphan && (
            <span
              title={t('materials.stock.orphan.chipTitle')}
              className={cn(ORPHAN_CHIP, 'relative px-2 py-0.5 text-[10px]')}
            >
              <AlertTriangle aria-hidden className="size-[11px]" />
              {t('materials.stock.orphan.chip')}
            </span>
          )}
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
            <span className="flex min-w-0 flex-1 flex-wrap items-center gap-[7px] text-compact text-ink-3">
              {line.label}
              {line.orphan && (
                <>
                  <span
                    title={t('materials.stock.orphan.placeTip', terms)}
                    className={cn(ORPHAN_CHIP, 'px-[9px] py-0.5 text-[10.5px]')}
                  >
                    <AlertTriangle aria-hidden className="size-[11px]" />
                    {t('materials.stock.orphan.placeChip')}
                  </span>
                  {onOrphan && (
                    <>
                      <button
                        type="button"
                        title={t('materials.stock.orphan.returnPillTitle')}
                        onClick={() => line.orphan && onOrphan(line.orphan, 'RETURN')}
                        className={cn(PILL, 'border-brand-200 bg-brand-50 text-brand-700')}
                      >
                        {t('materials.stock.orphan.returnPill')}
                      </button>
                      <button
                        type="button"
                        title={t('materials.stock.orphan.lossPillTitle')}
                        onClick={() => line.orphan && onOrphan(line.orphan, 'WRITE_OFF')}
                        className={cn(PILL, 'border-warning-border bg-surface text-warning')}
                      >
                        {t('materials.stock.orphan.lossPill')}
                      </button>
                    </>
                  )}
                </>
              )}
            </span>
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
