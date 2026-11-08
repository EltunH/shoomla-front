// Gate finance-maya-whole-manat on the prototype: Maliyyə › Maya, every kvartal row (cells, raw text with separators)
// and, opened, every sort-table row with the money cells' computed style; the fruit card, the unallocated notes and the
// forecast money cells as context. P:1638-1667, P:12170-12210, fmt P:8338.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/fin-m/gate-mayamanat/proto.mjs [width] [variant] [farm] [fc]
//   variant: base  (owner data as exported)
//          | edge  (+ Məsrəf lines on Quba Alma 1-ci kvartal f1k1 dated 2026-08-01 targeted at new sorts GateA..GateE:
//                   0,40 / 0,50 / 2,50 / 1 234,49 / 999,50 ₼ -> under 0,5, exact halves, thousands)
//          | defer (+ 100,50 ₼ on f1k1 Golden dated 2026-10-01, after the season's sortDone Golden 2026-09-25: R-07g
//                   «· −… növbəti sezona», P:12173-12178)
//   farm: quba | all ; fc: fc to turn «Proqnoz» on.
import { chromium, show } from '../../a3-sz/gate-s1/lib.mjs';
import { openProto } from '../../a3-sz/gate-s1/lib.mjs';
import { protoNav, protoFarm } from '../../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const variant = process.argv[3] ?? 'base';
const farm = process.argv[4] ?? 'quba';
const fc = process.argv[5] === 'fc';

const line = (id, amount, sort, date) => ({ id, tapsiran: 'Elçin Şəfa', odeyen: null, machineId: null, kind: 'xerc', docNo: `MS-G${id.slice(-2)}`, farm: 'f1', kassa: 'f1', cat: 'Əməliyyat', party: 'Gate', amount, lines: [{ kvId: 'f1k1', amount, sort, rows: null }], paid: false, date, note: 'gate', who: 'Elçin Şəfa', when: '08.11.2026 10:00' });
const mutate = (u) => {
  if (variant === 'edge') {
    u.userFin.push(line('gate-ga', 0.4, 'GateA', '2026-08-01'), line('gate-gb', 0.5, 'GateB', '2026-08-01'), line('gate-gc', 2.5, 'GateC', '2026-08-01'), line('gate-gd', 1234.49, 'GateD', '2026-08-01'), line('gate-ge', 999.5, 'GateE', '2026-08-01'));
  }
  if (variant === 'defer') u.userFin.push(line('gate-gf', 100.5, 'Golden', '2026-10-01'));
};

const browser = await chromium.launch();
try {
  const p = await openProto(browser, width, { mutate, noNav: true });
  p.on('dialog', (d) => d.dismiss());
  if (farm === 'all') await protoFarm(p, 'Bütün bağlar');
  await protoNav(p, width, 'Maliyyə');
  await p.getByText('Maya', { exact: true }).last().click();
  await p.waitForTimeout(1200);
  if (fc) {
    await p.getByText(/^Proqnoz/).first().click();
    await p.waitForTimeout(600);
  }
  const raw = (s) => s.replace(/ /g, '·').replace(/−/g, 'MINUS');
  show('fruit rows', await p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => e.offsetParent && getComputedStyle(e).display === 'grid' && /₼\/kq/.test(e.innerText) && !e.classList.contains('agri-row') && e.children.length >= 6 && !/kvartal/.test(e.innerText)).slice(0, 6).map((e) => [...e.children].map((c) => c.textContent.trim().replace(/ /g, '·').replace(/\s+/g, ' ')).join(' | '))));
  show('notes ümumi bağ xərci', await p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => e.offsetParent && /ümumi bağ xərci/.test(e.textContent) && e.children.length === 0).map((e) => e.textContent.replace(/ /g, '·'))));
  const rows = p.locator('.agri-row').filter({ hasText: /kvartal/ }).filter({ hasText: /[▼▲]/ });
  const n = await rows.count();
  show('kvartal rows', n);
  for (let i = 0; i < n; i++) {
    const r = rows.nth(i);
    const info = await r.evaluate((e) => {
      const cells = [...e.children].map((c) => c.textContent.trim().replace(/\s+/g, ' '));
      const cost = e.children[3];
      const c = getComputedStyle(cost);
      return { cells, costRaw: cost.textContent, costStyle: `${c.fontSize}/${c.fontWeight} ${c.color} pad ${c.padding} ${c.textAlign}` };
    });
    info.costRaw = raw(info.costRaw);
    show(`row ${i}`, info);
    if (fc) {
      show(`row ${i} fc cells`, await r.evaluate((e) => [...e.children].slice(5, 8).map((c) => c.textContent.trim().replace(/ /g, '·').replace(/−/g, 'MINUS').replace(/\s+/g, ' '))));
      continue;
    }
    await r.click();
    await p.waitForTimeout(350);
    const det = await r.evaluate((e) => {
      const d = e.nextElementSibling;
      if (!d) return null;
      return [...d.querySelectorAll('tbody tr')].map((tr) => {
        const tds = [...tr.children];
        const sty = (td) => { const c = getComputedStyle(td); const b = td.getBoundingClientRect(); return `${c.fontSize}/${c.fontWeight} ${c.color} pad ${c.padding} ${c.textAlign} w${Math.round(b.width)}`; };
        return { t: tds.map((td) => td.textContent.replace(/ /g, '·').replace(/−/g, 'MINUS')).join(' | '), direct: sty(tds[2]), share: sty(tds[3]), total: sty(tds[4]), maya: sty(tds[5]) };
      });
    });
    show(`row ${i} detail`, det);
    await r.click();
    await p.waitForTimeout(200);
  }
} finally {
  await browser.close();
}
