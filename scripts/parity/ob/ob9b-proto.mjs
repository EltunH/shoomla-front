// OB9b prototype check: how the prototype closes two form dialogs on Escape and an outside click, with the owner's
// data (SHOOMLA_OWNER_DATA):
// 1. Əkmələr loss / move modal «Ağac itkisi / köçürmə» (`lossOpen`, markup P:6557-6600): opened by «İtki / köçür» of an
//    expanded planting row in the kvartal panel (P:1143, `askLoss` P:8991; kvartal row P:1083, planting row P:1120);
//    overlay P:6559 (rgba(15,23,42,.44), no click handler), card P:6560 (`stop`); close only by `lossCancel` P:13628.
// 2. Bağlar & Torpaq kvartal wizard drawer «Yeni kvartal» (`drawer:'kvartal'`, `kvOpen` P:10603, primary button
//    «Kvartal əlavə et» P:281 / P:8672, `openCreate` P:16622, title map P:16619); drawer overlay P:4976-4978
//    (rgba(15,23,42,.38), no click handler on the overlay, panel `stop`), × `closeDrawer` P:4984.
// Escape: the prototype has no Escape handler for these (document keydown P:8393-8394 is only `_numGuard`; the only
// Escape branch is `capKey` P:10970, another control). Prototype server on :8090. Output: out/ob9b-proto.txt.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, openProto } from '../proto.mjs';

const OUT = join(dirname(fileURLToPath(import.meta.url)), 'out');
mkdirSync(OUT, { recursive: true });

async function goTo(page, module) {
  const nav = page.locator('.agri-nav', { hasText: module }).first();
  if (!(await nav.isVisible())) {
    await page.locator('header button').first().click();
    await page.waitForTimeout(500);
  }
  await nav.click();
  await page.waitForTimeout(700);
}

/** Escape and an outside click, changed and unchanged; `change(on)` changes the form (on) or puts it back (off). */
async function probe(page, lines, tag, title, change, read) {
  const shown = () => title.isVisible();
  lines.push(`${tag} open: title visible = ${await shown()}`);
  await change(true);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  lines.push(`${tag} changed + Escape: form visible = ${await shown()}, value = ${JSON.stringify(await read())}`);
  await page.mouse.click(4, 4);
  await page.waitForTimeout(400);
  lines.push(`${tag} changed + outside click: form visible = ${await shown()}`);
  if (!(await shown())) return;
  await change(false);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  lines.push(`${tag} unchanged + Escape: form visible = ${await shown()}`);
  await page.mouse.click(4, 4);
  await page.waitForTimeout(400);
  lines.push(`${tag} unchanged + outside click: form visible = ${await shown()}`);
}

const browser = await chromium.launch();
try {
  const lines = [`owner data: ${process.env.SHOOMLA_OWNER_DATA ? 'yes' : 'no'}`];

  const ek = await openProto(browser, 1280, 900);
  await goTo(ek, /Əkmələr/);
  const kvRows = ek.locator('.agri-row'); // the kvartal list rows (P:1083) are the first rows before a panel opens
  lines.push(`plantings: rows = ${await kvRows.count()}`);
  await kvRows.first().click();
  await ek.waitForTimeout(700);
  // The planting rows of the opened kvartal panel; open the first one until «İtki / köçür» shows.
  const lossBtn = ek.locator('button', { hasText: /^\s*İtki \/ köçür\s*$/ });
  const panelRows = ek.locator('[data-screen-label="Kvartal detalı"] .agri-row');
  lines.push(`plantings: panel planting rows = ${await panelRows.count()}`);
  if ((await panelRows.count()) > 0 && !(await lossBtn.first().isVisible().catch(() => false))) {
    await panelRows.first().click();
    await ek.waitForTimeout(600);
  }
  lines.push(`plantings: «İtki / köçür» buttons visible = ${await lossBtn.count()}`);
  if ((await lossBtn.count()) > 0) {
    await lossBtn.first().click();
    await ek.waitForTimeout(600);
    const card = ek.locator('.agri-modal-card').filter({ hasText: 'Ağac itkisi / köçürmə' }).first();
    const qty = card.locator('input[type=number]').first();
    await probe(
      ek,
      lines,
      'lossModal',
      card.getByText(/^Ağac itkisi \/ köçürmə$/).first(),
      (on) => qty.fill(on ? '3' : ''),
      () => qty.inputValue(),
    );
  }

  const kv = await openProto(browser, 1280, 900);
  await goTo(kv, /Bağlar & Torpaq/);
  await kv.locator('button', { hasText: /^\s*Kvartal əlavə et\s*$/ }).first().click();
  await kv.waitForTimeout(600);
  const head = kv.locator('.agri-drawer-head').getByText('Yeni kvartal', { exact: true }).first();
  const field = kv
    .locator(
      '.agri-drawer-body input[type=text], .agri-drawer-body input[type=number], .agri-drawer-body input:not([type])',
    )
    .first();
  const start = await field.inputValue().catch(() => '(no input)');
  lines.push(
    `kvartal: first input placeholder = ${JSON.stringify(await field.getAttribute('placeholder').catch(() => null))}, start = ${JSON.stringify(start)}`,
  );
  await probe(
    kv,
    lines,
    'kvartalDrawer',
    head,
    (on) => field.fill(on ? '7' : start),
    () => field.inputValue(),
  );
  writeFileSync(join(OUT, 'ob9b-proto.txt'), lines.join('\n') + '\n');
  console.log(lines.join('\n'));
} finally {
  await browser.close();
}
