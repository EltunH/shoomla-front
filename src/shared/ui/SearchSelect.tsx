import { LoaderCircle } from 'lucide-react';
import { startTransition, useId, useState, type KeyboardEvent, type Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { looksAlike, nameKey } from '@/shared/lib/nameKeys';
import type { FieldControlProps } from './Field';
import { Input } from './Input';

export type SearchSelectOption = { value: string; label: string };

/**
 * The sticky row under the list (prototype `mkSel` `opt`): with `onQuick`, a typed name of 2+ characters that matches
 * no option under the backend name key is offered as a quick add (Q462 b); otherwise the full-form row. A row without a handler is shown disabled with
 * the «tezliklə» hint (owner Q17).
 */
export type SearchSelectAdd = {
  fullLabel: string;
  onFull?: () => void;
  quickLabel?: (query: string) => string;
  onQuick?: (query: string) => void;
};

type SearchSelectProps = Partial<FieldControlProps> & {
  options: SearchSelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  emptyText: string;
  add?: SearchSelectAdd;
  /** The input, e.g. for react-hook-form to focus an invalid picker (FormSearchSelect). */
  ref?: Ref<HTMLInputElement>;
  /** Read-only: the chosen label stays, no list and no «×». */
  disabled?: boolean;
  /** A quick add is being saved (owner rule 2026-11-09): read-only, `aria-busy`, a spinner where the «×» sits. */
  loading?: boolean;
  /** false = no «×» (the kvartal wizard fruit picker, P:5389). */
  clearable?: boolean;
  /** A pick of the option already chosen; the prototype `mkSel` runs its pick again (P:7772), e.g. to reset a field. */
  onRepick?: () => void;
  /** The plain `mkSel` markup of the planting drawer (P:5003): list 4px below the field, «Tapılmadı.» 9px 11px. */
  compact?: boolean;
  /** The person pickers pad 10px 12px, the material picker 9px 11px (prototype P:5088 vs P:5066). */
  inputClassName?: string;
};

/** Prototype search fold (P:7660): İ / I / ı and ə / e match each other. */
const fold = (text: string) =>
  text.replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase().replace(/ə/g, 'e').replace(/ı/g, 'i');

/** The prototype shows at most 50 matches (P:7662). */
const MAX_ITEMS = 50;

/**
 * Search picker of the prototype drawers (`mkSel`, P:7658-7672; markup P:5065-5075): the input shows the chosen label,
 * typing filters the list, «×» clears, a sticky row adds a new record.
 */
export function SearchSelect({
  options,
  value,
  onChange,
  placeholder,
  emptyText,
  add,
  inputClassName,
  disabled: isReadOnly = false,
  loading = false,
  clearable = true,
  compact = false,
  onRepick,
  ref,
  controlSize,
  ...control
}: SearchSelectProps) {
  const { t } = useTranslation();
  const listId = useId();
  const disabled = isReadOnly || loading;
  const [query, setQuery] = useState<string | null>(null);
  // -1 = no row marked: the prototype marks none; arrows start the marking.
  const [active, setActive] = useState(-1);
  const isOpen = query !== null;
  const typed = (query ?? '').trim();
  const items = options
    // The visible name only: the app value is a record id the user never sees (gate G-1).
    .filter((option) => !typed || fold(option.label).includes(fold(typed)))
    .slice(0, MAX_ITEMS);
  const isQuick = Boolean(add?.onQuick) && typed.length >= 2;
  // The quick add follows the backend key (Q462 b): «Kelem» next to «Kələm» is a new name for the quick add (with the
  // «oxşar ad var» note), not an option; the full-form row keeps the prototype fold (P:7660).
  const key = isQuick ? nameKey : fold;
  const isExact = options.some((option) => key(option.label) === key(typed));
  const showAdd = Boolean(add) && !(typed.length >= 2 && isExact);
  // Options that only look like the typed name under the backend similar key: the registry forms' amber note (BW1;
  // gate BG1b G-45).
  const similar =
    isQuick && showAdd ? options.filter((option) => looksAlike(option.label, typed)) : [];
  const addLabel = isQuick && add?.quickLabel ? add.quickLabel(typed) : add?.fullLabel;
  const addHandler = isQuick ? () => add?.onQuick?.(typed) : add?.onFull;
  // The add row is no Tab stop (TX gate G-3): the arrows reach it as the row after the options, Enter runs it.
  const addIndex = showAdd && addHandler ? items.length : -1;
  const addId = `${listId}-add`;
  const isAddActive = addIndex >= 0 && active === addIndex;
  const current = options.find((option) => option.value === value);

  // Every close drops the arrow mark, so a reopened list starts from its first row (gate G-17).
  const close = () => {
    setQuery(null);
    setActive(-1);
  };
  const pick = (next: string) => {
    // A re-pick of the chosen option changes nothing (a native select fires no change either), unless asked.
    if (next !== value) onChange(next);
    else onRepick?.();
    close();
  };
  const runAdd = () => {
    addHandler?.();
    close();
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape' && isOpen) {
      event.preventDefault();
      event.stopPropagation();
      close();
    } else if (event.key === 'Tab' && isOpen) {
      // Closed before the focus moves (no pick): a list removed on the blur, with the focus on body, made the dialog's
      // focus trap take the Tab (TX gate G-3).
      close();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!isOpen) setQuery('');
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((index) =>
        Math.min(Math.max(index + step, 0), Math.max(items.length - 1, addIndex)),
      );
    } else if (event.key === 'Enter' && isOpen) {
      event.preventDefault();
      const item = items[active];
      if (item) pick(item.value);
      else if (isAddActive) runAdd();
    }
  };

  return (
    <div className="relative">
      <Input
        {...control}
        controlSize={controlSize}
        ref={ref}
        role="combobox"
        aria-expanded={isOpen}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={
          isOpen && items[active]
            ? `${listId}-${String(active)}`
            : isOpen && isAddActive
              ? addId
              : undefined
        }
        autoComplete="off"
        disabled={disabled}
        aria-busy={loading || undefined}
        value={isOpen ? query : (current?.label ?? '')}
        placeholder={placeholder}
        onFocus={() => {
          setQuery('');
          setActive(-1);
        }}
        // A pick keeps the focus here, so a click on the closed field opens the list again (prototype: every
        // focus click opens it, P:7777).
        onClick={() => {
          if (isOpen) return;
          setQuery('');
          setActive(-1);
        }}
        onChange={(event) => {
          setQuery(event.target.value);
          setActive(-1);
        }}
        // A transition: the list is removed after the clicked control holds the focus. Closed in the microtask after
        // the blur, it went while the focus was on body, and the dialog's focus trap (Radix FocusScope) took the click
        // (SS1 gate G-1, `scripts/parity/ss/out/ss1f-cause-1280.txt`).
        onBlur={() => startTransition(close)}
        onKeyDown={onKeyDown}
        className={cn(inputClassName, clearable && 'pe-[34px]')}
      />
      {loading && (
        <LoaderCircle
          data-spinner
          aria-hidden
          className="absolute top-1/2 end-3 size-4 -translate-y-1/2 animate-spin text-muted motion-reduce:animate-[spin_1.6s_linear_infinite]"
        />
      )}
      {value && !disabled && clearable && (
        <button
          type="button"
          aria-label={t('common.actions.clear')}
          title={t('common.actions.clear')}
          // Keeps the focus in the input, so the list does not open and close around the click.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => pick('')}
          className="absolute top-1/2 end-2 flex size-[22px] -translate-y-1/2 items-center justify-center rounded-[7px] bg-divider text-[13px] leading-none font-bold text-muted"
        >
          ×
        </button>
      )}
      {isOpen && (
        <div
          className={cn(
            'absolute inset-x-0 z-[60] max-h-[200px] overflow-y-auto rounded-[10px] border border-border bg-surface shadow-dropdown',
            compact ? 'top-[calc(100%+4px)]' : 'top-[calc(100%+6px)]',
          )}
        >
          {/* The add row is a button, so it sits beside the listbox, not in it (ARIA: a listbox holds options). */}
          <div id={listId} role="listbox">
            {items.map((item, index) => (
              <div
                key={item.value}
                id={`${listId}-${String(index)}`}
                role="option"
                aria-selected={item.value === value}
                tabIndex={-1}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => pick(item.value)}
                // The keyboard works from the input (arrows + Enter, aria-activedescendant); this covers a focused option.
                onKeyDown={(event) => event.key === 'Enter' && pick(item.value)}
                className={cn(
                  'cursor-pointer border-t border-canvas px-3 py-[9px] text-[13px]',
                  item.value === value ? 'bg-brand-50 font-bold text-brand-700' : 'text-ink',
                  index === active && item.value !== value && 'bg-canvas',
                  // One visible arrow mark for options and the add row (SS1 gate G-6; the land row ring).
                  index === active && 'shadow-[inset_0_0_0_1.5px_var(--color-brand-600)]',
                )}
              >
                {item.label}
              </div>
            ))}
          </div>
          {items.length === 0 && !showAdd && (
            <div
              className={cn(
                'text-label text-muted',
                compact ? 'px-[11px] py-[9px]' : 'px-3 py-[10px]',
              )}
            >
              {emptyText}
            </div>
          )}
          {showAdd && (
            <div className="sticky bottom-0">
              {similar.length > 0 && (
                <p
                  role="status"
                  className="border-t border-canvas bg-surface px-3 py-2 text-[11.5px] leading-[1.5] text-warning-strong"
                >
                  {t('registry.catalog.similarName', {
                    names: similar.map((option) => `«${option.label}»`).join(', '),
                  })}
                </p>
              )}
              <button
                type="button"
                id={addId}
                tabIndex={-1}
                disabled={!addHandler}
                title={addHandler ? undefined : t('common.soon')}
                onMouseDown={(event) => event.preventDefault()}
                onClick={runAdd}
                className={cn(
                  'w-full border-t border-brand-100 bg-brand-50 px-3 py-[10px] text-start text-[12.5px] font-bold text-brand-700 disabled:cursor-not-allowed',
                  // The option rows' arrow mark (SS1 gate G-3 / G-6: one look, visible on the green row).
                  isAddActive && 'shadow-[inset_0_0_0_1.5px_var(--color-brand-600)]',
                )}
              >
                {addLabel}
                {!addHandler && <span className="sr-only"> {t('common.soon')}</span>}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
