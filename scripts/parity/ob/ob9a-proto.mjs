// OB9a prototype check (docs/inventory/drafts/ob9a-fieldwork-exports-audit.md): how the prototype closes one field-work
// form and the report export drawer on Escape and an outside click, with the owner's data (SHOOMLA_OWNER_DATA):
// «Səhər planını ləğv et?» (`fwcOpen`, P:6143-6150; the × of a pending line, P:1410 `w.askCancel`) and «Hesabat ixracı»
// (`drawerOpen` with `drawer:'export'`, P:4976-4978, `openExport` P:16657, the dashboard primary button P:16620,
// P:16760). The app follows owner Q717 a either way. Prototype server on :8090. Output: out/ob9a-proto.txt.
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
  const fw = await openProto(browser, 1280, 900);
  await goTo(fw, /Sahə işləri/);
  const cancelButtons = fw.locator('button[title^="Səhər planını ləğv et"]');
  lines.push(`field work: pending lines with a cancel × = ${await cancelButtons.count()}`);
  if ((await cancelButtons.count()) > 0) {
    await cancelButtons.first().click();
    await fw.waitForTimeout(600);
    const card = fw.locator('.agri-modal-card').filter({ hasText: 'Səhər planını ləğv et?' }).first();
    const field = card.locator('input, textarea').first();
    await probe(
      fw,
      lines,
      'fwCancel',
      card.getByText(/^Səhər planını ləğv et\?$/).first(),
      (on) => field.fill(on ? 'yağış' : ''),
      () => field.inputValue(),
    );
  } else {
    // No pending line in the owner's data: the plan drawer «Yeni əməliyyat» (action «Yeni iş qeydi», P:8672; title
    // map P:16619; the drawer overlay P:4976-4978) instead.
    await fw.locator('button', { hasText: /^\s*Yeni iş qeydi\s*$/ }).first().click();
    await fw.waitForTimeout(600);
    const head = fw.locator('.agri-drawer-head').getByText('Yeni əməliyyat', { exact: true }).first();
    const field = fw
      .locator('.agri-drawer-body input[type=text], .agri-drawer-body input:not([type]), .agri-drawer-body textarea')
      .first();
    await probe(
      fw,
      lines,
      'planDrawer',
      head,
      (on) => field.fill(on ? 'Tam sahə' : ''),
      () => field.inputValue(),
    );
  }

  const ex = await openProto(browser, 1280, 900);
  await goTo(ex, /İdarə paneli|Panel|Dashboard/);
  await ex.locator('button', { hasText: /^\s*İxrac\s*$/ }).first().click();
  await ex.waitForTimeout(600);
  const head = ex.locator('.agri-drawer-head').getByText('Hesabat ixracı', { exact: true }).first();
  const select = ex.locator('.agri-drawer-body select').first();
  const start = await select.inputValue();
  const other = await select.locator('option').evaluateAll(
    (options, value) => options.map((option) => option.value).find((item) => item !== value),
    start,
  );
  lines.push(`export: start type = ${start}, other = ${other}`);
  await probe(
    ex,
    lines,
    'exportDrawer',
    head,
    (on) => select.selectOption(on ? other : start),
    () => select.inputValue(),
  );
  writeFileSync(join(OUT, 'ob9a-proto.txt'), lines.join('\n') + '\n');
  console.log(lines.join('\n'));
} finally {
  await browser.close();
}
