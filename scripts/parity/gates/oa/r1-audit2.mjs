// OA gate round 1: focused probe of the audit detail close (Q679 b) and the export drawer close, mock, Sahib.
// Usage: timeout 280 node scripts/parity/gates/oa/r1-audit2.mjs <width>
import { go, overflow, pickFarm, show, wait } from '../bg5/lib.mjs';
import { launch } from '../bg5/lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n').slice(0, 12).join(' / ').slice(0, 900));
  }
};
const browser = await launch();
try {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await context.newPage();
  const reads = [];
  page.on('response', (r) => {
    const u = new URL(r.url());
    if (u.pathname === '/v1/audit' || u.pathname === '/v1/exports/preview') reads.push(`${r.status()} ${u.pathname}${u.search.replace(/from=[^&]+&to=[^&]+&?/, '')}`);
  });
  await page.goto('http://localhost:5173/login');
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await page.waitForLoadState('networkidle');
  await wait(page, 800);
  await go(page, '/audit');
  await pickFarm(page, 'Bütün bağlar');
  const focusOf = () =>
    page.evaluate(() => {
      const a = document.activeElement;
      const views = [...document.querySelectorAll('main button[aria-label="Ətraflı bax"]')];
      return `${a?.tagName} ${a?.getAttribute('aria-label') ?? a?.textContent?.trim().slice(0, 20)} viewIndex=${views.indexOf(a)}`;
    });
  await step('detail', async () => {
    const views = page.locator('main button[aria-label="Ətraflı bax"]');
    show('rows / views', `${await page.locator('main table tbody tr').count()} / ${await views.count()}`);
    show('view box', await views.first().evaluate((e) => {
      const r = e.getBoundingClientRect();
      const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} top=${top?.tagName}.${(top?.className ?? '').toString().slice(0, 60)} vis=${getComputedStyle(e).visibility}`;
    }));
    await views.first().scrollIntoViewIfNeeded();
    await views.first().click({ timeout: 8000 });
    await wait(page, 700);
    const d = page.getByRole('dialog').first();
    show('detail open', `${await page.getByRole('dialog').count()} ${await d.getAttribute('aria-label')} ${(await d.innerText()).split('\n')[0]}`);
    show('detail box', await d.boundingBox());
    await page.keyboard.press('Escape');
    await wait(page, 700);
    show('after Escape', `${await page.getByRole('dialog').count()} dialogs, focus ${await focusOf()}`);
    await views.first().click({ timeout: 8000 });
    await wait(page, 700);
    const b = await page.getByRole('dialog').first().boundingBox();
    // A point outside the card: left of it at 1280, below it at 390 (else the top band).
    const x = b.x > 40 ? 10 : Math.round(b.x + b.width / 2);
    const y = b.x > 40 ? 450 : b.y + b.height + 10 < 900 ? Math.round(b.y + b.height + 8) : 5;
    await page.mouse.click(x, y);
    await wait(page, 700);
    show(`after outside click ${x},${y}`, `${await page.getByRole('dialog').count()} dialogs, focus ${await focusOf()}`);
    await views.first().click({ timeout: 8000 });
    await wait(page, 700);
    for (let i = 0; i < 3; i += 1) await page.keyboard.press('Tab');
    show('Tab ×3 inside', await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]')));
    await page.getByRole('dialog').first().getByRole('button', { name: /Bağla/ }).first().click();
    await wait(page, 600);
    show('after ×', `${await page.getByRole('dialog').count()} dialogs, focus ${await focusOf()}`);
  });
  await step('export close', async () => {
    reads.length = 0;
    await page.getByRole('button', { name: 'İxrac' }).first().click();
    await wait(page, 900);
    const d = page.getByRole('dialog').last();
    await d.getByRole('combobox').first().selectOption('audit');
    await wait(page, 1200);
    show('hint all', (await d.innerText()).split('\n').find((l) => /Audit jurnalı —/.test(l)) ?? 'none');
    show('focus in drawer', await page.evaluate(() => `${document.activeElement?.tagName} ${document.activeElement?.getAttribute('role')} ${document.activeElement?.getAttribute('aria-expanded')}`));
    await page.keyboard.press('Escape');
    await wait(page, 700);
    show('after Escape 1', await page.getByRole('dialog').count());
    if (await page.getByRole('dialog').count()) {
      await page.getByRole('dialog').last().locator('h2').first().click();
      await page.keyboard.press('Escape');
      await wait(page, 700);
      show('after Escape on the title', await page.getByRole('dialog').count());
    }
    if (await page.getByRole('dialog').count()) {
      await page.mouse.click(5, 450);
      await wait(page, 700);
      show('after outside click', await page.getByRole('dialog').count());
    }
    if (await page.getByRole('dialog').count()) {
      await page.getByRole('dialog').last().getByRole('button', { name: /Bağla|İmtina/ }).first().click();
      await wait(page, 700);
      show('after the drawer close button', await page.getByRole('dialog').count());
    }
    show('reads', reads.splice(0));
  });
  await step('orchard', async () => {
    await pickFarm(page, 'Şamaxı Bağı');
    show('Şamaxı reads', reads.splice(0));
    show('Şamaxı rows', await page.locator('main table tbody tr').count());
    await pickFarm(page, 'Quba Bağı');
    show('Quba reads', reads.splice(0));
    await page.getByRole('button', { name: 'İxrac' }).first().click();
    await wait(page, 900);
    const d = page.getByRole('dialog').last();
    await d.getByRole('combobox').first().selectOption('audit');
    await wait(page, 1200);
    show('hint Quba', (await d.innerText()).split('\n').find((l) => /Audit jurnalı —/.test(l)) ?? 'none');
    show('export reads', reads.splice(0));
    await d.getByRole('button', { name: /İxrac et/ }).click();
    await wait(page, 1500);
    await page.mouse.click(5, 450);
    await wait(page, 900);
    show('after file: dialogs', await page.getByRole('dialog').count());
    show('after file reads', reads.splice(0));
    show('Quba first row', await page.locator('main table tbody tr').first().innerText().then((t) => t.replace(/\s+/g, ' ').slice(0, 120)).catch(() => 'none'));
  });
  show('overflow', await overflow(page));
} finally {
  await browser.close();
}
