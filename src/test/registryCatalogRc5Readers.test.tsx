// S3 RC5 readers (inventory docs/inventory/drafts/registry-catalog-tasks-rc5.md «Readers»): the plan drawer's
// «+ Yeni əməliyyat növü… (tam forma)» opens the registry form and puts the saved (or the duplicate's existing) task into
// the line (owner Q251 a, planned; only the registry writers see the row, Q277 b), and the complete preview's below-norm
// check reads the registry hand norm: own → another orchard's → the median (P:15125-15136, AN-225). Regression checks
// (green before RC5, kept so the registry writes stay visible to field work): a switched-off task leaves the picker.
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { USERS } from '@/mocks/fixtures';
import { TASK_TYPES } from '@/mocks/fieldWork';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const task = (farmId: string, name: string) =>
  TASK_TYPES.find((item) => item.farmId === farmId && item.name === name)!;

async function openDrawer(email = 'sahib@shoomla.az') {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(email);
  const rendered = renderApp(MODULE_PATHS.fieldWork);
  await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
  await rendered.user.click(screen.getByRole('button', { name: t('fieldWork.add') }));
  const drawer = await screen.findByRole('dialog', { name: t('fieldWork.plan.title') });
  const taskPicker = () =>
    [...drawer.querySelectorAll<HTMLInputElement>('input[role="combobox"]')].find((input) =>
      input.id.includes('-task-'),
    )!;
  await waitFor(() => expect(taskPicker()).toBeTruthy());
  return { ...rendered, drawer, taskPicker };
}

async function preview(entryId: string, actualMilli: number) {
  const owner = USERS.find((user) => user.email === 'sahib@shoomla.az')!;
  const response = await fetch(`${v1}/work-entries/${entryId}/complete-preview`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${issueSession(owner.id).accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ farmId: 'f1', actualMilli }),
  });
  expect(response.status).toBe(200);
  return (
    (await response.json()) as {
      data: { norm: { belowNorm: boolean; medianMilli: number } | null };
    }
  ).data.norm;
}

describe('plan drawer «+ Yeni əməliyyat növü… (tam forma)» (Q251 a)', () => {
  test('I-55: the row opens «Yeni əməliyyat növü»; the saved task goes into the line', async () => {
    const { user, drawer, taskPicker } = await openDrawer();
    await user.click(taskPicker());
    const add = await within(drawer).findByRole('button', { name: t('fieldWork.plan.addTask') });
    expect(add).toBeEnabled();
    await user.click(add);
    const dialog = await screen.findByRole('dialog', { name: 'Yeni əməliyyat növü' });
    await user.type(within(dialog).getByLabelText(/^Ad/), 'Tor qurma');
    await user.click(within(dialog).getByRole('button', { name: t('common.actions.add') }));
    expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Yeni əməliyyat növü' })).toBeNull(),
    );
    await waitFor(() => expect(taskPicker()).toHaveValue('Tor qurma'));
    expect(task('f1', 'Tor qurma')).toBeTruthy();
  });

  test('I-55, P:16562: a duplicate puts the existing task into the line, with the duplicate text', async () => {
    const { user, drawer, taskPicker } = await openDrawer();
    await user.click(taskPicker());
    await user.click(
      await within(drawer).findByRole('button', { name: t('fieldWork.plan.addTask') }),
    );
    const dialog = await screen.findByRole('dialog', { name: 'Yeni əməliyyat növü' });
    await user.type(within(dialog).getByLabelText(/^Ad/), 'budama');
    await user.click(within(dialog).getByRole('button', { name: t('common.actions.add') }));
    expect(
      await screen.findByText('«Budama» adlı əməliyyat növü artıq var — yenisi yaradılmadı.'),
    ).toBeInTheDocument();
    await waitFor(() => expect(taskPicker()).toHaveValue('Budama'));
  });

  test('Q277 b: the Operator (a planner without the registry) sees no «+ Yeni əməliyyat növü» row', async () => {
    const { user, drawer, taskPicker } = await openDrawer('operator@shoomla.az');
    await user.click(taskPicker());
    expect(await within(drawer).findByRole('option', { name: 'Budama' })).toBeInTheDocument();
    expect(within(drawer).queryByRole('button', { name: t('fieldWork.plan.addTask') })).toBeNull();
  });

  test('Q277 b: the backend answers 403 to an Operator task-type create (3.10-registry.md:54)', async () => {
    const operator = USERS.find((user) => user.email === 'operator@shoomla.az')!;
    const response = await fetch(`${v1}/task-types`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${issueSession(operator.id).accessToken}`,
        'Content-Type': 'application/json',
      },
      // BW8b4: the body is `CreateTaskTypeRequestDTO`.
      body: JSON.stringify({
        clientUuid: crypto.randomUUID(),
        farmId: 'f1',
        name: 'Operator işi',
        unitId: null,
        workGroup: 'GENERAL',
        needsMaterial: false,
      }),
    });
    expect(response.status).toBe(403);
  });

  test('regression: a task switched off in the registry leaves the plan picker', async () => {
    task('f1', 'Ot biçini').active = false;
    const { user, drawer, taskPicker } = await openDrawer();
    await user.click(taskPicker());
    const options = within(drawer)
      .getAllByRole('option')
      .map((option) => option.textContent);
    expect(options).toContain('Budama');
    expect(options).not.toContain('Ot biçini');
  });
});

describe('complete preview norm (P:15125-15136, AN-225)', () => {
  test('the orchard’s own hand norm wins over the median', async () => {
    // Sİ-011 (we-6): Budama on Quba, 2 heads; the median of Quba's completed Budama lines is 5 per head.
    expect(await preview('we-6', 10_000)).toMatchObject({ belowNorm: false, medianMilli: 5_000 });
    task('f1', 'Budama').norm = 25;
    expect(await preview('we-6', 10_000)).toMatchObject({ belowNorm: true, medianMilli: 25_000 });
  });

  test('another orchard’s hand norm is inherited while the own one is empty', async () => {
    task('f2', 'Budama').norm = 10;
    expect(await preview('we-6', 10_000)).toMatchObject({ belowNorm: true, medianMilli: 10_000 });
  });
});
