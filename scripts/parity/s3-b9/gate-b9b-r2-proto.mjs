// S3 B9b gate round 2 (prototype side), as gate-b9b-proto.mjs (Quba «Şaftalı · 2-ci kvartal» cut to 40 rows, so its
// «cərgə 1–50» Parsinka place of 200 000 ədəd is an orphan). Part remnant: a qty that leaves at most 0.004 in the field
// (P:10255 / P:10273 `q<=rem+0.004` moves the whole row) and a qty of at most 0.004 (P:10254 `rem<=0.004` moves nothing).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b9/gate-b9b-r2-proto.mjs [width] remnant
import { chromium, openFin, toasts, show } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const KV = 'u1783072692380';
const cut = (u) => {
  const kv = u.userKvartals[KV];
  kv.rows = 40;
  kv.rowGroups = [{ ...kv.rowGroups[0], count: 40 }];
};
async function open() {
  const p = await openFin(browser, width, { farm: 'Quba Bağı', noNav: true, mutate: cut });
  await p.locator('.agri-nav', { hasText: 'Materiallar' }).first().click();
  await p.waitForTimeout(900);
  return p;
}
const fieldCard = (p) => p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => e.offsetParent && /^Sahədə işlək\n/.test(e.innerText.trim()) && e.innerText.length < 60).map((e) => e.innerText.replace(/\s+/g, ' '))[0] ?? null);
const parsinka = (p) => p.evaluate(() => {
  const row = [...document.querySelectorAll('.agri-row')].find((e) => /Parsinka \(stolba\)/.test(e.innerText) && /yer/.test(e.innerText) && e.offsetParent);
  return row ? row.parentElement.innerText.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 8) : null;
});

try {
  for (const [action, v] of [['return', '199999.997'], ['loss', '0.004'], ['return', '0.002']]) {
    const p = await open();
    const before = await fieldCard(p);
    await p.locator('.agri-row').filter({ hasText: 'Parsinka (stolba)' }).filter({ hasText: 'diqqət' }).first().click();
    await p.waitForTimeout(400);
    await p.getByText(action === 'return' ? 'anbara qaytar' : 'ziyan yaz', { exact: true }).first().click();
    await p.waitForTimeout(400);
    await p.locator('input[type="number"]').last().fill(v);
    await p.waitForTimeout(200);
    await p.getByRole('button', { name: action === 'return' ? 'Anbara qaytar' : 'Ziyan yaz', exact: true }).last().click();
    await p.waitForTimeout(700);
    show(`R ${action} «${v}»`, {
      cardBefore: before,
      cardAfter: await fieldCard(p),
      toasts: await toasts(p),
      diqqet: await p.evaluate(() => [...document.querySelectorAll('span')].filter((e) => e.offsetParent && e.innerText.trim() === 'diqqət').length),
      parsinka: await parsinka(p),
    });
    await p.context().close();
  }
} finally {
  await browser.close();
}
