import { ClipboardCheck, FileInput, FileOutput, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { isArchived } from '@/features/auth';
import { ExportDrawer } from '@/features/exports';
import { useAccess, useSelectedFarm } from '@/features/farm-scope';
import { farmScopeQuery } from '@/shared/api';
import { cn } from '@/shared/lib/cn';
import { MILLI } from '@/features/field-work';
import { Button, Callout, PageHeader, toast } from '@/shared/ui';
import { useTaraTypesQuery } from '../api/taraApi';
import { materialPermissions } from '../permissions';
import { PurchaseDrawer } from './PurchaseDrawer';
import { StockImportDialog } from './StockImportDialog';
import { StockView } from './StockView';
import { TaraCountForm } from './TaraCountForm';
import { TaraReceiptForm, type TaraMovePrefill } from './TaraReceiptForm';
import { TaraTypeForm } from './TaraTypeForm';
import { TaraView } from './TaraView';
import { openStockRow, useStockViewStore } from '../store/useStockViewStore';

/** The navigation state of a header search material hit (`features/search`, AU5). */
const stockRowSchema = z.object({
  stockRow: z.object({
    state: z.enum(['IN_FIELD', 'IN_STOCK', 'UNUSABLE']),
    rowId: z.string(),
  }),
});

/** Segment button of «Anbar» / «Tara» (P:2855-2865, style P:11288). */
const segmentClasses = (isOn: boolean) =>
  cn(
    'px-4 py-2 text-compact font-bold',
    isOn ? 'bg-brand-600 text-white' : 'bg-surface text-muted',
  );

/** «Sayım» / «Tara növü» on the segment row (P:2904-2905). */
const SEGMENT_ACTION =
  'inline-flex items-center gap-[6px] rounded-[9px] border border-border bg-surface px-[14px] py-[9px] text-compact font-semibold text-ink-2';

/** «Materiallar & Anbar» screen (MATERIALS_SPEC section 8.1): header, segment, the one-farm rule and tab «Anbar». */
export function MaterialsView() {
  const { t } = useTranslation();
  const access = useAccess();
  const { farm, farmId } = useSelectedFarm();
  const permissions = materialPermissions(access);
  // «Bütün bağlar» shows the total of every farm (owner Q47 b, AN-92) and is view only, like the prototype's catalogues
  // (P:9374): a purchase is written to one farm.
  const canPurchase = permissions.canWrite && farmId !== null;
  const [isBuying, setIsBuying] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  // The segment survives a farm switch and a module round trip (`matTab`, P:6971, gate B10b G-2).
  const tab = useStockViewStore((state) => state.tab);
  const setView = useStockViewStore((state) => state.set);
  const isTara = tab === 'tara';
  const taraTypes = useTaraTypesQuery(farmId, isTara && canPurchase);
  const [receipt, setReceipt] = useState<TaraMovePrefill | null>(null);
  const [isTypeOpen, setIsTypeOpen] = useState(false);
  // `_actFarmLoc` (P:11463): the active farm (a receipt is written in one farm only, OQ-2 c).
  const homeLoc = `f:${farmId ?? ''}`;
  // «Yeni tara qəbzi» (P:11612-11613): the first active type of the list, else the toast and nothing opens.
  const openReceipt = () => {
    const first = taraTypes.data?.find((type) => type.active);
    if (!first) {
      toast.error(t('materials.tara.move.noType'));
      return;
    }
    setReceipt({ kind: 'gonder', typeId: first.id, qty: '', from: homeLoc, to: '' });
  };
  // «Sayım» (P:11614): the first active type, else the same toast.
  const [countType, setCountType] = useState<string | null>(null);
  // An error toast asked for while rendering is shown by the effect: a new object each time, its text fixed when asked, so
  // a language switch never repeats it (gate G-4, R2-1).
  const [notice, setNotice] = useState<{ text: string } | null>(null);
  useEffect(() => {
    if (notice) toast.error(notice.text);
  }, [notice]);
  const openCount = () => {
    const first = taraTypes.data?.find((type) => type.active);
    if (!first) {
      setNotice({ text: t('materials.tara.move.noType') });
      return;
    }
    setCountType(first.id);
  };
  // The finance «Sayıma keç» (P:11770) lands here with `{ taraCount }`: the Tara tab, then the count once the types
  // are read; «Bütün bağlar» asks for a farm (OQ-2 c). The history entry drops it so Back never reopens it.
  const location = useLocation();
  const navigate = useNavigate();
  const [countAsked, setCountAsked] = useState(
    () => (location.state as { taraCount?: boolean } | null)?.taraCount === true,
  );
  const [seenKey, setSeenKey] = useState(location.key);
  if (seenKey !== location.key) {
    setSeenKey(location.key);
    if ((location.state as { taraCount?: boolean } | null)?.taraCount === true) setCountAsked(true);
  }
  if (countAsked && isTara) {
    if (!canPurchase) {
      setCountAsked(false);
      if (permissions.canWrite) setNotice({ text: t('materials.tara.needFarm') });
    } else if (taraTypes.data) {
      setCountAsked(false);
      openCount();
    }
  }
  // The store switch and the toasts are side effects: they run after the render (gate G-4).
  useEffect(() => {
    if (countAsked && !isTara) setView({ tab: 'tara' });
  }, [countAsked, isTara, setView]);
  const hasCountState = (location.state as { taraCount?: boolean } | null)?.taraCount === true;
  useEffect(() => {
    if (hasCountState) void navigate({ search: location.search }, { replace: true, state: null });
  }, [hasCountState, location.search, navigate]);
  // A header search material hit (`features/search`, AU5) lands with its row: the Anbar tab on the row's state with the
  // row open (P:14337), read once.
  const hit = stockRowSchema.safeParse(location.state).data?.stockRow;
  const hitState = hit?.state ?? null;
  const hitRow = hit?.rowId ?? null;
  useEffect(() => {
    if (!hitState || !hitRow) return;
    openStockRow(hitState, hitRow);
    void navigate({ search: location.search }, { replace: true, state: null });
  }, [hitState, hitRow, location.search, navigate]);
  // The alerts' tara row lands on the Tara tab (`matTab:'tara'`, P:14750; group BF, BF2d), read once.
  const taraAsked = (location.state as { materialsTab?: string } | null)?.materialsTab === 'tara';
  useEffect(() => {
    if (!taraAsked) return;
    setView({ tab: 'tara' });
    void navigate({ search: location.search }, { replace: true, state: null });
  }, [taraAsked, location.search, navigate, setView]);

  return (
    <>
      <PageHeader
        title={t('shell.nav.materials')}
        actions={
          <>
            {/* «İmport» (opening stock, P:271-273) on both segments (owner Q172 a), only where stock can be written: not
                for the read roles, not in «Bütün bağlar» (owner Q161 b, Q162 a; the prototype shows it to every money
                reader, P:17125); it writes prices, so not without the money either (the backend's 403). On a phone it
                keeps its width like «İxrac» (P:271). */}
            {canPurchase && permissions.seesMoney && (
              <Button
                variant="secondary"
                className="max-md:grow-0! max-md:basis-auto!"
                title={t('materials.import.button')}
                onClick={() => setIsImportOpen(true)}
              >
                <FileInput aria-hidden className="size-[15px]" />
                {t('materials.import.label')}
              </Button>
            )}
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
            {/* On Tara the primary is «Yeni tara qəbzi» for writers (P:8686, P:16758). */}
            {/* «Bütün bağlar» is view only (owner OQ-2 c, gate B11d1 G-1): a receipt needs one farm. */}
            {isTara && canPurchase && (
              <Button size="page" disabled={!taraTypes.data} onClick={openReceipt}>
                <Plus aria-hidden className="size-[15px]" />
                {t('materials.tara.newReceipt')}
              </Button>
            )}
            {!isTara && canPurchase && (
              <Button size="page" onClick={() => setIsBuying(true)}>
                <Plus aria-hidden className="size-[15px]" />
                {t('materials.purchase')}
              </Button>
            )}
          </>
        }
      />
      {/* On an archived farm the shell's notice gives the reason (owner decision 6a), not the role. */}
      {!permissions.canWrite && !isArchived(access) && (
        <Callout tone="readOnly">{t('common.readOnlyRole')}</Callout>
      )}
      <div className="mb-[14px] flex flex-wrap items-center gap-[10px]">
        <div className="inline-flex overflow-hidden rounded-[10px] border border-border bg-surface">
          <button
            type="button"
            aria-pressed={!isTara}
            onClick={() => setView({ tab: 'stock' })}
            className={segmentClasses(!isTara)}
          >
            {t('materials.tabs.stock')}
          </button>
          {/* Tara (N1, AN-90) against the mock first (owner Q49 a). */}
          <button
            type="button"
            aria-pressed={isTara}
            onClick={() => setView({ tab: 'tara' })}
            className={segmentClasses(isTara)}
          >
            {t('materials.tabs.tara')}
          </button>
        </div>
        {isTara && permissions.canWrite && (
          <>
            <span className="flex-1" />
            {/* «Sayım» (P:2904): one farm only, «Bütün bağlar» is view only (owner OQ-2 c, as «Yeni tara qəbzi»). */}
            {canPurchase && (
              <button
                type="button"
                disabled={!taraTypes.data}
                onClick={openCount}
                className={cn(SEGMENT_ACTION, 'cursor-pointer disabled:cursor-not-allowed')}
              >
                <ClipboardCheck aria-hidden className="size-[14px] text-brand-700" />
                <span className="text-brand-700">{t('materials.tara.count.button')}</span>
              </button>
            )}
            {/* «Tara növü» (P:2905, P:11611): «Bütün bağlar» asks for one farm (`_ttNeedF`, P:11449; OQ-2 c). */}
            <button
              type="button"
              onClick={() =>
                farmId ? setIsTypeOpen(true) : toast.error(t('materials.tara.needFarm'))
              }
              className={cn(SEGMENT_ACTION, 'cursor-pointer')}
            >
              <Plus aria-hidden className="size-[14px]" />
              {t('materials.tara.newType')}
            </button>
          </>
        )}
      </div>
      {/* The «Alış» notice is the Anbar tab's (gate B11a G-6). */}
      {farmId === null && permissions.canWrite && !isTara && (
        <Callout tone="info" className="mb-[14px]">
          {t('materials.allFarmsNotice')}
        </Callout>
      )}
      {/* key: another farm (or «Bütün bağlar») starts with fresh dialogs; the cards and the search live in
          `useStockViewStore` and survive it (map §2, gate B10b G-1). */}
      {isTara ? (
        <TaraView
          key={farmId ?? 'all'}
          farmId={farmId}
          farmName={farm?.name ?? null}
          canWrite={permissions.canWrite}
          canDelete={permissions.canDelete}
          onReturn={(location, typeId, qtyMilli) =>
            setReceipt({
              kind: 'qayit',
              typeId,
              // The prototype fills the raw figure (`String(q)`, P:11561).
              qty: String(qtyMilli / MILLI),
              from: location,
              to: homeLoc,
            })
          }
          onTransferReturn={setReceipt}
        />
      ) : (
        <StockView
          key={farmId ?? 'all'}
          farmId={farmId}
          seesMoney={permissions.seesMoney}
          canWrite={canPurchase}
        />
      )}
      {isExportOpen && (
        <ExportDrawer
          initialType="anbar"
          farmName={farm?.name ?? null}
          // The file lists every record of the scope: no category, state or search filter (P:7521, P:14266).
          query={farmScopeQuery(farmId)}
          seesMoney={permissions.seesMoney}
          onClose={() => setIsExportOpen(false)}
        />
      )}
      {isImportOpen && farmId && (
        <StockImportDialog farmId={farmId} onClose={() => setIsImportOpen(false)} />
      )}
      {receipt && farmId && (
        <TaraReceiptForm
          // A new opener starts a fresh form.
          key={JSON.stringify(receipt)}
          farmId={farmId}
          homeLoc={homeLoc}
          prefill={receipt}
          onClose={() => setReceipt(null)}
        />
      )}
      {countType && farmId && (
        <TaraCountForm
          farmId={farmId}
          homeLoc={homeLoc}
          typeId={countType}
          onClose={() => setCountType(null)}
        />
      )}
      {isTypeOpen && farmId && farm && (
        <TaraTypeForm
          farmId={farmId}
          farmName={farm.name}
          type={null}
          onClose={() => setIsTypeOpen(false)}
        />
      )}
      {isBuying && canPurchase && (
        <PurchaseDrawer
          farmId={farmId}
          seesMoney={permissions.seesMoney}
          onClose={() => setIsBuying(false)}
        />
      )}
    </>
  );
}
