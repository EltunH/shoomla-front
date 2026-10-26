import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { ROUTES } from '@/shared/config/routes';
import { Field, Select } from '@/shared/ui';
import { PARTY_TABS } from '../partyTabs';
import type { PartyType } from '../types';

/** Phone section picker ("Bölmə", prototype L2639); on desktop the sections live in the sidebar. */
export function RegistrySectionSelect({ type }: { type: PartyType }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const current = PARTY_TABS.find((tab) => tab.type === type)?.segment;

  return (
    <div className="mb-4 md:hidden">
      <Field label={t('registry.sectionSelect')}>
        {(control) => (
          <Select
            {...control}
            value={current}
            onChange={(event) => {
              const tab = PARTY_TABS.find((item) => item.segment === event.target.value);
              if (tab) void navigate(ROUTES.registryTab(tab.segment));
            }}
            className="min-h-11 text-input font-semibold"
          >
            {PARTY_TABS.map((tab) => (
              <option key={tab.segment} value={tab.segment}>
                {t(`registry.tabs.${tab.type}`)}
              </option>
            ))}
          </Select>
        )}
      </Field>
    </div>
  );
}
