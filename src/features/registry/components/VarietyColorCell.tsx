import { LoaderCircle } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { errorMessageKey } from '@/shared/api';
import { useInFlight } from '@/shared/lib/useInFlight';
import { toast } from '@/shared/ui';
import { useSetVarietyColor } from '../api/varietiesApi';
import { varietyName } from '../systemLabels';
import type { StatusMode, VarietyRow } from '../types';

/** The registry palette (P:9589), in its order. */
const VARIETY_PALETTE = [
  '#16a34a',
  '#65a30d',
  '#0d9488',
  '#0ea5e9',
  '#2563eb',
  '#7c3aed',
  '#c026d3',
  '#db2777',
  '#ef4444',
  '#f97316',
  '#f59e0b',
  '#475569',
] as const;

/**
 * «Rəng» of a variety row (P:10035-10038). A writer gets the 12 swatches (20×20, radius 6, gap 5, wrapping at 170;
 * the current colour ringed `0 0 0 2px #fff, 0 0 0 4px {hex}`, none when it is outside the palette, P:7950); a click
 * saves the colour for the sort name in every orchard (owner Q228 a, planned) and toasts «Yadda saxlanıldı», the same
 * colour too (P:7596); one request at a time. «Bütün bağlar» shows the colour as a dot (view only, Q227 a), and so
 * does a writer who does not cover every orchard: the colour is the organisation's (BE `PUT /v1/varieties/{id}/color`,
 * else 403 FORBIDDEN_SCOPE; empty `farmIds` = every orchard); a read role sees nothing (P:10036).
 */
export function VarietyColorCell({ row, mode }: { row: VarietyRow; mode: StatusMode }) {
  const { t } = useTranslation();
  const user = useCurrentUser();
  const setColor = useSetVarietyColor();
  const inFlight = useInFlight();
  const [picked, setPicked] = useState<string | null>(null);
  if (mode === 'none') return null;
  if (mode === 'text' || user.farmIds.length > 0) {
    return row.color ? (
      <span
        role="img"
        aria-label={row.color}
        title={row.color}
        className="inline-block size-3 rounded-full"
        style={{ backgroundColor: row.color }}
      />
    ) : null;
  }
  const save = (color: string) => {
    setPicked(color);
    inFlight.run(() =>
      setColor.mutateAsync(
        { id: row.id, color },
        {
          onSuccess: () => toast.success(t('registry.catalog.saved')),
          onError: (error) => toast.error(t(errorMessageKey(error))),
        },
      ),
    );
  };
  return (
    <div
      role="group"
      aria-label={t('registry.catalog.varieties.palette', { name: varietyName(row, t) })}
      aria-busy={inFlight.pending || undefined}
      className="flex max-w-[170px] flex-wrap gap-[5px]"
    >
      {VARIETY_PALETTE.map((color) => {
        const current = row.color?.toLowerCase() === color;
        return (
          <button
            key={color}
            type="button"
            title={color}
            aria-label={color}
            aria-pressed={current}
            disabled={inFlight.pending}
            onClick={() => save(color)}
            className="grid size-5 cursor-pointer place-items-center rounded-[6px] disabled:cursor-wait"
            style={{
              backgroundColor: color,
              ...(current ? { boxShadow: `0 0 0 2px #fff, 0 0 0 4px ${color}` } : {}),
            }}
          >
            {inFlight.pending && picked === color && (
              <LoaderCircle aria-hidden className="size-3 animate-spin text-white" />
            )}
          </button>
        );
      })}
    </div>
  );
}
