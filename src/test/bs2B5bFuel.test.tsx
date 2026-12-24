// Backend sync, slice B5b (docs/backend/sync-2026-12/b5.md, F-4, F-5, F-6, F-8, F-9): the «Yanacaq» tab on the finished
// backend's answers. A «blind» writer is a Menecer whose «Pul görmək» is off: the backend leaves the money keys out.
import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { financeKeys } from '@/features/finance';
import { db } from '@/mocks/db';
import { roleMatrixOf } from '@/mocks/roles';
import { env } from '@/shared/config/env';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';

vi.setConfig({ testTimeout: 40_000 });
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const MENECER = 'menecer@shoomla.az';

function blindManager() {
  const row = roleMatrixOf('f1').find((item) => item.role === 'MANAGER')!;
  row.toggles = row.toggles.map((item) =>
    item.key === 'SEE_MONEY' ? { ...item, on: false } : item,
  );
}

function open(email = SAHIB) {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(email);
  return renderApp('/machinery?tab=fuel');
}

/** The JSON bodies of the matching POSTs, from now to the end of the test. */
function recordBodies(path: RegExp) {
  const seen: Record<string, unknown>[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method !== 'POST' || !path.test(new URL(request.url).pathname)) return;
    void request
      .clone()
      .json()
      .then((body: Record<string, unknown>) => seen.push(body));
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return seen;
}

const field = (dialog: HTMLElement, label: string) =>
  within(dialog).getByLabelText(new RegExp(`^${label}`));
const cardOf = async (name: string) =>
  (await screen.findByRole('heading', { name })).closest('article') as HTMLElement;
const row = (docNo: string) => screen.findByRole('button', { name: new RegExp(`^${docNo}\\D`) });
const move = (docNo: string) =>
  db.fuelMoves.find((item) => item.farmId === 'f1' && item.docNo === docNo)!;

async function openForm(button: string, title: string, email = SAHIB) {
  const view = open(email);
  await view.user.click(await screen.findByRole('button', { name: button }));
  return { ...view, dialog: await screen.findByRole('dialog', { name: title }) };
}

async function openPurchase(email = SAHIB) {
  const view = await openForm('Alış (mədaxil)', 'Yanacaq alışı — çənə mədaxil', email);
  const { user, dialog } = view;
  const pick = async (label: string, option: string) => {
    await user.click(field(dialog, label));
    await user.click(await within(dialog).findByRole('option', { name: option }));
  };
  const fill = async () => {
    await user.type(field(dialog, 'Litr'), '10');
    await user.type(field(dialog, 'Qiymət'), '1.2');
    await pick('Təchizatçı', 'Yara Azerbaijan');
    await pick('Tapşırıq verən', 'Elşən Quliyev');
  };
  const save = within(dialog).getByRole('button', { name: 'Mədaxil et' });
  return { ...view, fill, save };
}

test('F-4: without «Pul görmək» the tab opens and every hidden figure is «—», never 0', async () => {
  blindManager();
  const { user } = open(MENECER);
  const card = await cardOf('Əsas çən');
  expect(within(card).getByText('dəyəri —')).toBeVisible();
  expect(within(card).getByText('150 L × —/L — 27.08.2026')).toBeVisible();
  expect(await screen.findByText('300 L × —/L = — · Yara Azerbaijan')).toBeVisible();
  expect((await row('YN-007')).textContent).toContain('FIFO —');
  expect((await row('YN-009')).textContent).toContain('itki dəyəri —');
  // A surplus took nothing: no loss is named.
  expect((await row('YN-012')).textContent).not.toContain('itki');
  const debt = (await screen.findByText('Aaf Meyvə MMC')).parentElement!;
  expect(within(debt).getByText('—')).toBeVisible();
  expect(document.body.textContent).not.toMatch(/\d\s₼/);
  await user.click(await row('YN-013'));
  const detail = await screen.findByRole('dialog', { name: 'YN-013 — yanacaq qeydi' });
  const value = async (label: string) =>
    (await within(detail).findByText(label)).nextElementSibling!.textContent;
  expect(await value('Miqdar')).toBe('25 L × —/L = —');
  expect(await value('Pul sənədi')).toBe('—');
  expect(await value('Tapşırıq verən')).toBe('—');
});

