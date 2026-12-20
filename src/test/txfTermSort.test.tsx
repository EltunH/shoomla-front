// TXF (docs/inventory/drafts/txf-fixes.md, gate docs/inventory/gates/tx-group.md round 1 G-1, G-2): the fuel issue
// dialog and the fuel footer name the orchard's own level-2 term (owner Q128 / Q132 b); the kvartal picker lists the
// orchard's parcels by number (P:11368 `localeCompare(…, 'az', { numeric: true })`). «Böyük Bağ» (f5) has the «Parsel»
// term and 43 parcels.
import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { seedParcels } from '@/mocks/fixtures';
import { env } from '@/shared/config/env';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 40_000 });

async function openIssue() {
  useFarmScopeStore.setState({ selection: 'f5' });
  signInAs('sezon@shoomla.az');
  const { user } = renderApp('/machinery?tab=fuel');
  await user.click(await screen.findByRole('button', { name: 'Verilmə' }));
  const dialog = await screen.findByRole('dialog', { name: 'Yanacaq verilməsi' });
  return { user, dialog };
}

test('G-1: the fuel footer names the orchard term', async () => {
  useFarmScopeStore.setState({ selection: 'f5' });
  signInAs('sezon@shoomla.az');
  const { user } = renderApp('/machinery?tab=fuel');
  // LT (owner 2026-12-20): the footer sits in the «i» of the «YN jurnalı» title.
  const journal = await screen.findByRole('heading', { name: /^YN jurnalı/ });
  await user.click(within(journal).getByRole('button', { name: 'İzah' }));
  expect(await screen.findByText(/\(parsel seçilibsə ora\)/)).toBeVisible();
  expect(screen.queryByText(/kvartal seçilibsə/)).toBeNull();
});

test('G-1: the issue dialog names the orchard term (label, placeholder, work-link box)', async () => {
  // «Böyük Bağ» has no machine work rows in the seed: one row on its first parcel, for the work-link box.
  const parcel = seedParcels().find((row) => row.farmId === 'f5');
  expect(parcel).toBeDefined();
  server.use(
    http.get(`${env.apiBaseUrl}/v1/machines/:id/work-entries`, ({ params }) =>
      HttpResponse.json({
        data: [
          {
            id: 'we-txf',
            docNo: 'Sİ-900',
            workDate: '2026-11-20',
            status: 'COMPLETED',
            taskName: 'Dərmanlama',
            parcelId: parcel?.id ?? null,
            parcelNo: parcel?.position ?? null,
            productName: null,
            driverName: null,
            machineId: String(params.id),
            machineName: 'x',
            machineHoursMilli: null,
            fuelMilli: 0,
          },
        ],
        meta: {
          page: 1,
          limit: 50,
          total: 1,
          totalCapped: false,
          sum: { doneCount: 1, hoursMilli: 0, fuelMilli: 0, pendingCount: 0 },
        },
      }),
    ),
  );
  const { user, dialog } = await openIssue();
  const picker = await within(dialog).findByLabelText(
    /^Parsel — seçilsə maya bu parsel üzrə düşür, seçilməsə bağ üzrə bölünür/,
  );
  expect(picker).toHaveAttribute('placeholder', 'parsel axtar… (boş = ümumi bağ xərci)');
  expect(within(dialog).queryByText(/kvartal/i)).toBeNull();
  const link = await within(dialog).findByLabelText(/^İş qeydinə bağla/);
  await user.selectOptions(link, within(link).getAllByRole('option')[1]!);
  expect(
    await within(dialog).findByText(
      /^Parsel: .+ bağı · \d+-.+ parsel — iş qeydindən avtomatik götürülür, maya bu parsel üzrə düşür\.$/,
    ),
  ).toBeVisible();
});

test('G-1: the 422 parcelId text names the orchard term', async () => {
  server.use(
    http.post(`${env.apiBaseUrl}/v1/fuel-moves/issues`, () =>
      HttpResponse.json(
        { error: { message: 'x', code: 'VALIDATION', details: { field: 'parcelId' } } },
        { status: 422 },
      ),
    ),
  );
  const { user, dialog } = await openIssue();
  await user.click(within(dialog).getByRole('radio', { name: 'Digər obyekt' }));
  await user.type(within(dialog).getByLabelText(/^Litr/), '2');
  await user.type(within(dialog).getByLabelText(/^Obyekt/), 'Generator');
  await user.click(within(dialog).getByRole('button', { name: 'Verilməni yaz' }));
  expect(await within(dialog).findByText('Seçilən parsel bu bağda aktiv olmalıdır.')).toBeVisible();
});

test('G-4: return layout as the prototype: Çən | Tarix on one row, Litr on its own full row', async () => {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  const { user } = renderApp('/machinery?tab=fuel');
  await user.click((await screen.findAllByRole('button', { name: 'Qayıdış yaz' }))[0]!);
  const dialog = await screen.findByRole('dialog', { name: /^Kənardan qayıdış — / });
  const row = (label: string) =>
    within(dialog)
      .getByLabelText(new RegExp(`^${label}`))
      .closest('.grid');
  expect(row('Çən')).not.toBeNull();
  expect(row('Tarix')).toBe(row('Çən'));
  expect(row('Çən')).toHaveClass('sm:grid-cols-2');
  expect(row('Litr')).toBeNull();
});

test('G-2: the picker sorts by orchard then number (1, 2, 3 … not 1, 10, 11)', async () => {
  const { user, dialog } = await openIssue();
  // Found by the label's tail, so this test reads the order only (the term is G-1's).
  const picker = await within(dialog).findByLabelText(/— seçilsə maya/);
  await user.click(picker);
  const listbox = await within(dialog).findByRole('listbox');
  await waitFor(() => expect(within(listbox).getAllByRole('option').length).toBeGreaterThan(10));
  const labels = within(listbox)
    .getAllByRole('option')
    .map((option) => option.textContent);
  const numbers = labels.map((label) => Number(/(\d+)-/.exec(label)?.[1]));
  expect(labels.slice(0, 3).map((label) => /(\d+)-/.exec(label)?.[1])).toEqual(['1', '2', '3']);
  const byNumber = labels.toSorted((a, b) => a.localeCompare(b, 'az', { numeric: true }));
  expect(labels).toEqual(byNumber);
  expect(numbers.every((n) => Number.isFinite(n))).toBe(true);
});
