import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { Button } from './Button';

type SearchInputProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  label: string;
  /** Extra input classes for a screen measured apart (platform search 44 px, SI-2); other callers keep the default. */
  inputClassName?: string;
};

/** List search with a "clear" button that appears once some text is typed (PATTERNS.md section 5). */
export function SearchInput({
  value,
  onChange,
  placeholder,
  label,
  inputClassName,
}: SearchInputProps) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center gap-2">
      {/* Plain field without an icon, as measured on the prototype list search (8px 10px, 12.5px). */}
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className={cn(
          'min-w-0 flex-1 rounded-control border border-border bg-surface px-[10px] py-2 text-compact text-ink-2 outline-none placeholder:text-subtle focus-visible:border-brand-400',
          inputClassName,
        )}
      />
      {/* Only for a query with text: spaces alone filter nothing and show no «Təmizlə» (P:2831 `regQOn`). */}
      {value.trim() && (
        // #475569 like the prototype's «Təmizlə» (P:2831), not the secondary button's #334155.
        <Button variant="secondary" size="sm" className="text-ink-3" onClick={() => onChange('')}>
          {t('common.actions.clear')}
        </Button>
      )}
    </div>
  );
}
