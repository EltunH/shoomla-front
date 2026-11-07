// Gate A3-PR R round 2 (prototype): how a replant over a row range spreads (P:13700-13704), live. Owner data plus one
// loss (this session only): Konfrans (QA-SEZON Armud «1-ci kvartal», 130 trees a row) loses 300 on rows 6-8; the
// replant of N is saved and the new planting's rowRanges read back from localStorage.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pr/gate-r/r2-proto-spread.mjs [qty ...]
import { chromium } from '@playwright/test';
import { openProto } from '../../a3-sz/gate-s1/lib.mjs';
import { protoNav, protoFarm } from '../../a3-pl/gate/h.mjs';
import { measure, setVal, show, toasts } from './lib.mjs';

const qtys = process.argv.slice(2).length ? process.argv.slice(2) : ['300', '140', '25'];
const browser = await chromium.launch();
const mutate = (u) => {
  u.userLosses.push({
    id: 'lsgate2', ekmeId: 'ue1792591355293', qty: 300, reason: 'Quruma', date: '2026-10-01', rowA: 6, rowB: 8,
    who: 'Gate', when: '07.11.2026 10:00',
  });
};
try {
  for (const q of qtys) {
    const p = await openProto(browser, 1280, { mutate, noNav: true });
    await protoFarm(p, 'QA-SEZON');
    await protoNav(p, 1280, 'Bağlar & Torpaq');
    const kv = p.getByText('1-ci kvartal', { exact: true });
    for (let i = 0; i < (await kv.count()); i++) {
      const t = await kv.nth(i).evaluate((e) => {
        let n = e;
        while (n.parentElement && n.parentElement.innerText.length < 200) n = n.parentElement;
        return n.innerText;
      });
      if (t.includes('Armud')) {
        await kv.nth(i).click();
        break;
      }
    }
    await p.waitForTimeout(600);
    await p.locator('span', { hasText: /^Cərgə 6$/ }).first().click();
    await p.waitForTimeout(600);
    await p.getByRole('button', { name: /Yenidən əkin/ }).first().click();
    await p.waitForTimeout(600);
    const d = await measure(p);
    show(`P${q} open`, { info: d.info?.split(' | ')[0], hint: d.hint?.split(' | ')[0], inputs: d.inputs.map((i) => i.split(' ')[0]) });
    await setVal(p.locator('input[type="number"]').last(), q);
    await p.locator('button', { hasText: /^Əkildi qeyd et$/ }).last().click();
    await p.waitForTimeout(800);
    show(`P${q} toasts`, await toasts(p));
    show(
      `P${q} new planting`,
      await p.evaluate(() => {
        const u = JSON.parse(localStorage.getItem('agriUserData.v1'));
        const e = u.userEkmeler.find((x) => x.replantOf === 'lsgate2');
        return e ? { sort: e.sort, rowRanges: e.rowRanges } : null;
      }),
    );
    await p.context().close();
  }
} finally {
  await browser.close();
}
