import { Pencil, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { productCategoriesSource, useProductCategoriesQuery } from '../api/productsApi';
import type { ProductCategory, ProductRow } from '../types';
import { CatalogDeleteDialog } from './CatalogDeleteDialog';
import { ProductCategoryFormDialog } from './ProductCategoryFormDialog';

type Chip = { id: string; name: string; count: number; isUser: boolean };

type ProductCategoryChipsProps = {
  rows: ProductRow[];
  selected: string | null;
  onSelect: (value: string | null) => void;
  canWrite: boolean;
  /** The × of a user chip: the Owner only (backend vault 3.10-registry.md footnote ¹, Menecer S = YOX). */
  canDelete: boolean;
};

type Dialog =
  | { kind: 'closed' }
  | { kind: 'create' }
  | { kind: 'edit'; row: ProductCategory }
  | { kind: 'delete'; row: ProductCategory };

// Chip (P:9819): 12px / 700, padding 6px 13px, radius 999; on #f0fdf4 / #15803d / #16a34a, off #fff / #64748b / #e2e8f0.
const chipClass = 'rounded-full border px-[13px] py-[6px] text-label font-bold';

/**
 * The category strip over the product list (markup P:2738-2749, logic P:9811-9820): «Hamısı · {rows}», then each
 * category in the rows' first-seen order with its row count, then the user categories no row uses («· 0»). A chip
 * narrows the list, the same chip again or «Hamısı» clears. A writer gets the pencil and × on a user category and
 * «Yeni kateqoriya»; «Bütün bağlar» is view only (owner Q221 a, planned). The counts are the loaded rows' own (the
 * list is the orchard's whole list).
 */
export function ProductCategoryChips({
  rows,
  selected,
  onSelect,
  canWrite,
  canDelete,
}: ProductCategoryChipsProps) {
  const { t } = useTranslation();
  const categories = useProductCategoriesQuery();
  const [dialog, setDialog] = useState<Dialog>({ kind: 'closed' });
  const close = () => setDialog({ kind: 'closed' });

  const userOf = (id: string) =>
    categories.data?.find((item) => item.id === id && item.systemKey === null);
  const chips: Chip[] = [];
  for (const row of rows) {
    const seen = chips.find((chip) => chip.id === row.category.id);
    if (seen) seen.count += 1;
    else {
      chips.push({
        id: row.category.id,
        name: row.category.name,
        count: 1,
        isUser: Boolean(userOf(row.category.id)),
      });
    }
  }
  for (const item of categories.data ?? []) {
    if (item.systemKey === null && !chips.some((chip) => chip.id === item.id)) {
      chips.push({ id: item.id, name: item.name, count: 0, isUser: true });
    }
  }

  const chipButton = (label: string, isOn: boolean, onClick: () => void) => (
    <button
      type="button"
      aria-pressed={isOn}
      onClick={onClick}
      className={cn(
        chipClass,
        isOn
          ? 'border-brand-600 bg-brand-50 text-brand-700'
          : 'border-border bg-surface text-muted',
      )}
    >
      {label}
    </button>
  );

  return (
    <>
      <div
        role="group"
        aria-label={t('registry.catalog.products.chips.caption')}
        className="mb-3 flex flex-wrap items-center gap-[6px]"
      >
        {/* Caption (P:2740): 10.5px / 700, .06em, upper case, #94a3b8, margin-right 4. */}
        <span
          aria-hidden
          className="me-1 shrink-0 text-caption font-bold tracking-[.06em] text-subtle uppercase"
        >
          {t('registry.catalog.products.chips.caption')}
        </span>
        {chipButton(
          t('registry.catalog.products.chips.chip', {
            name: t('registry.catalog.products.chips.all'),
            n: rows.length,
          }),
          selected === null,
          () => onSelect(null),
        )}
        {chips.map((chip) => {
          const user = canWrite && chip.isUser ? userOf(chip.id) : undefined;
          return (
            <span key={chip.id} className="inline-flex items-center gap-[2px]">
              {chipButton(
                t('registry.catalog.products.chips.chip', { name: chip.name, n: chip.count }),
                selected === chip.id,
                () => onSelect(selected === chip.id ? null : chip.id),
              )}
              {user && (
                <>
                  {/* Pencil and × (P:2744): borderless, padding 2; 11px #94a3b8 / 12px #dc2626. */}
                  <button
                    type="button"
                    aria-label={t('registry.catalog.products.chips.renameLabel', {
                      name: chip.name,
                    })}
                    title={t('registry.catalog.products.chips.renameTitle')}
                    onClick={() => setDialog({ kind: 'edit', row: user })}
                    className="inline-flex h-5 items-center p-[2px] text-subtle"
                  >
                    <Pencil aria-hidden className="size-[11px]" />
                  </button>
                  {canDelete && (
                    <button
                      type="button"
                      aria-label={t('registry.catalog.products.chips.deleteLabel', {
                        name: chip.name,
                      })}
                      title={t('common.actions.delete')}
                      onClick={() => setDialog({ kind: 'delete', row: user })}
                      className="inline-flex h-5 items-center p-[2px] text-danger"
                    >
                      <X aria-hidden className="size-3" />
                    </button>
                  )}
                </>
              )}
            </span>
          );
        })}
        {canWrite && (
          // «Yeni kateqoriya» (P:2747): dashed #cbd5e1, #fff, #475569, `plus` 12, gap 5.
          <button
            type="button"
            onClick={() => setDialog({ kind: 'create' })}
            className={cn(
              chipClass,
              'inline-flex items-center gap-[5px] border-dashed border-disabled bg-surface text-ink-3',
            )}
          >
            <Plus aria-hidden className="size-3" />
            {t('registry.catalog.products.chips.add')}
          </button>
        )}
      </div>
      {dialog.kind === 'create' && <ProductCategoryFormDialog row={null} onClose={close} />}
      {dialog.kind === 'edit' && <ProductCategoryFormDialog row={dialog.row} onClose={close} />}
      {dialog.kind === 'delete' && (
        <CatalogDeleteDialog
          tab={productCategoriesSource}
          row={dialog.row}
          label={t('registry.catalog.tabs.prodcat')}
          onClose={() => {
            // A deleted category's chip is gone and its filter would hide every row: back to «Hamısı».
            if (selected === dialog.row.id) onSelect(null);
            close();
          }}
        />
      )}
    </>
  );
}
