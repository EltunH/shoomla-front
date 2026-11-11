// Gate S3 B11a (round 1), app: the Tara tab per demo role (nav entry, header, segment row, banner, type rows).
// Usage: node scripts/parity/s3-b11/gate-types-roles.mjs [width]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
for (const who of ['menecer', 'muhasib', 'aqronom', 'operator', 'baxis', 'yeni']) {
  const email = `${who}@shoomla.az`;
  const p = await openApp(browser, '/materials', width, 900, email);
  await p.waitForTimeout(1500);
  const nav = await p.locator('a[href="/materials"]').count();
  show(`${who} url / nav`, [p.url(), nav]);
  const tara = p.getByRole('button', { name: 'Tara', exact: true });
  if (!/materials/.test(p.url()) || !(await tara.count())) { show(`${who} main`, await p.evaluate(() => document.querySelector('main')?.innerText.split('\n').filter(Boolean).slice(0, 6))); await p.context().close(); continue; }
  await tara.click();
  await p.waitForTimeout(1000);
  show(`${who} view`, await p.evaluate(() => {
    const m = document.querySelector('main');
    const btn = [...m.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => (b.innerText.trim() || b.title) + (b.disabled ? '(d)' : '')).filter((t) => t.length < 40);
    const empty = [...m.querySelectorAll('p')].find((d) => d.innerText.trim() === 'Hələ tara balansı yoxdur');
    const ec = empty && empty.parentElement.getBoundingClientRect();
    const ecs = empty && getComputedStyle(empty.parentElement);
    const rows = [...m.querySelectorAll('section li')].map((li) => li.innerText.replace(/\n+/g, ' | '));
    const ro = [...m.querySelectorAll('section li span')].filter((s) => /^(Aktiv|Deaktiv)$/.test(s.innerText)).map((s) => [getComputedStyle(s).fontSize, getComputedStyle(s).fontWeight, getComputedStyle(s).color, getComputedStyle(s).padding]);
    return { lines: m.innerText.split('\n').filter(Boolean).slice(0, 8), btn, empty: empty && [Math.round(ec.width), Math.round(ec.height), ecs.borderTopStyle, ecs.borderTopColor, ecs.padding, empty.parentElement.innerText.split('\n')], none: [...m.querySelectorAll('p')].find((d) => /^Növ yoxdur/.test(d.innerText))?.innerText, colh: !!m.querySelector('section div[aria-hidden]'), rows, ro: ro.slice(0, 1) };
  }));
  await p.context().close();
}
await browser.close();
