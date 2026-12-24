// Group AU, slice AU3 (audit AR-19, AR-01 form part; inventory docs/inventory/drafts/shell-farm-switcher-au3.md S-1 ..
// S-10, N-1 .. N-12, B-1 .. B-16): the farm switcher rows on one line (P:184-188), «Yeni bağ yarat» for the Sahib and
// the Menecer who hold every orchard (owner Q426 a, P:16966, 3.03-land.md:39) and the «Yeni bağ» form (P:6819-6837,
// P:8636-8646): the name gate, the trimmed save that selects the new orchard and opens Bağlar & Torpaq, one request on
// a double click, the backend's refusals in the form (a used name, owner Q425 a for the 422 `R-51` limit). The licence
// counter and the «Lisenziya» row wait for Phase SA (owner N1 a, Q427).
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { USERS } from '@/mocks/fixtures';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests, slowDoubleClick } from './requests';
import { server } from './server';

const t = i18n.t.bind(i18n);
type User = ReturnType<typeof renderApp>['user'];

async function openMenu(email = 'sahib@shoomla.az') {
  signInAs(email);
  const rendered = renderApp(MODULE_PATHS.orchards);
  const trigger = await screen.findByRole('button', {
    name: new RegExp(`^${t('shell.farmSwitcher')}`),
  });
  await rendered.user.click(trigger);
  const menu = await screen.findByRole('menu');
  return { ...rendered, menu, trigger };
}

const createItem = (menu: HTMLElement) =>
  within(menu).queryByRole('menuitem', { name: t('shell.farmCreate.open') });

async function openForm(email = 'sahib@shoomla.az') {
  const opened = await openMenu(email);
  await opened.user.click(createItem(opened.menu)!);
  const dialog = await screen.findByRole('dialog', { name: t('shell.farmCreate.title') });
  const name = within(dialog).getByLabelText(t('shell.farmCreate.name'), { exact: false });
  const region = within(dialog).getByLabelText(t('shell.farmCreate.region'), { exact: false });
  const save = within(dialog).getByRole('button', { name: t('shell.farmCreate.save') });
  return { ...opened, dialog, name, region, save };
}

async function fill(user: User, name: HTMLElement, value: string) {
  await user.clear(name);
  await user.type(name, value);
}

test('S-1: a farm row is one line: dot, name, kind', async () => {
  const { menu } = await openMenu();
  const quba = within(menu).getByRole('menuitemradio', { name: /Quba Bağı/ });
  expect([...quba.children].map((child) => child.textContent)).toEqual([
    '',
    'Quba Bağı',
    t('shell.farmKind'),
  ]);
});

test('N-1, N-2, S-10 (Q426 a): the Sahib and the Menecer of every orchard see «Yeni bağ yarat»; others do not', async () => {
  for (const [email, shown] of [
    ['sahib@shoomla.az', true],
    ['menecer@shoomla.az', true],
    ['teskilat@shoomla.az', true],
    ['muhasib@shoomla.az', false],
    ['baxis@shoomla.az', false],
    ['aqronom@shoomla.az', false],
    ['operator@shoomla.az', false],
    ['yeni@shoomla.az', false],
  ] as const) {
    const { menu } = await openMenu(email);
    expect({ email, shown: createItem(menu) !== null }).toEqual({ email, shown });
    cleanup();
  }
});

test('N-4 .. N-7 (B-4 .. B-6): the form, its placeholders and note; «Bağı yarat» from 2 trimmed characters', async () => {
  const { user, dialog, name, region, save } = await openForm();
  expect(name).toHaveAttribute('placeholder', 'məs. Xaçmaz Bağı');
  expect(region).toHaveAttribute('placeholder', 'məs. Xaçmaz rayonu');
  // LT5Y-2: the next-step note is gone (src/test/lt5SystemDialogs.test.tsx).
  expect(within(dialog).queryByText(/ilk kvartalı torpaq səhifəsindəki/)).toBeNull();
  expect(save).toBeDisabled();
  for (const [value, enabled] of [
    ['A', false],
    [' A ', false],
    ['AB', true],
    [' A B ', true],
  ] as const) {
    await fill(user, name, value);
    expect({ value, enabled: !(save as HTMLButtonElement).disabled }).toEqual({ value, enabled });
  }
});

