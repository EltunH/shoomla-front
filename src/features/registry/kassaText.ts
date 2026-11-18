import type { TFunction } from 'i18next';

/** One orchard kassa of a person and the two R-53 directions (AN-91, AN-116, AN-259): out = pays, in = takes money. */
export type KassaFarm = {
  farmId: string;
  farmName: string;
  canPayOut: boolean;
  canReceive: boolean;
};

/** «Quba Bağı» → «Quba»: the prototype's prefix drops the « Bağı» ending (P:9597). */
const shortFarm = (name: string) => name.replace(/ Bağı$/, '');

/**
 * «Kassa icazəsi» summary (`_kpSumOf`, P:9596-9602): the Sahib «Sahib — hər yerdə»; else per orchard «verir, qəbul edir»
 * / «verir» / «qəbul edir», prefixed «{orchard}: » only with more than one orchard; «dövr kilidi» for a lock delegate
 * (R-54); nothing → «İcazə yoxdur». Formatting of the backend's flags only.
 */
export function kassaSummary(
  person: { farms: KassaFarm[]; isOwner?: boolean; lockManager?: boolean },
  t: TFunction,
) {
  if (person.isOwner) return t('registry.kassa.summary.owner');
  const many = person.farms.length > 1;
  const parts = person.farms.flatMap((farm) => {
    const key =
      farm.canPayOut && farm.canReceive
        ? 'both'
        : farm.canPayOut
          ? 'out'
          : farm.canReceive
            ? 'in'
            : null;
    if (!key) return [];
    const text = t(`registry.kassa.summary.${key}`);
    return [
      many ? t('registry.kassa.summary.farm', { farm: shortFarm(farm.farmName), text }) : text,
    ];
  });
  if (person.lockManager) parts.push(t('registry.kassa.summary.lock'));
  return parts.length ? parts.join(' · ') : t('registry.kassa.summary.none');
}
