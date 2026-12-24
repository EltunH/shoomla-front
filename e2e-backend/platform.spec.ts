import { expect, test, type Page } from '@playwright/test';
import { az, day, plain, put, shownDay, signIn, signInApi, starts, TAG, TRACK } from './helpers';
import { admin, request, signInPlatform } from './platform';

// The Super Admin and one customer of this chain's own, from the first link to the suspension. The three demo organisations are
// not touched, and the administrator is never signed out: that would end every platform session, also the other runs'.
const NAME = `BS5 Müştəri ${TAG}`;
const OWNER = `BS5 Sahib ${TAG}`;
const KEY = `bs5musteri${TAG}`;
const MAIL = `${KEY}.${TRACK}@shoomla.az`;
const p = az.platform;

interface Organization {
  status: string;
  statusReason: string | null;
  farmLimit: number;
  licence: { paidUntil: string | null; daysLeft: number | null; lastPaidOn: string | null };
}
interface Live {
  session: { sessionId: string; orgId: string } | null;
}

test('platform: a customer from the first link to the suspension and back', async ({
  browser,
  baseURL,
}) => {
  const platform = await signInPlatform();
  let orgId = '';
  const org = () => platform<Organization>('GET', `/organizations/${orgId}`);

  const context = await browser.newContext();
  const page: Page = await context.newPage();
  const problems: string[] = [];
  page.on('response', (res) => {
    const { pathname } = new URL(res.url());
    if (res.status() >= 400 && pathname.startsWith('/v1/') && !pathname.endsWith('/auth/refresh'))
      problems.push(`${res.request().method()} ${pathname.split('/').at(-1)} ${res.status()}`);
  });
  page.on('console', (message) => {
    if (message.text().includes('does not match the contract')) problems.push(message.text());
  });
  const dialog = page.getByRole('dialog').last();
  const press = (label: string) => page.getByRole('button', { name: label, exact: true }).click();
  const inDialog = (label: string) => dialog.getByRole('button', { name: label, exact: true });
  const field = (label: string) => dialog.getByLabel(starts(label));
  const closed = () => expect(page.getByRole('dialog')).toHaveCount(0);
  const tab = (name: string) => page.getByRole('tab', { name, exact: true }).click();
  const menu = (name: string) =>
    page
      .getByRole('navigation', { name: az.shell.mainNav })
      .getByRole('link', { name, exact: true })
      .click();

  try {
    const farmName = `BS5 Bağ ${TAG}`;
    await test.step('the administrator makes a customer', async () => {
      await page.goto('/platform/login');
      await page.locator('input[type=email]').fill(admin().email);
      await page.locator('input[type=password]').fill(admin().password);
      await page.locator('button[type=submit]').click();
      await page
        .getByRole('link', { name: starts(p.nav.customers) })
        .first()
        .click();
      await press(p.customers.newBtn);
      await field(p.customers.create.name).fill(NAME);
      await field(p.customers.create.ownerName).fill(OWNER);
      await field(p.customers.create.ownerEmail).fill(MAIL);
      await inDialog(p.customers.create.submit).click();
      const link = new URL(await dialog.getByLabel(p.customers.create.inviteHeading).inputValue());
      await inDialog(p.common.close).last().click();
      await page.getByRole('button', { name: 'Bəli, bağla' }).click();
      await closed();

      // The owner opens the link and sets the password.
      const guest = await browser.newPage();
      await guest.goto(`${baseURL}${link.pathname}${link.search}`);
      const set = az.auth.setPassword;
      await guest.getByLabel(starts(set.newPassword)).fill('demo1234');
      await guest.getByLabel(starts(set.confirmPassword)).fill('demo1234');
      await guest.getByRole('button', { name: set.submit, exact: true }).click();
      await expect(guest.getByText(set.doneTitle)).toBeVisible();
      await guest.close();

      const [made] = await platform<{ id: string }[]>(
        'GET',
        `/organizations?q=${encodeURIComponent(NAME)}`,
      );
      orgId = made?.id ?? '';
      expect(await org()).toMatchObject({ status: 'ACTIVE', farmLimit: 1 });
    });

    await test.step('a payment carries the licence', async () => {
      await page.getByRole('searchbox').fill(NAME);
      await page.getByText(NAME).first().click();
      await page.waitForURL(`**/platform/customers/${orgId}`);
      await tab(p.profile.tabs.licence);
      await page
        .getByRole('button', { name: p.profile.licence.recordPayment, exact: true })
        .first()
        .click();
      await field(p.profile.payment.paidOn).fill(day());
      await field(p.profile.payment.amount).fill('250,50');
      await field(p.profile.licence.paidUntil).fill(day(30));
      await field(p.profile.payment.reference).fill(`BS5-${TAG}`);
      await inDialog(p.common.save).click();
      await closed();
      expect((await org()).licence).toEqual({
        ...{ paidUntil: day(30), daysLeft: 30, lastPaidOn: day() },
      });
      await expect(async () => {
        const text = plain(await page.locator('main').innerText());
        for (const piece of ['250,50 ₼', shownDay(day(30)), `BS5-${TAG}`])
          expect(text).toContain(piece);
      }).toPass();
    });

    const owner = await signInApi(KEY);
    const farm = await owner.create('/farms', { name: farmName, location: 'Quba' });
    const customer = await signIn(browser, KEY, farm.id);
    const newOrchard = async (who: Page, name: string) => {
      await who.getByRole('button', { name: starts(az.shell.farmSwitcher) }).click();
      await who.getByText(az.shell.farmCreate.open, { exact: true }).click();
      const form = who.getByRole('dialog').last();
      await form.getByLabel(starts(az.shell.farmCreate.name)).fill(name);
      await form.getByLabel(starts(az.shell.farmCreate.region)).fill('Qusar');
      await form.getByRole('button', { name: az.shell.farmCreate.save, exact: true }).click();
      return form;
    };

    await test.step('the orchard limit: refused in words, raised, taken', async () => {
      customer.allow(['422 farms']);
      const form = await newOrchard(customer.page, `${farmName} 2`);
      await expect(form.getByText(az.shell.farmCreate.limit)).toBeVisible();
      await form.getByRole('button', { name: az.shell.farmCreate.cancel, exact: true }).click();
      await customer.page.getByRole('button', { name: 'Bəli, bağla' }).click();
      expect(await owner.list('/farms')).toHaveLength(1);

      await press(p.profile.licence.changeLimit);
      await dialog.locator('input[type=number]').fill('2');
      await field(p.profile.reason).fill('BS5 ikinci bağ');
      await inDialog(p.common.save).click();
      await closed();
      expect((await org()).farmLimit).toBe(2);

      const again = await newOrchard(customer.page, `${farmName} 2`);
      await expect(again).toHaveCount(0);
      expect(await owner.list('/farms')).toHaveLength(2);
      expect(customer.problems).toEqual([]);
    });

    await test.step('the support session: seen by its strip, still under the rules', async () => {
      // One live session per administrator: another run may be inside.
      await expect
        .poll(async () => (await platform<Live>('GET', '/session')).session, {
          timeout: 4 * 60_000,
          intervals: [5_000],
        })
        .toBeNull();
      await press(p.profile.actions.enter);
      const strip = page.getByRole('status').filter({ hasText: 'Shoomla dəstək' });
      await expect(strip).toContainText(az.auth.supportBar.modeB);
      await expect(page.getByRole('button', { name: starts(az.shell.farmSwitcher) })).toBeVisible();
      expect((await platform<Live>('GET', '/session')).session?.orgId).toBe(orgId);
      // The customer's own screen carries no strip.
      await customer.open('/');
      await expect(customer.page.getByText('Shoomla dəstək')).toHaveCount(0);

      // Refused inside: an orchard over the limit and the end of the only owner.
      const form = await newOrchard(page, `${farmName} 3`);
      await expect(form.getByText(az.shell.farmCreate.limit)).toBeVisible();
      await form.getByRole('button', { name: az.shell.farmCreate.cancel, exact: true }).click();
      await page.getByRole('button', { name: 'Bəli, bağla' }).click();
      await menu(az.shell.nav.registry);
      await page.getByRole('link', { name: az.registry.system.tabs.users, exact: true }).click();
      const toggle = page.getByRole('switch', {
        name: put(az.registry.toggleActive, { name: OWNER }),
      });
      await toggle.click();
      await press(az.registry.deactivate.confirm);
      await expect(page.getByText(az.common.errors.lastOwner)).toBeVisible();
      await page.keyboard.press('Escape');
      await closed();
      await expect(toggle).toBeChecked();
      expect(problems.splice(0)).toEqual(['POST farms 422', 'POST deactivate 409']);

      await press(p.session.end);
      await inDialog(p.session.end).click();
      await page.waitForURL('**/platform');
      await expect(strip).toHaveCount(0);
      expect((await platform<Live>('GET', '/session')).session).toBeNull();
    });

    const status = async (open: string, next: string, reason: string) => {
      await press(open);
      await dialog.getByRole('combobox').selectOption(next);
      await field(p.profile.reason).fill(reason);
      await dialog.locator('button[type=submit]').click();
      await closed();
      expect(await org()).toMatchObject({ status: next, statusReason: reason });
    };
    await test.step('suspended: the open tab and a new sign-in say so and why', async () => {
      await page
        .getByRole('link', { name: starts(p.nav.customers) })
        .first()
        .click();
      await page.getByRole('searchbox').fill(NAME);
      await page.getByText(NAME).first().click();
      const reason = `BS5 ödəniş yoxdur ${TAG}`;
      await status(p.profile.actions.suspend, 'SUSPENDED', reason);

      const tabOpen = customer.page;
      await tabOpen
        .getByRole('navigation', { name: az.shell.mainNav })
        .getByRole('link', { name: az.shell.nav.finance, exact: true })
        .click();
      const why = put(az.auth.suspended.reason, { reason });
      await expect(tabOpen.getByText(az.auth.suspended.title)).toBeVisible();
      await expect(tabOpen.getByText(why)).toBeVisible();

      const fresh = await browser.newPage();
      await fresh.goto('/login');
      await fresh.locator('input[type=email]').fill(MAIL);
      await fresh.locator('input[type=password]').fill('demo1234');
      await fresh.locator('button[type=submit]').click();
      await expect(fresh.getByText(az.auth.suspended.title)).toBeVisible();
      await expect(fresh.getByText(why)).toBeVisible();

      await status(p.profile.actions.activate, 'ACTIVE', 'BS5 ödəniş alındı');
      for (const each of [fresh, tabOpen]) {
        await each.locator('input[type=email]').fill(MAIL);
        await each.locator('input[type=password]').fill('demo1234');
        await each.locator('button[type=submit]').click();
        await each.waitForURL((url) => url.pathname !== '/login');
        await expect(
          each.getByRole('button', { name: starts(az.shell.farmSwitcher) }),
        ).toBeVisible();
        await each.context().close();
      }
    });
    expect(problems).toEqual([]);
  } finally {
    const { session } = await platform<Live>('GET', '/session');
    if (session && session.orgId === orgId)
      await platform('POST', `/organizations/${orgId}/sessions/${session.sessionId}/end`);
    // An organisation has no delete: it stays shut.
    if (orgId)
      await platform('PATCH', `/organizations/${orgId}/status`, {
        ...{ status: 'SUSPENDED', reason: 'BS5 sınağı bitdi' },
      });
    await context.close();
  }
  // Shut again: nobody of the chain's customer gets in.
  expect(
    await request('POST', '/auth/login', {
      body: { email: MAIL, password: 'demo1234' },
      refused: true,
    }),
  ).toMatchObject({ status: 403, error: { rule: '3.1-suspended' } });
});
