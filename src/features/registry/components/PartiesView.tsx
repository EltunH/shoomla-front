import { FileInput, FileOutput, Plus } from 'lucide-react';
import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { PARTY_TABS } from '@/shared/config/routes';
import { isArchived, settling } from '@/features/auth';
import { useAccess, useSelectedFarm } from '@/features/farm-scope';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { exportCapOf } from '@/shared/lib/exportCap';
import { formatNumber } from '@/shared/lib/format';
import { saveText } from '@/shared/lib/saveText';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, Callout, Card, PageHeader, SearchInput, toast } from '@/shared/ui';
import { partiesApi } from '../api/partiesApi';
import { usePartiesQuery } from '../api/usePartiesQuery';
import { usePartyDialogs } from '../hooks/usePartyDialogs';
import { partyPermissions } from '../permissions';
import type { Party, PartyType } from '../types';
import { DeletePartyDialog } from './DeletePartyDialog';
import { PartyDetailDialog } from './PartyDetailDialog';
import { PartyFormDialog } from './PartyFormDialog';
import { PartyImportDialog } from './PartyImportDialog';
import { PartyList } from './PartyList';
import { RegistrySectionSelect } from './RegistrySectionSelect';

const SEARCH_DEBOUNCE_MS = 300;
/** The backend's `q` maximum (openapi maxLength 100): a longer text is refused, so the rest is not asked. */
const SEARCH_MAX = 100;

/** Registry parties screen: customers, suppliers or landowners of the selected orchard. */
export function PartiesView({ type }: { type: PartyType }) {
  const { t } = useTranslation();
  const access = useAccess();
  const { farm, farmId, farms } = useSelectedFarm();
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('q') ?? '';
  const q = useDebouncedValue(search.trim().slice(0, SEARCH_MAX), SEARCH_DEBOUNCE_MS);
  const query = usePartiesQuery(farmId, { type, q });
  const dialogs = usePartyDialogs();
  const [isImportOpen, setIsImportOpen] = useState(false);
  const exporting = useInFlight();

  // The role's rights; the farm decides below: «Bütün bağlar» and an archived farm are view only (owner OQ-2 c, 6a).
  const { canWrite: roleCanWrite, canDelete: roleCanDelete } = partyPermissions(settling(access));
  // "All orchards" is view-only: parties belong to one orchard (REGISTRY_SPEC.md 2.6).
  const canWrite = roleCanWrite && farmId !== null && !isArchived(access);
  const canDelete = roleCanDelete && farmId !== null && !isArchived(access);
  // The banner follows the parties RBAC, not the nav matrix: the Accountant writes parties (G-17).
  const isViewOnlyRole = !roleCanWrite;
  const total = query.data?.pages[0]?.meta.total;

  const farmName = (id: string) => farms.find((item) => item.id === id)?.name ?? '';
  // «Bütün bağlar» rows name their orchard: «{name} · {orchard}» (P:9799).
  const nameOf = (party: Party) =>
    farm === null
      ? t('registry.nameWithFarm', { name: party.name, farm: farmName(party.farmId) })
      : party.name;

  // The backend builds the file (AN-199); the client saves it and toasts (P:14317-14321). One request at a time.
  const exportList = () =>
    partiesApi.exportFile(type, farmId).then(
      (file) => {
        saveText(file.fileName, file.content);
        toast.success(t('registry.exportDone'));
      },
      (error: unknown) => {
        const cap = exportCapOf(error);
        toast.error(
          cap === null
            ? t('exports.failed')
            : t('registry.exportCapped', { cap: formatNumber(cap) }),
        );
      },
    );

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
            {/* «İxrac» is a read: every Reyestr reader and «Bütün bağlar» (P:274-276, P:17127; owner Q131 b); the file
                downloads at once, no drawer (P:17129, AN-199). Alone on a phone (Viewer, «Bütün bağlar») it keeps its
                own width like the prototype's ghost button, not the last action's free width. */}
            <Button
              variant="secondary"
              className="max-md:flex-none!"
              title={t('registry.exportTitle')}
              onClick={() => exporting.run(exportList)}
              loading={exporting.pending}
            >
              <FileOutput aria-hidden className="size-[15px]" />
              {t('registry.export')}
            </Button>
            {canWrite && (
              <Button size="page" onClick={dialogs.openCreate}>
                <Plus aria-hidden className="size-[15px]" />
                {t(`registry.form.newTitle.${type}`)}
              </Button>
            )}
          </>
        }
      />
      <RegistrySectionSelect
        segment={PARTY_TABS.find((tab) => tab.type === type)?.segment ?? 'customers'}
      />
      {isViewOnlyRole && <Callout tone="readOnly">{t('common.readOnlyRole')}</Callout>}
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
      {isImportOpen && farmId && (
        <PartyImportDialog type={type} farmId={farmId} onClose={() => setIsImportOpen(false)} />
      )}
      <DeletePartyDialog
        party={dialogs.state.kind === 'delete' ? dialogs.state.party : null}
        onOpenChange={(open) => !open && dialogs.close()}
        onDeleted={dialogs.close}
      />
    </>
  );
}
