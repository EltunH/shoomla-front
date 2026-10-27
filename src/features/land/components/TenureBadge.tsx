import { useTranslation } from 'react-i18next';
import { Badge } from '@/shared/ui';
import type { TenureType } from '../types';

/** «Mülkiyyət» green, every lease kind blue (P:10698). */
export function TenureBadge({ tenure }: { tenure: TenureType | undefined }) {
  const { t } = useTranslation();
  if (!tenure) return <span className="text-subtle">—</span>;
  return (
    <Badge tone={tenure === 'OWNED' ? 'success' : 'info'}>{t(`land.tenure.types.${tenure}`)}</Badge>
  );
}
