import { screen, within } from '@testing-library/react';
import i18n from 'i18next';
import { MODULE_PATHS, type ModuleId } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

// LT1 (docs/inventory/drafts/lt1-nav-groups.md, owner 2026-12-20): three group heads in the sidebar and a side bar on
// the active item.
const t = i18n.t.bind(i18n);

async function mainNav() {
  const nav = (await screen.findAllByRole('navigation', { name: t('shell.mainNav') }))[0]!;
  await within(nav).findAllByRole('link');
  return nav;
}

/** Heads and module links in document order (the Registry sub-nav is folded off the registry pages). */
function sequence(nav: HTMLElement) {
  return [...nav.querySelectorAll('[data-nav-group], a')].map((el) =>
    el.hasAttribute('data-nav-group')
      ? `# ${el.textContent.trim()}`
      : (el.getAttribute('aria-label') ?? el.textContent.trim()),
  );
}

test('LT-1..LT-4, LT-10, LT-11: the Sahib sees the dashboard, then three groups in order, then logout', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  const nav = await mainNav();
  const n = (m: ModuleId) => t(`shell.nav.${m}`);
  expect(sequence(nav)).toEqual([
    n('dashboard'),
    `# ${t('shell.navGroups.farm')}`,
    n('orchards'),
    n('plantings'),
    n('fieldWork'),
    n('agronomy'),
    n('irrigation'),
    n('machinery'),
    `# ${t('shell.navGroups.money')}`,
    n('finance'),
    n('materials'),
    `# ${t('shell.navGroups.system')}`,
    n('registry'),
    n('alerts'),
    n('audit'),
  ]);
  // No counter on the alerts link (owner 2026-12-20): its whole text is the label.
  expect(
    within(nav)
      .getByRole('link', { name: n('alerts') })
      .textContent.trim(),
  ).toBe(n('alerts'));
  expect(within(nav).getByRole('button', { name: t('auth.logout') })).toBeInTheDocument();
});

test('LT-5: a head hides when the role sees none of its modules (Operator has no Sistem module)', async () => {
  signInAs('operator@shoomla.az');
  renderApp(MODULE_PATHS.fieldWork);
  const nav = await mainNav();
  const heads = [...nav.querySelectorAll('[data-nav-group]')].map((el) => el.textContent.trim());
  expect(heads).toEqual([t('shell.navGroups.farm'), t('shell.navGroups.money')]);
});

test('LT-6: the collapsed rail shows no head text', async () => {
  signInAs('sahib@shoomla.az');
  const view = renderApp(MODULE_PATHS.orchards);
  await view.user.click(await screen.findByRole('button', { name: t('shell.collapseNav') }));
  const nav = await mainNav();
  expect(nav.querySelectorAll('[data-nav-group]')).toHaveLength(0);
  await view.user.click(screen.getByRole('button', { name: t('shell.expandNav'), pressed: true }));
});

test('LT-7, LT-8: only the active item carries the brand side bar, on the start edge', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.finance);
  const nav = await mainNav();
  const bars = nav.querySelectorAll('[data-nav-bar]');
  expect(bars).toHaveLength(1);
  expect(bars[0]!.closest('a')).toHaveAccessibleName(t('shell.nav.finance'));
  expect(bars[0]).toHaveClass('-start-3', 'w-[3px]', 'bg-brand-600');
});
