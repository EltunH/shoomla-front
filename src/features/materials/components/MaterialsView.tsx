import { FileOutput, Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { ExportDrawer } from '@/features/exports';
import { useSelectedFarm } from '@/features/farm-scope';
import { cn } from '@/shared/lib/cn';
import { Button, Callout, ComingSoon, PageHeader } from '@/shared/ui';
import { materialPermissions } from '../permissions';
import { PurchaseDrawer } from './PurchaseDrawer';
import { StockView } from './StockView';

/** Segment button of «Anbar» / «Tara» (P:2855-2865, style P:11288). */
const segmentClasses = (isOn: boolean) =>
  cn(
    'px-4 py-2 text-compact font-bold',
    isOn ? 'bg-brand-600 text-white' : 'bg-surface text-muted',
  );

/** «Materiallar & Anbar» screen (MATERIALS_SPEC section 8.1): header, segment, the one-farm rule and tab «Anbar». */
export function MaterialsView() {
  const { t } = useTranslation();
  const { role } = useCurrentUser();
  const { farm, farmId } = useSelectedFarm();
  const permissions = materialPermissions(role);
  // «Bütün bağlar» shows the total of every farm (owner Q47 b, AN-92) and is view only, like the prototype's catalogues
  // (P:9374): a purchase is written to one farm.
  const canPurchase = permissions.canWrite && farmId !== null;
  const [isBuying, setIsBuying] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);

  return (
    <>
      <PageHeader
        title={t('shell.nav.materials')}
        subtitle={t('materials.subtitle')}
        actions={
          <>
            {/* Every reader of the view exports the stock CSV (P:274-276, P:17127-17129; AN-89). Alone in the header on
                a phone it keeps its width (P:275, gate B10a G-2). */}
            <Button
              variant="secondary"
              className="max-md:grow-0! max-md:basis-auto!"
              title={t('materials.exportTitle')}
              onClick={() => setIsExportOpen(true)}
            >
              <FileOutput aria-hidden className="size-[15px]" />
              {t('materials.export')}
            </Button>
            {canPurchase && (
              <Button size="page" onClick={() => setIsBuying(true)}>
                <Plus aria-hidden className="size-[15px]" />
                {t('materials.purchase')}
              </Button>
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
      {/* key: another farm (or «Bütün bağlar») starts with fresh dialogs; the cards and the search live in
          `useStockViewStore` and survive it (map §2, gate B10b G-1). */}
      <StockView
        key={farmId ?? 'all'}
        farmId={farmId}
        seesMoney={permissions.seesMoney}
        canWrite={canPurchase}
      />
      {isExportOpen && (
        <ExportDrawer
          initialType="anbar"
          farmName={farm?.name ?? null}
          // The file lists every record of the scope: no category, state or search filter (P:7521, P:14266).
          query={farmId ? { farmId } : {}}
          seesMoney={permissions.seesMoney}
          onClose={() => setIsExportOpen(false)}
        />
      )}
      {isBuying && canPurchase && (
        <PurchaseDrawer farmId={farmId} onClose={() => setIsBuying(false)} />
      )}
    </>
  );
}
