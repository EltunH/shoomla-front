/// <reference lib="dom" />
import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { az, farmNamed, newFarm, put, signIn, signInApi, starts, TAG, TRACK } from './helpers';
import { newUser, remove, signInPlatform, tokenOf } from './platform';

// The session as the person feels it, on the real cookie and the real refusals. What the API itself answers is proven by
// scripts/security/session.mjs. Every account signed out or switched off here is one of the chain's own.

const loginForm = (page: Page) => page.locator('input[type=password]');

/**
 * Makes every access token used so far worthless, as its hour would: the API gets a broken one in its place and refuses it
 * itself (401). Counts the renewals and what came back refused.
 */
async function watchTokens(context: BrowserContext) {
  const seen = new Set<string>();
  const dead = new Set<string>();
  const count = { renewals: 0, refused: 0 };
  await context.route('**/v1/**', async (route) => {
    const headers = await route.request().allHeaders();
    const token = headers.authorization ?? '';
    if (token) seen.add(token);
    if (dead.has(token))
      await route.continue({ headers: { ...headers, authorization: 'Bearer x' } });
    else await route.fallback();
  });
  context.on('response', (res) => {
    const { pathname } = new URL(res.url());
    if (!pathname.startsWith('/v1/')) return;
    if (pathname.endsWith('/auth/refresh')) count.renewals += res.status() === 200 ? 1 : 0;
    else if (res.status() === 401) count.refused += 1;
  });
  return {
    count,
    expire: async () => {
      // Two tokens of one second are the same text (their only moving part is `iat`): the next one must be a new one.
      await new Promise((resolve) => setTimeout(resolve, 1_100));
      for (const token of seen) dead.add(token);
      count.renewals = 0;
      count.refused = 0;
    },
  };
}
const calm = (page: Page) => page.waitForLoadState('networkidle');
const menuLink = (page: Page, name: string) =>
  page
    .getByRole('navigation', { name: az.shell.mainNav })
    .getByRole('link', { name, exact: true })
    .click();

let farmId = '';
const people: Record<
  'manager' | 'leaver',
  { name: string; key: string; off: () => Promise<unknown> }
> = {
  manager: { name: '', key: '', off: () => Promise.resolve() },
  leaver: { name: '', key: '', off: () => Promise.resolve() },
};
test.beforeAll(async () => {
  const owner = await signInApi('sahib');
  farmId = (await farmNamed(owner, 'Demo Bağı')).id;
  const platform = await signInPlatform();
  people.manager = await newUser(owner, platform, 'bs5sessiya', 'MANAGER');
  people.leaver = await newUser(owner, platform, 'bs5geden', 'MANAGER');
});
test.afterAll(async () => {
  await people.manager.off();
  // Already off when its test passed: a second time changes nothing.
  await people.leaver.off().catch(() => undefined);
});

test('session: a reload and a token that ran out go unnoticed, in one tab and in two', async ({
  browser,
}) => {
  const ui = await signIn(browser, people.manager.key, farmId);
  const { page } = ui;
  ui.allow(['401 me']);
  const context = page.context();

  await test.step('a reload', async () => {
    await ui.open('/finance?tab=opex');
    await page.reload();
    await calm(page);
    await expect(page.getByRole('button', { name: az.finance.tabs.opex.label })).toBeVisible();
    expect(new URL(page.url()).search).toBe('?tab=opex');
    expect(ui.problems).toEqual([]);
  });

  const tokens = await watchTokens(context);
  await ui.open('/registry/customers');

  await test.step('many requests at once: one renewal', async () => {
    await tokens.expire();
    await menuLink(page, az.shell.nav.dashboard);
    await expect.poll(() => tokens.count.renewals).toBe(1);
    await calm(page);
    expect(tokens.count.refused, 'several requests met the old token').toBeGreaterThan(1);
    expect(tokens.count.renewals).toBe(1);
    await expect(page.getByText(az.common.states.errorTitle)).toHaveCount(0);
    await expect(loginForm(page)).toHaveCount(0);
  });

  await test.step('two tabs at once: both go on', async () => {
    const second = await context.newPage();
    await second.goto('/registry/customers');
    await calm(second);
    await menuLink(page, az.shell.nav.orchards);
    await calm(page);
    await tokens.expire();
    await Promise.all([
      menuLink(page, az.shell.nav.fieldWork),
      menuLink(second, az.shell.nav.materials),
    ]);
    await expect.poll(() => tokens.count.renewals, { timeout: 30_000 }).toBe(2);
    for (const [tab, path] of [
      [page, '/field-work'],
      [second, '/materials'],
    ] as const) {
      await calm(tab);
      expect(new URL(tab.url()).pathname).toBe(path);
      await expect(loginForm(tab)).toHaveCount(0);
      await expect(tab.getByText(az.common.states.errorTitle)).toHaveCount(0);
      // The cookie both share is still good.
      await tab.reload();
      await calm(tab);
      expect(new URL(tab.url()).pathname).toBe(path);
    }
    await second.close();
  });
  await context.close();
});

