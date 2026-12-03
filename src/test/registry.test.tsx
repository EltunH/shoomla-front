import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { createSessionBridge } from '@/features/auth';
import { usePartyPickerQuery } from '@/features/registry';
import { db } from '@/mocks/db';
import { configureApiAuth } from '@/shared/api';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { env } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { formatMoney } from '@/shared/lib/format';
import { cardLine, truncate } from '@/features/registry/partyFields';
import { renderApp, signInAs } from './renderApp';
import { holdRequests, recordRequests, slowDoubleClick } from './requests';
import { server } from './server';

const t = i18n.t.bind(i18n);
const customersPath = ROUTES.registryTab('customers');

// jsdom renders both the desktop table and the phone cards; assertions target the table.
const findTable = () => screen.findByRole('table');

test('lists the customers of the selected orchard', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(customersPath);
  const table = await findTable();
  expect(within(table).getByRole('button', { name: 'Bakı Marketləri ASC' })).toBeInTheDocument();
  // Şamaxı Bağı (f2) parties are not part of the first orchard's list.
  expect(within(table).queryByText('Gənclik Şərab MMC')).not.toBeInTheDocument();
});

test('creates a customer and shows it in the list', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(customersPath);
  await findTable();
  await user.click(screen.getByRole('button', { name: t('registry.form.newTitle.CUSTOMER') }));
  const dialog = await screen.findByRole('dialog');
  await user.type(
    within(dialog).getByLabelText(t('registry.form.name'), { exact: false }),
    'Yeni Müştəri MMC',
  );
  await user.click(within(dialog).getByRole('button', { name: t('common.actions.add') }));

  expect(
    await within(await findTable()).findByRole('button', { name: 'Yeni Müştəri MMC' }),
  ).toBeInTheDocument();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('a duplicate name from the backend selects the existing party (owner Q422 a, AU2)', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(customersPath);
  await findTable();
  await user.click(screen.getByRole('button', { name: t('registry.form.newTitle.CUSTOMER') }));
  const dialog = await screen.findByRole('dialog');
  // Case and dotted/dotless i differ, the backend still treats it as the same name.
  await user.type(
    within(dialog).getByLabelText(t('registry.form.name'), { exact: false }),
    'BAKI MARKETLƏRİ ASC',
  );
  await user.click(within(dialog).getByRole('button', { name: t('common.actions.add') }));

  expect(
    await screen.findByText(
      t('registry.form.duplicateSelected', {
        name: 'Bakı Marketləri ASC',
        type: t('registry.form.typeLower.CUSTOMER'),
      }),
    ),
  ).toBeInTheDocument();
});

test('a party with an open balance cannot be deleted', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(customersPath);
  await user.click(within(await findTable()).getByRole('button', { name: 'Bakı Marketləri ASC' }));
  const detail = await screen.findByRole('dialog');
  await user.click(within(detail).getByRole('button', { name: t('common.actions.delete') }));

  expect(
    await screen.findByText(
      (_, node) =>
        node?.tagName === 'P' &&
        node.textContent ===
          t('registry.delete.blocked', { amount: formatMoney(1_240_000) }).replace(
            /<\/?strong>/g,
            '',
          ),
    ),
  ).toBeInTheDocument();
  const confirm = within(await screen.findByRole('dialog')).getByRole('button', {
    name: t('common.actions.delete'),
  });
  expect(confirm).toBeDisabled();
});

