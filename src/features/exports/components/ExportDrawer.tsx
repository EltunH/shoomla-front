import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { canSee, useCurrentUser } from '@/features/auth';
import { useTerm } from '@/features/farm-scope';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, Callout, Drawer, ErrorState, Field, Select, toast } from '@/shared/ui';
import {
  BUILT_EXPORTS,
  EXPORT_TYPES,
  exportKeys,
  exportsApi,
  type ExportQuery,
  type ExportType,
} from '../api/exportsApi';

/** Saves a text file the backend built (P:14280-14283: a Blob link clicked once). */
function saveText(fileName: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}

type ExportDrawerProps = {
  initialType: ExportType;
  /** The farm in the header, or null under «Bütün bağlar». */
  farmName: string | null;
  /** The scope every type takes (the header farm). */
  query: ExportQuery;
  /**
   * Parameters only one type takes, added to `query` for that type: the tabel month `davAy` (P:14259), the Ziyan
   * journal's screen filters (P:14232 «filtrə tabe»; no other type follows them, gate G-9).
   */
  typeQuery?: Partial<Record<ExportType, ExportQuery>>;
  /** A role without finance money does not get the money types (P:14231). */
  seesMoney: boolean;
  onClose: () => void;
};

/**
 * «Hesabat ixracı» (P:5732-5737, P:14226-14284, map `Field Work Journal Logic.md` §7): pick a report type, read how many
 * rows the file will have, download the CSV the backend builds (AN-115). Escape keeps it (live). Types whose export is
 * not built yet name their need.
 */
export function ExportDrawer({
  initialType,
  farmName,
  query: screenQuery,
  typeQuery,
  seesMoney,
  onClose,
}: ExportDrawerProps) {
  const { t } = useTranslation();
  const { role } = useCurrentUser();
  // The kvartal list carries the header orchard's own term, the base one under «Bütün bağlar» (owner Q132 b).
  const { level2: term } = useTerm();
  // Q131 b: only the types of modules the role reads.
  const types = EXPORT_TYPES.filter(
    (item) => (seesMoney || !item.money) && canSee(role, item.module),
  );
  const [type, setType] = useState<ExportType>(
    types.some((item) => item.type === initialType) ? initialType : (types[0]?.type ?? 'ziyan'),
  );
  const query = { ...screenQuery, ...typeQuery?.[type] };
  const isBuilt = BUILT_EXPORTS.includes(type);
  const need = EXPORT_TYPES.find((item) => item.type === type)?.need ?? '';
  const preview = useQuery({
    queryKey: exportKeys.preview(type, query),
    queryFn: ({ signal }) => exportsApi.preview(type, query, signal),
    enabled: isBuilt,
    // Gate G-2: the count is read again on every open, never an older answer (P:14279 counts live).
    staleTime: 0,
    gcTime: 0,
  });
  const inFlight = useInFlight();

  const download = () =>
    exportsApi.file(type, query).then(
      (file) => {
        saveText(file.fileName, file.content);
        toast.success(t('exports.done'));
        onClose();
      },
      () => toast.error(t('exports.failed')),
    );

  return (
    <Drawer
      open
      onOpenChange={(open) => !open && !inFlight.pending && onClose()}
      title={t('exports.title')}
      description={t('exports.subtitle')}
      width="md"
      closeOnEscape={false}
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={onClose} disabled={inFlight.pending}>
            {t('exports.cancel')}
          </Button>
          <Button
            size="lg"
            onClick={() => inFlight.run(download)}
            disabled={!isBuilt || !preview.data}
            loading={inFlight.pending}
          >
            {t('exports.download')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-[14px]">
        <Field label={t('exports.type')} size="compact">
          {(control) => (
            <Select
              {...control}
              value={type}
              onChange={(event) => setType(event.target.value as ExportType)}
              className="rounded-control border-border px-[11px] py-[9px] text-[13.5px]"
            >
              {types.map((item) => (
                <option key={item.type} value={item.type}>
                  {t(`exports.types.${item.type}`, { term })}
                </option>
              ))}
            </Select>
          )}
        </Field>
        {!isBuilt && (
          <Callout tone="warning" className="text-label">
            {t('exports.notBuilt', { need })}
          </Callout>
        )}
        {isBuilt && preview.isError && (
          <ErrorState error={preview.error} onRetry={() => void preview.refetch()} />
        )}
        {isBuilt && preview.isPending && (
          // Gate G-7: the hint box says it is counting while the backend answers.
          // Gate R2-4: muted, not subtle, for AA contrast on the canvas.
          <p className="rounded-[10px] border border-border bg-canvas px-[13px] py-[10px] text-[12px] leading-[1.55] text-muted">
            {t('exports.counting')}
          </p>
        )}
        {isBuilt && preview.data && (
          // P:5735: the hint box.
          <p className="rounded-[10px] border border-border bg-canvas px-[13px] py-[10px] text-[12px] leading-[1.55] text-ink-3">
            {t('exports.hint', {
              type: t(`exports.types.${type}`, { term }),
              scope: farmName ? t('exports.farmScope', { farm: farmName }) : t('exports.allFarms'),
              count: preview.data.rowCount,
            })}
          </p>
        )}
        <p className="text-badge leading-normal text-subtle">{t('exports.note')}</p>
      </div>
    </Drawer>
  );
}
