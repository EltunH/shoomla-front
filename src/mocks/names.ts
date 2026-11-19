/**
 * Catalogue name keys of the backend (owner Z-18 / Q451 b; vault 3.10-registry.md:95). The unique key
 * `catalogue_name_key` folds only case and i / ı / I / İ (`FoldCatalogueNames.ts:28`): «Kələm» and «Kelem» are two names.
 */
export const nameKey = (name: string) => name.replace(/[İIı]/g, 'i').toLowerCase();

/**
 * `catalogue_similar_key` (`CatalogueSimilarKey.ts:28`, the prototype `_nrmNm` P:7747): accents stripped, ə→e, ı→i,
 * case, and everything but a-z / 0-9 dropped. Used only for the list's `?similarTo=` «oxşar ad var» warning.
 */
export const similarKey = (name: string) =>
  name
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/ə/g, 'e')
    .replace(/ı/g, 'i')
    .replace(/[^a-z0-9]+/g, '');

/** `?similarTo=`: the rows whose name only looks like the typed one; an equal name is the 422, never returned. */
export const similarTo = <T>(rows: T[], typed: string, nameOf: (row: T) => string) =>
  rows.filter(
    (row) =>
      similarKey(nameOf(row)) === similarKey(typed) && nameKey(nameOf(row)) !== nameKey(typed),
  );
