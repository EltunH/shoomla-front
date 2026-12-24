import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { addMonthIso } from '@/features/platform/lib/paymentForm';
import { MOCK_PASSWORD } from '@/mocks/fixtures';
import { orgLicence, platformDb } from '@/mocks/platform';
import { apiError } from '@/mocks/respond';
import { env } from '@/shared/config/env';
import { keepsOnEveryClose } from './closeAttempts';
import { renderApp } from './renderApp';
import { holdRequests, recordRequests } from './requests';
import { server } from './server';

// LIC2a3 (docs/inventory/drafts/lic2-licence-payments.md A-13 .. A-18, A-21 .. A-25; behaviour a7 .. a25, a33 .. a38):
// the «Ödəniş qeyd et» dialog, the farm limit dialog, the head «Lisenziya» button (Q746 a) and the head meta line.

vi.setConfig({ testTimeout: 40_000 });

const base = `${env.apiBaseUrl}/v1/platform`;
const ASK = 'Yazdıqlarınız yadda saxlanmayıb. Bağlansın?';

/** A local calendar day `offset` days from today, YYYY-MM-DD. */
function day(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${String(d.getFullYear())}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const dmy = (iso: string) => iso.split('-').reverse().join('.');

async function openProfile(orgId: string) {
  const ctx = renderApp('/platform/login');
  await ctx.user.type(await screen.findByLabelText(/E-poçt/i), 'admin@shoomla.az');
  await ctx.user.type(screen.getByLabelText(/Şifrə/i), MOCK_PASSWORD);
  await ctx.user.click(screen.getByRole('button', { name: /Daxil ol/i }));
  await screen.findByText('Elçin Rəhimov');
  await ctx.router.navigate(`/platform/customers/${orgId}`);
  await screen.findByRole('tablist');
  return ctx;
}

type Ctx = Awaited<ReturnType<typeof openProfile>>;

async function openRecord(orgId = 'org-1') {
  const ctx = await openProfile(orgId);
  await ctx.user.click(screen.getByRole('button', { name: /^Lisenziya$/ }));
  const dialog = await screen.findByRole('dialog', { name: 'Ödəniş qeyd et' });
  return { ctx, dialog };
}

async function openLimit(orgId = 'org-1') {
  const ctx = await openProfile(orgId);
  await ctx.user.click(screen.getByRole('tab', { name: 'Lisenziya' }));
  await ctx.user.click(await screen.findByRole('button', { name: 'Limiti dəyiş' }));
  const dialog = await screen.findByRole('dialog', { name: 'Bağ limiti' });
  return { ctx, dialog };
}

const field = (dialog: HTMLElement, label: RegExp) =>
  within(dialog).getByLabelText<HTMLInputElement>(label);

/** Bodies of the matching requests; the handler falls through to the mock. */
function bodies(method: 'post' | 'patch', path: string) {
  const seen: Record<string, unknown>[] = [];
  server.use(
    http[method](`${base}${path}`, async ({ request }) => {
      seen.push((await request.clone().json()) as Record<string, unknown>);
    }),
  );
  return seen;
}

async function save(ctx: Ctx, dialog: HTMLElement) {
  await ctx.user.click(within(dialog).getByRole('button', { name: 'Yadda saxla' }));
}

describe('LIC2a3 — record payment dialog (A-13 .. A-18, Q734 a, Q746 a)', () => {
  test('a7 / A-13 .. A-17: head «Lisenziya» opens it with the prefill; the tab button opens the same', async () => {
    const org = platformDb.orgs.find((o) => o.id === 'org-1')!;
    const paidUntil = orgLicence(org).paidUntil!;
    const { ctx, dialog } = await openRecord('org-1');
    expect(dialog).toHaveAccessibleDescription('Şəfa Bağları MMC');
    expect(field(dialog, /Köçürmə tarixi/)).toHaveValue(day());
    expect(field(dialog, /Köçürmə tarixi/)).toHaveAttribute('max', day());
    expect(field(dialog, /Məbləğ/)).toHaveValue('');
    expect(field(dialog, /Məbləğ/)).toHaveAttribute('inputmode', 'decimal');
    expect(field(dialog, /Ödənilib/)).toHaveValue(addMonthIso(paidUntil));
    expect(field(dialog, /Qəbz/)).toHaveValue('');
    expect(within(dialog).getByRole('button', { name: 'Ləğv et' })).toHaveClass('min-h-11');
    await ctx.user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await ctx.user.click(screen.getByRole('tab', { name: 'Lisenziya' }));
    await ctx.user.click(await screen.findByRole('button', { name: 'Ödəniş qeyd et' }));
    expect(await screen.findByRole('dialog', { name: 'Ödəniş qeyd et' })).toBeInTheDocument();
  });

  test('a8: a customer with no record prefills today + 1 month', async () => {
    const { dialog } = await openRecord('org-3');
    expect(field(dialog, /Ödənilib/)).toHaveValue(addMonthIso(day()));
  });

  test('a9: same day next month, clamped to the month end', () => {
    expect(addMonthIso('2027-01-31')).toBe('2027-02-28');
    expect(addMonthIso('2028-01-31')).toBe('2028-02-29');
    expect(addMonthIso('2026-12-15')).toBe('2027-01-15');
    expect(addMonthIso('2027-03-31')).toBe('2027-04-30');
  });

  test('a10 .. a18: every refused value names its rule, no request', async () => {
    const posts = recordRequests('POST', '/payments');
    const { ctx, dialog } = await openRecord('org-1');
    const alert = async (text: string) => {
      await save(ctx, dialog);
      expect(await within(dialog).findByRole('alert')).toHaveTextContent(text);
    };
    const amount = field(dialog, /Məbləğ/);
    await alert('Məbləğ 0-dan böyük olmalıdır.');
    for (const value of ['0', '0,00']) {
      fireEvent.change(amount, { target: { value } });
      await alert('Məbləğ 0-dan böyük olmalıdır.');
    }
    for (const value of ['12,345', 'abc', '-5', '1 000']) {
      fireEvent.change(amount, { target: { value } });
      await alert('Məbləğ düzgün deyil.');
    }
    fireEvent.change(amount, { target: { value: '250' } });
    fireEvent.change(field(dialog, /Köçürmə tarixi/), { target: { value: day(1) } });
    await alert('Köçürmə tarixi bu gündən sonra ola bilməz.');
    fireEvent.change(field(dialog, /Köçürmə tarixi/), { target: { value: '' } });
    await alert('Köçürmə tarixini seçin.');
    fireEvent.change(field(dialog, /Köçürmə tarixi/), { target: { value: day() } });
    fireEvent.change(field(dialog, /Ödənilib/), { target: { value: day(-1) } });
    await alert('Ödənilib tarixi köçürmə tarixindən əvvəl ola bilməz.');
    fireEvent.change(field(dialog, /Ödənilib/), { target: { value: '' } });
    await alert('Ödənilib tarixini seçin.');
    fireEvent.change(field(dialog, /Ödənilib/), { target: { value: day(30) } });
    fireEvent.change(field(dialog, /Qəbz/), { target: { value: 'x'.repeat(101) } });
    await alert('Qeyd ən çox 100 simvol ola bilər.');
    // Typing clears the message.
    fireEvent.change(field(dialog, /Qəbz/), { target: { value: 'x' } });
    expect(within(dialog).queryByRole('alert')).toBeNull();
    expect(posts).toHaveLength(0);
  });

  test('a13 / a18: «250,5» / «250.50» / «0,01» go as 25050 / 25050 / 1 qəpik; a blank reference as null', async () => {
    const sent = bodies('post', '/organizations/org-2/payments');
    const { ctx, dialog } = await openRecord('org-2');
    fireEvent.change(field(dialog, /Məbləğ/), { target: { value: '250,5' } });
    fireEvent.change(field(dialog, /Qəbz/), { target: { value: '   ' } });
    await save(ctx, dialog);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    for (const value of ['250.50', '0,01']) {
      await ctx.user.click(screen.getByRole('button', { name: /^Lisenziya$/ }));
      const next = await screen.findByRole('dialog', { name: 'Ödəniş qeyd et' });
      fireEvent.change(field(next, /Məbləğ/), { target: { value } });
      fireEvent.change(field(next, /Qəbz/), { target: { value: ' PT-77 ' } });
      await save(ctx, next);
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    }
    expect(sent.map((b) => b.amount)).toEqual([25050, 25050, 1]);
    expect(sent.map((b) => b.reference)).toEqual([null, 'PT-77', 'PT-77']);
    expect(sent[0]).toMatchObject({ paidOn: day() });
    // a20: the same values again are a second transfer with its own clientUuid.
    expect(new Set(sent.map((b) => b.clientUuid)).size).toBe(3);
  });

  test('a19 / a25: double click sends one POST, busy; nothing closes it while it runs; toast, row on top', async () => {
    const posts = recordRequests('POST', '/organizations/org-2/payments');
    const release = holdRequests('post', '/v1/platform/organizations/org-2/payments');
    const { ctx, dialog } = await openRecord('org-2');
    fireEvent.change(field(dialog, /Məbləğ/), { target: { value: '321' } });
    const ok = within(dialog).getByRole('button', { name: 'Yadda saxla' });
    fireEvent.click(ok);
    fireEvent.click(ok);
    await waitFor(() => expect(ok).toHaveAttribute('aria-busy', 'true'));
    await keepsOnEveryClose(ctx.user, dialog, ok);
    release();
    expect(await screen.findByText('Ödəniş qeyd olundu')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(posts).toHaveLength(1);
    await ctx.user.click(screen.getByRole('tab', { name: 'Lisenziya' }));
    const rows = await screen.findByTestId('lic-payments');
    await waitFor(() =>
      expect(within(rows).getAllByRole('listitem')[0]).toHaveTextContent(/321 ₼/),
    );
  });

  test.each([
    ['amount', 'Məbləğ 0-dan böyük olmalıdır.'],
    ['paidOn', 'Köçürmə tarixi bu gündən sonra ola bilməz.'],
    ['paidUntil', 'Ödənilib tarixi köçürmə tarixindən əvvəl ola bilməz.'],
    ['reference', 'Qeyd ən çox 100 simvol ola bilər.'],
  ])('a21: server 422 on %s shows its message, stays open, values kept', async (name, text) => {
    server.use(
      http.post(
        `${base}/organizations/org-1/payments`,
        () => apiError(422, 'VALIDATION', 'x', { rule: 'x', details: { field: name } }),
        { once: true },
      ),
    );
    const { ctx, dialog } = await openRecord('org-1');
    fireEvent.change(field(dialog, /Məbləğ/), { target: { value: '99' } });
    await save(ctx, dialog);
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(text);
    expect(field(dialog, /Məbləğ/)).toHaveValue('99');
  });

  test('a22: a 500 says so, stays open; the retry sends the same clientUuid', async () => {
    server.use(
      http.post(`${base}/organizations/org-1/payments`, () => apiError(500, 'INTERNAL', 'boom'), {
        once: true,
      }),
    );
    // Registered last, so it runs first and sees both requests.
    const sent = bodies('post', '/organizations/org-1/payments');
    const { ctx, dialog } = await openRecord('org-1');
    fireEvent.change(field(dialog, /Məbləğ/), { target: { value: '99' } });
    await save(ctx, dialog);
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Ödənişi qeyd etmək mümkün olmadı',
    );
    expect(field(dialog, /Məbləğ/)).toHaveValue('99');
    await save(ctx, dialog);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(sent).toHaveLength(2);
    expect(sent[1]!.clientUuid).toBe(sent[0]!.clientUuid);
  });

  test('a23: Tab through every field without typing, no message; Escape closes at once', async () => {
    const { ctx, dialog } = await openRecord('org-1');
    field(dialog, /Məbləğ/).focus();
    for (let i = 0; i < 4; i += 1) await ctx.user.tab();
    expect(within(dialog).queryByRole('alert')).toBeNull();
    await ctx.user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  test('a24: a typed amount asks before Escape closes', async () => {
    const { ctx, dialog } = await openRecord('org-1');
    await ctx.user.type(field(dialog, /Məbləğ/), '250');
    await ctx.user.keyboard('{Escape}');
    const ask = await screen.findByRole('dialog', { name: ASK });
    await ctx.user.click(within(ask).getByRole('button', { name: 'Formaya qayıt' }));
    expect(field(dialog, /Məbləğ/)).toHaveValue('250');
  });
});

describe('LIC2a3 — farm limit dialog (A-21, A-22, BR-169)', () => {
  test('A-21: title, sub line, hint «aktiv bağ: 2», single-line reason with the prototype placeholder', async () => {
    const { dialog } = await openLimit('org-1');
    expect(dialog).toHaveAccessibleDescription('Şəfa Bağları MMC');
    expect(field(dialog, /Bağ limiti/)).toHaveValue(5);
    expect(within(dialog).getByText('aktiv bağ: 2')).toBeInTheDocument();
    const reason = within(dialog).getByPlaceholderText('Məsələn: 2 bağ əlavə ödənişi alındı');
    expect(reason.tagName).toBe('INPUT');
    expect(within(dialog).queryByLabelText(/Tarif/)).toBeNull();
  });

  test.each(['0', '100', '2.5', ''])('a33: limit «%s» is refused, no request', async (value) => {
    const patches = recordRequests('PATCH', '/farm-limit');
    const { ctx, dialog } = await openLimit('org-1');
    fireEvent.change(field(dialog, /Bağ limiti/), { target: { value } });
    await ctx.user.type(field(dialog, /Səbəb/), 'Əlavə bağ istəyir');
    await save(ctx, dialog);
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Bağ limiti 1 ilə 99 arasında tam ədəd olmalıdır.',
    );
    expect(patches).toHaveLength(0);
  });

  test('a34 / a36: unchanged → «Heç nə dəyişməyib.»; changed with a 4-letter reason → reason rule; no request', async () => {
    const patches = recordRequests('PATCH', '/farm-limit');
    const { ctx, dialog } = await openLimit('org-1');
    await ctx.user.type(field(dialog, /Səbəb/), 'Yoxlama');
    await save(ctx, dialog);
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Heç nə dəyişməyib.');
    fireEvent.change(field(dialog, /Bağ limiti/), { target: { value: '6' } });
    fireEvent.change(field(dialog, /Səbəb/), { target: { value: 'abcd' } });
    await save(ctx, dialog);
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Səbəb məcburidir (ən azı 5 simvol).',
    );
    expect(patches).toHaveLength(0);
  });

  test('a35: below the active farms the server answers R-51 with its count', async () => {
    const patches = recordRequests('PATCH', '/farm-limit');
    const { ctx, dialog } = await openLimit('org-1');
    fireEvent.change(field(dialog, /Bağ limiti/), { target: { value: '1' } });
    await ctx.user.type(field(dialog, /Səbəb/), 'Azaltmaq istəyir');
    await save(ctx, dialog);
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'R-51: limit aktiv bağ sayından (2) az ola bilməz. Əvvəl müştəri bağı bağlamalıdır.',
    );
    expect(patches).toHaveLength(1);
  });

  test('a37: 5 → 6, double click: one PATCH { farmLimit, reason }, toast, cell «2 / 6»', async () => {
    const sent = bodies('patch', '/organizations/org-1/farm-limit');
    const { ctx, dialog } = await openLimit('org-1');
    fireEvent.change(field(dialog, /Bağ limiti/), { target: { value: '6' } });
    await ctx.user.type(field(dialog, /Səbəb/), 'Əlavə bağ istəyir');
    const ok = within(dialog).getByRole('button', { name: 'Yadda saxla' });
    fireEvent.click(ok);
    fireEvent.click(ok);
    expect(await screen.findByText('Lisenziya yeniləndi')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(sent).toEqual([{ farmLimit: 6, reason: 'Əlavə bağ istəyir' }]);
    expect(await screen.findByText('2 / 6')).toBeInTheDocument();
  });

  test('a38: a 500 says so and stays open', async () => {
    server.use(
      http.patch(`${base}/organizations/org-1/farm-limit`, () => apiError(500, 'INTERNAL', 'boom')),
    );
    const { ctx, dialog } = await openLimit('org-1');
    fireEvent.change(field(dialog, /Bağ limiti/), { target: { value: '6' } });
    await ctx.user.type(field(dialog, /Səbəb/), 'Əlavə bağ istəyir');
    await save(ctx, dialog);
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Lisenziyanı yeniləmək mümkün olmadı',
    );
    expect(screen.getByRole('dialog', { name: 'Bağ limiti' })).toBe(dialog);
  });
});

