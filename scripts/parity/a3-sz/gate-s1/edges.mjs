// Gate A3-SZ S1: the PARITY_GATE point 5 edge set on «Sezonu bağla» (Sahib), same steps on both sides.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-sz/gate-s1/edges.mjs [proto|app] [width]
import { brief, chromium, open, openClose, read, saveBtn, show, today } from './lib.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const start = side === 'app' ? '2026-01-01' : '2026-07-08';
const iso = (d) => d.toISOString().slice(0, 10);
const shift = (s, n) => iso(new Date(Date.parse(`${s}T12:00:00Z`) + n * 864e5));
const browser = await chromium.launch();
const focus = (p) =>
  p.evaluate(() => {
    const a = document.activeElement;
    return a ? `${a.tagName.toLowerCase()}${a.type ? `[${a.type}]` : ''} «${(a.innerText || a.value || a.placeholder || '').trim().slice(0, 24)}»` : null;
  });
const blockText = (p) =>
  p.evaluate(() => {
    const t = document.body.innerText;
    return { ranges: (t.match(/\d\d\.\d\d\.\d{4} → açıq/g) ?? []).slice(0, 3), archives: t.match(/Arxiv: \d+ bağlı sezon/g) ?? [] };
  });

try {
  const p = await open(browser, side, width);
  const posts = [];
  p.on('request', (r) => r.method() === 'POST' && /close/.test(r.url()) && posts.push(r.url()));
  show('E0 before', await blockText(p));
  await openClose(p);
  show('E1 open', await brief(p));
  show('E1 focus on open', await focus(p));
  const tabs = [];
  for (let i = 0; i < 7; i++) {
    await p.keyboard.press('Tab');
    tabs.push(await focus(p));
  }
  show('E1 Tab order', tabs);
  const date = p.locator('input[type="date"]').last();
  for (const v of ['', '2000-01-01', '2099-01-01', shift(start, -1), start, shift(today(), 1), today()]) {
    await date.fill(v);
    await p.waitForTimeout(500);
    const b = await brief(p);
    show(`E2 end «${v}»`, { err: b.err, next: b.next, save: b.save, late: b.checks[3] });
  }
  // Partial date by keyboard: one segment cleared.
  await date.click();
  await p.keyboard.press('Backspace');
  await p.waitForTimeout(400);
  show('E2b one segment cleared', { value: await date.inputValue(), ...(await brief(p)) });
  await date.fill(today());
  await p.waitForTimeout(400);
  const reason = p.locator('textarea').last();
  if (await reason.count()) {
    for (const v of ['', '   ', 'ab', ' ab ', 'abc', '  abc  ']) {
      await reason.fill(v);
      await p.waitForTimeout(300);
      show(`E3 reason «${v}»`, (await brief(p)).save);
    }
    // Reason ok but date error.
    await date.fill('2099-01-01');
    await p.waitForTimeout(400);
    show('E3b reason abc + future date', (await brief(p)).save);
    await date.fill(today());
    await reason.fill('ab');
    await p.waitForTimeout(300);
  }
  // Hover the grey save, click it: nothing.
  await saveBtn(p).hover({ force: true });
  await p.waitForTimeout(300);
  show('E4 hover grey save', (await read(p)).buttons.map((b) => `${b.t} ${b.backgroundColor} ${b.cursor}`));
  await saveBtn(p).click({ force: true });
  await p.waitForTimeout(500);
  show('E4 click grey save: open', Boolean(await read(p)), 'posts', posts.length);
  await p.getByRole('button', { name: /^Ləğv$/ }).last().hover();
  await p.waitForTimeout(300);
  show('E4 hover Ləğv', (await read(p)).buttons.find((b) => b.t === 'Ləğv'));
  // Escape, outside click.
  await p.keyboard.press('Escape');
  await p.waitForTimeout(400);
  show('E5 after Escape open', Boolean(await read(p)));
  if (!(await read(p))) await openClose(p, 0).catch(async () => {
    await p.getByRole('button', { name: /^Sezonu bağla$/ }).first().click();
    await p.waitForTimeout(600);
  });
  if (!(await read(p))) {
    await p.getByRole('button', { name: /^Sezonu bağla$/ }).first().click();
    await p.waitForTimeout(600);
  }
  show('E5 reopened: reason / date reset', { reason: (await read(p))?.reason?.value, date: (await read(p))?.date?.value });
  await p.mouse.click(5, 5);
  await p.waitForTimeout(400);
  show('E5 after outside click open', Boolean(await read(p)));
  if (!(await read(p))) {
    await p.getByRole('button', { name: /^Sezonu bağla$/ }).first().click();
    await p.waitForTimeout(600);
  }
  // Ləğv: closed, nothing saved.
  await p.getByRole('button', { name: /^Ləğv$/ }).last().click();
  await p.waitForTimeout(500);
  show('E6 after Ləğv', { open: Boolean(await read(p)), posts: posts.length, ...(await blockText(p)) });
  // Save with a double click.
  await p.getByRole('button', { name: /^Sezonu bağla$/ }).first().click();
  await p.waitForTimeout(600);
  if (await p.locator('textarea').count()) await p.locator('textarea').last().fill('abc');
  await p.waitForTimeout(400);
  await saveBtn(p).hover();
  await p.waitForTimeout(250);
  show('E7 hover green save', (await read(p)).buttons.map((b) => `${b.t} ${b.backgroundColor} ${b.cursor}`));
  await saveBtn(p).dblclick();
  await p.waitForTimeout(1200);
  const toasts = await p.evaluate(() =>
    [...document.querySelectorAll('body *')].filter((e) => e.getClientRects().length && /^Sezon bağlandı$/.test(e.innerText?.trim() ?? '') && ![...e.children].some((c) => /Sezon bağlandı/.test(c.innerText ?? ''))).map((e) => e.innerText.trim()),
  );
  show('E7 after double click', { open: Boolean(await read(p)), posts: posts.length, toasts, ...(await blockText(p)) });
} finally {
  await browser.close();
}
