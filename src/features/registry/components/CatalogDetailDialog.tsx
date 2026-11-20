import { Pencil, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { Button, Modal } from '@/shared/ui';
import type { CatalogRow, CatalogTab } from '../types';

type CatalogDetailDialogProps<R extends CatalogRow, F> = {
  detail: NonNullable<CatalogTab<R, F>['detail']>;
  /** The tab's shown name of a row (a system row's label). */
  name?: CatalogTab<R, F>['name'];
  row: R;
  canWrite: boolean;
  /** «Sil» of a user row: the Owner only (backend vault 3.10-registry.md footnote ¹, Menecer S = YOX). */
  canDelete: boolean;
  /** A base row has «Redaktə et» (no «Sil») where the tab edits it (varieties, P:9921). */
  baseEdit: boolean;
  onClose: () => void;
  onEdit: (row: R) => void;
  onDelete: (row: R) => void;
};

/** One key / value row of a catalogue detail (P:4189-4194): 130px key, 14px gap, faint divider. */
export function CatalogDetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[130px_1fr] gap-[14px] border-b border-canvas py-2">
      <dt className="text-label font-semibold text-muted">{label}</dt>
      <dd className="text-body leading-normal break-words text-ink-2">{children}</dd>
    </div>
  );
}

/** «Əlaqəli qeydlər — canlı» (P:4202-4212): caption, then one row per relation the tab gives (padding 6px 0). */
export function CatalogRelations({ rows }: { rows: { label: string; value: ReactNode }[] }) {
  const { t } = useTranslation();
  return (
    <div className="mt-3 border-t border-divider pt-[10px]">
      <p className="mb-1 text-caption font-bold tracking-[.06em] text-subtle uppercase">
        {t('registry.related.title')}
      </p>
      <dl>
        {rows.map((row) => (
          <div key={row.label} className="grid grid-cols-[130px_1fr] gap-[14px] py-[6px]">
            <dt className="text-label font-semibold text-muted">{row.label}</dt>
            <dd className="text-body leading-normal text-ink-2">{row.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/**
 * Read view of one catalogue row (P:4181-4224, P:9895-9926). A user row gives a writer «Sil» and «Redaktə et» (the
 * edit opens without «Sil», P:9925); a base row has the tab's base hint (shown to every role, P:17113) and no buttons, or
 * «Redaktə et» alone where the tab edits base rows (varieties, P:9921), the hint then under the buttons (P:4213-4220).
 * Fewer than five children keep the card at 460 (a read role on a user row), else 880 from 960px up.
 */
export function CatalogDetailDialog<R extends CatalogRow, F>({
  detail,
  name,
  row,
  canWrite,
  canDelete,
  baseEdit,
  onClose,
  onEdit,
  onDelete,
}: CatalogDetailDialogProps<R, F>) {
  const { t } = useTranslation();
  const isBase = row.systemKey !== null;
  const hasButtons = canWrite && (!isBase || baseEdit);
  const hintClass = 'text-badge leading-normal text-subtle';

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      width={hasButtons || isBase || detail.wide ? 'wide' : 'detail'}
      title={name?.(row, t) ?? row.name}
      footer={
        hasButtons ? (
          <>
            <div className="flex w-full justify-end gap-[10px]">
              {!isBase && canDelete && (
                <Button
                  variant="dangerOutline"
                  className="px-4 py-[9px] text-danger"
                  onClick={() => onDelete(row)}
                >
                  <Trash2 aria-hidden className="size-[14px]" />
                  {t('common.actions.delete')}
                </Button>
              )}
              <Button className="px-4 py-[9px]" onClick={() => onEdit(row)}>
                <Pencil aria-hidden className="size-[14px]" />
                {t('common.actions.edit')}
              </Button>
            </div>
            {/* Under the buttons, 14px apart: the footer gap 10 + 4 (P:4220). */}
            {isBase && <p className={cn('mt-1 w-full', hintClass)}>{detail.baseHint(t)}</p>}
          </>
        ) : undefined
      }
    >
      <detail.Body row={row} />
      {isBase && !hasButtons && <p className={cn('mt-[14px]', hintClass)}>{detail.baseHint(t)}</p>}
    </Modal>
  );
}
