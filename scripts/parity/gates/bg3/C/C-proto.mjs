// Gate BG3 checker C: prototype side of the BW8f rows that cite it (docs/inventory/drafts/bw8f-plantings.md F1-9 /
// F1-10 P:8993, P:13644; the loss dialog edge set): owner data, Quba Bağı, Əkmələr → «1-ci kvartal» (Alma) panel, the
// first planting expanded: its badge, «İtki / köçür» (default reason, qty empty / 0 / abc and the save style, Escape,
// outside click), then a move of 2 trees to another kvartal and the «Tarixçə» lines with their buttons.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/gates/bg3/C/C-proto.mjs [width] > .../out/C-proto-<width>.txt
import { openProto } from '../../../proto.mjs';
import { protoNav } from '../../../a3-pl/gate/h.mjs';
import { launch } from '../lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const modal = (p) =>
  p.evaluate(() => {
    const vis = (e) => e && e.offsetParent !== null;
    const ov = [...document.querySelectorAll('div')].filter((e) => {
      const c = getComputedStyle(e);
      return c.position === 'fixed' && c.backgroundColor === 'rgba(15, 23, 42, 0.44)' && e.innerText.trim();
    });
    const root = ov.at(-1);
    if (!root) return null;
    return {
      text: root.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
      inputs: [...root.querySelectorAll('input, textarea, select')].filter(vis).map((i) => `${i.type || i.tagName}=${i.value}`),
      buttons: [...root.querySelectorAll('button')].filter(vis).map((b) => `${b.innerText.trim()} ${getComputedStyle(b).backgroundColor} ${getComputedStyle(b).cursor}`),
    };
  });
const toast = (p) =>
  p.evaluate(() => {
    const t = [...document.querySelectorAll('div')].find((e) => getComputedStyle(e).position === 'fixed' && getComputedStyle(e).zIndex === '130');
    return t ? t.innerText.trim() : '';
  });

const browser = await launch();
try {
  const p = await openProto(browser, width);
  await protoNav(p, width);
  show('list rows', (await p.locator('[data-screen-label="Kvartallar"] .agri-row').allInnerTexts()).map((t) => t.replace(/\n+/g, ' | ')).slice(0, 8));
  await p.locator('[data-screen-label="Kvartallar"] .agri-row').filter({ hasText: /1-ci kvartal/ }).first().click();
  await p.waitForTimeout(700);
  const panel = p.locator('[data-screen-label="Kvartal detalı"]');
  const rows = panel.locator('.agri-row');
  show('panel rows', (await rows.allInnerTexts()).map((t) => t.replace(/\n+/g, ' | ')));
  await rows.first().click();
  await p.waitForTimeout(500);
  await p.getByRole('button', { name: /İtki \/ köçür/ }).first().click();
  await p.waitForTimeout(500);
  show('loss open', await modal(p));
  const qty = p.locator('input[type="number"]').first();
  for (const v of ['', '0', 'abc', '-3']) {
    await qty.fill(v).catch((e) => show(`fill ${v}`, String(e).split('\n')[0]));
    await qty.dispatchEvent('change').catch(() => {});
    await p.waitForTimeout(300);
    const m = await modal(p);
    show(`qty «${v}»`, { inputs: m?.inputs, save: m?.buttons.at(-1) });
  }
  await p.keyboard.press('Escape');
  await p.waitForTimeout(300);
  show('open after Escape', Boolean(await modal(p)));
  await p.mouse.click(5, 450);
  await p.waitForTimeout(300);
  show('open after outside click', Boolean(await modal(p)));
  if (!(await modal(p))) {
    await p.getByRole('button', { name: /İtki \/ köçür/ }).first().click();
    await p.waitForTimeout(500);
  }
  await p.getByText('Başqa yerə köçürmə', { exact: true }).click();
  await p.waitForTimeout(400);
  show('move open', await modal(p));
  await qty.fill('2');
  await qty.dispatchEvent('change');
  const selects = p.locator('select:visible');
  const opts = await selects.last().locator('option').allInnerTexts();
  show('move targets', opts);
  const target = opts.find((o) => /kvartal/.test(o) && !/1-ci kvartal/.test(o));
  if (target) await selects.last().selectOption({ label: target });
  await p.waitForTimeout(300);
  const texts = p.locator('input[type="text"]:visible');
  show('text inputs', await texts.evaluateAll((els) => els.map((e) => e.placeholder)));
  await texts.last().fill('1');
  await texts.last().dispatchEvent('change');
  await p.waitForTimeout(300);
  const m = await modal(p);
  show('move filled', m);
  await p.getByRole('button', { name: /Köçürməni qeyd et|Köçür/ }).last().click();
  await p.waitForTimeout(500);
  show('move toast', await toast(p));
  show('open after move', Boolean(await modal(p)));
  show('panel rows after', (await rows.allInnerTexts()).map((t) => t.replace(/\n+/g, ' | ')));
  await panel.getByText('Tarixçə', { exact: true }).click().catch((e) => show('Tarixçə', String(e).split('\n')[0]));
  await p.waitForTimeout(600);
  show('history', (await panel.innerText()).split('\n').map((t) => t.trim()).filter(Boolean));
  show('history buttons', await panel.locator('button').evaluateAll((bs) => bs.filter((b) => b.offsetParent).map((b) => b.innerText.trim() || b.title)));
} finally {
  await browser.close();
}
