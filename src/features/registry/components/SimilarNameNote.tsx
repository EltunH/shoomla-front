import { useTranslation } from 'react-i18next';

/** The amber «oxşar ad var» line under a catalogue name (Z-18): a warning only, the save stays on. */
export function SimilarNameNote({ names }: { names: string[] }) {
  const { t } = useTranslation();
  if (names.length === 0) return null;
  return (
    <p role="status" className="mt-1.5 text-[11.5px] leading-[1.5] text-warning-strong">
      {t('registry.catalog.similarName', { names: names.map((name) => `«${name}»`).join(', ') })}
    </p>
  );
}
