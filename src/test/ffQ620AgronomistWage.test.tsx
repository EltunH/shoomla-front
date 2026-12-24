// Owner Q620 b (MORNING_QUESTIONS.md Q620, docs/questions/open-2026-11-23.md Q620; FINAL OD-X-2): the Agronomist's
// day-wage figures follow his «Pul məbləğlərini görür» toggle, not his role (docs/inventory/drafts/ff-frontend-fixes.md
// Q620). Default off (Q608 a), so he sees them only when the Sahib turns the toggle on.
import { screen, within } from '@testing-library/react';
import i18n from 'i18next';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const AQRONOM = 'aqronom@shoomla.az';
type Json = { data?: unknown; error?: { code: string } };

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
  return { status: response.status, ...((text ? JSON.parse(text) : {}) as Json) };
}

/** The Sahib turns the Aqronom's money toggle on Quba Bağı (the RE1 role editor API). */
async function moneyToggle(on: boolean) {
  const { data } = await send('sahib@shoomla.az', 'GET', '/roles?farmId=f1');
  const row = (data as { role: string; updatedAt: string }[]).find(
    (item) => item.role === 'AGRONOMIST',
  )!;
  const result = await send(
    'sahib@shoomla.az',
    'PUT',
    '/roles/AGRONOMIST/modules/finance/toggles/SEE_MONEY',
    {
      farmId: 'f1',
      on,
      updatedAt: row.updatedAt,
    },
  );
  expect(result.status).toBe(200);
}

async function openJournal() {
  signInAs(AQRONOM);
  const app = renderApp(MODULE_PATHS.fieldWork);
  await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
  const clear = screen.queryByRole('button', { name: t('common.actions.clear') });
  if (clear) await app.user.click(clear);
  await screen.findByText('Sİ-001');
  return app;
}

test('Q620 b: with the toggle on the Aqronom sees the day wage, as the Operator does', async () => {
  await moneyToggle(true);
  await openJournal();
  const row = within(screen.getByText('Sİ-010').closest('tr')!);
  expect(await row.findByText(/^67,50\s₼$/)).toBeInTheDocument();
});

test('Q620 b: the work line detail answers the Aqronom the wage keys only with the toggle on', async () => {
  const wageOf = async () =>
    (await send(AQRONOM, 'GET', '/work-entries/we-2?farmId=f1')).data as {
      wageShare: number | null;
      wageTotal: number | null;
    };
  // The backend leaves the money keys out.
  const hidden = await wageOf();
  expect(hidden).not.toHaveProperty('wageShare');
  expect(hidden).not.toHaveProperty('wageTotal');
  await moneyToggle(true);
  expect(await wageOf()).toMatchObject({
    wageShare: expect.any(Number) as number,
    wageTotal: expect.any(Number) as number,
  });
});
