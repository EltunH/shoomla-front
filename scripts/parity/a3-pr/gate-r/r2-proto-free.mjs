// Gate A3-PR R: the prototype «(boş yer)» state, free places < loss (I-4, I-6, behaviour row R-7). Owner data plus one
// extra planting (this session only): Williams 25 trees on QA-SEZON Armud «1-ci kvartal» row 5, so the Konfrans loss of
// 40 has fewer free places than trees lost.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pr/gate-r/r2-proto-free.mjs [width] (round 2: full card measure)
import { chromium } from '@playwright/test';
import { openProto } from '../../a3-sz/gate-s1/lib.mjs';
import { protoNav, protoFarm } from '../../a3-pl/gate/h.mjs';
import { measure, setVal, show } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const mutate = (u) => {
  u.userEkmeler.push({
    id: 'uegate1', kvartalId: 'u1792579602340', sort: 'Williams', product: 'Armud', seksIdx: null, rowRanges: [[5, 5, 25]],
    plantYear: 2024, plantDate: '1 Aprel 2024', plantDateIso: '2024-04-01', treeAge: 1, lifespanYears: 25, seasons: [],
    createdBy: { who: 'Gate', when: '07.11.2026 10:00' },
  });
};
try {
  const p = await openProto(browser, width, { mutate, noNav: true });
  await protoFarm(p, 'QA-SEZON');
  await protoNav(p, width, 'Bağlar & Torpaq');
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
  await p.locator('span', { hasText: /^Cərgə 5$/ }).first().click();
  await p.waitForTimeout(600);
  await p.getByRole('button', { name: /Yenidən əkin/ }).first().click();
  await p.waitForTimeout(600);
  const d = await measure(p);
  show('F1 open', { card: d.card, hint: d.hint, note: d.note, footer: d.footer, inputs: d.inputs.map((i) => i.split(' ').slice(0, 2).join(' ')) });
  const qty = p.locator('input[type="number"]').last();
  const max = Number(await qty.inputValue());
  await setVal(qty, String(max + 1));
  const e = await measure(p);
  show('F2 qty max+1', { errs: e.errs, save: e.buttons.at(-1) });
} finally {
  await browser.close();
}
