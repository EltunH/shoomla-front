/**
 * The backend's name keys (owner Z-18 / Q451 b; vault 3.10-registry.md:95). `nameKey` is the unique key
 * `catalogue_name_key` (case and i / ı / I / İ only, `FoldCatalogueNames.ts:28`): «Kələm» and «Kelem» are two names.
 */
export const nameKey = (name: string) => name.trim().replace(/[İIı]/g, 'i').toLowerCase();

/**
 * `catalogue_similar_key` (`CatalogueSimilarKey.ts:28`, the prototype `_nrmNm` P:7747): no marks, ə → e, ı → i, lower
 * case, letters and digits only. Two names equal under it but not under `nameKey` only look alike: an amber
 * «oxşar ad var» note, never a block.
 */
export const similarKey = (name: string) =>
  name
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/ə/g, 'e')
    .replace(/ı/g, 'i')
    .replace(/[^a-z0-9]+/g, '');

/** A name that only looks like the typed one (2+ typed characters). */
export const looksAlike = (name: string, typed: string) =>
  typed.trim().length >= 2 &&
  similarKey(name) === similarKey(typed) &&
  nameKey(name) !== nameKey(typed);
