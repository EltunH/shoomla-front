import { FileInput, FileOutput, Plus } from 'lucide-react';
import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { isArchived, settling, useCurrentUser } from '@/features/auth';
import { useAccess, useSelectedFarm } from '@/features/farm-scope';
import { exportCapOf } from '@/shared/lib/exportCap';
import { formatNumber } from '@/shared/lib/format';
import { saveText } from '@/shared/lib/saveText';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, Callout, Card, PageHeader, SearchInput, toast } from '@/shared/ui';
import { useCatalogListQuery } from '../api/catalogApi';
import { catalogPermissions } from '../permissions';
import type { CatalogRow, CatalogTab, StatusMode } from '../types';
import { CatalogDeleteDialog } from './CatalogDeleteDialog';
import { CatalogDetailDialog } from './CatalogDetailDialog';
import { CatalogList } from './CatalogList';
import { RegistrySectionSelect } from './RegistrySectionSelect';

type Dialog<R> =
  | { kind: 'closed' }
  | { kind: 'create' }
  /** `withDelete`: opened from the row pencil, whose modal carries «Sil» (P:9725); the detail's «Redaktə et» not. */
  | { kind: 'edit'; row: R; withDelete: boolean }
  | { kind: 'detail'; row: R }
  | { kind: 'delete'; row: R };

