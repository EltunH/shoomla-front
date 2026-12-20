import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { canSee } from '@/features/auth';
import { useAccess, useTerm } from '@/features/farm-scope';
import { isApiError } from '@/shared/api';
import { formatNumber } from '@/shared/lib/format';
import { saveText } from '@/shared/lib/saveText';
import { useChanged } from '@/shared/lib/useChanged';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, Callout, DialogClose, Drawer, Field, InfoTip, Select, toast } from '@/shared/ui';
import {
  BUILT_EXPORTS,
  EXPORT_TYPES,
  exportKeys,
  exportsApi,
  type ExportQuery,
  type ExportType,
} from '../api/exportsApi';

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

/** The row cap a refused file names (`details {cap}`, BR-124 proposal), else null. */
const capOf = (details: unknown) =>
  typeof details === 'object' &&
  details !== null &&
  'cap' in details &&
  typeof details.cap === 'number'
    ? details.cap
    : null;

/**
 * «Hesabat ixracı» (P:5732-5737, P:14226-14284, map `Field Work Journal Logic.md` §7): pick a report type, read how many
 * rows the file will have, download the CSV the backend builds (AN-115). It closes on Escape like every dialog (owner
 * Q717 a). Types whose export is not built yet name their need.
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
  const access = useAccess();
  // The kvartal list carries the header orchard's own term, the base one under «Bütün bağlar» (owner Q132 b).
  const { level2: term } = useTerm();
  // Q131 b: only the types of modules the role reads.
  const types = EXPORT_TYPES.filter(
    (item) => (seesMoney || !item.money) && canSee(access, item.module),
  );
  const [type, setType] = useState<ExportType>(
    types.some((item) => item.type === initialType) ? initialType : (types[0]?.type ?? 'ziyan'),
  );
  // The audit journal takes its orchard and filters from the page (`typeQuery`, owner Q678 b): the screen's
  // `farmId=all` is not sent with it; the hint names the orchard as for every type.
  const followsOrchard = type !== 'audit';
  const query = { ...(followsOrchard && screenQuery), ...typeQuery?.[type] };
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
  const isTypeChanged = useChanged(type);
  const hintOf = {
    type: t(`exports.types.${type}`, { term }),
    scope: farmName ? t('exports.farmScope', { farm: farmName }) : t('exports.allFarms'),
  };

  const download = () =>
    exportsApi.file(type, query).then(
      (file) => {
        saveText(file.fileName, file.content);
        toast.success(t('exports.done'));
        onClose();
      },
      // A file over the backend's cap names the cap, so the user narrows the window (BR-124, LGF3-4).
      (error: unknown) => {
        const cap = isApiError(error) ? capOf(error.details) : null;
        toast.error(
          cap === null ? t('exports.failed') : t('exports.capped', { cap: formatNumber(cap) }),
        );
      },
    );

  return (
    <Drawer
      open
      onOpenChange={(open) => !open && onClose()}
      // Another report type picked is the drawer's one change (owner Q717 a).
      dirty={isTypeChanged}
      busy={inFlight.pending}
      title={t('exports.title')}
      width="md"
      footer={
        <>
          <DialogClose asChild>
            <Button variant="secondary" size="lg" disabled={inFlight.pending}>
              {t('exports.cancel')}
            </Button>
          </DialogClose>
          <Button
            size="lg"
            onClick={() => inFlight.run(download)}
            // D-j1 (BW8j9): a refused count (the pending `/exports/preview`) does not hold the file back.
            disabled={!isBuilt || preview.isPending}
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
        {isBuilt && preview.isPending && (
          // Gate G-7: the hint box says it is counting while the backend answers.
          // Gate R2-4: muted, not subtle, for AA contrast on the canvas.
          <p className="rounded-[10px] border border-border bg-canvas px-[13px] py-[10px] text-[12px] leading-[1.55] text-muted">
            {t('exports.counting')}
          </p>
        )}
        {isBuilt && !preview.isPending && (
          // P:5735: the hint box; a count the backend did not give is «—» (D-j1, AN-307).
          <p className="rounded-[10px] border border-border bg-canvas px-[13px] py-[10px] text-[12px] leading-[1.55] text-ink-3">
            {preview.data?.rowCountCapped
              ? t('exports.hintCapped', { ...hintOf, count: formatNumber(preview.data.rowCount) })
              : preview.data
                ? t('exports.hint', { ...hintOf, count: preview.data.rowCount })
                : t('exports.hintUnknown', hintOf)}
            {/* LT (lt-settings.md SET-4): the file format line, once, in the «i». */}
            <InfoTip className="ms-1 align-middle">{t('exports.note')}</InfoTip>
          </p>
        )}
      </div>
    </Drawer>
  );
}
