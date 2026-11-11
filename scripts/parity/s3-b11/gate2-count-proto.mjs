// Gate S3 B11e1 (round 2) on the prototype: the full «Yer» option list of «Tara sayımı» (I-3: farms then parties, no
// separator, counts, a party named like a farm), and what the card shows right after a «Yer» / «Tara növü» change with
// a figure typed (system figure, difference line, reason field), sampled at once and after 300 ms.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b11/gate2-count-proto.mjs [width]
import { chromium, protoNav } from '../a3-pl/gate/h.mjs';
import { LOGINS, openFin, show } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const wait = (p, ms = 400) => p.waitForTimeout(ms);
const card = (p) => p.locator('div.agri-modal-card').last();
const sample = (p) =>
  p.evaluate(() => {
    const c = [...document.querySelectorAll('div.agri-modal-card')].at(-1);
    if (!c) return 'closed';
    const lines = c.innerText.split('\n').map((t) => t.trim()).filter(Boolean);
    const sels = [...c.querySelectorAll('select')].map((s) => s.options[s.selectedIndex]?.text ?? '');
    const sys = lines[lines.findIndex((t) => /Sistemdə/i.test(t)) + 1] ?? '-';
    return `${Math.round(c.getBoundingClientRect().height)} | ${sels.join(' / ')} | sys ${sys} | ${lines.find((t) => /^Fərq|^Faktı/.test(t))} | reason=${lines.some((t) => /Fərqin səbəbi/.test(t))}`;
  });

try {
  const p = await openFin(browser, width, { email: LOGINS.sahib, noNav: true });
  await protoNav(p, width, 'Materiallar & Anbar');
  await p.getByRole('button', { name: /^Tara$/ }).first().click();
  await wait(p, 700);
  await p.getByRole('button', { name: /^Sayım$/ }).click();
  await wait(p);
  const opts = await card(p).locator('select').first().evaluate((s) => [...s.options].map((o) => ({ v: o.value, t: o.text, d: o.disabled })));
  const farms = opts.filter((o) => o.v.startsWith('f:'));
  const parties = opts.filter((o) => o.v.startsWith('p:'));
  const firstParty = opts.findIndex((o) => o.v.startsWith('p:'));
  show('P1 counts', { all: opts.length, farms: farms.length, parties: parties.length, other: opts.length - farms.length - parties.length });
  show('P1 farms then parties (no farm after the first party)', opts.slice(firstParty).every((o) => o.v.startsWith('p:')));
  show('P1 disabled options', opts.filter((o) => o.d));
  show('P1 parties', parties.map((o) => o.t));
  const farmNames = new Set(farms.map((o) => o.t.trim().toLocaleLowerCase('az')));
  show('P1 parties named like a farm', parties.filter((o) => farmNames.has(o.t.trim().toLocaleLowerCase('az'))).map((o) => o.t));
  const total = card(p).locator('input[type=number]');
  await total.fill('40');
  await total.dispatchEvent('change');
  await wait(p, 300);
  show('P2 settled 40', await sample(p));
  const yer = card(p).locator('select').first();
  if (farms[1]) {
    await yer.selectOption(farms[1].v);
    show(`P3 Yer → ${farms[1].t} at once`, await sample(p));
    await wait(p, 300);
    show(`P3 Yer → ${farms[1].t} +300 ms`, await sample(p));
    await yer.selectOption(farms[0].v);
    await wait(p, 300);
  }
  if (parties[1]) {
    await yer.selectOption(parties[1].v);
    show(`P4 Yer → ${parties[1].t} at once`, await sample(p));
    await yer.selectOption(farms[0].v);
    await wait(p, 300);
  }
  const tip = card(p).locator('select').nth(1);
  const types = await tip.evaluate((s) => [...s.options].map((o) => o.value));
  if (types[1]) {
    await tip.selectOption(types[1]);
    show(`P5 Tara növü → ${types[1]} at once`, await sample(p));
  }
} finally {
  await browser.close();
}
