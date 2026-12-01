import { Pencil, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSelectedFarm } from '@/features/farm-scope';
import { cn } from '@/shared/lib/cn';
import { productCategoriesSource, useProductCategoriesQuery } from '../api/productsApi';
import { categoryChipKey, productCategoryName } from '../systemLabels';
import type { ProductCategory, ProductRow } from '../types';
import { CatalogDeleteDialog } from './CatalogDeleteDialog';
import { ProductCategoryFormDialog } from './ProductCategoryFormDialog';

type Chip = { key: string; name: string; count: number; isUser: boolean };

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
 * «Yeni kateqoriya»; «Bütün bağlar» is view only (owner Q221 a). The counts are the loaded rows' own (the list is the
 * orchard's whole list). Categories are per orchard (owner Q223 b): a chip is a system category's key or a user
 * category's name (`categoryChipKey`), shown by its label (Q449 a).
 */
export function ProductCategoryChips({
  rows,
  selected,
  onSelect,
  canWrite,
  canDelete,
}: ProductCategoryChipsProps) {
  const { t } = useTranslation();
  const { farmId } = useSelectedFarm();
  const categories = useProductCategoriesQuery(farmId);
  const [dialog, setDialog] = useState<Dialog>({ kind: 'closed' });
  const close = () => setDialog({ kind: 'closed' });

  const userOf = (key: string) =>
    categories.data?.find((item) => item.systemKey === null && categoryChipKey(item) === key);
  const chips: Chip[] = [];
  for (const { category } of rows) {
    if (!category) continue;
    const key = categoryChipKey(category);
    const seen = chips.find((chip) => chip.key === key);
    if (seen) seen.count += 1;
    else {
      chips.push({
        key,
        name: productCategoryName(category, t),
        count: 1,
        isUser: category.systemKey === null,
      });
    }
  }
  for (const item of categories.data ?? []) {
    const key = categoryChipKey(item);
    if (item.systemKey === null && !chips.some((chip) => chip.key === key)) {
      chips.push({ key, name: item.name, count: 0, isUser: true });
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
          const user = canWrite && chip.isUser ? userOf(chip.key) : undefined;
          return (
            <span key={chip.key} className="inline-flex items-center gap-[2px]">
              {chipButton(
                t('registry.catalog.products.chips.chip', { name: chip.name, n: chip.count }),
                selected === chip.key,
                () => onSelect(selected === chip.key ? null : chip.key),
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
      {dialog.kind === 'create' && (
        <ProductCategoryFormDialog
          row={null}
          onClose={close}
          // Q345 b: a known name picks the existing category's chip; one with no chip is not a filter (gate BG1a G-9).
          onPicked={(category) => {
            const key = categoryChipKey(category);
            if (!chips.some((chip) => chip.key === key)) return false;
            onSelect(key);
            return true;
          }}
        />
      )}
      {dialog.kind === 'edit' && (
        <ProductCategoryFormDialog
          row={dialog.row}
          onClose={close}
          // A user category's chip is its name: a picked chip follows the rename.
          onPicked={(saved) => {
            if (selected === categoryChipKey(dialog.row)) onSelect(categoryChipKey(saved));
            return true;
          }}
        />
      )}
      {dialog.kind === 'delete' && (
        <CatalogDeleteDialog
          tab={productCategoriesSource}
          row={dialog.row}
          label={t('registry.catalog.tabs.prodcat')}
          onClose={() => {
            // A deleted category's chip is gone and its filter would hide every row: back to «Hamısı».
            if (selected === categoryChipKey(dialog.row)) onSelect(null);
            close();
          }}
        />
      )}
    </>
  );
}
