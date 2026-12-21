// AGV gate OC round 2: re-check of OC G-1 (salary row days), G-5 (month switch and the Q717 a ask), G-2 («Rol adı»
// placeholder accepted) and their edge sets on the app (MSW mock, :5173). Own browser, closed in finally.
// Usage: node scripts/parity/gates/agv/oc-r2/oc-r2.mjs [1280|390]. Out: ./out/oc-r2-<w>.json (gitignored).
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium, openApp } from '../../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const height = width < 500 ? 844 : 900;
const outDir = new URL('./out/', import.meta.url);
mkdirSync(outDir, { recursive: true });
const log = {};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const ASK = 'Yazdıqlarınız yadda saxlanmayıb. Bağlansın?';

async function openSalary(page) {
  await page.getByRole('button', { name: /^(Məsrəf)$/ }).first().click();
  await wait(1200);
  await page.getByRole('button', { name: /Maaş hesabla/ }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.waitFor({ timeout: 8000 });
  await wait(1000);
  return dialog;
}

/** Each salary row's name and its days line (the line is the `tnum` div right after the sub-line). */
const rowLines = (dialog) =>
  dialog.getByText(/gün gəlib/).evaluateAll((els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      const block = el.parentElement;
      return {
        line: el.textContent.trim(),
        row: block ? block.innerText.split('\n').slice(0, 2).join(' | ') : '',
        w: Math.round(r.width),
        h: Math.round(r.height),
        fontSize: s.fontSize,
        color: s.color,
        overflow: el.scrollWidth > el.clientWidth,
      };
    }),
  );

const state = async (page) => ({
  dialogs: await page.getByRole('dialog').count(),
  ask: await page.getByText(ASK).count(),
});

