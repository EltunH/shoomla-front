// Gate A3-PR V (prototype): does a move with a source row get the trash icon in the row detail? Owner data plus row 50
// on the one move loss (ls1792591420942, «Köçürüldü», this session only), QA-SEZON Alma «1-ci kvartal» row 50 (the move's source Fuji 46-90).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pr/gate-v/proto-move.mjs
import { chromium } from '@playwright/test';
import { openProto } from '../../a3-sz/gate-s1/lib.mjs';
import { protoNav, protoFarm } from '../../a3-pl/gate/h.mjs';
import { show, TRASH, setVal, toasts } from './lib.mjs';

const browser = await chromium.launch();
const history = (p) =>
  p.evaluate(() => {
    const h = [...document.querySelectorAll('div')].find((e) => e.innerText.startsWith('İTKİ TARİXÇƏSİ'));
    if (!h) return null;
    return [...h.nextElementSibling.children].map((r) => ({
      txt: r.innerText.split('\n')[0].trim(),
      buttons: [...r.querySelectorAll('button')].map((b) => `${b.innerText.trim() || '(icon)'} «${b.title}»`),
    }));
  });
try {
  const p = await openProto(browser, 1280, {
    noNav: true,
    mutate: (u) => {
      const mv = u.userLosses.find((L) => L.id === 'ls1792591420942');
      mv.row = 50;
      const e = (u.userEkmeler || []).find((x) => x.id === mv.ekmeId);
      console.log(`move planting: ${JSON.stringify(e && { id: e.id, kvartalId: e.kvartalId, sort: e.sort, rowRanges: e.rowRanges })}`);
    },
  });
  await protoFarm(p, 'QA-SEZON');
  await protoNav(p, 1280, 'Bağlar & Torpaq');
  const kv = p.getByText('1-ci kvartal', { exact: true });
  for (let i = 0; i < (await kv.count()); i++) {
    const t = await kv.nth(i).evaluate((e) => {
      let n = e;
      while (n.parentElement && n.parentElement.innerText.length < 200) n = n.parentElement;
      return n.innerText;
    });
    if (t.includes('Alma')) {
      await kv.nth(i).click();
      break;
    }
  }
  await p.waitForTimeout(600);
  await p.locator('span', { hasText: /^Cərgə 50$/ }).first().click();
  await p.waitForTimeout(600);
  show('M1 row 50 history', await history(p));
  const moveTrash = p.locator('div', { hasText: /Köçürüldü/ }).locator(`button[title="${TRASH}"]`).last();
  if (await moveTrash.count()) {
    await moveTrash.click();
    await p.waitForTimeout(400);
    show('M2 void dialog line', await p.evaluate(() => [...document.querySelectorAll('.tnum')].map((e) => e.innerText.trim()).find((t) => /Köçürüldü/.test(t)) ?? null));
    await setVal(p.locator('input[placeholder^="məs. say səhv"]'), 'say səhv yazılıb');
    await p.getByRole('button', { name: /^Ləğv et$/ }).last().click();
    await p.waitForTimeout(500);
    show('M3 toasts', await toasts(p));
    show('M4 row 50 history after', await history(p));
  }
} finally {
  await browser.close();
}
