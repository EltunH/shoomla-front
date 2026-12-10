import { screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { platformApi } from '@/features/platform/api/platformApi';
import { usePlatformAuthStore } from '@/features/platform/store/usePlatformAuthStore';
import { MOCK_PASSWORD } from '@/mocks/fixtures';
import { platformDb } from '@/mocks/platform';
import { apiError } from '@/mocks/respond';
import { env } from '@/shared/config/env';
import { renderApp } from './renderApp';
import { server } from './server';

// LIC2c2 (docs/inventory/drafts/lic2-licence-payments.md rows C-10, C-11, C-16; behaviour c9 .. c17; Q737 a, Q747 a,
// BR-168): the status dialog's «Sınaq bitir» date, a trial extended by TRIAL -> TRIAL, the mock PATCH trialUntil rules.

vi.setConfig({ testTimeout: 40_000 });

const base = `${env.apiBaseUrl}/v1/platform`;
const ASK = 'Yazdıqlarınız yadda saxlanmayıb. Bağlansın?';
const REQUIRED = 'Sınağın bitmə tarixini seçin.';
const PAST = 'Sınağın bitmə tarixi bu gündən əvvəl ola bilməz.';

/** A local calendar day `offset` days from today, YYYY-MM-DD. */
function day(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${String(d.getFullYear())}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

async function openStatus(orgId: string) {
  const ctx = renderApp('/platform/login');
  await ctx.user.type(await screen.findByLabelText(/E-poçt/i), 'admin@shoomla.az');
  await ctx.user.type(screen.getByLabelText(/Şifrə/i), MOCK_PASSWORD);
  await ctx.user.click(screen.getByRole('button', { name: /Daxil ol/i }));
  await screen.findByText('Elçin Rəhimov');
  await ctx.router.navigate(`/platform/customers/${orgId}`);
  await screen.findByRole('tablist');
  await ctx.user.click(screen.getByRole('button', { name: 'Dondur' }));
  const dialog = await screen.findByRole('dialog');
  return { ctx, dialog };
}

type Ctx = Awaited<ReturnType<typeof openStatus>>['ctx'];

const target = (dialog: HTMLElement) =>
  within(dialog).getByLabelText<HTMLSelectElement>(/Yeni status/);
const dateField = (dialog: HTMLElement) =>
  within(dialog).queryByLabelText<HTMLInputElement>(/Sınaq bitir/);

/** Bodies of the status PATCHes; the handler falls through to the mock. */
function statusBodies(orgId: string) {
  const seen: Record<string, unknown>[] = [];
  server.use(
    http.patch(`${base}/organizations/${orgId}/status`, async ({ request }) => {
      seen.push((await request.clone().json()) as Record<string, unknown>);
    }),
  );
  return seen;
}

async function fill(ctx: Ctx, dialog: HTMLElement, date: string | null, reason: string) {
  if (date !== null) {
    const input = dateField(dialog)!;
    await ctx.user.clear(input);
    if (date) await ctx.user.type(input, date);
  }
  if (reason) await ctx.user.type(within(dialog).getByLabelText(/Səbəb/), reason);
}

describe('LIC2c2 — «Sınaq bitir» in the status dialog (C-10, Q737 a)', () => {
  test('c9: ACTIVE, choose «Sınaq»: the date appears empty, min today; title and ok follow; hidden for the others', async () => {
    const { ctx, dialog } = await openStatus('org-1');
    expect(dateField(dialog)).toBeNull();
    await ctx.user.selectOptions(target(dialog), 'TRIAL');
    expect(dialog).toHaveAccessibleName('Hesabı sınağa keçir');
    expect(within(dialog).getByRole('button', { name: 'Sınağa keçir' })).toBeInTheDocument();
    expect(dateField(dialog)).toHaveValue('');
    expect(dateField(dialog)).toHaveAttribute('type', 'date');
    expect(dateField(dialog)).toHaveAttribute('min', day());
    await ctx.user.selectOptions(target(dialog), 'SUSPENDED');
    expect(dateField(dialog)).toBeNull();
  });

  test('c10: «Sınaq» + reason, date empty -> required message, no request', async () => {
    const seen = statusBodies('org-1');
    const { ctx, dialog } = await openStatus('org-1');
    await ctx.user.selectOptions(target(dialog), 'TRIAL');
    await fill(ctx, dialog, null, 'Pilot başlayır');
    await ctx.user.click(within(dialog).getByRole('button', { name: 'Sınağa keçir' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(REQUIRED);
    expect(seen).toHaveLength(0);
  });

  test('c11: date yesterday -> «bu gündən əvvəl ola bilməz», no request', async () => {
    const seen = statusBodies('org-1');
    const { ctx, dialog } = await openStatus('org-1');
    await ctx.user.selectOptions(target(dialog), 'TRIAL');
    await fill(ctx, dialog, day(-1), 'Pilot başlayır');
    await ctx.user.click(within(dialog).getByRole('button', { name: 'Sınağa keçir' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(PAST);
    expect(seen).toHaveLength(0);
  });

  test('c12: back to «Dondurulub» after a date: field hidden, trialUntil not sent', async () => {
    const seen = statusBodies('org-1');
    const { ctx, dialog } = await openStatus('org-1');
    await ctx.user.selectOptions(target(dialog), 'TRIAL');
    await fill(ctx, dialog, day(10), '');
    await ctx.user.selectOptions(target(dialog), 'SUSPENDED');
    expect(dateField(dialog)).toBeNull();
    await fill(ctx, dialog, null, 'İki aydır ödəniş yoxdur');
    await ctx.user.click(within(dialog).getByRole('button', { name: 'Dondur' }));
    expect(await screen.findByText('Hesab donduruldu')).toBeInTheDocument();
    expect(seen).toEqual([{ status: 'SUSPENDED', reason: 'İki aydır ödəniş yoxdur' }]);
  });

  test('c13: valid, double click -> one PATCH with trialUntil; toast; mock stores it, journal diff carries it', async () => {
    const seen = statusBodies('org-1');
    const { ctx, dialog } = await openStatus('org-1');
    await ctx.user.selectOptions(target(dialog), 'TRIAL');
    await fill(ctx, dialog, day(14), 'Pilot başlayır');
    await ctx.user.dblClick(within(dialog).getByRole('button', { name: 'Sınağa keçir' }));
    expect(await screen.findByText('Hesab sınağa keçirildi')).toBeInTheDocument();
    expect(seen).toEqual([{ status: 'TRIAL', reason: 'Pilot başlayır', trialUntil: day(14) }]);
    const org = platformDb.orgs.find((o) => o.id === 'org-1')!;
    expect(org.status).toBe('TRIAL');
    expect(org.trialUntil).toBe(day(14));
    expect(platformDb.audit[0]!.diff).toEqual([
      { field: 'status', old: 'ACTIVE', new: 'TRIAL' },
      { field: 'trialUntil', old: null, new: day(14) },
    ]);
  });

  test('c14: server 422 details.field trialUntil -> the field message by rule, dialog stays open', async () => {
    let rule = 'platform-trial-until-past';
    server.use(
      http.patch(`${base}/organizations/org-1/status`, () =>
        apiError(422, 'VALIDATION', 'bad trial', { rule, details: { field: 'trialUntil' } }),
      ),
    );
    const { ctx, dialog } = await openStatus('org-1');
    await ctx.user.selectOptions(target(dialog), 'TRIAL');
    await fill(ctx, dialog, day(3), 'Pilot başlayır');
    await ctx.user.click(within(dialog).getByRole('button', { name: 'Sınağa keçir' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(PAST);
    rule = 'platform-trial-until';
    await ctx.user.click(within(dialog).getByRole('button', { name: 'Sınağa keçir' }));
    await waitFor(() => expect(within(dialog).getByRole('alert')).toHaveTextContent(REQUIRED));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  test('c15: server 500 -> «Statusu dəyişmək mümkün olmadı», stays open', async () => {
    server.use(
      http.patch(`${base}/organizations/org-1/status`, () => apiError(500, 'INTERNAL', 'boom')),
    );
    const { ctx, dialog } = await openStatus('org-1');
    await ctx.user.selectOptions(target(dialog), 'TRIAL');
    await fill(ctx, dialog, day(3), 'Pilot başlayır');
    await ctx.user.click(within(dialog).getByRole('button', { name: 'Sınağa keçir' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Statusu dəyişmək mümkün olmadı',
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  test('c16: a TRIAL customer changes only the date, Escape asks (dirty counts the date)', async () => {
    const { ctx, dialog } = await openStatus('org-3');
    await ctx.user.selectOptions(target(dialog), 'TRIAL');
    await ctx.user.selectOptions(target(dialog), 'SUSPENDED');
    // Back on the preset with an empty reason: only the date can make it dirty.
    await ctx.user.selectOptions(target(dialog), 'TRIAL');
    await fill(ctx, dialog, day(20), '');
    await ctx.user.selectOptions(target(dialog), 'SUSPENDED');
    await ctx.user.keyboard('{Escape}');
    expect(await screen.findByText(ASK)).toBeInTheDocument();
  });
});

describe('LIC2c2 — extend a trial, TRIAL -> TRIAL (C-11, Q747 a)', () => {
  test('c17: «Sınaq» offered with the current date; same date -> nothing changed; new date -> PATCH TRIAL', async () => {
    const seen = statusBodies('org-3');
    const org = platformDb.orgs.find((o) => o.id === 'org-3')!;
    const current = org.trialUntil!;
    const { ctx, dialog } = await openStatus('org-3');
    const options = within(target(dialog))
      .getAllByRole('option')
      .map((o) => o.getAttribute('value'));
    expect(options).toEqual(['SUSPENDED', 'ACTIVE', 'TRIAL']);
    await ctx.user.selectOptions(target(dialog), 'TRIAL');
    expect(dialog).toHaveAccessibleName('Sınaq müddətini uzat');
    expect(dateField(dialog)).toHaveValue(current);
    await fill(ctx, dialog, null, 'Pilot uzadılır');
    await ctx.user.click(within(dialog).getByRole('button', { name: 'Uzat' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Heç nə dəyişməyib.');
    expect(seen).toHaveLength(0);

    await fill(ctx, dialog, day(30), '');
    await ctx.user.click(within(dialog).getByRole('button', { name: 'Uzat' }));
    expect(await screen.findByText('Sınaq müddəti uzadıldı')).toBeInTheDocument();
    expect(seen).toEqual([{ status: 'TRIAL', reason: 'Pilot uzadılır', trialUntil: day(30) }]);
    expect(org.trialUntil).toBe(day(30));
    expect(platformDb.audit[0]!.diff).toEqual([
      { field: 'trialUntil', old: current, new: day(30) },
    ]);
  });
});

describe('LIC2c2 — mock status PATCH trialUntil rules (C-16, BR-168)', () => {
  beforeEach(async () => {
    const { accessToken } = await platformApi.login({
      email: 'admin@shoomla.az',
      password: MOCK_PASSWORD,
    });
    usePlatformAuthStore.getState().startSession(accessToken);
  });

  const patch = (orgId: string, body: Record<string, unknown>) =>
    platformApi.updateStatus(orgId, body as Parameters<typeof platformApi.updateStatus>[1]);

  async function refusal(orgId: string, body: Record<string, unknown>) {
    const err = (await patch(orgId, body).catch((e: unknown) => e)) as {
      status?: number;
      rule?: string;
      details?: { field?: string };
    };
    return { status: err.status, rule: err.rule, field: err.details?.field };
  }

  test('TRIAL without trialUntil -> 422 field trialUntil', async () => {
    expect(await refusal('org-1', { status: 'TRIAL', reason: 'Pilot başlayır' })).toEqual({
      status: 422,
      rule: 'platform-trial-until',
      field: 'trialUntil',
    });
  });

  test('trialUntil with ACTIVE or SUSPENDED -> 422', async () => {
    for (const status of ['ACTIVE', 'SUSPENDED']) {
      const r = await refusal('org-3', { status, reason: 'Pilot bitdi', trialUntil: day(5) });
      expect(r).toEqual({ status: 422, rule: 'platform-trial-until-status', field: 'trialUntil' });
    }
  });

  test('trialUntil before today -> 422', async () => {
    expect(
      await refusal('org-1', { status: 'TRIAL', reason: 'Pilot başlayır', trialUntil: day(-1) }),
    ).toEqual({ status: 422, rule: 'platform-trial-until-past', field: 'trialUntil' });
  });

  test('leaving TRIAL clears trialUntil; the journal diff carries it', async () => {
    const org = platformDb.orgs.find((o) => o.id === 'org-3')!;
    const before = org.trialUntil;
    const res = await patch('org-3', { status: 'ACTIVE', reason: 'Ödəniş alındı' });
    expect(res.status).toBe('ACTIVE');
    expect(org.trialUntil).toBeNull();
    expect(platformDb.audit[0]!.diff).toEqual([
      { field: 'status', old: 'TRIAL', new: 'ACTIVE' },
      { field: 'trialUntil', old: before, new: null },
    ]);
  });
});
