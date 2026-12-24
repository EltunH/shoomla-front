import { useQuery } from '@tanstack/react-query';
import { Trans, useTranslation } from 'react-i18next';
import { z } from 'zod';
import { termVars, useTerm } from '@/features/farm-scope';
import { errorMessageKey, isApiError } from '@/shared/api';
import { formatMoney, formatQuantity } from '@/shared/lib/format';
import { Callout, ConfirmDialog, ErrorState, Skeleton, toast } from '@/shared/ui';
import { catalogKeys, useDeleteCatalogRow, type CatalogSource } from '../api/catalogApi';
import { unitShort } from '../systemLabels';
import type { CatalogRow, Unit } from '../types';

/**
 * A 422 `3.10.5-balance` refusal on confirm (a payment since the impact read): BW8c3 C3-13. No `balance` = the amount is
 * a salary the caller does not see.
 */
const refusalOf = (error: unknown): { balance?: number | undefined } | null =>
  isApiError(error) && error.rule === '3.10.5-balance'
    ? { balance: z.object({ balance: z.number() }).safeParse(error.details).data?.balance }
    : null;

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
 * never blocked (P:9697; owner Q209 a, planned). Owner rule B3 (OWNER-QERARLAR.md:482, every catalogue): a used row
 * warns and is soft-deleted; only an open balance blocks (`blocked`: a material's stock or planted seedling, Q278 b),
 * which says why and keeps «Sil» off. Escape and an outside
 * click keep it (P:4108). A text naming the land level carries the selected orchard's own term (owner Q128). The
 * delete's own refusal still shows: an open balance (422 `3.10.5-balance`) as the blocked text, with its amount when the
 * caller sees it, the driver of a live machine or a pending line (422 `3.10.5-driver`) as a toast (BW8c3 C3-13).
 */
export function CatalogDeleteDialog<R extends CatalogRow, F>({
  tab,
  row,
  label,
  onClose,
}: CatalogDeleteDialogProps<R, F>) {
  const { t } = useTranslation();
  const terms = termVars(useTerm());
  const name = tab.name?.(row, t) ?? row.name;
  const remove = useDeleteCatalogRow(tab);
  const impact = useQuery({
    queryKey: catalogKeys.deleteImpact(tab.segment, row.id),
    queryFn: ({ signal }) => tab.api.deleteImpact(row.id, signal),
    staleTime: 0,
    // Not read again for the row the delete is taking away (useDeleteCatalogRow drops its reads): a 404.
    enabled: !remove.isPending && !remove.isSuccess,
  });
  const linked = impact.data?.linkedCount ?? 0;
  const refused = refusalOf(remove.error);
  const blocked = impact.data?.blocked === true || refused !== null;
  const balance = refused ? refused.balance : impact.data?.balance;
  // A material's stock in its own unit (the row's joined `unitId`), a system unit in the app language; `stock.unit` is
  // the stored short (FF-b-3).
  const rowUnit = (row as { unit?: Unit | null }).unit;
  const stockUnit = rowUnit ? unitShort(rowUnit, t) : undefined;

  const handleConfirm = () =>
    remove.mutateAsync(row, {
      onSuccess: () => {
        toast.success(t('registry.toast.deleted', { name }));
        onClose();
      },
      // A material with stock left (rule 3.7.5-stock) or a driver still named (3.10.5-driver) when no impact told it
      // before (BR-25, owner Q494 a), an employee owed a salary month deleted by a role without the salary cell (bx1-c:84,
      // owner Q657 a); an open balance shows in the dialog.
      onError: (error) => {
        if (refusalOf(error) !== null) return;
        toast.error(
          isApiError(error) && error.rule === '3.7.5-stock'
            ? t('registry.catalog.blocked.materialStockRefused')
            : isApiError(error) && error.rule === '3.10.5-driver'
              ? t('registry.catalog.blocked.driverRefused')
              : isApiError(error) && error.rule === '3.10.5-pending-salary'
                ? t('registry.catalog.staff.pendingSalary')
                : t(errorMessageKey(error)),
        );
      },
    });

  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={t('registry.delete.title')}
      confirmLabel={t('common.actions.delete')}
      onConfirm={handleConfirm}
      isPending={remove.isPending}
      // Five children in the prototype card (P:4106-4143): 880 from 960px up.
      grows
      // Unknown impact (loading, failed): nothing to confirm yet.
      isBlocked={blocked || !impact.data}
    >
      <p>
        <Trans
          i18nKey="registry.delete.body"
          values={{ name, list: label }}
          components={{ strong: <strong /> }}
        />
      </p>
      {blocked ? (
        <Callout tone="danger" className="leading-[1.55]">
          {/* B3 open balance: an employee's money (P:4118, 3.10-registry.md:158, AN-249) names the amount; a material
          its stock left (3.07-materials.md:34, AN-236, P:9693, owner Q258 a), else a seedling in a live planting. */}
          {balance ? (
            <Trans
              i18nKey="registry.delete.blocked"
              // The backend's sign, positive = owed (FF-b-5), printed as the ledger: «−800 ₼» (P:4118).
              values={{ amount: formatMoney(0 - balance) }}
              components={{ strong: <strong /> }}
            />
          ) : impact.data?.stock ? (
            t('registry.catalog.blocked.materialStock', {
              qty: formatQuantity(impact.data.stock.milli, stockUnit ?? impact.data.stock.unit),
            })
          ) : tab.segment === 'materials' ? (
            t('registry.catalog.blocked.materialSeedling')
          ) : (
            t('registry.delete.blockedNoAmount')
          )}
        </Callout>
      ) : impact.isError ? (
        <ErrorState error={impact.error} onRetry={() => void impact.refetch()} />
      ) : !impact.data ? (
        <Skeleton className="h-5" />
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
