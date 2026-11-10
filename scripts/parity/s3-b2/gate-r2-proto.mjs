// S3 B2 gate round 2, prototype side (owner data): the movement detail amount style of a voided receipt (ÖD-050, out)
// and of a live one (ÖD-053, in), measured inside the open modal (G-6 re-check).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b2/gate-r2-proto.mjs [width]
import { chromium, openFin, show } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const amount = (p) =>
  p.evaluate(() => {
    const ovs = [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed' && e.innerText.trim() && e.getBoundingClientRect().width >= innerWidth - 2);
    const root = ovs.at(-1);
    if (!root) return null;
    const el = [...root.querySelectorAll('*')].find((e) => /₼$/.test(e.innerText?.trim() ?? '') && e.children.length === 0 && getComputedStyle(e).fontSize === '20px');
    if (!el) return null;
    const c = getComputedStyle(el);
    return `${el.innerText.trim()} ${c.fontSize}/${c.fontWeight} ${c.color} ${c.textDecorationLine}`;
  });
const p = await openFin(browser, width, { tab: 'Kassa', farm: 'Quba Bağı' });
for (const [chipName, doc] of [['ÖD — verilən', 'ÖD-050'], ['ÖD — alınan', 'ÖD-053']]) {
  await p.getByText(chipName, { exact: true }).first().click(); await p.waitForTimeout(500);
  await p.getByPlaceholder('hərəkətlərdə axtar…').fill(doc); await p.waitForTimeout(700);
  await p.locator('main tr.agri-row').first().click(); await p.waitForTimeout(500);
  show(`detail ${doc}`, await amount(p));
  await p.getByRole('button', { name: 'Bağla' }).last().click().catch(() => {}); await p.waitForTimeout(300);
}
await browser.close();
