import { Search } from 'lucide-react';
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
      <div className="flex flex-1 items-center gap-[9px] rounded-control border border-border bg-canvas px-3 py-2">
        <Search aria-hidden className="size-4 shrink-0 text-subtle" />
        <input
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          aria-label={label}
          className="w-full bg-transparent text-control text-ink outline-none placeholder:text-subtle"
        />
      </div>
      {value && (
        <Button variant="secondary" size="sm" onClick={() => onChange('')}>
          {t('common.actions.clear')}
        </Button>
      )}
    </div>
  );
}
