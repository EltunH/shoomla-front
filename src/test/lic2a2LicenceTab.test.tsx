import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { MOCK_PASSWORD } from '@/mocks/fixtures';
import { apiError } from '@/mocks/respond';
import { env } from '@/shared/config/env';
import { renderApp } from './renderApp';
import { server } from './server';

const base = `${env.apiBaseUrl}/v1/platform`;

async function openLicenceTab(orgId: string) {
  const ctx = renderApp('/platform/login');
  await ctx.user.type(await screen.findByLabelText(/E-poçt/i), 'admin@shoomla.az');
  await ctx.user.type(screen.getByLabelText(/Şifrə/i), MOCK_PASSWORD);
  await ctx.user.click(screen.getByRole('button', { name: /Daxil ol/i }));
  await screen.findByText('Elçin Rəhimov');
  await ctx.router.navigate(`/platform/customers/${orgId}`);
  await ctx.user.click(await screen.findByRole('tab', { name: 'Lisenziya' }));
  return ctx;
}

/** The value under a cell's label (A-6, A-7). */
function cell(label: string) {
  const value = screen.getByText(label, { selector: 'div' }).nextElementSibling;
  if (!value) throw new Error(`no cell ${label}`);
  return value.textContent;
}

const DATE = /^\d{2}\.\d{2}\.\d{4}$/;

