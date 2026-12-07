import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { FileInput, Info } from 'lucide-react';
import { useId, useMemo, useState, type ChangeEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessageKey } from '@/shared/api';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { cn } from '@/shared/lib/cn';
import { autoMapColumns, readImportTable, sheetToText } from '@/shared/lib/importTable';
import { saveText } from '@/shared/lib/saveText';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button } from './Button';
import { DialogClose } from './DialogClose';
import { Modal } from './Modal';
import { Select } from './Select';
import { Switch } from './Switch';
import { Textarea } from './Textarea';
import { toast } from './toast';

export type ImportField = {
  key: string;
  label: string;
  synonyms: readonly string[];
  /** Mapped automatically only by its header, never by its place in a file without one (the «Bağ» column, Q651 a). */
  headerOnly?: boolean;
};
export type ImportRowStatus = 'NEW' | 'UNCHANGED' | 'ERROR';
export type ImportRowError = { code: string; value: string };
/** A mapped body row for the backend: its file line and one cell per field key ('' when unmapped). */
export type ImportRowInput = Record<string, string | number> & { line: number };
/**
 * The backend dry run (AN-197): every status, error, stored value and count is its answer; the client only lists it
 * (owner rule «the backend calculates everything»).
 */
export type ImportDryRun<E extends ImportRowError = ImportRowError> = {
  rows: readonly {
    line: number;
    status: ImportRowStatus;
    error: E | null;
    /** Why a fine row is skipped, when the badge alone does not say it (a name an earlier line holds). */
    note?: string | null;
    values: Record<string, string>;
  }[];
  /** `other`: rows of another orchard, passed over (owner Q651 a); shown when above 0. */
  counts: { new: number; unchanged: number; error: number; writable: number; other?: number };
};

type ImportModalProps<E extends ImportRowError> = {
  /** «İmport — {list}». */
  title: string;
  /** The fields in mapping order, each with the header words that map it automatically. */
  fields: readonly ImportField[];
  /** «Nümunə şablon (CSV)»: the file it saves. */
  template: { fileName: string; content: string };
  /** The query key prefix of this import's dry runs (one per list and orchard). */
  dryRunKey: readonly unknown[];
  /** The backend dry run of the mapped rows (AN-197). */
  dryRun: (rows: ImportRowInput[], signal: AbortSignal) => Promise<ImportDryRun<E>>;
  /** The text of a row error, with its raw value. */
  errorText: (error: E) => string;
  /** The text of a failed dry run or write; null or absent: the shared error text. */
  failureText?: (error: unknown) => string | null;
  /** The write (AN-198); it toasts its own result. The modal closes when it resolves; a failure toasts here. */
  save: (rows: ImportRowInput[]) => Promise<unknown>;
  /** The note under the preview (P:4680). */
  info: string;
  onClose: () => void;
};

// Note and mapping boxes (P:4657, P:4682): #f8fafc, #f1f5f9 border, 10px radius, 11px 13px padding.
const BOX = 'rounded-input border border-divider bg-canvas px-[13px] py-[11px]';
// Owner Q166 b: an Excel file is read in the browser (read-excel-file, loaded only when one is picked).
const XLSX = /\.xlsx$/i;
// The dry run waits for a pause in typing, as the list search (PartiesView SEARCH_DEBOUNCE_MS).
const DRY_RUN_DEBOUNCE_MS = 300;
// After a save the modal stays under the pointer this long, so the second click of a double click lands on its
// disabled button, not on the page behind (the prototype at 390 opened an overlay there, B-14).
const CLICK_LOCK_MS = 400;
// Badges (P:17123 `_impStL`): YENİ #f0fdf4 / #15803d, DƏYİŞİKSİZ #f8fafc / #94a3b8, XƏTA #fef2f2 / #b91c1c.
const STATUS_STYLE: Record<ImportRowStatus, string> = {
  NEW: 'bg-brand-50 text-brand-700',
  UNCHANGED: 'bg-canvas text-subtle',
  ERROR: 'bg-danger-tint text-danger-strong',
};