test('session: a form keeps its text over a renewal and saves once', async ({ browser }) => {
  const api = await signInApi('sahib');
  const ui = await signIn(browser, people.manager.key, farmId);
  const { page, dialog } = ui;
  const tokens = await watchTokens(page.context());
  const name = `BS5 Forma ${TAG}`;
  const note = 'yarımçıq qeyd, hələ yazılır';
  await ui.open('/registry/suppliers');
  await page.getByRole('button', { name: az.registry.form.newTitle.SUPPLIER, exact: true }).click();
  await ui.field(az.registry.form.name).fill(name);
  await ui.field(az.registry.form.note).fill(note);

  // Coming back to the window reads `/auth/me` again: the old token is refused and renewed behind the open form.
  await tokens.expire();
  await page.evaluate(() =>
    document.dispatchEvent(new Event('visibilitychange', { bubbles: true })),
  );
  await expect.poll(() => tokens.count.renewals).toBe(1);
  await calm(page);
  await expect(ui.field(az.registry.form.name)).toHaveValue(name);
  await expect(ui.field(az.registry.form.note)).toHaveValue(note);

  // And the token runs out right before the save.
  await tokens.expire();
  await ui.save(az.common.actions.add);
  expect(tokens.count.renewals).toBe(1);
  const saved = await api.list<{ id: string; name: string; note: string | null }>(
    `/parties?farmId=${farmId}&type=SUPPLIER&q=${encodeURIComponent(name)}`,
  );
  expect(saved.map((row) => [row.name, row.note])).toEqual([[name, note]]);
  await expect(dialog).toHaveCount(0);
  for (const { id } of saved)
    await remove(await tokenOf('sahib'), `/parties/${id}?farmId=${farmId}`);
  await page.context().close();
});

test('network: a save whose answer is lost says so, and its repeat makes one record', async ({
  browser,
}) => {
  const api = await signInApi('sahib');
  const farm = await newFarm(api, `BS5 Şəbəkə ${TAG}`);
  try {
    const supplier = `BS5 Satıcı ${TAG}`;
    await api.create('/parties', { farmId: farm.id, name: supplier, type: 'SUPPLIER' });
    const category = `BS5 Xərc ${TAG}`;
    await api.create('/fin-categories', { farmId: farm.id, name: category, type: 'EXPENSE' });
    const ui = await signIn(browser, 'sahib', farm.id);
    const { page, dialog } = ui;
    const ex = az.finance.expenseForm;
    const events = () =>
      api.list<{ amount: number }>(`/finance/events?farmId=${farm.id}&kind=EXPENSE`);

    await ui.open('/finance?tab=opex');
    await page.getByRole('button', { name: az.finance.tabs.opex.action, exact: true }).click();
    await ui.pick(ex.category, category);
    await ui.pick(ex.party, supplier);
    const amount = dialog.getByRole('textbox', { name: starts(ex.amount) }).first();
    await amount.fill('12,34');
    await ui.button(ex.pay.RETRO).click();

    // First the request never leaves, then it is written and only the answer is lost.
    let lost: 'request' | 'answer' | null = 'request';
    await page.route('**/v1/finance/events', async (route) => {
      if (route.request().method() !== 'POST' || lost === null) return route.fallback();
      if (lost === 'answer') await route.fetch();
      return route.abort('connectionreset');
    });
    const refused = page.getByText(az.common.errors.network);
    await ui.press(ex.save);
    await expect(refused.first()).toBeVisible();
    await expect(amount).toHaveValue('12,34');
    expect(await events()).toHaveLength(0);

    lost = 'answer';
    await expect(refused).toHaveCount(0, { timeout: 20_000 });
    await ui.press(ex.save);
    await expect(refused.first()).toBeVisible();
    await expect(amount).toHaveValue('12,34');
    expect(await events()).toHaveLength(1);

    lost = null;
    await ui.save(ex.save);
    expect((await events()).map((row) => row.amount)).toEqual([1_234]);
    expect(ui.problems).toEqual([]);
    await page.context().close();
  } finally {
    await farm.archive();
  }
});

test('session: the sign-out of one tab closes the other', async ({ browser }) => {
  const ui = await signIn(browser, people.manager.key, farmId);
  const { page } = ui;
  const other = await page.context().newPage();
  await other.goto('/orchards');
  await calm(other);
  await page.getByRole('button', { name: az.auth.logout, exact: true }).click();
  await expect(loginForm(page)).toBeVisible();
  await expect(loginForm(other)).toBeVisible();
  for (const tab of [page, other]) {
    await tab.goto('/orchards');
    await expect(loginForm(tab)).toBeVisible();
  }
  await page.context().close();
});

test('session: a user the Owner switches off is put out and told why', async ({ browser }) => {
  const { name } = people.leaver;
  const leaver = await signIn(browser, people.leaver.key, farmId);
  const { page } = leaver;
  await leaver.open('/orchards');

  const owner = await signIn(browser, 'sahib', farmId);
  await owner.open('/registry/users');
  const toggle = owner.page.getByRole('switch', { name: put(az.registry.toggleActive, { name }) });
  await toggle.click();
  await owner.page
    .getByRole('button', { name: az.registry.deactivate.confirm, exact: true })
    .click();
  await expect(toggle).not.toBeChecked();

  await menuLink(page, az.shell.nav.finance);
  await expect(loginForm(page)).toBeVisible();
  await page.locator('input[type=email]').fill(`${people.leaver.key}.${TRACK}@shoomla.az`);
  await loginForm(page).fill('demo1234');
  await page.locator('button[type=submit]').click();
  await expect(page.getByText(az.auth.deactivated)).toBeVisible();
  for (const each of [page, owner.page]) await each.context().close();
});
