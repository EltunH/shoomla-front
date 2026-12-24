import { useCatalogQuery } from '@/features/materials';

/**
 * A material's name on a work line: the name the line was written with (the mock's BR-22 extra), else the orchard's
 * catalogue by id, read only when a name is missing (a role the read is refused to, or a deleted material: «—»).
 */
export function useMaterialName(
  farmId: string,
  lines: readonly { materialId: string | null; materialName?: string | null | undefined }[],
) {
  const isMissing = lines.some((line) => line.materialId !== null && !line.materialName);
  const catalog = useCatalogQuery(farmId, isMissing && farmId !== '', true);
  return (id: string | null, stored?: string | null) =>
    stored || (catalog.data?.find((row) => row.id === id)?.name ?? '—');
}
