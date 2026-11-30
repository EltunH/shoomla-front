// Phase OA slice OA9 (owner Q496 re-decided a, 2026-11-30; docs/inventory/drafts/oa-small-slices.md «OA9», rows S9-1 ..
// S9-13): «dəst» is a ninth system unit (`systemKey: SET`, short «dəst»), read-only like the other system rows, named
// by its key in az and en (owner Q449 a); the mock seeds it as the backend will (BR-74).
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { db } from '@/mocks/db';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;

const cellsOf = (tr: HTMLElement) =>
  within(tr)
    .getAllByRole('cell')
    .map((cell) => cell.textContent);
const rowOf = (table: HTMLElement, name: string) =>
  within(table)
    .getAllByRole('row')
    .find((tr) => within(tr).queryAllByRole('cell')[0]?.textContent === name);
const firstCells = (table: HTMLElement) =>
  within(table)
    .getAllByRole('row')
    .slice(1)
    .map((tr) => within(tr).getAllByRole('cell')[0]?.textContent);

async function openUnits(email = 'sahib@shoomla.az') {
  signInAs(email);
  const rendered = renderApp(ROUTES.registryTab('units'));
  const table = await screen.findByRole('table');
  await within(table).findByRole('button', { name: 'test' });
  return { ...rendered, table };
}

async function send(method: string, path: string, body?: unknown) {
  const user = USERS.find((item) => item.email === 'sahib@shoomla.az')!;
  const response = await fetch(`${v1}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${issueSession(user.id).accessToken}`,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await response.text();
  return {
    status: response.status,
    ...((text ? JSON.parse(text) : {}) as {
      data?: Record<string, unknown>[];
      error?: { rule?: string };
    }),
  };
}

describe('OA9: «dəst» is a system unit (Q496 a)', () => {
  test('S9-1: the units tab reads «dəst · — · dəst» after «Manat», before the user rows', async () => {
    const { table } = await openUnits();
    expect(cellsOf(rowOf(table, 'dəst')!).slice(0, 3)).toEqual(['dəst', '—', 'dəst']);
    const names = firstCells(table);
    expect(names.indexOf('dəst')).toBe(names.indexOf('Manat') + 1);
    expect(names.indexOf('dəst')).toBeLessThan(names.indexOf('test'));
  });

  test('S9-2, S9-3: the row has no switch and no pencil; its detail has no delete, the base hint shows', async () => {
    const { user, table } = await openUnits();
    const row = rowOf(table, 'dəst')!;
    expect(within(row).queryByRole('switch')).toBeNull();
    expect(within(row).queryByRole('button', { name: /Redaktə et/ })).toBeNull();
    await user.click(within(row).getByRole('button', { name: 'dəst' }));
    const detail = await screen.findByRole('dialog', { name: 'dəst' });
    expect(within(detail).queryByRole('button', { name: t('common.actions.delete') })).toBeNull();
    expect(within(detail).getByText(t('registry.catalog.baseHint.units'))).toBeInTheDocument();
  });

  test('S9-4: en, the row reads «Set · — · set»', async () => {
    await i18n.changeLanguage('en');
    try {
      const { table } = await openUnits();
      await waitFor(() => expect(rowOf(table, 'Set')).toBeDefined());
      expect(cellsOf(rowOf(table, 'Set')!).slice(0, 3)).toEqual(['Set', '—', 'set']);
    } finally {
      await i18n.changeLanguage('az');
    }
  });

  test('S9-5: the material form unit picker lists the system «dəst» once by its short; en «set»', async () => {
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(ROUTES.registryTab('materials'));
    await screen.findByRole('table');
    await user.click(screen.getByRole('button', { name: 'Yeni material' }));
    const dialog = await screen.findByRole('dialog', { name: 'Yeni material' });
    const unit = within(dialog).getByLabelText<HTMLSelectElement>(/^Vahid/);
    const optionsOf = () => [...unit.options].map((option) => [option.text, option.value]);
    await waitFor(() => expect(optionsOf().map(([text]) => text)).toContain('dəst'));
    expect(optionsOf().filter(([text]) => text === 'dəst')).toEqual([['dəst', 'unit-set']]);
    await i18n.changeLanguage('en');
    try {
      await waitFor(() => expect(optionsOf()).toContainEqual(['set', 'unit-set']));
      expect(optionsOf().map(([text]) => text)).not.toContain('dəst');
    } finally {
      await i18n.changeLanguage('az');
    }
  });
});

describe('OA9: the mock seeds the ninth system unit (S9-6, S9-7)', () => {
  test('GET /v1/units has the SET system row and no user «dəst»', async () => {
    const { data } = await send('GET', '/units?limit=100');
    expect(data!.find((row) => row.systemKey === 'SET')).toMatchObject({
      id: 'unit-set',
      name: 'dəst',
      shortName: 'dəst',
      active: true,
    });
    expect(data!.filter((row) => row.systemKey === null && row.name === 'dəst')).toEqual([]);
  });

  test('the SET row refuses a rename and a delete like every system unit', async () => {
    const set = db.units.find((unit) => unit.id === 'unit-set')!;
    const renamed = await send('PATCH', '/units/unit-set', {
      updatedAt: set.updatedAt,
      name: 'Dəst',
    });
    expect([renamed.status, renamed.error?.rule]).toEqual([422, '3.10.5-system']);
    const deleted = await send('DELETE', '/units/unit-set');
    expect(deleted.status).toBe(422);
    expect(db.units.some((unit) => unit.id === 'unit-set')).toBe(true);
  });
});
