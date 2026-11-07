// Gate A3-PR D: a plain (not blocked) delete. Make a replant first, then delete the new planting: measure the card,
// double click «Sil» (count DELETE requests on the app), toast, closed, and the loss reopens.
// Prototype: QA-SEZON, Bağlar & Torpaq → Armud «1-ci kvartal» row 5 → «Yenidən əkin» → 25 → save; Əkmələr → Konfrans.
// App: Əkmələr → Alma «1-ci kvartal» → «Tarixçə» → «Yenidən əkin» (Fuji) → save; «Kvartal» tab → new Fuji → «Sil».
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pr/gate-d/plain.mjs [proto|app] [width] [click|dbl|esc]
import { chromium, open, show, read, toasts, isOpen, protoNav, protoFarm } from './lib.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const how = process.argv[4] ?? 'dbl';
const browser = await chromium.launch();

const protoHistory = (p) =>
  p.evaluate(() => {
    const h = [...document.querySelectorAll('div')].find((e) => e.innerText.startsWith('İTKİ TARİXÇƏSİ'));
    if (!h) return null;
    return [...h.nextElementSibling.children].map((r) => `${r.innerText.split('\n')[0].trim()} [${[...r.querySelectorAll('button')].map((b) => b.innerText.trim() || 'icon').join(',')}]`);
  });
async function protoRow(p) {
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
  return protoHistory(p);
}
const appHistory = (p) =>
  p.evaluate(() => {
    const panel = [...document.querySelectorAll('section, aside, [role="region"], div')].find((e) => /Tarixçə/.test(e.innerText) && e.querySelector('[aria-pressed]'));
    return [...document.querySelectorAll('li')].filter((li) => /ağac ·/.test(li.innerText)).map((li) => `${li.innerText.replace(/\s*\n\s*/g, ' | ').slice(0, 120)} [${[...li.querySelectorAll('button')].map((b) => b.innerText.trim()).join(',')}]`).concat(panel ? [] : ['(no panel)']);
  });

try {
  const p = await open(browser, side, width);
  const deletes = [];
  p.on('request', (r) => r.method() === 'DELETE' && deletes.push(r.url().replace(/^.*\/v1/, '')));
  if (side === 'proto') {
    await protoFarm(p, 'QA-SEZON');
    show('P1 row 5 history before', await protoRow(p));
    await p.getByRole('button', { name: /Yenidən əkin/ }).first().click();
    await p.waitForTimeout(500);
    await p.locator('input[type="number"]').last().fill('25');
    await p.locator('input[type="number"]').last().dispatchEvent('change');
    await p.waitForTimeout(300);
    await p.getByRole('button', { name: /^Əkildi qeyd et$/ }).click();
    await p.waitForTimeout(600);
    show('P2 history after replant', await protoHistory(p));
    await protoNav(p, width);
    await p.locator('.agri-row').filter({ hasText: /Konfrans/ }).first().click();
    await p.waitForTimeout(600);
    const members = p.locator('[data-screen-label="Kvartal detalı"] .agri-row');
    const texts = (await members.allInnerTexts()).map((t) => t.replace(/\s*\n\s*/g, ' | '));
    show('P3 planting rows', texts);
    const last = texts.map((t, i) => (/^Konfrans/.test(t) ? i : -1)).filter((i) => i >= 0).at(-1);
    await members.nth(last).click();
    await p.waitForTimeout(400);
    await p.getByRole('button', { name: /^Sil$/ }).last().click();
  } else {
    await p.getByRole('button', { name: /^1-ci kvartal$/ }).first().click();
    await p.waitForTimeout(800);
    await p.getByRole('button', { name: /^Tarixçə$/ }).click();
    await p.waitForTimeout(700);
    show('P1 history before', await appHistory(p));
    await p.getByRole('button', { name: /^Yenidən əkin$/ }).first().click();
    await p.waitForTimeout(800);
    const dlg = p.getByRole('dialog');
    show('P1b replant dialog', (await dlg.innerText()).replace(/\s*\n\s*/g, ' | ').slice(0, 300));
    await dlg.getByRole('button', { name: /^Əkildi qeyd et$/ }).click();
    await p.waitForTimeout(1200);
    show('P2 history after replant', await appHistory(p));
    const tabs = [];
    show('P2b tabs', tabs);
    await p.getByRole('button', { name: /^Sortlar$/ }).click();
    await p.waitForTimeout(700);
    const cards = p.locator('li [aria-expanded]');
    const texts = (await cards.allInnerTexts()).map((t) => t.replace(/\s*\n\s*/g, ' | '));
    show('P3 planting rows', texts);
    const pick = texts.map((t, i) => (/^Fuji/.test(t) && /Noyabr 2026/.test(t) ? i : -1)).filter((i) => i >= 0).at(-1);
    if (pick == null) throw new Error('no new Fuji planting');
    if ((await cards.nth(pick).getAttribute('aria-expanded')) !== 'true') await cards.nth(pick).click();
    await p.waitForTimeout(500);
    await cards.nth(pick).locator('xpath=ancestor::li[1]').getByRole('button', { name: /^Sil$/ }).click();
  }
  await p.waitForTimeout(900);
  show('P4 plain dialog', await read(p));
  const sil = p.getByRole('button', { name: /^Sil$/ }).last();
  await sil.hover();
  await p.waitForTimeout(250);
  show('P5 hover Sil', (await read(p))?.buttons.at(-1));
  if (how === 'esc') {
    await p.keyboard.press('Escape');
    await p.waitForTimeout(400);
    show('P6 after Escape open', await isOpen(p));
  } else {
    if (how === 'dbl') await sil.dblclick();
    else await sil.click();
    await p.waitForTimeout(150);
    show('P6a 150ms open / toasts', [await isOpen(p), await toasts(p)]);
    await p.waitForTimeout(900);
    show('P6 toasts / open / DELETE requests', [await toasts(p), await isOpen(p), deletes]);
  }
  if (side === 'proto') {
    show('P7 row 5 history after delete', await protoRow(p));
  } else {
    show('P7a planting rows after', (await p.locator('li [aria-expanded]').allInnerTexts()).map((t) => t.replace(/\s*\n\s*/g, ' | ')));
    await p.getByRole('button', { name: /^Tarixçə$/ }).click();
    await p.waitForTimeout(700);
    show('P7 history after delete', await appHistory(p));
  }
} finally {
  await browser.close();
}