/** One Registry catalogue tab on the shared frame (P:2675-2839, P:16755-16791). */
export function CatalogView<R extends CatalogRow, F>({ tab }: { tab: CatalogTab<R, F> }) {
  const { t } = useTranslation();
  const access = useAccess();
  const user = useCurrentUser();
  const { farm } = useSelectedFarm();
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('q') ?? '';
  // A per-orchard tab lists the chosen orchard, or the «Bütün bağlar» merge (AN-5); units are organisation-wide.
  const query = useCatalogListQuery(tab, tab.perFarm ? (farm?.id ?? null) : null);
  const [dialog, setDialog] = useState<Dialog<R>>({ kind: 'closed' });
  // The chip strip's value (products: a category id); the rows and the subtitle count follow it (P:9821).
  const [selected, setSelected] = useState<string | null>(null);
  const { filter } = tab;
  const keeps = filter && selected ? (row: R) => filter.matches(row, selected) : undefined;
  const close = () => setDialog({ kind: 'closed' });
  // `?open={id}`: a link from another tab opens that row's detail once the list is in (the users tab's «qeydə bax»,
  // P:10087: İşçilər + the person's detail).
  const openId = searchParams.get('open');
  const [openedFor, setOpenedFor] = useState<string | null>(null);
  if (openId && openId !== openedFor && query.data) {
    setOpenedFor(openId);
    const target = query.data.find((row) => row.id === openId);
    if (target && tab.detail) setDialog({ kind: 'detail', row: target });
  }

  // The role's rights; the farm decides below.
  const { canWrite: roleCanWrite, canDelete: roleCanDelete } = catalogPermissions(
    settling(access),
    tab.segment,
  );
  const isAllFarms = farm === null;
  // An organisation-wide tab (units) is written only by a caller who covers every orchard (openapi `/v1/units`, D20:
  // else 403 FORBIDDEN_SCOPE; owner Q495 a «vahid yaza bilməyənə düymə görünmür»; empty `farmIds` = every orchard).
  const coversTab = tab.perFarm || user.farmIds.length === 0;
  // «Bütün bağlar» is view only on every catalogue tab, units too (owner OQ-2 c; Q200 a, planned); so is an archived
  // farm (owner decision 6a: the backend refuses its catalogue writes, F09-1).
  const canWrite = roleCanWrite && coversTab && !isAllFarms && !isArchived(access);
  const canDelete = roleCanDelete && canWrite;
  // A writer in «Bütün bağlar» still sees which rows are off, as text; a read role sees the base columns (P:9756).
  const writeMode: StatusMode = canWrite ? 'switch' : roleCanWrite ? 'text' : 'none';
  const statusMode = writeMode === 'none' && tab.statusForReaders ? 'text' : writeMode;
  const total = keeps ? query.data?.filter(keeps).length : query.data?.length;
  const label = t(`registry.catalog.tabs.${tab.segment}`);
  const { file } = tab;
  const [isImportOpen, setIsImportOpen] = useState(false);
  const exporting = useInFlight();
  // The backend builds the file (BR-97); the client saves it and toasts (P:14317-14321). One request at a time.
  const exportList = (exportFile: NonNullable<typeof file>['exportFile']) =>
    exportFile(farm?.id ?? null).then(
      (made) => {
        saveText(made.fileName, made.content);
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

  return (
    <>
      <PageHeader
        title={label}
        {...(total === undefined ? {} : { subtitle: t('registry.subtitle', { count: total }) })}
        // LT REG-5 .. REG-7: the tab's note in the «i» beside the title.
        info={tab.Banner && <tab.Banner />}
        actions={
          <>
            {/* «İmport» only where the catalogue is written (owner Q161 b, Q162 a); «İxrac» is a read for every reader
                and «Bütün bağlar» (Q131 b), as on the party tabs (PartiesView). */}
            {file && canWrite && (
              <Button
                variant="secondary"
                title={t('registry.importTitle')}
                onClick={() => setIsImportOpen(true)}
              >
                <FileInput aria-hidden className="size-[15px]" />
                {t('registry.import')}
              </Button>
            )}
            {file && (
              <Button
                variant="secondary"
                className="max-md:flex-none!"
                title={t('registry.exportTitle')}
                onClick={() => exporting.run(() => exportList(file.exportFile))}
                loading={exporting.pending}
              >
                <FileOutput aria-hidden className="size-[15px]" />
                {t('registry.export')}
              </Button>
            )}
            {canWrite && (
              <Button size="page" onClick={() => setDialog({ kind: 'create' })}>
                <Plus aria-hidden className="size-[15px]" />
                {t(`registry.catalog.primary.${tab.segment}`)}
              </Button>
            )}
          </>
        }
      />
      <RegistrySectionSelect segment={tab.segment} />
      {!roleCanWrite && <Callout tone="readOnly">{t('common.readOnlyRole')}</Callout>}
      {isAllFarms && tab.perFarm && (
        // Banner frame P:2683-2686, as on the party tabs.
        <Callout
          className="mb-3 border-[#eef2f6] text-label leading-[18px]"
          iconClassName="text-subtle"
        >
          <Trans i18nKey="registry.allFarmsBanner" components={{ strong: <strong /> }} />
        </Callout>
      )}
      {filter && query.data && (
        <filter.Strip
          rows={query.data}
          selected={selected}
          onSelect={setSelected}
          canWrite={canWrite}
          canDelete={canDelete}
        />
      )}
      <Card>
        <div className="border-b border-divider px-4 py-[11px]">
          <SearchInput
            value={search}
            onChange={(value) => setSearchParams(value ? { q: value } : {}, { replace: true })}
            label={t('registry.searchLabel')}
            placeholder={t('registry.searchPlaceholder')}
          />
        </div>
        <CatalogList
          tab={tab}
          query={query}
          search={search}
          filter={keeps}
          statusMode={statusMode}
          cellMode={writeMode}
          {...(tab.detail ? { onOpen: (row: R) => setDialog({ kind: 'detail', row }) } : {})}
          onEdit={(row) => setDialog({ kind: 'edit', row, withDelete: true })}
        />
      </Card>

      {dialog.kind === 'create' && <tab.Form row={null} onClose={close} />}
      {dialog.kind === 'edit' && (
        <tab.Form
          row={dialog.row}
          onClose={close}
          {...(dialog.withDelete && canDelete
            ? { onDelete: (row: R) => setDialog({ kind: 'delete', row }) }
            : {})}
        />
      )}
      {dialog.kind === 'detail' && tab.detail && (
        <CatalogDetailDialog
          detail={tab.detail}
          name={tab.name}
          row={dialog.row}
          canWrite={canWrite}
          canDelete={canDelete}
          baseEdit={tab.baseEdit === true}
          onClose={close}
          onEdit={(row) => setDialog({ kind: 'edit', row, withDelete: false })}
          onDelete={(row) => setDialog({ kind: 'delete', row })}
        />
      )}
      {dialog.kind === 'delete' && (
        <CatalogDeleteDialog tab={tab} row={dialog.row} label={label} onClose={close} />
      )}
      {file && isImportOpen && farm && (
        <file.Import farmId={farm.id} onClose={() => setIsImportOpen(false)} />
      )}
    </>
  );
}
