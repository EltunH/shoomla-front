// Code review of the backend sync, part B: the sorts of a repeated recommendation, the irrigation reads after a water fact.
import { QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, renderHook, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import type { ReactNode } from 'react';
import { createSessionBridge } from '@/features/auth';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { useSaveWaterMutation } from '@/features/field-work/api/useFieldWorkMutations';
import { db } from '@/mocks/db';
import { configureApiAuth, createQueryClient } from '@/shared/api';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const v1 = `${env.apiBaseUrl}/v1`;
const t = i18n.t.bind(i18n);
const GONE = { id: 'var-f1-gone', name: 'Köhnə sort' };

const plantedOn = (parcelId: string) => [
  ...new Set(
    db.plantings.filter((item) => item.parcelId === parcelId).map((item) => item.varietyId),
  ),
];

/** Opens the repeat of AQ-005 written for these sorts of f1k1; `bodies` collects what the save sends. */
async function openRepeat(varieties: { id: string; name: string }[]) {
  const old = db.agroTasks.find((item) => item.id === 'ag-f1-4')!;
  old.parcelId = 'f1k1';
  old.varieties = varieties;
  const bodies: Record<string, unknown>[] = [];
  server.use(
    http.post(`${v1}/agro-tasks`, async ({ request }) => {
      bodies.push((await request.clone().json()) as Record<string, unknown>);
      return HttpResponse.json({ error: { code: 'INTERNAL', message: 'x' } }, { status: 500 });
    }),
  );
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.agronomy);
  const list = await screen.findByRole('list', { name: t('agronomy.title') });
  const card = within(list)
    .getAllByRole('listitem')
    .find((item) => item.querySelector('[data-docno]')?.textContent === 'AQ-005')!;
  fireEvent.click(within(card).getByRole('button', { name: t('agronomy.card.repeat') }));
  const dialog = await screen.findByRole('dialog', { name: t('agronomy.form.title') });
  // The other start values are in: only the sorts can hold the save.
  await waitFor(() => expect(within(dialog).queryByTestId('agro-missing')).not.toBeInTheDocument());
  const save = within(dialog).getByRole('button', { name: t('agronomy.form.submit') });
  return { dialog, save, bodies };
}

test('B1 the save waits for the kvartal’s plantings: one of two sorts is never sent as the whole kvartal', async () => {
  const [first, second] = plantedOn('f1k1');
  expect(second).toBeDefined();
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  server.use(
    http.get(`${v1}/plantings`, async () => {
      await held;
    }),
  );
  const { save, bodies } = await openRepeat([{ id: first!, name: 'Bir' }]);
  expect(save).toHaveAttribute('aria-disabled', 'true');
  fireEvent.click(save);
  expect(bodies).toHaveLength(0);
  release();
  await waitFor(() => expect(save).not.toHaveAttribute('aria-disabled'));
  fireEvent.click(save);
  await waitFor(() => expect(bodies).toHaveLength(1));
  expect(bodies[0]!.varietyIds).toEqual([first]);
});

test('B1 failed plantings close the save and are said, a retry opens it', async () => {
  let fails = true;
  server.use(
    http.get(`${v1}/plantings`, () =>
      fails
        ? HttpResponse.json({ error: { code: 'INTERNAL', message: 'x' } }, { status: 500 })
        : undefined,
    ),
  );
  const [first] = plantedOn('f1k1');
  const { dialog, save } = await openRepeat([{ id: first!, name: 'Bir' }]);
  const alert = await within(dialog).findByRole('alert', {}, { timeout: 10_000 });
  expect(save).toHaveAttribute('aria-disabled', 'true');
  fails = false;
  fireEvent.click(within(alert).getByRole('button', { name: t('common.actions.retry') }));
  await waitFor(() => expect(save).not.toHaveAttribute('aria-disabled'));
});

test('B1 a sort that no longer grows there is said and waits for the person', async () => {
  const [first] = plantedOn('f1k1');
  const others = plantedOn('f1k1').length - 1;
  // As many chosen as planted: the count alone read it as «every sort».
  const { dialog, save, bodies } = await openRepeat([
    { id: first!, name: 'Bir' },
    ...Array.from({ length: others }, (_, at) => ({ ...GONE, id: `${GONE.id}${String(at)}` })),
  ]);
  const said = await within(dialog).findByText(/artıq bu .* üzrə əkilməyib/);
  expect(save).toHaveAttribute('aria-disabled', 'true');
  fireEvent.click(within(dialog).getByText(new RegExp(GONE.name), { selector: '[aria-expanded]' }));
  for (const option of within(dialog).getAllByRole('button', { name: GONE.name, pressed: true }))
    fireEvent.click(option);
  await waitFor(() => expect(said).not.toBeInTheDocument());
  expect(save).not.toHaveAttribute('aria-disabled');
  fireEvent.click(save);
  await waitFor(() => expect(bodies).toHaveLength(1));
  expect(bodies[0]!.varietyIds).toEqual([first]);
});

test('B2 a water fact re-reads the irrigation pages', async () => {
  const queryClient = createQueryClient();
  const spy = vi.spyOn(queryClient, 'invalidateQueries');
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const { result } = renderHook(() => useSaveWaterMutation('f1'), { wrapper });
  await act(() =>
    result.current
      .mutateAsync({
        entry: db.workEntries.find((item) => item.id === 'we-13')!,
        body: { waterLakeId: null, waterHoursMilli: 3_000 },
      })
      .catch(() => undefined),
  );
  expect(spy.mock.calls.map(([filters]) => filters?.queryKey)).toContainEqual(['irrigation']);
});
