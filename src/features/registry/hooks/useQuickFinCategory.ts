import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessageKey, queryRoots } from '@/shared/api';
import { useInFlight } from '@/shared/lib/useInFlight';
import { toast } from '@/shared/ui';
import { useCreateCatalogRow } from '../api/catalogApi';
import { finCategoriesSource } from '../api/finCategoriesApi';
import { finCategoryDuplicateSchema } from '../schemas';
import { looksLike } from '../systemLabels';
import type { FinCategoryKind } from '../types';
import { isUniqueClash } from '../uniqueClash';

/** A picker option of the drawer's category list: the id and the name it shows. */
type CategoryOption = { value: string; label: string };

/**
 * The quick add «+ «{q}» — yeni kateqoriya kimi əlavə et» of a finance drawer's category picker (P:15484-15487): writes a
 * row of that tip to the drawer's orchard (owner Q266 a), toasts «Yadda saxlanıldı» and hands the id to the picker; a
 * name the orchard already has in another spelling picks the existing row with the full form's toast (Q265 a,
 * P:16533) once the picker's list is fetched again (the row may be another writer's, not in the drawer's list yet),
 * else the error toast. A name that only looks like a listed one («Kommunal.») writes nothing yet: `similar` asks
 * «Mövcudu seç» / «Yenisini yaz» (Q265 a, Z-18; gate BG1a G-23). One request at a time (owner rule 2026-11-09).
 */
export function useQuickFinCategory(
  farmId: string,
  kind: FinCategoryKind,
  onPicked: (id: string) => void,
  options: readonly CategoryOption[] = [],
) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const create = useCreateCatalogRow(finCategoriesSource);
  const inFlight = useInFlight();
  const [similar, setSimilar] = useState<{ typed: string; option: CategoryOption } | null>(null);
  const write = (name: string) =>
    inFlight.run(() =>
      create.mutateAsync(
        { farmId, type: kind, name: name.trim() },
        {
          onSuccess: (saved) => {
            toast.success(t('registry.catalog.saved'));
            onPicked(saved.id);
          },
          onError: (error) => {
            const existing = isUniqueClash(error)
              ? finCategoryDuplicateSchema.safeParse(error.details).data?.existing
              : undefined;
            if (existing?.kind === kind && existing.active) {
              toast.error(
                t('registry.catalog.categories.drawerDuplicate', { name: existing.name }),
              );
              void queryClient
                .invalidateQueries({ queryKey: queryRoots.finance })
                .then(() => onPicked(existing.id));
              return;
            }
            // The backend names no row yet (BR-26): the toast names the typed text, nothing is picked.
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
                : isUniqueClash(error)
                  ? t('registry.catalog.categories.taken', { name: name.trim() })
                  : t(errorMessageKey(error)),
            );
          },
        },
      ),
    );
  return {
    isPending: inFlight.pending,
    add: (name: string) => {
      const option = options.find((item) => looksLike(item.label, name));
      if (option) {
        setSimilar({ typed: name.trim(), option });
        return;
      }
      setSimilar(null);
      write(name);
    },
    /** The look-alike the last quick add met, its name for the note; null: none. */
    similar: similar?.option.label ?? null,
    pickSimilar: () => {
      if (!similar) return;
      setSimilar(null);
      onPicked(similar.option.value);
    },
    writeSimilar: () => {
      if (!similar) return;
      setSimilar(null);
      write(similar.typed);
    },
    /** A hand pick in the picker drops the note and its pending name (gate BG1a G-39). */
    clear: () => setSimilar(null),
  };
}