test('deactivating a party is confirmed first (owner rule 2026-10-29)', async () => {
  const writes: string[] = [];
  const onRequest = ({ request }: { request: Request }) => {
    if (request.method !== 'GET') writes.push(request.method);
  };
  server.events.on('request:start', onRequest);
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(customersPath);
  const name = 'Bakı Marketləri ASC';
  const toggle = within(await findTable()).getByRole('switch', {
    name: t('registry.toggleActive', { name }),
  });
  expect(toggle).toBeChecked();
  writes.length = 0;
  await user.click(toggle);
  const confirm = await screen.findByRole('dialog', {
    name: t('registry.deactivate.title', { name }),
  });
  await user.click(within(confirm).getByRole('button', { name: t('common.actions.cancel') }));
  // Cancel writes nothing.
  expect(writes).toEqual([]);
  server.events.removeListener('request:start', onRequest);

  await user.click(toggle);
  await user.click(
    within(
      await screen.findByRole('dialog', { name: t('registry.deactivate.title', { name }) }),
    ).getByRole('button', { name: t('registry.deactivate.confirm') }),
  );
  expect(await screen.findByText(t('registry.toast.deactivated', { name }))).toBeInTheDocument();
});

test('a viewer sees the list without write buttons', async () => {
  signInAs('baxis@shoomla.az');
  renderApp(customersPath);
  await findTable();
  expect(screen.getByText(t('common.readOnlyRole'))).toBeInTheDocument();
  expect(
    screen.queryByRole('button', { name: t('registry.form.newTitle.CUSTOMER') }),
  ).not.toBeInTheDocument();
  expect(screen.queryByRole('switch')).not.toBeInTheDocument();
});

test('the accountant writes parties without the read-only banner (G-17)', async () => {
  signInAs('muhasib@shoomla.az');
  renderApp(customersPath);
  await findTable();
  expect(screen.queryByText(t('common.readOnlyRole'))).not.toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: t('registry.form.newTitle.CUSTOMER') }),
  ).toBeInTheDocument();
});

test('a name used by another party type in the same orchard is a duplicate too (owner rule Q9)', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(ROUTES.registryTab('suppliers'));
  await findTable();
  await user.click(screen.getByRole('button', { name: t('registry.form.newTitle.SUPPLIER') }));
  const dialog = await screen.findByRole('dialog');
  // «Aaf Meyvə MMC» exists as a customer; letter case is ignored (the backend key, Z-17 / Z-18).
  await user.type(
    within(dialog).getByLabelText(t('registry.form.name'), { exact: false }),
    'AAF MEYVƏ MMC',
  );
  await user.click(within(dialog).getByRole('button', { name: t('common.actions.add') }));

  // Another type's name: the clash text, the form stays open (owner Q422 a, AU2).
  expect(
    await screen.findByText(
      t('registry.form.clash', {
        name: 'Aaf Meyvə MMC',
        type: t('registry.form.typeLower.CUSTOMER'),
        typed: 'AAF MEYVƏ MMC',
        own: t('registry.form.typeLower.SUPPLIER'),
      }),
    ),
  ).toBeInTheDocument();
  expect(dialog).toBeInTheDocument();
});

// R1 (audit AR-04, AR-05, AR-06; maps wiki/prototype/Registry Logic.md «Sort», Registry Parties Logic.md §2-§3).
const rowNames = (table: HTMLElement) =>
  within(table)
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('button')[0]?.textContent);
const header = (table: HTMLElement, label: string) =>
  within(table).getByRole('columnheader', { name: new RegExp(`^${label}`) });

