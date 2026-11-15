// Gate RP round 1, prototype at 390 (owner data + Bakı Marketləri ASC on Quba switched off in this session only):
// the card of an inactive party in one orchard and in «Bütün bağlar», the detail and the delete dialog from a card.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/gate-registry-parties-rp/proto-390-dialogs.mjs
import { chromium, log, openProto, settle } from './lib.mjs';

const browser = await chromium.launch();
const cards = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('main div')]
      .filter((d) => d.style.cursor === 'pointer' && d.innerText.includes('\n') && /border-radius: 12px/.test(d.getAttribute('style')))
      .slice(0, 3)
      .map((d) => `${d.innerText.replace(/\n/g, ' / ')} | ${window.__st(d).box} | op ${getComputedStyle(d).opacity}`),
  );
const card = (p) =>
  p.evaluate(() => {
    const ov = [...document.querySelectorAll('div')]
      .filter((d) => getComputedStyle(d).position === 'fixed' && /rgba\(15, 23, 42, 0\.5\)/.test(getComputedStyle(d).backgroundColor))
      .at(-1);
    const c = ov?.firstElementChild;
    return c && { box: window.__st(c).box, text: c.innerText.split('\n').filter(Boolean), overflow: `${document.documentElement.scrollWidth}/${innerWidth}` };
  });
async function goReg(p, sub) {
  await p.locator('button:visible').first().click();
  await p.locator('.agri-nav', { hasText: 'Reyestr' }).waitFor();
  const subItem = p.locator('aside div', { hasText: new RegExp(`^${sub}$`) }).last();
  if (!(await subItem.isVisible().catch(() => false))) {
    await p.locator('.agri-nav', { hasText: 'Reyestr' }).click();
    await subItem.waitFor();
  }
  await subItem.dispatchEvent('click');
  await p.locator('main', { hasText: sub }).first().waitFor();
  await p.mouse.click(380, 600).catch(() => {});
  await settle(p);
}
try {
  const p = await openProto(browser, 390, {
    mutate: (u) => {
      u.userRegOff = { ...(u.userRegOff || {}), 'customers|Bakı Marketləri ASC|f1': 1 };
    },
  });
  await goReg(p, 'Müştərilər');
  log('Quba cards', await cards(p));
  await p.locator('main div[style*="border-radius: 12px"]', { hasText: 'Aaf Meyvə MMC' }).first().click();
  await p.getByText('Balans — canlı').waitFor();
  await settle(p);
  log('detail 390', await card(p));
  await p.locator('button:visible').filter({ hasText: /^Sil$/ }).last().click();
  await p.getByText('Silinsin?').waitFor();
  await settle(p);
  log('delete 390', await card(p));
  await p.locator('button:visible').filter({ hasText: /^Ləğv et$/ }).last().click();
  await settle(p);
  await p.locator('button').filter({ hasText: /Quba Bağı/ }).first().click();
  await p.getByText('Bütün bağlar', { exact: true }).last().click();
  await p.locator('main', { hasText: 'yalnız baxış' }).first().waitFor();
  await settle(p);
  log('Bütün bağlar cards', await cards(p));
} catch (error) {
  console.error('FAILED', error);
  process.exitCode = 1;
} finally {
  await browser.close();
}