test('F-4: an issue of a caller without the money is saved and said once', async () => {
  blindManager();
  const posts = recordBodies(/\/fuel-moves\/issues$/);
  const { user, dialog } = await openForm('Verilmə', 'Yanacaq verilməsi', MENECER);
  await waitFor(() => expect(field(dialog, 'Texnika')).toHaveDisplayValue('Belarus MTZ-82'));
  await user.type(field(dialog, 'Litr'), '5');
  await user.click(within(dialog).getByRole('button', { name: 'Verilməni yaz' }));
  expect(await screen.findByText('Yanacaq verilməsi yazıldı')).toBeVisible();
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(posts).toHaveLength(1);
});

test('F-5: the total and the cash box come from the preview (`cashBalance`)', async () => {
  const accounts = recordRequests('GET', '/v1/accounts/cash');
  const { dialog, fill } = await openPurchase();
  const before = accounts.length;
  expect(await within(dialog).findByText(/^Quba Bağı kassası · qalıq 12\s500/)).toBeVisible();
  await fill();
  expect(await within(dialog).findByText(/^12\s₼$/)).toBeVisible();
  expect(accounts).toHaveLength(before);
});

test('F-5: without «Pul görmək» only «Nisyə» is offered and it is saved without a payer', async () => {
  blindManager();
  const previews = recordBodies(/\/purchases\/preview$/);
  const posts = recordBodies(/\/fuel-moves\/purchases$/);
  const { user, dialog, fill, save } = await openPurchase(MENECER);
  const pays = within(field(dialog, 'Ödəniş')).getAllByRole('option');
  expect(pays.map((option) => option.textContent)).toEqual(['Nisyə (veriləcək)']);
  expect(within(dialog).queryByLabelText(/^Ödəyən/)).toBeNull();
  expect(within(dialog).queryByText(/kassası/)).toBeNull();
  await fill();
  expect(await within(dialog).findByText(/^12\s₼$/)).toBeVisible();
  await user.click(save);
  expect(await screen.findByText('Yanacaq alışı yazıldı')).toBeVisible();
  expect(posts).toHaveLength(1);
  expect(posts[0]).toMatchObject({ payMethod: 'CREDIT', litresMilli: 10_000, unitPrice: 120 });
  expect(posts[0]).not.toHaveProperty('paidById');
  expect(previews.every((body) => body.payMethod === 'CREDIT')).toBe(true);
});

test('F-5: a payer without the cash grant (403 R-53) is said on «Ödəyən»', async () => {
  server.use(
    http.post(`${v1}/fuel-moves/purchases`, () =>
      HttpResponse.json(
        {
          error: {
            code: 'FORBIDDEN_SCOPE',
            message: 'x',
            rule: 'R-53',
            details: { field: 'paidById', employeeId: 'emp-f1-2', direction: 'OUT' },
          },
        },
        { status: 403 },
      ),
    ),
  );
  const { user, dialog, fill, save } = await openPurchase();
  await fill();
  await user.click(save);
  expect(
    await within(dialog).findByText(
      'Bu şəxsin kassadan ödəmə icazəsi yoxdur — icazəli şəxsi seçin.',
    ),
  ).toBeVisible();
  expect(field(dialog, 'Ödəyən')).toHaveAttribute('aria-invalid', 'true');
});

