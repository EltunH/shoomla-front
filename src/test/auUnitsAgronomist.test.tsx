// Fix slice AU-units (docs/inventory/drafts/au-pregate-readers.md «AU-units», rows U-1 .. U-5): the Agronomist's
// «Sahə işləri» joins the task types' units from `GET /v1/units` (BW8b4) and got 403. The backend gives the Agronomist
// no catalogue read today (BE rbac-matrix.ts `cells(CATALOGUES, NONE)`, listed in RBAC_PENDING as the form-select gap
// for task types, worker categories, units, varieties, products, materials); BR-14 (owner Z-24) asks it to open the
// catalogue reads the field-work view needs, and the mock already serves the Agronomist the task types, worker
// categories, varieties and products as BR-14 extras. The units were the one read left out (owner Q573 a).
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;

/** Every mocked answer status to a GET of this path. */
function answersTo(path: RegExp) {
  const seen: number[] = [];
  const on = ({ request, response }: { request: Request; response: Response }) => {
    if (request.method === 'GET' && path.test(new URL(request.url).pathname))
      seen.push(response.status);
  };
  server.events.on('response:mocked', on);
  onTestFinished(() => {
    server.events.removeListener('response:mocked', on);
  });
  return seen;
}

async function status(email: string, method: string, path: string, body?: unknown) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${v1}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${issueSession(user.id).accessToken}`,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return response.status;
}

/** The «Axşam: fakt» cell of every journal row, by its document number. */
async function factsOf(email: string) {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(email);
  renderApp(MODULE_PATHS.fieldWork);
  await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
  const table = await screen.findByRole('table');
  await waitFor(() => expect(within(table).getAllByRole('row').length).toBeGreaterThan(2));
  const headers = within(table)
    .getAllByRole('columnheader')
    .map((cell) => cell.textContent.trim());
  const at = headers.indexOf(t('fieldWork.journal.columns.fact'));
  const facts = new Map<string, string>();
  for (const row of within(table).getAllByRole('row').slice(1)) {
    const cells = within(row).queryAllByRole('cell');
    const docNo = cells[0]?.textContent.match(/Sİ-\d+/)?.[0];
    if (docNo && cells[at]) facts.set(docNo, cells[at].textContent.trim());
  }
  return { facts, headers, at };
}

describe('AU-units the Agronomist reads the units', () => {
  test('U-1: Sahə işləri reads /v1/units with 200; the FAKT units are the Owner’s', async () => {
    const owner = await factsOf('sahib@shoomla.az');
    expect(owner.at).toBeGreaterThan(-1);
    cleanup();
    const units = answersTo(/\/v1\/units$/);
    const agronomist = await factsOf('aqronom@shoomla.az');
    await waitFor(() => expect(units.length).toBeGreaterThan(0));
    expect(units.every((code) => code === 200)).toBe(true);
    expect(agronomist.facts.size).toBeGreaterThan(0);
    // The FAKT cell names the task's unit (P:15240): the same text the Owner sees, never «—» for a known unit.
    for (const [docNo, fact] of agronomist.facts)
      expect([docNo, fact]).toEqual([docNo, owner.facts.get(docNo)]);
  });

  test('U-2: the mock lets the Agronomist read units, not write them', async () => {
    expect(await status('aqronom@shoomla.az', 'GET', '/units?page=1&limit=100')).toBe(200);
    expect(
      await status('aqronom@shoomla.az', 'POST', '/units', {
        clientUuid: crypto.randomUUID(),
        name: 'Qutu',
        shortName: 'qt',
      }),
    ).toBe(403);
  });

  test.each([
    'sahib@shoomla.az',
    'menecer@shoomla.az',
    'muhasib@shoomla.az',
    'operator@shoomla.az',
    'baxis@shoomla.az',
  ])('U-3: %s still reads units (200)', async (email) => {
    expect(await status(email, 'GET', '/units?page=1&limit=100')).toBe(200);
  });

  test('U-4: a backend that refuses (403) keeps the journal; a unit it cannot join shows «—»', async () => {
    server.use(
      http.get(`${v1}/units`, () =>
        HttpResponse.json(
          { error: { code: 'FORBIDDEN_SCOPE', message: 'no', requestId: 'x' } },
          { status: 403 },
        ),
      ),
    );
    const { facts } = await factsOf('aqronom@shoomla.az');
    expect(facts.size).toBeGreaterThan(0);
    expect([...facts.values()].some((fact) => fact.includes('—'))).toBe(true);
  });

  test('U-5: the Agronomist plans and completes nothing (no plan drawer, no «Tamamla»)', async () => {
    await factsOf('aqronom@shoomla.az');
    expect(screen.queryByRole('button', { name: t('fieldWork.journal.complete') })).toBeNull();
    expect(screen.queryByRole('button', { name: t('fieldWork.add') })).toBeNull();
  });
});
