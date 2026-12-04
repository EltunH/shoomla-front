import { screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import i18n from 'i18next';
import { onTestFinished } from 'vitest';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { LAKES } from '@/mocks/fixtures';
import { apiError } from '@/mocks/respond';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

// AM4 (docs/inventory/drafts/am4-land-lake-tiles.md, audit LND-32): the land «Göllər & Suvarma» card shows a tile per
// live lake (map Land Orchards Logic §8): name, status pill, the empty fill bar (IQ-1: no lake moves, «ölçü yoxdur»),
// «Doluluq … · volume», «Mənbə:», «Suvarır:» from the irrigation read `/v1/irrigation/lakes` (`parcelIds`).
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const open = (login: string, selection: string) => {
  useFarmScopeStore.setState({ selection });
  signInAs(login);
  renderApp(MODULE_PATHS.orchards);
};
const tileOf = async (name: string) => {
  const tile = (await screen.findByText(name, { selector: '[data-lake-tile] *' })).closest(
    '[data-lake-tile]',
  );
  if (!(tile instanceof HTMLElement)) throw new Error(`no tile ${name}`);
  return tile;
};
const lineOf = (tile: HTMLElement, label: string) => {
  const line = within(tile).getByText(label, { selector: 'b' }).parentElement;
  if (!line) throw new Error(`no line ${label}`);
  return line.textContent;
};

test('T1 B4-1 .. B4-5: a tile per lake with status, empty bar, Doluluq, Mənbə, Suvarır', async () => {
  LAKES.push({
    id: 'lake-f1-plan',
    farmId: 'f1',
    name: 'Göl Plan',
    source: null,
    status: 'PLANNED',
  });
  open('sahib@shoomla.az', 'f1');

  const first = await tileOf('Göl №1');
  expect(within(first).getByText(t('irrigation.lakes.status.ACTIVE'))).toBeInTheDocument();
  expect(within(first).getByTestId('lake-fill')).toHaveStyle({ width: '0%' });
  expect(first).toHaveTextContent('Doluluq ölçü yoxdur · 12 000 m³');
  expect(lineOf(first, 'Mənbə:')).toBe('Mənbə: Kanal / çay');
  await waitFor(() => expect(lineOf(first, 'Suvarır:')).toMatch(/1-ci kvartal · .*2-ci kvartal/));
  expect(lineOf(first, 'Suvarır:')).toMatch(/^Suvarır: \S+ bağı · 1-ci kvartal/);

  // B4-2: no volume; B4-5 the building lake's pill.
  const second = await tileOf('Göl №2');
  expect(
    within(second).getByText(t('irrigation.lakes.status.UNDER_CONSTRUCTION')),
  ).toBeInTheDocument();
  expect(second).toHaveTextContent('Doluluq ölçü yoxdur · yazılmayıb');
  expect(lineOf(second, 'Mənbə:')).toBe('Mənbə: Quyu / artezian');
  await waitFor(() => expect(lineOf(second, 'Suvarır:')).toMatch(/1-ci kvartal · .*3-cü kvartal/));

  // B4-3: no sources and no text; B4-4: no served kvartal; B4-5 the planned pill.
  const plan = await tileOf('Göl Plan');
  expect(within(plan).getByText(t('irrigation.lakes.status.PLANNED'))).toBeInTheDocument();
  expect(lineOf(plan, 'Mənbə:')).toBe('Mənbə: —');
  await waitFor(() => expect(lineOf(plan, 'Suvarır:')).toBe('Suvarır: kvartal seçilməyib'));
});

test('T2 B4-6 .. B4-8: archived lakes out, empty orchard text, «Bütün bağlar»', async () => {
  LAKES.push({ id: 'lake-f1-old', farmId: 'f1', name: 'Göl Arxiv', source: null, archived: true });
  open('sahib@shoomla.az', 'all');
  const first = await tileOf('Göl №1');
  await waitFor(() => expect(lineOf(first, 'Suvarır:')).toMatch(/1-ci kvartal/));
  expect(await tileOf('Göl №2')).toBeInTheDocument();
  expect(screen.queryByText('Göl Arxiv')).not.toBeInTheDocument();
});

test('T2 B4-7: an orchard without lakes keeps the empty text', async () => {
  open('sahib@shoomla.az', 'f2');
  expect(await screen.findByText(t('land.lakes.empty'))).toBeInTheDocument();
  expect(document.querySelector('[data-lake-tile]')).toBeNull();
});

test('T3 B4-9: the water read failing leaves the tiles with «Suvarır: —»', async () => {
  server.use(
    http.get(`${v1}/irrigation/lakes`, () => apiError(500, 'INTERNAL', 'Water read failed')),
  );
  open('sahib@shoomla.az', 'f1');
  const first = await tileOf('Göl №1');
  await waitFor(() => expect(lineOf(first, 'Suvarır:')).toBe('Suvarır: —'));
  expect(lineOf(first, 'Mənbə:')).toBe('Mənbə: Kanal / çay');
});

test('T3 B4-9 (AM4-12): a land reader without the irrigation module reads «Suvarır: —», no water request', async () => {
  const urls: string[] = [];
  const onRequest = ({ request }: { request: Request }) => {
    urls.push(request.url);
  };
  server.events.on('request:start', onRequest);
  onTestFinished(() => {
    server.events.removeListener('request:start', onRequest);
  });
  open('muhasib@shoomla.az', 'f1');
  const first = await tileOf('Göl №1');
  expect(lineOf(first, 'Suvarır:')).toBe('Suvarır: —');
  expect(urls.some((url) => url.includes('/irrigation/lakes'))).toBe(false);
});
