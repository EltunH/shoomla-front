import { screen, waitFor, within } from '@testing-library/react';
import { MOCK_PASSWORD } from '@/mocks/fixtures';
import { renderApp } from './renderApp';
import { recordRequests } from './requests';

// AGV gate SA-B round 1 nits (docs/inventory/gates/sa-b-group.md G-2, G-3, G-8, G-10, G-11, G-12): the customer
// profile and its entry / status / edit dialogs against the prototype (sources/Super Admin.dc.html).

vi.setConfig({ testTimeout: 40_000 });

async function openProfile(orgId = 'org-1') {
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

async function openDialog(ctx: Ctx, button: string) {
  await ctx.user.click(screen.getByRole('button', { name: button }));
  return screen.findByRole('dialog');
}

/** P:439-441, P:499-500: 540 px card, title + customer sub line, error box last, buttons at the end. */
function expectPrototypeFrame(dialog: HTMLElement, title: string, ok: string) {
  expect(dialog).toHaveAccessibleName(title);
  expect(dialog).toHaveAccessibleDescription('Şəfa Bağları MMC');
  expect(dialog).toHaveClass('max-w-[540px]');
  // 16 px title (P:441 `font-size:16px`).
  expect(within(dialog).getByRole('heading', { name: title })).toHaveClass('text-modal-title');
  expect(within(dialog).getByRole('button', { name: ok }).parentElement).toHaveClass('justify-end');
}

/** The error box sits after every field, right above the footer (P:499). */
function expectErrorLast(dialog: HTMLElement) {
  const alert = within(dialog).getByRole('alert');
  const form = dialog.querySelector('form') as HTMLFormElement;
  expect(form.lastElementChild).toBe(alert);
}

describe('AGV R1 SA-B nits — dialogs (G-2, G-3, G-11)', () => {
  test('status: title + sub, 540, single-line 44 px reason, 44 px select, error above the end-aligned footer', async () => {
    const ctx = await openProfile('org-1');
    const dialog = await openDialog(ctx, 'Dondur');
    expectPrototypeFrame(dialog, 'Hesabı dondur', 'Dondur');
    const reason = within(dialog).getByLabelText(/Səbəb/);
    expect(reason.tagName).toBe('INPUT');
    expect(reason).toHaveClass('min-h-11');
    expect(within(dialog).getByLabelText(/Yeni status/)).toHaveClass('min-h-11');
    await ctx.user.click(within(dialog).getByRole('button', { name: 'Dondur' }));
    await waitFor(() => expectErrorLast(dialog));
  });

  test('entry: title + sub, 540, error above the end-aligned footer', async () => {
    const ctx = await openProfile('org-1');
    const dialog = await openDialog(ctx, 'Profilə daxil ol');
    expectPrototypeFrame(dialog, 'Profilə daxil ol', 'Sessiyanı başlat');
    await ctx.user.click(within(dialog).getByRole('button', { name: 'Sessiyanı başlat' }));
    await waitFor(() => expectErrorLast(dialog));
  });

  test('edit: title + sub, 540, error above the end-aligned footer', async () => {
    const ctx = await openProfile('org-1');
    const dialog = await openDialog(ctx, 'Redaktə et');
    expectPrototypeFrame(dialog, 'Müştəri məlumatını redaktə et', 'Yadda saxla');
    await ctx.user.click(within(dialog).getByRole('button', { name: 'Yadda saxla' }));
    await waitFor(() => expectErrorLast(dialog));
  });
});

describe('AGV R1 SA-B nits — profile (G-8, G-10, G-12)', () => {
  test('h1 21 px; head buttons keep one row from lg; tabs 13 px, 600 / active 700 green-800 (P:207, P:967)', async () => {
    await openProfile('org-4');
    expect(screen.getByRole('heading', { level: 1 })).toHaveClass('text-[21px]');
    expect(screen.getByRole('button', { name: 'Redaktə et' }).parentElement).toHaveClass(
      'lg:flex-nowrap',
    );
    const active = screen.getByRole('tab', { name: 'Xülasə' });
    expect(active).toHaveClass('text-[13px]', 'font-bold', 'text-brand-800');
    expect(screen.getByRole('tab', { name: 'Bağlar' })).toHaveClass('text-[13px]', 'font-semibold');
  });

  test('history reads the last 60 rows (P:987)', async () => {
    const seen = recordRequests('GET', /\/platform\/audit$/);
    const ctx = await openProfile('org-1');
    await ctx.user.click(screen.getByRole('tab', { name: 'Platforma tarixçəsi' }));
    await waitFor(() => expect(seen.some((url) => url.includes('limit=60'))).toBe(true));
  });

  test('notes: too short is the toast «Qeyd çox qısadır» (P:1107), added toast and «who · when» under the text (P:314)', async () => {
    const ctx = await openProfile('org-1');
    await ctx.user.click(screen.getByRole('tab', { name: 'Qeydlər' }));
    const box = await screen.findByPlaceholderText(
      'Məsələn: 12.11-də zəng — 2 bağ əlavə etmək istəyir',
    );
    await ctx.user.type(box, 'ab');
    await ctx.user.click(screen.getByRole('button', { name: 'Qeyd əlavə et' }));
    const toastText = await screen.findByText('Qeyd çox qısadır');
    expect(toastText.closest('[role="tabpanel"], form, .border-red-200')).toBeNull();
    expect(box).toHaveValue('ab');
    await ctx.user.clear(box);
    await ctx.user.type(box, 'Zəng: iki bağ əlavə');
    await ctx.user.click(screen.getByRole('button', { name: 'Qeyd əlavə et' }));
    expect(await screen.findByText('Qeyd əlavə edildi')).toBeInTheDocument();
    const text = await screen.findByText('Zəng: iki bağ əlavə', { selector: 'p' });
    expect(text.nextElementSibling?.textContent).toMatch(
      /^Elçin Rəhimov · \d{2}\.\d{2}\.\d{4} \d{2}:\d{2}$/,
    );
  });

  test('empty texts in the prototype words (P:298, P:312, P:322)', async () => {
    const ctx = await openProfile('org-3');
    await ctx.user.click(screen.getByRole('tab', { name: 'Qeydlər' }));
    expect(await screen.findByText('Hələ qeyd yoxdur.')).toBeInTheDocument();
    await ctx.user.click(screen.getByRole('tab', { name: 'Platforma tarixçəsi' }));
    expect(await screen.findByText('Qeyd yoxdur.')).toBeInTheDocument();
    await ctx.user.click(screen.getByRole('tab', { name: 'Lisenziya' }));
    expect(await screen.findByText('Panel vasitəsilə dəyişiklik edilməyib.')).toBeInTheDocument();
  });
});
