// Gate S3 B11c round 2 (G-10, I-1, I-2, I-8, I-18): the journal per user scope. For each login: the counter, rows,
// «Qəbz yoxdur.» / no-match text, the farm switcher options, a detail; then direct API calls with the page's own token
// (captured from the app's request): the list with another farm's `farmId`, a detail outside the scope (403?), a
// detail inside it. Also the balance head figures next to the journal (B11b unchanged by the new seed).
// Usage: node scripts/parity/s3-b11/gate-journal-r2-scope.mjs [width]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const SECTION = 'section:has(h2:text-is("Qəbz jurnalı"))';
const state = (p) =>
  p.evaluate(() => {
    const s = [...document.querySelectorAll('section')].find((x) => x.querySelector('h2')?.innerText === 'Qəbz jurnalı');
    if (!s) return 'no journal';
    const rows = [...s.querySelectorAll('tbody tr')];
    return {
      cnt: [...s.querySelectorAll('span')].find((x) => / qəbz$/.test(x.innerText))?.innerText ?? null,
      n: rows.length,
      ids: rows.map((e) => e.children[0].innerText),
      empty: [...s.querySelectorAll('p')].map((x) => x.innerText).filter((x) => /qəbz/i.test(x)),
      thead: !!s.querySelector('thead')?.offsetParent,
      filters: [...s.querySelectorAll('input, select')].length,
      more: [...s.querySelectorAll('button')].map((b) => b.innerText).find((x) => /^Daha çox/.test(x)) ?? null,
    };
  });
const balanceHead = (p) =>
  p.evaluate(() => {
    const s = [...document.querySelectorAll('section')].find((x) => x.querySelector('h2')?.innerText === 'Balans — kimdə nə var');
    return s ? s.children[0].innerText.replace(/\n+/g, ' | ') : null;
  });
async function farmOptions(p) {
  const btn = p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar|Test Bağı/ }).first();
  if (!(await btn.count())) return null;
  await btn.click();
  await p.waitForTimeout(300);
  const opts = await p.evaluate(() => [...document.querySelectorAll('[role="menuitem"], [role="option"], [role="menuitemradio"]')].map((e) => e.innerText.trim()));
  await p.keyboard.press('Escape');
  await p.waitForTimeout(200);
  return opts;
}
async function setFarm(p, name) {
  await p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar/ }).first().click();
  await p.waitForTimeout(300);
  await p.getByText(name, { exact: true }).last().click();
  await p.waitForTimeout(1000);
}
const api = (p, auth, path) =>
  p.evaluate(async ([auth, path]) => {
    const r = await fetch(path, { headers: { Authorization: auth } });
    const j = await r.json().catch(() => null);
    return { status: r.status, total: j?.total ?? j?.data?.total, matched: j?.matched ?? j?.data?.matched, ids: (j?.rows ?? j?.data?.rows)?.map((x) => x.id), err: j?.error?.code };
  }, [auth, path]);

try {
  for (const email of ['sahib@shoomla.az', 'operator@shoomla.az', 'yeni@shoomla.az', 'menecer@shoomla.az', 'baxis@shoomla.az', 'muhasib@shoomla.az']) {
    const p = await openApp(browser, '/materials', width, 900, email);
    let auth = null;
    let base = null;
    p.on('request', (r) => {
      if (/\/tara\/receipts/.test(r.url()) && r.headers().authorization) {
        auth = r.headers().authorization;
        base = r.url().replace(/\/tara\/receipts.*$/, '');
      }
    });
    await p.waitForTimeout(1000);
    const tab = p.getByRole('button', { name: 'Tara', exact: true });
    if (!(await tab.count())) { show(`R ${email}`, { url: p.url() }); await p.context().close(); continue; }
    await tab.click();
    await p.waitForTimeout(1800);
    show(`R ${email} farms`, await farmOptions(p));
    show(`R ${email} journal`, await state(p));
    show(`R ${email} balance head`, await balanceHead(p));
    if (email === 'sahib@shoomla.az' && width >= 960) {
      for (const f of ['Şamaxı Bağı', 'Bütün bağlar', 'Quba Bağı']) {
        await setFarm(p, f);
        show(`R sahib ${f}`, await state(p));
        show(`R sahib ${f} balance head`, await balanceHead(p));
      }
    }
    if (auth) {
      for (const path of ['/tara/receipts?limit=100', '/tara/receipts?farmId=f1&limit=100', '/tara/receipts?farmId=f2&limit=100', '/tara/receipts/TA-031', '/tara/receipts/TA-014', '/tara/receipts/TA-012', '/tara/receipts/TA-999'])
        show(`API ${email} ${path}`, await api(p, auth, base + path));
    } else show(`API ${email}`, 'no receipts request seen');
    await p.context().close();
  }
} finally {
  await browser.close();
}
