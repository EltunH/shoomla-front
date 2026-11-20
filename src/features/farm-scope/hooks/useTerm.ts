import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { useFarmSettingsQuery } from '../api/farmSettings';
import { useSelectedFarm } from './useSelectedFarm';

export type Terms = {
  /** Land level 2: Kvartal / Parsel / custom (concepts/Terminology Config.md). */
  level2: string;
  /** Land level 3: Seksiya / Blok / custom. */
  level3: string;
};

/**
 * Tenant-chosen names for the land levels. They come from farm settings, not from i18n files; the i18n value
 * is only the base name shown while settings load or when the tenant left the level unnamed.
 */
export function useTerm(orchardId?: string): Terms {
  const { t } = useTranslation();
  const { farmId: selectedId } = useSelectedFarm();
  // An explicit orchard (the planting drawer «Bağ», gate G-4) wins over the selected one.
  const { data } = useFarmSettingsQuery(orchardId ?? selectedId);
  return termsOf(data, t);
}

/** The terms of one orchard's settings (also for a list of several orchards, owner Q146 c); base while loading. */
export const termsOf = (
  data: { terminologyL2?: string | null; terminologyL3?: string | null } | null | undefined,
  t: TFunction,
): Terms => ({
  // A blank name means «not named» (P:8829 `String(term.l2||'').trim()||'Kvartal'`).
  level2: data?.terminologyL2?.trim() || t('farm.terms.level2'),
  level3: data?.terminologyL3?.trim() || t('farm.terms.level3'),
});

/**
 * The i18n variables of a text that carries the terms (owner Q128): `Term` / `Term3` as typed (sentence start, en),
 * `term` / `term3` lower-cased inside an Azerbaijani sentence, `TERM` upper-cased inside a capitalised phrase (owner
 * Q155 b, as the prototype's `tt()` `_w2u`, P:8832). The texts need no case ending after them.
 */
export type TermVars = ReturnType<typeof termVars>;

export const termVars = ({ level2, level3 }: Terms) => ({
  Term: level2,
  term: level2.toLocaleLowerCase('az'),
  TERM: level2.toLocaleUpperCase('az'),
  Term3: level3,
  term3: level3.toLocaleLowerCase('az'),
});
