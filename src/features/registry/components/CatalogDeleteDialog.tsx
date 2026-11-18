import { useQuery } from '@tanstack/react-query';
import { Trans, useTranslation } from 'react-i18next';
import { termVars, useTerm } from '@/features/farm-scope';
import { errorMessageKey } from '@/shared/api';
import { formatQuantity } from '@/shared/lib/format';
import { Callout, ConfirmDialog, ErrorState, Skeleton, toast } from '@/shared/ui';
import { catalogKeys, useDeleteCatalogRow, type CatalogSource } from '../api/catalogApi';
import type { CatalogRow } from '../types';

type CatalogDeleteDialogProps<R extends CatalogRow, F> = {
  tab: CatalogSource<R, F>;
  row: R;
  /** The tab label of the lead «{name} — {label} siyahısından silinəcək.» (P:9703-9704). */
  label: string;
  onClose: () => void;
};

/**
 * «Silinsin?» of a catalogue row (P:4106-4143, P:9644-9704). The backend's impact (AN-204), read when it opens, picks
 * the warning with the count of records that keep the old name, or «sərbəst silinir» (P:17107-17110); a unit delete is
 * never blocked (P:9697; owner Q209 a, planned). A row the backend refuses to delete while records use it (`blocked`:
 * a product, owner Q274 a; a product category, Q222 a; both planned) says why and keeps «Sil» off. Escape and an outside
 * click keep it (P:4108). A text naming the land level carries the selected orchard's own term (owner Q128).
 */
export function CatalogDeleteDialog<R extends CatalogRow, F>({
  tab,
  row,
  label,
  onClose,
}: CatalogDeleteDialogProps<R, F>) {
  const { t } = useTranslation();
  const terms = termVars(useTerm());
  const remove = useDeleteCatalogRow(tab);
  const impact = useQuery({
    queryKey: catalogKeys.deleteImpact(tab.segment, row.id),
    queryFn: ({ signal }) => tab.api.deleteImpact(row.id, signal),
    staleTime: 0,
  });
  const linked = impact.data?.linkedCount ?? 0;
  const blocked = impact.data?.blocked === true;

  const handleConfirm = () =>
    remove.mutateAsync(row.id, {
      onSuccess: () => {
        toast.success(t('registry.toast.deleted', { name: row.name }));
        onClose();
      },
      onError: (error) => toast.error(t(errorMessageKey(error))),
    });

  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={t('registry.delete.title')}
      confirmLabel={t('common.actions.delete')}
      onConfirm={handleConfirm}
      isPending={remove.isPending}
      dismissible={false}
      // Unknown impact (loading, failed): nothing to confirm yet.
      isBlocked={!impact.data || blocked}
    >
      <p>
        <Trans
          i18nKey="registry.delete.body"
          values={{ name: row.name, list: label }}
          components={{ strong: <strong /> }}
        />
      </p>
      {impact.isError ? (
        <ErrorState error={impact.error} onRetry={() => void impact.refetch()} />
      ) : !impact.data ? (
        <Skeleton className="h-5" />
      ) : blocked ? (
        <Callout tone="danger" className="leading-[1.55]">
          {/* Only the product, product-category, variety, task-type and material backends block (AN-214, AN-216,
          AN-221, AN-228, AN-236); a material's stock left names its quantity (P:9693, owner Q258 a). */}
          {impact.data.stock
            ? t('registry.catalog.blocked.materialStock', {
                qty: formatQuantity(impact.data.stock.milli, impact.data.stock.unit),
              })
            : t(
                `registry.catalog.blocked.${tab.segment as 'products' | 'prodcat' | 'varieties' | 'tasks' | 'materials' | 'categories'}`,
                {
                  ...terms,
                  n: linked,
                  name: row.name,
                },
              )}
        </Callout>
      ) : linked > 0 ? (
        <Callout tone="warning" iconClassName="text-warning-accent" className="leading-[1.55]">
          {t('registry.delete.warn', {
            n: linked,
            what: t(`registry.catalog.impact.${tab.segment}`, terms),
          })}
        </Callout>
      ) : (
        <p className="text-label text-muted">{t('registry.delete.free')}</p>
      )}
      <p className="text-label text-muted">{t('registry.delete.advice')}</p>
    </ConfirmDialog>
  );
}
