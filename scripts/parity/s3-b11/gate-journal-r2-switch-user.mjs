// Gate S3 B11c round 2 (G-10): sahib selects Şamaxı Bağı (and then «Bütün bağlar») and signs out; operator@ (Quba
// only) signs in on the same page: which farm id does the journal request carry, and what does the journal show?
// Usage: node scripts/parity/s3-b11/gate-journal-r2-switch-user.mjs
import { APP_URL, chromium, openApp } from '../proto.mjs';

const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const SECTION = 'section:has(h2:text-is("Qəbz jurnalı"))';
const state = (p) =>
  p.evaluate(() => {
    const s = [...document.querySelectorAll('section')].find((x) => x.querySelector('h2')?.innerText === 'Qəbz jurnalı');
    if (!s) return 'no journal';
    const rows = [...s.querySelectorAll('tbody tr')];
    return { cnt: [...s.querySelectorAll('span')].find((x) => / qəbz$/.test(x.innerText))?.innerText ?? null, n: rows.length, ids: rows.map((e) => e.children[0].innerText).slice(0, 8) };
  });
try {
  for (const farm of ['Şamaxı Bağı', 'Bütün bağlar']) {
    const p = await openApp(browser, '/materials', 1280, 900, 'sahib@shoomla.az');
    const urls = [];
    p.on('request', (r) => { if (/\/tara\/receipts\?/.test(r.url())) urls.push(r.url().replace(/^.*\/tara/, '/tara')); });
    await p.getByRole('button', { name: 'Tara', exact: true }).click();
    await p.waitForTimeout(1200);
    await p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar/ }).first().click();
    await p.waitForTimeout(300);
    await p.getByText(farm, { exact: true }).last().click();
    await p.waitForTimeout(1000);
    show(`U sahib on ${farm}`, await state(p));
    await p.getByRole('button', { name: 'Çıxış' }).first().click();
    await p.waitForTimeout(1500);
    urls.length = 0;
    await p.goto(APP_URL + '/materials');
    await p.getByLabel('E-poçt').fill('operator@shoomla.az');
    await p.getByLabel('Parol').fill('demo1234');
    await p.getByRole('button', { name: 'Daxil ol' }).click();
    await p.waitForLoadState('networkidle');
    await p.waitForTimeout(800);
    const tab = p.getByRole('button', { name: 'Tara', exact: true });
    if (await tab.count()) await tab.click();
    await p.waitForTimeout(1500);
    show(`U operator after sahib on ${farm}`, { ...(await state(p)), requests: urls, farmButton: await p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar/ }).first().innerText().catch(() => null) });
    await p.context().close();
  }
} finally {
  await browser.close();
}