/**
 * The shared import modal «S6» (P:4640-4689, map wiki/prototype/Registry Import Logic.md §3): paste or pick a file,
 * the header switch, the column mapping, the backend's dry run as the preview and «Yaz — N qeyd». Mount it to open it:
 * every open starts empty with the switch on (P:17126). Escape and an outside click close it (owner OQ-18 / OQ-24;
 * the prototype keeps it open), not while a save runs; after any input every close asks first (owner Q717 a).
 */
export function ImportModal<E extends ImportRowError>({
  title,
  fields,
  template,
  dryRunKey,
  dryRun,
  errorText,
  failureText,
  save,
  info,
  onClose,
}: ImportModalProps<E>) {
  const { t } = useTranslation();
  const id = useId();
  const [raw, setRaw] = useState('');
  const [hasHeader, setHasHeader] = useState(true);
  // A manual pick replaces the whole map; new text, a file or the switch go back to the auto map (P:9444, P:9566).
  const [manualMap, setManualMap] = useState<number[] | null>(null);
  const table = useMemo(() => readImportTable(raw, hasHeader), [raw, hasHeader]);
  const map =
    manualMap ??
    autoMapColumns(
      fields.map((field) => field.synonyms),
      table,
    ).map((column, index) => (fields[index]?.headerOnly && !table.header ? -1 : column));
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const hasRows = table.body.length > 0;

  // The mapped rows as one string: a stable value to debounce and to key the dry run on (a stale answer is ignored).
  const payload = JSON.stringify(
    table.body.map((row) => ({
      line: row.line,
      ...Object.fromEntries(
        fields.map((field, index) => [field.key, row.cells[map[index] ?? -1] ?? '']),
      ),
    })),
  );
  const settled = useDebouncedValue(payload, DRY_RUN_DEBOUNCE_MS);
  // A failed dry run is tried again on the next input, the same text too (gate IM G-6): the attempt joins the key.
  const [attempt, setAttempt] = useState(0);
  const settledAttempt = useDebouncedValue(attempt, DRY_RUN_DEBOUNCE_MS);
  const preview = useQuery({
    queryKey: [...dryRunKey, settled, settledAttempt],
    queryFn: ({ signal }) => dryRun(JSON.parse(settled) as ImportRowInput[], signal),
    enabled: settled !== '[]',
    placeholderData: keepPreviousData,
    retry: false,
    gcTime: 0,
  });
  const shown = hasRows ? preview.data : undefined;
  const isCurrent =
    settled === payload && preview.isSuccess && !preview.isPlaceholderData && !preview.isFetching;
  // «Yaz» counts only the answer for the current text: 0 and grey until it arrives (P:17133-17134, gate IM G-7).
  const writable = isCurrent ? (shown?.counts.writable ?? 0) : 0;
  // Every error row or one of the first 40, at most 60 (P:9568).
  const listed = (shown?.rows ?? [])
    .filter((row, index) => row.status === 'ERROR' || index < 40)
    .slice(0, 60);

  // One write at a time (owner rule 2026-11-09): held from the click to the answer.
  const inFlight = useInFlight();
  const saveRows = () =>
    inFlight.run(async () => {
      const clicked = Date.now();
      try {
        await save(JSON.parse(payload) as ImportRowInput[]);
      } catch (error) {
        toast.error(failureText?.(error) ?? t(errorMessageKey(error)));
        // A refused write (the data changed meanwhile) shows the backend's new answer.
        void preview.refetch();
        return;
      }
      await new Promise((resolve) =>
        setTimeout(resolve, Math.max(0, clicked + CLICK_LOCK_MS - Date.now())),
      );
      onClose();
    });

  const setText = (text: string) => {
    setRaw(text);
    setManualMap(null);
  };
  const readFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!XLSX.test(file.name)) {
      // UTF-8 with the BOM dropped; invalid bytes become U+FFFD (P:9574).
      setText(await file.text());
      return;
    }
    try {
      const { readSheet } = await import('read-excel-file/browser');
      setText(sheetToText(await readSheet(file)));
    } catch {
      toast.error(t('importModal.xlsxError'));
    }
  };
  const columnName = (index: number) => {
    const name = table.header?.[index];
    return name
      ? t('importModal.columnNamed', { n: index + 1, name: name.slice(0, 16) })
      : t('importModal.column', { n: index + 1 });
  };

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      // Changed from the start (empty text, the header switch on, the auto map): every close asks (Q717 a, Q722 a).
      dirty={raw !== '' || !hasHeader || manualMap !== null}
      busy={inFlight.pending}
      title={title}
      // The sub sits right under the title (P:4645-4646): its -3px cancels the Modal's 3px description margin.
      description={
        <span className="-mt-[3px] block text-badge font-normal">{t('importModal.sub')}</span>
      }
      icon={
        <span className="flex size-[34px] shrink-0 items-center justify-center rounded-control bg-brand-50">
          <FileInput aria-hidden className="size-[17px] text-brand-600" />
        </span>
      }
      headerAction={
        <button
          type="button"
          onClick={() => saveText(template.fileName, template.content)}
          className="shrink-0 rounded-[8px] border border-border bg-surface px-[11px] py-[7px] text-badge font-semibold text-ink-3 hover:brightness-[0.955]"
        >
          {t('importModal.template')}
        </button>
      }
      variant="confirm"
      width="import"
      grows={hasRows}
      overlay="import"
      maxHeight="88vh"
      className="shadow-modal"
      focusField={finePointer}
      footer={
        <>
          <DialogClose asChild>
            <Button variant="secondary" size="lg" disabled={inFlight.pending}>
              {t('common.actions.close')}
            </Button>
          </DialogClose>
          {/* N = the backend's `writable` (P:9522): 0 with any error row (owner Q160 b) and before its answer. */}
          <Button
            size="lg"
            disabled={writable === 0}
            loading={inFlight.pending}
            // Grey or green at once, as the prototype's synchronous count (gate IM G-7): no colour fade.
            className="transition-none"
            onClick={saveRows}
          >
            {t('importModal.save', { count: writable })}
          </Button>
        </>
      }
    >
      {/* 14px under the head line and 18px above the button strip (P:4649, P:4683; the confirm frame has 12 / 20). */}
      <div className="-mb-[2px] pt-[2px]">
        <Textarea
          rows={5}
          value={raw}
          onChange={(event) => setText(event.target.value)}
          onInput={() => {
            if (preview.isError) setAttempt((count) => count + 1);
          }}
          aria-label={t('importModal.textLabel')}
          placeholder={t('importModal.placeholder')}
          // The box takes the first focus with a mouse or trackpad only: a touch screen opens no keyboard (owner Q96 b).
          // oxlint-disable-next-line jsx-a11y/no-autofocus
          autoFocus={finePointer}
          className="min-h-[90px] px-3 py-[10px] text-compact"
        />
        <div className="mt-2 flex flex-wrap items-center gap-[14px]">
          <input
            type="file"
            accept=".csv,text/csv,text/plain,.xlsx"
            aria-label={t('importModal.fileLabel')}
            onChange={(event) => void readFile(event)}
            // `all: revert` gives the picker button back its browser look, which the prototype keeps (Tailwind's reset
            // strips it).
            className="cursor-pointer text-label text-ink-3 file:cursor-pointer file:[all:revert]"
          />
          <label className="flex cursor-pointer items-center gap-2 text-label font-semibold text-ink-2">
            <Switch
              size="toggle"
              checked={hasHeader}
              onCheckedChange={(checked) => {
                setHasHeader(checked);
                setManualMap(null);
              }}
              label={t('importModal.header')}
            />
            {t('importModal.header')}
          </label>
        </div>
        {!hasRows ? (
          <p className={`${BOX} mt-3 text-label text-muted`}>{t('importModal.empty')}</p>
        ) : (
          <div className={`${BOX} mt-[14px]`}>
            <p className="mb-2 text-[11px] font-bold text-subtle">{t('importModal.mapping')}</p>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-2">
              {fields.map((field, fieldIndex) => (
                <div key={field.key} className="flex items-center justify-between gap-2">
                  <label
                    htmlFor={`${id}-${field.key}`}
                    className="text-badge font-semibold text-ink-2"
                  >
                    {field.label}
                  </label>
                  <Select
                    id={`${id}-${field.key}`}
                    value={map[fieldIndex] ?? -1}
                    onChange={(event) =>
                      setManualMap(
                        map.map((column, i) =>
                          i === fieldIndex ? Number(event.target.value) : column,
                        ),
                      )
                    }
                    className="w-[118px] shrink-0 rounded-chip px-[6px] py-[5px] text-[11px]"
                  >
                    <option value={-1}>{t('importModal.none')}</option>
                    {Array.from({ length: table.columnCount }, (_, column) => (
                      <option key={column} value={column}>
                        {columnName(column)}
                      </option>
                    ))}
                  </Select>
                </div>
              ))}
            </div>
          </div>
        )}
        {hasRows && (
          <>
            {/* Preview head and counts (P:4667-4670). */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-[6px]">
              <span className="text-[11px] font-bold tracking-[.03em] text-subtle">
                {t('importModal.preview')}
              </span>
              {shown && (
                <span className="tnum text-badge font-semibold text-ink-2">
                  {t('importModal.counts', shown.counts)}
                  {!!shown.counts.other &&
                    t('importModal.countsOther', { other: shown.counts.other })}
                </span>
              )}
            </div>
            {preview.isError ? (
              <p className="mt-[7px] text-badge font-semibold text-danger-strong">
                {t('importModal.dryRunError', {
                  message: failureText?.(preview.error) ?? t(errorMessageKey(preview.error)),
                })}
              </p>
            ) : (
              // The row list (P:4671-4679): at most 230px high, then it scrolls.
              <ul
                aria-label={t('importModal.previewLabel')}
                className="mt-[7px] max-h-[230px] overflow-y-auto rounded-input border border-divider"
              >
                {listed.map((row) => (
                  <li
                    key={row.line}
                    className="flex items-start gap-2 border-b border-canvas px-[11px] py-[7px]"
                  >
                    <span className="tnum mt-[2px] w-[26px] flex-none text-caption text-subtle">
                      {row.line}
                    </span>
                    <span
                      className={cn(
                        'inline-block flex-none rounded-[6px] px-2 py-[2px] text-[10px] font-extrabold',
                        STATUS_STYLE[row.status],
                      )}
                    >
                      {t(`importModal.status.${row.status}`)}
                    </span>
                    {/* The row's non-empty values in field order, cut to 90 (P:9570). */}
                    <span className="min-w-0 flex-1 text-badge leading-[1.45] text-ink">
                      {fields
                        .map((field) => row.values[field.key])
                        .filter(Boolean)
                        .join(' · ')
                        .slice(0, 90)}
                      {row.error && (
                        <span className="font-semibold text-danger-strong">
                          {' — '}
                          {errorText(row.error)}
                        </span>
                      )}
                      {row.note && (
                        <span className="text-subtle">
                          {' — '}
                          {row.note}
                        </span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-[9px] flex items-start gap-[7px] text-[11px] text-subtle">
              <Info aria-hidden className="mt-px size-[13px] flex-none" />
              <span>{info}</span>
            </p>
          </>
        )}
      </div>
    </Modal>
  );
}
