import { useId, useState, type KeyboardEvent, type Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import type { FieldControlProps } from './Field';
import { Input } from './Input';

export type SearchSelectOption = { value: string; label: string };

/**
 * The sticky row under the list (prototype `mkSel` `opt`): with `onQuick`, a typed name of 2+ characters that matches
 * no option is offered as a quick add; otherwise the full-form row. A row without a handler is shown disabled with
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
  /** false = no «×» (the kvartal wizard fruit picker, P:5389). */
  clearable?: boolean;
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
  disabled = false,
  clearable = true,
  ref,
  controlSize,
  ...control
}: SearchSelectProps) {
  const { t } = useTranslation();
  const listId = useId();
  const [query, setQuery] = useState<string | null>(null);
  // -1 = no row marked: the prototype marks none; arrows start the marking.
  const [active, setActive] = useState(-1);
  const isOpen = query !== null;
  const typed = (query ?? '').trim();
  const items = options
    .filter(
      (option) =>
        !typed ||
        fold(option.label).includes(fold(typed)) ||
        fold(option.value).includes(fold(typed)),
    )
    .slice(0, MAX_ITEMS);
  const isExact = options.some((option) => fold(option.label) === fold(typed));
  const isQuick = Boolean(add?.onQuick) && typed.length >= 2;
  const showAdd = Boolean(add) && !(typed.length >= 2 && isExact);
  const addLabel = isQuick && add?.quickLabel ? add.quickLabel(typed) : add?.fullLabel;
  const addHandler = isQuick ? () => add?.onQuick?.(typed) : add?.onFull;
  const current = options.find((option) => option.value === value);

  const close = () => setQuery(null);
  const pick = (next: string) => {
    // A re-pick of the chosen option changes nothing (a native select fires no change either).
    if (next !== value) onChange(next);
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
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!isOpen) setQuery('');
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((index) => Math.min(Math.max(index + step, 0), items.length - 1));
    } else if (event.key === 'Enter' && isOpen) {
      event.preventDefault();
      const item = items[active];
      if (item) pick(item.value);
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
        aria-activedescendant={isOpen && items[active] ? `${listId}-${String(active)}` : undefined}
        autoComplete="off"
        disabled={disabled}
        value={isOpen ? query : (current?.label ?? '')}
        placeholder={placeholder}
        onFocus={() => {
          setQuery('');
          setActive(-1);
        }}
        onChange={(event) => {
          setQuery(event.target.value);
          setActive(-1);
        }}
        onBlur={close}
        onKeyDown={onKeyDown}
        className={cn(inputClassName, clearable && 'pr-[34px]')}
      />
      {value && !disabled && clearable && (
        <button
          type="button"
          aria-label={t('common.actions.clear')}
          title={t('common.actions.clear')}
          // Keeps the focus in the input, so the list does not open and close around the click.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => pick('')}
          className="absolute top-1/2 right-2 flex size-[22px] -translate-y-1/2 items-center justify-center rounded-[7px] bg-divider text-[13px] leading-none font-bold text-muted"
        >
          ×
        </button>
      )}
      {isOpen && (
        <div className="absolute inset-x-0 top-[calc(100%+6px)] z-[60] max-h-[200px] overflow-y-auto rounded-[10px] border border-border bg-surface shadow-dropdown">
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
                )}
              >
                {item.label}
              </div>
            ))}
          </div>
          {items.length === 0 && !showAdd && (
            <div className="px-3 py-[10px] text-label text-muted">{emptyText}</div>
          )}
          {showAdd && (
            <button
              type="button"
              disabled={!addHandler}
              title={addHandler ? undefined : t('common.soon')}
              onMouseDown={(event) => event.preventDefault()}
              onClick={runAdd}
              className="sticky bottom-0 w-full border-t border-brand-100 bg-brand-50 px-3 py-[10px] text-left text-[12.5px] font-bold text-brand-700 disabled:cursor-not-allowed"
            >
              {addLabel}
              {!addHandler && <span className="sr-only"> {t('common.soon')}</span>}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
