import { FileInput, FileOutput, Plus } from 'lucide-react';
import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { useCurrentUser } from '@/features/auth';
import { useSelectedFarm } from '@/features/farm-scope';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import {
  Button,
  Callout,
  Card,
  ComingSoon,
  ImportModal,
  PageHeader,
  SearchInput,
} from '@/shared/ui';
import { usePartiesQuery } from '../api/usePartiesQuery';
import { usePartyDialogs } from '../hooks/usePartyDialogs';
import {
  PARTY_IMPORT_FIELDS,
  PARTY_IMPORT_SYNONYMS,
  PARTY_IMPORT_TEMPLATES,
} from '../importConfig';
import { partyPermissions } from '../permissions';
import type { Party, PartyType } from '../types';
import { DeletePartyDialog } from './DeletePartyDialog';
import { PartyDetailDialog } from './PartyDetailDialog';
import { PartyFormDialog } from './PartyFormDialog';
import { PartyList } from './PartyList';
import { RegistrySectionSelect } from './RegistrySectionSelect';

const SEARCH_DEBOUNCE_MS = 300;

/** Registry parties screen: customers, suppliers or landowners of the selected orchard. */
export function PartiesView({ type }: { type: PartyType }) {
  const { t } = useTranslation();
  const { role } = useCurrentUser();
  const { farm, farmId, farms } = useSelectedFarm();
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('q') ?? '';
  const q = useDebouncedValue(search.trim(), SEARCH_DEBOUNCE_MS);
  const query = usePartiesQuery(farmId, { type, q });
  const dialogs = usePartyDialogs();
  const [isImportOpen, setIsImportOpen] = useState(false);

  const { canWrite: roleCanWrite, canDelete: roleCanDelete } = partyPermissions(role);
  // "All orchards" is view-only: parties belong to one orchard (REGISTRY_SPEC.md 2.6).
  const canWrite = roleCanWrite && farmId !== null;
  const canDelete = roleCanDelete && farmId !== null;
  // The banner follows the parties RBAC, not the nav matrix: the Accountant writes parties (G-17).
  const isViewOnlyRole = !roleCanWrite;
  const total = query.data?.pages[0]?.meta.total;

  const farmName = (id: string) => farms.find((item) => item.id === id)?.name ?? '';
  // «Bütün bağlar» rows name their orchard: «{name} · {orchard}» (P:9799).
  const nameOf = (party: Party) =>
    farm === null
      ? t('registry.nameWithFarm', { name: party.name, farm: farmName(party.farmId) })
      : party.name;

  const handleSearch = (value: string) => {
    setSearchParams(value ? { q: value } : {}, { replace: true });
  };

  return (
    <>
      <PageHeader
        title={t(`registry.tabs.${type}`)}
        {...(total === undefined ? {} : { subtitle: t('registry.subtitle', { count: total }) })}
        actions={
          <>
            {/* «İmport» only where parties can be written: not for the Viewer, not in «Bütün bağlar» (owner Q161 b,
                Q162 a; the prototype shows it everywhere, P:271-273, P:17125). */}
            {canWrite && (
              <Button
                variant="secondary"
                title={t('registry.importTitle')}
                onClick={() => setIsImportOpen(true)}
              >
                <FileInput aria-hidden className="size-[15px]" />
                {t('registry.import')}
              </Button>
            )}
            {/* İxrac waits for the export slice IM2 (owner answers Q11, Q17 a: visible, disabled, AN-9); the prototype
                shows it to every role and in «Bütün bağlar» (P:274-276, P:17125; gate G-15, G-20). */}
            <ComingSoon className="*:flex-1">
              <Button variant="secondary" disabled>
                <FileOutput aria-hidden className="size-[15px]" />
                {t('registry.export')}
              </Button>
            </ComingSoon>
            {canWrite && (
              <Button size="page" onClick={dialogs.openCreate}>
                <Plus aria-hidden className="size-[15px]" />
                {t(`registry.form.newTitle.${type}`)}
              </Button>
            )}
          </>
        }
      />
      <RegistrySectionSelect type={type} />
      {isViewOnlyRole && <Callout className="mb-[14px]">{t('common.readOnlyRole')}</Callout>}
      {/* «Bütün bağlar» is view only: the merged list of every orchard (owner OQ-2 c, P:2682-2687). */}
      {farm === null && (
        // Banner frame P:2683-2686: 12px text, #eef2f6 border (the hairline token).
        <Callout
          className="mb-3 border-[#eef2f6] text-label leading-[18px]"
          iconClassName="text-subtle"
        >
          <Trans i18nKey="registry.allFarmsBanner" components={{ strong: <strong /> }} />
        </Callout>
      )}
      <Card>
        <div className="border-b border-divider px-4 py-[11px]">
          <SearchInput
            value={search}
            onChange={handleSearch}
            label={t('registry.searchLabel')}
            placeholder={t('registry.searchPlaceholder')}
          />
        </div>
        <PartyList
          type={type}
          query={query}
          isSearching={q !== ''}
          canWrite={canWrite}
          nameOf={nameOf}
          onOpen={dialogs.openDetail}
          onEdit={dialogs.openEdit}
        />
      </Card>

      {farmId && (dialogs.state.kind === 'create' || dialogs.state.kind === 'edit') && (
        <PartyFormDialog
          open
          onOpenChange={(open) => !open && dialogs.close()}
          type={type}
          farmId={farmId}
          party={dialogs.state.kind === 'edit' ? dialogs.state.party : null}
          canDelete={canDelete}
          onDelete={dialogs.openDelete}
        />
      )}
      <PartyDetailDialog
        party={dialogs.state.kind === 'detail' ? dialogs.state.party : null}
        farmName={dialogs.state.kind === 'detail' ? farmName(dialogs.state.party.farmId) : ''}
        onOpenChange={(open) => !open && dialogs.close()}
        canWrite={canWrite}
        canDelete={canDelete}
        onEdit={dialogs.openEdit}
        onDelete={dialogs.openDelete}
      />
      {isImportOpen && (
        <ImportModal
          title={t('registry.importDialogTitle', { list: t(`registry.tabs.${type}`) })}
          fields={PARTY_IMPORT_FIELDS[type].map((field) => ({
            key: field,
            label: t(`registry.importFields.${field}`),
            synonyms: PARTY_IMPORT_SYNONYMS[field],
          }))}
          template={PARTY_IMPORT_TEMPLATES[type]}
          onClose={() => setIsImportOpen(false)}
        />
      )}
      <DeletePartyDialog
        party={dialogs.state.kind === 'delete' ? dialogs.state.party : null}
        onOpenChange={(open) => !open && dialogs.close()}
        onDeleted={dialogs.close}
      />
    </>
  );
}