test('R1: a header sorts asc, desc, then off; one sort for the whole Registry (P:9755-9760, P:10054-10059)', async () => {
  signInAs('sahib@shoomla.az');
  const { user, router } = renderApp(customersPath);
  const table = await findTable();
  // The backend lists by name (openapi «Ordered by name»; owner Q507 a, BW8c1; the creation order is AN-7).
  const original = [
    'Aaf Meyvə MMC',
    'Araz Market ASC',
    'Bakı Marketləri ASC',
    'Fermer Kooperativi',
  ];
  expect(rowNames(table)).toEqual(original);
  const balance = header(table, t('registry.columns.balance'));
  // Gate R1 G-1: the whole cell is the target (P:2835, P:9759).
  expect(balance).toHaveClass('cursor-pointer', 'select-none');
  await user.click(within(balance).getByRole('button'));
  // «— hərəkət yoxdur» sorts as text before the numbers (P:10055-10059).
  expect(rowNames(table)).toEqual([
    'Araz Market ASC',
    'Fermer Kooperativi',
    'Aaf Meyvə MMC',
    'Bakı Marketləri ASC',
  ]);
  expect(balance).toHaveTextContent(`${t('registry.columns.balance')} ↑`);
  await user.click(within(balance).getByRole('button'));
  expect(rowNames(table)).toEqual([
    'Bakı Marketləri ASC',
    'Aaf Meyvə MMC',
    'Fermer Kooperativi',
    'Araz Market ASC',
  ]);
  expect(balance).toHaveTextContent(`${t('registry.columns.balance')} ↓`);
  await user.click(within(balance).getByRole('button'));
  expect(rowNames(table)).toEqual(original);
  expect(balance).toHaveTextContent(new RegExp(`^${t('registry.columns.balance')}$`));

  const name = within(header(table, t('registry.columns.name'))).getByRole('button');
  await user.click(name);
  await user.click(name);
  const byNameDesc = [
    'Fermer Kooperativi',
    'Bakı Marketləri ASC',
    'Araz Market ASC',
    'Aaf Meyvə MMC',
  ];
  expect(rowNames(table)).toEqual(byNameDesc);
  await router.navigate(ROUTES.registryTab('suppliers'));
  await screen.findByRole('button', { name: 'Yara Azerbaijan' });
  const suppliers = await screen.findByRole('columnheader', {
    name: new RegExp(`^${t('registry.columns.name')}`),
  });
  expect(suppliers).toHaveTextContent(new RegExp(`^${t('registry.columns.name')}$`));
  await router.navigate(customersPath);
  await screen.findByRole('button', { name: 'Araz Market ASC' });
  expect(rowNames(await findTable())).toEqual(byNameDesc);
});

test('R1: the balance links to Kassa › Alacaq / Verəcək by its sign, also from the detail (P:9783-9788, P:9842, P:4198)', async () => {
  signInAs('sahib@shoomla.az');
  const { user, router } = renderApp(customersPath);
  const table = await findTable();
  const link = within(table).getByRole('button', { name: /12\s400\s₼/ });
  expect(link).toHaveAttribute('title', 'Kassa & Balanslara keç — Alacaq');
  await user.click(link);
  expect(router.state.location.pathname).toBe('/finance');
  expect(router.state.location.search).toBe('?tab=cash&section=receivable');
  expect(
    await screen.findByRole('button', {
      name: new RegExp(`^${t('finance.balances.receivableExternal')}`),
      pressed: true,
    }),
  ).toBeInTheDocument();

  await router.navigate(customersPath);
  await user.click(await screen.findByRole('button', { name: 'Aaf Meyvə MMC' }));
  const dialog = await screen.findByRole('dialog', { name: 'Aaf Meyvə MMC' });
  const detailLink = within(dialog).getByRole('button', { name: /8\s200\s₼/ });
  // Gate R1 G-2: the detail link title is the plain «Kassa & Balanslara keç» (P:4198).
  expect(detailLink).toHaveAttribute('title', 'Kassa & Balanslara keç');
  await user.click(detailLink);
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(router.state.location.search).toBe('?tab=cash&section=receivable');
  // Gate R1 G-10: picking another section drops the link's section from the URL.
  await user.click(
    await screen.findByRole('button', {
      name: new RegExp(`^${t('finance.balances.payableExternal')}`),
    }),
  );
  expect(router.state.location.search).toBe('?tab=cash');

  // Gate R1 G-3: a party without movements says «— hərəkət yoxdur» in #334155 in the detail (P:4199).
  await router.navigate(customersPath);
  await user.click(await screen.findByRole('button', { name: 'Araz Market ASC' }));
  const araz = await screen.findByRole('dialog', { name: 'Araz Market ASC' });
  expect(within(araz).getByText(t('registry.balance.none'))).toHaveClass('text-ink-2');
});

