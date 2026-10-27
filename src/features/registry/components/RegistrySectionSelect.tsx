import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { PARTY_TABS, ROUTES } from '@/shared/config/routes';
import { Select } from '@/shared/ui';
import type { PartyType } from '../types';

/** Phone section picker («Bölmə», prototype L2639): label inline left of the select; desktop uses the sidebar. */
export function RegistrySectionSelect({ type }: { type: PartyType }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const current = PARTY_TABS.find((tab) => tab.type === type)?.segment;

  return (
    <div className="mb-4 flex items-center gap-3 md:hidden">
      <label htmlFor="registry-section" className="text-label font-semibold text-muted">
        {t('registry.sectionSelect')}
      </label>
      <Select
        id="registry-section"
        value={current}
        onChange={(event) => {
          const tab = PARTY_TABS.find((item) => item.segment === event.target.value);
          if (tab) void navigate(ROUTES.registryTab(tab.segment));
        }}
        className="min-h-11 flex-1 text-input font-semibold"
      >
        {PARTY_TABS.map((tab) => (
          <option key={tab.segment} value={tab.segment}>
            {t(`registry.tabs.${tab.type}`)}
          </option>
        ))}
      </Select>
    </div>
  );
}
