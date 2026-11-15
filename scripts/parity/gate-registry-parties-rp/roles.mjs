// Gate RP round 1, roles: who reaches the party lists, the detail block and buttons, the delete dialog, and «Bütün
// bağlar» (banners, rows) on both sides.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/gate-registry-parties-rp/roles.mjs proto|app
import { chromium, log, openApp, openProto, settle } from './lib.mjs';

const side = process.argv[2] ?? 'app';
const browser = await chromium.launch();
const mainText = (p, n = 9) =>
  p.evaluate((n) => document.querySelector('main')?.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, n), n);

async function protoRun(email) {
  const p = await openProto(browser, 1280, email ? { email } : {});
  const navs = (await p.locator('.agri-nav').allInnerTexts()).map((t) => t.trim());
  if (!navs.some((t) => /Reyestr/.test(t))) return log(`${email} navs (no Reyestr)`, navs);
  await p.locator('.agri-nav', { hasText: 'Reyestr' }).click();
  const sub = p.locator('aside div', { hasText: /^Müştərilər$/ }).last();
  await sub.waitFor({ timeout: 5000 }).catch(() => {});
  if (!(await sub.count())) return log(`${email} no Müştərilər sub`, await mainText(p));
  await sub.dispatchEvent('click');
  await settle(p);
  log(`${email} list`, await mainText(p));
  const first = p.locator('main table tbody tr').first().locator('td').first();
  if (await first.count()) {
    await first.click();
    await p.getByText('Balans — canlı').waitFor();
    await settle(p);
    log(
      `${email} detail buttons / rel`,
      await p.evaluate(() => {
        const ov = [...document.querySelectorAll('div')]
          .filter((d) => getComputedStyle(d).position === 'fixed' && /rgba\(15, 23, 42, 0\.5\)/.test(getComputedStyle(d).backgroundColor))
          .at(-1);
        const c = ov.firstElementChild;
        return { buttons: [...c.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => b.innerText.trim() || 'x'), rel: /Əlaqəli qeydlər/i.test(c.innerText) };
      }),
    );
    await p.evaluate(() => {
      const ov = [...document.querySelectorAll('div')]
        .filter((d) => getComputedStyle(d).position === 'fixed' && /rgba\(15, 23, 42, 0\.5\)/.test(getComputedStyle(d).backgroundColor))
        .at(-1);
      ov.firstElementChild.querySelector('button').click();
    });
    await settle(p);
  }
  const picker = p.locator('button').filter({ hasText: /Quba Bağı|Şamaxı|Bütün bağlar|Test|QA/ }).first();
  if (await picker.count()) {
    await picker.click();
    const all = p.getByText('Bütün bağlar', { exact: true }).last();
    if (await all.isVisible().catch(() => false)) {
      await all.click();
      await settle(p);
      log(`${email} Bütün bağlar`, await mainText(p, 12));
    } else log(`${email} no «Bütün bağlar» option`, null);
  }
  await p.context().close();
}

async function appRun(email) {
  const p = await openApp(browser, '/registry/customers', 1280, email);
  await settle(p);
  log(`${email} url / list`, [p.url(), ...(await mainText(p))]);
  const first = p.locator('main table tbody tr').first().getByRole('button').first();
  if (await first.isVisible().catch(() => false)) {
    await first.click();
    await p.getByRole('dialog').waitFor();
    await settle(p);
    log(
      `${email} detail buttons / rel`,
      await p.evaluate(() => {
        const d = document.querySelector('[role="dialog"]');
        return { buttons: [...d.querySelectorAll('button')].map((b) => b.innerText.trim() || b.getAttribute('aria-label')), rel: d.innerText.split('\n').filter(Boolean).slice(-8) };
      }),
    );
    const del = p.getByRole('dialog').getByRole('button', { name: /^Sil$/ });
    if (await del.isVisible().catch(() => false)) {
      await del.click();
      await p.getByText('Silinsin?').waitFor();
      await settle(p);
      log(`${email} delete dialog`, await p.evaluate(() => document.querySelector('[role="dialog"]').innerText.split('\n').filter(Boolean)));
    }
    await p.keyboard.press('Escape');
    await settle(p);
  }
  const picker = p.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first();
  if (await picker.isVisible().catch(() => false)) {
    await picker.click();
    const all = p.getByText('Bütün bağlar', { exact: true }).last();
    if (await all.isVisible().catch(() => false)) {
      await all.click();
      await settle(p);
      log(`${email} Bütün bağlar`, await mainText(p, 14));
    } else log(`${email} no «Bütün bağlar» option`, null);
  }
  await p.context().close();
}

try {
  const users =
    side === 'proto'
      ? [undefined, 'test@agroshefa.az', 'qa-muhasib@qa.az', 'qa-baxis@qa.az', 'qa-aqronom@qa.az', 'kamran@agroshefa.az']
      : ['muhasib@shoomla.az', 'menecer@shoomla.az', 'baxis@shoomla.az', 'aqronom@shoomla.az', 'operator@shoomla.az', 'teskilat@shoomla.az', 'bos@shoomla.az', 'sezonbaxis@shoomla.az'];
  for (const email of users) {
    try {
      await (side === 'proto' ? protoRun(email) : appRun(email));
    } catch (error) {
      log(`${email} FAILED`, String(error).slice(0, 300));
    }
  }
} finally {
  await browser.close();
}