test('F-6: a void purchase is marked in the journal and the detail; its tank asks for a new count', async () => {
  // YN-011 was counted by YN-012, then voided.
  Object.assign(move('YN-011'), {
    status: 'VOID',
    voidReason: 'Səhv qiymət',
    voidedAt: '2026-11-20T09:00:00.000Z',
  });
  const { user } = open();
  const card = await cardOf('Əsas çən');
  const recount = 'YENİDƏN SAYILMALIDIR — sayımın saydığı alış ləğv olunub, yeni sayım yazın';
  expect(within(card).getByText(recount)).toBeVisible();
  expect(within(await cardOf('Ehtiyat çən')).queryByText(recount)).toBeNull();
  const line = await row('YN-011');
  expect(within(line).getByText('ləğv')).toBeVisible();
  expect(within(line).getByText(/^100 L × 1,25/)).toHaveClass('line-through');
  expect(within(await row('YN-013')).queryByText('ləğv')).toBeNull();
  await user.click(line);
  const detail = await screen.findByRole('dialog', { name: 'YN-011 — yanacaq qeydi' });
  expect(await within(detail).findByText('YN-011 — ləğv edilib')).toBeVisible();
  expect(within(detail).getByText('Səhv qiymət')).toBeVisible();
  expect(within(detail).queryByText(/ödənilib/)).toBeNull();
});

test('F-6: the due day, the late reason, an old record and a movement without a writer', async () => {
  Object.assign(move('YN-013'), { dueDate: '2026-12-31' });
  Object.assign(move('YN-006'), { lateReason: 'Qaimə gec gəldi' });
  Object.assign(move('YN-003'), {
    isRetro: true,
    payMethod: null,
    assignedById: null,
    paidById: null,
    createdByName: '',
  });
  const { user } = open();
  const read = async (docNo: string) => {
    await user.click(await row(docNo));
    const detail = await screen.findByRole('dialog', { name: `${docNo} — yanacaq qeydi` });
    await within(detail).findByText('Əməliyyat');
    const text = detail.textContent;
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    return text;
  };
  expect(await read('YN-013')).toContain('Son ödəniş tarixi31.12.2026');
  expect(await read('YN-006')).toContain('Gecikmə səbəbiQaimə gec gəldi');
  const old = await read('YN-003');
  expect(old).toContain('YN-003 — köhnə qeyd (kassaya və borca düşmür)');
  expect(old).not.toContain('Tapşırıq verən');
});

test('F-8: a count reason stops at 200 characters; the count reads the finance again', async () => {
  const { user, dialog, queryClient } = await openForm('Sayım', 'Çən sayımı');
  const refreshed = vi.spyOn(queryClient, 'invalidateQueries');
  await user.type(field(dialog, 'Faktiki qalıq'), '1779');
  const reason = field(dialog, 'Səbəb');
  expect(reason).toHaveAttribute('maxlength', '200');
  await user.type(reason, 'Buxarlanma');
  await user.click(within(dialog).getByRole('button', { name: 'Sayımı yaz' }));
  expect(await screen.findByText('Sayım yazıldı')).toBeVisible();
  expect(refreshed).toHaveBeenCalledWith({ queryKey: financeKeys.all });
});

test('F-9: a purchase edited after a lost answer goes with a new key; the same one keeps its key', async () => {
  const posts = recordBodies(/\/fuel-moves\/purchases$/);
  server.use(http.post(`${v1}/fuel-moves/purchases`, () => HttpResponse.error()));
  const { user, dialog, fill, save } = await openPurchase();
  await fill();
  const send = async (count: number) => {
    await waitFor(() => expect(save).toBeEnabled());
    await user.click(save);
    await waitFor(() => expect(posts).toHaveLength(count));
  };
  await send(1);
  await send(2);
  await user.type(field(dialog, 'Litr'), '0');
  await send(3);
  expect(posts[1]!.clientUuid).toBe(posts[0]!.clientUuid);
  expect(posts[2]!.litresMilli).toBe(100_000);
  expect(posts[2]!.clientUuid).not.toBe(posts[0]!.clientUuid);
});
