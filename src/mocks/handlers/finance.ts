import { http } from 'msw';
import type { Role } from '@/features/auth';
import { env } from '@/shared/config/env';
import { db } from '../db';
import { purchaseEvent, withPartyName } from '../finance';
import { paged } from '../respond';
import { guard, scopedFarms } from '../session';

// Mock of /v1/finance/* following backend 3.08 on `main` (FINANCE_SPEC section 4). Response names (inferred).
const v1 = `${env.apiBaseUrl}/v1`;
/** `NavModule.FINANCE` READ: Sahib, Mühasib, Menecer, Baxış (FINANCE_BACKEND 2). */
const READERS: readonly Role[] = ['OWNER', 'ACCOUNTANT', 'MANAGER', 'VIEWER'];

const params = (request: Request) => new URL(request.url).searchParams;

/** Manual records plus the purchase rows of the materials mock, newest first (S0:109). */
const ledger = () =>
  [...db.financeEvents, ...db.purchases.flatMap((purchase) => purchaseEvent(purchase) ?? [])].map(
    (event) => withPartyName(event, db.parties),
  );

export const financeHandlers = [
  http.get(`${v1}/finance/events`, ({ request }) => {
    const denied = guard(request, READERS);
    if (denied) return denied;
    const query = params(request);
    const farmIds = scopedFarms(request).map((farm) => farm.id);
    const filter = (key: 'kind' | 'payment' | 'status') => query.get(key);
    const from = query.get('from');
    const to = query.get('to');
    return paged(
      ledger()
        .filter(
          (event) =>
            farmIds.includes(event.farmId) &&
            (!filter('kind') || event.kind === filter('kind')) &&
            (!filter('payment') || event.payment === filter('payment')) &&
            (!filter('status') || event.status === filter('status')) &&
            (!from || event.businessDate >= from) &&
            (!to || event.businessDate <= to),
        )
        .toSorted(
          (a, b) =>
            b.businessDate.localeCompare(a.businessDate) || b.createdAt.localeCompare(a.createdAt),
        ),
      request,
    );
  }),
];