test('N-8 (B-8): «İmtina» asks (OB6) then closes; the next open starts empty', async () => {
  const { user, name, region, dialog } = await openForm();
  await user.type(name, 'Xaçmaz');
  await user.type(region, 'rayon');
  await user.click(within(dialog).getByRole('button', { name: t('shell.farmCreate.cancel') }));
  // OB6 (owner Q717 a): the typed form asks first.
  await user.click(await screen.findByRole('button', { name: 'Bəli, bağla' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  await user.click(
    await screen.findByRole('button', { name: new RegExp(`^${t('shell.farmSwitcher')}`) }),
  );
  await user.click(createItem(await screen.findByRole('menu'))!);
  const again = await screen.findByRole('dialog', { name: t('shell.farmCreate.title') });
  expect(within(again).getByLabelText(t('shell.farmCreate.name'), { exact: false })).toHaveValue(
    '',
  );
  expect(within(again).getByLabelText(t('shell.farmCreate.region'), { exact: false })).toHaveValue(
    '',
  );
});

test('N-9 (B-9): the save sends the trimmed name and region, selects the new orchard, opens its empty land page', async () => {
  const bodies: unknown[] = [];
  server.events.on('request:start', ({ request }) => {
    if (request.method === 'POST' && request.url.endsWith('/v1/farms'))
      void request
        .clone()
        .json()
        .then((body) => bodies.push(body));
  });
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  const { user, name, region, save, router } = await openForm();
  await user.type(name, ' AU Xaçmaz Bağı ');
  await user.type(region, ' Xaçmaz rayonu ');
  await user.click(save);
  expect(await screen.findByText(t('shell.farmCreate.saved'))).toBeInTheDocument();
  // BW8d5: the backend's retry key rides along (`CreateFarmRequestDTO.clientUuid`).
  expect(bodies).toHaveLength(1);
  const [body] = bodies as Record<string, unknown>[];
  expect(Object.keys(body ?? {}).toSorted()).toEqual(['clientUuid', 'location', 'name']);
  expect(body).toMatchObject({ name: 'AU Xaçmaz Bağı', location: 'Xaçmaz rayonu' });
  await waitFor(() =>
    expect(
      screen.getByRole('button', { name: `${t('shell.farmSwitcher')}: AU Xaçmaz Bağı` }),
    ).toBeInTheDocument(),
  );
  expect(router.state.location.pathname).toBe(MODULE_PATHS.orchards);
  expect(await screen.findByText(t('land.empty.title', { term: 'kvartal' }))).toBeInTheDocument();
  // Every user of the organisation who holds all orchards gets it (the Mühasib too).
  expect(
    USERS.find((user) => user.email === 'muhasib@shoomla.az')?.farms.map((farm) => farm.name),
  ).toContain('AU Xaçmaz Bağı');
});

test('N-10 (B-9): a double click on «Bağı yarat» sends one request', async () => {
  const seen = recordRequests('POST', /\/v1\/farms$/);
  const { user, name, save } = await openForm();
  await user.type(name, 'AU Bir Bağ');
  await slowDoubleClick(save);
  await screen.findByText(t('shell.farmCreate.saved'));
  expect(seen).toHaveLength(1);
});

test('N-11: a used name («quba bağı») refused by the backend is said under the field; the form stays', async () => {
  server.use(
    http.post(`${env.apiBaseUrl}/v1/farms`, () =>
      HttpResponse.json(
        { error: { code: 'VALIDATION', message: 'used', rule: '3.10.5-unique' } },
        { status: 422 },
      ),
    ),
  );
  const { user, dialog, name, save } = await openForm();
  await user.type(name, 'quba bağı');
  await user.click(save);
  expect(await within(dialog).findByText(t('shell.farmCreate.duplicate'))).toBeInTheDocument();
  expect(name).toHaveValue('quba bağı');
});

test('N-11b, B-17 (Q451 b, Q435 a; gate BG2 G-1): a look-alike («Quba Bagi») gets the amber note and is created', async () => {
  const { user, dialog, name, save } = await openForm();
  await user.type(name, 'Quba Bagi');
  expect(
    within(dialog).getByText(t('registry.catalog.similarName', { names: '«Quba Bağı»' })),
  ).toBeInTheDocument();
  await user.click(save);
  expect(await screen.findByText(t('shell.farmCreate.saved'))).toBeInTheDocument();
});

test('N-11c, B-18: the same name under the backend key («QUBA BAĞI») refused; no look-alike note', async () => {
  server.use(
    http.post(`${env.apiBaseUrl}/v1/farms`, () =>
      HttpResponse.json(
        { error: { code: 'VALIDATION', message: 'used', rule: '3.10.5-unique' } },
        { status: 422 },
      ),
    ),
  );
  const { user, dialog, name, save } = await openForm();
  await user.type(name, 'QUBA BAĞI');
  expect(within(dialog).queryByRole('status')).not.toBeInTheDocument();
  await user.click(save);
  expect(await within(dialog).findByText(t('shell.farmCreate.duplicate'))).toBeInTheDocument();
});

test('N-12 (Q425 a): the 422 `R-51` limit shows the limit text in the form; the form keeps its values', async () => {
  server.use(
    http.post(`${env.apiBaseUrl}/v1/farms`, () =>
      HttpResponse.json(
        { error: { code: 'VALIDATION', message: 'Farm limit reached', rule: 'R-51' } },
        { status: 422 },
      ),
    ),
  );
  const { user, dialog, name, save } = await openForm();
  await user.type(name, 'AU Limit Bağı');
  await user.click(save);
  expect(await within(dialog).findByText(t('shell.farmCreate.limit'))).toBeInTheDocument();
  expect(name).toHaveValue('AU Limit Bağı');
});

test('N-12 mock: the organisation limit is reached by the second new orchard', async () => {
  const first = await openForm();
  await first.user.type(first.name, 'AU Bir');
  await first.user.click(first.save);
  await screen.findByText(t('shell.farmCreate.saved'));
  await first.user.click(
    await screen.findByRole('button', { name: `${t('shell.farmSwitcher')}: AU Bir` }),
  );
  await first.user.click(createItem(await screen.findByRole('menu'))!);
  const dialog = await screen.findByRole('dialog', { name: t('shell.farmCreate.title') });
  await first.user.type(
    within(dialog).getByLabelText(t('shell.farmCreate.name'), { exact: false }),
    'AU İki',
  );
  await first.user.click(within(dialog).getByRole('button', { name: t('shell.farmCreate.save') }));
  expect(await within(dialog).findByText(t('shell.farmCreate.limit'))).toBeInTheDocument();
});

test('B-15: a failed save says so; the form stays with its values', async () => {
  server.use(
    http.post(`${env.apiBaseUrl}/v1/farms`, () =>
      HttpResponse.json({ error: { code: 'INTERNAL', message: 'down' } }, { status: 500 }),
    ),
  );
  const { user, dialog, name, save } = await openForm();
  await user.type(name, 'AU Xəta Bağı');
  await user.click(save);
  expect(await screen.findByText(t('common.errors.generic'))).toBeInTheDocument();
  expect(dialog).toBeInTheDocument();
  expect(name).toHaveValue('AU Xəta Bağı');
});
