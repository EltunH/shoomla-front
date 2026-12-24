import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import i18n from 'i18next';
import { describe, expect, test } from 'vitest';
import { createSessionBridge } from '@/features/auth';
import { financeApi } from '@/features/finance/api/financeApi';
import { attendanceReport } from '@/mocks/attendance';
import { db } from '@/mocks/db';
import { configureApiAuth } from '@/shared/api';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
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
              farmId: 'f1',
              position: 'Briqadir',
              salary: 90_000,
              active: true,
              leftOn: null,
              attendanceDays: 22,
              workDays: 18,
              balance: 0,
              booked: null,
              previous: [],
            },
          ],
          meta: {
            ...{ requestId: 'req-oc1', page: 1, limit: 100, total: 1, totalCapped: false },
            sum: { calculatedCount: 0, pendingCount: 1 },
          },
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

  test('OC1-1: the days line has plural forms (en «1 day attended · 1 work day»)', () => {
    const line = (lng: string, attendance: number, work: number) =>
      `${i18n.t('finance.salary.attended', { lng, count: attendance })} · ${i18n.t(
        'finance.salary.workDays',
        { lng, count: work },
      )}`;
    expect(line('en', 1, 1)).toBe('1 day attended · 1 work day');
    expect(line('en', 22, 18)).toBe('22 days attended · 18 work days');
    expect(line('az', 1, 1)).toBe('1 gün gəlib · 1 iş günü');
    expect(line('az', 22, 18)).toBe('22 gün gəlib · 18 iş günü');
  });

  test('OC gate G-1: the mock salary rows carry the month attendance and closed-work days', async () => {
    signInAs('sahib@shoomla.az');
    configureApiAuth(createSessionBridge(() => undefined));
    // Seed: emp-f1-1 came on 22.10 and 25.10, emp-f1-2 on 22.10 (src/mocks/attendance.ts:107-110).
    const october = await financeApi.salaries('f1', '2026-10');
    const sheet = attendanceReport(['f1'], '2026-10', db.workEntries, db.attendanceDays, false);
    const row = (id: string) => october.rows.find((item) => item.employeeId === id);
    expect(row('emp-f1-1')?.attendanceDays).toBe(2);
    expect(row('emp-f1-2')?.attendanceDays).toBe(1);
    for (const id of ['emp-f1-1', 'emp-f1-2']) {
      expect(row(id)?.workDays).toBe(sheet.staff.find((item) => item.employeeId === id)?.days);
    }
  });

  test('OC gate G-5: a month switch alone is a view change, Escape closes without the ask (P:12053)', async () => {
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(`${MODULE_PATHS.finance}?tab=opex`);
    await user.click(
      await screen.findByRole('button', { name: t('finance.expenses.calculateSalary') }),
    );
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(t('finance.salary.month')), {
      target: { value: '2026-10' },
    });
    await within(dialog).findByText(/Oktyabr 2026/);
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.queryByText('Yazdıqlarınız yadda saxlanmayıb. Bağlansın?')).toBeNull();
  });

  test('OC gate R2-3: the chosen month survives a close and reopen (P:12051, P:11962)', async () => {
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(`${MODULE_PATHS.finance}?tab=opex`);
    const open = await screen.findByRole('button', { name: t('finance.expenses.calculateSalary') });
    await user.click(open);
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(t('finance.salary.month')), {
      target: { value: '2026-10' },
    });
    await within(dialog).findByText(/Oktyabr 2026/);
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await user.click(open);
    const again = await screen.findByRole('dialog');
    expect(within(again).getByLabelText(t('finance.salary.month'))).toHaveValue('2026-10');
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
      .reduce((sum, v) => sum + (v.revenue ?? 0), 0);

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

    // AGV OC2-4: a bare variety name («Golden») and a Golden sale dated in the closed 2025 season are not in the open
    // season's variety rows, so the head leaves them out as the season read does and names them in `uncosted`.
    const golden = db.financeEvents.find((item) => item.docNo === 'GS-002')!;
    db.financeEvents.push(
      {
        ...golden,
        id: 'ev-gs-oc2-bare',
        docNo: 'GS-OC2B',
        product: 'Golden',
        quantityGram: 400_000,
        amount: 30_000,
      },
      {
        ...golden,
        id: 'ev-gs-oc2-2025',
        docNo: 'GS-OC2C',
        businessDate: '2025-06-10',
        quantityGram: 600_000,
        amount: 45_000,
      },
    );
    const reads = await Promise.all(openSeasons.map((s) => financeApi.seasonIncome('f1', s.id)));
    const costed = reads.flatMap((s) => s.varieties).filter((v) => v.costOfSold !== null);
    const seasonCost = costed.reduce((sum, v) => sum + (v.costOfSold ?? 0), 0);
    const head = await financeApi.incomeSummary('f1');
    expect(seasonCost).toBe(expectedCost);
    expect(head.cost).toBe(seasonCost);
    expect(head.margin).toBe(costed.reduce((sum, v) => sum + (v.revenue ?? 0), 0) - seasonCost);
    expect(head.uncosted).toEqual({
      products: ['Armud', 'Gala', 'Golden'],
      quantityGram: 1_800_000,
      amount: 21_000 + 40_000 + 30_000 + 45_000,
    });
  });

  test('OC3 (Q617 b): 422 phiReason while the preview is down opens PHI box with details and resends with phiReason', async () => {
    signInAs('sahib@shoomla.az');
    const posted: Record<string, unknown>[] = [];
    let attempt = 0;

    server.use(
      http.post(`${v1}/finance/sales/preview`, () =>
        HttpResponse.json(
          { error: { code: 'INTERNAL', message: 'down' }, meta: { requestId: 'req-p' } },
          { status: 503 },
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

/** Every POST `/finance/sales` answers 422 with this error (PHI refusal, owner Q617 b). */
const refuseSales = (error: Record<string, unknown>) =>
  http.post(`${v1}/finance/sales`, () =>
    HttpResponse.json(
      { error: { code: 'VALIDATION', message: 'PHI reason required', ...error }, meta: {} },
      { status: 422 },
    ),
  );
const previewDown = http.post(`${v1}/finance/sales/preview`, () =>
  HttpResponse.json(
    { error: { code: 'INTERNAL', message: 'down' }, meta: { requestId: 'req-p' } },
    { status: 503 },
  ),
);
const RANGE = { field: 'phiReason', fromGram: 0, toGram: 50_000 };

/** Opens «Yeni gəlir», fills a 50 kq Golden sale, presses Save and waits for the PHI reason box. */
async function refusedDrawer() {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.finance);
  await screen.findByText(t('finance.income.summaryTitle'));
  await user.click(screen.getByRole('button', { name: t('finance.tabs.income.action') }));
  const dialog = await screen.findByRole('dialog', { name: t('finance.incomeForm.title') });
  const drawer = within(dialog);
  const pick = async (label: RegExp, query: string, option: RegExp) => {
    await user.type(drawer.getByRole('combobox', { name: label }), query);
    await user.click(await drawer.findByRole('option', { name: option }));
  };
  await pick(/^Məhsul & sort/, 'Golden', /^Golden — Alma/);
  await user.type(drawer.getByRole('textbox', { name: /^Miqdar/ }), '50');
  await user.type(drawer.getByRole('textbox', { name: /^Qiymət/ }), '1.5');
  await pick(/^Müştəri/, 'Bakı', /^Bakı Marketləri ASC$/);
  await pick(/^Qəbul edən/, 'Elşən', /^Elşən Quliyev$/);
  const save = drawer.getByRole('button', { name: t('finance.incomeForm.save') });
  expect(drawer.queryByRole('textbox', { name: t('finance.incomeForm.phiReason') })).toBeNull();
  await waitFor(() => expect(save).toBeEnabled());
  await user.click(save);
  await drawer.findByRole('textbox', { name: t('finance.incomeForm.phiReason') });
  return { user, dialog, drawer, pick };
}

describe('Phase OC — OC3 refusal paths (AGV OC3-2)', () => {
  test('OC3-2 (4)+(1): field phiReason without rule R-30 and without a range opens the box with the plain text', async () => {
    server.use(previewDown, refuseSales({ details: { field: 'phiReason' } }));
    const { dialog } = await refusedDrawer();
    expect(dialog.textContent).toContain(t('finance.incomeForm.phiRefusalPlain').trim());
    expect(dialog.textContent).not.toContain('FIFO');
  });

  test('OC3-2 (2): a preview with phi null is fetched again and the refusal opens the box with the range', async () => {
    server.use(refuseSales({ rule: 'R-30', details: RANGE }));
    // The mock preview finds no open PHI batch (phi null), while the backend still refuses.
    for (const entry of db.workEntries)
      if (entry.phi)
        entry.phi = {
          ...entry.phi,
          resolved: { reason: 'Analiz təmizdir', byName: 'Test', at: '2026-10-01T00:00:00.000Z' },
        };
    // The sale and preview POSTs in order: after the refused save, a fresh preview read follows.
    const posts = recordRequests('POST', /\/finance\/sales(\/preview)?$/);
    const { dialog } = await refusedDrawer();
    expect(dialog.textContent).toMatch(/FIFO: 0\skq.*50\skq/);
    await waitFor(() => {
      const save = posts.findLastIndex((url) => url.endsWith('/finance/sales'));
      expect(save).toBeGreaterThanOrEqual(0);
      expect(posts.slice(save + 1).some((url) => url.endsWith('/preview'))).toBe(true);
    });
  });

  test.each([
    [
      'quantity',
      async ({ user, drawer }: Refused) => {
        await user.type(drawer.getByRole('textbox', { name: /^Miqdar/ }), '1');
      },
    ],
    [
      'date',
      async ({ drawer, user }: Refused) => {
        const input = drawer.getByLabelText(new RegExp(`^${t('finance.expenseForm.date')}`));
        await user.click(input);
        fireEvent.change(input, { target: { value: '2026-10-01' } });
      },
    ],
    [
      'sale type',
      async ({ user, drawer }: Refused) => {
        // The box belongs to a sale: there and back again, the old refusal must not come back.
        await user.click(drawer.getByRole('button', { name: t('finance.incomeForm.kindOther') }));
        await user.click(drawer.getByRole('button', { name: t('finance.incomeForm.kindSale') }));
      },
    ],
    [
      'product',
      async ({ drawer, pick, user }: Refused) => {
        await user.clear(drawer.getByRole('combobox', { name: /^Məhsul & sort/ }));
        await pick(/^Məhsul & sort/, 'Digər', /^Digər məhsul/);
      },
    ],
    [
      'farm',
      async ({ user, drawer }: Refused) => {
        await user.selectOptions(drawer.getByLabelText(t('finance.expenseForm.farm')), 'f2');
      },
    ],
  ])('OC3-2 (3): a %s change clears the refusal box', async (_, change) => {
    server.use(previewDown, refuseSales({ rule: 'R-30', details: RANGE }));
    const refused = await refusedDrawer();
    await change(refused);
    await waitFor(() =>
      expect(
        refused.drawer.queryByRole('textbox', { name: t('finance.incomeForm.phiReason') }),
      ).toBeNull(),
    );
    cleanup();
  });
});

type Refused = Awaited<ReturnType<typeof refusedDrawer>>;
