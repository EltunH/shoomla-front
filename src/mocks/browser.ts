import { setupWorker } from 'msw/browser';
import { db } from './db';
import { event } from './finance';

// The handlers load as their own chunk (the mock data stays here): one mock chunk had outgrown the 245 KB chunk budget
// (S3 RC6). Top-level await: `worker` is ready when this module's import resolves (src/main.tsx, the parity scripts).
const { handlers } = await import('./handlers');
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

/**
 * Dev only: a paid sale of Fermer Kooperativi (settled, balance 0), so the registry delete dialog's warning state «Bu
 * qeydlə bağlı 1 satış/ödəniş qeydi var» can be reached live (S3 RP2 I-20, P:17109). The next `GS-` number, like a sale
 * written in the app.
 */
function seedDemoRegistryStates() {
  const sequence = String(
    db.financeEvents.filter((item) => item.docNo.startsWith('GS-')).length + 1,
  ).padStart(3, '0');
  db.financeEvents.push(
    event({
      farmId: 'f1',
      docNo: `GS-${sequence}`,
      kind: 'INCOME',
      categoryId: 'fc-f1-crop-sales',
      amount: 45_000,
      payment: 'PAID',
      partyId: 'pty-c-05',
      product: 'Alma',
      businessDate: '2026-10-08',
    }),
  );
}
seedDemoRegistryStates();
