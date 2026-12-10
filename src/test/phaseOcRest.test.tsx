import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import i18n from 'i18next';
import { describe, expect, test } from 'vitest';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { agronomyOf } from '@/mocks/agronomy';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { TASK_TYPES, type WorkEntryRecord } from '@/mocks/fieldWork';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';

const v1 = `${env.apiBaseUrl}/v1`;
const t = i18n.t.bind(i18n);

describe('Phase OC — dashboard, agronomy mock, role name (OC4..OC7)', () => {
  test('OC4 (Q673 b): IncomeExpenseChart prints decimal Y-axis ticks for small step (0, 0,4, 0,8, 1,2)', async () => {
    signInAs('sahib@shoomla.az');
    server.use(
      http.get(`${v1}/dashboard/monthly-chart`, () =>
        HttpResponse.json({
          data: {
            year: 2026,
            crossMonth: null,
            netToDate: 120,
            months: [
              {
                month: '2026-01',
                income: 120,
                expense: 0,
                cumulativeIncome: 120,
                cumulativeExpense: 0,
              },
              ...Array.from({ length: 11 }, (_, i) => ({
                month: `2026-${String(i + 2).padStart(2, '0')}`,
                income: null,
                expense: null,
                cumulativeIncome: null,
                cumulativeExpense: null,
              })),
            ],
          },
          meta: { requestId: 'req-oc4' },
        }),
      ),
    );

    renderApp(MODULE_PATHS.dashboard);
    await waitFor(() =>
      expect(screen.getByTestId('dashboard-chart').querySelectorAll('[data-tick]').length).toBe(4),
    );
    const ticks = [...screen.getByTestId('dashboard-chart').querySelectorAll('[data-tick]')].map(
      (el) => el.textContent,
    );
    expect(ticks).toEqual(['0', '0,4', '0,8', '1,2']);
  });

  test('OC4 (Q673 b): formatAxisTick prints decimals for 1,5 and 2,5 manat steps too', async () => {
    const { formatAxisTick, niceStep } = await import('@/features/dashboard/chartFormat');
    const step15 = niceStep(450);
    expect([0, 1, 2, 3].map((i) => formatAxisTick(i * step15, step15))).toEqual([
      '0',
      '1,5',
      '3',
      '4,5',
    ]);
    const step25 = niceStep(750);
    expect([0, 1, 2, 3].map((i) => formatAxisTick(i * step25, step25))).toEqual([
      '0',
      '2,5',
      '5',
      '7,5',
    ]);
  });

  test('OC5 (Q667 b): IncomeExpenseChart shows title and money-hidden line on 403 instead of error card', async () => {
    signInAs('sahib@shoomla.az');
    server.use(
      http.get(`${v1}/dashboard/monthly-chart`, () =>
        HttpResponse.json(
          {
            error: { code: 'FORBIDDEN_SCOPE', message: 'No money permission' },
            meta: { requestId: 'req-oc5' },
          },
          { status: 403 },
        ),
      ),
    );

    renderApp(MODULE_PATHS.dashboard);
    expect(await screen.findByText('Məbləğlər gizlidir')).toBeInTheDocument();
    const card = screen.getByTestId('dashboard-chart');
    expect(within(card).queryByRole('button', { name: /yenidən/i })).not.toBeInTheDocument();
  });

  test('OC5-2 (Q667 b): a role without finance.SEE_MONEY that opens the dashboard sends no chart read; title + «Məbləğlər gizlidir»', async () => {
    // No system role opens the dashboard without money by default (Aqronom, Operator: «Görmür», permissions.ts:30-32),
    // so the Sahib opens it to the Operator, whose money stays off (permissions.ts:75).
    const sahib = USERS.find((item) => item.email === 'sahib@shoomla.az')!;
    const call = async (method: string, path: string, body?: unknown) => {
      const response = await fetch(`${v1}${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${issueSession(sahib.id).accessToken}`,
          'Content-Type': 'application/json',
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
      return { status: response.status, json: (await response.json()) as { data: unknown } };
    };
    const rows = (await call('GET', '/roles?farmId=f1')).json.data as {
      role: string;
      updatedAt: string;
    }[];
    const operator = rows.find((row) => row.role === 'OPERATOR')!;
    const raised = await call('PUT', '/roles/OPERATOR/modules/dashboard', {
      farmId: 'f1',
      level: 'VIEW',
      updatedAt: operator.updatedAt,
    });
    expect(raised.status).toBe(200);

    const reads = recordRequests('GET', /\/dashboard\/monthly-chart$/);
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('operator@shoomla.az');
    renderApp(MODULE_PATHS.dashboard);
    const card = await screen.findByTestId('dashboard-chart');
    expect(
      within(card).getByRole('heading', {
        name: t('dashboard.chart.title', { year: new Date().getFullYear() }),
      }),
    ).toBeInTheDocument();
    expect(within(card).getByText('Məbləğlər gizlidir')).toBeInTheDocument();
    // The other dashboard blocks have read meanwhile; the chart route was never asked.
    await screen.findByText(t('shell.nav.dashboard'), { selector: 'h1' });
    expect(reads).toHaveLength(0);
  });

  test('OC6 (Q728 a): agronomyOf uses systemKey === SPRAYING, not task name regex', () => {
    const sprayTask = TASK_TYPES.find(
      (item) => item.farmId === 'f1' && item.systemKey === 'SPRAYING',
    )!;
    expect(sprayTask).toBeDefined();

    // Custom task whose name has "çiləmə" but systemKey is null -> must NOT trigger NO_RECOMMENDATION
    const customId = 'tt-f1-custom-spray-name';
    const added = TASK_TYPES.push({
      ...sprayTask,
      id: customId,
      name: 'Fungisid çiləmə',
      systemKey: null,
    });
    try {
      const baseEntry = {
        id: 'we-oc6-1',
        farmId: 'f1',
        taskTypeId: customId,
      } as WorkEntryRecord;

      expect(agronomyOf(baseEntry, [])).toBeNull();

      // System SPRAYING task -> MUST trigger NO_RECOMMENDATION
      const systemSpray = { ...baseEntry, id: 'we-oc6-2', taskTypeId: sprayTask.id };
      expect(agronomyOf(systemSpray, [])?.kind).toBe('NO_RECOMMENDATION');
    } finally {
      TASK_TYPES.splice(added - 1, 1);
    }
    // AGV OC6-1: the shared seed array leaves the test as it came.
    expect(TASK_TYPES.some((item) => item.id === customId)).toBe(false);
  });

  test('OC7 (Q589 a): NewRoleDialog limits name to 60 chars and refuses system role names locally', async () => {
    signInAs('sahib@shoomla.az');
    let called = false;
    server.use(
      http.post(`${v1}/custom-roles`, () => {
        called = true;
        return HttpResponse.json({ data: {} }, { status: 201 });
      }),
    );

    const { user } = renderApp(ROUTES.registryTab('users'));
    const addBtn = await screen.findByRole('button', { name: t('registry.roles.add') });
    await user.click(addBtn);

    const dialog = await screen.findByRole('dialog');
    const input = within(dialog).getByRole('textbox', { name: /rol adı/i });
    expect(input).toHaveAttribute('maxLength', '60');

    // System role name (case/diacritic folded) is refused with "artıq var" without calling backend
    await user.type(input, 'aqronom');
    await user.click(within(dialog).getByRole('button', { name: t('common.actions.add') }));
    expect(
      await within(dialog).findByText(t('registry.roles.duplicate', { name: 'aqronom' })),
    ).toBeInTheDocument();
    expect(called).toBe(false);
  });

  test('OC gate G-2: the «Rol adı» placeholder example is a name the dialog accepts (az, en)', async () => {
    signInAs('sahib@shoomla.az');
    let posted = 0;
    server.use(
      http.post(`${v1}/custom-roles`, () => {
        posted += 1;
        return HttpResponse.json({ data: {} }, { status: 201 });
      }),
    );
    for (const lng of ['az', 'en']) {
      const example = i18n
        .t('registry.roles.namePlaceholder', { lng })
        .replace(/^(məs\.|e\.g\.)\s*/, '');
      expect(['Mühasib', 'Accountant']).not.toContain(example);
    }
    const { user } = renderApp(ROUTES.registryTab('users'));
    await user.click(await screen.findByRole('button', { name: t('registry.roles.add') }));
    const dialog = await screen.findByRole('dialog');
    const input = within(dialog).getByRole('textbox', { name: /rol adı/i });
    const example = (input.getAttribute('placeholder') ?? '').replace(/^məs\.\s*/, '');
    await user.type(input, example);
    await user.click(within(dialog).getByRole('button', { name: t('common.actions.add') }));
    expect(within(dialog).queryByText(t('registry.roles.duplicate', { name: example }))).toBeNull();
    await waitFor(() => expect(posted).toBe(1));
  });
});
