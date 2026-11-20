import { ChevronDown, Plus, Warehouse } from 'lucide-react';
import { DropdownMenu } from 'radix-ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { cn } from '@/shared/lib/cn';
import { useSelectedFarm } from '../hooks/useSelectedFarm';
import { ALL_FARMS } from '../store/useFarmScopeStore';
import { FarmCreateDialog } from './FarmCreateDialog';

type OptionProps = {
  value: string;
  label: string;
  kind: string;
  isMuted?: boolean;
};

function Option({ value, label, kind, isMuted = false }: OptionProps) {
  return (
    <DropdownMenu.RadioItem
      value={value}
      className="flex cursor-pointer items-center gap-2.5 rounded-lg px-[11px] py-[9px] outline-none data-highlighted:bg-canvas data-[state=checked]:bg-brand-50"
    >
      <span
        aria-hidden
        className={cn('size-[7px] shrink-0 rounded-full', isMuted ? 'bg-muted' : 'bg-brand-600')}
      />
      {/* One line: the name, then the kind on the right (P:184-188; audit AR-19). */}
      <span className="min-w-0 flex-1 truncate text-control font-medium text-ink">{label}</span>
      <span className="shrink-0 text-label text-muted">{kind}</span>
    </DropdownMenu.RadioItem>
  );
}

/** Top-bar orchard switcher (prototype L159-187). Every module filters by the selected orchard. */
export function FarmSwitcher() {
  const { t } = useTranslation();
  const { role, allFarms } = useCurrentUser();
  const { farms, farm, canSelectAll, select } = useSelectedFarm();
  const label = farm?.name ?? t('shell.allFarms');
  const [isCreating, setCreating] = useState(false);
  // The backend's rule (BW8d5): LAND CREATE, the Sahib and the Menecer (BE rbac-matrix.ts:104, :195), and every farm
  // (`/me` `allFarms`, BE farm.service.ts:76-78); owner Q426 a; the prototype shows it to every unscoped user, P:16966.
  const canCreate = allFarms && (role === 'OWNER' || role === 'MANAGER');

  return (
    <>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger
          aria-label={`${t('shell.farmSwitcher')}: ${label}`}
          className="flex min-h-10 items-center gap-1.5 rounded-control border border-border bg-surface px-[9px] py-[7px] hover:bg-canvas md:min-h-0 md:gap-[9px] md:px-[13px]"
        >
          <Warehouse aria-hidden className="size-4 shrink-0 text-brand-600" />
          <span className="max-w-[84px] truncate text-input font-semibold text-ink md:max-w-[140px]">
            {label}
          </span>
          <ChevronDown aria-hidden className="size-[15px] shrink-0 text-subtle" />
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="start"
            sideOffset={6}
            className="z-40 w-[248px] animate-fade rounded-[11px] border border-border bg-surface p-1.5 shadow-menu"
          >
            <DropdownMenu.RadioGroup value={farm?.id ?? ALL_FARMS} onValueChange={select}>
              {canSelectAll && (
                <Option
                  value={ALL_FARMS}
                  label={t('shell.allFarms')}
                  kind={t('shell.allFarmsKind')}
                  isMuted
                />
              )}
              {farms.map((item) => (
                <Option
                  key={item.id}
                  value={item.id}
                  label={item.name}
                  kind={item.status === 'ARCHIVED' ? t('shell.archivedFarm') : t('shell.farmKind')}
                  isMuted={item.status === 'ARCHIVED'}
                />
              ))}
            </DropdownMenu.RadioGroup>
            {canCreate && (
              // «Yeni bağ yarat» (P:190-195); its «n / limit bağ» counter waits for Phase SA (owner N1 a, Q427).
              <DropdownMenu.Item
                onSelect={() => setCreating(true)}
                className="mt-1 flex cursor-pointer items-center gap-2.5 rounded-lg border-t border-divider px-[11px] py-[9px] text-compact font-bold text-brand-700 outline-none data-highlighted:bg-canvas"
              >
                <Plus aria-hidden className="size-[14px] shrink-0" />
                {t('shell.farmCreate.open')}
              </DropdownMenu.Item>
            )}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      {isCreating && <FarmCreateDialog onClose={() => setCreating(false)} />}
    </>
  );
}
