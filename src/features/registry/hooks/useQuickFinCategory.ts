import { useTranslation } from 'react-i18next';
import { errorMessageKey, isApiError } from '@/shared/api';
import { useInFlight } from '@/shared/lib/useInFlight';
import { toast } from '@/shared/ui';
import { useCreateCatalogRow } from '../api/catalogApi';
import { finCategoriesSource } from '../api/finCategoriesApi';
import { finCategoryDuplicateSchema } from '../schemas';
import type { FinCategoryKind } from '../types';

/**
 * The quick add «+ «{q}» — yeni kateqoriya kimi əlavə et» of a finance drawer's category picker (P:15484-15487): writes a
 * row of that tip to the drawer's orchard (owner Q266 a), toasts «Yadda saxlanıldı» and hands the id to the picker; a
 * name the orchard already has in another spelling picks the existing row with the full form's toast (Q265 a,
 * P:16533) while the picker lists it, else the error toast. One request at a time (owner rule 2026-11-09).
 */
export function useQuickFinCategory(
  farmId: string,
  kind: FinCategoryKind,
  onPicked: (id: string) => void,
) {
  const { t } = useTranslation();
  const create = useCreateCatalogRow(finCategoriesSource);
  const inFlight = useInFlight();
  return {
    isPending: inFlight.pending,
    add: (name: string) =>
      inFlight.run(() =>
        create.mutateAsync(
          { farmId, kind, name: name.trim() },
          {
            onSuccess: (saved) => {
              toast.success(t('registry.catalog.saved'));
              onPicked(saved.id);
            },
            onError: (error) => {
              const existing =
                isApiError(error) && error.code === 'DUPLICATE'
                  ? finCategoryDuplicateSchema.safeParse(error.details).data?.existing
                  : undefined;
              if (existing?.kind === kind && existing.active) {
                toast.error(
                  t('registry.catalog.categories.drawerDuplicate', { name: existing.name }),
                );
                onPicked(existing.id);
                return;
              }
              toast.error(
                existing
                  ? t('registry.catalog.categories.duplicate', {
                      name: name.trim(),
                      kind:
                        existing.kind === 'INCOME' ||
                        existing.kind === 'EXPENSE' ||
                        existing.kind === 'CAPEX'
                          ? t(`registry.catalog.categories.kind.${existing.kind}`)
                          : existing.kind,
                    })
                  : t(errorMessageKey(error)),
              );
            },
          },
        ),
      ),
  };
}
