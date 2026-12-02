// FINAL-2026-12 FF-e-7 (docs/inventory/drafts/ff-frontend-fixes.md FF-e7): the opening-stock import preview names a line
// by the catalogue material it matched (pending BR-82 `matched[]`, owner Q591 c); without `matched` the name as typed.
import { fireEvent, screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 40_000 });
const HEAD = 'Material;Miqdar;Qiymət (₼/vahid);Qeyd';

async function openImport() {
  signInAs('sahib@shoomla.az');
  const view = renderApp(MODULE_PATHS.materials);
  await view.user.click(await screen.findByRole('button', { name: 'İmport' }));
  const dialog = await screen.findByRole('dialog');
  const box = within(dialog).getByRole<HTMLTextAreaElement>('textbox');
  fireEvent.change(box, {
    target: { value: `${HEAD}\nparsinka (STOLBA);10;7\nTOPAZ 100 ec;1,5;2,25` },
  });
  return dialog;
}
const rows = (dialog: HTMLElement) =>
  within(within(dialog).getByRole('list', { name: 'Önizləmə' }))
    .getAllByRole('listitem')
    .map((item) => [...item.children].map((cell) => cell.textContent).join(' '));

test('FF-e-7: a clean file lists each line by the catalogue spelling the backend matched', async () => {
  const dialog = await openImport();
  await within(dialog).findByText(
    '2 yeni · 0 dəyişiksiz (ötürülür) · 0 xəta',
    {},
    { timeout: 6000 },
  );
  expect(rows(dialog)).toEqual([
    '2 YENİ Parsinka (stolba) · 10 · 7',
    '3 YENİ Topaz 100 EC · 1.5 · 2.25',
  ]);
});

test('FF-e-7: today’s answer without `matched` keeps the name as typed', async () => {
  server.use(
    http.post(`${env.apiBaseUrl}/v1/imports/opening-stock`, () =>
      HttpResponse.json({ data: { dryRun: true, created: 2, skipped: [] } }),
    ),
  );
  const dialog = await openImport();
  await within(dialog).findByText(
    '2 yeni · 0 dəyişiksiz (ötürülür) · 0 xəta',
    {},
    { timeout: 6000 },
  );
  expect(rows(dialog)).toEqual([
    '2 YENİ parsinka (STOLBA) · 10 · 7',
    '3 YENİ TOPAZ 100 ec · 1.5 · 2.25',
  ]);
});