const browser = await chromium.launch();
try {
  const page = await openApp(browser, '/finance', width, height);
  const salaryReads = [];
  page.on('request', (r) => {
    if (r.method() === 'GET' && /\/finance\/salaries\?/.test(r.url())) salaryReads.push(r.url().split('?')[1]);
  });
  await wait(1500);
  let dialog = await openSalary(page);
  const monthBox = dialog.getByLabel('Ay', { exact: true });
  log.startMonth = await monthBox.inputValue();
  log.december = await rowLines(dialog);
  for (const m of ['2026-10', '2026-09', '2025-01']) {
    await monthBox.fill(m);
    await wait(1300);
    log[`m${m}`] = await rowLines(dialog);
  }
  // The same value again: no new read.
  const before = salaryReads.length;
  await monthBox.fill('2025-01');
  await wait(900);
  log.sameAgain = { newReads: salaryReads.length - before, value: await monthBox.inputValue() };
  // Cleared: ignored (value kept).
  await monthBox.fill('');
  await wait(600);
  log.cleared = { value: await monthBox.inputValue(), lines: (await rowLines(dialog)).length };
  log.docOverflowInDialog = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  // Month only + Escape: closes without the ask (N-4, B20).
  await page.keyboard.press('Escape');
  await wait(600);
  log.monthOnlyEscape = await state(page);
  // Reopen: which month (prototype P:12051 keeps the last month over a close).
  dialog = await openSalary(page);
  log.reopenMonth = await dialog.getByLabel('Ay', { exact: true }).inputValue();
  // Month only + outside click: closes without the ask.
  await dialog.getByLabel('Ay', { exact: true }).fill('2026-10');
  await wait(1200);
  await page.mouse.click(3, height - 3);
  await wait(600);
  log.monthOnlyOutside = await state(page);
  if (log.monthOnlyOutside.dialogs) {
    await page.keyboard.press('Escape');
    await wait(400);
    await page.getByRole('button', { name: 'Bəli, bağla' }).click().catch(() => {});
    await wait(400);
  }
  // Typed amount: Escape asks; «Formaya qayıt» keeps the text; a month switch then drops the draft (P:12053) and the
  // form is clean again.
  dialog = await openSalary(page);
  const amount = dialog.locator('input[inputmode="decimal"]').first();
  log.amountInputs = await dialog.locator('input[inputmode="decimal"]').count();
  if (log.amountInputs) {
    const card = await amount.inputValue();
    await amount.fill('123');
    await page.keyboard.press('Escape');
    await wait(500);
    log.typedEscape = await state(page);
    await page.getByRole('button', { name: 'Formaya qayıt' }).click().catch(() => {});
    await wait(400);
    log.backToForm = { dialogs: await page.getByRole('dialog').count(), amount: await amount.inputValue() };
    // Typed + outside click asks too.
    await page.mouse.click(3, height - 3);
    await wait(500);
    log.typedOutside = await state(page);
    await page.getByRole('button', { name: 'Formaya qayıt' }).click().catch(() => {});
    await wait(400);
    await dialog.getByLabel('Ay', { exact: true }).fill('2026-10');
    await wait(1300);
    const after = dialog.locator('input[inputmode="decimal"]').first();
    log.typedThenMonth = { card, amountAfter: await after.inputValue().catch(() => 'n/a') };
    await page.keyboard.press('Escape');
    await wait(500);
    log.typedThenMonthEscape = await state(page);
    if (log.typedThenMonthEscape.ask) {
      await page.getByRole('button', { name: 'Bəli, bağla' }).click().catch(() => {});
      await wait(400);
    }
  }
  log.docOverflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  log.salaryReads = salaryReads;
  await page.context().close();

  // «Yeni rol»: placeholder example, the same again, folded, a system name, Escape with text, double click.
  const roles = await openApp(browser, '/registry/users', width, height);
  await wait(1500);
  const posts = [];
  roles.on('response', async (r) => {
    if (r.request().method() === 'POST' && r.url().includes('/custom-roles')) {
      posts.push({ status: r.status(), body: r.request().postData() });
    }
  });
  const openRole = async () => {
    await roles.getByRole('button', { name: 'Yeni rol' }).click();
    const d = roles.getByRole('dialog');
    await d.waitFor();
    return d;
  };
  const add = (d) => d.getByRole('button', { name: /Əlavə et/ });
  const errorOf = (d) => d.getByText(/adlı rol artıq var/).allInnerTexts();
  let d = await openRole();
  const input = () => d.getByRole('textbox').first();
  log.placeholder = await input().getAttribute('placeholder');
  log.placeholderBox = await input().evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { w: Math.round(r.width), h: Math.round(r.height), overflow: el.scrollWidth > el.clientWidth };
  });
  const example = (log.placeholder ?? '').replace(/^məs\.\s*/, '');
  await input().fill(example);
  await add(d).click();
  await wait(1300);
  log.example = {
    posts: [...posts],
    dialogs: await roles.getByRole('dialog').count(),
    toast: await roles.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((t) => t.innerText.trim())),
  };
  for (const name of [example, `${example.toUpperCase()} `, 'Mühasib']) {
    if (!(await roles.getByRole('dialog').count())) d = await openRole();
    const n = posts.length;
    await input().fill(name);
    await add(d).click();
    await wait(1100);
    log[`again:${name}`] = {
      newPosts: posts.slice(n),
      error: await errorOf(d),
      dialogs: await roles.getByRole('dialog').count(),
      value: await input().inputValue().catch(() => 'n/a'),
    };
  }
  // Escape with typed text asks; «Formaya qayıt» keeps it.
  await input().fill('Növbətçi');
  await roles.keyboard.press('Escape');
  await wait(500);
  log.roleEscape = { ask: await roles.getByText(ASK).count() };
  await roles.getByRole('button', { name: 'Formaya qayıt' }).click().catch(() => {});
  await wait(300);
  log.roleBack = { value: await input().inputValue().catch(() => 'n/a') };
  // Double click on a new name: one POST.
  const n = posts.length;
  await input().fill('Növbətçi');
  await add(d).dblclick();
  await wait(1300);
  log.doubleClick = { newPosts: posts.slice(n).length, dialogs: await roles.getByRole('dialog').count() };
  log.roleOverflow = await roles.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  await roles.context().close();
} finally {
  await browser.close();
}
writeFileSync(new URL(`oc-r2-${width}.json`, outDir), JSON.stringify(log, null, 2));
console.log(JSON.stringify(log, null, 1));
