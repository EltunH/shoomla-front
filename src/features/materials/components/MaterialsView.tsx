import { FileOutput, Package, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { useSelectedFarm } from '@/features/farm-scope';
import { cn } from '@/shared/lib/cn';
import { Button, Callout, ComingSoon, EmptyState, PageHeader } from '@/shared/ui';
import { materialPermissions } from '../permissions';

/** Segment button of «Anbar» / «Tara» (P:2855-2865, style P:11288). */
const segmentClasses = (isOn: boolean) =>
  cn(
    'px-4 py-2 text-compact font-bold',
    isOn ? 'bg-brand-600 text-white' : 'bg-surface text-muted',
  );

/** «Materiallar & Anbar» screen (MATERIALS_SPEC section 8.1): header, segment and the one-farm rule (16b). */
export function MaterialsView() {
  const { t } = useTranslation();
  const { role } = useCurrentUser();
  const { farmId } = useSelectedFarm();
  const permissions = materialPermissions(role);
  // «Bütün bağlar» shows the total of every farm (owner Q47 b, AN-92) and is view only, like the prototype's catalogues
  // (P:9374): a purchase is written to one farm.
  const canPurchase = permissions.canWrite && farmId !== null;

  return (
    <>
      <PageHeader
        title={t('shell.nav.materials')}
        subtitle={t('materials.subtitle')}
        actions={
          <>
            {/* Stock CSV export is not built in the backend (AN-89, D-29; Q17). */}
            <ComingSoon className="*:flex-1">
              <Button variant="secondary" size="page" disabled>
                <FileOutput aria-hidden className="size-[15px]" />
                {t('materials.export')}
              </Button>
            </ComingSoon>
            {/* The purchase drawer F1 is the next step (MATERIALS_SPEC 8.1 16d). */}
            {canPurchase && (
              <ComingSoon className="*:flex-1">
                <Button size="page" disabled>
                  <Plus aria-hidden className="size-[15px]" />
                  {t('materials.purchase')}
                </Button>
              </ComingSoon>
            )}
          </>
        }
      />
      {!permissions.canWrite && <Callout className="mb-[14px]">{t('common.readOnlyRole')}</Callout>}
      <div className="mb-[14px] inline-flex overflow-hidden rounded-[10px] border border-border bg-surface">
        <button type="button" aria-pressed className={segmentClasses(true)}>
          {t('materials.tabs.stock')}
        </button>
        {/* Tara (N1) has no backend design yet (S7:243, AN-90; Q49 a). */}
        <ComingSoon>
          <button type="button" disabled aria-pressed={false} className={segmentClasses(false)}>
            {t('materials.tabs.tara')}
          </button>
        </ComingSoon>
      </div>
      {farmId === null && permissions.canWrite && (
        <Callout tone="info" className="mb-[14px]">
          {t('materials.allFarmsNotice')}
        </Callout>
      )}
      {/* The stock views (cards, value strip, groups) are MATERIALS_SPEC 8.1 16c. */}
      <EmptyState
        icon={<Package aria-hidden className="size-[22px]" />}
        title={t('materials.tabs.stock')}
        description={t('materials.stockSoon')}
      />
    </>
  );
}
