import { setupWorker } from 'msw/browser';
import { db } from './db';
import { handlers } from './handlers';

export const worker = setupWorker(...handlers);

/**
 * Dev only (not in the tests, whose figures assume no receipts): a few `ÖD-` receipts so the cashbook ÖD sum strip
 * and the receipt detail «Bağlı qeyd» (audit F-5, M-5) can be seen and compared live (CLAUDE.md DoD 5).
 */
function seedDemoReceipts() {
  const purchase = db.purchases.find((item) => item.docNo === 'MA-002');
  const receipt = (
    n: number,
    seed: Pick<
      (typeof db.payments)[number],
      'partyId' | 'direction' | 'amount' | 'businessDate' | 'targets' | 'note'
    > &
      Partial<Pick<(typeof db.payments)[number], 'status' | 'voidReason'>>,
  ) => ({
    id: `pay-${String(n).padStart(3, '0')}`,
    farmId: 'f1',
    docNo: `ÖD-${String(n).padStart(3, '0')}`,
    partyKind: 'PARTY' as const,
    assignedById: null,
    executedById: 'emp-f1-1',
    status: 'CONFIRMED' as const,
    voidReason: null,
    createdAt: `${seed.businessDate}T10:00:00Z`,
    ...seed,
  });
  db.payments.push(
    receipt(1, {
      partyId: 'pty-c-02',
      direction: 'IN',
      amount: 20_000,
      businessDate: '2026-09-26',
      targets: ['ev-gs-002'],
      note: 'Beh — satış avansı',
    }),
    receipt(2, {
      partyId: 'pty-c-01',
      direction: 'IN',
      amount: 30_000,
      businessDate: '2026-10-02',
      targets: [],
      note: null,
    }),
    receipt(3, {
      partyId: 'pty-s-01',
      direction: 'OUT',
      amount: 1_000,
      businessDate: '2026-10-06',
      targets: purchase ? [purchase.id] : [],
      note: 'Beh — alış avansı',
    }),
    receipt(4, {
      partyId: 'pty-s-01',
      direction: 'OUT',
      amount: 500,
      businessDate: '2026-10-07',
      targets: [],
      note: null,
      status: 'VOID',
      voidReason: 'Səhv yazılıb',
    }),
  );
  db.paymentSequence = Math.max(db.paymentSequence, 4);
}
seedDemoReceipts();
