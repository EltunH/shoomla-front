// Slice OB9a exports (docs/inventory/drafts/ob9a-fieldwork-exports-audit.md, owner Q717 a, Q720 a, Q722 a): «Hesabat
// ixracı» closes on Escape (it did not, `closeOnEscape={false}`) and the footer «Ləğv et»; another report type picked
// asks first, the type picked back is clean; the file being built keeps it. The audit detail (read-only) already closes
// (lg4AuditDetailExport.test.tsx T2).
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { holdRequests } from './requests';

vi.mock('@/shared/lib/saveText', () => ({ saveText: vi.fn() }));
vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);

const ASK = 'Yazdıqlarınız yadda saxlanmayıb. Bağlansın?';
const TITLE = 'Hesabat ixracı';
const ask = () => screen.queryByRole('dialog', { name: ASK });
const drawer = () => screen.queryByRole('dialog', { name: TITLE, hidden: true });

async function openDrawer() {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  const app = renderApp(MODULE_PATHS.dashboard);
  await app.user.click(await screen.findByRole('button', { name: 'İxrac' }));
  const box = await screen.findByRole('dialog', { name: TITLE });
  return { ...app, box, type: within(box).getByRole('combobox') };
}

test('OB9a-E1: clean Escape closes «Hesabat ixracı»; another type asks, «Formaya qayıt» keeps it, «Ləğv et» asks, «Bəli, bağla» closes', async () => {
  const first = await openDrawer();
  await first.user.keyboard('{Escape}');
  await waitFor(() => expect(drawer()).toBeNull());
  expect(ask()).toBeNull();

  await first.user.click(screen.getByRole('button', { name: 'İxrac' }));
  const box = await screen.findByRole('dialog', { name: TITLE });
  const type = within(box).getByRole('combobox');
  expect(type).toHaveValue('fin');
  await first.user.selectOptions(type, 'fw');
  await first.user.keyboard('{Escape}');
  expect(await screen.findByRole('dialog', { name: ASK })).toBeInTheDocument();
  await first.user.click(screen.getByRole('button', { name: 'Formaya qayıt' }));
  await waitFor(() => expect(ask()).toBeNull());
  expect(drawer()).toBe(box);
  expect(type).toHaveValue('fw');
  await first.user.click(within(box).getByRole('button', { name: t('exports.cancel') }));
  expect(await screen.findByRole('dialog', { name: ASK })).toBeInTheDocument();
  await first.user.click(screen.getByRole('button', { name: 'Bəli, bağla' }));
  await waitFor(() => expect(drawer()).toBeNull());
});

test('OB9a-E2: the type picked back to the start one is clean: Escape closes at once', async () => {
  const { user, type } = await openDrawer();
  await user.selectOptions(type, 'fw');
  await user.selectOptions(type, 'fin');
  await user.keyboard('{Escape}');
  await waitFor(() => expect(drawer()).toBeNull());
  expect(ask()).toBeNull();
});

test('OB9a-E3: the file being built keeps the drawer (Escape, outside press)', async () => {
  const { user, box } = await openDrawer();
  await within(box).findByText(/ · \d+ sətir\./);
  const release = holdRequests('get', '/v1/exports');
  await user.click(within(box).getByRole('button', { name: t('exports.download') }));
  await waitFor(() =>
    expect(within(box).getByRole('button', { name: t('exports.cancel') })).toBeDisabled(),
  );
  await user.keyboard('{Escape}');
  expect(drawer()).toBe(box);
  expect(ask()).toBeNull();
  fireEvent.pointerDown(document.body);
  fireEvent.click(document.body);
  expect(drawer()).toBe(box);
  expect(ask()).toBeNull();
  release();
  await waitFor(() => expect(drawer()).toBeNull());
});
