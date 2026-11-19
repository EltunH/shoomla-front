import { Loader2, Repeat2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { canWriteSettings } from '@/features/registry';
import {
  useFarmSettingsQuery,
  useTerm,
  useUpdateFarmSettingsMutation,
  type FarmSettingsPatch,
} from '@/features/farm-scope';
import { errorMessageKey } from '@/shared/api';
import { useInFlight } from '@/shared/lib/useInFlight';
import { toast } from '@/shared/ui';

const TEXT = 'text-badge font-bold text-ink-2';

/**
 * Terminology switch above the KPI row (P:489-495, P:8840-8843): each button writes the orchard's level name, the
 * same setting as Reyestr › Tənzimləmələr (one PATCH, AN-270); the base name goes to the alternative, any other name
 * back to the base. Per orchard (owner N5 a); «Bütün bağlar» names no orchard to write (Q392 a), a reading role sees
 * the names as text (Q393 a). It writes a setting, so it follows the settings right: by default the Sahib only
 * (Q340 b, BW4).
 */
export function TermToggle({ farmId }: { farmId: string | null }) {
  const { t } = useTranslation();
  const { role } = useCurrentUser();
  const { level2, level3 } = useTerm();
  const { data } = useFarmSettingsQuery(farmId);
  const mutation = useUpdateFarmSettingsMutation();
  const inFlight = useInFlight();
  const updatedAt = data?.updatedAt;
  const levels = [
    {
      field: 'terminologyL2',
      name: level2,
      base: t('farm.terms.level2'),
      alt: t('registry.settings.rows.level2.alt'),
    },
    {
      field: 'terminologyL3',
      name: level3,
      base: t('farm.terms.level3'),
      alt: t('registry.settings.rows.level3.alt'),
    },
  ] as const;

  const toggle = (field: keyof FarmSettingsPatch, next: string) =>
    farmId !== null && updatedAt
      ? inFlight.run(() =>
          mutation.mutateAsync({ farmId, updatedAt, patch: { [field]: next } }).then(
            () => toast.success(t('registry.settings.saved')),
            (failure: unknown) => toast.error(t(errorMessageKey(failure))),
          ),
        )
      : undefined;

  let controls;
  if (farmId === null) {
    controls = <span className={TEXT}>{t('registry.settings.allFarms')}</span>;
  } else if (!canWriteSettings(role)) {
    // Keyed by level: tenants may give both levels the same name.
    controls = levels.map(({ field, name }) => (
      <span key={field} className={TEXT}>
        {name}
      </span>
    ));
  } else {
    controls = levels.map(({ field, name, base, alt }) => (
      <button
        key={field}
        type="button"
        title={t('land.termToggleTitle')}
        disabled={inFlight.pending || !updatedAt}
        aria-busy={inFlight.pending || undefined}
        onClick={() => toggle(field, name === base ? alt : base)}
        className={`inline-flex cursor-pointer items-center gap-[5px] rounded-lg border border-border bg-surface px-[10px] py-[5px] disabled:cursor-not-allowed ${TEXT}`}
      >
        {inFlight.pending ? (
          <Loader2 aria-hidden className="size-[11px] animate-spin text-subtle" />
        ) : (
          <Repeat2 aria-hidden className="size-[11px] text-subtle" />
        )}
        {name}
      </button>
    ));
  }

  return (
    <div className="mb-[10px] flex items-center justify-end gap-2">
      <span className="text-caption font-bold tracking-[0.03em] text-subtle uppercase">
        {t('land.terminology')}
      </span>
      {controls}
    </div>
  );
}
