import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { operationBadge } from '@/features/audit';
import { OPERATION_KEYS } from '@/features/audit/labels';
import { MOCK_PASSWORD } from '@/mocks/fixtures';
import { platformDb } from '@/mocks/platform';
import { keepsOnEveryClose } from './closeAttempts';
import { renderApp } from './renderApp';
import { holdRequests, recordRequests } from './requests';

// AGV3-SA part B2: the profile modals of docs/inventory/drafts/sa-profile-modals.md (entry, licence, status, edit).

vi.setConfig({ testTimeout: 40_000 });

const ASK = 'Yazdıqlarınız yadda saxlanmayıb. Bağlansın?';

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

async function openDialog(ctx: Ctx, button: string | RegExp) {
  await ctx.user.click(screen.getByRole('button', { name: button }));
  return screen.findByRole('dialog');
}

const okButton = (dialog: HTMLElement, name: string | RegExp) =>
  within(dialog).getByRole('button', { name });

describe('AGV3-SA B2 — dirty / busy (SA-28)', () => {
  test.each([
    ['Profilə daxil ol', /^Səbəb/, 'Müştəri zəng etdi'],
    [/^Lisenziya$/, /Səbəb/, 'Əlavə bağ'],
    ['Dondur', /Səbəb/, 'Ödəniş yoxdur'],
    ['Redaktə et', /Rayon/, 'Quba'],
  ])('%s: typed input asks before Escape and «Ləğv et» close it', async (button, field, text) => {
    const ctx = await openProfile('org-1');
    const dialog = await openDialog(ctx, button);
    const input = within(dialog).getByLabelText(field);
    await ctx.user.type(input, text);
    await ctx.user.keyboard('{Escape}');
    const ask = await screen.findByRole('dialog', { name: ASK });
    await ctx.user.click(within(ask).getByRole('button', { name: 'Formaya qayıt' }));
    expect((input as HTMLInputElement).value).toContain(text);
    await ctx.user.click(within(dialog).getByRole('button', { name: 'Ləğv et' }));
    await ctx.user.click(
      within(await screen.findByRole('dialog', { name: ASK })).getByRole('button', {
        name: 'Bəli, bağla',
      }),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  test('an untouched licence dialog closes on Escape without asking', async () => {
    const ctx = await openProfile('org-1');
    await openDialog(ctx, /^Lisenziya$/);
    await ctx.user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  test('nothing closes the licence dialog while its request runs', async () => {
    const release = holdRequests('put', '/v1/platform/organizations/org-1/licence');
    const ctx = await openProfile('org-1');
    const dialog = await openDialog(ctx, /^Lisenziya$/);
    const limit = within(dialog).getByLabelText(/Bağ limiti/);
    await ctx.user.clear(limit);
    await ctx.user.type(limit, '6');
    await ctx.user.type(within(dialog).getByLabelText(/Səbəb/), 'Əlavə bağ istəyir');
    const save = okButton(dialog, 'Yadda saxla');
    fireEvent.click(save);
    await waitFor(() => expect(save).toHaveAttribute('aria-busy', 'true'));
    await keepsOnEveryClose(ctx.user, dialog, save);
    release();
  });

  test('nothing closes the status dialog while its request runs', async () => {
    const release = holdRequests('patch', '/v1/platform/organizations/org-1/status');
    const ctx = await openProfile('org-1');
    const dialog = await openDialog(ctx, 'Dondur');
    await ctx.user.type(within(dialog).getByLabelText(/Səbəb/), 'İki aydır ödəniş yoxdur');
    const save = okButton(dialog, 'Dondur');
    fireEvent.click(save);
    await waitFor(() => expect(save).toHaveAttribute('aria-busy', 'true'));
    await keepsOnEveryClose(ctx.user, dialog, save);
    release();
  });

  test('nothing closes the entry dialog while its request runs', async () => {
    const release = holdRequests('post', '/v1/platform/organizations/org-2/session');
    const ctx = await openProfile('org-2');
    const dialog = await openDialog(ctx, 'Profilə daxil ol');
    await ctx.user.type(
      within(dialog).getByLabelText(/^Səbəb/),
      'Müştəri zəng etdi, rəqəm uyğun deyil',
    );
    const save = okButton(dialog, 'Sessiyanı başlat');
    fireEvent.click(save);
    await waitFor(() => expect(save).toHaveAttribute('aria-busy', 'true'));
    await keepsOnEveryClose(ctx.user, dialog, save);
    release();
  });

  test('nothing closes the edit dialog while its request runs', async () => {
    const release = holdRequests('patch', '/v1/platform/organizations/org-1');
    const ctx = await openProfile('org-1');
    const dialog = await openDialog(ctx, 'Redaktə et');
    await ctx.user.type(within(dialog).getByLabelText(/Rayon/), ' rayonu');
    const save = okButton(dialog, 'Yadda saxla');
    fireEvent.click(save);
    await waitFor(() => expect(save).toHaveAttribute('aria-busy', 'true'));
    await keepsOnEveryClose(ctx.user, dialog, save);
    release();
  });
});

describe('AGV3-SA B2 — entry (SA-13, SI-B11, SI-B12, SI-B13, SI-B2)', () => {
  test('A / B cards with their texts, the 30-minute note, placeholder, prototype error words', async () => {
    const ctx = await openProfile('org-2');
    const dialog = await openDialog(ctx, 'Profilə daxil ol');
    const a = within(dialog).getByRole('radio', { name: /A · Auditli giriş/ });
    const b = within(dialog).getByRole('radio', { name: /B · Səssiz giriş/ });
    expect(a).toBeChecked();
    expect(within(dialog).getByText(/Səbəb məcburidir\.$/)).toBeInTheDocument();
    expect(
      within(dialog).getByText('Sessiya 30 dəqiqədir. Vaxt bitəndə avtomatik bağlanır.'),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByPlaceholderText(
        'Məsələn: müştəri zəng etdi — satış hesabatında rəqəm uyğun gəlmir',
      ),
    ).toBeInTheDocument();
    expect(okButton(dialog, 'Sessiyanı başlat')).toHaveClass('min-h-11');
    expect(within(dialog).getByRole('button', { name: 'Ləğv et' })).toHaveClass('min-h-11');

    await ctx.user.click(okButton(dialog, 'Sessiyanı başlat'));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Auditli girişdə səbəb məcburidir (ən azı 10 simvol).',
    );
    // SI-B12: picking B clears the error (P:740).
    await ctx.user.click(b);
    expect(b).toBeChecked();
    expect(within(dialog).queryByRole('alert')).toBeNull();
    expect(within(dialog).queryByLabelText(/^Səbəb/)).toBeNull();
    await ctx.user.click(okButton(dialog, 'Sessiyanı başlat'));
    expect(await screen.findByText('Sessiya başladı: Xaçmaz Aqro · səssiz')).toBeInTheDocument();
  });

  test('mode A toast names the customer and «auditli» (SI-B13)', async () => {
    const ctx = await openProfile('org-2');
    const dialog = await openDialog(ctx, 'Profilə daxil ol');
    await ctx.user.type(
      within(dialog).getByLabelText(/^Səbəb/),
      'Müştəri zəng etdi, rəqəm uyğun deyil',
    );
    await ctx.user.click(okButton(dialog, 'Sessiyanı başlat'));
    expect(await screen.findByText('Sessiya başladı: Xaçmaz Aqro · auditli')).toBeInTheDocument();
  });
});

describe('AGV3-SA B2 — licence (SA-16, SA-18, SI-B11, SI-B12, SI-B14, SI-B15)', () => {
  test('nothing changed: «Heç nə dəyişməyib.», stays open, no request (SA-16)', async () => {
    const puts = recordRequests('PUT', '/licence');
    const ctx = await openProfile('org-1');
    const dialog = await openDialog(ctx, /^Lisenziya$/);
    const reason = within(dialog).getByPlaceholderText('Məsələn: 2 bağ əlavə ödənişi alındı');
    await ctx.user.click(okButton(dialog, 'Yadda saxla'));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Səbəb məcburidir (ən azı 5 simvol).',
    );
    // SI-B12: typing clears the error.
    await ctx.user.type(reason, 'Yoxlama');
    expect(within(dialog).queryByRole('alert')).toBeNull();
    await ctx.user.click(okButton(dialog, 'Yadda saxla'));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Heç nə dəyişməyib.');
    expect(screen.getByRole('dialog')).toBe(dialog);
    expect(puts).toHaveLength(0);
  });

  test.each(['100', '2.5', '0'])(
    'limit %s is refused before any request (SI-B14)',
    async (value) => {
      const puts = recordRequests('PUT', '/licence');
      const ctx = await openProfile('org-1');
      const dialog = await openDialog(ctx, /^Lisenziya$/);
      fireEvent.change(within(dialog).getByLabelText(/Bağ limiti/), { target: { value } });
      await ctx.user.type(within(dialog).getByLabelText(/Səbəb/), 'Əlavə bağ istəyir');
      await ctx.user.click(okButton(dialog, 'Yadda saxla'));
      expect(await within(dialog).findByRole('alert')).toHaveTextContent(
        'Bağ limiti 1 ilə 99 arasında tam ədəd olmalıdır.',
      );
      expect(puts).toHaveLength(0);
    },
  );

  test('empty expiry: «Bitmə tarixini seçin.» (SI-B15)', async () => {
    const ctx = await openProfile('org-1');
    const dialog = await openDialog(ctx, /^Lisenziya$/);
    fireEvent.change(within(dialog).getByLabelText(/Bitmə tarixi/), { target: { value: '' } });
    await ctx.user.type(within(dialog).getByLabelText(/Səbəb/), 'Əlavə bağ istəyir');
    await ctx.user.click(okButton(dialog, 'Yadda saxla'));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Bitmə tarixini seçin.');
  });

  test('a customer without a licence gets empty plan and dates, all required (SA-18, Q731 a)', async () => {
    const org = platformDb.orgs.find((o) => o.id === 'org-2')!;
    org.licence = { plan: null, startsOn: null, expiresOn: null };
    const ctx = await openProfile('org-2');
    const dialog = await openDialog(ctx, /^Lisenziya$/);
    const plan = within(dialog).getByLabelText(/Tarif/);
    expect(plan).toHaveValue('');
    expect(within(dialog).getByLabelText(/Başlama tarixi/)).toHaveValue('');
    expect(within(dialog).getByLabelText(/Bitmə tarixi/)).toHaveValue('');
    await ctx.user.type(within(dialog).getByLabelText(/Səbəb/), 'İlk lisenziya');
    await ctx.user.click(okButton(dialog, 'Yadda saxla'));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Tarifi seçin.');
    await ctx.user.selectOptions(plan, 'START');
    expect(within(dialog).queryByRole('alert')).toBeNull();
    await ctx.user.click(okButton(dialog, 'Yadda saxla'));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Başlama tarixini seçin.');
    fireEvent.change(within(dialog).getByLabelText(/Başlama tarixi/), {
      target: { value: '2026-12-01' },
    });
    await ctx.user.click(okButton(dialog, 'Yadda saxla'));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Bitmə tarixini seçin.');
    fireEvent.change(within(dialog).getByLabelText(/Bitmə tarixi/), {
      target: { value: '2027-12-01' },
    });
    await ctx.user.click(okButton(dialog, 'Yadda saxla'));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(org.licence).toEqual({ plan: 'START', startsOn: '2026-12-01', expiresOn: '2027-12-01' });
  });
});

describe('AGV3-SA B2 — status (SA-12, SI-B11, SI-B13, SI-B16)', () => {
  test('freeze: title, consequence text, other states only, red «Dondur», toast; then «Aktivləşdir»', async () => {
    const ctx = await openProfile('org-1');
    expect(screen.queryByRole('button', { name: 'Status dəyiş' })).toBeNull();
    const dialog = await openDialog(ctx, 'Dondur');
    // Title and the customer as its sub line (P:441, gate SA-B G-11).
    expect(dialog).toHaveAccessibleName('Hesabı dondur');
    expect(dialog).toHaveAccessibleDescription('Şəfa Bağları MMC');
    expect(
      within(dialog).getByText(
        'Müştərinin bütün istifadəçiləri panelə daxil ola bilməyəcək — giriş ekranında «lisenziya tələb olunur» mesajı görünür, içəridə olanlar növbəti sorğuda rədd edilir. Data silinmir. Dəstək girişi (A/B) işləməyə davam edir.',
      ),
    ).toBeInTheDocument();
    const target = within(dialog).getByLabelText(/Yeni status/);
    const options = within(target)
      .getAllByRole('option')
      .map((o) => o.getAttribute('value'));
    expect(options).toEqual(['SUSPENDED', 'TRIAL']);
    expect(okButton(dialog, 'Dondur')).toHaveClass('bg-danger', 'min-h-11');
    await ctx.user.type(
      within(dialog).getByPlaceholderText('Məsələn: 2 aydır ödəniş yoxdur'),
      'İki aydır ödəniş yoxdur',
    );
    await ctx.user.click(okButton(dialog, 'Dondur'));
    expect(await screen.findByText('Hesab donduruldu')).toBeInTheDocument();

    const again = await openDialog(ctx, 'Aktivləşdir');
    expect(again).toHaveAccessibleName('Hesabı aktivləşdir');
    expect(within(again).getByText('Hesab yenidən aktiv olur.')).toBeInTheDocument();
    const opts = within(within(again).getByLabelText(/Yeni status/))
      .getAllByRole('option')
      .map((o) => o.getAttribute('value'));
    expect(opts).toEqual(['ACTIVE', 'TRIAL']);
    await ctx.user.type(within(again).getByLabelText(/Səbəb/), 'Ödəniş alındı');
    await ctx.user.click(okButton(again, 'Aktivləşdir'));
    expect(await screen.findByText('Hesab aktivləşdirildi')).toBeInTheDocument();
  });

  test('TRIAL stays reachable: title, text and ok follow the picked state', async () => {
    const ctx = await openProfile('org-1');
    const dialog = await openDialog(ctx, 'Dondur');
    await ctx.user.selectOptions(within(dialog).getByLabelText(/Yeni status/), 'TRIAL');
    expect(dialog).toHaveAccessibleName('Hesabı sınağa keçir');
    expect(
      within(dialog).getByText(
        'Hesab sınaq rejiminə keçir: istifadəçilər aktiv hesab kimi daxil olur; sınaq bitəndə yalnız xəbərdarlıq görünür.',
      ),
    ).toBeInTheDocument();
    await ctx.user.type(within(dialog).getByLabelText(/Səbəb/), 'Pilot uzadıldı');
    await ctx.user.click(okButton(dialog, 'Sınağa keçir'));
    expect(await screen.findByText('Hesab sınağa keçirildi')).toBeInTheDocument();
  });
});

describe('AGV3-SA B2 — edit (SI-B17)', () => {
  test('nothing changed: «Heç nə dəyişməyib.», no request', async () => {
    const patches = recordRequests('PATCH', '/organizations/org-1');
    const ctx = await openProfile('org-1');
    const dialog = await openDialog(ctx, 'Redaktə et');
    await ctx.user.click(okButton(dialog, 'Yadda saxla'));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Heç nə dəyişməyib.');
    expect(patches).toHaveLength(0);
  });

  test('phone with letters is refused; the phone field takes at most 32 characters', async () => {
    const patches = recordRequests('PATCH', '/organizations/org-1');
    const ctx = await openProfile('org-1');
    const dialog = await openDialog(ctx, 'Redaktə et');
    const phone = within(dialog).getByLabelText(/Telefon/);
    expect(phone).toHaveAttribute('maxLength', '32');
    await ctx.user.clear(phone);
    await ctx.user.type(phone, '+994 50 abc');
    await ctx.user.click(okButton(dialog, 'Yadda saxla'));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Telefon yalnız rəqəm, «+» və boşluqdan ibarət ola bilər.',
    );
    expect(patches).toHaveLength(0);
  });
});

describe('AGV3-SA B2 — tenant audit word for the support entry (BR-167, FMS P:8390)', () => {
  test('`platform_session_started` reads «dəstək girişi» and adds no filter choice', () => {
    const az = i18n.getFixedT('az');
    expect(operationBadge('platform_session_started', az)).toEqual({
      label: 'dəstək girişi',
      tone: 'grey',
    });
    expect(OPERATION_KEYS).not.toContain('platform_session_started');
  });
});

describe('AGV3-SA B2 — overview KPI words and ₼/kq with 2 decimals (SI-12, SI-4)', () => {
  test('KPI labels and subs as P:879-886, prices «0,00 ₼/kq»', async () => {
    const ctx = renderApp('/platform/login');
    await ctx.user.type(await screen.findByLabelText(/E-poçt/i), 'admin@shoomla.az');
    await ctx.user.type(screen.getByLabelText(/Şifrə/i), MOCK_PASSWORD);
    await ctx.user.click(screen.getByRole('button', { name: /Daxil ol/i }));
    await screen.findByText('Diqqət tələb edir');
    for (const label of ['Ümumi sahə', 'Əkilmiş', 'Yığım', 'Satış', 'Lisenziya']) {
      expect(screen.getAllByText(label).length).toBeGreaterThan(0);
    }
    expect(screen.getByText(/^\d+ bağ$/)).toBeInTheDocument();
    expect(screen.getByText(/^sahənin [\d,]+%-i$/)).toBeInTheDocument();
    expect(screen.getByText(/^satılıb [\d\s,]+ t$/)).toBeInTheDocument();
    expect(screen.getByText(/^orta \d+,\d{2} ₼\/kq$/)).toBeInTheDocument();
    expect(screen.getByText(/^\d+ müştəridə limit dolub$/)).toBeInTheDocument();
    expect(screen.queryByText(/\d,\d{4} ₼\/kq/)).toBeNull();
    // Crop table cells are bare numbers under «₼ / kq» (P:146; AGV G-9), still two decimals.
    expect(screen.getByRole('columnheader', { name: '₼ / kq' })).toBeInTheDocument();
    expect(screen.getAllByText(/^\d+,\d{2}$/).length).toBeGreaterThan(1);
  });
});
