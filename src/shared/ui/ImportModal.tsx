import { FileInput } from 'lucide-react';
import { useId, useMemo, useState, type ChangeEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { autoMapColumns, readImportTable, sheetToText } from '@/shared/lib/importTable';
import { saveText } from '@/shared/lib/saveText';
import { Button } from './Button';
import { Modal } from './Modal';
import { Select } from './Select';
import { Switch } from './Switch';
import { Textarea } from './Textarea';
import { toast } from './toast';

export type ImportField = { key: string; label: string; synonyms: readonly string[] };

type ImportModalProps = {
  /** «İmport — {list}». */
  title: string;
  /** The fields in mapping order, each with the header words that map it automatically. */
  fields: readonly ImportField[];
  /** «Nümunə şablon (CSV)»: the file it saves. */
  template: { fileName: string; content: string };
  onClose: () => void;
};

// Note and mapping boxes (P:4657, P:4682): #f8fafc, #f1f5f9 border, 10px radius, 11px 13px padding.
const BOX = 'rounded-input border border-divider bg-canvas px-[13px] py-[11px]';
// Owner Q166 b: an Excel file is read in the browser (read-excel-file, loaded only when one is picked).
const XLSX = /\.xlsx$/i;

/**
 * The shared import modal «S6» (P:4640-4689, map wiki/prototype/Registry Import Logic.md §3): paste or pick a file,
 * the header switch and the column mapping. Mount it to open it: every open starts empty with the switch on (P:17126).
 * Escape and an outside click close it (owner OQ-18 / OQ-24; the prototype keeps it open).
 */
export function ImportModal({ title, fields, template, onClose }: ImportModalProps) {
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
    );
  const finePointer = window.matchMedia('(pointer: fine)').matches;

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
      grows={table.body.length > 0}
      overlay="import"
      maxHeight="88vh"
      className="shadow-modal"
      focusField={finePointer}
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={onClose}>
            {t('common.actions.close')}
          </Button>
          {/* IM1b: the count of writable rows from the dry run, and the save. */}
          <Button size="lg" disabled>
            {t('importModal.save', { count: 0 })}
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
        {table.body.length === 0 ? (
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
      </div>
    </Modal>
  );
}
