import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { apiRequest } from '@/shared/api';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { looksLike } from '../systemLabels';

const NAME_MIN = 2;
const similarRowSchema = z.object({
  id: z.string(),
  name: z.string(),
  surname: z.string().nullish(),
  fullName: z.string().nullish(),
  systemKey: z.string().nullish(),
});

/** A similar row as the form names it: `labelOf` gives a system row's label (units, owner Q449 a). */
export type SimilarRow = z.infer<typeof similarRowSchema>;

/**
 * The «oxşar ad var» names of a catalogue form (owner Z-18 / Q451 b; vault 3.10-registry.md:95): the list's
 * `?similarTo=` returns the live rows whose name only looks like the typed one (an equal name is the save's 422, so it
 * is never here); an employee by full name, a variety by its registry name. The edited row is left out; a failed request shows nothing. `farmId`
 * undefined: the organisation-wide units; null: no orchard picked («Bütün bağlar»), nothing is asked. `labelOf`: the
 * shown name of a row (a system unit's label); none = the stored one. `systemRows`: the form's loaded list; a system row
 * is stored in English, so its shown label is compared here too (Z-18 / Q451 b; gate BG1a G-27, AN-285 asks the backend).
 */
export function useSimilarNames(
  path: string,
  farmId: string | null | undefined,
  name: string,
  exceptId?: string,
  labelOf?: (row: SimilarRow) => string,
  systemRows: readonly SimilarRow[] = [],
) {
  const typed = useDebouncedValue(name.trim(), 300);
  const { data } = useQuery({
    queryKey: ['similar-names', path, farmId, typed],
    queryFn: ({ signal }) =>
      apiRequest(path, z.array(similarRowSchema), {
        query: { ...(farmId ? { farmId } : {}), similarTo: typed },
        signal,
      }),
    enabled: farmId !== null && typed.length >= NAME_MIN && typed === name.trim(),
  });
  if (name.trim().length < NAME_MIN) return [];
  const shown = (row: SimilarRow) =>
    labelOf?.(row) ?? row.fullName ?? [row.name, row.surname].filter(Boolean).join(' ');
  const local = systemRows.filter((row) => row.systemKey && looksLike(shown(row), name));
  const rows = [...(data ?? []), ...local].filter((row) => row.id !== exceptId);
  return [...new Set(rows.map(shown))];
}
