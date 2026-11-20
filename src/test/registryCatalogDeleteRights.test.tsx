// Vault fix A1 (backend vault 3.10-registry.md:52-58, footnotes ¹ :67 and ³ :69): on the catalogue tabs only the Owner deletes; the
// Manager creates, edits and switches («Y D», Menecer S = YOX, owner 2026-09-24 §10); the Accountant writes no
// catalogue tab of RC1 .. RC6 («—»). Products and product categories follow the same rule (the vault table has no
// write row for them; footnote ¹ «Menecer S = YOX» and ³ «Digər kataloq tablarında Mühasib yazmır»).
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

const t = i18n.t.bind(i18n);
const deleteName = () => t('common.actions.delete');

async function send(email: string, method: string, path: string) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${env.apiBaseUrl}/v1${path}`, {
    method,
    headers: { Authorization: `Bearer ${issueSession(user.id).accessToken}` },
  });
  return response.status;
}

/** BW8b1: a per-farm catalogue DELETE carries `?farmId` (openapi, required); units and the categories route have none. */
const deleteQuery = (path: string) =>
  path === '/units' || path === '/product-categories' ? '' : '?farmId=f1';

const PATHS = [
  '/units',
  '/loss-reasons',
  '/products',
  '/product-categories',
  '/varieties',
  '/task-types',
  '/materials/catalog',
];

const rowOf = (table: HTMLElement, name: string) =>
  within(table)
    .getAllByRole('row')
    .find((tr) => within(tr).queryAllByRole('cell')[0]?.textContent === name) as HTMLElement;

async function openAsManager(segment: Parameters<typeof ROUTES.registryTab>[0], name: string) {
  signInAs('menecer@shoomla.az');
  const rendered = renderApp(ROUTES.registryTab(segment));
  const table = await screen.findByRole('table');
  await waitFor(() => expect(rowOf(table, name)).toBeTruthy());
  return { ...rendered, table };
}

describe('A1: the backend refuses a Manager delete', () => {
  test.each(PATHS)(
    'DELETE %s/:id and its delete-impact answer 403 to the Manager',
    async (path) => {
      expect(await send('menecer@shoomla.az', 'DELETE', `${path}/nope${deleteQuery(path)}`)).toBe(
        403,
      );
      expect(await send('menecer@shoomla.az', 'GET', `${path}/nope/delete-impact`)).toBe(403);
      // The Owner passes the role check (the row is unknown: 404).
      expect(await send('sahib@shoomla.az', 'DELETE', `${path}/nope${deleteQuery(path)}`)).toBe(
        404,
      );
    },
  );
});

describe('A1: the Manager sees no «Sil»', () => {
  test('units: the user row detail has «Redaktə et» only; the pencil modal has no «Sil»', async () => {
    const { user, table } = await openAsManager('units', 'test');
    await user.click(within(table).getByRole('button', { name: 'test' }));
    const detail = await screen.findByRole('dialog', { name: 'test' });
    expect(within(detail).getByRole('button', { name: t('common.actions.edit') })).toBeVisible();
    expect(within(detail).queryByRole('button', { name: deleteName() })).toBeNull();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await user.click(within(rowOf(table, 'test')).getByRole('button', { name: /Redaktə et/ }));
    const form = await screen.findByRole('dialog', { name: 'Redaktə — vahid' });
    expect(within(form).getByRole('button', { name: t('common.actions.save') })).toBeVisible();
    expect(within(form).queryByRole('button', { name: deleteName() })).toBeNull();
  });

  test.each([
    ['products', 'Fındıq', 'Redaktə — məhsul'],
    ['tasks', 'Kölgələmə toru', 'Redaktə — əməliyyat növü'],
    ['materials', 'Əlcək', 'Redaktə — material'],
  ] as const)(
    '%s: the pencil modal of «%s» saves but has no «Sil»',
    async (segment, name, title) => {
      const { user, table } = await openAsManager(segment, name);
      await user.click(within(rowOf(table, name)).getByRole('button', { name: /Redaktə et/ }));
      const form = await screen.findByRole('dialog', { name: title });
      expect(within(form).getByRole('button', { name: t('common.actions.save') })).toBeVisible();
      expect(within(form).queryByRole('button', { name: deleteName() })).toBeNull();
    },
  );

  test('product categories: a user chip keeps the pencil, loses the ×', async () => {
    await openAsManager('products', 'Fındıq');
    const name = 'Sirf test ucun';
    expect(
      screen.getByRole('button', {
        name: t('registry.catalog.products.chips.renameLabel', { name }),
      }),
    ).toBeVisible();
    expect(
      screen.queryByRole('button', {
        name: t('registry.catalog.products.chips.deleteLabel', { name }),
      }),
    ).toBeNull();
  });

  test('the Owner still has «Sil» on the same rows (units detail, product chip ×)', async () => {
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(ROUTES.registryTab('units'));
    const table = await screen.findByRole('table');
    await user.click(await within(table).findByRole('button', { name: 'test' }));
    const detail = await screen.findByRole('dialog', { name: 'test' });
    expect(within(detail).getByRole('button', { name: deleteName() })).toBeVisible();
  });
});
