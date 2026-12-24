// TX7 (docs/inventory/drafts/tx7-fuel-tank-purchase.md «Tests to write first» T1 .. T11): the tank create / edit / delete
// and the fuel purchase of the «Yanacaq» tab, against the fuel write mock (src/mocks/handlers/fuel.ts).
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { db } from '@/mocks/db';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { todayIso } from '@/features/plantings';
import { env } from '@/shared/config/env';
import { renderApp, signInAs } from './renderApp';
import { holdRequests, recordRequests } from './requests';
import { server } from './server';

vi.setConfig({ testTimeout: 40_000 });
const v1 = `${env.apiBaseUrl}/v1`;

function open(email = 'sahib@shoomla.az', farm = 'f1') {
  useFarmScopeStore.setState({ selection: farm });
  signInAs(email);
  return renderApp('/machinery?tab=fuel');
}

/** The JSON bodies of the matching requests, from now to the end of the test. */
function recordBodies(method: string, path: RegExp) {
  const seen: Record<string, unknown>[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method !== method || !path.test(new URL(request.url).pathname)) return;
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

const refusal = (status: number, error: Record<string, unknown>) =>
  HttpResponse.json({ error: { message: 'x', ...error } }, { status });

const cardOf = async (name: string) =>
  (await screen.findByRole('heading', { name })).closest('article') as HTMLElement;

async function openTankForm(user: UserEvent) {
  await user.click(await screen.findByRole('button', { name: 'Çən' }));
  return screen.findByRole('dialog', { name: 'Yeni çən / depo' });
}

const field = (dialog: HTMLElement, label: string) =>
  within(dialog).getByLabelText(new RegExp(`^${label}`));

test('T1 B7-1 .. B7-3: tank form defaults and field rules', async () => {
  const posts = recordBodies('POST', /\/v1\/fuel-tanks$/);
  const { user } = open();
  const dialog = await openTankForm(user);
  const name = field(dialog, 'Ad');
  expect(name).toHaveValue('');
  expect(name).toHaveAttribute('placeholder', 'məs. Əsas çən');
  expect(document.activeElement).toBe(name);
  expect(field(dialog, 'Tutum')).toHaveAttribute('placeholder', 'məs. 2000');
  expect(field(dialog, 'Minimum hədd')).toHaveAttribute('placeholder', 'siqnal həddi');
  expect(
    within(dialog).getByText(
      'Çən aktiv bağa yazılır (kassa=bağ prinsipi). Qalıq minimum həddən aşağı düşəndə Xəbərdarlıqlarda siqnal yanır.',
    ),
  ).toBeVisible();
  const create = within(dialog).getByRole('button', { name: 'Yarat' });
  expect(create).toBeDisabled();
  await user.type(name, ' A ');
  expect(create).toBeDisabled();
  await user.clear(name);
  await user.type(name, 'AB');
  expect(create).toBeEnabled();
  await user.type(field(dialog, 'Tutum'), '-5');
  expect(within(dialog).getByText('Mənfi ola bilməz.')).toBeVisible();
  expect(create).toBeDisabled();
  await user.clear(field(dialog, 'Tutum'));
  await user.type(field(dialog, 'Tutum'), '1.5');
  await user.type(field(dialog, 'Minimum hədd'), '500');
  expect(create).toBeEnabled();
  await user.click(create);
  await waitFor(() => expect(posts).toHaveLength(1));
  expect(posts[0]).toMatchObject({
    farmId: 'f1',
    name: 'AB',
    capacityMilli: 1500,
    minMilli: 500_000,
  });
  expect(posts[0]?.clientUuid).toEqual(expect.any(String));
  cleanup();
  // The no-tank orchard: «+ Çən yarat» opens on «Əsas çən»; a capacity of 0 is not sent.
  const empty = open('yeni@shoomla.az', 'f3');
  await empty.user.click(await screen.findByRole('button', { name: '+ Çən yarat' }));
  const first = await screen.findByRole('dialog', { name: 'Yeni çən / depo' });
  expect(field(first, 'Ad')).toHaveValue('Əsas çən');
  await empty.user.type(field(first, 'Tutum'), '0');
  await empty.user.click(within(first).getByRole('button', { name: 'Yarat' }));
  await waitFor(() => expect(posts).toHaveLength(2));
  expect(posts[1]).not.toHaveProperty('capacityMilli');
  expect(posts[1]).not.toHaveProperty('minMilli');
  expect(await screen.findByRole('heading', { name: 'Əsas çən' })).toBeVisible();
});

test('T2 B7-4, B7-5: a used name answers on the field; a double click sends one POST', async () => {
  const posts = recordRequests('POST', /\/v1\/fuel-tanks$/);
  const { user } = open();
  const dialog = await openTankForm(user);
  await user.type(field(dialog, 'Ad'), 'Əsas çən');
  await user.click(within(dialog).getByRole('button', { name: 'Yarat' }));
  expect(await within(dialog).findByText('Bu bağda bu adla çən artıq var.')).toBeVisible();
  await user.clear(field(dialog, 'Ad'));
  await user.type(field(dialog, 'Ad'), 'Üçüncü çən');
  await user.dblClick(within(dialog).getByRole('button', { name: 'Yarat' }));
  expect(await screen.findByText('Çən əlavə olundu')).toBeVisible();
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(posts).toHaveLength(2);
  expect(await screen.findByRole('heading', { name: 'Üçüncü çən' })).toBeVisible();
});

test('T3 B7-6: Escape closes the clean fuel forms (owner Q717 a)', async () => {
  const { user } = open();
  await openTankForm(user);
  await user.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  await user.click(screen.getByRole('button', { name: 'Alış (mədaxil)' }));
  await screen.findByRole('dialog', { name: 'Yanacaq alışı — çənə mədaxil' });
  await user.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
});

test('T4 B7-7 .. B7-9: tank edit: no change sends nothing; the changed keys with null; 409 stays', async () => {
  const patches = recordBodies('PATCH', /\/v1\/fuel-tanks\/tk-f1-main$/);
  const { user } = open();
  const editOf = async () => {
    await user.click(within(await cardOf('Əsas çən')).getByRole('button', { name: 'Redaktə et' }));
    return screen.findByRole('dialog', { name: 'Çəni redaktə et — Əsas çən' });
  };
  let dialog = await editOf();
  expect(field(dialog, 'Ad')).toHaveValue('Əsas çən');
  expect(field(dialog, 'Tutum')).toHaveValue('2000');
  expect(field(dialog, 'Minimum hədd')).toHaveValue('200');
  expect(within(dialog).getByText(/^Qeydlər çənə ada görə yox, İD-yə görə bağlıdır/)).toBeVisible();
  await user.click(within(dialog).getByRole('button', { name: 'Yadda saxla' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(screen.queryByText('Çən yeniləndi')).toBeNull();
  dialog = await editOf();
  await user.clear(field(dialog, 'Ad'));
  await user.type(field(dialog, 'Ad'), 'Əsas çən 2');
  await user.clear(field(dialog, 'Tutum'));
  await user.type(field(dialog, 'Tutum'), '1000');
  await user.clear(field(dialog, 'Minimum hədd'));
  await user.dblClick(within(dialog).getByRole('button', { name: 'Yadda saxla' }));
  expect(await screen.findByText('Çən yeniləndi')).toBeVisible();
  await waitFor(() => expect(patches).toHaveLength(1));
  expect(patches[0]).toEqual({
    farmId: 'f1',
    updatedAt: '2026-08-01T08:00:00.000Z',
    name: 'Əsas çən 2',
    capacityMilli: 1_000_000,
    minMilli: null,
  });
  expect(await screen.findByRole('heading', { name: 'Əsas çən 2' })).toBeVisible();
  // A stale answer keeps the form with the conflict text.
  server.use(http.patch(`${v1}/fuel-tanks/:id`, () => refusal(409, { code: 'STALE_UPDATE' })));
  await user.click(within(await cardOf('Ehtiyat çən')).getByRole('button', { name: 'Redaktə et' }));
  const other = await screen.findByRole('dialog', { name: 'Çəni redaktə et — Ehtiyat çən' });
  await user.type(field(other, 'Tutum'), '900');
  await user.click(within(other).getByRole('button', { name: 'Yadda saxla' }));
  expect(
    await within(other).findByText('Çən siz oxuyandan sonra dəyişib — yenidən açıb yoxlayın.'),
  ).toBeVisible();
});

test('T5 B7-10, B7-11: a tank with moves is refused without a request; the confirm needs a 3+ reason; one DELETE', async () => {
  db.fuelTanks.push({
    id: 'tk-f1-empty',
    farmId: 'f1',
    name: 'Boş çən',
    capacityMilli: null,
    minMilli: null,
    createdAt: '2026-11-01T08:00:00.000Z',
    updatedAt: '2026-11-01T08:00:00.000Z',
    deletedAt: null,
  });
  const deletes = recordRequests('DELETE', /\/v1\/fuel-tanks\//);
  const { user } = open();
  await screen.findByRole('button', { name: /^YN-013/ });
  await user.click(within(await cardOf('Əsas çən')).getByRole('button', { name: 'Sil' }));
  expect(await screen.findByText('Bu çəndə qeydlər var — silinmir (kağız-dəftər).')).toBeVisible();
  expect(screen.queryByRole('dialog')).toBeNull();
  await user.click(within(await cardOf('Boş çən')).getByRole('button', { name: 'Sil' }));
  const dialog = await screen.findByRole('dialog', { name: '«Boş çən» silinsin?' });
  expect(
    within(dialog).getByText(
      'Bu çənin heç bir qeydi yoxdur — silmək təhlükəsizdir. Qeydi olan çən silinmir (kağız-dəftər prinsipi).',
    ),
  ).toBeVisible();
  const reason = field(dialog, 'Silmə səbəbi');
  expect(document.activeElement).toBe(reason);
  const remove = within(dialog).getByRole('button', { name: 'Sil' });
  await user.type(reason, 'ab');
  expect(remove).toBeDisabled();
  // A typed reason asks before closing (owner Q717 a); «Formaya qayıt» keeps it.
  await user.keyboard('{Escape}');
  await user.click(await screen.findByRole('button', { name: 'Formaya qayıt' }));
  expect(await screen.findByRole('dialog', { name: '«Boş çən» silinsin?' })).toBeVisible();
  await user.type(reason, 'c');
  await user.dblClick(remove);
  expect(await screen.findByText('Çən silindi')).toBeVisible();
  await waitFor(() => expect(screen.queryByRole('heading', { name: 'Boş çən' })).toBeNull());
  expect(deletes).toHaveLength(1);
  expect(new URL(deletes[0]!).searchParams.get('reason')).toBe('abc');
  expect(deletes[0]).toContain('/fuel-tanks/tk-f1-empty');
  expect(screen.getAllByText('Bu çəndə qeydlər var — silinmir (kağız-dəftər).')).toHaveLength(1);
});

test.each([
  ['menecer@shoomla.az', 'f1', true],
  ['muhasib@shoomla.az', 'f1', false],
  ['baxis@shoomla.az', 'f1', false],
  ['sahib@shoomla.az', 'all', false],
] as const)('T6 B7-12: %s on %s: pencil and purchase %s, never ×', async (email, farm, pencil) => {
  open(email, farm);
  const card = await cardOf('Əsas çən');
  expect(within(card).queryAllByRole('button', { name: 'Redaktə et' })).toHaveLength(
    pencil ? 1 : 0,
  );
  expect(within(card).queryAllByRole('button', { name: 'Sil' })).toHaveLength(0);
  expect(screen.queryAllByRole('button', { name: 'Alış (mədaxil)' })).toHaveLength(pencil ? 1 : 0);
});

async function openPurchase() {
  const { user } = open();
  await user.click(await screen.findByRole('button', { name: 'Alış (mədaxil)' }));
  const dialog = await screen.findByRole('dialog', { name: 'Yanacaq alışı — çənə mədaxil' });
  const save = within(dialog).getByRole('button', { name: 'Mədaxil et' });
  const pick = async (label: string, option: string) => {
    await user.click(field(dialog, label));
    await user.click(await within(dialog).findByRole('option', { name: option }));
  };
  const fill = async (litres: string, price: string) => {
    await user.clear(field(dialog, 'Litr'));
    await user.type(field(dialog, 'Litr'), litres);
    await user.clear(field(dialog, 'Qiymət'));
    await user.type(field(dialog, 'Qiymət'), price);
  };
  return { user, dialog, save, pick, fill };
}

test('T7 B7-13, B7-15, B7-16: purchase defaults, the save rule, Nisyə hides the payer, the date bound', async () => {
  const { user, dialog, save, pick, fill } = await openPurchase();
  expect(field(dialog, 'Çən')).toHaveDisplayValue('Ehtiyat çən (Quba Bağı)');
  expect(field(dialog, 'Tarix')).toHaveValue(todayIso());
  expect(field(dialog, 'Tarix')).toHaveAttribute('max', todayIso());
  expect(field(dialog, 'Litr')).toHaveAttribute('placeholder', 'məs. 500');
  expect(field(dialog, 'Qiymət')).toHaveAttribute('placeholder', 'məs. 1.10');
  expect(field(dialog, 'Ödəniş')).toHaveDisplayValue('Nağd');
  expect(await within(dialog).findByDisplayValue('Elçin Şəfa (siz)')).toBeVisible();
  expect(within(dialog).getByText(/^Pul tərəfi avtomatik MS-qeydi ilə yazılır/)).toBeVisible();
  expect(save).toBeDisabled();
  await fill('0', '1.2');
  await pick('Təchizatçı', 'Yara Azerbaijan');
  await pick('Tapşırıq verən', 'Elşən Quliyev');
  expect(save).toBeDisabled();
  await fill('0.5', '0');
  expect(save).toBeDisabled();
  await fill('0.5', '1.2');
  expect(save).toBeEnabled();
  expect(await within(dialog).findByText(/^0,60\s₼$/)).toBeVisible();
  await user.selectOptions(field(dialog, 'Ödəniş'), 'Nisyə (veriləcək)');
  expect(within(dialog).queryByLabelText(/^Ödəyən/)).toBeNull();
  expect(save).toBeEnabled();
  await user.clear(field(dialog, 'Tarix'));
  expect(save).toBeDisabled();
});

test('T8 B7-14, B7-21: the supplier picker adds a new supplier; Escape closes a list, not the dialog', async () => {
  const parties = recordBodies('POST', /\/v1\/parties$/);
  const { user, dialog } = await openPurchase();
  await user.type(field(dialog, 'Təchizatçı'), 'SOCAR YB');
  await user.click(
    await within(dialog).findByRole('button', {
      name: '+ «SOCAR YB» — yeni təchizatçı kimi əlavə et',
    }),
  );
  await waitFor(() => expect(parties).toHaveLength(1));
  expect(parties[0]).toMatchObject({ name: 'SOCAR YB', type: 'SUPPLIER', farmId: 'f1' });
  expect(await within(dialog).findByDisplayValue('SOCAR YB')).toBeVisible();
  await user.click(field(dialog, 'Tapşırıq verən'));
  expect(await within(dialog).findByRole('listbox')).toBeVisible();
  await user.keyboard('{Escape}');
  await waitFor(() => expect(within(dialog).queryByRole('listbox')).toBeNull());
  expect(screen.getByRole('dialog', { name: 'Yanacaq alışı — çənə mədaxil' })).toBeVisible();
});

test('T9 B7-17: the preview overdraft blocks; a 409 shows the same text', async () => {
  const { dialog, save, pick, fill } = await openPurchase();
  expect(await within(dialog).findByText(/^Quba Bağı kassası · qalıq 12\s500/)).toBeVisible();
  await pick('Təchizatçı', 'Yara Azerbaijan');
  await pick('Tapşırıq verən', 'Elşən Quliyev');
  await fill('100000', '2');
  const over = 'Kassada bu qədər nağd yoxdur — BLOKLANIB. Nisyə seçin və ya kassaya mədaxil edin.';
  expect(await within(dialog).findByText(over)).toBeVisible();
  expect(save).toBeDisabled();
  await fill('10', '1.2');
  await waitFor(() => expect(within(dialog).queryByText(over)).toBeNull());
  server.use(
    http.post(`${v1}/fuel-moves/purchases`, () =>
      refusal(409, { code: 'OVERDRAFT', rule: 'R-01' }),
    ),
  );
  fireEvent.click(save);
  expect(await within(dialog).findByText(over)).toBeVisible();
});

test('T10 B7-18, B7-19: one POST per double click; cash and credit bodies; the tank and the journal read again', async () => {
  const posts = recordBodies('POST', /\/v1\/fuel-moves\/purchases$/);
  const { user, dialog, save, pick, fill } = await openPurchase();
  await user.selectOptions(field(dialog, 'Çən'), 'Əsas çən (Quba Bağı)');
  await fill('10', '1.2');
  await pick('Təchizatçı', 'Yara Azerbaijan');
  await pick('Tapşırıq verən', 'Elşən Quliyev');
  await pick('Ödəyən', 'Rauf Hüseynov');
  await user.dblClick(save);
  expect(await screen.findByText('Yanacaq alışı yazıldı')).toBeVisible();
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  await waitFor(() => expect(posts).toHaveLength(1));
  const { clientUuid, ...sent } = posts[0]!;
  expect(typeof clientUuid).toBe('string');
  expect(sent).toEqual({
    farmId: 'f1',
    tankId: 'tk-f1-main',
    businessDate: todayIso(),
    litresMilli: 10_000,
    unitPrice: 120,
    payMethod: 'CASH',
    partyId: 'pty-s-02',
    assignedById: 'emp-f1-1',
    paidById: 'emp-f1-2',
  });
  expect(await screen.findByRole('button', { name: /^YN-014/ })).toBeVisible();
  expect(await screen.findByText('510 L')).toBeVisible();
  // Credit: no payer.
  await user.click(screen.getByRole('button', { name: 'Alış (mədaxil)' }));
  const next = await screen.findByRole('dialog', { name: 'Yanacaq alışı — çənə mədaxil' });
  await user.type(field(next, 'Litr'), '5');
  await user.type(field(next, 'Qiymət'), '1');
  await user.click(field(next, 'Təchizatçı'));
  await user.click(await within(next).findByRole('option', { name: 'Yara Azerbaijan' }));
  await user.click(field(next, 'Tapşırıq verən'));
  await user.click(await within(next).findByRole('option', { name: 'Elşən Quliyev' }));
  await user.selectOptions(field(next, 'Ödəniş'), 'Nisyə (veriləcək)');
  await user.click(within(next).getByRole('button', { name: 'Mədaxil et' }));
  await waitFor(() => expect(posts).toHaveLength(2));
  expect(posts[1]).toMatchObject({ payMethod: 'CREDIT', partyId: 'pty-s-02' });
  expect(posts[1]).not.toHaveProperty('paidById');
});

test('T10 B7-18: the save is busy while it runs', async () => {
  const release = holdRequests('post', '/v1/fuel-moves/purchases');
  const { dialog, save, pick, fill } = await openPurchase();
  await fill('10', '1.2');
  await pick('Təchizatçı', 'Yara Azerbaijan');
  await pick('Tapşırıq verən', 'Elşən Quliyev');
  fireEvent.click(save);
  await waitFor(() => expect(save).toHaveAttribute('aria-busy', 'true'));
  expect(within(dialog).getByRole('button', { name: 'İmtina' })).toBeDisabled();
  release();
});

test.each([
  [
    '423 R-52',
    refusal(423, {
      code: 'LOCKED',
      rule: 'R-52',
      details: { farmId: 'f1', lockDate: '2026-11-30', field: 'businessDate', date: '2026-11-30' },
    }),
    /^Dövr bağlıdır \(Quba Bağı\)/,
  ],
  [
    '422 cutoff',
    refusal(422, {
      code: 'VALIDATION',
      rule: 'R-47-cutoff',
      details: { field: 'businessDate', lastOn: '2026-11-01' },
    }),
    'Çən 01.11.2026 tarixində sayılıb — ondan əvvələ qeyd yazılmır.',
  ],
  [
    '422 supplier',
    refusal(422, { code: 'VALIDATION', rule: '3.10.5-fk', details: { field: 'partyId' } }),
    'Təchizatçı bu bağın aktiv təchizatçısı olmalıdır.',
  ],
  ['403', refusal(403, { code: 'FORBIDDEN_SCOPE' }), 'Bu əməliyyat üçün icazəniz yoxdur.'],
  ['500', refusal(500, { code: 'INTERNAL' }), 'Xəta baş verdi. Yenidən cəhd edin.'],
] as const)('T11 B7-20: the purchase answers %s; the dialog stays', async (_kind, answer, text) => {
  server.use(http.post(`${v1}/fuel-moves/purchases`, () => answer));
  const { save, pick, fill } = await openPurchase();
  await fill('10', '1.2');
  await pick('Təchizatçı', 'Yara Azerbaijan');
  await pick('Tapşırıq verən', 'Elşən Quliyev');
  fireEvent.click(save);
  expect(await screen.findByText(text)).toBeVisible();
  expect(screen.getByRole('dialog', { name: 'Yanacaq alışı — çənə mədaxil' })).toBeVisible();
});