test('R1 G-4, G-7: the 45 cut trims before «…»; a «—» value is not a card part (P:9792, P:10067)', () => {
  expect(truncate(`${'a'.repeat(44)} b`)).toBe(`${'a'.repeat(44)}…`);
  expect(cardLine(['Hüquqi', '—', null, 'Bakı'])).toBe('Hüquqi · Bakı');
});

test('R1: the phone card line joins every filled text cell (P:10067-10068)', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(customersPath);
  await findTable();
  const card = screen
    .getAllByRole('listitem')
    .find((item) => item.textContent.includes('Araz Market ASC'));
  if (!card) throw new Error('no card');
  expect(within(card).getByText('012 345 67 89 · Bakı · 1409876543 · sezon alıcısı')).toBeVisible();
});

test('R1 R2-1: the landowner picker lists by name, the Registry by creation (P:7676, P:9805)', async () => {
  const quba = db.parties.find((party) => party.id === 'pty-l-01')!;
  db.parties.push({ ...quba, id: 'pty-l-99', name: 'Abbas Yoxlama' });
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const client = new QueryClient();
  const { result } = renderHook(() => usePartyPickerQuery('f1', 'LANDOWNER'), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
  await waitFor(() => expect(result.current.data).toBeDefined());
  expect(result.current.data?.map((party) => party.name)).toEqual([
    'Abbas Yoxlama',
    'Quba Bələdiyyəsi',
  ]);
});

test('R1 R2-5: the name sort compares the shown (cut) text (P:10055-10059)', () => {
  expect(truncate(`${'Q'.repeat(45)}b`)).toBe(truncate(`${'Q'.repeat(45)}a`));
});

// S4 (owner rule 2026-11-09): a request button sends once on a double click on a busy machine and shows its spinner.
describe('S4 request buttons', () => {
  const openDetail = async (name: string) => {
    signInAs('sahib@shoomla.az');
    const rendered = renderApp(customersPath);
    await rendered.user.click(within(await findTable()).getByRole('button', { name }));
    return { ...rendered, detail: await screen.findByRole('dialog') };
  };

  test('RB-6 create: «Əlavə et» sends one POST, busy while it runs', async () => {
    const posts = recordRequests('POST', '/v1/parties');
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(customersPath);
    await findTable();
    await user.click(screen.getByRole('button', { name: t('registry.form.newTitle.CUSTOMER') }));
    const dialog = await screen.findByRole('dialog');
    await user.type(
      within(dialog).getByLabelText(t('registry.form.name'), { exact: false }),
      'İkiqat MMC',
    );
    const add = within(dialog).getByRole('button', { name: t('common.actions.add') });
    await slowDoubleClick(add);
    expect(add).toHaveAttribute('aria-busy', 'true');
    expect(
      await screen.findByText(t('registry.toast.created', { name: 'İkiqat MMC' })),
    ).toBeInTheDocument();
    expect(posts).toHaveLength(1);
    expect(db.parties.filter((party) => party.name === 'İkiqat MMC')).toHaveLength(1);
  });

  test('RB-6 edit: «Yadda saxla» sends one PATCH; the dialog cannot close while it runs', async () => {
    const patches = recordRequests('PATCH', '/v1/parties/');
    const { user, detail } = await openDetail('Fermer Kooperativi');
    await user.click(within(detail).getByRole('button', { name: t('common.actions.edit') }));
    const form = await screen.findByRole('dialog', { name: t('registry.form.editTitle.CUSTOMER') });
    const save = within(form).getByRole('button', { name: t('common.actions.save') });
    await slowDoubleClick(save);
    expect(save).toHaveAttribute('aria-busy', 'true');
    expect(within(form).getByRole('button', { name: t('common.actions.cancel') })).toBeDisabled();
    // Gate G-5: «Sil» would close the form mid-save.
    expect(within(form).getByRole('button', { name: t('common.actions.delete') })).toBeDisabled();
    expect(
      await screen.findByText(t('registry.toast.updated', { name: 'Fermer Kooperativi' })),
    ).toBeInTheDocument();
    expect(patches).toHaveLength(1);
  });

  test('G-10: a refused create sends once and leaves «Əlavə et» usable again', async () => {
    server.use(
      http.post(`${env.apiBaseUrl}/v1/parties`, () =>
        HttpResponse.json({ error: { code: 'INTERNAL', message: 'down' } }, { status: 500 }),
      ),
    );
    const posts = recordRequests('POST', '/v1/parties');
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(customersPath);
    await findTable();
    await user.click(screen.getByRole('button', { name: t('registry.form.newTitle.CUSTOMER') }));
    const dialog = await screen.findByRole('dialog');
    await user.type(
      within(dialog).getByLabelText(t('registry.form.name'), { exact: false }),
      'Xəta MMC',
    );
    const add = within(dialog).getByRole('button', { name: t('common.actions.add') });
    await slowDoubleClick(add);
    await waitFor(() => expect(add).toBeEnabled());
    expect(add).not.toHaveAttribute('aria-busy');
    expect(posts).toHaveLength(1);
  });

  test('RB-7: the delete confirm sends one DELETE', async () => {
    const deletes = recordRequests('DELETE', '/v1/parties/');
    // A party with no debt: Fermer Kooperativi holds the orchard's tara, which the backend refuses (BW8c1 C1-16).
    const { user, detail } = await openDetail('Araz Market ASC');
    await user.click(within(detail).getByRole('button', { name: t('common.actions.delete') }));
    const confirm = await screen.findByRole('dialog', { name: t('registry.delete.title') });
    const button = within(confirm).getByRole('button', { name: t('common.actions.delete') });
    await slowDoubleClick(button);
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(
      await screen.findByText(t('registry.toast.deleted', { name: 'Araz Market ASC' })),
    ).toBeInTheDocument();
    expect(deletes).toHaveLength(1);
  });

  test('RB-8: turning a party on sends one PATCH, busy meanwhile, usable again after', async () => {
    const patches = recordRequests('PATCH', '/v1/parties/');
    signInAs('sahib@shoomla.az');
    renderApp(customersPath);
    const name = 'Fermer Kooperativi';
    const toggle = within(await findTable()).getByRole('switch', {
      name: t('registry.toggleActive', { name }),
    });
    expect(toggle).not.toBeChecked();
    // The answer is held until the busy state is seen (it used to rely on the mock answering after act's flush, which
    // broke when the mock module graph changed in LG1).
    const release = holdRequests('patch', '/v1/parties/:id');
    await slowDoubleClick(toggle);
    expect(toggle).toHaveAttribute('aria-busy', 'true');
    release();
    expect(await screen.findByText(t('registry.toast.activated', { name }))).toBeInTheDocument();
    expect(patches).toHaveLength(1);
    await waitFor(() => expect(toggle).toBeEnabled());
    expect(toggle).not.toHaveAttribute('aria-busy');
  });

  test('RB-9: the deactivate confirm sends one PATCH', async () => {
    const patches = recordRequests('PATCH', '/v1/parties/');
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(customersPath);
    const name = 'Bakı Marketləri ASC';
    await user.click(
      within(await findTable()).getByRole('switch', { name: t('registry.toggleActive', { name }) }),
    );
    const confirm = await screen.findByRole('dialog', {
      name: t('registry.deactivate.title', { name }),
    });
    const button = within(confirm).getByRole('button', { name: t('registry.deactivate.confirm') });
    await slowDoubleClick(button);
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(await screen.findByText(t('registry.toast.deactivated', { name }))).toBeInTheDocument();
    expect(patches).toHaveLength(1);
  });
});
