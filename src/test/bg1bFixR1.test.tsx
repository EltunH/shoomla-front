// Group gate BG1b round 1 fixes (report docs/inventory/gates/bg1b-registry-people.md) and BG2 G-7 / G-8
// (docs/inventory/gates/bg2-auth-shell-settings.md). One describe per finding; each test was seen red on the code
// before its fix.
import { fireEvent, screen, waitFor } from '@testing-library/react';
import i18n from 'i18next';
import { delay, http } from 'msw';
import { onTestFinished } from 'vitest';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { FARM_SETTINGS, FARMS, USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;

/** The mock backend called straight, as the given user. */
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

/** Şamaxı Bağı (f2) archived for one test (no seed farm is archived; owner decision 6a). */
function archiveShamaxi() {
  const farm = FARMS.find((item) => item.id === 'f2')!;
  farm.status = 'ARCHIVED';
  onTestFinished(() => {
    farm.status = 'ACTIVE';
  });
}

async function openSettings(email: string, farm: string) {
  useFarmScopeStore.setState({ selection: farm });
  signInAs(email);
  renderApp('/registry/config');
  await screen.findByRole('heading', { name: 'Bağ & Torpaq defaultları' });
}

describe('G-36: two settings saved one after the other', () => {
  test('the second PATCH carries the token of the first answer, not the one read before it', async () => {
    const bodies: Record<string, unknown>[] = [];
    server.use(
      // The first answer takes a moment: the second row is left before it lands (the gate's «typed and left at once»).
      http.patch(`${v1}/farm-settings`, async ({ request }) => {
        bodies.push((await request.clone().json()) as Record<string, unknown>);
        if (bodies.length === 1) await delay(300);
        return undefined;
      }),
    );
    await openSettings('sahib@shoomla.az', 'f1');
    const lease = screen.getByRole('textbox', { name: 'İcarə bitmə xəbərdarlığı (gün)' });
    fireEvent.change(lease, { target: { value: '100' } });
    fireEvent.blur(lease);
    const tara = screen.getByRole('textbox', { name: 'Kənar tara xəbərdarlığı (gün)' });
    fireEvent.change(tara, { target: { value: '25' } });
    fireEvent.blur(tara);
    await waitFor(() => expect(bodies).toHaveLength(2));
    await waitFor(() => expect(FARM_SETTINGS.f1?.taraWarnDays).toBe(25));
    expect(bodies[1]?.updatedAt).not.toBe(bodies[0]?.updatedAt);
    expect(screen.queryByText(/Qeyd başqa istifadəçi tərəfindən dəyişdirilib/)).toBeNull();
  });
});

describe('G-37 / BG2 G-8: the settings read-only callout', () => {
  test('no promise that the Sahib can open the settings (Q578 a)', async () => {
    await openSettings('muhasib@shoomla.az', 'f1');
    const text = t('registry.settings.readOnly');
    expect(screen.getByText(text)).toBeTruthy();
    expect(text).not.toMatch(/aça bilər/);
    expect(i18n.getFixedT('en')('registry.settings.readOnly')).not.toMatch(/open them/);
  });

  test('BG2 G-8: on an archived farm the Sahib sees the farm notice, not the role callout', async () => {
    archiveShamaxi();
    await openSettings('sahib@shoomla.az', 'f2');
    expect(await screen.findByText(t('shell.archivedFarmNotice'))).toBeTruthy();
    expect(screen.queryByText(t('registry.settings.readOnly'))).toBeNull();
  });
});

describe('G-41 / BG2 G-7: the salary start month on an archived farm', () => {
  test('the Sahib gets no month input and no «Təsdiqlə…» there; the row says why', async () => {
    archiveShamaxi();
    expect(FARM_SETTINGS.f2?.salaryStart).toBeNull();
    await openSettings('sahib@shoomla.az', 'f2');
    expect(screen.queryByLabelText('Maaş uçotunun başlanğıc ayı')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Təsdiqlə…' })).toBeNull();
    expect(screen.getByText(t('registry.settings.salaryStart.archived'))).toBeTruthy();
  });

  test('an active farm keeps the input for the Sahib', async () => {
    await openSettings('sahib@shoomla.az', 'f2');
    expect(screen.getByLabelText('Maaş uçotunun başlanğıc ayı')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Təsdiqlə…' })).toBeTruthy();
  });

  test('the mock refuses every farm-settings write but the lock there: 422 F09-1', async () => {
    archiveShamaxi();
    const month = new Date().toISOString().slice(0, 7);
    const salary = await send('sahib@shoomla.az', 'PUT', '/farm-settings/salary-start', {
      farmId: 'f2',
      month,
    });
    const token = FARM_SETTINGS.f2!.updatedAt;
    const patch = await send('sahib@shoomla.az', 'PATCH', '/farm-settings', {
      farmId: 'f2',
      updatedAt: token,
      leaseWarnDays: 99,
    });
    const investment = await send('sahib@shoomla.az', 'PUT', '/farm-settings/initial-investment', {
      farmId: 'f2',
      updatedAt: token,
      amount: 1000,
    });
    expect(
      [salary, patch, investment].map((answer) => [answer.status, answer.error?.rule]),
    ).toEqual([
      [422, 'F09-1'],
      [422, 'F09-1'],
      [422, 'F09-1'],
    ]);
    expect(FARM_SETTINGS.f2?.salaryStart).toBeNull();
  });
});
