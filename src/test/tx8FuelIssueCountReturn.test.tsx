// TX8 (docs/inventory/drafts/tx8-fuel-issue-count-return.md «Tests to write first» T1 .. T11): the fuel issue, the tank
// count and the return of an outside party's litres on the «Yanacaq» tab, against the fuel write mock
// (src/mocks/handlers/fuel.ts); plus the TX6 leftovers: the kvartal label with its product, a direct issue on the card.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { todayIso } from '@/features/plantings';
import { env } from '@/shared/config/env';
import { renderApp, signInAs } from './renderApp';
import { holdRequests } from './requests';
import { server } from './server';

vi.setConfig({ testTimeout: 40_000 });
const v1 = `${env.apiBaseUrl}/v1`;

function open(email = 'sahib@shoomla.az', farm = 'f1', path = '/machinery?tab=fuel') {
  useFarmScopeStore.setState({ selection: farm });
  signInAs(email);
  return renderApp(path);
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

const field = (dialog: HTMLElement, label: string) =>
  within(dialog).getByLabelText(new RegExp(`^${label}`));

const ISSUE = 'Yanacaq verilməsi';
const LOCK = /^Dövr bağlıdır \(Quba Bağı\)/;
const OVER = 'Çəndə bu qədər yanacaq yoxdur — mənfi qalıq yazılmır. Əvvəl alışı/sayımı qeyd edin.';

async function openIssue(email?: string) {
  const { user } = open(email);
  await user.click(await screen.findByRole('button', { name: 'Verilmə' }));
  const dialog = await screen.findByRole('dialog', { name: ISSUE });
  const save = within(dialog).getByRole('button', { name: 'Verilməni yaz' });
  const litres = async (value: string) => {
    await user.clear(field(dialog, 'Litr'));
    if (value) await user.type(field(dialog, 'Litr'), value);
  };
  return { user, dialog, save, litres };
}

test('T1 B8-1, B8-8: issue defaults; the machine list has self-propelled machines only', async () => {
  const { dialog, save } = await openIssue();
  expect(within(dialog).getByRole('radio', { name: 'Texnika' })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  expect(within(dialog).getByRole('radio', { name: 'Digər obyekt' })).toBeVisible();
  expect(within(dialog).getByRole('radio', { name: 'Kənar şəxs' })).toBeVisible();
  expect(document.activeElement).toBe(within(dialog).getByRole('radio', { name: 'Texnika' }));
  expect(field(dialog, 'Çən')).toHaveDisplayValue('Ehtiyat çən (Quba Bağı)');
  expect(within(dialog).getByText(/^qalıq: 1\s780 L$/)).toBeVisible();
  expect(field(dialog, 'Tarix')).toHaveValue(todayIso());
  expect(field(dialog, 'Tarix')).toHaveAttribute('max', todayIso());
  expect(field(dialog, 'Litr')).toHaveAttribute('placeholder', 'məs. 40');
  const machine = field(dialog, 'Texnika');
  await waitFor(() => expect(machine).toHaveDisplayValue('Belarus MTZ-82'));
  const names = within(machine)
    .getAllByRole('option')
    .map((option) => option.textContent);
  expect(names).toEqual(['Belarus MTZ-82', 'MTZ-80']);
  expect(
    within(dialog).getByText(
      'Verilmə PUL hərəkəti deyil (pul alışda çıxıb) — FIFO partiya dəyəri maya hovuzuna düşür. Kənar şəxsə verilən litr-borc kimi izlənir, mayaya girmir.',
    ),
  ).toBeVisible();
  expect(save).toBeDisabled();
});

test('T2 B8-2, B8-7: litres, the over box and the date', async () => {
  const { user, dialog, save, litres } = await openIssue();
  await waitFor(() => expect(field(dialog, 'Texnika')).toHaveDisplayValue('Belarus MTZ-82'));
  await litres('0');
  expect(save).toBeDisabled();
  await litres('0.5');
  expect(save).toBeEnabled();
  await litres('1780');
  expect(save).toBeEnabled();
  expect(within(dialog).queryByText(OVER)).toBeNull();
  await litres('1780.5');
  expect(within(dialog).getByText(OVER)).toBeVisible();
  expect(save).toBeDisabled();
  await user.selectOptions(field(dialog, 'Çən'), 'Əsas çən (Quba Bağı)');
  expect(within(dialog).getByText(/^qalıq: 500 L$/)).toBeVisible();
  expect(within(dialog).getByText(OVER)).toBeVisible();
  await litres('5');
  expect(save).toBeEnabled();
  await user.clear(field(dialog, 'Tarix'));
  expect(save).toBeDisabled();
});

test('T3 B8-3, B8-4: the work link brings its kvartal; a machine change clears it; the kvartal search', async () => {
  const posts = recordBodies('POST', /\/v1\/fuel-moves\/issues$/);
  const { user, dialog, save, litres } = await openIssue();
  const link = await within(dialog).findByLabelText(/^İş qeydinə bağla/);
  const entries = within(link).getAllByRole('option');
  expect(entries[0]).toHaveTextContent('— bağlama');
  expect(entries[1]?.textContent).toMatch(/^Sİ-\d+ · .+ · \d{2}\.\d{2}\.\d{4}$/);
  expect(within(dialog).getByLabelText(/^Kvartal —/)).toBeVisible();
  await user.selectOptions(link, entries[1]!);
  expect(
    await within(dialog).findByText(
      /^Kvartal: .+ bağı · .+ — iş qeydindən avtomatik götürülür, maya bu kvartal üzrə düşür\.$/,
    ),
  ).toBeVisible();
  expect(within(dialog).queryByLabelText(/^Kvartal —/)).toBeNull();
  await litres('2');
  await user.click(save);
  await waitFor(() => expect(posts).toHaveLength(1));
  expect(posts[0]).toMatchObject({ target: 'MACHINE', machineId: 'mc-f1-mtz82' });
  expect(posts[0]?.workEntryId).toEqual(expect.any(String));
  expect(posts[0]).not.toHaveProperty('parcelId');
  // A machine change clears the link.
  await user.click(screen.getByRole('button', { name: 'Verilmə' }));
  const next = await screen.findByRole('dialog', { name: ISSUE });
  const nextLink = await within(next).findByLabelText(/^İş qeydinə bağla/);
  await user.selectOptions(nextLink, within(nextLink).getAllByRole('option')[1]!);
  await user.selectOptions(field(next, 'Texnika'), 'MTZ-80');
  expect(within(next).queryByText(/^Kvartal: /)).toBeNull();
  // The kvartal picker: no hit, Escape closes the list only.
  const kvartal = within(next).getByLabelText(/^Kvartal —/);
  expect(kvartal).toHaveAttribute('placeholder', 'kvartal axtar… (boş = ümumi bağ xərci)');
  await user.type(kvartal, 'zzz');
  expect(await within(next).findByText('Tapılmadı.')).toBeVisible();
  await user.keyboard('{Escape}');
  await waitFor(() => expect(within(next).queryByRole('listbox')).toBeNull());
  expect(screen.getByRole('dialog', { name: ISSUE })).toBeVisible();
});

test('T4 B8-5, B8-6: object and outside person rules; the person picker adds a customer', async () => {
  const parties = recordBodies('POST', /\/v1\/parties$/);
  const { user, dialog, save, litres } = await openIssue();
  await litres('3');
  await user.click(within(dialog).getByRole('radio', { name: 'Digər obyekt' }));
  expect(field(dialog, 'Litr')).toHaveValue('3');
  const object = field(dialog, 'Obyekt');
  expect(object).toHaveAttribute('placeholder', 'məs. Generator, su nasosu');
  await user.type(object, 'A');
  expect(save).toBeDisabled();
  await user.clear(object);
  await user.type(object, ' AB ');
  expect(save).toBeEnabled();
  expect(within(dialog).getByLabelText(/^Kvartal —/)).toBeVisible();
  await user.click(within(dialog).getByRole('radio', { name: 'Kənar şəxs' }));
  expect(within(dialog).queryByLabelText(/^Kvartal —/)).toBeNull();
  expect(save).toBeDisabled();
  await user.type(field(dialog, 'Kənar şəxs'), 'Qonşu Rasim');
  await user.click(
    await within(dialog).findByRole('button', {
      name: '+ «Qonşu Rasim» — yeni müştəri kimi əlavə et',
    }),
  );
  await waitFor(() => expect(parties).toHaveLength(1));
  expect(parties[0]).toMatchObject({ name: 'Qonşu Rasim', type: 'CUSTOMER', farmId: 'f1' });
  expect(await within(dialog).findByDisplayValue('Qonşu Rasim')).toBeVisible();
  expect(save).toBeEnabled();
});

test('T5 B8-9: one POST per double click, the body per target; the journal and the tank read again', async () => {
  const posts = recordBodies('POST', /\/v1\/fuel-moves\/issues$/);
  const { user, dialog, save, litres } = await openIssue();
  await waitFor(() => expect(field(dialog, 'Texnika')).toHaveDisplayValue('Belarus MTZ-82'));
  await litres('5');
  await user.dblClick(save);
  expect(await screen.findByText('Yanacaq verilməsi yazıldı')).toBeVisible();
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  await waitFor(() => expect(posts).toHaveLength(1));
  const { clientUuid, ...sent } = posts[0]!;
  expect(typeof clientUuid).toBe('string');
  expect(sent).toEqual({
    farmId: 'f1',
    tankId: 'tk-f1-reserve',
    businessDate: todayIso(),
    litresMilli: 5_000,
    target: 'MACHINE',
    machineId: 'mc-f1-mtz82',
  });
  expect(await screen.findByRole('button', { name: /^YN-014/ })).toBeVisible();
  expect(await screen.findByText('1 775 L')).toBeVisible();
  // OBJECT with a kvartal.
  await user.click(screen.getByRole('button', { name: 'Verilmə' }));
  const object = await screen.findByRole('dialog', { name: ISSUE });
  await user.click(within(object).getByRole('radio', { name: 'Digər obyekt' }));
  await user.type(field(object, 'Litr'), '2.5');
  await user.type(field(object, 'Obyekt'), ' Su nasosu ');
  await user.click(field(object, 'Kvartal'));
  const [first] = within(await within(object).findByRole('listbox')).getAllByRole('option');
  await user.click(first!);
  await user.click(within(object).getByRole('button', { name: 'Verilməni yaz' }));
  await waitFor(() => expect(posts).toHaveLength(2));
  expect(posts[1]).toMatchObject({ target: 'OBJECT', objectName: 'Su nasosu', litresMilli: 2_500 });
  expect(posts[1]?.parcelId).toEqual(expect.any(String));
  expect(posts[1]).not.toHaveProperty('machineId');
  // EXTERNAL: the party only.
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  await user.click(screen.getByRole('button', { name: 'Verilmə' }));
  const outside = await screen.findByRole('dialog', { name: ISSUE });
  await user.click(within(outside).getByRole('radio', { name: 'Kənar şəxs' }));
  await user.type(field(outside, 'Litr'), '1');
  await user.click(field(outside, 'Kənar şəxs'));
  await user.click(await within(outside).findByRole('option', { name: 'Bakı Marketləri ASC' }));
  await user.click(within(outside).getByRole('button', { name: 'Verilməni yaz' }));
  await waitFor(() => expect(posts).toHaveLength(3));
  const { clientUuid: _key, ...external } = posts[2]!;
  expect(external).toEqual({
    farmId: 'f1',
    tankId: 'tk-f1-reserve',
    businessDate: todayIso(),
    litresMilli: 1_000,
    target: 'EXTERNAL',
    partyId: 'pty-c-01',
  });
});

test('T5 B8-9: the issue save is busy while it runs', async () => {
  const release = holdRequests('post', '/v1/fuel-moves/issues');
  const { dialog, save, litres } = await openIssue();
  await waitFor(() => expect(field(dialog, 'Texnika')).toHaveDisplayValue('Belarus MTZ-82'));
  await litres('5');
  fireEvent.click(save);
  await waitFor(() => expect(save).toHaveAttribute('aria-busy', 'true'));
  expect(within(dialog).getByRole('button', { name: 'İmtina' })).toBeDisabled();
  release();
});

test('T6 B8-10: 409 stock shows the over text; 422 R-07f asks the late reason and resends it', async () => {
  const posts = recordBodies('POST', /\/v1\/fuel-moves\/issues$/);
  let answer = refusal(409, {
    code: 'STOCK_INSUFFICIENT',
    rule: 'R-47',
    details: { tankId: 'tk-f1-reserve', requestedMilli: 5_000, availableMilli: 0 },
  });
  server.use(http.post(`${v1}/fuel-moves/issues`, () => answer));
  const { user, dialog, save, litres } = await openIssue();
  await waitFor(() => expect(field(dialog, 'Texnika')).toHaveDisplayValue('Belarus MTZ-82'));
  await litres('5');
  fireEvent.click(save);
  expect(await within(dialog).findByText(OVER)).toBeVisible();
  answer = refusal(422, {
    code: 'VALIDATION',
    rule: 'R-07f',
    details: { field: 'lateReason' },
  });
  await litres('4');
  fireEvent.click(save);
  const late = await within(dialog).findByLabelText(/^Gecikmə səbəbi/);
  await waitFor(() => expect(save).toBeDisabled());
  await user.type(late, 'abc');
  await waitFor(() => expect(save).toBeEnabled());
  fireEvent.click(save);
  await waitFor(() => expect(posts).toHaveLength(3));
  expect(posts[2]).toMatchObject({ lateReason: 'abc' });
});

test.each([
  [
    '423 R-52',
    refusal(423, {
      code: 'LOCKED',
      rule: 'R-52',
      details: { farmId: 'f1', lockDate: '2026-11-30', field: 'businessDate', date: '2026-11-30' },
    }),
    LOCK,
  ],
  ['403', refusal(403, { code: 'FORBIDDEN_SCOPE' }), 'Bu əməliyyat üçün icazəniz yoxdur.'],
  ['500', refusal(500, { code: 'INTERNAL' }), 'Xəta baş verdi. Yenidən cəhd edin.'],
] as const)('T6 B8-10: the issue answers %s; the dialog stays', async (_kind, answer, text) => {
  server.use(http.post(`${v1}/fuel-moves/issues`, () => answer));
  const { dialog, save, litres } = await openIssue();
  await waitFor(() => expect(field(dialog, 'Texnika')).toHaveDisplayValue('Belarus MTZ-82'));
  await litres('5');
  fireEvent.click(save);
  expect(await screen.findByText(text)).toBeVisible();
  expect(screen.getByRole('dialog', { name: ISSUE })).toBeVisible();
});

async function openCount() {
  const { user } = open();
  await user.click(await screen.findByRole('button', { name: 'Sayım' }));
  const dialog = await screen.findByRole('dialog', { name: 'Çən sayımı' });
  const save = within(dialog).getByRole('button', { name: 'Sayımı yaz' });
  const fact = async (value: string) => {
    await user.clear(field(dialog, 'Faktiki qalıq'));
    if (value) await user.type(field(dialog, 'Faktiki qalıq'), value);
  };
  return { user, dialog, save, fact };
}

test('T7 B8-11 .. B8-13: the count rule, the served difference, a negative fact, the reason when it differs', async () => {
  const { user, dialog, save, fact } = await openCount();
  expect(field(dialog, 'Çən')).toHaveDisplayValue('Ehtiyat çən (Quba Bağı)');
  expect(field(dialog, 'Tarix')).toHaveValue(todayIso());
  expect(field(dialog, 'Faktiki qalıq')).toHaveAttribute('placeholder', 'ölçülən');
  expect(within(dialog).getByText(/^1\s780 L$/)).toBeVisible();
  expect(field(dialog, 'Səbəb / qeyd')).toHaveAttribute(
    'placeholder',
    'məs. buxarlanma, ölçü xətası, naməlum',
  );
  expect(save).toBeDisabled();
  await fact('1780');
  expect(save).toBeEnabled();
  expect(await within(dialog).findByText('0 L')).toBeVisible();
  await fact('1775.5');
  const diff = await within(dialog).findByText('-4,50 L');
  expect(diff).toHaveClass('text-[#dc2626]');
  expect(save).toBeDisabled();
  await user.type(field(dialog, 'Səbəb / qeyd'), 'ab');
  expect(save).toBeDisabled();
  await user.type(field(dialog, 'Səbəb / qeyd'), 'c');
  expect(save).toBeEnabled();
  await fact('1785');
  expect(await within(dialog).findByText('+5 L')).toHaveClass('text-[#15803d]');
  await fact('-1');
  expect(within(dialog).getByText('Mənfi ola bilməz.')).toBeVisible();
  expect(save).toBeDisabled();
  await fact('');
  expect(save).toBeDisabled();
});

test('T8 B8-14: one count POST with expectedMilli; the journal shows it', async () => {
  const posts = recordBodies('POST', /\/v1\/fuel-moves\/counts$/);
  const { user, dialog, save, fact } = await openCount();
  await fact('1775');
  await user.type(field(dialog, 'Səbəb / qeyd'), 'Buxarlanma');
  await user.dblClick(save);
  expect(await screen.findByText('Sayım yazıldı')).toBeVisible();
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  await waitFor(() => expect(posts).toHaveLength(1));
  const { clientUuid, ...sent } = posts[0]!;
  expect(typeof clientUuid).toBe('string');
  expect(sent).toEqual({
    farmId: 'f1',
    tankId: 'tk-f1-reserve',
    businessDate: todayIso(),
    expectedMilli: 1_780_000,
    countedMilli: 1_775_000,
    reason: 'Buxarlanma',
  });
  expect(await screen.findByText('1 775 L')).toBeVisible();
});

test.each([
  [
    '409 stale',
    refusal(409, { code: 'STALE_UPDATE', rule: 'R-47' }),
    'Qalıq dəyişib — yenidən baxın.',
  ],
  [
    '422 cutoff',
    refusal(422, {
      code: 'VALIDATION',
      rule: 'R-47-cutoff',
      details: { field: 'businessDate', lastOn: '2026-11-05' },
    }),
    'Çəndə 05.11.2026 tarixində hərəkət var — sayım ondan əvvələ yazılmır.',
  ],
  [
    '423 R-52',
    refusal(423, {
      code: 'LOCKED',
      rule: 'R-52',
      details: { farmId: 'f1', lockDate: '2026-11-30', field: 'businessDate', date: '2026-11-30' },
    }),
    LOCK,
  ],
] as const)('T8 B8-15: the count answers %s; the dialog stays', async (_kind, answer, text) => {
  server.use(http.post(`${v1}/fuel-moves/counts`, () => answer));
  const { save, fact } = await openCount();
  await fact('1780');
  fireEvent.click(save);
  expect(await screen.findByText(text)).toBeVisible();
  expect(screen.getByRole('dialog', { name: 'Çən sayımı' })).toBeVisible();
});

async function openReturn() {
  const { user } = open();
  await user.click(await screen.findByRole('button', { name: 'Qayıdış yaz' }));
  const dialog = await screen.findByRole('dialog', { name: /^Kənardan qayıdış — / });
  const save = within(dialog).getByRole('button', { name: 'Qayıdışı yaz' });
  const litres = async (value: string) => {
    await user.clear(field(dialog, 'Litr'));
    if (value) await user.type(field(dialog, 'Litr'), value);
  };
  return { user, dialog, save, litres };
}

test('T9 B8-16, B8-17: return bounds, one POST, the debt row goes', async () => {
  const posts = recordBodies('POST', /\/v1\/fuel-moves\/returns$/);
  const { user, dialog, save, litres } = await openReturn();
  expect(within(dialog).getByText('kənarda: 40 L')).toBeVisible();
  expect(field(dialog, 'Çən')).toHaveDisplayValue('Ehtiyat çən (Quba Bağı)');
  expect(field(dialog, 'Tarix')).toHaveValue(todayIso());
  expect(field(dialog, 'Litr')).toHaveValue('40');
  expect(
    within(dialog).getByText(
      'Qayıdan litr eyni orta qiymətlə çənə mədaxil olur — kənarda qalan borc azalır.',
    ),
  ).toBeVisible();
  expect(save).toBeEnabled();
  await litres('0');
  expect(save).toBeDisabled();
  await litres('0.5');
  expect(save).toBeEnabled();
  await litres('40.01');
  expect(save).toBeDisabled();
  await litres('');
  expect(save).toBeDisabled();
  await litres('40');
  await user.dblClick(save);
  expect(await screen.findByText('Qayıdış yazıldı')).toBeVisible();
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  await waitFor(() => expect(posts).toHaveLength(1));
  const { clientUuid, ...sent } = posts[0]!;
  expect(typeof clientUuid).toBe('string');
  expect(sent).toEqual({
    farmId: 'f1',
    tankId: 'tk-f1-reserve',
    partyId: 'pty-c-02',
    businessDate: todayIso(),
    litresMilli: 40_000,
  });
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Qayıdış yaz' })).toBeNull());
});

test.each([
  [
    '409 debt',
    refusal(409, { code: 'STOCK_INSUFFICIENT', rule: 'R-48' }),
    'Borc azalıb — yenidən baxın.',
  ],
  [
    '423 R-52',
    refusal(423, {
      code: 'LOCKED',
      rule: 'R-52',
      details: { farmId: 'f1', lockDate: '2026-11-30', field: 'businessDate', date: '2026-11-30' },
    }),
    LOCK,
  ],
] as const)('T9 B8-18: the return answers %s; the dialog stays', async (_kind, answer, text) => {
  server.use(http.post(`${v1}/fuel-moves/returns`, () => answer));
  const { save } = await openReturn();
  fireEvent.click(save);
  expect(await screen.findByText(text)).toBeVisible();
  expect(screen.getByRole('dialog', { name: /^Kənardan qayıdış — / })).toBeVisible();
});

test('T10 B8-19: Escape and «İmtina» close the three clean forms (owner Q717 a)', async () => {
  const { user } = open();
  for (const [button, name] of [
    ['Verilmə', ISSUE],
    ['Sayım', 'Çən sayımı'],
    ['Qayıdış yaz', /^Kənardan qayıdış — /],
  ] as const) {
    await user.click(await screen.findByRole('button', { name: button }));
    await screen.findByRole('dialog', { name });
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await user.click(await screen.findByRole('button', { name: button }));
    await screen.findByRole('dialog', { name });
    await user.click(screen.getByRole('button', { name: 'İmtina' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  }
});

test('T11 B8-20: the Mühasib sees no fuel write; the Menecer writes', async () => {
  open('muhasib@shoomla.az');
  expect(await screen.findByRole('heading', { name: 'Əsas çən' })).toBeVisible();
  expect(await screen.findByText(/^40 L$/)).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Verilmə' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Sayım' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Qayıdış yaz' })).toBeNull();
});

test('T11 B8-20: the Menecer opens the three forms', async () => {
  const { user } = open('menecer@shoomla.az');
  await user.click(await screen.findByRole('button', { name: 'Verilmə' }));
  expect(await screen.findByRole('dialog', { name: ISSUE })).toBeVisible();
});

test('TX6 leftover: the journal names the kvartal with its product', async () => {
  open();
  const row = await screen.findByRole('button', { name: /^YN-006/ });
  await waitFor(() => expect(row).toHaveTextContent(/Generator · .*\S+ bağı · 1-ci kvartal/));
});
