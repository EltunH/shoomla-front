import i18n from 'i18next';
import { financeApi } from '@/features/finance/api/financeApi';
import { recordsOf } from '@/features/finance/mayaRecords';
import type { MayaFilters } from '@/features/finance/types';
import { db } from '@/mocks/db';
import { FINANCE_CATEGORIES } from '@/mocks/finance';
import { VARIETIES } from '@/mocks/plantings';

const NONE: MayaFilters = { parcelId: '', varietyId: '', type: '', q: '', categoryId: '' };

/**
 * Xərc-izahat of every open season of the farm (every farm for null) as the screen groups it (BW8j5: one
 * `GET /v1/finance/maya/explain` per season, shares grouped by record, owner Q566 re-decided b). `amount` and
 * `recordCount` are the test's own count over the mock's answer.
 */
export async function explainRecords(farmId: string | null, filters: Partial<MayaFilters> = {}) {
  const seasons = db.seasons.filter(
    (season) => season.status === 'OPEN' && (farmId === null || season.farmId === farmId),
  );
  const answers = await Promise.all(
    seasons.map((season) =>
      financeApi.mayaExplain(season.farmId, season.id, { ...NONE, ...filters }, 10),
    ),
  );
  const shares = answers.flatMap((answer) => answer.shares);
  const records = recordsOf(
    shares,
    {
      parcel: (id, written) => written ?? id,
      variety: (id) => VARIETIES.find((item) => item.id === id)?.name ?? '—',
      category: (id) => FINANCE_CATEGORIES.find((item) => item.id === id)?.name ?? '—',
    },
    i18n.t.bind(i18n),
  );
  return {
    records,
    shares,
    amount: shares.reduce((sum, share) => sum + (share.amount ?? 0), 0),
    recordCount: records.length,
  };
}
