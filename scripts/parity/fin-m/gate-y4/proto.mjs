// Gate Y-4 (finance-maya-pool-only) on the prototype: every Maya kvartal row with its chip (text + style) and, opened,
// its detail notes (text + style) and whether the sort table shows. P:1634-1667, P:12166-12210.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/fin-m/gate-y4/proto.mjs [width] [seed] [farm] [fc]
//   seed: base | nosort (adds sortless harvest to Quba Nar 1-ci, Alma 1-ci and Şaftalı 1-ci) | nosort0 (sortless
//         harvest on GATE_FARM / GATE_BLOCK, e.g. f2 «Üzüm bağı · 1-ci kvartal», a kvartal without cost) ; farm: quba | all | <farm label> ; fc: fc to turn the forecast on.
import { readFileSync } from 'node:fs';
import { chromium, protoNav } from '../../a3-pl/gate/h.mjs';
import { PROTO_URL } from '../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const seed = process.argv[3] ?? 'base';
const farm = process.argv[4] ?? 'quba';
const fc = process.argv[5] === 'fc';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);

const harvest = (id, farmId, block, qty) => ({
  id, docNo: id, date: '01.10.2026', farm: farmId, block, type: 'Məhsul yığımı', crew: 'gate', pay: [[1, 0]],
  workers: [], plan: '—', planQty: null, planUnit: 'kq', actual: `${qty} kq`, actualQty: qty, status: 'tamamlandı', diff: '—',
});
function storage() {
  const data = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
  const out = {};
  for (const [k, v] of Object.entries(data)) {
    if (k === '_export') continue;
    const val = typeof v === 'string' ? JSON.parse(v) : v;
    if (k === 'agriUserData.v1') {
      if (seed === 'nosort') {
        val.fwList.unshift(harvest('GATE-1', 'f1', 'Nar bağı · 1-ci kvartal', 40));
        val.fwList.unshift(harvest('GATE-2', 'f1', 'Alma bağı · 1-ci kvartal', 20));
        val.fwList.unshift(harvest('GATE-4', 'f1', 'Şaftalı bağı · 1-ci kvartal', 25));
      }
      if (seed === 'nosort0') val.fwList.unshift(harvest('GATE-3', process.env.GATE_FARM ?? 'f1', process.env.GATE_BLOCK ?? '', 30));
    }
    out[k] = JSON.stringify(val);
  }
  return out;
}

const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript((s) => {
    if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return;
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
    sessionStorage.setItem('__seeded', '1');
  }, storage());
  const p = await context.newPage();
  p.on('dialog', (d) => d.dismiss());
  await p.goto(PROTO_URL);
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForTimeout(1500);
  if (farm !== 'quba') {
    await p.locator('button').filter({ hasText: /Quba Bağı/ }).first().click();
    await p.waitForTimeout(400);
    await p.getByText(farm === 'all' ? 'Bütün bağlar' : farm, { exact: true }).last().click();
    await p.waitForTimeout(900);
  }
  await protoNav(p, width, 'Maliyyə');
  await p.getByText('Maya', { exact: true }).last().click();
  await p.waitForTimeout(1000);
  if (fc) {
    await p.locator('button', { hasText: /^Proqnoz/ }).click();
    await p.waitForTimeout(500);
  }
  show('count', await p.evaluate(() => [...document.querySelectorAll('span')].filter((e) => e.offsetParent && /^Kvartallar üzrə/.test(e.innerText)).map((e) => e.innerText)));
  // Show every kvartal (limit 20 → more).
  for (let i = 0; i < 4; i++) {
    const more = p.locator('button', { hasText: /kvartal göstər/ });
    if (!(await more.count())) break;
    await more.click();
    await p.waitForTimeout(400);
  }
  const rows = () => p.locator('.agri-row').filter({ hasText: /kvartal/ }).filter({ hasText: /[▼▲]/ });
  const n = await rows().count();
  show('rows', n);
  for (let i = 0; i < n; i++) {
    const row = rows().nth(i);
    const info = await row.evaluate((r) => {
      if (getComputedStyle(r).display !== 'grid') return null;
      const cells = [...r.children].map((c) => c.innerText.trim().replace(/\n/g, ' '));
      const last = r.lastElementChild;
      const chip = [...last.querySelectorAll('span')].find((e) => e.innerText.trim() && !/^[▼▲]$/.test(e.innerText.trim()));
      const c = chip && getComputedStyle(chip);
      const cr = chip?.getBoundingClientRect();
      return {
        cells,
        chip: chip ? { t: chip.innerText.trim(), fs: c.fontSize, fw: c.fontWeight, color: c.color, bg: c.backgroundColor, border: `${c.borderTopWidth} ${c.borderTopColor}`, radius: c.borderRadius, pad: c.padding, ws: c.whiteSpace, box: `${Math.round(cr.width)}x${Math.round(cr.height)}` } : null,
      };
    });
    if (!info) continue;
    await row.click();
    await p.waitForTimeout(350);
    const detail = await row.evaluate((r) => {
      const d = r.nextElementSibling;
      if (!d) return null;
      const table = Boolean(d.querySelector('table'));
      const notes = [...d.querySelectorAll('div')].filter((e) => /^(Xərc yığılır|Diqqət: )/.test(e.innerText.trim()) && !e.querySelector('div')).map((e) => {
        const c = getComputedStyle(e); const b = e.getBoundingClientRect();
        return { t: e.innerText.trim(), fs: c.fontSize, fw: c.fontWeight, color: c.color, bg: c.backgroundColor, border: `${c.borderTopWidth} ${c.borderTopColor}`, radius: c.borderRadius, pad: c.padding, mt: c.marginTop, w: Math.round(b.width), h: Math.round(b.height) };
      });
      const box = getComputedStyle(d);
      return { table, sortRows: [...d.querySelectorAll('tbody tr')].map((t) => t.innerText.replace(/\t/g, ' | ')), notes, pad: box.padding, bg: box.backgroundColor };
    });
    show(`row ${i}`, { ...info, detail });
    await row.click();
    await p.waitForTimeout(250);
  }
} finally {
  await browser.close();
}
