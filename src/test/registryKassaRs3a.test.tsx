// S3 RS3a step 1 (inventory docs/inventory/drafts/registry-users-rs3a.md I-16 .. I-21, I-23): the «Kassa icazəsi» modal
// opened from the «İşçilər» list. Built on the «Tövsiyəm» line of owner Q327 a (a non-Sahib sees the summary as text)
// and Q328 b (taking a permission away is confirmed, granting is one click), the backend rule R-53
// (sources/wiki/Backend Handoff.md:302: permission = person × orchard × direction, default none, the Sahib always, only
// the Sahib changes it) and the owner's request-button rule (one request at a time).
import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { kassaSummary } from '@/features/registry/kassaText';
import { EMPLOYEES } from '@/mocks/fieldWork';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests, slowDoubleClick } from './requests';
import { server } from './server';

const v1 = `${env.apiBaseUrl}/v1`;
const HINT = 'Kassa icazəsi — kim pul verə / qəbul edə bilər';

async function send(email: string, method: string, path: string, body?: unknown) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${v1}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${issueSession(user.id).accessToken}`,
      'Content-Type': 'application/json',
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await response.text();
  const json = text
    ? (JSON.parse(text) as { data?: unknown; error?: { code: string; rule?: string } })
    : {};
  return { status: response.status, data: json.data, error: json.error };
}

const cellsOf = (row: HTMLElement) =>
  within(row)
    .queryAllByRole('cell', { hidden: true })
    .map((cell) => cell.textContent.trim());
/** `hidden`: the list stays readable behind an open modal (aria-hidden). */
const rowOf = (table: HTMLElement, name: string) =>
  within(table)
    .getAllByRole('row', { hidden: true })
    .find((tr) => cellsOf(tr)[0] === name) as HTMLElement;

async function openStaff(email = 'sahib@shoomla.az') {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(email);
  const rendered = renderApp(ROUTES.registryTab('staff'));
  const table = await screen.findByRole('table');
  await waitFor(() => expect(rowOf(table, 'Rauf Hüseynov')).toBeTruthy());
  return { ...rendered, table };
}

async function openKassa(name = 'Rauf Hüseynov') {
  const opened = await openStaff();
  await opened.user.click(within(rowOf(opened.table, name)).getByRole('button', { name: HINT }));
  const dialog = await screen.findByRole('dialog', { name: 'Kassa icazəsi' });
  return { ...opened, dialog };
}

describe('RS3a kassa cell on the staff list (I-16, I-17)', () => {
  test('Sahib: the summary is a button with the prototype title; the text follows the flags', async () => {
    const { table } = await openStaff();
    const button = within(rowOf(table, 'Elşən Quliyev')).getByRole('button', { name: HINT });
    expect(button.textContent).toBe('verir, qəbul edir');
    expect(button.getAttribute('title')).toBe(HINT);
    expect(
      within(rowOf(table, 'Rauf Hüseynov')).getByRole('button', { name: HINT }).textContent,
    ).toBe('verir');
    expect(
      within(rowOf(table, 'Elnur Məmmədov')).getByRole('button', { name: HINT }).textContent,
    ).toBe('İcazə yoxdur');
  });

  test.each(['muhasib@shoomla.az', 'menecer@shoomla.az'])(
    'Q327 a: %s sees the summary as text, no button',
    async (email) => {
      const { table } = await openStaff(email);
      expect(cellsOf(rowOf(table, 'Rauf Hüseynov'))[5]).toBe('verir');
      expect(within(table).queryAllByRole('button', { name: HINT })).toHaveLength(0);
    },
  );
});

describe('RS3a kassa on the phone card (P:10067-10068)', () => {
  test('the summary sits at the card’s top end, not on the line, and opens the modal', async () => {
    const { user } = await openStaff();
    const cards = screen.getByRole('list', { name: 'Siyahının qeydləri' });
    const card = within(cards)
      .getAllByRole('listitem')
      .find((item) => item.textContent.startsWith('Rauf Hüseynov')) as HTMLElement;
    const button = within(card).getByRole('button', { name: HINT });
    expect(button.textContent).toBe('verir');
    expect(within(card).getAllByText(/verir/)).toHaveLength(1);
    await user.click(button);
    expect(await screen.findByRole('dialog', { name: 'Kassa icazəsi' })).toBeTruthy();
  });
});

describe('RS3a kassa modal (I-18, I-19, I-21)', () => {
  test('staff person: name, lead text, one box of the own orchard, the staff note, no lock box', async () => {
    const { dialog } = await openKassa();
    expect(within(dialog).getByText('Rauf Hüseynov')).toBeTruthy();
    expect(
      within(dialog).getByText(
        'İcazəsi olan şəxs pul verən və ya qəbul edən kimi seçilə bilər. İcazəsi olmayan həmin siyahılarda görünmür. Köhnə qeydlərə təsir etmir.',
      ),
    ).toBeTruthy();
    const box = within(dialog).getByRole('group', { name: 'Quba Bağı' });
    expect(
      within(box).getByRole('switch', { name: 'Pul verir' }).getAttribute('aria-checked'),
    ).toBe('true');
    expect(
      within(box).getByRole('switch', { name: 'Pul qəbul edir' }).getAttribute('aria-checked'),
    ).toBe('false');
    expect(within(dialog).getAllByRole('group')).toHaveLength(1);
    expect(
      within(dialog).getByText(
        'Bu şəxs işçidir (sistem istifadəçisi deyil) — bağlararası köçürmədə pul göndərən kimi seçilmir.',
      ),
    ).toBeTruthy();
    expect(within(dialog).queryByText('Dövr kilidini idarə edir')).toBeNull();
  });

  test('«Bağla» closes', async () => {
    const { dialog, user } = await openKassa();
    await user.click(within(dialog).getByRole('button', { name: 'Bağla' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Kassa icazəsi' })).toBeNull());
  });
});

describe('RS3a kassa toggles (I-20, Q328 b)', () => {
  test('granting is one click: one PUT, the prototype toast, the switch and the list summary follow', async () => {
    const { dialog, user, table } = await openKassa();
    const puts = recordRequests('PUT', '/v1/cash-permissions');
    await user.click(within(dialog).getByRole('switch', { name: 'Pul qəbul edir' }));
    expect(
      await screen.findByText('Rauf Hüseynov — Quba Bağı: pul qəbulu icazəsi verildi'),
    ).toBeTruthy();
    expect(puts).toHaveLength(1);
    await waitFor(() =>
      expect(
        within(dialog).getByRole('switch', { name: 'Pul qəbul edir' }).getAttribute('aria-checked'),
      ).toBe('true'),
    );
    expect(EMPLOYEES.find((item) => item.id === 'emp-f1-2')?.canReceive).toBe(true);
    await waitFor(() =>
      expect(cellsOf(rowOf(table, 'Rauf Hüseynov'))[5]).toBe('verir, qəbul edir'),
    );
  });

  test('taking away asks first; «Ləğv et» sends nothing; the confirm writes, toasts «alındı»', async () => {
    const { dialog, user, table } = await openKassa();
    const puts = recordRequests('PUT', '/v1/cash-permissions');
    await user.click(within(dialog).getByRole('switch', { name: 'Pul verir' }));
    const ask = await screen.findByRole('dialog', {
      name: 'Rauf Hüseynov — Quba Bağı: pul vermə icazəsi alınsın?',
    });
    await user.click(within(ask).getByRole('button', { name: 'Ləğv et' }));
    expect(puts).toHaveLength(0);
    expect(EMPLOYEES.find((item) => item.id === 'emp-f1-2')?.canPayOut).toBe(true);
    await user.click(within(dialog).getByRole('switch', { name: 'Pul verir' }));
    const again = await screen.findByRole('dialog', {
      name: 'Rauf Hüseynov — Quba Bağı: pul vermə icazəsi alınsın?',
    });
    await user.click(within(again).getByRole('button', { name: 'İcazəni al' }));
    expect(
      await screen.findByText('Rauf Hüseynov — Quba Bağı: pul vermə icazəsi alındı'),
    ).toBeTruthy();
    expect(puts).toHaveLength(1);
    expect(EMPLOYEES.find((item) => item.id === 'emp-f1-2')?.canPayOut).toBe(false);
    await waitFor(() => expect(cellsOf(rowOf(table, 'Rauf Hüseynov'))[5]).toBe('İcazə yoxdur'));
  });

  test('a double click on a grant sends one request (request-button rule)', async () => {
    const { dialog } = await openKassa('Elnur Məmmədov');
    const puts = recordRequests('PUT', '/v1/cash-permissions');
    await slowDoubleClick(within(dialog).getByRole('switch', { name: 'Pul verir' }));
    await screen.findByText('Elnur Məmmədov — Quba Bağı: pul vermə icazəsi verildi');
    expect(puts).toHaveLength(1);
  });

  test('a failed request: error toast, the switch stays and is usable again', async () => {
    const { dialog, user } = await openKassa('Elnur Məmmədov');
    server.use(
      http.put(`${v1}/cash-permissions`, () =>
        HttpResponse.json(
          { error: { code: 'UNAVAILABLE', message: 'down', requestId: 'x' } },
          { status: 503 },
        ),
      ),
    );
    const toggle = within(dialog).getByRole('switch', { name: 'Pul verir' });
    await user.click(toggle);
    await waitFor(() => expect(toggle.hasAttribute('disabled')).toBe(false));
    expect(toggle.getAttribute('aria-checked')).toBe('false');
    expect(screen.queryByText(/pul vermə icazəsi verildi/)).toBeNull();
    expect(EMPLOYEES.find((item) => item.id === 'emp-f1-3')?.canPayOut).toBe(false);
  });
});

describe('RS3a kassa mock rules (R-53, AN-259)', () => {
  test('only the Sahib changes it; the orchard must be the person’s; unknown person 404', async () => {
    const body = {
      personType: 'EMPLOYEE',
      personId: 'emp-f1-2',
      farmId: 'f1',
      direction: 'IN',
      allowed: true,
    };
    expect((await send('muhasib@shoomla.az', 'PUT', '/cash-permissions', body)).status).toBe(403);
    expect((await send('menecer@shoomla.az', 'PUT', '/cash-permissions', body)).status).toBe(403);
    const wrongFarm = await send('sahib@shoomla.az', 'PUT', '/cash-permissions', {
      ...body,
      farmId: 'f2',
    });
    expect([wrongFarm.status, wrongFarm.error?.rule]).toEqual([422, 'R-53-farm']);
    expect(
      (await send('sahib@shoomla.az', 'PUT', '/cash-permissions', { ...body, personId: 'x' }))
        .status,
    ).toBe(404);
    const done = await send('sahib@shoomla.az', 'PUT', '/cash-permissions', body);
    expect(done.status).toBe(200);
    expect(done.data).toEqual({
      personType: 'EMPLOYEE',
      personId: 'emp-f1-2',
      farmId: 'f1',
      canPayOut: true,
      canReceive: true,
    });
  });

  test('I-23: a revoked payer leaves the payer list of that orchard (pickers read canPayOut)', async () => {
    await send('sahib@shoomla.az', 'PUT', '/cash-permissions', {
      personType: 'EMPLOYEE',
      personId: 'emp-f1-2',
      farmId: 'f1',
      direction: 'OUT',
      allowed: false,
    });
    // The employee row names the grant `cashPay` (openapi `EmployeeResponseDTO`, BW8c3); the pickers read it.
    const list = (await send('sahib@shoomla.az', 'GET', '/employees?farmId=f1')).data as {
      id: string;
      cashPay: boolean;
    }[];
    expect(list.filter((row) => row.cashPay).map((row) => row.id)).toEqual(['emp-f1-1']);
  });
});

describe('RS3a kassa summary text (P:9596-9602)', () => {
  const t = i18n.t.bind(i18n);
  const quba = { farmId: 'f1', farmName: 'Quba Bağı', canPayOut: true, canReceive: false };
  const samaxi = { farmId: 'f2', farmName: 'Şamaxı Bağı', canPayOut: true, canReceive: true };
  test('one orchard without a prefix; more than one with «{farm without Bağı}:»; lock; owner; none', () => {
    expect(kassaSummary({ farms: [quba] }, t)).toBe('verir');
    expect(kassaSummary({ farms: [quba, samaxi] }, t)).toBe(
      'Quba: verir · Şamaxı: verir, qəbul edir',
    );
    expect(
      kassaSummary(
        {
          farms: [
            { ...quba, canPayOut: false },
            { ...samaxi, canPayOut: false },
          ],
        },
        t,
      ),
    ).toBe('Şamaxı: qəbul edir');
    expect(kassaSummary({ farms: [{ ...quba, canPayOut: false }], lockManager: true }, t)).toBe(
      'dövr kilidi',
    );
    expect(kassaSummary({ farms: [quba], lockManager: true }, t)).toBe('verir · dövr kilidi');
    expect(kassaSummary({ farms: [{ ...quba, canPayOut: false }] }, t)).toBe('İcazə yoxdur');
    expect(kassaSummary({ farms: [], isOwner: true }, t)).toBe('Sahib — hər yerdə');
  });
});
