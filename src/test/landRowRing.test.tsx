import { screen, waitFor, within } from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { useSortFinderStore } from '@/features/land/store/useSortFinderStore';
import { env } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

// S3 B14c (docs/inventory/drafts/land-rows-ring-b14c.md, map wiki/prototype/Land Kvartal Detail Logic.md §4): with a
// sort picked in the «Sort tapıcı», the kvartal rows list rings the rows of that kvartal's hit runs (owner Q113 a) and
// dims the others to .4. Seed f1k1: Fuji e2 on rows 60-75 lost 150 over 60-62 (70 a row), so live Fuji is on 62-75;
// Gala grows only on f1k2.
const FINDER = `${env.apiBaseUrl}/v1/parcels/variety-finder`;

const open = (
  parcelId: string,
  variety: string | null,
  { row, open: isOpen = false }: { row?: number; open?: boolean } = {},
) => {
  useFarmScopeStore.setState({ selection: 'f1' });
  useSortFinderStore.setState({ variety, open: isOpen });
  signInAs('sahib@shoomla.az');
  return renderApp(`${ROUTES.parcel(parcelId)}${row ? `?row=${String(row)}` : ''}`);
};
const lines = () => screen.findAllByTestId('row-line');
const ringed = () =>
  screen
    .getAllByTestId('row-line')
    .filter((line) => line.dataset.match === 'true')
    .map((line) => Number(line.dataset.row));
const dimmed = () =>
  screen
    .getAllByTestId('row-line')
    .filter((line) => line.dataset.match === 'false')
    .map((line) => Number(line.dataset.row));
const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, index) => from + index);

test('B-37 / I-1 / I-2: a picked sort rings the rows of the hit runs and dims the others', async () => {
  open('f1k1', 'Fuji');
  await lines();
  await waitFor(() => expect(ringed()).toEqual(range(62, 75)));
  expect(dimmed()).toEqual([...range(1, 61), ...range(76, 84)]);
  const row62 = screen.getAllByTestId('row-line')[61]!;
  expect(row62).toHaveClass('shadow-[inset_0_0_0_1.5px_var(--color-brand-600)]');
  expect(row62).not.toHaveClass('opacity-40');
  expect(screen.getAllByTestId('row-line')[0]).toHaveClass('opacity-40');
});

test('B-38: a sort with no hit on this kvartal dims every row, rings none', async () => {
  open('f1k1', 'Gala');
  await lines();
  await waitFor(() => expect(dimmed()).toHaveLength(84));
  expect(ringed()).toEqual([]);
});

test('B-39 / I-3: the selected row keeps its fill under the ring or the dimming', async () => {
  open('f1k1', 'Fuji', { row: 70 });
  await lines();
  await waitFor(() => expect(ringed()).toContain(70));
  const row70 = screen.getAllByTestId('row-line')[69]!;
  expect(row70).toHaveClass('bg-brand-50');
  expect(row70).toHaveAttribute('aria-current', 'true');
});

test('B-40 / I-4: nothing picked, no ring and no dimming; unpicking and «Təmizlə ×» remove them', async () => {
  const { user } = open('f1k1', null, { open: true });
  await lines();
  expect(ringed()).toEqual([]);
  expect(dimmed()).toEqual([]);
  const finder = await screen.findByRole('region', { name: 'Sort tapıcı' });
  await user.click(await within(finder).findByRole('button', { name: 'Fuji' }));
  await waitFor(() => expect(ringed()).toEqual(range(62, 75)));
  await user.click(within(finder).getByRole('button', { name: 'Fuji' }));
  await waitFor(() => expect(ringed()).toEqual([]));
  expect(dimmed()).toEqual([]);
  await user.click(within(finder).getByRole('button', { name: 'Fuji' }));
  await waitFor(() => expect(ringed()).toHaveLength(14));
  await user.click(within(finder).getByRole('button', { name: /Təmizlə/ }));
  await waitFor(() => expect(ringed()).toEqual([]));
  expect(dimmed()).toEqual([]);
});

test('B-41 / I-5: «Filtr» closes the panel, the pick and the ring stay', async () => {
  const { user } = open('f1k1', 'Fuji', { open: true });
  await lines();
  await waitFor(() => expect(ringed()).toHaveLength(14));
  await user.click(screen.getByRole('button', { name: /^Filtr/ }));
  await waitFor(() =>
    expect(screen.queryByRole('region', { name: 'Sort tapıcı' })).not.toBeInTheDocument(),
  );
  expect(ringed()).toEqual(range(62, 75));
});

test('B-42: the ring follows the hit runs only, not the row text (Q113 a)', async () => {
  server.use(
    http.get(FINDER, ({ request }) => {
      if (new URL(request.url).searchParams.get('variety') !== 'Fuji') return undefined;
      return HttpResponse.json({
        data: {
          varieties: [{ name: 'Fuji', color: '#dc2626' }],
          hits: [
            {
              parcelId: 'f1k1',
              farmId: 'f1',
              productId: 'prd-f1-alma',
              position: 1,
              status: 'ACTIVE',
              rows: [
                { fromRow: 1, toRow: 2 },
                { fromRow: 80, toRow: 80 },
              ],
              rowCount: 3,
            },
          ],
        },
      });
    }),
  );
  open('f1k1', 'Fuji');
  await lines();
  await waitFor(() => expect(ringed()).toEqual([1, 2, 80]));
});

test('B-43: while the hits are read, and when the read fails, no ring and no dimming', async () => {
  server.use(
    http.get(FINDER, async ({ request }) => {
      if (new URL(request.url).searchParams.get('variety') !== 'Fuji') return undefined;
      await delay(300);
      return HttpResponse.json({ code: 'UNAVAILABLE', message: 'down' }, { status: 503 });
    }),
  );
  open('f1k1', 'Fuji');
  await lines();
  expect(ringed()).toEqual([]);
  expect(dimmed()).toEqual([]);
  await new Promise((resolve) => setTimeout(resolve, 600));
  expect(ringed()).toEqual([]);
  expect(dimmed()).toEqual([]);
});

test('I-6: a ringed or dimmed row keeps its button name, nothing added', async () => {
  open('f1k1', 'Fuji');
  await lines();
  await waitFor(() => expect(ringed()).toHaveLength(14));
  const row1 = screen.getAllByTestId('row-line')[0]!;
  expect(row1.tagName).toBe('BUTTON');
  expect(row1).toHaveAccessibleName(/^Cərgə 1/);
  expect(row1.textContent).not.toMatch(/Fuji/);
});
