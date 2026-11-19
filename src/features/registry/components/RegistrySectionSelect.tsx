import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useCurrentUser } from '@/features/auth';
import {
  CATALOG_TABS,
  PARTY_TABS,
  ROUTES,
  STAFF_TABS,
  systemTabsFor,
  type PartyTabSegment,
  type RegistryListSegment,
  type SystemTabSegment,
} from '@/shared/config/routes';
import { Select } from '@/shared/ui';

/**
 * `registryTabs` (P:7137) puts Vahidlər and İtki səbəbləri before Materiallar, then Günəmuzd kateqoriyaları and Maliyyə
 * kateqoriyaları; the sidebar groups them otherwise.
 */
const PHONE_LAST: readonly RegistryListSegment[] = ['materials', 'workers', 'categories'];
const phoneRank = (segment: RegistryListSegment) => PHONE_LAST.indexOf(segment) + 1;

/**
 * Phone section picker («Bölmə», prototype L2639): label inline left of the select; desktop uses the sidebar. Options in
 * the prototype `registryTabs` order (P:7136-7139, owner Q199 a, planned): the parties, «İşçilər», then the catalogue
 * tabs, then for the Sahib «Sistem girişi & Rollar» (P:7137, owner Q322 a) and «Tənzimləmələr» last (owner Q340 a).
 */
export function RegistrySectionSelect({
  segment,
}: {
  segment: PartyTabSegment | RegistryListSegment | SystemTabSegment;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { role } = useCurrentUser();
  const options = [
    ...PARTY_TABS.map((tab) => ({
      segment: tab.segment,
      label: t(`registry.tabs.${tab.type}`),
    })),
    { segment: 'staff' as const, label: t('registry.catalog.tabs.staff') },
    ...[...CATALOG_TABS, ...STAFF_TABS.filter((tab) => tab.segment !== 'staff')]
      .map((tab) => ({
        segment: tab.segment,
        label: t(`registry.catalog.tabs.${tab.segment}`),
      }))
      .toSorted((a, b) => phoneRank(a.segment) - phoneRank(b.segment)),
    ...systemTabsFor(role === 'OWNER').map((tab) => ({
      segment: tab.segment,
      label: t(`registry.system.tabs.${tab.segment}`),
    })),
  ];

  return (
    // Measured at 390 (P:2680): label 12.5px / 600, gap 10, 14px below; select 44 high, padding 0 12px.
    <div className="mb-[14px] flex items-center gap-[10px] md:hidden">
      <label htmlFor="registry-section" className="text-compact font-semibold text-muted">
        {t('registry.sectionSelect')}
      </label>
      <Select
        id="registry-section"
        value={segment}
        onChange={(event) => {
          const tab = options.find((item) => item.segment === event.target.value);
          if (tab) void navigate(ROUTES.registryTab(tab.segment));
        }}
        className="min-h-11 flex-1 px-3 py-0 text-input font-semibold"
      >
        {options.map((tab) => (
          <option key={tab.segment} value={tab.segment}>
            {tab.label}
          </option>
        ))}
      </Select>
    </div>
  );
}
