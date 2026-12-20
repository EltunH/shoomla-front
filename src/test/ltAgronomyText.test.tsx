import { screen, within } from '@testing-library/react';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

// LT «Aqronomluq» (owner 2026-12-20, docs/inventory/drafts/lt-agronomy.md AGT-1 .. AGT-3): the usage hint after the
// open count goes, the role footer and the feed caption move into the «i» beside their titles.
const t = i18n.t.bind(i18n);

function open(email = 'sahib@shoomla.az') {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(email);
  return renderApp(MODULE_PATHS.agronomy);
}

async function openTip(user: ReturnType<typeof open>['user'], element: HTMLElement) {
  await user.click(
    within(element.parentElement!).getByRole('button', { name: t('common.explain') }),
  );
  return within(await screen.findByRole('dialog'));
}

test.each(['sahib@shoomla.az', 'aqronom@shoomla.az'])(
  'AGT-1, AGT-2 (%s): «Açıq: N» without the usage hint, the role footer in the «i» of the title',
  async (email) => {
    const { user } = open(email);
    const heading = await screen.findByRole('heading', { name: t('agronomy.title') });
    const count = await screen.findByText(/^Açıq: \d+$/);
    expect(count.textContent).not.toMatch(/bağ rəhbəri/);
    expect(screen.queryByText(t('agronomy.footer'))).toBeNull();
    const tip = await openTip(user, heading);
    expect(tip.getByText(t('agronomy.footer'))).toBeInTheDocument();
  },
);

test('AGT-3: the feed caption sits in the «i» beside «Müşahidə lenti»', async () => {
  const { user } = open();
  const feed = await screen.findByRole('region', { name: t('agronomy.feed.title') });
  const title = within(feed).getByRole('heading', { name: t('agronomy.feed.title') });
  expect(within(feed).queryByText(t('agronomy.feed.sub'))).toBeNull();
  const tip = await openTip(user, title);
  expect(tip.getByText(t('agronomy.feed.sub'))).toBeInTheDocument();
});
