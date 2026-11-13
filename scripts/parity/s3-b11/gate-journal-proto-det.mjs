// Gate S3 B11c (round 1), prototype: «Tara qəbzi — {id}» rows for given receipt ids in «Bütün bağlar» (P:11590-11609),
// and the read-only roles' view of the journal (P:3103, P:7864-7878).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b11/gate-journal-proto-det.mjs [ids comma list] [width]
import { chromium } from '../a3-pl/gate/h.mjs';
import { openFin, LOGINS } from '../fin-a/lib.mjs';

const ids = (process.argv[2] ?? 'TA-007,TA-008,TA-011,TA-013,TA-016,TA-033').split(',');
const width = Number(process.argv[3] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const toMat = async (p) => {
  if (width < 820) { await p.locator('button:visible').first().click(); await p.waitForTimeout(500); }
  const nav = p.locator('.agri-nav', { hasText: 'Materiallar & Anbar' });
  if (!(await nav.count())) return false;
  await nav.click();
  await p.waitForTimeout(800);
  await p.getByRole('button', { name: /^Tara$/ }).first().click();
  await p.waitForTimeout(700);
  return true;
};
const rows = (p) => p.evaluate(() => {
  const ov = [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed' && /Tara qəbzi — /.test(e.innerText) && e.getBoundingClientRect().width >= innerWidth - 2).at(-1);
  if (!ov) return null;
  const c = ov.firstElementChild; const r = c.getBoundingClientRect();
  return { box: `${Math.round(r.width)}x${Math.round(r.height)}`, rows: [...c.querySelectorAll('div')].filter((d) => d.children.length === 2 && getComputedStyle(d).justifyContent === 'space-between').map((d) => { const k = d.children[0].getBoundingClientRect(); const v = d.children[1].getBoundingClientRect(); return `${d.children[0].innerText} = ${d.children[1].innerText} [k ${Math.round(k.width)}x${Math.round(k.height)} v ${Math.round(v.width)}x${Math.round(v.height)}]`; }) };
});
try {
  const p = await openFin(browser, width, { noNav: true });
  await toMat(p);
  if (width >= 960 && process.argv[4] === 'all') {
    await p.locator('button').filter({ has: p.locator('span', { hasText: /^(Quba Bağı)$/ }) }).first().click();
    await p.waitForTimeout(300);
    await p.locator('div.agri-row').filter({ has: p.locator('span', { hasText: /^Bütün bağlar$/ }) }).first().click();
    await p.waitForTimeout(700);
    await p.getByRole('button', { name: /^Daha çox göstər/ }).click();
    await p.waitForTimeout(300);
  }
  for (const id of ids) {
    const tr = p.locator('tr.agri-row').filter({ hasText: id }).first();
    if (!(await tr.count())) { show(`D ${id}`, 'no row'); continue; }
    await tr.click();
    await p.waitForTimeout(350);
    show(`D ${id}`, await rows(p));
    await p.getByRole('button', { name: 'Bağla' }).last().click();
    await p.waitForTimeout(250);
  }
  for (const role of process.argv[5] === 'roles' ? ['operator', 'baxis', 'muhasib', 'aqronom'] : []) {
    const q = await openFin(browser, width, { email: LOGINS[role], noNav: true });
    const ok = await toMat(q);
    if (!ok) { show(`R ${role}`, 'no Materiallar nav'); continue; }
    show(`R ${role}`, await q.evaluate(() => {
      const t = [...document.querySelectorAll('table')].find((x) => x.offsetParent && /SƏNƏD/.test(x.innerText));
      if (!t) return 'no journal';
      const rs = [...t.querySelectorAll('tr.agri-row')];
      return { cnt: [...document.querySelectorAll('span')].find((s) => / qəbz$/.test(s.innerText))?.innerText, n: rs.length, dep: rs.map((r) => r.children[6].innerText).filter((x) => x !== '—'), filters: !!document.querySelector('input[placeholder="axtar: №, növ, tərəf, qeyd…"]') };
    }));
    const tr = q.locator('tr.agri-row').filter({ hasText: 'TA-007' }).first();
    if (await tr.count()) { await tr.click(); await q.waitForTimeout(300); show(`R ${role} TA-007`, await rows(q)); }
    await q.context().close();
  }
} finally {
  await browser.close();
}
