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
 * (Z-20 `periodLockDelegate`); nothing → «İcazə yoxdur»; flags not sent (a users row without the BR-71 extra) → «—». Formatting of the
 * backend's flags only.
 */
export function kassaSummary(
  person: { farms: KassaFarm[] | undefined; isOwner?: boolean; periodLockDelegate?: boolean },
  t: TFunction,
) {
  if (person.isOwner) return t('registry.kassa.summary.owner');
  const farms = person.farms ?? [];
  const many = farms.length > 1;
  const parts = farms.flatMap((farm) => {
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
  if (person.periodLockDelegate) parts.push(t('registry.kassa.summary.lock'));
  if (parts.length) return parts.join(' · ');
  return person.farms ? t('registry.kassa.summary.none') : '—';
}
