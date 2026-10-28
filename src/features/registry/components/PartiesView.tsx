import { FileInput, FileOutput, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { useCurrentUser } from '@/features/auth';
import { useSelectedFarm } from '@/features/farm-scope';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { Button, Callout, Card, ComingSoon, PageHeader, SearchInput } from '@/shared/ui';
import { usePartiesQuery } from '../api/usePartiesQuery';
import { usePartyDialogs } from '../hooks/usePartyDialogs';
import { partyPermissions } from '../permissions';
import type { PartyType } from '../types';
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
  const { farm, farmId } = useSelectedFarm();
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('q') ?? '';
  const q = useDebouncedValue(search.trim(), SEARCH_DEBOUNCE_MS);
  const query = usePartiesQuery(farmId, { type, q });
  const dialogs = usePartyDialogs();

  const { canWrite: roleCanWrite, canDelete: roleCanDelete } = partyPermissions(role);
  // "All orchards" is view-only: parties belong to one orchard (REGISTRY_SPEC.md 2.6).
  const canWrite = roleCanWrite && farmId !== null;
  const canDelete = roleCanDelete && farmId !== null;
  // The banner follows the parties RBAC, not the nav matrix: the Accountant writes parties (G-17).
  const isViewOnlyRole = !roleCanWrite;
  const total = query.data?.pages[0]?.meta.total;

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
            {/* İmport / İxrac wait for the backend (owner answers Q11, Q17): visible, disabled. */}
            {canWrite && (
              <ComingSoon className="*:flex-1">
                <Button variant="secondary" disabled>
                  <FileInput aria-hidden className="size-[15px]" />
                  {t('registry.import')}
                </Button>
              </ComingSoon>
            )}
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
      {farm === null ? (
        <Callout tone="info">{t('registry.allFarmsNotice')}</Callout>
      ) : (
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
            onOpen={dialogs.openDetail}
            onEdit={dialogs.openEdit}
          />
        </Card>
      )}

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
        farmName={farm?.name ?? ''}
        onOpenChange={(open) => !open && dialogs.close()}
        canWrite={canWrite}
        canDelete={canDelete}
        onEdit={dialogs.openEdit}
        onDelete={dialogs.openDelete}
      />
      <DeletePartyDialog
        party={dialogs.state.kind === 'delete' ? dialogs.state.party : null}
        onOpenChange={(open) => !open && dialogs.close()}
        onDeleted={dialogs.close}
      />
    </>
  );
}