describe('LIC2a2 — profile «Lisenziya» tab: cells, payments list, void', () => {
  test('a1 / A-6 / A-8 / A-9 / A-10 / A-11: org-1 cells, buttons, 25 rows a page, voided row stays marked', async () => {
    const { user } = await openLicenceTab('org-1');
    expect(await screen.findByText('1–25 / 30')).toBeInTheDocument();
    expect(cell('Ödənilib (tarixə qədər)')).toMatch(DATE);
    expect(cell('Qalan')).toMatch(/^\d+ gün$/);
    expect(cell('Son ödəniş')).toMatch(DATE);
    expect(cell('Bağ istifadəsi')).toBe('2 / 5');
    expect(screen.queryByText('Tarif', { selector: 'div' })).not.toBeInTheDocument();
    expect(screen.queryByText('Bitmə tarixi', { selector: 'div' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ödəniş qeyd et' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Limiti dəyiş' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Ödənişlər' })).toBeInTheDocument();

    const rows = within(screen.getByTestId('lic-payments')).getAllByRole('listitem');
    expect(rows).toHaveLength(25);
    expect(rows[0]).toHaveTextContent(/250 ₼/);
    expect(rows[0]).toHaveTextContent(/ödənilib: \d{2}\.\d{2}\.\d{4}-dək/);
    expect(within(rows[0]!).getByRole('button', { name: 'Ləğv et' })).toBeInTheDocument();
    expect(rows[2]).toHaveTextContent(
      /Ləğv edilib · .+ · səbəb: Köçürmə bank tərəfindən geri qaytarıldı/,
    );
    expect(within(rows[2]!).queryByRole('button', { name: 'Ləğv et' })).not.toBeInTheDocument();

    // a6: the next page
    await user.click(screen.getByRole('button', { name: /Növbəti/ }));
    expect(await screen.findByText('26–30 / 30')).toBeInTheDocument();
    expect(within(screen.getByTestId('lic-payments')).getAllByRole('listitem')).toHaveLength(5);
  });

  test('a3: org-4 paid until 15 days ago reads «15 gün keçib»', async () => {
    await openLicenceTab('org-4');
    await screen.findByTestId('lic-payments');
    expect(cell('Qalan')).toBe('15 gün keçib');
  });

  test('a2 / a4 / A-7: org-3 TRIAL without a record: trial cell, «—» cells, empty list', async () => {
    await openLicenceTab('org-3');
    expect(await screen.findByText('Ödəniş qeydi yoxdur.')).toBeInTheDocument();
    expect(cell('Sınaq bitir')).toMatch(DATE);
    expect(cell('Ödənilib (tarixə qədər)')).toBe('—');
    expect(cell('Qalan')).toBe('—');
    expect(cell('Son ödəniş')).toBe('—');
  });

  test('a5: a failed payments read shows the retry, the cells stay', async () => {
    server.use(
      http.get(`${base}/organizations/:orgId/payments`, () => apiError(500, 'INTERNAL', 'boom')),
    );
    await openLicenceTab('org-1');
    expect(await screen.findByRole('button', { name: /Yenidən/i })).toBeInTheDocument();
    expect(cell('Bağ istifadəsi')).toBe('2 / 5');
  });

  test('a26 .. a29 / A-19 / A-20: void the latest org-2 record with a reason', async () => {
    const { user } = await openLicenceTab('org-2');
    const list = await screen.findByTestId('lic-payments');
    await user.click(
      within(within(list).getAllByRole('listitem')[0]!).getByRole('button', { name: 'Ləğv et' }),
    );
    const dialog = await screen.findByRole('dialog', { name: 'Ödənişi ləğv et' });
    expect(dialog).toHaveTextContent(/Qeyd silinmir, üstü xətli qalır/);
    const ok = within(dialog).getByRole('button', { name: 'Ləğv et' });

    await user.click(ok);
    expect(
      await within(dialog).findByText('Səbəb məcburidir (ən azı 5 simvol).'),
    ).toBeInTheDocument();
    const reason = within(dialog).getByLabelText(/Səbəb/);
    await user.type(reason, 'abcd');
    await user.click(ok);
    expect(within(dialog).getByText('Səbəb məcburidir (ən azı 5 simvol).')).toBeInTheDocument();
    fireEvent.change(reason, { target: { value: 'x'.repeat(501) } });
    await user.click(ok);
    expect(
      await within(dialog).findByText('Səbəb ən çox 500 simvol ola bilər.'),
    ).toBeInTheDocument();

    fireEvent.change(reason, { target: { value: 'Bank köçürməni geri qaytardı' } });
    await user.dblClick(ok);
    expect(await screen.findByText('Ödəniş ləğv edildi')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(() =>
      expect(
        within(screen.getByTestId('lic-payments')).getAllByRole('listitem')[0],
      ).toHaveTextContent(/Ləğv edilib · .+ · səbəb: Bank köçürməni geri qaytardı/),
    );
    await waitFor(() => expect(cell('Qalan')).toBe('25 gün keçib'));
  });

  test('a30: void answered 409 tells it is already voided and closes', async () => {
    server.use(
      http.post(`${base}/organizations/:orgId/payments/:paymentId/void`, () =>
        apiError(409, 'STALE_UPDATE', 'already', { rule: 'platform-payment-voided' }),
      ),
    );
    const { user } = await openLicenceTab('org-2');
    const list = await screen.findByTestId('lic-payments');
    await user.click(
      within(within(list).getAllByRole('listitem')[0]!).getByRole('button', { name: 'Ləğv et' }),
    );
    const dialog = await screen.findByRole('dialog', { name: 'Ödənişi ləğv et' });
    await user.type(within(dialog).getByLabelText(/Səbəb/), 'Təkrar ləğv cəhdi');
    await user.click(within(dialog).getByRole('button', { name: 'Ləğv et' }));
    expect(await screen.findByText('Bu ödəniş artıq ləğv edilib.')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  test('a31: void answered 500 keeps the dialog and the reason', async () => {
    server.use(
      http.post(`${base}/organizations/:orgId/payments/:paymentId/void`, () =>
        apiError(500, 'INTERNAL', 'boom'),
      ),
    );
    const { user } = await openLicenceTab('org-2');
    const list = await screen.findByTestId('lic-payments');
    await user.click(
      within(within(list).getAllByRole('listitem')[0]!).getByRole('button', { name: 'Ləğv et' }),
    );
    const dialog = await screen.findByRole('dialog', { name: 'Ödənişi ləğv et' });
    await user.type(within(dialog).getByLabelText(/Səbəb/), 'Server xətası yoxlanışı');
    await user.click(within(dialog).getByRole('button', { name: 'Ləğv et' }));
    expect(await within(dialog).findByText('Ödənişi ləğv etmək mümkün olmadı')).toBeInTheDocument();
    expect(within(dialog).getByLabelText(/Səbəb/)).toHaveValue('Server xətası yoxlanışı');
  });
});
