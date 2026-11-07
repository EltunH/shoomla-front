// Gate A3-PR R: roles. App: «Yenidən əkin» buttons per demo login on Alma «1-ci kvartal» › Tarixçə, and a Menecer save.
// Prototype: qa-baxis@qa.az (view role) on the QA-SEZON Armud row 5 entry: open, save, toast.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pr/gate-r/roles.mjs
import { chromium } from '@playwright/test';
import { measure, openSide, show, toasts } from './lib.mjs';

const browser = await chromium.launch();
try {
  for (const email of ['menecer@shoomla.az', 'baxis@shoomla.az', 'aqronom@shoomla.az', 'operator@shoomla.az', 'muhasib@shoomla.az']) {
    const { p, entry } = await openSide(browser, 'app', 1280, 'open', email);
    await p.waitForTimeout(500);
    const n = await p.getByRole('button', { name: /^Yenidən əkin$/ }).count();
    show(`A ${email}`, { url: p.url().replace('http://localhost:5173', ''), replantButtons: n });
    if (email.startsWith('menecer') && n) {
      await entry().click();
      await p.waitForTimeout(800);
      await p.locator('button', { hasText: /^Əkildi qeyd et$/ }).last().click();
      await p.waitForTimeout(900);
      show('A menecer save', { toasts: await toasts(p), open: Boolean(await measure(p)) });
    }
    await p.context().close();
  }
  for (const email of ['qa-baxis@qa.az']) {
    const { p, entry } = await openSide(browser, 'proto', 1280, 'open', email).catch((e) => ({ err: e.message.split('\n')[0] }));
    if (!p) {
      show(`P ${email}`, 'could not reach the row detail');
      continue;
    }
    const n = await p.getByRole('button', { name: /Yenidən əkin/ }).count();
    show(`P ${email} entry buttons`, n);
    if (n) {
      await entry().click();
      await p.waitForTimeout(600);
      show(`P ${email} dialog`, Boolean(await measure(p)));
      await p.locator('button', { hasText: /^Əkildi qeyd et$/ }).last().click();
      await p.waitForTimeout(500);
      show(`P ${email} after save`, { toasts: await toasts(p), open: Boolean(await measure(p)) });
    }
    await p.context().close();
  }
} finally {
  await browser.close();
}
