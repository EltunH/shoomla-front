import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import i18n from 'i18next';
import { describe, expect, test } from 'vitest';
import { createSessionBridge } from '@/features/auth';
import { financeApi } from '@/features/finance/api/financeApi';
import { db } from '@/mocks/db';
import { configureApiAuth } from '@/shared/api';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

const v1 = `${env.apiBaseUrl}/v1`;
const t = i18n.t.bind(i18n);

describe('Phase OC — finance owner answers (OC1..OC3)', () => {
  test('OC1 (Q604 b): SalaryDialog shows attendanceDays and workDays on each employee row', async () => {
    signInAs('sahib@shoomla.az');
    server.use(
      http.get(`${v1}/finance/salaries`, () =>
        HttpResponse.json({
          data: [
            {
              employeeId: 'emp-f1-1',
              name: 'Elvin',
              surname: 'Məmmədov',
              position: 'Briqadir',
              salary: 90_000,
              active: true,
              leftOn: null,
              attendanceDays: 22,
              workDays: 18,
              balance: 0,
              booked: null,
            },
          ],
          meta: { requestId: 'req-oc1', page: 1, limit: 100, total: 1, totalCapped: false },
        }),
      ),
    );

    const { user } = renderApp(`${MODULE_PATHS.finance}?tab=opex`);
    const salaryBtn = await screen.findByRole('button', {
      name: t('finance.expenses.calculateSalary'),
    });
    await user.click(salaryBtn);

    const dialog = await screen.findByRole('dialog');
    expect(await within(dialog).findByText('22 gün gəlib · 18 iş günü')).toBeInTheDocument();
  });

  test('OC2 (Q616 b): incomeSummary cost and margin equal the sum of varieties costOfSold', async () => {
    signInAs('sahib@shoomla.az');
    configureApiAuth(createSessionBridge(() => undefined));

    const summary = await financeApi.incomeSummary('f1');
    const openSeasons = db.seasons.filter((s) => s.farmId === 'f1' && s.status === 'OPEN');
    const seasonResults = await Promise.all(
      openSeasons.map((s) => financeApi.seasonIncome('f1', s.id)),
    );
    const allVarieties = seasonResults.flatMap((s) => s.varieties);
    const expectedCost = allVarieties.reduce((sum, v) => sum + (v.costOfSold ?? 0), 0);
    const expectedRevenue = allVarieties
      .filter((v) => v.costOfSold !== null)
      .reduce((sum, v) => sum + v.revenue, 0);

    expect(expectedCost).toBeGreaterThan(0);
    expect(summary.cost).toBe(expectedCost);
    expect(summary.margin).toBe(expectedRevenue - expectedCost);

    // A sale of a variety without harvest (Gala) has costOfSold = null -> uncosted under Q616 b.
    db.financeEvents.push({
      ...db.financeEvents.find((item) => item.docNo === 'GS-002')!,
      id: 'ev-gs-oc2',
      docNo: 'GS-OC2',
      product: 'Alma — Gala',
      quantityGram: 500_000,
      amount: 40_000,
    });
    const withGala = await financeApi.incomeSummary('f1');
    expect(withGala.cost).toBe(expectedCost);
    expect(withGala.uncosted?.quantityGram).toBe(800_000);
  });

  test('OC3 (Q617 b): 422 phiReason without preview opens PHI box with details and resends with phiReason', async () => {
    signInAs('sahib@shoomla.az');
    const posted: Record<string, unknown>[] = [];
    let attempt = 0;

    server.use(
      http.post(`${v1}/finance/sales/preview`, () =>
        HttpResponse.json(
          { error: { code: 'NOT_FOUND', message: 'Not found' }, meta: { requestId: 'req-p' } },
          { status: 404 },
        ),
      ),
      http.post(`${v1}/finance/sales`, async ({ request }) => {
        const body = (await request.clone().json()) as Record<string, unknown>;
        posted.push(body);
        attempt += 1;
        if (attempt === 1) {
          return HttpResponse.json(
            {
              error: {
                code: 'VALIDATION',
                message: 'PHI reason required',
                rule: 'R-30',
                details: {
                  field: 'phiReason',
                  fromGram: 0,
                  toGram: 50_000,
                  harvests: [{ id: 'h-1', businessDate: '2026-10-10', gram: 50_000 }],
                },
              },
              meta: { requestId: 'req-s1' },
            },
            { status: 422 },
          );
        }
        return;
      }),
    );

    const { user } = renderApp(MODULE_PATHS.finance);
    await screen.findByText(t('finance.income.summaryTitle'));
    await user.click(screen.getByRole('button', { name: t('finance.tabs.income.action') }));
    const drawer = within(
      await screen.findByRole('dialog', { name: t('finance.incomeForm.title') }),
    );

    const pick = async (label: RegExp, query: string, option: RegExp) => {
      await user.type(drawer.getByRole('combobox', { name: label }), query);
      await user.click(await drawer.findByRole('option', { name: option }));
    };

    await pick(/^Məhsul & sort/, 'Golden', /^Golden — Alma/);
    await user.type(drawer.getByRole('textbox', { name: /^Miqdar/ }), '50');
    await user.type(drawer.getByRole('textbox', { name: /^Qiymət/ }), '1.5');
    await pick(/^Müştəri/, 'Bakı', /^Bakı Marketləri ASC$/);
    await pick(/^Qəbul edən/, 'Elşən', /^Elşən Quliyev$/);

    // Click Save -> triggers 422 phiReason
    const saveBtn = drawer.getByRole('button', { name: t('finance.incomeForm.save') });
    await waitFor(() => expect(saveBtn).toBeEnabled());
    await user.click(saveBtn);

    // PHI reason box must open showing the FIFO range from 422 details
    const phiInput = await drawer.findByRole('textbox', {
      name: t('finance.incomeForm.phiReason'),
    });
    expect(drawer.getByText(/0 kq.*50 kq/)).toBeInTheDocument();
    expect(saveBtn).toBeDisabled();

    // Type valid reason (>= 5 chars) and resend
    await user.type(phiInput, 'Şirə emalına gedir');
    await waitFor(() => expect(saveBtn).toBeEnabled());
    await user.click(saveBtn);

    await waitFor(() => expect(posted).toHaveLength(2));
    expect(posted[0]).not.toHaveProperty('phiReason');
    expect(posted[1]).toMatchObject({ phiReason: 'Şirə emalına gedir' });
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: t('finance.incomeForm.title') })).toBeNull(),
    );
  });
});
