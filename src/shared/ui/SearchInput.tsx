import { useTranslation } from 'react-i18next';
import { Button } from './Button';

type SearchInputProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  label: string;
};

/** List search with a "clear" button that appears once something is typed (PATTERNS.md section 5). */
export function SearchInput({ value, onChange, placeholder, label }: SearchInputProps) {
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
        className="min-w-0 flex-1 rounded-control border border-border bg-surface px-[10px] py-2 text-compact text-ink-2 outline-none placeholder:text-subtle focus-visible:border-brand-400"
      />
      {value && (
        <Button variant="secondary" size="sm" onClick={() => onChange('')}>
          {t('common.actions.clear')}
        </Button>
      )}
    </div>
  );
}