describe('LIC2a3 — head meta line (A-23, A-24)', () => {
  test('paid customer: «Müştəri …-dən · ödənilib: …-dək», no plan word', async () => {
    const org = platformDb.orgs.find((o) => o.id === 'org-1')!;
    await openProfile('org-1');
    const meta = screen.getByText(/^Müştəri \d{2}\.\d{2}\.\d{4}-dən/);
    expect(meta).toHaveTextContent(
      new RegExp(`· ödənilib: ${dmy(orgLicence(org).paidUntil!).replace(/\./g, '\\.')}-dək$`),
    );
    expect(meta).not.toHaveTextContent(/tarif/);
  });

  test('TRIAL: «· sınaq: …-dək»', async () => {
    const org = platformDb.orgs.find((o) => o.id === 'org-3')!;
    await openProfile('org-3');
    expect(screen.getByText(/^Müştəri \d{2}\.\d{2}\.\d{4}-dən/)).toHaveTextContent(
      `· sınaq: ${dmy(org.trialUntil!)}-dək`,
    );
  });

  test('a2: no record: «· ödəniş qeydi yoxdur»', async () => {
    platformDb.orgs.find((o) => o.id === 'org-2')!.payments = [];
    await openProfile('org-2');
    expect(screen.getByText(/^Müştəri \d{2}\.\d{2}\.\d{4}-dən/)).toHaveTextContent(
      /· ödəniş qeydi yoxdur$/,
    );
  });
});

test('code review A2: a lost payment, then a corrected amount: another clientUuid', async () => {
  server.use(
    http.post(`${base}/organizations/org-1/payments`, () => apiError(500, 'INTERNAL', 'boom')),
  );
  const sent = bodies('post', '/organizations/org-1/payments');
  const { ctx, dialog } = await openRecord('org-1');
  for (const [index, value] of ['99', '99', '100'].entries()) {
    fireEvent.change(field(dialog, /^M.bl../), { target: { value } });
    await save(ctx, dialog);
    await waitFor(() => expect(sent).toHaveLength(index + 1));
    await within(dialog).findByRole('alert');
  }
  const keys = sent.map((body) => body.clientUuid);
  expect(keys[1]).toBe(keys[0]);
  expect(keys[2]).not.toBe(keys[0]);
});
